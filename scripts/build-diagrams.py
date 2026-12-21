# Draws the Cell lesson diagrams in public/diagrams/ from content/cell.txt facts. Run: python3 scripts/build-diagrams.py public/diagrams
# Every diagram is reviewed: false until a person checks the science.
import math, sys, os

OUT = sys.argv[1]
INK, INK_WASH, FG, MUTED_FG = "#5F45C2", "#ECE7FD", "#1F1A3A", "#6A6486"
CYTO, LILAC, LILAC_D, VIOLET = "#FBFAFD", "#DCD5FB", "#B7A9EE", "#8E7BDA"
WALL, GREEN, GREEN_D, SAP = "#D9D3E8", "#BFE0B4", "#5E9A55", "#EEF1FA"
FONT = "'Anek Latin Variable','Anek Latin',system-ui,sans-serif"


def head(id_, w, h, title, desc, src):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" id="{id_}" viewBox="0 0 {w} {h}" role="img" aria-labelledby="{id_}-title {id_}-desc" data-reviewed="false">
<!-- reviewed: false. Drawn by us from content/cell.txt ({src}). A person must check the science. -->
<title id="{id_}-title">{title}</title>
<desc id="{id_}-desc">{desc}</desc>
<style>
  text {{ font-family: {FONT}; font-size: 19px; font-weight: 500; fill: {FG}; }}
  .lead {{ stroke: {MUTED_FG}; stroke-width: 1.5; fill: none; }}
  .dot {{ fill: {MUTED_FG}; }}
</style>
'''


def label(id_, text, tx, ty, px, py, anchor="start"):
    """A label at (tx, ty) with a leader line to the point (px, py)."""
    lines = text.split("\n")
    tspans = "".join(
        f'<tspan x="{tx}" dy="{0 if i == 0 else 21}">{t}</tspan>' for i, t in enumerate(lines)
    )
    lx = tx - 8 if anchor == "start" else tx + 8
    return (
        f'<g id="label-{id_}"><path class="lead" d="M{lx},{ty - 6} L{px},{py}"/>'
        f'<circle class="dot" cx="{px}" cy="{py}" r="3"/>'
        f'<text x="{tx}" y="{ty}" text-anchor="{anchor}">{tspans}</text></g>\n'
    )


def column(items, side, x, top, bottom, gap=34):
    """items: (id, text, px, py). Places labels in one column, in target order, so lines never cross."""
    items = sorted(items, key=lambda it: it[3])
    ys, y = [], top
    for it in items:
        lines = it[1].count("\n") + 1
        y = max(y, it[3] + 6)
        ys.append(y)
        y += gap + 21 * (lines - 1)
    over = ys[-1] + 21 * (items[-1][1].count("\n")) - bottom if items else 0
    if over > 0:  # push up from the bottom
        ys = [min(v, bottom - (len(ys) - 1 - i) * gap) for i, v in enumerate(ys)]
        ys = [v - 21 * items[-1][1].count("\n") if i == len(ys) - 1 else v for i, v in enumerate(ys)]
    out = ""
    for (id_, text, px, py), ty in zip(items, ys):
        out += label(id_, text, x, ty, px, py, "end" if side == "L" else "start")
    return out


def blob_point(cx, cy, rx, ry, deg, wob=0.04, seed=0):
    a = math.radians(deg)
    k = 1 + wob * math.sin(3 * a + seed) + wob * 0.6 * math.cos(5 * a + seed)
    return (round(cx + rx * k * math.cos(a), 1), round(cy + ry * k * math.sin(a), 1))


def blob(cx, cy, rx, ry, wob=0.04, n=12, seed=0):
    """A smooth, slightly irregular closed shape."""
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        k = 1 + wob * math.sin(3 * a + seed) + wob * 0.6 * math.cos(5 * a + seed)
        pts.append((cx + rx * k * math.cos(a), cy + ry * k * math.sin(a)))
    d = ""
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        if i == 0:
            d += f"M{p1[0]:.1f},{p1[1]:.1f} "
        d += f"C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f} "
    return d + "Z"


def nucleus(cx, cy, r):
    pores = "".join(
        f'<line x1="{cx + (r - 9) * math.cos(a):.1f}" y1="{cy + (r - 9) * math.sin(a):.1f}" '
        f'x2="{cx + (r + 3) * math.cos(a):.1f}" y2="{cy + (r + 3) * math.sin(a):.1f}" stroke="{INK_WASH}" stroke-width="7"/>'
        for a in [math.radians(d) for d in (20, 95, 160, 235, 300)]
    )
    chrom = "".join(
        f'<path d="M{cx + dx},{cy + dy} q10,-12 20,0 t20,0 t20,0" stroke="{VIOLET}" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
        for dx, dy in ((-50, 25), (-40, -30), (-5, 45))
    )
    return f'''<g id="nucleus">
  <g id="nuclear-envelope"><circle cx="{cx}" cy="{cy}" r="{r}" fill="{INK_WASH}" stroke="{INK}" stroke-width="3"/>
  <circle cx="{cx}" cy="{cy}" r="{r - 7}" fill="{INK_WASH}" stroke="{INK}" stroke-width="2"/></g>
  <g id="nuclear-pores">{pores}</g>
  <g id="chromatin">{chrom}</g>
  <circle id="nucleolus" cx="{cx + 18}" cy="{cy - 8}" r="20" fill="{LILAC_D}"/>
