// All geometry is in millimetres. The origin is level with the top of the body.
function wrapGeometry({ width, height, depth, gap, sheet, tab, slot, side, slim = true }) {
  const allowance = 2 * gap + sheet;
  const w = width + allowance, h = height + allowance, d = depth + allowance;
  if (2 * tab >= h || tab >= w)
    throw new Error("Reduce the tab overlap. The end tabs must fit on the back without meeting.");
  if (slot >= Math.min(d, h / 2))
    throw new Error("Reduce the opening width. It must fit inside the side panel and be less than half the wrap height.");

  // All tabs land on the back. In slim mode their shared edges meet at 45 degrees.
  const front = tab + d, right = front + w, back = right + d, length = back + w;
  const cap = d + tab, breadth = h + 2 * cap;
  const bevel = Math.min(tab * .28, w * .1, 2, slim ? (w-tab)/2 : Infinity);
  const miter = slim ? tab : bevel;
  const inset = Math.min(d * .25, w * .08, 1.5);
  // Perimeter vertices are shared by the drawing, SVG and DXF. The optional
  // third coordinate starts the semicircle across the wire slot.
  const seam = [[tab,h],[0,h-miter],[0,miter],[tab,0]];
  const top = [[front,-d],[front+miter,-cap],[right-bevel,-cap],[right,-d]];
  const bottom = [[right,h+d],[right-bevel,h+cap],[front+miter,h+cap],[front,h+d]];
  const notch = (side === 'left' ? tab : right) + d/2;
  const r = slot / 2;
  const opening = slot ? [[notch+r,h],[notch+r,h-r,r],[notch-r,h-r],[notch-r,h]] : [];
  const rear = slim ? [[length,0],[length,h]] : [
    [back,0],[back+inset,-d],[length-inset,-d],[length,0],[length,h],
    [length-inset,h+d],[back+inset,h+d],[back,h]
  ];
  const perimeter = [
    ...seam,[front,0],...top,[right,0],...rear,
    ...(side==='right' ? opening : []),[right,h],...bottom,[front,h],
    ...(side==='left' ? opening : [])
  ];
  const outline = closedPath(perimeter);
  const overlaps = [seam,top,bottom].map(closedPath).join(' ');
  const folds = [
    ...[tab, front, right, back].map(x => [x, 0, x, h]),
    ...[-d, 0, h, h+d].map(y => [front, y, right, y]),
  ];
  if (!slim) folds.push([back,0,length,0],[back,h,length,h]);
  return { w,h,d,tab,slim,miter,front,right,back,length,cap,breadth,bevel,inset,notch,slot,side,perimeter,outline,overlaps,folds };
}

function closedPath(points) {
  return points.map(([x,y],i)=>{
    const radius = points[i-1]?.[2];
    if (radius) return `a${radius} ${radius} 0 0 0 ${-2*radius} 0`;
    return `${i?'L':'M'}${x} ${y}`;
  }).join(' ') + 'Z';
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
