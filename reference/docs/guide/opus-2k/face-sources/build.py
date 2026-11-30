"""Bake a signed-off source photo into a posed-neutral 3D head, offline.

python build.py --photos /path/to/key.jpg-directory --model face_landmarker.task \
    --canonical canonical_face_model.obj --segmenter selfie_multiclass.tflite [--keys james]
"""

import argparse
import base64
import hashlib
import json
import subprocess
from pathlib import Path

import cv2
import mediapipe as mp
import numpy as np
from PIL import Image, ImageOps
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import Delaunay, cKDTree, ConvexHull

HERE = Path(__file__).resolve().parent
GAME = HERE.parents[4] / "game-library/web/opus-2k"
GRID = (75, 91)
SIZE = (1024, 640)
EYES = [33, 133, 362, 263]
MODEL_SHA = "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff"
CANONICAL_SHA = "8bac80443397e113f41a8b565ea72c59390bc031d9defab289dba7bc0c54e618"


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def template(key):
    code = """import {portraitTemplate} from './star-head.js';
import {roster} from './roster.js';
let profile=roster.find(p=>p.key===process.argv[1]);
console.log(JSON.stringify({...portraitTemplate(profile),skin:profile.skin}));"""
    raw = json.loads(
        subprocess.check_output(["node", "--input-type=module", "-e", code, key], cwd=GAME)
    )
    return (
        np.asarray(raw["xyz"], np.float32).reshape(*GRID, 3),
        np.asarray(raw["color"], np.float32).reshape(*GRID, 3),
        raw["skin"],
    )


def detect(detector, image, crop):
    h, w = image.shape[:2]
    left, top, right, bottom = (
        (0, 0, w, h) if not crop else tuple(int(f * k) for f, k in zip(crop, (w, h, w, h)))
    )
    roi = np.ascontiguousarray(image[top:bottom, left:right])
    factor = min(1.0, 1100 / max(roi.shape[:2]))
    scan = cv2.resize(roi, None, fx=factor, fy=factor, interpolation=cv2.INTER_AREA)
    result = detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=scan))
    if not result.face_landmarks:
        raise ValueError("No face detected; select a tighter crop")
    face = max(
        result.face_landmarks,
        key=lambda face: np.ptp([p.x for p in face]) * np.ptp([p.y for p in face]),
    )
    points = np.array(
        [
            [p.x * (right - left) + left, p.y * (bottom - top) + top, p.z * (right - left)]
            for p in face[:468]
        ]
    )
    return points


