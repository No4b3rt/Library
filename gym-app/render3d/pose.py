"""Small posing toolkit: aim bone chains at directions (armature space), 2-bone IK, finger curls."""
import math

import bpy
from mathutils import Matrix, Quaternion, Vector


def upd():
    bpy.context.view_layer.update()


def head(rig, b):
    return rig.pose.bones[b].head.copy()


def tail(rig, b):
    return rig.pose.bones[b].tail.copy()


def reset(rig):
    for pb in rig.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.location = (0, 0, 0)
    upd()


def aim(rig, first, last, direction, twist=0.0):
    """Rotate bone `first` (children follow) so the chain first.head -> last.tail points along direction.
    twist: extra roll in degrees around the new direction."""
    pb = rig.pose.bones[first]
    cur = tail(rig, last) - pb.head
    d = Vector(direction).normalized()
    q = cur.normalized().rotation_difference(d)
    if twist:
        q = Quaternion(d, math.radians(twist)) @ q
    m = pb.matrix.copy()
    loc = m.to_translation()
    rot = q.to_matrix().to_4x4() @ m.to_3x3().to_4x4()
    pb.matrix = Matrix.Translation(loc) @ rot
    upd()


def rotate_world(rig, bone, axis, deg):
    """Rotate a bone about an armature-space axis through its head."""
    pb = rig.pose.bones[bone]
    m = pb.matrix.copy()
    q = Quaternion(Vector(axis).normalized(), math.radians(deg))
    pb.matrix = Matrix.Translation(m.to_translation()) @ q.to_matrix().to_4x4() @ m.to_3x3().to_4x4()
    upd()


def two_bone_ik(s, h, a, b, pole):
    """Shoulder s, hand target h, segment lengths a, b, pole direction -> elbow position."""
    s, h, pole = Vector(s), Vector(h), Vector(pole)
    d = (h - s).length
    d = min(d, (a + b) * 0.999)
    u = (h - s).normalized()
    cos_a = (a * a + d * d - b * b) / (2 * a * d)
    sin_a = math.sqrt(max(0.0, 1 - cos_a * cos_a))
    v = (pole - u * pole.dot(u)).normalized()
    return s + u * (a * cos_a) + v * (a * sin_a)


def curl_fingers(rig, side, deg, thumb_deg=None, axis=0):
    for pb in rig.pose.bones:
        n = pb.name
        if not n.endswith(side) or 'finger' not in n:
            continue
        ang = deg
        if n.startswith('finger1'):
            if thumb_deg is None:
                continue
            ang = thumb_deg
        if n.split('-')[1].startswith('1'):
            ang *= 0.7  # knuckle a bit less
        e = [0.0, 0.0, 0.0]
        e[axis] = math.radians(ang)
        pb.rotation_mode = 'XYZ'
        pb.rotation_euler = e
    upd()
