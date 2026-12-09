"""
Blender 5.2 LTS headless modeling & Draco GLB exporter for the Architectural Light Gallery.

Exports:
- /Users/tank/ai-works/porfilo-demo/public/models/gallery-hall.glb
- /Users/tank/ai-works/porfilo-demo/blender/gallery_preview.png

Coordinate convention:
- Blender Z-up, -Y is entrance/front (-> Three.js +Z), +Y is hero monolith wall (-> Three.js -Z).
- Floor is at Z = 0.0m (Three.js Y = 0.0m), Ceiling skylight at Z = 5.2m.
- 4 Exhibition Plinths sit in a balanced museum arc around the central reflecting water pool:
  * Plinth 0 (SEO 80x):      Blender (-3.2, -1.3, 0) -> Three.js (-3.2, 0, +1.3)
  * Plinth 1 (3D Engine):    Blender (-2.6, +2.3, 0) -> Three.js (-2.6, 0, -2.3)
  * Plinth 2 (SaaS Matrix):  Blender (+2.6, +2.3, 0) -> Three.js (+2.6, 0, -2.3)
  * Plinth 3 (Topology Viz): Blender (+3.2, -1.3, 0) -> Three.js (+3.2, 0, +1.3)
  Plinth top surface is at Z = 1.02m (Three.js Y = 1.02m) where interactive R3F sculptures float!
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler

OUTPUT_PATH = "/Users/tank/ai-works/porfilo-demo/public/models/gallery-hall.glb"
PREVIEW_PATH = "/Users/tank/ai-works/porfilo-demo/blender/gallery_preview.png"
os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
os.makedirs(os.path.dirname(PREVIEW_PATH), exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_smooth(obj):
    if obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def make_material(name, base_color, roughness=0.5, metallic=0.0, emission=None, emission_strength=0.0, coat=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    if hasattr(mat, "use_nodes"):
        mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs and coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def assign_mat(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def add_bevel(obj, width=0.02, segments=3):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(30)
    return mod


def apply_modifiers(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    for mod in list(obj.modifiers):
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except RuntimeError:
            pass
    obj.select_set(False)


def make_box(name, size, location, mat, col, bevel=0.018, segments=2, rotation=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    col.objects.link(obj)
    assign_mat(obj, mat)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=segments)
        apply_modifiers(obj)
    set_smooth(obj)
    return obj


def make_cylinder(name, radius, depth, location, mat, col, vertices=36, bevel=0.01, rotation=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=vertices,
        radius1=radius,
        radius2=radius,
        depth=depth,
    )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    col.objects.link(obj)
    assign_mat(obj, mat)
    if bevel > 0:
        add_bevel(obj, width=bevel, segments=2)
        apply_modifiers(obj)
    set_smooth(obj)
    return obj


def make_uv_screen_quad(name, width, height, location, rotation, mat, col):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    v0 = bm.verts.new((-width * 0.5, 0.0, -height * 0.5))
    v1 = bm.verts.new((width * 0.5, 0.0, -height * 0.5))
    v2 = bm.verts.new((width * 0.5, 0.0, height * 0.5))
    v3 = bm.verts.new((-width * 0.5, 0.0, height * 0.5))
    face = bm.faces.new((v0, v1, v2, v3))
    for loop, uv in zip(face.loops, [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]):
        loop[uv_layer].uv = uv
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    col.objects.link(obj)
    assign_mat(obj, mat)
    return obj


def create_gallery_palette():
    return {
        "travertine": make_material("Mat_Travertine", (0.58, 0.55, 0.50), roughness=0.68, metallic=0.0),
        "concrete_dark": make_material("Mat_Concrete_Dark", (0.14, 0.155, 0.18), roughness=0.72, metallic=0.05),
        "floor_stone": make_material("Mat_Floor_Stone", (0.20, 0.21, 0.23), roughness=0.28, metallic=0.08, coat=0.35),
        "plinth_stone": make_material("Mat_Plinth_Stone", (0.26, 0.27, 0.29), roughness=0.38, metallic=0.12, coat=0.2),
        "brass": make_material("Mat_Gallery_Brass", (0.78, 0.58, 0.24), roughness=0.24, metallic=0.94),
        "dark_steel": make_material("Mat_Gallery_Steel", (0.06, 0.07, 0.085), roughness=0.45, metallic=0.78),
        "walnut": make_material("Mat_Gallery_Walnut", (0.18, 0.11, 0.07), roughness=0.44, metallic=0.0, coat=0.15),
        "water": make_material("Mat_Reflecting_Water", (0.02, 0.045, 0.068), roughness=0.04, metallic=0.35, coat=1.0),
        "warm_led": make_material("Mat_Gallery_LED", (1.0, 0.78, 0.42), roughness=0.2, emission=(1.0, 0.72, 0.34), emission_strength=3.2),
        "screen_placeholder": make_material("Mat_Gallery_Screen", (0.04, 0.08, 0.12), roughness=0.16, emission=(0.08, 0.16, 0.24), emission_strength=0.6),
    }


def build_gallery_hall(col, mats):
    # 1. Expansive Architectural Honed Stone Floor (Z = 0.0)
    make_box("Gallery_Floor", (15.0, 15.0, 0.16), (0.0, 0.0, -0.08), mats["floor_stone"], col, bevel=0.0)

    # Geometric inlaid brass floor pathways connecting entrance, pool & plinths
    inlay_specs = [
        ((0.0, -4.4, 0.002), (0.035, 4.6, 0.004)),
        ((0.0, 4.3, 0.002), (0.035, 3.6, 0.004)),
        ((-3.2, 0.5, 0.002), (0.028, 7.6, 0.004)),
        ((3.2, 0.5, 0.002), (0.028, 7.6, 0.004)),
        ((0.0, -1.3, 0.002), (7.6, 0.028, 0.004)),
        ((0.0, 2.3, 0.002), (7.6, 0.028, 0.004)),
    ]
    bm_inlay = bmesh.new()
    for loc, sz in inlay_specs:
        ret = bmesh.ops.create_cube(bm_inlay, size=1.0)
        for v in ret["verts"]:
            v.co.x = loc[0] + v.co.x * sz[0]
            v.co.y = loc[1] + v.co.y * sz[1]
            v.co.z = loc[2] + v.co.z * sz[2]
    bmesh.ops.recalc_face_normals(bm_inlay, faces=bm_inlay.faces)
    inlay_m = bpy.data.meshes.new("Floor_Inlay_Brass")
    bm_inlay.to_mesh(inlay_m)
    bm_inlay.free()
    inlay_o = bpy.data.objects.new("Floor_Inlay_Brass", inlay_m)
    col.objects.link(inlay_o)
    assign_mat(inlay_o, mats["brass"])

    # 2. Central Architectural Reflecting Water Pool (X=0, Y=0.45)
    pool_y = 0.45
    pool_w, pool_d = 2.60, 2.60
    # Low beveled dark-stone coping rim around pool
    rim_t, rim_h = 0.14, 0.085
    make_box("Pool_Rim_N", (pool_w + rim_t * 2, rim_t, rim_h), (0, pool_y + pool_d * 0.5 + rim_t * 0.5, rim_h * 0.5), mats["concrete_dark"], col, bevel=0.015)
    make_box("Pool_Rim_S", (pool_w + rim_t * 2, rim_t, rim_h), (0, pool_y - pool_d * 0.5 - rim_t * 0.5, rim_h * 0.5), mats["concrete_dark"], col, bevel=0.015)
    make_box("Pool_Rim_W", (rim_t, pool_d, rim_h), (-pool_w * 0.5 - rim_t * 0.5, pool_y, rim_h * 0.5), mats["concrete_dark"], col, bevel=0.015)
    make_box("Pool_Rim_E", (rim_t, pool_d, rim_h), (pool_w * 0.5 + rim_t * 0.5, pool_y, rim_h * 0.5), mats["concrete_dark"], col, bevel=0.015)
    make_box("Reflecting_Water", (pool_w, pool_d, 0.03), (0, pool_y, 0.042), mats["water"], col, bevel=0.0)
    # Subtle brass inner accent rim
    make_box("Pool_Center_Marker", (0.28, 0.28, 0.075), (0, pool_y, 0.038), mats["brass"], col, bevel=0.008, rotation=(0, 0, math.radians(45)))

    # 3. Hero Monolith Feature Wall at North End (Y = +6.4 -> Three.js Z = -6.4)
    make_box("Gallery_Hero_Wall", (14.4, 0.42, 5.4), (0.0, 6.65, 2.7), mats["travertine"], col, bevel=0.025)
    # Recessed dark steel monolith surround
    make_box("Gallery_Hero_Frame", (5.92, 0.14, 2.86), (0.0, 6.40, 2.35), mats["dark_steel"], col, bevel=0.02)
    make_uv_screen_quad(
        "Gallery_Hero_Screen",
        width=5.60,
        height=2.56,
        location=(0.0, 6.32, 2.35),
        rotation=(0.0, 0.0, 0.0),
        mat=mats["screen_placeholder"],
        col=col,
    )
    # Subtle warm cove lighting strip under hero wall
    make_box("Hero_Wall_LED", (5.80, 0.05, 0.04), (0.0, 6.36, 0.86), mats["warm_led"], col, bevel=0.005)

    # 4. Left & Right Monumental Architectural Colonnades + Arched Ceiling Ribs
    col_ys = [-4.2, -1.6, 1.0, 3.6, 6.0]
    for side, sx in (("Left", -6.2), ("Right", 6.2)):
        # Outer enclosing museum side wall behind colonnade
        make_box(f"Gallery_OuterWall_{side}", (0.35, 14.4, 5.4), (sx + (-0.95 if side == "Left" else 0.95), 0.2, 2.7), mats["concrete_dark"], col, bevel=0.0)
        # Continuous top entablature beam
        make_box(f"Gallery_Beam_{side}", (0.55, 13.8, 0.50), (sx, 0.4, 4.95), mats["travertine"], col, bevel=0.02)
        for idx, cy in enumerate(col_ys):
            # Sculpted architectural pilaster column
            make_box(f"Column_{side}_{idx}", (0.48, 0.48, 4.70), (sx, cy, 2.35), mats["travertine"], col, bevel=0.022)
            # Brass collar base trim
            make_box(f"Column_Base_{side}_{idx}", (0.56, 0.56, 0.10), (sx, cy, 0.05), mats["dark_steel"], col, bevel=0.01)
            # Subtle warm floor uplight strip at column foot
            inward = 0.30 if side == "Left" else -0.30
            make_box(f"Column_LED_{side}_{idx}", (0.06, 0.32, 0.025), (sx + inward, cy, 0.014), mats["warm_led"], col, bevel=0.004)

    # Overhead Monumental Transverse Beams & Slatted Skylight Louvers (merged for low draw calls!)
    for idx, cy in enumerate(col_ys):
        make_box(f"Ceiling_Beam_{idx}", (12.6, 0.38, 0.46), (0.0, cy, 5.15), mats["travertine"], col, bevel=0.02)

    bm_louvers = bmesh.new()
    for i in range(18):
        ly = -4.0 + i * 0.56
        ret = bmesh.ops.create_cube(bm_louvers, size=1.0)
        for v in ret["verts"]:
            # Slightly angled architectural skylight blades catching sunbeams
            x_s = v.co.x * 11.6
            y_s = v.co.y * 0.06
            z_s = v.co.z * 0.28
            # Tilt louver 18 deg around X
            ang = math.radians(18)
            yr = y_s * math.cos(ang) - z_s * math.sin(ang)
            zr = y_s * math.sin(ang) + z_s * math.cos(ang)
            v.co.x = x_s
            v.co.y = ly + yr
            v.co.z = 5.36 + zr
    bmesh.ops.recalc_face_normals(bm_louvers, faces=bm_louvers.faces)
    louver_m = bpy.data.meshes.new("Skylight_Louvers")
    bm_louvers.to_mesh(louver_m)
    bm_louvers.free()
    louver_o = bpy.data.objects.new("Skylight_Louvers", louver_m)
    col.objects.link(louver_o)
    assign_mat(louver_o, mats["travertine"])

    # Side ceiling soffits framing the central skylight aperture
    for side, sx in (("Left", -6.55), ("Right", 6.55)):
        make_box(f"Ceiling_Soffit_{side}", (1.50, 14.4, 0.32), (sx, 0.2, 5.36), mats["travertine"], col, bevel=0.0)

    # 5. Four Sculpted Museum Exhibition Plinths (Top surface at Z = 1.02m)
    plinth_specs = [
        # (index, x, y, yaw_deg facing toward central aisle/viewer)
        (0, -3.2, -1.3, 28),
        (1, -2.6, 2.3, 18),
        (2, 2.6, 2.3, -18),
        (3, 3.2, -1.3, -28),
    ]
    for idx, px, py, yaw_deg in plinth_specs:
        yaw = math.radians(yaw_deg)
        ym = Euler((0, 0, yaw), "XYZ").to_matrix()
        origin = Vector((px, py, 0.0))

        # Stepped architectural base + main honed plinth + brass display crown
        make_box(f"Plinth_Foot_{idx}", (1.06, 1.06, 0.08), origin + Vector((0, 0, 0.04)), mats["dark_steel"], col, bevel=0.012, rotation=(0, 0, yaw))
        make_box(f"Plinth_Body_{idx}", (0.86, 0.86, 0.90), origin + Vector((0, 0, 0.53)), mats["plinth_stone"], col, bevel=0.016, rotation=(0, 0, yaw))
        make_box(f"Plinth_Crown_{idx}", (0.90, 0.90, 0.04), origin + Vector((0, 0, 1.00)), mats["brass"], col, bevel=0.008, rotation=(0, 0, yaw))
        # Recessed underglow ring
        make_box(f"Plinth_LED_{idx}", (0.92, 0.92, 0.018), origin + Vector((0, 0, 0.092)), mats["warm_led"], col, bevel=0.004, rotation=(0, 0, yaw))

        # Museum info plaque mounted cleanly on the front face of each plinth
        plaque_local = Vector((0.0, -0.445, 0.72))
        make_box(f"Plinth_Plaque_Frame_{idx}", (0.58, 0.022, 0.28), origin + (ym @ plaque_local), mats["dark_steel"], col, bevel=0.005, rotation=(0, 0, yaw))
        make_uv_screen_quad(
            f"Plinth_Plaque_{idx}",
            width=0.54,
            height=0.24,
            location=origin + (ym @ Vector((0.0, -0.460, 0.72))),
            rotation=(0.0, 0.0, yaw),
            mat=mats["screen_placeholder"],
            col=col,
        )

    # 6. Minimalist Walnut & Steel Museum Benches flanking the central pool
    for side, bx in (("L", -2.15), ("R", 2.15)):
        by = 0.45
        make_box(f"Gallery_Bench_Top_{side}", (0.44, 1.65, 0.065), (bx, by, 0.44), mats["walnut"], col, bevel=0.012)
        make_box(f"Gallery_Bench_Leg1_{side}", (0.36, 0.08, 0.41), (bx, by - 0.62, 0.205), mats["dark_steel"], col, bevel=0.008)
        make_box(f"Gallery_Bench_Leg2_{side}", (0.36, 0.08, 0.41), (bx, by + 0.62, 0.205), mats["dark_steel"], col, bevel=0.008)


def export_glb(col, filepath):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in col.objects:
        obj.select_set(True)

    op_props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    kwargs = {
        "filepath": filepath,
        "export_format": "GLB",
        "use_selection": True,
        "export_yup": True,
        "export_apply": True,
    }
    if "export_draco_mesh_compression_enable" in op_props:
        kwargs["export_draco_mesh_compression_enable"] = True
        kwargs["export_draco_mesh_compression_level"] = 6
    if "export_materials" in op_props:
        kwargs["export_materials"] = "EXPORT"

    bpy.ops.export_scene.gltf(**kwargs)
    print(f"[EXPORTED] {filepath} ({os.path.getsize(filepath)/1024.0:.1f} KB)")


def render_preview():
    scene = bpy.context.scene
    for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE", "CYCLES"):
        try:
            scene.render.engine = eng
            break
        except TypeError:
            continue

    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.filepath = PREVIEW_PATH
    scene.render.image_settings.file_format = "PNG"

    world = bpy.data.worlds.new("GalleryWorld")
    scene.world = world
    if hasattr(world, "use_nodes"):
        world.use_nodes = True
    bg = next((n for n in world.node_tree.nodes if n.type == "BACKGROUND"), None)
    if bg:
        bg.inputs["Color"].default_value = (0.08, 0.10, 0.13, 1.0)
        bg.inputs["Strength"].default_value = 0.8

    sun = bpy.data.lights.new("SunBeam", type="SUN")
    sun.energy = 4.2
    sun.color = (1.0, 0.86, 0.68)
    sun_o = bpy.data.objects.new("SunBeam", sun)
    sun_o.rotation_euler = Euler((math.radians(42), math.radians(24), math.radians(-18)), "XYZ")
    scene.collection.objects.link(sun_o)

    fill = bpy.data.lights.new("AtriumFill", type="AREA")
    fill.energy = 320
    fill.size = 6.0
    fill.color = (0.82, 0.90, 1.0)
    fill_o = bpy.data.objects.new("AtriumFill", fill)
    fill_o.location = Vector((0, -2.5, 4.4))
    scene.collection.objects.link(fill_o)

    cam_d = bpy.data.cameras.new("GalleryCam")
    cam_d.lens = 24
    cam_o = bpy.data.objects.new("GalleryCam", cam_d)
    cam_o.location = Vector((0.0, -6.2, 2.05))
    direction = Vector((0.0, 2.6, 1.55)) - cam_o.location
    cam_o.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(cam_o)
    scene.camera = cam_o

    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW] Rendered gallery shot to {PREVIEW_PATH}")


def merge_static_by_material(col):
    """Merge static architectural meshes sharing the same material to slash WebGL draw calls by ~85%."""
    keep_separate_prefixes = ("Gallery_Floor", "Gallery_Hero_Screen", "Plinth_Plaque_", "Reflecting_Water")
    groups = {}
    for obj in list(col.objects):
        if obj.type != "MESH":
            continue
        if any(obj.name.startswith(p) for p in keep_separate_prefixes):
            continue
        # Keep Plinth_Body_0..3 separate so clicking each plinth works accurately
        if obj.name.startswith("Plinth_Body_"):
            continue
        mat_name = obj.data.materials[0].name if obj.data.materials else "Default"
        groups.setdefault(mat_name, []).append(obj)

    for mat_name, objs in groups.items():
        if len(objs) <= 1:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join()
        merged = bpy.context.view_layer.objects.active
        # Preserve "_LED" naming for our HDR emissive material binding
        if "LED" in mat_name:
            merged.name = "Gallery_Merged_LED"
        else:
            merged.name = f"Gallery_Batch_{mat_name}"


def main():
    clear_scene()
    mats = create_gallery_palette()
    col = bpy.data.collections.new("GalleryHall")
    bpy.context.scene.collection.children.link(col)
    build_gallery_hall(col, mats)
    merge_static_by_material(col)

    total_polys = sum(len(o.data.polygons) for o in col.objects if o.type == "MESH")
    print(f"[STATS] Merged Gallery meshes: {len(col.objects)}, total polygons: {total_polys}")

    export_glb(col, OUTPUT_PATH)
    render_preview()


if __name__ == "__main__":
    main()
