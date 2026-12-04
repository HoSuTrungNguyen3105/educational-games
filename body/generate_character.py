# generate_character.py - EduPlay boy: GLB shape (Hunyuan3D) -> Blender: lam phang mat, to mau,
# gan xuong + chuyen dong (idle/vay tay/nhay), render 4 goc + GIF, xuat .blend/.glb
# Chay:  MODE=test|full ./blender/blender -b --factory-startup -noaudio --python generate_character.py
import bpy, math, os
from mathutils import Vector

MODE = os.environ.get("MODE", "full")
HERE = os.path.dirname(os.path.abspath(__file__))
SRC_GLB = os.path.join(HERE, "input", "boy-shape.glb")
REF_PNG = os.path.join(HERE, "output", "boy-reference-bleed.png")
OUT = os.path.join(HERE, "output")
IMG_W, IMG_H = 1536, 2100
CHAR_L, CHAR_T, CHAR_R, CHAR_B = 425, 233, 1111, 2096

# ---------- Import + dua chan ve z=0 ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC_GLB)
mesh = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
me = mesh.data
verts = me.vertices
minz = min(v.co.z for v in verts); maxz = max(v.co.z for v in verts)
minx = min(v.co.x for v in verts); maxx = max(v.co.x for v in verts)
miny = min(v.co.y for v in verts); maxy = max(v.co.y for v in verts)
cx, cy = (minx + maxx) / 2, (miny + maxy) / 2
for v in verts:
    v.co.x -= cx; v.co.y -= cy; v.co.z -= minz
H = maxz - minz
minx -= cx; maxx -= cx; miny -= cy; maxy -= cy
print(f"Mesh goc: H={H:.3f}")

# ---------- Giam luoi 50% (mesh lam viec chinh) ----------
bpy.context.view_layer.objects.active = mesh
mod = mesh.modifiers.new("dec", "DECIMATE"); mod.ratio = 0.5
bpy.ops.object.modifier_apply(modifier="dec")
verts = me.vertices
print("Sau decimate:", len(me.polygons), "polys")
base_pos = [Vector(v.co) for v in verts]  # vi tri truoc lam muot - dung cho UV chieu

# ---------- LAM MUOT MAT: Laplacian smoothing khu vuc mat (tan khoi loi mat/ma/mui, giu duong vien dau) ----------
head = [v.co for v in verts if v.co.z > 1.05]
hcy = sum(c.y for c in head) / len(head)
def smooth01(t):
    t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)
weights = {}
for v in verts:
    p = v.co
    if not (1.03 < p.z < 1.50 and abs(p.x) < 0.34 and p.y < hcy + 0.02):
        continue
    wz = smooth01((p.z - 1.03) / 0.10) * (1 - smooth01((p.z - 1.44) / 0.06))
    wx = 1 - smooth01((abs(p.x) - 0.24) / 0.10)
    wy = 1 - smooth01((p.y - (hcy - 0.10)) / 0.12)
    w = wz * wx * wy
    if w > 0.001:
        weights[v.index] = w
from collections import defaultdict
adj = defaultdict(list)
for e in me.edges:
    a, b = e.vertices
    adj[a].append(b); adj[b].append(a)
pos = [Vector(v.co) for v in verts]
for it in range(120):
    newpos = {}
    for idx, w in weights.items():
        ns = adj[idx]
        if not ns: continue
        avg = Vector((0, 0, 0))
        for n in ns: avg += pos[n]
        avg /= len(ns)
        newpos[idx] = pos[idx].lerp(avg, 0.5 * w)
    for idx, np_ in newpos.items():
        pos[idx] = np_
for idx in weights:
    verts[idx].co = pos[idx]
print("Da lam muot mat:", len(weights), "dinh, 120 vong Laplacian")
me.update()
bpy.context.view_layer.objects.active = mesh
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- UV chieu phang mat truoc ----------
uv_layer = me.uv_layers.new(name="ProjUV")
ANCH = [(0.00, 0.00), (0.50, 0.575), (0.543, 0.629), (0.596, 0.696),
        (0.70, 0.745), (0.805, 0.790), (0.90, 0.905), (1.00, 1.00)]
