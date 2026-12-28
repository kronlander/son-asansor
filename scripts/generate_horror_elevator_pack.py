"""
Generates high-detail stylized horror characters, monsters, and elevator/corridor props
into public/models/ using Blender 5.x (subdivision, smooth shading, organic displacement).
Run: /opt/homebrew/bin/blender --background --python scripts/generate_horror_elevator_pack.py
"""
import math
import os
import bpy

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.65, metallic=0.05, emission=None, emission_strength=0.0):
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

    # Subtle surface bump for organic/worn feel
    noise = nodes.new(type="ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 22.0
    noise.inputs["Detail"].default_value = 5.0
    bump = nodes.new(type="ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.08
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def smooth(obj, levels=2):
    for p in obj.data.polygons:
        p.use_smooth = True
    if levels > 0:
        sub = obj.modifiers.new("Subsurf", "SUBSURF")
        sub.levels = levels
        sub.render_levels = levels


def assign(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def export_all(filename):
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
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
    print("[EXPORTED]", path)


def add_capsule_limb(name, r1, r2, length, loc, rot, mat, levels=2):
    bpy.ops.mesh.primitive_cylinder_add(vertices=14, radius=r1, depth=length, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    smooth(obj, levels)
    assign(obj, mat)
    return obj


def add_sphere(name, r, loc, scale=(1, 1, 1), mat=None, levels=2):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=r, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    smooth(obj, levels)
    if mat:
        assign(obj, mat)
    return obj


def build_human(filename, coat_rgb, skin_rgb, hair_rgb):
    clear()
    m_coat = make_mat("Coat", coat_rgb, roughness=0.82)
    m_pants = make_mat("Pants", (0.09, 0.10, 0.13), roughness=0.88)
    m_skin = make_mat("Skin", skin_rgb, roughness=0.62)
    m_hair = make_mat("Hair", hair_rgb, roughness=0.9)
    m_eye = make_mat("Eye", (0.04, 0.04, 0.05), roughness=0.2)
    m_boot = make_mat("Boot", (0.05, 0.04, 0.04), roughness=0.5)

    # Torso & coat skirt
    add_sphere("Torso", 0.22, (0, 0, 1.15), (1.05, 0.72, 1.65), m_coat)
    add_capsule_limb("CoatLower", 0.23, 0.26, 0.42, (0, 0, 0.86), (0, 0, 0), m_coat, 1)
    # Collar
    add_sphere("Collar", 0.14, (0, 0, 1.44), (1.1, 0.85, 0.45), m_coat, 1)
    # Neck
    add_capsule_limb("Neck", 0.055, 0.06, 0.14, (0, 0, 1.50), (0, 0, 0), m_skin, 1)
    # Sculpted Head
    add_sphere("Head", 0.125, (0, 0.01, 1.64), (0.88, 0.96, 1.12), m_skin, 2)
    # Nose
    add_sphere("Nose", 0.022, (0, 0.12, 1.63), (0.7, 1.1, 1.2), m_skin, 1)
    # Hair cap
    add_sphere("Hair", 0.132, (0, -0.015, 1.68), (0.94, 1.0, 0.92), m_hair, 2)
    # Eyes
    add_sphere("EyeL", 0.016, (-0.042, 0.105, 1.66), (1, 0.6, 1), m_eye, 1)
    add_sphere("EyeR", 0.016, (0.042, 0.105, 1.66), (1, 0.6, 1), m_eye, 1)

    # Arms & Hands
    for s in (-1, 1):
        add_capsule_limb(f"ArmU_{s}", 0.058, 0.05, 0.34, (s * 0.24, 0, 1.24), (0.08, s * 0.15, 0), m_coat)
        add_capsule_limb(f"ArmL_{s}", 0.048, 0.04, 0.30, (s * 0.27, 0.04, 0.96), (-0.2, 0, 0), m_coat)
        add_sphere(f"Hand_{s}", 0.042, (s * 0.27, 0.07, 0.79), (0.8, 1.1, 1.3), m_skin, 1)

    # Legs & Boots
    for s in (-1, 1):
        add_capsule_limb(f"LegU_{s}", 0.082, 0.07, 0.44, (s * 0.10, 0, 0.62), (0, 0, 0), m_pants)
        add_capsule_limb(f"LegL_{s}", 0.065, 0.052, 0.42, (s * 0.10, 0, 0.24), (0, 0, 0), m_pants)
        add_sphere(f"Boot_{s}", 0.068, (s * 0.10, 0.04, 0.045), (0.85, 1.55, 0.65), m_boot, 1)

    export_all(filename)


def build_mimic(filename):
    clear()
    m_flesh = make_mat("MimicSkin", (0.48, 0.44, 0.41), roughness=0.55)
    m_coat = make_mat("TatteredCoat", (0.11, 0.11, 0.13), roughness=0.9)
    m_void = make_mat("Void", (0.01, 0.01, 0.01), roughness=0.95)
    m_eye = make_mat("RedEye", (0.95, 0.05, 0.05), roughness=0.1, emission=(1.0, 0.06, 0.04), emission_strength=4.5)

    # Hunched elongated torso
    add_sphere("Torso", 0.21, (0, -0.04, 1.24), (1.05, 0.72, 1.85), m_coat)
    # Bent neck & distorted skull
    add_capsule_limb("Neck", 0.048, 0.055, 0.22, (0, 0.08, 1.62), (-0.42, 0, 0), m_flesh)
    add_sphere("Head", 0.13, (0, 0.16, 1.76), (0.82, 0.95, 1.32), m_flesh, 2)
    # Gaping unhinged jaw
    add_sphere("Jaw", 0.085, (0, 0.20, 1.63), (0.68, 0.85, 1.15), m_void, 2)
    # Glowing red pinprick eyes
    add_sphere("EyeL", 0.02, (-0.045, 0.26, 1.80), (1, 0.7, 1), m_eye, 1)
    add_sphere("EyeR", 0.02, (0.045, 0.26, 1.80), (1, 0.7, 1), m_eye, 1)

    # Long gangly arms reaching forward
    for s in (-1, 1):
        add_capsule_limb(f"ArmU_{s}", 0.048, 0.04, 0.48, (s * 0.26, 0.12, 1.26), (-0.65, s * 0.1, 0), m_coat)
        add_capsule_limb(f"ArmL_{s}", 0.038, 0.028, 0.48, (s * 0.28, 0.38, 1.02), (-1.15, 0, 0), m_flesh)
        # Claws
        for c in (-0.02, 0, 0.02):
            add_capsule_limb(f"Claw_{s}_{c}", 0.008, 0.002, 0.11, (s * 0.28 + c, 0.58, 0.93), (-1.3, 0, 0), m_void, 1)

    # Thin legs
    for s in (-1, 1):
        add_capsule_limb(f"LegU_{s}", 0.068, 0.055, 0.52, (s * 0.11, -0.03, 0.68), (0.08, 0, 0), m_coat)
        add_capsule_limb(f"LegL_{s}", 0.052, 0.04, 0.48, (s * 0.11, 0.0, 0.24), (-0.05, 0, 0), m_coat)

    export_all(filename)


def build_crawler(filename):
    clear()
    m_skin = make_mat("PaleSkin", (0.58, 0.54, 0.50), roughness=0.45)
    m_eye = make_mat("Eye", (1.0, 0.1, 0.08), roughness=0.1, emission=(1.0, 0.08, 0.05), emission_strength=4.0)

    # Low horizontal ribbed torso
    add_sphere("Torso", 0.22, (0, 0, 0.32), (0.85, 1.65, 0.65), m_skin, 2)
    add_sphere("Head", 0.14, (0, 0.40, 0.36), (0.88, 1.05, 0.92), m_skin, 2)
    add_sphere("EyeL", 0.022, (-0.055, 0.51, 0.39), (1, 0.8, 1), m_eye, 1)
    add_sphere("EyeR", 0.022, (0.055, 0.51, 0.39), (1, 0.8, 1), m_eye, 1)

    # 4 splayed spider-like limbs
    for sy in (-0.25, 0.25):
        for sx in (-1, 1):
            add_capsule_limb(f"LimbU_{sx}_{sy}", 0.038, 0.028, 0.36, (sx * 0.26, sy, 0.34), (0, sx * 0.95, 0), m_skin)
            add_capsule_limb(f"LimbL_{sx}_{sy}", 0.026, 0.014, 0.38, (sx * 0.38, sy, 0.17), (0, sx * 0.15, 0), m_skin)

    export_all(filename)


def build_stalker(filename):
    clear()
    m_shadow = make_mat("PitchShadow", (0.02, 0.02, 0.03), roughness=0.92)
    m_eye = make_mat("WhiteEye", (1.0, 1.0, 1.0), roughness=0.1, emission=(0.9, 0.95, 1.0), emission_strength=5.5)

    # Towering 2.35m gaunt silhouette
    add_sphere("Torso", 0.19, (0, 0, 1.48), (0.95, 0.65, 2.2), m_shadow, 2)
    add_sphere("Head", 0.125, (0, 0.04, 2.08), (0.78, 0.88, 1.35), m_shadow, 2)
    add_sphere("EyeL", 0.02, (-0.042, 0.145, 2.11), (1, 0.6, 1), m_eye, 1)
    add_sphere("EyeR", 0.02, (0.042, 0.145, 2.11), (1, 0.6, 1), m_eye, 1)

    for s in (-1, 1):
        add_capsule_limb(f"Arm_{s}", 0.042, 0.025, 0.98, (s * 0.24, 0.03, 1.32), (-0.12, s * 0.06, 0), m_shadow)
        add_capsule_limb(f"Leg_{s}", 0.062, 0.042, 1.05, (s * 0.10, 0, 0.52), (0, 0, 0), m_shadow)

    export_all(filename)


def build_corridor_cage_lamp(filename):
    clear()
    m_iron = make_mat("RustIron", (0.12, 0.10, 0.09), roughness=0.6, metallic=0.85)
    m_bulb = make_mat("WarmBulb", (1.0, 0.85, 0.6), roughness=0.2, emission=(1.0, 0.82, 0.55), emission_strength=4.0)

    # Ceiling mount plate
    add_capsule_limb("Mount", 0.12, 0.12, 0.04, (0, 0, 0), (0, 0, 0), m_iron, 1)
    # Glowing bulb
    add_sphere("Bulb", 0.065, (0, 0, -0.09), (0.9, 0.9, 1.25), m_bulb, 1)
    # Wire cage rings
    for z in (-0.05, -0.10, -0.15):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.09, minor_radius=0.008, location=(0, 0, z))
        r = bpy.context.active_object
        assign(r, m_iron)
        smooth(r, 1)

    export_all(filename)


if __name__ == "__main__":
    build_human("horror_human_1.glb", (0.16, 0.22, 0.28), (0.68, 0.52, 0.44), (0.08, 0.06, 0.05))
    build_human("horror_human_2.glb", (0.28, 0.15, 0.14), (0.74, 0.58, 0.48), (0.18, 0.12, 0.08))
    build_mimic("horror_mimic.glb")
    build_crawler("horror_crawler.glb")
    build_stalker("horror_stalker.glb")
    build_corridor_cage_lamp("corridor_cage_lamp.glb")
