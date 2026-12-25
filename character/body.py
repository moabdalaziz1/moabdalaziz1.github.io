"""Builds the body, one outfit and what he carries, on a skeleton that matches app/scene/ragdoll.ts.

    blender --background --python character/body.py -- --outfit plaid --render out.png --glb out.glb

Units are the site's: he is about 1.5 tall and stands on z = 0. As in ragdoll.ts, "L" is the left
of the picture (x < 0), which is his own right side.
"""

import argparse
import os
import sys

import bmesh
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import head as head_module  # noqa: E402
from head import add, ball, build_head, merge, render  # noqa: E402
from sculpt import both, capsule, cut, ellipsoid, gradient, join, mesh_from, mirrored, rotate, tube  # noqa: E402

HEAD_SCALE = 0.33
HEAD_HEIGHT = 1.25

# Joints at rest: arms out to the sides, so sleeves and body don't melt together
SHOULDER = np.array([0.215, 0, 0.82])
ARM = np.array([np.sin(np.radians(48)), 0, -np.cos(np.radians(48))])
ELBOW = SHOULDER + ARM * 0.2332
HAND = ELBOW + ARM * 0.222
HIP, KNEE, FOOT = np.array([0.09, 0, 0.53]), np.array([0.105, 0, 0.3]), np.array([0.12, 0, 0.07])


