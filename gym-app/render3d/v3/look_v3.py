"""v3 (copy of v2/look.py, Hevy-matched high-key look): Standard view + look None, soft key from the upper
left + camera headlight, low specular, linear N.V cylinder falloff, narrow cavity AO, softer crew-cut fade,
faint brows, dimmer sclera, TANQ orange highlight with form shading and a dark inner border, near-white
background and an optional sub-pixel soften of the subject in composite_on_bg.

Illustrative "anatomy athlete" look: render setup, light rig, body/shorts materials,
head masks (crew-cut hair, eyebrows, eyes), shorts geometry and background compositing.

All mesh-space numbers are rest-pose armature-space metres (z up, front = -y, +x = character's left),
as produced by body_v2.build().

Mesh attributes read by body_material() (FLOAT, POINT domain; a missing attribute reads as 0):
  hp, hs   signed highlight fields (primary / secondary): > 0 inside, <= 0 outside.
           Expected to be roughly a signed distance in metres: the colour ramps from 0 at the
           outline to full at +edge (body_material(edge=0.0012)), i.e. ~1-2 px at delivery size.
  groove   0..1 separation grooves.
  fib      coordinate across the fibres in metres (striations are iso-lines of it).
  fibw     0..1 striation weight.
  hair     0..1 crew-cut cap colour incl. the faded neckline (head_masks).
  hairh    0..1 smoother cap mask -> cap thickness (true displacement, hair_thickness) (head_masks).
  brow     0..1 eyebrows (head_masks).
  eye      0 = skin, 0.5 = sclera, 0.5..1 = iris -> pupil (head_masks).
  shorts   0..1 skin hidden under the shorts (shorts_mask) -> dark, so nothing pale pokes through.
"""
# --- r3d portable paths (inserted by tools/port_scratch.py) ------------------------------------------------
import os as _os  # noqa: E402
import sys as _sys  # noqa: E402
_R3D = _os.path.dirname(_os.path.abspath(__file__))
while not _os.path.isfile(_os.path.join(_R3D, 'core', 'paths.py')) and _os.path.dirname(_R3D) != _R3D:
    _R3D = _os.path.dirname(_R3D)
if _R3D not in _sys.path:
    _sys.path.insert(0, _R3D)
import core.paths as _r3d_paths  # noqa: E402  (MH data dir, out/, ref/, Blender-local Pillow in .pydeps)
# --- end r3d -------------------------------------------------------------------------------------------------
import math
import os
import subprocess

import numpy as np

try:  # the compositing helper also runs under the system python (PIL), without Blender
    import bpy
    import mathutils
except ImportError:  # pragma: no cover
    bpy = mathutils = None

BG = (252, 252, 252)

# --- palette (linear) -------------------------------------------------------------------------
SKIN_ALBEDO = 0.70
# highlight tints are multipliers on the grey albedo; red > 1 so the lit red saturates like the
# reference (#FF894B lit, #C25127 shadow); a small emission keeps the shadow side warm.
PRIM_TINT = (1.22, 0.340, 0.022)    # TANQ: lit ~#FFA64D, mid #F98924, shadow #C95B0A
PRIM_EMIT = (0.004, 0.0005, 0.000)
HL_SAT_G = 0.9           # orange G channel *= shading^HL_SAT_G (redder in grooves)
HL_SAT_B = 1.5
STRI_LO = 0.25
# Scene-linear tone curve v -> T(v) with a soft shoulder ending at 0.935 linear (= sRGB 247, Hevy's p98).
# Blender applies the view curve to linear values clamped to 0..1 and BEFORE the view exposure, so:
# view exposure stays 0, the exposure gain goes into the light energies (EXPOSURE), lights are divided by
# HEADROOM and the curve is stored with x = v / HEADROOM (scene values up to HEADROOM roll off smoothly).
# PC it3: lifted toe / mids (shadows were darker than Hevy's: skin p25 125 vs 147)
TONE_CURVE = ((0.1, 0.13), (0.3, 0.36), (0.6, 0.64), (0.9, 0.82), (1.2, 0.90), (1.5, 0.94))
HEADROOM = 1.5
EXPOSURE = 0.6      # stops, applied as light gain
HL_BORDER = 0.35      # darker red rim just inside the highlight outline
HL_RIM_MIN = 0.30      # the matcap rim darkens a highlight at most to this (keeps the orange saturated)
SEC_TINT = (1.12, 0.56, 0.36)
SEC_EMIT = (0.040, 0.012, 0.006)
HAIR_ALBEDO = 0.042
BROW_ALBEDO = 0.075
SCLERA_ALBEDO = 0.45
IRIS_ALBEDO = 0.060
SHORTS_ALBEDO = 0.030
SHORTS_CLOTH_ALBEDO = 0.060   # the cloth shell (the skin under it stays SHORTS_ALBEDO)
SKIN_SPEC = 0.15
FACE_SPEC = 0.15
SKIN_ROUGH = 0.55
BROW_OPACITY = 0.45
HAIR_EDGE_SKIN = 0.55   # hair fade zone: skin x this before the dark cap
HAIR_BUMP = 0.15
HAIRLINE_DROP = 0.0    # m the front/side hairline is lowered (fuller short hair, "fal" look); 0 = v3 crew cut
HAIR_FADE_SCALE = 1.0  # x the hairline fade widths (< 1 = crisper, darker hair edge)
SOFTEN_PX = 0.6        # composite_on_bg gaussian sigma (delivery px) on the subject only

# light energies (W) for setup_lights(); overridable via env LOOK_LIGHTS="key=80,cam=60"
# v3 (tuned on the press stills, it17): key from camera-right/above, i.e. onto the torso front (the torso faces ~42 deg
# right of the camera), small camera headlight, weak low fill from camera-left, faint rims; exposure goes in as light gain
LIGHTS = dict(key=150.0, cam=18.0, fill=10.0, rim=8.0, rim2=4.0, world=0.10, key_shadow=0.0, key_az=40.0, key_el=40.0,
              fill_az=-55.0, fill_el=10.0)
for _kv in filter(None, os.environ.get('LOOK_LIGHTS', '').split(',')):
    _k, _v = _kv.split('=')
    LIGHTS[_k.strip()] = float(_v)

KEY_DIR_DEFAULT = (-0.45, -0.75, 0.48)  # direction towards the key light (world), refined by setup_lights
_LAST_KEY_DIR = None


