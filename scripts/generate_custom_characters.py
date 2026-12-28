"""
Clean, well-proportioned articulated Blender 5.x character & monster generator for SON ASANSÖR.
Fixes neck/hair/shoe seams, generates 5 distinct human residents + 3 distinct monsters
(including properly oriented monster_crawler.glb) facing -Y (+Z in Three.js).

Run: /opt/homebrew/bin/blender --background --python scripts/generate_custom_characters.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.65, metallic=0.04, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def set_smooth(obj, subsurf=1):
    for p in obj.data.polygons:
        p.use_smooth = True
    if subsurf > 0:
        mod = obj.modifiers.new("Subsurf", "SUBSURF")
        mod.levels = subsurf
        mod.render_levels = subsurf


def make_pivot(name, loc, parent=None):
    empty = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(empty)
    empty.location = loc
    if parent:
        empty.parent = parent
    return empty


def create_tapered_limb(name, r_top, r_bot, length, mat, parent=None, loc=(0, 0, 0), segs=12, subsurf=1):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    if parent:
        obj.parent = parent

    bm = bmesh.new()
    rings = 5
    verts_rings = []
    for i in range(rings + 1):
        t = i / rings
        z = -t * length
        bulge = 1.0 + 0.1 * math.sin(t * math.pi)
        r = (r_top * (1 - t) + r_bot * t) * bulge
        ring = []
        for s in range(segs):
            ang = (s / segs) * 2 * math.pi
            ring.append(bm.verts.new((math.cos(ang) * r, math.sin(ang) * r * 0.92, z)))
        verts_rings.append(ring)

    for i in range(rings):
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new([verts_rings[i][s], verts_rings[i][sn], verts_rings[i + 1][sn], verts_rings[i + 1][s]])

    bm.faces.new(list(reversed(verts_rings[0])))
    bm.faces.new(verts_rings[-1])
    bm.to_mesh(mesh)
    bm.free()

    obj.data.materials.append(mat)
    set_smooth(obj, subsurf)
    return obj


def create_torso_mesh(name, w_shoulder, w_waist, w_hip, depth, height, mat, parent=None, loc=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    if parent:
        obj.parent = parent

    bm = bmesh.new()
    profile = [
        (0.00, w_hip, depth * 0.92),
        (0.35, w_waist, depth * 0.85),
        (0.72, w_shoulder * 0.96, depth * 1.02),
        (0.92, w_shoulder, depth * 0.86),
        (1.00, w_shoulder * 0.34, depth * 0.52),
    ]
    segs = 16
    rings = []
    for t, rx, ry in profile:
        z = t * height
        ring = []
        for s in range(segs):
            ang = (s / segs) * 2 * math.pi
            y_val = math.sin(ang) * ry
            if y_val < 0 and t > 0.5:
                y_val *= 1.1
            ring.append(bm.verts.new((math.cos(ang) * rx, y_val, z)))
        rings.append(ring)

    for i in range(len(rings) - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new([rings[i][s], rings[i][sn], rings[i + 1][sn], rings[i + 1][s]])

    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bm.to_mesh(mesh)
    bm.free()

    obj.data.materials.append(mat)
    set_smooth(obj, 1)
    return obj


def add_sphere(name, r, loc, scale, mat, parent=None, subsurf=1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=r, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if parent:
        obj.parent = parent
    obj.data.materials.append(mat)
    set_smooth(obj, subsurf)
    return obj


def add_box(name, size, loc, mat, parent=None, rot=(0, 0, 0), bevel=0.008):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if parent:
        obj.parent = parent
    if bevel > 0:
        b = obj.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 2
    obj.data.materials.append(mat)
    set_smooth(obj, 0)
    return obj


def build_clean_head(head_pivot, m_skin, m_hair, m_white, m_pupil, m_lip, hair_style="short"):
    # Continuous neck from z=0.11 down to -0.04 into torso
    create_tapered_limb("Neck", 0.046, 0.054, 0.14, m_skin, parent=head_pivot, loc=(0, 0, 0.10), subsurf=1)
    # Cranium + smooth jaw
    add_sphere("Skull", 0.102, (0, 0.008, 0.178), (0.84, 0.96, 1.05), m_skin, parent=head_pivot, subsurf=2)
    add_sphere("Jaw", 0.064, (0, -0.024, 0.125), (0.78, 0.90, 0.88), m_skin, parent=head_pivot, subsurf=1)
    # Brow ridge + subtle nose
    add_box("Brow", (0.095, 0.025, 0.016), (0, -0.082, 0.200), m_hair, parent=head_pivot, bevel=0.004)
    add_sphere("Nose", 0.014, (0, -0.094, 0.165), (0.6, 0.95, 1.25), m_skin, parent=head_pivot, subsurf=1)
    # Ears
    add_sphere("EarL", 0.020, (-0.086, 0.01, 0.172), (0.35, 0.65, 1.05), m_skin, parent=head_pivot, subsurf=0)
    add_sphere("EarR", 0.020, (0.086, 0.01, 0.172), (0.35, 0.65, 1.05), m_skin, parent=head_pivot, subsurf=0)
    # Deep-set realistic eyes (recessed slightly into face, smaller sclera)
    for sx in (-1, 1):
        add_sphere(f"Sclera_{sx}", 0.011, (sx * 0.032, -0.086, 0.184), (1.0, 0.45, 0.72), m_white, parent=head_pivot, subsurf=0)
        add_sphere(f"Pupil_{sx}", 0.006, (sx * 0.032, -0.091, 0.184), (1.0, 0.4, 1.0), m_pupil, parent=head_pivot, subsurf=0)
    # Mouth
    add_sphere("Mouth", 0.020, (0, -0.085, 0.132), (1.1, 0.3, 0.28), m_lip, parent=head_pivot, subsurf=0)

    # Smooth organic hair (no boxy side flaps)
    if hair_style == "short":
        add_sphere("HairTop", 0.112, (0, 0.02, 0.204), (0.88, 1.0, 0.86), m_hair, parent=head_pivot, subsurf=1)
    elif hair_style == "bob":
        add_sphere("HairBob", 0.120, (0, 0.028, 0.192), (0.94, 1.04, 1.02), m_hair, parent=head_pivot, subsurf=1)
        add_sphere("HairBack", 0.105, (0, 0.055, 0.145), (0.92, 0.72, 1.15), m_hair, parent=head_pivot, subsurf=1)
    elif hair_style == "hood":
        add_sphere("Hood", 0.132, (0, 0.036, 0.188), (0.98, 1.10, 1.08), m_hair, parent=head_pivot, subsurf=1)
    elif hair_style == "beanie":
        add_sphere("Beanie", 0.116, (0, 0.015, 0.222), (0.92, 1.02, 0.82), m_hair, parent=head_pivot, subsurf=1)


def export_glb(filename):
    bpy.ops.object.select_all(action="SELECT")
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=False,
    )
    print("[EXPORTED]", path)


def build_resident(filename, coat_col, pants_col, skin_col, hair_col, hair_style="short", has_tie=False, has_scarf=False):
    clear_scene()
    m_coat = make_mat("Coat", coat_col, roughness=0.76)
    m_shirt = make_mat("Shirt", (0.88, 0.88, 0.90), roughness=0.68)
    m_tie = make_mat("Tie", (0.48, 0.08, 0.08), roughness=0.5)
    m_scarf = make_mat("Scarf", (0.55, 0.18, 0.18), roughness=0.85)
    m_pants = make_mat("Pants", pants_col, roughness=0.82)
    m_skin = make_mat("Skin", skin_col, roughness=0.54)
    m_hair = make_mat("Hair", hair_col, roughness=0.84)
    m_white = make_mat("EyeWhite", (0.94, 0.94, 0.94), roughness=0.2)
    m_pupil = make_mat("Pupil", (0.04, 0.04, 0.05), roughness=0.1)
    m_lip = make_mat("Lip", (0.48, 0.26, 0.24), roughness=0.6)
    m_shoe = make_mat("Shoe", (0.06, 0.05, 0.05), roughness=0.42)

    root = make_pivot("CharacterRoot", (0, 0, 0))
    create_torso_mesh("Torso", 0.205, 0.15, 0.17, 0.12, 0.60, m_coat, parent=root, loc=(0, 0, 0.86))

    if has_tie:
        add_box("ShirtFront", (0.085, 0.028, 0.22), (0, -0.112, 1.32), m_shirt, parent=root, bevel=0.005)
        add_box("Tie", (0.026, 0.018, 0.24), (0, -0.128, 1.28), m_tie, parent=root, bevel=0.003)
    if has_scarf:
        add_sphere("Scarf", 0.115, (0, -0.01, 1.44), (1.15, 0.95, 0.45), m_scarf, parent=root, subsurf=1)

    head_pivot = make_pivot("HeadPivot", (0, 0, 1.45), parent=root)
    build_clean_head(head_pivot, m_skin, m_hair, m_white, m_pupil, m_lip, hair_style=hair_style)

    for side, s in [("ArmLPivot", -1), ("ArmRPivot", 1)]:
        arm_p = make_pivot(side, (s * 0.215, 0, 1.40), parent=root)
        create_tapered_limb(f"Sleeve_{side}", 0.054, 0.040, 0.50, m_coat, parent=arm_p)
        add_sphere(f"Hand_{side}", 0.034, (0, -0.01, -0.52), (0.75, 0.95, 1.22), m_skin, parent=arm_p, subsurf=1)

    for side, s in [("LegLPivot", -1), ("LegRPivot", 1)]:
        leg_p = make_pivot(side, (s * 0.092, 0, 0.88), parent=root)
        create_tapered_limb(f"Leg_{side}", 0.076, 0.046, 0.82, m_pants, parent=leg_p)
        add_box(f"Shoe_{side}", (0.088, 0.18, 0.062), (0, -0.032, -0.84), m_shoe, parent=leg_p, bevel=0.012)

    export_glb(filename)


def build_mimic_form():
    clear_scene()
    m_flesh = make_mat("CorpseSkin", (0.44, 0.42, 0.40), roughness=0.45)
    m_coat = make_mat("TatteredSuit", (0.08, 0.08, 0.09), roughness=0.9)
    m_void = make_mat("MawVoid", (0.01, 0.01, 0.01), roughness=0.95)
    m_teeth = make_mat("Teeth", (0.86, 0.82, 0.72), roughness=0.3)
    m_eye = make_mat("CrimsonEye", (1.0, 0.06, 0.04), roughness=0.1, emission=(1.0, 0.06, 0.04), emission_strength=6.5)

    root = make_pivot("CharacterRoot", (0, 0, 0))
    create_torso_mesh("Torso", 0.22, 0.13, 0.16, 0.12, 0.66, m_coat, parent=root, loc=(0, 0, 0.90))

    head_pivot = make_pivot("HeadPivot", (0, -0.02, 1.55), parent=root)
    create_tapered_limb("Neck", 0.044, 0.054, 0.16, m_flesh, parent=head_pivot, loc=(0, 0, 0.14))
    add_sphere("Skull", 0.115, (0, -0.01, 0.23), (0.82, 0.98, 1.18), m_flesh, parent=head_pivot, subsurf=2)
    add_sphere("GapingMaw", 0.078, (0, -0.085, 0.145), (0.72, 0.65, 1.25), m_void, parent=head_pivot, subsurf=1)
    for tx in (-0.032, -0.016, 0, 0.016, 0.032):
        add_box(f"ToothU_{tx}", (0.008, 0.008, 0.022), (tx, -0.12, 0.185), m_teeth, parent=head_pivot, bevel=0.001)
        add_box(f"ToothL_{tx}", (0.008, 0.008, 0.020), (tx, -0.115, 0.105), m_teeth, parent=head_pivot, bevel=0.001)
    for sx in (-1, 1):
        add_sphere(f"Socket_{sx}", 0.026, (sx * 0.04, -0.095, 0.255), (1.0, 0.5, 1.0), m_void, parent=head_pivot, subsurf=0)
        add_sphere(f"EyeGlow_{sx}", 0.012, (sx * 0.04, -0.106, 0.255), (1.0, 0.5, 1.0), m_eye, parent=head_pivot, subsurf=0)

    for side, s in [("ArmLPivot", -1), ("ArmRPivot", 1)]:
        arm_p = make_pivot(side, (s * 0.23, 0, 1.50), parent=root)
        create_tapered_limb(f"Arm_{side}", 0.048, 0.032, 0.68, m_flesh, parent=arm_p)
        for c in (-0.018, 0, 0.018):
            create_tapered_limb(f"Claw_{side}_{c}", 0.007, 0.001, 0.14, m_void, parent=arm_p, loc=(c, -0.02, -0.66), subsurf=0)

    for side, s in [("LegLPivot", -1), ("LegRPivot", 1)]:
        leg_p = make_pivot(side, (s * 0.095, 0, 0.92), parent=root)
        create_tapered_limb(f"Leg_{side}", 0.068, 0.038, 0.90, m_coat, parent=leg_p)

    export_glb("monster_mimic_form.glb")


def build_tall_stalker():
    clear_scene()
    m_shadow = make_mat("ShadowBody", (0.03, 0.03, 0.04), roughness=0.88)
    m_mask = make_mat("PaleFace", (0.76, 0.74, 0.72), roughness=0.45)
    m_void = make_mat("Void", (0.01, 0.01, 0.01), roughness=0.95)
    m_eye = make_mat("WhiteEye", (1.0, 1.0, 1.0), roughness=0.1, emission=(0.9, 0.96, 1.0), emission_strength=6.5)

    root = make_pivot("CharacterRoot", (0, 0, 0))
    create_torso_mesh("Torso", 0.21, 0.11, 0.14, 0.11, 0.78, m_shadow, parent=root, loc=(0, 0, 1.05))

    head_pivot = make_pivot("HeadPivot", (0, 0, 1.84), parent=root)
    create_tapered_limb("Neck", 0.04, 0.048, 0.18, m_shadow, parent=head_pivot, loc=(0, 0, 0.15))
    add_sphere("PaleHead", 0.115, (0, -0.01, 0.26), (0.78, 0.92, 1.28), m_mask, parent=head_pivot, subsurf=2)
    add_sphere("HollowSmile", 0.055, (0, -0.095, 0.19), (1.1, 0.4, 0.55), m_void, parent=head_pivot, subsurf=1)
    for sx in (-1, 1):
        add_sphere(f"Socket_{sx}", 0.025, (sx * 0.038, -0.092, 0.285), (1.0, 0.5, 1.0), m_void, parent=head_pivot, subsurf=0)
        add_sphere(f"EyeGlow_{sx}", 0.012, (sx * 0.038, -0.102, 0.285), (1.0, 0.5, 1.0), m_eye, parent=head_pivot, subsurf=0)

    for side, s in [("ArmLPivot", -1), ("ArmRPivot", 1)]:
        arm_p = make_pivot(side, (s * 0.22, 0, 1.76), parent=root)
        create_tapered_limb(f"Arm_{side}", 0.042, 0.022, 0.92, m_shadow, parent=arm_p)

    for side, s in [("LegLPivot", -1), ("LegRPivot", 1)]:
        leg_p = make_pivot(side, (s * 0.09, 0, 1.08), parent=root)
        create_tapered_limb(f"Leg_{side}", 0.058, 0.035, 1.06, m_shadow, parent=leg_p)

    export_glb("monster_tall.glb")


def build_crawler():
    clear_scene()
    m_skin = make_mat("PaleCrawler", (0.64, 0.58, 0.54), roughness=0.42)
    m_void = make_mat("MawVoid", (0.02, 0.01, 0.01), roughness=0.95)
    m_eye = make_mat("RedEye", (1.0, 0.08, 0.05), roughness=0.1, emission=(1.0, 0.08, 0.05), emission_strength=6.0)

    root = make_pivot("CharacterRoot", (0, 0, 0))
    # Low horizontal torso facing -Y (+Z in Three.js)
    add_sphere("Torso", 0.21, (0, 0.05, 0.34), (0.88, 1.68, 0.65), m_skin, parent=root, subsurf=2)
    head_pivot = make_pivot("HeadPivot", (0, -0.30, 0.36), parent=root)
    add_sphere("Head", 0.135, (0, -0.06, 0.02), (0.88, 1.02, 0.92), m_skin, parent=head_pivot, subsurf=2)
    add_sphere("Maw", 0.065, (0, -0.15, -0.02), (0.85, 0.5, 0.7), m_void, parent=head_pivot, subsurf=1)
    for sx in (-1, 1):
        add_sphere(f"EyeGlow_{sx}", 0.018, (sx * 0.048, -0.16, 0.05), (1.0, 0.6, 1.0), m_eye, parent=head_pivot, subsurf=0)

    # 4 splayed limbs
    for sy, name_y in [(-0.22, "F"), (0.24, "B")]:
        for sx, name_x in [(-1, "L"), (1, "R")]:
            limb_p = make_pivot(f"Limb{name_y}{name_x}", (sx * 0.16, sy, 0.34), parent=root)
            create_tapered_limb(f"Upper_{name_y}{name_x}", 0.042, 0.024, 0.42, m_skin, parent=limb_p, loc=(sx * 0.12, 0, 0))

    export_glb("monster_crawler.glb")


if __name__ == "__main__":
    # 5 Clean Diverse Human Residents
    build_resident("resident_office.glb", (0.12, 0.14, 0.19), (0.09, 0.10, 0.13), (0.76, 0.59, 0.49), (0.09, 0.07, 0.05), "short", has_tie=True)
    build_resident("resident_hoodie.glb", (0.20, 0.28, 0.36), (0.13, 0.16, 0.22), (0.68, 0.51, 0.42), (0.18, 0.24, 0.32), "hood")
    build_resident("resident_coat.glb", (0.44, 0.34, 0.24), (0.11, 0.11, 0.13), (0.82, 0.66, 0.57), (0.14, 0.09, 0.06), "bob", has_scarf=True)
    build_resident("resident_sweater.glb", (0.42, 0.15, 0.16), (0.14, 0.15, 0.18), (0.79, 0.62, 0.51), (0.26, 0.18, 0.11), "short")
    build_resident("resident_jacket.glb", (0.16, 0.26, 0.18), (0.12, 0.12, 0.14), (0.62, 0.44, 0.35), (0.35, 0.14, 0.14), "beanie")

    # 3 Distinct Monsters
    build_mimic_form()
    build_tall_stalker()
    build_crawler()
