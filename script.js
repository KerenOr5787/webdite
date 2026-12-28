'use strict';
const C=window.KerenCalendar;
const $=id=>document.getElementById(id);
const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;};
const load=(key,def)=>{try{return JSON.parse(localStorage.getItem('kerenOrV3.'+key))??def;}catch{return def;}};
const save=(key,val)=>{try{localStorage.setItem('kerenOrV3.'+key,JSON.stringify(val));return true;}catch{return false;}};
const cities=[
 {id:'Jerusalem',names:['Иерусалим','ירושלים','Jerusalem','Єрусалим'],lat:31.769,lon:35.216,tz:'Asia/Jerusalem',country:'IL',b:40},
 {id:'Tel Aviv',names:['Тель-Авив','תל אביב','Tel Aviv','Тель-Авів'],lat:32.0853,lon:34.7818,tz:'Asia/Jerusalem',country:'IL',b:20},
 {id:'Haifa',names:['Хайфа','חיפה','Haifa','Хайфа'],lat:32.794,lon:34.9896,tz:'Asia/Jerusalem',country:'IL',b:30},
 {id:'Beersheba',names:['Беэр-Шева','באר שבע','Beersheba','Беер-Шева'],lat:31.25,lon:34.79,tz:'Asia/Jerusalem',country:'IL',b:20},
 {id:'Fastiv',names:['Фастов','פאסטיב','Fastiv','Фастів'],lat:50.0767,lon:29.9177,tz:'Europe/Kyiv',country:'UA'},
 {id:'Kyiv',names:['Киев','קייב','Kyiv','Київ'],lat:50.4501,lon:30.5234,tz:'Europe/Kyiv',country:'UA'},
 {id:'New York',names:['Нью-Йорк','ניו יורק','New York','Нью-Йорк'],lat:40.7128,lon:-74.006,tz:'America/New_York',country:'US'},
 {id:'London',names:['Лондон','לונדון','London','Лондон'],lat:51.5072,lon:-0.1276,tz:'Europe/London',country:'GB'},
 {id:'Berlin',names:['Берлин','ברלין','Berlin','Берлін'],lat:52.52,lon:13.405,tz:'Europe/Berlin',country:'DE'},
 {id:'Paris',names:['Париж','פריז','Paris','Париж'],lat:48.8566,lon:2.3522,tz:'Europe/Paris',country:'FR'}
];
const lang='ru';
const idx=()=>({ru:0,he:1,en:2,uk:3}[lang]);
const t=k=>window.KEREN_OR_TRANSLATIONS[lang]?.[k]??window.KEREN_OR_TRANSLATIONS.ru[k]??k;
let city=load('city',null);if(!city?.tz||!Number.isFinite(city.lat)||!Number.isFinite(city.lon))city=null;
try{if(city)C.civilToday(city.tz);}catch{city=null;}
let region=load('region','diaspora'),candle=load('candle','auto'),endMethod=load('end','stars');
if(!['il','diaspora'].includes(region))region='diaspora';
const israel=()=>region==='il';
const currentZone=()=>city?.tz||Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
let today=C.civilToday(currentZone()),selected=C.key(today),view=C.date(today.getUTCFullYear(),today.getUTCMonth(),1);
let locKey='',timeKey='',requestId=0,searchId=0,controller=null,lastTimes=null,shabbatDate=null;
function cityLabel(c){return c.id==='location'?t('localPosition'):c.names?.[idx()]||c.label||c.id;}
function applyLanguage(){
 document.documentElement.lang=lang;document.documentElement.dir=lang==='he'?'rtl':'ltr';
 $('mainNav').setAttribute('aria-label',t('navHome'));
 document.title='קרן אור — Кэрэн Ор · Луч Света';
 document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));
 document.querySelectorAll('[data-i18n-title]').forEach(el=>el.title=t(el.dataset.i18nTitle));
 $('aboutCopy').replaceChildren(...t('aboutParagraphs').map(text=>{const p=make('p');p.innerHTML=text;return p;}));
 $('citySearch').placeholder=t('cityPlaceholder');
 $('prevMonth').setAttribute('aria-label',t('previousMonth'));$('nextMonth').setAttribute('aria-label',t('nextMonth'));
 $('resizeHandle').setAttribute('aria-label',t('panelWidth'));$('calendarGrid').setAttribute('aria-label',t('calendarTitle'));
 for(const sel of [$('candleSelect'),$('endSelect')])for(const opt of sel.options)if(/^\d+$/.test(opt.value)&&!opt.dataset.i18n)opt.textContent=opt.value+' '+t('minutes');
 $('cityResults').hidden=true;$('locationStatus').textContent=locKey?t(locKey):'';
 renderCity();renderCalendar();renderHoliday();renderTimes();
}
function renderCity(){
 $('cityName').textContent=city?cityLabel(city):t('cityNotChosen');$('zoneName').textContent=city?.tz||'';
}
function setCity(newCity){
 city=newCity;save('city',city);today=C.civilToday(currentZone());selected=C.key(today);view=C.date(today.getUTCFullYear(),today.getUTCMonth(),1);
 renderCity();renderCalendar();renderHoliday();loadTimes();
}
function setLoc(key){locKey=key;$('locationStatus').textContent=key?t(key):'';}
function renderCalendar(){
 const grid=$('calendarGrid');grid.replaceChildren();
 const first=view,days=C.date(first.getUTCFullYear(),first.getUTCMonth()+1,0).getUTCDate(),last=C.add(first,days-1);
 $('monthTitle').textContent=C.format(first,lang,{month:'long',year:'numeric'});
 const h1=C.heb(first),h2=C.heb(last);
 $('hebrewRange').textContent=C.monthName(h1.month,lang)+(h1.year===h2.year?'':' '+h1.year)+' — '+C.monthName(h2.month,lang)+' '+h2.year;
 if(h1.month===h2.month)$('hebrewRange').textContent=C.monthName(h1.month,lang)+' '+h1.year;
 const weekStart=lang==='he'?0:1;
 for(let i=0;i<7;i++){let d=C.date(2024,0,7+(i+weekStart)%7);grid.append(make('div','weekday',C.format(d,lang,{weekday:'short'})));}
 const offset=(C.weekday(first)-weekStart+7)%7;
 const start=C.add(first,-offset),count=Math.ceil((days+offset)/7)*7;
 for(let i=0;i<count;i++){
  const d=C.add(start,i),k=C.key(d),h=C.heb(d),events=C.eventsOn(d,israel());
  const b=make('button','day');b.type='button';b.dataset.date=k;
  if(d.getUTCMonth()!==first.getUTCMonth())b.classList.add('outside');
  if(C.weekday(d)===6)b.classList.add('saturday');
  if(k===C.key(today))b.classList.add('today');
  if(h.day===1)b.classList.add('new-month');
  if(events.length)b.classList.add('holiday');
  if(k===selected){b.classList.add('selected');b.setAttribute('aria-pressed','true');}else b.setAttribute('aria-pressed','false');
  b.append(make('span','greg',d.getUTCDate()),make('span','hebrew-day',C.shortHeb(d,lang)));
  if(events.length)b.append(make('span','flag','●'));
  const desc=[C.format(d,lang),C.hebText(d,lang),...events.map(e=>C.name(e.id,lang))].join(' · ');
  b.title=desc;b.setAttribute('aria-label',desc);
  b.addEventListener('click',()=>{selected=k;renderCalendar();grid.querySelector('[data-date="'+k+'"]')?.focus({preventScroll:true});});grid.append(b);
 }
 const d=C.fromKey(selected),details=$('dayDetails');details.replaceChildren(make('strong','',C.format(d,lang,{weekday:'long',day:'numeric',month:'long',year:'numeric'})),make('div','',C.hebText(d,lang)));
 if(C.weekday(d)===6)details.append(make('div','',t('shabbatDay')));
 for(const e of C.eventsOn(d,israel()))details.append(make('div','',C.name(e.id,lang)));
}
function moveMonth(delta){view=C.date(view.getUTCFullYear(),view.getUTCMonth()+delta,1);selected=C.key(view);renderCalendar();}
function renderHoliday(){
 const box=$('nextHoliday'),minor=$('minorHoliday');box.replaceChildren();minor.replaceChildren();
 const {current,major,other}=C.holidaySummary(today,israel());
 if(current.length)box.append(make('p','holiday-current',current.map(e=>C.name(e.id,lang)+' · '+C.format(e.start,lang)).join('; ')+' — сейчас'));
 if(major){box.append(make('strong','holiday-title',C.name(major.id,lang)),make('div','countdown',C.daysText(C.diff(major.start,today),lang)),make('span','holiday-date',C.format(major.start,lang)+' · '+C.hebText(major.start,lang)));}
 if(other.length){minor.append(make('h4','','Другие праздники и памятные даты'));for(const e of other){const row=make('div','minor-holiday-row'),copy=make('div');copy.append(make('strong','',C.name(e.id,lang)),make('small','',C.format(e.start,lang)+' · '+C.hebText(e.start,lang)));row.append(copy,make('span','minor-days',C.daysText(C.diff(e.start,today),lang)));minor.append(row);}}
}
function fridayFor(d){const w=C.weekday(d);return C.add(d,w===6?-1:(5-w+7)%7);}
function timeText(item){if(!item||!city)return '—';return new Intl.DateTimeFormat(C.locales[lang],{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:city.tz}).format(new Date(item.date));}
function renderTimes(){
 $('shabbatDate').textContent=shabbatDate?C.format(shabbatDate,lang,{day:'numeric',month:'short'})+' – '+C.format(C.add(shabbatDate,1),lang,{day:'numeric',month:'short'}):'';
 $('candleTime').textContent=timeText(lastTimes?.candle);$('endTime').textContent=timeText(lastTimes?.end);
 const st=$('timeStatus');st.replaceChildren(make('span','',timeKey?t(timeKey):''));
 if(timeKey==='timeUnavailable'){st.append(document.createTextNode(' '));const b=make('button','secondary',t('retry'));b.type='button';b.onclick=()=>loadTimes();st.append(b);}
}
async function fetchTimes(friday,signal){
 const params=new URLSearchParams({cfg:'json',geo:'pos',latitude:city.lat,longitude:city.lon,tzid:city.tz,gy:friday.getUTCFullYear(),gm:friday.getUTCMonth()+1,gd:friday.getUTCDate(),leyning:'off',i:israel()?'on':'off',b:candle==='auto'?(city.b??(city.country==='IL'?20:18)):candle});
 if(endMethod==='stars')params.set('M','on');else params.set('m',endMethod);
 const res=await fetch('https://www.hebcal.com/shabbat?'+params,{signal});if(!res.ok)throw Error('Hebcal '+res.status);
 const data=await res.json(),items=data.items??[];
 return {candle:items.find(i=>i.category==='candles'&&i.date?.slice(0,10)===C.key(friday)),end:items.find(i=>i.category==='havdalah'&&i.date?.slice(0,10)===C.key(C.add(friday,1)))};
}
async function loadTimes(){
 const id=++requestId;controller?.abort();
 if(!city){lastTimes=null;shabbatDate=fridayFor(today);timeKey='chooseCityForTimes';renderTimes();return;}
 controller=new AbortController();const current=controller;
 let friday=fridayFor(today);shabbatDate=friday;lastTimes=null;timeKey='loadingTimes';renderTimes();
 const timeout=setTimeout(()=>current.abort(),12000);
 try{
  let times=await fetchTimes(friday,current.signal);
  if(C.weekday(today)===6&&times.end?.date&&Date.now()>Date.parse(times.end.date)){friday=C.add(friday,7);times=await fetchTimes(friday,current.signal);}
  if(id!==requestId)return;shabbatDate=friday;lastTimes=times;timeKey=times.candle&&times.end?'timeSource':'timePartial';
 }catch(e){if(id!==requestId)return;timeKey='timeUnavailable';}
 finally{clearTimeout(timeout);if(id===requestId)renderTimes();}
}
function selectSearchedCity(c,result){
 setCity(c);result.hidden=true;$('citySearch').value=cityLabel(c);setLoc('');
}
function showCityResults(candidates,result){
 result.replaceChildren();
 for(const c of candidates){const b=make('button','',c.display||cityLabel(c));b.type='button';b.onclick=()=>selectSearchedCity(c.city||c,result);result.append(b);}
 result.hidden=!candidates.length;
}
$('cityForm').addEventListener('submit',async e=>{
 e.preventDefault();const id=++searchId,query=$('citySearch').value.trim();if(query.length<2)return;
 const result=$('cityResults');result.hidden=true;setLoc('searching');
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),10000);
 try{
  const params=new URLSearchParams({name:query,count:8,language:lang,format:'json'});
  const response=await fetch('https://geocoding-api.open-meteo.com/v1/search?'+params,{signal:abort.signal});
  if(!response.ok)throw Error('Search');const data=await response.json();if(id!==searchId)return;
  const rows=(data.results??[]).filter(r=>r.timezone&&Number.isFinite(r.latitude)&&Number.isFinite(r.longitude));
  if(!rows.length){
   const q=query.toLocaleLowerCase(),matches=cities.filter(c=>[c.id,...c.names].some(n=>n.toLocaleLowerCase().includes(q)));
   if(matches.length){showCityResults(matches,result);setLoc('');}else setLoc('noResults');return;
  }
  const candidates=rows.map(r=>{
   const display=[r.name,r.admin1,r.country].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(', ');
   const preset=cities.find(c=>Math.abs(c.lat-r.latitude)<.08&&Math.abs(c.lon-r.longitude)<.08);
   return {display,city:preset??{id:String(r.id),label:display,lat:r.latitude,lon:r.longitude,tz:r.timezone,country:r.country_code}};
  });
  showCityResults(candidates,result);setLoc('');
 }catch{
  if(id!==searchId)return;
  // Only matching locations are shown when offline; never display a preset city list.
  const q=query.toLocaleLowerCase(),matches=cities.filter(c=>[c.id,...c.names].some(n=>n.toLocaleLowerCase().includes(q)));
  if(matches.length){showCityResults(matches,result);setLoc('');}
  else setLoc('searchFailed');
 }finally{clearTimeout(timer);}
});
$('citySearch').addEventListener('input',()=>{++searchId;$('cityResults').hidden=true;setLoc('');});
$('locateButton').addEventListener('click',()=>{
 if(!navigator.geolocation){setLoc('locationUnsupported');return;}++searchId;$('cityResults').hidden=true;setLoc('locating');
 navigator.geolocation.getCurrentPosition(p=>{
  const tz=Intl.DateTimeFormat().resolvedOptions().timeZone,lat=p.coords.latitude,lon=p.coords.longitude;
  setCity({id:'location',lat,lon,tz,country:tz==='Asia/Jerusalem'?'IL':'',b:Math.abs(lat-31.769)<.1&&Math.abs(lon-35.216)<.1?40:Math.abs(lat-32.794)<.1&&Math.abs(lon-34.99)<.1?30:undefined});$('citySearch').value='';setLoc('located');
 },()=>setLoc('locationDenied'),{timeout:10000,maximumAge:300000});
});
$('regionSelect').value=region;$('candleSelect').value=candle;$('endSelect').value=endMethod;
$('regionSelect').onchange=e=>{region=e.target.value;save('region',region);renderCalendar();renderHoliday();loadTimes();};
$('candleSelect').onchange=e=>{candle=e.target.value;save('candle',candle);loadTimes();};
$('endSelect').onchange=e=>{endMethod=e.target.value;save('end',endMethod);loadTimes();};
$('prevMonth').onclick=()=>moveMonth(-1);$('nextMonth').onclick=()=>moveMonth(1);
$('todayButton').onclick=()=>{today=C.civilToday(currentZone());view=C.date(today.getUTCFullYear(),today.getUTCMonth(),1);selected=C.key(today);renderCalendar();renderHoliday();};
let preferredWidth=Number(load('width',410))||410;
const maxWidth=()=>Math.min(580,Math.max(340,$('layout').clientWidth-470));
function resize(w,persist=true){
 const max=maxWidth(),v=Math.min(max,Math.max(340,Math.round(w/5)*5));
 if(persist){preferredWidth=v;save('width',v);}
 document.documentElement.style.setProperty('--side',v+'px');
 $('resizeHandle').setAttribute('aria-valuemax',max);$('resizeHandle').setAttribute('aria-valuenow',v);
}
const handle=$('resizeHandle');
handle.onpointerdown=e=>{e.preventDefault();handle.setPointerCapture(e.pointerId);handle.dataset.drag='yes';document.body.style.userSelect='none';};
handle.onpointermove=e=>{if(handle.dataset.drag==='yes'){const r=$('calendar').getBoundingClientRect();resize(r.right-e.clientX-9);}};
function stopDrag(){delete handle.dataset.drag;document.body.style.userSelect='';}
handle.onpointerup=stopDrag;handle.onpointercancel=stopDrag;handle.onlostpointercapture=stopDrag;
handle.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const v=Number(handle.getAttribute('aria-valuenow'))||410;resize(e.key==='Home'?340:e.key==='End'?maxWidth():v+(e.key==='ArrowLeft'?15:-15));}};
window.addEventListener('resize',()=>resize(preferredWidth,false));
// Published content only. The private editor never shares its draft storage here.
const model=window.KerenContent,render=window.KerenRender;
let content=model.EMPTY,contentSignature='';
const QUESTIONS_PER_PAGE=6;
function questionsPage(params){
 const total=Math.max(2,Math.ceil((content.questions||[]).length/QUESTIONS_PER_PAGE));
 return Math.max(2,Math.min(total,parseInt(params.get('page')||'2',10)||2));
}
function questionsHref(page){return '#questions'+(page>1?'?page='+page:'');}
function renderQuestionList(params=new URLSearchParams(location.hash.split('?')[1]||'')){
 const all=content.questions||[],page=questionsPage(params),pages=Math.max(1,Math.ceil(all.length/QUESTIONS_PER_PAGE)),grid=$('publishedQuestions'),archive=$('questionArchive'),archiveGrid=$('archivedQuestions'),pager=$('questionPager');
 grid.replaceChildren();archiveGrid.replaceChildren();pager.replaceChildren();
 if(!all.length)grid.append(make('p','muted question-empty','Опубликованных ответов пока нет.'));
 else for(const q of all.slice(0,QUESTIONS_PER_PAGE))grid.append(render.questionCard(q));
 archive.hidden=all.length<=QUESTIONS_PER_PAGE;
 if(!archive.hidden)for(const q of all.slice((page-1)*QUESTIONS_PER_PAGE,page*QUESTIONS_PER_PAGE))archiveGrid.append(render.questionCard(q));
 pager.hidden=pages<=2;
 if(pages>2){
  if(page>2){const prev=make('a','question-page-link','← Предыдущие');prev.href=questionsHref(page-1);pager.append(prev);}
  pager.append(make('span','question-page-count','Страница '+(page-1)+' из '+(pages-1)));
  if(page<pages){const next=make('a','question-page-link','Следующие →');next.href=questionsHref(page+1);pager.append(next);}
 }
}
function renderQuestionAnswer(id){
 const all=content.questions||[],index=all.findIndex(q=>q.id===id),item=all[index],back=questionsHref(index>=0?Math.floor(index/QUESTIONS_PER_PAGE)+1:1);
 $('questionBack').href=back;$('questionBackBottom').href=back;
 if(item)render.answer($('questionBody'),item);else $('questionBody').replaceChildren(make('h1','','Ответ не найден'),make('p','','Возможно, ответ ещё не опубликован или был снят с публикации.'));
 return item;
}
let spotlightId=null;
function thumb(v,cls=''){
 const button=make('button','video-thumb '+cls);button.type='button';button.setAttribute('aria-label','Воспроизвести: '+v.title);
 const img=make('img');img.src='https://i.ytimg.com/vi/'+v.youtubeId+'/hqdefault.jpg';img.alt='';img.loading='lazy';img.decoding='async';img.onerror=()=>{img.hidden=true;button.classList.add('thumbnail-missing');};
 const play=make('span','video-play','▶');play.setAttribute('aria-hidden','true');button.append(img,play);return button;
}
function chooseVideo(v,play=true){
 if(!v)return;
 const hash='#videos?video='+encodeURIComponent(v.id);
 if(location.hash!==hash){location.hash=hash;}else renderVideoSpotlight(v.id,play);
}
function renderVideoSpotlight(id,play=false){
 const target=$('videoSpotlight'),list=content.videos.filter(v=>model.videoId(v.youtubeId));
 target.replaceChildren();if(!list.length){target.append(make('p','muted','Пока нет опубликованных видеозаписей.'));return;}
 const v=list.find(v=>v.id===id)||list[0];spotlightId=v.id;
 const layout=make('div','video-spotlight-layout'),main=make('article','video-feature'),frame=make('div','feature-player');
 const preview=thumb(v,'video-feature-thumb');preview.onclick=()=>{const player=make('div','video-player');frame.replaceChildren(player);window.KerenVideo.mount(player,v.youtubeId,v.title);};frame.append(preview);
 main.append(frame,make('h3','video-feature-title',v.title));if(v.description){const p=make('p','video-feature-description');render.inline(p,v.description);main.append(p);}
 layout.append(main);
 const others=list.filter(x=>x.id!==v.id).slice(0,5);if(others.length){const side=make('div','video-secondary-list');side.append(make('h3','video-secondary-heading','Другие видеозаписи'));for(const o of others){const row=make('article','video-secondary');const pic=thumb(o);pic.onclick=()=>chooseVideo(o);const link=make('a','video-secondary-title',o.title);link.href='#videos?video='+encodeURIComponent(o.id);row.append(pic,link);side.append(row);}layout.append(side);}
 target.append(layout);if(play)preview.click();
}
function videoLibrary(v){const box=make('article','video-library-card');box.id='video-'+v.id;const pic=thumb(v);pic.onclick=()=>chooseVideo(v);const title=make('h4'),a=make('a','',v.title);a.href='#videos?video='+encodeURIComponent(v.id);title.append(a);box.append(pic,title);if(v.description){const p=make('p','video-library-description');p.textContent=v.description;box.append(p);}return box;}
function renderPublished(data){
 content=data;contentSignature=JSON.stringify(data);
 const articles=$('articleList'),videos=$('publishedVideos');
 articles.replaceChildren();videos.replaceChildren();
 for(const a of data.articles)articles.append(render.card(a));
 if(!data.articles.length)articles.append(make('p','muted','Пока нет опубликованных статей.'));
 for(const v of data.videos.filter(v=>model.videoId(v.youtubeId)))videos.append(videoLibrary(v));
 renderVideoSpotlight(spotlightId);
 if(!data.videos.length)videos.append(make('p','muted','Пока нет опубликованных видеозаписей.'));
 renderQuestionList();
}
try{renderPublished(model.publicData(window.KEREN_CONTENT||model.EMPTY));}catch{ $('articleList').append(make('p','status','Не удалось загрузить материалы сайта.')); }
let refreshing=false,lastRefresh=0;
async function refreshPublished(force=false){
 if(window.KerenPortable||!['http:','https:'].includes(location.protocol)||refreshing||(!force&&Date.now()-lastRefresh<15000))return;
 refreshing=true;lastRefresh=Date.now();
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
 try{
  const url=new URL('site-content.js',document.baseURI);url.searchParams.set('_fresh',String(Date.now()));
  const response=await fetch(url.href,{cache:'no-store',credentials:'same-origin',signal:controller.signal});
  if(!response.ok)throw Error('Content unavailable');
  const match=(await response.text()).match(/^\s*window\.KEREN_CONTENT\s*=\s*([\s\S]+?)\s*;\s*$/);
  if(!match)throw Error('Invalid content file');
  const fresh=model.publicData(JSON.parse(match[1]));
  if(JSON.stringify(fresh)!==contentSignature){
   renderPublished(fresh);const route=location.hash.slice(1).split('?')[0];if(route.startsWith('article-')||route==='questions'||route==='search')syncArticleRoute();
  }
 }catch{ /* Keep the last usable published copy, including for temporary network problems. */ }
 finally{clearTimeout(timeout);refreshing=false;}
}
$('videoForm').addEventListener('submit',e=>{
 e.preventDefault();const id=model.videoId($('videoUrl').value);
 if(!id){$('videoStatus').textContent='Введите ссылку на конкретное видео YouTube.';return;}
 const player=$('videoPlayer');player.hidden=false;$('videoStatus').textContent='';window.KerenVideo.mount(player,id,'Видео YouTube');
});
const siteSearch=$('siteSearch');
$('siteSearchForm').onsubmit=e=>{e.preventDefault();const q=siteSearch.value.trim();if(!q)return;const hash='#search?q='+encodeURIComponent(q);if(location.hash===hash)syncArticleRoute();else location.hash=hash;};
function syncArticleRoute(){
 const [raw,query='']=location.hash.slice(1).split('?'),params=new URLSearchParams(query),route=raw==='bible'?'scriptures':raw||'home';
 const articleRoute=route.startsWith('article-'),article=articleRoute?content.articles.find(a=>a.id===route.slice(8)):null;
 const answerRoute=route==='questions'&&params.has('answer'),answer=answerRoute?renderQuestionAnswer(params.get('answer')):null;
 const home=['home','about'].includes(route)||(!articleRoute&&!['questions','articles','journals','videos','scriptures','quiz','calendar','search'].includes(route));
 for(const id of ['home','about'])$(id).hidden=!home;
 for(const id of ['questions','articles','journals','videos','quiz','search'])$(id).hidden=route!==id||(id==='questions'&&answerRoute);
 $('questionReader').hidden=!answerRoute;
 if(route==='questions'&&!answerRoute)renderQuestionList(params);
 $('articleReader').hidden=!articleRoute;$('bible').hidden=route!=='scriptures';
 $('layout').classList.toggle('calendar-page',route==='calendar');
 $('calendar').hidden=!home&&route!=='calendar';$('resizeHandle').hidden=!home;
 if(articleRoute){if(article)render.article($('articleBody'),article);else $('articleBody').replaceChildren(make('h1','','Статья не найдена'),make('p','','Возможно, она ещё не опубликована или была снята с публикации.'));}
 if(route==='scriptures')window.KerenBible?.open(params);
 if(route==='quiz')window.KerenQuiz?.open(params);
 if(route==='videos')renderVideoSpotlight(params.get('video'),params.has('video'));
 if(route==='journals')window.KerenJournals?.open(params);
 if(route==='search'){siteSearch.value=params.get('q')||'';window.KerenSearch?.open(siteSearch.value,content);}
 const navRoute=home?'home':articleRoute?'articles':route;
 $('layout').dataset.route=navRoute;
 const label={questions:'Ответы на вопросы',articles:'Статьи',journals:'Архив журнала',videos:'Видеозаписи',scriptures:'Писания',quiz:'Библейская викторина',calendar:'Календарь',search:'Поиск'}[navRoute];
 const pageTitle=article?.title||answer?.title||label;
 document.title=pageTitle?pageTitle+' — קרן אור':'קרן אור — Кэрэн Ор · Луч Света';
 document.querySelectorAll('#mainNav a').forEach(a=>{if(a.hash==='#'+navRoute)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 requestAnimationFrame(()=>{const target=route==='about'?$('about'):answerRoute?$('questionReader'):route==='questions'?(params.has('page')&&!$('questionArchive').hidden?$('questionArchive'):$('questions')):articleRoute?$('articleReader'):route==='scriptures'?$('bible'):home?$('home'):$(route);if(window.innerWidth<=850&&route!=='about'&&route!=='questions'){window.scrollTo(0,0);}else target?.scrollIntoView({block:'start',behavior:'auto'});if(route==='videos'&&params.get('video'))$('videoSpotlight').scrollIntoView({block:'start',behavior:'auto'});});
}
window.addEventListener('hashchange',syncArticleRoute);
resize(preferredWidth,false);applyLanguage();loadTimes();syncArticleRoute();refreshPublished(true);
window.addEventListener('focus',()=>refreshPublished());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshPublished();});
setInterval(()=>{const now=C.civilToday(currentZone());if(C.key(now)!==C.key(today)){today=now;renderCalendar();renderHoliday();loadTimes();}},60000);

const topButton=$('scrollTop');function updateTopButton(){topButton.hidden=window.scrollY<400;}window.addEventListener('scroll',updateTopButton,{passive:true});window.addEventListener('resize',updateTopButton,{passive:true});topButton.onclick=()=>window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});updateTopButton();
