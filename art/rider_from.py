"""Make a new rider out of Jagger's frames: a new head, a black sweatshirt, baggy jeans and boots.

    python3 art/rider_from.py <id> <heads.png>

heads.png: five heads in a row on a plain background: front, three-quarter, side, three-quarter back, back, all facing right.
Writes img/<id>.webp, and adds the rider to riders.js, heads.js, hoop-art.js, walk.js, img/hoop.webp and img/walk.webp.
Jagger's sheet is only read. Takes about 40 seconds.
Safe to run again: the rider's old frames are replaced. Needs Pillow, numpy and scipy.
Then add the id to AVATARS and MOVES in game.js, and to frameShade in looks.js so the bike can be painted.
"""
import json, re, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
SRC, PAD = 'jagger', 14
F, Q, S, B, U = range(5)                                   # front, three-quarter, side, three-quarter back, back
VIEW = [(r'down|drib0|run0|slide0|ready0|cheer0|face|hoop6', F), (r'dside|drib1|run1|ready1|stand|steal0|hoop1', Q),
        (r'uside|drib3|run3|shot3|ready3', B), (r'up\d|wait|throw|reel|pull|yay|drib4|run4|shot4|slide4|cheer4', U), (r'', S)]
TILT = {'pull2': 11, 'pull3': 22, 'pull4': 7, 'pull5': 3, 'throw3': 4, 'throw4': 8, 'shot23': 12, 'shot24': 14, 'shot25': 14, 'shot33': 12, 'shot34': 14, 'shot35': 14,
        'block0': 8, 'block1': 16, 'block2': 16}           # degrees, + is leaning back
JEANS = np.array([[88, 108, 138], [106, 134, 170], [130, 162, 198], [158, 188, 216]])      # never as blue as the bike: see frameShade in looks.js
SHIRT = np.array([[24, 24, 28], [36, 36, 41], [50, 50, 56], [66, 66, 73]])
BOOT = np.array([[104, 62, 26], [150, 92, 36], [190, 124, 50], [218, 154, 74]])
INK = (10, 9, 12)
BALL = []                                                   # the ball on its own, from the first frame that shows all of it
disk = lambda r: (lambda y, x: x * x + y * y <= r * r + 1)(*np.ogrid[-r:r + 1, -r:r + 1])


def read(name, var):
    text = (ROOT / name).read_text(); at = re.search(r'const %s = ' % var, text).end()
    data, end = json.JSONDecoder().raw_decode(text[at:]); return text[:at], data, text[at + end:]


def write(name, parts): (ROOT / name).write_text(parts[0] + json.dumps(parts[1], separators=(',', ':')) + parts[2])


def cut_heads(path):
    im = Image.open(path).convert('RGB'); a = np.array(im).astype(int); bg = a[2:12, 2:12].reshape(-1, 3).mean(0)
    near = np.abs(a - bg).sum(2) < 60; lab, _ = nd.label(near); solid = nd.binary_opening(lab != lab[3, 3], disk(2))
    lab, n = nd.label(solid); boxes = sorted((s for i, s in enumerate(nd.find_objects(lab)) if (lab[s] == i + 1).sum() > 5000), key=lambda s: s[1].start)
    assert len(boxes) == 5, len(boxes); out = []
    for y, x in boxes:
        h = Image.fromarray(np.dstack([a[y, x], solid[y, x] * 255]).astype('uint8')); out.append(h)
    return out


def ramp(tone, colors): return colors[np.clip((tone * len(colors)).astype(int), 0, len(colors) - 1)]


def biggest(mask, score=lambda area, cy, cx: area):
    lab, n = nd.label(mask, np.ones((3, 3)))
    if not n: return np.zeros_like(mask)
    ids = range(1, n + 1); area = nd.sum(mask, lab, ids); mid = nd.center_of_mass(mask, lab, ids)
    return lab == 1 + int(np.argmax([score(a, *m) for a, m in zip(area, mid)]))


