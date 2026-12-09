"""
Bruno Simon-Style 3-Channel RGB Cycles Global Illumination (GI) + AO Baking Pipeline
for Tan Yubin's Flagship 3D Hardware-Web Studio (Blender 5.2 LTS Headless).

Architecture:
- Splits all static studio geometry into 2 high-density non-overlapping UV2 (`LightmapUV`) atlases:
  1. Atlas A (`room-gi-rgb.png` + `room-ao.png`, 1024x1024):
     Walls, 26 slatted walnut acoustic panels, floating shelf + diorama/books, window mullions,
     walnut credenza + turntable base, woven area rug, studio chair, and architectural room floor.
  2. Atlas B (`desk-gi-rgb.png` + `desk-ao.png`, 1024x1024):
     Walnut desk, felt mat, steel legs, curved ultrawide & vertical monitor housings/stands,
     75% mechanical keyboard + keycaps + coiled aviator cable, mouse, Mac Studio, speaker, headphones,
     articulated architect lamp, brass shader pedestal, ceramic mug, potted plant, notebook, nameplate,
     and ESP32-S3 magnetic gimbal dock.

- Every baked mesh carries deterministic dual UV channels in Draco GLB export:
  - `TEXCOORD_0` (`UVMap` -> Three.js `uv`): Tiled surface grain / procedural textures
  - `TEXCOORD_1` (`LightmapUV` -> Three.js `uv1`): Packed multi-object Cycles GI & AO atlas

- 3 Independent Cycles Ray-Traced Multi-Bounce GI Channels packed into 1 RGB Lightmap per atlas:
  - Channel R: Left Architectural Window Diagonal Slant (with window mullion shadows!) + Skylight Fill
  - Channel G: Articulated Architect Desk Lamp Cone + Warm Desk Bounce
  - Channel B: Slatted Wall Indirect LED Cove Strip + Dual-Monitor Screen Glow onto Keyboard

- Encoded with sqrt HDR [0..2.6] curve (`encoded = sqrt(clamp(L / 2.6, 0, 1))`) for 2x shadow precision
  and zero highlight clipping, decoded in 1 GLSL multiply in Three.js with 0 real-time scene lights!
"""

import math
import os
import sys
import time
import bpy
import bmesh
import numpy as np
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import build_studio_assets as base

PROJECT_ROOT = "/Users/tank/ai-works/3d-resume-porfolia"
MODELS_DIR = os.path.join(PROJECT_ROOT, "public", "models")
TEXTURES_DIR = os.path.join(PROJECT_ROOT, "public", "textures")
PREVIEW_PATH = os.path.join(PROJECT_ROOT, "blender", "studio_upgraded_preview.png")

os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(TEXTURES_DIR, exist_ok=True)

HDR_CEILING = 2.6

# Dynamic or self-emissive meshes excluded from static lightmap UV2 atlas
EXCLUDED_EXACT = {
    "Screen_Main",
    "Screen_Side",
    "Wall_Blueprint",
    "Mascot_Face",
    "Name_Plate_Face",
    "DevBoard_OLED",
    "Lamp_Bulb",
    "PC_Status_LED",
    "Wall_LED_Strip",
    "Window_Glass",
    "Shader_Pedestal_Core",
    "Coffee_Liquid",
    "Turntable_LED",
    "MiniHouse_Window",
    "Shelf_Sculpture",
}

EXCLUDED_PREFIXES = (
    "Mascot_",
    "Vinyl_",
    "Tonearm_",
    "DevBoard_PCB",
    "DevBoard_GoldTrim",
    "DevBoard_Shield",
    "DevBoard_Antenna",
    "DevBoard_IMU",
    "DevBoard_OLED",
    "DevBoard_USBC",
    "DevBoard_Btn",
    "DevBoard_TX_LED",
    "DevBoard_PWR_LED",
    "DevBoard_Pins",
)


def is_bakeable_mesh(obj):
    if obj.type != "MESH":
        return False
    if obj.name in EXCLUDED_EXACT:
        return False
    for pref in EXCLUDED_PREFIXES:
        if obj.name.startswith(pref):
            return False
    return True


