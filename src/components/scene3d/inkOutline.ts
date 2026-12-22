import * as THREE from 'three';

/**
 * Ink Stage Kit — the same crisp contour that the world uses, extracted so
 * the rite theatres do not fall back to a softening screen wash.
 *
 * Hardware GPUs get a black silhouette/crease edge per mesh. Software WebGL
 * (SwiftShader) skips them so the reduced frame budget stays intact. The
 * returned count is the number of LineSegments objects actually added; the
 * stage views write it to `data-ink-stage-lines` so an E2E can prove the
 * drawing path is live without reading pixels.
 */
export interface InkOutlineOptions {
  /** Crease angle passed to EdgesGeometry. */
  angle?: number;
  /** When true, add nothing and return 0. */
  isSoftwareGl?: boolean;
  /** Optional shared material. If omitted a fresh one is created. */
  material?: THREE.LineBasicMaterial;
}

export function createInkOutlineMaterial(): THREE.LineBasicMaterial {
  return new THREE.LineBasicMaterial({
    color: 0x05060b,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
}

export function addInkOutline(
  root: THREE.Object3D,
  { angle = 26, isSoftwareGl = false, material }: InkOutlineOptions = {},
): number {
  if (isSoftwareGl) return 0;
  const inkMaterial = material ?? createInkOutlineMaterial();
  let added = 0;
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const edges = new THREE.EdgesGeometry(mesh.geometry, angle);
    const line = new THREE.LineSegments(edges, inkMaterial);
    line.renderOrder = 2;
    mesh.add(line);
    added += 1;
  });
  return added;
}
