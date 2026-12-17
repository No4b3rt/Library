"""Probe: rest-pose proportions + projected landmarks of the v2 body at k=1 (no anatomy relief)."""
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
import os, sys, json, math
R3D = _R3D + ''
sys.path.insert(0, R3D); sys.path.insert(0, R3D + '/v2')
import bpy, numpy as np
from mathutils import Vector
import body_v2, look, staging
from bpy_extras.object_utils import world_to_camera_view

bpy.ops.wm.read_factory_settings(use_empty=True)
body, rig = body_v2.build(extra=look.face_targets())
V = np.array([v.co[:] for v in body.data.vertices])
# rest (A/T-pose) measurements
z = V[:, 2]; H = z.max() - z.min()
out = {'height': H}
J = {b.name: (np.array(b.head_local), np.array(b.tail_local)) for b in rig.data.bones}
def jh(n): return J[n][0]
out['bones'] = {n: [round(float(c), 4) for c in jh(n)] for n in ('head', 'neck01', 'neck03', 'spine01', 'spine05', 'upperarm01.L', 'lowerarm01.L', 'wrist.L', 'upperleg01.L', 'lowerleg01.L', 'foot.L', 'clavicle.L', 'shoulder01.L')}
# head: vertices above the neck03 joint and |x| small
nz = jh('head')[2]
headv = V[(z > nz - 0.06)]
out['head_top'] = float(z.max())
# chin: lowest vertex of the face in front (y<min) region near midline above neck
face = V[(np.abs(V[:, 0]) < 0.02) & (z > nz - 0.12) & (z < nz + 0.05)]
fy = face[:, 1].min()
chin = face[face[:, 1] < fy + 0.04]
out['chin_z'] = float(chin[:, 2].min())
out['head_h'] = out['head_top'] - out['chin_z']
out['heads_tall'] = H / out['head_h']
def width_at(zc, band=0.01, xlim=None, ylim=None):
    m = np.abs(z - zc) < band
    P = V[m]
    if xlim is not None: P = P[np.abs(P[:, 0]) < xlim]
    return float(P[:, 0].max() - P[:, 0].min()), float(P[:, 1].max() - P[:, 1].min())
out['head_w'] = width_at(nz + 0.08, 0.01, 0.15)
out['neck_w'] = width_at(jh('neck03')[2] - 0.01, 0.006, 0.1)
sh = jh('upperarm01.L')
out['shoulder_joint_z'] = float(sh[2]); out['glenohumeral_dist'] = float(2 * sh[0])
# bideltoid: max |x| of verts within 6cm below shoulder joint, excluding arm beyond 0.30
m = (np.abs(z - (sh[2] - 0.04)) < 0.03)
P = V[m]; P = P[np.abs(P[:, 0]) < sh[0] + 0.09]
out['bideltoid'] = float(P[:, 0].max() - P[:, 0].min())
ul = jh('upperleg01.L')
for nm, zc in [('chest_nipple', sh[2] - 0.13), ('waist_min', None), ('hip', ul[2])]:
    if zc is None:
        best = (9, 0)
        for zz in np.arange(ul[2] + 0.12, sh[2] - 0.2, 0.01):
            w = width_at(zz, 0.005, 0.22)[0]
            if w < best[0]: best = (w, zz)
        out['waist_min'] = (best[0], float(best[1]))
    else:
        out[nm] = width_at(zc, 0.006, 0.22)
out['crotch_z'] = float(V[(np.abs(V[:, 0]) < 0.01) & (z < ul[2]) & (z > ul[2] - 0.2)][:, 2].min())
out['chin_to_crotch_heads'] = (out['chin_z'] - out['crotch_z']) / out['head_h']
out['crotch_heads_from_floor'] = (out['crotch_z'] - z.min()) / out['head_h']
ua = np.linalg.norm(jh('lowerarm01.L') - jh('upperarm01.L')); fa = np.linalg.norm(jh('wrist.L') - jh('lowerarm01.L'))
th = np.linalg.norm(jh('lowerleg01.L') - jh('upperleg01.L')); sn = np.linalg.norm(jh('foot.L') - jh('lowerleg01.L'))
out['upperarm'] = float(ua); out['forearm'] = float(fa); out['thigh'] = float(th); out['shin'] = float(sn)
# limb thickness: cross-section around bone midpoints (perpendicular slab)
def girth(a, b, f=0.5, slab=0.008, grp=None):
    A, B = jh(a), jh(b); d = (B - A) / np.linalg.norm(B - A); c = A + (B - A) * f
    t = (V - c) @ d
    sel = np.abs(t) < slab
    Q = V[sel] - c; Q = Q - np.outer(Q @ d, d)
    r = np.linalg.norm(Q, axis=1)
    Q = Q[r < 0.12]
    # max extent across 2 perpendicular directions
    e1 = np.cross(d, [0, 0, 1.0]); 
    if np.linalg.norm(e1) < 0.1: e1 = np.cross(d, [0, 1.0, 0])
    e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1)
    return float(np.ptp(Q @ e1)), float(np.ptp(Q @ e2))
