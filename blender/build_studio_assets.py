"""
Blender 5.2 LTS headless modeling & Draco GLB exporter for Tan Yubin's 3D Engineer Studio Room.

Exports 4 modular Draco-compressed GLB files to public/models/:
1. desk-workstation.glb  - Walnut desk, felt mat, curved ultrawide (Screen_Main), vertical screen (Screen_Side),
                           75% mechanical keyboard + aviator coil, sculpted mouse, Mac Studio, studio speaker, headphones.
2. architect-lamp.glb    - Articulated brass-jointed architect desk lamp (Lamp_Head, Lamp_Bulb).
3. desk-companions.glb   - Interactive companion robot (Mascot_Root/Head/Face), ceramic mug, potted plant,
                           engineering notebook + brass pen, anodized nameplate (Name_Plate_Face),
                           and machined brass GLSL Shader Orb pedestal (Shader_Pedestal).
4. studio-room.glb       - Architectural corner room: slatted acoustic walnut wall + LED cove strip (Wall_LED_Strip),
                           framed wall blueprint poster (Wall_Blueprint), floating shelf with miniature architectural house
                           diorama & books, left architectural window frame, walnut side credenza with playable
                           retro vinyl turntable (Turntable_Base, Vinyl_Platter, Turntable_Tonearm), rug & studio chair.

Coordinate convention:
- Blender is Z-up, -Y front (-> Three.js +Z), +Y back (-> Three.js -Z).
- Desk top surface sits at Z = 0.0m (Three.js Y = 0.0m); studio floor sits at Z = -0.74m (Three.js Y = -0.74m).
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler

OUTPUT_DIR = "/Users/tank/ai-works/porfilo-demo/public/models"
PREVIEW_PATH = "/Users/tank/ai-works/porfilo-demo/blender/studio_preview.png"
os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(os.path.dirname(PREVIEW_PATH), exist_ok=True)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_smooth(obj):
    if obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def make_material(name, base_color, roughness=0.45, metallic=0.0, emission=None, emission_strength=0.0, coat=0.0):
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


def add_bevel(obj, width=0.004, segments=3):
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


def make_box(name, size, location, mat, col, bevel=0.004, segments=3, rotation=(0, 0, 0)):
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


def make_cylinder(name, radius, depth, location, mat, col, vertices=32, bevel=0.002, rotation=(0, 0, 0)):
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


def make_lathe(name, profile_rz, location, mat, col, segments=40, rotation=(0, 0, 0)):
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        ring = []
        for s in range(segments):
            ang = 2.0 * math.pi * s / segments
            v = bm.verts.new((r * math.cos(ang), r * math.sin(ang), z))
            ring.append(v)
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for s in range(segments):
            sn = (s + 1) % segments
            try:
                bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            except ValueError:
                pass

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    col.objects.link(obj)
    assign_mat(obj, mat)
    set_smooth(obj)
    return obj


def make_tube_curve(name, points, radius, mat, col, resolution=12):
    curve_data = bpy.data.curves.new(name=name + "_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = resolution
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = 6
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for idx, pt in enumerate(points):
        spline.points[idx].co = (pt[0], pt[1], pt[2], 1.0)

    obj = bpy.data.objects.new(name, curve_data)
    col.objects.link(obj)
    assign_mat(obj, mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.view_layer.objects.active
    obj.name = name
    obj.select_set(False)
    set_smooth(obj)
    return obj


def make_uv_screen_quad(name, width, height, curve_depth, segments_x, location, rotation, mat, col):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    cols_v = []
    for ix in range(segments_x + 1):
        u = ix / segments_x
        x = (u - 0.5) * width
        t = (u - 0.5) * 2.0
        y = -curve_depth * (t * t)
        v_bot = bm.verts.new((x, y, -height * 0.5))
        v_top = bm.verts.new((x, y, height * 0.5))
        cols_v.append((v_bot, v_top, u))

    for ix in range(segments_x):
        b0, t0, u0 = cols_v[ix]
        b1, t1, u1 = cols_v[ix + 1]
        face = bm.faces.new((b0, b1, t1, t0))
        uvs = [(u0, 0.0), (u1, 0.0), (u1, 1.0), (u0, 1.0)]
        for loop, uv in zip(face.loops, uvs):
            loop[uv_layer].uv = uv

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    col.objects.link(obj)
    assign_mat(obj, mat)
    set_smooth(obj)
    return obj


# ---------------------------------------------------------------------------
# Palette
# ---------------------------------------------------------------------------

def create_palette():
    return {
        "walnut": make_material("Mat_Walnut", (0.145, 0.088, 0.056), roughness=0.42, metallic=0.0, coat=0.15),
        "walnut_dark": make_material("Mat_Walnut_Dark", (0.090, 0.055, 0.034), roughness=0.48, metallic=0.0),
        "wall_slate": make_material("Mat_Wall_Slate", (0.055, 0.065, 0.082), roughness=0.84, metallic=0.02),
        "wall_acoustic_felt": make_material("Mat_Acoustic_Felt", (0.030, 0.034, 0.042), roughness=0.95, metallic=0.0),
        "wall_led": make_material("Mat_Wall_LED", (1.0, 0.72, 0.32), roughness=0.2, emission=(1.0, 0.68, 0.25), emission_strength=3.5),
        "matte_steel": make_material("Mat_Matte_Steel", (0.045, 0.052, 0.062), roughness=0.52, metallic=0.72),
        "graphite": make_material("Mat_Graphite", (0.075, 0.086, 0.102), roughness=0.38, metallic=0.65),
        "aluminum": make_material("Mat_Aluminum", (0.58, 0.61, 0.65), roughness=0.28, metallic=0.88),
        "brass": make_material("Mat_Brass", (0.76, 0.56, 0.24), roughness=0.26, metallic=0.92),
        "felt": make_material("Mat_Felt", (0.068, 0.074, 0.085), roughness=0.93, metallic=0.0),
        "rug": make_material("Mat_Rug", (0.095, 0.105, 0.125), roughness=0.96, metallic=0.0),
        "keycap_slate": make_material("Mat_Keycap_Slate", (0.13, 0.145, 0.17), roughness=0.58, metallic=0.0),
        "keycap_light": make_material("Mat_Keycap_Light", (0.64, 0.64, 0.62), roughness=0.55, metallic=0.0),
        "amber": make_material("Mat_Amber_Accent", (0.92, 0.48, 0.04), roughness=0.34, metallic=0.05),
        "cyan_led": make_material("Mat_Cyan_LED", (0.15, 0.72, 0.96), roughness=0.2, emission=(0.22, 0.75, 0.98), emission_strength=3.0),
        "lamp_bulb": make_material("Mat_Lamp_Bulb", (1.0, 0.88, 0.68), roughness=0.18, emission=(1.0, 0.74, 0.36), emission_strength=6.0),
        "screen_placeholder": make_material("Mat_Screen", (0.04, 0.07, 0.11), roughness=0.14, metallic=0.05, emission=(0.06, 0.12, 0.18), emission_strength=0.6),
        "ivory": make_material("Mat_Ivory_Toy", (0.79, 0.76, 0.70), roughness=0.36, metallic=0.04, coat=0.2),
        "ceramic": make_material("Mat_Ceramic", (0.76, 0.74, 0.69), roughness=0.28, metallic=0.0, coat=0.35),
        "coffee": make_material("Mat_Coffee", (0.032, 0.016, 0.008), roughness=0.08, metallic=0.0, coat=0.6),
        "terracotta": make_material("Mat_Terracotta", (0.42, 0.21, 0.14), roughness=0.78, metallic=0.0),
        "soil": make_material("Mat_Soil", (0.05, 0.038, 0.028), roughness=0.95, metallic=0.0),
        "leaf": make_material("Mat_Leaf", (0.085, 0.245, 0.115), roughness=0.42, metallic=0.0, coat=0.12),
        "paper": make_material("Mat_Paper", (0.86, 0.84, 0.78), roughness=0.82, metallic=0.0),
        "notebook_cover": make_material("Mat_Notebook_Cover", (0.07, 0.09, 0.12), roughness=0.68, metallic=0.05),
        "leather": make_material("Mat_Leather", (0.06, 0.06, 0.065), roughness=0.62, metallic=0.0),
        "speaker_cone": make_material("Mat_Speaker_Cone", (0.14, 0.145, 0.155), roughness=0.45, metallic=0.35),
        "vinyl": make_material("Mat_Vinyl", (0.018, 0.019, 0.022), roughness=0.22, metallic=0.15, coat=0.65),
        "vinyl_label": make_material("Mat_Vinyl_Label", (0.88, 0.36, 0.08), roughness=0.48, metallic=0.0),
        "book_blue": make_material("Mat_Book_Blue", (0.08, 0.22, 0.36), roughness=0.65, metallic=0.0),
        "book_sage": make_material("Mat_Book_Sage", (0.14, 0.28, 0.22), roughness=0.68, metallic=0.0),
        "book_ochre": make_material("Mat_Book_Ochre", (0.52, 0.32, 0.10), roughness=0.62, metallic=0.0),
        "window_glass": make_material("Mat_Window_Glass", (0.18, 0.30, 0.48), roughness=0.12, metallic=0.1, emission=(0.12, 0.22, 0.38), emission_strength=0.45),
    }


# ---------------------------------------------------------------------------
# Module 1: Desk Workstation (desk-workstation.glb)
# ---------------------------------------------------------------------------

def build_workstation(col, mats):
    make_box("Desk_Top", (1.92, 0.86, 0.044), (0.0, 0.0, -0.022), mats["walnut"], col, bevel=0.008, segments=4)
    make_box("Desk_Subframe", (1.72, 0.66, 0.032), (0.0, 0.0, -0.060), mats["matte_steel"], col, bevel=0.003)

    for side, sx in (("Left", -0.82), ("Right", 0.82)):
        make_box(f"Desk_Leg_{side}_Front", (0.045, 0.045, 0.695), (sx, -0.30, -0.3925), mats["matte_steel"], col, bevel=0.004)
        make_box(f"Desk_Leg_{side}_Back", (0.045, 0.045, 0.695), (sx, 0.30, -0.3925), mats["matte_steel"], col, bevel=0.004)
        make_box(f"Desk_Foot_{side}", (0.052, 0.66, 0.032), (sx, 0.0, -0.724), mats["matte_steel"], col, bevel=0.004)
        for fy in (-0.28, 0.28):
            make_cylinder(f"Desk_Pad_{side}_{fy:+.2f}", 0.022, 0.012, (sx, fy, -0.734), mats["brass"], col, vertices=20, bevel=0.002)

    make_box("Desk_Crossbar", (1.62, 0.032, 0.045), (0.0, 0.28, -0.24), mats["matte_steel"], col, bevel=0.003)
    make_box("Desk_CableTray", (1.10, 0.12, 0.045), (0.0, 0.33, -0.10), mats["matte_steel"], col, bevel=0.003)

    # Felt desk mat
    make_box("Desk_Mat", (0.98, 0.44, 0.004), (-0.02, -0.13, 0.002), mats["felt"], col, bevel=0.0018, segments=3)

    # Curved 34" Ultrawide Monitor
    mon_w, mon_h, curve_d = 0.78, 0.34, 0.038
    mon_pos = Vector((-0.05, 0.20, 0.36))

    bm = bmesh.new()
    segs = 20
    shell_w = mon_w + 0.022
    shell_h = mon_h + 0.022
    shell_t = 0.024
    front_ring, back_ring = [], []
    for ix in range(segs + 1):
        u = ix / segs
        x = (u - 0.5) * shell_w
        t = (u - 0.5) * 2.0
        y_f = -curve_d * (t * t)
        y_b = y_f + shell_t + 0.014 * (1.0 - t * t)
        fb = bm.verts.new((x, y_f, -shell_h * 0.5))
        ft = bm.verts.new((x, y_f, shell_h * 0.5))
        bb = bm.verts.new((x, y_b, -shell_h * 0.5 + 0.008))
        bt = bm.verts.new((x, y_b, shell_h * 0.5 - 0.008))
        front_ring.append((fb, ft))
        back_ring.append((bb, bt))

    for ix in range(segs):
        fb0, ft0 = front_ring[ix]
        fb1, ft1 = front_ring[ix + 1]
        bb0, bt0 = back_ring[ix]
        bb1, bt1 = back_ring[ix + 1]
        bm.faces.new((fb0, fb1, ft1, ft0))
        bm.faces.new((bb1, bb0, bt0, bt1))
        bm.faces.new((ft0, ft1, bt1, bt0))
        bm.faces.new((bb0, bb1, fb1, fb0))
    bm.faces.new((back_ring[0][0], front_ring[0][0], front_ring[0][1], back_ring[0][1]))
    bm.faces.new((front_ring[-1][0], back_ring[-1][0], back_ring[-1][1], front_ring[-1][1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mon_mesh = bpy.data.meshes.new("Monitor_Main_Body")
    bm.to_mesh(mon_mesh)
    bm.free()
    mon_obj = bpy.data.objects.new("Monitor_Main_Body", mon_mesh)
    mon_obj.location = mon_pos
    col.objects.link(mon_obj)
    assign_mat(mon_obj, mats["graphite"])
    add_bevel(mon_obj, width=0.004, segments=3)
    apply_modifiers(mon_obj)
    set_smooth(mon_obj)

    make_box("Monitor_Main_Chin", (0.14, 0.014, 0.008), (-0.05, 0.194, 0.184), mats["aluminum"], col, bevel=0.002)
    make_box("Monitor_Main_Stand_Base", (0.28, 0.18, 0.012), (-0.05, 0.25, 0.006), mats["graphite"], col, bevel=0.004)
    make_box("Monitor_Main_Stand_Neck", (0.055, 0.032, 0.36), (-0.05, 0.265, 0.18), mats["aluminum"], col, bevel=0.005, rotation=(math.radians(-6), 0, 0))
    make_box("Monitor_Main_Vesa", (0.11, 0.032, 0.11), (-0.05, 0.245, 0.36), mats["matte_steel"], col, bevel=0.005)

    make_uv_screen_quad(
        "Screen_Main",
        width=mon_w,
        height=mon_h,
        curve_depth=curve_d,
        segments_x=20,
        location=(mon_pos.x, mon_pos.y - 0.0025, mon_pos.z),
        rotation=(0.0, 0.0, 0.0),
        mat=mats["screen_placeholder"],
        col=col,
    )

    # Vertical Side Monitor
    side_pos = Vector((0.52, 0.16, 0.38))
    side_rot = (0.0, 0.0, math.radians(-22))
    side_w, side_h = 0.28, 0.46
    make_box("Monitor_Side_Body", (side_w + 0.02, 0.022, side_h + 0.02), side_pos, mats["graphite"], col, bevel=0.004, rotation=side_rot)
    make_cylinder("Monitor_Side_Stand_Base", 0.095, 0.012, (0.55, 0.22, 0.006), mats["graphite"], col, bevel=0.003)
    make_cylinder("Monitor_Side_Stand_Pole", 0.016, 0.40, (0.55, 0.22, 0.20), mats["aluminum"], col, bevel=0.002)
    make_box("Monitor_Side_Mount", (0.08, 0.04, 0.08), (0.535, 0.19, 0.38), mats["matte_steel"], col, bevel=0.004, rotation=side_rot)

    rot_m = Euler(side_rot, "XYZ").to_matrix()
    screen_side_offset = rot_m @ Vector((0.0, -0.0125, 0.0))
    make_uv_screen_quad(
        "Screen_Side",
        width=side_w,
        height=side_h,
        curve_depth=0.0,
        segments_x=2,
        location=side_pos + screen_side_offset,
        rotation=side_rot,
        mat=mats["screen_placeholder"],
        col=col,
    )

    # 75% Custom Mechanical Keyboard + Rotary Knob + Coiled Cable
    kb_center = Vector((-0.06, -0.14, 0.018))
    kb_tilt = math.radians(-5.5)
    make_box("Keyboard_Base", (0.34, 0.145, 0.022), kb_center, mats["graphite"], col, bevel=0.004, rotation=(kb_tilt, 0, 0))
    make_box("Keyboard_Plate", (0.324, 0.128, 0.006), (kb_center.x, kb_center.y, kb_center.z + 0.010), mats["aluminum"], col, bevel=0.001, rotation=(kb_tilt, 0, 0))
    make_cylinder("Keyboard_Knob", 0.010, 0.016, (kb_center.x + 0.146, kb_center.y + 0.048, kb_center.z + 0.020), mats["brass"], col, vertices=24, bevel=0.002, rotation=(kb_tilt, 0, 0))

    kb_rot_m = Euler((kb_tilt, 0, 0), "XYZ").to_matrix()
    bm_slate, bm_light, bm_amber = bmesh.new(), bmesh.new(), bmesh.new()

    row_y = [0.048, 0.024, 0.0, -0.024, -0.048]
    for r_idx, ly in enumerate(row_y):
        if r_idx == 4:
            keys = [(-0.138, 0.024, "slate"), (-0.110, 0.024, "slate"), (-0.082, 0.024, "slate"),
                    (0.0, 0.118, "light"), (0.082, 0.024, "slate"), (0.110, 0.024, "slate"), (0.138, 0.024, "slate")]
        else:
            cols_n = 13 if r_idx == 0 else 14
            keys = []
            for c_idx in range(cols_n):
                lx = -0.144 + c_idx * 0.0218
                if (r_idx == 0 and c_idx == 0) or (r_idx == 2 and c_idx == cols_n - 1):
                    kind = "amber"
                elif c_idx == 0 or c_idx == cols_n - 1 or r_idx == 0:
                    kind = "slate"
                else:
                    kind = "light"
                keys.append((lx, 0.0185, kind))
        for lx, kw, kind in keys:
            target_bm = bm_amber if kind == "amber" else (bm_slate if kind == "slate" else bm_light)
            ret = bmesh.ops.create_cube(target_bm, size=1.0)
            for v in ret["verts"]:
                taper = 0.80 if v.co.z > 0 else 1.0
                v.co.x *= kw * taper
                v.co.y *= 0.0185 * taper
                v.co.z *= 0.011
                v.co = kb_center + (kb_rot_m @ (Vector((lx, ly, 0.017)) + v.co))

    for suffix, bm_k, mat_k in (
        ("Keycaps_Light", bm_light, mats["keycap_light"]),
        ("Keycaps_Slate", bm_slate, mats["keycap_slate"]),
        ("Keycaps_Amber", bm_amber, mats["amber"]),
    ):
        bmesh.ops.recalc_face_normals(bm_k, faces=bm_k.faces)
        m = bpy.data.meshes.new(f"Keyboard_{suffix}")
        bm_k.to_mesh(m)
        bm_k.free()
        o = bpy.data.objects.new(f"Keyboard_{suffix}", m)
        col.objects.link(o)
        assign_mat(o, mat_k)
        add_bevel(o, width=0.0014, segments=2)
        apply_modifiers(o)
        set_smooth(o)

    # Coiled Aviator Cable
    cable_pts = [(-0.18, -0.068, 0.015), (-0.18, -0.01, 0.012), (-0.16, 0.02, 0.012)]
    coil_turns = 14
    coil_steps = coil_turns * 10
    for i in range(coil_steps + 1):
        t = i / coil_steps
        cx = -0.15 + t * 0.13
        ang = t * coil_turns * 2.0 * math.pi
        cable_pts.append((cx, 0.02 + math.cos(ang) * 0.009, 0.014 + math.sin(ang) * 0.009))
    cable_pts.extend([(0.01, 0.02, 0.010), (0.04, 0.08, 0.009), (0.04, 0.24, 0.009)])
    make_tube_curve("Keyboard_Cable", cable_pts, radius=0.0028, mat=mats["matte_steel"], col=col, resolution=6)
    make_cylinder("Keyboard_Aviator", 0.0065, 0.036, (-0.005, 0.02, 0.012), mats["brass"], col, vertices=20, bevel=0.001, rotation=(0, math.radians(90), 0))

    # Ergonomic Wireless Mouse
    bm_m = bmesh.new()
    bmesh.ops.create_icosphere(bm_m, subdivisions=3, radius=1.0)
    for v in bm_m.verts:
        v.co.x *= 0.034
        v.co.y *= 0.058
        v.co.z = max(0.0, (v.co.z + 0.15) * 0.030)
        v.co.z *= (1.0 - 0.25 * max(0.0, -v.co.y / 0.058))
    bmesh.ops.recalc_face_normals(bm_m, faces=bm_m.faces)
    mouse_mesh = bpy.data.meshes.new("Mouse_Body")
    bm_m.to_mesh(mouse_mesh)
    bm_m.free()
    mouse_obj = bpy.data.objects.new("Mouse_Body", mouse_mesh)
    mouse_obj.location = Vector((0.25, -0.14, 0.004))
    col.objects.link(mouse_obj)
    assign_mat(mouse_obj, mats["graphite"])
    set_smooth(mouse_obj)
    make_cylinder("Mouse_Wheel", 0.006, 0.007, (0.25, -0.105, 0.026), mats["aluminum"], col, vertices=18, bevel=0.001, rotation=(0, math.radians(90), 0))

    # Compact Studio Workstation (Mac Studio)
    make_box("PC_Tower", (0.20, 0.20, 0.105), (0.76, 0.22, 0.056), mats["aluminum"], col, bevel=0.014, segments=4)
    make_box("PC_BaseRing", (0.175, 0.175, 0.008), (0.76, 0.22, 0.004), mats["matte_steel"], col, bevel=0.003)
    make_box("PC_Slot_Left", (0.018, 0.006, 0.005), (0.71, 0.119, 0.036), mats["matte_steel"], col, bevel=0.001)
    make_box("PC_Slot_Right", (0.018, 0.006, 0.005), (0.74, 0.119, 0.036), mats["matte_steel"], col, bevel=0.001)
    make_cylinder("PC_Status_LED", 0.0035, 0.004, (0.81, 0.119, 0.036), mats["cyan_led"], col, vertices=16, bevel=0.0, rotation=(math.radians(90), 0, 0))

    # Left Studio Monitor Speaker
    sx, sy, yaw = -0.58, 0.27, 18
    rot = (math.radians(8), 0.0, math.radians(yaw))
    pos = Vector((sx, sy, 0.115))
    make_box("Speaker_Left_Cabinet", (0.145, 0.155, 0.21), pos, mats["matte_steel"], col, bevel=0.010, segments=3, rotation=rot)
    make_box("Speaker_Left_Stand", (0.135, 0.14, 0.018), (sx, sy, 0.009), mats["walnut_dark"], col, bevel=0.003, rotation=(0, 0, math.radians(yaw)))
    r_mat = Euler(rot, "XYZ").to_matrix()
    make_cylinder("Speaker_Left_Woofer", 0.048, 0.012, pos + (r_mat @ Vector((0, -0.078, -0.03))), mats["speaker_cone"], col, vertices=28, bevel=0.003, rotation=(math.radians(90) + rot[0], 0, rot[2]))
    make_cylinder("Speaker_Left_Tweeter", 0.020, 0.010, pos + (r_mat @ Vector((0, -0.078, 0.055))), mats["brass"], col, vertices=24, bevel=0.002, rotation=(math.radians(90) + rot[0], 0, rot[2]))

    # Right-Front Over-Ear Studio Headphones
    hp_base = Vector((0.79, -0.16, 0.0))
    hp_yaw = math.radians(-22)
    hp_m = Euler((0, 0, hp_yaw), "XYZ").to_matrix()
    make_cylinder("Headphone_Stand_Base", 0.064, 0.012, (hp_base.x, hp_base.y, 0.006), mats["walnut_dark"], col, vertices=32, bevel=0.003)
    make_cylinder("Headphone_Stand_Post", 0.009, 0.25, (hp_base.x, hp_base.y, 0.13), mats["aluminum"], col, vertices=20, bevel=0.002)
    make_box("Headphone_Stand_Rest", (0.044, 0.032, 0.010), (hp_base.x, hp_base.y, 0.258), mats["walnut"], col, bevel=0.004, rotation=(0, 0, hp_yaw))
    arch_pts = [hp_base + (hp_m @ Vector((math.cos(math.radians(-10 + i * 10)) * 0.076, 0.0, 0.198 + math.sin(math.radians(-10 + i * 10)) * 0.076))) for i in range(21)]
    make_tube_curve("Headphones_Band", arch_pts, radius=0.010, mat=mats["leather"], col=col, resolution=8)
    for side, dx in (("L", -0.074), ("R", 0.074)):
        make_cylinder(f"Headphones_Cup_{side}", 0.041, 0.025, hp_base + (hp_m @ Vector((dx, 0.0, 0.170))), mats["graphite"], col, vertices=28, bevel=0.008, rotation=(0, math.radians(90), hp_yaw))
        make_cylinder(f"Headphones_Pad_{side}", 0.038, 0.017, hp_base + (hp_m @ Vector((dx * 0.79, 0.0, 0.170))), mats["leather"], col, vertices=28, bevel=0.006, rotation=(0, math.radians(90), hp_yaw))


# ---------------------------------------------------------------------------
# Module 2: Articulated Architect Lamp (architect-lamp.glb)
# ---------------------------------------------------------------------------

def build_architect_lamp(col, mats):
    base_pos = Vector((-0.66, -0.15, 0.0))
    make_cylinder("Lamp_Base", 0.092, 0.022, (base_pos.x, base_pos.y, 0.011), mats["matte_steel"], col, vertices=36, bevel=0.005)
    make_cylinder("Lamp_Base_Cap", 0.026, 0.034, (base_pos.x, base_pos.y, 0.032), mats["brass"], col, vertices=24, bevel=0.003)

    p0 = Vector((base_pos.x, base_pos.y, 0.042))
    p1 = Vector((base_pos.x - 0.12, base_pos.y + 0.10, 0.34))
    p2 = Vector((base_pos.x + 0.10, base_pos.y + 0.03, 0.56))

    for off in (Vector((0, -0.012, 0)), Vector((0, 0.012, 0))):
        make_tube_curve(f"Lamp_Arm_Lower_{off.y:+.3f}", [p0 + off, p1 + off], radius=0.006, mat=mats["graphite"], col=col, resolution=4)
    make_tube_curve("Lamp_Arm_Upper", [p1, p2], radius=0.0075, mat=mats["graphite"], col=col, resolution=4)

    make_cylinder("Lamp_Joint_Elbow", 0.018, 0.036, p1, mats["brass"], col, vertices=24, bevel=0.003, rotation=(math.radians(90), 0, math.radians(-28)))
    make_cylinder("Lamp_Joint_Head", 0.015, 0.030, p2, mats["brass"], col, vertices=24, bevel=0.003, rotation=(math.radians(90), 0, math.radians(-28)))

    shade_profile = [
        (0.018, 0.095), (0.024, 0.092), (0.026, 0.068), (0.042, 0.055),
        (0.072, 0.012), (0.096, -0.048), (0.099, -0.052), (0.091, -0.052),
        (0.068, 0.008), (0.038, 0.050), (0.018, 0.064),
    ]
    head_rot = (math.radians(-14), math.radians(-28), 0.0)
    head_pos = p2 + Vector((0.035, -0.012, -0.055))
    make_lathe("Lamp_Head", shade_profile, head_pos, mats["matte_steel"], col, segments=40, rotation=head_rot)

    rot_m = Euler(head_rot, "XYZ").to_matrix()
    bulb_pos = head_pos + (rot_m @ Vector((0.0, 0.0, -0.008)))
    bm_b = bmesh.new()
    bmesh.ops.create_uvsphere(bm_b, u_segments=24, v_segments=16, radius=0.032)
    b_mesh = bpy.data.meshes.new("Lamp_Bulb")
    bm_b.to_mesh(b_mesh)
    bm_b.free()
    b_obj = bpy.data.objects.new("Lamp_Bulb", b_mesh)
    b_obj.location = bulb_pos
    col.objects.link(b_obj)
    assign_mat(b_obj, mats["lamp_bulb"])
    set_smooth(b_obj)


# ---------------------------------------------------------------------------
# Module 3: Desk Companions & Interactive Shader Pedestal (desk-companions.glb)
# ---------------------------------------------------------------------------

def build_companions(col, mats):
    # 1. Interactive Companion Robot Figurine (front-left of desk mat)
    mx, my, mz = -0.38, -0.17, 0.004
    yaw = math.radians(18)

    mascot_root = bpy.data.objects.new("Mascot_Root", None)
    mascot_root.location = Vector((mx, my, mz))
    mascot_root.rotation_euler = Euler((0, 0, yaw), "XYZ")
    col.objects.link(mascot_root)

    body_parts = []
    for side, fx in (("L", -0.022), ("R", 0.022)):
        body_parts.append(make_box(f"Mascot_Foot_{side}", (0.024, 0.036, 0.016), (fx, -0.004, 0.008), mats["graphite"], col, bevel=0.005, segments=3))
        body_parts.append(make_cylinder(f"Mascot_Leg_{side}", 0.009, 0.018, (fx, 0.0, 0.022), mats["aluminum"], col, vertices=18, bevel=0.002))

    body_parts.extend([
        make_box("Mascot_Body", (0.072, 0.058, 0.062), (0.0, 0.0, 0.060), mats["ivory"], col, bevel=0.014, segments=4),
        make_box("Mascot_Chest", (0.036, 0.008, 0.016), (0.0, -0.029, 0.064), mats["amber"], col, bevel=0.002),
        make_cylinder("Mascot_Neck", 0.013, 0.016, (0.0, 0.0, 0.095), mats["graphite"], col, vertices=20, bevel=0.002),
    ])
    for side, ax, roll in (("L", -0.048, 22), ("R", 0.048, -22)):
        body_parts.append(make_cylinder(f"Mascot_Arm_{side}", 0.010, 0.042, (ax, -0.004, 0.062), mats["ivory"], col, vertices=20, bevel=0.004, rotation=(math.radians(15), math.radians(roll), 0)))
        body_parts.append(make_cylinder(f"Mascot_Hand_{side}", 0.011, 0.012, (ax * 1.14, -0.010, 0.042), mats["amber"], col, vertices=20, bevel=0.004))

    for p in body_parts:
        p.parent = mascot_root

    head_pivot = bpy.data.objects.new("Mascot_Head", None)
    head_pivot.location = Vector((0.0, 0.0, 0.104))
    col.objects.link(head_pivot)
    head_pivot.parent = mascot_root

    head_parts = [
        make_box("Mascot_Head_Shell", (0.096, 0.078, 0.076), (0.0, 0.0, 0.036), mats["ivory"], col, bevel=0.018, segments=4),
        make_box("Mascot_Visor_Frame", (0.078, 0.012, 0.052), (0.0, -0.036, 0.036), mats["matte_steel"], col, bevel=0.005, segments=3),
        make_uv_screen_quad("Mascot_Face", 0.066, 0.042, 0.003, 6, (0.0, -0.0425, 0.036), (0, 0, 0), mats["screen_placeholder"], col),
        make_cylinder("Mascot_Ear_L", 0.017, 0.014, (-0.050, 0.0, 0.036), mats["amber"], col, vertices=24, bevel=0.004, rotation=(0, math.radians(90), 0)),
        make_cylinder("Mascot_Ear_R", 0.017, 0.014, (0.050, 0.0, 0.036), mats["amber"], col, vertices=24, bevel=0.004, rotation=(0, math.radians(90), 0)),
        make_cylinder("Mascot_Antenna_Stem", 0.003, 0.026, (0.0, 0.0, 0.084), mats["aluminum"], col, vertices=14, bevel=0.001),
    ]
    bm_tip = bmesh.new()
    bmesh.ops.create_uvsphere(bm_tip, u_segments=16, v_segments=12, radius=0.008)
    tip_m = bpy.data.meshes.new("Mascot_Antenna_Tip")
    bm_tip.to_mesh(tip_m)
    bm_tip.free()
    ant_tip = bpy.data.objects.new("Mascot_Antenna_Tip", tip_m)
    ant_tip.location = Vector((0.0, 0.0, 0.099))
    col.objects.link(ant_tip)
    assign_mat(ant_tip, mats["cyan_led"])
    set_smooth(ant_tip)
    head_parts.append(ant_tip)

    for h_part in head_parts:
        h_part.parent = head_pivot

    # 2. Machined Brass & Graphite GLSL Shader Showcase Pedestal (Front-Left-Mid: X=-0.52, Y=-0.30)
    # Three.js mounts a live custom GLSL levitating Shader Orb directly above this pedestal!
    sx, sy = -0.52, -0.30
    ped_profile = [
        (0.0, 0.0), (0.052, 0.0), (0.055, 0.006), (0.048, 0.018),
        (0.040, 0.022), (0.042, 0.028), (0.034, 0.032), (0.0, 0.032),
    ]
    make_lathe("Shader_Pedestal", ped_profile, (sx, sy, 0.0), mats["graphite"], col, segments=40)
    make_cylinder("Shader_Pedestal_Ring", 0.044, 0.005, (sx, sy, 0.025), mats["brass"], col, vertices=36, bevel=0.001)
    make_cylinder("Shader_Pedestal_Core", 0.024, 0.004, (sx, sy, 0.033), mats["cyan_led"], col, vertices=28, bevel=0.001)

    # 3. Artisan Ceramic Coffee Mug + Walnut Coaster
    cx, cy = 0.46, -0.22
    make_cylinder("Coffee_Coaster", 0.056, 0.006, (cx, cy, 0.003), mats["walnut_dark"], col, vertices=36, bevel=0.002)
    mug_profile = [
        (0.0, 0.006), (0.034, 0.006), (0.038, 0.012), (0.042, 0.042),
        (0.043, 0.082), (0.044, 0.094), (0.040, 0.096), (0.037, 0.093),
        (0.036, 0.018), (0.0, 0.018),
    ]
    make_lathe("Coffee_Mug", mug_profile, (cx, cy, 0.0), mats["ceramic"], col, segments=40)
    handle_pts = [
        (cx + 0.039 + math.cos(math.radians(82 - (i / 20.0) * 164)) * 0.028, cy, 0.053 + math.sin(math.radians(82 - (i / 20.0) * 164)) * 0.024)
        for i in range(21)
    ]
    make_tube_curve("Coffee_Mug_Handle", handle_pts, radius=0.0056, mat=mats["ceramic"], col=col, resolution=12)
    make_cylinder("Coffee_Liquid", 0.0365, 0.003, (cx, cy, 0.080), mats["coffee"], col, vertices=32, bevel=0.0)

    # 4. Potted Plant
    px, py = -0.80, 0.29
    pot_profile = [
        (0.0, 0.0), (0.056, 0.0), (0.064, 0.012), (0.078, 0.115),
        (0.082, 0.128), (0.074, 0.132), (0.068, 0.125), (0.066, 0.105), (0.0, 0.105),
    ]
    make_lathe("Plant_Pot", pot_profile, (px, py, 0.0), mats["terracotta"], col, segments=36)
    make_cylinder("Plant_Soil", 0.067, 0.012, (px, py, 0.106), mats["soil"], col, vertices=28, bevel=0.003)

    leaf_specs = [
        (0, 0.16, 0.075, 0.038), (52, 0.21, 0.085, 0.042), (108, 0.18, 0.078, 0.040),
        (165, 0.23, 0.092, 0.044), (225, 0.19, 0.082, 0.038), (285, 0.22, 0.088, 0.042), (332, 0.14, 0.068, 0.034),
    ]
    for idx, (deg, height, reach, width) in enumerate(leaf_specs):
        ang = math.radians(deg)
        dir_xy = Vector((math.cos(ang), math.sin(ang), 0.0))
        stem_pts = [
            Vector((px, py, 0.108)) + dir_xy * 0.012,
            Vector((px, py, 0.108 + height * 0.55)) + dir_xy * (reach * 0.45),
            Vector((px, py, 0.108 + height)) + dir_xy * reach,
        ]
        make_tube_curve(f"Plant_Stem_{idx}", stem_pts, radius=0.0032, mat=mats["leaf"], col=col, resolution=8)

        bm_l = bmesh.new()
        steps = 6
        prev_pair = None
        tip_base = stem_pts[-1]
        perp = Vector((-math.sin(ang), math.cos(ang), 0.0))
        for s in range(steps + 1):
            t = s / steps
            w_t = math.sin(t * math.pi) * width
            center = tip_base + dir_xy * (t * 0.105) + Vector((0, 0, -0.028 * (t * t) + 0.010 * t))
            if s == 0 or s == steps:
                v_c = bm_l.verts.new(center)
                if prev_pair is not None:
                    bm_l.faces.new((prev_pair[0], prev_pair[1], v_c))
                prev_pair = (v_c, v_c)
            else:
                vl = bm_l.verts.new(center - perp * w_t + Vector((0, 0, 0.005 * w_t * 10)))
                vr = bm_l.verts.new(center + perp * w_t + Vector((0, 0, 0.005 * w_t * 10)))
                if prev_pair[0] == prev_pair[1]:
                    bm_l.faces.new((prev_pair[0], vl, vr))
                else:
                    bm_l.faces.new((prev_pair[0], vl, vr, prev_pair[1]))
                prev_pair = (vl, vr)
        bmesh.ops.recalc_face_normals(bm_l, faces=bm_l.faces)
        l_mesh = bpy.data.meshes.new(f"Plant_Leaf_{idx}")
        bm_l.to_mesh(l_mesh)
        bm_l.free()
        l_obj = bpy.data.objects.new(f"Plant_Leaf_{idx}", l_mesh)
        col.objects.link(l_obj)
        assign_mat(l_obj, mats["leaf"])
        mod_s = l_obj.modifiers.new("Solidify", "SOLIDIFY")
        mod_s.thickness = 0.0022
        apply_modifiers(l_obj)
        set_smooth(l_obj)

    # 5. Open Engineering Notebook + Brass Pen
    nx, ny = 0.58, -0.02
    n_rot = (0.0, 0.0, math.radians(-14))
    n_mat = Euler(n_rot, "XYZ").to_matrix()
    n_origin = Vector((nx, ny, 0.0))
    make_box("Desk_Notebook", (0.24, 0.175, 0.006), n_origin + Vector((0, 0, 0.003)), mats["notebook_cover"], col, bevel=0.002, rotation=n_rot)
    make_box("Notebook_Page_L", (0.110, 0.162, 0.008), n_origin + (n_mat @ Vector((-0.058, 0, 0.009))), mats["paper"], col, bevel=0.0015, rotation=n_rot)
    make_box("Notebook_Page_R", (0.110, 0.162, 0.008), n_origin + (n_mat @ Vector((0.058, 0, 0.009))), mats["paper"], col, bevel=0.0015, rotation=n_rot)
    make_cylinder("Notebook_Pen", 0.0045, 0.135, n_origin + (n_mat @ Vector((0.055, -0.01, 0.018))), mats["brass"], col, vertices=20, bevel=0.001, rotation=(0.0, math.radians(90), math.radians(38)))

    # 6. Anodized Aluminum Desk Nameplate
    plaque_pos = Vector((0.18, -0.32, 0.0))
    plaque_yaw = math.radians(-8)
    bm_p = bmesh.new()
    w, d, h = 0.18, 0.044, 0.046
    v0 = bm_p.verts.new((-w / 2, -d / 2, 0))
    v1 = bm_p.verts.new((w / 2, -d / 2, 0))
    v2 = bm_p.verts.new((w / 2, d / 2, 0))
    v3 = bm_p.verts.new((-w / 2, d / 2, 0))
    v4 = bm_p.verts.new((-w / 2, d * 0.25, h))
    v5 = bm_p.verts.new((w / 2, d * 0.25, h))
    bm_p.faces.new((v0, v3, v2, v1))
    bm_p.faces.new((v0, v1, v5, v4))
    bm_p.faces.new((v2, v3, v4, v5))
    bm_p.faces.new((v3, v0, v4))
    bm_p.faces.new((v1, v2, v5))
    bmesh.ops.recalc_face_normals(bm_p, faces=bm_p.faces)
    p_mesh = bpy.data.meshes.new("Name_Plate")
    bm_p.to_mesh(p_mesh)
    bm_p.free()
    p_obj = bpy.data.objects.new("Name_Plate", p_mesh)
    p_obj.location = plaque_pos
    p_obj.rotation_euler = Euler((0, 0, plaque_yaw), "XYZ")
    col.objects.link(p_obj)
    assign_mat(p_obj, mats["graphite"])
    add_bevel(p_obj, width=0.0025, segments=2)
    apply_modifiers(p_obj)
    set_smooth(p_obj)

    slope_dy = d * 0.75
    slope_len = math.hypot(slope_dy, h)
    tilt_x = -math.atan2(slope_dy, h)
    n_front = Vector((0.0, -h, slope_dy)).normalized()
    local_face_center = Vector((0.0, -d * 0.125, h * 0.5)) + n_front * 0.0014
    yaw_m = Euler((0, 0, plaque_yaw), "XYZ").to_matrix()
    make_uv_screen_quad(
        "Name_Plate_Face",
        width=w * 0.90,
        height=slope_len * 0.80,
        curve_depth=0.0,
        segments_x=2,
        location=plaque_pos + (yaw_m @ local_face_center),
        rotation=(tilt_x, 0.0, plaque_yaw),
        mat=mats["screen_placeholder"],
        col=col,
    )


# ---------------------------------------------------------------------------
# Module 4: Architectural Studio Room & Playable Turntable (studio-room.glb)
# ---------------------------------------------------------------------------

def build_studio_room(col, mats):
    wall_y = 0.68  # Back wall behind desk (desk back edge is at Y = +0.43)
    floor_z = -0.74

    # 1. Architectural Back Wall + Left Side Wall + Baseboard Trim
    make_box("Room_Back_Wall", (4.20, 0.08, 2.60), (-0.15, wall_y + 0.04, 0.56), mats["wall_slate"], col, bevel=0.0)
    make_box("Room_Left_Wall", (0.08, 2.90, 2.60), (-1.92, -0.72, 0.56), mats["wall_slate"], col, bevel=0.0)
    make_box("Room_Baseboard_Back", (4.16, 0.025, 0.09), (-0.15, wall_y - 0.012, floor_z + 0.045), mats["matte_steel"], col, bevel=0.002)
    make_box("Room_Baseboard_Left", (0.025, 2.86, 0.09), (-1.87, -0.72, floor_z + 0.045), mats["matte_steel"], col, bevel=0.002)

    # 2. Slatted Walnut Acoustic Paneling directly behind the desk (merged for 1 draw call!)
    make_box("Acoustic_Backing", (1.88, 0.014, 1.80), (0.0, wall_y - 0.007, 0.30), mats["wall_acoustic_felt"], col, bevel=0.0)
    bm_slats = bmesh.new()
    slat_count = 26
    for i in range(slat_count):
        sx = -0.88 + i * (1.76 / (slat_count - 1))
        ret = bmesh.ops.create_cube(bm_slats, size=1.0)
        for v in ret["verts"]:
            v.co.x = sx + v.co.x * 0.036
            v.co.y = (wall_y - 0.022) + v.co.y * 0.022
            v.co.z = 0.30 + v.co.z * 1.78
    bmesh.ops.recalc_face_normals(bm_slats, faces=bm_slats.faces)
    slat_mesh = bpy.data.meshes.new("Acoustic_Walnut_Slats")
    bm_slats.to_mesh(slat_mesh)
    bm_slats.free()
    slat_obj = bpy.data.objects.new("Acoustic_Walnut_Slats", slat_mesh)
    col.objects.link(slat_obj)
    assign_mat(slat_obj, mats["walnut_dark"])
    set_smooth(slat_obj)

    # Warm indirect LED cove strip running behind the top edge of the desk
    make_box("Wall_LED_Strip", (1.82, 0.012, 0.012), (0.0, wall_y - 0.035, 0.02), mats["wall_led"], col, bevel=0.002)

    # 3. Floating Walnut Shelf above the monitors (Z = 0.86)
    shelf_z = 0.86
    make_box("Wall_Shelf", (1.26, 0.21, 0.032), (-0.06, wall_y - 0.12, shelf_z), mats["walnut"], col, bevel=0.005, segments=3)
    for bx in (-0.52, 0.40):
        make_box(f"Wall_Shelf_Bracket_{bx:+.2f}", (0.016, 0.16, 0.08), (bx, wall_y - 0.10, shelf_z - 0.052), mats["matte_steel"], col, bevel=0.002)

    # Miniature Architectural House / 3D Interior Diorama on the shelf (nod to Kujiale / Coohom!)
    hx, hy, hz = -0.44, wall_y - 0.12, shelf_z + 0.016
    make_box("MiniHouse_Base", (0.20, 0.15, 0.012), (hx, hy, hz + 0.006), mats["aluminum"], col, bevel=0.002)
    make_box("MiniHouse_Floor1", (0.16, 0.11, 0.065), (hx, hy, hz + 0.044), mats["ivory"], col, bevel=0.003)
    make_box("MiniHouse_Roof1", (0.18, 0.13, 0.010), (hx, hy, hz + 0.080), mats["walnut_dark"], col, bevel=0.002)
    make_box("MiniHouse_Floor2", (0.10, 0.09, 0.055), (hx + 0.025, hy + 0.006, hz + 0.112), mats["ivory"], col, bevel=0.003)
    make_box("MiniHouse_Roof2", (0.12, 0.11, 0.009), (hx + 0.025, hy + 0.006, hz + 0.143), mats["amber"], col, bevel=0.002)
    make_box("MiniHouse_Window", (0.07, 0.008, 0.036), (hx - 0.02, hy - 0.055, hz + 0.046), mats["cyan_led"], col, bevel=0.001)

    # Hardcover Engineering & Graphics Books on right side of floating shelf
    book_specs = [
        (0.24, 0.032, 0.165, 0.0, "book_blue"),
        (0.28, 0.028, 0.155, 0.0, "book_ochre"),
        (0.315, 0.026, 0.172, 0.0, "book_sage"),
        (0.355, 0.028, 0.150, math.radians(-14), "graphite"),
    ]
    for idx, (bx, bw, bh, tilt_y, mat_k) in enumerate(book_specs):
        make_box(f"Shelf_Book_{idx}", (bw, 0.13, bh), (bx, wall_y - 0.12, shelf_z + 0.016 + bh * 0.5), mats[mat_k], col, bevel=0.003, rotation=(0, tilt_y, 0))

    # Small brass geometric icosahedron sculpture on center of shelf
    bm_ico = bmesh.new()
    bmesh.ops.create_icosphere(bm_ico, subdivisions=1, radius=0.044)
    ico_m = bpy.data.meshes.new("Shelf_Sculpture")
    bm_ico.to_mesh(ico_m)
    bm_ico.free()
    ico_obj = bpy.data.objects.new("Shelf_Sculpture", ico_m)
    ico_obj.location = Vector((-0.02, wall_y - 0.12, shelf_z + 0.058))
    ico_obj.rotation_euler = Euler((0.4, 0.5, 0.2), "XYZ")
    col.objects.link(ico_obj)
    assign_mat(ico_obj, mats["brass"])

    # 4. Framed Architectural Blueprint Poster on Right Wall (UV-mapped Wall_Blueprint!)
    bp_x, bp_y, bp_z = 1.24, wall_y - 0.018, 0.66
    bp_w, bp_h = 0.50, 0.66
    make_box("Wall_Blueprint_Frame", (bp_w + 0.036, 0.024, bp_h + 0.036), (bp_x, bp_y, bp_z), mats["matte_steel"], col, bevel=0.004)
    make_uv_screen_quad(
        "Wall_Blueprint",
        width=bp_w,
        height=bp_h,
        curve_depth=0.0,
        segments_x=2,
        location=(bp_x, bp_y - 0.013, bp_z),
        rotation=(0.0, 0.0, 0.0),
        mat=mats["screen_placeholder"],
        col=col,
    )

    # 5. Architectural Window Frame on Left Wall (casts atmospheric mood)
    wx, wy, wz = -1.87, -0.05, 0.68
    make_box("Window_Frame_Outer", (0.045, 0.96, 1.18), (wx, wy, wz), mats["matte_steel"], col, bevel=0.004)
    make_box("Window_Glass", (0.018, 0.88, 1.10), (wx + 0.008, wy, wz), mats["window_glass"], col, bevel=0.0)
    make_box("Window_Mullion_V", (0.042, 0.028, 1.12), (wx + 0.012, wy, wz), mats["matte_steel"], col, bevel=0.002)
    make_box("Window_Mullion_H", (0.042, 0.90, 0.028), (wx + 0.012, wy, wz + 0.12), mats["matte_steel"], col, bevel=0.002)

    # 6. Walnut Side Credenza + Playable Retro Vinyl Turntable (Left of desk: X=-1.34, Y=+0.18)
    cred_x, cred_y = -1.34, 0.18
    cred_h = 0.62
    cred_top_z = floor_z + cred_h  # -0.12m (just slightly lower than desk top 0.0m, super realistic!)
    make_box("Credenza_Body", (0.64, 0.48, 0.44), (cred_x, cred_y, floor_z + 0.18 + 0.22), mats["walnut_dark"], col, bevel=0.008, segments=3)
    make_box("Credenza_Door_L", (0.29, 0.016, 0.39), (cred_x - 0.15, cred_y - 0.24, floor_z + 0.40), mats["walnut"], col, bevel=0.003)
    make_box("Credenza_Door_R", (0.29, 0.016, 0.39), (cred_x + 0.15, cred_y - 0.24, floor_z + 0.40), mats["walnut"], col, bevel=0.003)
    for lx in (-0.25, 0.25):
        for ly in (-0.18, 0.18):
            make_cylinder(f"Credenza_Leg_{lx:+.2f}_{ly:+.2f}", 0.015, 0.18, (cred_x + lx, cred_y + ly, floor_z + 0.09), mats["matte_steel"], col, vertices=16, bevel=0.002)

    # Playable Vinyl Turntable resting on top of Credenza (Z = cred_top_z)
    tt_x, tt_y, tt_z = cred_x, cred_y - 0.02, cred_top_z
    make_box("Turntable_Base", (0.42, 0.34, 0.048), (tt_x, tt_y, tt_z + 0.024), mats["graphite"], col, bevel=0.006, segments=3)
    make_box("Turntable_Trim", (0.424, 0.344, 0.010), (tt_x, tt_y, tt_z + 0.010), mats["walnut"], col, bevel=0.002)
    make_cylinder("Turntable_Knob", 0.014, 0.018, (tt_x + 0.165, tt_y - 0.12, tt_z + 0.056), mats["brass"], col, vertices=22, bevel=0.002)
    make_cylinder("Turntable_LED", 0.005, 0.006, (tt_x - 0.165, tt_y - 0.12, tt_z + 0.050), mats["amber"], col, vertices=14, bevel=0.0)

    # Spinning Vinyl Platter (own Empty pivot so Three.js rotates Vinyl_Platter around vertical axis!)
    platter_pivot = bpy.data.objects.new("Vinyl_Platter", None)
    platter_pivot.location = Vector((tt_x - 0.035, tt_y + 0.005, tt_z + 0.052))
    col.objects.link(platter_pivot)

    p_parts = [
        make_cylinder("Vinyl_Platter_Alu", 0.148, 0.010, (0, 0, 0.005), mats["aluminum"], col, vertices=48, bevel=0.002),
        make_cylinder("Vinyl_Record", 0.142, 0.004, (0, 0, 0.012), mats["vinyl"], col, vertices=48, bevel=0.001),
        make_cylinder("Vinyl_Label", 0.048, 0.005, (0, 0, 0.013), mats["vinyl_label"], col, vertices=32, bevel=0.0),
        make_cylinder("Vinyl_Spindle", 0.004, 0.018, (0, 0, 0.018), mats["brass"], col, vertices=16, bevel=0.001),
        # Small visual marker stripe on label so rotation is immediately noticeable!
        make_box("Vinyl_Marker", (0.032, 0.006, 0.002), (0.022, 0, 0.016), mats["ivory"], col, bevel=0.0),
    ]
    for pp in p_parts:
        pp.parent = platter_pivot

    # Articulated Tonearm (own Empty pivot at back-right of turntable so Three.js swings it smoothly!)
    arm_pivot = bpy.data.objects.new("Turntable_Tonearm", None)
    arm_pivot.location = Vector((tt_x + 0.145, tt_y + 0.105, tt_z + 0.068))
    col.objects.link(arm_pivot)

    arm_parts = [
        make_cylinder("Tonearm_Base", 0.024, 0.028, (0, 0, -0.008), mats["matte_steel"], col, vertices=24, bevel=0.003),
        make_cylinder("Tonearm_Counterweight", 0.013, 0.024, (0.0, 0.034, 0.004), mats["brass"], col, vertices=20, bevel=0.002, rotation=(math.radians(90), 0, 0)),
        make_tube_curve("Tonearm_Tube", [(0, 0.025, 0.004), (0, -0.145, 0.004), (-0.028, -0.188, -0.002)], radius=0.0035, mat=mats["aluminum"], col=col, resolution=8),
        make_box("Tonearm_Headshell", (0.016, 0.028, 0.010), (-0.032, -0.196, -0.004), mats["amber"], col, bevel=0.002, rotation=(0, 0, math.radians(-28))),
    ]
    for ap in arm_parts:
        ap.parent = arm_pivot

    # 7. Studio Woven Area Rug under the desk
    make_box("Studio_Rug", (2.60, 1.65, 0.008), (-0.15, -0.18, floor_z + 0.004), mats["rug"], col, bevel=0.003, segments=2)

    # 8. Minimalist Studio Chair tucked neatly slightly right-foreground-side (doesn't block main camera!)
    ch_x, ch_y, ch_yaw = 1.18, -0.62, math.radians(-135)
    ch_m = Euler((0, 0, ch_yaw), "XYZ").to_matrix()
    ch_root = Vector((ch_x, ch_y, floor_z))
    make_cylinder("Chair_Stem", 0.026, 0.34, ch_root + Vector((0, 0, 0.24)), mats["matte_steel"], col, vertices=20, bevel=0.002)
    for leg_i in range(5):
        ang = math.radians(leg_i * 72)
        dir_v = Vector((math.cos(ang), math.sin(ang), 0))
        make_tube_curve(f"Chair_BaseLeg_{leg_i}", [ch_root + Vector((0, 0, 0.08)), ch_root + dir_v * 0.27 + Vector((0, 0, 0.04))], radius=0.013, mat=mats["matte_steel"], col=col, resolution=4)
        make_cylinder(f"Chair_Wheel_{leg_i}", 0.022, 0.020, ch_root + dir_v * 0.27 + Vector((0, 0, 0.022)), mats["graphite"], col, vertices=16, bevel=0.004, rotation=(math.radians(90), 0, ang))
    make_box("Chair_Seat", (0.46, 0.44, 0.055), ch_root + Vector((0, 0, 0.43)), mats["leather"], col, bevel=0.018, segments=3, rotation=(0, 0, ch_yaw))
    make_box("Chair_Back", (0.44, 0.048, 0.48), ch_root + (ch_m @ Vector((0, 0.21, 0.70))), mats["leather"], col, bevel=0.016, segments=3, rotation=(math.radians(-8), 0, ch_yaw))


# ---------------------------------------------------------------------------
# Export & Preview Render
# ---------------------------------------------------------------------------

def export_collection_glb(col, filepath):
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
    size_kb = os.path.getsize(filepath) / 1024.0
    print(f"[EXPORTED] {filepath} ({size_kb:.1f} KB)")


def render_verification_preview():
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

    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    if hasattr(world, "use_nodes"):
        world.use_nodes = True
    bg = next((n for n in world.node_tree.nodes if n.type == "BACKGROUND"), None)
    if bg:
        bg.inputs["Color"].default_value = (0.035, 0.045, 0.065, 1.0)
        bg.inputs["Strength"].default_value = 0.65

    def add_light(name, ltype, loc, energy, color, rot=(0, 0, 0), size=1.4):
        ldata = bpy.data.lights.new(name=name, type=ltype)
        ldata.energy = energy
        ldata.color = color
        if ltype == "AREA":
            ldata.size = size
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = Vector(loc)
        lobj.rotation_euler = Euler(rot, "XYZ")
        scene.collection.objects.link(lobj)

    add_light("Key", "AREA", (1.3, -1.8, 1.6), 165, (0.88, 0.93, 1.0), (math.radians(52), 0, math.radians(32)), size=1.6)
    add_light("WarmLamp", "POINT", (-0.54, -0.14, 0.45), 42, (1.0, 0.68, 0.30))
    add_light("WallGlow", "AREA", (0.0, 0.55, 0.35), 45, (1.0, 0.68, 0.28), (math.radians(90), 0, 0), size=1.4)

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 30
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    cam_obj.location = Vector((0.35, -2.05, 0.72))
    direction = Vector((-0.14, 0.16, 0.24)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW] Rendered verification shot to {PREVIEW_PATH}")


def main():
    clear_scene()
    mats = create_palette()
    root_col = bpy.context.scene.collection

    col_ws = bpy.data.collections.new("DeskWorkstation")
    col_lamp = bpy.data.collections.new("ArchitectLamp")
    col_comp = bpy.data.collections.new("DeskCompanions")
    col_room = bpy.data.collections.new("StudioRoom")
    for c in (col_ws, col_lamp, col_comp, col_room):
        root_col.children.link(c)

    build_workstation(col_ws, mats)
    build_architect_lamp(col_lamp, mats)
    build_companions(col_comp, mats)
    build_studio_room(col_room, mats)

    total_polys = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH")
    print(f"[STATS] Total mesh objects: {sum(1 for o in bpy.data.objects if o.type == 'MESH')}, total polygons: {total_polys}")

    export_collection_glb(col_ws, os.path.join(OUTPUT_DIR, "desk-workstation.glb"))
    export_collection_glb(col_lamp, os.path.join(OUTPUT_DIR, "architect-lamp.glb"))
    export_collection_glb(col_comp, os.path.join(OUTPUT_DIR, "desk-companions.glb"))
    export_collection_glb(col_room, os.path.join(OUTPUT_DIR, "studio-room.glb"))

    render_verification_preview()


if __name__ == "__main__":
    main()
