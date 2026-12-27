/* Original quiz questions; seed-based challenges work without server. */
(()=>{
'use strict';
const questions=[
['ot','genesis',1,'1','Что, согласно началу книги Бытие, сотворил Бог?','Небо и землю','Солнце и луну','Эдем и реку','Горы и моря'],
['ot','genesis',2,'7','Из чего Бог создал человека?','Из праха земного','Из камня','Из воды','Из дерева'],
['ot','genesis',6,'14','Какой материал был назван Ною для постройки ковчега?','Дерево гофер','Кедр','Медь','Камень'],
['ot','genesis',11,'9','Как назван город, где Бог смешал языки?','Вавилон','Ниневия','Хеврон','Сихем'],
['ot','genesis',17,'5','Какое новое имя получил Аврам?','Авраам','Израиль','Исаак','Авимелех'],
['ot','genesis',21,'3','Как Авраам назвал сына, родившегося у Сарры?','Исаак','Исмаил','Иаков','Иосиф'],
['ot','genesis',28,'12','Что Иаков увидел во сне на пути в Харран?','Лестницу до неба','Горящий куст','Корабль','Золотой светильник'],
['ot','genesis',37,'28','Кто был продан в рабство и оказался в Египте?','Иосиф','Вениамин','Рувим','Исаак'],
['ot','exodus',3,'2','Из чего явился ангел Господень Моисею?','Из горящего куста','Из вод Нила','Из облака на море','Из каменного столпа'],
['ot','exodus',12,'13','Что должно было служить знаком на домах во время первой Пасхи?','Кровь','Масло','Вода','Пепел'],
['ot','exodus',16,'15','Чем питались израильтяне в пустыне, когда увидели неизвестную пищу на земле?','Манной','Виноградом','Финиками','Рыбой'],
['ot','exodus',20,'8','Какой день заповедано помнить, чтобы святить его?','Субботний','Первый день месяца','День урожая','День новолуния'],
['ot','numbers',13,'17','Кто был среди посланных исследовать Ханаан?','Иисус Навин','Аарон','Корей','Иофор'],
['ot','numbers',22,'28','Какое животное заговорило с Валаамом?','Ослица','Лев','Верблюд','Ворон'],
['ot','deuteronomy',34,'5','В какой земле умер Моисей?','Моавитской','Египетской','Филистимской','Вавилонской'],
['ot','joshua',6,'3','Какой город окружали израильтяне по указанию Иисуса Навина?','Иерихон','Иерусалим','Самария','Газа'],
['ot','judges',6,'11','Кого ангел Господень нашёл за обмолачиванием пшеницы?','Гедеона','Самсона','Варака','Елисея'],
['ot','judges',16,'17','Что Самсон связывал со своим посвящением Богу от рождения?','Нестриженые волосы','Перстень','Особую обувь','Посох'],
['ot','ruth',1,'16','Кому Руфь сказала: «народ твой будет моим народом»?','Ноемини','Орфе','Анне','Есфири'],
['ot','1-samuel',3,'10','Кого Господь позвал по имени, когда тот был ещё юным служителем?','Самуила','Давида','Саула','Соломона'],
['ot','1-samuel',17,'49','Чем Давид поразил Голиафа?','Камнем из пращи','Мечом','Копьём','Стрелой'],
['ot','1-kings',3,'9','О чём Соломон попросил Бога в начале царствования?','О разумном сердце','О длинной жизни','О богатстве','О победе над врагами'],
['ot','1-kings',18,'20','На какой горе Илия собрал пророков Ваала?','Кармил','Синай','Елеон','Гевал'],
['ot','2-kings',5,'14','В какой реке омылся Нееман?','Иордан','Нил','Евфрат','Тигр'],
['ot','nehemiah',2,'17','Что Неемия предложил восстановить в Иерусалиме?','Городскую стену','Царский дворец','Акведук','Корабли'],
['ot','esther',4,'16','Что попросила Есфирь перед своим появлением у царя?','Поститься три дня','Принести ей золото','Собрать войско','Выехать из города'],
['ot','psalms',22,'1','С кем сравнивает Господа автор псалма «Господь — Пастырь мой»?','С пастырем','С земледельцем','С строителем','С воином'],
['ot','proverbs',1,'7','Что названо началом мудрости в книге Притчей?','Страх Господень','Богатство','Сила','Долголетие'],
['ot','isaiah',6,'8','Как ответил Исаия на вопрос «кого Мне послать»?','Вот я, пошли меня','Я не умею говорить','Посылай другого','Дай мне знамение'],
['ot','daniel',6,'16','Куда бросили Даниила за продолжение молитвы?','В ров со львами','В огненную печь','В море','В пустыню'],
['ot','jonah',1,'2','В какой город был послан Иона?','Ниневия','Вавилон','Тир','Дамаск'],
['ot','micah',5,'2','Какое место названо в пророчестве о будущем Владыке Израиля?','Вифлеем Ефрафа','Назарет','Капернаум','Иерихон'],
['nt','matthew',2,'1','Где, согласно Матфею, родился Иисус?','В Вифлееме','В Назарете','В Иерусалиме','В Кане'],
['nt','matthew',3,'13','Кто крестил Иисуса в Иордане?','Иоанн Креститель','Пётр','Андрей','Иаков'],
['nt','matthew',5,'9','Кто в Нагорной проповеди назван сынами Божиими?','Миротворцы','Богатые','Учителя закона','Воины'],
['nt','matthew',6,'9','Какими словами Иисус начинает образец молитвы в Нагорной проповеди?','Отче наш','Слушай, Израиль','Господи, помилуй','Слава Тебе'],
['nt','matthew',13,'3','Кто выходит сеять в одной из притч о Царстве?','Сеятель','Рыбак','Купец','Пастух'],
['nt','matthew',14,'17','Сколько хлебов было у учеников перед насыщением пяти тысяч?','Пять','Три','Семь','Двенадцать'],
['nt','matthew',22,'37','Какую заповедь Иисус назвал первой и наибольшей?','Любить Господа всем сердцем','Соблюдать пост','Давать десятину','Почитать родителей'],
['nt','matthew',26,'39','Где молился Иисус перед арестом?','В Гефсимании','В Вифлееме','В храме в Назарете','В Кане'],
['nt','mark',10,'46','Как звали слепого, который взывал к Иисусу возле Иерихона?','Вартимей','Лазарь','Закхей','Никодим'],
['nt','luke',1,'26','Как звали ангела, посланного к Марии?','Гавриил','Михаил','Рафаил','Уриил'],
['nt','luke',10,'33','Кто проявил милосердие к раненому путнику в притче?','Самарянин','Священник','Левит','Сотник'],
['nt','luke',15,'4','Сколько овец было у человека в притче о потерянной овце?','Сто','Десять','Двенадцать','Сорок'],
['nt','luke',18,'1','Какую мысль Лука указывает перед притчей о неправедном судье?','Всегда молиться и не унывать','Не собирать сокровища','Ходить в храм каждый день','Никогда не путешествовать'],
['nt','luke',19,'4','На какое дерево взобрался Закхей, чтобы увидеть Иисуса?','Смоковницу','Маслину','Кедр','Пальму'],
['nt','luke',24,'13','В какое селение шли два ученика после воскресения Иисуса?','Эммаус','Вифания','Кана','Наин'],
['nt','john',2,'1','В каком месте описано превращение воды в вино?','Кана Галилейская','Вифания','Иерихон','Тивериада'],
['nt','john',3,'1','Кто пришёл к Иисусу ночью для беседы?','Никодим','Филипп','Закхей','Иосиф Аримафейский'],
['nt','john',4,'7','С кем говорил Иисус у колодца Иакова?','С самарянкой','С римским сотником','С книжником','С торговцем'],
['nt','john',11,'43','Кого Иисус позвал из гробницы?','Лазаря','Стефана','Иоанна','Иакова'],
['nt','john',13,'5','Что сделал Иисус с ногами учеников на вечере?','Омыл их','Помазал их елеем','Покрыл их тканью','Снял с них обувь'],
['nt','john',20,'27','Кому Иисус предложил прикоснуться к следам ран?','Фоме','Петру','Филиппу','Матфею'],
['nt','acts',2,'1','Какой праздник назван в рассказе о сошествии Святого Духа?','Пятидесятница','Пасха','Пурим','Ханука'],
['nt','acts',9,'3','Куда направлялся Савл, когда его осиял свет с неба?','В Дамаск','В Рим','В Коринф','В Антиохию'],
['nt','acts',16,'14','Как звали женщину, торговавшую багряницей?','Лидия','Прискилла','Фива','Марфа'],
['nt','1-corinthians',13,'13','Что Павел назвал большим из веры, надежды и любви?','Любовь','Веру','Надежду','Знание'],
['nt','galatians',5,'22','Что Павел называет плодом духа, перечисляя любовь, радость и мир?','Добродетели жизни в Духе','Общественные должности','Виды жертв','Дни календаря'],
['nt','hebrews',11,'1','Какой теме посвящено начало одиннадцатой главы Послания к Евреям?','Вере','Посту','Храмовым воротам','Исходу из Египта'],
['nt','acts',28,'16','В какой город Павел в конце книги Деяний прибыл под стражей?','Рим','Афины','Антиохия','Иерусалим'],
['nt','philippians',4,'4','К чему Павел призывает в словах «всегда в Господе»?','Радоваться','Молчать','Путешествовать','Поститься'],
['nt','revelation',1,'9','На каком острове находился Иоанн, когда получил откровение?','Патмос','Кипр','Крит','Мальта']
].map((a,id)=>({id,scope:a[0],book:a[1],chapter:a[2],verse:a[3],text:a[4],answers:a.slice(5)}));
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function makeDeck(seed,scope,count,duel=false){const r=rng(seed),pool=questions.filter(q=>scope==='all'||q.scope===scope);return shuffle(pool,r).slice(0,count*(duel?2:1)).map(q=>({...q,choices:shuffle(q.answers.map((text,i)=>({text,correct:i===0})),r)}));}
function parseCode(str){const m=String(str).trim().toUpperCase().match(/^KO7-([0-9A-Z]{1,7})-(ALL|OT|NT)-(5|10|15)$/);if(!m)return null;const seed=parseInt(m[1],36);return seed<=0xffffffff?{seed,scope:m[2].toLowerCase(),count:Number(m[3])}:null;}
const codeFor=(s,scope,n)=>'KO7-'+s.toString(36).toUpperCase()+'-'+scope.toUpperCase()+'-'+n;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const app=()=>document.getElementById('quizApp');let state=null,currentCode='';
function select(label,options){const w=el('label','',label),s=el('select');for(const [value,text] of options){const o=el('option','',text);o.value=value;s.append(o);}w.append(s);return [w,s];}
function button(text,fn,cls='secondary'){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
function shareBlock(code){const box=el('div','quiz-share'),input=el('input');input.value=code;input.readOnly=true;input.setAttribute('aria-label','Код викторины');const status=el('small','status');const copy=button('Копировать код',async()=>{try{await navigator.clipboard.writeText(code);status.textContent='Код скопирован.';}catch{input.select();status.textContent='Выделите и скопируйте код.';}});box.append(el('p','','Отправьте другу этот код. Ему выпадут те же вопросы в том же порядке.'),input,copy,status);if(location.protocol!=='file:'){const a=el('a','plain-link','Ссылка на это испытание');a.href='#quiz?code='+encodeURIComponent(code);box.append(a);}return box;}
function setup(preset=''){
 state=null;const root=app();root.replaceChildren();
 root.append(el('p','','Проверьте свои знания Писаний или устройте дружеское соревнование.'));
 const [mw,mode]=select('Режим игры',[['solo','Одиночная игра'],['duel','Два игрока на одном устройстве'],['challenge','Испытание с другом по коду']]);
 const [sw,scope]=select('Тематика',[['all','Вся Библия'],['ot','Танах / Ветхий Завет'],['nt','Новый Завет']]);
 const [nw,count]=select('Вопросов на игрока',[['5','5'],['10','10'],['15','15']]);count.value='10';
 const form=el('form','quiz-setup'),notice=el('p','status','Игра с другом по коду — не онлайн в реальном времени. Каждый проходит одинаковую викторину и сравнивает результат.');
 const start=el('button','','Начать игру');start.type='submit';form.append(mw,sw,nw,start,notice);root.append(form);
 const join=el('form','quiz-join'),label=el('label','','Есть код друга?'),input=el('input');input.placeholder='KO7-…';input.value=preset;input.required=true;label.append(input);const go=el('button','secondary','Присоединиться');go.type='submit';const feedback=el('p','status');join.append(label,go,feedback);root.append(join);
 form.onsubmit=e=>{e.preventDefault();startGame(mode.value,(Date.now()^Math.floor(Math.random()*0xffffffff))>>>0,scope.value,Number(count.value));};
 join.onsubmit=e=>{e.preventDefault();const parsed=parseCode(input.value);if(!parsed){feedback.textContent='Код не распознан. Проверьте формат.';return;}startGame('challenge',parsed.seed,parsed.scope,parsed.count);};
}
function startGame(mode,seed,scope,count){state={mode,seed,scope,count,deck:makeDeck(seed,scope,count,mode==='duel'),index:0,scores:[0,0],selected:null};currentCode=codeFor(seed,scope,count);draw();}
function draw(){
 const root=app(),s=state;root.replaceChildren();if(s.index>=s.deck.length){finish();return;}
 const q=s.deck[s.index],player=s.mode==='duel'?s.index%2:0,turn=s.mode==='duel'?Math.floor(s.index/2)+1:s.index+1;
 const top=el('div','quiz-top');top.append(el('strong','',s.mode==='duel'?'Игрок '+(player+1)+' · вопрос '+turn+' из '+s.count:'Вопрос '+turn+' из '+s.count),el('span','status',s.mode==='duel'?'Счёт: '+s.scores.join(' : '):'Верных: '+s.scores[0]));root.append(top);
 const bar=el('progress','quiz-progress');bar.max=s.deck.length;bar.value=s.index;bar.setAttribute('aria-label','Прогресс');root.append(bar,el('h2','quiz-question',q.text));
 const choices=el('div','quiz-choices');for(const [i,c] of q.choices.entries())choices.append(button(c.text,()=>answer(i),''));root.append(choices);
 const feedback=el('div','quiz-feedback');feedback.id='quizFeedback';feedback.setAttribute('aria-live','polite');root.append(feedback);
 root.append(button('Завершить игру',()=>setup(),'secondary quiz-exit'));
 if(s.mode==='challenge')root.append(shareBlock(currentCode));
}
function answer(i){const s=state;if(s.selected!==null)return;s.selected=i;const q=s.deck[s.index],correct=q.choices[i].correct,player=s.mode==='duel'?s.index%2:0;if(correct)s.scores[player]++;
 const bs=app().querySelectorAll('.quiz-choices button');for(let j=0;j<bs.length;j++){bs[j].disabled=true;if(q.choices[j].correct)bs[j].classList.add('correct');else if(j===i)bs[j].classList.add('incorrect');}
 const f=document.getElementById('quizFeedback');f.append(el('strong','',correct?'Верно!':'Неверно. Правильный ответ: '+q.answers[0]));
 const ref=el('a','plain-link',window.KerenCorpus.title(q.book)+' '+q.chapter+':'+q.verse);ref.href=window.KerenBible.chapterRoute(q.book,q.chapter,q.verse,'synodal');f.append(ref,button(s.index===s.deck.length-1?'Посмотреть результат':'Следующий вопрос',()=>{s.index++;s.selected=null;draw();},''));}
function finish(){const root=app(),s=state;root.replaceChildren(el('h2','','Результат'));if(s.mode==='duel'){root.append(el('p','quiz-score',s.scores.join(' : ')),el('p','',s.scores[0]===s.scores[1]?'Ничья!':'Победил игрок '+(s.scores[0]>s.scores[1]?1:2)+'.'));}else{root.append(el('p','quiz-score',s.scores[0]+' / '+s.count),el('p','','Правильных ответов: '+Math.round(s.scores[0]/s.count*100)+'%.'));}root.append(button('Играть снова',()=>setup(),''));if(s.mode==='challenge')root.append(shareBlock(currentCode));}
function open(params=new URLSearchParams()){const code=params.get('code')||'';if(code&&code!==currentCode){const parsed=parseCode(code);if(parsed)startGame('challenge',parsed.seed,parsed.scope,parsed.count);else setup(code);}else if(!app().children.length)setup();}
window.KerenQuiz={open,questions,makeDeck,parseCode,codeFor};
})();
