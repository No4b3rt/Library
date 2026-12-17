"""Numpy-only checks of the anatomy API contract (no Blender needed once rest.npz exists).

Run:  python3 v2/test_anatomy_unit.py  [path/to/rest.npz]
rest.npz is written by:  blender -b --python v2/test_anatomy_dump.py
"""
import os
import sys
import time
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import anatomy  # noqa: E402

APP_KEYS = {'chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'abs', 'obliques', 'lats', 'back', 'traps',
            'lower_back', 'glutes', 'quads', 'hamstrings', 'adductors', 'abductors', 'calves', 'neck'}


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'out', 'v2', 'anatomy', 'rest.npz')
    m = anatomy.mesh_from_npz(path)
    t0 = time.time()
    r = anatomy.compute_arrays(m)
    print('compute: %.1f s, %d verts, %d muscles' % (time.time() - t0, m.n, len(r['names'])))
    n, M = m.n, len(r['names'])
    assert r['score'].shape == (n, M) and r['score'].dtype == np.float32
    assert r['label'].shape == (n,) and r['label'].min() >= -1 and r['label'].max() < M
    for k in ('groove', 'fibw'):
        assert r[k].min() >= 0 and r[k].max() <= 1.0 + 1e-6, k
    assert r['disp'].min() >= 0 and 0.003 <= r['disp'].max() <= 0.012, r['disp'].max()
    assert set(r['key_of'].values()) <= APP_KEYS, set(r['key_of'].values()) - APP_KEYS
    assert set(r['key_of']) == set(r['names'])
    # label agrees with the positive score
    lab = r['label']
    inside = lab >= 0
    sl = r['score'][inside, lab[inside]]
    assert np.all(sl >= 0) and (sl > 0).mean() > 0.999     # exact ties sit on an outline (score 0)
    assert np.all(r['score'].max(axis=1)[~inside] <= 1e-6)
    # area-weighted coverage (head, hands and feet are densely meshed and intentionally bare)
    F = m.F
    a = 0.5 * np.linalg.norm(np.cross(m.P[F[:, 1]] - m.P[F[:, 0]], m.P[F[:, 2]] - m.P[F[:, 0]]), axis=1)
    va = np.zeros(n)
    for k in range(F.shape[1]):
        np.add.at(va, F[:, k], a)
    cover = va[inside].sum() / va.sum()
    print('coverage %.1f%% of skin area (%.1f%% of vertices)' % (100 * cover, 100 * inside.mean()))
    assert cover > 0.5
    # every app key except possibly 'neck' variants is present
    present = {r['key_of'][r['names'][i]] for i in np.unique(lab[inside])}
    print('keys present:', sorted(present))
    assert present == APP_KEYS, APP_KEYS - present
    # highlight: primary positive exactly where a shoulder part wins, secondary excluded from primary
    hp, hs = anatomy.highlight(r, {'shoulders'}, {'triceps', 'chest'})
    assert hp.shape == (n,) and hs.shape == (n,)
    assert not np.any((hp > 0) & (hs > 0))
    delt = np.array([r['key_of'][nm] == 'shoulders' for nm in r['names']])
    lab_delt = inside & delt[np.maximum(lab, 0)]
    agree = ((hp > 0) == lab_delt).mean()
    print('primary/label agreement %.4f' % agree)
    assert agree > 0.995
    hp2, hs2 = anatomy.highlight(r, {'abs'}, ())
    assert np.all(hs2 < 0)
    print('OK')


if __name__ == '__main__':
    main()
