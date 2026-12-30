"""Saca de Archivo.ttf, que trae todos los grosores y anchos, las tres letras fijas de los widgets de iPhone.

Un widget de iPhone solo sabe pedir una letra por su nombre, no un grosor y un ancho. Uso: python scripts/widget-fonts.py
"""
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'assets/fonts/Archivo.ttf'
OUT = ROOT / 'assets/fonts/widget'
# Nombre, grosor y ancho. Los mismos del diseño: títulos y números, textos en negrita y textos.
FONTS = [('FortkaTitulo', 650, 118), ('FortkaFuerte', 600, 106), ('FortkaTexto', 400, 100)]
# Lo que solo sirve para cambiar de grosor, y las ayudas para pantallas viejas.
DROP = {'fvar', 'gvar', 'avar', 'HVAR', 'MVAR', 'STAT', 'cvar', 'fpgm', 'prep', 'cvt ', 'DSIG', 'VVAR'}

data = SOURCE.read_bytes()
tables = {}
for i in range(struct.unpack_from('>H', data, 4)[0]):
    tag, _, at, size = struct.unpack_from('>4sIII', data, 12 + 16 * i)
    tables[tag.decode()] = data[at:at + size]


def u16(b, at, n=None):
    return struct.unpack_from('>H', b, at)[0] if n is None else struct.unpack_from(f'>{n}H', b, at)


def i16(b, at, n=None):
    return struct.unpack_from('>h', b, at)[0] if n is None else struct.unpack_from(f'>{n}h', b, at)


def axes():
    t = tables['fvar']
    at, _, count, size = u16(t, 4, 4)
    return [tuple(x / 65536 for x in struct.unpack_from('>iii', t, at + i * size + 4)) for i in range(count)]


def normalize(values):
    """De grosor y ancho a la escala de -1 a 1 en que están guardados los cambios."""
    out = []
    at, avar = 8, tables.get('avar')
    for value, (low, mid, high) in zip(values, axes()):
        v = (value - mid) / (high - mid if value > mid else mid - low or 1)
        if avar:
            count = u16(avar, at)
            pairs = [tuple(x / 16384 for x in i16(avar, at + 2 + 4 * i, 2)) for i in range(count)]
            at += 2 + 4 * count
            for (a, b), (c, d) in zip(pairs, pairs[1:]):
                if a <= v <= c and c > a:
                    v = b + (d - b) * (v - a) / (c - a)
                    break
        out.append(v)
    return out


