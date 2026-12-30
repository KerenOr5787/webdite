/* Keren Or — shared, validated content format. No executable editor content. */
(function(root,factory){const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else root.KerenContent=model;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const TYPES=['text','heading','quote','image','gallery','list','note'];
const EMPTY={schema:1,articles:[],videos:[],questions:[]};
const string=(v,n=500000)=>typeof v==='string'?v.slice(0,n):'';
const copy=v=>JSON.parse(JSON.stringify(v));
function validDate(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v||''))return false;const d=new Date(v+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v;}
function uid(){return 'a-'+(typeof crypto!=='undefined'&&crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));}
function id(v){return /^[a-zA-Z0-9_-]{1,120}$/.test(v||'')?v:uid();}
function imageSrc(v){
 const s=string(v,28000000);
 // Only bundled image assets or common raster data URLs. No script or remote tracking URLs.
 return /^assets\/[a-zA-Z0-9_./-]+\.(?:jpe?g|png|webp|gif|avif)$/i.test(s)&&!s.split('/').includes('..')||/^data:image\/(jpeg|png|webp|gif|avif);base64,[a-zA-Z0-9+/=]+$/i.test(s)?s:'';
}
function image(v){if(!v||!imageSrc(v.src))return null;return {src:imageSrc(v.src),alt:string(v.alt,2000),caption:string(v.caption,2000)};}
function block(v){
 if(!v||!TYPES.includes(v.type))throw Error('Неизвестный тип блока.');
 const b={id:id(v.id),type:v.type};
 if(v.type==='image'){
  const align=['left','center','right'].includes(v.align)?v.align:'center',wrap=v.wrap===true&&align!=='center';
  let width=['small','medium','large','full'].includes(v.width)?v.width:'large';
  if(wrap&&width==='full')width='large';
  return {...b,...(image(v)||{src:'',alt:string(v.alt,2000),caption:string(v.caption,2000)}),width,align,...(wrap?{wrap:true}:{})};
 }
 if(v.type==='gallery')return {...b,images:(Array.isArray(v.images)?v.images:[]).map(image).filter(Boolean)};
 if(v.type==='quote')return {...b,text:string(v.text),attribution:string(v.attribution,2000)};
 if(v.type==='list')return {...b,text:string(v.text),ordered:!!v.ordered};
 return {...b,text:string(v.text)};
}
// Stable note identifiers stay in editable text; displayed numbers follow reading order.
const footnoteMarker=/\[\^(\d{1,6})\]/g;
function footnoteIds(blocks){
 const ids=[];
 for(const b of blocks||[])if(typeof b.text==='string')for(const m of b.text.matchAll(footnoteMarker))if(!ids.includes(m[1]))ids.push(m[1]);
 return ids;
}
function normalizeFootnotes(v){
 const seen=new Set(),notes=[];
 for(const n of Array.isArray(v)?v:[]){
  if(!n||!/^\d{1,6}$/.test(String(n.id))||seen.has(String(n.id)))continue;
  seen.add(String(n.id));notes.push({id:String(n.id),text:string(n.text,50000)});
 }
 return notes;
}
function nextFootnoteId(a){
 const used=new Set([...footnoteIds(a.blocks),...(a.footnotes||[]).map(n=>n.id)]);
 for(let n=1;n<=999999;n++)if(!used.has(String(n)))return String(n);
 throw Error('Слишком много сносок.');
}
function article(v){
 if(!v||!Array.isArray(v.blocks))throw Error('Повреждена статья.');
 const blocks=v.blocks.map(block),seen=new Set();
 for(const b of blocks){if(seen.has(b.id))b.id=uid();seen.add(b.id);}
 return {id:id(v.id),status:v.status==='published'?'published':'draft',title:string(v.title,400),author:string(v.author,250),category:string(v.category,250),summary:string(v.summary,2000),date:validDate(v.date)?v.date:'',cover:image(v.cover),blocks,updated:string(v.updated,50),...(normalizeFootnotes(v.footnotes).length?{footnotes:normalizeFootnotes(v.footnotes)}:{})};
}
function videoId(value){
 if(/^[a-zA-Z0-9_-]{11}$/.test(value||''))return value;
 try{const url=new URL(value);let valueId;if(url.protocol!=='https:'&&url.protocol!=='http:')return '';
 if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(url.hostname))valueId=url.searchParams.get('v')||url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)/)?.[1];
 else if(url.hostname==='youtu.be')valueId=url.pathname.split('/')[1];
 return /^[a-zA-Z0-9_-]{11}$/.test(valueId||'')?valueId:'';
 }catch{return '';}
}
function video(v){return {id:id(v.id),title:string(v.title,300),description:string(v.description,2000),youtubeId:videoId(v.youtubeId),status:v.status==='published'?'published':'draft'};}
// Keep the original schema-1 question shape for old publications and backups.
const QUESTION_TYPES=['text','heading','quote','list','note'];
function questionText(v){return typeof v.question==='string'?v.question:v.title||'';}
function questionBlocks(v){return Array.isArray(v.blocks)?v.blocks:[{id:'legacy-'+v.id,type:'text',text:v.answer||''}];}
function plainInline(text){
 return String(text||'').replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g,'$1 ($2)').replace(/\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|__([^_\n]+)__|==([^=\n]+)==|~~([^~\n]+)~~/g,(_,a,b,c,d,e)=>a||b||c||d||e||'').replace(/\^\{(\d+)\}/g,'$1');
}
function answerText(v){
 const items=questionBlocks(v),ids=footnoteIds(items),plain=s=>plainInline(s).replace(footnoteMarker,(_,id)=>{const i=ids.indexOf(id);return i<0?'':' ['+(i+1)+']';});
 const main=items.filter(meaningful).map(b=>plain(b.text)+(b.type==='quote'&&b.attribution?'\n— '+b.attribution:'')).join('\n\n');
 const notes=ids.map((id,i)=>{const n=v.footnotes?.find(n=>n.id===id);return n?.text.trim()?(i+1)+'. '+plainInline(n.text):'';}).filter(Boolean);
 return main+(notes.length?'\n\nСноски:\n'+notes.join('\n'):'');
}
function question(v){
 const q={id:id(v.id),title:string(v.title,600),answer:string(v.answer,500000),author:string(v.author,250),email:string(v.email,254),replied:!!v.replied,status:v.status==='published'?'published':'draft'};
 if(typeof v.question==='string')q.question=string(v.question,500000);
 if(Array.isArray(v.blocks)){
  q.blocks=v.blocks.map(block).filter(b=>QUESTION_TYPES.includes(b.type));
  const seen=new Set();for(const b of q.blocks){if(seen.has(b.id))b.id=uid();seen.add(b.id);}
  const notes=normalizeFootnotes(v.footnotes);if(notes.length)q.footnotes=notes;
  q.answer=string(answerText(q),500000);
 }
 return q;
}
function newQuestion(){return question({id:uid(),title:'',question:'',answer:'',author:'',email:'',replied:false,status:'draft',blocks:[{id:uid(),type:'text',text:''}]});}
function validateQuestion(v){
 if(!v.title.trim())return 'Введи тему вопроса.';
 if(!questionText(v).trim())return 'Введи вопрос читателя.';
 if(!questionBlocks(v).some(meaningful))return 'Введи ответ.';
 for(const id of (Array.isArray(v.blocks)?footnoteIds(v.blocks):[]))if(!v.footnotes?.find(n=>n.id===id&&n.text.trim()))return 'Заполни текст сноски [^'+id+'] или удали её ссылку из ответа.';
 if(v.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email))return 'Проверь почту читателя.';
 if(v.email&&!v.replied)return 'Сначала отправь личный ответ по почте и отметь отправку.';
 return '';
}
function normalize(v){
 if(!v||v.schema!==1||!Array.isArray(v.articles)||!Array.isArray(v.videos??[])||!Array.isArray(v.questions??[]))throw Error('Файл не является проектом Кэрэн Ор.');
 const articles=v.articles.map(article),videos=(v.videos??[]).map(video),questions=(v.questions??[]).map(question);
 const seen=new Set();for(const a of [...articles,...videos,...questions]){if(seen.has(a.id))throw Error('В проекте повторяются идентификаторы.');seen.add(a.id);}
 return {schema:1,articles,videos,questions};
}
function meaningful(b){return b.type==='image'?!!imageSrc(b.src):b.type==='gallery'?b.images.some(i=>imageSrc(i.src)):!!b.text?.trim();}
function validateArticle(a){if(!a.title.trim())return 'Введи заголовок статьи.';if(!a.blocks.some(meaningful))return 'Добавь хотя бы один текстовый блок или фотографию.';
 for(const id of footnoteIds(a.blocks)){
  if(!a.footnotes?.find(n=>n.id===id&&n.text.trim()))return 'Заполни текст сноски [^'+id+'] или удали её ссылку из статьи.';
 }
 return '';}
