# /// script
# dependencies = ["fonttools", "brotli", "shapely", "pillow"]
# ///
"""Run with `uv run tools/handwriting.py` to update the letters, digits and specimen.

Keep punctuation and contextual substitutions from the existing WOFF2.
Each row is a character, its baseline on the sample sheet, and SVG pen strokes.
"""
from io import BytesIO
from math import sin
from pathlib import Path
from string import ascii_letters, digits

from fontTools.pens.basePen import BasePen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import LineString
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

PUBLIC = Path(__file__).resolve().parents[1] / 'public'
FONT = PUBLIC / 'fraser-notes.woff2'

STROKES = '''
1 700 M106 604C107 632 102 684 110 699
2 705 M202 600C244 597 251 628 235 665C225 688 213 690 206 680C200 666 211 661 222 669Q240 681 243 706
3 710 M340 600C360 605 390 598 404 601Q404 608 355 654C392 632 405 654 372 679Q337 705 338 712L343 711
4 700 M500 699C494 675 509 613 508 587C493 612 457 646 457 656C462 660 519 639 541 642
5 860 M131 757Q129 752 100 750L89 812C116 788 143 797 133 821C129 838 109 857 92 860
6 854 M235 754C232 743 207 766 201 799L193 834C190 856 209 858 224 849C235 841 246 824 241 819C234 812 209 832 208 845
7 851 M334 756C351 763 401 740 408 747C413 755 376 816 357 833Q345 845 343 851
8 845 M536 746C537 723 489 761 492 778C494 791 550 780 542 799C538 810 497 846 491 845C486 831 535 770 539 737Q537 717 515 744
9 1018 M141 907C130 888 95 910 101 938C103 956 128 929 134 896C128 934 128 977 121 1018
0 993 M271 903C260 873 208 933 209 977C208 1012 260 981 283 936C297 907 259 876 229 929
A 919 M135 918Q144 899 152 875Q156 864 159 878Q162 892 161 918M140 896L161 897
B 740 M379 700Q376 717 377 739M377 705C387 685 399 713 377 723C390 719 386 742 377 740
C 738 M287 708C283 700 269 716 266 729Q265 741 282 732
D 921 M296 867Q296 889 289 923Q314 897 302 868Q297 859 289 877
E 833 M491 790L468 791Q466 811 464 829L483 824M462 810L478 809
F 740 M552 740L553 700Q563 696 573 696M549 726L564 723
G 920 M373 870C364 861 343 894 346 912Q348 927 359 911L361 903M357 903L375 902
H 833 M444 789Q439 810 438 833M457 788Q451 808 450 830M437 809L456 807
I 738 M236 709Q247 705 261 708M250 707L246 736M236 739Q246 734 261 735
J 831 M47 783L76 785M65 784Q64 802 61 817Q58 835 43 829
K 740 M300 702L299 725L301 740M320 701L300 724M310 715Q316 738 320 741
L 920 M110 877Q109 896 105 922Q116 918 128 919
M 836 M121 835Q123 810 128 792Q133 780 134 815Q137 801 143 789Q147 810 144 839
N 919 M454 919L462 875Q465 871 471 895Q474 911 479 918Q484 887 490 869
O 919 M318 887Q323 863 334 873C345 883 332 916 317 920C301 925 309 879 326 872
P 835 M153 836L155 797C157 765 185 816 155 811
Q 741 M190 716C197 694 218 710 197 733C177 751 166 736 185 715L196 707M192 728L205 745
R 741 M402 703L402 742M402 706C407 692 428 700 404 719Q413 726 423 744
S 836 M192 789Q186 786 179 802Q175 811 189 809C204 810 199 827 173 836
T 834 M410 790Q425 789 432 794M424 791Q420 811 419 833
U 742 M217 708Q215 726 213 738C212 754 230 736 227 708
V 833 M281 795Q285 812 287 833Q294 810 303 790
W 738 M462 703L464 725L467 740L474 720L476 736Q481 720 483 700
X 739 M611 697L630 736M634 696Q623 716 607 738
Y 918 M217 876L228 891M237 870Q226 891 216 919
Z 918 M174 873Q191 873 204 878L177 918Q192 914 201 908
a 550 M308 534C305 525 291 550 299 548L308 533Q304 547 310 550
b 483 M316 446Q308 467 308 482C315 490 332 458 314 472L308 480
c 485 M220 471Q214 467 208 478C203 487 213 486 218 481
d 546 M415 535Q411 527 405 539Q400 551 412 541Q417 533 420 507Q414 526 415 544L419 547
e 480 M80 473Q88 474 91 465C88 458 78 471 81 477Q84 483 93 476
f 473 M465 437Q454 438 450 451Q448 455 451 471C454 486 446 490 440 487M440 462L460 456
g 544 M460 532C456 522 444 547 454 544Q461 540 462 525C460 551 454 562 442 565
h 481 M64 444Q61 462 60 482Q65 467 69 463L69 476L71 480
i 485 M194 471Q190 481 191 485M193 461L195 463
j 468 M545 452Q544 498 528 485M545 441L546 441
k 484 M233 447L227 474L227 484C227 461 246 451 233 472L241 482
l 550 M295 516Q289 537 290 551
m 465 M574 450L573 465Q580 441 580 460Q587 438 588 462
n 481 M389 462L388 481Q398 449 399 467L398 480
o 483 M350 466Q345 463 341 476Q339 487 347 482Q358 473 352 462L348 467
p 462 M597 445L594 480Q594 442 604 440C615 435 614 455 600 458
q 487 M162 470Q156 464 147 479C140 494 154 490 163 468L154 501Q152 515 165 494
r 482 M329 469L328 481Q332 460 337 466
s 460 M630 439Q625 435 618 444Q614 450 623 446Q645 443 615 460
t 481 M46 446Q41 469 46 481M36 459L55 455
u 467 M556 451L555 462Q555 470 561 464Q565 460 565 450L564 464Q564 467 567 465
v 548 M80 525Q81 536 85 547Q90 536 92 523
w 482 M360 468Q362 494 368 474Q375 494 378 463
x 471 M480 456L492 469M493 454L477 472
y 550 M340 532Q336 556 350 532Q347 564 329 570
z 548 M317 532L331 530L314 549L330 546
t.alt 553 M181 519Q174 549 177 556M168 536L190 531
h.alt 552 M197 515L190 551Q203 526 201 541L200 553
e.alt 552 M209 545Q216 546 222 539Q217 529 209 544C204 555 215 558 223 549
e.small 548 M95 538Q108 535 107 528C104 523 89 541 93 547Q97 550 104 544
o.alt 548 M70 527Q63 515 54 541C49 556 73 546 77 532Q81 518 66 524
r.alt 544 M118 527L116 543Q124 518 128 523
'''


