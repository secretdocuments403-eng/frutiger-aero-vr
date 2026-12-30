#!/usr/bin/env python3
"""Builds public/play/models/gorilla.glb, the player model, from smooth shapes.

Needs numpy and Pillow.  Run from the repo root:  python3 -I tools/make_gorilla.py
The gorilla faces -z, stands in a T pose and is about 3 units tall (the game scales it down).
It also stores the outline of its body, arms and head, so the game can fit clothes to it.
"""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw

rng = np.random.default_rng(7)
A = np.array

# ---------- smooth shapes (signed distance: negative is inside) ----------
def ellipsoid(p, c, r):
    q = p - A(c, float); r = A(r, float)
    k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1)
    return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -r.min())

def cone(p, a, b, ra, rb):
    a = A(a, float); b = A(b, float); ab = b - a
    t = np.clip((p - a) @ ab / (ab @ ab), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)

def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)

def cut(a, b, k):  # take b away from a
    return -smin(-a, b, k)

def union(k, *d):
    out = d[0]
    for e in d[1:]:
        out = smin(out, e, k)
    return out

# ---------- the parts of the gorilla ----------
def torso_core(p):
    return union(.16,
        ellipsoid(p, (0, 1.46, 0), (.73, .52, .6)),
        ellipsoid(p, (0, 1.7, .08), (.62, .36, .5)),
        ellipsoid(p, (0, .98, -.04), (.6, .56, .55)),
        ellipsoid(p, (0, .7, .05), (.5, .37, .45)),
        cone(p, (0, 1.72, .06), (0, 2.16, .03), .32, .27),
        ellipsoid(p, (.27, 1.5, -.41), (.31, .22, .2)),
        ellipsoid(p, (-.27, 1.5, -.41), (.31, .22, .2)))

SHOULDER, ELBOW, WRIST, AY = .62, 1.82, 2.74, 1.53

def arm(p, s):
    up = union(.14,
        cone(p, (s * SHOULDER, 1.57, .02), (s * ELBOW, AY, .04), .34, .25),
        ellipsoid(p, (s * 1.12, AY + .01, -.04), (.42, .32, .32)),
        ellipsoid(p, (s * 1.0, AY + .02, .08), (.4, .3, .3)))
    low = union(.14,
        cone(p, (s * ELBOW, AY, .04), (s * WRIST, AY - .02, 0), .26, .17),
        ellipsoid(p, (s * 2.12, AY, .01), (.42, .32, .31)))
    return smin(up, low, .1)

def body_sdf(p):
    d = torso_core(p)
    for s in (-1, 1):
        shoulder = ellipsoid(p, (s * .63, 1.6, .03), (.42, .38, .38))
        d = smin(d, smin(shoulder, arm(p, s), .14), .17)
    return d

def head_sdf(p, ears=True):
    d = union(.1,
        ellipsoid(p, (0, 2.48, .03), (.5, .46, .5)),
        ellipsoid(p, (0, 2.74, .15), (.2, .26, .32)),        # the crest
        ellipsoid(p, (0, 2.36, .17), (.42, .42, .37)),
        cone(p, (-.29, 2.66, -.41), (.29, 2.66, -.41), .115, .115),  # brow ridge
        ellipsoid(p, (.27, 2.3, -.28), (.22, .23, .24)),
        ellipsoid(p, (-.27, 2.3, -.28), (.22, .23, .24)),
        ellipsoid(p, (0, 2.07, -.27), (.33, .18, .33)),      # jaw
        cone(p, (0, 2.0, .06), (0, 2.3, .04), .29, .34))
    d = smin(d, ellipsoid(p, (0, 2.2, -.43), (.33, .25, .31)), .07)   # muzzle
    for s in (-1, 1):
        d = cut(d, ellipsoid(p, (s * .195, 2.52, -.55), (.135, .095, .13)), .045)   # eye sockets
    d = smin(d, cone(p, (0, 2.58, -.5), (0, 2.38, -.66), .055, .07), .05)          # bridge of the nose
    for s in (-1, 1):
        d = smin(d, ellipsoid(p, (s * .1, 2.33, -.68), (.11, .085, .08)), .05)     # flared nose
    for s in (-1, 1):
        d = cut(d, ellipsoid(p, (s * .085, 2.315, -.76), (.05, .032, .075)), .018)  # nostrils
    mouth = np.minimum(cone(p, (-.235, 2.085, -.665), (0, 2.115, -.755), .017, .022),
                       cone(p, (0, 2.115, -.755), (.235, 2.085, -.665), .022, .017))
    d = cut(d, mouth, .02)
    if ears:
        for s in (-1, 1):
            ear = cut(ellipsoid(p, (s * .545, 2.43, .02), (.1, .17, .125)),
                      ellipsoid(p, (s * .63, 2.43, -.035), (.055, .105, .075)), .03)
            d = smin(d, ear, .04)
    return d

