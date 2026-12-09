"""Build qualitative slot contours and end-region streamlines for induction-flux.html.

Run with Python + numpy/scipy/matplotlib. No Python is needed by the site.
Solve -div(nu grad Az) = Jz on a uniform finite-volume grid. B contours are
Az isolines. This is an illustrative linear, isolated-slot model, not a motor
design calculation. Dimensions are drawing units; mu_r(iron)=800, mu_r(air
and copper)=1. Outer boundary Az=0, uniform positive current in the slot.
The opposing rotor is included; contours entering it are NOT called slot or
tooth-tip leakage. Saturation, other slots and end effects are excluded.

Path topology checked against Ponomarev et al., IEEE TIE, Fig. 6:
https://lutpub.lut.fi/handle/10024/104232
"""

import json
from pathlib import Path

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import spsolve

ROOT = Path(__file__).resolve().parent.parent
x = np.arange(-110., 111.)
y = np.arange(-100., 65.)
X, Y = np.meshgrid(x, y)
slot = ((abs(X) < 18) & (Y >= -45) & (Y < -9)) | ((abs(X) < 7) & (Y >= -9) & (Y < 0))
iron = ((Y < 0) & ~slot) | (Y >= 19)
mu = np.where(iron, 800., 1.)
current = ((abs(X) <= 12) & (Y >= -39) & (Y <= -15)).astype(float)
ny, nx = X.shape
rows, cols, values = [], [], []
rhs = current.ravel().copy()
for j in range(ny):
    for i in range(nx):
        k = j * nx + i
        if j in (0, ny - 1) or i in (0, nx - 1):
            rows.append(k); cols.append(k); values.append(1.)
            rhs[k] = 0
            continue
        diagonal = 0.
        for dj, di in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            weight = 2 / (mu[j, i] + mu[j + dj, i + di])
            diagonal += weight
            rows.append(k); cols.append((j + dj) * nx + i + di); values.append(-weight)
        rows.append(k); cols.append(k); values.append(diagonal)
matrix = coo_matrix((values, (rows, cols)), shape=(nx * ny, nx * ny)).tocsr()
solution = spsolve(matrix, rhs)
residual = np.linalg.norm(matrix @ solution - rhs) / np.linalg.norm(rhs)
assert residual < 1e-8, residual
A = solution.reshape(ny, nx)
fig, ax = plt.subplots(figsize=(9, 6))
# Seed equipotentials by their crossing height through the slot/slot opening.
heights = [-35, -31, -27, -23, -19, -15, -11, -7, -3, 1, 3, 5, 7, 9]
levels = sorted(set(float(A[int(h - y[0]), nx // 2]) for h in heights))
contours = ax.contour(X, Y, A, levels=levels, colors='#137d5e')
data = {'slot': [], 'tip': []}
for segments in contours.allsegs:
    for pts in segments:
        if len(pts) < 30 or np.linalg.norm(pts[0] - pts[-1]) > 1e-5:
            continue
        # Reject main paths which traverse the rotor and contours outside view.
        if pts[:, 1].max() >= 18 or np.ptp(pts[:, 0]) > 125 or pts[:, 1].min() < -88:
            continue
        category = 'tip' if pts[:, 1].max() > 0 else 'slot'
        distance = np.r_[0., np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
        samples = np.linspace(0, distance[-1], 181)
        pts = np.c_[np.interp(samples, distance, pts[:, 0]), np.interp(samples, distance, pts[:, 1])]
        # Screen y grows downwards. Out-of-page current => visually CCW.
        area = np.sum(pts[:-1, 0] * pts[1:, 1] - pts[1:, 0] * pts[:-1, 1])
        if area > 0:
            pts = pts[::-1]
        data[category].append(np.round(pts, 3).tolist())
assert len(data['slot']) >= 6 and len(data['tip']) >= 3, {k: len(v) for k, v in data.items()}
data['model'] = {'method': 'linear finite-volume Az contours', 'relativeResidual': float(residual), 'ironMuR': 800, 'gridStep': 1}
# End-region field lines in the symmetry plane of one complete coil. Integrate
# the Biot-Savart field of the discretized closed wire, instead of placing
# arbitrary circular rings around several mutually intersecting normal planes.
# The free-space approximation excludes iron and neighbouring coil groups.
t = np.linspace(0, 1, 161)
a = np.deg2rad(-27 + 54*t)
front = np.c_[252*np.sin(a), -252*np.cos(a), 205*np.sin(np.pi*t)]
rear = np.c_[252*np.sin(a[::-1]), -252*np.cos(a[::-1]), -185-65*np.sin(np.pi*t)]
side1 = np.linspace(front[-1], rear[0], 81)
side2 = np.linspace(rear[-1], front[0], 81)
wire = np.concatenate([front,side1[1:],rear[1:],side2[1:]])
dl = np.diff(wire,axis=0)
mid = (wire[1:]+wire[:-1])/2
def direction(point):
    r = point-mid
    # Display coordinates: x right, y down, z out of the cut face. Reflection
    # from a right-handed physical frame introduces the minus sign in B.
    field = -np.sum(np.cross(dl,r)/(np.sum(r*r,axis=1)[:,None]+.2)**1.5,axis=0)
    return field/np.linalg.norm(field)
data['end'] = []
for radius in (16., 24., 32., 40.):
    seed = np.array([0.,-252+radius,205.])
    points = [seed]
    h=.8
    p=seed.copy()
    for step in range(3000):
        k1=direction(p);k2=direction(p+h*k1/2);k3=direction(p+h*k2/2);k4=direction(p+h*k3)
        p=p+h*(k1+2*k2+2*k3+k4)/6
        points.append(p.copy())
        if step>60 and np.linalg.norm(p-seed)<h and np.dot(direction(p),direction(seed))>.98:
            break
    else:
        raise AssertionError(f'End field line did not close radius={radius}, seed={seed}, final={p}, initialB={direction(seed)}')
    points.append(seed)
    points=np.array(points)
    assert abs(points[:,0]).max()<1e-7
    data['end'].append(np.round(points[::2],3).tolist()+[seed.tolist()])
data['model']['endMethod']='Biot-Savart closed-coil streamlines in symmetry plane, free-space approximation'
(ROOT / 'public/induction-flux-field.js').write_text(
    '// Generated by scripts/generate-induction-leakage.py; illustrative slot and end models.\n'
    + 'window.inductionLeakageField = ' + json.dumps(data, separators=(',', ':')) + ';\n', encoding='utf-8')
ax.contourf(X, Y, iron.astype(float), levels=[.5, 1.5], colors=['#adbbb5'], alpha=.35)
ax.contourf(X, Y, current, levels=[.5, 1.5], colors=['#c58e5b'], alpha=.5)
ax.set_aspect('equal'); ax.invert_yaxis()
(ROOT / 'outputs').mkdir(exist_ok=True)
fig.savefig(ROOT / 'outputs/flux-field-solver.png', dpi=150)
print(json.dumps({'paths': {k: len(data[k]) for k in ('slot', 'tip')}, 'relativeResidual': residual}))