# ================================================================================================
# render / lights / compositing
# ================================================================================================
def setup_render(width, height, samples, threads=0):
    """Cycles CPU, OIDN (accurate, albedo+normal), Standard view + Medium High Contrast, transparent film."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    import core.device as _r3d_device  # noqa: E402  GPU if available (--device / TANQ_DEVICE)
    _r3d_device.apply(sc)
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.01
    sc.cycles.use_denoising = True
    for k, v in (('denoiser', 'OPENIMAGEDENOISE'), ('denoising_prefilter', 'ACCURATE'),
                 ('denoising_input_passes', 'RGB_ALBEDO_NORMAL'), ('denoising_quality', 'HIGH')):
        try:
            setattr(sc.cycles, k, v)
        except (TypeError, AttributeError):
            pass
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 3
    sc.cycles.glossy_bounces = 3
    sc.cycles.transparent_max_bounces = 8
    sc.cycles.filter_width = 1.5
    sc.cycles.use_auto_tile = True
    sc.render.resolution_x = width
    sc.render.resolution_y = height
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.color_depth = '8'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'      # v3: no contrast look (it clipped the lit planes)
    sc.view_settings.exposure = 0.0 if TONE_CURVE else EXPOSURE
    if TONE_CURVE:
        # gentle display shoulder: nothing reaches 255 (Hevy whole-body p98 ~247, max ~250)
        sc.view_settings.use_curve_mapping = True
        cm = sc.view_settings.curve_mapping
        c = cm.curves[3]
        while len(c.points) > 2:
            c.points.remove(c.points[1])
        c.points[0].location = (0.0, 0.0)
        c.points[1].location = (1.0, TONE_CURVE[-1][1])
        for x, y in TONE_CURVE[:-1]:
            c.points.new(x / HEADROOM, y)
        for pt in c.points:
            pt.handle_type = 'AUTO_CLAMPED'
        cm.update()
    sc.view_settings.gamma = 1.0
    sc.display_settings.display_device = 'sRGB'
    if threads:
        sc.render.threads_mode = 'FIXED'
        sc.render.threads = threads
    world = bpy.data.worlds.get('LookWorld') or bpy.data.worlds.new('LookWorld')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (1, 1, 1, 1)
    bg.inputs[1].default_value = 0.30
    sc.world = world
    return sc


def _area(name, loc, target, size, energy, size_y=None, glossy=False, shadow=True):
    ld = bpy.data.lights.get(name) or bpy.data.lights.new(name, 'AREA')
    ld.shape = 'RECTANGLE' if size_y else 'SQUARE'
    ld.size = size
    if size_y:
        ld.size_y = size_y
    ld.energy = energy
    ld.color = (1, 1, 1)
    ld.use_shadow = shadow
    lo = bpy.data.objects.get(name) or bpy.data.objects.new(name, ld)
    if lo.name not in bpy.context.scene.collection.all_objects:
        bpy.context.scene.collection.objects.link(lo)
    lo.location = loc
    lo.visible_camera = False
    lo.visible_glossy = glossy
    d = mathutils.Vector(target) - mathutils.Vector(loc)
    lo.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return lo


def setup_lights(center, cam=None, scale=1.0, energy=1.0):
    """Illustrative light rig, placed in the camera's frame so the look is the same for any camera yaw.
    Key: big soft area (LIGHTS key_az/key_el; v3 default camera-right, above) - the only light seen in reflections -> sheen.
    Fill: very large soft area (fill_az; v3 default low at camera-left). Rim: top/back strips that separate delts and hair.
    Also writes the key direction into every material built by body_material().
    Returns dict name -> light object."""
    center = mathutils.Vector(center)
    cam = cam or bpy.context.scene.camera
    bpy.context.view_layer.update()  # a freshly created camera has no valid matrix_world before this
    if cam is not None:
        fwd = (center - cam.matrix_world.translation)
        fwd.z = 0
        fwd.normalize()
    else:
        fwd = mathutils.Vector((0, 1, 0))
    right = fwd.cross(mathutils.Vector((0, 0, 1))).normalized()
    up = mathutils.Vector((0, 0, 1))

    def sph(az, el, dist):
        # az: degrees from the camera axis towards camera-right; el: elevation
        a, e = math.radians(az), math.radians(el)
        d = (-fwd * math.cos(a) + right * math.sin(a)) * math.cos(e) + up * math.sin(e)
        return center + d * dist, d

    s = scale * scale * energy
    if TONE_CURVE:      # exposure as light gain (the view curve runs before the view exposure)
        s *= 2.0 ** EXPOSURE / HEADROOM
    E = LIGHTS
    kp, kd = sph(E['key_az'], E['key_el'], 4.0)
    cp, _ = sph(4, 6, 4.0)
    fp, _ = sph(E['fill_az'], E['fill_el'], 4.0)
    rp, _ = sph(160, 52, 3.5)
    r2, _ = sph(-150, 30, 3.5)
    lights = {
        # no cast shadows from key/headlight: illustrative look, form comes from shading, AO and grooves
        'Key': _area('LookKey', kp, center, 2.2, E['key'] * s, glossy=True, shadow=bool(E['key_shadow'])),
        # camera-axis "headlight": lights the centre of every limb -> matcap-like bright ridges
        'Cam': _area('LookCam', cp, center, 3.0, E['cam'] * s, shadow=False),
        'Fill': _area('LookFill', fp, center, 4.0, E['fill'] * s),
        'Rim': _area('LookRim', rp, center, 1.0, E['rim'] * s, size_y=2.4),
        'Rim2': _area('LookRim2', r2, center, 1.0, E['rim2'] * s, size_y=2.0),
    }
    if bpy.context.scene.world:
        bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = \
            E['world'] * ((2.0 ** EXPOSURE / HEADROOM) if TONE_CURVE else 1.0)
    global _LAST_KEY_DIR
    _LAST_KEY_DIR = tuple(kd)
    for m in bpy.data.materials:
        if m.node_tree and 'look_keydir' in m.node_tree.nodes:
            m.node_tree.nodes['look_keydir'].inputs[0].default_value = tuple(kd)
    return lights


def composite_on_bg(png_in, png_out, bg=BG, downscale=1, shadows=(), soften=None):
    """Alpha-composite an RGBA render onto a flat background (straight alpha), optional Lanczos downscale.
    shadows: optional faint contact shadows [(x, y, rx, ry, depth)] in input-pixel coords (y down), each a
    soft elliptical darkening of the background by up to `depth` (0..1, e.g. 0.04 = ~10 levels).
    Works inside Blender too: if PIL is missing there, it re-runs itself under the system python3."""
    try:
        from PIL import Image
    except ImportError:
        code = ('import sys; sys.path.insert(0, %r); import look_v3; look_v3.composite_on_bg(%r, %r, %r, %r, %r, %r)'
                % (os.path.dirname(os.path.abspath(__file__)), png_in, png_out, tuple(bg), downscale,
                   [tuple(float(v) for v in s) for s in shadows], soften))
        subprocess.run([_r3d_paths.system_python(), '-I', '-c', code], check=True)
        return png_out
    im = Image.open(png_in).convert('RGBA')
    a = np.asarray(im).astype(np.float32) / 255.0
    rgb, al = a[..., :3], a[..., 3:4]
    sig = (SOFTEN_PX if soften is None else soften) * max(downscale or 1, 1)
    if sig > 0.05:
        # soften the subject only (premultiplied, linear light): ~0.6 px gaussian at delivery size
        r_ = max(1, int(math.ceil(3 * sig)))
        k = np.exp(-0.5 * (np.arange(-r_, r_ + 1) / sig) ** 2)
        k /= k.sum()

        def blur(x):
            xp = np.pad(x, ((r_, r_), (0, 0), (0, 0)), mode='edge')
            x = sum(k[i] * xp[i:i + x.shape[0]] for i in range(len(k)))
            xp = np.pad(x, ((0, 0), (r_, r_), (0, 0)), mode='edge')
            return sum(k[i] * xp[:, i:i + x.shape[1]] for i in range(len(k)))
        lin_ = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
        pm = blur(lin_ * al)
        al = blur(al)
        lin_ = pm / np.maximum(al, 1e-6)
        rgb = np.where(lin_ <= 0.0031308, lin_ * 12.92, 1.055 * np.clip(lin_, 0, 1) ** (1 / 2.4) - 0.055)
    bgc = np.array(bg, np.float32)[None, None, :] / 255.0
    if shadows:
        hh, ww = rgb.shape[:2]
        yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32)
        dark = np.zeros((hh, ww), np.float32)
        for (sx_, sy_, rx, ry, dep) in shadows:
            q = ((xx - sx_) / max(rx, 1.0)) ** 2 + ((yy - sy_) / max(ry, 1.0)) ** 2
            dark = np.maximum(dark, dep * np.exp(-2.5 * q))
        bgc = bgc * (1.0 - dark[..., None])
    # composite in linear light (the PNG holds display-referred sRGB values)
    def lin(x):
        return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)

    def srgb(x):
        x = np.clip(x, 0, 1)
        return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)
    out = srgb(lin(rgb) * al + lin(bgc) * (1 - al))
    img = Image.fromarray((out * 255.0 + 0.5).astype(np.uint8), 'RGB')
    if downscale and downscale != 1:
        size = (round(img.width / downscale), round(img.height / downscale))
        lz = np.asarray(img.resize(size, Image.LANCZOS)).astype(np.float32)
        # de-ring: clamp the Lanczos result to the local range of a box-filtered version, so the
        # silhouette gets no bright/dark halo against the flat background
        bx = np.asarray(img.resize(size, Image.BOX)).astype(np.float32)
        pad = np.pad(bx, ((1, 1), (1, 1), (0, 0)), mode='edge')
        sh = [pad[i:i + size[1], j:j + size[0]] for i in range(3) for j in range(3)]
        lz = np.clip(lz, np.min(sh, axis=0), np.max(sh, axis=0))
        img = Image.fromarray((lz + 0.5).astype(np.uint8), 'RGB')
    os.makedirs(os.path.dirname(os.path.abspath(png_out)), exist_ok=True)
    img.save(png_out)
    return png_out


# ================================================================================================
# node helpers
# ================================================================================================
class _G:
    def __init__(self, nt):
        self.nt = nt
        self.n = nt.nodes
        self.x = 0

    def node(self, typ, name=None, **props):
        nd = self.n.new(typ)
        if name:
            nd.name = name
            nd.label = name
        for k, v in props.items():
            setattr(nd, k, v)
        self.x += 1
        nd.location = (200 * (self.x % 12), -200 * (self.x // 12))
        return nd

    def link(self, src, dst):
        if isinstance(src, bpy.types.NodeSocket):
            self.nt.links.new(src, dst)
        else:
            dst.default_value = src

    def attr(self, name):
        a = self.node('ShaderNodeAttribute', 'attr_' + name, attribute_name=name, attribute_type='GEOMETRY')
        return a.outputs['Fac']

    def math(self, op, a, b=None, c=None, clamp=False):
        nd = self.node('ShaderNodeMath', operation=op, use_clamp=clamp)
        self.link(a, nd.inputs[0])
        if b is not None:
            self.link(b, nd.inputs[1])
        if c is not None:
            self.link(c, nd.inputs[2])
        return nd.outputs[0]

    def mr(self, x, fmin, fmax, tmin=0.0, tmax=1.0, interp='LINEAR', clamp=True):
        nd = self.node('ShaderNodeMapRange', interpolation_type=interp, clamp=clamp)
        self.link(x, nd.inputs['Value'])
        for k, v in (('From Min', fmin), ('From Max', fmax), ('To Min', tmin), ('To Max', tmax)):
            self.link(v, nd.inputs[k])
        return nd.outputs['Result']

    def mixf(self, fac, a, b):
        nd = self.node('ShaderNodeMix', data_type='FLOAT')
        self.link(fac, nd.inputs[0])
        self.link(a, nd.inputs[2])
        self.link(b, nd.inputs[3])
        return nd.outputs[0]

    def mixc(self, fac, a, b, blend='MIX'):
        nd = self.node('ShaderNodeMix', data_type='RGBA', blend_type=blend)
        self.link(fac, nd.inputs[0])
        self.link(tuple(a) + (1.0,) if isinstance(a, tuple) and len(a) == 3 else a, nd.inputs[6])
        self.link(tuple(b) + (1.0,) if isinstance(b, tuple) and len(b) == 3 else b, nd.inputs[7])
        return nd.outputs[2]

    def vmath(self, op, a, b=None, scale=None):
        nd = self.node('ShaderNodeVectorMath', operation=op)
        self.link(a, nd.inputs[0])
        if b is not None:
            self.link(b, nd.inputs[1])
        if scale is not None:
            self.link(scale, nd.inputs['Scale'])
        out = nd.outputs['Value'] if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE') else nd.outputs['Vector']
        return out

    def rgb(self, value):
        """Grey float -> colour socket via Combine Color."""
        nd = self.node('ShaderNodeCombineColor')
        for i in range(3):
            self.link(value, nd.inputs[i])
        return nd.outputs[0]


def _rest_coords(g, dims):
    """Generated (undeformed, bbox-normalised) coords scaled back to approx metres -> stable under posing."""
    tc = g.node('ShaderNodeTexCoord')
    return g.vmath('MULTIPLY', tc.outputs['Generated'], tuple(dims))


# ================================================================================================
# materials
# ================================================================================================
def body_material(name='LookBody', body=None, edge=0.0012, groove_k=0.42, stri_k=0.28, stri_spacing=0.0036,
                  rim_min=0.18, ao_dist=0.03, hair_thickness=0.0015, key_dir=None, rim_w=0.72, ao_min=0.45,
                  lit_stri=0.55, cav_dist=0.008, cav_min=0.35, rim_linear=True, rim_gamma=1.0, limb_rim_min=0.08, limb_rim_w=1.0,
                  dome_k=0.0, dome_bump=0.0, dome_dist=0.006, dome_gamma=1.0):
    """Skin material for the illustrative look (see module docstring for the attributes it reads).
    body: optional object; if given the material is appended to it and its rest bbox drives the
    noise coordinates. Returns the material.
    dome_k / dome_bump / dome_dist / dome_gamma: big-form shading from the 'dome' attribute (0 outline ->
    1 muscle top): colour x (1 - dome_k * (1 - dome)^dome_gamma) and a broad bump of strength dome_bump over
    dome_dist metres (light-dependent: lit upper side, darker lower / outer side of each muscle)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    try:
        m.displacement_method = 'BOTH'
    except (AttributeError, TypeError):
        m.cycles.displacement_method = 'BOTH'
    nt = m.node_tree
    for x in list(nt.nodes):
        nt.nodes.remove(x)
    g = _G(nt)
    dims = tuple(body.dimensions) if body is not None else (1.26, 0.47, 1.75)

    hp, hs = g.attr('hp'), g.attr('hs')
    groove, fib, fibw = g.attr('groove'), g.attr('fib'), g.attr('fibw')
    hair, brow, eye, shorts = g.attr('hair'), g.attr('brow'), g.attr('eye'), g.attr('shorts')
    hairh = g.attr('hairh')
    tdark = g.attr('tdark')      # per-region albedo darkening (limbs a touch darker than the torso), 0 = none
    hairc = g.attr('hairc')      # dark crown core (v3 head_masks); hair itself is the wider fade zone
    face = g.attr('face')
    rest = _rest_coords(g, dims)
    geo = g.node('ShaderNodeNewGeometry')
    kd = mathutils.Vector(key_dir or _LAST_KEY_DIR or KEY_DIR_DEFAULT).normalized()
    # constant holder for the key-light direction (setup_lights() updates it by node name)
    keyn = g.node('ShaderNodeVectorMath', 'look_keydir', operation='NORMALIZE')
    keyn.inputs[0].default_value = tuple(kd)

    # ---- crisp highlight masks (edge ~ 1-2 px at delivery size) --------------------------------
    # ramp from 0 (outline) to +edge, so an absent attribute (reads 0) gives no tint
    lp = g.node('ShaderNodeLightPath')
    cam_ray = lp.outputs['Is Camera Ray']
    mp = g.math('MULTIPLY', g.mr(hp, 0.0, edge), cam_ray)
    ms0 = g.math('MULTIPLY', g.mr(hs, 0.0, edge), cam_ray)
    ms = g.math('MULTIPLY', ms0, g.math('SUBTRACT', 1.0, mp))
    # thin darker border just inside the highlighted area (reads like the reference's red groove line)
    border_p = g.mr(hp, edge, edge * 3.0, 1.0, 0.0)
    border_p = g.math('MULTIPLY', border_p, mp)
    border = g.math('MAXIMUM', border_p, g.math('MULTIPLY', g.mr(hs, edge, edge * 3.0, 1.0, 0.0), ms))

    # ---- base albedo ----------------------------------------------------------------------------
    tint = g.mixc(mp, (1, 1, 1), PRIM_TINT)
    tint = g.mixc(ms, tint, SEC_TINT)
    col = g.vmath('MULTIPLY', tint, (SKIN_ALBEDO,) * 3)
    col = g.vmath('MULTIPLY', col, g.rgb(g.math('SUBTRACT', 1.0, tdark)))
    # shorts skin (under the shorts shell): dark, so nothing pale pokes through
    col = g.mixc(shorts, col, (SHORTS_ALBEDO,) * 3)
    # eyes: sclera (eye>0.25) then iris -> pupil
    sclera = g.mr(eye, 0.2, 0.3)
    iris = g.mr(eye, 0.55, 0.75)
    pupil = g.mr(eye, 0.9, 0.97)
    col = g.mixc(sclera, col, (SCLERA_ALBEDO,) * 3)
    col = g.mixc(iris, col, (IRIS_ALBEDO,) * 3)
    col = g.mixc(pupil, col, (0.012,) * 3)
    # eyebrows and hair, broken up by fine noise
    nz_hair = g.node('ShaderNodeTexNoise')
    g.link(rest, nz_hair.inputs['Vector'])
    nz_hair.inputs['Scale'].default_value = 900.0
    nz_hair.inputs['Detail'].default_value = 2.0
    nz_hair.inputs['Roughness'].default_value = 0.6
    hair_var = g.mr(nz_hair.outputs['Fac'], 0.3, 0.7, 0.75, 1.35)
    browf = g.math('MULTIPLY', brow, BROW_OPACITY)
    col = g.mixc(browf, col, g.rgb(g.math('MULTIPLY', hair_var, BROW_ALBEDO)))
    # crew-cut fade: skin -> skin x HAIR_EDGE_SKIN over the fade zone (hair), then the dark crown (hairc)
    col = g.mixc(hair, col, g.vmath('MULTIPLY', col, (HAIR_EDGE_SKIN,) * 3))
    col = g.mixc(hairc, col, g.rgb(g.math('MULTIPLY', hair_var, HAIR_ALBEDO)))

    # ---- striations: thin, wavy, broken dark lines across 'fib' ---------------------------------
    nz_w = g.node('ShaderNodeTexNoise')
    g.link(rest, nz_w.inputs['Vector'])
    nz_w.inputs['Scale'].default_value = 28.0
    nz_w.inputs['Detail'].default_value = 3.0
    wob = g.math('MULTIPLY', g.math('SUBTRACT', nz_w.outputs['Fac'], 0.5), 6.0)
    nz_w2 = g.node('ShaderNodeTexNoise')
    g.link(rest, nz_w2.inputs['Vector'])
    nz_w2.inputs['Scale'].default_value = 90.0
    nz_w2.inputs['Detail'].default_value = 2.0
    wob = g.math('ADD', wob, g.math('MULTIPLY', g.math('SUBTRACT', nz_w2.outputs['Fac'], 0.5), 4.0))
    phase = g.math('ADD', g.math('MULTIPLY', fib, 2 * math.pi / stri_spacing), wob)
    s = g.math('SINE', phase)
    line = g.mr(s, STRI_LO, 0.97, 0.0, 1.0, 'SMOOTHSTEP')   # v3: wider lines (survive the 1 mm/px sampling)
    nz_b = g.node('ShaderNodeTexNoise')
    g.link(rest, nz_b.inputs['Vector'])
    nz_b.inputs['Scale'].default_value = 70.0
    nz_b.inputs['Detail'].default_value = 1.0
    breakup = g.mr(nz_b.outputs['Fac'], 0.32, 0.52)
    line = g.math('MULTIPLY', line, breakup)
    line = g.math('MULTIPLY', line, fibw)
    line = g.math('MULTIPLY', line, g.math('SUBTRACT', 1.0, g.math('MAXIMUM', hair, shorts)))
    # fade on brightly lit planes: lit ~ N.key
    ndl = g.vmath('DOT_PRODUCT', geo.outputs['Normal'], keyn.outputs['Vector'])
    lit_fade = g.mr(ndl, 0.30, 0.90, 1.0, lit_stri, 'SMOOTHSTEP')
    line = g.math('MULTIPLY', line, lit_fade)

    # ---- bump: grooves, striations, hair grain ---------------------------------------------------
    dome = g.attr('dome')
    dome = g.math('SUBTRACT', 1.0, g.math('MULTIPLY', g.math('SUBTRACT', 1.0, dome),
                                          g.math('SUBTRACT', 1.0, g.math('MAXIMUM', hair, shorts))))
    b0 = g.node('ShaderNodeBump')
    b0.inputs['Strength'].default_value = dome_bump
    b0.inputs['Distance'].default_value = dome_dist
    g.link(dome, b0.inputs['Height'])
    b1 = g.node('ShaderNodeBump', invert=False)
    g.link(b0.outputs['Normal'], b1.inputs['Normal'])
    b1.inputs['Strength'].default_value = 0.35
    b1.inputs['Distance'].default_value = 0.004
    g.link(g.math('MULTIPLY', groove, -1.0), b1.inputs['Height'])
    b2 = g.node('ShaderNodeBump')
    b2.inputs['Strength'].default_value = 0.22
    b2.inputs['Distance'].default_value = 0.0006
    g.link(g.math('MULTIPLY', line, -1.0), b2.inputs['Height'])
    g.link(b1.outputs['Normal'], b2.inputs['Normal'])
    b3 = g.node('ShaderNodeBump')
    b3.inputs['Strength'].default_value = HAIR_BUMP
    b3.inputs['Distance'].default_value = 0.0008
    g.link(g.math('MULTIPLY', nz_hair.outputs['Fac'], g.math('MAXIMUM', g.math('MULTIPLY', hair, hairh), brow)), b3.inputs['Height'])
    g.link(b2.outputs['Normal'], b3.inputs['Normal'])
    nrm = b3.outputs['Normal']

    # ---- multipliers: grooves, local AO, striations, matcap rim -----------------------------------
    gm = g.math('SUBTRACT', 1.0, g.math('MULTIPLY', groove, groove_k))
    ao = g.node('ShaderNodeAmbientOcclusion', only_local=True, samples=12)
    ao.inputs['Distance'].default_value = ao_dist
    g.link(nrm, ao.inputs['Normal'])
    aom = g.mr(ao.outputs['AO'], 0.05, 1.0, ao_min, 1.0, 'SMOOTHSTEP')
    # narrow cavity term: only in real crevices (strong grooves or already occluded areas)
    cav = g.node('ShaderNodeAmbientOcclusion', only_local=True, samples=8)
    cav.inputs['Distance'].default_value = cav_dist
    g.link(nrm, cav.inputs['Normal'])
    cavv = g.mr(cav.outputs['AO'], 0.05, 1.0, cav_min, 1.0, 'SMOOTHSTEP')
    cw = g.math('MAXIMUM', g.mr(groove, 0.55, 0.8, 0.0, 1.0, 'SMOOTHSTEP'),
                g.mr(ao.outputs['AO'], 0.6, 0.4, 0.0, 1.0, 'SMOOTHSTEP'))
    cw = g.math('MULTIPLY', cw, g.math('SUBTRACT', 1.0, hairc))
    aom = g.math('MULTIPLY', aom, g.mixf(cw, 1.0, cavv))
    sm = g.math('SUBTRACT', 1.0, g.math('MULTIPLY', line, stri_k))
    bm = g.math('SUBTRACT', 1.0, g.math('MULTIPLY', border, HL_BORDER))
    ndv = g.math('ABSOLUTE', g.vmath('DOT_PRODUCT', geo.outputs['Normal'], geo.outputs['Incoming']))
    # arms ('limb' attribute 0..1) get the full-width matcap cylinder falloff (bright ridge, grey sides);
    # elsewhere the ramp is narrower so a torso facing ~40 deg off-camera is not darkened as a whole
    limb = g.attr('limb')
    rim = g.mr(g.math('POWER', ndv, rim_gamma), 0.0, g.mixf(limb, rim_w, limb_rim_w), g.mixf(limb, rim_min, limb_rim_min),
               1.0, 'LINEAR' if rim_linear else 'SMOOTHSTEP')
    dm = g.math('SUBTRACT', 1.0, g.math('MULTIPLY', g.math('POWER', g.math('SUBTRACT', 1.0, dome), dome_gamma), dome_k))
    mult = g.math('MULTIPLY', g.math('MULTIPLY', gm, aom), g.math('MULTIPLY', sm, bm))
    mult = g.math('MULTIPLY', mult, dm)
    rim_h = g.mixf(g.math('MAXIMUM', mp, ms), rim, g.math('MAXIMUM', rim, HL_RIM_MIN))
    mult_all = g.math('MULTIPLY', mult, rim_h)
    col = g.vmath('MULTIPLY', col, g.rgb(mult_all))
    # highlight shading saturates towards red in grooves / rims (TANQ #F98924 mid -> #C95B0A shadow)
    sat = g.node('ShaderNodeCombineColor')
    sat.inputs[0].default_value = 1.0
    g.link(g.math('POWER', mult_all, HL_SAT_G), sat.inputs[1])
    g.link(g.math('POWER', mult_all, HL_SAT_B), sat.inputs[2])
    col = g.vmath('MULTIPLY', col, g.mixc(mp, (1.0, 1.0, 1.0), sat.outputs[0]))

    # ---- BSDF -------------------------------------------------------------------------------------
    bsdf = g.node('ShaderNodeBsdfPrincipled')
    g.link(col, bsdf.inputs['Base Color'])
    g.link(nrm, bsdf.inputs['Normal'])
    hair_or_brow = g.math('MAXIMUM', hair, brow)
    rough = g.mixf(hair_or_brow, SKIN_ROUGH, 0.45)
    rough = g.mixf(shorts, rough, 0.85)
    rough = g.mixf(sclera, rough, 0.30)
    g.link(rough, bsdf.inputs['Roughness'])
    spec = g.math('MULTIPLY', g.mixf(face, SKIN_SPEC, FACE_SPEC), g.math('MULTIPLY', gm, aom))
    spec = g.mixf(hairc, spec, 0.35)
    spec = g.mixf(shorts, spec, 0.12)
    spec = g.mixf(sclera, spec, 0.3)
    g.link(spec, bsdf.inputs['Specular IOR Level'])
    em = g.mixc(mp, (0, 0, 0), PRIM_EMIT)
    em = g.mixc(ms, em, SEC_EMIT)
    em = g.vmath('MULTIPLY', em, g.rgb(g.math('MULTIPLY', mult, 1.0)))
    g.link(em, bsdf.inputs['Emission Color'])
    bsdf.inputs['Emission Strength'].default_value = 1.0
    out = g.node('ShaderNodeOutputMaterial')
    g.link(bsdf.outputs['BSDF'], out.inputs['Surface'])
    # true displacement: hair cap thickness, slight brow relief
    disp = g.node('ShaderNodeDisplacement')
    disp.inputs['Midlevel'].default_value = 0.0
    disp.inputs['Scale'].default_value = 1.0
    h = g.math('ADD', g.math('MULTIPLY', g.mr(hairh, 0.0, 1.0, 0.0, 1.0, 'SMOOTHSTEP'), hair_thickness),
               g.math('MULTIPLY', brow, 0.0006))
    g.link(h, disp.inputs['Height'])
    g.link(disp.outputs['Displacement'], out.inputs['Displacement'])
    if body is not None:
        body.data.materials.clear()
        body.data.materials.append(m)
    return m


