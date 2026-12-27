/* Original PDF issues: individual page previews also work without a browser PDF plugin. */
(()=>{
'use strict';
const J=window.KEREN_JOURNALS||[],$=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const p=document.createElement(tag);if(cls)p.className=cls;if(txt!==undefined)p.textContent=txt;return p;};
let selected=null,page=1,zoom=100,built=false;
const asset=path=>window.KerenPortable?.asset(path)||path;
function drawList(){
 if(built)return;built=true;
 const out=$('journalList');out.replaceChildren();
 for(const j of J){const card=el('article','journal-card'),link=el('a','journal-cover');link.href='#journals?issue='+j.id;const img=el('img');img.src=asset(j.cover);img.alt='Обложка журнала, выпуск № '+j.number;img.loading='lazy';link.append(img);
 const info=el('div','journal-card-info');info.append(el('p','meta',j.date),el('h2','','Выпуск № '+j.number),el('p','',j.pages+' страниц и разворотов · PDF '+(j.size/1e6).toFixed(1)+' МБ'));
 const read=el('a','action-link','Читать');read.href=link.href;
 const download=el('a','plain-link','Скачать PDF');download.href=j.pdf;download.download='Keren-Or-'+j.number+'.pdf';download.onclick=e=>{if(window.KerenPortable){download.href=asset(j.pdf);}};if(window.KerenPacks?.hasPDF(j.pdf))window.KerenPacks.link(download,j,true);
 const actions=el('div','journal-actions');actions.append(read);if(!window.KerenPortable||window.KerenPortable.has(j.pdf))actions.append(download);info.append(actions);card.append(link,info);out.append(card);}
}
function clampPage(n,max){return Math.min(max,Math.max(1,Number.isFinite(Number(n))?Math.floor(Number(n)):1));}
function setZoom(n){zoom=Math.max(100,Math.min(250,n));$('journalImage').style.width=zoom+'%';$('journalZoomOut').disabled=zoom<=100;$('journalZoomIn').disabled=zoom>=250;}
function adjust(change){setZoom(zoom+change);}
function showPage(n,reset=false){if(!selected)return;page=clampPage(n,selected.pages);const image=$('journalImage'),spread=selected.spreads[page-1];
 const path='assets/journals/'+selected.id+'/page-'+String(page).padStart(2,'0')+'.webp';if(window.KerenPacks)window.KerenPacks.image(image,path);else image.src=asset(path);image.alt='Выпуск № '+selected.number+' — страница / разворот '+page;
 $('journalPage').value=String(page);$('journalCounter').textContent=page+' / '+selected.pages;
 for(const id of ['journalPrev','journalBottomPrev'])$(id).disabled=page===1;
 for(const id of ['journalNext','journalBottomNext'])$(id).disabled=page===selected.pages;
 $('journalHint').textContent=spread?'Разворот: увеличьте страницу и прокручивайте внутри области просмотра, чтобы читать обе половины.':'Увеличьте страницу при необходимости.';
 if(reset){setZoom(window.innerWidth<=600&&spread?200:100);$('journalViewport').scrollLeft=0;}else if(window.innerWidth<=600&&spread&&zoom===100)setZoom(200);
}
function go(n){if(!selected||n<1||n>selected.pages)return;showPage(n,true);}
function open(params=new URLSearchParams()){
 drawList();const j=J.find(x=>x.id===params.get('issue'));$('journalList').hidden=!!j;$('journalReader').hidden=!j;
 if(!j){selected=null;return;}selected=j;$('journalTitle').textContent='Выпуск № '+j.number+' · '+j.date;
 const select=$('journalPage');select.replaceChildren();for(let i=1;i<=j.pages;i++){const opt=el('option','',i+' / '+j.pages);opt.value=String(i);select.append(opt);}
 for(const [id,download] of [['journalDownload',true],['journalPdf',false]]){const a=$(id);a.hidden=!!window.KerenPortable&&!window.KerenPortable.has(j.pdf);a.href=j.pdf;if(download)a.download='Keren-Or-'+j.number+'.pdf';a.onclick=()=>{if(window.KerenPortable)a.href=asset(j.pdf);};if(window.KerenPacks?.hasPDF(j.pdf))window.KerenPacks.link(a,j,download);}
 $('journalPrev').onclick=$('journalBottomPrev').onclick=()=>go(page-1);$('journalNext').onclick=$('journalBottomNext').onclick=()=>go(page+1);
 select.onchange=()=>go(Number(select.value));$('journalZoomOut').onclick=()=>adjust(-25);$('journalZoomIn').onclick=()=>adjust(25);$('journalZoomReset').onclick=()=>setZoom(100);
 showPage(clampPage(params.get('page')||1,j.pages),true);
}
window.KerenJournals={open,issues:J,clampPage};
})();