def smooth(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def box(p, center, half, r):
    q = np.abs(p - np.asarray(center, float)) - (np.asarray(half, float) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


# --- Skeleton -------------------------------------------------------------------------------

def build_skeleton():
    armature = bpy.data.objects.new("body", bpy.data.armatures.new("body"))
    bpy.context.collection.objects.link(armature)
    bpy.context.view_layer.objects.active = armature
    bpy.ops.object.mode_set(mode="EDIT")

    def bone(name, a, b):
        b_ = armature.data.edit_bones.new(name)
        b_.head, b_.tail = a, b

    bone("torso", (0, 0, HIP[2]), (0, 0, 0.82))
    for tag, side in (("L", -1), ("R", 1)):
        flip = np.array([side, 1, 1])
        bone(f"upperArm{tag}", SHOULDER * flip, ELBOW * flip)
        bone(f"foreArm{tag}", ELBOW * flip, HAND * flip)
        bone(f"thigh{tag}", HIP * flip, KNEE * flip)
        bone(f"shin{tag}", KNEE * flip, FOOT * flip)
        bone(f"foot{tag}", FOOT * flip, FOOT * flip + [0, -0.1, 0])
    bpy.ops.object.mode_set(mode="OBJECT")
    return armature


def bind(obj, armature, weights):
    """`weights` maps a bone name to one number, or to one number per point."""
    for name, value in weights.items():
        group = obj.vertex_groups.new(name=name)
        values = np.broadcast_to(value, len(obj.data.vertices))
        for i in np.nonzero(values > 0.004)[0]:
            group.add([int(i)], float(values[i]), "REPLACE")
    obj.parent = armature
    obj.modifiers.new("skeleton", "ARMATURE").object = armature
    return obj


def arm_weights(points):
    result, rest = {}, np.ones(len(points))
    for tag, side in (("L", -1), ("R", 1)):
        from_shoulder = points * [side, 1, 1] - SHOULDER
        along = from_shoulder @ ARM
        # The sides of the belly are level with the arm but far below it: they stay with the torso
        below = from_shoulder @ [ARM[2], 0, -ARM[0]]
        arm = smooth(-0.045, 0.085, along) * smooth(0.15, 0.05, below) * (points[:, 0] * side > 0)
        fore = smooth(0.165, 0.3, along)
        result[f"upperArm{tag}"] = arm * (1 - fore)
        result[f"foreArm{tag}"] = arm * fore
        rest = rest - arm
    return {"torso": rest, **result}


def leg_weights(points):
    result, rest = {}, np.ones(len(points))
    # The seat stays with the hips, so he can sit on it. In front the cloth follows the thighs
    lower = 0.14 * smooth(-0.03, 0.08, points[:, 1])
    for tag, side in (("L", -1), ("R", 1)):
        leg = smooth(0.55, 0.43, points[:, 2] + lower) * smooth(-0.02, 0.02, points[:, 0] * side)
        shin = smooth(0.36, 0.24, points[:, 2])
        result[f"thigh{tag}"] = leg * (1 - shin)
        result[f"shin{tag}"] = leg * shin
        rest = rest - leg
    return {"torso": np.maximum(rest, 0), **result}


def top_weights(points):
    """Arms, and a hem that lies over the thighs when he bends his knees or sits."""
    result = arm_weights(points)
    for tag, side in (("L", -1), ("R", 1)):
        share = smooth(0.55, 0.43, points[:, 2]) * smooth(-0.09, 0.09, points[:, 0] * side) * smooth(0.08, -0.04, points[:, 1])
        result[f"thigh{tag}"] = share * result["torso"]
    result["torso"] = result["torso"] - result["thighL"] - result["thighR"]
    return result


# --- Clothes ----------------------------------------------------------------------------------

def sweater(p):
    """Oversized: it hangs straight down from wide shoulders, so he looks fit and not round."""
    m = mirrored(p)
    z = p[..., 2]
    # Boxy body, a little wider at the chest and gathered at the hem
    wide = 0.2 + 0.018 * smooth(0.55, 0.75, z) - 0.014 * smooth(0.5, 0.46, z)
    deep = 0.128 + 0.012 * smooth(0.55, 0.75, z) - 0.01 * smooth(0.5, 0.46, z)
    d = (np.sqrt((p[..., 0] / wide) ** 2 + (p[..., 1] / deep) ** 2) - 1) * deep
    d = both(d, z - 0.8, 0.06)
    d = join(d, capsule(m, (0, 0.01, 0.805), (0.19, 0, 0.795), 0.09, 0.082), 0.045)
    d = join(d, ellipsoid(m, (0.085, -0.1, 0.745), (0.088, 0.05, 0.06)), 0.045)
    # Dropped shoulders and wide sleeves that bunch up above the cuffs
    sleeve = capsule(m, SHOULDER, ELBOW, 0.09, 0.086)
    sleeve = join(sleeve, capsule(m, ELBOW, ELBOW + ARM * 0.085, 0.086, 0.09), 0.02)
    d = join(d, sleeve, 0.03)
    along = (m - SHOULDER) @ ARM
    d = d + 0.006 * np.sin(along * 88 + m[..., 1] * 12) * np.exp(-((along - 0.29) / 0.075) ** 2)
    d = d + 0.0035 * np.sin(z * 62 + np.abs(p[..., 0]) * 22) * np.exp(-((z - 0.54) / 0.06) ** 2)
    # The hem
    d = np.maximum(d, 0.44 - z)
    # Neck opening
    return cut(d, ellipsoid(p, (0, -0.06, 0.92), (0.112, 0.108, 0.12)), 0.012)


def hood(p):
    """Resting down: a soft roll around the neck, and the empty hood hanging behind it."""
    m = mirrored(p)
    roll = [((0.03, -0.142, 0.8), 0.026), ((0.09, -0.105, 0.858), 0.036), ((0.138, -0.015, 0.888), 0.042),
            ((0.125, 0.09, 0.9), 0.043), ((0.065, 0.158, 0.902), 0.04), ((0, 0.175, 0.9), 0.038)]
    d = None
    for (a, ra), (b, rb) in zip(roll, roll[1:]):
        part = capsule(m, a, b, ra, rb)
        d = part if d is None else join(d, part, 0.015)
    bag = join(ellipsoid(p, (0, 0.142, 0.8), (0.158, 0.078, 0.115)), ellipsoid(p, (0, 0.16, 0.71), (0.075, 0.05, 0.075)), 0.05)
    # Soft folds where the cloth sags
    bag = bag + 0.004 * np.sin(p[..., 2] * 75 - np.abs(p[..., 0]) * 40) * smooth(0.06, 0.14, p[..., 1])
    d = join(d, bag, 0.03)
    # The opening, behind his neck
    return cut(d, ellipsoid(p, (0, 0.07, 0.925), (0.098, 0.088, 0.085)), 0.015)


def raised_hood(p):
    """Pulled up over all of that hair. In the head's units, because it moves with the head."""
    d = ellipsoid(p, (0, 0.16, 0.24), (1.31, 1.27, 1.32))
    d = join(d, ellipsoid(p, (0, 0.98, 0.72), (0.42, 0.42, 0.42)), 0.35)
    d = join(d, ellipsoid(p, (0, 0.12, -0.82), (0.66, 0.6, 0.42)), 0.25)
    d = d + 0.02 * np.sin(p[..., 1] * 7 + p[..., 2] * 9) * smooth(0, 0.6, p[..., 1])
    # Open at the front, with a rolled edge
    face = join(ellipsoid(p, (0, -0.95, 0.12), (0.84, 1.12, 0.96)), ellipsoid(p, (0, -0.95, -0.7), (0.5, 0.95, 0.6)), 0.2)
    return cut(d, face, 0.09)


def jeans(p):
    """Baggy and straight, stacking on the shoes."""
    m = mirrored(p)
    d = ellipsoid(p, (0, 0, 0.49), (0.165, 0.118, 0.085))
    leg = join(capsule(m, HIP + [0.002, 0, -0.04], KNEE + [0.004, 0, 0], 0.092, 0.095), capsule(m, KNEE + [0.004, 0, 0], FOOT + [0.003, 0, 0.045], 0.095, 0.1), 0.03)
    d = join(d, leg, 0.03)
    fold = np.sin(p[..., 2] * 105 + p[..., 0] * 14 + p[..., 1] * 10)
    d = d + 0.0085 * fold * np.exp(-((p[..., 2] - 0.13) / 0.055) ** 2)
    d = d + 0.003 * fold * np.exp(-((p[..., 2] - 0.3) / 0.04) ** 2)
    # Nothing above the waistband, where it would show through the sweater
    return np.maximum(np.maximum(d, 0.068 - p[..., 2]), p[..., 2] - 0.47)


def front(sdf, x, z, offset=0.0):
    """Points on the front of a shape."""
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float))
    p = np.stack([x, np.full(x.shape, -0.5), z], -1)
    for _ in range(60):
        p[..., 1] += np.clip(sdf(p), -0.05, 0.05) * 0.8
    return p + gradient(sdf, p) * offset


