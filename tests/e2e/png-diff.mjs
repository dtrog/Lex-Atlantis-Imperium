/**
 * Pure-Node PNG RGBA decoder and pixel-difference analyzer.
 * Supports 8-bit RGB (colorType 2) and RGBA (colorType 6) non-interlaced PNGs
 * and all PNG scanline filters (0=None, 1=Sub, 2=Up, 3=Average, 4=Paeth).
 */

import { inflateSync } from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Decode a PNG Buffer into { width, height, rgba: Uint8Array }.
 */
export function decodePng(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 33) {
    throw new Error('decodePng: input is not a valid PNG buffer');
  }
  if (!buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('decodePng: invalid PNG signature');
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let ihdrSeen = false;
  const idatChunks = [];

  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buf.length) {
      throw new Error(`decodePng: truncated chunk ${type}`);
    }

    if (type === 'IHDR') {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      bitDepth = buf[dataStart + 8];
      colorType = buf[dataStart + 9];
      const compression = buf[dataStart + 10];
      const filter = buf[dataStart + 11];
      interlace = buf[dataStart + 12];
      if (bitDepth !== 8) {
        throw new Error(`decodePng: unsupported bitDepth ${bitDepth} (expected 8)`);
      }
      if (colorType !== 2 && colorType !== 6) {
        throw new Error(`decodePng: unsupported colorType ${colorType} (expected 2 or 6)`);
      }
      if (compression !== 0 || filter !== 0 || interlace !== 0) {
        throw new Error(
          `decodePng: unsupported PNG mode (comp=${compression}, filter=${filter}, interlace=${interlace})`
        );
      }
      ihdrSeen = true;
    } else if (type === 'IDAT') {
      idatChunks.push(buf.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }

    offset = dataEnd + 4;
  }

  if (!ihdrSeen || width === 0 || height === 0) {
    throw new Error('decodePng: missing or empty IHDR');
  }
  if (idatChunks.length === 0) {
    throw new Error('decodePng: missing IDAT chunks');
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = inflateSync(Buffer.concat(idatChunks));
  const expectedLen = (stride + 1) * height;
  if (raw.length < expectedLen) {
    throw new Error(`decodePng: inflated data too short (${raw.length} < ${expectedLen})`);
  }

  const unfiltered = new Uint8Array(width * height * bpp);
  for (let y = 0; y < height; y++) {
    const srcRowStart = y * (stride + 1);
    const filterType = raw[srcRowStart];
    const dstRowStart = y * stride;

    for (let x = 0; x < stride; x++) {
      const xVal = raw[srcRowStart + 1 + x];
      const a = x >= bpp ? unfiltered[dstRowStart + x - bpp] : 0;
      const b = y > 0 ? unfiltered[dstRowStart - stride + x] : 0;
      const c = y > 0 && x >= bpp ? unfiltered[dstRowStart - stride + x - bpp] : 0;

      let recon;
      switch (filterType) {
        case 0:
          recon = xVal;
          break;
        case 1:
          recon = (xVal + a) & 0xff;
          break;
        case 2:
          recon = (xVal + b) & 0xff;
          break;
        case 3:
          recon = (xVal + ((a + b) >> 1)) & 0xff;
          break;
        case 4:
          recon = (xVal + paethPredictor(a, b, c)) & 0xff;
          break;
        default:
          throw new Error(`decodePng: unknown PNG filter type ${filterType} at row ${y}`);
      }
      unfiltered[dstRowStart + x] = recon;
    }
  }

  if (colorType === 6) {
    return { width, height, rgba: unfiltered };
  }

  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0, j = 0; i < unfiltered.length; i += 3, j += 4) {
    rgba[j] = unfiltered[i];
    rgba[j + 1] = unfiltered[i + 1];
    rgba[j + 2] = unfiltered[i + 2];
    rgba[j + 3] = 255;
  }
  return { width, height, rgba };
}

/**
 * Analyze a PNG buffer for non-blankness and visual richness.
 */