def leg_sdf(p, s):
    """A short, bent gorilla leg with a long flat foot and a thumb-like big toe."""
    hip, knee, ankle = (s * .27, .66, .07), (s * .47, .37, -.2), (s * .42, .13, .04)
    d = union(.1,
        cone(p, hip, knee, .23, .15),
        ellipsoid(p, (s * .33, .55, .04), (.21, .2, .23)),
        cone(p, knee, ankle, .14, .09),
        ellipsoid(p, (s * .45, .28, -.07), (.12, .15, .13)))
    foot = union(.05,
        cone(p, (s * .42, .09, .07), (s * .45, .065, -.2), .085, .068),
        cone(p, (s * .39, .065, -.01), (s * .24, .045, -.17), .058, .036))
    for k in (-.072, 0, .068):
        foot = smin(foot, cone(p, (s * .45 + k * .7, .062, -.19), (s * .46 + k * 1.15, .042, -.33), .042, .031), .025)
    return smin(d, foot, .06)

FINGERS = [-.138, -.046, .046, .138]

def hand_sdf(p, s):
    w = WRIST
    d = union(.07,
        cone(p, (s * (w - .14), AY - .02, 0), (s * (w + .1), AY - .025, 0), .175, .165),
        ellipsoid(p, (s * (w + .19), AY - .035, 0), (.22, .115, .215)))
    for i, z in enumerate(FINGERS):
        short = .035 if i == 3 else 0
        a = (s * (w + .29), AY - .03, z * .98)
        b = (s * (w + .49 - short), AY - .055, z * 1.06)
        c = (s * (w + .59 - short * 1.4), AY - .17, z * 1.08)
        e = (s * (w + .55 - short * 1.4), AY - .25, z * 1.08)
        f = union(.025, cone(p, a, b, .056, .05), cone(p, b, c, .05, .045), cone(p, c, e, .045, .037))
        d = smin(d, f, .03)
    thumb = union(.03,
        cone(p, (s * (w + .06), AY - .06, -.14), (s * (w + .22), AY - .13, -.27), .085, .065),
        cone(p, (s * (w + .22), AY - .13, -.27), (s * (w + .36), AY - .19, -.28), .064, .048))
    return smin(d, thumb, .05)

