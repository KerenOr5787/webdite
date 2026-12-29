/* Reader and full-text concordance over locally bundled licensed scripture. */
(() => {
'use strict';
const $=id=>document.getElementById(id),C=window.KerenCorpus,BOOKS=C.books,EDITIONS=C.editions;
const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const DEFAULT=['synodal'];
let ready=false,renderId=0,tooltip=null,hoverId=0,detailId=0,lexicon=null,lemmaIndex=null,activeVerse='',activeEndVerse='',concordanceId=0,concordanceResults=[],concordancePage=0;
const bare=s=>(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/ς/g,'σ').replace(/[^\p{L}]+/gu,'');
const RU={
 // Short original Russian dictionary glosses. These are not claimed to cover the whole lexicon.
 'בראשית':'в начале','ראשית':'начало; первая часть','ברא':'творить; создавать','אלהים':'Бог; боги','את':'показатель прямого дополнения','שמים':'небо; небеса','ארץ':'земля; страна','ו':'и','ה':'определённый артикль','ב':'в; посредством','יהוה':'Господь (имя Бога)','אור':'свет','אמר':'сказать','רוח':'дух; ветер; дыхание','מים':'вода','יום':'день','טוב':'добрый; хороший','אדם':'человек; человечество','אלה':'эти','היה':'быть; становиться','נפש':'душа; жизнь; живое существо','חסד':'милость; верность','שלום':'мир; благополучие','מלך':'царь; царствовать','דבר':'слово; дело; говорить','לב':'сердце','חכמה':'мудрость','תורה':'учение; наставление; закон','אהב':'любить','אמת':'истина; верность','שמע':'слушать; слышать',
 'εν':'в; на','αρχη':'начало; власть','αρχην':'начало','ποιεω':'делать; творить','ο':'определённый артикль','θεοσ':'Бог; бог','ουρανοσ':'небо','και':'и; также','γη':'земля; страна','ειμι':'быть; существовать','λογοσ':'слово; речь; смысл','προσ':'к; у; по отношению к','εισ':'в; к','εκ':'из; от','υιοσ':'сын','ανθρωποσ':'человек','αγαπη':'любовь','πιστισ':'вера; доверие; верность','πνευμα':'дух; дыхание','ζωη':'жизнь','φωσ':'свет','κοσμοσ':'мир; порядок','κυριοσ':'Господь; господин','θελημα':'воля; желание','αληθεια':'истина','χαρισ':'благодать; милость','λεγω':'говорить; сказать','εγω':'я','συ':'ты','ου':'не','μη':'не','ιησουσ':'Иисус','χριστοσ':'Христос; Помазанник','πατηρ':'отец','δια':'через; из-за','κατα':'по; согласно; против','δε':'же; но; и','γαρ':'ибо; ведь','ουτοσ':'этот','πασ':'весь; каждый','αγιοσ':'святой','δικαιοσ':'праведный; справедливый','σωτηρια':'спасение','βασιλεια':'царство','ημερα':'день','καρδια':'сердце','γνωσισ':'знание','γινωσκω':'знать; узнавать','λαοσ':'народ','γησ':'земли','θανατοσ':'смерть','ουδε':'и не; даже не','αλλα':'но; однако','ωσ':'как; словно','οτι':'что; потому что','ινα':'чтобы','αδελφοσ':'брат','μαθητησ':'ученик','προφητησ':'пророк','γραφη':'Писание; написанное','νεκροσ':'мёртвый','δουλοσ':'раб; служитель','εργον':'дело; труд','ονομα':'имя','οικοσ':'дом','πολισ':'город'
};
const posGreek={N:'существительное',A:'прилагательное',V:'глагол',Art:'артикль',T:'артикль',Prep:'предлог',P:'местоимение',Conj:'союз',C:'союз',Adv:'наречие',D:'наречие',Pron:'местоимение',Prt:'частица',Part:'частица',I:'вопросительное',R:'относительное местоимение',Interj:'междометие',noun:'существительное',verb:'глагол',adjective:'прилагательное',adj:'прилагательное',article:'артикль',pronoun:'местоимение',pron:'местоимение',preposition:'предлог',prep:'предлог',conjunction:'союз',conj:'союз',adverb:'наречие',adv:'наречие',particle:'частица',part:'частица',numeral:'числительное',interjection:'междометие'};
const features={fem:'женский род',masc:'мужской род',neut:'средний род',sg:'единственное число',pl:'множественное число',nom:'именительный падеж',gen:'родительный падеж',dat:'дательный падеж',acc:'винительный падеж',voc:'звательный падеж',pres:'настоящее время',aor:'аорист',impf:'имперфект',perf:'перфект',fut:'будущее время',act:'действительный залог',mid:'средний залог',pass:'страдательный залог',ind:'изъявительное наклонение',subj:'сослагательное наклонение',imp:'повелительное наклонение',inf:'инфинитив',ptcp:'причастие',dual:'двойственное число'};
function morphology(code,lang){
 if(!code)return 'Морфология не указана';
 if(lang==='he'){
 const map={N:'существительное',V:'глагол',A:'прилагательное',Adj:'прилагательное',Prep:'предлог',Conj:'союз',Art:'артикль',T:'частица',P:'местоимение',Pron:'местоимение',Adv:'наречие',S:'суффикс',D:'наречие',DirObjM:'маркер прямого дополнения',Neg:'отрицательная частица',Int:'вопросительная частица',Num:'числительное'};
 return code.split(/\s*[|,]\s*/).map(piece=>{
 const [p,...rest]=piece.split('-'),f=rest.join('-');let out=map[p]||'форма';
 if(['N','A'].includes(p)){if(f.startsWith('f'))out+=', женский род';if(f.startsWith('m'))out+=', мужской род';if(f.includes('s'))out+=', ед. число';if(f.includes('p'))out+=', мн. число';}
 if(p==='V'){const verbs={Qal:'qal',Nifal:'nifal',Piel:'piel',Pual:'pual',Hifil:'hifil',Hofal:'hofal',Hitpael:'hitpael',Perf:'перфект',Imperf:'имперфект',Imper:'повелительное',Inf:'инфинитив',Part:'причастие'};out+=[...rest].filter(s=>verbs[s]).map(s=>', '+verbs[s]).join('');}
 return out;
 }).join(' + ');
 }
 const modern=code.split(/[-\s]+/),p=modern[0],f=modern.slice(1).join(' ');
 if(/^[A-Z0-9-]{8,}$/.test(code)){
 const pos=code.startsWith('RA')?'артикль':code[0]==='N'?'существительное':code[0]==='V'?'глагол':code[0]==='A'?'прилагательное':code[0]==='R'?'местоимение':code[0]==='P'?'предлог':code[0]==='C'?'союз':code[0]==='D'?'наречие':'морфологическая форма';
 return pos;
 }
 let out=code.startsWith('proper noun')?'имя собственное':posGreek[p]||'морфологическая форма',extras=modern.slice(1).map(x=>features[x]).filter(Boolean);
 if(!extras.length&&/^[NGDAV][MFN][SP]$/.test(f)){const ca={N:'именительный',G:'родительный',D:'дательный',A:'винительный',V:'звательный'},g={M:'мужской',F:'женский',N:'средний'};extras=[ca[f[0]]+' падеж',g[f[1]]+' род',f[2]==='S'?'ед. число':'мн. число'];}
 return [out,...extras].join(', ');
}
function strongKey(s,lang){let m=String(s||'').match(/([HG])?0*(\d+)/i);return m?(m[1]?.toUpperCase()||(lang==='he'?'H':'G'))+m[2]:'';}
function wordInfo(w,lang){
 const [surface,code,strong,sourceLemma]=w;
 let key=strongKey(strong,lang);if(!key&&sourceLemma&&lexicon){if(!lemmaIndex){lemmaIndex=new Map();for(const [k,v] of Object.entries(lexicon)){const l=k[0]+bare(v[0]);if(lemmaIndex.has(l))lemmaIndex.set(l,'');else lemmaIndex.set(l,k);}}key=lemmaIndex.get((lang==='he'?'H':'G')+bare(sourceLemma))||'';}const entry=lexicon?.[key],lemma=sourceLemma||entry?.[0]||'',ru=RU[bare(lemma)]||RU[bare(surface)];
 return {form:surface,lemma,trans:entry?.[1]||'',pos:morphology(code,lang),raw:code,strong:key,gloss:ru||entry?.[2]||'',translated:!!ru};
}
function fillInfo(dest,w,lang){
 const i=wordInfo(w,lang);dest.replaceChildren(make('strong','',i.form));
 if(i.lemma)dest.append(make('div','','Лемма: '+i.lemma+(i.trans?' · '+i.trans:'')));
 dest.append(make('div','',i.pos));
 if(i.gloss)dest.append(make('div','',(i.translated?'Значение: ':'Значение (EN, Strong): ')+i.gloss));else dest.append(make('div','','Краткое значение не найдено в локальном словаре.'));
 if(i.raw||i.strong)dest.append(make('small','muted',[i.raw,i.strong?'Strong '+i.strong:''].filter(Boolean).join(' · ')));
}
async function showTooltip(btn,w,lang){
 if(window.matchMedia&&!window.matchMedia('(hover: hover)').matches)return;
 if(!tooltip){tooltip=make('div','word-tooltip');tooltip.setAttribute('role','tooltip');document.body.append(tooltip);}
 const id=++hoverId;fillInfo(tooltip,w,lang);tooltip.hidden=false;
 const position=()=>{const r=btn.getBoundingClientRect(),t=tooltip.getBoundingClientRect();tooltip.style.left=Math.max(12,Math.min(r.left,innerWidth-t.width-12))+'px';tooltip.style.top=Math.max(12,r.bottom+t.height+12<innerHeight?r.bottom+8:r.top-t.height-8)+'px';};
 position();if(!lexicon){try{lexicon=await C.lex();if(id===hoverId&&!tooltip.hidden){fillInfo(tooltip,w,lang);position();}}catch{}}
}
function hideTooltip(){hoverId++;if(tooltip)tooltip.hidden=true;}
async function wordDetails(w,lang,key){
 hideTooltip();const d=$('wordDetail'),id=++detailId;d.hidden=false;
 const draw=()=>{fillInfo(d,w,lang);const close=make('button','secondary word-close','Закрыть');close.type='button';close.onclick=()=>{detailId++;d.hidden=true;};d.prepend(close);};
 draw();try{lexicon=await C.lex();if(id!==detailId||d.hidden)return;draw();}catch{}
 if(id!==detailId||d.hidden)return;
 const i=wordInfo(w,lang),a=make('a','plain-link','Найти эту форму в симфонии');a.href='#scriptures?tab=concordance&edition='+encodeURIComponent(key)+'&q='+encodeURIComponent(i.form);d.append(a);
 if(i.strong||i.lemma){const link=make('a','status','Словарь оригинала ↗');link.href='https://openscriptorium.org/search?q='+encodeURIComponent(i.strong||i.lemma);link.target='_blank';link.rel='noopener noreferrer';d.append(link);}
 if(window.innerWidth>850)d.scrollIntoView({block:'nearest'});
}
function wordButton(w,lang,key){
 const btn=make('button','bible-word',w[0]);btn.type='button';
 btn.addEventListener('mouseenter',()=>showTooltip(btn,w,lang));btn.addEventListener('mouseleave',hideTooltip);btn.addEventListener('focus',()=>showTooltip(btn,w,lang));btn.addEventListener('blur',hideTooltip);btn.onclick=()=>wordDetails(w,lang,key);
 const loc=window.KerenGeo?.original(w[3],w[0],current());if(!loc)return btn;
 const group=make('span','geo-word-group');const pin=make('a','geo-word-pin','⌖');pin.href=window.KerenGeo.href(loc);pin.title='Показать на карте: '+loc.name;pin.setAttribute('aria-label',pin.title);group.append(btn,pin);return group;
}
function renderVerses(target,verses,lang,key,wr={}){
 target.replaceChildren();
 for(const [label,body] of verses){
  const p=make('p','bible-verse');p.lang=lang;if(lang==='he')p.dir='rtl';p.dataset.verse=label;
  if(isSelected(label))p.classList.add('verse-selected');
  p.append(make('sup','verse-num',label));
  const words=wr[label]||[];
  if(words.length){
   let at=0,matched=true;const parts=[];
   for(const w of words){const index=body.indexOf(w[0],at);if(index<at||!w[0]){matched=false;break;}parts.push(body.slice(at,index),w);at=index+w[0].length;}
   if(matched){parts.push(body.slice(at));for(const x of parts)p.append(typeof x==='string'?document.createTextNode(x):wordButton(x,lang,key));}
   else{p.append(document.createTextNode(body));const row=make('span','word-token-row');row.setAttribute('aria-label','Разбор слов');for(const w of words)row.append(wordButton(w,lang,key),document.createTextNode(' '));p.append(row);}
  }else if(lang==='ru'&&window.KerenGeo)window.KerenGeo.append(p,body||'—',current());else p.append(document.createTextNode(body||'—'));
  target.append(p);
 }
}
function current(){return $('bibleBook').value||'genesis';}
function checked(){return [...$('bibleEditions').querySelectorAll('input:checked')].map(i=>i.value).filter(k=>EDITIONS[k]);}
function setChecked(keys){for(const i of $('bibleEditions').querySelectorAll('input[type=checkbox]'))i.checked=keys.includes(i.value);}
function buildChapters(ch=1){
 const book=current(),keys=checked(),num=new Set();
 for(const k of keys.length?keys:Object.keys(EDITIONS))for(const c of C.chapterNumbers(k,book))num.add(c);
 if(!num.size)for(const k of Object.keys(EDITIONS))for(const c of C.chapterNumbers(k,book))num.add(c);
 const numbers=[...num].sort((a,b)=>a-b),sel=$('bibleChapter');sel.replaceChildren();
 for(const n of numbers){const o=make('option','',n);o.value=String(n);sel.append(o);}
 sel.value=String(numbers.includes(Number(ch))?Number(ch):numbers[0]||1);updatePager();
}
function updatePager(){$('biblePrev').disabled=$('bibleChapter').selectedIndex<=0;$('bibleNext').disabled=$('bibleChapter').selectedIndex>=$('bibleChapter').options.length-1;}
// Align by exact source verse label, never by array position (numbering can differ).
function alignVerses(entries){
 const indexed=entries.map(entry=>new Map((entry.verses||[]).map(v=>[String(v[0]),v[1]])));
 const labels=[...new Set(indexed.flatMap(m=>[...m.keys()]))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
 return labels.map(label=>({label,cells:indexed.map(m=>m.has(label)?m.get(label):null)}));
}
function isSelected(v){return !!activeVerse&&(String(v)===String(activeVerse)||(activeEndVerse&&parseInt(v)>=parseInt(activeVerse)&&parseInt(v)<=parseInt(activeEndVerse)));}
function showVerse(){
 if(!activeVerse)return;
 const marker=[...$('bibleText').querySelectorAll('[data-verse]')].find(e=>String(e.dataset.verse)===String(activeVerse));marker?.scrollIntoView({block:'center',behavior:'auto'});
}
function makeAlignedTable(entries){
 const table=make('table','bible-parallel');table.style.setProperty('--columns',entries.length);
 const head=make('thead'),header=make('tr'),num=make('th','bible-number','Стих');num.scope='col';header.append(num);
 for(const e of entries){const h=make('th','edition-heading',e.ed.title);h.scope='col';if(e.error)h.append(make('small','status','Файл не загрузился'));else if(!e.verses)h.append(make('small','status','Нет главы'));header.append(h);}
 head.append(header);table.append(head);const body=make('tbody');
 for(const row of alignVerses(entries)){
  const tr=make('tr','verse-row');tr.dataset.verse=row.label;if(isSelected(row.label))tr.classList.add('verse-selected');
  const n=make('th','bible-number',row.label);n.scope='row';tr.append(n);
  row.cells.forEach((text,i)=>{
   const e=entries[i],td=make('td','bible-cell');td.dataset.edition=e.key;td.append(make('span','mobile-edition',e.ed.title));
   if(text===null){const missing=make('p','bible-missing','—');missing.setAttribute('aria-label','В данном издании нет стиха с таким номером');td.append(missing);}
   else{const verse=make('div');renderVerses(verse,[[row.label,text]],e.ed.lang,e.key,e.words||{});td.append(...verse.childNodes);}
   tr.append(td);
  });
  body.append(tr);
 }
 table.append(body);return table;
}
// Keep verse text as genuine text nodes: no table cells, artificial inter-verse
// newlines, or morphology duplicates. Copying uses the source strings, not markup.
function cleanVerseText(text){return String(text??'').replace(/\s+/gu,' ').trim();}
function continuousChapterText(verses){return (verses||[]).map(v=>cleanVerseText(v[1])).filter(Boolean).join(' ');}
async function copyChapter(text,notice){
 try{
  if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');
  await navigator.clipboard.writeText(text);
  notice.textContent='Текст главы скопирован без номеров стихов.';
 }catch{
  // Clipboard API can be restricted on file:// or by browser permissions.
  const field=make('textarea','bible-copy-fallback');field.value=text;field.readOnly=true;
  notice.replaceChildren('Выделите и скопируйте текст вручную:',field);
  field.focus();field.select();
 }
}
function makeContinuousText(entries){
 const container=make('div','bible-continuous-list');
 for(const entry of entries){
  const section=make('section','bible-continuous-edition');
  const bar=make('div','bible-continuous-heading'),title=make('h3','',entry.ed.title);
  bar.append(title);section.append(bar);
  if(!entry.verses?.length){
   section.append(make('p','status',entry.error?'Файл не загрузился.':'В этом издании нет такой главы.'));
   container.append(section);continue;
  }
  const button=make('button','secondary bible-copy-chapter','Копировать главу без номеров');
  button.type='button';button.title='Скопировать текст главы без номеров стихов';button.setAttribute('aria-label','Копировать главу без номеров стихов — '+entry.ed.title);
  const notice=make('div','bible-copy-notice');notice.setAttribute('role','status');
  bar.append(button);section.append(notice);button.onclick=()=>copyChapter(continuousChapterText(entry.verses),notice);
  const paragraph=make('p','bible-continuous-text');paragraph.lang=entry.ed.lang;paragraph.dir=entry.ed.lang==='he'?'rtl':'ltr';
  let first=true;
  for(const [label,body] of entry.verses){
   const value=cleanVerseText(body);if(!value)continue;
   if(!first)paragraph.append(document.createTextNode(' '));first=false;
   const span=make('span','bible-inline-verse');span.dataset.verse=label;
   if(isSelected(label))span.classList.add('verse-selected');
   const number=make('sup','verse-num',label);span.append(number,document.createTextNode(' '));
   // Geographic links still work in the simple reading view.
   if(entry.ed.lang==='ru'&&window.KerenGeo)window.KerenGeo.append(span,value,current());else span.append(document.createTextNode(value));
   paragraph.append(span);
  }
  // Normalize whitespace only when copying a selection within this single edition.
  // Keep the visible verse numbers for ordinary selection; the chapter button omits them.
  paragraph.addEventListener('copy',e=>{
   const selection=window.getSelection();if(!selection||selection.isCollapsed||!e.clipboardData||!paragraph.contains(selection.anchorNode)||!paragraph.contains(selection.focusNode))return;
   const text=cleanVerseText(selection.toString());if(!text)return;
   e.clipboardData.setData('text/plain',text);e.preventDefault();
  });
  section.append(paragraph);container.append(section);
 }
 return container;
}
let textSize=100,viewMode='columns';
function applyTextSettings(){
 $('bibleText').style.setProperty('--verse-scale',textSize/100);$('bibleText').dataset.mode=viewMode;
 $('bibleScrollHint').hidden=viewMode!=='columns';
 $('bibleSizeLabel').textContent=textSize+'%';$('bibleSmaller').disabled=textSize<=90;$('bibleLarger').disabled=textSize>=180;$('bibleViewMode').value=viewMode;
}
function setTextSize(n){textSize=Math.max(90,Math.min(180,Math.round(n/10)*10));try{localStorage.setItem('kerenBibleSize',String(textSize));}catch{}applyTextSettings();}
async function render(){
 const id=++renderId,book=current(),ch=Number($('bibleChapter').value)||1,grid=$('bibleText'),status=$('bibleStatus'),keys=checked();
 updatePager();hideTooltip();detailId++;$('wordDetail').hidden=true;grid.replaceChildren();applyTextSettings();
 if(!keys.length){status.textContent='Выберите хотя бы одно издание.';return;}
 status.textContent=C.title(book)+' · глава '+ch+' · загрузка из локальной библиотеки…';
 const entries=await Promise.all(keys.map(async key=>{
  const ed=EDITIONS[key],entry={key,ed,verses:null,words:null,error:false};
  if(!C.chapterNumbers(key,book).includes(ch))return entry;
  try{const data=await C.loadBook(key,book);entry.verses=data?.[ch]||null;if(!entry.verses)throw Error('Нет главы в файле');}
  catch{entry.error=true;return entry;}
  if(viewMode!=='continuous'&&['wlc','rahlfs-lxx','nestle1904'].includes(key)){
   try{const words=await C.morphology(key,book);entry.words=words?.[ch]||null;}catch{}
  }
  return entry;
 }));
 if(id!==renderId)return;
 const errors=entries.filter(e=>e.error).length;
 if(entries.some(e=>e.verses?.length))grid.append(viewMode==='continuous'?makeContinuousText(entries):makeAlignedTable(entries));
 else grid.append(make('p','status','Этой главы нет в выбранных изданиях или файл не загрузился.'));
 if(errors){const retry=make('button','secondary','Повторить загрузку');retry.type='button';retry.onclick=render;grid.append(retry);}
 status.textContent=C.title(book)+' · глава '+ch+(errors?' · не удалось открыть некоторые файлы. Проверьте, что весь архив распакован.':' · локальная библиотека');
 for(const entry of entries){const meta=entry.ed.books[book];if(!meta?.sourceLabel)continue;const source=make('div','status');if(meta.sourceUrl){const a=make('a','plain-link',meta.sourceLabel);a.href=meta.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';source.append(a);}else source.textContent=meta.sourceLabel;if(meta.sourceNote)source.append(document.createTextNode(' · '+meta.sourceNote));status.append(source);}showVerse();
}
function chapterRoute(b,c,v,key){const p=new URLSearchParams({book:b,chapter:String(c)});if(v)p.set('verse',String(v));if(key)p.set('edition',key);return '#scriptures?'+p;}
function setTab(tab){
 const reader=tab==='reader',search=tab==='concordance',atlas=tab==='atlas';if(!reader){detailId++;$('wordDetail').hidden=true;} $('scriptureReader').hidden=!reader;$('concordancePanel').hidden=!search;$('atlasPanel').hidden=!atlas;
 for(const [id,on] of [['readerTab',reader],['concordanceTab',search],['atlasTab',atlas]]){$(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on));}
}
function concordanceBooks(){
 const ed=$('concordanceEdition').value,sel=$('concordanceBook'),prev=sel.value;sel.replaceChildren();
 const all=make('option','','Все книги издания');all.value='';sel.append(all);
 for(const book of BOOKS.filter(b=>C.available(ed,b.id))){const o=make('option','',book.name);o.value=book.id;sel.append(o);}sel.value=BOOKS.some(b=>b.id===prev&&C.available(ed,prev))?prev:'';
}
function showConcordancePage(){
 const out=$('concordanceResults');out.replaceChildren();const n=concordanceResults.length,per=50,pages=Math.max(1,Math.ceil(n/per));
 const start=concordancePage*per,end=Math.min(start+per,n);$('concordanceCount').textContent=n?'Найдено: '+n+' · показано '+(start+1)+'–'+end:'Совпадений не найдено.';
 for(const r of concordanceResults.slice(start,end)){
 const a=make('a','verse-result-ref',C.title(r.book)+' '+r.chapter+':'+r.verse);a.href=chapterRoute(r.book,r.chapter,r.verse,r.edition);const li=make('article','verse-result');const copy=make('p');if(window.KerenGeo&&EDITIONS[r.edition]?.lang==='ru')window.KerenGeo.append(copy,r.text,r.book);else copy.textContent=r.text;li.append(a,copy);out.append(li);}
 $('concordancePager').hidden=pages<=1;$('concordancePrev').disabled=concordancePage===0;$('concordanceNext').disabled=concordancePage+1>=pages;$('concordancePage').textContent=(concordancePage+1)+' / '+pages;
}
async function runConcordance(){
 const id=++concordanceId,q=$('concordanceQuery').value.trim();if(!q)return;const ed=$('concordanceEdition').value,book=$('concordanceBook').value,mode=$('concordanceMode').value;
 $('concordanceCount').textContent='Поиск во всех стихах выбранного издания…';$('concordanceResults').replaceChildren();$('concordancePager').hidden=true;
 try{const rows=await C.search(ed,q,{book,mode});if(id!==concordanceId)return;concordanceResults=rows;concordancePage=0;showConcordancePage();}
 catch{if(id===concordanceId)$('concordanceCount').textContent='Файл издания не найден. Распакуйте весь архив.';}
}
function addEdition(key){
 const ed=EDITIONS[key],label=make('label'),check=make('input');check.type='checkbox';check.value=key;check.checked=DEFAULT.includes(key);label.append(check,document.createTextNode(' '+ed.title));$('bibleEditions').append(label);
 const o=make('option','',ed.title);o.value=key;$('concordanceEdition').append(o);
}
function init(){
 if(ready)return;ready=true;
 try{const value=Number(localStorage.getItem('kerenBibleSize'));if(value>=90&&value<=180)textSize=value;const mode=localStorage.getItem('kerenBibleView');if(['columns','stacked','continuous'].includes(mode))viewMode=mode;}catch{}
 $('bibleSmaller').onclick=()=>setTextSize(textSize-10);$('bibleLarger').onclick=()=>setTextSize(textSize+10);$('bibleSizeReset').onclick=()=>setTextSize(100);
 $('bibleViewMode').onchange=()=>{const old=viewMode;viewMode=$('bibleViewMode').value;try{localStorage.setItem('kerenBibleView',viewMode);}catch{}if(old==='continuous'||viewMode==='continuous')render();else applyTextSettings();};applyTextSettings();
 const select=$('bibleBook');for(const [group,label] of [['ot','Ветхий Завет / Танах'],['nt','Новый Завет'],['extra','Дополнительные книги и редакции'],['apocrypha','Апокрифы']]){
 const og=make('optgroup');og.label=label;for(const b of BOOKS.filter(b=>b.group===group)){const o=make('option','',b.name);o.value=b.id;og.append(o);}select.append(og);}
 $('bibleEditions').replaceChildren(make('legend','','Издания'));
 for(const k of Object.keys(EDITIONS))addEdition(k);
 select.value='genesis';buildChapters();
 function adaptEditions(){const b=BOOKS.find(x=>x.id===current()),keys=checked();if(!b)return;if(!keys.some(k=>C.available(k,b.id))){const fallback=Object.keys(EDITIONS).filter(k=>C.available(k,b.id));const preferred=fallback.find(k=>EDITIONS[k].lang==='ru')||fallback[0];if(preferred){setChecked([preferred]);return;}}if(b?.group==='nt'&&(keys.includes('wlc')||keys.includes('rahlfs-lxx')))setChecked([...keys.filter(k=>!['wlc','rahlfs-lxx'].includes(k)),'nestle1904']);else if(b?.group==='ot'&&keys.includes('nestle1904'))setChecked([...keys.filter(k=>k!=='nestle1904'),'wlc','rahlfs-lxx']);else if(keys.includes('apocrypha-ru')&&!C.available('apocrypha-ru',b.id))setChecked(keys.filter(k=>k!=='apocrypha-ru'));}
 select.onchange=()=>{activeVerse='';activeEndVerse='';adaptEditions();buildChapters();render();};
 $('bibleChapter').onchange=()=>{activeVerse='';activeEndVerse='';render();};$('biblePrev').onclick=()=>{if($('bibleChapter').selectedIndex>0){$('bibleChapter').selectedIndex--;activeVerse='';activeEndVerse='';render();}};$('bibleNext').onclick=()=>{if($('bibleChapter').selectedIndex<$('bibleChapter').options.length-1){$('bibleChapter').selectedIndex++;activeVerse='';activeEndVerse='';render();}};
 $('bibleEditions').onchange=()=>{buildChapters(Number($('bibleChapter').value));render();};
 $('readerTab').onclick=()=>{location.hash=chapterRoute(current(),$('bibleChapter').value);};$('concordanceTab').onclick=()=>{location.hash='#scriptures?tab=concordance';};$('atlasTab').onclick=()=>{location.hash='#scriptures?tab=atlas';};
 $('concordanceEdition').value='synodal';concordanceBooks();$('concordanceEdition').onchange=concordanceBooks;$('concordanceForm').onsubmit=e=>{e.preventDefault();runConcordance();};
 $('concordancePrev').onclick=()=>{concordancePage--;showConcordancePage();};$('concordanceNext').onclick=()=>{concordancePage++;showConcordancePage();};

 window.addEventListener('scroll',hideTooltip,{passive:true});window.addEventListener('resize',hideTooltip);
}
function open(params=new URLSearchParams()){
 init();if(params.get('tab')==='atlas'){setTab('atlas');window.KerenAtlas.open(params.get('map'),params.get('place'));return;}if(params.get('tab')==='concordance'){setTab('concordance');if(EDITIONS[params.get('edition')])$('concordanceEdition').value=params.get('edition');concordanceBooks();if(params.has('q')){$('concordanceQuery').value=params.get('q');runConcordance();}return;}
 setTab('reader');const b=params.get('book'),key=params.get('edition');if(b&&BOOKS.some(x=>x.id===b))$('bibleBook').value=b;
 if(key&&EDITIONS[key]&&C.available(key,current()))setChecked([...new Set([key,...checked().filter(k=>C.available(k,current()))])]);else if(key&&b&&!checked().some(k=>C.available(k,current()))){const available=Object.keys(EDITIONS).filter(k=>C.available(k,current()));setChecked([available.find(k=>EDITIONS[k].lang==='ru')||available[0]].filter(Boolean));}else if(b){const keys=checked(),group=BOOKS.find(x=>x.id===current())?.group;if(group==='nt'&&keys.some(k=>['wlc','rahlfs-lxx'].includes(k)))setChecked([...keys.filter(k=>!['wlc','rahlfs-lxx'].includes(k)),'nestle1904']);else if(group==='ot'&&keys.includes('nestle1904'))setChecked([...keys.filter(k=>k!=='nestle1904'),'wlc','rahlfs-lxx']);}
 if(!checked().some(k=>C.available(k,current()))){const available=Object.keys(EDITIONS).filter(k=>C.available(k,current()));const preferred=available.find(k=>EDITIONS[k].lang==='ru')||available[0];if(preferred)setChecked([preferred]);}else if(b&&checked().includes('apocrypha-ru')&&!C.available('apocrypha-ru',current()))setChecked(checked().filter(k=>k!=='apocrypha-ru'));
 activeVerse=params.get('verse')||'';activeEndVerse=params.get('end')||'';buildChapters(params.get('chapter')||$('bibleChapter').value||1);render();
}
window.KerenBible={open,books:BOOKS,morphology,wordInfo,chapterRoute,alignVerses};
})();
