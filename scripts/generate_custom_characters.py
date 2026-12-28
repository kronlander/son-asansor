"""
Authentic PS1 / Chilla's Art / Puppet Combo low-poly horror character generator.
Uses crisp flat/low-poly angular geometry (NO SUBSURF blobs) + UV-mapped 128x128
pixel-painted face & clothing textures with Closest (nearest-neighbor) filtering.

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


def make_pixel_face_image(name, skin_rgb, hair_rgb, eye_rgb=(0.08, 0.08, 0.1), bags=True, monster=False):
    w, h = 64, 64
    img = bpy.data.images.new(name, width=w, height=h)
    px = [0.0] * (w * h * 4)

    def set_px(x, y, r, g, b):
        if 0 <= x < w and 0 <= y < h:
            idx = (y * w + x) * 4
            px[idx] = r
            px[idx + 1] = g
            px[idx + 2] = b
            px[idx + 3] = 1.0

    # Fill base skin with subtle PS1 vertical shading
    for y in range(h):
        shade = 0.86 + 0.16 * (y / h)
        for x in range(w):
            # Cheekbone / jaw side shadow
            edge = abs(x - w / 2) / (w / 2)
            es = 1.0 - 0.22 * (edge ** 2)
            n = ((x * 13 + y * 7) % 5 - 2) * 0.012
            set_px(x, y, max(0, min(1, skin_rgb[0] * shade * es + n)),
                   max(0, min(1, skin_rgb[1] * shade * es + n)),
                   max(0, min(1, skin_rgb[2] * shade * es + n)))

    # Hairline at top (y = 48..63)
    for y in range(49, 64):
        for x in range(w):
            if y > 53 or abs(x - 32) > 20:
                set_px(x, y, *hair_rgb)

    if monster:
        # Hollow black sockets & glowing red pinpricks
        for ex in (20, 44):
            for y in range(32, 44):
                for x in range(ex - 6, ex + 7):
                    if (x - ex) ** 2 + (y - 38) ** 2 <= 32:
                        set_px(x, y, 0.03, 0.02, 0.02)
            for y in range(36, 40):
                for x in range(ex - 2, ex + 2):
                    set_px(x, y, 1.0, 0.08, 0.05)
        # Wide jagged bloody mouth
        for y in range(10, 25):
            for x in range(18, 46):
                if (x - 32) ** 2 / 196.0 + (y - 17) ** 2 / 56.0 <= 1.0:
                    if (y in (12, 22)) and (x % 4 < 2):
                        set_px(x, y, 0.85, 0.82, 0.72)  # Teeth
                    else:
                        set_px(x, y, 0.04, 0.01, 0.01)
    else:
        # Eyebrows (y = 42..44)
        for ex in (21, 43):
            for y in range(42, 45):
                for x in range(ex - 5, ex + 6):
                    set_px(x, y, hair_rgb[0] * 0.7, hair_rgb[1] * 0.7, hair_rgb[2] * 0.7)
        # Eye bags + sclera + iris + pupil
        for ex in (21, 43):
            if bags:
                for x in range(ex - 4, ex + 5):
                    set_px(x, 33, skin_rgb[0] * 0.65, skin_rgb[1] * 0.58, skin_rgb[2] * 0.58)
            for y in range(35, 40):
                for x in range(ex - 4, ex + 5):
                    set_px(x, y, 0.88, 0.88, 0.86)
            for y in range(35, 40):
                for x in range(ex - 2, ex + 2):
                    set_px(x, y, *eye_rgb)
            set_px(ex, 37, 0.02, 0.02, 0.02)

        # Nose shadow
        for y in range(25, 34):
            set_px(31, y, skin_rgb[0] * 0.72, skin_rgb[1] * 0.68, skin_rgb[2] * 0.68)
            set_px(32, y, skin_rgb[0] * 0.82, skin_rgb[1] * 0.78, skin_rgb[2] * 0.78)
        for x in range(29, 36):
            set_px(x, 24, skin_rgb[0] * 0.62, skin_rgb[1] * 0.55, skin_rgb[2] * 0.55)

        # Mouth / lips
        for x in range(25, 39):
            set_px(x, 16, skin_rgb[0] * 0.52, skin_rgb[1] * 0.35, skin_rgb[2] * 0.35)
            set_px(x, 15, skin_rgb[0] * 0.68, skin_rgb[1] * 0.45, skin_rgb[2] * 0.45)

    img.pixels = px
    img.pack()
    return img


def make_textured_mat(name, img, roughness=0.82):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.interpolation = "Closest"  # Crisp PS1 pixelation!
    links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def make_flat_mat(name, color, roughness=0.82, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_pivot(name, loc, parent=None):
    empty = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(empty)
    empty.location = loc
    if parent:
        empty.parent = parent
    return empty


def create_lowpoly_box(name, size, loc, mat, parent=None, taper_top=1.0, taper_bot=1.0):
    """Creates a crisp flat-shaded low-poly prism (8 verts) with optional taper."""
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    if parent:
        obj.parent = parent

    hx, hy, hz = size[0] / 2, size[1] / 2, size[2] / 2
    bm = bmesh.new()
    v0 = bm.verts.new((-hx * taper_bot, -hy * taper_bot, -hz))
    v1 = bm.verts.new((hx * taper_bot, -hy * taper_bot, -hz))
    v2 = bm.verts.new((hx * taper_bot, hy * taper_bot, -hz))
    v3 = bm.verts.new((-hx * taper_bot, hy * taper_bot, -hz))
    v4 = bm.verts.new((-hx * taper_top, -hy * taper_top, hz))
    v5 = bm.verts.new((hx * taper_top, -hy * taper_top, hz))
    v6 = bm.verts.new((hx * taper_top, hy * taper_top, hz))
    v7 = bm.verts.new((-hx * taper_top, hy * taper_top, hz))

    bm.faces.new([v0, v1, v5, v4])  # Front (-Y)
    bm.faces.new([v1, v2, v6, v5])  # Right
    bm.faces.new([v2, v3, v7, v6])  # Back
    bm.faces.new([v3, v0, v4, v7])  # Left
    bm.faces.new([v4, v5, v6, v7])  # Top
    bm.faces.new([v3, v2, v1, v0])  # Bottom

    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat)
    return obj


def create_ps1_head(name, loc, m_face, m_hair, parent=None, monster=False):
    """Creates a Chilla's Art / PS1 style angular head with UV-mapped front face."""
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    if parent:
        obj.parent = parent

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    # Angular cranium + tapered jaw
    w, d, h = 0.095, 0.105, 0.125
    b0 = bm.verts.new((-w * 0.72, -d * 0.85, -h))
    b1 = bm.verts.new((w * 0.72, -d * 0.85, -h))
    b2 = bm.verts.new((w * 0.78, d * 0.80, -h * 0.85))
    b3 = bm.verts.new((-w * 0.78, d * 0.80, -h * 0.85))

    t0 = bm.verts.new((-w, -d, h))
    t1 = bm.verts.new((w, -d, h))
    t2 = bm.verts.new((w, d, h * 0.95))
    t3 = bm.verts.new((-w, d, h * 0.95))

    f_front = bm.faces.new([b0, b1, t1, t0])  # Front (-Y)
    f_right = bm.faces.new([b1, b2, t2, t1])
    f_back = bm.faces.new([b2, b3, t3, t2])
    f_left = bm.faces.new([b3, b0, t0, t3])
    f_top = bm.faces.new([t0, t1, t2, t3])
    f_bot = bm.faces.new([b3, b2, b1, b0])

    # Map Front face to full (0..1, 0..1) of the 64x64 face texture; other faces to hair/skin edge
    uvs_front = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(f_front.loops, uvs_front):
        loop[uv_layer].uv = uv
    for f in (f_right, f_back, f_left, f_top):
        for loop in f.loops:
            loop[uv_layer].uv = (0.5, 0.95)  # Hair color corner
    for loop in f_bot.loops:
        loop[uv_layer].uv = (0.5, 0.05)  # Chin skin

    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(m_face)

    # Low-poly nose wedge
    create_lowpoly_box(f"{name}_Nose", (0.022, 0.026, 0.036), (0, -d * 0.98, -0.01), m_hair if monster else m_face, parent=obj, taper_top=0.4)
    return obj


