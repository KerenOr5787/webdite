(() => {
'use strict';
const $=id=>document.getElementById(id),maps=window.KEREN_ATLAS||[],places=window.KEREN_ATLAS_PLACES||{},aliases=window.KEREN_ATLAS_ALIASES||{};
let ready=false,map=null,zoom=1,drag=null,loadId=0;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function anchor(label,href){const a=document.createElement('a');a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;return a;}
function detail(id){
 const p=places[id];if(!p)return;const d=$('atlasPlaceDetail');d.replaceChildren();
 const title=document.createElement('strong');title.textContent=p.name;d.append(title);
 const ref=window.KerenRefs?.parse(p.ref);
 if(ref){const a=document.createElement('a');a.textContent='Читать '+p.ref;a.href=window.KerenRefs.href(ref);d.append(' · ',a);}
 if(p.note){const note=document.createElement('p');note.textContent=p.note;d.append(note);}
 for(const btn of $('atlasPlaces').querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.dataset.place===id));
}
function list(){
 const el=$('atlasPlaces');el.replaceChildren();$('atlasPlaceSection').hidden=!map.places.length;
 for(const id of map.places){const p=places[id];if(!p)continue;const b=document.createElement('button');b.type='button';b.dataset.place=id;b.className='atlas-place';b.textContent=p.name+(p.uncertain?' ◌':'');b.setAttribute('aria-pressed','false');b.onclick=()=>detail(id);el.append(b);}
 $('atlasPlaceDetail').textContent='Выберите место, чтобы открыть связанный стих. Отмеченные кружком места имеют спорную локализацию.';
}
function updateControls(){
 const enabled=!!map?.src&&!$('atlasImage').hidden&&$('atlasImage').naturalWidth>0;
 $('atlasMinus').disabled=!enabled||zoom<=1;
 $('atlasPlus').disabled=!enabled||zoom>=5;
 $('atlasReset').disabled=!enabled;
 $('atlasReset').textContent=zoom===1?'По ширине':Math.round(zoom*100)+'% · сброс';
 $('atlasViewport').classList.toggle('is-zoomed',zoom>1);
}
function scale(next){
 const vp=$('atlasViewport'),img=$('atlasImage'),old=zoom;
 if(!map?.src||img.hidden)return;
 const x=(vp.scrollLeft+vp.clientWidth/2)/old,y=(vp.scrollTop+vp.clientHeight/2)/old;
 zoom=clamp(next,1,5);img.style.width=(zoom*100)+'%';
 if(zoom===1){vp.scrollLeft=0;vp.scrollTop=0;}else{vp.scrollLeft=x*zoom-vp.clientWidth/2;vp.scrollTop=y*zoom-vp.clientHeight/2;}
 updateControls();
}
function loadMap(){
 const id=++loadId,img=$('atlasImage'),viewport=$('atlasViewport'),status=$('atlasLoadStatus'),retry=$('atlasRetry'),preview=$('atlasPreview'),pdf=$('atlasPdf');
 img.onload=img.onerror=null;img.removeAttribute('src');img.hidden=true;img.style.width='100%';preview.hidden=true;preview.removeAttribute('src');pdf.hidden=true;pdf.removeAttribute('src');retry.hidden=true;zoom=1;viewport.scrollLeft=viewport.scrollTop=0;
 $('atlasMapLinks').replaceChildren();
 const open=anchor(map.pdf?'Открыть карту в PDF':'Открыть оригинал в новом окне',map.src||map.source);$('atlasMapLinks').append(open);
 if(map.pdf){
  viewport.hidden=false;
  pdf.hidden=false;pdf.src=map.source;pdf.title=map.title+' — внешний PDF';
  status.textContent='Если просмотр PDF недоступен на вашем устройстве, откройте оригинал по ссылке выше.';status.hidden=false;updateControls();return;
 }
 viewport.hidden=false;status.textContent='Загружается карта. Большие карты могут загружаться дольше.';status.hidden=false;
 if(map.preview){preview.src=map.preview;preview.alt='Уменьшенный предварительный вид карты';preview.hidden=false;}
 img.alt=map.title+' — русскоязычная историческая карта';
 img.onload=()=>{if(id!==loadId)return;img.hidden=false;preview.hidden=true;status.hidden=true;retry.hidden=true;updateControls();};
 img.onerror=()=>{if(id!==loadId)return;img.hidden=true;status.hidden=false;status.textContent='Не удалось загрузить карту. Попробуйте ещё раз или откройте оригинал по ссылке выше.';retry.hidden=false;updateControls();};
 img.src=map.src;
 updateControls();
}
function show(id){
 const requested=aliases[id]||id;
 map=maps.find(x=>x.id===requested)||maps.find(x=>x.id===$('atlasMap').value)||maps[0];if(!map)return;
 $('atlasMap').value=map.id;$('atlasTitle').textContent=map.title;$('atlasPeriod').textContent=map.period;
 $('atlasCaption').textContent=map.caption;
 const credit=$('atlasCredit');credit.replaceChildren('Источник: ',anchor(map.credit,map.source));
 if(map.license){credit.append(' · ');if(map.licenseUrl)credit.append(anchor(map.license,map.licenseUrl));else credit.append(map.license);}
 if(map.pdf)credit.append(' · просмотр по ссылке издателя');
 list();loadMap();
}
function init(){
 if(ready)return;ready=true;
 const groups=new Map();
 for(const m of maps){if(!groups.has(m.group)){const group=document.createElement('optgroup');group.label=m.group;$('atlasMap').append(group);groups.set(m.group,group);}const o=document.createElement('option');o.value=m.id;o.textContent=m.title;groups.get(m.group).append(o);}
 $('atlasMap').onchange=()=>{const hash='#scriptures?tab=atlas&map='+encodeURIComponent($('atlasMap').value);if(location.hash!==hash)location.hash=hash;else show();};
 $('atlasPlus').onclick=()=>scale(zoom+.5);$('atlasMinus').onclick=()=>scale(zoom-.5);$('atlasReset').onclick=()=>scale(1);$('atlasRetry').onclick=loadMap;
 const vp=$('atlasViewport');
 // On phones the scroll area keeps its native touch gestures; desktop users may drag to pan.
 vp.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||$('atlasImage').hidden||!(vp.scrollWidth>vp.clientWidth||vp.scrollHeight>vp.clientHeight))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:vp.scrollLeft,top:vp.scrollTop};vp.setPointerCapture(e.pointerId);vp.classList.add('dragging');e.preventDefault();});
 vp.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;vp.scrollLeft=drag.left+drag.x-e.clientX;vp.scrollTop=drag.top+drag.y-e.clientY;});
 function stop(){drag=null;vp.classList.remove('dragging');}
 vp.addEventListener('pointerup',stop);vp.addEventListener('pointercancel',stop);vp.addEventListener('lostpointercapture',stop);
 vp.addEventListener('keydown',e=>{if(e.target!==vp)return;if(['+','-','0','Escape'].includes(e.key)){e.preventDefault();scale(e.key==='+'?zoom+.5:e.key==='-'?zoom-.5:1);}});
}
function open(id){init();show(id);}
window.KerenAtlas={open};
})();