def shorts_material(name='LookShorts', dims=(0.4, 0.3, 0.4)):
    """Matte dark-charcoal athletic cloth with a soft sheen on fold rims and edge darkening."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for x in list(nt.nodes):
        nt.nodes.remove(x)
    g = _G(nt)
    geo = g.node('ShaderNodeNewGeometry')
    rest = _rest_coords(g, dims)
    nz = g.node('ShaderNodeTexNoise')
    g.link(rest, nz.inputs['Vector'])
    nz.inputs['Scale'].default_value = 1500.0
    nz.inputs['Detail'].default_value = 1.0
    bump = g.node('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.08
    bump.inputs['Distance'].default_value = 0.0004
    g.link(nz.outputs['Fac'], bump.inputs['Height'])
    ao = g.node('ShaderNodeAmbientOcclusion', only_local=False, samples=12)
    ao.inputs['Distance'].default_value = 0.05
    aom = g.mr(ao.outputs['AO'], 0.0, 1.0, 0.12, 1.0, 'SMOOTHSTEP')
    ndv = g.math('ABSOLUTE', g.vmath('DOT_PRODUCT', geo.outputs['Normal'], geo.outputs['Incoming']))
    rim = g.mr(ndv, 0.0, 0.8, 0.45, 1.0, 'LINEAR')
    c = g.rgb(g.math('MULTIPLY', SHORTS_CLOTH_ALBEDO, g.math('MULTIPLY', aom, rim)))
    bsdf = g.node('ShaderNodeBsdfPrincipled')
    g.link(c, bsdf.inputs['Base Color'])
    g.link(bump.outputs['Normal'], bsdf.inputs['Normal'])
    bsdf.inputs['Roughness'].default_value = 0.62
    bsdf.inputs['Specular IOR Level'].default_value = 0.30
    bsdf.inputs['Sheen Weight'].default_value = 0.60
    bsdf.inputs['Sheen Roughness'].default_value = 0.45
    bsdf.inputs['Sheen Tint'].default_value = (1, 1, 1, 1)
    out = g.node('ShaderNodeOutputMaterial')
    g.link(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return m


# ================================================================================================
# rest-mesh helpers
# ================================================================================================
def _ss(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _rest_points(body):
    me = body.data
    P = np.empty(len(me.vertices) * 3, np.float64)
    me.vertices.foreach_get('co', P)
    return P.reshape(-1, 3)


def _rest_normals(body):
    me = body.data
    N = np.empty(len(me.vertices) * 3, np.float64)
    me.vertices.foreach_get('normal', N)
    return N.reshape(-1, 3)


def _group_weights(body, names):
    """dict name -> per-vertex weight array (only the requested groups)."""
    n = len(body.data.vertices)
    idx = {body.vertex_groups[k].index: k for k in names if k in body.vertex_groups}
    out = {k: np.zeros(n) for k in names}
    for v in body.data.vertices:
        for gr in v.groups:
            k = idx.get(gr.group)
            if k is not None:
                out[k][v.index] = gr.weight
    return out


# ================================================================================================
# head: crew cut, brows, eyes
# ================================================================================================
def head_masks(body, rig):
    """Masks on the rest mesh: dict(hair=, hairh=, brow=, eye=) float32 arrays (len = vertex count);
    write every key as a FLOAT POINT attribute of the same name.
    hair: crew-cut cap with a natural front hairline, receding temple corners, short sideburns,
          a clean line over the ears and a faded neckline (colour mask).
    hairh: smoother version used for the cap thickness (true displacement) and hair grain.
    brow: eyebrows (arched, thicker medially, tapering laterally).
    eye:  0 skin, 0.5 sclera, -> 1 at the pupil, on MakeHuman's helper eyeballs."""
    P = _rest_points(body)
    n = len(P)
    hb = rig.data.bones['head']
    h0 = np.array(hb.head_local)
    W = _group_weights(body, ['eye.L', 'eye.R', 'head', 'jaw', 'neck01', 'neck02', 'neck03'])
    eyeball = (W['eye.L'] > 0.5) | (W['eye.R'] > 0.5)
    headish = (P[:, 2] > h0[2] - 0.09) & (np.abs(P[:, 0]) < 0.13) & ~eyeball
    top = P[headish, 2].max()
    # MakeHuman default head: head-bone head -> crown = 0.146 m; scale landmarks to the actual head
    s = (top - h0[2]) / 0.146
    z = (P[:, 2] - h0[2]) / s
    y = (P[:, 1] - h0[1]) / s
    x = P[:, 0] / s
    # azimuth around the skull centre: 0 = front, 90 = side, 180 = back
    cy = -0.009
    th = np.degrees(np.arctan2(np.abs(x), -(y - cy)))
    # hairline (azimuth deg -> height relative to the head-bone head, m) and edge softness
    TH = [0, 20, 32, 42, 52, 58, 63, 67, 71, 74, 77, 80, 82, 86, 100, 110, 118, 126, 135, 150, 165, 180]
    ZH = [0.121, 0.121, 0.124, 0.123, 0.112, 0.100, 0.085, 0.068, 0.045, 0.024, 0.014, 0.014, 0.030,
          0.052, 0.050, 0.040, 0.028, 0.012, 0.000, -0.030, -0.042, -0.045]
    # colour edge softness: crisp at the front, a clipper fade over the back and the neckline
    # v3: soft front hairline (6 mm), 15-18 mm clipper fade at the temples/sides, ~20-35 mm at the nape
    WD = [0.0060, 0.0060, 0.0070, 0.0100, 0.0140, 0.0160, 0.0170, 0.0170, 0.0170, 0.0170, 0.0170,
          0.0170, 0.0170, 0.0170, 0.0170, 0.0180, 0.0190, 0.0210, 0.0240, 0.0300, 0.0340, 0.0350]
    if HAIRLINE_DROP:
        # lower the front and side line (fading out toward the back, sideburns/ears untouched below z 0.03)
        ZH = [z - HAIRLINE_DROP * float(np.interp(t, [0, 60, 110, 150], [1.0, 1.0, 0.6, 0.0])) * (1.0 if z > 0.03 else 0.0)
              for t, z in zip(TH, ZH)]
    WD = [w * HAIR_FADE_SCALE for w in WD]
    # signed distance to the hairline curve in the (arc length, height) chart, so steep parts of the
    # line (sideburns) get the same soft edge as the flat ones
    R = 0.075
    tc = np.linspace(0, 180, 721)
    cu = np.stack([np.radians(tc) * R, np.interp(tc, TH, ZH)], 1)
    cw = np.interp(tc, TH, WD)
    hair = np.zeros(n)
    hairh = np.zeros(n)
    hairc = np.zeros(n)
    idx = np.nonzero(headish)[0]
    pa = np.stack([np.radians(th[idx]) * R, z[idx]], 1)
    for c0 in range(0, len(idx), 4096):
        q = pa[c0:c0 + 4096]
        d2 = ((q[:, None, :] - cu[None, :, :]) ** 2).sum(-1)
        j = d2.argmin(1)
        d = np.sqrt(d2[np.arange(len(q)), j])
        above = q[:, 1] > np.interp(np.degrees(q[:, 0] / R), TH, ZH)
        sd = np.where(above, d, -d)
        w = cw[j]
        # fade zone starts at the line (hair), dark crown reached after the fade width (hairc)
        hair[idx[c0:c0 + 4096]] = _ss(-0.25 * w, 0.25 * w, sd)
        hairc[idx[c0:c0 + 4096]] = _ss(0.1 * w, w, sd)
        wh = np.maximum(1.5 * w, 0.012)
        hairh[idx[c0:c0 + 4096]] = _ss(0.0, wh, sd)
    # keep the cap on the cranium: exclude the face/ears region in front of / below the line,
    # and anything not on the head
    hair *= headish
    # ears stick out sideways below ~ +0.055 (relative): keep them bare
    ear = (_ss(0.060, 0.068, np.abs(x)) * (1 - _ss(0.044, 0.056, z)) * _ss(72, 80, th) * (1 - _ss(110, 118, th)))
    hair *= 1.0 - ear
    hairc *= headish * (1.0 - ear)
    hairh *= headish
    hairh *= 1.0 - ear
    # the very top of the forehead in front (y far forward) belongs to the face below the line anyway

    # ---- brows -------------------------------------------------------------------------------
    ec = {}
    for side, k in (('L', 'eye.L'), ('R', 'eye.R')):
        m = W[k] > 0.5
        ec[side] = P[m].mean(axis=0) if m.any() else np.array([0.029 * (1 if side == 'L' else -1), -0.130, 0.822])
    e = ec['L']
    u = (np.abs(P[:, 0]) - abs(e[0]) + 0.017) / s       # 0 at the medial brow head, ~0.044 at the tail
    v = (P[:, 2] - e[2]) / s
    # arch: centre line height above the eye centre
    zc = np.interp(u, [0.0, 0.012, 0.024, 0.034, 0.044], [0.0145, 0.0170, 0.0185, 0.0170, 0.0130])
    half = np.interp(u, [0.0, 0.008, 0.024, 0.038, 0.046], [0.0050, 0.0048, 0.0041, 0.0028, 0.0014])
    brow = 1.0 - _ss(half * 0.15, half * 2.0, np.abs(v - zc))      # v3: blurred edge
    brow *= _ss(-0.002, 0.003, u) * (1 - _ss(0.042, 0.048, u))
    front = (P[:, 1] - e[1]) / s
    brow *= (front < -0.008) & headish
    # ---- eyes -------------------------------------------------------------------------------
    eye = np.zeros(n)
    for side, k in (('L', 'eye.L'), ('R', 'eye.R')):
        m = W[k] > 0.5
        if not m.any():
            continue
        c = P[m].mean(axis=0)
        d = P[m] - c
        d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
        fwd = np.array([0.0, -1.0, 0.0])
        ang = np.degrees(np.arccos(np.clip(d @ fwd, -1, 1)))
        val = 0.5 + 0.25 * (1 - _ss(27, 31, ang)) + 0.25 * (1 - _ss(10, 13, ang))
        eye[m] = val
    face = headish * (1.0 - hair) * (1.0 - _ss(68, 84, th))
    return dict(hair=hair.astype(np.float32), hairh=hairh.astype(np.float32), hairc=hairc.astype(np.float32),
                brow=brow.astype(np.float32), eye=eye.astype(np.float32), face=face.astype(np.float32))