def convert(name, frame, heads):
    """a frame (RGBA) of Jagger -> the same pose for the new rider, padded by PAD, and the head's middle, top and width"""
    a = np.pad(np.array(frame.convert('RGBA')), ((PAD, PAD), (PAD, PAD), (0, 0))).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]; on = a[..., 3] > 127
    H, W = on.shape; yy, xx = np.mgrid[:H, :W]; hi, lo = a[..., :3].max(2), a[..., :3].min(2); bike = bool(re.match(r'(side|dside|uside|down|up)\d', name)); face = name.startswith('face')
    figure = H - 2 * PAD if not face else 160
    red = on & (r > 75) & (g < r * .3) & (b < r * .32)
    skin = on & (r > 175) & (g > r * .5) & (b > r * .33) & (r > b * 1.25)
    orange = on & (r > 165) & (g > r * .3) & (g < r * .52) & (b < r * .36)
    brown = on & (r > 55) & (r < 175) & (g > r * .3) & (g < r * .68) & (b < r * .56) & (r > g + 14)
    green = on & (g >= r - 4) & (g > b * 1.12) & (hi > 38) & (hi < 175)
    white = on & (hi - lo < 34) & (hi > 95)
    dark = on & (hi < 60) | (on & (hi < 80) & (hi - lo < 16))
    # the ball first, as its seams are as brown as the hair
    ball, disc = np.zeros_like(on), np.zeros_like(on)
    if 'drib' in name or 'shot' in name:
        core = biggest(nd.binary_opening(orange, disk(2)))
        if core.sum() > 120:
            y, x = np.where(core); R = 14.5; cy = (y.min() + y.max()) / 2 if np.ptp(y) > 23 else y.min() + R - 2.6; cx = (x.min() + x.max()) / 2 if np.ptp(x) > 23 else x.max() - R + 2.6; disc = (yy - cy) ** 2 + (xx - cx) ** 2 <= (R + .6) ** 2; ball = on & disc & (orange | brown | dark | ((g > 24) & ~skin & (r < 225))) & ~(red & (r > 175))
    # the head: hair, the cap over it and the face under it
    top = PAD + figure * .5; hair = biggest(nd.binary_closing(brown & ~ball & (yy < top), disk(1)), lambda n, cy, cx: n - cy)
    hy, hx = np.where(hair); hairbox = hx.min(), hx.max(), hy.min(), hy.max(); lab, n = nd.label(red); cap = np.zeros_like(on)
    for i in range(1, n + 1):
        m = lab == i; my = nd.center_of_mass(m)[0]
        if my < hy.mean() + 2 and m.sum() > 6 and np.where(m)[0].max() < hy.max() + 3 and nd.binary_dilation(m, disk(5))[hair | cap].any(): cap |= m
    skull = hair | cap; ky, kx = np.where(skull); lab, n = nd.label(skin & ~ball); mug = np.zeros_like(on)
    for i in range(1, n + 1):
        m = lab == i; my, mx = nd.center_of_mass(m)
        if hairbox[0] - 2 < mx < hairbox[1] + 4 and hy.min() < my < hy.max() + 13 and nd.binary_dilation(m, disk(3))[hair].any() and m.sum() < 520 and (VIEW_OF(name) not in (B, U) or (nd.binary_dilation(m, disk(2)) & ball).sum() < 8): mug |= m
    front = VIEW_OF(name); old = skull | mug; chin = max(np.where(old)[0]); top = ky.min()
    if front in (F, Q, S) and mug.any(): chin = min(chin, np.where(mug)[0].max())
    hands = skin & ~old; lab, n = nd.label(hands, np.ones((3, 3)))
    for i in range(1, n + 1):
        if (lab == i).sum() < 26 and np.where(lab == i)[0].mean() < chin + 4 and not (lab == i)[ball].any(): hands &= lab != i
    ring = nd.binary_dilation(old, disk(3)) & on & ~ball & ~nd.binary_dilation(hands, disk(2)) & ~red & ~green & ~skin
    near_body = nd.binary_dilation(red & ~cap, disk(1)); gone = old | (ring & ~(near_body & (yy > hy.max() - 2))) | (nd.binary_fill_holes(old) & ~ball & ~hands)
    lab, n = nd.label(red & ~cap); area = nd.sum(red, lab, range(n + 1)); shirt = (area > 60)[lab] & (lab > 0)
    stay = nd.binary_dilation(shirt | hands | ball, disk(2)); gone |= on & (yy < chin + 4) & ~stay & ~green | (red & ~shirt & (yy < chin + 4))
    keep = on & ~gone
    # legs. Skin under the shorts, then the sock, then the shoe
    out = a[..., :3].copy(); alpha = keep.copy(); shorts = green & keep & (yy > PAD + figure * .4)
    if face: shorts &= False
    if bike:                                               # the tires have some of the same gray
        lab, n = nd.label(nd.binary_closing(shorts, disk(1))); by = nd.binary_dilation(shirt, disk(6)); shorts &= np.isin(lab, [i for i in range(1, n + 1) if (lab == i).sum() > 12 and (by & (lab == i)).any()])
    cloth = nd.binary_closing(shorts, disk(4)) & ~shirt
    waist = np.where(shorts)[0].min() if shorts.any() else H; legskin = np.zeros_like(on); lab, n = nd.label(hands & keep)
    hips = np.where(shorts)[0].mean() if shorts.any() else H
    for i in range(1, n + 1):
        m = lab == i
        my = nd.center_of_mass(m)[0]; sleeve = (nd.binary_dilation(m, disk(3)) & shirt).sum()
        if m.sum() > (30 if bike else 5) and sleeve < 4 and (my > PAD + figure * .52 if bike else my > hips and nd.binary_dilation(m, disk(4))[shorts].any()): legskin |= m
    hands &= ~legskin; pale = white & keep & (yy > waist) & ~cloth & ~(bike & (b > r + 14)); chunky = bool(re.match(r'wait|throw|reel|pull|yay', name))
    sock, d = np.zeros_like(on), legskin.copy(); reach = 3 if chunky else 9
    for _ in range(reach): d = nd.binary_dilation(d, disk(1)) & (pale | dark | legskin) & keep & (yy > waist); sock |= d & pale
    shoe, d = np.zeros_like(on), sock | legskin
    for _ in range(30 if not bike else 21): d = nd.binary_dilation(d, disk(1)) & (pale | (dark & (not bike)) | d) & keep; shoe |= d & pale
    if not bike: shoe = pale
    else:
        lab, n = nd.label(pale & ~sock & ~shoe); close = nd.binary_dilation(legskin | sock | shorts, disk(5))
        for i in range(1, n + 1):
            m = lab == i
            if m.sum() > 40 and hi[m].mean() > (140 if 'side' in name[1:] else 110) and ((m & close).any() or name.startswith('side')): shoe |= m; close |= nd.binary_dilation(m, disk(4))
        if 'side' in name[1:]: shoe &= nd.binary_dilation(nd.binary_opening(nd.binary_closing(shoe, disk(1)), disk(2)), disk(2))     # not the rims
    shoe &= ~sock
    leg = shorts | legskin | sock; solid = nd.binary_closing(leg, disk(2)) & (keep | ~on) & ~shoe & ~red & ~hands & ~ball
    low = nd.binary_dilation(legskin | sock, disk(1)); wide = nd.binary_dilation(low & solid, disk(3 if not chunky else 2)) & (yy >= (np.where(legskin)[0].min() if legskin.any() else H) - 3)
    block = red | hands | ball | (shoe & ~nd.binary_dilation(sock, disk(2))) | (bike & (hi > 60) & ~leg); wide &= ~block & (~dark | nd.binary_dilation(leg, disk(3)))
    denim = solid | wide; seat = nd.binary_fill_holes(nd.binary_closing(shorts, disk(3))) & (keep | ~on) & ~red & ~hands & ~ball & ~shoe & ~(bike & (b > r * 1.3)); denim |= seat; denim |= nd.binary_closing(denim, disk(1)) & ~block & ~body0(shirt)
    inner = dark & keep & denim & nd.binary_erosion(denim | body0(shirt), disk(1)); seam = np.zeros_like(on); lab, n = nd.label(inner, np.ones((3, 3)))
    for i, m in enumerate(nd.sum(inner, lab, range(1, n + 1))):
        if m >= 9: seam |= lab == i + 1
    seam &= ~(nd.binary_dilation(~on, disk(2)) & ~nd.binary_dilation(shorts, disk(1))); lab, n = nd.label(nd.binary_closing(legskin | sock, disk(2))); both = np.zeros(on.shape, int)
    for i in range(1, n + 1):
        if (lab == i).sum() > 20: both += nd.binary_dilation(lab == i, disk(3))
    part_ = (both > 1) & denim & ~legskin & ~sock & ~shorts
    # colors
    body = red & keep & ~ball; dist = nd.distance_transform_edt(body); tone = np.clip(r / 255 * .62 + np.clip(dist / 11, 0, 1) * .3 - (yy - PAD) / max(1, figure) * .1, 0, .99)
    out[body] = ramp(tone, SHIRT)[body]
    mix = keep & (r > g * 1.5) & ~body & ~hands & ~legskin & ~ball & ~brown & nd.binary_dilation(body, disk(1)); out[mix] = ramp(np.clip(r / 255 * .5, 0, .99), SHIRT)[mix]
    dist = nd.distance_transform_edt(denim); light = np.where(shorts, .35 + hi / 175 * .4, .55) + np.clip(dist / 8, 0, 1) * .34 - .12; light = nd.gaussian_filter(np.where(denim, light, .4), .8)
    alpha |= denim; out[denim] = ramp(np.clip(light, 0, .99), JEANS)[denim]; deep = seam & ~nd.binary_dilation(shorts, disk(2)); out[seam] = (76, 94, 122); out[deep | part_] = (44, 54, 72)
    if shoe.any():
        out[shoe] = ramp(np.clip((hi - 95) / 160, 0, .99), BOOT)[shoe]; under = shoe & ~np.roll(nd.binary_opening(shoe, np.ones((1, 3))), -3, 0) & nd.binary_dilation(dark | ~keep, disk(3)); foot = nd.label(nd.binary_dilation(shoe, disk(1)))[0]
        for s, box in enumerate(nd.find_objects(foot)):
            if box: under[foot == s + 1] &= (yy[foot == s + 1] > box[0].stop - 8)
        out[under] = (112, 70, 32)
    edge = nd.binary_dilation(denim, disk(1)) & ~denim & (~alpha | dark | (bike & ~body & ~hands & ~shoe)) & ~ball; alpha |= edge; out[edge] = INK
    folds = dark & keep & nd.binary_erosion(nd.binary_closing(body, disk(2)), disk(1)); out[folds] = (19, 19, 23)
    if (disc & ~ball & ~hands & ~body & (gone | ~on)).sum() > 8 and BALL:      # the ball where Jagger's head covered it
        t, m = BALL[0]; q = t.shape[0] // 2; v, w = round(cy) - q, round(cx) - q; sq = slice(max(0, v), v + t.shape[0]), slice(max(0, w), w + t.shape[1]); t, m = (z[max(0, -v):, max(0, -w):][:H - max(0, v), :W - max(0, w)] for z in (t, m)); m = m & ~(nd.binary_dilation(hands, disk(1)) & (hands | dark))[sq] & ~body[sq]
        out[sq][m] = t[m]; alpha[sq] |= m; ball[sq] |= m
    elif name in ('drib33', 'drib43') and not BALL:
        q = 17; sq = slice(round(cy) - q, round(cy) + q + 1), slice(round(cx) - q, round(cx) + q + 1); BALL.append((a[sq][..., :3].copy(), ball[sq].copy()))
    # the new head, its chin where the old one was
    size = figure if not chunky else figure * 1.0; img = heads[front]; tall = (62 if not chunky else 64) if not face else 64; k = tall / heads[0].height
    small = img.resize((max(1, round(img.width * k)), max(1, round(img.height * k))), Image.BOX)
    t = -TILT.get(name, 0)
    if t: small = small.rotate(-t, Image.BICUBIC, expand=True)
    hd = np.array(small).astype(int); hon = hd[..., 3] > 127
    mid = (hairbox[0] + hairbox[1]) / 2 + {F: 0, Q: 1, S: 1, B: 0, U: 0}[front]; foot = chin + (3 if front in (F, Q, S) else 5)
    X, Y = round(mid - hd.shape[1] / 2), round(foot - hd.shape[0]); Y = max(0, Y)
    # neck and collar, where the hair hung over the shoulders
    c = Image.new('L', (W, H)); dr = ImageDraw.Draw(c); half = 15 if front != S else 12; dr.ellipse((mid - half, foot - 9, mid + half, foot + 7), fill=255); lean = {'pull2': 10, 'pull3': 20}.get(name, 0); dr.ellipse((mid - 8, foot - 9 - lean * .7, mid + half + lean, foot + 7), fill=255 if lean else 0) if lean else None; patch = np.array(c) > 0; patch &= nd.binary_dilation(body | gone, disk(3 if not lean else 9)) & ~ball & ~hands
    rim = patch & ~alpha; fill = patch & ~body & (gone | rim | dark); out[fill] = SHIRT[1]; alpha |= patch
    shell = nd.binary_dilation(alpha, disk(1)) & ~alpha & nd.binary_dilation(patch | body, disk(1)); alpha |= shell; out[shell] = INK
    if front in (F, Q, S) and not face:                    # the chain
        w = {F: 11, Q: 10, S: 7}[front]; nx = mid + {F: 0, Q: 3, S: 4}[front]
        for i, t in enumerate(np.linspace(-1, 1, 15)):
            px, py = round(nx + t * w), round(foot + 5 - 6 * t * t)
            if 0 <= py < H and 0 <= px < W and (body | patch)[py, px] and not ball[py, px] and not hands[py, px]: out[py, px] = (214, 218, 226) if i % 2 else (142, 147, 158)
    y0, x0 = max(0, Y), max(0, X); y1, x1 = min(H, Y + hd.shape[0]), min(W, X + hd.shape[1]); part = (slice(y0, y1), slice(x0, x1)); hs = (slice(y0 - Y, y1 - Y), slice(x0 - X, x1 - X)); on_top = nd.binary_dilation((ball & (front not in (B, U))) | (hands & (np.abs(yy - foot) < 90)), disk(1)) & keep & (ball | hands | dark) & ~(ball & (front in (B, U)))
    put = hon[hs] & ~on_top[part]; o = out[part]; o[put] = hd[hs][..., :3][put]; al = alpha[part]; al |= hon[hs]
    # nothing floats about, except the bike's spokes
    lab, n = nd.label(alpha, np.ones((3, 3))); area = nd.sum(alpha, lab, range(1, n + 1))
    for i, m in enumerate(area):
        c = lab == i + 1
        if m < area.max() and not (c & (ball | hands)).any() and (np.where(c)[0].max() < foot + 6 or (m < 14 and not bike)): alpha[c] = False
    res = Image.fromarray(np.dstack([out.clip(0, 255), alpha * 255]).astype('uint8')); hw = np.where(hon.any(0))[0]
    return res, [round(X + (hw.min() + hw.max()) / 2), max(0, Y), int(np.ptp(hw) + 1)]


