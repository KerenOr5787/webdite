/* Offline corpus loader. Classic scripts work on file:// and static hosting without CORS. */
(() => {
'use strict';
const cat=window.KEREN_SCRIPTURE_CATALOG;
const texts=new Map(),bookTexts=new Map(),morph=new Map(),pending=new Map();
let lexicon=null;
const safe=/^[a-z0-9-]+$/;
const books=cat.books,editions=cat.editions;
function register(key,data){if(editions[key]&&data&&typeof data==='object')texts.set(key,data);}
function registerBook(key,book,data){if(editions[key]&&safe.test(book)&&data)bookTexts.set(key+'/'+book,data);}
function registerMorph(key,book,data){if(editions[key]&&safe.test(book)&&data)morph.set(key+'/'+book,data);}
function registerLexicon(data){lexicon=data;}
function loadScript(path,check){
 if(check())return Promise.resolve(check());
 if(pending.has(path))return pending.get(path);
 const p=(window.KerenPortable?.has('scriptures/'+path)?window.KerenPortable.script('scriptures/'+path).then(()=>{const v=check();if(!v)throw Error('Файл не зарегистрирован: '+path);return v;}):new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='scriptures/'+path;s.async=true;
  s.onload=()=>{s.remove();const v=check();v?resolve(v):reject(Error('Файл не зарегистрирован: '+path));};
  s.onerror=()=>{s.remove();reject(Error('Не удалось прочитать файл: '+path));};
  document.head.append(s);
 })).finally(()=>pending.delete(path));
 pending.set(path,p);return p;
}
function load(key){if(!editions[key]||!safe.test(key))return Promise.reject(Error('Издание не найдено'));return loadScript(key+'.js',()=>texts.get(key));}
function loadBook(key,book){if(!editions[key]||!safe.test(key)||!safe.test(book))return Promise.reject(Error('Книга не найдена'));const full=texts.get(key);if(full)return Promise.resolve(full[book]);if(!available(key,book))return Promise.resolve(undefined);return loadScript('books/'+key+'/'+book+'.js',()=>bookTexts.get(key+'/'+book));}
function morphology(key,book){if(!safe.test(key)||!safe.test(book)||!['wlc','rahlfs-lxx','nestle1904'].includes(key))return Promise.resolve(null);return loadScript('morph/'+key+'/'+book+'.js',()=>morph.get(key+'/'+book));}
function lex(){return loadScript('strongs.js',()=>lexicon);}
function normalize(s){return String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/ς/g,'σ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
function matches(text,q,mode='exact'){
 const n=normalize(text),query=normalize(q);if(!query)return false;
 if(mode==='prefix'){const words=n.split(' ');return query.split(' ').every(part=>words.some(w=>w.startsWith(part)));}
 if(mode==='all'){const words=new Set(n.split(' '));return query.split(' ').every(part=>words.has(part));}
 return (' '+n+' ').includes(' '+query+' ');
}
async function search(key,query,{book='',mode='exact'}={}){
 const results=[];if(!normalize(query))return results;
 const corpus=window.KerenPortable?null:await load(key),ordered=books.map(b=>b.id);for(const slug of ordered){
  if((book&&slug!==book)||!available(key,slug))continue;
  const chapters=corpus?corpus[slug]:await loadBook(key,slug);if(!chapters)continue;
  for(const [ch,verses] of Object.entries(chapters))for(const [v,text] of verses)if(matches(text,query,mode))results.push({book:slug,chapter:Number(ch),verse:String(v),text,edition:key});
 }
 return results;
}
function chapterNumbers(key,book){return editions[key]?.books?.[book]?.chapters||[];}
function available(key,book){return !!editions[key]?.books?.[book];}
function title(book){return books.find(b=>b.id===book)?.name||book;}
window.KerenCorpus={books,editions,register,registerBook,registerMorph,registerLexicon,load,loadBook,morphology,lex,search,normalize,matches,chapterNumbers,available,title};
})();