# ================================================================================================
# shorts
# ================================================================================================
def _thigh_coords(P, rig, side):
    """t along the thigh (0 = hip joint, 1 = knee), phi around it (0 front, +90 lateral)."""
    b = rig.data.bones[f'upperleg02.{side}']
    a = np.array(rig.data.bones[f'upperleg01.{side}'].head_local)
    k = np.array(rig.data.bones[f'lowerleg01.{side}'].head_local)
    ax = k - a
    L = np.linalg.norm(ax)
    ax /= L
    rel = P - a
    t = rel @ ax
    rad = rel - np.outer(t, ax)
    f = np.array([0.0, -1.0, 0.0])
    f -= (f @ ax) * ax
    f /= np.linalg.norm(f)
    lat = np.cross(ax, f)
    sx = 1.0 if side == 'L' else -1.0
    if lat[0] * sx < 0:
        lat = -lat
    phi = np.degrees(np.arctan2(rad @ lat, rad @ f))
    r = np.linalg.norm(rad, axis=1)
    return t / L, phi, r, L


def shorts_mask(body, rig, hem=0.55, waist_front=0.050, waist_side=0.075, waist_back=0.085):
    """0..1 mask of the skin covered by the shorts (rest mesh).
    hem: hem position along the thigh (0 hip joint .. 1 knee), measured at the front;
    waist_*: waistband height above the hip-joint level at front/side/back (metres)."""
    P = _rest_points(body)
    hipL = np.array(rig.data.bones['upperleg01.L'].head_local)
    hz = hipL[2]
    W = _group_weights(body, ['upperleg01.L', 'upperleg01.R', 'upperleg02.L', 'upperleg02.R',
                              'pelvis.L', 'pelvis.R', 'root', 'spine05', 'spine04', 'spine03'])
    # waistband: height varies with azimuth around the pelvis centre
    cy = hipL[1]
    th = np.degrees(np.arctan2(np.abs(P[:, 0]), -(P[:, 1] - cy)))
    zw = hz + np.interp(th, [0, 30, 70, 110, 150, 180],
                        [waist_front, waist_front + 0.004, waist_side, waist_side + 0.006, waist_back, waist_back])
    m_top = 1.0 - _ss(zw - 0.002, zw + 0.002, P[:, 2])
    # legs: below the hem cut perpendicular to the thigh, slightly higher on the inner side (inseam)
    m_leg = np.ones(len(P))
    for side in ('L', 'R'):
        t, phi, r, L = _thigh_coords(P, rig, side)
        sx = 1.0 if side == 'L' else -1.0
        on_side = (P[:, 0] * sx > -0.01)
        th_hem = hem - 0.06 * _ss(30, 160, -phi) + 0.015 * _ss(40, 100, np.abs(phi)) * (phi > 0)
        cut = 1.0 - _ss(th_hem - 0.004, th_hem + 0.004, t)
        m_leg = np.where(on_side & (t > 0.1), np.minimum(m_leg, cut), m_leg)
    # restrict to the lower trunk / thighs (not the arms hanging next to the hips)
    wsum = sum(W[k] for k in W)
    m = m_top * m_leg * _ss(0.3, 0.6, wsum)
    m *= P[:, 2] < hz + 0.12
    return m.astype(np.float32)


