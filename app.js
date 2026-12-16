'use strict';
const el = id => document.getElementById(id);
const icons = {
  pause:'M8 5v14M16 5v14', play:'M6 4l13 8-13 8z',
  book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  printer:'M6 8V3h12v5M6 17H2V9q0-1 1-1h18q1 0 1 1v8h-4M6 14h12v7H6zM18 11h.1',
  battery:'M4 6h13q2 0 2 2v8q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM22 10v4M6 10v4m4-4v4',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  layers:'m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
  wire:'M4 2v4m4-4v4M2 6h8v2a4 4 0 0 1-8 0zM6 12v3a6 6 0 0 0 12 0V9m-3-1h6V5h-6zm1-3V2m4 3V2',
  flat:'M4 7h16v10H4zM9 7V3h6v4m0 10v4H9v-4M9 7v10M15 7v10',
  cube:'M12 2 2.8 7v10L12 22l9.2-5V7zM3 7l9 5 9-5m-9 5v10',
  ruler:'m2 16 14-14 6 6L8 22zM6 12l2 2m1-5 3 3m0-6 2 2',
  plus:'M5 12h14m-7-7v14', minus:'M5 12h14',
  fit:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  close:'M5 5l14 14M5 19 19 5',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.2'
};
document.querySelectorAll('[data-icon],.hint').forEach(node => {
  node.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[node.dataset.icon || 'info']}"/></svg>`;
});
const form = el('parameters'), viewport = el('viewport'), drawing = el('drawing');
let model, folded = false, dimensions = true, zoom = 1, offsetX = 0, offsetY = 0;
let yaw, pitch, drag;

function flatDrawing(g, width, height) {
  const mobile = width < 540;
  const fs = mobile ? 10 : 12.5;
  const pad = dimensions ? (mobile ? 42 : 68) : 24;
  const top = mobile ? 54 : 74;
  const s = zoom * Math.min((width-2*pad)/g.length,(height-2*top-pad*1.55)/g.breadth);
  const originX = (width-g.length*s)/2+offsetX;
  const originY = (height-g.h*s)/2+offsetY;
  const hatch = (mobile ? 5 : 7)/s;
  const {w,h,d,tab,front,right,back,length,cap} = g;
  let svg = `<g transform="translate(${originX} ${originY})">
    <g transform="scale(${s})">
      <defs><pattern id="lines" width="${hatch}" height="${hatch}" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <rect width="100%" height="100%" fill="#c6eddf"/><path d="M0 0V${hatch}" stroke="#68b89d" stroke-width="${2/s}"/>
      </pattern></defs>
      <path d="${g.outline}" fill="#e1f5ec"/>
      <path d="M${tab} 0h${d}v${h}h${-d}ZM${right} 0h${d}v${h}h${-d}Z" fill="#6dcba4" opacity=".15" clip-path="url(#sheetShape)"/>
      <clipPath id="sheetShape"><path d="${g.outline}"/></clipPath>
      <path d="${g.overlaps}" fill="url(#lines)"/>
      ${strokes(g,s)}
    </g>`;
  if (w*s>68 && h*s>26) {
    svg += [front,back].map((x,i) => `<text x="${(x+w/2)*s}" y="${h*s/2}" fill="#518273" font-size="${fs}" font-weight="600" letter-spacing="2" text-anchor="middle" dominant-baseline="central">${i?'BACK':'FRONT'}</text>`).join('');
  }
  if (dimensions) {
    // Draw dimensions in screen pixels so zoom never shrinks the lettering.
    function measure(x,y,span,angle,extension=0,start=0) {
      const len = span*s, label = mm(span), space = label.length*fs*.64+12;
      if (len < space+10 && angle === 0 && span === d) return '';
      const ext = extension*s, gap = mobile?21:31;
      return `<g transform="translate(${x*s} ${y*s}) rotate(${angle})" fill="#465954">
        <path d="M0 ${start*s-5}V${-gap-6}M${len} ${ext-5}V${-gap-6}M0 ${-gap}H${len}" fill="none" stroke="#879994" stroke-width="1"/>
        <g transform="translate(0 ${-gap})"><path d="M0 0l6-2.5v5z M${len} 0l-6-2.5v5z"/>
        <rect x="${(len-space)/2}" y="-9" width="${space}" height="18" fill="#fbfcfb"/>
        <text x="${len/2}" y="0" text-anchor="middle" dominant-baseline="central" font-size="${fs}" font-weight="550" transform="rotate(${angle===180||angle===90?180:0} ${len/2} 0)">${label}</text></g>
      </g>`;
    }
    if(w*s>68) svg+=measure(front,-cap,w,0,0);
    if(h*s>62) svg+=measure(0,h,h,-90,0);
    if (d*s > 54) svg+=measure(right,-cap,d,0,cap);
    if(length*s>68) svg+=measure(length,h+cap,length,180,cap,cap);
    if(g.breadth*s>62) svg+=measure(length,-cap,g.breadth,90,w+d,w+d);
  }
  return svg+'</g>';
}

