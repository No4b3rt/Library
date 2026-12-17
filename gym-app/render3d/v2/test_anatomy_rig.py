"""Shared render helpers for the anatomy tests (Cycles CPU, orthographic views of the rest-pose body)."""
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
import os
import bpy
import mathutils
import numpy as np

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'out', 'v2', 'anatomy')

VIEWS = {
    'front': (0, -1, 0), 'back': (0, 1, 0), 'side': (1, 0, 0),
    'q34': (0.6, -0.8, 0.0), 'q34b': (-0.6, 0.8, 0.0), 'q34r': (-0.6, -0.8, 0.0),
}


def setup(res=480, samples=16, standard=True):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    import core.device as _r3d_device  # noqa: E402  GPU if available (--device / TANQ_DEVICE)
    _r3d_device.apply(sc)
    sc.cycles.samples = samples
    sc.cycles.use_denoising = samples > 8
    sc.cycles.max_bounces = 4
    sc.render.resolution_x = res
    sc.render.resolution_y = res
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    w = bpy.data.worlds.new('W')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.89, 0.89, 0.89, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.15
    sc.world = w


def add_area(name, loc, target, size, energy):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.size = size
    ld.energy = energy
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    lo.visible_camera = False
    bpy.context.collection.objects.link(lo)
    d = mathutils.Vector(target) - mathutils.Vector(loc)
    lo.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return lo


def camera(view, target, dist=4.0, ortho=1.0, elev=0.0):
    d = mathutils.Vector(VIEWS[view] if isinstance(view, str) else view).normalized()
    d.z += elev
    d.normalize()
    cam = bpy.context.scene.camera
    if cam is None:
        cd = bpy.data.cameras.new('Cam')
        cam = bpy.data.objects.new('Cam', cd)
        bpy.context.collection.objects.link(cam)
        bpy.context.scene.camera = cam
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = ortho
    t = mathutils.Vector(target)
    cam.location = t + d * dist
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    return cam


def lights_for(view, target):
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o)
    d = mathutils.Vector(VIEWS[view]).normalized()
    t = mathutils.Vector(target)
    side = d.cross(mathutils.Vector((0, 0, 1))).normalized()
    add_area('Key', t + d * 4 - side * 2.5 + mathutils.Vector((0, 0, 2.8)), t, 1.5, 120)
    add_area('Fill', t + d * 4 + side * 3 + mathutils.Vector((0, 0, 0.5)), t, 3.0, 30)
    add_area('Rim', t - d * 3 + mathutils.Vector((0, 0, 3)), t, 1.5, 60)


def set_attr(obj, name, values, kind='FLOAT'):
    me = obj.data
    if name in me.attributes:
        me.attributes.remove(me.attributes[name])
    if kind == 'COLOR':
        a = me.attributes.new(name, 'FLOAT_COLOR', 'POINT')
        v = np.asarray(values, np.float32)
        if v.shape[1] == 3:
            v = np.hstack([v, np.ones((len(v), 1), np.float32)])
        a.data.foreach_set('color', v.ravel())
    else:
        a = me.attributes.new(name, 'FLOAT', 'POINT')
        a.data.foreach_set('value', np.asarray(values, np.float32).ravel())
    return a


