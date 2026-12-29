import bpy, bmesh, math, random, os
from math import sin, cos, pi, radians
from mathutils import Vector, Matrix
A = os.environ['ASSETS']
MATS = {}; RES=(1080,1920)
def reset():
    MATS.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear()
def mat(name, col=(.8,.8,.8), rough=.6, metal=0, emit=0, tex=None, scale=.2, tint=None, bump=1, glass=False, alpha=1):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); MATS[name] = m; m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    if emit: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    if tex:
        g = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,)*3
        L.new(g.outputs['Object'], mp.inputs[0])
        def im(s, nc):
            t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{A}/tex/{tex}_{s}.jpg', check_existing=True); t.projection = 'BOX'; t.projection_blend = .25
            if nc: t.image.colorspace_settings.name = 'Non-Color'
            L.new(mp.outputs[0], t.inputs[0]); return t
        d = im('d', 0); out = d.outputs[0]
        if tint:
            mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
            L.new(out, mx.inputs[6]); mx.inputs[7].default_value = (*tint, 1); mx.clamp_result = False; out = mx.outputs[2]
        L.new(out, b.inputs['Base Color']); L.new(im('r', 1).outputs[0], b.inputs['Roughness'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .6*bump; bp.inputs['Distance'].default_value = .25
        L.new(d.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m
def mesh(name, v, f, m=None, smooth=False, col=None):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.validate()
    if m: me.materials.append(m)
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    o = bpy.data.objects.new(name, me); (col or bpy.context.scene.collection).objects.link(o); return o
def box(c, s, m, rz=0, bevel=0, col=None, name='box'):
    x, y, z = [a/2 for a in s]
    v = [Matrix.Rotation(rz, 3, 'Z') @ Vector(p) + Vector(c) for p in [(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]]
    o = mesh(name, v, [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], m, col=col)
    if bevel: b = o.modifiers.new('b','BEVEL'); b.width = bevel; b.segments = 2
    return o
def lathe(prof, m, n=96, a0=0, a1=2*pi, c=(0,0,0), smooth=True, thick=0, name='lathe', col=None, sharp=35):
    full = abs(a1-a0-2*pi) < 1e-6; k = n if full else n+1; v = []; f = []
    for i in range(k):
        a = a0+(a1-a0)*i/n
        for r, z in prof: v.append((c[0]+r*cos(a), c[1]+r*sin(a), c[2]+z))
    p = len(prof)
    for i in range(n):
        j = (i+1) % k
        for q in range(p-1): f.append((i*p+q, j*p+q, j*p+q+1, i*p+q+1))
    o = mesh(name, v, f, m, smooth, col)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > radians(sharp): e.smooth = False
    bm.to_mesh(o.data); bm.free()
    if thick: s = o.modifiers.new('s','SOLIDIFY'); s.thickness = thick; s.offset = 0
    return o
def tubes(segs, r, m, name='tubes', col=None, res=2):
    cu = bpy.data.curves.new(name,'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True
    for s in segs:
        sp = cu.splines.new('POLY'); sp.points.add(len(s)-1)
        for p, q in zip(sp.points, s): p.co = (*q, 1)
    cu.materials.append(m); o = bpy.data.objects.new(name, cu); (col or bpy.context.scene.collection).objects.link(o); return o
def inst(src, loc, rz=0, s=1):
    e = bpy.data.objects.new('i', None); e.instance_type = 'COLLECTION'; e.instance_collection = src
    e.location = loc; e.rotation_euler[2] = rz; e.scale = (s,)*3 if not isinstance(s, tuple) else s
    bpy.context.scene.collection.objects.link(e); return e
def newcol(n): return bpy.data.collections.new(n)
def load(name):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{A}/m/{name}/{name}.gltf')
    c = newcol(name)
    for o in set(bpy.data.objects)-before:
        for k in list(o.users_collection): k.objects.unlink(o)
        c.objects.link(o)
    return c
def bounds(c):
    P = [o.matrix_world @ Vector(b) for o in c.objects if o.type == 'MESH' for b in o.bound_box]
    return Vector([min(p[i] for p in P) for i in range(3)]), Vector([max(p[i] for p in P) for i in range(3)])

# ---------- insan ----------
P0 = dict(hip=(0,0,.50), ch=(0,0,.76), nk=(0,0,.83), hd=(0,-.01,.925), sl=(-.115,0,.775), sr=(.115,0,.775), el=(-.155,0,.63), er=(.155,0,.63), hl=(-.165,-.03,.49), hr=(.165,-.03,.49), kl=(-.06,-.01,.27), kr=(.06,-.01,.27), fl=(-.065,0,.03), fr=(.065,0,.03))
POSES = {
 'stand': {},
 'walk': dict(kl=(-.055,-.09,.28), fl=(-.06,-.13,.03), kr=(.055,.03,.28), fr=(.06,.17,.07), el=(-.15,.06,.64), hl=(-.15,.02,.51), er=(.15,-.06,.64), hr=(.14,-.16,.56)),
 'shade': dict(er=(.21,-.07,.80), hr=(.07,-.11,.955), el=(-.20,.03,.64), hl=(-.10,-.05,.55)),
 'point': dict(er=(.17,-.13,.79), hr=(.18,-.28,.84), el=(-.20,.03,.64), hl=(-.10,-.05,.55)),
 'photo': dict(er=(.15,-.12,.72), hr=(.05,-.22,.87), el=(-.15,-.12,.72), hl=(-.05,-.22,.87)),
 'sit': dict(kl=(-.06,-.22,.50), kr=(.06,-.22,.50), fl=(-.06,-.23,.25), fr=(.06,-.23,.25), er=(.15,-.09,.63), hr=(.09,-.21,.62), el=(-.15,-.09,.63), hl=(-.09,-.21,.62)),
 'carry': dict(er=(.16,-.05,.64), hr=(.11,-.20,.64), el=(-.16,-.05,.64), hl=(-.11,-.20,.64)),
 'wave': dict(er=(.21,-.02,.86), hr=(.20,-.03,1.02)),
}
def _mir(p): return {k[:-1]+('r' if k[-1]=='l' else 'l') if k not in ('hip','ch','nk','hd') and k[-1] in 'lr' else k:(-v[0],v[1],v[2]) for k,v in p.items()}
POSES['walkB'] = _mir(POSES['walk'])
def skin(pts, edges, m, col, sub=2):
    ks = list(pts); me = bpy.data.meshes.new('sk'); me.from_pydata([pts[k][0] for k in ks], [(ks.index(a), ks.index(b)) for a,b in edges], [])
    me.materials.append(m); o = bpy.data.objects.new('sk', me); col.objects.link(o)
    s = o.modifiers.new('s','SKIN'); s.use_smooth_shade = True
    for i,k in enumerate(ks): r = pts[k][1]; o.data.skin_vertices[0].data[i].radius = r if isinstance(r, tuple) else (r,r)
    o.data.skin_vertices[0].data[0].use_root = True
    u = o.modifiers.new('u','SUBSURF'); u.levels = u.render_levels = sub; return o
def ball(c, r, m, col, s=(1,1,1), cut=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=r)
    if cut: bmesh.ops.delete(bm, geom=[v for v in bm.verts if cut(v.co/r)], context='VERTS')
    for v in bm.verts: v.co = Vector((v.co.x*s[0]+c[0], v.co.y*s[1]+c[1], v.co.z*s[2]+c[2]))
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(m); o = bpy.data.objects.new('b', me); col.objects.link(o); return o
def person(loc, h=2.6, rz=0, pose='stand', shirt=(.8,.2,.15), pants=(.08,.12,.25), hair=(.05,.03,.02), skinc=(.72,.45,.32), long=False, helmet=None, hem=False):
    """rz=0: -y'ye (kameraya) bakar"""
    J = {**P0, **POSES[pose]}; c = newcol('person'); cm = lambda t,k,r: mat(f'{t}{k}', k, r)
    S, T, K, H = cm('sh',shirt,.8), cm('pa',pants,.85), cm('sk',skinc,.5), cm('ha',hair,.6); SH = mat('shoe',(.03,.03,.035),.5)
    v = lambda k: Vector(J[k]); mid = lambda a,b,t: v(a).lerp(v(b),t)
    skin({'hip':(v('hip')+Vector((0,0,.02)),(.092,.066)),'w':(mid('hip','ch',.45),(.084,.06)),'ch':(v('ch')-Vector((0,0,.03)),(.105,.068)),'n':(v('ch')+Vector((0,0,.045)),(.045,.042))},[('hip','w'),('w','ch'),('ch','n')],S,c)
    for s in 'lr':
        skin({'a':(v('s'+s),.041),'b':(v('e'+s),.034),'c':(mid('e'+s,'h'+s,.85),.029)},[('a','b'),('b','c')],S,c)
        ball(v('h'+s),.031,K,c)
        x = -.05 if s=='l' else .05
        skin({'a':(v('hip')+Vector((x,0,.0)),.058),'b':(v('k'+s),.045),'c':(v('f'+s)+Vector((0,0,.05)),.037)},[('a','b'),('b','c')],T,c)
        ball(v('f'+s)+Vector((0,-.028,.0)),.036,SH,c,(1,1.75,.85))
    skin({'a':(v('ch'),.03),'b':(v('hd')-Vector((0,0,.03)),.032)},[('a','b')],K,c)
    hd = v('hd'); ball(hd,.082,K,c,(.92,1,1.1))
    ball(hd+Vector((0,.006,.008)),.089,H,c,(.95,1.02,1.1),cut=(lambda p: (p.y<-.25 and p.z<.42) or p.z<(-.95 if long else -.35)))
    if long: ball(hd+Vector((0,.05,-.07)),.07,H,c,(1,.6,1.5))
    for x in (-.03,.03): ball(hd+Vector((x,-.079,.008)),.009,SH,c)
    if helmet:
        M = mat('helm'+str(helmet),helmet,.3); ball(hd+Vector((0,0,.03)),.1,M,c,(1,1.05,1),cut=lambda p:p.z<0); ball(hd+Vector((0,-.02,.03)),.115,M,c,(1,1.1,.08))
    if pose=='photo': box(Vector((0,-.235,.885)),(.13,.012,.07),mat('phone',(.02,.02,.025),.2),col=c)
    o = inst(c, loc, rz, h); return o

def camera(loc, look, lens=35, fstop=None, focus=None):
    cd = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cd); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); cd.lens = lens; cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36; cd.clip_end = 5000
    if fstop: cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop; cd.dof.focus_distance = (Vector(focus or look)-Vector(loc)).length
    bpy.context.scene.camera = o; return o
def world(hdr, rz=0, strength=1, sat=1.35):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links
    t = N.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(f'{A}/{hdr}.hdr'); c = N.new('ShaderNodeTexCoord'); m = N.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value = (0,0,rz)
    L.new(c.outputs['Generated'], m.inputs[0]); L.new(m.outputs[0], t.inputs[0]); b = N['Background']; hs=N.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=sat; L.new(t.outputs[0],hs.inputs['Color']); L.new(hs.outputs[0], b.inputs[0]); b.inputs[1].default_value = strength
def sun(rot, e, col=(1,.95,.86), ang=1.2):
    l = bpy.data.lights.new('s','SUN'); l.energy = e; l.color = col; l.angle = radians(ang); o = bpy.data.objects.new('s', l); o.rotation_euler = [radians(a) for a in rot]; bpy.context.scene.collection.objects.link(o); return o
def lamp(loc, e, col=(1,.6,.25), size=.5):
    l = bpy.data.lights.new('p','POINT'); l.energy = e; l.color = col; l.shadow_soft_size = size; o = bpy.data.objects.new('p', l); o.location = loc; o.visible_glossy = False; bpy.context.scene.collection.objects.link(o)
def render(out, pct, spp, expo=0, look='AgX - Medium High Contrast'):
    s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = RES; r.resolution_percentage = pct
    s.cycles.samples = spp; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.adaptive_threshold = .03; s.cycles.max_bounces = int(os.environ.get('BNC',6)); s.cycles.transparent_max_bounces = 8; s.cycles.sample_clamp_indirect = 4; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = look; s.view_settings.exposure = expo
    r.image_settings.file_format = 'PNG'; r.filepath = out; bpy.ops.render.render(write_still=True)
