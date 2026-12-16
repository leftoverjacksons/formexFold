const test = require('node:test');
const assert = require('node:assert/strict');
const {wrapGeometry} = require('../geometry.js');
const {foldPanels, paintOrder, foldingScene} = require('../folding.js');

const sample = {slim:false,width:34.5,height:40,depth:4,gap:.5,sheet:.25,tab:6,slot:3,side:'right'};
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-7,`${a} differs from ${b}`);
const distance = ([x,y,z],[a,b,c]) => Math.hypot(x-a,y-b,z-c);

for (const values of [sample, {...sample,slim:true}, {...sample,slim:true,tab:9.5,width:10,height:19,side:"left"}, {...sample,side:'left',width:53,height:62,depth:9,tab:8},
                      {...sample,slot:0,depth:1.8}]) {
  const g=wrapGeometry(values);
  test(`${g.slim?"single-layer":"original"} flat dimensions and rigid folds for ${g.w} × ${g.h} × ${g.d}`,()=>{
    const flat=foldPanels(g,0);
    const all=flat.flatMap(p=>p.points);
    for (const [axis,size] of [g.length,g.breadth,0].entries()) {
      const coords=all.map(p=>p[axis]);
      near(Math.max(...coords)-Math.min(...coords),size);
    }
    for(let i=0;i<=100;i++) {
      const panels=foldPanels(g,i/100);
      const byName=Object.fromEntries(panels.map(p=>[p.name,p.points]));
      for(const [j,{points}] of panels.entries()) {
        const original=flat[j].points;
        for(const [k,point] of points.entries()) {
          near(distance(point,points[0]),distance(original[k],original[0]));
          near(distance(point,points[1]),distance(original[k],original[1]));
        }
      }
      // Connected panels must share the entire hinge at every intermediate angle.
      for (const [parent,child] of [['front','left'],['front','right'],['right','back'],
        ['left','seam'],['front','topCap'],['front','bottomCap'],['back','topInner'],
        ['back','bottomInner'],['topCap','topTab'],['bottomCap','bottomTab']]) {
        if(g.slim && child.endsWith('Inner')) continue;
        for(const p of [byName[child][0],byName[child].at(-1)]) {
          assert.ok(byName[parent].some(v=>distance(p,v)<1e-7));
        }
      }
      assert.doesNotMatch(foldingScene(g,i/100,350,350,1,i*.1,.3),/NaN|Infinity/);
    }
    const closed=foldPanels(g,1);
    for(const panel of closed) {
      for(const [x,y,z] of panel.points) {
        assert.ok(Math.abs(x)<=g.w/2+1e-7 && Math.abs(y)<=g.h/2+1e-7 && Math.abs(z)<=g.d/2+1e-7);
        if(['seam','topTab','bottomTab','back'].includes(panel.name)) near(z,-g.d/2);
      }
    }
    if(g.slim) {
      assert.equal(closed.length,9);
      assert.ok(!closed.some(p=>p.name.endsWith('Inner')));
      const faces=Object.fromEntries(closed.map(p=>[p.name,p.points]));
      // Each miter must share both endpoints, with the two tab interiors
      // occupying opposite sides of that diagonal.
      for (const [name,i] of [['topTab',0],['bottomTab',3]]) {
        const [corner,tip,far] = faces[name];
        near(distance(corner,faces.seam[i]),0);
        near(distance(tip,faces.seam[i===0?1:2]),0);
        const side=([x,y])=>(tip[0]-corner[0])*(y-corner[1])-(tip[1]-corner[1])*(x-corner[0]);
        assert.ok(side(far)*side(faces.seam[3-i])<0);
      }
    }
    const order=paintOrder(closed,[0,0,-1]).map(p=>p.name);
    assert.ok(order.indexOf('back')<order.indexOf('seam'));
    assert.ok(order.indexOf('seam')<order.indexOf('topTab'));
  });
}
