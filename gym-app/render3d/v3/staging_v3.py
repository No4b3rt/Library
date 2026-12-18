"""v3 staging (copy of v2/staging.py, see V3 CHANGES below).

V3 CHANGES (pose naturalness vs the Hevy reference)
  * shoulder girdle: much less shrug at lockout (clav_elev 6/28 -> 4/12, shoulder_elev 4/32 -> 2/16) so the
    gleno-humeral joints stay below the chin and the neck stays visible
  * neck: no neck flexion; the nod happens at the skull (head_flex 6 bottom -> 8 top); head turned further
    toward the character's left (head_yaw 20 / 18)
  * arms at lockout: soft '( )' framing of the head: hands nearly above the GH joints, elbows soft and slightly
    flared (top_out 0.045, top_ext 0.975, elbow_pole (1, 0.05, -0.15))
  * camera: lens 95, height 1.0 m, pitch 5 deg, yaw 42 (milder perspective)
  * props: matte deep-black plates with a dark hub (no chrome), darker matte pad, rougher frame

Staging for the seated dumbbell overhead press: props (flat bench, plate-loaded dumbbells),
pose/motion with a proper power grip, placement on the bench and a fixed portrait camera.

Conventions (same as body_v2 / mhbody): metres, z up, the character faces -y in armature space,
+x = character's left. The rig is never rotated: armature space = world space - rig.location.

Public API
    make_flat_bench(name='FlatBench', length=1.2, width=0.28, top=0.44) -> bpy object
    make_plate_dumbbell(name='Dumbbell') -> bpy object (origin = handle centre, handle along local X)
    pose_press(body, rig, k, params=None) -> dict (wrist/grip/elbow positions, armature space)
    place_dumbbells(rig, dbs) -> dbs (bone-parented to the hands, they follow every later pose)
    build_stage(body, rig, params=None) -> dict (bench, dumbbells, pad_top, bbox points, ...)
    setup_camera(width=1080, height=1350, stage=None, **kw) -> camera object
"""
import hashlib
import json
import math
import os

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

SIDES = (('L', 1.0), ('R', -1.0))

# --------------------------------------------------------------------------------------------
# pose parameters (all tunable; build_stage/pose_press take a dict that overrides these)
# --------------------------------------------------------------------------------------------
DEFAULTS = dict(
    hip_h=0.545,          # world height of the hip joints above the floor (sets pad height ~0.44)
    # ankle targets relative to the hip joint: (outward, forward, -) ; forward is -y
    ankle_R=(0.240, 0.360),   # v3: near leg abducted ~45 deg, knee toward the camera, shin ~vertical (Hevy)
    ankle_L=(0.225, 0.345),   # far leg: thigh resting along the pad, shin down the far side, foot flat
    knee_pole_R=(0.70, -1.0, 0.60),
    knee_pole_L=(0.35, -1.0, 0.75),
    foot_yaw_R=-30.0,     # deg, + = toes turned toward the character's left (v3: near foot faces the camera)
    foot_yaw_L=30.0,
    foot_pitch_R=0.0,     # deg plantarflexion (toes down); toes are counter-rotated to stay flat
    foot_pitch_L=5.0,
    pelvis_tilt=-4.0,     # deg about x; negative = anterior tilt (lumbar arch)
    lumbar_ext=(-3.0, -2.0),  # (bottom, top) extension of spine04+spine03 in deg (negative = extension)
    chest_ext=(-2.0, -3.0),
    neck_flex=0.0,        # deg (v3: no neck flexion, the nod is at the skull)
    neck_flex_top=0.0,
    head_flex=8.0,        # deg skull nod (head bone) at the bottom
    head_flex_top=13.0,   # deg skull nod at lockout (gaze drops down-right, as in Hevy)
    head_yaw=10.0,        # deg toward the character's left (viewer right in the hero camera); PC it3: 20/16
    head_yaw_top=10.0,    # read as a profile, 10 gives Hevy's 3/4 face
    clav_elev=(4.0, 20.0),      # clavicle elevation (bottom, top) in deg (v3 body: GH ends ~0.1-0.2 head below the chin)
    shoulder_elev=(2.0, 24.0),  # shoulder01 upward rotation (glenoid turns up) in deg
    scap_plane=30.0,            # deg the scapular plane is turned forward from the frontal plane
                                # (shoulder01 rotates about the scapular-plane normal)
    # bottom: upper-arm direction (outward, forward(-y), down) and forearm tilt
    ua_bot=(0.90, 0.16, -0.42),   # v3: less forward, so the near dumbbell clears the face in the hero view
    fa_bot=(0.0, 0.0, 1.0),       # forearms vertical under the dumbbells
    # top: wrist offset from the shoulder joint (outward, forward) and arm extension ratio
    top_out=0.150,        # PC it1: arms open into a 'V' (Hevy), head clear of the upper arms
                          # (v3 had 0.090: fists ~9 cm outside the gleno-humeral joints)
    top_fwd=0.050,        # dumbbells slightly in front of the shoulders, head 'through the window'
    top_ext=0.985,        # soft elbows (~160 deg)
    elbow_pole=(1.0, 0.15, 0.0),  # elbows bend outward: arms frame the head as '( )'
    wrist_ext=(6.0, 4.0),        # wrist extension (bottom, top), deg (knuckles tilt back)
    forearm_twist_split=0.25,    # share of the pronation twist taken by lowerarm01
    forearm_twist_mid=0.50,      # share taken by lowerarm02 (the wrist bone takes the rest)
    level_db=1.0,                # 0..1 how much wrist deviation keeps the dumbbell level
    db_yaw=(-10.0, 0.0),         # v3: at lockout both handles stay parallel to the shoulder line, so the
    db_yaw_L=(-12.0, 0.0),       # plate faces read as round 3/4 discs in the hero camera (Hevy)     # far hand (character's left) in the hero camera           # (bottom, top) deg the outer plate ends are turned back (fists stay visible)
    preserve_volume=True,
    gh_below_chin=0.30,   # PC it1 (was 0.12): lower shoulders, visible neck as in Hevy;
                          # v3: lockout girdle elevation is solved per body so the GH joints end this many head
                          # heights below the chin (None = use clav_elev/shoulder_elev as given)
    # v3 corrective shape key for the top of the shoulder at lockout (see add_shoulder_corrective)
    shoulder_corrective=True,
    sc_transfer=0.45,     # share of upperarm01 weight on the superior shoulder that follows the girdle instead
    sc_r=(0.05, 0.15),    # full effect within 5 cm of the GH joint, none beyond 15 cm
    sc_axial=(0.02, 0.14),  # fades out along the arm between 2 and 14 cm past the GH joint (no seam)
    # grip
    handle_r=0.015,
    grip_u=0.022,          # handle centre this far proximal of the MCP knuckle line (m)
    grip_clear=0.0015,     # gap between palm skin and handle
    contact_gap=0.0007,   # a phalanx stops closing when its skin is this close to the handle
    mcp_max=95.0,
    grip_iters=6,
    thumb_mix=0.0,        # thumb pad target between the index (0) and middle (1) middle phalanges
    thumb_lift=0.019,     # thumb bone axis this far outside the fingers' bone axis
)

DB_DIMS = dict(
    handle_len=0.125,      # between the inner collars (the fist covers most of it)
    handle_r=0.015,
    discs=((0.106, 0.025), (0.094, 0.025), (0.081, 0.023), (0.067, 0.022)),  # (radius, thickness)
)


def _p(params):
    d = dict(DEFAULTS)
    if params:
        d.update(params)
    return d


def _upd():
    bpy.context.view_layer.update()


def _lerp(a, b, k):
    return a + (b - a) * k


# --------------------------------------------------------------------------------------------
# materials
# --------------------------------------------------------------------------------------------
def _principled(name, base, rough, spec=0.5, metal=0.0, coat=0.0, coat_rough=0.1):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*base, 1.0)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    if coat:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = coat_rough
    m.diffuse_color = (*base, 1.0)
    return m


BENCH_STEEL = (0.66, 0.66, 0.66)   # frame albedo; the dark "fal" look uses a mid-dark grey


def bench_materials():
    return dict(
        pad=_principled('Bench_Pad', (0.015, 0.015, 0.016), 0.50, spec=0.5),
        steel=_principled('Bench_Steel', tuple(BENCH_STEEL), 0.60, spec=0.5),
        cap=_principled('Bench_Cap', (0.03, 0.03, 0.03), 0.6, spec=0.4),
    )


def dumbbell_materials():
    return dict(
        plate=_principled('DB_Plate', (0.010, 0.010, 0.011), 0.45, spec=0.3),
        # v3: no chrome; the handle is mostly inside the fist, the hub/collars are dark
        chrome=_principled('DB_Chrome', (0.06, 0.06, 0.06), 0.40, metal=0.6),
        steel=_principled('DB_Steel', (0.03, 0.03, 0.03), 0.45, metal=0.0, spec=0.35),
    )


# --------------------------------------------------------------------------------------------
# geometry helpers
# --------------------------------------------------------------------------------------------
def _mesh_object(name, bm, materials):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in materials:
        me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def _add_box(bm, lo, hi, bevel, segs, mat):
    """Axis-aligned box from lo to hi corners with bevelled edges, appended to bm."""
    tmp = bmesh.new()
    bmesh.ops.create_cube(tmp, size=1.0)
    lo, hi = Vector(lo), Vector(hi)
    c = (lo + hi) / 2
    s = hi - lo
    for v in tmp.verts:
        v.co = Vector((c.x + v.co.x * s.x, c.y + v.co.y * s.y, c.z + v.co.z * s.z))
    if bevel > 0:
        bmesh.ops.bevel(tmp, geom=list(tmp.edges), offset=bevel, segments=segs, profile=0.5,
                        affect='EDGES', clamp_overlap=True)
    for f in tmp.faces:
        f.material_index = mat
        f.smooth = True
    me = bpy.data.meshes.new('_tmp')
    tmp.to_mesh(me)
    tmp.free()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)


