"""Close-ups of both shoulders through the rep, cut from the finished frames, to spot holes and folds in the skin.
   blender -b out/bridge/<slug>.blend --python tools/check_shoulders.py   -> out/bridge/shoulders_<slug>.json
   python tools/check_shoulders.py <slug> [...]                           -> out/bridge/shoulders.png"""
import glob, json, os, sys
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'out', 'bridge')
F = (1, 8, 12, 16, 20, 24)
try:
    import bpy
except ImportError:
    bpy = None
if bpy:
    from bpy_extras.object_utils import world_to_camera_view as w2c
    sc = bpy.context.scene
    slug = os.path.splitext(os.path.basename(bpy.data.filepath))[0]
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE' and 'upperarm01.L' in o.pose.bones)
    out = {}
    for f in F:
        sc.frame_set(f)
        for s in 'LR':
            p = w2c(sc, sc.camera, rig.matrix_world @ rig.pose.bones['upperarm01.' + s].head)
            out[f'{f}{s}'] = (p.x, 1 - p.y)
    json.dump(out, open(os.path.join(B, f'shoulders_{slug}.json'), 'w'))
else:
    from PIL import Image
    rows = []
    for slug in sys.argv[1:]:
        c = json.load(open(os.path.join(B, f'shoulders_{slug}.json')))
        fr = sorted(glob.glob(os.path.join(B, 'work', slug, 'comp', '*.png')))
        row = Image.new('RGB', (12 * 220, 220))
        for i, (s, f) in enumerate((s, f) for s in 'LR' for f in F):
            im = Image.open(fr[f - 1]).convert('RGB')
            x, y = c[f'{f}{s}'][0] * im.width, c[f'{f}{s}'][1] * im.height
            row.paste(im.crop((int(x - 70), int(y - 70), int(x + 70), int(y + 70))).resize((218, 218), 3), (i * 220, 0))
        rows.append(row)
    sheet = Image.new('RGB', (12 * 220, 222 * len(rows)))
    for i, r in enumerate(rows):
        sheet.paste(r, (0, i * 222))
    sheet.save(os.path.join(B, 'shoulders.png'))
