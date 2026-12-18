"""Generic arm motion for staging_v3 (data-driven exercises, step 2 of HANDOFF).

staging_v3._pose_arms only knows the seated dumbbell press: the wrist moves on a straight line from a
bottom pose to an overhead lockout and the palm always faces forward. This module replaces it, when the
pose params carry an 'arm_keys' list, by a keyframed arm:

    arm_keys = [
        {"k": 0.0, "ua": [out, fwd, up], "fa": [out, fwd, up], "palm": deg,
         "clav": deg, "shelev": deg, "wrist_ext": deg},
        {"k": 1.0, ...},                # any number of keys, sorted by k
    ]
    arm_pole = [out, fwd, up]           # elbow pole used only while the arm is straight ([0,-1,0] = elbow back)

Directions are in character space (out = toward the side of the arm, fwd = in front of the body, up),
mirrored per side. Between keys the upper-arm and forearm directions are interpolated on the sphere, so
the elbow follows a natural arc (a curl, a raise) instead of the wrist's straight line.
'palm' is the palm-normal angle about the forearm, measured from the elbow hinge axis (pointing medially):
   0 = palm faces the hinge side (neutral / hammer grip at the bottom of a curl),
 -90 = palm faces the flexion side (supinated curl: forward with the arm hanging, toward the shoulder at the top),
  90 = palm faces away from the flexion side (pronated).
Without 'arm_keys' the original press code runs unchanged (shoulder-press-dumbbell stays identical to v6).
"""
import math

from mathutils import Matrix, Quaternion, Vector


def _slerp(a, b, t):
    a, b = Vector(a).normalized(), Vector(b).normalized()
    d = max(-1.0, min(1.0, a.dot(b)))
    th = math.acos(d)
    if th < 1e-4:
        return a.lerp(b, t).normalized()
    if th > math.pi - 1e-3:  # opposite: go through an arbitrary perpendicular
        p = a.orthogonal().normalized()
        return (Quaternion(p, th * t) @ a).normalized()
    s = math.sin(th)
    return (a * (math.sin((1 - t) * th) / s) + b * (math.sin(t * th) / s)).normalized()


def _smooth(t):
    return t * t * (3 - 2 * t)


def keyframe(keys, k):
    """Interpolated arm key at k (directions on the sphere, angles linear, smoothstep inside each segment)."""
    keys = sorted(keys, key=lambda q: q['k'])
    if k <= keys[0]['k']:
        return dict(keys[0])
    if k >= keys[-1]['k']:
        return dict(keys[-1])
    for a, b in zip(keys, keys[1:]):
        if a['k'] <= k <= b['k']:
            t = (k - a['k']) / max(b['k'] - a['k'], 1e-6)
            t = _smooth(t) if a.get('ease', True) else t
            out = {}
            for n in ('ua', 'fa'):
                out[n] = tuple(_slerp(a[n], b[n], t))
            for n in ('palm', 'clav', 'shelev', 'wrist_ext', 'db_yaw'):
                if n in a or n in b:
                    va, vb = a.get(n, b.get(n, 0.0)), b.get(n, a.get(n, 0.0))
                    out[n] = va + (vb - va) * t
            return out
    return dict(keys[-1])


def install(staging):
    """Wrap staging._pose_arms (idempotent)."""
    if getattr(staging, '_generic_arms', False):
        return
    orig = staging._pose_arms
    staging._orig_pose_arms = orig

    def pose_arms(rig, P, k, grip=None):
        if not P.get('arm_keys'):
            return orig(rig, P, k, grip)
        return _pose_arms_keys(staging, rig, P, k, grip)

    staging._pose_arms = pose_arms
    staging._generic_arms = True


def _mirror(v, sx):
    v = Vector(v)
    return Vector((sx * v.x, -v.y, v.z))


