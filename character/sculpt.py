"""Small sculpting toolkit: signed distance shapes, meshing, and tubes. Needs only numpy.

Axes follow Blender: x is his left/right, the face looks towards -y, z is up.
"""

import numpy as np


# --- Shapes: each returns the distance to the surface (negative inside) ---------------

def ellipsoid(p, center, radii):
    q = p - np.asarray(center, float)
    r = np.asarray(radii, float)
    k0 = np.linalg.norm(q / r, axis=-1)
    k1 = np.linalg.norm(q / (r * r), axis=-1)
    return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -r.min())


def capsule(p, a, b, ra, rb=None):
    """Rounded stick from a to b, with its own radius at each end."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    rb = ra if rb is None else rb
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)


def rotate(p, center, rx=0.0, ry=0.0, rz=0.0):
    """Turns space around a point, so shapes evaluated in it look rotated the other way."""
    q = p - np.asarray(center, float)
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    m = (np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
         @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
         @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]))
    return q @ m


def join(a, b, k):
    """Smooth union."""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def cut(a, b, k):
    """Smoothly removes b from a."""
    return -join(-a, b, k)


def both(a, b, k):
    """Smooth intersection."""
    return -join(-a, -b, k)


def mirrored(p):
    """Folds space so a shape made at +x appears on both sides."""
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0])
    return q


# --- Meshing ----------------------------------------------------------------------------

def gradient(sdf, p, e=1e-3):
    g = np.stack([sdf(p + e * axis) - sdf(p - e * axis) for axis in np.eye(3)], -1)
    return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)


def mesh_from(sdf, low, high, cell):
    """Surface nets: turns a distance function into an even quad mesh."""
    axes = [np.arange(l, h + cell, cell) for l, h in zip(low, high)]
    grid = np.stack(np.meshgrid(*axes, indexing="ij"), -1)
    v = sdf(grid.reshape(-1, 3)).reshape(grid.shape[:3])
    inside = v < 0

    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    n = np.array(v.shape) - 1
    part = lambda a, c: a[c[0]:c[0] + n[0], c[1]:c[1] + n[1], c[2]:c[2] + n[2]]

    total = np.zeros((*n, 3))
    count = np.zeros(tuple(n))
    for a in corners:
        for axis in range(3):
            if a[axis]:
                continue
            b = list(a)
            b[axis] = 1
            va, vb = part(v, a), part(v, b)
            crossing = part(inside, a) != part(inside, b)
            t = np.where(crossing, va / np.where(crossing, va - vb, 1), 0)
            offset = np.broadcast_to(np.array(a, float), (*n, 3)).copy()
            offset[..., axis] += t
            total += np.where(crossing[..., None], offset, 0)
            count += crossing

    active = count > 0
    index = -np.ones(tuple(n), int)
    index[active] = np.arange(active.sum())
    cells = np.argwhere(active)
    points = np.array(low) + (cells + total[active] / count[active][:, None]) * cell

    quads = []
    for axis in range(3):
        u, w = (axis + 1) % 3, (axis + 2) % 3
        lo = [slice(None)] * 3
        hi = [slice(None)] * 3
        lo[axis], hi[axis] = slice(0, -1), slice(1, None)
        first, second = inside[tuple(lo)], inside[tuple(hi)]
        for flip, mask in ((False, first & ~second), (True, ~first & second)):
            e = np.argwhere(mask)
            e = e[(e[:, u] > 0) & (e[:, w] > 0) & (e[:, u] < n[u]) & (e[:, w] < n[w])]
            ring = []
            for du, dw in ((1, 1), (0, 1), (0, 0), (1, 0)):
                c = e.copy()
                c[:, u] -= du
                c[:, w] -= dw
                ring.append(index[c[:, 0], c[:, 1], c[:, 2]])
            q = np.stack(ring, -1)
            quads.append(q[:, ::-1] if flip else q)

    # Pull every point exactly onto the surface
    for _ in range(4):
        d = np.clip(sdf(points), -cell, cell)
        points = points - d[:, None] * gradient(sdf, points)
    return points, np.concatenate(quads)


def tube(path, radii, sides=8, flat=None, up=None):
    """A closed tube along a path. `flat` squashes it along `up` (one direction per point)."""
    path = np.asarray(path, float)
    n = len(path)
    tangent = np.gradient(path, axis=0)
    tangent /= np.maximum(np.linalg.norm(tangent, axis=1, keepdims=True), 1e-9)
    if up is None:
        # Carry a frame along the path, so it never twists
        seed = np.array([0, 0, 1.0]) if abs(tangent[0][2]) < 0.9 else np.array([1.0, 0, 0])
        frame = [seed - tangent[0] * (seed @ tangent[0])]
        for t in tangent[1:]:
            f = frame[-1] - t * (frame[-1] @ t)
            frame.append(f / np.linalg.norm(f))
        up = np.array(frame)
    normal = up - tangent * np.sum(up * tangent, 1, keepdims=True)
    normal /= np.linalg.norm(normal, axis=1, keepdims=True)
    side = np.cross(tangent, normal)
    squash = np.ones(n) if flat is None else np.broadcast_to(flat, n)

    angle = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    r = np.asarray(radii, float)[:, None, None]
    rings = (path[:, None] + side[:, None] * np.cos(angle)[None, :, None] * r
             + normal[:, None] * np.sin(angle)[None, :, None] * r * squash[:, None, None])
    points = np.concatenate([rings.reshape(-1, 3), path[:1], path[-1:]])

    faces = []
    for i in range(n - 1):
        for j in range(sides):
            k = (j + 1) % sides
            faces.append((i * sides + j, i * sides + k, (i + 1) * sides + k, (i + 1) * sides + j))
    start, end = n * sides, n * sides + 1
    for j in range(sides):
        k = (j + 1) % sides
        faces.append((start, k, j))
        faces.append((end, (n - 1) * sides + j, (n - 1) * sides + k))
    return points, faces
