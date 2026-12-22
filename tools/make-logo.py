"""Writes the logo files from the generated symbol (Magnific, Recraft v4 Pro Vector) and the app's own font.

usage: python make-logo.py <symbol.svg> <Playfair Display font file> <Lato Regular font file> <out_dir>      (needs: pip install fonttools brotli)

Keeps only the two towers of the symbol, trims it to their shape, and sets the name as outlines (Playfair Display, with "Property" in Lato),
so the files need no font. Prints the two tower paths for components/ui/Icon.tsx.
"""
import re, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

src, display, small, out = sys.argv[1:5]
INK, GOLD = "#231b16", "#b88d5e"          # espresso and caramel, as in the app
LIGHT, LIGHT_GOLD, CREAM = "#fbf5f0", "#d6ae82", "#f8efe9"
paths = {m[1]: m[2] for m in re.finditer(r'<path[^>]*fill="(rgb\([^)]*\))"[^>]*d="([^"]*)"', open(src, encoding="utf8").read())}
teal, gold = paths["rgb(12,47,72)"], paths["rgb(193,151,76)"]
X0, Y0, W, H = 560, 418, 928, 1180          # the towers span x 585-1463, y 443-1572 in the 2048 square
mark = f'<path fill="{{ink}}" d="{teal}"/><path fill="{{gold}}" d="{gold}"/>'

from fontTools.varLib import instancer
def weight(fontfile, w):
    f = TTFont(fontfile)
    return instancer.instantiateVariableFont(f, {"wght": w}) if "fvar" in f else f
def words(fontfile, text, size, x, y, track=0.0, w=400):
    font = weight(fontfile, w); glyphs, cmap, em = font.getGlyphSet(), font.getBestCmap(), font["head"].unitsPerEm
    pen, k = SVGPathPen(glyphs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip(".")), size / em
    for ch in text:
        g = glyphs[cmap[ord(ch)]]; g.draw(TransformPen(pen, (k, 0, 0, -k, x, y))); x += g.width * k + track * size
    return pen.getCommands(), x

# name beside the symbol: symbol is scaled to 1180 units high; "Synovative" in the serif, "Property" smaller below
name, x1 = words(display, "Synovative", 560, W + 120 + X0, Y0 + 660, -0.01, 600)
rest, x2 = words(small, "Property", 300, W + 132 + X0, Y0 + 1090, 0.06, 400)
LW = max(x1, x2) - X0 + 40
for kind, ink, gold_ in (("", INK, GOLD), ("-white", LIGHT, LIGHT_GOLD)):
    m = mark.format(ink=ink, gold=gold_)
    open(f"{out}/mark{kind}.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{X0} {Y0} {W} {H}"><title>Synovative Property</title>{m}</svg>')
    open(f"{out}/logo{kind}.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{X0} {Y0} {LW:.0f} {H}"><title>Synovative Property</title>{m}<path fill="{ink}" d="{name}"/><path fill="{ink}" fill-opacity=".72" d="{rest}"/></svg>')
# app icon: the symbol on a cream rounded square
s = 512 * 0.68 / H
open(f"{out}/icon.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="{CREAM}"/><g transform="translate({256 - (X0 + W / 2) * s:.2f} {256 - (Y0 + H / 2) * s:.2f}) scale({s:.5f})">{mark.format(ink=INK, gold=GOLD)}</g></svg>')
print("TEAL", teal); print("GOLD", gold); print("VIEWBOX", X0, Y0, W, H)
