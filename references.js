/* Recognize common Russian Scripture references without changing article source text. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KerenRefs=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const aliases={
genesis:'Быт Бытие',exodus:'Исх Исход',leviticus:'Лев Левит',numbers:'Чис Числа',deuteronomy:'Втор Второзаконие',
joshua:'Нав|Иис Нав|Иисус Навин',judges:'Суд Судьи',ruth:'Руф Руфь',
'1-samuel':'1 Цар|1 Царств|1 Сам|1 Самуила','2-samuel':'2 Цар|2 Царств|2 Сам|2 Самуила','1-kings':'3 Цар|3 Царств','2-kings':'4 Цар|4 Царств','1-chronicles':'1 Пар|1 Паралипоменон','2-chronicles':'2 Пар|2 Паралипоменон',
ezra:'Езд Ездра',nehemiah:'Неем Неемия',esther:'Есф Есфирь',job:'Иов',psalms:'Пс Псалтирь Псалом Псалмы',proverbs:'Притч Прит Притчи',ecclesiastes:'Еккл Екклесиаст', 'song-of-solomon':'Песн|Песнь песней|Песн Песн',isaiah:'Ис Исаия Исайя',jeremiah:'Иер Иеремия',lamentations:'Плач|Плач Иеремии',ezekiel:'Иез Иезекииль',daniel:'Дан Даниил',hosea:'Ос Осия',joel:'Иоил Иоиль',amos:'Ам Амос',obadiah:'Авд Авдий',jonah:'Ион Иона',micah:'Мих Михей',nahum:'Наум На',habakkuk:'Авв Аввакум',zephaniah:'Соф Софония',haggai:'Агг Аггей',zechariah:'Зах Захария',malachi:'Мал Малахия',
matthew:'Мф Матф Матфей Матфея',mark:'Мк Марк Марка',luke:'Лк Лук Лука Луки',john:'Ин Иоан Иоанн Иоанна',acts:'Деян|Деяния|Деяния апостолов',romans:'Рим Римлянам','1-corinthians':'1 Кор|1 Коринфянам','2-corinthians':'2 Кор|2 Коринфянам',galatians:'Гал Галатам',ephesians:'Еф Ефесянам',philippians:'Флп Фил Филиппийцам',colossians:'Кол Колоссянам','1-thessalonians':'1 Фес|1 Фесс|1 Фессалоникийцам|1 Сол','2-thessalonians':'2 Фес|2 Фесс|2 Фессалоникийцам|2 Сол','1-timothy':'1 Тим|1 Тимофею','2-timothy':'2 Тим|2 Тимофею',titus:'Тит Титу',philemon:'Флм Филимону',hebrews:'Евр Евреям',james:'Иак Иаков Иакова','1-peter':'1 Пет|1 Петра','2-peter':'2 Пет|2 Петра','1-john':'1 Ин|1 Иоан|1 Иоанна','2-john':'2 Ин|2 Иоан|2 Иоанна','3-john':'3 Ин|3 Иоан|3 Иоанна',jude:'Иуд Иуда Иуды',revelation:'Откр Апок Откровение',tobit:'Тов Товит',judith:'Иудифь',wisdom:'Прем|Премудрость Соломона',sirach:'Сир|Сирах|Премудрость Иисуса сына Сирахова',baruch:'Вар Варух','1-maccabees':'1 Мак|1 Маккавейская','2-maccabees':'2 Мак|2 Маккавейская','3-maccabees':'3 Мак|3 Маккавейская','4-maccabees':'4 Мак|4 Маккавейская|Четвёртая Маккавейская|Четвертая Маккавейская','testament-asher':'Завещание Ашера|Завет Ашера|Завещание Асира|Завет Асира|Зав Ашера|Зав Асира','susanna-theodotion':'Сусанна','bel-and-the-dragon-theodotion':'Вил и дракон|Вил и Дракон'
};
const entries=Object.entries(aliases).flatMap(([id,s])=>(s.includes('|')?s.split('|'):s.split(' ')).map(a=>[a,id])).sort((a,b)=>b[0].length-a[0].length);
const norm=s=>s.toLowerCase().replace(/[\s.]+/g,'');
const ids=new Map(entries.map(([a,id])=>[norm(a),id]));
const pat=entries.map(([a])=>a.replace(/ /g,'\\s*')).join('|');
const re=()=>new RegExp('(^|[^\\p{L}\\p{N}])('+pat+')\\.?\\s*(\\d{1,3})\\s*:\\s*(\\d{1,3}[а-яa-z]?)(?:\\s*[-–—]\\s*(\\d{1,3}[а-яa-z]?))?(?![\\p{L}\\p{N}])','giu');
function find(s){return [...String(s).matchAll(re())].map(m=>({start:m.index+m[1].length,end:m.index+m[0].length,label:m[0].slice(m[1].length),book:ids.get(norm(m[2])),chapter:Number(m[3]),verse:m[4],endVerse:m[5]||''})).filter(r=>r.chapter>0&&parseInt(r.verse)>0);}
function parse(s){s=String(s).trim();const a=find(s).find(r=>r.start===0&&r.end===s.length);if(a)return a;const m=s.match(new RegExp('^('+pat+')\\.?\\s*(\\d{1,3})$','iu'));return m?{book:ids.get(norm(m[1])),chapter:Number(m[2]),verse:'',endVerse:''}:null;}
function href(r){const p=new URLSearchParams({book:r.book,chapter:String(r.chapter),edition:['4-maccabees','testament-asher','susanna-theodotion','bel-and-the-dragon-theodotion'].includes(r.book)?'apocrypha-ru':'synodal'});if(r.verse)p.set('verse',r.verse);if(r.endVerse)p.set('end',r.endVerse);return '#scriptures?'+p;}
return {find,parse,href};
});
