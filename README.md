# Formex Fold

A browser-based, single-sheet pouch-cell wrap designer. Edit dimensions in millimetres, inspect the flat pattern or rotate the folded exterior, then print or export a physical-size SVG. All calculations run locally.

## Make a fit sample

1. Measure the complete pack, including seals, insulation and the protection board. Check the cell supplier's maximum envelope, swelling and tolerance requirements.
2. Set the sheet thickness, clearance on **each** face, tab length and wire exit. The example dimensions are 34.5 × 40 × 4 mm. Sheet gauge (0.25 mm), clearance (0.5 mm), overlap (6 mm) and opening (3 mm) are illustrative.
3. Print on A4 or US Letter in portrait at **actual size / 100%**, with browser headers and footers off. Disable resizing. Check the 50 mm line and both sides of the 20 mm square with a ruler. Screen zoom does not control physical size.
4. First cut a paper mock-up on a mat. Use the solid outline for cuts and the dashed lines for folds. Wrap an inert dummy, keeping the printed side outside. Fold the seam onto the back. Fold the short back flaps in, cover them with the front flaps and fold the end tabs onto the back.
5. Verify the fit, wire routing, strain relief and stack of tabs. Transfer to sheet stock with removable tape in the waste area. Follow the sheet supplier's instructions for cutting and forming. Keep tools, adhesives and cutting operations away from live cells.

## Model limits

Each nominal panel spacing is the corresponding pack dimension plus twice the clearance plus one sheet thickness. Blank width is twice the sum of the width and depth spacings plus one tab. Blank height is the height spacing plus two end caps, each one depth spacing plus one tab. The example blank is **88 × 63.75 mm**. The SVG includes a 1 mm margin on each edge. Verify the cut path dimensions after import. Separate fold paths from cuts if using a cutter.

The model does not calculate actual bend radii, creasing deformation, seam buildup, wire protection or swelling. Test coupons and adjust the pattern for your material and process. Select **Folded** to animate the folding sequence. Pause, drag the model to rotate it, or use the slider to inspect a particular fold. Replay restores the guided camera. With reduced motion enabled the view opens fully folded and you can start playback manually. The animation assumes ideal hinges and does not simulate layer thickness or test for collisions. For oversized patterns, use the SVG with a larger page at original scale.

**This is a fit prototype.** A sheet's flammability rating alone cannot establish enclosure compliance or containment of battery thermal runaway. Have a qualified compliance engineer or test lab evaluate the applicable product standard, cell, exact sheet grade and thickness, thermal design, seams, openings, retention and assembly.

## Run

Open `index.html` locally or serve this directory with any static file server. The [live designer](https://leftoverjacksons.github.io/formexFold/) deploys from the root of `gh-pages`. After testing changes on `main`, publish that revision with `git push origin main:gh-pages`. No build step or runtime dependencies. Run geometry checks with `node --test`.

Inter is bundled under the [SIL Open Font License](fonts/OFL.txt).
