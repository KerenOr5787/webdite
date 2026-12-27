/* Gregorian/ Hebrew calendar, independent of network. All dates here are civil dates
   represented at UTC midnight; Intl performs the Hebrew calendar conversion. */
window.KerenCalendar = (() => {
 const DAY=86400000;
 const hebFmt=new Intl.DateTimeFormat('en-US-u-ca-hebrew',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
 const cache=new Map(), eventsCache=new Map();
 const locales={ru:'ru-RU',he:'he-IL',en:'en-US',uk:'uk-UA'};
 const months={
  Tishri:['тишрей','תשרי','Tishrei','тішрей'],Heshvan:['хешван','חשוון','Cheshvan','хешван'],
  Kislev:['кислев','כסלו','Kislev','кіслев'],Tevet:['тевет','טבת','Tevet','тевет'],
  Shevat:['шват','שבט','Shevat','шват'],'Adar I':['адар I','אדר א׳','Adar I','адар I'],
  'Adar II':['адар II','אדר ב׳','Adar II','адар II'],Adar:['адар','אדר','Adar','адар'],
  Nisan:['нисан','ניסן','Nisan','нісан'],Iyar:['ияр','אייר','Iyar','іяр'],Sivan:['сиван','סיוון','Sivan','сіван'],
  Tamuz:['тамуз','תמוז','Tammuz','тамуз'],Av:['ав','אב','Av','ав'],Elul:['элул','אלול','Elul','елул']
 };
 const names={
  rosh:['Рош ха-Шана','ראש השנה','Rosh Hashanah','Рош га-Шана'],yom:['Йом-Кипур','יום כיפור','Yom Kippur','Йом-Кіпур'],
  sukkot:['Суккот','סוכות','Sukkot','Суккот'],shmini:['Шмини Ацерет','שמיני עצרת','Shmini Atzeret','Шміні Ацерет'],
  simchat:['Симхат Тора','שמחת תורה','Simchat Torah','Сімхат Тора'],combined:['Шмини Ацерет и Симхат Тора','שמיני עצרת ושמחת תורה','Shmini Atzeret & Simchat Torah','Шміні Ацерет і Сімхат Тора'],
  hanukkah:['Ханука','חנוכה','Hanukkah','Ханука'],tu:['Ту би-Шват','ט״ו בשבט','Tu BiShvat','Ту бі-Шват'],
  purim:['Пурим','פורים','Purim','Пурім'],shushan:['Шушан Пурим','שושן פורים','Shushan Purim','Шушан Пурім'],
  pesach:['Песах','פסח','Passover','Песах'],pesach2:['Песах шени','פסח שני','Pesach Sheni','Песах шені'],
  lag:['Лаг ба-Омер','ל״ג בעומר','Lag BaOmer','Лаг ба-Омер'],shavuot:['Шавуот','שבועות','Шавуот','Шавуот'],
  tuav:['Ту бе-Ав','ט״ו באב','Tu B’Av','Ту бе-Ав'],tisha:['Тиша бе-Ав','תשעה באב','Tisha B’Av','Тіша бе-Ав'],
  gedalia:['Пост Гедалии','צום גדליה','Fast of Gedaliah','Піст Гедалії'],
  tevet:['Десятое тевета','עשרה בטבת','Tenth of Tevet','Десяте тевета'],
  esther:['Пост Эстер','תענית אסתר','Fast of Esther','Піст Естер'],
  tammuz:['Семнадцатое тамуза','י״ז בתמוז','17th of Tammuz','Сімнадцяте тамуза']
 };
 names.shavuot[2]='Shavuot';
 const idx=lang=>({ru:0,he:1,en:2,uk:3}[lang]??0);
 const date=(y,m,d)=>new Date(Date.UTC(y,m,d));
 const key=d=>d.toISOString().slice(0,10);
 const fromKey=s=>new Date(s+'T00:00:00Z');
 const add=(d,n)=>new Date(+d+n*DAY);
 const diff=(a,b)=>Math.round((+a-+b)/DAY);
 const weekday=d=>d.getUTCDay();
 function civilToday(zone,now=new Date()){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:zone}).formatToParts(now).map(x=>[x.type,x.value]));
  return date(+p.year,+p.month-1,+p.day);
 }
 function heb(d){
  const k=key(d);
  if(!cache.has(k)){
   const p=Object.fromEntries(hebFmt.formatToParts(d).map(x=>[x.type,x.value]));
   cache.set(k,{day:+p.day,month:p.month,year:+p.year});
  } return cache.get(k);
 }
 function monthName(m,lang){return months[m]?.[idx(lang)]||m;}
 function hebText(d,lang){const h=heb(d);return h.day+' '+monthName(h.month,lang)+' '+h.year;}
 function shortHeb(d,lang){const h=heb(d),m=monthName(h.month,lang);return h.day+' '+(lang==='he'?m:m.length>6?m.slice(0,5)+'…':m);}
 function format(d,lang,opts={day:'numeric',month:'long',year:'numeric'}){return new Intl.DateTimeFormat(locales[lang],{...opts,timeZone:'UTC'}).format(d);}
 function name(id,lang){return names[id]?.[idx(lang)]||id;}
 function buildEvents(year,israel){
  const ck=year+':'+israel;if(eventsCache.has(ck))return eventsCache.get(ck);
  const list=[];
  for(let d=date(year,0,-15),end=date(year+1,0,16);d<=end;d=add(d,1)){
   const h=heb(d),m=h.month,n=h.day,w=weekday(d);
   const push=(id,offset=0,length=1,fast=false)=>{const start=add(d,offset);if(start.getUTCFullYear()===year)list.push({id,start,end:add(start,length-1),length,fast});};
   if(m==='Tishri'){
    if(n===1)push('rosh',0,2);
    if(n===3)push('gedalia',w===6?1:0,1,true);
    if(n===10)push('yom');
    if(n===15)push('sukkot',0,7);
    if(n===22)push(israel?'combined':'shmini');
    if(n===23&&!israel)push('simchat');
   }
   if(m==='Kislev'&&n===25)push('hanukkah',0,8);
   if(m==='Tevet'&&n===10)push('tevet',0,1,true);
   if(m==='Shevat'&&n===15)push('tu');
   if(m==='Adar'||m==='Adar II'){
    if(n===13)push('esther',w===6?-2:w===5?-1:0,1,true);
    if(n===14)push('purim');
    if(n===15)push('shushan');
   }
   if(m==='Nisan'&&n===15)push('pesach',0,israel?7:8);
   if(m==='Iyar'&&n===14)push('pesach2');
   if(m==='Iyar'&&n===18)push('lag');
   if(m==='Sivan'&&n===6)push('shavuot',0,israel?1:2);
   if(m==='Tamuz'&&n===17)push('tammuz',w===6?1:0,1,true);
   if(m==='Av'&&n===9)push('tisha',w===6?1:0,1,true);
   if(m==='Av'&&n===15)push('tuav');
  }
  list.sort((a,b)=>a.start-b.start);eventsCache.set(ck,list);return list;
 }
 function eventsAround(d,israel){const y=d.getUTCFullYear();return [y-1,y,y+1].flatMap(y=>buildEvents(y,israel));}
 function eventsOn(d,israel){return eventsAround(d,israel).filter(e=>d>=e.start&&d<=e.end);}
 function upcoming(d,israel){const list=eventsAround(d,israel).filter(e=>!e.fast);return {current:list.find(e=>d>=e.start&&d<=e.end),next:list.find(e=>e.start>d)};}
 const majorIds=new Set(['rosh','yom','sukkot','shmini','simchat','combined','pesach','shavuot']);
 function holidaySummary(d,israel){const list=eventsAround(d,israel).sort((a,b)=>a.start-b.start);return {current:list.filter(e=>d>=e.start&&d<=e.end),major:list.find(e=>majorIds.has(e.id)&&e.start>d),other:list.filter(e=>!majorIds.has(e.id)&&e.start>d).slice(0,3)};}
 function daysText(n,lang){const v=new Intl.PluralRules(locales[lang]).select(n);return ({ru:{one:n+' день',few:n+' дня',many:n+' дней',other:n+' дней'},uk:{one:n+' день',few:n+' дні',many:n+' днів',other:n+' дня'},he:{one:'יום אחד',two:'יומיים',other:n+' ימים'},en:{one:'1 day',other:n+' days'}}[lang][v]||n+' days');}
 return {DAY,date,key,fromKey,add,diff,weekday,civilToday,heb,hebText,shortHeb,monthName,format,name,eventsOn,upcoming,holidaySummary,daysText,locales,buildEvents};
})();
