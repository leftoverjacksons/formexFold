const test = require('node:test');
const assert = require('node:assert/strict');
const {wrapGeometry, physicalSVG} = require('../geometry.js');
const example = {width:34.5, height:40, depth:4, gap:.5, sheet:.25, tab:6, slot:3, side:'right'};

test('example pitches, blank, end caps and SVG with 1 mm margins', () => {
  const g = wrapGeometry(example);
  assert.deepEqual([g.w,g.h,g.d,g.length,g.breadth], [35.75,41.25,5.25,88,63.75]);
  assert.equal(g.folds.length,8);
  assert.match(physicalSVG(g), /width="90mm" height="65.75mm" viewBox="-1 -12.25 90 65.75"/);
  assert.match(g.outline,/^M.*Z$/);
  assert.equal(g.outline.split('M').length,2);
});

test('slot is centered in the correct side and can be omitted', () => {
  for (const side of ['left','right']) {
    const g = wrapGeometry({...example, side});
    assert.equal(g.notch, (side==='left'?g.tab:g.right)+g.d/2);
    assert.ok(g.outline.includes('L'+(g.notch+1.5)+' 39.75 A1.5 1.5 0 0 0 '+(g.notch-1.5)+' 39.75'));
  }
  assert.doesNotMatch(wrapGeometry({...example,slot:0}).outline,/[Aa]/);
});

test('two-sided clearance and thickness change all fold spacings', () => {
  const g = wrapGeometry({...example,gap:1,sheet:.5});
  assert.deepEqual([g.w,g.h,g.d,g.length,g.breadth],[37,42.5,6.5,93,67.5]);
});

test('invalid openings and intersecting end tabs are rejected', () => {
  assert.throws(()=>wrapGeometry({...example,slot:5.25}), /opening/);
  assert.throws(()=>wrapGeometry({...example,tab:21}), /overlap/);
});