# ---------- turning a shape into triangles ----------
def surface(sdf, lo, hi, cell):
    lo = A(lo, float); n = np.ceil((A(hi, float) - lo) / cell).astype(int) + 1
    axes = [lo[i] + np.arange(n[i]) * cell for i in range(3)]
    grid = np.stack(np.meshgrid(*axes, indexing='ij'), -1).reshape(-1, 3)
    val = np.concatenate([sdf(grid[i:i + 200000]) for i in range(0, len(grid), 200000)]).reshape(n)
    val[val == 0] = 1e-6
    inside = val < 0
    total = np.zeros((*(n - 1), 3)); count = np.zeros(n - 1)
    for axis in range(3):
        u, v = [i for i in range(3) if i != axis]
        a = [slice(None)] * 3; b = [slice(None)] * 3
        a[axis] = slice(0, n[axis] - 1); b[axis] = slice(1, n[axis])
        cross = inside[tuple(a)] != inside[tuple(b)]
        idx = np.argwhere(cross)
        v0 = val[tuple(a)][cross]; v1 = val[tuple(b)][cross]
        pt = lo + idx * cell; pt[:, axis] += cell * v0 / (v0 - v1)
        for du in (0, 1):
            for dv in (0, 1):
                c = idx.copy(); c[:, u] -= du; c[:, v] -= dv
                ok = np.all((c >= 0) & (c < n - 1), axis=1)
                np.add.at(total, tuple(c[ok].T), pt[ok]); np.add.at(count, tuple(c[ok].T), 1)
    used = count > 0
    index = -np.ones(n - 1, int); index[used] = np.arange(used.sum())
    verts = total[used] / count[used][:, None]
    tris = []
    for axis in range(3):
        u, v = [(1, 2), (2, 0), (0, 1)][axis]
        a = [slice(None)] * 3; b = [slice(None)] * 3
        a[axis] = slice(0, n[axis] - 1); b[axis] = slice(1, n[axis])
        cross = inside[tuple(a)] != inside[tuple(b)]
        idx = np.argwhere(cross)
        ok = (idx[:, u] > 0) & (idx[:, v] > 0) & (idx[:, u] < n[u] - 1) & (idx[:, v] < n[v] - 1)
        idx = idx[ok]; flip = ~inside[tuple(a)][tuple(idx.T)]
        def at(du, dv):
            c = idx.copy(); c[:, u] -= du; c[:, v] -= dv
            return index[tuple(c.T)]
        q = np.stack([at(1, 1), at(0, 1), at(0, 0), at(1, 0)], 1)
        q[flip] = q[flip][:, ::-1]
        tris.append(q[:, [0, 1, 2]]); tris.append(q[:, [0, 2, 3]])
    tris = np.concatenate(tris)
    # smooth out the grid steps, then pull every point back onto the true surface
    edges = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]])
    for _ in range(3):
        s = np.zeros_like(verts); c = np.zeros(len(verts))
        np.add.at(s, edges[:, 0], verts[edges[:, 1]]); np.add.at(c, edges[:, 0], 1)
        verts = verts * .4 + .6 * s / np.maximum(c, 1)[:, None]
        g = gradient(sdf, verts)
        verts = verts - g * np.clip(sdf(verts), -cell, cell)[:, None]
    return verts, tris

def gradient(sdf, p, e=.004):
    g = np.stack([sdf(p + A(d) * e) - sdf(p - A(d) * e) for d in ((1, 0, 0), (0, 1, 0), (0, 0, 1))], 1)
    return g / np.maximum(np.linalg.norm(g, axis=1), 1e-9)[:, None]

def shade(sdf, v, n):
    """Darkens creases: armpits, eye sockets, nostrils and between the fingers."""
    occ = np.zeros(len(v)); weight = 1.0
    for h in (.04, .09, .17, .28):
        occ += weight * np.clip(h - sdf(v + n * h), 0, None) / h; weight *= .7
    return np.clip(1 - occ * .42, .35, 1)

def noise(p, scale, seed):
    r = np.random.default_rng(seed); out = np.zeros(len(p))
    for _ in range(5):
        d = r.normal(size=3); d /= np.linalg.norm(d)
        out += np.sin(p @ d * scale * (.6 + r.random()) + r.random() * 6.3)
    return out / 5

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

# ---------- colours ----------
def rgb(h):
    return A([(h >> 16) & 255, (h >> 8) & 255, h & 255], float) / 255

def fur_tone(v):
    """Brightness of the fur: the game multiplies it by the gorilla's colour."""
    x, y, z = v[:, 0], v[:, 1], v[:, 2]
    tone = 1 + .2 * noise(v, 9, 3) + .14 * noise(v, 23, 4)
    saddle = smooth(.02, .42, z) * smooth(.55, .85, y) * (1 - smooth(1.42, 1.85, y)) * (1 - smooth(.45, .8, np.abs(x)))
    tone = tone * (1 + 1.25 * saddle)          # the silver back
    tone *= 1 + .12 * smooth(2.72, 2.98, y)    # crest
    return np.repeat(tone[:, None], 3, 1)