def remap(f):
    for i in range(len(ANCH) - 1):
        a, b = ANCH[i], ANCH[i + 1]
        if a[0] <= f <= b[0]:
            t = 0.0 if b[0] == a[0] else (f - a[0]) / (b[0] - a[0])
            return a[1] + t * (b[1] - a[1])
    return f
for loop in me.loops:
    co = base_pos[loop.vertex_index]
    fx = (co.x - minx) / (maxx - minx)
    fz = remap(max(0.0, min(1.0, co.z / H)))
    u = (CHAR_L + fx * (CHAR_R - CHAR_L)) / IMG_W
    row_top = CHAR_B - fz * (CHAR_B - CHAR_T)
    uv_layer.data[loop.index].uv = (u, 1.0 - row_top / IMG_H)

# ---------- Vat lieu ----------
def flat_mat(name, rgb, rough=0.8):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*(c ** 2.2 for c in rgb), 1)
    b.inputs["Roughness"].default_value = rough
    return m
skin  = flat_mat("Skin",  (1.0, 0.851, 0.702))
hair  = flat_mat("Hair",  (0.42, 0.259, 0.157))
shirt = flat_mat("Shirt", (0.957, 0.965, 0.98))
pants = flat_mat("Pants", (0.239, 0.388, 0.659))
shoes = flat_mat("Shoes", (1.0, 1.0, 1.0))
proj = bpy.data.materials.new("Projection")
proj.use_nodes = True
nt = proj.node_tree
bsdf = nt.nodes["Principled BSDF"]; bsdf.inputs["Roughness"].default_value = 0.8
tex = nt.nodes.new("ShaderNodeTexImage"); tex.image = bpy.data.images.load(REF_PNG)
uvn = nt.nodes.new("ShaderNodeUVMap"); uvn.uv_map = "ProjUV"
nt.links.new(uvn.outputs["UV"], tex.inputs["Vector"])
nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
for m in (skin, hair, shirt, pants, shoes, proj):
    me.materials.append(m)
I_SKIN, I_HAIR, I_SHIRT, I_PANTS, I_SHOES, I_PROJ = range(6)

Z_NECK, Z_SHIRT_END, Z_PANTS_END, Z_HAIR = 1.05, 0.52, 0.18, 1.45
# Nap pixel anh tham chieu de chan cac vet den lem (sampling guard)
import numpy as _np
_img = tex.image
_iw, _ih = _img.size
_px = _np.array(_img.pixels[:], dtype=_np.float32).reshape(_ih, _iw, 4)
def sample_lum(x, z):
    fx = (x - minx) / (maxx - minx)
    fz = remap(max(0.0, min(1.0, z / H)))
    col = int(CHAR_L + fx * (CHAR_R - CHAR_L))
    row_top = int(CHAR_B - fz * (CHAR_B - CHAR_T))
    col = max(0, min(_iw - 1, col)); row_top = max(0, min(_ih - 1, row_top))
    r, g, b = _px[_ih - 1 - row_top, col, :3]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
for poly in me.polygons:
    c = poly.center; n = poly.normal
    is_arm = abs(c.x) > 0.14 and Z_SHIRT_END < c.z <= Z_NECK
    is_head_side = c.z > Z_NECK and abs(c.x) > 0.24
    is_fringe = n.y < -0.3 and ((1.50 < c.z < 1.80 and abs(c.x) >= 0.19)
                                or (1.62 < c.z < 1.80 and abs(c.x) < 0.035))
    if is_fringe:
        poly.material_index = I_HAIR; continue
    use_proj = c.z > 1.16 and n.y < -0.45 and not is_arm and not is_head_side
    if use_proj and c.z < 1.45:
        in_mouth = abs(c.x) < 0.10 and 1.13 < c.z < 1.25 and c.y > -0.17
        if not in_mouth and sample_lum(c.x, c.z) < 0.22:
            use_proj = False  # vet den lem tu net vien/mieng -> de da phang
    if use_proj:
        poly.material_index = I_PROJ; continue
    if c.z > Z_NECK:
        hair_back = c.y > 0.05 and c.z > 1.28
        poly.material_index = I_HAIR if (c.z > Z_HAIR or hair_back) else I_SKIN
    elif c.z > Z_SHIRT_END:
        poly.material_index = (I_SHIRT if c.z > 0.86 else I_SKIN) if abs(c.x) > 0.17 else I_SHIRT
    elif c.z > Z_PANTS_END:
        poly.material_index = I_PANTS
    else:
        poly.material_index = I_SHOES

