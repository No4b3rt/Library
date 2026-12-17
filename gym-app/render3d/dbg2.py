import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import bpy, numpy as np
from mhbody import build_human
from athlete import ATHLETE
import muscles as mm
bpy.ops.wm.read_factory_settings(use_empty=True)
body, rig, joints = build_human(**ATHLETE)
P = np.array([v.co for v in body.data.vertices]); N = np.array([v.normal for v in body.data.vertices])
W = mm.vertex_group_weights(body)
J = {b.name: np.array(b.head_local) for b in rig.data.bones}
t, phi, r, L = mm.limb_coords(np.abs(P)*[1,0,0]+P*[0,1,1], J['upperleg02.L'], J['lowerleg01.L'], (0,-1,0))
sel = (P[:,2]>-0.25)&(P[:,2]<-0.05)&(P[:,0]>0.05)&(N[:,1]<-0.6)
for i in np.where(sel)[0][::3][:25]:
    print(np.round(P[i],3), 'n', np.round(N[i],2), 'thigh', round(W['thigh'][i],2), 'shin', round(W['shin'][i],2),'t',round(t[i],2),'phi',round(phi[i]),'r',round(r[i],3))
from mhbody import read_target, DATA
idx, d = read_target(os.path.join(DATA,'targets','stomach','stomach-navel-in.target'))
orig = list(body['orig_index']); rm = {o:i for i,o in enumerate(orig)}
pts = np.array([P[rm[i]] for i in idx if i in rm]); w = np.linalg.norm(d,axis=1)[[k for k,i in enumerate(idx) if i in rm]]
print('NAVEL', (pts*w[:,None]).sum(0)/w.sum())
nip = P[(np.abs(P[:,0]-0.098)<0.02)&(P[:,1]<-0.12)&(np.abs(P[:,2]-0.47)<0.05)]
print('NIPPLE-ish frontmost', nip[np.argmin(nip[:,1])] if len(nip) else None)
