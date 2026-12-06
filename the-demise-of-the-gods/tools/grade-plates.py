#!/usr/bin/env python3
"""统一六幅场景底板的色彩脚本。

做法不是套一个滤镜，而是把每幅画重新映射到同一条"胶片"上：
同一黑场、同一白场、同一对比曲线、同一颗颗粒，只保留每幕自己的
情绪色。这样六幕既像一部片子，又能一眼分出是第几幕。

用法：
    python3 tools/grade-plates.py --out assets/art/v3
    python3 tools/grade-plates.py --out /tmp/preview --compare
"""
import argparse
import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

# 每一幕的"胶片参数"。shadow / highlight 是阴影与高光的染色方向，
# sat 是饱和度上限，lift 是黑场抬升，gain 是高光压缩。
ACTS = {
    "prologue": dict(shadow=(0.90, 1.00, 1.06), highlight=(1.03, 1.00, 0.95), sat=0.90, lift=0.018, gain=0.94),
    "district": dict(shadow=(0.87, 0.96, 1.05), highlight=(1.10, 0.99, 0.86), sat=1.00, lift=0.016, gain=0.94),
    "covenant": dict(shadow=(0.92, 1.02, 0.99), highlight=(1.02, 1.03, 0.94), sat=0.86, lift=0.022, gain=0.92),
    "fate":     dict(shadow=(0.96, 0.92, 1.10), highlight=(1.03, 0.99, 1.00), sat=0.88, lift=0.014, gain=0.93),
    "dawn":     dict(shadow=(1.05, 0.95, 0.91), highlight=(1.13, 1.00, 0.86), sat=1.06, lift=0.012, gain=0.95),
    "finale":   dict(shadow=(0.95, 0.99, 1.04), highlight=(1.10, 1.05, 0.92), sat=0.82, lift=0.024, gain=0.90),
}

# 全片共用的目标黑场与白场。所有幕都压到这一段里，看起来才像同一种介质。
BLACK_POINT = 0.012
WHITE_POINT = 0.935


def luminance(rgb):
    return rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)


def smoothstep(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def grade(rgb, p):
    """rgb: HxWx3 float32 in [0,1]."""
    lum = luminance(rgb)

    # 1. 统一黑白场：先线性压缩到全片共用的动态范围。
    rgb = BLACK_POINT + rgb * (WHITE_POINT - BLACK_POINT)

    # 2. 统一对比曲线：轻微 S 形，保留中间调层次。
    rgb = rgb + (smoothstep(rgb) - rgb) * 0.28

    # 3. 分离色调：暗部染冷、亮部染暖，权重按亮度平滑分配。
    lum = luminance(rgb)
    shadow_w = np.clip(1.0 - lum / 0.55, 0.0, 1.0)[..., None] ** 1.4
    high_w = np.clip((lum - 0.45) / 0.55, 0.0, 1.0)[..., None] ** 1.3
    s = np.array(p["shadow"], dtype=np.float32)
    h = np.array(p["highlight"], dtype=np.float32)
    rgb = rgb * (1.0 + shadow_w * (s - 1.0) * 0.85 + high_w * (h - 1.0) * 0.75)

    # 4. 黑场抬升：让暗部透气，不要死黑。
    rgb = rgb + p["lift"] * (1.0 - rgb)

    # 5. 高光压缩：把最亮处轻轻压回来，避免过曝的塑料感。
    rgb = np.where(rgb > 0.72, 0.72 + (rgb - 0.72) * p["gain"], rgb)

    # 6. 饱和度：压到同一档，再按幕次给一点余量。
    mean = luminance(rgb)[..., None]
    rgb = mean + (rgb - mean) * p["sat"]

    # 7. 暗角：中心保留，四角收暗，把视线压向画面中部。
    h_, w_ = rgb.shape[:2]
    yy, xx = np.mgrid[0:h_, 0:w_].astype(np.float32)
    nx = (xx / (w_ - 1)) * 2.0 - 1.0
    ny = (yy / (h_ - 1)) * 2.0 - 1.0
    r = np.sqrt(nx * nx * 0.85 + ny * ny)
    vig = 1.0 - np.clip((r - 0.45) / 1.15, 0.0, 1.0) ** 1.6 * 0.42
    rgb = rgb * vig[..., None]

    return np.clip(rgb, 0.0, 1.0)


def bloom(rgb, strength=0.12):
    """把亮部轻微晕开，接上游戏里那层光。"""
    img = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8))
    bright = np.asarray(img).astype(np.float32) / 255.0
    lum = luminance(bright)[..., None]
    mask = np.clip((lum - 0.62) / 0.38, 0.0, 1.0) * bright
    soft = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(
        ImageFilter.GaussianBlur(radius=max(2.0, rgb.shape[1] / 260)))).astype(np.float32) / 255.0
    return np.clip(rgb + soft * strength, 0.0, 1.0)


def grain(rgb, amount=0.014, seed=7):
    rng = np.random.default_rng(seed)
    noise = rng.normal(0.0, amount, rgb.shape[:2]).astype(np.float32)
    # 颗粒随亮度减弱，暗部更明显，像胶片而不是电视雪花。
    lum = luminance(rgb)
    weight = (1.0 - lum * 0.65)[..., None]
    return np.clip(rgb + noise[..., None] * weight, 0.0, 1.0)


def process(src, dst, p):
    img = Image.open(src).convert("RGB")
    rgb = np.asarray(img).astype(np.float32) / 255.0
    rgb = grade(rgb, p)
    rgb = bloom(rgb)
    rgb = grain(rgb)
    out = Image.fromarray((rgb * 255.0 + 0.5).astype(np.uint8))
    out.save(dst, quality=90, subsampling=1, optimize=True, progressive=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default="assets/art/v2")
    ap.add_argument("--out", default="assets/art/v3")
    ap.add_argument("--compare", action="store_true", help="额外输出左右对比图")
    args = ap.parse_args()

    outdir = Path(args.out)
    outdir.mkdir(parents=True, exist_ok=True)
    for act, p in ACTS.items():
        src = Path(args.src) / f"{act}.jpg"
        if not src.exists():
            print("missing", src)
            continue
        dst = outdir / f"{act}.jpg"
        process(src, dst, p)
        print(f"{act:9s} -> {dst}  ({dst.stat().st_size // 1024} KB)")
        if args.compare:
            a = Image.open(src).convert("RGB")
            b = Image.open(dst).convert("RGB")
            w, h = 760, 428
            a, b = a.resize((w, h)), b.resize((w, h))
            sheet = Image.new("RGB", (w * 2 + 6, h), (11, 17, 22))
            sheet.paste(a, (0, 0))
            sheet.paste(b, (w + 6, 0))
            sheet.save(outdir / f"{act}-compare.jpg", quality=92)


if __name__ == "__main__":
    main()