function validateVideo(v){if(!v.title.trim())return 'Введи название видео.';if(!videoId(v.youtubeId))return 'Введи корректную ссылку YouTube.';return '';}
function publicData(v){
 const p=normalize(v);
 const bad=p.articles.find(a=>a.status==='published'&&validateArticle(a));if(bad)throw Error('Статья «'+(bad.title||'Без названия')+'»: '+validateArticle(bad));
 const badVideo=p.videos.find(v=>v.status==='published'&&validateVideo(v));if(badVideo)throw Error('Видео «'+(badVideo.title||'Без названия')+'»: '+validateVideo(badVideo));
 const badQuestion=p.questions.find(q=>q.status==='published'&&validateQuestion(q));if(badQuestion)throw Error('Ответ на вопрос «'+(badQuestion.title||'Без названия')+'»: '+validateQuestion(badQuestion));
 return {schema:1,articles:p.articles.filter(a=>a.status==='published').map(a=>{const {footnotes,...rest}=a,ids=new Set(footnoteIds(a.blocks)),notes=(footnotes||[]).filter(n=>ids.has(n.id));return {...rest,blocks:a.blocks.filter(meaningful),...(notes.length?{footnotes:notes}:{})};}),videos:p.videos.filter(v=>v.status==='published'),questions:p.questions.filter(q=>q.status==='published').map(({email,replied,...q})=>{if(!Array.isArray(q.blocks))return q;const {footnotes,...rest}=q,ids=new Set(footnoteIds(q.blocks)),notes=(footnotes||[]).filter(n=>ids.has(n.id));return {...rest,blocks:q.blocks.filter(meaningful),...(notes.length?{footnotes:notes}:{})};})};
}
function serialize(v){return 'window.KEREN_CONTENT = '+JSON.stringify(publicData(v),null,2).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')+';\n';}
function newArticle(){return article({id:uid(),status:'draft',title:'',author:'',category:'',summary:'',date:'',cover:null,blocks:[{id:uid(),type:'text',text:''}]});}
function newBlock(type){return block({id:uid(),type,text:'',images:[],width:'large',align:'center'});}
function summary(a){const text=a.summary.trim()||(a.blocks.find(b=>b.type==='text'&&b.text.trim())?.text||'');const clean=text.replace(footnoteMarker,'');return a.summary.trim()?clean:clean.replace(/\s+/g,' ').slice(0,240)+(clean.length>240?'…':'');}
function duplicate(a){const out=copy(a);out.id=uid();out.title=(out.title||'Без названия')+' — копия';out.status='draft';out.blocks.forEach(b=>b.id=uid());return out;}
return {TYPES,QUESTION_TYPES,EMPTY,uid,copy,imageSrc,image,article,question,questionText,questionBlocks,answerText,block,normalize,meaningful,validateArticle,validateVideo,validateQuestion,publicData,serialize,newArticle,newQuestion,newBlock,videoId,summary,duplicate,footnoteIds,nextFootnoteId};
});

