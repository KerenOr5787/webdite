(() => {
'use strict';
const C=window.KerenCorpus,$=id=>document.getElementById(id);
const E=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
let sequence=0;
function strip(text){return String(text||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();}
function snippet(text,q){const s=strip(text),i=s.toLocaleLowerCase('ru').indexOf(q.toLocaleLowerCase('ru'));const start=Math.max(0,i-75);return(start?'…':'')+s.slice(start,start+245)+(s.length>start+245?'…':'');}
function matched(text,q){const n=C.normalize(text);return C.normalize(q).split(' ').filter(Boolean).every(w=>n.includes(w));}
function result(title,kind,href,desc){const box=E('article','search-result'),a=E('a','',title);a.href=href;box.append(E('span','meta',kind),a);if(desc)box.append(E('p','',desc));return box;}
function records(content){
 const list=[{title:'Страсти по Писанию',kind:'О проекте',href:'#about',text:(window.KEREN_OR_TRANSLATIONS.ru.aboutParagraphs||[]).join(' ')},{title:'Ответы на вопросы',kind:'Ответы на вопросы',href:'#questions',text:'Вопросы о Библии, вере, традиции'},{title:'Библейская викторина',kind:'Раздел',href:'#quiz',text:'Викторина Писания игра вопросы друг'},{title:'Календарь',kind:'Раздел',href:'#calendar',text:'Еврейские праздники шаббат свечи календарь'},{title:'Видеозаписи',kind:'Раздел',href:'#videos',text:'YouTube Telegram видео канал'},{title:'Писания',kind:'Раздел',href:'#scriptures',text:'Библия симфония Танах Септуагинта Синодальный атлас карты греческий иврит'}];
 for(const j of window.KEREN_JOURNALS||[])list.push({title:'Журнал — выпуск № '+j.number,kind:'Архив журнала',href:'#journals?issue='+j.id,text:'Кэрэн Ор Луч Света '+j.date+' '+(j.number===1?'Вдохновлённые Словом Начало бытия человека Факты творения Найдет ли веру на земле Искусство толкования':'Пьер Вальдо Рассеяние народов Точная настройка Искусство толкования')});
 for(const a of content.articles||[])list.push({title:a.title,kind:'Статья',href:'#article-'+a.id,text:[a.author,a.category,a.summary,a.cover?.caption,...a.blocks.flatMap(b=>[b.text,b.attribution,b.caption,b.alt,...(b.images||[]).flatMap(i=>[i.caption,i.alt])])].filter(Boolean).join(' ')});
 for(const v of content.videos||[])list.push({title:v.title,kind:'Видеозапись',href:'#videos?video='+encodeURIComponent(v.id),text:v.description});
 for(const f of content.questions||[])list.push({title:f.title,kind:'Ответ на вопрос',href:'#questions?answer='+encodeURIComponent(f.id),text:[window.KerenContent.questionText(f),window.KerenContent.answerText(f),f.author].filter(Boolean).join(' ')});
 const calendar=window.KerenCalendar;if(calendar){const yr=new Date().getFullYear(),seen=new Set();for(const a of calendar.buildEvents(yr,false)){if(seen.has(a.id))continue;seen.add(a.id);list.push({title:calendar.name(a.id,'ru'),kind:'Календарь',href:'#calendar',text:'Еврейский календарь праздник памятный день'});}}
 return list;
}
function reference(q){return window.KerenRefs?.parse(q)||null;}
async function open(q,content){
 const version=++sequence,out=$('siteSearchResults'),status=$('siteSearchStatus');out.replaceChildren();$('siteSearchTitle').textContent=q?'Поиск: «'+q+'»':'Поиск на сайте';if(!C.normalize(q)){status.textContent='Введите слово или выражение.';return;}
 const hits=records(content).filter(r=>matched(r.title+' '+r.text,q));const ref=reference(q);
 if(ref){out.append(result(C.title(ref.book)+' '+ref.chapter+(ref.verse?':'+ref.verse:''),'Писания',window.KerenRefs.href(ref),'Открыть указанное место.'));}
 if(hits.length){out.append(E('h2','','Материалы сайта'));for(const r of hits)out.append(result(r.title,r.kind,r.href,snippet(r.text,q)));}
 const keys=/\p{Script=Hebrew}/u.test(q)?['wlc']:/\p{Script=Greek}/u.test(q)?['rahlfs-lxx','nestle1904']:/[а-яё]/i.test(q)?['synodal','apocrypha-ru']:[];
 status.textContent='Материалов: '+(hits.length+(ref?1:0))+(keys.length?' · поиск по тексту Писаний…':'');
 let total=0,errors=0;
 if(!ref)for(const key of keys){
  try{const rs=await C.search(key,q,{mode:'exact'});if(version!==sequence)return;total+=rs.length;if(!rs.length)continue;
   out.append(E('h2','',C.editions[key].title+' · '+rs.length+' совпадений'));
   for(const r of rs.slice(0,15))out.append(result(C.title(r.book)+' '+r.chapter+':'+r.verse,'Писания',window.KerenBible.chapterRoute(r.book,r.chapter,r.verse,key),r.text));
   if(rs.length>15){const a=E('a','plain-link','Все совпадения в симфонии');a.href='#scriptures?tab=concordance&edition='+encodeURIComponent(key)+'&q='+encodeURIComponent(q);out.append(a);}
  }catch{errors++;}
 }
 if(version!==sequence)return;
 status.textContent='Материалов: '+(hits.length+(ref?1:0))+' · стихов: '+total+(errors?' · некоторые файлы не загрузились':'');
 if(!hits.length&&!ref&&!total)out.append(E('p','','Ничего не найдено. Попробуйте другое слово, название или форму слова.'));
}
window.KerenSearch={open,records,reference,matched};
})();