def apply_planar_uv0(obj, width, depth, center_x=0.0, center_y=0.0):
    """Ensure clean planar TEXCOORD_0 on Desk_Top / Desk_Mat / Room_Floor for grain tiling."""
    mesh = obj.data
    if "UVMap" not in mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers["UVMap"].data
    loc = obj.location
    for poly in mesh.polygons:
        for loop_idx in poly.loop_indices:
            v = mesh.vertices[mesh.loops[loop_idx].vertex_index].co
            u = ((v.x + loc.x) - center_x) / width + 0.5
            vv = ((v.y + loc.y) - center_y) / depth + 0.5
            uv_layer[loop_idx].uv = (u, vv)


def build_esp32_devkit(col, mats):
    """Build interactive ESP32-S3 + MPU6050 6-Axis IMU Hardware Telemetry Rig."""
    pcb_obsidian = base.make_material("Mat_PCB_Obsidian", (0.022, 0.026, 0.032), roughness=0.34, metallic=0.08, coat=0.35)
    imu_blue = base.make_material("Mat_PCB_Cobalt", (0.04, 0.16, 0.44), roughness=0.38, metallic=0.05)
    ic_silicon = base.make_material("Mat_IC_Package", (0.018, 0.020, 0.024), roughness=0.42, metallic=0.1)
    emerald_led = base.make_material(
        "Mat_Emerald_LED",
        (0.12, 0.88, 0.52),
        roughness=0.18,
        emission=(0.16, 0.94, 0.56),
        emission_strength=3.2,
    )

    bx, by = -0.23, -0.30
    dock_yaw = math.radians(10)

    base.make_cylinder("DevBoard_Dock_Base", 0.036, 0.008, (bx, by, 0.008), mats["graphite"], col, vertices=36, bevel=0.002)
    base.make_cylinder("DevBoard_Dock_Ring", 0.026, 0.005, (bx, by, 0.013), mats["brass"], col, vertices=32, bevel=0.001)
    base.make_cylinder("DevBoard_Dock_Pillar", 0.0065, 0.022, (bx, by, 0.024), mats["aluminum"], col, vertices=20, bevel=0.001)

    usb_cable_pts = [
        (bx - 0.054, by + 0.006, 0.028),
        (bx - 0.082, by + 0.018, 0.012),
        (bx - 0.095, by + 0.095, 0.007),
        (bx - 0.075, 0.05, 0.007),
        (-0.08, 0.24, 0.008),
    ]
    base.make_tube_curve("DevBoard_Cable", usb_cable_pts, radius=0.0024, mat=mats["matte_steel"], col=col, resolution=8)

    pivot = bpy.data.objects.new("DevBoard_Pivot", None)
    pivot.location = Vector((bx, by, 0.038))
    pivot.rotation_euler = Euler((math.radians(8), 0.0, dock_yaw), "XYZ")
    col.objects.link(pivot)

    board_parts = [
        base.make_box("DevBoard_PCB", (0.098, 0.054, 0.0034), (0.0, 0.0, 0.0), pcb_obsidian, col, bevel=0.002, segments=3),
        base.make_box("DevBoard_GoldTrim", (0.100, 0.056, 0.0012), (0.0, 0.0, -0.0002), mats["brass"], col, bevel=0.002),
        base.make_box("DevBoard_Shield", (0.024, 0.022, 0.0042), (0.022, 0.002, 0.0036), mats["aluminum"], col, bevel=0.0015),
        base.make_box("DevBoard_Antenna_Trace", (0.009, 0.020, 0.0008), (0.041, 0.002, 0.0020), mats["brass"], col, bevel=0.0004),
        base.make_box("DevBoard_IMU_Module", (0.022, 0.018, 0.0022), (-0.018, 0.009, 0.0026), imu_blue, col, bevel=0.0008),
        base.make_box("DevBoard_IMU_QFN", (0.007, 0.007, 0.0016), (-0.018, 0.009, 0.0042), ic_silicon, col, bevel=0.0004),
        base.make_box("DevBoard_OLED_Bezel", (0.032, 0.018, 0.0024), (-0.006, -0.011, 0.0026), mats["matte_steel"], col, bevel=0.0008),
        base.make_uv_screen_quad(
            "DevBoard_OLED",
            width=0.028,
            height=0.014,
            curve_depth=0.0,
            segments_x=2,
            location=(-0.006, -0.011, 0.0041),
            rotation=(math.radians(-90), 0.0, 0.0),
            mat=mats["screen_placeholder"],
            col=col,
        ),
        base.make_box("DevBoard_USBC", (0.011, 0.012, 0.0042), (-0.047, 0.002, 0.0036), mats["aluminum"], col, bevel=0.0016),
        base.make_cylinder("DevBoard_Btn_RST", 0.0022, 0.0026, (-0.036, 0.014, 0.0032), mats["brass"], col, vertices=14, bevel=0.0005),
        base.make_cylinder("DevBoard_Btn_BOOT", 0.0022, 0.0026, (-0.036, -0.011, 0.0032), mats["brass"], col, vertices=14, bevel=0.0005),
        base.make_box("DevBoard_TX_LED", (0.0034, 0.0022, 0.0018), (-0.032, 0.003, 0.0026), mats["cyan_led"], col, bevel=0.0004),
        base.make_box("DevBoard_PWR_LED", (0.0034, 0.0022, 0.0018), (-0.032, -0.002, 0.0026), emerald_led, col, bevel=0.0004),
    ]

    bm_pins = bmesh.new()
    for row_y in (-0.023, 0.023):
        for i in range(14):
            px = -0.036 + i * 0.0054
            ret = bmesh.ops.create_cube(bm_pins, size=1.0)
            for v in ret["verts"]:
                v.co.x = px + v.co.x * 0.0014
                v.co.y = row_y + v.co.y * 0.0014
                v.co.z = 0.0036 + v.co.z * 0.0052
    bmesh.ops.recalc_face_normals(bm_pins, faces=bm_pins.faces)
    pin_mesh = bpy.data.meshes.new("DevBoard_Pins")
    bm_pins.to_mesh(pin_mesh)
    bm_pins.free()
    pin_obj = bpy.data.objects.new("DevBoard_Pins", pin_mesh)
    col.objects.link(pin_obj)
    base.assign_mat(pin_obj, mats["brass"])
    board_parts.append(pin_obj)

    for part in board_parts:
        part.parent = pivot