</g>
'''


def arc(cx, cy, r, a0, a1):
    a0, a1 = math.radians(a0), math.radians(a1)
    x0, y0 = cx + r * math.cos(a0), cy + r * math.sin(a0)
    x1, y1 = cx + r * math.cos(a1), cy + r * math.sin(a1)
    return f"M{x0:.1f},{y0:.1f} A{r},{r} 0 0,1 {x1:.1f},{y1:.1f}"


def rough_er(cx, cy, radii, a0, a1):
    sheets = "".join(
        f'<path d="{arc(cx, cy, r, a0, a1)}" stroke="{INK}" stroke-width="7" stroke-linecap="round" fill="none" opacity="0.85"/>'
        f'<path d="{arc(cx, cy, r, a0, a1)}" stroke="{LILAC}" stroke-width="3" stroke-linecap="round" fill="none"/>'
        for r in radii
    )
    dots = ""
    for r in radii:
        for k in range(int((a1 - a0) / 9) + 1):
            a = math.radians(a0 + 4 + k * 9)
            if a0 + 4 + k * 9 > a1 - 2:
                break
            dots += f'<circle cx="{cx + (r + 6) * math.cos(a):.1f}" cy="{cy + (r + 6) * math.sin(a):.1f}" r="2.6" fill="{FG}"/>'
    return f'<g id="rough-er">{sheets}<g id="rough-er-ribosomes">{dots}</g></g>\n'


def smooth_er(x, y):
    paths = "".join(
        f'<path d="M{x},{y + dy} c15,-14 30,14 45,0 s30,14 45,0 s30,14 45,0" stroke="{INK}" stroke-width="7" fill="none" stroke-linecap="round" opacity="0.85"/>'
        f'<path d="M{x},{y + dy} c15,-14 30,14 45,0 s30,14 45,0 s30,14 45,0" stroke="{LILAC}" stroke-width="3" fill="none" stroke-linecap="round"/>'
        for dy in (0, 20)
    )
    return f'<g id="smooth-er">{paths}</g>\n'


def golgi(x, y, s=1.0):
    """Stacked cisternae. The convex cis face is on the left (towards the ER), trans on the right."""
    sacs = ""
    for i in range(4):
        ox = x + i * 13 * s
        sacs += (
            f'<path d="M{ox + 18 * s},{y - 48 * s} Q{ox - 8 * s},{y} {ox + 18 * s},{y + 48 * s}" '
            f'stroke="{VIOLET}" stroke-width="{9 * s}" fill="none" stroke-linecap="round"/>'
        )
    ves = "".join(
        f'<circle cx="{x + dx * s}" cy="{y + dy * s}" r="{5 * s}" fill="{LILAC}" stroke="{VIOLET}" stroke-width="2"/>'
        for dx, dy in ((-18, -30), (-22, 22), (82, -38), (88, 8), (78, 44))
    )
    return f'<g id="golgi-apparatus"><g id="golgi-cisternae">{sacs}</g><g id="golgi-vesicles">{ves}</g></g>\n'


def mito(cx, cy, rot, n, s=1.0):
    rx, ry = 52 * s, 22 * s
    zig = f"M{cx - rx + 10},{cy}"
    steps = 8
    for k in range(1, steps):
        xx = cx - rx + 10 + k * (2 * rx - 20) / steps
        zig += f" L{xx:.1f},{cy + (ry - 7) * (1 if k % 2 else -1):.1f}"
    zig += f" L{cx + rx - 10},{cy}"
    return (
        f'<g id="mitochondrion-{n}" transform="rotate({rot} {cx} {cy})">'
        f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#FFE9DC" stroke="#C2643A" stroke-width="3"/>'
        f'<ellipse cx="{cx}" cy="{cy}" rx="{rx - 6}" ry="{ry - 6}" fill="#FCD3BC" stroke="#C2643A" stroke-width="1.5"/>'
        f'<path d="{zig}" stroke="#C2643A" stroke-width="2.5" fill="none" stroke-linejoin="round"/></g>'
    )


def chloroplast(cx, cy, rot, n):
    grana = ""
    for gx in (-26, 0, 26):
        for k in range(4):
            grana += f'<rect x="{cx + gx - 8}" y="{cy - 10 + k * 5}" width="16" height="4" rx="2" fill="{GREEN_D}"/>'
    lam = f'<path d="M{cx - 18},{cy} H{cx - 8} M{cx + 8},{cy} H{cx + 18}" stroke="{GREEN_D}" stroke-width="2"/>'
    return (
        f'<g id="chloroplast-{n}" transform="rotate({rot} {cx} {cy})">'
        f'<ellipse cx="{cx}" cy="{cy}" rx="46" ry="22" fill="{GREEN}" stroke="{GREEN_D}" stroke-width="3"/>'
        f'<ellipse cx="{cx}" cy="{cy}" rx="40" ry="16" fill="{GREEN}" stroke="{GREEN_D}" stroke-width="1.5"/>'
        f'<g id="grana-{n}">{grana}</g>{lam}</g>'
    )


def dots(points, id_, r=3.2, fill=FG):
    return f'<g id="{id_}">' + "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"/>' for x, y in points) + "</g>\n"


def lysosomes(pts):
    return '<g id="lysosomes">' + "".join(
        f'<circle cx="{x}" cy="{y}" r="13" fill="{LILAC}" stroke="{INK}" stroke-width="2"/>'
        f'<circle cx="{x - 4}" cy="{y - 3}" r="2" fill="{INK}"/><circle cx="{x + 4}" cy="{y + 3}" r="2" fill="{INK}"/>'
        for x, y in pts
    ) + "</g>\n"


def microbodies(pts):
    return '<g id="microbodies">' + "".join(
        f'<circle cx="{x}" cy="{y}" r="9" fill="{CYTO}" stroke="{VIOLET}" stroke-width="2"/><circle cx="{x}" cy="{y}" r="3" fill="{VIOLET}"/>'
        for x, y in pts
    ) + "</g>\n"


def centrosome(cx, cy):
    def centriole(x, y, w, h):
        stripes = "".join(
            f'<line x1="{x + (i + 1) * w / 5 if w > h else x}" y1="{y if w > h else y + (i + 1) * h / 5}" '
            f'x2="{x + (i + 1) * w / 5 if w > h else x + w}" y2="{y + h if w > h else y + (i + 1) * h / 5}" stroke="{INK}" stroke-width="1.5"/>'
            for i in range(4)
        )
        return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" fill="{LILAC}" stroke="{INK}" stroke-width="2"/>{stripes}'
    return (
        f'<g id="centrosome"><circle id="pericentriolar-material" cx="{cx}" cy="{cy}" r="30" fill="{INK_WASH}" opacity="0.9"/>'
        f'<g id="centrioles">{centriole(cx - 20, cy - 8, 30, 13)}{centriole(cx + 4, cy - 22, 13, 30)}</g></g>\n'
    )


def scatter(cx, cy, rx, ry, n, avoid, seed):
    import random
    rnd = random.Random(seed)
    pts = []
    while len(pts) < n:
        x, y = cx + rnd.uniform(-rx, rx), cy + rnd.uniform(-ry, ry)
        if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 0.78:
            continue
        if any((x - ax) ** 2 + (y - ay) ** 2 < ar ** 2 for ax, ay, ar in avoid):
            continue
        pts.append((round(x, 1), round(y, 1)))
    return pts


def animal():
    W, H = 960, 560
    cx, cy, rx, ry = 470, 280, 250, 212
    s = head(
        "animal-cell", W, H, "Animal cell",
        "A flat diagram of an animal cell: plasma membrane, cytoplasm, nucleus with nucleolus, chromatin and nuclear pores, rough and smooth ER, Golgi apparatus, mitochondria, lysosomes, ribosomes, microbodies and a centrosome with two centrioles. No cell wall, no plastids, no large central vacuole.",
        "lines 25, 41-101",
    )
    s += f'<path id="plasma-membrane" d="{blob(cx, cy, rx, ry, seed=1)}" fill="{CYTO}" stroke="{INK}" stroke-width="5"/>\n'
    s += f'<path id="cytoplasm" d="{blob(cx, cy, rx - 7, ry - 7, seed=1)}" fill="{CYTO}"/>\n'
    nx, ny = 400, 265
    s += rough_er(nx, ny, (100, 115, 130), 105, 165)
    s += nucleus(nx, ny, 78)
    s += smooth_er(445, 430)
    s += golgi(555, 205)
    s += '<g id="mitochondria">' + mito(335, 135, -18, 1) + mito(625, 365, 28, 2) + "</g>\n"
    s += lysosomes([(560, 310), (500, 375)])
    s += microbodies([(480, 110), (290, 235)])
    s += centrosome(655, 230)
    rib = [(300, 175), (420, 150), (520, 140), (600, 140), (640, 300), (690, 300), (600, 270), (560, 420), (380, 455), (330, 440),
           (600, 450), (520, 300), (470, 360), (420, 395), (660, 410), (255, 300), (250, 345), (700, 220)]
    s += dots(rib, "ribosomes")
    pore = (round(nx + 76 * math.cos(math.radians(160)), 1), round(ny + 76 * math.sin(math.radians(160)), 1))
    s += column([
        ("nucleus", "Nucleus", nx - 50, ny - 58),
        ("nucleolus", "Nucleolus", nx + 10, ny - 8),
        ("nuclear-pores", "Nuclear pore", *pore),
        ("microbodies", "Microbody", 282, 235),
        ("rough-er", "Rough ER", 315, 345),
        ("ribosomes", "Ribosome", 250, 345),
        ("smooth-er", "Smooth ER", 446, 430),
        ("mitochondria", "Mitochondrion", 300, 130),
    ], "L", 190, 50, 520)
    s += column([
        ("golgi-apparatus", "Golgi apparatus", 585, 160),
        ("centrosome", "Centrosome (two centrioles)".replace(" (", "\n("), 668, 225),
        ("lysosomes", "Lysosome", 572, 310),
        ("mitochondria-2", "Mitochondrion", 650, 378),
        ("cytoplasm", "Cytoplasm", 640, 440),
        ("plasma-membrane", "Plasma membrane", *blob_point(cx, cy, rx, ry, 60, seed=1)),
    ], "R", 760, 50, 530)
    return s + "</svg>\n"


def plant():
    W, H = 960, 560
    x0, y0, x1, y1 = 250, 50, 710, 510
    s = head(
        "plant-cell", W, H, "Plant cell",
        "A flat diagram of a plant cell: cell wall with plasmodesmata, plasma membrane, a large central vacuole bound by the tonoplast, nucleus with nucleolus, chloroplasts with grana, mitochondria, Golgi apparatus, rough and smooth ER, ribosomes and microbodies. No centrioles.",
        "lines 25, 41-101",
    )
    s += f'<rect id="cell-wall" x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" rx="26" fill="{WALL}" stroke="{MUTED_FG}" stroke-width="2"/>\n'
    s += f'<rect id="plasma-membrane" x="{x0 + 14}" y="{y0 + 14}" width="{x1 - x0 - 28}" height="{y1 - y0 - 28}" rx="16" fill="{CYTO}" stroke="{INK}" stroke-width="4"/>\n'
    pd = "".join(f'<rect x="{x - 3}" y="{y0 - 1}" width="6" height="16" fill="{CYTO}" stroke="{INK}" stroke-width="1.5"/>' for x in (420, 600))
    pd += f'<rect x="{x0 - 1}" y="417" width="16" height="6" fill="{CYTO}" stroke="{INK}" stroke-width="1.5"/>'
    s += f'<g id="plasmodesmata">{pd}</g>\n'
    vx, vy = 500, 310
    s += f'<g id="vacuole"><path id="tonoplast" d="{blob(vx, vy, 150, 118, wob=0.05, seed=2)}" fill="{SAP}" stroke="{INK}" stroke-width="3"/></g>\n'
    nx, ny = 340, 150
    s += rough_er(nx, ny, (62, 76), 25, 70)
    s += nucleus(nx, ny, 50).replace('r="20" fill', 'r="14" fill')
    s += golgi(615, 115, 0.75)
    s += smooth_er(300, 470).replace('<g id="smooth-er">', '<g id="smooth-er" transform="translate(0,0)">')
    s += '<g id="chloroplasts">' + chloroplast(320, 300, 80, 1) + chloroplast(490, 120, 5, 2) + chloroplast(650, 455, -10, 3) + "</g>\n"
    s += '<g id="mitochondria">' + mito(320, 400, 70, 1, 0.72) + mito(530, 470, 0, 2, 0.72) + "</g>\n"
    s += microbodies([(670, 220)])
    rib = [(290, 225), (395, 95), (560, 85), (675, 300), (675, 380), (285, 350), (590, 470), (420, 210), (575, 160)]
    s += dots(rib, "ribosomes")
    s += column([
        ("cell-wall", "Cell wall", x0 + 4, 100),
        ("plasma-membrane", "Plasma membrane", x0 + 14, 120),
        ("nucleus", "Nucleus", nx - 50, ny),
        ("rough-er", "Rough ER", nx + 50, ny + 60),
        ("chloroplasts", "Chloroplast", 312, 300),
        ("mitochondria", "Mitochondrion", 312, 400),
        ("plasmodesmata", "Plasmodesma", x0 + 4, 420),
        ("smooth-er", "Smooth ER", 300, 470),
    ], "L", 210, 50, 530)
    s += column([
        ("golgi-apparatus", "Golgi apparatus", 640, 80),
        ("microbodies", "Microbody", 679, 220),
        ("vacuole", "Large central\nvacuole", 560, 300),
        ("tonoplast", "Tonoplast", *blob_point(vx, vy, 150, 118, 20, wob=0.05, seed=2)),
        ("ribosomes", "Ribosome", 675, 380),
        ("grana", "Granum", 667, 452),
    ], "R", 750, 50, 530)
    return s + "</svg>\n"


def bacterium():
    W, H = 960, 560
    cx, cy, hw, hh = 400, 270, 200, 100  # a rod (bacillus)
    def rod(pad):
        return f'x="{cx - hw - pad}" y="{cy - hh - pad}" width="{2 * (hw + pad)}" height="{2 * (hh + pad)}" rx="{hh + pad}"'
    s = head(
        "bacterial-cell", W, H, "Prokaryotic cell: a rod-shaped bacterium",
        "A flat diagram of a bacterium: the three-layer cell envelope (glycocalyx, cell wall, plasma membrane), cytoplasm, naked circular genomic DNA with no nuclear membrane, plasmids, 70S ribosomes on the plasma membrane, a mesosome, inclusion bodies, a flagellum with filament, hook and basal body, pili and fimbriae.",
        "lines 25-37",
    )
    straight = hw - hh  # half-length of the straight sides
    g = hh + 30          # glycocalyx edge
    fim = ""
    for k in range(9):
        x = cx - straight + 10 + k * (2 * straight - 20) / 8
        for sgn in (-1, 1):
            if sgn < 0 and abs(x - (cx + 110)) < 25:
                continue
            fim += f'<line x1="{x:.1f}" y1="{cy + sgn * g}" x2="{x:.1f}" y2="{cy + sgn * (g + 16)}" stroke="{MUTED_FG}" stroke-width="2" stroke-linecap="round"/>'
    for deg in (-60, -30, 0, 30, 60):
        a = math.radians(deg)
        ex, ey = cx + straight, cy
        fim += (f'<line x1="{ex + g * math.cos(a):.1f}" y1="{ey + g * math.sin(a):.1f}" x2="{ex + (g + 16) * math.cos(a):.1f}" '
                f'y2="{ey + (g + 16) * math.sin(a):.1f}" stroke="{MUTED_FG}" stroke-width="2" stroke-linecap="round"/>')
    s += f'<g id="fimbriae">{fim}</g>\n'
    s += (f'<g id="pili"><path d="M{cx + 110},{cy - g + 4} q6,-40 40,-66" stroke="{VIOLET}" stroke-width="6" fill="none" stroke-linecap="round"/>'
          f'<path d="M{cx + 40},{cy + g - 4} q6,40 36,62" stroke="{VIOLET}" stroke-width="6" fill="none" stroke-linecap="round"/></g>\n')
    left = cx - hw
    s += (f'<g id="flagellum">'
          f'<path id="flagellum-filament" d="M{left - 44},{cy - 8} c-26,-34 -40,26 -66,0 s-40,-34 -66,0 s-30,10 -40,4" stroke="{FG}" stroke-width="4" fill="none" stroke-linecap="round"/>'
          f'<path id="flagellum-hook" d="M{left - 16},{cy} q-14,0 -28,-8" stroke="{INK}" stroke-width="8" fill="none" stroke-linecap="round"/></g>\n')
    s += '<g id="cell-envelope">'
    s += f'<rect id="glycocalyx" {rod(30)} fill="{INK_WASH}" stroke="{LILAC_D}" stroke-width="2" stroke-dasharray="6 5"/>'
    s += f'<rect id="cell-wall" {rod(14)} fill="{WALL}" stroke="{MUTED_FG}" stroke-width="2"/>'
    s += f'<rect id="plasma-membrane" {rod(0)} fill="{CYTO}" stroke="{INK}" stroke-width="4"/></g>\n'
    s += f'<rect id="flagellum-basal-body" x="{left - 20}" y="{cy - 9}" width="26" height="18" rx="4" fill="{INK}"/>\n'
    mx, my = cx + 130, cy - hh
    s += (f'<g id="mesosome"><path d="M{mx - 20},{my + 2} C{mx - 22},{my + 30} {mx - 44},{my + 46} {mx - 28},{my + 66} '
          f'C{mx - 12},{my + 84} {mx + 26},{my + 78} {mx + 22},{my + 54} C{mx + 18},{my + 36} {mx + 6},{my + 30} {mx + 14},{my + 2}" '
          f'fill="{LILAC}" stroke="{INK}" stroke-width="3"/>'
          f'<path d="M{mx - 22},{my + 58} q14,-10 34,0 M{mx - 18},{my + 44} q12,-8 26,0" stroke="{INK}" stroke-width="2" fill="none"/></g>\n')
    pts = []
    for k in range(64):
        a = 2 * math.pi * k / 64
        r = 1 + 0.16 * math.sin(5 * a) + 0.07 * math.cos(9 * a)
        pts.append((cx - 40 + 105 * r * math.cos(a), cy + 10 + 48 * r * math.sin(a)))
    d = "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + " Z"
    s += f'<path id="genomic-dna" d="{d}" stroke="{INK}" stroke-width="3.5" fill="none" stroke-linejoin="round"/>\n'
    s += (f'<g id="plasmids"><circle cx="{cx + 120}" cy="{cy + 40}" r="15" fill="none" stroke="{INK}" stroke-width="3"/>'
          f'<circle cx="{cx + 20}" cy="{cy - 60}" r="10" fill="none" stroke="{INK}" stroke-width="3"/></g>\n')
    s += ('<g id="inclusion-bodies">' + "".join(
        f'<circle cx="{x}" cy="{y}" r="{r}" fill="{LILAC_D}"/>' for x, y, r in ((cx + 160, cy + 25, 13), (cx - 150, cy - 55, 11), (cx + 70, cy + 70, 10))) + "</g>\n")
    rib = []
    for k in range(8):
        x = round(cx - straight + 10 + k * (2 * straight - 20) / 7, 1)
        if not (mx - 50 < x < mx + 30):
            rib.append((x, cy - hh + 12))
        rib.append((x, cy + hh - 12))
    s += dots(rib, "ribosomes", r=4)
    s += column([
        ("pili", "Pilus", cx + 140, cy - g - 52),
        ("glycocalyx", "Glycocalyx (capsule or slime layer)".replace(" (", "\n("), cx + straight + 60, cy - hh - 20),
        ("mesosome", "Mesosome", mx + 12, my + 70),
        ("cell-wall", "Cell wall", cx + hw + 7, cy - 20),
        ("plasma-membrane", "Plasma membrane", cx + hw, cy + 8),
        ("inclusion-bodies", "Inclusion body", cx + 172, cy + 22),
        ("plasmids", "Plasmid", cx + 135, cy + 40),
        ("ribosomes", "Ribosome (70S)", rib[-1][0], rib[-1][1]),
        ("fimbriae", "Fimbriae", cx + straight - 10, cy + g + 14),
    ], "R", 700, 40, 500, gap=40)
    dna = min((p for p in pts if abs(p[0] - (cx - 90)) < 12), key=lambda p: p[1])
    s += label("genomic-dna", "Circular genomic DNA,\nno nuclear membrane", 230, 60, round(dna[0], 1), round(dna[1], 1), "end")
    s += label("flagellum", "Flagellum", 230, 150, left - 150, cy - 4, "end")
    s += label("flagellum-basal-body", "Basal body", 280, 450, left - 8, cy + 8, "end")
    s += label("flagellum-hook", "Hook", 280, 490, left - 32, cy - 4, "end")
    return s + "</svg>\n"


def ribosome():
    W, H = 960, 480
    s = head(
        "ribosome", W, H, "Ribosomes: 70S and 80S",
        "Two ribosomes, each made of a larger and a smaller subunit, made of RNA and protein, with no membrane. The 70S ribosome of prokaryotes, mitochondria and chloroplasts is 50S plus 30S. The 80S ribosome of the eukaryotic cytoplasm is 60S plus 40S.",
        "lines 25, 37, 73, 77, 81",
    )

    def ribo(id_, cx, cy, sc, big, small, total, who):
        who_t = "".join(f'<tspan x="{cx}" dy="{0 if i == 0 else 22}">{t}</tspan>' for i, t in enumerate(who.split("\n")))
        return (
            f'<g id="{id_}">'
            f'<path id="{id_}-larger-subunit" d="M{cx - 95 * sc},{cy} C{cx - 105 * sc},{cy - 120 * sc} {cx + 105 * sc},{cy - 120 * sc} {cx + 95 * sc},{cy} Z" fill="{LILAC_D}"/>'
            f'<path id="{id_}-smaller-subunit" d="M{cx - 80 * sc},{cy + 10 * sc} C{cx - 70 * sc},{cy + 70 * sc} {cx + 70 * sc},{cy + 70 * sc} {cx + 80 * sc},{cy + 10 * sc} Z" fill="{LILAC}"/>'
            f'<text x="{cx}" y="{cy - 36 * sc}" text-anchor="middle" style="font-size:26px;font-weight:600">{big}</text>'
            f'<text x="{cx}" y="{cy + 40 * sc}" text-anchor="middle" style="font-size:22px;font-weight:600">{small}</text>'
            f'<text x="{cx}" y="{cy + 118}" text-anchor="middle" style="font-family:\'Baloo Chettan 2\',{FONT};font-size:36px;font-weight:600;fill:{INK}">{total}</text>'
            f'<text x="{cx}" y="{cy + 150}" text-anchor="middle" style="fill:{MUTED_FG}">{who_t}</text></g>\n'
        )

    s += ribo("ribosome-70s", 330, 210, 0.85, "50S", "30S", "70S", "Prokaryotes; also inside\nmitochondria and chloroplasts")
    s += ribo("ribosome-80s", 690, 210, 1.05, "60S", "40S", "80S", "Eukaryotic cytoplasm")
    s += f'<line x1="510" y1="70" x2="510" y2="390" stroke="{WALL}" stroke-width="2"/>\n'
    s += column([("larger-subunit", "Larger subunit", 250, 170), ("smaller-subunit", "Smaller subunit", 268, 235)], "L", 190, 100, 400, gap=60)
    s += f'<text id="ribosome-note" x="480" y="460" text-anchor="middle" style="fill:{MUTED_FG}">RNA and protein, no membrane. S = Svedberg unit (sedimentation coefficient).</text>\n'
    return s + "</svg>\n"


os.makedirs(OUT, exist_ok=True)
for name, fn in (("animal-cell", animal), ("plant-cell", plant), ("bacterial-cell", bacterium), ("ribosome", ribosome)):
    with open(os.path.join(OUT, f"{name}.svg"), "w") as f:
        f.write(fn())
    print("wrote", name)