def _lathe(bm, profile, segs, mat, closed=True):
    """Revolve a profile [(x, r), ...] around the X axis (counter-clockwise outline in the x-r plane).
    Points with r == 0 are collapsed onto the axis."""
    rings = []
    for x, r in profile:
        if r <= 1e-7:
            rings.append([bm.verts.new((x, 0.0, 0.0))])
            continue
        ring = []
        for i in range(segs):
            a = 2 * math.pi * i / segs
            ring.append(bm.verts.new((x, r * math.cos(a), r * math.sin(a))))
        rings.append(ring)
    n = len(rings)
    last = n if closed else n - 1
    for j in range(last):
        A, B = rings[j], rings[(j + 1) % n]
        for i in range(segs):
            i2 = (i + 1) % segs
            if len(A) == 1 and len(B) == 1:
                continue
            if len(A) == 1:
                vs = (A[0], B[i], B[i2])
            elif len(B) == 1:
                vs = (A[i], B[0], A[i2])
            else:
                vs = (A[i], B[i], B[i2], A[i2])
            try:
                f = bm.faces.new(vs)
            except ValueError:
                continue
            f.material_index = mat
            f.smooth = True


def _fillet(pts, rad, n=3):
    """Round the interior corners of a polyline [(x, r)] by replacing each corner with an n-point arc."""
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        p0, p1, p2 = (np.array(pts[i - 1]), np.array(pts[i]), np.array(pts[i + 1]))
        d0 = p0 - p1
        d1 = p2 - p1
        l0, l1 = np.linalg.norm(d0), np.linalg.norm(d1)
        if l0 < 1e-9 or l1 < 1e-9:  # duplicate point: no corner to round (avoids NaN vertices)
            if l0 >= 1e-9:
                out.append(pts[i])
            continue
        rr = min(rad, 0.45 * l0, 0.45 * l1)
        a = p1 + d0 / l0 * rr
        b = p1 + d1 / l1 * rr
        for t in np.linspace(0, 1, n + 2):
            # quadratic Bezier between a and b with control p1
            q = (1 - t) ** 2 * a + 2 * (1 - t) * t * p1 + t ** 2 * b
            out.append(tuple(q))
    out.append(pts[-1])
    return out


# --------------------------------------------------------------------------------------------
# props
# --------------------------------------------------------------------------------------------
def make_flat_bench(name='FlatBench', length=1.2, width=0.28, top=0.44, pad_th=0.075, tube=0.05,
                    post_w=0.075, foot_len=0.46, inset=0.13):
    """Flat utility bench, long axis along local +Y, origin on the floor under the pad centre.
    Black vinyl pad with rounded edges, light-grey square-tube frame: one central post per end,
    a T floor foot across the bench with dark end caps, a top rail under the pad and a lower
    longitudinal stretcher. Returns the (single, multi-material) object; obj['pad_top'] = top."""
    mats = bench_materials()
    bm = bmesh.new()
    PAD, STEEL, CAP = 0, 1, 2
    hl, hw = length / 2, width / 2
    # pad: vinyl cushion with a well-rounded edge plus a thin dark board underneath
    _add_box(bm, (-hw, -hl, top - pad_th), (hw, hl, top), 0.022, 5, PAD)
    _add_box(bm, (-hw + 0.012, -hl + 0.012, top - pad_th - 0.012), (hw - 0.012, hl - 0.012, top - pad_th + 0.002),
             0.003, 1, CAP)
    under = top - pad_th - 0.012
    rail_t = 0.04
    # top rail (longitudinal) and pad brackets
    _add_box(bm, (-0.03, -hl + inset - 0.06, under - rail_t), (0.03, hl - inset + 0.06, under), 0.004, 2, STEEL)
    for sy in (-1, 1):
        y = sy * (hl - inset)
        _add_box(bm, (-hw + 0.03, y - 0.03, under - 0.012), (hw - 0.03, y + 0.03, under), 0.003, 1, STEEL)
        # central post (rectangular tube, wider across the bench)
        _add_box(bm, (-post_w / 2, y - tube / 2, tube - 0.002), (post_w / 2, y + tube / 2, under - rail_t + 0.002),
                 0.004, 2, STEEL)
        # floor foot across the bench, with end caps
        fl = foot_len / 2
        _add_box(bm, (-fl + 0.012, y - tube / 2, 0.006), (fl - 0.012, y + tube / 2, 0.006 + tube), 0.004, 2, STEEL)
        for sx in (-1, 1):
            x0 = sx * (fl - 0.012)
            _add_box(bm, (min(x0, x0 + sx * 0.014), y - tube / 2 - 0.002, 0.004),
                     (max(x0, x0 + sx * 0.014), y + tube / 2 + 0.002, 0.008 + tube), 0.004, 2, CAP)
            # rubber pads under the foot
            xp = sx * (fl - 0.05)
            _add_box(bm, (xp - 0.03, y - 0.022, 0.0), (xp + 0.03, y + 0.022, 0.007), 0.002, 1, CAP)
    # lower longitudinal stretcher between the posts
    sz = 0.17
    _add_box(bm, (-0.022, -hl + inset + tube / 2 - 0.002, sz - 0.022), (0.022, hl - inset - tube / 2 + 0.002, sz + 0.022),
             0.004, 2, STEEL)
    ob = _mesh_object(name, bm, [mats['pad'], mats['steel'], mats['cap']])
    ob.data.set_sharp_from_angle(angle=math.radians(40))
    ob['pad_top'] = top
    ob['pad_half'] = (hw, hl)
    return ob


def make_plate_dumbbell(name='Dumbbell', dims=None):
    """Round plate-loaded dumbbell: chrome handle, inner collars, 4 glossy black cast discs per side
    (largest innermost, recessed faces, rounded rims, raised hub), spin-lock collars and bar ends.
    Origin at the handle centre, handle along local X. obj['half_len'] = half length."""
    d = dict(DB_DIMS)
    if dims:
        d.update(dims)
    mats = dumbbell_materials()
    PLATE, CHROME, STEEL = 0, 1, 2
    bm = bmesh.new()
    seg = 72
    hr = d['handle_r']
    x0 = d['handle_len'] / 2
    discs = d['discs']
    stack = sum(t for _, t in discs) + 0.002 * (len(discs) - 1)
    x_end = x0 + 0.012 + stack + 0.016
    # handle / bar (one piece through everything)
    _lathe(bm, _fillet([(-x_end - 0.005, 0.0), (-x_end - 0.005, 0.013), (-x_end, 0.0135), (-x_end, hr * 0.9),
                        (x_end, hr * 0.9), (x_end, 0.0135), (x_end + 0.005, 0.013), (x_end + 0.005, 0.0)], 0.002),
           seg, CHROME)
    # knurled-looking grip sleeve is just the chrome handle at full radius
    _lathe(bm, _fillet([(-x0, 0.0), (-x0, hr), (x0, hr), (x0, 0.0)], 0.0015), seg, CHROME)
    for s in (-1, 1):
        def P(prof):
            # profile given for the +x side (x increasing outward); mirror for the -x side
            pts = [(s * x, r) for x, r in prof]
            if s < 0:
                pts = pts[::-1]
            return pts
        # inner collar
        c0 = x0
        _lathe(bm, P(_fillet([(c0, 0.0), (c0, 0.030), (c0 + 0.012, 0.030), (c0 + 0.012, 0.0)], 0.003)), seg, STEEL)
        x = c0 + 0.012
        for R, t in discs:
            rim = min(0.016, R * 0.16)
            rec = 0.0035
            hub_r = 0.032
            prof = [(x, 0.0), (x, hub_r), (x + rec, hub_r + 0.006), (x + rec, R - rim), (x, R - rim + 0.006),
                    (x, R), (x + t, R), (x + t, R - rim + 0.006), (x + t - rec, R - rim), (x + t - rec, hub_r + 0.006),
                    (x + t, hub_r), (x + t, 0.0)]
            _lathe(bm, P(_fillet(prof, 0.0045, 3)), seg, PLATE)
            x += t + 0.002
        # spin-lock collar (steel) + bar end
        _lathe(bm, P(_fillet([(x, 0.0), (x, 0.032), (x + 0.007, 0.032), (x + 0.009, 0.025), (x + 0.017, 0.025),
                              (x + 0.018, 0.0)], 0.003)), seg, STEEL)
    ob = _mesh_object(name, bm, [mats['plate'], mats['chrome'], mats['steel']])
    ob.data.set_sharp_from_angle(angle=math.radians(50))
    ob['half_len'] = x_end + 0.005
    ob['handle_r'] = hr
    ob['handle_len'] = d['handle_len']
    ob['disc_r'] = discs[0][0]
    return ob


# --------------------------------------------------------------------------------------------
# posing helpers (armature space)
# --------------------------------------------------------------------------------------------
def _rest(rig, b):
    return rig.data.bones[b].matrix_local.copy()


def _set_matrix(rig, b, rot3, head):
    rig.pose.bones[b].matrix = Matrix.Translation(head) @ rot3.to_4x4()


def _rot_world(rig, b, axis, deg, upd=True):
    pb = rig.pose.bones[b]
    m = pb.matrix.copy()
    q = Quaternion(Vector(axis).normalized(), math.radians(deg))
    pb.matrix = Matrix.Translation(m.to_translation()) @ q.to_matrix().to_4x4() @ m.to_3x3().to_4x4()
    if upd:
        _upd()


def _frame(u, v):
    """Orthonormal 3x3 with columns (u, v', u x v') from a primary and a secondary direction."""
    u = Vector(u).normalized()
    v = (Vector(v) - u * u.dot(Vector(v))).normalized()
    w = u.cross(v)
    return Matrix((u, v, w)).transposed()


def _map(u0, v0, u1, v1):
    """Rotation taking direction u0 -> u1 with secondary v0 -> v1."""
    return _frame(u1, v1) @ _frame(u0, v0).transposed()


def _two_bone_ik(s, h, a, b, pole):
    s, h, pole = Vector(s), Vector(h), Vector(pole)
    d = min((h - s).length, (a + b) * 0.9995)
    u = (h - s).normalized()
    cos_a = (a * a + d * d - b * b) / (2 * a * d)
    sin_a = math.sqrt(max(0.0, 1 - cos_a * cos_a))
    v = (pole - u * pole.dot(u)).normalized()
    return s + u * (a * cos_a) + v * (a * sin_a), v


