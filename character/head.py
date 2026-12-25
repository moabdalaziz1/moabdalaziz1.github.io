"""Builds Mohamed's head from his features. No photo is read or stored here.

    blender --background --python character/head.py -- --render out.png --glb out.glb

Units: the head is about 2 tall, centered near the origin.
"""

import argparse
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import both, capsule, cut, ellipsoid, gradient, join, mesh_from, mirrored, rotate, tube  # noqa: E402

COLORS = {
    # name: (sRGB color, roughness)
    "skin": ("#CB9670", 0.52),
    "hair": ("#1D1512", 0.6),
    "beard": ("#241A15", 0.75),
    "lips": ("#A9624F", 0.45),
    "mouth": ("#3B1512", 0.7),
    "teeth": ("#F3EEE2", 0.35),
    "white": ("#F4F0E8", 0.25),
    "iris": ("#3A2114", 0.2),
    "pupil": ("#0B0706", 0.1),
    "shine": ("#FFFFFF", 0.1),
    "black": ("#17191B", 0.35),
    "sweater": ("#646A73", 0.9),
    "rib": ("#565C65", 0.95),
    "tee": ("#F1EEE7", 0.9),
    "metal": ("#C9CCCE", 0.3),
    "denim": ("#A3BACB", 0.9),
    "stitch": ("#7F99AC", 0.9),
    "shoe": ("#ECEDEB", 0.6),
    "panel": ("#A9B0B6", 0.55),
    "sole": ("#FAF8F2", 0.7),
    "lens": ("#1A2126", 0.12),
    "phone": ("#A9BFD3", 0.35),
    "glass": ("#0C1013", 0.12),
    "flash": ("#FFF3D2", 0.2),
    "clear": ("#FFFFFF", 0.05),
    "plaid": ("#FFFFFF", 0.95),
    "navy": ("#262C3D", 0.85),
    "lapel": ("#2E3549", 0.8),
    "shirt": ("#F6F3EA", 0.85),
    "pocket": ("#D98F86", 0.8),
}

MOUTH_Z = -0.5
EYE = np.array([0.285, -0.6, 0.1])
EYE_RADIUS = 0.165
SMILE_LID = 0.24


# --- The face -----------------------------------------------------------------------------

def skull(p):
    """Long, lean face: narrow jaw, flat cheeks, tall forehead."""
    m = mirrored(p)
    d = ellipsoid(p, (0, 0.08, 0.34), (0.75, 0.84, 0.72))
    d = join(d, ellipsoid(p, (0, -0.16, -0.34), (0.575, 0.60, 0.66)), 0.22)
    d = join(d, ellipsoid(p, (0, -0.56, -0.86), (0.23, 0.2, 0.19)), 0.22)      # chin
    d = join(d, ellipsoid(m, (0.42, -0.42, -0.1), (0.18, 0.2, 0.16)), 0.26)  # cheekbones
    d = join(d, capsule(m, (0.12, -0.72, 0.31), (0.42, -0.6, 0.33), 0.085), 0.12)  # brow ridge
    return d


def skin(p):
    m = mirrored(p)
    d = skull(p)
    d = cut(d, ellipsoid(m, (EYE[0], -0.86, EYE[2] - 0.01), (0.215, 0.17, 0.15)), 0.1)  # eye sockets

    # Nose: straight bridge, clear tip, rounded wings
    d = join(d, capsule(p, (0, -0.765, 0.25), (0, -0.955, -0.11), 0.068, 0.088), 0.1)
    d = join(d, ellipsoid(p, (0, -0.965, -0.145), (0.105, 0.1, 0.085)), 0.09)
    d = join(d, ellipsoid(m, (0.118, -0.865, -0.185), (0.074, 0.095, 0.066)), 0.05)
    d = cut(d, ellipsoid(m, (0.058, -0.925, -0.252), (0.032, 0.05, 0.03)), 0.03)

    # Mouth area bulges a little, with a groove under the nose
    d = join(d, ellipsoid(p, (0, -0.64, MOUTH_Z), (0.28, 0.17, 0.2)), 0.12)

    # Ears stick out
    e = rotate(m, (0.775, 0.06, 0.0), rz=0.85, ry=-0.16)
    ear = ellipsoid(e, (0, 0, 0), (0.07, 0.19, 0.27))
    ear = join(ear, ellipsoid(e, (-0.01, -0.03, -0.24), (0.06, 0.1, 0.09)), 0.07)
    ear = cut(ear, ellipsoid(e, (0.085, -0.02, 0.02), (0.065, 0.115, 0.175)), 0.04)
    d = join(d, ear, 0.05)

    # Neck
    d = join(d, capsule(p, (0, 0.12, -0.6), (0, 0.06, -1.4), 0.27, 0.25), 0.12)
    return np.maximum(d, -(p[..., 2] + 1.2))