def ring(center, rx, ry, thick, height, tilt=0.0, turns=(0, 2 * np.pi), n=32, sides=8):
    """Band around the body: a flattened tube along an ellipse."""
    closed = turns[1] - turns[0] > 6.2
    a = np.linspace(*turns, n)
    path = np.stack([np.cos(a) * rx, np.sin(a) * ry, np.sin(a) * tilt], -1) + center
    points, faces = tube(path, np.full(n, thick), sides, height / thick, np.tile([0, 0, 1.0], (n, 1)))
    if closed:
        # Drop the end caps: the ends overlap
        faces = [f for f in faces if len(f) == 4]
    return points, faces


def around_arm(points, distance):
    """Moves something built around the z axis to a place on the arm."""
    side = np.cross([0, 1, 0], ARM)
    basis = np.stack([side, [0, 1, 0], -ARM], 0)
    return points @ basis + SHOULDER + ARM * distance


def build_hoodie(armature):
    points, faces = mesh_from(sweater, (-0.75, -0.3, 0.38), (0.75, 0.3, 0.95), 0.017)
    bind(add("sweater", points, faces, "sweater"), armature, top_weights(points))

    parts = [ring((0, 0, 0.452), 0.182, 0.118, 0.021, 0.034)]
    points, faces = merge(parts)
    bind(add("rib", points, faces, "rib"), armature, top_weights(points))

    points, faces = mesh_from(hood, (-0.27, -0.24, 0.58), (0.27, 0.3, 1.0), 0.0145)
    bind(add("hood", points, faces, "sweater"), armature, {"torso": 1})

    # The raised hood, hidden until he sleeps. It isn't on the skeleton: the site puts it on the head
    points, faces = mesh_from(raised_hood, (-1.5, -1.4, -1.5), (1.5, 1.8, 1.8), 0.062)
    add("hoodUp", points, faces, "sweater")

    # Drawstrings, with metal tips
    cords, tips = [], []
    for side, end in ((-1, 0.625), (1, 0.6)):
        z = np.linspace(0.775, end, 7)
        path = front(sweater, side * np.linspace(0.078, 0.1, 7), z, 0.007)
        path = np.concatenate([[[side * 0.066, -0.168, 0.81]], path])
        cords.append(tube(path, np.full(8, 0.0085), 6))
        tips.append(tube(path[-1] + np.array([[0, 0, 0.004], [0, 0, -0.026]]), [0.0105, 0.0105], 6))
    bind(add("cords", *merge(cords), "panel"), armature, {"torso": 1})
    bind(add("cordTips", *merge(tips), "metal"), armature, {"torso": 1})

    for tag, side in (("L", -1), ("R", 1)):
        points, faces = ring((0, 0, 0), 0.058, 0.058, 0.017, 0.026, n=20)
        points = around_arm(points, 0.39) * [side, 1, 1]
        bind(add(f"cuff{tag}", points, faces, "rib"), armature, {f"foreArm{tag}": 1})

    # White tee in the opening
    tee = lambda p: both(ellipsoid(p, (0, -0.04, 0.83), (0.108, 0.103, 0.07)), p[..., 2] - 0.875, 0.01)
    points, faces = mesh_from(tee, (-0.15, -0.15, 0.76), (0.15, 0.15, 0.92), 0.015)
    bind(add("tee", points, faces, "tee"), armature, {"torso": 1})

    # Quarter zip
    z = np.linspace(0.8, 0.665, 10)
    path = front(sweater, np.zeros(10), z, 0.001)
    zipper = tube(path, np.full(10, 0.008), 6, 0.6, gradient(sweater, path))
    pull = front(sweater, [0, 0.002], [0.8, 0.76], 0.011)
    points, faces = merge([zipper, tube(pull, [0.009, 0.011], 6)])
    bind(add("zip", points, faces, "metal"), armature, {"torso": 1})
    build_sunglasses(armature)


