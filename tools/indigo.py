# /// script
# dependencies = ["opencv-python-headless", "numpy"]
# ///
"""Fit editable brush gestures to Indigo. Rebuild with `uv run tools/indigo.py`.

The reference stays outside public/. Each 12-byte record describes one brush
centre, two radii, a tangent angle and a tube colour. The GPU supplies the
actual geometry of the paint, pressure, edges, bristles and canvas tooth.
"""
from pathlib import Path

import cv2 as cv
import numpy as np

root = Path(__file__).resolve().parents[1]
image = cv.cvtColor(cv.imread(str(root/'tools/indigo-reference.webp')), cv.COLOR_BGR2RGB)
height, width = image.shape[:2]
assert (width, height) == (1568, 1177)
rng = np.random.default_rng(825)
knife = np.random.default_rng(32)
base = cv.GaussianBlur(image, (0, 0), 19)


def smooth(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


def extend(x, y):
    """Continue the side strokes and upper wake into a wider field of gesso."""
    left, right, up = np.maximum(-x, 0), np.maximum(x-width+1, 0), np.maximum(-y, 0)
    distance = np.maximum.reduce([left, right, up])
    # Project the boundary palette along the rake of the brush, then let
    # the colours disperse. Only stroke parameters are sampled here.
    jitter = np.minimum(distance*.25, 55)
    u = x.clip(0, width-1) - up*.79 + left*.14 - right*.1
    v = np.maximum(y, 0) + right*.48 - left*.12 + up*.1
    u += rng.normal(size=len(x))*jitter
    v += rng.normal(size=len(y))*jitter
    return u.clip(0, width-1).astype(int), v.clip(0, height-1).astype(int), distance


def layer(count, length, radius, blur, contrast):
    # Structure tensor: the less variable direction runs along the paint.
    plate = cv.GaussianBlur(image, (0, 0), blur).astype('float32')
    gray = cv.cvtColor(plate, cv.COLOR_RGB2GRAY)
    dx = cv.Sobel(gray, cv.CV_32F, 1, 0)
    dy = cv.Sobel(gray, cv.CV_32F, 0, 1)
    axis = cv.blur(np.stack((dy*dy-dx*dx, -2*dx*dy), axis=-1), (int(length),)*2)
    # Concentrate the finest marks where the paint changes quickly.
    n = count * (5 if contrast else 1)
    x = rng.uniform(-520, 2400, n)
    y = rng.uniform(-800, height+20, n)
    u, v, distance = extend(x, y)
    if contrast:
        detail = np.hypot(*axis[v,u].T)**.5
        weight = (3+detail)**1.45/(1+distance*.019)
        use = rng.choice(n, count, replace=False, p=weight/weight.sum())
        x,y,u,v,distance = (arr[use] for arr in (x,y,u,v,distance))
    a,b = axis[v,u].T
    tangent = np.arctan2(b, a)/2
    color = plate[v,u].copy()
    ground = smooth(distance/390)
    # Carry broad pools of colour over the boundary instead of repeating
    # individual light and dark flecks from the last row of the painting.
    pool = smooth(distance/195)
    color += (base[v,u]-color)*pool[:,None]
    waves = np.sin(x*.009+y*.012)+np.sin(.012*y-.005*x)+np.cos(.017*y+.01*x)
    tone = 67 + 6*waves + rng.normal(0, 5, count)
    outside = np.where(x<0, -.13, np.where(y<0, -.82, -.46))
    tangent = np.where(rng.random(count)<smooth(distance/80), outside+.13*waves, tangent)
    tangent = np.where(rng.random(count)<ground*.78, -.1+.14*waves, tangent)
    color += (tone[:,None]+[2,-1,1]-color)*ground[:,None]
    tangent += rng.normal(0, .082, count)
    major = length*rng.uniform(.55, 1.55, count)
    minor = radius*rng.uniform(.58, 1.42, count)
    # Stop at contrasting pigments to retain the narrow cobalt and ivory rims.
    for angle, extent in ((tangent, major), (tangent+np.pi/2, minor)):
        for side in [-1, 1]:
            xx = (u + np.cos(angle)*extent*side).astype(int).clip(0, width-1)
            yy = (v + np.sin(angle)*extent*side).astype(int).clip(0, height-1)
            delta = np.max(abs(plate[v,u]-plate[yy,xx]), axis=1)
            extent *= 1-.48*smooth((delta-14)/52)*(1-ground)
    # Lay neutral pigment with the flat of the blade. Thin out the detail
    # layers progressively across the join, keeping the blue wake intact.
    neutral = 1-smooth((color[:,2]-color[:,0]-4)/13)
    # Use the surrounding paint as well as the individual stroke so that
    # dry marks gradually become sparser across the ivory/grey boundary.
    light = .46*color[:,1] + .54*base[v,u,1]
    grey = neutral*(1-smooth((light-76)/108)*(1-pool))
    blade = knife.random(count)<grey
    tangent[blade] = knife.uniform(-np.pi/2, np.pi/2, blade.sum())
    # Give each grey knife mark room to read as one broad patch. Taper the
    # increase near the ivory and thin overlapping marks by their new area.
    scale = 1 + grey*(.5 if length >= 87 else 1.1)
    major[blade] *= 1.24*scale[blade]
    minor[blade] = major[blade]*knife.uniform(.48,.92,blade.sum())
    density = {42:.48, 21:.07, 10:.008, 4.8:.001}.get(length, 1.)
    if length <= 42:
        density *= 1-.68*ground
    keep = ~blade | (knife.random(count)<density/scale**2)
    marks = np.empty((count, 12), dtype='uint8')
    marks[:,:8].view('<i2')[:] = np.rint(np.stack([x,y,major,minor],axis=1)*8)
    marks[:,8] = np.rint((tangent % np.pi)*255/np.pi)
    marks[:,9:] = np.rint(color).clip(0,255)
    return marks[keep]


with (root/'public/indigo.strokes').open('wb') as out:
    for params in [(780,158,70,18,False), (3200,87,26,7,False),
                   (11800,42,10,3,False), (22500,21,4,1.4,True),
                   (36000,10,1.8,.72,True), (41000,4.8,.86,.35,True)]:
        layer(*params).tofile(out)
