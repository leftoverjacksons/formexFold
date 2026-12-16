'use strict';

// ASCII DXF 2000. One closed polyline for the tool path and one complete
// line per crease. Dashes are a display property, never gaps in the geometry.
function physicalDXF(g) {
  const tags = [];
  const write = (...pairs) => tags.push(...pairs);
  const section = name => write(0,'SECTION',2,name);
  const end = () => write(0,'ENDSEC');
  const number = value => Number(value.toFixed(6));
  // Move the lower-left corner of the blank bounds to the CAD origin.
  const yUp = y => number(g.h+g.cap-y);
  let nextHandle = 1;
  const handle = () => (nextHandle++).toString(16).toUpperCase();
  const model = handle(), paper = handle();

  section('HEADER');
  write(9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,4,9,'$MEASUREMENT',70,1,
        9,'$EXTMIN',10,0,20,0,30,0,9,'$EXTMAX',10,number(g.length),20,number(g.breadth),30,0,
        9,'$HANDSEED',5,'100');
  end();

  section('TABLES');
  function table(name, records) {
    const owner = handle();
    write(0,'TABLE',2,name,5,owner,330,'0',100,'AcDbSymbolTable',70,records.length);
    for (const [id,type,...fields] of records) {
      write(0,name,5,id,330,owner,100,'AcDbSymbolTableRecord',100,type,...fields);
    }
    write(0,'ENDTAB');
  }
  const lineType = (name,pattern=[]) => [
    handle(),'AcDbLinetypeTableRecord',2,name,70,0,3,name,72,65,73,pattern.length,
    40,pattern.reduce((sum,n)=>sum+Math.abs(n),0),...pattern.flatMap(n=>[49,n,74,0])
  ];
  table('LTYPE',[lineType('ByBlock'),lineType('ByLayer'),lineType('CONTINUOUS'),lineType('DASHED',[1.6,-1])]);
  const layer = (name,color,type) => [handle(),'AcDbLayerTableRecord',2,name,70,0,62,color,6,type];
  table('LAYER',[layer('0',7,'CONTINUOUS'),layer('CUT',1,'CONTINUOUS'),layer('FOLD',5,'DASHED')]);
  const spaces = [[model,'*Model_Space'],[paper,'*Paper_Space']];
  table('BLOCK_RECORD',spaces.map(([id,name])=>[id,'AcDbBlockTableRecord',2,name]));
  end();

  function entity(kind,owner,layerName,subclass) {
    write(0,kind,5,handle(),330,owner,100,'AcDbEntity',8,layerName,100,subclass);
  }
  section('BLOCKS');
  for (const [id,name] of spaces) {
    entity('BLOCK',id,'0','AcDbBlockBegin');
    write(2,name,70,0,10,0,20,0,30,0,3,name,1,'');
    entity('ENDBLK',id,'0','AcDbBlockEnd');
  }
  end();

  section('ENTITIES');
  entity('LWPOLYLINE',model,'CUT','AcDbPolyline');
  write(90,g.perimeter.length,70,1);
  for (const [x,y,radius] of g.perimeter) {
    write(10,number(x),20,yUp(y));
    // The slot runs right to left. A +1 bulge sweeps 180° into the sheet.
    if (radius) write(42,1);
  }
  for (const [x1,y1,x2,y2] of g.folds) {
    entity('LINE',model,'FOLD','AcDbLine');
    write(10,number(x1),20,yUp(y1),30,0,11,number(x2),21,yUp(y2),31,0);
  }
  end();
  write(0,'EOF');
  return tags.join('\r\n')+'\r\n';
}

if (typeof module !== 'undefined') module.exports = {physicalDXF};