def top(p, waist, chest, hem, sleeve, length):
    """A shirt or jacket: half width and depth at the waist and chest, and sleeve radii down the arm."""
    m = mirrored(p)
    z = p[..., 2]
    up = smooth(0.52, 0.75, z)
    over_hips = smooth(0.52, 0.42, z)
    wide = waist[0] + (chest[0] - waist[0]) * up + 0.014 * over_hips
    deep = waist[1] + (chest[1] - waist[1]) * up + 0.008 * over_hips
    d = (np.sqrt((p[..., 0] / wide) ** 2 + (p[..., 1] / deep) ** 2) - 1) * deep
    d = both(d, z - 0.8, 0.06)
    d = join(d, capsule(m, (0, 0.01, 0.805), (0.19, 0, 0.795), 0.09, 0.082), 0.045)
    d = join(d, ellipsoid(m, (0.085, 0.04 - chest[1], 0.745), (0.088, 0.05, 0.06)), 0.045)
    arm = join(capsule(m, SHOULDER, ELBOW, sleeve[0], sleeve[1]), capsule(m, ELBOW, ELBOW + ARM * length, sleeve[1], sleeve[2]), 0.02)
    d = np.maximum(join(d, arm, 0.03), hem - z)
    return cut(d, ellipsoid(p, (0, -0.06, 0.92), (0.112, 0.108, 0.12)), 0.012)


def overshirt(p):
    """The closed shape of the plaid shirt. Oversized and a little long."""
    d = top(p, (0.206, 0.136), (0.222, 0.148), 0.395, (0.092, 0.087, 0.083), 0.105)
    along = (mirrored(p) - SHOULDER) @ ARM
    return d + 0.005 * np.sin(along * 88 + p[..., 1] * 12) * np.exp(-((along - 0.27) / 0.07) ** 2)


def blazer(p):
    """The closed shape of the blazer. More fitted: he got prepared."""
    return top(p, (0.188, 0.128), (0.22, 0.146), 0.4, (0.09, 0.077, 0.07), 0.125)


def shirt_gap(z):
    """Half the width of the plaid shirt's opening."""
    return 0.066 + 0.08 * np.maximum(0.8 - z, 0)


def blazer_gap(z):
    """A V down to the button, then slightly apart again."""
    return 0.003 + np.maximum((z - 0.6) * 0.42, 0) + np.maximum(0.57 - z, 0) * 0.16


def opened(sdf, gap):
    def result(p):
        opening = np.maximum(np.abs(p[..., 0]) - gap(p[..., 2]), p[..., 1] + 0.03)
        return cut(sdf(p), opening, 0.01)
    return result


def under(p):
    """The thin layer below an open shirt or a blazer."""
    d = top(p, (0.17, 0.117), (0.19, 0.127), 0.447, (0.04, 0.04, 0.04), 0.01)
    # Only the part that shows
    return np.maximum(np.maximum(d, np.abs(p[..., 0]) - 0.135), p[..., 1] - 0.01)


def open_collar(p):
    """Two buttons undone."""
    return cut(under(p), np.maximum(np.abs(p[..., 0]) - (p[..., 2] - 0.735) * 0.55, p[..., 1] + 0.03), 0.008)


SEAM = 0.045  # where the sleeve starts, measured along the arm