def surface(x, z, offset=0.0, sdf=skull):
    """Point on the front of the face at (x, z)."""
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float))
    p = np.stack([x, np.full(x.shape, -1.6), z], -1)
    for _ in range(60):
        p[..., 1] += np.clip(sdf(p), -0.1, 0.1) * 0.8
    return p + gradient(sdf, p) * offset


def face(p):
    """Face without eyes, nose or ears: what the mouth and beard rest on."""
    return join(skull(p), ellipsoid(p, (0, -0.64, MOUTH_Z), (0.28, 0.17, 0.2)), 0.12)


def smile(p):
    """How far each point of the face moves when he smiles."""
    side = np.sign(p[:, :1])
    m = mirrored(p)
    near = lambda c, r: np.exp(-np.sum(((m - np.array(c)) / r) ** 2, 1))[:, None]
    move = near((0.31, -0.72, MOUTH_Z + 0.03), (0.17, 0.3, 0.17)) * (side * [0.055, 0, 0] + [0, 0.02, 0.075])
    move += near((0.45, -0.62, -0.17), (0.19, 0.3, 0.17)) * (side * [0.045, 0, 0] + [0, -0.055, 0.045])
    move += near((0.0, -0.75, -0.9), (0.45, 0.45, 0.26)) * [0, 0.01, -0.07]
    # Eyes narrow from below
    move += near((EYE[0], -0.8, EYE[2] - 0.17), (0.17, 0.2, 0.07)) * [0, -0.015, 0.045]
    return move


def surprise(p):
    """How far each point of the face moves when he is surprised: the jaw drops."""
    near = lambda c, r: np.exp(-np.sum(((p - np.array(c)) / r) ** 2, 1))[:, None]
    move = near((0.0, -0.72, -0.86), (0.42, 0.5, 0.25)) * [0, 0.02, -0.12]
    # Forehead pulled up by the brows
    return move + near((0.0, -0.7, 0.36), (0.55, 0.35, 0.16)) * [0, 0, 0.03]


# --- Blender helpers ------------------------------------------------------------------------

def plaid_image(size=64):
    """One repeat of the cloth: the same stripes run both ways, and mix where they cross."""
    rgb = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    stripes = np.tile(rgb("#20242E"), (size, 1))
    for start, end, color in ((6, 22, "#E4DDCD"), (12, 16, "#8D8F92"), (29, 31, "#B08A5E"), (36, 52, "#3A3F4B"), (43, 45, "#B08A5E"), (57, 59, "#D9D2C2")):
        stripes[start:end] = rgb(color)
    pixels = np.ones((size, size, 4), np.float32)
    pixels[..., :3] = (stripes[:, None] + stripes[None]) / 2
    image = bpy.data.images.new("plaid", size, size)
    image.pixels = pixels.ravel()
    image.file_format = "PNG"
    image.pack()
    return image