def add_room_floor(col_room, mats):
    """Add architectural concrete/slate Room_Floor directly to studio-room.glb so floor receives Cycles GI & contact shadows!"""
    floor_mat = base.make_material("Mat_Room_Floor", (0.062, 0.070, 0.086), roughness=0.88, metallic=0.03)
    floor_obj = base.make_box(
        "Room_Floor",
        (4.25, 3.10, 0.04),
        (-0.15, -0.78, -0.76),
        floor_mat,
        col_room,
        bevel=0.0,
    )
    apply_planar_uv0(floor_obj, width=4.25, depth=3.10, center_x=-0.15, center_y=-0.78)
    return floor_obj


def pack_multi_object_lightmap_uv(objs, atlas_label, island_margin=0.010):
    """
    Guarantee Layer 0 = 'UVMap' (TEXCOORD_0) and Layer 1 = 'LightmapUV' (TEXCOORD_1) on every object,
    then pack all objects together into ONE non-overlapping [0..1] LightmapUV atlas.
    """
    for obj in objs:
        mesh = obj.data
        if len(mesh.uv_layers) == 0:
            mesh.uv_layers.new(name="UVMap")
        else:
            mesh.uv_layers[0].name = "UVMap"

        if "LightmapUV" in mesh.uv_layers:
            lm_uv = mesh.uv_layers["LightmapUV"]
        else:
            lm_uv = mesh.uv_layers.new(name="LightmapUV")

        mesh.uv_layers.active = lm_uv
        lm_uv.active_render = True

    bpy.ops.object.select_all(action="DESELECT")
    for obj in objs:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(66.0),
        island_margin=island_margin,
        area_weight=0.65,
        correct_aspect=True,
        scale_to_bounds=True,
    )
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    print(f"[UV2 ATLAS PACKED] {atlas_label}: {len(objs)} meshes packed into non-overlapping LightmapUV (TEXCOORD_1)")


def make_aimed_light(name, ltype, loc, target_pt, energy, size=1.0, size_y=None, spot_deg=85, spot_blend=0.75, soft_radius=0.04):
    ldata = bpy.data.lights.new(name=name, type=ltype)
    ldata.color = (1.0, 1.0, 1.0)
    ldata.energy = energy
    if ltype == "AREA":
        if size_y is not None:
            ldata.shape = "RECTANGLE"
            ldata.size = size
            ldata.size_y = size_y
        else:
            ldata.shape = "SQUARE"
            ldata.size = size
    elif ltype == "SPOT":
        ldata.spot_size = math.radians(spot_deg)
        ldata.spot_blend = spot_blend
        ldata.shadow_soft_size = soft_radius
    elif ltype == "POINT":
        ldata.shadow_soft_size = soft_radius

    lobj = bpy.data.objects.new(name, ldata)
    lobj.location = Vector(loc)
    if target_pt is not None:
        direction = Vector(target_pt) - Vector(loc)
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(lobj)
    return lobj