def cut_seams(points, faces):
    """Splits the faces that cross a shoulder seam, so the cloth changes direction on a straight line."""
    mesh = bmesh.new()
    corners = [mesh.verts.new(p) for p in points]
    for face in faces:
        mesh.faces.new([corners[i] for i in face])
    for side in (-1, 1):
        flip = np.array([side, 1, 1])
        near = [f for f in mesh.faces if abs((np.array(f.calc_center_median()) * flip - SHOULDER) @ ARM - SEAM) < 0.05 and f.calc_center_median().x * side > 0]
        geometry = list({v for f in near for v in f.verts}) + list({e for f in near for e in f.edges}) + near
        bmesh.ops.bisect_plane(mesh, geom=geometry, plane_co=(SHOULDER + ARM * SEAM) * flip, plane_no=ARM * flip, dist=0.002)
    mesh.verts.index_update()
    result = np.array([v.co for v in mesh.verts]), [tuple(v.index for v in f.verts) for f in mesh.faces]
    mesh.free()
    return result


def add_plaid_uv(obj, points, faces, tile=0.21):
    """Lays the cloth flat on the body and along each sleeve, with a clean seam between them."""
    layer = obj.data.uv_layers.new(name="uv")
    values = []
    for face in faces:
        corner = points[list(face)]
        middle = corner.mean(0)
        side = np.sign(middle[0]) or 1
        local = corner * [side, 1, 1] - SHOULDER
        if (local @ ARM).mean() > SEAM and (local @ [ARM[2], 0, -ARM[0]]).mean() < 0.1:
            across = local @ [-ARM[2], 0, ARM[0]]
            angle, repeats, v = np.arctan2(across, -local[:, 1]), 3, local @ ARM
        else:
            over = smooth(0.74, 0.84, corner[:, 2])
            angle, repeats, v = np.arctan2(corner[:, 0], -corner[:, 1]), 5, corner[:, 2] - np.abs(corner[:, 1]) * over
        # Keep a face that crosses the back in one piece. Whole repeats make the pattern meet there
        angle = angle[0] + (angle - angle[0] + np.pi) % (2 * np.pi) - np.pi
        values.append(np.stack([angle / (2 * np.pi) * repeats, v / tile], -1))
    layer.data.foreach_set("uv", np.concatenate(values).astype(np.float32).ravel())
    return obj


def collar(tilt=0.02, flap=((0.075, -0.1, 0.895), (0.092, -0.14, 0.868), (0.088, -0.17, 0.832), (0.068, -0.182, 0.79)), size=1.0):
    parts = [ring((0, 0, 0.892), 0.128, 0.118, 0.02, 0.046, tilt, (-np.pi / 2 + 0.62, 1.5 * np.pi - 0.62))]
    for side in (-1, 1):
        path = np.array(flap) * [side, 1, 1]
        parts.append(tube(path, np.array([0.032, 0.042, 0.038, 0.012]) * size, 8, 0.35, np.tile([0.25 * side, -0.8, 0.5], (4, 1))))
    return merge(parts)


def cuffs(armature, radius, thick, height, distance, mat):
    for tag, side in (("L", -1), ("R", 1)):
        points, faces = ring((0, 0, 0), radius, radius, thick, height, n=20)
        points = around_arm(points, distance) * [side, 1, 1]
        obj = bind(add(f"cuff{tag}", points, faces, mat), armature, {f"foreArm{tag}": 1})
        if mat == "plaid":
            add_plaid_uv(obj, points, faces)


def buttons(armature, sdf, places, radius, mat):
    parts = [ball(front(sdf, x, z, 0.003), (radius, radius * 0.45, radius), 5, 12) for x, z in places]
    points, faces = merge(parts)
    bind(add("buttons", points, faces, mat), armature, top_weights(points))


def build_chest(armature):
    """Skin, seen through an open collar."""
    chest = lambda p: both(ellipsoid(p, (0, -0.03, 0.8), (0.1, 0.093, 0.1)), p[..., 2] - 0.875, 0.01)
    points, faces = mesh_from(chest, (-0.15, -0.16, 0.66), (0.15, 0.12, 0.92), 0.016)
    bind(add("chest", points, faces, "skin"), armature, {"torso": 1})


def build_plaid(armature):
    build_chest(armature)
    points, faces = mesh_from(opened(overshirt, shirt_gap), (-0.75, -0.3, 0.33), (0.75, 0.3, 0.95), 0.0165)
    points, faces = cut_seams(points, faces)
    add_plaid_uv(bind(add("overshirt", points, faces, "plaid"), armature, top_weights(points)), points, faces)
    points, faces = collar()
    add_plaid_uv(bind(add("collar", points, faces, "plaid"), armature, {"torso": 1}), points, faces)
    cuffs(armature, 0.058, 0.016, 0.034, 0.395, "plaid")
    points, faces = mesh_from(under, (-0.25, -0.25, 0.4), (0.25, 0.25, 0.95), 0.017)
    bind(add("tee", points, faces, "tee"), armature, top_weights(points))
    z = np.array([0.74, 0.65, 0.56, 0.47])
    buttons(armature, overshirt, list(zip(shirt_gap(z) + 0.02, z)), 0.0105, "black")