const progress = el('progress'), playback = el('playback');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const duration = 5600;
let position = 1, frame = null, manualCamera = false;

function foldingCamera() {
  // Keep a hand-rotated view while scrubbing or resuming playback.
  if (manualCamera) return;
  const rear = -Math.PI + (model?.side==='left' ? .62 : -.62);
  yaw = -2.58*ease(position,0,.40) + (rear+2.58)*ease(position,.58,1);
  pitch = .46*ease(position,0,.25) + .22*ease(position,.54,.76) - .32*ease(position,.78,1);
}

function playbackControls() {
  const playing = frame!==null;
  const icon = playing?'pause':position===1?'reset':'play';
  for (const i of playback.querySelectorAll('i')) i.hidden=i.dataset.icon!==icon;
  const label=playing?'Pause':position===1?'Replay':'Play';
  const span=playback.querySelector('span');
  if (span.textContent!==label) span.textContent=label;
  progress.value=Math.round(position*1000);
  const step = position<.29?'Fold the sides':position<.525?'Close the back':
    position<.64?'Overlap the seam':(!model?.slim && position<.76)?'Fold inner flaps':
    position<.895?'Cover the ends':position<1?'Fold end tabs':'Drag to rotate';
  if (el('step').textContent!==step) el('step').textContent=step;
  progress.setAttribute('aria-valuetext',position===1?'Fully folded':step+', '+Math.round(position*100)+'%');
}

function pauseFold() {
  if (frame!==null) cancelAnimationFrame(frame);
  frame=null;
  playbackControls();
}

function playFold() {
  if (!folded || !model || frame!==null) return;
  if (position===1) {
    position=0;
    manualCamera=false;
    zoom=1;
    foldingCamera();
    draw();
  }
  const start = performance.now()-position*duration;
  function tick(now) {
    position=Math.max(0,Math.min(1,(now-start)/duration));
    frame=position<1 ? requestAnimationFrame(tick) : null;
    foldingCamera();
    drawing.innerHTML=foldedDrawing(model,viewport.clientWidth,viewport.clientHeight);
  }
  tick(performance.now());
}

function foldedDrawing(g,width,height) {
  playbackControls();
  return foldingScene(g,position,width,height,zoom,yaw,pitch);
}

playback.onclick=()=>frame===null?playFold():pauseFold();
progress.oninput=()=>{
  const next=progress.valueAsNumber/1000;
  pauseFold();
  position=next;
  foldingCamera();
  draw();
};
reducedMotion.onchange=()=>{ if (reducedMotion.matches && folded) resetView(); };