def make_shorts(body, rig, hem=0.55, offset=0.0045, flare=0.004, fold_amp=0.0055, thickness=0.002, seed=3,
                waist_front=0.050, snap_hem=False, fold_scale=1.0, hip_crease=0.7):
    """Separate cloth shell for dark athletic shorts. Built from the body's own faces inside
    shorts_mask(), pushed outward (more towards the hem for a loose cut), with procedural soft folds,
    the body's vertex weights copied, an Armature modifier (same rig), Solidify and Subdivision.
    Returns (shorts_object, mask) - write `mask` as the body attribute 'shorts' so the skin under the
    shell renders dark."""
    me = body.data
    mask = shorts_mask(body, rig, hem=hem, waist_front=waist_front)
    P = _rest_points(body)
    N = _rest_normals(body)
    nv = len(P)
    # faces with all vertices inside
    loop_v = np.empty(len(me.loops), np.int64)
    me.loops.foreach_get('vertex_index', loop_v)
    pstart = np.empty(len(me.polygons), np.int64)
    pcount = np.empty(len(me.polygons), np.int64)
    me.polygons.foreach_get('loop_start', pstart)
    me.polygons.foreach_get('loop_total', pcount)
    inside = mask > 0.5
    keep = np.ones(len(pstart), bool)
    for c in np.unique(pcount):
        sel = pcount == c
        idx = pstart[sel][:, None] + np.arange(c)[None, :]
        keep[sel] = inside[loop_v[idx]].all(axis=1)
    faces = [loop_v[pstart[i]:pstart[i] + pcount[i]] for i in np.nonzero(keep)[0]]
    used = np.unique(np.concatenate(faces))
    remap = -np.ones(nv, np.int64)
    remap[used] = np.arange(len(used))
    Q, Nq = P[used], N[used]

    # loose cut: more stand-off towards the hem; soft cloth folds = narrow creases between broad
    # puffs, in a few irregular families (diagonal drape from the crotch, hem flutes, hip creases)
    rng = np.random.default_rng(seed)
    off = np.full(len(Q), offset)
    fold = np.zeros(len(Q))
    hipL = np.array(rig.data.bones['upperleg01.L'].head_local)

    def crease(x, sharp=3.0):
        return (1.0 - np.abs(np.sin(0.5 * x))) ** sharp

    def lowfreq(Pp, k):
        ph = rng.uniform(0, 6.28, 3)
        v = np.sin(Pp[:, 0] * k + ph[0]) * np.sin(Pp[:, 1] * k * 0.8 + ph[1]) * np.sin(Pp[:, 2] * k * 1.1 + ph[2])
        return 0.5 + 0.5 * v

    for side in ('L', 'R'):
        t, phi, r, L = _thigh_coords(Q, rig, side)
        sx = 1.0 if side == 'L' else -1.0
        w = (Q[:, 0] * sx > 0.0) * _ss(0.02, 0.15, t)
        off += w * flare * _ss(0.12, hem, t)
        a_arc = np.radians(phi) * 0.085            # around the thigh (m)
        s_len = t * L                               # along the thigh (m)
        ca, sa = math.cos(math.radians(38)), math.sin(math.radians(38))
        cb, sb = math.cos(math.radians(-55)), math.sin(math.radians(-55))
        fa = crease(2 * math.pi * (a_arc * ca + s_len * sa) / (0.075 * fold_scale) + rng.uniform(0, 6.28))
        fb = crease(2 * math.pi * (a_arc * cb + s_len * sb) / (0.095 * fold_scale) + rng.uniform(0, 6.28))
        ff = crease(2 * math.pi * a_arc / (0.055 * fold_scale) + rng.uniform(0, 6.28), 4.0) * _ss(hem - 0.14, hem, t)
        f = 0.9 * fa * lowfreq(Q, 24) + 0.6 * fb * lowfreq(Q, 19) + 0.8 * ff * lowfreq(Q, 30)
        fold -= w * f
    # horizontal compression creases across the front of the hips (they sit in the hip flexion)
    front = _ss(0.0, -0.4, Nq[:, 1])
    hz = hipL[2]
    zc = Q[:, 2] - (hz - 0.03)
    fh = crease(2 * math.pi * (zc + 0.15 * np.abs(Q[:, 0])) / (0.028 * fold_scale), 4.0) * front * _ss(0.05, 0.0, np.abs(zc))
    fold -= hip_crease * fh * lowfreq(Q, 28)
    # broad puffs between creases
    fold += 0.35 * lowfreq(Q, 35)
    Qs = Q + Nq * (off + fold_amp * fold)[:, None]
    if snap_hem:
        # clean hem: boundary vertices on the thighs are moved along the thigh axis onto the exact hem
        # iso-line of shorts_mask (no sawtooth from the face selection; the skin mask edge matches it)
        fl = [remap[f] for f in faces]
        ed = {}
        for f in fl:
            for i in range(len(f)):
                e = (min(f[i], f[i - 1]), max(f[i], f[i - 1]))
                ed[e] = ed.get(e, 0) + 1
        bverts = np.unique(np.array([e for e, c in ed.items() if c == 1]).ravel())
        for side in ('L', 'R'):
            sx = 1.0 if side == 'L' else -1.0
            a = np.array(rig.data.bones[f'upperleg01.{side}'].head_local)
            kk = np.array(rig.data.bones[f'lowerleg01.{side}'].head_local)
            t, phi, r, L = _thigh_coords(Qs[bverts], rig, side)
            th_hem = hem - 0.06 * _ss(30, 160, -phi) + 0.015 * _ss(40, 100, np.abs(phi)) * (phi > 0)
            sel = (Qs[bverts, 0] * sx > -0.01) & (t > 0.25)
            ax = (kk - a) / np.linalg.norm(kk - a)
            Qs[bverts[sel]] += np.outer((th_hem[sel] - t[sel]) * L, ax)

    sm = bpy.data.meshes.new('LookShorts')
    sm.from_pydata(Qs.tolist(), [], [remap[f].tolist() for f in faces])
    sm.update()
    for p in sm.polygons:
        p.use_smooth = True
    so = bpy.data.objects.new('LookShorts', sm)
    for col in body.users_collection:
        col.objects.link(so)
    so.parent = body.parent
    so.matrix_parent_inverse = body.matrix_parent_inverse.copy()
    so.matrix_basis = body.matrix_basis.copy()
    # copy weights of the relevant groups
    gidx = {}
    for vg in body.vertex_groups:
        gidx[vg.index] = so.vertex_groups.new(name=vg.name)
    for vi in used:
        for gr in me.vertices[int(vi)].groups:
            if gr.weight > 1e-4:
                gidx[gr.group].add([int(remap[vi])], gr.weight, 'REPLACE')
    # remove empty groups
    arm = so.modifiers.new('Armature', 'ARMATURE')
    arm.object = rig
    bm = body.modifiers.get('Armature')
    if bm is not None:
        arm.use_deform_preserve_volume = bm.use_deform_preserve_volume
    sol = so.modifiers.new('Solidify', 'SOLIDIFY')
    sol.thickness = thickness
    sol.offset = 1.0
    sol.use_even_offset = False
    sol.use_rim = True
    sub = so.modifiers.new('Sub', 'SUBSURF')
    sub.levels = 0
    sub.render_levels = 1
    so.data.materials.append(shorts_material(dims=tuple(so.dimensions)))
    return so, mask


