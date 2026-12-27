(() => {
'use strict';
const $=id=>document.getElementById(id),maps=window.KEREN_ATLAS||[];
let ready=false,zoom=100;
function show(){const map=maps.find(x=>x.id===$('atlasMap').value)||maps[0];if(!map)return;const img=$('atlasImage');if(window.KerenPacks)window.KerenPacks.image(img,map.src);else img.src=window.KerenPortable?.asset(map.src)||map.src;img.alt=map.title;$('atlasTitle').textContent=map.title;$('atlasCaption').textContent='Лист '+map.plate+' из атласа 1912 года.';zoom=100;scale(0);$('atlasViewport').scrollTop=0;$('atlasViewport').scrollLeft=0;}
function scale(delta){zoom=delta===0?100:Math.min(350,Math.max(100,zoom+delta));$('atlasImage').style.width=zoom+'%';$('atlasMinus').disabled=zoom===100;$('atlasPlus').disabled=zoom===350;}
function open(id){if(!ready){ready=true;const groups=new Map();for(const m of maps){if(!groups.has(m.group)){const part=document.createElement('optgroup');part.label=m.group;groups.set(m.group,part);$('atlasMap').append(part);}const o=document.createElement('option');o.value=m.id;o.textContent=m.title;groups.get(m.group).append(o);}if(maps.length)$('atlasMap').value=maps[0].id;$('atlasMap').onchange=show;$('atlasPlus').onclick=()=>scale(25);$('atlasMinus').onclick=()=>scale(-25);$('atlasReset').onclick=()=>scale(0);if(window.KerenPortable){$('atlasDownload').href='https://commons.wikimedia.org/wiki/File:Bible_atlas_(non-sectarian)_-_physical-historical_(IA_bibleatlasnonsec00macc).pdf';$('atlasDownload').removeAttribute('download');$('atlasDownload').textContent='Полный атлас (PDF на сайте источника)';}}if(id&&maps.some(m=>m.id===id))$('atlasMap').value=id;show();}
window.KerenAtlas={open};
})();