def mask_head(segmenter, image, crop, points):
    h, w = image.shape[:2]
    l, t, r, b = tuple(int(f * k) for f, k in zip(crop, (w, h, w, h)))
    roi = image[t:b, l:r]
    scale = min(1, 640 / max(roi.shape[:2]))
    small = cv2.resize(roi, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    result = segmenter.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=small))
    # Google SelfieMulticlass: 1 hair, 3 face-skin, 5 accessories (headbands).
    category = result.category_mask.numpy_view()
    head = np.isin(category, [1, 3, 5]).astype(np.uint8)
    labels = cv2.connectedComponents(head)[1]
    px, py = np.rint((points[4, :2] - [l, t]) * scale).astype(int)
    face_id = labels[py, px]
    if face_id:
        head = (labels == face_id).astype(np.uint8)
    head = cv2.morphologyEx(head, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    # The semantic pass occasionally splits a dark eyebrow or beard from the face.
    hull = cv2.convexHull(np.round((points[:, :2] - [l, t]) * scale).astype(np.int32))
    cv2.fillConvexPoly(head, hull, 1)
    ff = head.copy()
    cv2.floodFill(ff, None, (0, 0), 2)
    head = (ff != 2).astype(np.uint8)
    ys = np.where(head[:, px])[0]
    top = t + ys[0] / scale
    return head, (l, t, scale), top


def rectify(points, canonical, xyz, top, key):
    # Similarity Procrustes removes roll, yaw and pitch while retaining player-specific
    # landmark offsets. Source pixels remain attached to their own triangle vertices.
    camera = points * np.array([1.0, -1.0, -1.0])
    x = camera - camera.mean(axis=0)
    u, _, vt = np.linalg.svd(x.T @ (canonical - canonical.mean(axis=0)))
    if np.linalg.det(u @ vt) < 0:
        u[:, -1] *= -1
    stable = x @ (u @ vt)
    stable -= stable[EYES].mean(axis=0)
    eyespan = abs(stable[[362, 263], 0].mean() - stable[[33, 133], 0].mean())
    w = xyz[:, :, 0].max()
    sx = 0.095 * (w / 0.123) / eyespan
    # Lower skinned region follows the actual jaw of the (possibly bearded) mesh.
    chin = xyz[:, :, 1].min() + 0.008
    if key in ("james", "harden"):
        # The landmark locates the jaw inside the beard. The visible fringe is
        # supplied by the segmented colour extending onto the separate chin volume.
        chin = max(chin, -0.111 if key == "james" else -0.092)
    sy = (0.072 - chin) / (-stable[152, 1])
    eye_y = points[EYES, 1].mean()
    upper_ratio = np.clip((eye_y - points[10, 1]) / max(8, eye_y - top), 0.49, 0.99)
    sy_upper = (xyz[:, :, 1].max() - 0.072) * upper_ratio / max(1.0, stable[10, 1])
    corrected = np.column_stack(
        (
            stable[:, 0] * sx,
            0.072 + stable[:, 1] * np.where(stable[:, 1] < 0, sy, sy_upper),
            stable[:, 2] * sx,
        )
    )
    # Wrap the sides of the photograph past the zygomatic arch; eyes and nose keep
    # their measured spacing while the earward face contour reaches the temple.
    lateral = abs(corrected[:, 0]) / w
    corrected[:, 0] *= 1 + 0.34 * np.clip((lateral - 0.31) / 0.69, 0, 1) ** 1.30
    forehead = xyz[53, 45, 2]
    corrected[:, 2] += forehead - 0.012
    return corrected


def resample_grid(field, shape):
    # Column/row endpoints are defined at u=0/1 and v=0/1, not pixel centres.
    h, w = shape
    u, v = np.meshgrid(
        np.linspace(0, GRID[1] - 1, w, dtype=np.float32),
        np.linspace(0, GRID[0] - 1, h, dtype=np.float32),
    )
    return cv2.remap(field, u, v, cv2.INTER_LINEAR)


def bake(key, original, detector, segmenter, canonical, crop):
    xyz, pigment, skin = template(key)
    image = np.array(ImageOps.exif_transpose(Image.open(original)).convert("RGB"))
    points = detect(detector, image, crop)
    head, (left, top, scale), top_y = mask_head(segmenter, image, crop, points)
    face = rectify(points, canonical, xyz, top_y, key)
    triangles = Delaunay(face[:, :2])
    interpolator = LinearNDInterpolator(triangles, np.column_stack((points[:, :2], face[:, 2])))
    w, h = SIZE
    shell = resample_grid(xyz, (h, w))
    mapped = interpolator(shell[:, :, :2])
    angle = (np.linspace(0, 1, w) - 0.5) * 2 * np.pi
    visible = np.isfinite(mapped[:, :, 0]) & (np.cos(angle)[None, :] > 0.08)
    inside = cv2.distanceTransform(visible.astype(np.uint8), cv2.DIST_L2, 5)
    depth_fade = np.clip(inside / 24, 0, 1)
    height_fade = np.clip((0.144 - shell[:, :, 1]) / 0.044, 0, 1)
    depth = np.nan_to_num(mapped[:, :, 2] - shell[:, :, 2]) * depth_fade * height_fade
    depth = clamp_depth(depth)
    reduced = cv2.resize(depth, (GRID[1], GRID[0]), interpolation=cv2.INTER_AREA)
    zbytes = np.rint(reduced / 0.0007 + 128).clip(0, 255).astype(np.uint8).tobytes()

    # Landmarks end at the upper forehead and at the jaw. Continue the warp across
    # the actual hairline, bald scalp, sideburns and beard using the neighbouring
    # contour anchors, with a semantic matte excluding the photographic background.
    anchors = ConvexHull(face[:, :2]).vertices
    tree = cKDTree(face[anchors, :2])
    outside = ~np.isfinite(mapped[:, :, 0])
    qry = shell[:, :, :2][outside]
    coeff = np.linalg.lstsq(
        face[:, :2] - face[:, :2].mean(axis=0),
        points[:, :2] - points[:, :2].mean(axis=0),
        rcond=None,
    )[0]
    dist, nearest = tree.query(qry, k=5)
    weights = 1 / np.maximum(dist, 0.001) ** 3
    weights /= weights.sum(axis=1, keepdims=True)
    nearest = anchors[nearest]
    extrapolated = points[nearest, :2] + (qry[:, None, :] - face[nearest, :2]) @ coeff
    mapped[outside, :2] = np.sum(extrapolated * weights[:, :, None], axis=1)
    crown_x = points[10, 0] + 0.40 * (points[10, 0] - points[EYES, 0].mean())
    crown_col = np.clip(round((crown_x - left) * scale), 0, head.shape[1] - 1)
    crown_rows = np.where(head[:, crown_col])[0]
    if len(crown_rows):
        crown_y = top + (crown_rows[0] + 0.010 * head.shape[0]) / scale
        end = mapped[-1, w // 2, :2].copy()
        apex = np.clip((shell[:, :, 1] - face[10, 1]) / (xyz[:, :, 1].max() - face[10, 1]), 0, 1)
        mapped[:, :, :2] += (np.array([crown_x, crown_y]) - end)[None, None, :] * apex[
            :, :, None
        ] ** 1.45
    mx = mapped[:, :, 0].astype(np.float32)
    my = mapped[:, :, 1].astype(np.float32)
    matte = cv2.distanceTransform(head, cv2.DIST_L2, 5)
    coverage = cv2.remap(matte, ((mx - left) * scale), ((my - top) * scale), cv2.INTER_LINEAR)
    fade = np.clip(coverage / (max(head.shape) * 0.016), 0, 1)
    # Silhouette screens fold back toward the front at the back of the sphere.
    # Reconstruct the occluded rear from colour at each side instead.
    angle_fade = np.clip((np.cos(angle) + 0.06) / 0.48, 0, 1)
    fade *= angle_fade[None, :]
    fade = fade * fade * (3 - 2 * fade)
    photo = cv2.remap(image, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(
        np.float32
    )
    base = resample_grid(pigment, (h, w))
    base = 255 * np.where(
        base < 0.0031308, 12.92 * base, 1.055 * np.maximum(base, 0) ** (1 / 2.4) - 0.055
    )
    # Balance global exposure against the body without removing brows, beard or local
    # complexion. The sampler only uses the cheek/high forehead skin of this person.
    x = shell[:, :, 0]
    y = shell[:, :, 1]
    cheeks = (np.abs(x) > 0.040) & (np.abs(x) < 0.078) & (y > 0.020) & (y < 0.046) & (fade > 0.97)
    target = np.array([skin >> 16, (skin >> 8) & 255, skin & 255], float)
    med = np.median(photo[cheeks], axis=0)
    gain = np.clip(target / np.maximum(med, 12), 0.52, 2.45)
    photo *= gain
    photo = cv2.bilateralFilter(np.clip(photo, 0, 255), 7, 17, 3)
    lab = cv2.cvtColor(photo / 255.0, cv2.COLOR_RGB2LAB)
    skin_lab = cv2.cvtColor(np.float32([[target]]) / 255, cv2.COLOR_RGB2LAB)[0, 0]
    med_lab = np.median(lab[cheeks], axis=0)
    # Neutralise the yellow gym lights and reduce broad flash highlights while
    # retaining the individual pigment, eye colour, freckles and beard shadows.
    delta = lab[:, :, 0] - med_lab[0]
    light = 0.87 * delta - 0.29 * np.maximum(0, delta - 8)
    lab[:, :, 0] = np.clip(skin_lab[0] + light, 0, 100)
    lab[:, :, 1:] = skin_lab[1:] + 0.75 * (lab[:, :, 1:] - med_lab[1:])
    lab[:, :, 1:] *= 1 - 0.34 * np.clip((lab[:, :, 0] - skin_lab[0] - 3) / 35, 0, 1)[:, :, None]
    photo = np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB) * 255, 0, 255)
    # Correct asymmetric studio / arena illumination across the forehead and sides.
    valid = (fade > 0.60).astype(np.float32)
    diffuse = cv2.GaussianBlur(photo * valid[:, :, None], (0, 0), 28) / np.maximum(
        0.001, cv2.GaussianBlur(valid, (0, 0), 28)[:, :, None]
    )
    photo += 0.20 * (diffuse[:, ::-1] - diffuse) * np.minimum(valid[:, ::-1], valid)[:, :, None]
    # Match broad illumination at the circumference. Texture detail and local nose/
    # eyelid contrast are preserved. This avoids a hard differently lit facial oval.
    # Reconstruct non-visible skin/hair with broad side colour sampled on the
    # same horizontal section. Avoid considering any eye or mouth in this pass.
    for side in [-1, 1]:
        cols = (angle * side > 0.80) & (angle * side < 1.40)
        sw = np.minimum(fade[:, cols], 1)
        col = photo[:, cols]
        denom = sw.sum(axis=1, keepdims=True)
        sampled = (col * sw[:, :, None]).sum(axis=1) / np.maximum(denom, 0.001)
        good = np.where(denom[:, 0] > 4)[0]
        if not len(good):
            continue
        sampled = np.stack(
            [np.interp(np.arange(h), good, sampled[good, c]) for c in range(3)], axis=-1
        )
        sampled = cv2.GaussianBlur(sampled.astype(np.float32)[:, None, :], (1, 41), 9)
        skin_y = np.clip((shell[:, :, 1] + 0.04) / 0.04, 0, 1) * np.clip(
            (0.130 - shell[:, :, 1]) / 0.035, 0, 1
        )
        amt = (0.88 - 0.65 * skin_y)[:, :, None]
        where = angle * side >= 0
        base[:, where] = (1 - amt[:, where]) * base[:, where] + amt[:, where] * sampled
    # The rear hairline runs down behind the ears. Hair and beard colour at the
    # temple cannot simply be extruded in horizontal stripes across the nape.
    skin_rgb = target[None, None, :]
    profiles = {
        "james": ([50, 39, 33], 0.67),
        "bryant": ([76, 56, 41], 0.08),
        "oneal": ([67, 52, 43], 0.07),
        "jokic": ([89, 67, 54], 0.82),
        "durant": ([42, 35, 31], 0.49),
        "nowitzki": ([140, 109, 78], 0.94),
        "curry": ([53, 41, 30], 0.97),
        "harden": ([39, 30, 28], 0.98),
        "antetokounmpo": ([40, 31, 31], 0.99),
        "iverson": ([46, 34, 30], 0.92),
    }
    hair_rgb, density = profiles[key]
    a = np.abs(angle)[None, :]
    side_curve = 1 / (1 + np.exp((a - 1.37) * 4))
    hairline = -0.004 + 0.148 * side_curve
    hairs = np.clip((y - hairline) / (0.012 if density > 0.70 else 0.035) + 0.5, 0, 1) * density
    noise = np.random.default_rng(sum(map(ord, key))).normal(0, 1, (h, w)).astype(np.float32)
    noise = 0.58 * noise + 0.42 * cv2.GaussianBlur(noise, (5, 5), 1) * 3
    grain = noise * (0.8 + 3.8 * hairs)
    rear = (
        skin_rgb * (1 - hairs[:, :, None]) + np.asarray(hair_rgb)[None, None, :] * hairs[:, :, None]
    )
    rear += grain[:, :, None]
    if key == "iverson":
        band = np.clip((0.017 - np.abs(y - (0.105 + 0.017 * np.cos(angle)))) / 0.004, 0, 1)
        rear = (
            rear * (1 - band[:, :, None])
            + np.asarray([139, 15, 22])[None, None, :] * band[:, :, None]
        )
    rear_fade = np.clip((a - 0.89) / 1.12, 0, 1)
    base = base * (1 - rear_fade[:, :, None]) + rear * rear_fade[:, :, None]
    shaded = base * (1 - fade[..., None]) + photo * fade[..., None]
    # JPEG's bottom strip is reserved for separately coloured hair and ears.
    out = np.full((h, w, 3), 255, np.uint8)
    content = cv2.resize(shaded, (w, round(h * 0.984)), interpolation=cv2.INTER_AREA)
    out[: len(content)] = np.flipud(np.clip(content, 0, 255).astype(np.uint8))
    # Extend the physical chin texels past the UV seam for trilinear minification.
    # Only the corner used by the separately coloured ears should be plain white.
    out[len(content) :] = out[len(content) - 1]
    out[len(content) + 3 :, -32:] = 255
    Image.fromarray(out).save(
        GAME / "faces" / f"{key}.jpg", quality=93, subsampling=0, optimize=True
    )
    return base64.b64encode(zbytes).decode()


def clamp_depth(depth):
    return np.clip(depth, -0.043, 0.048)


def write_credits(entries):
    changes = "照片经裁剪、姿态校正、肤色与边界融合，制成球员三维头部的曲面纹理和深度数据。"
    names = ["title", "author", "filePage", "license", "licenseUrl", "originalUrl"]
    credits = {}
    for entry in sorted(entries, key=lambda e: e["key"]):
        credit = {name: entry[name] for name in names}
        credit.update(attribution=entry.get("attribution", ""), changes=changes)
        credits[entry["key"]] = credit
    (GAME / "faces/credits.js").write_text(
        "// Generated from face-sources/sources.json.\nexport const photoCredits = "
        + json.dumps(credits, ensure_ascii=False, indent=2)
        + ";\n"
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--photos", type=Path, required=True)
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--canonical", type=Path, required=True)
    parser.add_argument("--segmenter", type=Path, required=True)
    parser.add_argument("--keys", nargs="+")
    args = parser.parse_args()
    assert digest(args.model) == MODEL_SHA and digest(args.canonical) == CANONICAL_SHA
    assert (
        digest(args.segmenter) == "c6748b1253a99067ef71f7e26ca71096cd449baefa8f101900ea23016507e0e0"
    )
    entries = json.loads((HERE / "sources.json").read_text())
    write_credits(entries)
    canonical = np.asarray(
        [
            list(map(float, line.split()[1:4]))
            for line in args.canonical.read_text().splitlines()
            if line.startswith("v ")
        ]
    )
    opts = mp.tasks.vision.FaceLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(args.model)),
        num_faces=3,
        min_face_detection_confidence=0.30,
    )
    depthpath = GAME / "faces/depth.js"
    depth = json.loads(
        depthpath.read_text().split("export const faceDepth = ", 1)[1].strip().rstrip(";")
    )
    segopts = mp.tasks.vision.ImageSegmenterOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(args.segmenter)),
        output_category_mask=True,
        output_confidence_masks=False,
    )
    with mp.tasks.vision.FaceLandmarker.create_from_options(
        opts
    ) as detector, mp.tasks.vision.ImageSegmenter.create_from_options(segopts) as segmenter:
        for entry in entries:
            key = entry["key"]
            if args.keys and key not in args.keys:
                continue
            source = args.photos / f"{key}.jpg"
            assert digest(source) == entry["sha256"], key + " source hash mismatch"
            depth[key] = bake(key, source, detector, segmenter, canonical, entry.get("crop"))
            print(key, flush=True)
    depthpath.write_text(
        "// Generated by reference/docs/guide/opus-2k/face-sources/build.py\nexport const faceDepth = "
        + json.dumps(dict(sorted(depth.items())), indent=2)
        + ";\n"
    )


if __name__ == "__main__":
    main()