def _rest_head(rig, b):
    return rig.data.bones[b].head_local.copy()


def _hand_frame_rest(rig, s, sx):
    """Rest (u: wrist->middle knuckle, n: palm normal out of the palm, a: index->pinky)."""
    w = _rest_head(rig, f'wrist.{s}')
    m = _rest_head(rig, f'finger3-1.{s}')
    i = _rest_head(rig, f'finger2-1.{s}')
    p = _rest_head(rig, f'finger5-1.{s}')
    u = (m - w).normalized()
    a = p - i
    a = (a - u * a.dot(u)).normalized()
    n = a.cross(u) if sx > 0 else u.cross(a)
    return u, n, a


def _reset(rig):
    for pb in rig.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)
    _upd()


# --------------------------------------------------------------------------------------------
# grip: finger wrap around a cylinder in the hand frame (solved once per rig, cached)
# --------------------------------------------------------------------------------------------
FINGERS = ('finger2', 'finger3', 'finger4', 'finger5')


def _line_dist(p, c, ax):
    d = p - c
    return (d - ax * d.dot(ax)).length


class _ArmatureOff:
    """Temporarily disable the body's Armature modifier so pose updates stay cheap."""

    def __init__(self, body):
        self.mod = body.modifiers.get('Armature') if body is not None else None

    def __enter__(self):
        if self.mod:
            self.mod.show_viewport = False
        return self

    def __exit__(self, *a):
        if self.mod:
            self.mod.show_viewport = True


def _hand_points(body, rig, mask):
    """Evaluated vertices (mask) in armature space with the Armature modifier forced on."""
    mod = body.modifiers.get('Armature')
    was = mod.show_viewport
    mod.show_viewport = True
    _upd()
    V = evaluated_points(body, deform_only=True)
    mod.show_viewport = was
    _upd()
    inv = np.array(rig.matrix_world.inverted())
    V = V[mask]
    return V @ inv[:3, :3].T + inv[:3, 3]


def _radial(V, c, ax):
    rel = V - c
    al = rel @ ax
    return np.linalg.norm(rel - np.outer(al, ax), axis=1), al


def _seg_min_dist(h, t, c, ax, n=9):
    """Minimum distance from the segment h->t to the line (c, ax)."""
    best = 1e9
    for i in range(n):
        p = h + (t - h) * (i / (n - 1))
        best = min(best, _line_dist(p, c, ax))
    return best


def _hand_axes(rig, s, sx):
    """Grip frame from the rest hand: axis along the MCP knuckle line (index->pinky, so the
    handle sits lower on the pinky side, as in a real power grip), palm normal n, finger dir u."""
    u, n, _ = _hand_frame_rest(rig, s, sx)
    i = _rest_head(rig, f'finger2-1.{s}')
    p = _rest_head(rig, f'finger5-1.{s}')
    ax = p - i
    ax = (ax - n * ax.dot(n)).normalized()      # keep it in the palm plane
    u2 = (u - ax * u.dot(ax)).normalized()       # finger direction perpendicular to the axis
    return ax, u2, n


def _dominant_groups(body):
    """Per-vertex name of the dominant vertex group (cached on the body)."""
    if '_stg_dom' in body:
        return list(body['_stg_dom'])
    names = [g.name for g in body.vertex_groups]
    dom = []
    for v in body.data.vertices:
        best = max(v.groups, key=lambda g: g.weight, default=None)
        dom.append(names[best.group] if best is not None else '')
    body['_stg_dom'] = dom
    return dom


class _HandProxy:
    """Point-cloud copy of one hand (rest coords + its vertex weights) with an Armature modifier:
    evaluating it is ~100x cheaper than the full body during the grip search."""

    def __init__(self, body, rig, s):
        hand_groups = {f'wrist.{s}', f'lowerarm02.{s}'} | {f'finger{i}-{j}.{s}' for i in range(1, 6) for j in (1, 2, 3)} | \
                      {f'metacarpal{i}.{s}' for i in range(1, 5)}
        gidx = {g.index: g.name for g in body.vertex_groups if g.name in hand_groups}
        keep, wts = [], []
        for v in body.data.vertices:
            ws = [(gidx[g.group], g.weight) for g in v.groups if g.group in gidx and g.weight > 0]
            if sum(w for _, w in ws) > 0.3 and any(n != f'lowerarm02.{s}' for n, _ in ws):
                keep.append(v.index)
                wts.append(ws)
        co = [body.data.vertices[i].co[:] for i in keep]
        me = bpy.data.meshes.new('stg_hand_tmp')
        me.from_pydata(co, [], [])
        self.obj = bpy.data.objects.new('stg_hand_tmp', me)
        bpy.context.collection.objects.link(self.obj)
        # same space as the body: mesh coordinates are rest armature space
        self.obj.parent = rig
        self.obj.matrix_parent_inverse = Matrix.Identity(4)
        self.obj.matrix_basis = body.matrix_basis.copy()
        groups = {}
        for i, ws in enumerate(wts):
            for n, w in ws:
                if n not in groups:
                    groups[n] = self.obj.vertex_groups.new(name=n)
                groups[n].add([i], w, 'REPLACE')
        self.dom = np.array([max(ws, key=lambda x: x[1])[0] for ws in wts])
        self.rest = np.array(co)
        mod = self.obj.modifiers.new('Armature', 'ARMATURE')
        mod.object = rig
        bm = body.modifiers.get('Armature')
        mod.use_deform_preserve_volume = bool(bm.use_deform_preserve_volume) if bm else False
        self.rig = rig

    def points(self):
        """Deformed points in armature space."""
        _upd()
        dg = bpy.context.evaluated_depsgraph_get()
        e = self.obj.evaluated_get(dg)
        me = e.to_mesh()
        co = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get('co', co)
        e.to_mesh_clear()
        return co.reshape(-1, 3)

    def remove(self):
        me = self.obj.data
        bpy.data.objects.remove(self.obj)
        bpy.data.meshes.remove(me)


def _min_gap(V, sel, c, ax, hr, half=0.07):
    if not sel.any():
        return 1.0
    rad, al = _radial(V[sel], c, ax)
    on = np.abs(al) < half
    return float(rad[on].min() - hr) if on.any() else 1.0


def _palmar_thickness(rig, proxy, s, f, n):
    """Rest-mesh distance from each phalanx bone line to its palmar skin (mid 40% of the bone)."""
    out = []
    for i in (1, 2, 3):
        bone = rig.data.bones[f'{f}-{i}.{s}']
        h = np.array(bone.head_local)
        dvec = np.array(bone.tail_local) - h
        L2 = max(dvec @ dvec, 1e-9)
        d = dvec / math.sqrt(L2)
        pd = np.array(n) - d * (np.array(n) @ d)
        pd /= np.linalg.norm(pd)
        t = (proxy.rest - h) @ dvec / L2
        sel = (proxy.dom == f'{f}-{i}.{s}') & (t > 0.3) & (t < 0.7)
        if not sel.any():
            out.append(0.009)
            continue
        rel = proxy.rest[sel] - (h + np.outer(t[sel], dvec))
        out.append(float((rel @ pd).max()))
    return out


def _close_finger(rig, proxy, s, f, c, ax, n, hr, rw):
    """Wrap one finger as a polygon circumscribing the handle: phalanx i is flexed (about its
    local Z) until the bone segment becomes tangent to a circle of radius rw_i around the handle
    axis (rw_i = handle radius + palmar skin thickness of that phalanx + clearance), proximal to
    distal. Returns the joint angles (deg)."""
    pbs = [rig.pose.bones[f'{f}-{i}.{s}'] for i in (1, 2, 3)]
    for pb in pbs:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = (1, 0, 0, 0)
    _upd()
    angs = []
    sign = None
    for i, pb in enumerate(pbs):
        m = pb.matrix.copy()
        head = m.to_translation()
        zax = m.col[2].to_3d().normalized()
        tail0 = pb.tail.copy() - head
        if sign is None:
            sign = 1.0 if ((Quaternion(zax, math.radians(5)) @ tail0) - tail0).dot(n) > 0 else -1.0
        target = rw[i]

        def dist(th):
            t = Quaternion(zax, math.radians(sign * th)) @ tail0
            return min(_line_dist(head + t * k, c, ax) for k in (0.25, 0.4, 0.55, 0.7, 0.85, 1.0))

        ths = np.arange(0.0, 121.0, 1.0)
        ds = np.array([dist(t) for t in ths])
        hit = np.nonzero(ds <= target)[0]
        if len(hit):
            j = hit[0]
            lo, hi = ths[max(j - 1, 0)], ths[j]
            for _ in range(16):
                mid = (lo + hi) / 2
                if dist(mid) > target:
                    lo = mid
                else:
                    hi = mid
            th = lo
        else:
            th = float(ths[int(np.argmin(ds))])
        pb.rotation_quaternion = Quaternion((0, 0, 1), math.radians(sign * th))
        _upd()
        angs.append(th)
    return angs


def _finger_gaps(rig, proxy, s, f, c, ax, hr):
    """Skin gap to the handle per phalanx (distal 70% of each phalanx)."""
    V = proxy.points()
    out = []
    for i in (1, 2, 3):
        bone = rig.data.bones[f'{f}-{i}.{s}']
        h = np.array(bone.head_local)
        dvec = np.array(bone.tail_local) - h
        t = (proxy.rest - h) @ dvec / max(dvec @ dvec, 1e-9)
        out.append(_min_gap(V, (proxy.dom == f'{f}-{i}.{s}') & (t > 0.3), c, ax, hr))
    return out


