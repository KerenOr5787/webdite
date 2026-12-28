/* Original solo quiz. Confirmation excerpts are taken from the bundled Synodal corpus. */
(()=>{
'use strict';
const questions=window.KEREN_QUIZ_BANK||[];
function rng(seed){let x=seed>>>0;return()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function makeDeck(seed,scope,count){const r=rng(seed),pool=questions.filter(q=>scope==='all'||q.scope===scope);return shuffle(pool,r).slice(0,count).map(q=>({...q,choices:shuffle(q.answers.map((text,i)=>({text,correct:i===0})),r)}));}
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const app=()=>document.getElementById('quizApp');let state=null;
function select(label,options){const w=el('label','',label),s=el('select');for(const [value,text] of options){const o=el('option','',text);o.value=value;s.append(o);}w.append(s);return [w,s];}
function button(text,fn,cls='secondary'){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
function setup(){
 state=null;const root=app();root.replaceChildren(el('p','','Проверьте, насколько хорошо вы знаете содержание и контекст Священного Писания. После каждого ответа — подтверждающий отрывок из Синодального перевода.'));
 const [sw,scope]=select('Тематика',[['all','Всё Писание'],['ot','Танах / Ветхий Завет'],['nt','Новый Завет']]);
 const [nw,count]=select('Количество вопросов',[['5','5'],['10','10'],['15','15'],['20','20']]);count.value='10';
 const form=el('form','quiz-setup'),start=el('button','','Начать викторину');start.type='submit';form.append(sw,nw,start);root.append(form);
 form.onsubmit=e=>{e.preventDefault();state={deck:makeDeck((Date.now()^Math.floor(Math.random()*0xffffffff))>>>0,scope.value,Number(count.value)),index:0,score:0,selected:null};draw();};
}
function draw(){
 const root=app(),s=state;root.replaceChildren();if(s.index>=s.deck.length){finish();return;}
 const q=s.deck[s.index],top=el('div','quiz-top');top.append(el('strong','','Вопрос '+(s.index+1)+' из '+s.deck.length),el('span','status','Верных: '+s.score));root.append(top);
 const bar=el('progress','quiz-progress');bar.max=s.deck.length;bar.value=s.index;bar.setAttribute('aria-label','Прогресс');root.append(bar,el('h2','quiz-question',q.text));
 const choices=el('div','quiz-choices');for(const [i,c] of q.choices.entries())choices.append(button(c.text,()=>answer(i),''));root.append(choices);
 const feedback=el('div','quiz-feedback');feedback.id='quizFeedback';feedback.setAttribute('aria-live','polite');root.append(feedback,button('Завершить викторину',()=>setup(),'secondary quiz-exit'));
}
function answer(i){const s=state;if(s.selected!==null)return;s.selected=i;const q=s.deck[s.index],correct=q.choices[i].correct;if(correct)s.score++;
 const bs=app().querySelectorAll('.quiz-choices button');for(let j=0;j<bs.length;j++){bs[j].disabled=true;if(q.choices[j].correct)bs[j].classList.add('correct');else if(j===i)bs[j].classList.add('incorrect');}
 const f=document.getElementById('quizFeedback');f.append(el('strong','',correct?'Верно!':'Неверно. Правильный ответ: '+q.answers[0]));
 const block=el('blockquote','quiz-proof'),p=el('p','','«'+q.quote+'»');const ref=el('a','plain-link',window.KerenCorpus.title(q.book)+' '+q.chapter+':'+q.verse);ref.href=window.KerenBible.chapterRoute(q.book,q.chapter,q.verse,'synodal');block.append(p,ref,el('small','muted','Синодальный перевод'));f.append(block,button(s.index===s.deck.length-1?'Посмотреть результат':'Следующий вопрос',()=>{s.index++;s.selected=null;draw();},''));
}
function finish(){const root=app(),s=state;root.replaceChildren(el('h2','','Результат'),el('p','quiz-score',s.score+' / '+s.deck.length),el('p','','Правильных ответов: '+Math.round(s.score/s.deck.length*100)+'%.'),button('Играть снова',setup,''));}
function open(){if(!app().children.length)setup();}
window.KerenQuiz={open,questions,makeDeck};
})();