export function analyzePng(buf) {
  const { width, height, rgba } = decodePng(buf);
  const totalPixels = width * height;
  if (totalPixels === 0) {
    return {
      width,
      height,
      totalPixels: 0,
      uniqueSampleColors: 0,
      nonBackgroundPixels: 0,
      nonBackgroundRatio: 0,
      meanLuma: 0,
      isBlank: true,
    };
  }

  // Reference corner pixel (top-left) as dominant backdrop proxy
  const bgR = rgba[0];
  const bgG = rgba[1];
  const bgB = rgba[2];
  const bgA = rgba[3];

  let nonBackgroundPixels = 0;
  let lumaSum = 0;
  const sampleColors = new Set();
  const sampleStep = Math.max(1, Math.floor(totalPixels / 4096));

  for (let p = 0; p < totalPixels; p++) {
    const i = p * 4;
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    const a = rgba[i + 3];

    if (
      Math.abs(r - bgR) > 10 ||
      Math.abs(g - bgG) > 10 ||
      Math.abs(b - bgB) > 10 ||
      Math.abs(a - bgA) > 10
    ) {
      nonBackgroundPixels++;
    }
    lumaSum += 0.2126 * r + 0.7152 * g + 0.0722 * b;

    if (p % sampleStep === 0 && sampleColors.size < 2048) {
      // Quantize slightly so subtle gradients still reflect distinct tones cleanly
      sampleColors.add(((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2));
    }
  }

  const nonBackgroundRatio = nonBackgroundPixels / totalPixels;
  const meanLuma = lumaSum / totalPixels;
  const isBlank = uniqueIsBlank(sampleColors.size, nonBackgroundRatio);

  return {
    width,
    height,
    totalPixels,
    uniqueSampleColors: sampleColors.size,
    nonBackgroundPixels,
    nonBackgroundRatio,
    meanLuma,
    isBlank,
  };
}

function uniqueIsBlank(uniqueSampleColors, nonBackgroundRatio) {
  return uniqueSampleColors <= 3 || nonBackgroundRatio < 0.02;
}

/**
 * Compare two PNG buffers pixel-by-pixel across RGBA channels.
 */
export function diffPng(bufA, bufB, channelThreshold = 8) {
  const a = decodePng(bufA);
  const b = decodePng(bufB);

  if (a.width !== b.width || a.height !== b.height) {
    throw new Error(
      `diffPng: dimension mismatch (${a.width}x${a.height} vs ${b.width}x${b.height})`
    );
  }

  const totalPixels = a.width * a.height;
  let changedPixels = 0;
  let maxChannelDelta = 0;
  let totalDelta = 0;

  for (let p = 0; p < totalPixels; p++) {
    const i = p * 4;
    const dr = Math.abs(a.rgba[i] - b.rgba[i]);
    const dg = Math.abs(a.rgba[i + 1] - b.rgba[i + 1]);
    const db = Math.abs(a.rgba[i + 2] - b.rgba[i + 2]);
    const da = Math.abs(a.rgba[i + 3] - b.rgba[i + 3]);
    const maxC = Math.max(dr, dg, db, da);
    if (maxC > maxChannelDelta) maxChannelDelta = maxC;
    totalDelta += (dr + dg + db + da) / 4;
    if (maxC > channelThreshold) {
      changedPixels++;
    }
  }

  return {
    width: a.width,
    height: a.height,
    totalPixels,
    changedPixels,
    diffRatio: totalPixels > 0 ? changedPixels / totalPixels : 0,
    maxChannelDelta,
    meanChannelDelta: totalPixels > 0 ? totalDelta / totalPixels : 0,
  };
}

/**
 * Compare a sequence of PNG buffers pairwise and summarize motion.
 */
export function compareFrameSequence(buffers, channelThreshold = 8) {
  const analyses = buffers.map((b) => analyzePng(b));
  const diffs = [];
  let maxDiffRatio = 0;
  let maxChangedPixels = 0;
  let minDiffRatio = Infinity;

  for (let i = 0; i + 1 < buffers.length; i++) {
    const d = diffPng(buffers[i], buffers[i + 1], channelThreshold);
    diffs.push(d);
    if (d.diffRatio > maxDiffRatio) maxDiffRatio = d.diffRatio;
    if (d.changedPixels > maxChangedPixels) maxChangedPixels = d.changedPixels;
    if (d.diffRatio < minDiffRatio) minDiffRatio = d.diffRatio;
  }

  const firstToLast =
    buffers.length >= 2 ? diffPng(buffers[0], buffers[buffers.length - 1], channelThreshold) : null;

  return {
    analyses,
    diffs,
    firstToLast,
    maxDiffRatio,
    minDiffRatio: diffs.length > 0 ? minDiffRatio : 0,
    maxChangedPixels,
    anyBlank: analyses.some((x) => x.isBlank),
    minNonBackgroundRatio: Math.min(...analyses.map((x) => x.nonBackgroundRatio)),
  };
}