def _solve_thumb(rig, proxy, s, c, ax, u, n, hr, P):
    """Thumb wrapped across the front of the fingers (pad on the outside of the index/middle
    middle phalanges). Bone-level search over thumb flexion axis/angle and metacarpal aim/twist,
    then the best candidates are checked on the skinned proxy for thumb-vs-finger/handle overlap."""
    names = [f'finger1-{i}.{s}' for i in (1, 2, 3)]
    pbs = [rig.pose.bones[x] for x in names]
    for pb in pbs:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = (1, 0, 0, 0)
    _upd()
    # target: outside the index/middle middle phalanges, radially away from the handle axis
    m2 = (rig.pose.bones[f'finger2-2.{s}'].head + rig.pose.bones[f'finger2-2.{s}'].tail) / 2
    m3 = (rig.pose.bones[f'finger3-2.{s}'].head + rig.pose.bones[f'finger3-2.{s}'].tail) / 2
    mid = m2.lerp(m3, P['thumb_mix'])
    d = mid - c
    er = (d - ax * d.dot(ax)).normalized()
    tip_t = mid + er * P['thumb_lift']
    base_m = pbs[0].matrix.copy()
    head = base_m.to_translation()
    dt = (tip_t - head).normalized()
    cands = []
    for axis in ((1, 0, 0), (0, 0, 1)):
        for sign in (1, -1):
            for phi in range(0, 61, 5):
                pbs[0].rotation_quaternion = (1, 0, 0, 0)
                pbs[1].rotation_quaternion = Quaternion(axis, math.radians(sign * phi))
                pbs[2].rotation_quaternion = Quaternion(axis, math.radians(sign * phi * 0.9))
                _upd()
                tip = pbs[2].tail.copy()
                qa = (tip - head).normalized().rotation_difference(dt)
                for psi in range(-180, 180, 15):
                    qt = Quaternion(dt, math.radians(psi)) @ qa
                    pbs[0].matrix = Matrix.Translation(head) @ qt.to_matrix().to_4x4() @ base_m.to_3x3().to_4x4()
                    _upd()
                    err = (pbs[2].tail - tip_t).length
                    # thumb bones should run roughly along the handle axis (across the fingers)
                    along = abs((pbs[2].tail - pbs[1].head).normalized().dot(ax))
                    rip = _line_dist(pbs[1].tail, c, ax)
                    cost = err * 3 + (1 - along) * 0.01 + max(0.0, (hr + 0.03) - rip) * 2
                    qs = [tuple(pb.rotation_quaternion) for pb in pbs]
                    if math.isfinite(cost) and all(math.isfinite(x) for q in qs for x in q):
                        cands.append((cost, qs))
    cands.sort(key=lambda x: x[0])
    best = None
    fingers_sel = np.char.startswith(proxy.dom.astype(str), 'finger') & ~np.char.startswith(proxy.dom.astype(str), 'finger1')
    thumb_sel = np.char.startswith(proxy.dom.astype(str), 'finger1-2') | np.char.startswith(proxy.dom.astype(str), 'finger1-3')
    for cost, qs in cands[:24]:
        for pb, q in zip(pbs, qs):
            pb.rotation_quaternion = q
        V = proxy.points()
        T = V[thumb_sel][::2]
        F = V[fingers_sel][::2]
        dmin = np.sqrt(((T[:, None, :] - F[None, :, :]) ** 2).sum(-1)).min(axis=1)
        inside = (dmin < 0.003).mean()       # thumb surface buried in the fingers
        hgap = _min_gap(V, thumb_sel, c, ax, hr)
        tot = cost + inside * 0.05 + max(0.0, 0.0008 - hgap) * 5
        if not np.isfinite(V).all():
            continue
        if best is None or tot < best[0]:
            best = (tot, qs, inside, hgap)
    for pb, q in zip(pbs, best[1]):
        pb.rotation_quaternion = q
    _upd()
    return {x: tuple(pb.rotation_quaternion) for x, pb in zip(names, pbs)}, best


def _ensure_grip(rig, body, P):
    """Solve (once per rig) the power grip and the handle frame relative to the wrist bone.
    The handle axis runs along the knuckle line, `grip_u` proximal of it, just in front of the
    palm skin. Each finger closes MCP -> PIP -> DIP until its skin touches the handle (measured on
    a skinned proxy of the hand, so LBS creases never enter the handle); the thumb then wraps
    across the front of the index/middle fingers."""
    key = 'stg_grip_v9'
    if key in rig and rig[key].get('hr') == P['handle_r']:
        return rig[key]
    cache = _grip_cache_path(rig, body, P)
    if cache and os.path.exists(cache):
        try:
            with open(cache) as fh:
                rig[key] = json.load(fh)
            return rig[key]
        except (OSError, ValueError):
            pass
    saved = {pb.name: (pb.rotation_mode, tuple(pb.rotation_quaternion), tuple(pb.rotation_euler), tuple(pb.location))
             for pb in rig.pose.bones}
    hr = P['handle_r']
    data = {'hr': hr}
    M = _masks(body) if body is not None else None
    with _ArmatureOff(body):
        _reset(rig)
        for s, sx in SIDES:
            ax, u, n = _hand_axes(rig, s, sx)
            mcp = sum((_rest_head(rig, f'{f}-1.{s}') for f in FINGERS), Vector()) / 4
            palm = 0.020
            if body is not None:
                V0 = np.array([v.co for v in body.data.vertices])[M['hand_' + s]]
                base = np.array(mcp - u * P['grip_u'])
                rel = V0 - base
                along = rel @ np.array(n)
                lat = np.linalg.norm(rel - np.outer(along, np.array(n)), axis=1)
                sel = (lat < 0.012) & (along > 0) & (along < 0.06)
                if sel.any():
                    palm = float(along[sel].max())
            c = mcp - u * P['grip_u'] + n * (palm + hr + P['grip_clear'])
            rots, angs = {}, {}
            if body is None:
                for f in FINGERS:
                    for i, ang in zip((1, 2, 3), (85, 80, 45)):
                        rots[f'{f}-{i}.{s}'] = tuple(Quaternion((0, 0, 1), math.radians(-ang)))
            else:
                proxy = _HandProxy(body, rig, s)
                try:
                    for f in FINGERS:
                        th = _palmar_thickness(rig, proxy, s, f, n)
                        data.setdefault('thick_' + s, {})[f] = th
                        rw = [hr + t + P['contact_gap'] for t in th]
                        for it in range(P['grip_iters']):
                            angs[f] = _close_finger(rig, proxy, s, f, c, ax, n, hr, rw)
                            g = _finger_gaps(rig, proxy, s, f, c, ax, hr)
                            # the whole finger must stay out of the handle; each phalanx touches
                            worst = min(g)
                            if worst >= 0.0002 and max(g) <= 0.0025:
                                break
                            rw = [r + (P['contact_gap'] - gi) * 0.8 if (gi < 0.0002 or gi > 0.0025) else r
                                  for r, gi in zip(rw, g)]
                        data.setdefault('gaps_' + s, {})[f] = [float(x) for x in g]
                        for i in (1, 2, 3):
                            rots[f'{f}-{i}.{s}'] = tuple(rig.pose.bones[f'{f}-{i}.{s}'].rotation_quaternion)
                    trot, tb = _solve_thumb(rig, proxy, s, c, ax, u, n, hr, P)
                    rots.update(trot)
                    data['thumb_' + s] = [float(tb[0]), float(tb[2]), float(tb[3])]
                finally:
                    proxy.remove()
            data['angles_' + s] = {k: [float(x) for x in v] for k, v in angs.items()}
            data['rot_' + s] = {k: list(v) for k, v in rots.items()}
            wr = rig.data.bones[f'wrist.{s}'].matrix_local
            hf = Matrix.Translation(c) @ _frame(ax, n).to_4x4()
            loc = wr.inverted() @ hf
            data['grip_' + s] = [x for row in loc for x in row]
    for pb in rig.pose.bones:
        mode, q, e, l = saved[pb.name]
        pb.rotation_mode = mode
        pb.rotation_quaternion = q
        pb.rotation_euler = e
        pb.location = l
    _upd()
    rig[key] = data
    if cache:
        try:
            os.makedirs(os.path.dirname(cache), exist_ok=True)
            with open(cache, 'w') as fh:
                json.dump(data, fh)
        except OSError:
            pass
    return rig[key]


GRIP_KEYS = ('handle_r', 'grip_u', 'grip_clear', 'contact_gap', 'mcp_max', 'grip_iters', 'thumb_mix', 'thumb_lift',
             'preserve_volume')
CACHE_DIR = os.environ.get('STAGING_CACHE', os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                                                         'out', 'v2', 'staging', 'cache'))


def _grip_cache_path(rig, body, P):
    """On-disk cache file for the grip solve, keyed by the hand geometry and grip parameters
    (set env STAGING_CACHE='' to disable)."""
    if not CACHE_DIR or body is None:
        return None
    h = hashlib.md5()
    h.update(b'grip-v9')
    h.update(str(len(body.data.vertices)).encode())
    for b in rig.data.bones:
        if b.name.startswith(('finger', 'metacarpal', 'wrist')):
            h.update(('%s %.4f %.4f %.4f %.4f %.4f %.4f' % ((b.name,) + tuple(b.head_local) + tuple(b.tail_local))).encode())
    co = np.empty(len(body.data.vertices) * 3)
    body.data.vertices.foreach_get('co', co)
    h.update(np.round(co[::97], 4).tobytes())
    h.update(repr([P[k] for k in GRIP_KEYS]).encode())
    return os.path.join(CACHE_DIR, 'grip_%s.json' % h.hexdigest()[:16])


def grip_matrix(rig, s, params=None):
    """Armature-space matrix of the handle frame (X = handle axis, Y = palm normal) for hand s."""
    g = rig['stg_grip_v9']
    loc = Matrix([g['grip_' + s][i * 4:(i + 1) * 4] for i in range(4)])
    pb = rig.pose.bones[f'wrist.{s}']
    return pb.matrix @ loc


