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
import bpy, numpy as np, sys
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.use_denoising = False
vals = [0.1, 0.3, 0.5, 0.8, 1.0, 1.3, 2.0, 3.0]
for i, v in enumerate(vals):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(i, 0, 0))
    m = bpy.data.materials.new('e%d' % i); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = v
    o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
    bpy.context.object.data.materials.append(m)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = 8.2; cam.location = (3.5, 0, 5)
sc.render.resolution_x = 82; sc.render.resolution_y = 10
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = float(sys.argv[-2])
mode = sys.argv[-1]
if mode != 'none':
    vs = sc.view_settings; vs.use_curve_mapping = True; cm = vs.curve_mapping
    cm.use_clip = False; cm.clip_max_x = 3.0; cm.clip_max_y = 3.0
    c = cm.curves[3]
    c.points[0].location = (0, 0); c.points[1].location = (2.0, 0.96)
    for x, y in ((0.5, 0.52), (1.0, 0.86)):
        c.points.new(x, y)
    cm.extend = 'HORIZONTAL'
    cm.update()
sc.render.filepath = _R3D + '/out/v3/look/curvetest/c_%s_%s.png' % (mode, sys.argv[-2])
sc.render.image_settings.file_format = 'PNG'
bpy.ops.render.render(write_still=True)