def material(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    color, roughness = COLORS[name]
    srgb = np.array([int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    linear = np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*linear, 1)
    shader.inputs["Roughness"].default_value = roughness
    if name == "clear":
        shader.inputs["Alpha"].default_value = 0.14
    if name == "plaid":
        texture = m.node_tree.nodes.new("ShaderNodeTexImage")
        texture.image = plaid_image()
        m.node_tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
    return m


def add(name, points, faces, mat, smiling=None, parent=None, wow=None):
    """`smiling` and `wow` are the same points in the two other expressions."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(p) for p in points], [], [tuple(int(i) for i in f) for f in faces])
    mesh.materials.append(material(mat))
    mesh.shade_smooth()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if smiling is not None:
        obj.shape_key_add(name="Basis")
        key = obj.shape_key_add(name="smile")
        key.data.foreach_set("co", np.asarray(smiling, np.float32).ravel())
        key = obj.shape_key_add(name="wow")
        key.data.foreach_set("co", np.asarray(points if wow is None else wow, np.float32).ravel())
    obj.parent = parent
    return obj


def merge(parts):
    """Joins several (points, faces) into one."""
    points, faces, start = [], [], 0
    for p, f in parts:
        points.append(p)
        faces += [tuple(int(i) + start for i in face) for face in f]
        start += len(p)
    return np.concatenate(points), faces


def ball(center, radii, rings=14, sides=20):
    """Sphere with its poles facing front and back, so the front is smooth."""
    a = np.linspace(0, np.pi, rings + 1)[1:-1]
    path = np.stack([np.zeros_like(a), -np.cos(a), np.zeros_like(a)], -1)
    points, faces = [], []
    b = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    for y, r in zip(path[:, 1], np.sin(a)):
        points += [(r * np.cos(t), y, r * np.sin(t)) for t in b]
    points += [(0, -1, 0), (0, 1, 0)]
    for i in range(len(a) - 1):
        for j in range(sides):
            k = (j + 1) % sides
            faces.append((i * sides + j, i * sides + k, (i + 1) * sides + k, (i + 1) * sides + j))
    first, last = len(points) - 2, len(points) - 1
    for j in range(sides):
        k = (j + 1) % sides
        faces.append((first, k, j))
        faces.append((last, (len(a) - 1) * sides + j, (len(a) - 1) * sides + k))
    return np.array(points) * np.asarray(radii) + np.asarray(center), faces


# --- Parts ------------------------------------------------------------------------------------

def eye_cap(r, angle, rings=4, sides=24):
    """Round patch on the front of the eyeball."""
    points, faces = [(0, -r, 0)], []
    for a in np.radians(np.linspace(0, angle, rings + 1))[1:]:
        for b in np.linspace(0, 2 * np.pi, sides, endpoint=False):
            points.append((r * np.sin(a) * np.cos(b), -r * np.cos(a), r * np.sin(a) * np.sin(b)))
    for j in range(sides):
        k = (j + 1) % sides
        faces.append((0, 1 + j, 1 + k))
        for i in range(rings - 1):
            faces.append((1 + i * sides + j, 1 + (i + 1) * sides + j, 1 + (i + 1) * sides + k, 1 + i * sides + k))
    return np.array(points), faces


def eyelid(r, edge, end, rows=14, sides=18):
    """Part of a ball around the eye, from the lid's edge over to the back. Angles start at the front."""
    w = np.radians(np.concatenate([[edge, edge], np.linspace(edge, end, rows)]))
    radius = np.concatenate([[r * 0.9, r * 0.985], np.full(rows, r)])
    u = np.linspace(0.02, np.pi - 0.02, sides)
    points = np.stack([
        np.outer(radius, np.cos(u)),
        -radius[:, None] * np.sin(u) * np.cos(w)[:, None],
        radius[:, None] * np.sin(u) * np.sin(w)[:, None],
    ], -1).reshape(-1, 3)
    order = (0, 1, 2, 3) if end > edge else (3, 2, 1, 0)
    faces = []
    for i in range(len(w) - 1):
        for j in range(sides - 1):
            q = (i * sides + j, (i + 1) * sides + j, (i + 1) * sides + j + 1, i * sides + j + 1)
            faces.append(tuple(q[k] for k in order))
    return points, faces


def build_eyes(root):
    for side, tag in ((1, "L"), (-1, "R")):
        center = EYE * [side, 1, 1]
        # Eye and lid sit on their own pivots, so he can look around and blink
        eye = bpy.data.objects.new(f"eye{tag}", None)
        eye.location = center
        eye.parent = root
        bpy.context.collection.objects.link(eye)

        r = EYE_RADIUS
        add(f"white{tag}", *ball((0, 0, 0), (r, r, r)), "white", parent=eye)
        # Iris and pupil hug the eyeball, so closed lids cover them
        for name, radius, angle in (("iris", r * 1.012, 31), ("pupil", r * 1.022, 15.5)):
            add(f"{name}{tag}", *eye_cap(radius, angle), name, parent=eye)
        add(f"shine{tag}", *ball((0.03, -r * 0.975, 0.036), (0.017, 0.008, 0.017), 6, 10), "shine", parent=eye)

        lid = bpy.data.objects.new(f"lid{tag}", None)
        lid.location = center
        lid.rotation_euler.y = np.radians(side * 5)
        lid.parent = root
        bpy.context.collection.objects.link(lid)
        # Heavy upper lids: his resting look is already unimpressed. Turning the pivot blinks.
        add(f"lidMesh{tag}", *eyelid(r * 1.09, 14, 175), "skin", parent=lid)
        low = eyelid(r * 1.07, -27, -175)
        add(f"lowLid{tag}", low[0] + center, low[1], "skin", eyelid(r * 1.07, -21, -175)[0] + center, root)


def build_brows(root):
    for side, tag in ((1, "L"), (-1, "R")):
        t = np.linspace(0, 1, 14)
        x = 0.105 + t * 0.4
        # Straight and strong, dropping only at the outer end
        z = 0.335 + 0.03 * t - 0.12 * np.clip(t - 0.62, 0, 1) ** 1.3
        path = surface(side * x, z, 0.012, skin)
        up = gradient(skull, path)
        radius = 0.05 * np.sin(np.pi * np.clip(t * 0.84 + 0.13, 0, 1)) ** 0.7
        points, faces = tube(path, radius, 8, 0.55, up)
        add(f"brow{tag}", points, faces, "beard", points + [0, 0, 0.035], root, points + np.stack([0 * points[:, 0], 0 * points[:, 0], 0.135 - 0.1 * (np.abs(points[:, 0]) - 0.28) ** 2 / 0.05], -1))


def lip_line(t, corner_x, corner_z, middle_z, power):
    x = t * corner_x
    return x, middle_z + (corner_z - middle_z) * np.abs(t) ** power


def build_mouth(root):
    t = np.linspace(-1, 1, 25)
    fade = np.clip(1 - np.abs(t) ** 4, 0.12, 1)
    # Resting: flat, corners slightly down. Smiling: wide, high corners, open.
    shapes = {
        "upperLip": ((0.225, MOUTH_Z - 0.012, MOUTH_Z + 0.03, 2.0), (0.335, MOUTH_Z + 0.1, MOUTH_Z + 0.015, 2.0), 0.029),
        "lowerLip": ((0.215, MOUTH_Z - 0.015, MOUTH_Z - 0.042, 2.0), (0.325, MOUTH_Z + 0.09, MOUTH_Z - 0.185, 2.2), 0.037),
    }
    # Surprised: small and round
    amazed = {"upperLip": (0.125, MOUTH_Z - 0.09, MOUTH_Z + 0.045, 2.4), "lowerLip": (0.125, MOUTH_Z - 0.09, MOUTH_Z - 0.225, 2.4)}
    for name, (rest, happy, size) in shapes.items():
        meshes = []
        for shape, thin in ((rest, 1), (happy, 0.75), (amazed[name], 0.8)):
            x, z = lip_line(t, *shape)
            path = surface(x, z, 0.012, face)
            meshes.append(tube(path, size * fade * thin, 8, 0.85, gradient(face, path)))
        add(name, *meshes[0], "lips", meshes[1][0], root, meshes[2][0])

    # Inside of the mouth and teeth: closed at rest, opened by the smile
    def patch(top, bottom, offset, rows=6):
        points = []
        for r in np.linspace(0, 1, rows):
            x0, z0 = lip_line(t, *top)
            x1, z1 = lip_line(t, *bottom)
            points.append(surface(x0 + (x1 - x0) * r, z0 + (z1 - z0) * r, offset, face))
        return np.concatenate(points)

    rows, n = 6, len(t)
    faces = [(r * n + i, (r + 1) * n + i, (r + 1) * n + i + 1, r * n + i + 1) for r in range(rows - 1) for i in range(n - 1)]
    closed = ((0.2, MOUTH_Z - 0.01, MOUTH_Z - 0.004, 2.0), (0.2, MOUTH_Z - 0.012, MOUTH_Z - 0.01, 2.0))
    opened = ((0.32, MOUTH_Z + 0.095, MOUTH_Z + 0.01, 2.0), (0.31, MOUTH_Z + 0.085, MOUTH_Z - 0.175, 2.2))
    teeth = ((0.3, MOUTH_Z + 0.09, MOUTH_Z + 0.01, 2.0), (0.27, MOUTH_Z + 0.055, MOUTH_Z - 0.09, 2.2))
    round_mouth = ((0.118, MOUTH_Z - 0.09, MOUTH_Z + 0.04, 2.4), (0.118, MOUTH_Z - 0.09, MOUTH_Z - 0.22, 2.4))
    add("mouth", patch(*closed, 0.004), faces, "mouth", patch(*opened, 0.006), root, patch(*round_mouth, 0.006))
    add("teeth", patch(*closed, 0.002), faces, "teeth", patch(*teeth, 0.016), root, patch(*round_mouth, -0.03))


def build_beard(root):
    # Moustache: two halves with a gap in the middle, running down past the corners
    parts, happy = [], []
    for side in (1, -1):
        t = np.linspace(0, 1, 16)
        x = 0.04 + t * 0.29
        z = MOUTH_Z + 0.128 - 0.035 * t - 0.13 * t ** 3
        radius = 0.046 * np.sin(np.pi * np.clip(0.2 + t * 0.72, 0, 1)) ** 0.7
        path = surface(side * x, z, 0.008, face)
        points, faces = tube(path, radius, 8, 0.6, gradient(face, path))
        parts.append((points, faces))
        x = 0.032 + t * 0.36
        z = MOUTH_Z + 0.115 - 0.02 * t + 0.055 * t ** 2 - 0.05 * t ** 5
        path = surface(side * x, z, 0.012, face)
        happy.append(tube(path, radius * 0.95, 8, 0.6, gradient(face, path))[0])
    points, faces = merge(parts)
    add("moustache", points, faces, "beard", np.concatenate(happy), root, points + [0, 0, 0.03])

    # Goatee: a raised layer over the chin, up towards the corners of the mouth
    def goatee(p):
        m = mirrored(p)
        # Thickest on the chin, fading to nothing at the edges
        zone = ellipsoid(p, (0, -0.66, -0.9), (0.35, 0.42, 0.215))
        zone = join(zone, capsule(m, (0.27, -0.62, -0.84), (0.31, -0.64, -0.62), 0.09, 0.06), 0.1)
        raised = face(p) - 0.045 * np.clip(-zone / 0.075, -0.4, 1)
        return np.maximum(raised, zone - 0.03)

    points, faces = mesh_from(goatee, (-0.5, -1.1, -1.25), (0.5, -0.2, -0.45), 0.034)
    add("goatee", points, faces, "beard", points + smile(points), root, points + surprise(points))

    # Soul patch
    z = np.linspace(MOUTH_Z - 0.105, MOUTH_Z - 0.185, 7)
    radius = 0.07 * np.sin(np.pi * np.linspace(0.28, 0.9, 7)) ** 0.7
    path = surface(np.zeros(7), z, 0.004, face)
    points, faces = tube(path, radius, 8, 0.45, gradient(face, path))
    low = surface(np.zeros(7), z - 0.13, 0.004, face)
    add("soulPatch", points, faces, "beard", tube(low, radius * 0.85, 8, 0.45, gradient(face, low))[0], root,
        tube(surface(np.zeros(7), z - 0.15, 0.004, face), radius * 0.7, 8, 0.45, gradient(face, low))[0])


HAIRLINE = (np.radians([0, 28, 48, 62, 78, 96, 112, 135, 180]), [0.74, 0.72, 0.56, 0.22, 0.26, 0.3, -0.04, -0.48, -0.6])


def hairline(p):
    """Height of the hairline at each point, going around the head from the forehead."""
    around = np.arctan2(np.abs(p[..., 0]), -(p[..., 1] - 0.05))
    return np.interp(around, *HAIRLINE)


def build_hair(root, light=False):
    # A dark cap underneath, so no skin shows between the curls
    def cap(p):
        lumps = 0.018 * np.sin(p[..., 0] * 15) * np.sin(p[..., 1] * 15) * np.sin(p[..., 2] * 15)
        shell = skull(p) - 0.12 - lumps
        return both(shell, (hairline(p) - p[..., 2]) * 0.6, 0.06)

    points, faces = mesh_from(cap, (-1.1, -1.1, -0.8), (1.1, 1.2, 1.3), 0.06)
    add("hairCap", points, faces, "hair", parent=root)

    rng = np.random.default_rng(7)
    parts, loose = [], []

    def curl(start, out, length, coil, thick, turns, droop, phase, weight):
        """One ringlet: a coil that leaves the scalp and falls under its own weight."""
        n, sides = (12, 4) if light else (20, 6)
        t = np.linspace(0, 1, n)
        spine = start + out * (length * t)[:, None] + np.array([0, 0, -1]) * (droop * t ** 2)[:, None]
        axis = np.gradient(spine, axis=0)
        axis /= np.linalg.norm(axis, axis=1, keepdims=True)
        a = np.cross(axis, [0.3, 0.2, 0.93])
        a /= np.linalg.norm(a, axis=1, keepdims=True)
        b = np.cross(axis, a)
        angle = phase + turns * 2 * np.pi * t
        width = coil * (0.55 + 0.45 * np.sin(np.pi * np.clip(t * 0.7 + 0.15, 0, 1)))
        path = spine + a * (np.cos(angle) * width)[:, None] + b * (np.sin(angle) * width)[:, None]
        p, f = tube(path, thick * np.clip(1.15 - t ** 3 * 0.75, 0.2, 1), sides)
        parts.append((p, f))
        w = np.repeat(t, sides)
        loose.append(np.stack([np.full(len(p), phase / (2 * np.pi) % 1), np.append(w, [0, 1]) * weight], -1))

    count = 300
    i = np.arange(count)
    h = 1 - 2 * (i + 0.5) / count
    ring = np.sqrt(1 - h * h)
    spin = i * np.pi * (3 - np.sqrt(5))
    directions = np.stack([ring * np.cos(spin), ring * np.sin(spin), h], -1)
    for d in directions:
        start = np.array([0, 0.08, 0.3]) + d * 1.6
        for _ in range(40):
            start = start - d * skull(start[None])[0] * 0.9
        line = hairline(start[None])[0]
        if start[2] < line + 0.04:
            continue
        out = gradient(skull, start[None])[0]
        front = np.clip(-start[1] - 0.25, 0, 1)
        back = np.clip(start[1], 0, 1)
        jitter = rng.normal(0, 0.18, 3)
        # Curls above the ears hang over the top of them
        by_ear = np.exp(-((abs(start[0]) - 0.75) / 0.2) ** 2 - ((start[1] - 0.05) / 0.3) ** 2 - ((start[2] - 0.35) / 0.25) ** 2)
        # Hair falls forward at the front and down at the back
        lean = out + jitter + np.array([0, -0.35 * front, 0.25 * np.clip(out[2], 0, 1)])
        lean /= np.linalg.norm(lean)
        curl(start + out * 0.08, lean, rng.uniform(0.22, 0.32) + 0.08 * abs(out[0]) + 0.05 * by_ear, rng.uniform(0.085, 0.125), rng.uniform(0.04, 0.052),
             rng.uniform(1.7, 2.5), 0.05 + 0.08 * back + 0.17 * by_ear, rng.uniform(0, 2 * np.pi), 0.7)

    # A few hang over the top of each ear, and leave the rest of it visible
    for side in (1, -1):
        for y, z, length, turns in ((-0.13, 0.33, 0.24, 1.8), (-0.02, 0.36, 0.38, 2.6), (0.11, 0.38, 0.33, 2.3), (0.24, 0.32, 0.36, 2.4)):
            start = np.array([side * (0.99 - abs(y - 0.08) * 0.35), y, z])
            curl(start, np.array([side * 0.1, -0.05, -0.99]), length, 0.085, 0.043, turns, 0.02, y * 11 + side, 0.9)

    # The few that always fall on the forehead
    for x, z, length, turns in ((-0.38, 0.7, 0.24, 1.9), (-0.2, 0.75, 0.3, 2.2), (0.02, 0.78, 0.17, 1.4), (0.19, 0.76, 0.25, 1.9), (0.38, 0.7, 0.2, 1.7)):
        start = surface(x, z, 0.17)
        curl(start, np.array([x * 0.2, -0.3, -0.93]), length, 0.09, 0.04, turns, 0.05, x * 9, 1.0)

    points, faces = merge(parts)
    hair = add("curls", points, faces, "hair", parent=root)
    # The site reads this to bounce the curls: u = a random phase, v = how loose the point is
    uv = hair.data.uv_layers.new(name="loose")
    data = np.concatenate(loose)
    data[:, 1] = 1 - data[:, 1]  # the glTF export flips v
    corner = np.empty(len(hair.data.loops), int)
    hair.data.loops.foreach_get("vertex_index", corner)
    uv.data.foreach_set("uv", data[corner].astype(np.float32).ravel())


def build_glasses(root):
    """Thin black frames with clear lenses. The site hides them, except with the plaid shirt."""
    pivot = bpy.data.objects.new("glasses", None)
    bpy.context.collection.objects.link(pivot)
    pivot.parent = root
    a = np.linspace(0, 2 * np.pi, 33)
    power = lambda v: np.sign(v) * np.abs(v) ** 0.55
    frame, lenses = [], []
    for side in (1, -1):
        x = side * (0.292 + 0.19 * power(np.cos(a)))
        z = 0.075 + 0.128 * power(np.sin(a))
        # The frame wraps slightly around the face
        rim = np.stack([x, -0.945 + 0.42 * x ** 2, z], -1)
        frame.append(tube(rim, np.full(33, 0.0145), 6))
        lenses.append((np.concatenate([[[side * 0.292, -0.925, 0.075]], rim[:-1]]), [(0, 1 + i, 1 + (i + 1) % 32) for i in range(32)]))
        temple = [(0.478, -0.85, 0.14), (0.6, -0.68, 0.145), (0.72, -0.36, 0.14), (0.79, -0.02, 0.13), (0.8, 0.13, 0.07), (0.79, 0.19, -0.03)]
        frame.append(tube([(side * p[0], p[1], p[2]) for p in temple], [0.017, 0.014, 0.013, 0.013, 0.013, 0.01], 6))
    frame.append(tube([(-0.11, -0.94, 0.115), (-0.05, -0.965, 0.14), (0.05, -0.965, 0.14), (0.11, -0.94, 0.115)], [0.014] * 4, 6))
    add("glassesFrame", *merge(frame), "black", parent=pivot)
    add("glassesLenses", *merge(lenses), "clear", parent=pivot)


def build_head(light=False):
    root = bpy.data.objects.new("head", None)
    bpy.context.collection.objects.link(root)
    points, faces = mesh_from(skin, (-1.1, -1.25, -1.42), (1.1, 1.1, 1.2), 0.04)
    add("face", points, faces, "skin", points + smile(points), root, points + surprise(points))
    build_eyes(root)
    build_brows(root)
    build_mouth(root)
    build_beard(root)
    build_hair(root, light)
    # Black earbuds, always in
    for side, tag in ((1, "L"), (-1, "R")):
        points, faces = tube([(side * 0.83, -0.13, -0.03), (side * 0.9, -0.17, -0.05), (side * 0.915, -0.19, -0.1), (side * 0.9, -0.2, -0.17)],
                             [0.05, 0.062, 0.05, 0.035], 10)
        add(f"earbud{tag}", points, faces, "black", parent=root)
    build_glasses(root)
    return root


# --- Preview --------------------------------------------------------------------------------------

def copy_tree(obj, parent=None):
    new = obj.copy()
    if obj.data:
        new.data = obj.data.copy()
    bpy.context.collection.objects.link(new)
    new.parent = parent
    for child in obj.children:
        copy_tree(child, new)
    return new


def set_smile(obj, value):
    for o in (obj, *obj.children_recursive):
        if o.type == "MESH" and o.data.shape_keys:
            o.data.shape_keys.key_blocks["smile"].value = value
        if o.name.startswith(("lidL", "lidR")):
            o.rotation_euler.x -= SMILE_LID * value  # same as SMILE_LID in app/scene/head.ts


def render(root, path, views, size):
    """Draws the head from several sides in one picture. A view is (turn in degrees, smile)."""
    scene = bpy.context.scene
    for i, (turn, value) in enumerate(views):
        copy = copy_tree(root)
        copy.location.x = (i - (len(views) - 1) / 2) * 2.55
        copy.rotation_euler.z = np.radians(turn)
        set_smile(copy, value)
    for o in (root, *root.children_recursive):
        o.hide_render = True

    camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    camera.location = (0, -20, 0.55)
    camera.rotation_euler = (np.radians(89), 0, 0)
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 2.55 * len(views)
    scene.collection.objects.link(camera)
    scene.camera = camera
    for energy, location, scale in ((1500, (-6, -10, 8), 6), (500, (9, -8, 2), 8), (900, (2, 9, 8), 5)):
        light = bpy.data.objects.new("light", bpy.data.lights.new("light", "AREA"))
        light.data.energy, light.data.size = energy, scale
        light.location = location
        light.rotation_euler = (-light.location).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(light)
    world = bpy.data.worlds.new("world")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.42, 0.7, 0.68, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.7

    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "Standard"
    scene.render.resolution_x = size * len(views)
    scene.render.resolution_y = int(size * 1.08)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--render")
    parser.add_argument("--glb")
    parser.add_argument("--light", action="store_true", help="simpler curls, for phones")
    parser.add_argument("--views", default="0:0,-35:0,-90:0,0:1", help="turn:smile, separated by commas")
    parser.add_argument("--size", type=int, default=420)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

    bpy.ops.wm.read_factory_settings(use_empty=True)
    root = build_head(args.light)
    meshes = [o for o in root.children_recursive if o.type == "MESH"]
    print("TRIANGLES", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes})
    if args.glb:
        bpy.ops.export_scene.gltf(filepath=os.path.abspath(args.glb), export_format="GLB", export_morph=True,
                                  export_morph_normal=True, export_animations=False, export_yup=True)
    if args.render:
        views = [tuple(float(n) for n in v.split(":")) for v in args.views.split(",")]
        render(root, os.path.abspath(args.render), views, args.size)


if __name__ == "__main__":
    main()