def configure_cycles_baker(samples=64):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.022
    scene.cycles.max_bounces = 3
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 0
    scene.cycles.transmission_bounces = 0
    scene.render.bake.margin = 6
    scene.render.bake.margin_type = "EXTEND"

    if not scene.world:
        scene.world = bpy.data.worlds.new("BakeWorld")
    if hasattr(scene.world, "use_nodes"):
        scene.world.use_nodes = True


def set_world_strength(strength):
    bg = next((n for n in bpy.context.scene.world.node_tree.nodes if n.type == "BACKGROUND"), None)
    if bg:
        bg.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)
        bg.inputs["Strength"].default_value = strength


def suppress_all_scene_emissions(all_objs):
    """Temporarily zero out material emission on non-light meshes so each GI channel is 100% isolated."""
    saved = []
    seen_mats = set()
    for o in all_objs:
        if o.type != "MESH":
            continue
        for slot in o.material_slots:
            m = slot.material
            if m and m.name not in seen_mats and m.node_tree:
                seen_mats.add(m.name)
                for n in m.node_tree.nodes:
                    if n.type == "BSDF_PRINCIPLED" and "Emission Strength" in n.inputs:
                        old_val = n.inputs["Emission Strength"].default_value
                        if old_val > 0:
                            saved.append((n, old_val))
                            n.inputs["Emission Strength"].default_value = 0.0
    return saved


def restore_emissions(saved):
    for node, val in saved:
        node.inputs["Emission Strength"].default_value = val


def box_blur_3x3_masked(arr):
    """Gentle 3x3 edge-preserving lightmap micro-filter to remove any residual Monte Carlo speckle."""
    mask = (arr > 1e-5).astype(np.float32)
    pad_a = np.pad(arr, 1, mode="edge")
    pad_m = np.pad(mask, 1, mode="edge")
    acc = np.zeros_like(arr, dtype=np.float32)
    wsum = np.zeros_like(arr, dtype=np.float32)
    weights = (
        (1.0, (-1, -1)), (2.0, (-1, 0)), (1.0, (-1, 1)),
        (2.0, (0, -1)),  (4.0, (0, 0)),  (2.0, (0, 1)),
        (1.0, (1, -1)),  (2.0, (1, 0)),  (1.0, (1, 1)),
    )
    h, w = arr.shape
    for wt, (dy, dx) in weights:
        sub_a = pad_a[1 + dy : 1 + dy + h, 1 + dx : 1 + dx + w]
        sub_m = pad_m[1 + dy : 1 + dy + h, 1 + dx : 1 + dx + w]
        acc += sub_a * sub_m * wt
        wsum += sub_m * wt
    out = np.where(wsum > 0, acc / np.maximum(wsum, 1e-6), arr)
    return np.where(mask > 0, out, arr)


