#!/usr/bin/env python3
"""The room of the work, built and lit with Blender (used as a tool: `pip install bpy`). Everything in it is invented and modelled here; no asset is loaded.
Usage: python room.py <out folder> <width> <samples> <layer> ...   (layers: see LAYERS)
Each layer is the same room lit by one source alone, written as linear light (EXR) into the out folder; pack.py makes the pictures in room/ from it. The page adds the layers up, each in the strength and colour of the hour."""
import bpy, math, sys, os, json, random, mathutils

OUT, W, SPP, WANT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
rad = math.radians
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 7; sc.cycles.diffuse_bounces = 5; sc.cycles.glossy_bounces = 4; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
sc.cycles.sample_clamp_indirect = 6; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .03
sc.render.resolution_x = W; sc.render.resolution_y = int(W * 10 / 16); sc.render.resolution_percentage = 100
sc.view_settings.view_transform = "Raw"; sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"

# --- materials
def mat(name, col, rough=.6, spec=.4, bump=None, wood=None, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links
    b = next(x for x in n if x.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if "Specular IOR Level" in b.inputs: b.inputs["Specular IOR Level"].default_value = spec
    if wood:
        tc = n.new("ShaderNodeTexCoord"); mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = wood; l.new(tc.outputs["Object"], mp.inputs["Vector"])
        ns = n.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = 2.2; ns.inputs["Detail"].default_value = 9; ns.inputs["Roughness"].default_value = .62; ns.inputs["Distortion"].default_value = .6; l.new(mp.outputs["Vector"], ns.inputs["Vector"])
        oi = n.new("ShaderNodeObjectInfo"); add = n.new("ShaderNodeMath"); add.operation = "MULTIPLY"; add.inputs[1].default_value = 40; l.new(oi.outputs["Random"], add.inputs[0])
        cv = n.new("ShaderNodeCombineXYZ"); l.new(add.outputs[0], cv.inputs[0]); l.new(add.outputs[0], cv.inputs[1]); l.new(cv.outputs[0], mp.inputs["Location"])
        r = n.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .72
        r.color_ramp.elements[0].color = (*[c * .45 for c in col], 1); r.color_ramp.elements[1].color = (*[min(1, c * 1.35) for c in col], 1); l.new(ns.outputs[0], r.inputs[0])
        hv = n.new("ShaderNodeHueSaturation"); vm = n.new("ShaderNodeMapRange"); vm.inputs[3].default_value = .72; vm.inputs[4].default_value = 1.18; l.new(oi.outputs["Random"], vm.inputs[0]); l.new(vm.outputs[0], hv.inputs["Value"]); l.new(r.outputs[0], hv.inputs["Color"]); l.new(hv.outputs[0], b.inputs["Base Color"])
        rr = n.new("ShaderNodeMapRange"); rr.inputs[3].default_value = rough * .75; rr.inputs[4].default_value = min(1, rough * 1.35); l.new(ns.outputs[0], rr.inputs[0]); l.new(rr.outputs[0], b.inputs["Roughness"])
        bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .08; bp.inputs["Distance"].default_value = .004; l.new(ns.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"])
    if bump:
        ns = n.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = bump[0]; ns.inputs["Detail"].default_value = 4
        bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump[1]; bp.inputs["Distance"].default_value = bump[2]; l.new(ns.outputs[0], bp.inputs["Height"]); l.new(bp.outputs[0], b.inputs["Normal"])
    return m
WALL = mat("wall", (.50, .47, .42), .8, .25, bump=(130, .22, .0025)); CEIL = mat("ceil", (.62, .60, .56), .9, .2); PAINT = mat("paint", (.60, .575, .52), .38, .45, bump=(45, .05, .002))
DOOR = mat("door", (.50, .475, .43), .34, .45, bump=(60, .06, .002)); FLOOR = mat("floor", (.23, .135, .075), .30, .5, wood=(9, .8, 9)); TABLE = mat("table", (.155, .088, .05), .32, .5, wood=(1.2, 16, 16))
BRASS = mat("brass", (.62, .47, .24), .28, .5, metal=1); STEEL = mat("steel", (.5, .5, .5), .35, .5, metal=1); MUG = mat("mug", (.62, .60, .55), .22, .5); BLIND = mat("blind", (.72, .70, .64), .5, .35)
GLASS = mat("black", (.012, .012, .014), .08, .5); LEATHER = mat("leather", (.05, .034, .024), .42, .4, bump=(120, .2, .002)); OUT_G = mat("ground", (.34, .33, .31), .95, .1, bump=(30, .3, .01)); TEA = mat("tea", (.09, .035, .012), .08, .5)
WOODC = mat("chair", (.21, .12, .065), .38, .45, wood=(14, 14, 1.4))

# --- helpers
def finish(o, m, bevel=0, seg=3, smooth=True):
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        if bevel: w = o.modifiers.new("w", "WEIGHTED_NORMAL"); w.keep_sharp = True
    return o
def box(x0, x1, y0, y1, z0, z1, m, bevel=0, parent=None, rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = bpy.context.object
    o.scale = (x1 - x0, y1 - y0, z1 - z0); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if rot: o.rotation_euler = rot
    finish(o, m, bevel, smooth=bool(bevel))
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def lathe(pts, m, loc, n=64, parent=None, rot=None, sub=0):
    v = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for r, z in pts for i in range(n)]
    f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(pts) - 1) for i in range(n)]
    me = bpy.data.meshes.new("l"); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new("l", me); bpy.context.collection.objects.link(o); o.location = loc
    if rot: o.rotation_euler = rot
    finish(o, m); bpy.context.view_layer.update()
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o
def tube(pts, r, m, parent=None, cyclic=False):
    cu = bpy.data.curves.new("t", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.resolution_u = 16
    s = cu.splines.new("BEZIER"); s.bezier_points.add(len(pts) - 1); s.use_cyclic_u = cyclic
    for p, q in zip(s.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = "AUTO"
    o = bpy.data.objects.new("t", cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
    if parent: o.parent = parent; o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o

# --- the shell. x right, y towards the door, z up. The door wall stands at y = 3.5.
Y, T = 3.5, .16; X0, X1, YB, H = -1.75, 2.35, -1.6, 2.52; DW, DH = .92, 2.06; WX0, WX1, WZ0, WZ1 = 1.02, 1.92, .92, 2.02
box(X0 - .1, -DW / 2, Y, Y + T, 0, H, WALL); box(DW / 2, WX0, Y, Y + T, 0, H, WALL); box(-DW / 2, DW / 2, Y, Y + T, DH, H, WALL)
box(WX0, WX1, Y, Y + T, 0, WZ0, WALL); box(WX0, WX1, Y, Y + T, WZ1, H, WALL); box(WX1, X1 + .1, Y, Y + T, 0, H, WALL)
box(X0 - .1, X0, YB, Y, 0, H, WALL); box(X1, X1 + .1, YB, Y, 0, H, WALL); box(X0, X1, YB - .1, YB, 0, H, WALL); box(X0 - .1, X1 + .1, YB - .1, Y + T, H, H + .1, CEIL)
box(X0 - .1, X1 + .1, YB - .1, Y + T, -.12, -.02, TABLE)
random.seed(3); x = X0
while x < X1:                                             # floorboards, running towards the door
    w = .118; y = YB - random.random() * 1.2
    while y < Y + .02:
        L = random.uniform(.9, 1.9); box(x + .0008, min(x + w - .0008, X1), max(y, YB), min(y + L - .0012, Y + .01), -.02, 0, FLOOR, .0016); y += L
    x += w
box(-DW / 2, DW / 2, Y - .005, Y + T, -.03, .006, TABLE, .003)      # threshold
for a, b in ((X0, -DW / 2 - .09), (DW / 2 + .09, X1)): box(a, b, Y - .016, Y, 0, .115, PAINT, .004)
box(X0, X0 + .016, YB, Y, 0, .115, PAINT, .004); box(X1 - .016, X1, YB, Y, 0, .115, PAINT, .004)
for s in (-1, 1): box(min(s * DW / 2, s * (DW / 2 + .088)), max(s * DW / 2, s * (DW / 2 + .088)), Y - .02, Y, 0, DH + .088, PAINT, .005)    # casing
box(-DW / 2 - .088, DW / 2 + .088, Y - .021, Y, DH, DH + .09, PAINT, .005)

# --- the door, hinged on the left, opening inwards
bpy.ops.object.empty_add(location=(-DW / 2 + .004, Y + .012, 0)); hinge = bpy.context.object; bpy.context.view_layer.update()
dx0, dx1, dz0, dz1, dy = -DW / 2 + .004, DW / 2 - .004, .014, DH - .004, Y + .012
box(dx0 + .02, dx1 - .02, dy + .012, dy + .032, dz0 + .02, dz1 - .02, DOOR, 0, hinge)
rails = [(dz0, .24), (.80, .96), (1.56, 1.68), (dz1 - .13, dz1)]; st = [(dx0, dx0 + .118), (-.055, .055), (dx1 - .118, dx1)]
for a, b in st: box(a, b, dy, dy + .044, dz0, dz1, DOOR, .004, hinge)
for a, b in rails:
    for u, v in ((st[0][1], st[1][0]), (st[1][1], st[2][0])): box(u - .001, v + .001, dy + .0004, dy + .0436, a, b, DOOR, .004, hinge)
for (_, a), (b, _) in zip(rails, rails[1:]):
    for u, v in ((st[0][1], st[1][0]), (st[1][1], st[2][0])): box(u + .032, v - .032, dy + .003, dy + .040, a + .032, b - .032, DOOR, .012, hinge)
k = [(0, 0), (.032, 0), (.032, .006), (.013, .010), (.011, .030), (.020, .038), (.028, .050), (.029, .060), (.024, .070), (.012, .075), (0, .0755)]
lathe(k, BRASS, (dx1 - .066, dy, .98), parent=hinge, rot=(rad(90), 0, 0)); lathe([(0, 0), (.031, 0), (.030, .010), (.026, .013), (0, .013)], BRASS, (dx1 - .066, dy, 1.13), parent=hinge, rot=(rad(90), 0, 0))
box(dx1 - .070, dx1 - .062, dy - .034, dy - .012, 1.108, 1.152, BRASS, .002, hinge)                                   # the bolt's turn
lathe([(0, 0), (.011, 0), (.010, .004), (.006, .005), (0, .004)], BRASS, (0, dy + .0005, 1.52), parent=hinge, rot=(rad(90), 0, 0))      # the spyhole
for z in (.25, 1.05, 1.82): tube([(dx0 + .001, dy - .007, z - .045), (dx0 + .001, dy - .007, z + .045)], .0065, BRASS)

# --- window with a closed blind
for a, b, c, d in ((WX0 - .08, WX0, WZ0 - .08, WZ1 + .08), (WX1, WX1 + .08, WZ0 - .08, WZ1 + .08), (WX0, WX1, WZ1, WZ1 + .08)): box(a, b, Y - .02, Y, c, d, PAINT, .005)
box(WX0 - .10, WX1 + .10, Y - .055, Y + .02, WZ0 - .03, WZ0, PAINT, .006); box(WX0 - .08, WX1 + .08, Y - .018, Y, WZ0 - .10, WZ0 - .03, PAINT, .004)
box(WX0, WX1, Y + .10, Y + .13, (WZ0 + WZ1) / 2 - .02, (WZ0 + WZ1) / 2 + .02, PAINT, .003)
z, i = WZ0 + .02, 0; random.seed(5)
while z < WZ1 - .05:
    t = rad(56 + random.uniform(-2.5, 2.5)); t = rad(34) if i in (13, 14) else t                                       # two slats bent open, at the height of an eye
    box(WX0 + .006, WX1 - .006, Y + .028, Y + .078, z - .0007, z + .0007, BLIND, 0, rot=(t, 0, rad(random.uniform(-.12, .12)))); z += .0385; i += 1
box(WX0 + .003, WX1 - .003, Y + .025, Y + .08, WZ1 - .045, WZ1 - .002, BLIND, .004); box(WX0 + .006, WX1 - .006, Y + .04, Y + .066, WZ0 + .002, WZ0 + .014, BLIND, .003)
for xx in (WX0 + .16, WX1 - .16): tube([(xx, Y + .053, WZ0 + .01), (xx, Y + .053, WZ1 - .03)], .0009, BLIND)
tube([(WX0 + .07, Y + .012, WZ1 - .04), (WX0 + .072, Y + .010, WZ0 + .45)], .0035, BLIND)

# --- what stands in the room
def shoe(x, y, a):
    pr = [(-.128, .030, .062), (-.095, .038, .066), (-.04, .038, .060), (.03, .043, .050), (.08, .046, .038), (.115, .038, .030), (.135, .018, .022)]
    v, f, n = [], [], 20
    for px, hw, h in pr:
        for i in range(n):
            q = 2 * math.pi * i / n; c, s = math.cos(q), math.sin(q); v.append((px, hw * math.copysign(abs(c) ** .8, c), .012 + max(0, h * (.5 + .5 * math.copysign(abs(s) ** .7, s)))))
    for kx in range(len(pr) - 1): f += [(kx * n + i, kx * n + (i + 1) % n, (kx + 1) * n + (i + 1) % n, (kx + 1) * n + i) for i in range(n)]
    f += [tuple(range(n))[::-1], tuple((len(pr) - 1) * n + i for i in range(n))]
    me = bpy.data.meshes.new("s"); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new("s", me); bpy.context.collection.objects.link(o); o.scale = (1.1, 1.15, 1.35); o.location = (x, y, 0); o.rotation_euler = (0, 0, a)
    finish(o, LEATHER); sb = o.modifiers.new("s", "SUBSURF"); sb.levels = sb.render_levels = 2
    o2 = lathe([(0, 0), (.044, 0), (.046, .004), (.045, .013), (0, .013)], GLASS, (x, y, 0)); o2.scale = (2.95, .98, 1); o2.rotation_euler = (0, 0, a)
    o3 = lathe([(.040, .0), (.043, .02), (.040, .05), (.034, .052), (.030, .02), (0, .01)], LEATHER, (x - .062 * math.cos(a), y - .062 * math.sin(a), .050)); o3.scale = (1.35, .84, 1); o3.rotation_euler = (0, 0, a)
shoe(.70, Y - .24, rad(-98)); shoe(.835, Y - .27, rad(-83))
for xx, z in ((-.80, 1.64), (-1.02, 1.64)): lathe([(0, 0), (.02, 0), (.02, .005), (.007, .01), (.006, .04), (.012, .05), (.010, .06), (0, .062)], BRASS, (xx, Y - .018, z), rot=(rad(90), 0, 0))
box(-1.14, -.68, Y - .018, Y, 1.60, 1.68, PAINT, .004)
def keys(x, z):                                                                                                          # a bunch of keys on the first hook
    import math as q
    ring = [(x + .013 * q.cos(a * q.pi / 4), Y - .062 + .004 * q.sin(a * q.pi / 4), z - .010 + .013 * q.sin(a * q.pi / 4)) for a in range(8)]; tube(ring, .0011, STEEL, cyclic=True)
    for d, a in ((-.006, 7), (.002, -4), (.008, -15)):
        o = lathe([(0, 0), (.0115, 0), (.0115, .0018), (0, .0018)], BRASS if d > 0 else STEEL, (x + d, Y - .060 + d * .4, z - .034), rot=(rad(90), 0, 0)); box(x + d - .0035, x + d + .0035, Y - .061 + d * .4, Y - .059 + d * .4, z - .078, z - .042, BRASS if d > 0 else STEEL, .0006, rot=(0, rad(a), 0))
keys(-.80, 1.655)
box(.575, .645, Y - .006, Y, 1.10, 1.215, PAINT, .003); box(.602, .618, Y - .015, Y - .004, 1.143, 1.172, PAINT, .003, rot=(rad(18), 0, 0))         # light switch
def chair(x, y, a):
    bpy.ops.object.empty_add(location=(0, 0, 0)); e = bpy.context.object; bpy.context.view_layer.update()
    for sx in (-.19, .19):
        tube([(sx, -.19, 0), (sx * .97, -.18, .44)], .016, WOODC, e); tube([(sx, .20, 0), (sx * .98, .19, .44), (sx * .95, .25, .92)], .016, WOODC, e); tube([(sx, -.18, .2), (sx, .19, .2)], .010, WOODC, e)
    box(-.215, .215, -.215, .215, .44, .468, WOODC, .010, e)
    for z, d in ((.62, .215), (.74, .23), (.87, .245)): box(-.19, .19, d - .008, d + .010, z, z + .055, WOODC, .006, e)
    tube([(-.19, -.19, .16), (.19, -.19, .16)], .010, WOODC, e); e.location = (x, y, 0); e.rotation_euler = (0, 0, a)
chair(-1.36, 2.35, rad(66))
# the table at the visitor's side, a mug, and the phone
TZ = .74; box(-.62, .62, .05, .80, TZ - .028, TZ, TABLE, .006); [box(a, a + .045, .70, .745, 0, TZ - .03, TABLE, .004) for a in (-.57, .525)]; box(-.53, .53, .715, .733, TZ - .10, TZ - .028, TABLE, .003)
lathe([(0, .004), (.030, 0), (.037, .004), (.0395, .02), (.041, .09), (.0405, .0925), (.0385, .090), (.037, .02), (.03, .010), (0, .009)], MUG, (.20, .625, TZ)); lathe([(0, .066), (.0383, .066)], TEA, (.20, .625, TZ))
tube([(.238, .637, TZ + .074), (.268, .647, TZ + .070), (.272, .648, TZ + .040), (.240, .638, TZ + .024)], .0052, MUG)
bpy.ops.object.empty_add(location=(-.02, .575, TZ)); ph = bpy.context.object; bpy.context.view_layer.update()
box(-.02 - .038, -.02 + .038, .575 - .079, .575 + .079, TZ + .0005, TZ + .0085, GLASS, .0035, ph)
bpy.ops.mesh.primitive_plane_add(size=1, location=(-.02, .575, TZ + .0092)); scr = bpy.context.object; scr.scale = (.069, .149, 1); scr.parent = ph; scr.matrix_parent_inverse = ph.matrix_world.inverted()
em = bpy.data.materials.new("screen"); em.use_nodes = True; nn = em.node_tree.nodes; nn.clear(); e = nn.new("ShaderNodeEmission"); o_ = nn.new("ShaderNodeOutputMaterial"); em.node_tree.links.new(e.outputs[0], o_.inputs[0]); scr.data.materials.append(em); ph.rotation_euler = (0, 0, rad(-9))

# --- outside: a step, a bare ground, a sky without weather
box(-1.1, 1.1, Y + T, Y + T + 1.0, -.16, -.02, OUT_G, .01); box(-30, 30, Y + T, 60, -.30, -.17, OUT_G)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; bg = next(x for x in w.node_tree.nodes if x.type == "BACKGROUND"); bg.inputs[0].default_value = (1, 1, 1, 1)
bpy.ops.object.light_add(type="AREA", location=(1.47, Y + T + .06, 1.47), rotation=(rad(90), 0, 0)); pw = bpy.context.object; pw.data.shape = "RECTANGLE"; pw.data.size = WX1 - WX0; pw.data.size_y = WZ1 - WZ0; pw.data.cycles.is_portal = True
bpy.ops.object.light_add(type="AREA", location=(0, Y + T + .06, DH / 2), rotation=(rad(90), 0, 0)); pd = bpy.context.object; pd.data.shape = "RECTANGLE"; pd.data.size = DW; pd.data.size_y = DH; pd.data.cycles.is_portal = True
bpy.ops.object.light_add(type="SUN"); sun = bpy.context.object; sun.data.angle = rad(.9)
bpy.ops.object.light_add(type="SPOT", location=(3.1, Y + 6.5, 5.2)); lamp = bpy.context.object; lamp.data.shadow_soft_size = .16; lamp.data.spot_size = rad(150); lamp.data.spot_blend = .6
lamp.rotation_euler = (mathutils.Vector((.4, Y, .4)) - lamp.location).to_track_quat("-Z", "Y").to_euler()

cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); bpy.context.collection.objects.link(co); sc.camera = co
co.location = (.0, -.80, 1.40); cam.sensor_fit = "VERTICAL"; cam.sensor_height = 24; cam.lens = 32; cam.clip_start = .02
co.rotation_euler = (mathutils.Vector((0, Y, .90)) - co.location).to_track_quat("-Z", "Y").to_euler()

ANG = [0, 6, 15, 28, 44, 62, 80, 96]
def light(kind, alt=0):
    bg.inputs[1].default_value = 1 if kind == "sky" else 0; sun.data.energy = 4 if kind == "sun" else 0; lamp.data.energy = 900 if kind == "lamp" else 0; e.inputs[1].default_value = 9 if kind == "phone" else 0
    if kind == "sun": az = rad(-34 + alt * .35); a = rad(alt); d = mathutils.Vector((math.sin(-az) * math.cos(a), math.cos(az) * math.cos(a), math.sin(a))); sun.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
LAYERS = {"phone": ("phone", 0, 0), **{f"sun{a:02d}": ("sun", a, 0) for a in (4, 10, 18, 28, 40, 55)}, **{f"sky{i}": ("sky", 0, i) for i in range(8)}, **{f"lamp{i}": ("lamp", 0, i) for i in range(8)}, **{f"{k}{i}h": (k, 0, i + .5) for k in ("sky", "lamp") for i in range(7)},   # h: half way to the next angle
          "sunopen": ("sun", 28, 7), "phoneopen": ("phone", 0, 7)}
for name in WANT:
    kind, alt, ang = LAYERS[name]; light(kind, alt); hinge.rotation_euler = (0, 0, -rad((ANG[int(ang)] + ANG[math.ceil(ang)]) / 2)); bpy.context.view_layer.update()
    pd.data.cycles.is_portal = pw.data.cycles.is_portal = kind == "sky"; pd.hide_render = pw.hide_render = kind != "sky"
    sc.render.filepath = os.path.join(OUT, name + ".exr"); bpy.ops.render.render(write_still=True)
def corner(x, z):
    from bpy_extras.object_utils import world_to_camera_view as f
    p = f(sc, co, mathutils.Vector((x, Y, z))); return round(p.x, 4), round(1 - p.y, 4)
print("DOOR", corner(-DW / 2, DH), corner(DW / 2, 0))
