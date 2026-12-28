"""
Custom articulated Blender 5.x character & horror monster generator for SON ASANSÖR.
Uses bmesh anatomical shaping, proper -Y forward orientation (+Z in Three.js),
and joint-pivoted hierarchy (Torso, HeadPivot, ArmLPivot, ArmRPivot, LegLPivot, LegRPivot)
so Three.js animates limbs cleanly from shoulders/hips/neck.

Run: /opt/homebrew/bin/blender --background --python scripts/generate_custom_characters.py
"""
import math
import os
import bpy
import bmesh
from mathutils import Vector

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.65, metallic=0.05, emission=None, emission_strength=0.0, bump_strength=0.06):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if bump_strength > 0:
        noise = nodes.new(type="ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 32.0
        noise.inputs["Detail"].default_value = 5.0
        bump = nodes.new(type="ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        links.new(noise.outputs["Fac"], bump.inputs["Height"])
        links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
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
    """Creates a limb mesh extending downward from (0,0,0) to (0,0,-length) so parent pivot is the joint."""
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
        # Slight muscle bulge around t=0.35
        bulge = 1.0 + 0.12 * math.sin(t * math.pi)
        r = (r_top * (1 - t) + r_bot * t) * bulge
        ring = []
        for s in range(segs):
            ang = (s / segs) * 2 * math.pi
            ring.append(bm.verts.new((math.cos(ang) * r, math.sin(ang) * r * 0.92, z)))
        verts_rings.append(ring)

    for i in range(rings):
        for s in range(segs):
            s_next = (s + 1) % segs
            bm.faces.new([verts_rings[i][s], verts_rings[i][s_next], verts_rings[i + 1][s_next], verts_rings[i + 1][s]])

    # Cap top and bottom
    bm.faces.new(list(reversed(verts_rings[0])))
    bm.faces.new(verts_rings[-1])
    bm.to_mesh(mesh)
    bm.free()

    obj.data.materials.append(mat)
    set_smooth(obj, subsurf)
    return obj


def create_torso_mesh(name, w_shoulder, w_waist, w_hip, depth, height, mat, parent=None, loc=(0, 0, 0)):
    """Anatomical sculpted torso from hip (z=0) up to shoulders (z=height)."""
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    if parent:
        obj.parent = parent

    bm = bmesh.new()
    # Profile from hip (t=0) -> waist (t=0.35) -> chest (t=0.75) -> shoulders (t=0.92) -> neck base (t=1.0)
    profile = [
        (0.00, w_hip, depth * 0.95),
        (0.35, w_waist, depth * 0.85),
        (0.72, w_shoulder * 0.96, depth * 1.05),
        (0.92, w_shoulder, depth * 0.88),
        (1.00, w_shoulder * 0.36, depth * 0.55),
    ]
    segs = 16
    rings = []
    for t, rx, ry in profile:
        z = t * height
        ring = []
        for s in range(segs):
            ang = (s / segs) * 2 * math.pi
            # Flatten back slightly, round chest forward (-Y)
            y_val = math.sin(ang) * ry
            if y_val < 0 and t > 0.5:
                y_val *= 1.12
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


def build_sculpted_head(head_pivot, m_skin, m_hair, m_eye_white, m_pupil, m_lip, hair_style="short"):
    # Neck
    create_tapered_limb("Neck", 0.052, 0.058, 0.11, m_skin, parent=head_pivot, loc=(0, 0, 0.09), subsurf=1)
    # Cranium + Jaw (facing -Y!)
    add_sphere("Skull", 0.108, (0, 0.01, 0.18), (0.86, 0.98, 1.06), m_skin, parent=head_pivot, subsurf=2)
    add_sphere("Jaw", 0.072, (0, -0.025, 0.125), (0.82, 0.95, 0.92), m_skin, parent=head_pivot, subsurf=1)
    # Brow ridge & nose (pointing -Y)
    add_box("Nose", (0.024, 0.036, 0.045), (0, -0.105, 0.172), m_skin, parent=head_pivot, rot=(0.25, 0, 0), bevel=0.006)
    # Ears
    add_sphere("EarL", 0.024, (-0.095, 0.01, 0.175), (0.35, 0.7, 1.1), m_skin, parent=head_pivot, subsurf=0)
    add_sphere("EarR", 0.024, (0.095, 0.01, 0.175), (0.35, 0.7, 1.1), m_skin, parent=head_pivot, subsurf=0)
    # Eyes (sclera + dark pupil facing -Y)
    for sx in (-1, 1):
        add_sphere(f"Sclera_{sx}", 0.017, (sx * 0.036, -0.092, 0.19), (1.0, 0.55, 0.85), m_eye_white, parent=head_pivot, subsurf=0)
        add_sphere(f"Pupil_{sx}", 0.009, (sx * 0.036, -0.101, 0.19), (1.0, 0.4, 1.0), m_pupil, parent=head_pivot, subsurf=0)
    # Mouth
    add_box("Mouth", (0.048, 0.012, 0.01), (0, -0.092, 0.128), m_lip, parent=head_pivot, bevel=0.003)

    # Hair
    if hair_style == "short":
        add_sphere("HairTop", 0.114, (0, 0.02, 0.205), (0.90, 1.02, 0.88), m_hair, parent=head_pivot, subsurf=1)
    elif hair_style == "bob":
        add_sphere("HairBob", 0.122, (0, 0.025, 0.195), (0.95, 1.05, 1.05), m_hair, parent=head_pivot, subsurf=1)
        add_box("HairSideL", (0.035, 0.09, 0.15), (-0.095, 0.01, 0.145), m_hair, parent=head_pivot, bevel=0.01)
        add_box("HairSideR", (0.035, 0.09, 0.15), (0.095, 0.01, 0.145), m_hair, parent=head_pivot, bevel=0.01)
    elif hair_style == "hood":
        add_sphere("Hood", 0.135, (0, 0.035, 0.19), (0.98, 1.12, 1.12), m_hair, parent=head_pivot, subsurf=1)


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


def build_resident(filename, coat_col, pants_col, skin_col, hair_col, hair_style="short", has_tie=False):
    clear_scene()
    m_coat = make_mat("Coat", coat_col, roughness=0.78)
    m_shirt = make_mat("Shirt", (0.86, 0.86, 0.88), roughness=0.7)
    m_tie = make_mat("Tie", (0.45, 0.08, 0.08), roughness=0.55)
    m_pants = make_mat("Pants", pants_col, roughness=0.82)
    m_skin = make_mat("Skin", skin_col, roughness=0.55, bump_strength=0.02)
    m_hair = make_mat("Hair", hair_col, roughness=0.85)
    m_white = make_mat("EyeWhite", (0.92, 0.92, 0.92), roughness=0.2, bump_strength=0)
    m_pupil = make_mat("Pupil", (0.04, 0.04, 0.05), roughness=0.1, bump_strength=0)
    m_lip = make_mat("Lip", (0.45, 0.25, 0.23), roughness=0.6, bump_strength=0)
    m_shoe = make_mat("Shoe", (0.06, 0.05, 0.05), roughness=0.45)

    root = make_pivot("CharacterRoot", (0, 0, 0))
    # Torso from hip (z=0.86) to shoulder (z=1.46)
    create_torso_mesh("Torso", 0.21, 0.155, 0.175, 0.125, 0.60, m_coat, parent=root, loc=(0, 0, 0.86))

    if has_tie:
        add_box("ShirtFront", (0.09, 0.03, 0.24), (0, -0.115, 1.32), m_shirt, parent=root, bevel=0.005)
        add_box("Tie", (0.028, 0.02, 0.26), (0, -0.132, 1.28), m_tie, parent=root, bevel=0.003)

    head_pivot = make_pivot("HeadPivot", (0, 0, 1.46), parent=root)
    build_sculpted_head(head_pivot, m_skin, m_hair, m_white, m_pupil, m_lip, hair_style=hair_style)

    # Articulated Arms (pivoting at shoulder z=1.40)
    for side, s in [("ArmLPivot", -1), ("ArmRPivot", 1)]:
        arm_p = make_pivot(side, (s * 0.225, 0, 1.40), parent=root)
        create_tapered_limb(f"Sleeve_{side}", 0.056, 0.042, 0.50, m_coat, parent=arm_p)
        add_sphere(f"Hand_{side}", 0.036, (0, -0.01, -0.54), (0.75, 0.95, 1.25), m_skin, parent=arm_p, subsurf=1)

    # Articulated Legs (pivoting at hip z=0.88)
    for side, s in [("LegLPivot", -1), ("LegRPivot", 1)]:
        leg_p = make_pivot(side, (s * 0.095, 0, 0.88), parent=root)
        create_tapered_limb(f"Leg_{side}", 0.078, 0.048, 0.82, m_pants, parent=leg_p)
        add_box(f"Shoe_{side}", (0.09, 0.19, 0.065), (0, -0.035, -0.84), m_shoe, parent=leg_p, bevel=0.012)

    export_glb(filename)


def build_mimic_form():
    clear_scene()
    m_flesh = make_mat("CorpseSkin", (0.46, 0.44, 0.42), roughness=0.45, bump_strength=0.1)
    m_coat = make_mat("TatteredSuit", (0.08, 0.08, 0.09), roughness=0.9)
    m_void = make_mat("MawVoid", (0.01, 0.01, 0.01), roughness=0.95, bump_strength=0)
    m_teeth = make_mat("Teeth", (0.85, 0.82, 0.72), roughness=0.3, bump_strength=0)
    m_eye = make_mat("CrimsonEye", (1.0, 0.06, 0.04), roughness=0.1, emission=(1.0, 0.06, 0.04), emission_strength=6.0, bump_strength=0)

    root = make_pivot("CharacterRoot", (0, 0, 0))
    create_torso_mesh("Torso", 0.22, 0.13, 0.16, 0.12, 0.66, m_coat, parent=root, loc=(0, 0, 0.90))

    head_pivot = make_pivot("HeadPivot", (0, -0.03, 1.56), parent=root)
    create_tapered_limb("Neck", 0.045, 0.055, 0.16, m_flesh, parent=head_pivot, loc=(0, 0, 0.14))
    add_sphere("Skull", 0.115, (0, -0.01, 0.23), (0.82, 0.98, 1.18), m_flesh, parent=head_pivot, subsurf=2)
    # Huge unhinged gaping black jaw
    add_sphere("GapingMaw", 0.078, (0, -0.085, 0.145), (0.72, 0.65, 1.25), m_void, parent=head_pivot, subsurf=1)
    # Sharp teeth row
    for tx in (-0.032, -0.016, 0, 0.016, 0.032):
        add_box(f"ToothU_{tx}", (0.008, 0.008, 0.022), (tx, -0.12, 0.185), m_teeth, parent=head_pivot, bevel=0.001)
        add_box(f"ToothL_{tx}", (0.008, 0.008, 0.020), (tx, -0.115, 0.105), m_teeth, parent=head_pivot, bevel=0.001)
    # Hollow sockets + glowing crimson pupils
    for sx in (-1, 1):
        add_sphere(f"Socket_{sx}", 0.026, (sx * 0.04, -0.095, 0.255), (1.0, 0.5, 1.0), m_void, parent=head_pivot, subsurf=0)
        add_sphere(f"EyeGlow_{sx}", 0.012, (sx * 0.04, -0.106, 0.255), (1.0, 0.5, 1.0), m_eye, parent=head_pivot, subsurf=0)

    # Long clawed arms
    for side, s in [("ArmLPivot", -1), ("ArmRPivot", 1)]:
        arm_p = make_pivot(side, (s * 0.23, 0, 1.50), parent=root)
        create_tapered_limb(f"Arm_{side}", 0.048, 0.032, 0.68, m_flesh, parent=arm_p)
        for c in (-0.018, 0, 0.018):
            create_tapered_limb(f"Claw_{side}_{c}", 0.007, 0.001, 0.14, m_void, parent=arm_p, loc=(c, -0.02, -0.66), subsurf=0)

    # Long thin legs
    for side, s in [("LegLPivot", -1), ("LegRPivot", 1)]:
        leg_p = make_pivot(side, (s * 0.095, 0, 0.92), parent=root)
        create_tapered_limb(f"Leg_{side}", 0.068, 0.038, 0.90, m_coat, parent=leg_p)

    export_glb("monster_mimic_form.glb")


def build_tall_stalker():
    clear_scene()
    m_shadow = make_mat("ShadowBody", (0.03, 0.03, 0.04), roughness=0.88)
    m_mask = make_mat("PaleFace", (0.72, 0.70, 0.68), roughness=0.5, bump_strength=0.05)
    m_void = make_mat("Void", (0.01, 0.01, 0.01), roughness=0.95, bump_strength=0)
    m_eye = make_mat("WhiteEye", (1.0, 1.0, 1.0), roughness=0.1, emission=(0.9, 0.96, 1.0), emission_strength=6.5, bump_strength=0)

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


if __name__ == "__main__":
    # 3 Realistic Human Residents
    build_resident("resident_office.glb", (0.12, 0.14, 0.18), (0.09, 0.10, 0.13), (0.76, 0.59, 0.49), (0.09, 0.07, 0.05), "short", True)
    build_resident("resident_hoodie.glb", (0.20, 0.28, 0.36), (0.13, 0.16, 0.22), (0.68, 0.51, 0.42), (0.18, 0.24, 0.32), "hood", False)
    build_resident("resident_coat.glb", (0.42, 0.33, 0.24), (0.11, 0.11, 0.13), (0.82, 0.66, 0.57), (0.12, 0.08, 0.06), "bob", False)

    # Terrifying Monsters
    build_mimic_form()
    build_tall_stalker()
