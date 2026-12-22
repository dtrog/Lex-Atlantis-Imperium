"""GIMP 3 non-interactive polish pass for Lex Atlantis living-atmosphere art."""
import os
from gi.repository import Gimp, Gio

ROOT = os.getcwd()
SRC = os.path.join(ROOT, 'dsh-image-gen')
OUT = os.path.join(ROOT, 'public', 'textures', 'living-atmosphere')
os.makedirs(OUT, exist_ok=True)

def load(name):
    image = Gimp.file_load(Gimp.RunMode.NONINTERACTIVE, Gio.File.new_for_path(os.path.join(SRC, name)))
    if image is None:
        raise RuntimeError('GIMP could not load ' + name)
    return image, image.get_layers()[0]

def tone(layer, gamma, sat, std_dev, scale, curve=None):
    # All edits run on GIMP drawables; no source file is overwritten.
    layer.levels(Gimp.HistogramChannel.VALUE, 0.012, 0.985, True, gamma, 0.0, 1.0, True)
    if curve:
        layer.curves_spline(Gimp.HistogramChannel.VALUE, curve)
    s = Gimp.DrawableFilter.new(layer, 'gegl:saturation', 'Atmosphere palette')
    s.get_config().set_property('scale', sat)
    s.update()
    layer.merge_filter(s)
    u = Gimp.DrawableFilter.new(layer, 'gegl:unsharp-mask', 'Print-scale microcontrast')
    c = u.get_config()
    c.set_property('std-dev', std_dev)
    c.set_property('scale', scale)
    c.set_property('threshold', 0.008)
    u.update()
    layer.merge_filter(u)

def export_jpeg(image, name, quality):
    path = os.path.join(OUT, name)
    proc = Gimp.get_pdb().lookup_procedure('file-jpeg-export')
    cfg = proc.create_config()
    for key, value in [('run-mode', Gimp.RunMode.NONINTERACTIVE), ('image', image), ('file', Gio.File.new_for_path(path)), ('quality', quality), ('progressive', True), ('optimize', True), ('include-color-profile', False), ('include-exif', False), ('include-xmp', False), ('include-iptc', False)]:
        cfg.set_property(key, value)
    result = proc.run(cfg)
    print('EXPORTED', name, 'status', result.index(0), 'bytes', os.path.getsize(path))

def export_png(image, name):
    path = os.path.join(OUT, name)
    proc = Gimp.get_pdb().lookup_procedure('file-png-export')
    cfg = proc.create_config()
    for key, value in [('run-mode', Gimp.RunMode.NONINTERACTIVE), ('image', image), ('file', Gio.File.new_for_path(path)), ('compression', 9), ('include-color-profile', False), ('include-exif', False), ('include-xmp', False), ('include-iptc', False)]:
        cfg.set_property(key, value)
    result = proc.run(cfg)
    print('EXPORTED', name, 'status', result.index(0), 'bytes', os.path.getsize(path))

# 1. Eclipse sky: crop 16:9 to a 2:1 equirectangular-friendly plate, resize, cool highlights, sharpen edges.
sky, layer = load('image-9f973c45.jpg')
image_width, image_height = sky.get_width(), sky.get_height()
target_h = image_width // 2
sky.crop(image_width, target_h, 0, max(0, (image_height - target_h) // 2 - 90))
sky.scale(2048, 1024)
tone(sky.get_layers()[0], 1.04, 1.07, 1.15, 0.24, [0.0, 0.008, 0.18, 0.19, 0.5, 0.55, 0.82, 0.85, 1.0, 0.985])
export_jpeg(sky, 'aether-eclipse-sky.jpg', 0.93)
sky.delete()

# 2. Tidal caustics: preserve the square tile and push the cyan/gold separation without clipping.
sea, layer = load('image-692cc4ed.jpg')
tone(layer, 1.03, 1.06, 0.7, 0.28, [0.0, 0.004, 0.12, 0.13, 0.42, 0.46, 0.76, 0.79, 1.0, 0.97])
export_jpeg(sea, 'tidal-caustics.jpg', 0.93)
sea.delete()

# 3. Aquila: pure-black additive plate. Sharpen the wireframe and enrich its gold/teal light.
holo, layer = load('image-bc621f61.jpg')
tone(layer, 1.04, 1.06, 1.05, 0.32, [0.0, 0.0, 0.08, 0.09, 0.45, 0.5, 0.8, 0.84, 1.0, 0.985])
export_png(holo, 'aquila-hologram.png')
holo.delete()
print('GIMP_POLISH_COMPLETE', Gimp.version())