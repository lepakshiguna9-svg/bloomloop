"""Cut and optimise BloomLoop image assets.

Put downloaded images in frontend/assets-raw/ with the agreed names, then run from frontend/:
    python scripts/cut_assets.py

- Names in CUTOUTS get their plain background removed. Only background connected to the image
  edge is removed (flood fill), so white jasmine inside the subject is kept. Edges get a soft
  alpha ramp and the white fringe is removed (colour decontamination).
- Everything else is resized and re-encoded.
- Output: public/assets/<name>.webp, plus assets-raw/_preview.png (each cut on dark and light
  grounds) to check the edges by eye.
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "assets-raw"
OUT = ROOT / "public" / "assets"

CUTOUTS = {
    "hero-garland", "hero-hands", "petal-marigold", "petal-rose", "petal-jasmine",
    "output-incense", "output-compost", "output-dye", "output-garland", "petals-loose", "garland-strand", "petal-marigold-yellow", "petal-rose-pink", "leaf-mango", "petal-falling", "empty-events", "empty-collections",
}
MAX_SIDE = {"cutout": 1600, "photo": 2400}
FLOOD_TOLERANCE = 28   # how far from the background colour still counts as background
SOFT_RANGE = 60        # colour distance over which edge pixels fade from clear to solid
SENTINEL = (255, 0, 254)


def background_colour(rgb: np.ndarray) -> np.ndarray:
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    return np.median(border, axis=0)


def cut(img: Image.Image) -> Image.Image:
    rgb_img = img.convert("RGB")
    rgb = np.asarray(rgb_img).astype(np.float32)
    bg = background_colour(rgb)
    h, w, _ = rgb.shape

    # Flood fill the background from points along the border.
    filled = rgb_img.copy()
    step = max(8, min(w, h) // 60)
    seeds = [(x, 0) for x in range(0, w, step)] + [(x, h - 1) for x in range(0, w, step)]
    seeds += [(0, y) for y in range(0, h, step)] + [(w - 1, y) for y in range(0, h, step)]
    for x, y in seeds:
        px = np.asarray(filled.getpixel((x, y)), dtype=np.float32)
        if tuple(px.astype(int)) == SENTINEL:
            continue
        if np.linalg.norm(px - bg) <= FLOOD_TOLERANCE:
            ImageDraw.floodfill(filled, (x, y), SENTINEL, thresh=FLOOD_TOLERANCE)
    bg_mask = np.all(np.asarray(filled) == SENTINEL, axis=-1)

    # Soft edge: in a thin ring around the background, alpha follows colour distance.
    dist = np.linalg.norm(rgb - bg, axis=-1)
    ring = np.asarray(Image.fromarray((bg_mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    alpha = np.ones((h, w), dtype=np.float32)
    alpha[bg_mask] = 0
    edge = ring & ~bg_mask
    alpha[edge] = np.clip((dist[edge] - FLOOD_TOLERANCE * 0.5) / SOFT_RANGE, 0, 1)
    alpha = np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))) / 255.0

    # Remove the background tint from semi-transparent edge pixels.
    a = np.clip(alpha, 1e-3, 1)[..., None]
    clean = np.clip((rgb - bg * (1 - a)) / a, 0, 255)
    clean = np.where(alpha[..., None] > 0.98, rgb, clean)

    out = Image.fromarray(np.dstack([clean, alpha * 255]).astype(np.uint8), "RGBA")
    box = out.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if box:
        pad = int(max(w, h) * 0.02)
        box = (max(0, box[0] - pad), max(0, box[1] - pad), min(w, box[2] + pad), min(h, box[3] + pad))
        out = out.crop(box)
    return out


def fit(img: Image.Image, side: int) -> Image.Image:
    img = img.copy()
    img.thumbnail((side, side), Image.LANCZOS)
    return img


def main() -> int:
    if not RAW.exists():
        print(f"Put images in {RAW}")
        return 1
    OUT.mkdir(parents=True, exist_ok=True)
    previews: list[Image.Image] = []
    files = sorted(p for p in RAW.iterdir() if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"} and not p.name.startswith("_"))
    for path in files:
        name = path.stem.lower()
        img = Image.open(path)
        if name in CUTOUTS:
            result = fit(cut(img), MAX_SIDE["cutout"])
            result.save(OUT / f"{name}.webp", "WEBP", quality=90, method=6)
            previews.append(result)
            kind = "cut out"
        else:
            result = fit(img.convert("RGB"), MAX_SIDE["photo"])
            result.save(OUT / f"{name}.webp", "WEBP", quality=84, method=6)
            kind = "photo"
        print(f"{kind:8} {path.name} -> public/assets/{name}.webp {result.size[0]}x{result.size[1]}")

    if previews:
        tile = 360
        sheet = Image.new("RGB", (tile * len(previews), tile * 2), (40, 44, 32))
        light = Image.new("RGB", (tile * len(previews), tile), (244, 244, 237))
        sheet.paste(light, (0, tile))
        for i, p in enumerate(previews):
            t = fit(p, tile - 20)
            for row in (0, 1):
                sheet.paste(t, (i * tile + (tile - t.width) // 2, row * tile + (tile - t.height) // 2), t)
        sheet.save(RAW / "_preview.png")
        print("preview: assets-raw/_preview.png")
    return 0


if __name__ == "__main__":
    sys.exit(main())
