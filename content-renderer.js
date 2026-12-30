/* Shared DOM rendering for the public website and private editor preview. */
(() => {
'use strict';
const M=window.KerenContent;
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
function safeLink(url){try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}}
// Keep a Hebrew phrase and its vowel/cantillation marks together, without
// changing the stored text or the direction of the surrounding Russian prose.
const hebrewLetter=/[\u05D0-\u05EA\u05EF-\u05F2\uFB1D-\uFB4F]/u;
const hebrewRun=/[\u05D0-\u05EA\u05EF-\u05F2\uFB1D-\uFB4F][\u0591-\u05F4\uFB1D-\uFB4F]*(?:[ \u00A0\u202F]+[\u05D0-\u05EA\u05EF-\u05F2\uFB1D-\uFB4F][\u0591-\u05F4\uFB1D-\uFB4F]*)*/gu;
function hebrewText(parent,txt){
 let at=0;
 for(const m of txt.matchAll(hebrewRun)){
  if(m.index>at)parent.append(document.createTextNode(txt.slice(at,m.index)));
  const phrase=el('bdi','inline-hebrew',m[0]);phrase.lang='he';phrase.dir='rtl';parent.append(phrase);
  at=m.index+m[0].length;
 }
 if(at<txt.length)parent.append(document.createTextNode(txt.slice(at)));
}
function linkedText(parent,txt){
 const append=(part)=>{
  if(!window.KerenGeo){hebrewText(parent,part);return;}
  if(!hebrewLetter.test(part)){window.KerenGeo.append(parent,part,'',txt);return;}
  // Decorate text nodes only, leaving geographic hyperlinks in place.
  const fragment=document.createDocumentFragment();
  window.KerenGeo.append(fragment,part,'',txt);
  const walker=document.createTreeWalker(fragment,NodeFilter.SHOW_TEXT),matches=[];
  let node;while((node=walker.nextNode()))if(hebrewLetter.test(node.nodeValue))matches.push(node);
  for(const n of matches){const replacement=document.createDocumentFragment();hebrewText(replacement,n.nodeValue);n.replaceWith(replacement);}
  parent.append(fragment);
 };
 const refs=window.KerenRefs?.find(txt)||[];let at=0;
 for(const r of refs){append(txt.slice(at,r.start));const a=el('a','scripture-ref',r.label);const admin=typeof location!=='undefined'&&location.pathname?.endsWith('/admin.html');a.href=(admin?'../site/index.html':'')+window.KerenRefs.href(r);if(admin){a.target='_blank';a.rel='noopener';}parent.append(a);at=r.end;}append(txt.slice(at));
}
function verseNumber(n){return el('sup','quote-verse-num',String(n));}
function linked(parent,txt,notes){
 let at=0;
 // The editor's explicit verse syntax is independent of footnotes.
 for(const match of String(txt||'').matchAll(/\[\^(\d{1,6})\]|\^\{([1-9]\d{0,2})\}/g)){
  linkedText(parent,txt.slice(at,match.index));
  if(match[2])parent.append(verseNumber(match[2]));
  else if(!notes?.ref(parent,match[1]))linkedText(parent,match[0]);
  at=match.index+match[0].length;
 }
 linkedText(parent,txt.slice(at));
}
function inline(parent,txt,notes){
 // Safe inline formatting: bold, italic, underline, highlight, strike, and links.
 const pattern=/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|__([^_\n]+)__|==([^=\n]+)==|~~([^~\n]+)~~|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;
 let at=0;for(const m of String(txt||'').matchAll(pattern)){
  linked(parent,txt.slice(at,m.index),notes);
  if(m[1]){const e=el('strong');linked(e,m[1],notes);parent.append(e);}
  else if(m[2]){const e=el('em');linked(e,m[2],notes);parent.append(e);}
  else if(m[3]||m[4]||m[5]){const e=el(m[3]?'u':m[4]?'mark':'s',m[4]?'content-highlight':'');linked(e,m[3]||m[4]||m[5],notes);parent.append(e);}
  else{const href=safeLink(m[7]);if(href){const a=el('a');hebrewText(a,m[6]);a.href=href;a.target='_blank';a.rel='noopener noreferrer';parent.append(a);}else parent.append(document.createTextNode(m[0]));}
  at=m.index+m[0].length;
 }
 linked(parent,String(txt||'').slice(at),notes);
}
function textParas(parent,txt,notes){for(const part of String(txt||'').split(/\n\s*\n/)){if(!part.trim())continue;const p=el('p','content-paragraph');inline(p,part,notes);parent.append(p);}}
// Auto-style only a complete, unambiguous verse sequence identified by the
// Scripture reference in the source field. Never turn arbitrary numbers into verses.
function verseSequence(text,first,last){
 const numbers=[...text.matchAll(/(^|[\s«“„"('])([1-9]\d{0,2})(?=\s+[\p{L}«“„"('—–\[])/gu)].map(m=>({num:Number(m[2]),start:m.index+m[1].length,length:m[2].length}));
 const start=numbers.find(n=>n.num===first&&/^[\s«“„"(']*$/u.test(text.slice(0,n.start)));
 if(!start)return [];
 const forward=[start];let pos=start.start;
 for(let n=first+1;n<=last;n++){const next=numbers.find(v=>v.num===n&&v.start>pos);if(!next)return [];forward.push(next);pos=next.start;}
 // If another ordinary number could equally be the next verse, do not guess.
 const backward=[start];pos=Infinity;
 for(let n=last;n>first;n--){const next=[...numbers].reverse().find(v=>v.num===n&&v.start<pos&&v.start>start.start);if(!next)return [];backward[n-first]=next;pos=next.start;}
 return forward.every((v,i)=>v.start===backward[i]?.start)?forward:[];
}
function styleQuoteVerses(quote,source){
 const refs=window.KerenRefs?.find(source||'')||[];
 if(refs.length!==1)return;
 const first=parseInt(refs[0].verse,10),last=parseInt(refs[0].endVerse||refs[0].verse,10);
 if(!first||last<first||last>999)return;
 // Collect real text after Markdown and Scripture/geographic links are rendered.
 // Keep original text nodes and formatting wrappers; only replace the number itself.
 let text='';const segments=[];
 for(const p of quote.querySelectorAll('p')){
  if(text)text+='\n';
  const walk=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);let node;
  while((node=walk.nextNode())){
   if(node.parentElement.closest('.footnote-ref'))continue;
   const start=text.length,value=node.nodeValue||'';
   text+=value;
   if(!node.parentElement.closest('a,sup'))segments.push({node,start,end:text.length});
  }
 }
 const matches=verseSequence(text,first,last);
 const replacements=new Map();
 for(const m of matches){
  const seg=segments.find(s=>m.start>=s.start&&m.start+m.length<=s.end);
  if(!seg)continue; // A manually formatted verse is already a superscript.
  const list=replacements.get(seg.node)||[];list.push({...m,local:m.start-seg.start});replacements.set(seg.node,list);
 }
 for(const [node,list] of replacements){
  let at=0;const out=document.createDocumentFragment(),value=node.nodeValue;
  for(const m of list){out.append(document.createTextNode(value.slice(at,m.local)),verseNumber(m.num));at=m.local+m.length;}
  out.append(document.createTextNode(value.slice(at)));node.replaceWith(out);
 }
}
function asset(src,prefix){return M.imageSrc(src)?(src.startsWith('assets/')?(window.KerenPortable?.asset(src)||prefix+src):src):'';}
function figure(im,prefix='',opts={}){
 const f=el('figure','magazine-photo content-image');
 const src=asset(im.src,prefix);if(!src)return f;
 f.dataset.width=opts.width||'large';f.dataset.align=opts.align||'center';
 if(opts.wrap===true&&['left','right'].includes(opts.align)&&opts.width!=='full')f.dataset.wrap='true';
 const pic=el('img');pic.src=src;pic.alt=im.alt||im.caption||'';pic.loading='lazy';pic.decoding='async';f.append(pic);
 if(im.caption){const cap=el('figcaption');inline(cap,im.caption);f.append(cap);}
 return f;
}
function blocks(root,items,prefix='',notes){
 root.replaceChildren();
 for(const b of items){
  if(!M.meaningful(b))continue;
  if(b.type==='text'){textParas(root,b.text,notes);}
  else if(b.type==='heading'){const h=el('h2');inline(h,b.text,notes);root.append(h);}
  else if(b.type==='quote'){const q=el('blockquote','magazine-quote');textParas(q,b.text,notes);styleQuoteVerses(q,b.attribution);if(b.attribution){const cite=el('cite','',b.attribution);q.append(cite);}root.append(q);}
  else if(b.type==='image')root.append(figure(b,prefix,b));
  else if(b.type==='gallery'){const grid=el('div','portrait-row content-gallery');for(const i of b.images)if(asset(i.src,prefix))grid.append(figure(i,prefix,{width:'full'}));root.append(grid);}
  else if(b.type==='list'){const list=el(b.ordered?'ol':'ul','content-list');for(const line of b.text.split('\n').filter(l=>l.trim())){const li=el('li');inline(li,line.replace(/^\s*[-•]\s+/,'').replace(/^\s*\d+\.\s+/,''),notes);list.append(li);}root.append(list);}
  else if(b.type==='note'){const note=el('div','magazine-footnotes');textParas(note,b.text,notes);root.append(note);}
 }
}
// Anchor clicks are handled locally; changing location.hash would open a different
// route in the site's navigation system. Keep keyboard navigation and focus intact.
function footnotesFor(article){
 const notes=new Map((article.footnotes||[]).map(n=>[n.id,n]));
 const used=new Map(),prefix='fn-'+article.id+'-';
 function go(target){
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'center',behavior:'instant'});
 }
 function ref(parent,id){
  const note=notes.get(id);if(!note?.text.trim())return false;
  let entry=used.get(id);
  if(!entry){
   const num=used.size+1,target=el('li','article-footnote');
   target.id=prefix+num;target.tabIndex=-1;
   entry={num,note,target,refs:[],last:null};used.set(id,entry);
  }
  const sup=el('sup','footnote-ref'),link=el('a','footnote-link',String(entry.num));
  link.id=prefix+'ref-'+entry.num+'-'+(entry.refs.length+1);
  link.href='#'+entry.target.id;link.setAttribute('aria-label','Перейти к сноске '+entry.num);
  entry.refs.push(link);
  link.onclick=e=>{e.preventDefault();entry.last=link;go(entry.target);};
  sup.append(link);parent.append(sup);return true;
 }
 function append(root){
  if(!used.size)return;
  const section=el('section','article-footnotes');section.setAttribute('aria-label','Сноски');
  const heading=el('h2','','Сноски');section.append(heading);
  const list=el('ol','article-footnote-list');
  for(const entry of used.values()){
   const {target,note,num,refs}=entry;
   const text=el('div','footnote-text');textParas(text,note.text);
   const back=el('a','footnote-back','↩ К тексту');back.href='#'+refs[0].id;
   back.setAttribute('aria-label','Вернуться к ссылке на сноску '+num);
   back.onclick=e=>{e.preventDefault();go(entry.last||refs[0]);};
   target.append(text,back);list.append(target);
  }
  section.append(list);root.append(section);
 }
 return {ref,append};
}
function infoLine(a){let parts=[a.category,a.author].filter(Boolean);if(a.date){const d=new Date(a.date+'T12:00:00');if(!isNaN(d))parts.push(new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',year:'numeric'}).format(d));}return parts.join(' · ');}
function article(root,a,prefix=''){
 root.replaceChildren();const body=el('article');if(a.category)body.append(el('p','meta reader-status',a.category));body.append(el('h1','',a.title||'Без названия'));
 const author=[a.author?'Автор: '+a.author:'',a.date?new Intl.DateTimeFormat('ru',{day:'numeric',month:'long',year:'numeric'}).format(new Date(a.date+'T12:00:00')):''].filter(Boolean).join(' · ');
 if(author)body.append(el('p','article-author',author));
 const content=el('div','reading-copy magazine-copy');const notes=footnotesFor(a);blocks(content,a.blocks,prefix,notes);notes.append(content);body.append(content);root.append(body);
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
function question(q){const box=el('details','qa-item');box.id='answer-'+q.id;box.append(el('summary','',q.title));const content=el('div');answer(content,q);box.append(content);return box;}
function questionCard(q){
 const box=el('article','question-card');
 const link=el('a','question-card-link');link.href='#questions?answer='+encodeURIComponent(q.id);
 const title=el('h2','question-card-title',q.title||'Без темы');link.append(title);
 const question=M.questionText(q).trim();
 if(question&&question!==q.title.trim())link.append(el('p','question-card-description',question));
 if(q.author)link.append(el('p','question-card-author',q.author));
 link.append(el('span','question-card-read','Читать ответ →'));
 box.append(link);return box;
}
function answer(root,q){
 root.replaceChildren();const body=el('article','answer-article');
 body.append(el('h1','answer-title',q.title||'Без темы'));
 const question=M.questionText(q).trim();
 if(question&&question!==q.title.trim()){const prompt=el('div','answer-question');prompt.append(el('h2','answer-question-label','Вопрос читателя'));textParas(prompt,question);body.append(prompt);}
 const head=el('div','answer-heading');head.append(el('h2','','Ответ'));if(q.author)head.append(el('p','article-author',q.author));body.append(head);
 const copy=el('div','reading-copy answer-copy magazine-copy'),notes=footnotesFor(q);blocks(copy,M.questionBlocks(q),'',notes);notes.append(copy);body.append(copy);root.append(body);
}
window.KerenRender={question,questionCard,answer,el,asset,inline,figure,blocks,article,card,youtube};
})();