def skin_parts(v):
    x, y, z = v[:, 0], v[:, 1], v[:, 2]
    face = (z < -.2) & (((x / .385) ** 2 + ((y - 2.34) / .41) ** 2) < 1 + .1 * noise(v, 17, 9))
    ears = (np.abs(x) > .5) & (y > 2.24) & (y < 2.63) & (x * 0 == 0)
    chest = (z < -.3) & (((x / .47) ** 2 + ((y - 1.45) / .37) ** 2) < 1 + .25 * noise(v, 13, 11))
    hand = (np.abs(x) > WRIST + .02) & (y < AY + .03 + .03 * noise(v, 20, 5)) | (np.abs(x) > WRIST + .3)
    foot = y < .15 + .025 * noise(v, 20, 7)
    return face | (ears & (y > 2.2)) | chest | hand | foot

def skin_tone(v):
    x, y, z = v[:, 0], v[:, 1], v[:, 2]
    c = np.tile(rgb(0x7d6558), (len(v), 1))
    def blend(colour, w):
        nonlocal c
        c = c + (rgb(colour) - c) * np.clip(w, 0, 1)[:, None]
    head = y > 1.95
    blend(0x3a2d2a, head * (1 - smooth(.08, .2, np.hypot(x * .8, y - 2.33))))           # nose
    blend(0x8a6c60, head * (1 - smooth(.08, .17, np.hypot(x * .7, y - 2.19))) * (z < -.55))  # upper lip
    blend(0x2a1e1c, head * (1 - smooth(.02, .05, np.abs(y - (2.108 - .5 * x * x)))) * (np.abs(x) < .24) * (z < -.55))
    blend(0x4c3b34, head * smooth(2.58, 2.68, y))                                        # brow
    blend(0x33261f, head * (1 - smooth(.09, .16, np.hypot(np.abs(x) - .195, (y - 2.52) * 1.3))))  # round the eyes
    blend(0x584540, (~head) * (np.abs(x) < .6) * smooth(1.1, 1.3, y) * .6)
    blend(0x43342f, y < .2)                                                             # soles and toes
    c = c * (1 + .13 * noise(v, 31, 21) + .08 * noise(v, 67, 22))[:, None]
    return c

# ---------- skinning: which bones move each point ----------
BONES = [('Hips', None, (0, .5, 0)), ('Chest', 0, (0, 1.15, 0)), ('Head', 1, (0, 2.02, .02)),
         ('UpperArmL', 1, (-SHOULDER, 1.56, .02)), ('LowerArmL', 3, (-ELBOW, AY, .04)), ('HandL', 4, (-WRIST, AY - .02, 0)),
         ('UpperArmR', 1, (SHOULDER, 1.56, .02)), ('LowerArmR', 6, (ELBOW, AY, .04)), ('HandR', 7, (WRIST, AY - .02, 0)),
         ('Neck', 1, (0, 1.93, .04)),                      # the game squashes this one in your own view
         ('LegL', 0, (-.27, .66, .07)), ('LegR', 0, (.27, .66, .07))]

def weights(part, v):
    ax = np.abs(v[:, 0]); left = v[:, 0] < 0
    j = np.zeros((len(v), 4), np.uint8); w = np.zeros((len(v), 4), np.float32)
    if part == 'head':
        j[:, 0] = 2; w[:, 0] = 1
        return j, w
    if part == 'leg':
        h = smooth(.48, .68, v[:, 1])
        j[:, 0] = np.where(left, 10, 11); j[:, 1] = 0; w[:, 0] = 1 - h; w[:, 1] = h
        return j, w
    up, low, hand = np.where(left, 3, 6), np.where(left, 4, 7), np.where(left, 5, 8)
    if part == 'hand':
        h = smooth(WRIST - .09, WRIST + .08, ax)
        j[:, 0] = hand; j[:, 1] = low; w[:, 0] = h; w[:, 1] = 1 - h
        return j, w
    near = smooth(1.02, 1.3, v[:, 1])
    armness = smooth(.5, .92, ax) * np.where(ax > 1.0, 1, near)
    lower = smooth(ELBOW - .17, ELBOW + .17, ax)
    wrist = smooth(WRIST - .16, WRIST + .06, ax) * .6
    j[:, 0] = 1; w[:, 0] = 1 - armness
    j[:, 1] = up; w[:, 1] = armness * (1 - lower)
    j[:, 2] = low; w[:, 2] = armness * lower * (1 - wrist)
    j[:, 3] = hand; w[:, 3] = armness * lower * wrist
    neck = smooth(1.86, 2.08, v[:, 1]) * (1 - smooth(.36, .48, ax))
    top = (armness < 1e-4) & (neck > 0)
    j[top, 1] = 9; w[top, 1] = neck[top]; w[top, 0] = 1 - neck[top]
    return j, w

