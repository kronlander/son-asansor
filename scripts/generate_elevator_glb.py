import bpy
import os

# Clear default scene
bpy.ops.wm.read_factory_settings(use_empty=True)

def make_mat(name, color, metallic=0.2, roughness=0.5, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat

mat_metal = make_mat("BoxMetal", (0.14, 0.16, 0.18, 1.0), metallic=0.82, roughness=0.38)
mat_inner = make_mat("InnerDark", (0.04, 0.04, 0.05, 1.0), metallic=0.3, roughness=0.7)
mat_copper = make_mat("Copper", (0.72, 0.36, 0.16, 1.0), metallic=0.9, roughness=0.25)
mat_red = make_mat("WarnRed", (0.9, 0.08, 0.05, 1.0), metallic=0.1, roughness=0.3, emission=(1.0, 0.1, 0.05, 1.0), emission_strength=2.5)
mat_amber = make_mat("WarnAmber", (0.95, 0.55, 0.05, 1.0), metallic=0.1, roughness=0.3, emission=(1.0, 0.55, 0.05, 1.0), emission_strength=1.8)

# Main steel cabinet
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
box = bpy.context.active_object
box.scale = (0.36, 0.48, 0.12)
box.data.materials.append(mat_metal)

# Recessed dark interior backing
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.045))
inner = bpy.context.active_object
inner.scale = (0.28, 0.38, 0.04)
inner.data.materials.append(mat_inner)

# 3 Breaker switches
for idx, x in enumerate([-0.08, 0.0, 0.08]):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0.04, 0.075))
    sw = bpy.context.active_object
    sw.scale = (0.045, 0.09, 0.03)
    sw.data.materials.append(mat_metal)

    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0.04, 0.098))
    lever = bpy.context.active_object
    lever.scale = (0.025, 0.025, 0.035)
    lever.rotation_euler = (0.35, 0, 0)
    lever.data.materials.append(mat_red if idx == 1 else mat_copper)

# Warning indicator bulbs at top
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.018, location=(-0.09, 0.18, 0.065))
b1 = bpy.context.active_object
b1.data.materials.append(mat_red)

bpy.ops.mesh.primitive_uv_sphere_add(radius=0.018, location=(0.09, 0.18, 0.065))
b2 = bpy.context.active_object
b2.data.materials.append(mat_amber)

# Conduit pipe coming out the top
bpy.ops.mesh.primitive_cylinder_add(radius=0.022, depth=0.35, location=(0, 0.4, 0))
pipe = bpy.context.active_object
pipe.data.materials.append(mat_metal)

out_path = "/Users/erdalalp/Downloads/korku/public/models/elevator_repair_box.glb"
os.makedirs(os.path.dirname(out_path), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB")
print("Exported:", out_path)