# ---------- Nen + sang ----------
world = bpy.data.worlds.new("W"); bpy.context.scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.87, 0.89, 0.91, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.7
import bmesh
gnd = bpy.data.meshes.new("ground")
go = bpy.data.objects.new("ground", gnd)
bpy.context.scene.collection.objects.link(go)
bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, radius=3.0, segments=32)
bm.to_mesh(gnd); bm.free()
go.data.materials.append(flat_mat("Ground", (0.78, 0.80, 0.83), 1.0))
def add_sun(name, energy, rot):
    d = bpy.data.lights.new(name, "SUN"); d.energy = energy
    o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = rot
add_sun("key", 3.0, (math.radians(50), 0, math.radians(30)))
add_sun("fill", 1.1, (math.radians(65), 0, math.radians(-115)))
add_sun("rim", 1.6, (math.radians(40), 0, math.radians(160)))

# ---------- Rig xuong ----------
arm_data = bpy.data.armatures.new("BoyRig")
arm_obj = bpy.data.objects.new("BoyRig", arm_data)
bpy.context.scene.collection.objects.link(arm_obj)
bpy.context.view_layer.objects.active = arm_obj
arm_obj.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
eb = arm_data.edit_bones
root = eb.new("root");  root.head = (0, 0, 0.50);  root.tail = (0, 0, 0.95)
headb = eb.new("head"); headb.head = (0, 0, 1.02); headb.tail = (0, 0, 1.55); headb.parent = root
armL = eb.new("arm.L"); armL.head = (0.19, 0, 0.97); armL.tail = (0.27, 0, 0.60); armL.parent = root
armR = eb.new("arm.R"); armR.head = (-0.19, 0, 0.97); armR.tail = (-0.27, 0, 0.60); armR.parent = root
bpy.ops.object.mode_set(mode='OBJECT')
# Gan trong so thu cong theo vung (deterministic, khong phu thuoc bone-heat)
groups = {name: mesh.vertex_groups.new(name=name) for name in ("root", "head", "arm.L", "arm.R")}
for v in me.vertices:
    p = v.co
    wh = smooth01((p.z - 1.02) / 0.18) if p.z > 1.02 else 0.0
    wa = 0.0; side = None
    if p.z < 1.06:
        zwin = smooth01((p.z - 0.50) / 0.10) * (1 - smooth01((p.z - 0.97) / 0.06))
        if p.x > 0.13:
            wa = smooth01((p.x - 0.13) / 0.07) * zwin; side = "arm.L"
        elif p.x < -0.13:
            wa = smooth01((-p.x - 0.13) / 0.07) * zwin; side = "arm.R"
    wr = max(0.0, 1.0 - wh - wa)
    if wr > 0.001: groups["root"].add([v.index], wr, 'REPLACE')
    if wh > 0.001: groups["head"].add([v.index], wh, 'REPLACE')
    if wa > 0.001 and side: groups[side].add([v.index], wa, 'REPLACE')
amod = mesh.modifiers.new("Armature", "ARMATURE")
amod.object = arm_obj
mesh.parent = arm_obj
print("Rig xong (trong so thu cong), vertex groups:", len(mesh.vertex_groups))

# ---------- Chuyen dong: idle (1-48) + vay tay (49-76) + nhay (77-96) ----------
scene = bpy.context.scene
scene.render.fps = 24
for _b in arm_obj.pose.bones:
    _b.rotation_mode = 'XYZ'  # mac dinh Blender 4.x la QUATERNION -> key euler bi bo qua
pb = {b.name: arm_obj.pose.bones[b.name] for b in arm_data.bones}
def key(bone, frame, loc=None, rot=None):
    p = pb[bone]
    if loc is not None:
        p.location = loc; p.keyframe_insert("location", frame=frame)
    if rot is not None:
        p.rotation_euler = rot; p.keyframe_insert("rotation_euler", frame=frame)
Z3 = (0, 0, 0)
for f in (1, 97):
    key("root", f, loc=Z3, rot=Z3); key("head", f, rot=Z3); key("arm.L", f, rot=Z3); key("arm.R", f, rot=Z3)