def export_glb(filename):
    bpy.ops.object.select_all(action="SELECT")
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=False)
    print("[EXPORTED]", path)


def build_ps1_resident(filename, coat_col, pants_col, skin_col, hair_col, has_tie=False, has_hood=False):
    clear_scene()
    face_img = make_pixel_face_image(f"Face_{filename}", skin_col, hair_col)
    m_face = make_textured_mat("FaceMat", face_img, roughness=0.78)
    m_coat = make_flat_mat("Coat", coat_col, roughness=0.85)
    m_pants = make_flat_mat("Pants", pants_col, roughness=0.88)
    m_skin = make_flat_mat("Skin", skin_col, roughness=0.75)
    m_hair = make_flat_mat("Hair", hair_col, roughness=0.9)
    m_shirt = make_flat_mat("Shirt", (0.85, 0.85, 0.86), roughness=0.75)
    m_tie = make_flat_mat("Tie", (0.45, 0.07, 0.07), roughness=0.6)
    m_shoe = make_flat_mat("Shoe", (0.06, 0.06, 0.07), roughness=0.6)

    root = make_pivot("CharacterRoot", (0, 0, 0))
    # Angular PS1 Torso
    create_lowpoly_box("Torso", (0.36, 0.20, 0.58), (0, 0, 1.15), m_coat, parent=root, taper_top=1.12, taper_bot=0.88)
    if has_tie:
        create_lowpoly_box("Shirt", (0.10, 0.02, 0.22), (0, -0.105, 1.31), m_shirt, parent=root)
        create_lowpoly_box("Tie", (0.032, 0.015, 0.22), (0, -0.115, 1.28), m_tie, parent=root)

    head_p = make_pivot("HeadPivot", (0, 0, 1.46), parent=root)
    create_lowpoly_box("Neck", (0.085, 0.085, 0.10), (0, 0, 0.04), m_skin, parent=head_p)
    create_ps1_head("Head", (0, -0.01, 0.19), m_face, m_hair, parent=head_p)
    if has_hood:
        create_lowpoly_box("Hood", (0.22, 0.23, 0.26), (0, 0.015, 0.19), m_coat, parent=head_p)

    # Articulated Arms (origin at shoulder)
    for side, s in [("ArmLPivot", -1), ("ArmRPivot", 1)]:
        arm_p = make_pivot(side, (s * 0.23, 0, 1.40), parent=root)
        create_lowpoly_box(f"Upper_{side}", (0.095, 0.095, 0.48), (0, 0, -0.24), m_coat, parent=arm_p, taper_bot=0.78)
        create_lowpoly_box(f"Hand_{side}", (0.065, 0.065, 0.09), (0, 0, -0.51), m_skin, parent=arm_p, taper_bot=0.7)

    # Articulated Legs (origin at hip)
    for side, s in [("LegLPivot", -1), ("LegRPivot", 1)]:
        leg_p = make_pivot(side, (s * 0.095, 0, 0.86), parent=root)
        create_lowpoly_box(f"Leg_{side}", (0.125, 0.13, 0.78), (0, 0, -0.39), m_pants, parent=leg_p, taper_bot=0.75)
        create_lowpoly_box(f"Shoe_{side}", (0.095, 0.19, 0.065), (0, -0.03, -0.81), m_shoe, parent=leg_p)

    export_glb(filename)