def build_blazer(armature):
    points, faces = mesh_from(opened(blazer, blazer_gap), (-0.75, -0.3, 0.33), (0.75, 0.3, 0.95), 0.0165)
    bind(add("blazer", points, faces, "navy"), armature, top_weights(points))

    # Collar and lapels, with the notch between them
    parts = [ring((0, 0.004, 0.884), 0.142, 0.126, 0.02, 0.044, 0.0, (-0.75, np.pi + 0.75))]
    for side in (-1, 1):
        neck = np.array([[0.118, -0.075, 0.88], [0.128, -0.118, 0.856], [0.128, -0.145, 0.828]]) * [side, 1, 1]
        parts.append(tube(neck, [0.03, 0.032, 0.026], 8, 0.35, np.tile([0.35 * side, -0.8, 0.45], (3, 1))))
        z = np.array([0.806, 0.785, 0.73, 0.66, 0.6])
        path = front(blazer, side * (blazer_gap(z) + [0.044, 0.04, 0.03, 0.019, 0.008]), z, 0.006)
        parts.append(tube(path, [0.03, 0.046, 0.038, 0.024, 0.008], 8, 0.28, gradient(blazer, path)))
    bind(add("lapels", *merge(parts), "lapel"), armature, {"torso": 1})

    points, faces = mesh_from(open_collar, (-0.25, -0.25, 0.4), (0.25, 0.25, 0.95), 0.015)
    bind(add("shirt", points, faces, "shirt"), armature, top_weights(points))
    points, faces = collar(0.02, ((0.07, -0.095, 0.9), (0.078, -0.13, 0.878), (0.07, -0.152, 0.846), (0.056, -0.158, 0.812)), 0.66)
    bind(add("shirtCollar", points, faces, "shirt"), armature, {"torso": 1})
    build_chest(armature)

    cuffs(armature, 0.052, 0.012, 0.02, 0.408, "shirt")
    buttons(armature, blazer, [(0.014, 0.583), (0.03, 0.49)], 0.012, "black")
    # Pocket square on his left
    points = [front(blazer, x, z, 0.004) for x, z in ((0.138, 0.7), (0.176, 0.702), (0.184, 0.738), (0.17, 0.73), (0.16, 0.752), (0.146, 0.73), (0.136, 0.742))]
    square = [tube(np.array([points[a], points[b]]), [0.017, 0.006], 6, 0.5, gradient(blazer, np.array([points[a], points[b]]))) for a, b in ((0, 6), (0, 4), (1, 4), (1, 2))]
    bind(add("pocketSquare", *merge(square), "pocket"), armature, {"torso": 1})