def emission_material(attr='lab'):
    m = bpy.data.materials.new('Emit')
    m.use_nodes = True
    nt = m.node_tree
    for x in list(nt.nodes):
        nt.nodes.remove(x)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    at = nt.nodes.new('ShaderNodeAttribute')
    at.attribute_name = attr
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.5
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = 1.0
    mr.inputs['To Max'].default_value = 0.55
    nt.links.new(lw.outputs['Facing'], mr.inputs['Value'])
    mul = nt.nodes.new('ShaderNodeMix')
    mul.data_type = 'RGBA'
    mul.blend_type = 'MULTIPLY'
    mul.inputs['Factor'].default_value = 1.0
    nt.links.new(at.outputs['Color'], mul.inputs['A'])
    nt.links.new(mr.outputs['Result'], mul.inputs['B'])
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(mul.outputs['Result'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def skin_material(groove_dark=0.6, stria=0.12, hl=False, nbits=0, gw=0.0028):
    """Grey skin: base darkened by 'groove', thin sin striations from 'fib' * 'fibw', AO cavity, optional 'hp' orange fill."""
    m = bpy.data.materials.new('Skin')
    m.use_nodes = True
    nt = m.node_tree
    N = nt.nodes
    L = nt.links.new
    for x in list(N):
        N.remove(x)
    out = N.new('ShaderNodeOutputMaterial')
    bsdf = N.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.5
    bsdf.inputs['Specular IOR Level'].default_value = 0.35

    def attr(name):
        a = N.new('ShaderNodeAttribute')
        a.attribute_name = name
        return a.outputs['Fac']

    def math(op, a, b=None, v=None):
        n = N.new('ShaderNodeMath')
        n.operation = op
        if isinstance(a, (int, float)):
            n.inputs[0].default_value = a
        else:
            L(a, n.inputs[0])
        if b is not None:
            if isinstance(b, (int, float)):
                n.inputs[1].default_value = b
            else:
                L(b, n.inputs[1])
        return n.outputs[0]

    if nbits:
        # crisp groove: 1 - smoothstep(0, gw, |gsd_b|), max over colour bits, times strength
        g = None
        for b in range(nbits):
            a = math('ABSOLUTE', attr(f'gsd{b}'))
            t = math('MINIMUM', math('DIVIDE', a, gw), 1.0)
            sm = math('SUBTRACT', 1.0, math('MULTIPLY', math('MULTIPLY', t, t), math('SUBTRACT', 3.0, math('MULTIPLY', t, 2.0))))
            g = sm if g is None else math('MAXIMUM', g, sm)
        g = math('MULTIPLY', g, attr('gstr'))
    else:
        g = attr('groove')
    fib = attr('fib')
    fw = attr('fibw')
    # striation lines: 1 where sin is near its peak
    s = math('SINE', math('MULTIPLY', fib, 2 * 3.14159265 / 0.0025))
    lines = math('MULTIPLY', math('MAXIMUM', math('SUBTRACT', s, 0.55), 0.0), 1 / 0.45)
    lines = math('MULTIPLY', lines, fw)
    dark = math('SUBTRACT', 1.0, math('ADD', math('MULTIPLY', g, groove_dark), math('MULTIPLY', lines, stria)))
    ao = N.new('ShaderNodeAmbientOcclusion')
    ao.only_local = True
    ao.samples = 8
    ao.inputs['Distance'].default_value = 0.03
    aom = math('ADD', 0.55, math('MULTIPLY', ao.outputs['AO'], 0.45))
    tot = math('MULTIPLY', dark, aom)
    base = N.new('ShaderNodeMix')
    base.data_type = 'RGBA'
    base.inputs['A'].default_value = (0.72, 0.72, 0.72, 1)
    base.inputs['B'].default_value = (1.0, 0.24, 0.06, 1)
    if hl:
        hp = attr('hp')
        L(math('GREATER_THAN', hp, 0.0), base.inputs['Factor'])
    else:
        base.inputs['Factor'].default_value = 0.0
    col = N.new('ShaderNodeMix')
    col.data_type = 'RGBA'
    col.blend_type = 'MULTIPLY'
    col.inputs['Factor'].default_value = 1.0
    if hl:
        hs = attr('hs')
        base2 = N.new('ShaderNodeMix')
        base2.data_type = 'RGBA'
        L(math('GREATER_THAN', hs, 0.0), base2.inputs['Factor'])
        L(base.outputs['Result'], base2.inputs['A'])
        base2.inputs['B'].default_value = (1.0, 0.45, 0.25, 1)
        base = base2
    L(base.outputs['Result'], col.inputs['A'])
    L(tot, col.inputs['B'])
    L(col.outputs['Result'], bsdf.inputs['Base Color'])
    bump = N.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.25
    bump.inputs['Distance'].default_value = 0.002
    L(math('ADD', math('MULTIPLY', g, -1.0), math('MULTIPLY', lines, -0.3)), bump.inputs['Height'])
    L(bump.outputs['Normal'], bsdf.inputs['Normal'])
    L(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return m


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
