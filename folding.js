'use strict';

// All hinge angles go from flat to a right angle. Children rotate in the
// coordinate frame of their parent panel so shared edges stay attached.
function ease(t, start, end) {
  const u = Math.max(0, Math.min(1, (t-start)/(end-start)));
  return u*u*(3-2*u);
}

function foldPanels(g, t) {
  const {w,h,d,slot,tab,bevel,inset,miter,slim} = g;
  const X=w/2, Y=h/2, Z=d/2;
  const turn = (from,to) => Math.PI/2 * ease(t,from,to);
  const sides = turn(.045,.285);
  const back = sides + turn(.295,.52);
  const seam = sides + turn(.525,.635);
  const inner = turn(.64,.755);
  const cap = turn(slim ? .64 : .76,.89);
  const lip = cap + turn(.895,1);
  const panels = [];
  const add = (name,points,normal,layer=0) => panels.push({name,points,normal,layer});
  const strip = (point,length,start,end,trim=0,otherTrim=trim) => [
    point(0,start),point(length,start+trim),point(length,end-otherTrim),point(0,end)
  ];
  const normal = (a,sign=1) => [sign*Math.sin(a),0,Math.cos(a)];
  const side = sign => (u,y) => [sign*(X+u*Math.cos(sides)),y,Z-u*Math.sin(sides)];
  const wing = (sign,a) => (u,y) => {
    const [x,,z] = side(sign)(d,y);
    return [x+sign*u*Math.cos(a),y,z-u*Math.sin(a)];
  };
  const rear=wing(1,back);
  add('front',strip((u,y)=>[u-X,y,Z],w,-Y,Y),[0,0,1]);
  for (const sign of [-1,1]) {
    const point = side(sign);
    const points = strip(point,d,-Y,Y);
    const name = sign<0?'left':'right';
    if (slot && g.side===name) {
      const r=slot/2;
      const curve=Array.from({length:17},(_,i)=>{
        const a=i*Math.PI/16;
        return point(Z+r*Math.cos(a),Y-r-r*Math.sin(a));
      });
      points.splice(3,0,point(Z+r,Y),...curve,point(Z-r,Y));
    }
    add(name,points,normal(sides,sign));
  }
  add('back',strip(rear,w,-Y,Y),normal(back));
  add('seam',strip(wing(-1,seam),tab,-Y,Y,miter),normal(seam,-1),1);

  for (const sign of [-1,1]) {
    // The two tapered flaps travel with the back panel until it closes.
    const under = (u,x) => {
      const [bx,by,bz]=rear(x+X,sign*(Y+u*Math.cos(inner)));
      return [bx-u*Math.sin(inner)*Math.sin(back),by,bz-u*Math.sin(inner)*Math.cos(back)];
    };
    const end = (u,x) => [x,sign*(Y+u*Math.cos(cap)),Z-u*Math.sin(cap)];
    const tabPoint = (u,x) => {
      const [,y,z]=end(d,x);
      return [x,y+sign*u*Math.cos(lip),z-u*Math.sin(lip)];
    };
    const endNormal = a => [0,sign*Math.sin(a),Math.cos(a)];
    const edge=sign<0?'top':'bottom';
    if (!slim) add(edge+'Inner',strip(under,d,-X,X,inset),
      [Math.cos(inner)*Math.sin(back),sign*Math.sin(inner),Math.cos(inner)*Math.cos(back)]);
    add(edge+'Cap',strip(end,d,-X,X),endNormal(cap),1);
    add(edge+'Tab',strip(tabPoint,tab,-X,X,miter,bevel),endNormal(lip),2);
  }
  return panels;
}

const dot3 = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

// Split at a panel plane that cuts no other face. Sorting face centres alone
// would let long panels hide the short tabs as the camera passes a corner.
function paintOrder(panels,eye) {
  if (panels.length<2) return panels;
  for (const pivot of panels) {
    const n=pivot.normal, level=dot3(n,pivot.points[0]);
    const outside=[], inside=[], onPlane=[];
    let split=false;
    for (const panel of panels) {
      const distances=panel.points.map(p=>dot3(n,p)-level);
      const above=Math.max(...distances)>1e-7, below=Math.min(...distances)<-1e-7;
      if (above && below) {split=true; break;}
      (above?outside:below?inside:onPlane).push(panel);
    }
    if (split) continue;
    const facing=dot3(n,eye)>=0;
    onPlane.sort((a,b)=>(facing?1:-1)*(a.layer-b.layer));
    return [...paintOrder(facing?inside:outside,eye),...onPlane,
            ...paintOrder(facing?outside:inside,eye)];
  }
  // For nearly coincident planes at the ends of a turn.
  return panels.slice().sort((a,b)=>dot3(a.points[0],eye)-dot3(b.points[0],eye));
}

function foldingScene(g,t,width,height,zoom,yaw,pitch) {
  const panels=foldPanels(g,t);
  const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
  const eye=[sy*cp,-sp,cy*cp];
  const project=([x,y,z])=>[cy*x-sy*z,cp*y+sp*(sy*x+cy*z)];
  const points=panels.flatMap(p=>p.points.map(project));
  const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
  const left=Math.min(...xs), right=Math.max(...xs);
  const top=Math.min(...ys), bottom=Math.max(...ys);
  const small=width<540;
  const availableW=width-(small?54:108), availableH=height-(small?120:164);
  const start=Math.min(availableW/g.length,availableH/g.breadth);
  const finish=Math.min(availableW/Math.hypot(g.w,g.d),availableH/Math.hypot(g.w,g.h,g.d));
  const scale=zoom*Math.min(availableW/(right-left),availableH/(bottom-top),
    start+(finish-start)*ease(t,.22,1));
  const px=point=>{
    const [x,y]=project(point);
    return [(scale*(x-(left+right)/2)).toFixed(2),(scale*(y-(top+bottom)/2)).toFixed(2)];
  };
  const shapes=paintOrder(panels,eye).map(panel=>{
    const {normal,points,name,layer}=panel;
    const facing=dot3(normal,eye);
    if (Math.abs(facing)<.00001) return '';
    const light=normal[0]*(-.35*cy+.4*sy*sp)-normal[1]*.4*cp+normal[2]*(.35*sy+.4*cy*sp);
    const shade=74+16*Math.abs(facing)+light*14-(layer?10:0);
    const fill=`hsl(158 47% ${shade}%)`;
    return `<polygon data-panel="${name}" points="${points.map(px).join(' ')}" fill="${fill}"/>`;
  });
  return `<g transform="translate(${width/2} ${height/2})" stroke="#205849" stroke-width="${small?1.1:1.5}" stroke-linejoin="round">${shapes.join('')}</g>`;
}

if (typeof module !== 'undefined') module.exports={foldPanels,paintOrder,foldingScene};
