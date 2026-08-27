import os
import math
import zlib
import struct

def write_png(filepath, width, height, rgba_data):
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    
    header = b'\x89PNG\r\n\x1a\n'
    ihdr = chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0))
    
    raw = bytearray()
    for y in range(height):
        raw.append(0) # filter byte None
        raw.extend(rgba_data[y * width * 4 : (y + 1) * width * 4])
    
    idat = chunk(b'IDAT', zlib.compress(bytes(raw), 9))
    iend = chunk(b'IEND', b'')
    
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, 'wb') as f:
        f.write(header + ihdr + idat + iend)
    print(f"Generated PNG: {filepath} ({width}x{height})")

def blend(dst, src):
    # dst and src are (r, g, b, a) 0..255
    sr, sg, sb, sa = src
    dr, dg, db, da = dst
    if sa == 0:
        return dst
    if sa == 255:
        return src
    alpha = sa / 255.0
    inv_alpha = 1.0 - alpha
    out_a = alpha + (da / 255.0) * inv_alpha
    if out_a == 0:
        return (0, 0, 0, 0)
    out_r = (sr * alpha + dr * (da / 255.0) * inv_alpha) / out_a
    out_g = (sg * alpha + dg * (da / 255.0) * inv_alpha) / out_a
    out_b = (sb * alpha + db * (da / 255.0) * inv_alpha) / out_a
    return (int(round(out_r)), int(round(out_g)), int(round(out_b)), int(round(out_a * 255)))

class Canvas:
    def __init__(self, width, height):
        self.w = width
        self.h = height
        self.pixels = [(0, 0, 0, 0)] * (width * height)

    def set_pixel(self, x, y, color):
        if 0 <= x < self.w and 0 <= y < self.h:
            idx = y * self.w + x
            self.pixels[idx] = blend(self.pixels[idx], color)

    def fill_radial_gradient(self, cx, cy, radius, inner_color, outer_color):
        for y in range(self.h):
            for x in range(self.w):
                dx = x - cx
                dy = y - cy
                dist = math.sqrt(dx * dx + dy * dy)
                t = min(1.0, dist / radius)
                # smoothstep
                t = t * t * (3 - 2 * t)
                r = int(inner_color[0] * (1 - t) + outer_color[0] * t)
                g = int(inner_color[1] * (1 - t) + outer_color[1] * t)
                b = int(inner_color[2] * (1 - t) + outer_color[2] * t)
                a = int(inner_color[3] * (1 - t) + outer_color[3] * t)
                self.set_pixel(x, y, (r, g, b, a))

    def fill_rounded_rect(self, x0, y0, x1, y1, radius, color):
        for y in range(int(y0), int(y1)):
            for x in range(int(x0), int(x1)):
                dx = max(x0 + radius - x, 0, x - (x1 - radius))
                dy = max(y0 + radius - y, 0, y - (y1 - radius))
                if dx > 0 and dy > 0:
                    dist = math.sqrt(dx * dx + dy * dy)
                    if dist <= radius:
                        cov = min(1.0, max(0.0, radius - dist + 0.5))
                        self.set_pixel(x, y, (color[0], color[1], color[2], int(color[3] * cov)))
                else:
                    self.set_pixel(x, y, color)

    def fill_polygon(self, points, color):
        min_y = max(0, int(min(p[1] for p in points)))
        max_y = min(self.h - 1, int(max(p[1] for p in points)) + 1)
        min_x = max(0, int(min(p[0] for p in points)))
        max_x = min(self.w - 1, int(max(p[0] for p in points)) + 1)
        
        n = len(points)
        for y in range(min_y, max_y + 1):
            for x in range(min_x, max_x + 1):
                hits = 0
                for sy in [0.25, 0.75]:
                    py = y + sy
                    for sx in [0.25, 0.75]:
                        px = x + sx
                        inside = False
                        p1x, p1y = points[0]
                        for i in range(1, n + 1):
                            p2x, p2y = points[i % n]
                            if py > min(p1y, p2y) and py <= max(p1y, p2y) and px <= max(p1x, p2x):
                                if p1y != p2y:
                                    xints = (py - p1y) * (p2x - p1x) / (p2y - p1y) + p1x
                                    if p1x == p2x or px <= xints:
                                        inside = not inside
                            p1x, p1y = p2x, p2y
                        if inside:
                            hits += 1
                if hits > 0:
                    alpha = (hits / 4.0) * (color[3] / 255.0)
                    self.set_pixel(x, y, (color[0], color[1], color[2], int(round(alpha * 255))))

    def fill_circle(self, cx, cy, radius, color):
        x0 = max(0, int(cx - radius - 1))
        x1 = min(self.w, int(cx + radius + 2))
        y0 = max(0, int(cy - radius - 1))
        y1 = min(self.h, int(cy + radius + 2))
        for y in range(y0, y1):
            for x in range(x0, x1):
                dx = x + 0.5 - cx
                dy = y + 0.5 - cy
                dist = math.sqrt(dx * dx + dy * dy)
                if dist <= radius - 0.5:
                    self.set_pixel(x, y, color)
                elif dist < radius + 0.5:
                    cov = (radius + 0.5 - dist)
                    self.set_pixel(x, y, (color[0], color[1], color[2], int(color[3] * cov)))

    def to_bytes(self):
        buf = bytearray()
        for p in self.pixels:
            buf.extend(p)
        return buf