# --------------------------------------------------------------------------------------------
# the pose
# --------------------------------------------------------------------------------------------
def _foot_ankle_height(rig, body, s, pitch):
    """Height of the ankle joint above the lowest foot point when the foot is plantarflexed by
    `pitch` deg (toes counter-rotated flat). Rest mesh based, cached on the rig."""
    key = f'stg_ankle_{s}_{int(round(pitch * 10))}'
    if key in rig:
        return rig[key]
    ank = np.array(_rest_head(rig, f'foot.{s}'))
    if body is None:
        h = 0.072 + 0.0011 * pitch
    else:
        M = _masks(body)
        V = np.array([v.co for v in body.data.vertices])
        F = V[M['footonly_' + s]] - ank
        T = V[M['toes_' + s]]
        th = math.radians(pitch)
        c, sn = math.cos(th), math.sin(th)
        Rx = np.array([[1, 0, 0], [0, c, -sn], [0, sn, c]])
        zf = (F @ Rx.T)[:, 2].min()
        # toes: rotate with the foot about the ankle, then back about their MTP joint (stay flat)
        mtp = np.array(_rest_head(rig, f'toe3-1.{s}')) - ank
        Tm = (T - ank) - mtp
        zt = ((Tm @ Rx.T @ Rx) + mtp @ Rx.T)[:, 2].min()
        h = -min(zf, zt)
    rig[key] = float(h)
    return rig[key]


def _pose_legs(rig, body, P):
    for s, sx in SIDES:
        H = rig.pose.bones[f'upperleg01.{s}'].head.copy()
        hip_r = _rest_head(rig, f'upperleg01.{s}')
        knee_r = _rest_head(rig, f'lowerleg01.{s}')
        ank_r = _rest_head(rig, f'foot.{s}')
        a = (knee_r - hip_r).length
        b = (ank_r - knee_r).length
        out, fwd = P['ankle_' + s]
        pitch = P['foot_pitch_' + s]
        ankle_h = _foot_ankle_height(rig, body, s, pitch)
        z_floor = H.z - P['hip_h'] - (H.z - P['_hip_rest_z'])
        A = Vector((H.x + sx * out, H.y - fwd, z_floor + ankle_h))
        pole = Vector(P['knee_pole_' + s])
        pole.x *= sx
        K, _ = _two_bone_ik(H, A, a, b, pole)
        thigh0 = (knee_r - hip_r).normalized()
        shin0 = (ank_r - knee_r).normalized()
        # rest knee is almost straight: use the anatomical flexion axis (+x) as the rest hinge
        hinge0 = Vector((1.0, 0.0, 0.0))
        hinge0 = (hinge0 - thigh0 * hinge0.dot(thigh0)).normalized()
        thigh1 = (K - H).normalized()
        shin1 = (A - K).normalized()
        hinge1 = thigh1.cross(shin1).normalized()
        Rt = _map(thigh0, hinge0, thigh1, hinge1)
        _set_matrix(rig, f'upperleg01.{s}', Rt @ _rest(rig, f'upperleg01.{s}').to_3x3(), H)
        _upd()
        hinge0s = (Vector((1.0, 0.0, 0.0)) - shin0 * shin0.x).normalized()
        Rs = _map(shin0, hinge0s, shin1, hinge1)
        kh = rig.pose.bones[f'lowerleg01.{s}'].head.copy()
        _set_matrix(rig, f'lowerleg01.{s}', Rs @ _rest(rig, f'lowerleg01.{s}').to_3x3(), kh)
        _upd()
        # foot: yawed, plantarflexed by `pitch`; toes counter-rotated so they lie flat
        fh = rig.pose.bones[f'foot.{s}'].head.copy()
        yaw = Matrix.Rotation(math.radians(P['foot_yaw_' + s]), 3, 'Z')
        pit = Matrix.Rotation(math.radians(pitch), 3, 'X')
        _set_matrix(rig, f'foot.{s}', yaw @ pit @ _rest(rig, f'foot.{s}').to_3x3(), fh)
        _upd()
        if pitch:
            lat = yaw @ Vector((1, 0, 0))
            for t in range(1, 6):
                _rot_world(rig, f'toe{t}-1.{s}', lat, -pitch, upd=False)
            _upd()


def _pose_spine(rig, P, k):
    # compensate the pelvis tilt in the lumbar spine so the torso stays upright
    le = _lerp(P['lumbar_ext'][0], P['lumbar_ext'][1], k)
    _rot_world(rig, 'spine04', (1, 0, 0), -P['pelvis_tilt'] * 0.5 + le * 0.5)
    _rot_world(rig, 'spine03', (1, 0, 0), -P['pelvis_tilt'] * 0.5 + le * 0.5)
    ce = _lerp(P['chest_ext'][0], P['chest_ext'][1], k)
    _rot_world(rig, 'spine02', (1, 0, 0), ce)
    # head: slight forward, turned toward the character's left
    nf = _lerp(P['neck_flex'], P.get('neck_flex_top', P['neck_flex']), k)
    _rot_world(rig, 'neck01', (1, 0, 0), nf * 0.5)
    _rot_world(rig, 'neck02', (1, 0, 0), nf * 0.5)
    yaw = _lerp(P['head_yaw'], P['head_yaw_top'], k)
    _rot_world(rig, 'neck02', (0, 0, 1), yaw * 0.4)
    hf = _lerp(P['head_flex'], P.get('head_flex_top', P['head_flex']), k)
    _rot_world(rig, 'head', (1, 0, 0), hf)
    _rot_world(rig, 'head', (0, 0, 1), yaw * 0.6)


def _pose_arms(rig, P, k, grip=None):
    res = {}
    for s, sx in SIDES:
        _rot_world(rig, f'clavicle.{s}', (0, -sx, 0), _lerp(*P['clav_elev'], k))
        # scapular upward rotation: about the normal of the scapular plane (turned scap_plane deg forward)
        sp = math.radians(P['scap_plane'])
        # axis = scapular-plane normal, mirrored per side so that + always lifts the lateral end (the
        # earlier (-sx*sin, -cos) axis rotated the right scapula DOWNWARD: broken near shoulder overhead)
        _rot_world(rig, f'shoulder01.{s}', (-math.sin(sp), -sx * math.cos(sp), 0), _lerp(*P['shoulder_elev'], k))
        S = rig.pose.bones[f'upperarm01.{s}'].head.copy()
        E0 = _rest_head(rig, f'lowerarm01.{s}')
        W0 = _rest_head(rig, f'wrist.{s}')
        S0 = _rest_head(rig, f'upperarm01.{s}')
        a = (E0 - S0).length
        b = (W0 - E0).length
        ub = Vector(P['ua_bot'])
        ua_b = Vector((sx * ub.x, -ub.y, ub.z)).normalized()
        fb = Vector(P['fa_bot'])
        fa_b = Vector((sx * fb.x, -fb.y, fb.z)).normalized()
        W_bot = S + ua_b * a + fa_b * b
        L = (a + b) * P['top_ext']
        dx, dy = P['top_out'], P['top_fwd']
        W_top = S + Vector((sx * dx, -dy, math.sqrt(max(L * L - dx * dx - dy * dy, 0.0))))
        W = W_bot.lerp(W_top, k)
        pole = Vector(P['elbow_pole'])
        pole = Vector((sx * pole.x, pole.y, pole.z))
        E, v = _two_bone_ik(S, W, a, b, pole)
        ua1 = (E - S).normalized()
        fa1 = (W - E).normalized()
        if (W - S).length > (a + b) * 0.999:
            W = E + fa1 * b
        hinge1 = v.cross((W - S).normalized()).normalized()
        ua0 = (E0 - S0).normalized()
        fa0 = (W0 - E0).normalized()
        hinge0 = ua0.cross(fa0).normalized()
        # check orientation consistency (positive flexion): hinge0 ~ ua0 x fa0, hinge1 ~ -(u x v) = v x u
        R_ua = _map(ua0, hinge0, ua1, hinge1)
        _set_matrix(rig, f'upperarm01.{s}', R_ua @ _rest(rig, f'upperarm01.{s}').to_3x3(), S)
        _upd()
        R_fa = _map(fa0, hinge0, fa1, hinge1)
        Eh = rig.pose.bones[f'lowerarm01.{s}'].head.copy()
        _set_matrix(rig, f'lowerarm01.{s}', R_fa @ _rest(rig, f'lowerarm01.{s}').to_3x3(), Eh)
        _upd()
        # hand: neutral wrist, palm facing forward (-y), slight extension
        u0, n0, a0 = _hand_frame_rest(rig, s, sx)
        ext = math.radians(_lerp(P['wrist_ext'][0], P['wrist_ext'][1], k))
        # palm faces forward; db_yaw turns the outer plate ends backward (palms slightly outward)
        # per side: db_yaw_<s> overrides db_yaw (the far hand turns the other way, so that its inner plate
        # does not hide the fist from the 3/4 hero camera)
        dy_ = P.get('db_yaw_' + s) or P['db_yaw']
        fwd = Matrix.Rotation(math.radians(sx * _lerp(*dy_, k)), 3, 'Z') @ Vector((0, -1, 0))
        n1 = (fwd - fa1 * fwd.dot(fa1)).normalized()
        a1 = (fa1.cross(n1) if sx > 0 else n1.cross(fa1)).normalized()
        # extension: rotate u/n about the across axis so the knuckles tilt back (away from the palm)
        qe = Quaternion(a1, -ext if sx > 0 else ext)
        u1 = (qe @ fa1).normalized()
        n1 = (qe @ n1).normalized()
        R_h = _map(u0, n0, u1, n1)
        R_hand = R_h @ _rest(rig, f'wrist.{s}').to_3x3()
        # forearm pronation/supination: twist between the forearm's current wrist frame and the target
        cur = rig.pose.bones[f'wrist.{s}'].matrix.to_3x3()
        q = (R_hand @ cur.inverted()).to_quaternion()
        # swing-twist: twist about fa1
        vq = Vector((q.x, q.y, q.z))
        proj = fa1 * vq.dot(fa1)
        tw = Quaternion((q.w, proj.x, proj.y, proj.z)).normalized()
        ang = tw.angle if Vector((tw.x, tw.y, tw.z)).dot(fa1) >= 0 else -tw.angle
        if ang > math.pi:
            ang -= 2 * math.pi
        sp = P['forearm_twist_split']
        _rot_world(rig, f'lowerarm01.{s}', fa1, math.degrees(ang * sp))
        _rot_world(rig, f'lowerarm02.{s}', fa1, math.degrees(ang * P.get('forearm_twist_mid', 1 - sp)))
        Wh = rig.pose.bones[f'wrist.{s}'].head.copy()
        _set_matrix(rig, f'wrist.{s}', R_hand, Wh)
        _upd()
        # radial/ulnar deviation (about the palm normal) so the dumbbell handle stays level
        if grip is not None and P['level_db']:
            G = rig.pose.bones[f'wrist.{s}'].matrix @ grip[s]
            gx = G.col[0].to_3d().normalized()
            nn = G.col[1].to_3d().normalized()
            h = Vector((gx.x, gx.y, 0.0))
            h = (h - nn * h.dot(nn))
            if h.length > 1e-6:
                h.normalize()
                if h.dot(gx) < 0:
                    h = -h
                dev = gx.angle(h) * (1 if gx.cross(h).dot(nn) > 0 else -1)
                dev = max(-math.radians(25), min(math.radians(25), dev * P['level_db']))
                _rot_world(rig, f'wrist.{s}', nn, math.degrees(dev))
        res[s] = dict(shoulder=S, elbow=E, wrist=Wh, twist_deg=math.degrees(ang))
    return res


