"""Studio scene for exercise renders: white seamless background, soft key/fill/rim lights, Cycles CPU."""
# --- r3d portable paths (inserted by tools/port_scratch.py) ------------------------------------------------
import os as _os  # noqa: E402
import sys as _sys  # noqa: E402
_R3D = _os.path.dirname(_os.path.abspath(__file__))
while not _os.path.isfile(_os.path.join(_R3D, 'core', 'paths.py')) and _os.path.dirname(_R3D) != _R3D:
    _R3D = _os.path.dirname(_R3D)
if _R3D not in _sys.path:
    _sys.path.insert(0, _R3D)
import core.paths as _r3d_paths  # noqa: E402  (MH data dir, out/, ref/, Blender-local Pillow in .pydeps)
# --- end r3d -------------------------------------------------------------------------------------------------
import math

import bpy
import mathutils

ACCENT = (0.91, 0.30, 0.11)      # primary muscles (brand orange-red)
ACCENT2 = (0.96, 0.62, 0.45)     # secondary muscles
SKIN = (0.70, 0.71, 0.73)        # light grey "anatomy model" body


def srgb(c):
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def setup_render(res=720, samples=64, transparent=True):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    import core.device as _r3d_device  # noqa: E402  GPU if available (--device / TANQ_DEVICE)
    _r3d_device.apply(sc)
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except TypeError:
        pass
    sc.cycles.max_bounces = 6
    sc.render.resolution_x = res
    sc.render.resolution_y = res
    sc.render.film_transparent = transparent
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.view_settings.exposure = 0.0
    sc.render.threads_mode = 'AUTO'
    world = bpy.data.worlds.new('World')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (1, 1, 1, 1)
    bg.inputs[1].default_value = 0.08
    sc.world = world


def add_area(name, loc, target, size, energy, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.size = size
    ld.energy = energy
    ld.color = color
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    lo.visible_camera = False
    lo.visible_glossy = False
    bpy.context.collection.objects.link(lo)
    d = mathutils.Vector(target) - mathutils.Vector(loc)
    lo.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return lo


def setup_lights(center=(0, 0, 1.0)):
    add_area('Key', (-2.2, -3.0, 3.2), center, 2.0, 300)
    add_area('Fill', (2.8, -2.2, 1.6), center, 3.0, 45)
    add_area('Rim', (0.8, 3.0, 2.8), center, 1.5, 220)
    add_area('Top', (0, 0, 4.5), center, 3.0, 40)


def add_shadow_catcher(z=0.0, size=60):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, z))
    p = bpy.context.active_object
    p.name = 'Floor'
    p.is_shadow_catcher = True
    return p


def add_camera(loc, target, lens=60, ortho_scale=None):
    cd = bpy.data.cameras.new('Cam')
    cd.lens = lens
    if ortho_scale:
        cd.type = 'ORTHO'
        cd.ortho_scale = ortho_scale
    co = bpy.data.objects.new('Cam', cd)
    co.location = loc
    d = mathutils.Vector(target) - mathutils.Vector(loc)
    co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(co)
    bpy.context.scene.camera = co
    return co


def body_material(name='Body'):
    """Light grey anatomy-model skin; muscles tinted from the 'hl' color attribute; cavity darkening for definition."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    n = nt.nodes
    for x in list(n):
        n.remove(x)
    out = n.new('ShaderNodeOutputMaterial')
    bsdf = n.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.5
    bsdf.inputs['Specular IOR Level'].default_value = 0.35
    bsdf.inputs['Subsurface Weight'].default_value = 0.06
    bsdf.inputs['Subsurface Radius'].default_value = (0.02, 0.012, 0.01)
    attr = n.new('ShaderNodeAttribute')
    attr.attribute_name = 'hl'
    attr.attribute_type = 'GEOMETRY'
    ao = n.new('ShaderNodeAmbientOcclusion')
    ao.samples = 8
    ao.inputs['Distance'].default_value = 0.035
    # cavity: mix 1 -> 0.72 by (1 - AO)
    cav = n.new('ShaderNodeMapRange')
    cav.inputs['From Min'].default_value = 0.0
    cav.inputs['From Max'].default_value = 1.0
    cav.inputs['To Min'].default_value = 0.62
    cav.inputs['To Max'].default_value = 1.0
    mul = n.new('ShaderNodeMix')
    mul.data_type = 'RGBA'
    mul.blend_type = 'MULTIPLY'
    mul.inputs['Factor'].default_value = 1.0
    nt.links.new(ao.outputs['AO'], cav.inputs['Value'])
    nt.links.new(attr.outputs['Color'], mul.inputs['A'])
    nt.links.new(cav.outputs['Result'], mul.inputs['B'])
    nt.links.new(mul.outputs['Result'], bsdf.inputs['Base Color'])
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return m


def simple_material(name, color, rough=0.5, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    return m