# ---------- how the fur picture is wrapped round each part ----------
def wrap(part, v, centroid):
    x, y, z = v[:, 0], v[:, 1], v[:, 2]
    arm_like = np.abs(centroid[:, 0]) > .86
    if part == 'head':
        u = np.arctan2(x, z) / (2 * np.pi) * 5; t = y * 2.4; period = 5
        return u, t, np.full(len(v), period)
    u_body = np.arctan2(x, z) / (2 * np.pi) * 6
    u_arm = np.arctan2(z, y - AY) / (2 * np.pi) * 3
    u = np.where(arm_like, u_arm, u_body)
    t = np.where(arm_like, np.abs(x) * 1.7, -y * 1.7)
    return u, t, np.where(arm_like, 3, 6)

# ---------- one mesh ----------
def build_part(sdf, part, lo, hi, cell, keep=None):
    v, t = surface(sdf, lo, hi, cell)
    if keep is not None:
        t = t[keep(v[t].mean(1))]
    n = gradient(sdf, v)
    return v, n, t, shade(body_sdf if part == 'body' else body_and_head, v, n)  # the neck stays light: you see it with the head off

def body_and_head(p):
    d = np.minimum(body_sdf(p), head_sdf(p))
    return np.minimum(d, np.minimum(hand_sdf(p, -1), hand_sdf(p, 1)))

def corners(part, v, n, t, ao, kind):
    """Three separate points for every triangle, with the fur picture wrapped on."""
    ids = t.reshape(-1); cen = np.repeat(v[t].mean(1), 3, 0)
    u, s, period = wrap(part, v[ids], cen)
    u = u.reshape(-1, 3); period = period.reshape(-1, 3)
    wraps = (u.max(1) - u.min(1)) > period[:, 0] / 2
    u = np.where(wraps[:, None] & (u < 0), u + period, u).reshape(-1)
    colour = (fur_tone(v[ids]) if kind == 'fur' else skin_tone(v[ids])) * (ao[ids] ** (1.0 if kind == 'fur' else .9))[:, None]
    j, w = weights(part, v[ids])
    return dict(POSITION=v[ids], NORMAL=n[ids], TEXCOORD_0=np.stack([u, s], 1), COLOR_0=colour, JOINTS_0=j, WEIGHTS_0=w)

