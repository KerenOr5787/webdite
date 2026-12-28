/* Shared DOM rendering for the public website and private editor preview. */
(() => {
'use strict';
const M=window.KerenContent;
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
function safeLink(url){try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}}
function linked(parent,txt){
 const append=(part)=>{if(window.KerenGeo)window.KerenGeo.append(parent,part,'',txt);else parent.append(document.createTextNode(part));};
 const refs=window.KerenRefs?.find(txt)||[];let at=0;
 for(const r of refs){append(txt.slice(at,r.start));const a=el('a','scripture-ref',r.label);const admin=typeof location!=='undefined'&&location.pathname?.endsWith('/admin.html');a.href=(admin?'../site/index.html':'')+window.KerenRefs.href(r);if(admin){a.target='_blank';a.rel='noopener';}parent.append(a);at=r.end;}append(txt.slice(at));
}
function inline(parent,txt){
 // Deliberately small formatting syntax: **bold**, *italic*, and [label](https://...).
 const pattern=/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;
 let at=0;for(const m of String(txt||'').matchAll(pattern)){
  linked(parent,txt.slice(at,m.index));
  if(m[1]){const e=el('strong');linked(e,m[1]);parent.append(e);}
  else if(m[2]){const e=el('em');linked(e,m[2]);parent.append(e);}
  else{const href=safeLink(m[4]);if(href){const a=el('a','',m[3]);a.href=href;a.target='_blank';a.rel='noopener noreferrer';parent.append(a);}else parent.append(document.createTextNode(m[0]));}
  at=m.index+m[0].length;
 }
 linked(parent,String(txt||'').slice(at));
}
function textParas(parent,txt){for(const part of String(txt||'').split(/\n\s*\n/)){if(!part.trim())continue;const p=el('p','content-paragraph');inline(p,part);parent.append(p);}}
function asset(src,prefix){return M.imageSrc(src)?(src.startsWith('assets/')?(window.KerenPortable?.asset(src)||prefix+src):src):'';}
function figure(im,prefix='',opts={}){
 const f=el('figure','magazine-photo content-image');
 const src=asset(im.src,prefix);if(!src)return f;
 f.dataset.width=opts.width||'large';f.dataset.align=opts.align||'center';
 const pic=el('img');pic.src=src;pic.alt=im.alt||im.caption||'';pic.loading='lazy';pic.decoding='async';f.append(pic);
 if(im.caption){const cap=el('figcaption');inline(cap,im.caption);f.append(cap);}
 return f;
}
function blocks(root,items,prefix=''){
 root.replaceChildren();
 for(const b of items){
  if(!M.meaningful(b))continue;
  if(b.type==='text'){textParas(root,b.text);}
  else if(b.type==='heading'){const h=el('h2');inline(h,b.text);root.append(h);}
  else if(b.type==='quote'){const q=el('blockquote','magazine-quote');textParas(q,b.text);if(b.attribution){const cite=el('cite','',b.attribution);q.append(cite);}root.append(q);}
  else if(b.type==='image')root.append(figure(b,prefix,b));
  else if(b.type==='gallery'){const grid=el('div','portrait-row content-gallery');for(const i of b.images)if(asset(i.src,prefix))grid.append(figure(i,prefix,{width:'full'}));root.append(grid);}
  else if(b.type==='list'){const list=el(b.ordered?'ol':'ul','content-list');for(const line of b.text.split('\n').filter(l=>l.trim())){const li=el('li');inline(li,line.replace(/^\s*[-•]\s+/,'').replace(/^\s*\d+\.\s+/,''));list.append(li);}root.append(list);}
  else if(b.type==='note'){const note=el('div','magazine-footnotes');textParas(note,b.text);root.append(note);}
 }
}
function infoLine(a){let parts=[a.category,a.author].filter(Boolean);if(a.date){const d=new Date(a.date+'T12:00:00');if(!isNaN(d))parts.push(new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',year:'numeric'}).format(d));}return parts.join(' · ');}
function article(root,a,prefix=''){
 root.replaceChildren();const body=el('article');if(a.category)body.append(el('p','meta reader-status',a.category));body.append(el('h1','',a.title||'Без названия'));
 const author=[a.author?'Автор: '+a.author:'',a.date?new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',year:'numeric'}).format(new Date(a.date+'T12:00:00')):''].filter(Boolean).join(' · ');
 if(author)body.append(el('p','article-author',author));
 const content=el('div','reading-copy magazine-copy');blocks(content,a.blocks,prefix);body.append(content);root.append(body);
}
function card(a,prefix=''){
 const item=el('article','article-preview'+(a.cover?' feature-article':''));
 const href='#article-'+a.id;
 if(a.cover&&asset(a.cover.src,prefix)){const imageLink=el('a','feature-image');imageLink.href=href;const image=el('img');image.src=asset(a.cover.src,prefix);image.alt=a.cover.alt||a.title;image.loading='lazy';imageLink.append(image);item.append(imageLink);}
 const content=el('div');const info=infoLine(a);if(info)content.append(el('p','meta',info));
 const title=el('h3'),link=el('a','',a.title||'Без названия');link.href=href;title.append(link);content.append(title);
 const abstract=M.summary(a);if(abstract){const p=el('p');inline(p,abstract);content.append(p);}
 const read=el('a','plain-link','Читать статью');read.href=href;content.append(read);item.append(content);return item;
}
function youtube(v){const box=el('article','published-video');box.id='video-'+v.id;box.append(el('h3','',v.title));if(v.description){const p=el('p');inline(p,v.description);box.append(p);}const button=el('button','','Смотреть видео');button.type='button';box.append(button);button.onclick=()=>{if(!M.videoId(v.youtubeId))return;const player=el('div','video-player');button.replaceWith(player);window.KerenVideo.mount(player,v.youtubeId,v.title);};return box;}
function question(q){const box=el('details','qa-item');box.id='answer-'+q.id;box.append(el('summary','',q.title));const content=el('div');textParas(content,q.answer);if(q.author)content.append(el('p','meta',q.author));box.append(content);return box;}
function questionCard(q){
 const box=el('article','question-card');
 const link=el('a','question-card-link');link.href='#questions?answer='+encodeURIComponent(q.id);
 const title=el('h2','question-card-title',q.title);link.append(title);
 if(q.author)link.append(el('p','question-card-author',q.author));
 link.append(el('span','question-card-read','Читать ответ →'));
 box.append(link);return box;
}
function answer(root,q){
 root.replaceChildren();const body=el('article','answer-article');
 body.append(el('h1','answer-title',q.title));
 if(q.author)body.append(el('p','article-author',q.author));
 const copy=el('div','reading-copy answer-copy');textParas(copy,q.answer);body.append(copy);root.append(body);
}
window.KerenRender={question,questionCard,answer,el,asset,inline,figure,blocks,article,card,youtube};
})();