function draw() {
  const width = viewport.clientWidth, height = viewport.clientHeight;
  if (!width || !height || !model) {drawing.innerHTML='';el('spacing').hidden=true;return;}
  drawing.setAttribute('viewBox',`0 0 ${width} ${height}`);
  drawing.setAttribute('aria-label',folded?'Folded wrap, drag to rotate':'Flat wrap, solid cut lines and dashed fold lines');
  drawing.innerHTML = (folded ? foldedDrawing : flatDrawing)(model,width,height);
  document.querySelector('.key').hidden=folded;
  el('spacing').hidden=!folded;
  el('spacing').textContent='Fold spacing  '+[model.w,model.h,model.d].map(mm).join(' × ')+' mm';
  el('viewNote').textContent=folded?'Drag to rotate':zoom>1?'Drag to pan':'All dimensions in mm';
  viewport.classList.toggle('move',folded||zoom>1);
  el('percent').textContent=Math.round(zoom*100)+'%';
  el('out').disabled=zoom<=.5;
  el('in').disabled=zoom>=4;
}

function printLayout(g, values) {
  const rotate = g.breadth>178 && g.breadth<=180 && g.length<=178;
  if(!rotate && (g.length>180||g.breadth>178)) {
    el('paper').textContent='Template too large for this sheet. Export SVG or DXF and use larger paper at 100% scale.';
    return false;
  }
  const art = rotate ? `<svg width="${mm(g.breadth+2)}mm" height="${mm(g.length+2)}mm" viewBox="-1 -1 ${mm(g.breadth+2)} ${mm(g.length+2)}"><g transform="translate(${g.h+g.cap} 0) rotate(90)">${strokes(g)}</g></svg>` : physicalSVG(g);
  el('paper').innerHTML=`
    <h2>Formex Fold &nbsp; / &nbsp; Battery wrap</h2>
    <p>Cell ${values.width} × ${values.height} × ${values.depth} mm &nbsp; · &nbsp; Sheet ${values.sheet} mm &nbsp; · &nbsp; Clearance ${values.gap} mm per side &nbsp; · &nbsp; Tabs ${g.tab} mm</p>
    <p>${g.slim?"Single-layer edges":"Original"} · Blank ${mm(g.length)} × ${mm(g.breadth)} mm · Wire exit ${g.slot ? g.side+' '+g.slot+' mm':'off'} &nbsp; · &nbsp; <b>Cut solid lines. Fold dashed lines.</b></p>
    ${art}
    <div class="calibration">
      <svg width="82mm" height="22mm" viewBox="0 0 82 22" fill="none" stroke="black" stroke-width=".2">
        <path d="M1 8v6m50-6v6M1 11H51"/><rect x="61" y="1" width="20" height="20"/>
        <g font-size="3.5" fill="black" stroke="none" text-anchor="middle"><text x="26" y="8">50 mm</text><text x="71" y="12">20 mm</text></g>
      </svg>
      <p>Print at actual size (100%). Disable fit to page. Verify both marks with a ruler.</p>
    </div>
    <p>Fit prototype only. Use an inert dummy. Never cut against a cell. Fire performance and compliance require separate evaluation.</p>`;
  return true;
}

function update() {
  el('opening').disabled=!el('exit').checked;
  const values={side:form.elements.side.value,slim:el('slim').checked};
  el('closingStep').textContent=values.slim
    ? 'Fold the front flaps over the ends. Lay both tabs on the back so the diagonal edges meet the seam tab without overlapping. Check for gaps at the corners.'
    : 'Fold the short back flaps in, then bring the longer front flaps over them and fold the end tabs onto the back.';
  let error='';
  try {
    for (const input of form.querySelectorAll('input[type=number]')) {
      if(!input.validity.valid && !input.matches(':disabled')) {
        const name=input.labels[0].textContent.replace(/mm$/,'').trim();
        throw new Error(`Enter ${name.toLowerCase()} between ${input.min} and ${input.max} mm, with up to two decimal places.`);
      }
      values[input.id]=input.matches(':disabled')?0:input.valueAsNumber;
    }
    model=wrapGeometry(values);
  } catch(e) {
    model=null;
    error=e.message;
  }
  el('error').hidden=!error;
  el('error').textContent=error;
  playback.disabled=progress.disabled=!model;
  if (!model) pauseFold();
  el('save').disabled=el('dxf').disabled=!model;
  el('print').disabled=!model;
  if(!model) el('paper').textContent=error;
  const fits=model && printLayout(model,values);
  el('size').innerHTML=model?`Blank size <strong>${mm(model.length)} × ${mm(model.breadth)} mm</strong>`:'';
  if(model&&!fits) el('size').innerHTML+=' · SVG or DXF only';
  draw();
}

