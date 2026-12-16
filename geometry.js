// All geometry is in millimetres. The origin is level with the top of the body.
function wrapGeometry({ width, height, depth, gap, sheet, tab, slot, side }) {
  const allowance = 2 * gap + sheet;
  const w = width + allowance, h = height + allowance, d = depth + allowance;
  if (2 * tab >= h || tab >= w)
    throw new Error("Reduce the tab overlap. The end tabs must fit on the back without meeting.");
  if (slot >= Math.min(d, h / 2))
    throw new Error("Reduce the opening width. It must fit inside the side panel and be less than half the wrap height.");

  // The seam tab lies on the back, with two short inner end flaps under the caps.
  const front = tab + d, right = front + w, back = right + d, length = back + w;
  const cap = d + tab, breadth = h + 2 * cap;
  const bevel = Math.min(tab * .28, w * .1, 2);
  const inset = Math.min(d * .25, w * .08, 1.5);
  const seam = `M${tab} ${h} L0 ${h-bevel} V${bevel} L${tab} 0`;
  const top = `l${bevel} ${-tab} H${right-bevel} L${right} ${-d}`;
  const bottom = `l${-bevel} ${tab} H${front+bevel} L${front} ${h+d}`;
  const overlaps = [seam, `M${front} ${-d} ${top}`, `M${right} ${h+d} ${bottom}`].map(path => path + 'Z').join(' ');
  const notch = (side === 'left' ? tab : right) + d/2;
  const r = slot / 2;
  const opening = slot ? `H${notch+r} v${-r} a${r} ${r} 0 0 0 ${-slot} 0 v${r}` : '';
  const outline = [
    seam, `H${front} V${-d}`, top, `V0 H${back}`,
    `l${inset} ${-d} H${length-inset} L${length} 0 V${h}`,
    `l${-inset} ${d} H${back+inset} L${back} ${h}`,
    side === 'right' ? opening : '', `H${right} v${d}`, bottom,
    `V${h}`, side === 'left' ? opening : '', 'Z'
  ].join(' ');
  const folds = [
    ...[tab, front, right, back].map(x => [x, 0, x, h]),
    ...[-d, 0, h, h+d].map(y => [front, y, right, y]),
    ...[0,h].map(y => [back, y, length, y])
  ];
  return { w,h,d,tab,front,right,back,length,cap,breadth,bevel,inset,notch,slot,side,outline,overlaps,folds };
}

const mm = n => String(Number(n.toFixed(2)));

function strokes(g, scale) {
  const print = !scale;
  const width = print ? 0.23 : 1.85/scale;
  const foldWidth = print ? 0.18 : 1.55/scale;
  const dash = print ? '1.6 1' : `${6/scale} ${4/scale}`;
  const lines = g.folds.map(([x,y,a,b]) => `M${x} ${y} L${a} ${b}`).join(' ');
  return `<path d="${lines}" fill="none" stroke="${print?'#3e5854':'#008961'}" stroke-dasharray="${dash}" stroke-width="${foldWidth}"/>
    <path d="${g.outline}" fill="none" stroke="${print?'#13191a':'#173f38'}" stroke-linejoin="round" stroke-width="${width}"/>`;
}

// No view controls, fills, labels, or scale transforms in the physical artwork.
function physicalSVG(g) {
  const width = mm(g.length + 2), height = mm(g.breadth + 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="-1 ${-g.cap-1} ${width} ${height}">
    <title>Cut solid, fold dashed · ${mm(g.length)} × ${mm(g.breadth)} mm blank</title>
    ${strokes(g)}
  </svg>`;
}

if (typeof module !== 'undefined') module.exports = {wrapGeometry, physicalSVG};