def body0(shirt): return nd.binary_dilation(shirt, disk(1))
def VIEW_OF(name): return next(v for pat, v in VIEW if re.match(pat, name))


def pack(items, width=1100, y=0):
    """items: (key, image) -> places on a sheet, tallest first"""
    at, x, row = {}, 0, 0
    for key, im in sorted(items, key=lambda q: -q[1].height):
        if x + im.width > width: x, y, row = 0, y + row + 2, 0
        at[key] = (x, y); x += im.width + 2; row = max(row, im.height)
    return at, y + row


def trimmed(im, head, face=False):
    x0, y0, x1, y1 = im.getbbox() if not face else (PAD, PAD, im.width - PAD, im.height - PAD); return im.crop((x0, y0, x1, y1)), x0 - PAD, y0 - PAD, [head[0] - x0, head[1] - y0, head[2]]


def build(who, sheet, frames, prefix, heads):
    """frames: name -> entry with r and a. Returns new entries without their place, their pictures and heads"""
    done, new, pics, tops = {}, {}, {}, {}
    if 'drib43' in frames: x, y, w, h = frames['drib43']['r']; convert('drib43', sheet.crop((x, y, x + w, y + h)), heads)      # finds the ball
    for name, f in frames.items():
        key = tuple(f['r'])
        if key not in done:
            x, y, w, h = key; im, head = convert(prefix + name, sheet.crop((x, y, x + w, y + h)), heads); done[key] = (name, *trimmed(im, head, name.startswith('face')))
        first, im, dx, dy, head = done[key]; pics[first] = im; q = {**f, 'at': first}
        for p in 'aht':
            if p in f: q[p] = [f[p][0] - dx, f[p][1] - dy]
        new[name] = q; tops[prefix + name] = head
    return new, pics, tops