def build_limbs(armature):
    points, faces = mesh_from(jeans, (-0.36, -0.25, 0.05), (0.36, 0.25, 0.6), 0.017)
    bind(add("jeans", points, faces, "denim"), armature, leg_weights(points))

    for tag, side in (("L", -1), ("R", 1)):
        def hand(p):
            q = p * [side, 1, 1]
            palm = capsule(q, HAND - ARM * 0.045, HAND - ARM * 0.02, 0.043, 0.046)
            palm = join(palm, ellipsoid(q, HAND + ARM * 0.028, (0.052, 0.045, 0.056)), 0.02)
            fingers = capsule(q, HAND + ARM * 0.04 + [0, -0.012, 0], HAND + ARM * 0.085 + [-0.014, -0.022, 0], 0.036, 0.03)
            thumb = capsule(q, HAND + [-0.012, -0.03, 0.0], HAND + ARM * 0.052 + [-0.01, -0.066, 0.008], 0.022, 0.018)
            return join(join(palm, fingers, 0.018), thumb, 0.014)

        points, faces = mesh_from(hand, np.minimum(HAND * [side, 1, 1], 0) - [0.16, 0.13, -0.3], np.maximum(HAND * [side, 1, 1], 0) + [0.16, 0.1, 0.2], 0.012)
        bind(add(f"hand{tag}", points, faces, "skin"), armature, {f"foreArm{tag}": 1})

        # Chunky running shoes
        flip = np.array([side, 1, 1])
        c = FOOT * flip
        upper = lambda p: cut(join(ellipsoid(p, c + [0, -0.055, -0.005], (0.082, 0.145, 0.058)),
                                   ellipsoid(p, c + [0, 0.03, 0.0], (0.072, 0.066, 0.06)), 0.05), p[..., 2] - 0.032, 0.01)
        points, faces = mesh_from(upper, c - [0.13, 0.24, 0.07], c + [0.13, 0.16, 0.12], 0.014)
        bind(add(f"shoe{tag}", points, faces, "shoe"), armature, {f"foot{tag}": 1})
        sole = lambda p: join(box(p, c + [0, -0.05, -0.05], (0.09, 0.15, 0.022), 0.02), ellipsoid(p, c + [0, 0.07, -0.043], (0.088, 0.075, 0.029)), 0.03)
        points, faces = mesh_from(sole, c - [0.13, 0.25, 0.09], c + [0.13, 0.2, 0.03], 0.014)
        bind(add(f"sole{tag}", points, faces, "sole"), armature, {f"foot{tag}": 1})

        parts = []
        for x in (-1, 1):  # side panels
            path = np.array([[x * 0.078, 0.06, 0.012], [x * 0.084, 0.0, -0.006], [x * 0.083, -0.07, -0.012], [x * 0.062, -0.14, -0.018]]) + c
            parts.append(tube(path, [0.018, 0.024, 0.02, 0.01], 8, 0.5, np.tile([x, 0, 0.1], (4, 1))))
        for i in range(3):  # laces
            y, z = -0.045 - i * 0.03, 0.054 - i * 0.008
            path = np.array([[-0.034, y, z - 0.006], [0, y - 0.004, z + 0.003], [0.034, y, z - 0.006]]) + c
            parts.append(tube(path, [0.007, 0.008, 0.007], 6))
        points, faces = merge(parts)
        bind(add(f"panel{tag}", points, faces, "panel"), armature, {f"foot{tag}": 1})

    # Watch on his left wrist
    band = ring((0, 0, 0), 0.049, 0.049, 0.01, 0.018, n=20)
    dial = ball((0, 0, 0), (0.034, 0.012, 0.034), 6, 16)
    points = np.concatenate([around_arm(band[0], 0.432), around_arm(dial[0] + [0, -0.056, 0], 0.432)])
    faces = band[1] + [tuple(i + len(band[0]) for i in f) for f in dial[1]]
    bind(add("watch", points, faces, "black"), armature, {"foreArmR": 1})


def build_sunglasses(armature):
    """Folded and hooked on the collar by one arm, so the lenses hang one above the other."""
    def place(points):
        a = np.radians(12)
        x, y, z = np.asarray(points, float).T
        turned = np.stack([x * np.cos(a) - z * np.sin(a), y, x * np.sin(a) + z * np.cos(a)], -1)
        surface = front(sweater, turned[:, 0], turned[:, 2] + 0.715, 0)
        # Hang from the collar, not glued to the belly
        return np.stack([surface[:, 0], -0.165 + turned[:, 1], surface[:, 2]], -1)

    lenses, frame = [], []
    for z in (0.052, -0.052):
        a = np.linspace(0, 2 * np.pi, 25)
        squircle = lambda k: np.stack([np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.7 * 0.04 * k, np.zeros(25), np.sign(np.sin(a)) * np.abs(np.sin(a)) ** 0.7 * 0.046 * k + z], -1)
        frame.append(tube(place(squircle(1)), np.full(25, 0.0055), 6))
        rim = place(squircle(1))[:-1]
        center = place([(0, -0.006, z)])
        lenses.append((np.concatenate([center, rim]), [(0, 1 + (i + 1) % 24, 1 + i) for i in range(24)]))
    frame.append(tube(place([(0.01, -0.004, 0.012), (0.016, -0.008, 0), (0.01, -0.004, -0.012)]), [0.005, 0.006, 0.005], 6))
    # The arm that hooks into the collar
    frame.append(tube(place([(-0.035, 0.004, -0.07), (-0.038, 0.0, 0.02), (-0.03, 0.004, 0.1), (-0.02, 0.03, 0.135)]), [0.005] * 4, 6))
    bind(add("sunglassesFrame", *merge(frame), "black"), armature, {"torso": 1})
    points, faces = merge(lenses)
    bind(add("sunglassesLens", points, faces, "lens"), armature, {"torso": 1})