def build_ps1_mimic():
    clear_scene()
    face_img = make_pixel_face_image("Face_Mimic", (0.45, 0.43, 0.41), (0.06, 0.05, 0.05), monster=True)
    m_face = make_textured_mat("MimicFace", face_img, roughness=0.55)
    m_coat = make_flat_mat("Tattered", (0.07, 0.07, 0.08), roughness=0.92)
    m_flesh = make_flat_mat("Flesh", (0.42, 0.40, 0.38), roughness=0.6)
    m_eye = make_flat_mat("EyeGlow", (1.0, 0.06, 0.04), roughness=0.1, emission=(1.0, 0.06, 0.04), emission_strength=6.5)

    root = make_pivot("CharacterRoot", (0, 0, 0))
    create_lowpoly_box("Torso", (0.38, 0.19, 0.64), (0, 0, 1.22), m_coat, parent=root, taper_top=1.18, taper_bot=0.75)
    head_p = make_pivot("HeadPivot", (0, -0.02, 1.56), parent=root)
    create_lowpoly_box("Neck", (0.07, 0.07, 0.14), (0, 0, 0.06), m_flesh, parent=head_p)
    create_ps1_head("Head", (0, -0.01, 0.22), m_face, m_flesh, parent=head_p, monster=True)
    # Emissive red eye pinpricks for bloom
    for sx in (-1, 1):
        create_lowpoly_box(f"EyeGlow_{sx}", (0.016, 0.01, 0.016), (sx * 0.036, -0.105, 0.24), m_eye, parent=head_p)

    for side, s in [("ArmLPivot", -1), ("ArmRPivot", 1)]:
        arm_p = make_pivot(side, (s * 0.24, 0, 1.52), parent=root)
        create_lowpoly_box(f"Arm_{side}", (0.08, 0.08, 0.68), (0, 0, -0.34), m_flesh, parent=arm_p, taper_bot=0.55)

    for side, s in [("LegLPivot", -1), ("LegRPivot", 1)]:
        leg_p = make_pivot(side, (s * 0.095, 0, 0.90), parent=root)
        create_lowpoly_box(f"Leg_{side}", (0.10, 0.10, 0.88), (0, 0, -0.44), m_coat, parent=leg_p, taper_bot=0.6)

    export_glb("monster_mimic_form.glb")