def bake_scalar_channel(target_objs, clay_mat, tex_node, res, bake_type, pass_filter=None, hide_names=()):
    """Bake a single scalar float pass across all objects in an atlas and return a (res, res) float32 array."""
    hidden = []
    for hname in hide_names:
        ho = bpy.data.objects.get(hname)
        if ho and not ho.hide_render:
            ho.hide_render = True
            hidden.append(ho)

    img = bpy.data.images.new("TempChannelBake", width=res, height=res, alpha=False, float_buffer=True)
    # Initialize black buffer
    img.pixels.foreach_set(np.zeros(res * res * 4, dtype=np.float32))
    tex_node.image = img

    nodes = clay_mat.node_tree.nodes
    for n in nodes:
        n.select = False
    tex_node.select = True
    nodes.active = tex_node

    bpy.ops.object.select_all(action="DESELECT")
    for obj in target_objs:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = target_objs[0]

    kwargs = {
        "type": bake_type,
        "margin": 6,
        "use_clear": False,
    }
    if pass_filter is not None:
        kwargs["pass_filter"] = pass_filter

    t0 = time.time()
    bpy.ops.object.bake(**kwargs)
    dt = time.time() - t0

    buf = np.empty(res * res * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    buf = buf.reshape((res, res, 4))
    # Scalar luminance from neutral white light
    scalar = (buf[:, :, 0] + buf[:, :, 1] + buf[:, :, 2]) / 3.0

    bpy.data.images.remove(img)
    for ho in hidden:
        ho.hide_render = False

    nz = scalar[scalar > 1e-4]
    p99 = float(np.percentile(nz, 99.2)) if nz.size > 0 else 0.0
    print(f"   -> Baked {bake_type} ({len(target_objs)} objs) in {dt:.1f}s | p99={p99:.3f}")
    return scalar


def save_rgb_png(path, r_ch, g_ch, b_ch, res, encode_hdr=True):
    """Encode 3 linear GI channels with sqrt(clamp(L / HDR_CEILING)) into an 8-bit lossless PNG."""
    rgba = np.ones((res, res, 4), dtype=np.float32)
    for idx, ch in enumerate((r_ch, g_ch, b_ch)):
        smoothed = box_blur_3x3_masked(ch)
        if encode_hdr:
            encoded = np.sqrt(np.clip(smoothed / HDR_CEILING, 0.0, 1.0))
        else:
            encoded = np.clip(smoothed, 0.0, 1.0)
        rgba[:, :, idx] = encoded

    out_img = bpy.data.images.new("OutPacked", width=res, height=res, alpha=False, float_buffer=False)
    out_img.colorspace_settings.name = "Non-Color"
    out_img.pixels.foreach_set(rgba.ravel())
    out_img.filepath_raw = path
    out_img.file_format = "PNG"
    out_img.save()
    bpy.data.images.remove(out_img)
    print(f"[SAVED LIGHTMAP] {path} ({os.path.getsize(path)/1024:.1f} KB)")


def bake_3channel_gi_and_ao_for_atlas(atlas_name, target_objs, all_scene_objs, res, rgb_out_path, ao_out_path):
    """
    Swap target_objs + bounce scene to neutral 0.72 architectural clay, bake:
      - R: Window Diagonal Slant + Skylight Fill GI
      - G: Architect Desk Lamp Cone + Desk Bounce GI
      - B: Slatted Wall Indirect Cove LED + Dual-Monitor Glow GI
      - AO: Pure Cycles Ambient Occlusion
    Then restore every original PBR material cleanly!
    """
    print(f"\n=== BAKING 3-CHANNEL CYCLES GI ATLAS: {atlas_name} ({res}x{res}, {len(target_objs)} meshes) ===")

    # Save original materials across ALL bakeable static meshes so indirect GI bounces off neutral clay (not 0-diffuse metal!)
    saved_mats = {}
    clay_mat = bpy.data.materials.new(name=f"ClayBake_{atlas_name}")
    nodes = clay_mat.node_tree.nodes
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (0.72, 0.72, 0.72, 1.0)
    bsdf.inputs["Roughness"].default_value = 1.0
    bsdf.inputs["Metallic"].default_value = 0.0

    tex_node = nodes.new("ShaderNodeTexImage")
    uv_node = nodes.new("ShaderNodeUVMap")
    uv_node.uv_map = "LightmapUV"
    clay_mat.node_tree.links.new(uv_node.outputs["UV"], tex_node.inputs["Vector"])

    for obj in all_scene_objs:
        if is_bakeable_mesh(obj):
            saved_mats[obj.name] = list(obj.data.materials)
            obj.data.materials.clear()
            obj.data.materials.append(clay_mat)

    saved_emissions = suppress_all_scene_emissions(all_scene_objs)

    # 1. CHANNEL R — Left Window Architectural Slant (with Window Mullion Shadows!) + Soft Room Fill
    configure_cycles_baker(samples=64)
    set_world_strength(0.06)
    l_win = make_aimed_light(
        "Bake_R_WindowSlant",
        "AREA",
        loc=(-2.05, -0.10, 0.76),
        target_pt=(0.15, 0.05, 0.02),
        energy=68.0,
        size=0.86,
        size_y=1.08,
    )
    l_sky = make_aimed_light(
        "Bake_R_SkyFill",
        "AREA",
        loc=(0.75, -1.75, 1.85),
        target_pt=(-0.10, 0.15, 0.05),
        energy=28.0,
        size=2.6,
    )
    ch_r = bake_scalar_channel(
        target_objs,
        clay_mat,
        tex_node,
        res,
        bake_type="DIFFUSE",
        pass_filter={"DIRECT", "INDIRECT"},
        hide_names=("Window_Glass",),
    )
    bpy.data.objects.remove(l_win, do_unlink=True)
    bpy.data.objects.remove(l_sky, do_unlink=True)

    # 2. CHANNEL G — Articulated Brass Architect Desk Lamp Cone + Warm Desk Bounce
    set_world_strength(0.0)
    bulb_obj = bpy.data.objects.get("Lamp_Bulb")
    bulb_loc = tuple(bulb_obj.location) if bulb_obj else (-0.525, -0.13, 0.495)
    l_lamp_spot = make_aimed_light(
        "Bake_G_DeskLampSpot",
        "SPOT",
        loc=bulb_loc,
        target_pt=(-0.18, -0.10, 0.0),
        energy=18.0,
        spot_deg=92,
        spot_blend=0.78,
        soft_radius=0.036,
    )
    l_lamp_pt = make_aimed_light(
        "Bake_G_DeskLampFill",
        "POINT",
        loc=(bulb_loc[0], bulb_loc[1], bulb_loc[2] - 0.02),
        target_pt=None,
        energy=2.2,
        soft_radius=0.03,
    )
    ch_g = bake_scalar_channel(
        target_objs,
        clay_mat,
        tex_node,
        res,
        bake_type="DIFFUSE",
        pass_filter={"DIRECT", "INDIRECT"},
        hide_names=("Lamp_Bulb",),
    )
    bpy.data.objects.remove(l_lamp_spot, do_unlink=True)
    bpy.data.objects.remove(l_lamp_pt, do_unlink=True)

    # 3. CHANNEL B — Slatted Walnut Wall Cove LED Strip + Dual-Monitor Ambient Screen Glow
    set_world_strength(0.0)
    l_cove_up = make_aimed_light(
        "Bake_B_WallCoveUp",
        "AREA",
        loc=(0.0, 0.635, 0.045),
        target_pt=(0.0, 0.655, 0.85),
        energy=22.0,
        size=1.80,
        size_y=0.08,
    )
    l_cove_fwd = make_aimed_light(
        "Bake_B_WallCoveFwd",
        "AREA",
        loc=(0.0, 0.630, 0.05),
        target_pt=(0.0, 0.10, 0.15),
        energy=9.5,
        size=1.80,
        size_y=0.08,
    )
    l_scr_main = make_aimed_light(
        "Bake_B_MainMonitorGlow",
        "AREA",
        loc=(-0.05, 0.182, 0.36),
        target_pt=(-0.05, -0.35, 0.05),
        energy=4.6,
        size=0.74,
        size_y=0.30,
    )
    l_scr_side = make_aimed_light(
        "Bake_B_SideMonitorGlow",
        "AREA",
        loc=(0.50, 0.145, 0.38),
        target_pt=(0.25, -0.25, 0.08),
        energy=2.4,
        size=0.25,
        size_y=0.42,
    )
    ch_b = bake_scalar_channel(
        target_objs,
        clay_mat,
        tex_node,
        res,
        bake_type="DIFFUSE",
        pass_filter={"DIRECT", "INDIRECT"},
        hide_names=("Wall_LED_Strip", "Screen_Main", "Screen_Side"),
    )
    for lo in (l_cove_up, l_cove_fwd, l_scr_main, l_scr_side):
        bpy.data.objects.remove(lo, do_unlink=True)

    # 4. CYCLES AMBIENT OCCLUSION PASS
    configure_cycles_baker(samples=48)
    if hasattr(bpy.context.scene.world, "light_settings"):
        bpy.context.scene.world.light_settings.distance = 0.45
    ch_ao = bake_scalar_channel(
        target_objs,
        clay_mat,
        tex_node,
        res,
        bake_type="AO",
        pass_filter=None,
    )

    # Save packed RGB GI PNG + Grayscale AO PNG
    save_rgb_png(rgb_out_path, ch_r, ch_g, ch_b, res, encode_hdr=True)
    save_rgb_png(ao_out_path, ch_ao, ch_ao, ch_ao, res, encode_hdr=False)

    # Restore original PBR materials & emissions, and set active UV index back to 0 (UVMap = TEXCOORD_0)
    restore_emissions(saved_emissions)
    for obj in all_scene_objs:
        if obj.name in saved_mats:
            obj.data.materials.clear()
            for orig_m in saved_mats[obj.name]:
                obj.data.materials.append(orig_m)
    bpy.data.materials.remove(clay_mat)


def main():
    t_start = time.time()
    base.OUTPUT_DIR = MODELS_DIR
    base.PREVIEW_PATH = PREVIEW_PATH

    base.clear_scene()
    mats = base.create_palette()
    root_col = bpy.context.scene.collection

    col_ws = bpy.data.collections.new("DeskWorkstation")
    col_lamp = bpy.data.collections.new("ArchitectLamp")
    col_comp = bpy.data.collections.new("DeskCompanions")
    col_room = bpy.data.collections.new("StudioRoom")
    col_hw = bpy.data.collections.new("HardwareDevKit")
    for c in (col_ws, col_lamp, col_comp, col_room, col_hw):
        root_col.children.link(c)

    base.build_workstation(col_ws, mats)
    base.build_architect_lamp(col_lamp, mats)
    base.build_companions(col_comp, mats)
    base.build_studio_room(col_room, mats)
    build_esp32_devkit(col_hw, mats)
    add_room_floor(col_room, mats)

    # Deterministic planar UV0 for tiled wood/felt surfaces
    desk_top = bpy.data.objects.get("Desk_Top")
    desk_mat = bpy.data.objects.get("Desk_Mat")
    if desk_top:
        apply_planar_uv0(desk_top, width=1.92, depth=0.86, center_x=0.0, center_y=0.0)
    if desk_mat:
        apply_planar_uv0(desk_mat, width=0.98, depth=0.44, center_x=-0.02, center_y=-0.13)

    # Partition bakeable meshes into 2 high-density UV2 atlases
    room_bake_objs = [o for o in col_room.objects if is_bakeable_mesh(o)]
    desk_bake_objs = [
        o
        for col in (col_ws, col_lamp, col_comp, col_hw)
        for o in col.objects
        if is_bakeable_mesh(o)
    ]
    all_objs = list(bpy.data.objects)

    pack_multi_object_lightmap_uv(room_bake_objs, "Atlas_A_StudioRoom", island_margin=0.010)
    pack_multi_object_lightmap_uv(desk_bake_objs, "Atlas_B_DeskWorkstation", island_margin=0.010)

    # Bake both 3-channel RGB GI + AO atlases
    bake_3channel_gi_and_ao_for_atlas(
        "Atlas_A_StudioRoom",
        room_bake_objs,
        all_objs,
        res=1024,
        rgb_out_path=os.path.join(TEXTURES_DIR, "room-gi-rgb.png"),
        ao_out_path=os.path.join(TEXTURES_DIR, "room-ao.png"),
    )
    bake_3channel_gi_and_ao_for_atlas(
        "Atlas_B_DeskWorkstation",
        desk_bake_objs,
        all_objs,
        res=1024,
        rgb_out_path=os.path.join(TEXTURES_DIR, "desk-gi-rgb.png"),
        ao_out_path=os.path.join(TEXTURES_DIR, "desk-ao.png"),
    )

    # Ensure UVMap (index 0) is active before glTF export so UVMap -> TEXCOORD_0 and LightmapUV -> TEXCOORD_1
    for obj in room_bake_objs + desk_bake_objs:
        if len(obj.data.uv_layers) >= 2:
            obj.data.uv_layers.active_index = 0
            obj.data.uv_layers[0].active_render = True

    # Export all 5 modular Draco-compressed GLBs with dual UVs
    base.export_collection_glb(col_ws, os.path.join(MODELS_DIR, "desk-workstation.glb"))
    base.export_collection_glb(col_lamp, os.path.join(MODELS_DIR, "architect-lamp.glb"))
    base.export_collection_glb(col_comp, os.path.join(MODELS_DIR, "desk-companions.glb"))
    base.export_collection_glb(col_room, os.path.join(MODELS_DIR, "studio-room.glb"))
    base.export_collection_glb(col_hw, os.path.join(MODELS_DIR, "esp32-devkit.glb"))

    print(f"\n[COMPLETE] Full 3-Channel Cycles GI + Dual-UV Draco Pipeline finished in {time.time() - t_start:.1f}s!")


if __name__ == "__main__":
    main()
