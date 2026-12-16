const test = require('node:test');
const assert = require('node:assert/strict');
const {wrapGeometry} = require('../geometry.js');
const {physicalDXF} = require('../dxf.js');
const base = {width:34.5,height:40,depth:4,sheet:.25,gap:.5,tab:6,side:'right',slot:3};

function readEntities(g) {
  const file = physicalDXF(g);
  assert.match(file,/\$INSUNITS\r\n70\r\n4\r\n/);
  assert.ok(file.endsWith('0\r\nEOF\r\n'));
  const lines=file.split('2\r\nENTITIES\r\n')[1].split('0\r\nENDSEC')[0].trim().split('\r\n');
  const entities=[];
  for(let i=0;i<lines.length;i+=2) {
    if(lines[i]==='0') entities.push({});
    const e=entities.at(-1);
    (e[lines[i]]??=[]).push(lines[i+1]);
  }
  return entities;
}

for(const changes of [{},{slim:false},{side:'left',width:45.67,depth:6.85,slot:2.75},{slot:0,height:210}]) {
  const g=wrapGeometry({...base,...changes});
  test(`DXF ${g.slim?"slim":"original"} cut contour and creases for ${g.side} slot ${g.slot} mm`,()=>{
    const [cut,...folds]=readEntities(g);
    assert.equal(cut[0][0],'LWPOLYLINE');
    assert.equal(cut[8][0],'CUT');
    assert.equal(cut[70][0],'1');
    assert.equal(+cut[90][0],cut[10].length);
    assert.deepEqual(cut[42]??[],g.slot?['1']:[]);
    const xs=cut[10].map(Number), ys=cut[20].map(Number);
    assert.deepEqual([Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],
      [0,0,+g.length.toFixed(6),+g.breadth.toFixed(6)]);
    assert.equal(folds.length,g.folds.length);
    folds.forEach((e,i)=>{
      assert.equal(e[0][0],'LINE');
      assert.equal(e[8][0],'FOLD');
      const [x,y,u,v]=g.folds[i];
      assert.deepEqual([10,20,11,21].map(k=>+e[k][0]),
        [x,g.h+g.cap-y,u,g.h+g.cap-v].map(n=>+n.toFixed(6)));
    });
  });
}