def render_mao_icon(size, is_maskable=False):
    canvas = Canvas(size, size)
    s = size / 512.0

    # Palette
    cinnabar_dark = (101, 26, 18, 255)     # #651A12
    cinnabar = (199, 59, 41, 255)          # #C73B29
    cinnabar_light = (225, 103, 87, 255)   # #E16757
    gold_bright = (241, 218, 154, 255)     # #F1DA9A
    gold_imperial = (197, 146, 35, 255)    # #C59223
    gold_deep = (135, 86, 22, 255)         # #875616
    paper_light = (250, 248, 243, 255)     # #FAF8F3
    night_dark = (14, 22, 34, 255)         # #0E1622

    # 1. Background Fill
    if is_maskable:
        canvas.fill_radial_gradient(256 * s, 200 * s, 360 * s, (225, 103, 87, 255), (101, 26, 18, 255))
    else:
        corner_r = 110 * s
        canvas.fill_rounded_rect(0, 0, size, size, corner_r, (0, 0, 0, 0))
        canvas.fill_radial_gradient(256 * s, 200 * s, 360 * s, (225, 103, 87, 255), (101, 26, 18, 255))

    scale = 0.76 if is_maskable else 0.92
    cx = 256 * s
    cy = (265 * s if is_maskable else 256 * s)

    # 2. Golden Decorative Ring & Mandorla / Sun halo
    halo_r = 175 * s * scale
    canvas.fill_circle(cx, cy - 25 * s * scale, halo_r + 5 * s, (197, 146, 35, 100))
    canvas.fill_circle(cx, cy - 25 * s * scale, halo_r, (252, 248, 236, 50))
    canvas.fill_circle(cx, cy - 25 * s * scale, halo_r - 8 * s, (225, 103, 87, 70))

    # 3. Temple Pagoda Eaves (Upper Tier)
    finial_top = cy - 215 * s * scale
    canvas.fill_polygon([
        (cx - 3 * s, finial_top + 30 * s * scale),
        (cx, finial_top),
        (cx + 3 * s, finial_top + 30 * s * scale),
        (cx + 6 * s, finial_top + 35 * s * scale),
        (cx - 6 * s, finial_top + 35 * s * scale)
    ], gold_bright)
    canvas.fill_circle(cx, finial_top + 8 * s * scale, 9 * s * scale, gold_bright)
    canvas.fill_circle(cx, finial_top + 22 * s * scale, 6 * s * scale, gold_imperial)

    roof1_y = cy - 180 * s * scale
    canvas.fill_polygon([
        (cx - 110 * s * scale, roof1_y + 35 * s * scale),
        (cx - 130 * s * scale, roof1_y + 15 * s * scale),
        (cx - 50 * s * scale, roof1_y + 8 * s * scale),
        (cx, roof1_y),
        (cx + 50 * s * scale, roof1_y + 8 * s * scale),
        (cx + 130 * s * scale, roof1_y + 15 * s * scale),
        (cx + 110 * s * scale, roof1_y + 35 * s * scale),
        (cx + 70 * s * scale, roof1_y + 26 * s * scale),
        (cx, roof1_y + 20 * s * scale),
        (cx - 70 * s * scale, roof1_y + 26 * s * scale),
    ], gold_bright)

    canvas.fill_polygon([
        (cx - 105 * s * scale, roof1_y + 35 * s * scale),
        (cx, roof1_y + 20 * s * scale),
        (cx + 105 * s * scale, roof1_y + 35 * s * scale),
        (cx + 90 * s * scale, roof1_y + 44 * s * scale),
        (cx, roof1_y + 30 * s * scale),
        (cx - 90 * s * scale, roof1_y + 44 * s * scale)
    ], cinnabar_dark)

    canvas.fill_polygon([
        (cx - 45 * s * scale, roof1_y + 42 * s * scale),
        (cx + 45 * s * scale, roof1_y + 42 * s * scale),
        (cx + 50 * s * scale, roof1_y + 75 * s * scale),
        (cx - 50 * s * scale, roof1_y + 75 * s * scale)
    ], cinnabar_dark)

    canvas.fill_rounded_rect(cx - 22 * s * scale, roof1_y + 48 * s * scale, cx + 22 * s * scale, roof1_y + 70 * s * scale, 3 * s, gold_imperial)
    canvas.fill_rounded_rect(cx - 18 * s * scale, roof1_y + 51 * s * scale, cx + 18 * s * scale, roof1_y + 67 * s * scale, 2 * s, cinnabar_dark)

    # Main Grand Eaves (Grand Pavilion Roof)
    roof2_y = cy - 110 * s * scale
    canvas.fill_polygon([
        (cx - 185 * s * scale, roof2_y + 45 * s * scale),
        (cx - 215 * s * scale, roof2_y + 12 * s * scale),
        (cx - 100 * s * scale, roof2_y + 10 * s * scale),
        (cx, roof2_y),
        (cx + 100 * s * scale, roof2_y + 10 * s * scale),
        (cx + 215 * s * scale, roof2_y + 12 * s * scale),
        (cx + 185 * s * scale, roof2_y + 45 * s * scale),
        (cx + 120 * s * scale, roof2_y + 32 * s * scale),
        (cx, roof2_y + 24 * s * scale),
        (cx - 120 * s * scale, roof2_y + 32 * s * scale),
    ], gold_bright)

    canvas.fill_polygon([
        (cx - 215 * s * scale, roof2_y + 12 * s * scale),
        (cx - 100 * s * scale, roof2_y + 10 * s * scale),
        (cx, roof2_y),
        (cx + 100 * s * scale, roof2_y + 10 * s * scale),
        (cx + 215 * s * scale, roof2_y + 12 * s * scale),
        (cx + 210 * s * scale, roof2_y + 17 * s * scale),
        (cx, roof2_y + 6 * s * scale),
        (cx - 210 * s * scale, roof2_y + 17 * s * scale),
    ], (255, 245, 200, 255))

    canvas.fill_polygon([
        (cx - 170 * s * scale, roof2_y + 44 * s * scale),
        (cx, roof2_y + 25 * s * scale),
        (cx + 170 * s * scale, roof2_y + 44 * s * scale),
        (cx + 150 * s * scale, roof2_y + 60 * s * scale),
        (cx, roof2_y + 38 * s * scale),
        (cx - 150 * s * scale, roof2_y + 60 * s * scale),
    ], cinnabar_dark)

    # 4. Hanging Temple Lanterns
    for lx, ldir in [(cx - 165 * s * scale, -1), (cx + 165 * s * scale, 1)]:
        ly = roof2_y + 42 * s * scale
        canvas.fill_polygon([
            (lx - 1 * s, ly),
            (lx + 1 * s, ly),
            (lx + 1 * s, ly + 25 * s * scale),
            (lx - 1 * s, ly + 25 * s * scale)
        ], gold_deep)
        canvas.fill_circle(lx, ly + 42 * s * scale, 22 * s * scale, (251, 191, 36, 120))
        canvas.fill_rounded_rect(lx - 10 * s * scale, ly + 25 * s * scale, lx + 10 * s * scale, ly + 30 * s * scale, 2 * s, gold_imperial)
        canvas.fill_circle(lx, ly + 42 * s * scale, 16 * s * scale, (230, 60, 45, 255))
        canvas.fill_rounded_rect(lx - 14 * s * scale, ly + 40 * s * scale, lx + 14 * s * scale, ly + 44 * s * scale, 1 * s, gold_bright)
        canvas.fill_rounded_rect(lx - 9 * s * scale, ly + 54 * s * scale, lx + 9 * s * scale, ly + 59 * s * scale, 2 * s, gold_imperial)
        canvas.fill_polygon([
            (lx - 3 * s * scale, ly + 59 * s * scale),
            (lx + 3 * s * scale, ly + 59 * s * scale),
            (lx + 5 * s * scale, ly + 80 * s * scale),
            (lx - 5 * s * scale, ly + 80 * s * scale)
        ], gold_bright)

    # 5. Grand Temple Columns / Pillars
    pillar_left = cx - 115 * s * scale
    pillar_right = cx + 115 * s * scale
    pillar_top = roof2_y + 55 * s * scale
    pillar_bot = cy + 175 * s * scale
    for px in [pillar_left, pillar_right]:
        canvas.fill_polygon([
            (px - 10 * s * scale, pillar_top),
            (px + 10 * s * scale, pillar_top),
            (px + 12 * s * scale, pillar_bot),
            (px - 12 * s * scale, pillar_bot)
        ], cinnabar_dark)
        canvas.fill_rounded_rect(px - 14 * s * scale, pillar_top - 4 * s * scale, px + 14 * s * scale, pillar_top + 6 * s * scale, 2 * s, gold_imperial)
        canvas.fill_rounded_rect(px - 16 * s * scale, pillar_bot - 8 * s * scale, px + 16 * s * scale, pillar_bot + 4 * s * scale, 3 * s, gold_imperial)

    # 6. Central Mao Cat Mascot & Halo
    cat_cy = cy + 60 * s * scale
    canvas.fill_circle(cx, cat_cy, 95 * s * scale, (250, 248, 243, 230))
    canvas.fill_circle(cx, cat_cy, 90 * s * scale, paper_light)
    canvas.fill_circle(cx, cat_cy, 90 * s * scale, (197, 146, 35, 100))
    canvas.fill_circle(cx, cat_cy, 85 * s * scale, paper_light)

    canvas.fill_polygon([
        (cx - 70 * s * scale, cat_cy + 90 * s * scale),
        (cx - 55 * s * scale, cat_cy + 30 * s * scale),
        (cx, cat_cy + 15 * s * scale),
        (cx + 55 * s * scale, cat_cy + 30 * s * scale),
        (cx + 70 * s * scale, cat_cy + 90 * s * scale),
    ], cinnabar)

    ear_ly = cat_cy - 75 * s * scale
    ear_ry = cat_cy - 75 * s * scale
    canvas.fill_polygon([
        (cx - 55 * s * scale, cat_cy - 10 * s * scale),
        (cx - 62 * s * scale, ear_ly),
        (cx - 15 * s * scale, cat_cy - 40 * s * scale)
    ], cinnabar)
    canvas.fill_polygon([
        (cx - 50 * s * scale, cat_cy - 14 * s * scale),
        (cx - 56 * s * scale, ear_ly + 12 * s * scale),
        (cx - 24 * s * scale, cat_cy - 36 * s * scale)
    ], gold_bright)

    canvas.fill_polygon([
        (cx + 15 * s * scale, cat_cy - 40 * s * scale),
        (cx + 62 * s * scale, ear_ry),
        (cx + 55 * s * scale, cat_cy - 10 * s * scale)
    ], cinnabar)
    canvas.fill_polygon([
        (cx + 24 * s * scale, cat_cy - 36 * s * scale),
        (cx + 56 * s * scale, ear_ry + 12 * s * scale),
        (cx + 50 * s * scale, cat_cy - 14 * s * scale)
    ], gold_bright)

    canvas.fill_circle(cx, cat_cy - 10 * s * scale, 48 * s * scale, cinnabar)
    canvas.fill_circle(cx, cat_cy - 32 * s * scale, 8 * s * scale, gold_bright)
    canvas.fill_polygon([
        (cx - 6 * s * scale, cat_cy - 30 * s * scale),
        (cx, cat_cy - 44 * s * scale),
        (cx + 6 * s * scale, cat_cy - 30 * s * scale)
    ], gold_bright)

    for ex in range(int(cx - 30 * s * scale), int(cx - 12 * s * scale)):
        t = (ex - (cx - 21 * s * scale)) / (9 * s * scale)
        if abs(t) <= 1:
            ey = (cat_cy - 14 * s * scale) - (1.0 - t * t) * 6 * s * scale
            canvas.fill_circle(ex, ey, 2.5 * s * scale, night_dark)

    for ex in range(int(cx + 12 * s * scale), int(cx + 30 * s * scale)):
        t = (ex - (cx + 21 * s * scale)) / (9 * s * scale)
        if abs(t) <= 1:
            ey = (cat_cy - 14 * s * scale) - (1.0 - t * t) * 6 * s * scale
            canvas.fill_circle(ex, ey, 2.5 * s * scale, night_dark)

    canvas.fill_polygon([
        (cx - 4 * s * scale, cat_cy - 4 * s * scale),
        (cx + 4 * s * scale, cat_cy - 4 * s * scale),
        (cx, cat_cy + 1 * s * scale)
    ], gold_bright)

    for t in [-1, 1]:
        m_cx = cx + t * 6 * s * scale
        for mx in range(int(m_cx - 6 * s * scale), int(m_cx + 6 * s * scale)):
            nt = (mx - m_cx) / (6 * s * scale)
            if abs(nt) <= 1:
                my = (cat_cy + 4 * s * scale) + (1.0 - nt * nt) * 4 * s * scale
                canvas.fill_circle(mx, my, 1.5 * s * scale, night_dark)

    whisker_color = (255, 250, 240, 220)
    for wy_offset, angle in [(-4, -0.15), (2, 0.0), (8, 0.15)]:
        w_start_x = cx - 35 * s * scale
        w_start_y = cat_cy + wy_offset * s * scale
        w_end_x = cx - 72 * s * scale
        w_end_y = w_start_y + angle * 40 * s * scale
        canvas.fill_polygon([
            (w_start_x, w_start_y - 1 * s),
            (w_end_x, w_end_y - 0.5 * s),
            (w_end_x, w_end_y + 0.5 * s),
            (w_start_x, w_start_y + 1 * s)
        ], whisker_color)

    for wy_offset, angle in [(-4, -0.15), (2, 0.0), (8, 0.15)]:
        w_start_x = cx + 35 * s * scale
        w_start_y = cat_cy + wy_offset * s * scale
        w_end_x = cx + 72 * s * scale
        w_end_y = w_start_y + angle * 40 * s * scale
        canvas.fill_polygon([
            (w_start_x, w_start_y - 1 * s),
            (w_end_x, w_end_y - 0.5 * s),
            (w_end_x, w_end_y + 0.5 * s),
            (w_start_x, w_start_y + 1 * s)
        ], whisker_color)

    collar_y = cat_cy + 36 * s * scale
    canvas.fill_rounded_rect(cx - 36 * s * scale, collar_y - 4 * s * scale, cx + 36 * s * scale, collar_y + 4 * s * scale, 3 * s, gold_imperial)
    canvas.fill_circle(cx, collar_y + 12 * s * scale, 14 * s * scale, gold_bright)
    canvas.fill_circle(cx, collar_y + 12 * s * scale, 10 * s * scale, gold_imperial)
    canvas.fill_rounded_rect(cx - 3.5 * s * scale, collar_y + 8.5 * s * scale, cx + 3.5 * s * scale, collar_y + 15.5 * s * scale, 1 * s, cinnabar)

    # 7. Red Vermilion Seal Stamp
    seal_x = cx + 115 * s * scale
    seal_y = cy - 145 * s * scale
    seal_w = 40 * s * scale
    seal_h = 40 * s * scale
    canvas.fill_rounded_rect(seal_x, seal_y, seal_x + seal_w, seal_y + seal_h, 4 * s, (240, 235, 225, 240))
    canvas.fill_rounded_rect(seal_x + 2 * s * scale, seal_y + 2 * s * scale, seal_x + seal_w - 2 * s * scale, seal_y + seal_h - 2 * s * scale, 3 * s, cinnabar)
    sc_color = paper_light
    canvas.fill_rounded_rect(seal_x + 8 * s * scale, seal_y + 7 * s * scale, seal_x + 11 * s * scale, seal_y + 33 * s * scale, 1 * s, sc_color)
    canvas.fill_rounded_rect(seal_x + 11 * s * scale, seal_y + 11 * s * scale, seal_x + 18 * s * scale, seal_y + 14 * s * scale, 1 * s, sc_color)
    canvas.fill_rounded_rect(seal_x + 6 * s * scale, seal_y + 24 * s * scale, seal_x + 14 * s * scale, seal_y + 27 * s * scale, 1 * s, sc_color)
    canvas.fill_rounded_rect(seal_x + 19 * s * scale, seal_y + 9 * s * scale, seal_x + 33 * s * scale, seal_y + 12 * s * scale, 1 * s, sc_color)
    canvas.fill_rounded_rect(seal_x + 22 * s * scale, seal_y + 6 * s * scale, seal_x + 24 * s * scale, seal_y + 14 * s * scale, 1 * s, sc_color)
    canvas.fill_rounded_rect(seal_x + 28 * s * scale, seal_y + 6 * s * scale, seal_x + 30 * s * scale, seal_y + 14 * s * scale, 1 * s, sc_color)
    canvas.fill_rounded_rect(seal_x + 20 * s * scale, seal_y + 16 * s * scale, seal_x + 32 * s * scale, seal_y + 31 * s * scale, 1 * s, sc_color)
    canvas.fill_rounded_rect(seal_x + 22 * s * scale, seal_y + 18 * s * scale, seal_x + 30 * s * scale, seal_y + 29 * s * scale, 1 * s, cinnabar)
    canvas.fill_rounded_rect(seal_x + 25 * s * scale, seal_y + 18 * s * scale, seal_x + 27 * s * scale, seal_y + 29 * s * scale, 1 * s, sc_color)
    canvas.fill_rounded_rect(seal_x + 20 * s * scale, seal_y + 22.5 * s * scale, seal_x + 32 * s * scale, seal_y + 24.5 * s * scale, 1 * s, sc_color)

    # 8. Temple Stone Steps
    base_y = cy + 155 * s * scale
    canvas.fill_rounded_rect(cx - 160 * s * scale, base_y, cx + 160 * s * scale, base_y + 14 * s * scale, 4 * s, gold_imperial)
    canvas.fill_rounded_rect(cx - 180 * s * scale, base_y + 14 * s * scale, cx + 180 * s * scale, base_y + 30 * s * scale, 4 * s, gold_deep)
    canvas.fill_rounded_rect(cx - 200 * s * scale, base_y + 30 * s * scale, cx + 200 * s * scale, base_y + 50 * s * scale, 5 * s, cinnabar_dark)

    return canvas.to_bytes()

def main():
    icons_dir = "/home/william/orca/Mao-Mandarin-Flashcards/packages/web/public/icons"
    os.makedirs(icons_dir, exist_ok=True)
    
    print("Rendering 512x512 icon...")
    data_512 = render_mao_icon(512, is_maskable=False)
    write_png(os.path.join(icons_dir, "icon-512.png"), 512, 512, data_512)
    
    print("Rendering 512x512 maskable icon...")
    data_maskable_512 = render_mao_icon(512, is_maskable=True)
    write_png(os.path.join(icons_dir, "icon-maskable-512.png"), 512, 512, data_maskable_512)

    print("Rendering 192x192 icon...")
    data_192 = render_mao_icon(192, is_maskable=False)
    write_png(os.path.join(icons_dir, "icon-192.png"), 192, 192, data_192)

    print("Rendering 180x180 apple touch icon...")
    data_apple = render_mao_icon(180, is_maskable=True)
    write_png(os.path.join(icons_dir, "apple-touch-icon.png"), 180, 180, data_apple)

    print("All PNG icons generated successfully!")

if __name__ == "__main__":
    main()
