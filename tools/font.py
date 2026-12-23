"""Inter's ASCII, spaced like macOS's Keyboard font, which the game asks for and only a Mac has."""
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
f = TTFont(sys.argv[1]); o = subset.Options(); o.layout_features = []; o.hinting = False
s = subset.Subsetter(o); s.populate(unicodes=range(32, 127)); s.subset(f)
em = f['head'].unitsPerEm; cmap = f.getBestCmap(); done = set()
for code, g in cmap.items():
    if g in done: continue
    done.add(g); extra = round(em * (0.088 if chr(code).isdigit() else 0.036)); adv, lsb = f['hmtx'][g]
    glyph = f['glyf'][g]
    if glyph.isComposite():
        for c in glyph.components: c.x += extra // 2
    elif glyph.numberOfContours: glyph.coordinates.translate((extra // 2, 0))
    glyph.recalcBounds(f['glyf']); f['hmtx'][g] = (adv + extra, lsb + extra // 2)
for n in f['name'].names:
    if n.nameID in (1, 3, 4, 6, 16): n.string = 'AsteroidsKeyboard' if n.nameID == 6 else 'Asteroids Keyboard'
f.save(sys.argv[2])