def place(new, pics, at):
    for q in new.values(): k = q.pop('at'); q['r'] = [*at[k], *pics[k].size]


def main(who, heads_png):
    heads = cut_heads(heads_png); art, hats, hoop, walk = (read(*q) for q in (('riders.js', 'ART'), ('heads.js', 'HEADS'), ('hoop-art.js', 'HOOPER'), ('walk.js', 'WALK')))
    sheet = Image.open(ROOT / f'img/{SRC}.webp').convert('RGBA'); new, pics, tops = build(who, sheet, art[1][SRC], '', heads); at, high = pack(pics.items()); out = Image.new('RGBA', (1100, high))
    for k, im in pics.items(): out.paste(im, at[k])
    out.save(ROOT / f'img/{who}.webp', lossless=True, quality=100, method=6); place(new, pics, at); art[1][who] = new; write('riders.js', art)
    for name, file, part in (('hoop', 'hoop-art.js', hoop), ('walk', 'walk.js', walk)):
        part[1].pop(who, None); sheet = Image.open(ROOT / f'img/{name}.webp').convert('RGBA'); used = max(q['r'][1] + q['r'][3] for l in part[1].values() for q in l); new, pics, more = build(who, sheet, {str(i): q for i, q in enumerate(part[1][SRC])}, name, heads)
        at, high = pack(pics.items(), sheet.width, used + 2); out = Image.new('RGBA', (sheet.width, high)); out.paste(sheet.crop((0, 0, sheet.width, used)), (0, 0))
        for k, im in pics.items(): out.paste(im, at[k])
        out.save(ROOT / f'img/{name}.webp', lossless=True, quality=100, method=6, exact=True); place(new, pics, at); part[1][who] = list(new.values()); write(file, part)
        if name == 'walk': tops.update(more)
    hats[1][who] = {k: tops[k] for k in hats[1][SRC]}; write('heads.js', hats)


if __name__ == '__main__': main(*sys.argv[1:3])
