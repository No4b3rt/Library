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
import bpy, sys, os
sys.path.insert(0, _R3D + '')
o = bpy.data.objects['GEO-body_male_realistic']
print('verts', len(o.data.vertices), [(m.type, getattr(m,'total_levels',None)) for m in o.modifiers], 'dims', tuple(o.dimensions), 'loc', tuple(o.location))
keep = {o.name, o.name+'.eye.L', o.name+'.eye.R'}
for x in list(bpy.data.objects):
    if x.name not in keep: bpy.data.objects.remove(x)
for m in o.modifiers:
    if m.type=='MULTIRES': m.render_levels = m.total_levels; m.levels = m.total_levels
from studio import setup_render, setup_lights, add_shadow_catcher, add_camera, simple_material
setup_render(res=560, samples=24)
m = simple_material('Skin', (0.72,0.73,0.75), rough=0.5)
o.data.materials.clear(); o.data.materials.append(m)
c = o.matrix_world.translation
setup_lights((c.x, c.y, 1.0)); add_shadow_catcher()
for n,(loc,t) in {'f':((c.x+0.8,c.y-2.0,1.45),(c.x,c.y,1.2)),'b':((c.x-0.8,c.y+2.0,1.45),(c.x,c.y,1.2))}.items():
    add_camera(loc,t,lens=55); bpy.context.scene.render.filepath=_R3D + f'/out/hbm_{n}.png'; bpy.ops.render.render(write_still=True)