def _pose_arms_keys(st, rig, P, k, grip):
    res = {}
    key = keyframe(P['arm_keys'], k)
    for s, sx in st.SIDES:
        st._rot_world(rig, f'clavicle.{s}', (0, -sx, 0), key.get('clav', 0.0))
        sp = math.radians(P['scap_plane'])
        st._rot_world(rig, f'shoulder01.{s}', (-math.sin(sp), -sx * math.cos(sp), 0), key.get('shelev', 0.0))
        S = rig.pose.bones[f'upperarm01.{s}'].head.copy()
        E0 = st._rest_head(rig, f'lowerarm01.{s}')
        W0 = st._rest_head(rig, f'wrist.{s}')
        S0 = st._rest_head(rig, f'upperarm01.{s}')
        a = (E0 - S0).length
        b = (W0 - E0).length
        ua1 = _mirror(key['ua'], sx).normalized()
        fa1 = _mirror(key['fa'], sx).normalized()
        E = S + ua1 * a
        W = E + fa1 * b
        # elbow hinge: from the two segments when bent, from the pole when (nearly) straight
        h = ua1.cross(fa1)
        if h.length > 0.05:
            hinge1 = h.normalized()
        else:
            pole = _mirror(P.get('arm_pole', (0.0, -1.0, 0.0)), sx)  # default: elbow points back
            u = (W - S).normalized()
            v = (pole - u * pole.dot(u)).normalized()
            hinge1 = v.cross(u).normalized()
        ua0 = (E0 - S0).normalized()
        fa0 = (W0 - E0).normalized()
        hinge0 = ua0.cross(fa0).normalized()
        R_ua = st._map(ua0, hinge0, ua1, hinge1)
        st._set_matrix(rig, f'upperarm01.{s}', R_ua @ st._rest(rig, f'upperarm01.{s}').to_3x3(), S)
        st._upd()
        R_fa = st._map(fa0, hinge0, fa1, hinge1)
        Eh = rig.pose.bones[f'lowerarm01.{s}'].head.copy()
        st._set_matrix(rig, f'lowerarm01.{s}', R_fa @ st._rest(rig, f'lowerarm01.{s}').to_3x3(), Eh)
        st._upd()
        # hand: palm normal at angle 'palm' about the forearm, from the (mirror-consistent) hinge axis
        u0, n0, a0 = st._hand_frame_rest(rig, s, sx)
        hp = hinge1 * sx
        hp = (hp - fa1 * hp.dot(fa1)).normalized()
        q = fa1.cross(hp) * sx
        th = math.radians(key.get('palm', 0.0))
        n1 = (hp * math.cos(th) + q * math.sin(th)).normalized()
        a1 = (fa1.cross(n1) if sx > 0 else n1.cross(fa1)).normalized()
        ext = math.radians(key.get('wrist_ext', 0.0))
        qe = Quaternion(a1, -ext if sx > 0 else ext)
        u1 = (qe @ fa1).normalized()
        n1 = (qe @ n1).normalized()
        R_hand = st._map(u0, n0, u1, n1) @ st._rest(rig, f'wrist.{s}').to_3x3()
        cur = rig.pose.bones[f'wrist.{s}'].matrix.to_3x3()
        qq = (R_hand @ cur.inverted()).to_quaternion()
        vq = Vector((qq.x, qq.y, qq.z))
        proj = fa1 * vq.dot(fa1)
        tw = Quaternion((qq.w, proj.x, proj.y, proj.z)).normalized()
        ang = tw.angle if Vector((tw.x, tw.y, tw.z)).dot(fa1) >= 0 else -tw.angle
        if ang > math.pi:
            ang -= 2 * math.pi
        spl = P['forearm_twist_split']
        st._rot_world(rig, f'lowerarm01.{s}', fa1, math.degrees(ang * spl))
        st._rot_world(rig, f'lowerarm02.{s}', fa1, math.degrees(ang * P.get('forearm_twist_mid', 1 - spl)))
        Wh = rig.pose.bones[f'wrist.{s}'].head.copy()
        st._set_matrix(rig, f'wrist.{s}', R_hand, Wh)
        st._upd()
        res[s] = dict(shoulder=S, elbow=E, wrist=Wh, twist_deg=math.degrees(ang))
    return res