def build_phone():
    """iPhone 17 at the character's scale: 1.496 x 0.715 x 0.08. No logo. It hangs on its own pivot."""
    pivot = bpy.data.objects.new("phone", None)
    bpy.context.collection.objects.link(pivot)
    w, h, d = 0.3575, 0.748, 0.0398

    def slab(half_w, half_h, r, y0, y1, bevel):
        a = np.linspace(0, np.pi / 2, 7)
        corner = np.concatenate([np.stack([cx + np.cos(a + q) * r, cz + np.sin(a + q) * r], -1) for cx, cz, q in (
            (half_w - r, half_h - r, 0), (-half_w + r, half_h - r, np.pi / 2), (-half_w + r, -half_h + r, np.pi), (half_w - r, -half_h + r, 1.5 * np.pi))])
        n = len(corner)
        layers = []
        for y, inset in ((y0, bevel), (y0 + bevel * 0.4, bevel * 0.3), (y0 + bevel, 0), (y1 - bevel, 0), (y1 - bevel * 0.4, bevel * 0.3), (y1, bevel)):
            shrink = corner * (1 - inset / np.array([half_w, half_h]))
            layers.append(np.stack([shrink[:, 0], np.full(n, y), shrink[:, 1]], -1))
        points = np.concatenate(layers)
        faces = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(5) for j in range(n)]
        faces += [tuple(range(n))[::-1], tuple(5 * n + j for j in range(n))]
        return points, faces

    # The back faces the visitor (-y)
    add("phoneBody", *slab(w, h, 0.1, -d, d, 0.014), "phone", parent=pivot)
    add("phoneScreen", *slab(w - 0.014, h - 0.014, 0.088, d - 0.002, d + 0.003, 0.001), "glass", parent=pivot)
    bump = slab(0.085, 0.19, 0.084, -d - 0.022, -d + 0.01, 0.01)
    at = np.array([-w + 0.13, 0, h - 0.24])
    add("phoneBump", bump[0] + at, bump[1], "phone", parent=pivot)
    lens_parts, ring_parts = [], []
    for z in (0.095, -0.095):
        c = at + [0, -d - 0.022, z]
        lens_parts.append(ball(c, (0.056, 0.016, 0.056), 6, 20))
        a = np.linspace(0, 2 * np.pi, 25)
        ring_parts.append(tube(c + np.stack([np.cos(a) * 0.062, np.full(25, -0.004), np.sin(a) * 0.062], -1), np.full(25, 0.009), 6))
    add("phoneLenses", *merge(lens_parts), "glass", parent=pivot)
    add("phoneRings", *merge(ring_parts), "metal", parent=pivot)
    add("phoneFlash", *ball(at + [0.14, -d - 0.002, 0.095], (0.026, 0.006, 0.026), 6, 16), "flash", parent=pivot)
    return pivot


OUTFITS = {"hoodie": build_hoodie, "plaid": build_plaid, "blazer": build_blazer}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--outfit", choices=OUTFITS, default="hoodie")
    parser.add_argument("--render")
    parser.add_argument("--glb")
    parser.add_argument("--views", default="0:0,-35:1,-90:0")
    parser.add_argument("--size", type=int, default=560)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    bpy.ops.wm.read_factory_settings(use_empty=True)
    armature = build_skeleton()
    OUTFITS[args.outfit](armature)
    build_limbs(armature)
    phone = build_phone()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    triangles = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes}
    print("TRIANGLES", sum(triangles.values()), triangles)
    if args.glb:
        bpy.ops.export_scene.gltf(filepath=os.path.abspath(args.glb), export_format="GLB", export_animations=False,
                                  export_yup=True, export_skins=True)
    if args.render:
        # Flatten the skeleton away: the preview shows the rest pose
        root = bpy.data.objects.new("preview", None)
        bpy.context.collection.objects.link(root)
        for o in meshes:
            if o.name == "hoodUp":
                bpy.data.objects.remove(o)
            elif o.parent == armature:
                o.modifiers.clear()
                o.parent = root
        phone.parent = root
        phone.hide_viewport = True
        for o in phone.children:
            bpy.data.objects.remove(o)
        head = build_head()
        for o in bpy.data.objects["glasses"].children if args.outfit != "plaid" else ():
            bpy.data.objects.remove(o)
        head.scale = (HEAD_SCALE,) * 3
        head.location.z = HEAD_HEIGHT
        head.parent = root
        root.scale = (1.35,) * 3
        root.location.z = -0.62
        views = [tuple(float(n) for n in v.split(":")) for v in args.views.split(",")]
        render(root, os.path.abspath(args.render), views, args.size)


if __name__ == "__main__":
    main()
