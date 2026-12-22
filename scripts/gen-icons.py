"""Vẽ icon app và ảnh màn hình khởi động theo tông gỗ.

Chạy: python3 scripts/gen-icons.py  (cần Pillow). Ghi đè các file PNG trong assets/.
Hình: một bàn cờ gỗ nhỏ (lưới 4×4) có một quân đỏ và một quân đen, đặt trên nền gỗ có vân.
"""

import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets")
SS = 4  # vẽ to gấp 4 rồi thu nhỏ để khử răng cưa

WOOD_LIGHT = (196, 145, 91)
WOOD = (154, 100, 52)
WOOD_DARK = (94, 58, 26)
GRAIN = (94, 58, 26)
BOARD = (243, 221, 176)
LINE = (107, 68, 33)
RED = (179, 38, 30)
INK = (43, 29, 18)
CREAM = (255, 243, 220)


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def wood_texture(size, seed=7):
    """Nền gỗ: chuyển màu chéo và các đường vân uốn lượn."""
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * size)
            px[x, y] = lerp(WOOD_LIGHT, WOOD, t)
    grain = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(grain)
    rnd = random.Random(seed)
    n = 26
    for i in range(n):
        y0 = (i + 0.5) * size / n + rnd.uniform(-6, 6) * size / 1024
        amp = rnd.uniform(6, 16) * size / 1024
        freq = rnd.uniform(0.8, 1.6)
        phase = rnd.uniform(0, math.tau)
        alpha = rnd.choice([40, 55, 70, 90])
        width = max(1, round(rnd.choice([2, 3, 4]) * size / 1024))
        pts = [
            (x, y0 + amp * math.sin(phase + freq * math.tau * x / size))
            for x in range(0, size + 8, 8)
        ]
        d.line(pts, fill=GRAIN + (alpha,), width=width)
    grain = grain.filter(ImageFilter.GaussianBlur(size / 1024))
    img.paste(grain, (0, 0), grain)
    return img


def draw_piece(d, cx, cy, r, color):
    """Quân cờ tròn: viền tối, mặt màu, vòng kem bên trong."""
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=WOOD_DARK)
    r1 = r * 0.9
    d.ellipse([cx - r1, cy - r1, cx + r1, cy + r1], fill=color)
    r2 = r * 0.66
    w = max(2, round(r * 0.09))
    d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], outline=CREAM, width=w)
    r3 = r * 0.22
    d.ellipse([cx - r3, cy - r3, cx + r3, cy + r3], fill=CREAM)


def emblem(size, mono=False):
    """Bàn cờ có 2 quân, nền trong suốt, chiếm `size` × `size`."""
    S = size * SS
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    fg = (255, 255, 255, 255)
    # Bóng đổ nhẹ
    if not mono:
        shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        sd = ImageDraw.Draw(shadow)
        sp = S * 0.07
        sd.rounded_rectangle([sp, sp + S * 0.025, S - sp, S - sp + S * 0.025], radius=S * 0.12, fill=(40, 22, 8, 120))
        shadow = shadow.filter(ImageFilter.GaussianBlur(S * 0.018))
        img.alpha_composite(shadow)
    pad = S * 0.07
    box = [pad, pad, S - pad, S - pad]
    if mono:
        d.rounded_rectangle(box, radius=S * 0.12, outline=fg, width=round(S * 0.05))
    else:
        d.rounded_rectangle(box, radius=S * 0.12, fill=WOOD_DARK)
        inner = [pad + S * 0.035, pad + S * 0.035, S - pad - S * 0.035, S - pad - S * 0.035]
        d.rounded_rectangle(inner, radius=S * 0.09, fill=BOARD)
    # Lưới 4×4 ô (5 đường mỗi chiều)
    g0, g1 = S * 0.2, S * 0.8
    lw = round(S * (0.022 if mono else 0.014))
    for i in range(5):
        v = g0 + (g1 - g0) * i / 4
        col = fg if mono else LINE
        d.line([(g0, v), (g1, v)], fill=col, width=lw)
        d.line([(v, g0), (v, g1)], fill=col, width=lw)
    step = (g1 - g0) / 4
    r = step * 0.62
    p_red = (g0 + step * 1, g0 + step * 3)
    p_ink = (g0 + step * 3, g0 + step * 1)
    if mono:
        for cx, cy in (p_red, p_ink):
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fg)
            r2 = r * 0.6
            d.ellipse([cx - r2, cy - r2, cx + r2, cy + r2], fill=(0, 0, 0, 0))
    else:
        draw_piece(d, *p_ink, r, INK)
        draw_piece(d, *p_red, r, RED)
    return img.resize((size, size), Image.LANCZOS)


def save(img, name):
    path = os.path.join(ROOT, name)
    img.save(path, optimize=True)
    print("wrote", path, img.size)


def main():
    # Nền icon thích ứng (Android cắt theo hình tròn/bo góc của launcher).
    save(wood_texture(1024), "android-icon-background.png")

    # Lớp trước: vùng an toàn là hình tròn đường kính 66/108 ảnh (~626 px); bàn cờ vuông phải
    # nằm gọn trong hình tròn đó (cạnh × √2 ≤ 626), nên hình chính rộng 500 px (bàn ~430 px).
    fg = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    fg.alpha_composite(emblem(500), (262, 262))
    save(fg, "android-icon-foreground.png")

    mono = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    mono.alpha_composite(emblem(500, mono=True), (262, 262))
    save(mono, "android-icon-monochrome.png")

    # Icon thường (iOS, Android cũ, cửa hàng): nền gỗ vuông + hình chính.
    icon = wood_texture(1024).convert("RGBA")
    icon.alpha_composite(emblem(700), (162, 162))
    save(icon.convert("RGB"), "icon.png")

    # Ảnh màn hình khởi động: Android 12+ cắt ảnh theo hình tròn đường kính 2/3 ảnh (~683 px),
    # nên bàn cờ (cạnh ~0.86 hình chính) phải ≤ 683/√2 → hình chính 560 px ở giữa.
    splash = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    splash.alpha_composite(emblem(560), (232, 232))
    save(splash, "splash-icon.png")

    fav = icon.resize((48, 48), Image.LANCZOS).convert("RGB")
    save(fav, "favicon.png")


if __name__ == "__main__":
    main()