def _apply_grip(rig, g):
    for s, _ in SIDES:
        for bn, q in g['rot_' + s].items():
            pb = rig.pose.bones[bn]
            pb.rotation_mode = 'QUATERNION'
            pb.rotation_quaternion = q
    _upd()


def pose_press(body, rig, k, params=None):
    """Pose the seated dumbbell press at k (0 = bottom, dumbbells at ear level; 1 = lockout).
    Positions are interpolated linearly in k (apply easing when sampling an animation).
    Legs straddle a flat bench (assumes the bench long axis along armature y), spine upright with a
    slight lumbar arch, head turned toward the character's left, arms by 2-bone IK with a
    consistent elbow hinge, forearm pronation split over the two forearm bones, wrists neutral,
    fingers + thumb wrapped around a handle (power grip). Returns per-side info
    {'L'/'R': {shoulder, elbow, wrist, grip (4x4, armature space)}}."""
    P = _p(params)
    k = float(min(1.0, max(0.0, k)))
    if body is not None and 'Armature' in body.modifiers:
        body.modifiers['Armature'].use_deform_preserve_volume = bool(P['preserve_volume'])
    g = _ensure_grip(rig, body, P)
    _reset(rig)
    P['_hip_rest_z'] = _rest_head(rig, 'upperleg01.L').z
    _rot_world(rig, 'root', (1, 0, 0), P['pelvis_tilt'])
    _pose_legs(rig, body, P)
    _pose_spine(rig, P, k)
    loc = {}
    for s_, _ in SIDES:
        loc[s_] = Matrix([g['grip_' + s_][i * 4:(i + 1) * 4] for i in range(4)])
    res = _pose_arms(rig, P, k, loc)
    _apply_grip(rig, g)
    _drive_correctives(body, k)
    for s, _ in SIDES:
        res[s]['grip'] = grip_matrix(rig, s)
    return res


# --------------------------------------------------------------------------------------------
# dumbbells on the hands
# --------------------------------------------------------------------------------------------
def place_dumbbells(rig, dbs, params=None):
    """Put each dumbbell's handle inside the closed fist (handle axis = hand's index->pinky axis,
    roughly parallel to the shoulder line) and parent it to the wrist bone, so it follows every
    later pose_press() call. dbs: {'L': obj, 'R': obj}. Returns dbs."""
    if 'stg_grip_v9' not in rig:
        _ensure_grip(rig, None, _p(params))
    _upd()
    for s, sx in SIDES:
        db = dbs[s]
        g = rig['stg_grip_v9']
        loc = Matrix([g['grip_' + s][i * 4:(i + 1) * 4] for i in range(4)])
        pb = rig.pose.bones[f'wrist.{s}']
        # dumbbell local X = handle axis; for the right hand the index->pinky axis points to -x,
        # flip so both dumbbells keep a consistent (mirror-free) orientation
        flip = Matrix.Identity(4) if sx > 0 else Matrix.Rotation(math.pi, 4, 'Z')
        db.parent = rig
        db.parent_type = 'BONE'
        db.parent_bone = pb.name
        db.matrix_parent_inverse = Matrix.Identity(4)
        # bone parenting is relative to the bone TAIL in the bone's pose frame
        L = rig.data.bones[pb.name].length
        db.matrix_basis = Matrix.Translation((0, -L, 0)) @ loc @ flip
    _upd()
    return dbs


# --------------------------------------------------------------------------------------------
# evaluation helpers
# --------------------------------------------------------------------------------------------
def evaluated_points(obj, step=1, deform_only=False):
    """World-space vertex positions of the evaluated object. deform_only: evaluate with only the
    Armature modifier enabled (vertex order = base mesh, so vertex-group masks apply)."""
    saved = []
    if deform_only:
        for m in obj.modifiers:
            if m.type != 'ARMATURE' and m.show_viewport:
                saved.append(m)
                m.show_viewport = False
        if saved:
            _upd()
    dg = bpy.context.evaluated_depsgraph_get()
    e = obj.evaluated_get(dg)
    me = e.to_mesh()
    n = len(me.vertices)
    co = np.empty(n * 3)
    me.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)[::step]
    mw = np.array(e.matrix_world)
    e.to_mesh_clear()
    for m in saved:
        m.show_viewport = True
    if saved:
        _upd()
    return co @ mw[:3, :3].T + mw[:3, 3]


def _group_mask(body, names, thr=0.3):
    idx = {body.vertex_groups[n].index for n in names if n in body.vertex_groups}
    w = np.zeros(len(body.data.vertices))
    for v in body.data.vertices:
        for g in v.groups:
            if g.group in idx:
                w[v.index] += g.weight
    return w > thr


def _masks(body):
    if '_stg_masks2' in body:
        return {k: np.array(v, dtype=bool) for k, v in body['_stg_masks2'].items()}
    m = {}
    for s, _ in SIDES:
        hand = [f'wrist.{s}'] + [f'finger{i}-{j}.{s}' for i in range(1, 6) for j in (1, 2, 3)] + \
               [f'metacarpal{i}.{s}' for i in range(1, 5)]
        m['hand_' + s] = _group_mask(body, hand, 0.5)
        m['fingers_' + s] = _group_mask(body, [f'finger{i}-{j}.{s}' for i in range(1, 6) for j in (1, 2, 3)], 0.5)
        toes = [f'toe{i}-{j}.{s}' for i in range(1, 6) for j in (1, 2, 3)]
        m['foot_' + s] = _group_mask(body, [f'foot.{s}'] + toes, 0.5)
        m['footonly_' + s] = _group_mask(body, [f'foot.{s}'], 0.5)
        m['toes_' + s] = _group_mask(body, toes, 0.5)
    body['_stg_masks2'] = {k: v.tolist() for k, v in m.items()}
    return m


def check_contacts(body, rig, stage):
    """Numeric checks on the evaluated mesh at the current pose. Returns a dict of metrics:
    hand_pen_L/R: number of hand vertices inside the handle cylinder (should be 0),
    hand_gap_L/R: min skin distance to the handle surface (m),
    finger_contact_L/R: fraction of finger vertices within 4 mm of the handle surface,
    seat_pen: body verts inside the pad box, seat_gap: lowest body point over the pad minus pad top,
    feet_min_L/R: lowest sole z, feet_flat_L/R: spread of the 30 lowest sole z values,
    bench_pen: body verts inside any bench frame part bbox (posts/feet)."""
    V = evaluated_points(body, deform_only=True)
    M = _masks(body)
    out = {}
    for s, _ in SIDES:
        db = stage['dumbbells'][s]
        mw = db.matrix_world
        c = np.array(mw.translation)
        ax = np.array(mw.col[0][:3])
        ax /= np.linalg.norm(ax)
        hr = db['handle_r']
        H = V[M['hand_' + s]]
        rel = H - c
        along = rel @ ax
        rad = np.linalg.norm(rel - np.outer(along, ax), axis=1)
        on = np.abs(along) < db['handle_len'] / 2
        out['hand_pen_' + s] = int(((rad < hr - 0.0005) & on).sum())
        out['hand_gap_' + s] = float((rad[on] - hr).min()) if on.any() else None
        F = V[M['fingers_' + s]]
        rel = F - c
        along = rel @ ax
        rad = np.linalg.norm(rel - np.outer(along, ax), axis=1)
        out['finger_contact_' + s] = float(((rad - hr) < 0.004).mean())
        # plates vs body (other than the hand): any body vertex inside a disc volume
        R = db['disc_r']
        rel = V - c
        along = rel @ ax
        rad = np.linalg.norm(rel - np.outer(along, ax), axis=1)
        inside = (np.abs(along) > db['handle_len'] / 2) & (np.abs(along) < db['half_len']) & (rad < R)
        out['plate_pen_' + s] = int(inside.sum())
        Fz = V[M['foot_' + s]][:, 2]
        low = np.sort(Fz)[:30]
        out['feet_min_' + s] = float(low[0])
        out['feet_flat_' + s] = float(low[-1] - low[0])
    bench = stage['bench']
    top = stage['pad_top']
    hw, hl = bench['pad_half']
    bm = bench.matrix_world.inverted()
    Vb = V @ np.array(bm)[:3, :3].T + np.array(bm)[:3, 3]
    over = (np.abs(Vb[:, 0]) < hw) & (np.abs(Vb[:, 1]) < hl)
    out['seat_pen'] = int((over & (Vb[:, 2] < top - 0.001) & (Vb[:, 2] > 0.0)).sum())
    out['seat_gap'] = float(Vb[over, 2].min() - top) if over.any() else None
    # frame parts: posts and feet boxes (bench local)
    hl_in = hl - stage['bench_inset']
    pen = 0
    for sy in (-1, 1):
        y = sy * hl_in
        pen += int(((np.abs(Vb[:, 0]) < 0.24) & (np.abs(Vb[:, 1] - y) < 0.03) & (Vb[:, 2] < 0.065)).sum())
        pen += int(((np.abs(Vb[:, 0]) < 0.045) & (np.abs(Vb[:, 1] - y) < 0.03) & (Vb[:, 2] < top)).sum())
    pen += int(((np.abs(Vb[:, 0]) < 0.03) & (np.abs(Vb[:, 1]) < hl_in) & (np.abs(Vb[:, 2] - 0.17) < 0.025)).sum())
    out['bench_pen'] = pen
    # clearance: head/jaw vs the upper arms (>= 2 cm wanted), feet vs the bench frame (>= 1 cm wanted)
    try:
        from mathutils.kdtree import KDTree
        from mathutils.bvhtree import BVHTree
        if 'head_arm' not in M:
            hm = _group_mask(body, ['head', 'neck03'], 0.5)
            M['head_arm'] = hm
            for s, _ in SIDES:
                M['uarm_' + s] = _group_mask(body, [f'upperarm01.{s}', f'upperarm02.{s}'], 0.5)
        Hh = V[M['head_arm']][::2]
        for s, _ in SIDES:
            A = V[M['uarm_' + s]][::2]
            kd = KDTree(len(A))
            for i, p in enumerate(A):
                kd.insert(p.tolist(), i)
            kd.balance()
            out['head_arm_' + s] = float(min(kd.find(p.tolist())[2] for p in Hh))
        dg = bpy.context.evaluated_depsgraph_get()
        bvh = BVHTree.FromObject(bench, dg)
        bmw = np.array(bench.matrix_world)
        for s, _ in SIDES:
            F = V[M['foot_' + s]][::2] @ np.array(bm)[:3, :3].T + np.array(bm)[:3, 3]  # bench local
            dmin = 9.0
            for p in F:
                r = bvh.find_nearest(Vector(p.tolist()), 0.2)
                if r[0] is not None:
                    dmin = min(dmin, r[3])
            out['foot_bench_' + s] = float(dmin)
    except Exception as e:  # diagnostics only
        out['clearance_error'] = str(e)
    return out