# idle: than nhip len xuong nhe, dau lac nhe
key("root", 24, loc=(0, 0.012, 0)); key("root", 48, loc=Z3); key("root", 72, loc=(0, 0.012, 0))
key("head", 24, rot=(0, 0, 0.05)); key("head", 48, rot=(0, 0, -0.05)); key("head", 72, rot=(0, 0, 0.03))
# vay tay: arm.L gio len (xoay quanh truc X am -> se kiem tra bang anh test)
key("arm.L", 49, rot=Z3); key("arm.R", 49, rot=Z3); key("arm.R", 80, rot=Z3)
key("arm.L", 53, rot=(-0.35, 0, -2.2))
key("arm.L", 58, rot=(-0.35, 0, -1.95))
key("arm.L", 63, rot=(-0.35, 0, -2.45))
key("arm.L", 68, rot=(-0.35, 0, -2.0))
key("arm.L", 72, rot=(-0.35, 0, -2.2))
key("arm.L", 76, rot=Z3)
# nhay: ngoi xuong lay da roi bat len, hai tay dang nhe, dau ngua nhe
key("root", 80, loc=(0, -0.035, 0))
key("root", 88, loc=(0, 0.13, 0))
key("root", 96, loc=Z3)
key("arm.L", 88, rot=(-0.3, 0, -1.6)); key("arm.R", 88, rot=(-0.3, 0, 1.6))
key("arm.L", 96, rot=Z3); key("arm.R", 96, rot=Z3)
key("head", 88, rot=(-0.10, 0, 0)); key("head", 96, rot=Z3)
act = arm_obj.animation_data.action
act.name = "Idle_Wave_Jump"
scene.frame_start, scene.frame_end = 1, 96

# ---------- Camera ----------
def look_at(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
cams = {}
def make_cam(name, loc, ortho=True, target=(0, 0, 1.0)):
    cd = bpy.data.cameras.new(name)
    cam = bpy.data.objects.new(name, cd)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = loc
    if ortho:
        cd.type = "ORTHO"; cd.ortho_scale = 2.35
    else:
        cd.lens = 50
    look_at(cam, target)
    cams[name] = cam
    return cam
make_cam("front", (0, -4, 1.0))
make_cam("side", (4, 0, 1.0))
make_cam("back", (0, 4, 1.0))
make_cam("q", (2.4, -2.4, 1.8), ortho=False)
scene.render.engine = "CYCLES"

if MODE == "test":
    scene.camera = cams["front"]
    scene.cycles.samples = 16
    scene.render.resolution_x, scene.render.resolution_y = 384, 480
    for f in (1, 60, 88):
        scene.frame_set(f)
        scene.render.filepath = os.path.join(OUT, f"anim-test-{f}.png")
        bpy.ops.render.render(write_still=True)
        print("TEST SHOT", f)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "anim-test.blend"))
    print("TEST DONE")
else:
    scene.cycles.samples = 64
    scene.frame_set(1)
    for name, cam, res in (("boy-character-front", "front", (768, 1024)),
                           ("boy-character-side", "side", (768, 1024)),
                           ("boy-character-back", "back", (768, 1024)),
                           ("boy-character-3quarter", "q", (1024, 1024))):
        scene.camera = cams[cam]
        scene.render.resolution_x, scene.render.resolution_y = res
        scene.render.filepath = os.path.join(OUT, name + ".png")
        bpy.ops.render.render(write_still=True)
        print("SHOT", name)
    # GIF preview chuyen dong (camera truoc, 16 khung)
    scene.camera = cams["front"]
    scene.cycles.samples = 24
    scene.render.resolution_x, scene.render.resolution_y = 400, 500
    frames = []
    for f in range(1, 97, 6):
        scene.frame_set(f)
        p = os.path.join(OUT, f"gif-{f:03d}.png")
        scene.render.filepath = p
        bpy.ops.render.render(write_still=True)
        frames.append(p)
    print("GIF FRAMES DONE", len(frames))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "boy-character.blend"))
    for o in bpy.context.scene.objects:
        o.select_set(o in (mesh, arm_obj))
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "boy-character.glb"),
                              export_format="GLB", use_selection=True, export_animations=True)
    print("ALL DONE")
