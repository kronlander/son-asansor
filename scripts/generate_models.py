"""
Procedural Blender 5.x asset generator for 'Güneş Sitesi: Gece Yarısı'.
Generates 24 detailed stylized indie-horror .glb models into public/models/.
Run: blender --background --python scripts/generate_models.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.6, metallic=0.0, emission=None, emission_strength=0.0, alpha=1.0, noise_bump=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
        if emission is not None and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        if noise_bump > 0.0:
            tex_noise = nodes.new(type="ShaderNodeTexNoise")
            tex_noise.inputs["Scale"].default_value = 28.0
            tex_noise.inputs["Detail"].default_value = 6.0
            bump = nodes.new(type="ShaderNodeBump")
            bump.inputs["Strength"].default_value = noise_bump
            links.new(tex_noise.outputs["Fac"], bump.inputs["Height"])
            links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    if alpha < 1.0 and hasattr(mat, "blend_method"):
        mat.blend_method = "BLEND"
    return mat


def assign_mat(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def smooth_obj(obj):
    for poly in obj.data.polygons:
        poly.use_smooth = True


def add_bevel(obj, width=0.008, segments=2):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"


def add_displacement(obj, strength=0.008, noise_scale=0.35):
    sub = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    sub.levels = 2
    sub.render_levels = 2
    tex = bpy.data.textures.new(name=f"Noise_{obj.name}", type="CLOUDS")
    tex.noise_scale = noise_scale
    tex.noise_depth = 3
    disp = obj.modifiers.new(name="Displace", type="DISPLACE")
    disp.texture = tex
    disp.strength = strength
    disp.mid_level = 0.5


def export_glb(objs, filename):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
    )
    print(f"[EXPORTED] {path}")


def create_box(name, size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.005):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        add_bevel(obj, bevel, 2)
    if mat:
        assign_mat(obj, mat)
    return obj


def create_cyl(name, radius, depth, loc=(0, 0, 0), rot=(0, 0, 0), verts=18, mat=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    smooth_obj(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def create_sphere(name, radius, loc=(0, 0, 0), scale=(1, 1, 1), segs=18, rings=12, mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=rings, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    smooth_obj(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


def create_cone_taper(name, r1, r2, depth, loc=(0, 0, 0), rot=(0, 0, 0), verts=18, mat=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    smooth_obj(obj)
    if mat:
        assign_mat(obj, mat)
    return obj


# 1. Turkish Tea Cup
def build_tea_cup():
    clear_scene()
    glass_mat = make_mat("TeaGlass", (0.85, 0.93, 0.96), roughness=0.08, metallic=0.05, alpha=0.55)
    tea_mat = make_mat("TeaLiquid", (0.45, 0.08, 0.02), roughness=0.1, metallic=0.0)
    saucer_mat = make_mat("SaucerPorcelain", (0.92, 0.92, 0.90), roughness=0.22)
    metal_mat = make_mat("SpoonMetal", (0.82, 0.84, 0.86), roughness=0.2, metallic=0.95)

    saucer = create_cyl("Saucer", 0.068, 0.008, loc=(0, 0, 0.004), verts=24, mat=saucer_mat)
    add_bevel(saucer, 0.003, 2)

    bm = bmesh.new()
    profile = [
        (0.022, 0.008), (0.028, 0.025), (0.020, 0.052), (0.027, 0.082),
        (0.030, 0.095), (0.028, 0.095), (0.025, 0.080), (0.018, 0.052),
        (0.025, 0.025), (0.000, 0.014),
    ]
    rings = []
    segs = 22
    for r, z in profile:
        if r == 0:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / segs), r * math.sin(2 * math.pi * i / segs), z)) for i in range(segs)])
    for idx in range(len(rings) - 1):
        r1, r2 = rings[idx], rings[idx + 1]
        if len(r2) == 1:
            for i in range(segs):
                bm.faces.new((r1[i], r1[(i + 1) % segs], r2[0]))
        else:
            for i in range(segs):
                ni = (i + 1) % segs
                bm.faces.new((r1[i], r1[ni], r2[ni], r2[i]))

    mesh = bpy.data.meshes.new("TeaGlassMesh")
    bm.to_mesh(mesh)
    bm.free()
    glass = bpy.data.objects.new("TeaGlass", mesh)
    bpy.context.collection.objects.link(glass)
    smooth_obj(glass)
    assign_mat(glass, glass_mat)

    tea = create_cyl("TeaLiquid", 0.023, 0.058, loc=(0, 0, 0.046), verts=18, mat=tea_mat)
    spoon = create_box("SpoonHandle", (0.006, 0.085, 0.002), loc=(0.042, 0.015, 0.011), rot=(0, 0, 0.5), mat=metal_mat, bevel=0.001)
    export_glb([saucer, glass, tea, spoon], "tea_cup.glb")


# 2. Smartphone
def build_smartphone():
    clear_scene()
    body_mat = make_mat("PhoneBody", (0.07, 0.07, 0.09), roughness=0.25, metallic=0.8)
    screen_mat = make_mat("PhoneScreen", (0.12, 0.22, 0.20), roughness=0.1, emission=(0.18, 0.45, 0.36), emission_strength=1.5)
    cam_mat = make_mat("PhoneCam", (0.02, 0.02, 0.03), roughness=0.15, metallic=0.9)

    body = create_box("PhoneBody", (0.074, 0.152, 0.008), loc=(0, 0, 0), mat=body_mat, bevel=0.003)
    screen = create_box("PhoneScreen", (0.068, 0.144, 0.0015), loc=(0, 0, 0.004), mat=screen_mat, bevel=0.0005)
    cam_bump = create_box("CameraBump", (0.022, 0.024, 0.003), loc=(-0.020, 0.054, -0.005), mat=cam_mat, bevel=0.001)
    export_glb([body, screen, cam_bump], "smartphone.glb")


# 3. Coffee Table (with magazine & coaster)
def build_coffee_table():
    clear_scene()
    wood_mat = make_mat("DarkWalnut", (0.16, 0.09, 0.05), roughness=0.48)
    metal_mat = make_mat("TableLegs", (0.08, 0.08, 0.09), roughness=0.35, metallic=0.85)
    mag_mat = make_mat("Magazine", (0.72, 0.68, 0.60), roughness=0.7)
    coaster_mat = make_mat("Coaster", (0.35, 0.22, 0.12), roughness=0.8)

    top = create_box("TableTop", (1.10, 0.65, 0.045), loc=(0, 0, 0.42), mat=wood_mat, bevel=0.01)
    shelf = create_box("LowerShelf", (0.94, 0.50, 0.025), loc=(0, 0, 0.16), mat=wood_mat, bevel=0.006)
    mag = create_box("Magazine", (0.22, 0.30, 0.012), loc=(0.24, 0.06, 0.45), rot=(0, 0, 0.22), mat=mag_mat, bevel=0.002)
    coaster = create_cyl("Coaster", 0.055, 0.005, loc=(-0.22, 0.02, 0.445), mat=coaster_mat)
    objs = [top, shelf, mag, coaster]
    for sx in (-0.48, 0.48):
        for sy in (-0.26, 0.26):
            objs.append(create_box(f"Leg_{sx}_{sy}", (0.04, 0.04, 0.40), loc=(sx, sy, 0.20), mat=metal_mat, bevel=0.004))
    export_glb(objs, "coffee_table.glb")


# 4. Sofa (with throw pillows & wooden trim)
def build_sofa():
    clear_scene()
    fabric_mat = make_mat("SofaFabric", (0.18, 0.21, 0.25), roughness=0.88)
    pillow_mat = make_mat("ThrowPillow", (0.45, 0.18, 0.16), roughness=0.85)
    wood_mat = make_mat("SofaFeet", (0.12, 0.07, 0.04), roughness=0.55)

    base = create_box("SofaBase", (2.05, 0.88, 0.22), loc=(0, 0, 0.19), mat=fabric_mat, bevel=0.02)
    trim = create_box("SofaTrim", (2.07, 0.90, 0.04), loc=(0, 0, 0.09), mat=wood_mat, bevel=0.005)
    back = create_box("SofaBack", (2.05, 0.22, 0.56), loc=(0, -0.33, 0.54), mat=fabric_mat, bevel=0.02)
    arm_l = create_box("ArmL", (0.18, 0.88, 0.42), loc=(-0.94, 0, 0.41), mat=fabric_mat, bevel=0.02)
    arm_r = create_box("ArmR", (0.18, 0.88, 0.42), loc=(0.94, 0, 0.41), mat=fabric_mat, bevel=0.02)
    cush1 = create_box("Cushion1", (0.84, 0.68, 0.14), loc=(-0.43, 0.06, 0.36), mat=fabric_mat, bevel=0.03)
    cush2 = create_box("Cushion2", (0.84, 0.68, 0.14), loc=(0.43, 0.06, 0.36), mat=fabric_mat, bevel=0.03)
    add_displacement(cush1, 0.012, 0.28)
    add_displacement(cush2, 0.012, 0.28)
    tp1 = create_box("ThrowPillow1", (0.34, 0.14, 0.34), loc=(-0.68, -0.15, 0.56), rot=(0.25, 0, 0.3), mat=pillow_mat, bevel=0.04)
    tp2 = create_box("ThrowPillow2", (0.34, 0.14, 0.34), loc=(0.68, -0.15, 0.56), rot=(0.25, 0, -0.25), mat=pillow_mat, bevel=0.04)
    add_displacement(tp1, 0.010, 0.22)
    add_displacement(tp2, 0.010, 0.22)
    objs = [base, trim, back, arm_l, arm_r, cush1, cush2, tp1, tp2]
    for sx in (-0.92, 0.92):
        for sy in (-0.36, 0.36):
            objs.append(create_cyl(f"Foot_{sx}_{sy}", 0.025, 0.08, loc=(sx, sy, 0.04), mat=wood_mat))
    export_glb(objs, "sofa.glb")


# 5. TV Unit (with receiver box & glowing standby LED)
def build_tv_unit():
    clear_scene()
    wood_mat = make_mat("TVStandWood", (0.13, 0.08, 0.05), roughness=0.5)
    tv_frame = make_mat("TVFrame", (0.04, 0.04, 0.05), roughness=0.3, metallic=0.6)
    screen_mat = make_mat("TVScreen", (0.03, 0.04, 0.06), roughness=0.12)
    led_mat = make_mat("StandbyLED", (0.9, 0.1, 0.1), emission=(1.0, 0.1, 0.1), emission_strength=3.5)
    handle_mat = make_mat("DrawerHandle", (0.65, 0.65, 0.68), roughness=0.3, metallic=0.9)

    stand = create_box("TVStand", (1.50, 0.42, 0.44), loc=(0, 0, 0.22), mat=wood_mat, bevel=0.01)
    h1 = create_box("HandleL", (0.14, 0.02, 0.015), loc=(-0.42, 0.22, 0.28), mat=handle_mat, bevel=0.002)
    h2 = create_box("HandleR", (0.14, 0.02, 0.015), loc=(0.42, 0.22, 0.28), mat=handle_mat, bevel=0.002)
    box = create_box("ReceiverBox", (0.28, 0.18, 0.045), loc=(0.42, 0.05, 0.465), mat=tv_frame, bevel=0.004)
    led = create_box("ReceiverLED", (0.012, 0.008, 0.012), loc=(0.50, 0.145, 0.465), mat=led_mat, bevel=0.001)
    tv_stand_neck = create_box("TVNeck", (0.12, 0.06, 0.14), loc=(0, -0.05, 0.51), mat=tv_frame, bevel=0.004)
    tv_base = create_box("TVBase", (0.42, 0.20, 0.02), loc=(0, -0.02, 0.45), mat=tv_frame, bevel=0.004)
    tv_body = create_box("TVBody", (1.24, 0.045, 0.72), loc=(0, -0.06, 0.90), mat=tv_frame, bevel=0.006)
    tv_screen = create_box("TVScreen", (1.18, 0.01, 0.66), loc=(0, -0.035, 0.90), mat=screen_mat, bevel=0.001)
    export_glb([stand, h1, h2, box, led, tv_stand_neck, tv_base, tv_body, tv_screen], "tv_unit.glb")


# 6. Apartment Front Door with Peephole
def build_apartment_door():
    clear_scene()
    door_mat = make_mat("DoorWood", (0.24, 0.13, 0.07), roughness=0.55)
    brass_mat = make_mat("BrassHardware", (0.76, 0.60, 0.24), roughness=0.25, metallic=0.92)
    peep_glass = make_mat("PeepholeGlass", (0.12, 0.18, 0.24), roughness=0.05, metallic=0.4)

    panel = create_box("DoorPanel", (0.94, 0.06, 2.08), loc=(0, 0, 1.04), mat=door_mat, bevel=0.008)
    trim_top = create_box("TrimTop", (0.70, 0.07, 0.68), loc=(0, 0, 1.52), mat=door_mat, bevel=0.005)
    trim_bot = create_box("TrimBot", (0.70, 0.07, 0.76), loc=(0, 0, 0.56), mat=door_mat, bevel=0.005)
    handle_plate = create_box("HandlePlate", (0.05, 0.075, 0.22), loc=(0.38, 0, 1.02), mat=brass_mat, bevel=0.004)
    handle_lever = create_box("HandleLever", (0.13, 0.025, 0.025), loc=(0.33, 0.055, 1.05), mat=brass_mat, bevel=0.005)
    handle_lever_b = create_box("HandleLeverBack", (0.13, 0.025, 0.025), loc=(0.33, -0.055, 1.05), mat=brass_mat, bevel=0.005)
    peep_ring = create_cyl("PeepholeRing", 0.018, 0.072, loc=(0, 0, 1.56), rot=(math.pi / 2, 0, 0), verts=16, mat=brass_mat)
    peep_lens = create_cyl("PeepholeLens", 0.011, 0.076, loc=(0, 0, 1.56), rot=(math.pi / 2, 0, 0), verts=16, mat=peep_glass)
    export_glb([panel, trim_top, trim_bot, handle_plate, handle_lever, handle_lever_b, peep_ring, peep_lens], "apartment_door.glb")


# 7. Red Crowbar
def build_crowbar():
    clear_scene()
    red_mat = make_mat("CrowbarRed", (0.72, 0.08, 0.06), roughness=0.38, metallic=0.65)
    tip_mat = make_mat("CrowbarSteel", (0.55, 0.58, 0.62), roughness=0.28, metallic=0.92)
    shaft = create_box("Shaft", (0.022, 0.56, 0.016), loc=(0, 0, 0), mat=red_mat, bevel=0.004)
    hook1 = create_box("HookBend", (0.022, 0.09, 0.016), loc=(0, 0.30, 0.03), rot=(0.68, 0, 0), mat=tip_mat, bevel=0.003)
    hook2 = create_box("HookTip", (0.024, 0.07, 0.012), loc=(0, 0.32, 0.075), rot=(1.35, 0, 0), mat=tip_mat, bevel=0.002)
    flat_tip = create_box("FlatTip", (0.026, 0.09, 0.012), loc=(0, -0.30, -0.018), rot=(-0.42, 0, 0), mat=tip_mat, bevel=0.002)
    export_glb([shaft, hook1, hook2, flat_tip], "crowbar.glb")


# 8. Kitchen Knife
def build_kitchen_knife():
    clear_scene()
    handle_mat = make_mat("KnifeHandle", (0.10, 0.06, 0.04), roughness=0.5)
    blade_mat = make_mat("KnifeBlade", (0.85, 0.88, 0.90), roughness=0.12, metallic=0.96)
    rivet_mat = make_mat("KnifeRivet", (0.75, 0.75, 0.78), roughness=0.2, metallic=0.9)
    handle = create_box("Handle", (0.022, 0.125, 0.032), loc=(0, -0.07, 0), mat=handle_mat, bevel=0.005)
    blade = create_box("Blade", (0.004, 0.21, 0.044), loc=(0, 0.098, 0.004), mat=blade_mat, bevel=0.0015)
    r1 = create_cyl("Rivet1", 0.004, 0.024, loc=(0, -0.04, 0), rot=(0, math.pi / 2, 0), mat=rivet_mat)
    r2 = create_cyl("Rivet2", 0.004, 0.024, loc=(0, -0.09, 0), rot=(0, math.pi / 2, 0), mat=rivet_mat)
    export_glb([handle, blade, r1, r2], "kitchen_knife.glb")


# 9. Knife Block
def build_knife_block():
    clear_scene()
    wood_mat = make_mat("BlockWood", (0.36, 0.21, 0.10), roughness=0.58)
    handle_mat = make_mat("MiniHandle", (0.08, 0.05, 0.04), roughness=0.5)
    block = create_box("KnifeBlock", (0.14, 0.18, 0.24), loc=(0, 0, 0.12), rot=(0.35, 0, 0), mat=wood_mat, bevel=0.008)
    h1 = create_box("SlotKnife1", (0.018, 0.025, 0.09), loc=(-0.03, -0.04, 0.25), rot=(0.35, 0, 0), mat=handle_mat, bevel=0.003)
    h2 = create_box("SlotKnife2", (0.018, 0.025, 0.09), loc=(0.03, -0.04, 0.25), rot=(0.35, 0, 0), mat=handle_mat, bevel=0.003)
    export_glb([block, h1, h2], "knife_block.glb")


# 10. Kitchen Counter + Range Hood + Kettle
def build_kitchen_counter():
    clear_scene()
    cab_mat = make_mat("CabinetCream", (0.76, 0.74, 0.68), roughness=0.45)
    top_mat = make_mat("CounterGranite", (0.18, 0.19, 0.21), roughness=0.28)
    metal_mat = make_mat("StoveMetal", (0.58, 0.60, 0.64), roughness=0.25, metallic=0.88)
    burner_mat = make_mat("BurnerIron", (0.06, 0.06, 0.07), roughness=0.6, metallic=0.7)
    kettle_mat = make_mat("KettleRed", (0.55, 0.12, 0.12), roughness=0.22, metallic=0.6)

    base = create_box("CabinetBase", (2.40, 0.65, 0.86), loc=(0, 0, 0.43), mat=cab_mat, bevel=0.008)
    countertop = create_box("Countertop", (2.44, 0.68, 0.04), loc=(0, 0, 0.88), mat=top_mat, bevel=0.006)
    stove_plate = create_box("StovePlate", (0.64, 0.54, 0.02), loc=(0.55, 0, 0.91), mat=metal_mat, bevel=0.004)
    objs = [base, countertop, stove_plate]
    for bx in (0.40, 0.70):
        for by in (-0.13, 0.13):
            objs.append(create_cyl(f"Burner_{bx}_{by}", 0.08, 0.015, loc=(bx, by, 0.925), mat=burner_mat))
    # Kettle on stove
    objs.append(create_cyl("KettleBody", 0.09, 0.16, loc=(0.40, 0.13, 1.01), mat=kettle_mat))
    # Sink + Faucet
    sink = create_box("SinkRim", (0.56, 0.46, 0.015), loc=(-0.55, 0, 0.905), mat=metal_mat, bevel=0.003)
    faucet_v = create_cyl("FaucetVert", 0.014, 0.22, loc=(-0.55, -0.22, 1.01), mat=metal_mat)
    faucet_h = create_box("FaucetSpout", (0.022, 0.14, 0.02), loc=(-0.55, -0.15, 1.11), mat=metal_mat, bevel=0.004)
    # Upper cabinets + Range hood
    upper_l = create_box("UpperCabL", (1.45, 0.36, 0.72), loc=(-0.48, -0.15, 1.92), mat=cab_mat, bevel=0.008)
    hood = create_box("RangeHood", (0.70, 0.48, 0.16), loc=(0.55, -0.09, 1.72), mat=metal_mat, bevel=0.01)
    hood_chimney = create_box("HoodChimney", (0.28, 0.24, 0.60), loc=(0.55, -0.20, 2.08), mat=metal_mat, bevel=0.006)
    objs.extend([sink, faucet_v, faucet_h, upper_l, hood, hood_chimney])
    export_glb(objs, "kitchen_counter.glb")


# 11. Bed + Nightstand + Digital Alarm Clock
def build_bed_nightstand():
    clear_scene()
    wood_mat = make_mat("BedWood", (0.20, 0.11, 0.06), roughness=0.52)
    sheet_mat = make_mat("BedSheet", (0.72, 0.74, 0.78), roughness=0.85)
    blanket_mat = make_mat("Blanket", (0.22, 0.28, 0.36), roughness=0.88)
    shade_mat = make_mat("LampShade", (0.88, 0.80, 0.64), roughness=0.6, emission=(0.95, 0.75, 0.42), emission_strength=0.6)
    clock_mat = make_mat("ClockBody", (0.05, 0.05, 0.06), roughness=0.4)
    clock_led = make_mat("ClockDisplay", (0.95, 0.15, 0.10), emission=(1.0, 0.15, 0.10), emission_strength=3.0)

    frame = create_box("BedFrame", (1.45, 2.05, 0.26), loc=(0, 0, 0.16), mat=wood_mat, bevel=0.01)
    headboard = create_box("Headboard", (1.45, 0.08, 0.92), loc=(0, -0.99, 0.46), mat=wood_mat, bevel=0.01)
    mattress = create_box("Mattress", (1.36, 1.96, 0.22), loc=(0, 0.02, 0.38), mat=sheet_mat, bevel=0.03)
    blanket = create_box("Blanket", (1.38, 1.32, 0.24), loc=(0, 0.34, 0.38), mat=blanket_mat, bevel=0.03)
    add_displacement(blanket, 0.016, 0.35)
    p1 = create_box("Pillow1", (0.56, 0.36, 0.12), loc=(-0.34, -0.70, 0.54), mat=sheet_mat, bevel=0.04)
    p2 = create_box("Pillow2", (0.56, 0.36, 0.12), loc=(0.34, -0.70, 0.54), mat=sheet_mat, bevel=0.04)
    add_displacement(p1, 0.010, 0.25)
    add_displacement(p2, 0.010, 0.25)

    ns = create_box("Nightstand", (0.48, 0.44, 0.54), loc=(1.04, -0.72, 0.27), mat=wood_mat, bevel=0.008)
    drawer = create_box("DrawerFront", (0.42, 0.03, 0.18), loc=(1.04, -0.49, 0.38), mat=wood_mat, bevel=0.004)
    lamp_base = create_cyl("LampBase", 0.06, 0.04, loc=(1.08, -0.78, 0.56), mat=wood_mat)
    lamp_stem = create_cyl("LampStem", 0.014, 0.18, loc=(1.08, -0.78, 0.66), mat=wood_mat)
    lamp_shade = create_cyl("LampShade", 0.11, 0.16, loc=(1.08, -0.78, 0.79), mat=shade_mat)
    clock = create_box("AlarmClock", (0.12, 0.06, 0.06), loc=(0.90, -0.60, 0.57), mat=clock_mat, bevel=0.005)
    clock_face = create_box("ClockFace", (0.09, 0.01, 0.035), loc=(0.90, -0.568, 0.575), mat=clock_led, bevel=0.001)
    export_glb([frame, headboard, mattress, blanket, p1, p2, ns, drawer, lamp_base, lamp_stem, lamp_shade, clock, clock_face], "bed_nightstand.glb")


# 12. USB Drive
def build_usb_drive():
    clear_scene()
    plastic_mat = make_mat("USBWhite", (0.90, 0.91, 0.93), roughness=0.25)
    metal_mat = make_mat("USBConnector", (0.78, 0.80, 0.82), roughness=0.2, metallic=0.95)
    led_mat = make_mat("USBLed", (0.95, 0.15, 0.15), emission=(1.0, 0.1, 0.1), emission_strength=3.0)
    body = create_box("USBBody", (0.022, 0.056, 0.010), loc=(0, 0, 0), mat=plastic_mat, bevel=0.002)
    tip = create_box("USBTip", (0.016, 0.018, 0.007), loc=(0, 0.036, 0), mat=metal_mat, bevel=0.001)
    led = create_box("USBLed", (0.006, 0.006, 0.011), loc=(0, -0.018, 0), mat=led_mat, bevel=0.001)
    export_glb([body, tip, led], "usb_drive.glb")


# 13. Stylized Sedan Car
def build_car_sedan():
    clear_scene()
    paint_mat = make_mat("CarPaint", (0.10, 0.12, 0.16), roughness=0.22, metallic=0.75)
    glass_mat = make_mat("CarGlass", (0.04, 0.06, 0.08), roughness=0.08, metallic=0.3)
    tire_mat = make_mat("Tire", (0.05, 0.05, 0.05), roughness=0.85)
    head_mat = make_mat("Headlight", (1.0, 0.96, 0.85), emission=(1.0, 0.95, 0.8), emission_strength=5.5)
    tail_mat = make_mat("Taillight", (0.9, 0.08, 0.05), emission=(0.9, 0.05, 0.05), emission_strength=3.0)

    chassis = create_box("Chassis", (1.82, 4.30, 0.62), loc=(0, 0, 0.52), mat=paint_mat, bevel=0.05)
    cabin = create_box("Cabin", (1.56, 2.15, 0.54), loc=(0, -0.15, 1.06), mat=glass_mat, bevel=0.06)
    roof = create_box("Roof", (1.48, 1.65, 0.06), loc=(0, -0.18, 1.32), mat=paint_mat, bevel=0.02)
    objs = [chassis, cabin, roof]
    for wx in (-0.88, 0.88):
        for wy in (-1.35, 1.35):
            objs.append(create_cyl(f"Wheel_{wx}_{wy}", 0.34, 0.22, loc=(wx, wy, 0.34), rot=(0, math.pi / 2, 0), verts=18, mat=tire_mat))
    for lx in (-0.64, 0.64):
        objs.append(create_box(f"Headlight_{lx}", (0.28, 0.06, 0.14), loc=(lx, 2.14, 0.58), mat=head_mat, bevel=0.01))
        objs.append(create_box(f"Taillight_{lx}", (0.28, 0.06, 0.12), loc=(lx, -2.14, 0.62), mat=tail_mat, bevel=0.01))
    export_glb(objs, "car_sedan.glb")


def rig_and_export_character(bone_meshes, filename):
    """Creates a humanoid Armature with Idle & Walk skeletal animations and exports GLB."""
    arm_data = bpy.data.armatures.new("CharacterRig")
    arm_obj = bpy.data.objects.new("CharacterRig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj

    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    def add_bone(name, head, tail, parent=None):
        b = eb.new(name)
        b.head = head
        b.tail = tail
        if parent:
            b.parent = parent
        return b

    root = add_bone("Root", (0, 0, 0.0), (0, 0, 0.25))
    spine = add_bone("Spine", (0, 0, 0.92), (0, 0, 1.45), root)
    add_bone("Head", (0, 0, 1.45), (0, 0, 1.72), spine)
    add_bone("Arm_L", (-0.23, 0, 1.38), (-0.28, 0, 0.85), spine)
    add_bone("Arm_R", (0.23, 0, 1.38), (0.28, 0, 0.85), spine)
    add_bone("Leg_L", (-0.11, 0, 0.90), (-0.11, 0, 0.06), root)
    add_bone("Leg_R", (0.11, 0, 0.90), (0.11, 0, 0.06), root)

    bpy.ops.object.mode_set(mode="OBJECT")

    all_objs = [arm_obj]
    for bone_name, meshes in bone_meshes.items():
        for m in meshes:
            m.parent = arm_obj
            vg = m.vertex_groups.new(name=bone_name)
            vg.add([v.index for v in m.data.vertices], 1.0, "REPLACE")
            mod = m.modifiers.new(name="Armature", type="ARMATURE")
            mod.object = arm_obj
            all_objs.append(m)

    # Create Keyframed Actions: Idle & Walk
    arm_obj.animation_data_create()

    def make_action(act_name, frames_data):
        act = bpy.data.actions.new(name=act_name)
        arm_obj.animation_data.action = act
        bpy.ops.object.mode_set(mode="POSE")
        for pb in arm_obj.pose.bones:
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (0, 0, 0)
            pb.location = (0, 0, 0)
        for frame, bone_rots in frames_data.items():
            bpy.context.scene.frame_set(frame)
            for bname, rot in bone_rots.items():
                pb = arm_obj.pose.bones[bname]
                pb.rotation_euler = rot
                pb.keyframe_insert(data_path="rotation_euler", frame=frame)
        bpy.ops.object.mode_set(mode="OBJECT")
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = act_name
        strip = track.strips.new(act_name, 1, act)
        strip.action_frame_start = 1
        strip.action_frame_end = max(frames_data.keys())

    make_action("Idle", {
        1: {"Spine": (0.0, 0.0, 0.0), "Head": (0.0, 0.0, -0.04)},
        25: {"Spine": (0.03, 0.0, 0.0), "Head": (0.02, 0.0, 0.04)},
        50: {"Spine": (0.0, 0.0, 0.0), "Head": (0.0, 0.0, -0.04)},
    })

    make_action("Walk", {
        1: {"Leg_L": (0.45, 0, 0), "Leg_R": (-0.45, 0, 0), "Arm_L": (-0.38, 0, 0), "Arm_R": (0.38, 0, 0), "Spine": (0.04, 0, 0.03)},
        16: {"Leg_L": (-0.45, 0, 0), "Leg_R": (0.45, 0, 0), "Arm_L": (0.38, 0, 0), "Arm_R": (-0.38, 0, 0), "Spine": (0.04, 0, -0.03)},
        31: {"Leg_L": (0.45, 0, 0), "Leg_R": (-0.45, 0, 0), "Arm_L": (-0.38, 0, 0), "Arm_R": (0.38, 0, 0), "Spine": (0.04, 0, 0.03)},
    })
    arm_obj.animation_data.action = None

    bpy.ops.object.select_all(action="DESELECT")
    for o in all_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_animations=True,
        export_nla_strips=True,
    )
    print(f"[EXPORTED RIGGED] {path}")


# 14. Intruder Character (Sculpted Indie-Horror Burglar)
def build_character_intruder():
    clear_scene()
    jacket_mat = make_mat("IntruderJacket", (0.06, 0.07, 0.09), roughness=0.72, noise_bump=0.15)
    zipper_mat = make_mat("ZipperMetal", (0.45, 0.48, 0.52), roughness=0.3, metallic=0.85)
    pants_mat = make_mat("IntruderPants", (0.08, 0.09, 0.12), roughness=0.85, noise_bump=0.18)
    skin_mat = make_mat("IntruderSkin", (0.58, 0.44, 0.36), roughness=0.62)
    glove_mat = make_mat("BlackGloves", (0.025, 0.025, 0.03), roughness=0.42)
    beanie_mat = make_mat("BeanieDark", (0.04, 0.04, 0.05), roughness=0.9, noise_bump=0.22)
    eye_mat = make_mat("EyeGlow", (0.95, 0.96, 1.0), emission=(0.75, 0.85, 1.0), emission_strength=0.9)
    mask_mat = make_mat("NeckGaiter", (0.03, 0.03, 0.04), roughness=0.88)

    head_parts = [
        create_sphere("Head", 0.115, loc=(0, 0.01, 1.62), scale=(0.92, 1.0, 1.12), mat=skin_mat),
        create_box("Nose", (0.025, 0.045, 0.045), loc=(0, 0.115, 1.62), rot=(-0.2, 0, 0), mat=skin_mat, bevel=0.008),
        create_box("Brow", (0.14, 0.04, 0.022), loc=(0, 0.105, 1.655), mat=skin_mat, bevel=0.008),
        create_sphere("EyeL", 0.016, loc=(-0.038, 0.102, 1.635), mat=eye_mat),
        create_sphere("EyeR", 0.016, loc=(0.038, 0.102, 1.635), mat=eye_mat),
        create_cyl("NeckGaiter", 0.095, 0.12, loc=(0, 0.01, 1.54), verts=20, mat=mask_mat),
        create_sphere("BeanieCap", 0.122, loc=(0, 0.0, 1.67), scale=(0.98, 1.05, 0.88), mat=beanie_mat),
        create_cyl("BeanieRim", 0.120, 0.05, loc=(0, 0.0, 1.67), verts=22, mat=beanie_mat),
    ]
    spine_parts = [
        create_cone_taper("Torso", 0.18, 0.23, 0.54, loc=(0, 0, 1.19), verts=20, mat=jacket_mat),
        create_cyl("HoodCollar", 0.16, 0.11, loc=(0, -0.02, 1.44), verts=20, mat=jacket_mat),
        create_box("Zipper", (0.015, 0.02, 0.48), loc=(0, 0.19, 1.18), mat=zipper_mat, bevel=0.002),
        create_box("Backpack", (0.30, 0.15, 0.42), loc=(0, -0.20, 1.21), mat=glove_mat, bevel=0.04),
    ]
    arm_l = [
        create_sphere("Shoulder_L", 0.075, loc=(-0.24, 0, 1.39), mat=jacket_mat),
        create_cone_taper("UpperArm_L", 0.058, 0.068, 0.28, loc=(-0.26, 0.01, 1.24), rot=(0.08, 0.08, 0), mat=jacket_mat),
        create_cone_taper("Forearm_L", 0.046, 0.058, 0.26, loc=(-0.28, 0.06, 1.00), rot=(-0.25, 0, 0), mat=jacket_mat),
        create_sphere("Glove_L", 0.052, loc=(-0.28, 0.10, 0.85), scale=(0.85, 1.1, 1.2), mat=glove_mat),
    ]
    arm_r = [
        create_sphere("Shoulder_R", 0.075, loc=(0.24, 0, 1.39), mat=jacket_mat),
        create_cone_taper("UpperArm_R", 0.058, 0.068, 0.28, loc=(0.26, 0.01, 1.24), rot=(0.08, -0.08, 0), mat=jacket_mat),
        create_cone_taper("Forearm_R", 0.046, 0.058, 0.26, loc=(0.28, 0.06, 1.00), rot=(-0.25, 0, 0), mat=jacket_mat),
        create_sphere("Glove_R", 0.052, loc=(0.28, 0.10, 0.85), scale=(0.85, 1.1, 1.2), mat=glove_mat),
    ]
    leg_l = [
        create_cone_taper("Thigh_L", 0.082, 0.105, 0.42, loc=(-0.11, 0, 0.72), mat=pants_mat),
        create_cone_taper("Shin_L", 0.065, 0.082, 0.40, loc=(-0.11, 0, 0.32), mat=pants_mat),
        create_box("Boot_L", (0.12, 0.24, 0.11), loc=(-0.11, 0.04, 0.06), mat=glove_mat, bevel=0.025),
    ]
    leg_r = [
        create_cone_taper("Thigh_R", 0.082, 0.105, 0.42, loc=(0.11, 0, 0.72), mat=pants_mat),
        create_cone_taper("Shin_R", 0.065, 0.082, 0.40, loc=(0.11, 0, 0.32), mat=pants_mat),
        create_box("Boot_R", (0.12, 0.24, 0.11), loc=(0.11, 0.04, 0.06), mat=glove_mat, bevel=0.025),
    ]
    rig_and_export_character(
        {"Head": head_parts, "Spine": spine_parts, "Arm_L": arm_l, "Arm_R": arm_r, "Leg_L": leg_l, "Leg_R": leg_r},
        "character_intruder.glb",
    )


# 15. Melis Abla Character (Sculpted Trench Coat Neighbor)
def build_character_melis():
    clear_scene()
    coat_mat = make_mat("MelisCoat", (0.09, 0.06, 0.10), roughness=0.68, noise_bump=0.14)
    belt_mat = make_mat("MelisBelt", (0.03, 0.02, 0.03), roughness=0.35, metallic=0.3)
    scarf_mat = make_mat("MelisScarf", (0.48, 0.08, 0.14), roughness=0.82, noise_bump=0.18)
    hair_mat = make_mat("MelisHair", (0.11, 0.06, 0.04), roughness=0.58)
    skin_mat = make_mat("MelisSkin", (0.78, 0.62, 0.54), roughness=0.56)
    eye_mat = make_mat("MelisEye", (0.05, 0.05, 0.07), roughness=0.1)
    lip_mat = make_mat("MelisLip", (0.52, 0.18, 0.20), roughness=0.4)

    head_parts = [
        create_sphere("Head", 0.105, loc=(0, 0.0, 1.58), scale=(0.90, 0.98, 1.10), mat=skin_mat),
        create_box("Nose", (0.020, 0.038, 0.038), loc=(0, 0.098, 1.58), rot=(-0.2, 0, 0), mat=skin_mat, bevel=0.006),
        create_sphere("EyeL", 0.014, loc=(-0.034, 0.092, 1.60), mat=eye_mat),
        create_sphere("EyeR", 0.014, loc=(0.034, 0.092, 1.60), mat=eye_mat),
        create_box("Lips", (0.038, 0.018, 0.012), loc=(0, 0.092, 1.53), mat=lip_mat, bevel=0.004),
        create_sphere("HairCrown", 0.115, loc=(0, -0.015, 1.61), scale=(1.04, 1.08, 1.02), mat=hair_mat),
        create_cone_taper("HairBack", 0.13, 0.10, 0.24, loc=(0, -0.05, 1.49), mat=hair_mat),
        create_box("HairSideL", (0.045, 0.11, 0.20), loc=(-0.095, 0.0, 1.52), mat=hair_mat, bevel=0.015),
        create_box("HairSideR", (0.045, 0.11, 0.20), loc=(0.095, 0.0, 1.52), mat=hair_mat, bevel=0.015),
        create_cyl("Neck", 0.045, 0.10, loc=(0, 0, 1.47), mat=skin_mat),
    ]
    spine_parts = [
        create_cyl("ScarfWrap", 0.095, 0.09, loc=(0, 0.01, 1.43), verts=20, mat=scarf_mat),
        create_box("ScarfTail", (0.09, 0.03, 0.26), loc=(0.04, 0.12, 1.28), rot=(-0.15, 0, 0.1), mat=scarf_mat, bevel=0.01),
        create_cone_taper("CoatUpper", 0.15, 0.19, 0.48, loc=(0, 0, 1.18), verts=22, mat=coat_mat),
        create_cyl("WaistBelt", 0.155, 0.05, loc=(0, 0, 0.95), verts=22, mat=belt_mat),
        create_cone_taper("CoatSkirt", 0.24, 0.155, 0.54, loc=(0, 0, 0.68), verts=22, mat=coat_mat),
    ]
    arm_l = [
        create_sphere("Shoulder_L", 0.062, loc=(-0.20, 0, 1.37), mat=coat_mat),
        create_cone_taper("Arm_L", 0.046, 0.058, 0.46, loc=(-0.22, 0.02, 1.14), rot=(-0.08, 0.06, 0), mat=coat_mat),
        create_sphere("Hand_L", 0.038, loc=(-0.23, 0.04, 0.89), scale=(0.8, 1.0, 1.2), mat=skin_mat),
    ]
    arm_r = [
        create_sphere("Shoulder_R", 0.062, loc=(0.20, 0, 1.37), mat=coat_mat),
        create_cone_taper("Arm_R", 0.046, 0.058, 0.46, loc=(0.22, 0.02, 1.14), rot=(-0.08, -0.06, 0), mat=coat_mat),
        create_sphere("Hand_R", 0.038, loc=(0.23, 0.04, 0.89), scale=(0.8, 1.0, 1.2), mat=skin_mat),
    ]
    leg_l = [
        create_cone_taper("Leg_L", 0.052, 0.068, 0.42, loc=(-0.09, 0, 0.24), mat=coat_mat),
        create_box("Boot_L", (0.09, 0.21, 0.09), loc=(-0.09, 0.04, 0.045), mat=belt_mat, bevel=0.02),
    ]
    leg_r = [
        create_cone_taper("Leg_R", 0.052, 0.068, 0.42, loc=(0.09, 0, 0.24), mat=coat_mat),
        create_box("Boot_R", (0.09, 0.21, 0.09), loc=(0.09, 0.04, 0.045), mat=belt_mat, bevel=0.02),
    ]
    rig_and_export_character(
        {"Head": head_parts, "Spine": spine_parts, "Arm_L": arm_l, "Arm_R": arm_r, "Leg_L": leg_l, "Leg_R": leg_r},
        "character_melis.glb",
    )


# 16. Street Lamp
def build_street_lamp():
    clear_scene()
    pole_mat = make_mat("LampPole", (0.12, 0.13, 0.15), roughness=0.45, metallic=0.8)
    bulb_mat = make_mat("LampBulb", (1.0, 0.88, 0.65), emission=(1.0, 0.85, 0.55), emission_strength=4.5)
    pole = create_cyl("Pole", 0.06, 4.2, loc=(0, 0, 2.1), mat=pole_mat)
    arm = create_box("Arm", (0.10, 0.75, 0.08), loc=(0, 0.35, 4.15), mat=pole_mat, bevel=0.01)
    head = create_box("LampHead", (0.28, 0.40, 0.10), loc=(0, 0.68, 4.12), mat=pole_mat, bevel=0.01)
    bulb = create_box("Bulb", (0.20, 0.30, 0.04), loc=(0, 0.68, 4.06), mat=bulb_mat, bevel=0.005)
    export_glb([pole, arm, head, bulb], "street_lamp.glb")


# --- NEW BLENDER MODELS (17 - 24) ---

# 17. Ceiling Dome Lamp
def build_ceiling_lamp():
    clear_scene()
    rim_mat = make_mat("LampRim", (0.78, 0.78, 0.80), roughness=0.3, metallic=0.7)
    dome_mat = make_mat("LampDome", (1.0, 0.94, 0.82), roughness=0.25, emission=(1.0, 0.90, 0.72), emission_strength=2.2)
    rim = create_cyl("CeilingRim", 0.18, 0.04, loc=(0, 0, -0.02), verts=24, mat=rim_mat)
    dome = create_cyl("CeilingDome", 0.15, 0.07, loc=(0, 0, -0.06), verts=24, mat=dome_mat)
    export_glb([rim, dome], "ceiling_lamp.glb")


# 18. Hallway Coat Rack
def build_coat_rack():
    clear_scene()
    wood_mat = make_mat("RackWood", (0.22, 0.12, 0.06), roughness=0.5)
    coat_mat = make_mat("HangingCoat", (0.14, 0.18, 0.24), roughness=0.85)
    base = create_cyl("RackBase", 0.24, 0.04, loc=(0, 0, 0.02), mat=wood_mat)
    pole = create_cyl("RackPole", 0.032, 1.72, loc=(0, 0, 0.88), mat=wood_mat)
    hook1 = create_box("Hook1", (0.02, 0.18, 0.02), loc=(0, 0.08, 1.66), rot=(0.45, 0, 0), mat=wood_mat, bevel=0.004)
    hook2 = create_box("Hook2", (0.18, 0.02, 0.02), loc=(0.08, 0, 1.66), rot=(0, -0.45, 0), mat=wood_mat, bevel=0.004)
    coat = create_box("HangingJacket", (0.26, 0.18, 0.68), loc=(0.10, 0.04, 1.24), rot=(0.06, 0.1, 0), mat=coat_mat, bevel=0.03)
    export_glb([base, pole, hook1, hook2, coat], "coat_rack.glb")


# 19. Wall Picture Frame
def build_wall_frame():
    clear_scene()
    frame_mat = make_mat("PictureFrame", (0.16, 0.09, 0.05), roughness=0.45)
    art_mat = make_mat("PictureArt", (0.24, 0.28, 0.34), roughness=0.7)
    outer = create_box("FrameOuter", (0.68, 0.04, 0.52), loc=(0, 0, 0), mat=frame_mat, bevel=0.006)
    inner = create_box("FrameArt", (0.58, 0.045, 0.42), loc=(0, 0.002, 0), mat=art_mat, bevel=0.002)
    export_glb([outer, inner], "wall_frame.glb")


# 20. Window with Curtains
def build_window_curtain():
    clear_scene()
    frame_mat = make_mat("WindowPVC", (0.85, 0.86, 0.88), roughness=0.35)
    glass_mat = make_mat("WindowGlass", (0.45, 0.62, 0.82), roughness=0.05, alpha=0.22)
    curtain_mat = make_mat("CurtainFabric", (0.28, 0.24, 0.22), roughness=0.9)
    rod_mat = make_mat("CurtainRod", (0.18, 0.18, 0.20), roughness=0.3, metallic=0.8)

    w_top = create_box("WinTop", (1.84, 0.10, 0.08), loc=(0, 0, 0.62), mat=frame_mat, bevel=0.004)
    w_bot = create_box("WinBot", (1.84, 0.14, 0.08), loc=(0, 0, -0.62), mat=frame_mat, bevel=0.004)
    w_l = create_box("WinL", (0.08, 0.10, 1.24), loc=(-0.88, 0, 0), mat=frame_mat, bevel=0.004)
    w_r = create_box("WinR", (0.08, 0.10, 1.24), loc=(0.88, 0, 0), mat=frame_mat, bevel=0.004)
    w_mid = create_box("WinMid", (0.06, 0.08, 1.20), loc=(0, 0, 0), mat=frame_mat, bevel=0.003)
    glass = create_box("WinGlass", (1.72, 0.02, 1.18), loc=(0, 0, 0), mat=glass_mat, bevel=0)
    rod = create_cyl("CurtainRod", 0.015, 2.25, loc=(0, 0.12, 0.78), rot=(0, math.pi / 2, 0), mat=rod_mat)
    curt_l = create_box("CurtainL", (0.34, 0.08, 2.15), loc=(-0.92, 0.12, -0.28), mat=curtain_mat, bevel=0.015)
    curt_r = create_box("CurtainR", (0.34, 0.08, 2.15), loc=(0.92, 0.12, -0.28), mat=curtain_mat, bevel=0.015)
    export_glb([w_top, w_bot, w_l, w_r, w_mid, glass, rod, curt_l, curt_r], "window_curtain.glb")


# 21. Radiator (Kalorifer Peteği)
def build_radiator():
    clear_scene()
    rad_mat = make_mat("RadiatorWhite", (0.86, 0.87, 0.88), roughness=0.35, metallic=0.25)
    objs = [create_box("RadBody", (1.10, 0.08, 0.56), loc=(0, 0, 0.36), mat=rad_mat, bevel=0.008)]
    for i in range(-4, 5):
        objs.append(create_box(f"Fin_{i}", (0.025, 0.095, 0.52), loc=(i * 0.11, 0, 0.36), mat=rad_mat, bevel=0.003))
    export_glb(objs, "radiator.glb")


# 22. Bookshelf with Books & Plant
def build_bookshelf():
    clear_scene()
    wood_mat = make_mat("ShelfWood", (0.20, 0.12, 0.07), roughness=0.55)
    b1_mat = make_mat("BookRed", (0.52, 0.14, 0.14), roughness=0.7)
    b2_mat = make_mat("BookBlue", (0.14, 0.24, 0.44), roughness=0.7)
    pot_mat = make_mat("PlantPot", (0.62, 0.32, 0.20), roughness=0.75)
    leaf_mat = make_mat("PlantLeaf", (0.14, 0.42, 0.18), roughness=0.65)

    back = create_box("ShelfBack", (0.88, 0.03, 1.72), loc=(0, -0.15, 0.86), mat=wood_mat, bevel=0.004)
    side_l = create_box("SideL", (0.04, 0.32, 1.72), loc=(-0.42, 0, 0.86), mat=wood_mat, bevel=0.004)
    side_r = create_box("SideR", (0.04, 0.32, 1.72), loc=(0.42, 0, 0.86), mat=wood_mat, bevel=0.004)
    objs = [back, side_l, side_r]
    for z in (0.06, 0.56, 1.06, 1.68):
        objs.append(create_box(f"Plank_{z}", (0.84, 0.32, 0.03), loc=(0, 0, z), mat=wood_mat, bevel=0.003))
    for i in range(5):
        objs.append(create_box(f"BookA_{i}", (0.04, 0.18, 0.24), loc=(-0.28 + i * 0.055, 0.02, 0.70), mat=b1_mat if i % 2 == 0 else b2_mat, bevel=0.002))
    pot = create_cyl("Pot", 0.065, 0.11, loc=(0.22, 0.02, 1.13), mat=pot_mat)
    leaf = create_cyl("Leaves", 0.11, 0.14, loc=(0.22, 0.02, 1.24), mat=leaf_mat)
    objs.extend([pot, leaf])
    export_glb(objs, "bookshelf.glb")


# 23. Hallway Doormat & Shoes
def build_shoes_mat():
    clear_scene()
    mat_mat = make_mat("Doormat", (0.34, 0.24, 0.15), roughness=0.95)
    shoe_mat = make_mat("ShoeLeather", (0.08, 0.06, 0.05), roughness=0.55)
    doormat = create_box("Doormat", (0.76, 0.46, 0.018), loc=(0, 0, 0.009), mat=mat_mat, bevel=0.004)
    s1 = create_box("ShoeL", (0.10, 0.26, 0.08), loc=(-0.14, 0.05, 0.05), rot=(0, 0, 0.18), mat=shoe_mat, bevel=0.015)
    s2 = create_box("ShoeR", (0.10, 0.26, 0.08), loc=(0.04, 0.02, 0.05), rot=(0, 0, -0.10), mat=shoe_mat, bevel=0.015)
    export_glb([doormat, s1, s2], "shoes_mat.glb")


# 24. Balcony AC Unit & Flowerpot
def build_balcony_props():
    clear_scene()
    ac_mat = make_mat("ACWhite", (0.82, 0.83, 0.85), roughness=0.4)
    fan_mat = make_mat("ACFan", (0.08, 0.09, 0.10), roughness=0.5)
    ac = create_box("ACUnit", (0.78, 0.30, 0.54), loc=(0, 0, 0.32), mat=ac_mat, bevel=0.01)
    grille = create_cyl("ACGrille", 0.19, 0.04, loc=(-0.14, 0.15, 0.32), rot=(math.pi / 2, 0, 0), mat=fan_mat)
    export_glb([ac, grille], "balcony_props.glb")


# --- EPISODE 6 & 7 BLENDER MODELS (25 - 29) ---

# 25. Fuse Box (Elektrik Panosu)
def build_fuse_box():
    clear_scene()
    metal_mat = make_mat("FuseMetal", (0.28, 0.31, 0.34), roughness=0.45, metallic=0.75)
    lever_mat = make_mat("BreakerRed", (0.85, 0.12, 0.10), roughness=0.35)
    led_mat = make_mat("FuseLED", (0.15, 0.95, 0.35), emission=(0.1, 1.0, 0.3), emission_strength=3.5)
    warn_mat = make_mat("WarnYellow", (0.95, 0.78, 0.08), roughness=0.5)

    box = create_box("FuseCabinet", (0.52, 0.18, 0.72), loc=(0, 0, 0), mat=metal_mat, bevel=0.01)
    handle = create_box("FuseHandle", (0.03, 0.05, 0.12), loc=(0.20, 0.10, 0), mat=lever_mat, bevel=0.004)
    lever = create_box("MainLever", (0.04, 0.12, 0.04), loc=(0.28, 0.02, 0.12), rot=(0.4, 0, 0), mat=lever_mat, bevel=0.004)
    led = create_box("StatusLED", (0.025, 0.02, 0.025), loc=(-0.15, 0.095, 0.24), mat=led_mat, bevel=0.002)
    warn = create_box("WarnPlate", (0.14, 0.01, 0.12), loc=(0, 0.092, 0.10), mat=warn_mat, bevel=0.002)
    export_glb([box, handle, lever, led, warn], "fuse_box.glb")


# 26. Security Camera
def build_security_cam():
    clear_scene()
    body_mat = make_mat("CamWhite", (0.80, 0.82, 0.85), roughness=0.35)
    lens_mat = make_mat("CamLens", (0.04, 0.04, 0.06), roughness=0.1, metallic=0.8)
    ir_mat = make_mat("CamIR", (0.95, 0.08, 0.08), emission=(1.0, 0.08, 0.08), emission_strength=4.0)

    mount = create_box("WallMount", (0.10, 0.04, 0.12), loc=(0, 0, 0), mat=body_mat, bevel=0.004)
    arm = create_box("Arm", (0.05, 0.22, 0.05), loc=(0, 0.11, -0.02), rot=(-0.3, 0, 0), mat=body_mat, bevel=0.004)
    housing = create_box("Housing", (0.11, 0.24, 0.10), loc=(0, 0.24, -0.06), rot=(-0.35, 0, 0), mat=body_mat, bevel=0.008)
    lens = create_cyl("Lens", 0.036, 0.03, loc=(0, 0.36, -0.10), rot=(math.pi / 2 - 0.35, 0, 0), mat=lens_mat)
    ir = create_box("IRLed", (0.016, 0.01, 0.016), loc=(0.03, 0.36, -0.08), mat=ir_mat, bevel=0.001)
    export_glb([mount, arm, housing, lens, ir], "security_cam.glb")


# 27. Storage Crate (Garage / Basement Cover)
def build_storage_crate():
    clear_scene()
    wood_mat = make_mat("CrateWood", (0.34, 0.23, 0.13), roughness=0.82)
    metal_mat = make_mat("CrateCorner", (0.15, 0.16, 0.18), roughness=0.5, metallic=0.7)
    base = create_box("CrateMain", (1.10, 1.10, 1.05), loc=(0, 0, 0.525), mat=wood_mat, bevel=0.012)
    trim_t = create_box("TrimTop", (1.14, 1.14, 0.08), loc=(0, 0, 1.01), mat=metal_mat, bevel=0.006)
    trim_b = create_box("TrimBot", (1.14, 1.14, 0.08), loc=(0, 0, 0.04), mat=metal_mat, bevel=0.006)
    export_glb([base, trim_t, trim_b], "storage_crate.glb")


# 28. Police Car (Polis Aracı - Ep 7 Finale)
def build_police_car():
    clear_scene()
    white_mat = make_mat("PoliceWhite", (0.88, 0.90, 0.94), roughness=0.22, metallic=0.4)
    blue_mat = make_mat("PoliceBlue", (0.08, 0.22, 0.58), roughness=0.25, metallic=0.6)
    glass_mat = make_mat("PoliceGlass", (0.04, 0.06, 0.09), roughness=0.08, metallic=0.3)
    tire_mat = make_mat("Tire", (0.05, 0.05, 0.05), roughness=0.85)
    head_mat = make_mat("Headlight", (1.0, 0.96, 0.85), emission=(1.0, 0.95, 0.8), emission_strength=5.5)
    siren_r = make_mat("SirenRed", (1.0, 0.08, 0.08), emission=(1.0, 0.05, 0.05), emission_strength=6.0)
    siren_b = make_mat("SirenBlue", (0.10, 0.35, 1.0), emission=(0.1, 0.35, 1.0), emission_strength=6.0)

    chassis = create_box("Chassis", (1.84, 4.35, 0.62), loc=(0, 0, 0.52), mat=white_mat, bevel=0.05)
    stripe = create_box("BlueStripe", (1.86, 2.60, 0.22), loc=(0, 0, 0.54), mat=blue_mat, bevel=0.02)
    cabin = create_box("Cabin", (1.56, 2.15, 0.54), loc=(0, -0.15, 1.06), mat=glass_mat, bevel=0.06)
    roof = create_box("Roof", (1.48, 1.65, 0.06), loc=(0, -0.18, 1.32), mat=white_mat, bevel=0.02)
    bar_l = create_box("SirenL", (0.55, 0.20, 0.11), loc=(-0.30, -0.15, 1.40), mat=siren_r, bevel=0.02)
    bar_r = create_box("SirenR", (0.55, 0.20, 0.11), loc=(0.30, -0.15, 1.40), mat=siren_b, bevel=0.02)
    objs = [chassis, stripe, cabin, roof, bar_l, bar_r]
    for wx in (-0.89, 0.89):
        for wy in (-1.35, 1.35):
            objs.append(create_cyl(f"Wheel_{wx}_{wy}", 0.34, 0.22, loc=(wx, wy, 0.34), rot=(0, math.pi / 2, 0), verts=18, mat=tire_mat))
    for lx in (-0.64, 0.64):
        objs.append(create_box(f"Headlight_{lx}", (0.28, 0.06, 0.14), loc=(lx, 2.16, 0.58), mat=head_mat, bevel=0.01))
    export_glb(objs, "police_car.glb")


# 29. Father's Briefcase (Babanın Evrak Çantası - Story Clue)
def build_briefcase():
    clear_scene()
    leather_mat = make_mat("BriefLeather", (0.18, 0.10, 0.05), roughness=0.52)
    brass_mat = make_mat("BriefBrass", (0.82, 0.68, 0.26), roughness=0.25, metallic=0.92)
    body = create_box("CaseBody", (0.44, 0.32, 0.11), loc=(0, 0, 0.055), mat=leather_mat, bevel=0.012)
    handle = create_box("CaseHandle", (0.14, 0.05, 0.03), loc=(0, 0.18, 0.055), mat=leather_mat, bevel=0.006)
    clasp1 = create_box("ClaspL", (0.04, 0.02, 0.04), loc=(-0.12, 0.165, 0.055), mat=brass_mat, bevel=0.002)
    clasp2 = create_box("ClaspR", (0.04, 0.02, 0.04), loc=(0.12, 0.165, 0.055), mat=brass_mat, bevel=0.002)
    export_glb([body, handle, clasp1, clasp2], "briefcase.glb")


if __name__ == "__main__":
    build_tea_cup()
    build_smartphone()
    build_coffee_table()
    build_sofa()
    build_tv_unit()
    build_apartment_door()
    build_crowbar()
    build_kitchen_knife()
    build_knife_block()
    build_kitchen_counter()
    build_bed_nightstand()
    build_usb_drive()
    build_car_sedan()
    build_character_intruder()
    build_character_melis()
    build_street_lamp()
    build_ceiling_lamp()
    build_coat_rack()
    build_wall_frame()
    build_window_curtain()
    build_radiator()
    build_bookshelf()
    build_shoes_mat()
    build_balcony_props()
    build_fuse_box()
    build_security_cam()
    build_storage_crate()
    build_police_car()
    build_briefcase()
    print("ALL 29 BLENDER GLB MODELS GENERATED SUCCESSFULLY!")