class PenPath(BasePen):
    def __init__(self):
        super().__init__(None)
        self.lines = []

    def _moveTo(self, p):
        self.lines.append([p])

    def _lineTo(self, p):
        self.lines[-1].append(p)

    def _curveToOne(self, b, c, d):
        a = self.lines[-1][-1]
        for step in range(1, 33):
            t = step / 32
            u = 1 - t
            self._lineTo(tuple(u**3*x + 3*u*u*t*y + 3*u*t*t*z + t**3*w
                               for x,y,z,w in zip(a,b,c,d)))


def letter(key, baseline, path):
    ch = key[0]
    pen = PenPath()
    parse_path(path, pen)
    points = [p for line in pen.lines for p in line]
    height = baseline - min(y for x,y in points)
    target = 730 if ch.isupper() else 365
    if ch in 'bdfhklt':
        target = 685
    elif ch in 'ij':
        target = 535
    elif ch.isdigit():
        target = 620
    scale = target / height
    width_scale = min(scale, 22 if ch.islower() else 18)
    alt = '.' in key
    if alt:
        width_scale *= .97
    # Keep the photo's right lean and irregular baseline, but bound long tails.
    def point(x, y):
        dy = baseline - y
        return (x*width_scale - (.032*dy*scale if alt else 0),
                dy*(scale if dy >= 0 else min(scale, 285/desc)) + offset)

    desc = max(1, max(y for x,y in points) - baseline)
    offset = ((ord(ch) % 7) - 3)*4 + (7 if alt else 0)
    # Continuous, pressure-sensitive ink even where the ballpoint skipped.
    parts = []
    for stroke in pen.lines:
        line = LineString([point(*p) for p in stroke])
        count = int(line.length/15) + 1
        last = line.coords[0]
        for i in range(1, count+1):
            pt = line.interpolate(i/count, normalized=True).coords[0]
            radius = 19.7 + 1.7*sin(i*.27) + 1.6*(last[1]-pt[1])/15
            if count < 5:
                radius += 4
            parts.append(LineString([last,pt]).buffer(radius))
            last = pt
    shape = unary_union(parts).simplify(1.4)
    xmin,_,xmax,_ = shape.bounds
    # Allow sweeping descenders to extend below the preceding letter.
    if ch in 'jgfy':
        xmin = min(point(x,y)[0] for x,y in points if y <= baseline) - 20
    pad = 68 if ch == '1' else 34 if ch.isupper() or ch.isdigit() else 23
    glyph = TTGlyphPen(None)
    for piece in getattr(shape, 'geoms', [shape]):
        poly = orient(piece, -1)
        for ring in (poly.exterior, *poly.interiors):
            coords = [(round(x-xmin+pad),round(y)) for x,y in list(ring.coords)[:-1]]
            glyph.moveTo(coords[0])
            for pt in coords[1:]:
                glyph.lineTo(pt)
            glyph.closePath()
    return glyph.glyph(), (round(xmax-xmin+2*pad),round(shape.bounds[0]-xmin+pad))