def tufts(part, v, n, t, ao, count, length):
    """Little locks of hair standing off the surface, so the outline is furry instead of smooth plastic."""
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    pick = rng.choice(len(t), count, p=area / area.sum())
    r1 = np.sqrt(rng.random(count))[:, None]; r2 = rng.random(count)[:, None]
    wa, wb, wc = 1 - r1, r1 * (1 - r2), r1 * r2
    base = a[pick] * wa + b[pick] * wb + c[pick] * wc
    nn = n[t[pick, 0]] * wa + n[t[pick, 1]] * wb + n[t[pick, 2]] * wc
    nn /= np.linalg.norm(nn, axis=1)[:, None]
    shade_ = (ao[t[pick, 0]] * wa[:, 0] + ao[t[pick, 1]] * wb[:, 0] + ao[t[pick, 2]] * wc[:, 0])
    flow = np.tile(A([0, -1, .15]), (count, 1))
    if part == 'head':
        flow = np.tile(A([0, -.35, 1.0]), (count, 1))
    else:
        arms = np.abs(base[:, 0]) > .86
        flow[arms] = np.stack([np.sign(base[arms, 0]) * .8, -np.ones(arms.sum()) * .7, np.zeros(arms.sum()) + .1], 1)
    flow = flow - nn * (flow * nn).sum(1)[:, None]
    flow /= np.maximum(np.linalg.norm(flow, axis=1), 1e-6)[:, None]
    flow += rng.normal(0, .28, flow.shape)
    side = np.cross(flow, nn); side /= np.maximum(np.linalg.norm(side, axis=1), 1e-6)[:, None]
    width = (.012 + .012 * rng.random(count))[:, None]
    long = (length * (.6 + .8 * rng.random(count)))[:, None]
    p0 = base - side * width + nn * .002; p1 = base + side * width + nn * .002
    p2 = base + flow * long + nn * long * .22
    pos = np.stack([p0, p1, p2], 1)
    face = np.cross(p1 - p0, p2 - p0); turn = (face * nn).sum(1) < 0
    pos[turn] = pos[turn][:, [1, 0, 2]]
    pos = pos.reshape(-1, 3)
    tone = fur_tone(base) * shade_[:, None]
    colour = np.repeat(tone, 3, 0) * np.tile(A([.92, .92, 1.3]), count)[:, None]
    bases = np.repeat(base, 3, 0)
    j, w = weights(part, bases)
    u, s, _ = wrap(part, bases, bases)
    return dict(POSITION=pos, NORMAL=np.repeat(nn, 3, 0), TEXCOORD_0=np.stack([u, s], 1), COLOR_0=colour, JOINTS_0=j, WEIGHTS_0=w)

def eyes():
    out = None
    for s in (-1, 1):
        c = A([s * .19, 2.52, -.47]); r = .07
        v, t = surface(lambda p: np.linalg.norm(p - c, axis=1) - r, c - .11, c + .11, .017)
        n = (v - c) / r
        look = A([s * -.04, -.02, -1.0]); look /= np.linalg.norm(look)
        d = n @ look
        col = np.tile(rgb(0x2a1b16), (len(v), 1))
        col[d > .66] = rgb(0x3a1e0c); col[d > .84] = rgb(0x5c3414); col[d > .93] = rgb(0x0c0806)
        glint = A([-.35, .42, -1.0]); glint /= np.linalg.norm(glint)
        col[n @ glint > .982] = (.85, .88, .92)
        ids = t.reshape(-1)
        j = np.zeros((len(ids), 4), np.uint8); w = np.zeros((len(ids), 4), np.float32); j[:, 0] = 2; w[:, 0] = 1
        part = dict(POSITION=v[ids], NORMAL=n[ids], TEXCOORD_0=np.zeros((len(ids), 2)), COLOR_0=col[ids], JOINTS_0=j, WEIGHTS_0=w)
        out = part if out is None else {k: np.concatenate([out[k], part[k]]) for k in out}
    return out

def fur_picture():
    """A grey picture of fine hairs that runs seamlessly in both directions."""
    size = 256
    img = Image.new('L', (size, size), 196); d = ImageDraw.Draw(img)
    r = np.random.default_rng(5)
    for _ in range(2600):
        x, y = r.random() * size, r.random() * size; ln = 9 + r.random() * 20; lean = (r.random() - .5) * 7
        tone = int(r.choice([120, 150, 175, 215, 240, 255]))
        for dx in (-size, 0, size):
            for dy in (-size, 0, size):
                d.line([(x + dx, y + dy), (x + dx + lean, y + dy + ln)], fill=tone, width=1 + int(r.random() < .35))
    buf = io.BytesIO(); img.convert('RGB').save(buf, 'PNG', optimize=True)
    return buf.getvalue()

# ---------- outlines, so clothes can be fitted ----------
def reach(sdf, origin, direction, far):
    r = np.arange(far, 0, -.006)
    pts = origin + r[:, None] * direction
    hit = np.nonzero(sdf(pts) < 0)[0]
    return float(r[hit[0]]) if len(hit) else 0.0

