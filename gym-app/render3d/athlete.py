"""Athletic body preset (MakeHuman CC0 targets)."""
ATHLETE = dict(muscle=1.0, weight=0.38, extra=[
    ('torso/torso-vshape-incr.target', 0.55),
    ('torso/torso-muscle-pectoral-incr.target', 0.7),
    ('torso/torso-muscle-dorsi-incr.target', 0.6),
    ('stomach/stomach-tone-incr.target', 1.0),
    ('measure/measure-waist-circ-decr.target', 0.35),
    ('neck/neck-scale-horiz-incr.target', 0.3),
    ('pelvis/pelvis-tone-incr.target', 0.5),
] + [(f'armslegs/{s}-{p}-incr.target', k) for s in ('l', 'r') for p, k in (
    ('upperarm-muscle', 0.7), ('upperarm-shoulder-muscle', 0.8), ('lowerarm-muscle', 0.6),
    ('upperleg-muscle', 0.6), ('lowerleg-muscle', 0.6))])