loca = [x * 2 for x in u16(tables['loca'], 0, len(tables['loca']) // 2)] if i16(tables['head'], 50) == 0 else \
    list(struct.unpack(f'>{len(tables["loca"]) // 4}I', tables['loca']))
GLYPHS = u16(tables['maxp'], 4)
METRICS = u16(tables['hhea'], 34)


def advance(g):
    return u16(tables['hmtx'], 4 * min(g, METRICS - 1))


def side(g):
    t = tables['hmtx']
    return i16(t, 4 * g + 2) if g < METRICS else i16(t, 4 * METRICS + 2 * (g - METRICS))


def read_glyph(g):
    """('simple', fines de contorno, puntos, en la curva) o ('compuesta', partes)."""
    b = tables['glyf'][loca[g]:loca[g + 1]]
    if not b:
        return None
    contours, at = i16(b, 0), 10
    if contours < 0:
        parts = []
        while True:
            flags, child = u16(b, at, 2)
            at += 4
            dx, dy = i16(b, at, 2) if flags & 1 else struct.unpack_from('>bb', b, at)
            assert flags & 2, 'una parte puesta por puntos'
            at += 4 if flags & 1 else 2
            size = 2 if flags & 8 else 4 if flags & 0x40 else 8 if flags & 0x80 else 0
            parts.append((flags, child, dx, dy, b[at:at + size]))
            at += size
            if not flags & 0x20:
                return 'compuesta', parts
    ends = list(u16(b, at, contours))
    at += 2 * contours
    at += 2 + u16(b, at)
    count, flags = ends[-1] + 1, []
    while len(flags) < count:
        f = b[at]
        at += 1
        flags.append(f)
        if f & 8:
            flags += [f] * b[at]
            at += 1
    both = []
    for short, same in ((2, 16), (4, 32)):
        v, line = 0, []
        for f in flags:
            if f & short:
                v += b[at] if f & same else -b[at]
                at += 1
            elif not f & same:
                v += i16(b, at)
                at += 2
            line.append(v)
        both.append(line)
    return 'simple', ends, list(zip(*both)), [f & 1 for f in flags]


def read_points(b, at):
    count = b[at]
    at += 1
    if count & 128:
        count = (count & 127) << 8 | b[at]
        at += 1
    if not count:
        return None, at
    points, v = [], 0
    while len(points) < count:
        run = b[at]
        at += 1
        for _ in range((run & 127) + 1):
            v += u16(b, at) if run & 128 else b[at]
            at += 2 if run & 128 else 1
            points.append(v)
    return points, at


def read_deltas(b, at, count):
    out = []
    while len(out) < count:
        run = b[at]
        at += 1
        n = (run & 63) + 1
        if run & 128:
            out += [0] * n
        elif run & 64:
            out += i16(b, at, n)
            at += 2 * n
        else:
            out += struct.unpack_from(f'>{n}b', b, at)
            at += n
    return out, at


def fill(deltas, coords, ends):
    """Los puntos sin cambio propio siguen a sus vecinos del contorno."""
    start = 0
    for end in ends:
        ring = list(range(start, end + 1))
        known = [i for i in ring if deltas[i] is not None]
        start = end + 1
        for i in ring:
            if deltas[i] is not None or not known:
                continue
            a = max((k for k in known if k < i), default=known[-1])
            b = min((k for k in known if k > i), default=known[0])
            both = []
            for c in (0, 1):
                (p, dp), (q, dq) = sorted([(coords[a][c], deltas[a][c]), (coords[b][c], deltas[b][c])])
                x = coords[i][c]
                if p == q:
                    both.append(dp if dp == dq else 0)
                else:
                    both.append(dp if x <= p else dq if x >= q else dp + (dq - dp) * (x - p) / (q - p))
            deltas[i] = tuple(both)
    return [d or (0, 0) for d in deltas]


def shifts(g, coords, ends, at_values):
    """Cuánto se mueve cada punto, contando los cuatro que dicen dónde empieza y termina la letra."""
    t = tables['gvar']
    n_axes, n_shared = u16(t, 4, 2)
    shared_at = struct.unpack_from('>I', t, 8)[0]
    long = u16(t, 14) & 1
    base = struct.unpack_from('>I', t, 16)[0]
    here = [struct.unpack_from('>I', t, 20 + 4 * i)[0] if long else 2 * u16(t, 20 + 2 * i) for i in (g, g + 1)]
    total = [[0.0, 0.0] for _ in coords]
    b = t[base + here[0]:base + here[1]]
    if not b:
        return total
    count, at_data = u16(b, 0, 2)
    head, common = 4, None
    if count & 0x8000:
        common, at_data = read_points(b, at_data)
    for _ in range(count & 0xFFF):
        size, index = u16(b, head, 2)
        head += 4

        def tuple_at(where, at):
            return [x / 16384 for x in i16(where, at, n_axes)] if n_axes > 1 else [i16(where, at) / 16384]

        if index & 0x8000:
            peak = tuple_at(b, head)
            head += 2 * n_axes
        else:
            peak = tuple_at(t, shared_at + 2 * n_axes * (index & 0xFFF))
        if index & 0x4000:
            low, high = tuple_at(b, head), tuple_at(b, head + 2 * n_axes)
            head += 4 * n_axes
        else:
            low, high = [min(p, 0) for p in peak], [max(p, 0) for p in peak]
        scale = 1.0
        for v, lo, p, hi in zip(at_values, low, peak, high):
            if p == 0 or v == p:
                continue
            if v <= lo or v >= hi:
                scale = 0
                break
            scale *= (v - lo) / (p - lo) if v < p else (hi - v) / (hi - p)
        at, at_data = at_data, at_data + size
        if not scale:
            continue
        points = common
        if index & 0x2000:
            points, at = read_points(b, at)
        which = range(len(coords)) if points is None else points
        dx, at = read_deltas(b, at, len(which))
        dy, at = read_deltas(b, at, len(which))
        deltas = [None] * len(coords)
        for i, d in zip(which, zip(dx, dy)):
            if i < len(deltas):
                deltas[i] = d
        if ends is not None:
            deltas = fill(deltas, coords, ends)
        for sum_, d in zip(total, deltas):
            if d:
                sum_[0] += d[0] * scale
                sum_[1] += d[1] * scale
    assert n_shared >= 0
    return total


def near(v):
    return int(v + 0.5) if v >= 0 else -int(-v + 0.5)


def build(name, weight, width):
    values = normalize([weight, width])
    glyphs, widths, boxes = [], [], {}
    for g in range(GLYPHS):
        glyph = read_glyph(g)
        if glyph is None:
            body, ends = [], []
        elif glyph[0] == 'simple':
            body, ends = glyph[2], glyph[1]
        else:
            body, ends = [(p[2], p[3]) for p in glyph[1]], None
        x_min = i16(tables['glyf'], loca[g] + 2) if glyph else 0
        left = x_min - side(g)
        coords = body + [(left, 0), (left + advance(g), 0), (0, 0), (0, 0)]
        moved = [(x + d[0], y + d[1]) for (x, y), d in zip(coords, shifts(g, coords, ends, values))]
        start, stop = near(moved[-4][0]), near(moved[-3][0])
        # La letra empieza en 0.
        moved = [(near(x) - (start if ends is not None else 0), near(y)) for x, y in moved[:-4]]
        widths.append(stop - start)
        glyphs.append((glyph, moved))

    def outline(g):
        glyph, moved = glyphs[g]
        if glyph is None:
            return []
        if glyph[0] == 'simple':
            return moved
        out = []
        for (flags, child, _, _, how), (dx, dy) in zip(glyph[1], moved):
            m = [x / 16384 for x in i16(how, 0, len(how) // 2)] if len(how) > 2 else [i16(how, 0) / 16384] if how else [1]
            a, b, c, d = m if len(m) == 4 else (m[0], 0, 0, m[-1])
            out += [(a * x + c * y + dx, b * x + d * y + dy) for x, y in outline(child)]
        return out

    glyf, places, metrics = b'', [0], b''
    for g, (glyph, moved) in enumerate(glyphs):
        lsb = 0
        if glyph:
            shape = outline(g)
            xs, ys = [near(p[0]) for p in shape], [near(p[1]) for p in shape]
            box = (min(xs), min(ys), max(xs), max(ys))
            boxes[g], lsb = box, box[0]
            if glyph[0] == 'simple':
                _, ends, _, on = glyph
                b = struct.pack('>hhhhh', len(ends), *box) + struct.pack(f'>{len(ends)}H', *ends) + b'\0\0'
                flags, lines, last = bytearray(), [b'', b''], [0, 0]
                for (point, curve) in zip(moved, on):
                    f = curve
                    for c, (short, same) in enumerate(((2, 16), (4, 32))):
                        d = point[c] - last[c]
                        last[c] = point[c]
                        if d == 0:
                            f |= same
                        elif abs(d) < 256:
                            f |= short | (same if d > 0 else 0)
                            lines[c] += bytes([abs(d)])
                        else:
                            lines[c] += struct.pack('>h', d)
                    flags.append(f)
                b += bytes(flags) + lines[0] + lines[1]
            else:
                b = struct.pack('>hhhhh', -1, *box)
                for (f, child, _, _, how), (dx, dy) in zip(glyph[1], moved):
                    b += struct.pack('>HHhh', (f | 1) & ~0x100, child, dx, dy) + how
            glyf += b + b'\0' * (-len(b) % 4)
        places.append(len(glyf))
        metrics += struct.pack('>Hh', widths[g], lsb)

    out = {k: v for k, v in tables.items() if k not in DROP}
    out['glyf'], out['hmtx'] = glyf, metrics
    out['loca'] = struct.pack(f'>{len(places)}I', *places)
    head = bytearray(out['head'])
    struct.pack_into('>I', head, 8, 0)
    struct.pack_into('>hhhh', head, 36, *(f(b[i] for b in boxes.values()) for i, f in enumerate((min, min, max, max))))
    struct.pack_into('>H', head, 44, 0)
    struct.pack_into('>h', head, 50, 1)
    out['head'] = bytes(head)
    hhea = bytearray(out['hhea'])
    struct.pack_into('>H', hhea, 10, max(widths))
    struct.pack_into('>H', hhea, 34, GLYPHS)
    out['hhea'] = bytes(hhea)
    os2 = bytearray(out['OS/2'])
    struct.pack_into('>HH', os2, 4, 400, 5)
    struct.pack_into('>H', os2, 62, u16(os2, 62) & ~0x21 | 0x40)
    out['OS/2'] = bytes(os2)

    # Con nombre propio, y la nota de quién la hizo y su licencia.
    old = tables['name']
    count, texts_at = u16(old, 2, 2)
    kept = {}
    for i in range(count):
        p, _, lang, number, size, at = u16(old, 6 + 12 * i, 6)
        if p == 3 and lang == 0x409 and number in (0, 13, 14):
            kept[number] = old[texts_at + at:texts_at + at + size]
    for number, text in {1: name, 2: 'Regular', 3: f'{name} 1', 4: name, 5: 'Version 1.0', 6: name}.items():
        kept[number] = text.encode('utf-16-be')
    rows, texts = b'', b''
    for number in sorted(kept):
        rows += struct.pack('>6H', 3, 1, 0x409, number, len(kept[number]), len(texts))
        texts += kept[number]
    out['name'] = struct.pack('>HHH', 0, len(kept), 6 + len(rows)) + rows + texts

    def check(b):
        b += b'\0' * (-len(b) % 4)
        return sum(struct.unpack(f'>{len(b) // 4}I', b)) & 0xFFFFFFFF

    n = len(out)
    power = 1 << n.bit_length() - 1
    top = struct.pack('>IHHHH', 0x10000, n, 16 * power, power.bit_length() - 1, 16 * (n - power))
    at, body = 12 + 16 * n, b''
    for tag in sorted(out):
        top += struct.pack('>4sIII', tag.encode(), check(out[tag]), at + len(body), len(out[tag]))
        body += out[tag] + b'\0' * (-len(out[tag]) % 4)
    font = bytearray(top + body)
    where = next(struct.unpack_from('>I', top, 12 + 16 * i + 8)[0] for i in range(n) if top[12 + 16 * i:16 + 16 * i] == b'head')
    struct.pack_into('>I', font, where + 8, (0xB1B0AFBA - check(bytes(font))) & 0xFFFFFFFF)
    OUT.mkdir(exist_ok=True)
    (OUT / f'{name}.ttf').write_bytes(font)
    print(name, len(font) // 1024, 'KB')


for font in FONTS:
    build(*font)