def outlines():
    ys = np.arange(.3, 2.11, .06); angles = 48
    torso = [[round(reach(torso_core, A([0, y, 0.]), A([np.sin(a), 0, np.cos(a)]), 1.4), 3)
              for a in np.arange(angles) * 2 * np.pi / angles] for y in ys]
    xs = np.arange(.4, 3.01, .1); arms = []
    for x in xs:
        arms.append(round(max(reach(body_sdf if x > .95 else lambda p: arm(p, 1), A([x, AY, 0.]),
                                    A([0, np.sin(a), np.cos(a)]), .8) for a in np.arange(24) * np.pi / 12), 3))
    centre = A([0, 2.4, 0.]); n_el, n_az = 37, 72
    head = []
    for el in np.linspace(-np.pi / 2, np.pi / 2, n_el):
        head.append([round(reach(lambda p: head_sdf(p, ears=False), centre,
                                 A([np.cos(el) * np.sin(az), np.sin(el), np.cos(el) * np.cos(az)]), 1.2), 3)
                     for az in np.arange(n_az) * 2 * np.pi / n_az])
    return dict(torso=dict(y0=.3, dy=.06, r=torso), arm=dict(x0=.4, dx=.1, y=AY, r=arms),
                head=dict(c=[0, 2.4, 0], r=head), wrist=WRIST, shoulder=SHOULDER)

# ---------- writing the file ----------
def write_glb(path, meshes, extras, picture):
    blob = bytearray(); views = []; accessors = []
    def add(data, target=None):
        while len(blob) % 4: blob.append(0)
        view = dict(buffer=0, byteOffset=len(blob), byteLength=len(data))
        if target: view['target'] = target
        blob.extend(data); views.append(view)
        return len(views) - 1
    def accessor(arr, ctype, kind, target=34962, bounds=False, normalized=False):
        a = dict(bufferView=add(arr.tobytes(), target), componentType=ctype, count=len(arr), type=kind)
        if bounds: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        if normalized: a['normalized'] = True
        accessors.append(a)
        return len(accessors) - 1
    materials = [
        dict(name='fur_002', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.9)),
        dict(name='skin_001', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.7)),
        dict(name='eyes_005', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.15))]
    nodes = []; gl_meshes = []; skinned = []
    for i, (name, parent, pos) in enumerate(BONES):
        at = A(pos, float) - (A(BONES[parent][2], float) if parent is not None else 0)
        nodes.append(dict(name=name, translation=[round(float(q), 5) for q in at]))
        if parent is not None:
            nodes[parent].setdefault('children', []).append(i)
    triangles = 0
    for name, material, data in meshes:
        # join points that are the same
        rows = np.concatenate([data['POSITION'], data['NORMAL'], data['TEXCOORD_0'], data['COLOR_0'], data['WEIGHTS_0'], data['JOINTS_0']], 1)
        _, first, inverse = np.unique(np.round(rows, 4), axis=0, return_index=True, return_inverse=True)
        small = {k: q[first] for k, q in data.items()}
        index = inverse.reshape(-1).astype(np.uint16 if len(first) < 65535 else np.uint32)
        attrs = dict(
            POSITION=accessor(small['POSITION'].astype(np.float32), 5126, 'VEC3', bounds=True),
            NORMAL=accessor(small['NORMAL'].astype(np.float32), 5126, 'VEC3'),
            TEXCOORD_0=accessor(small['TEXCOORD_0'].astype(np.float32), 5126, 'VEC2'),
            COLOR_0=accessor(small['COLOR_0'].astype(np.float32), 5126, 'VEC3'),
            JOINTS_0=accessor(small['JOINTS_0'].astype(np.uint8), 5121, 'VEC4'),
            WEIGHTS_0=accessor(small['WEIGHTS_0'].astype(np.float32), 5126, 'VEC4'))
        ind = accessor(index, 5123 if index.dtype == np.uint16 else 5125, 'SCALAR', target=34963)
        gl_meshes.append(dict(name=name, primitives=[dict(attributes=attrs, indices=ind, material=material)]))
        skinned.append(len(nodes))
        nodes.append(dict(name=name, mesh=len(gl_meshes) - 1, skin=0))
        triangles += len(index) // 3
    inverse_bind = np.stack([np.eye(4, dtype=np.float32) for _ in BONES])
    for i, (_, _, pos) in enumerate(BONES):
        inverse_bind[i, 3, :3] = -A(pos, np.float32)   # glTF matrices are column by column
    accessors.append(dict(bufferView=add(inverse_bind.tobytes()), componentType=5126, count=len(BONES), type='MAT4'))
    skin = dict(joints=list(range(len(BONES))), inverseBindMatrices=len(accessors) - 1, skeleton=0)
    image = add(picture)
    gltf = dict(asset=dict(version='2.0', generator='Frutiger Aero VR make_gorilla.py'), scene=0,
                scenes=[dict(nodes=[0] + skinned, extras=extras)], nodes=nodes, meshes=gl_meshes, skins=[skin],
                materials=materials, textures=[dict(source=0, sampler=0)], samplers=[dict(wrapS=10497, wrapT=10497)],
                images=[dict(bufferView=image, mimeType='image/png')],
                accessors=accessors, bufferViews=views, buffers=[dict(byteLength=len(blob))])
    text = json.dumps(gltf, separators=(',', ':')).encode()
    text += b' ' * (-len(text) % 4)
    while len(blob) % 4: blob.append(0)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(text) + 8 + len(blob)))
        f.write(struct.pack('<I4s', len(text), b'JSON') + text)
        f.write(struct.pack('<I4s', len(blob), b'BIN\0') + bytes(blob))
    return triangles

