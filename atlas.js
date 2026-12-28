(() => {
'use strict';
const $=id=>document.getElementById(id), maps=window.KEREN_ATLAS||[], places=window.KEREN_ATLAS_PLACES||{}, base=window.KEREN_ATLAS_BASE||{}, labels=window.KEREN_ATLAS_LABELS||[];
let ready=false,map=null,selected=null,zoom=1,offsetX=0,offsetY=0,points=[],canvas,ctx,drag=null,observer=null,frame=0;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
function polyPath(ring,project){for(let i=0;i<ring.length;i++){const pt=project(...ring[i]);if(i===0)ctx.moveTo(...pt);else ctx.lineTo(...pt);}ctx.closePath();}
function draw(){
 if(!map||!canvas)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;if(w<20||h<20)return;
 const ratio=Math.min(window.devicePixelRatio||1,2);
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
 const [west,south,east,north]=map.bounds,lon0=(west+east)/2,lat0=(south+north)/2,cos=Math.cos(lat0*Math.PI/180);
 const margin=Math.min(35,w*.07),unit=Math.min((w-margin*2)/((east-west)*cos),(h-margin*2)/(north-south))*zoom;
 const project=(lon,lat)=>[w/2+(lon-lon0)*cos*unit+offsetX,h/2-(lat-lat0)*unit+offsetY];
 ctx.fillStyle='#d9ebf0';ctx.fillRect(0,0,w,h);
 for(const poly of base.land||[]){ctx.beginPath();for(const r of poly)polyPath(r,project);ctx.fillStyle='#f5f0df';ctx.fill('evenodd');ctx.strokeStyle='#9eb4b8';ctx.lineWidth=0.95;ctx.stroke();}
 for(const poly of base.lakes||[]){ctx.beginPath();for(const r of poly)polyPath(r,project);ctx.fillStyle='#d9ebf0';ctx.fill('evenodd');ctx.strokeStyle='#8fb3c4';ctx.lineWidth=0.8;ctx.stroke();}
 ctx.strokeStyle='#7eaec5';ctx.lineWidth=1.35;ctx.lineJoin='round';ctx.lineCap='round';
 for(const r of base.rivers||[]){ctx.beginPath();r.forEach((p,i)=>{const q=project(...p);i?ctx.lineTo(...q):ctx.moveTo(...q);});ctx.stroke();}
 if(map.route){ctx.beginPath();ctx.setLineDash([6,5]);ctx.strokeStyle='#b7783a';ctx.lineWidth=2;map.route.forEach((id,i)=>{const p=places[id];if(!p)return;const q=project(p.lon,p.lat);i?ctx.lineTo(...q):ctx.moveTo(...q);});ctx.stroke();ctx.setLineDash([]);}
 ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='italic '+(w<460?11:13)+'px Arial, sans-serif';ctx.fillStyle='#4f7988';ctx.lineWidth=3;ctx.strokeStyle='rgba(245,249,248,.65)';
 const boxes=[];const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 for(const [name,lon,lat] of labels){const [x,y]=project(lon,lat);if(x<25||x>w-25||y<19||y>h-19)continue;if(map.bounds[2]-map.bounds[0]>12&&['Мёртвое море','Галилейское море','Иордан','Синайский п-ов'].includes(name))continue;
 if(name==='Средиземное море'&&((map.bounds[2]-map.bounds[0]>12&&lon===34.05)||(map.bounds[2]-map.bounds[0]<=12&&lon===24)))continue;
 const tw=ctx.measureText(name).width;const box={x:x-tw/2-4,y:y-9,w:tw+8,h:18};if(box.x<4||box.x+box.w>w-4||boxes.some(b=>overlap(box,b)))continue;ctx.strokeText(name,x,y);ctx.fillText(name,x,y);boxes.push(box);}
 points=[];const visible=map.places.map(id=>({id,...places[id]})).filter(p=>p.name).map(p=>{const [x,y]=project(p.lon,p.lat);return {...p,x,y};}).filter(p=>p.x>=-5&&p.x<=w+5&&p.y>=-5&&p.y<=h+5);
 // Marks are always visible. Labels are laid out to avoid obscuring other marks or labels.
 const markers=visible.map(p=>({x:p.x-7,y:p.y-7,w:14,h:14}));
 for(const p of visible){const active=p.id===selected;ctx.beginPath();ctx.arc(p.x,p.y,active?6.4:4.4,0,Math.PI*2);ctx.fillStyle=p.uncertain?'#fffdf5':active?'#b8792e':'#173d59';ctx.fill();ctx.strokeStyle=active?'#b8792e':p.uncertain?'#94601e':'#fff';ctx.lineWidth=p.uncertain?2:1.2;ctx.stroke();if(active){ctx.beginPath();ctx.arc(p.x,p.y,9.5,0,Math.PI*2);ctx.strokeStyle='#b8792e';ctx.lineWidth=1.6;ctx.stroke();}points.push(p);}
 const ordered=visible.slice().sort((a,b)=>(b.id===selected)-(a.id===selected));
 for(const p of ordered){
  const active=p.id===selected;ctx.font=(active?'bold ':'')+(w<460?12:13)+'px Arial, sans-serif';const tw=ctx.measureText(p.name).width+7;const candidates=[[p.x+9,p.y-8],[p.x-tw-9,p.y-8],[p.x-tw/2,p.y-25],[p.x-tw/2,p.y+9],[p.x+9,p.y-23],[p.x+9,p.y+8],[p.x-tw-9,p.y-23],[p.x-tw-9,p.y+8]];
  let box=null;for(const [x,y] of candidates){const b={x,y,w:tw,h:17};if(x<4||x+tw>w-4||y<4||y+17>h-34)continue;if(!boxes.some(c=>overlap(b,c))&&!markers.some(c=>overlap(b,c))){box=b;break;}}
  if(!box&&active)box={x:clamp(p.x+10,4,w-tw-4),y:clamp(p.y-22,4,h-40),w:tw,h:17};
  if(!box)continue;boxes.push(box);ctx.fillStyle=active?'#173d59':'rgba(255,253,247,.89)';ctx.fillRect(box.x,box.y,box.w,box.h);ctx.textAlign='left';ctx.fillStyle=active?'white':'#17334b';ctx.fillText(p.name,box.x+3,box.y+8.5);p.labelBox=box;
 }
 // North indicator and approximate local scale.
 ctx.fillStyle='#24475a';ctx.font='bold 12px Arial';ctx.textAlign='center';ctx.fillText('С',w-20,13);ctx.beginPath();ctx.moveTo(w-20,23);ctx.lineTo(w-25,39);ctx.lineTo(w-20,35);ctx.lineTo(w-15,39);ctx.closePath();ctx.fill();
 const target=100/unit*111.2, pow=Math.pow(10,Math.floor(Math.log10(target))), km=[1,2,5,10].map(x=>x*pow).filter(x=>x<=target).pop()||pow, len=km/111.2*unit;const sx=14,sy=h-17;
 ctx.fillStyle='rgba(255,255,255,.86)';ctx.fillRect(6,h-41,Math.max(90,len+18),37);ctx.strokeStyle='#24475a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(sx,sy-4);ctx.lineTo(sx,sy);ctx.lineTo(sx+len,sy);ctx.lineTo(sx+len,sy-4);ctx.stroke();ctx.font='11px Arial';ctx.textAlign='left';ctx.fillStyle='#24475a';ctx.fillText(km+' км',sx,sy-11);
}
function detail(id,center=false){
 const p=places[id];if(!p)return;selected=id;const d=$('atlasPlaceDetail');d.replaceChildren();
 const title=document.createElement('strong');title.textContent=p.name;d.append(title);
 const ref=window.KerenRefs?.parse(p.ref);const a=document.createElement('a');a.textContent='Читать '+p.ref;if(ref){a.href=window.KerenRefs.href(ref);d.append(' · ',a);}
 if(p.note){const note=document.createElement('p');note.textContent=p.note;d.append(note);}
 for(const btn of $('atlasPlaces').querySelectorAll('button')){btn.setAttribute('aria-pressed',String(btn.dataset.place===id));}
 if(center){const point=points.find(q=>q.id===id);if(!point||point.x<20||point.x>canvas.clientWidth-20||point.y<20||point.y>canvas.clientHeight-20){zoom=1;offsetX=offsetY=0;updateControls();}}
 queue();
}
function list(){const el=$('atlasPlaces');el.replaceChildren();for(const id of map.places){const p=places[id];if(!p)continue;const b=document.createElement('button');b.type='button';b.dataset.place=id;b.className='atlas-place';b.textContent=p.name+(p.uncertain?' ◌':'');b.setAttribute('aria-pressed','false');b.onclick=()=>detail(id,true);el.append(b);}}
function updateControls(){$('atlasMinus').disabled=zoom<=1.001;$('atlasPlus').disabled=zoom>=4;$('atlasReset').textContent=zoom===1?'По ширине':Math.round(zoom*100)+'% · сброс';}
function scale(delta){const old=zoom;zoom=delta===0?1:clamp(zoom+delta,1,4);if(delta===0||zoom===1)offsetX=offsetY=0;else{offsetX*=zoom/old;offsetY*=zoom/old;}updateControls();queue();}
function show(id){
 map=maps.find(x=>x.id===id)||maps.find(x=>x.id===$('atlasMap').value)||maps[0];if(!map)return;
 $('atlasMap').value=map.id;$('atlasTitle').textContent=map.title;$('atlasCaption').textContent=map.caption;canvas.setAttribute('aria-label',map.title+'. Используйте кнопки масштаба и список мест под картой.');selected=null;$('atlasPlaceDetail').textContent='Выберите место на карте или в списке, чтобы открыть связанный стих.';list();scale(0);
}
function init(){
 if(ready)return;ready=true;canvas=$('atlasCanvas');ctx=canvas?.getContext('2d');if(!ctx)return;
 const groups=new Map();for(const m of maps){if(!groups.has(m.group)){const group=document.createElement('optgroup');group.label=m.group;$('atlasMap').append(group);groups.set(m.group,group);}const o=document.createElement('option');o.value=m.id;o.textContent=m.title;groups.get(m.group).append(o);}
 $('atlasMap').onchange=()=>{const hash='#scriptures?tab=atlas&map='+encodeURIComponent($('atlasMap').value);if(location.hash!==hash)location.hash=hash;else show();};
 $('atlasPlus').onclick=()=>scale(.5);$('atlasMinus').onclick=()=>scale(-.5);$('atlasReset').onclick=()=>scale(0);
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:offsetX,oy:offsetY,moved:false};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;if(drag.moved){offsetX=clamp(drag.ox+dx,-canvas.clientWidth*zoom,canvas.clientWidth*zoom);offsetY=clamp(drag.oy+dy,-canvas.clientHeight*zoom,canvas.clientHeight*zoom);queue();}});
 canvas.addEventListener('pointerup',e=>{if(!drag)return;const moved=drag.moved;drag=null;if(moved)return;const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const hit=points.find(p=>p.labelBox&&x>=p.labelBox.x&&x<=p.labelBox.x+p.labelBox.w&&y>=p.labelBox.y&&y<=p.labelBox.y+p.labelBox.h)||points.slice().sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y)).find(p=>Math.hypot(p.x-x,p.y-y)<=15);if(hit)detail(hit.id);});
 canvas.addEventListener('pointercancel',()=>{drag=null;});
 canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','0','Escape'].includes(e.key)){e.preventDefault();if(e.key==='+')scale(.5);else if(e.key==='-')scale(-.5);else if(e.key==='0'||e.key==='Escape')scale(0);else{if(e.key==='ArrowLeft')offsetX+=32;if(e.key==='ArrowRight')offsetX-=32;if(e.key==='ArrowUp')offsetY+=32;if(e.key==='ArrowDown')offsetY-=32;queue();}}});
 if(window.ResizeObserver){observer=new ResizeObserver(queue);observer.observe(canvas);}else window.addEventListener('resize',queue);
}
function open(id){init();if(ctx)show(id);}
window.KerenAtlas={open};
})();