function resetView() {
  zoom=1; offsetX=offsetY=0;
  pauseFold();
  position=1;
  manualCamera=false;
  foldingCamera();
  draw();
}
function changeView(value) {
  folded=value;
  el('folded').setAttribute('aria-pressed',String(value));
  el('flat').setAttribute('aria-pressed',String(!value));
  el('dimensions').hidden=el('viewNote').hidden=value;
  playback.hidden=el('timeline').hidden=!value;
  resetView();
  if (folded && !reducedMotion.matches) playFold();
}
form.oninput=event=>{
  update();
  if (folded && event.target.name==='side') {
    manualCamera=false;
    foldingCamera();
    draw();
  }
};
form.onsubmit=event=>event.preventDefault();
form.onreset=()=>setTimeout(()=>{
  dimensions=true;
  el('dimensions').setAttribute('aria-pressed','true');
  changeView(false);
  update();
});
el('flat').onclick=()=>changeView(false);
el('folded').onclick=()=>changeView(true);
el('dimensions').onclick=()=>{
  dimensions=!dimensions;
  el('dimensions').setAttribute('aria-pressed',String(dimensions));
  draw();
};
el('guide').onclick=()=>el('instructions').showModal();
el('close').onclick=()=>el('instructions').close();
function downloadTemplate(format, content, type) {
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([content],{type}));
  link.download=`formex-${model.slim?'single-edge':'original'}-${mm(model.length)}x${mm(model.breadth)}mm.${format}`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
el('save').onclick=()=>downloadTemplate('svg',physicalSVG(model),'image/svg+xml');
el('dxf').onclick=()=>downloadTemplate('dxf',physicalDXF(model),'application/dxf');
el('print').onclick=()=>{
  if(!el('paper').querySelector('svg')) return alert(el('paper').textContent);
  window.print();
};
function zoomBy(delta) {
  zoom=Math.max(.5,Math.min(4,zoom+delta));
  if (zoom<=1) offsetX=offsetY=0;
  draw();
}
el('in').onclick=()=>zoomBy(.25);
el('out').onclick=()=>zoomBy(-.25);
el('fit').onclick=el('percent').onclick=resetView;
function move(dx,dy) {
  if(folded) {
    if (frame!==null) pauseFold();
    manualCamera=true;
    yaw-=dx*.012;
    pitch=Math.max(-1.55,Math.min(1.55,pitch+dy*.012));
  } else if(zoom>1) {
    const bound=(n,max)=>Math.min(max,Math.max(-max,n));
    offsetX=bound(offsetX+dx,viewport.clientWidth*(zoom-1)/2);
    offsetY=bound(offsetY+dy,viewport.clientHeight*(zoom-1)/2);
  }
  draw();
}
viewport.onpointerdown=e=>{
  if(!folded && zoom<=1) return;
  viewport.setPointerCapture(e.pointerId);
  drag=e;
};
viewport.onpointermove=e=>{
  if(drag && drag.pointerId===e.pointerId) {
    move(e.clientX-drag.clientX,e.clientY-drag.clientY);
    drag=e;
  }
};
viewport.onlostpointercapture=()=>drag=null;
viewport.onkeydown=e=>{
  const steps={ArrowRight:[20,0],ArrowLeft:[-20,0],ArrowDown:[0,20],ArrowUp:[0,-20]};
  if(e.key==='Home') resetView();
  else if(steps[e.key]) move(...steps[e.key]);
  else return;
  e.preventDefault();
};
resetView();
update();
new ResizeObserver(draw).observe(viewport);