def main(out='public/play/models/gorilla.glb'):
    meshes = []
    body = build_part(body_sdf, 'body', (-3.05, .25, -.85), (3.05, 2.45, .85), .08,
                      keep=lambda c: np.abs(c[:, 0]) < WRIST - .02)
    head = build_part(head_sdf, 'head', (-.75, 1.9, -.9), (.75, 3.12, .65), .042,
                      keep=lambda c: c[:, 1] > 1.93)
    hand_parts = [build_part(lambda p, s=s: hand_sdf(p, s), 'hand',
                             (min(s * (WRIST - .34), s * (WRIST + .72)), AY - .36, -.4),
                             (max(s * (WRIST - .34), s * (WRIST + .72)), AY + .24, .3), .037) for s in (-1, 1)]

    leg_parts = [build_part(lambda p, s=s: leg_sdf(p, s), 'leg',
                            (min(s * .05, s * .78), -.04, -.45), (max(s * .05, s * .78), .95, .42), .04) for s in (-1, 1)]

    def split(part, built, label):
        v, n, t, ao = built
        c = v[t].mean(1)
        skin = skin_parts(c) & ~((label == 'Body') & (c[:, 1] > 1.9))     # the face is on the head, not the neck under it
        for kind, mat, sel in (('fur', 0, ~skin), ('skin', 1, skin)):
            if sel.any():
                meshes.append((f'{label}_{kind}', mat, corners(part, v, n, t[sel], ao, kind)))
        return t[~skin]

    fur_body = split('body', body, 'Body')
    fur_head = split('head', head, 'Head')
    fur_hands = [split('hand', h, f'Hand{i}') for i, h in enumerate(hand_parts)]
    for i, leg in enumerate(leg_parts):
        fur_leg = split('leg', leg, f'Leg{i}')
        lv, ln, lt, lao = leg
        high = fur_leg[lv[fur_leg].mean(1)[:, 1] > .25]
        meshes.append((f'Leg{i}_tufts', 0, tufts('leg', lv, ln, high, lao, 180, .085)))
    v, n, t, ao = body
    cx = v[fur_body].mean(1)[:, 0]
    meshes.append(('Tufts_torso', 0, tufts('body', v, n, fur_body[np.abs(cx) < .86], ao, 1500, .11)))
    meshes.append(('Tufts_arms', 0, tufts('body', v, n, fur_body[np.abs(cx) >= .86], ao, 900, .11)))
    hv, hn, ht, hao = head
    meshes.append(('Head_tufts', 0, tufts('head', hv, hn, fur_head, hao, 800, .055)))
    meshes.append(('Head_eyes', 2, eyes()))
    for name, _, data in meshes:
        print(f'  {name:14} {len(data["POSITION"]) // 3}')
    total = write_glb(out, meshes, outlines(), fur_picture())
    print('wrote', out, total, 'triangles')

if __name__ == '__main__':
    main(*sys.argv[1:])