# ================================================================================================
# convenience
# ================================================================================================
LIMB_DARK = dict(lower=0.24, upper=0.12, hand=0.24)


def limb_darkening(body, cfg=None):
    """Per-vertex 'tdark' (0..1): forearms/hands and upper arms slightly darker albedo, so the lit limbs
    read as mid-grey cylinders like the reference instead of white tubes (the torso keeps full albedo)."""
    c = dict(LIMB_DARK, **(cfg or {}))
    names = [vg.name for vg in body.vertex_groups]
    pick = {'lower': [n for n in names if n.startswith(('lowerarm', 'wrist'))],
            'hand': [n for n in names if n.startswith(('finger', 'metacarpal', 'hand'))],
            'upper': [n for n in names if n.startswith(('upperarm',))]}
    W = _group_weights(body, sum(pick.values(), []))
    t = np.zeros(len(body.data.vertices))
    for k, lst in pick.items():
        if lst:
            t += c[k] * np.clip(sum(W[n] for n in lst), 0, 1)
    return np.clip(t, 0, 0.5).astype(np.float32)


def limb_mask(body):
    """0..1 arm mask (upper arm, forearm, hand) for the matcap limb falloff in body_material."""
    names = [vg.name for vg in body.vertex_groups]
    lst = [n for n in names if n.startswith(('lowerarm', 'wrist', 'finger', 'metacarpal', 'hand', 'upperarm'))]
    W = _group_weights(body, lst)
    return np.clip(sum(W[n] for n in lst), 0, 1).astype(np.float32)


def write_attr(body, name, values):
    """Write a FLOAT POINT attribute (helper for tests / integrator)."""
    me = body.data
    if name in me.attributes:
        me.attributes.remove(me.attributes[name])
    a = me.attributes.new(name, 'FLOAT', 'POINT')
    a.data.foreach_set('value', np.asarray(values, np.float32).ravel())
    return a


def face_targets():
    """Optional MakeHuman (CC0) face targets for body_v2.build(extra=...): squarer masculine jaw,
    stronger cheekbones and brow, slightly more open eyes."""
    t = [('chin/chin-width-incr.target', 0.35), ('chin/chin-prominent-incr.target', 0.25),
         ('head/head-square.target', 0.35), ('forehead/forehead-trans-forward.target', 0.15)]
    for s in ('l', 'r'):
        t += [(f'cheek/{s}-cheek-bones-incr.target', 0.45), (f'cheek/{s}-cheek-volume-decr.target', 0.4),
              (f'eyes/{s}-eye-height2-incr.target', 0.4), (f'eyes/{s}-eye-bag-decr.target', 0.4)]
    return t