# --------------------------------------------------------------------------------------------
# v3: pose-space corrective for the top of the shoulder at lockout
# --------------------------------------------------------------------------------------------
# Shape keys named 'stg_k2_*' are driven by pose_press(): value = k^2 (0 at the bottom, 1 at lockout).
CORR_PREFIX = 'stg_k2_'
# shape keys other pipelines drive from k (name -> exponent), set to their lockout values while solving
_OTHER_KEYS = {'delt_bulge': 1, 'axilla': 2, 'pec_flat': 2}


def _vertex_weights(body, names):
    """Dense (n_verts x len(names)) weight matrix for the given vertex groups."""
    idx = {body.vertex_groups[n].index: j for j, n in enumerate(names) if n in body.vertex_groups}
    W = np.zeros((len(body.data.vertices), len(names)))
    for v in body.data.vertices:
        for g in v.groups:
            j = idx.get(g.group)
            if j is not None:
                W[v.index, j] = g.weight
    return W


def _smooth01(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def add_shoulder_corrective(body, rig, P, k=1.0, iters=4, name=CORR_PREFIX + 'shoulder'):
    """At full overhead elevation the skin on top of the shoulder (upper trapezius / supraspinatus / top of the
    deltoid) follows the humerus and is pulled up beside the jaw as a smooth web between the neck and the arm
    (the 'bulky shoulder' / 'head sunk between the shoulders' look). This bakes a corrective shape key so that,
    at lockout, those vertices land where they would be if `sc_transfer` of their upperarm01 weight followed the
    shoulder girdle (shoulder01) instead. Only the superior / medial side of the gleno-humeral joint is affected
    (fades out along the arm and with distance); the axilla and the deltoid on the arm are left alone.
    The rest-space offsets are solved by iterating the evaluated (Armature-only) deformation, so they are exact
    for the pose at k (DQS included). Driven by pose_press: value = k^2."""
    if body is None or not P.get('shoulder_corrective', True):
        return None
    t0 = __import__('time').time()
    me = body.data
    n = len(me.vertices)
    if me.shape_keys is None:
        body.shape_key_add(name='Basis', from_mix=False)
    kbs = me.shape_keys.key_blocks
    if name in kbs:
        body.shape_key_remove(kbs[name])
    basis = np.empty(n * 3)
    kbs[0].data.foreach_get('co', basis)
    basis = basis.reshape(-1, 3)
    names = []
    for s, _ in SIDES:
        names += [f'upperarm01.{s}', f'shoulder01.{s}']
    W = _vertex_weights(body, names)
    transfer = P.get('sc_transfer', 0.65)
    r0, r1 = P.get('sc_r', (0.05, 0.15))
    ax0, ax1 = P.get('sc_axial', (0.01, 0.08))
    pose_press(body, rig, k, P)
    saved = {}
    for kb in kbs:
        if kb.name in _OTHER_KEYS:
            saved[kb.name] = kb.value
            kb.value = k ** _OTHER_KEYS[kb.name]
    _upd()
    # desired extra displacement (armature space) from moving weight upperarm01 -> shoulder01 (LBS)
    D = np.zeros((n, 3))
    F = np.zeros(n)
    for j, (s, sx) in enumerate(SIDES):
        ua, sh = f'upperarm01.{s}', f'shoulder01.{s}'
        B = rig.data.bones
        gh = np.array(B[ua].head_local)
        a = np.array(B[ua].tail_local) - gh
        a /= np.linalg.norm(a)                       # rest arm axis (lateral-down, A pose)
        up = np.array([0.0, 0.0, 1.0]) - a * a[2]
        up /= np.linalg.norm(up)                     # perpendicular to the arm, pointing up/medial
        d = basis - gh
        t = d @ a                                    # along the arm (+ = toward the elbow)
        u = d @ up                                   # above (+) / below (-) the arm axis
        r = np.linalg.norm(d, axis=1)
        f = (1 - _smooth01((t - ax0) / (ax1 - ax0))) * _smooth01((u + 0.01) / 0.03) * (1 - _smooth01((r - r0) / (r1 - r0)))
        f *= (sx * basis[:, 0] > 0.02)               # never cross the midline
        f *= transfer
        w_ua = W[:, 2 * j]
        dw = w_ua * f
        sel = dw > 1e-4
        if not sel.any():
            continue
        Mua = np.array(rig.pose.bones[ua].matrix @ B[ua].matrix_local.inverted())
        Msh = np.array(rig.pose.bones[sh].matrix @ B[sh].matrix_local.inverted())
        V4 = np.c_[basis[sel], np.ones(sel.sum())]
        D[sel] += dw[sel, None] * ((V4 @ Msh.T)[:, :3] - (V4 @ Mua.T)[:, :3])
        F = np.maximum(F, f)
    sel = np.nonzero(np.linalg.norm(D, axis=1) > 1e-5)[0]
    sk = body.shape_key_add(name=name, from_mix=False)
    sk.value = 1.0
    _upd()
    target = evaluated_points(body, deform_only=True)[sel] + D[sel] @ np.array(rig.matrix_world)[:3, :3].T
    off = np.zeros((len(sel), 3))

    def _set(o):
        co = basis.copy()
        co[sel] += o
        sk.data.foreach_set('co', co.ravel())
        me.update()
        _upd()
        return evaluated_points(body, deform_only=True)[sel]
    # exact per-vertex Jacobian of the (DQS) skinning by finite differences: each vertex's posed position
    # depends only on its own rest position, so 3 evaluations give all 3x3 blocks
    eps = 0.002
    p0 = _set(off)
    err = np.linalg.norm(target - p0, axis=1).max()
    J = np.zeros((len(sel), 3, 3))
    for c in range(3):
        e = np.zeros(3)
        e[c] = eps
        J[:, :, c] = (_set(off + e) - p0) / eps
    cur = p0
    for it in range(iters):
        res = target - cur
        off += np.linalg.solve(J, res[:, :, None])[:, :, 0]
        cur = _set(off)
    cur = evaluated_points(body, deform_only=True)[sel]
    err2 = np.linalg.norm(target - cur, axis=1).max()
    for kb_name, v in saved.items():
        kbs[kb_name].value = v
    sk.value = k * k
    body['stg_corr_' + name] = dict(n=int(len(sel)), max_disp=float(np.linalg.norm(D, axis=1).max()),
                                    err0=float(err), err=float(err2))
    print('[staging_v3] shoulder corrective: %d verts, max shift %.1f mm, residual %.2f -> %.2f mm, %.1f s'
          % (len(sel), 1000 * np.linalg.norm(D, axis=1).max(), 1000 * err, 1000 * err2,
             __import__('time').time() - t0), flush=True)
    return sk


def _drive_correctives(body, k):
    if body is None or body.data.shape_keys is None:
        return
    for kb in body.data.shape_keys.key_blocks:
        if kb.name.startswith(CORR_PREFIX):
            kb.value = k * k


# --------------------------------------------------------------------------------------------
# stage
# --------------------------------------------------------------------------------------------
def head_landmarks(body, rig):
    """Rest-mesh head landmarks (armature space): head top point, chin point, head height (m). Cached."""
    if 'stg_head_lm' in body:
        d = body['stg_head_lm']
        return Vector(d['top']), Vector(d['chin']), float(d['h'])
    V = np.empty(len(body.data.vertices) * 3)
    body.data.vertices.foreach_get('co', V)
    V = V.reshape(-1, 3)
    nz = rig.data.bones['head'].head_local.z
    top = V[np.argmax(V[:, 2])]
    face = V[(np.abs(V[:, 0]) < 0.02) & (V[:, 2] > nz - 0.12) & (V[:, 2] < nz + 0.05)]
    fy = face[:, 1].min()
    ch = face[face[:, 1] < fy + 0.04]
    chin = ch[np.argmin(ch[:, 2])]
    body['stg_head_lm'] = dict(top=top.tolist(), chin=chin.tolist(), h=float(top[2] - chin[2]))
    return Vector(top.tolist()), Vector(chin.tolist()), float(top[2] - chin[2])


def gh_below_chin(body, rig):
    """Current pose: mean height of the gleno-humeral joints below the chin, in head heights (+ = below)."""
    _, chin, h = head_landmarks(body, rig)
    hb = rig.pose.bones['head']
    c = hb.matrix @ rig.data.bones['head'].matrix_local.inverted() @ chin
    gz = sum(rig.pose.bones[f'upperarm01.{s}'].head.z for s, _ in SIDES) / 2
    return (c.z - gz) / h


def calibrate_girdle(body, rig, P, k=1.0):
    """Scale the lockout shoulder-girdle elevation (clav_elev[1], shoulder_elev[1]) so that at k the GH joints
    sit P['gh_below_chin'] head heights below the chin (Hevy: ~0.1). Bodies differ in neck length, so fixed
    angles shrug a short-necked body (v2) and sink a long-necked one (v3). Bisection on bones only (fast)."""
    target = P.get('gh_below_chin')
    if body is None or target is None:
        return P
    c0, s0 = P['clav_elev'], P['shoulder_elev']
    lo, hi = 0.3, 1.8
    with _ArmatureOff(body):
        for _ in range(14):
            t = (lo + hi) / 2
            Q = dict(P, clav_elev=(c0[0], c0[0] + (c0[1] - c0[0]) * t), shoulder_elev=(s0[0], s0[0] + (s0[1] - s0[0]) * t))
            pose_press(body, rig, k, Q)
            if gh_below_chin(body, rig) > target:
                lo = t      # GH too low -> more elevation
            else:
                hi = t
    t = (lo + hi) / 2
    P['clav_elev'] = (c0[0], round(c0[0] + (c0[1] - c0[0]) * t, 2))
    P['shoulder_elev'] = (s0[0], round(s0[0] + (s0[1] - s0[0]) * t, 2))
    print('[staging_v3] girdle calibrated: clav_elev %s shoulder_elev %s (GH %.2f head below the chin)'
          % (P['clav_elev'], P['shoulder_elev'], target), flush=True)
    return P


def build_stage(body, rig, params=None, bench_front=0.60, bench_yaw=10.0, bench_kw=None, iterations=3):
    """Create the flat bench and two plate dumbbells, pose the body, and place everything so that
    the glutes rest on the pad top (no intersection) and the soles are on z = 0.
    The character faces -y and straddles the bench; the bench long axis is rotated `bench_yaw` deg
    about z (front end turned toward the character's left, so the far thigh lies along it) and the
    pad front end is `bench_front` m in front of the hip joints along that axis. The hip height
    is iterated so the pad top lands at bench_kw['top'] (default 0.44 m).
    Also samples the bottom/mid/top poses to store the union bounding points for setup_camera().
    Leaves the rig at k=0. Returns dict(bench, dumbbells={'L','R'}, pad_top, rig_location,
    seat_point, facing=(0,-1,0), bench_yaw, subject_points (N x 3 world, union of poses + bench),
    bbox_min, bbox_max, params)."""
    P = _p(params)
    calibrate_girdle(body, rig, P)
    bench_kw = dict(bench_kw or {})
    target_top = bench_kw.get('top', 0.44)
    length = bench_kw.get('length', 1.2)
    inset = bench_kw.get('inset', 0.13)
    hw = bench_kw.get('width', 0.28) / 2
    yr = math.radians(bench_yaw)
    cy, sy_ = math.cos(yr), math.sin(yr)
    rig.location = (0.0, 0.0, 0.0)
    _upd()
    for it in range(iterations):
        pose_press(body, rig, 0.0, P)
        V = evaluated_points(body, deform_only=True)
        M = _masks(body)
        feet = np.concatenate([V[M['foot_L']], V[M['foot_R']]])
        z_floor = feet[:, 2].min()
        hip = (np.array(rig.pose.bones['upperleg01.L'].head) + np.array(rig.pose.bones['upperleg01.R'].head)) / 2
        # bench-local coordinates (origin under the hip centre, local -y = bench front)
        d = V[:, :2] - hip[:2]
        xl = d[:, 0] * cy + d[:, 1] * sy_
        yl = -d[:, 0] * sy_ + d[:, 1] * cy
        over = (np.abs(xl) < hw) & (yl > -bench_front) & (yl < length - bench_front) & (V[:, 2] < hip[2] + 0.05)
        seat = V[over][:, 2].min()
        pad_top = seat - z_floor
        if abs(pad_top - target_top) < 0.003:
            break
        P['hip_h'] += target_top - pad_top
    rig.location = (0.0, 0.0, -z_floor)
    _upd()
    pad_top = float(seat - z_floor - 0.0015)
    bench_kw['top'] = pad_top
    bench = make_flat_bench(**bench_kw)
    c_local = Vector((0.0, -bench_front + length / 2, 0.0))
    rot = Matrix.Rotation(yr, 3, 'Z')
    bench.location = Vector((hip[0], hip[1], 0.0)) + rot @ c_local
    bench.rotation_euler = (0.0, 0.0, yr)
    _upd()
    dbs = {s: make_plate_dumbbell('Dumbbell_' + s) for s, _ in SIDES}
    place_dumbbells(rig, dbs, P)
    add_shoulder_corrective(body, rig, P)
    stage = dict(bench=bench, dumbbells=dbs, pad_top=pad_top, rig_location=tuple(rig.location),
                 seat_point=(float(hip[0]), float(hip[1]), pad_top), facing=(0.0, -1.0, 0.0),
                 bench_yaw=bench_yaw, bench_inset=inset, params=P)
    # 2) union of the bottom and top poses for the camera framing
    pts = []
    for k in (0.0, 0.5, 1.0):
        pose_press(body, rig, k, P)
        pts.append(evaluated_points(body, step=7))
        for s, _ in SIDES:
            pts.append(evaluated_points(dbs[s], step=3))
    pts.append(evaluated_points(bench, step=1))
    pts = np.concatenate(pts)
    pose_press(body, rig, 0.0, P)
    stage['subject_points'] = pts
    stage['bbox_min'] = pts.min(axis=0)
    stage['bbox_max'] = pts.max(axis=0)
    bpy.context.scene['stg_points'] = pts[::3].ravel().tolist()
    return stage


# --------------------------------------------------------------------------------------------
# camera
# --------------------------------------------------------------------------------------------
def _project(cam, pts, scene):
    """Points (N x 3 world) -> normalized frame coords (x right, y up, 0..1 incl. lens shift)."""
    from bpy_extras.object_utils import world_to_camera_view
    # vectorized pinhole using the camera frame and view frame
    mw = np.array(cam.matrix_world)
    inv = np.linalg.inv(mw)
    pc = pts @ inv[:3, :3].T + inv[:3, 3]
    frame = [np.array(v) for v in cam.data.view_frame(scene=scene)]  # 4 corners at z = -d
    xs = [f[0] for f in frame]
    ys = [f[1] for f in frame]
    dz = -frame[0][2]
    z = -pc[:, 2]
    x = pc[:, 0] / z * dz
    y = pc[:, 1] / z * dz
    u = (x - min(xs)) / (max(xs) - min(xs))
    v = (y - min(ys)) / (max(ys) - min(ys))
    return u, v


def setup_camera(width=1080, height=1350, stage=None, yaw=42.0, lens=95.0, cam_h=1.0, pitch=5.0,
                 fill=0.94, top_margin=0.022, sensor=36.0, name='StageCam'):
    """Fixed portrait camera for the whole motion. The camera sits on the character's right-front,
    `yaw` degrees from the facing direction (so the torso faces ~yaw deg to the RIGHT of the camera
    axis and the bench's rear end recedes to frame left), at `cam_h` m (seated chest height),
    pitched down `pitch` deg, with a `lens` mm lens (full-frame equivalent on the long image side).
    Distance and lens shift are solved so the union bbox of the bottom/top poses incl. dumbbells
    and bench fills `fill` of the height with `top_margin` above the dumbbells.
    Uses stage['subject_points'] (or scene['stg_points']). Sets the render resolution and the scene
    camera; returns the camera object (cam['fill'], cam['width_fill'] report the achieved framing)."""
    sc = bpy.context.scene
    sc.render.resolution_x = width
    sc.render.resolution_y = height
    sc.render.pixel_aspect_x = sc.render.pixel_aspect_y = 1.0
    if stage is not None:
        pts = np.asarray(stage['subject_points'])
    else:
        pts = np.array(sc['stg_points']).reshape(-1, 3)
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_fit = 'AUTO'
    cd.sensor_width = sensor
    cd.clip_start = 0.1
    cd.clip_end = 100
    cam = bpy.data.objects.new(name, cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    pts = pts[np.isfinite(pts).all(axis=1)]
    lo, hi = pts.min(axis=0), pts.max(axis=0)
    ctr = (lo + hi) / 2
    yr = math.radians(yaw)
    d_xy = Vector((-math.sin(yr), -math.cos(yr), 0.0))  # from subject to camera (character's right-front)
    look = -d_xy
    rot = look.to_track_quat('-Z', 'Y').to_matrix().to_4x4()
    pitch_m = Matrix.Rotation(math.radians(-pitch), 4, rot.col[0].to_3d())
    rotm = pitch_m @ rot

    def place(D):
        cam.matrix_world = Matrix.Translation(Vector((ctr[0], ctr[1], 0.0)) + d_xy * D + Vector((0, 0, cam_h))) @ rotm
        cd.shift_x = cd.shift_y = 0.0
        _upd()
        u, v = _project(cam, pts, sc)
        return u, v

    # height fraction scales ~1/D: bisection on D
    lo_d, hi_d = 1.5, 20.0
    for _ in range(40):
        D = (lo_d + hi_d) / 2
        u, v = place(D)
        if v.max() - v.min() > fill:
            lo_d = D
        else:
            hi_d = D
    u, v = place(hi_d)
    # lens shift (in units of the larger image side) to put the top at 1 - top_margin and centre x
    big = max(width, height)
    sy = (v.max() - (1 - top_margin)) * height / big
    sx = ((u.max() + u.min()) / 2 - 0.5) * width / big
    cd.shift_x, cd.shift_y = sx, sy
    _upd()
    u, v = _project(cam, pts, sc)
    cam['fill'] = float(v.max() - v.min())
    cam['width_fill'] = float(u.max() - u.min())
    cam['distance'] = float(hi_d)
    cam['frame_v'] = (float(v.min()), float(v.max()))
    cam['frame_u'] = (float(u.min()), float(u.max()))
    return cam