out['upperarm_wd'] = girth('upperarm01.L', 'lowerarm01.L')
out['forearm_wd_prox'] = girth('lowerarm01.L', 'wrist.L', 0.25)
out['wrist_wd'] = girth('lowerarm01.L', 'wrist.L', 0.92)
out['thigh_wd'] = girth('upperleg01.L', 'lowerleg01.L', 0.4)
out['calf_wd'] = girth('lowerleg01.L', 'foot.L', 0.3)
hh = out['head_h']
out['ratios_in_heads'] = {k: round(out[k] / hh, 3) for k in ('bideltoid', 'upperarm', 'forearm', 'thigh', 'shin')}
out['ratios_in_heads']['waist'] = round(out['waist_min'][0] / hh, 3)
out['ratios_in_heads']['chest'] = round(out['chest_nipple'][0] / hh, 3)
out['ratios_in_heads']['neck_w'] = round(out['neck_w'][0] / hh, 3)
out['ratios_in_heads']['head_w'] = round(out['head_w'][0] / hh, 3)
out['ratios_in_heads']['hip'] = round(out['hip'][0] / hh, 3)
out['shoulder_waist'] = out['bideltoid'] / out['waist_min'][0]

# posed k=1 + camera like v2 (yaw 42)
stage = staging.build_stage(body, rig, {})
cam = staging.setup_camera(1080, 1350, stage, yaw=42.0)
staging.pose_press(body, rig, 1.0, stage['params'])
bpy.context.view_layer.update()
sc = bpy.context.scene
M = rig.matrix_world
def proj(p):
    c = world_to_camera_view(sc, cam, Vector(p))
    return [round(c.x * 1080, 1), round((1 - c.y) * 1350, 1)]
L = {}
for n in ('head', 'neck01', 'neck03', 'spine01', 'spine03', 'spine05', 'clavicle.L', 'clavicle.R', 'upperarm01.L', 'upperarm01.R', 'lowerarm01.L', 'lowerarm01.R', 'wrist.L', 'wrist.R', 'upperleg01.L', 'upperleg01.R', 'lowerleg01.L', 'lowerleg01.R', 'foot.L', 'foot.R'):
    L[n] = proj(M @ rig.pose.bones[n].head)
dg = bpy.context.evaluated_depsgraph_get()
ev = body.evaluated_get(dg); me = ev.to_mesh()
PV = np.array([(body.matrix_world @ v.co)[:] for v in me.vertices]); ev.to_mesh_clear()
# head top / chin in posed: use rest vertex indices
it = int(np.argmax(z)); ic = int(np.argmin(np.where(np.abs(V[:,0])<0.02, np.abs(V[:,2]-out['chin_z'])+np.abs(V[:,1]-fy)*0.5, 9)))
L['head_top_v'] = proj(PV[it]); L['chin_v'] = proj(PV[ic])
# torso facing: chest frame from clavicle/hip joints
hipL = np.array(M @ rig.pose.bones['upperleg01.L'].head); hipR = np.array(M @ rig.pose.bones['upperleg01.R'].head)
s5 = rig.pose.bones['spine01'].matrix
camdir = np.array(cam.matrix_world.to_3x3() @ Vector((0, 0, -1)))
right = np.array(M.to_3x3() @ (rig.pose.bones['upperarm01.L'].head - rig.pose.bones['upperarm01.R'].head)); right[2] = 0; right /= np.linalg.norm(right)
fwd = np.cross([0, 0, 1.0], right)  # character forward (if L is +x, fwd = -y)
cd = camdir.copy(); cd[2] = 0; cd /= np.linalg.norm(cd)
out['torso_yaw_vs_cam_deg'] = float(math.degrees(math.acos(np.clip(-fwd @ cd, -1, 1))))
out['posed_landmarks_px_1080x1350'] = L
out['cam'] = dict(lens=cam.data.lens, loc=list(cam.location), fill=cam['fill'])
print('PROBE_JSON', json.dumps(out, default=lambda o: o.tolist() if hasattr(o, 'tolist') else str(o)))