def build_ps1_tall():
    clear_scene()
    m_shadow = make_flat_mat("Shadow", (0.02, 0.02, 0.03), roughness=0.9)
    m_mask = make_flat_mat("Mask", (0.76, 0.74, 0.72), roughness=0.55)
    m_eye = make_flat_mat("WhiteEye", (1.0, 1.0, 1.0), roughness=0.1, emission=(0.9, 0.95, 1.0), emission_strength=6.5)

    root = make_pivot("CharacterRoot", (0, 0, 0))
    create_lowpoly_box("Torso", (0.36, 0.16, 0.78), (0, 0, 1.44), m_shadow, parent=root, taper_top=1.15, taper_bot=0.7)
    head_p = make_pivot("HeadPivot", (0, 0, 1.86), parent=root)
    create_lowpoly_box("Head", (0.17, 0.18, 0.28), (0, -0.01, 0.18), m_mask, parent=head_p, taper_bot=0.65)
    for sx in (-1, 1):
        create_lowpoly_box(f"Eye_{sx}", (0.018, 0.012, 0.018), (sx * 0.038, -0.10, 0.22), m_eye, parent=head_p)

    for side, s in [("ArmLPivot", -1), ("ArmRPivot", 1)]:
        arm_p = make_pivot(side, (s * 0.23, 0, 1.80), parent=root)
        create_lowpoly_box(f"Arm_{side}", (0.065, 0.065, 0.92), (0, 0, -0.46), m_shadow, parent=arm_p, taper_bot=0.5)

    for side, s in [("LegLPivot", -1), ("LegRPivot", 1)]:
        leg_p = make_pivot(side, (s * 0.09, 0, 1.06), parent=root)
        create_lowpoly_box(f"Leg_{side}", (0.09, 0.09, 1.06), (0, 0, -0.53), m_shadow, parent=leg_p, taper_bot=0.55)

    export_glb("monster_tall.glb")


if __name__ == "__main__":
    build_ps1_resident("resident_office.glb", (0.12, 0.13, 0.17), (0.08, 0.09, 0.12), (0.76, 0.59, 0.49), (0.08, 0.06, 0.05), has_tie=True)
    build_ps1_resident("resident_hoodie.glb", (0.20, 0.27, 0.35), (0.12, 0.15, 0.21), (0.68, 0.51, 0.42), (0.10, 0.08, 0.07), has_hood=True)
    build_ps1_resident("resident_coat.glb", (0.42, 0.33, 0.24), (0.10, 0.10, 0.12), (0.82, 0.66, 0.57), (0.16, 0.10, 0.06))
    build_ps1_resident("resident_sweater.glb", (0.40, 0.14, 0.15), (0.13, 0.14, 0.17), (0.79, 0.62, 0.51), (0.24, 0.17, 0.10))
    build_ps1_resident("resident_jacket.glb", (0.15, 0.24, 0.17), (0.11, 0.11, 0.13), (0.62, 0.44, 0.35), (0.07, 0.06, 0.06))
    build_ps1_mimic()
    build_ps1_tall()