def specimen(font):
    buf = BytesIO()
    font.flavor = None
    font.save(buf)
    image = Image.new('RGB', (1250,1160), '#10112b')
    draw = ImageDraw.Draw(image)
    mint = '#65e3c3'

    def text(x, y, size, line, color='#f2f4f7'):
        face = ImageFont.truetype(BytesIO(buf.getvalue()), size)
        draw.text((x,y), line, font=face, fill=color)

    text(58,34,91,'Fraser Notes',mint)
    text(602,58,50,'Home    Games    Blog    About')
    for y in (155,600,765):
        draw.line((62,y,1188,y),fill='#444773',width=2)
    for i in range(26):
        c = chr(65+i)
        text(64+161*(i%7),190+100*(i//7),78,c+c.lower())
    text(62,638,72,'0123456789    . , : ; ! ?    “Hello”    +  /  &  –',mint)
    text(62,792,56,'THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG')
    text(62,884,64,'the quick brown fox jumps over the lazy dog')
    text(62,993,49,'FAR    Outer Wilds    To The Moon    Finding Paradise')
    text(62,1070,40,'View all games     Latest posts     Written by Fraser',mint)
    image.save(PUBLIC / 'fraser-notes.png')


if __name__ == '__main__':
    samples = {}
    for row in STROKES.strip().splitlines():
        key, baseline, path = row.split(' ',2)
        samples[key] = int(baseline), path
    font = TTFont(FONT, recalcTimestamp=False)
    for ch in ascii_letters + digits:
        base = font.getBestCmap()[ord(ch)]
        for name in font.getGlyphOrder():
            if name == base or name.startswith(base+'.'):
                # Both 'quick' and 'jumps' use the upright u from 'jumps'.
                key = ch if ch == 'u' else ch + name[len(base):]
                glyph, metrics = letter(key, *samples.get(key, samples[ch]))
                font['glyf'][name] = glyph
                font['hmtx'][name] = metrics
    font['OS/2'].sxHeight = 365
    font['OS/2'].sCapHeight = 730
    font['head'].fontRevision = 1.10
    output = BytesIO()
    font.save(output)
    FONT.write_bytes(output.getvalue())
    specimen(TTFont(FONT))
