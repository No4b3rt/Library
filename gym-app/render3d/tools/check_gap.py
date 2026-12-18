"""Gap between the body and a pad behind it (backrest): for heights up the back, rays from the skin backwards to the first
non-body object.  blender -b <slug>.blend --python tools/check_gap.py"""
import os

import bpy
from mathutils import Vector

slug = os.path.splitext(os.path.basename(bpy.data.filepath))[0]
sc = bpy.context.scene
for f in (1, 24):
    sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    out = []
    for z in [0.60 + 0.08 * i for i in range(12)]:
        best = None
        for x in (-0.10, -0.05, 0.05, 0.10):
            # from behind towards the body: last pad surface, then the skin (the figure looks at -Y)
            o, pad = Vector((x, 1.2, z)), None
            for _ in range(12):
                ok, p, n, i, ob, m = sc.ray_cast(dg, o, Vector((0, -1, 0)))
                if not ok:
                    break
                if ob.name.startswith('Human') or 'short' in ob.name.lower() or 'hair' in ob.name.lower() or ob.parent_type == 'ARMATURE' and ob.name == 'Human':
                    if pad is not None:
                        g = (pad[0].y - p.y) * 100
                        best = (g, pad[1], ob.name) if best is None or g < best[0] else best
                    break
                pad = (p.copy(), ob.name)
                o = p + Vector((0, -0.0005, 0))
        if best:
            out.append(f'z{z:.2f} {best[0]:.1f}cm')
            last = best
    print(f'GAP {slug} f{f}:', ' '.join(out), '|', last[1:] if out else 'nothing behind')
