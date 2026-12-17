"""Fast pose/camera probe for staging_v3: builds the body (no anatomy), stages it, and for k in KS
prints landmark metrics in head units (projected in the hero camera) and writes Workbench previews.

Run: $B -b -t 4 --python v3/probe_staging_v3.py -- --params '{...}' --cam '{...}' --out out/v3/staging/probe --tag p1
"""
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
import argparse, json, math, os, sys, time
R3D = _R3D + ''
sys.path.insert(0, R3D); sys.path.insert(0, R3D + '/v2'); sys.path.insert(0, R3D + '/v3')
import bpy, numpy as np
from mathutils import Vector
import look
import staging_v3 as staging
staging.DB_DIMS['handle_len'] = 0.115  # as in render_body_v3 (v3 hand breadth)

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument('--device', default='auto', choices=('auto', 'cpu', 'gpu'), help='Cycles device, read by core/device.py')
ap.add_argument('--params', default='{}')
ap.add_argument('--cam', default='{}')
ap.add_argument('--stage', default='{}')
ap.add_argument('--ks', default='0,0.5,1')
ap.add_argument('--bodyver', default='v3')
ap.add_argument('--subdiv', type=int, default=1)
ap.add_argument('--res', default='540x675')
ap.add_argument('--out', default=R3D + '/out/v3/staging/probe')
ap.add_argument('--tag', default='p')
ap.add_argument('--render', type=int, default=1)
ap.add_argument('--csmooth', type=int, default=1)
args = ap.parse_args(argv)
W, H = (int(x) for x in args.res.split('x'))
os.makedirs(args.out, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
t0 = time.time()
if args.bodyver == 'v3':
    import body_v3
    body, rig = body_v3.build(subdiv=args.subdiv, extra=look.face_targets())
else:
    import body_v2
    body, rig = body_v2.build(subdiv=args.subdiv, extra=look.face_targets())
print('[probe] body', len(body.data.vertices), round(time.time() - t0, 1), 's', flush=True)
V = np.array([v.co[:] for v in body.data.vertices])
z = V[:, 2]
J = {b.name: np.array(b.head_local) for b in rig.data.bones}
nz = J['head'][2]
face = V[(np.abs(V[:, 0]) < 0.02) & (z > nz - 0.12) & (z < nz + 0.05)]
fy = face[:, 1].min()
chin = face[face[:, 1] < fy + 0.04]
chin_z = chin[:, 2].min()
i_top = int(np.argmax(z))
i_chin = int(np.argmin(np.where(np.abs(V[:, 0]) < 0.02, np.abs(V[:, 2] - chin_z) + np.abs(V[:, 1] - fy) * 0.5, 9)))
# sternal (jugular) notch: front midline vertex at the sterno-clavicular joint height
cz = (J['clavicle.L'][2] + J['clavicle.R'][2]) / 2
cand = np.where((np.abs(V[:, 0]) < 0.006) & (np.abs(V[:, 2] - (cz + 0.012)) < 0.008) & (V[:, 1] < J['clavicle.L'][1]))[0]
i_notch = int(cand[np.argmin(V[cand, 1])])
# nose tip (for head yaw)
nose = np.where((np.abs(V[:, 0]) < 0.004) & (z > nz) & (z < nz + 0.10))[0]
i_nose = int(nose[np.argmin(V[nose, 1])])
print('[probe] rest head_h %.3f notch z %.3f GH-z %.3f neck01 z %.3f' % (V[i_top, 2] - chin_z, V[i_notch, 2],
      J['upperarm01.L'][2], J['neck01'][2]), flush=True)

P = json.loads(args.params)
stage = staging.build_stage(body, rig, P, **json.loads(args.stage))
if args.csmooth:
    sys.argv = [sys.argv[0]]
    import render_staging_v3 as rs
    rs.add_corrective_smooth(body, rig, {})
cam = staging.setup_camera(W, H, stage, **json.loads(args.cam))
sc = bpy.context.scene
print('[probe] cam lens %.0f dist %.2f fill %.3f' % (cam.data.lens, cam['distance'], cam['fill']), flush=True)


def proj(p):
    u, v = staging._project(cam, np.asarray([p], float), sc)
    return np.array([u[0] * W, (1 - v[0]) * H])


res = {}
for k in (float(x) for x in args.ks.split(',')):
    staging.pose_press(body, rig, k, stage['params'])
    cs = body.modifiers.get('CorrSmooth')
    if cs is not None:
        k0 = body.get('cs_k0', 0.7)
        cs.factor = k0 + (1 - k0) * k
    bpy.context.view_layer.update()
    PV = staging.evaluated_points(body, deform_only=True)
    M = rig.matrix_world
    L = {n: proj(np.array(M @ rig.pose.bones[n].head)) for n in ('upperarm01.L', 'upperarm01.R', 'lowerarm01.L',
                                                                  'lowerarm01.R', 'wrist.L', 'wrist.R', 'neck01')}
    for s in ('L', 'R'):
        L['fist.' + s] = proj(np.array(stage['dumbbells'][s].matrix_world.translation))
    top, ch, notch, nose_p = proj(PV[i_top]), proj(PV[i_chin]), proj(PV[i_notch]), proj(PV[i_nose])
    hp = ch[1] - top[1]
    pad = proj(np.array(stage['seat_point']))
    m = {}
    m['head_px'] = round(float(hp), 1)
    gh = (L['upperarm01.L'] + L['upperarm01.R']) / 2
    m['GH_below_chin_L'] = round(float((L['upperarm01.L'][1] - ch[1]) / hp), 3)
    m['GH_below_chin_R'] = round(float((L['upperarm01.R'][1] - ch[1]) / hp), 3)
    m['chin_notch'] = round(float((notch[1] - ch[1]) / hp), 3)
    m['top_pad'] = round(float((pad[1] - top[1]) / hp), 3)
    hc = (top + ch) / 2
    for s in ('L', 'R'):
        a, w, e = L['upperarm01.' + s], L['wrist.' + s], L['lowerarm01.' + s]
        d = (w - a) / np.linalg.norm(w - a)
        n = np.array([-d[1], d[0]])
        if n @ (a - hc) < 0:
            n = -n
        m['elbow_out_' + s] = round(float(n @ (e - a) / hp), 3)
        # elbow angle (3D)
        S = np.array(rig.pose.bones['upperarm01.' + s].head); E = np.array(rig.pose.bones['lowerarm01.' + s].head)
        Wr = np.array(rig.pose.bones['wrist.' + s].head)
        u1, u2 = S - E, Wr - E
        m['elbow_deg_' + s] = round(math.degrees(math.acos(np.clip(u1 @ u2 / np.linalg.norm(u1) / np.linalg.norm(u2), -1, 1))), 1)
        m['elbow_above_top_' + s] = round(float((top[1] - e[1]) / hp), 3)
    m['fist_spacing'] = round(float(np.linalg.norm(L['fist.L'] - L['fist.R']) / hp), 3)
    m['nose_off'] = round(float((nose_p[0] - hc[0]) / hp), 3)
    try:
        cc = staging.check_contacts(body, rig, stage)
        for kk in ('head_arm_L', 'head_arm_R', 'seat_gap', 'feet_min_L', 'feet_min_R', 'feet_flat_L', 'feet_flat_R',
                   'hand_pen_L', 'hand_pen_R', 'plate_pen_L', 'plate_pen_R', 'foot_bench_L', 'foot_bench_R', 'bench_pen'):
            if kk in cc:
                m[kk] = round(cc[kk], 4) if isinstance(cc[kk], float) else cc[kk]
    except Exception as e:
        m['cc_err'] = str(e)
    res[k] = m
    print('[probe] k=%.2f %s' % (k, json.dumps(m)), flush=True)
    if args.render:
        if not sc.get('probe_setup'):
            sc['probe_setup'] = 1
            sc.render.engine = 'CYCLES'
            sc.cycles.device = 'CPU'
            import core.device as _r3d_device  # noqa: E402  GPU if available (--device / TANQ_DEVICE)
            _r3d_device.apply(sc)
            sc.cycles.samples = 12
            sc.cycles.use_denoising = True
            sc.cycles.max_bounces = 3
            sc.render.film_transparent = False
            sc.view_settings.view_transform = 'Standard'
            sc.render.resolution_x, sc.render.resolution_y = W, H
            w = bpy.data.worlds.new('W'); w.use_nodes = True
            w.node_tree.nodes['Background'].inputs[0].default_value = (0.9, 0.9, 0.9, 1)
            w.node_tree.nodes['Background'].inputs[1].default_value = 0.35
            sc.world = w
            mat = bpy.data.materials.new('probe_skin'); mat.use_nodes = True
            mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.6, 0.6, 0.6, 1)
            mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.5
            body.data.materials.clear(); body.data.materials.append(mat)
            for o in list(bpy.data.objects):
                if o.type == 'MESH' and o not in (body, stage['bench'], stage['dumbbells']['L'], stage['dumbbells']['R']):
                    o.hide_render = True
            ld = bpy.data.lights.new('key', 'AREA'); ld.energy = 350; ld.size = 2.0
            lo = bpy.data.objects.new('key', ld); sc.collection.objects.link(lo)
            cpos = cam.matrix_world.translation
            lo.location = cpos + Vector((-1.5, 0.5, 2.5))
            lo.rotation_euler = (Vector((0, 0, 0.9)) - lo.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(args.out, '%s_k%03d.png' % (args.tag, int(round(k * 100))))
        bpy.ops.render.render(write_still=True)
print('PROBE_JSON', json.dumps(res))
