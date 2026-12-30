(() => {
'use strict';
const M=window.KerenContent,R=window.KerenRender,$=id=>document.getElementById(id),E=R.el;
const STORE='keren-online-editor-v1',PREFIX='../';
const LABEL={text:'Текст',heading:'Подзаголовок',quote:'Цитата',image:'Фотография',gallery:'Галерея',list:'Список',note:'Примечание'};
let baseFingerprint='',lastExported='',project,selected=null,section='articles',filter='all',view='edit',collapsed=new Set(),expandedInsert=null;
let revision=0,savedRevision=0,timer=0,saveQueue=Promise.resolve(),dbPromise=null,storageType='',imageTasks=0;
const initial=()=>M.normalize(window.KEREN_CONTENT||M.EMPTY);
function setState(text,error=false){$('saveState').textContent=text;$('saveState').classList.toggle('error',error);}
function message(text,error=false){const e=$('workspaceMessage');e.textContent=text;e.hidden=!text;e.classList.toggle('error',error);}
function openDB(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
  if(!window.indexedDB){reject(Error('IndexedDB unavailable'));return;}
  try{const request=indexedDB.open(STORE,1),timeout=setTimeout(()=>reject(Error('Хранилище не отвечает')),3000);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('data'))request.result.createObjectStore('data');};request.onsuccess=()=>{clearTimeout(timeout);resolve(request.result);};request.onerror=()=>{clearTimeout(timeout);reject(request.error||Error('IndexedDB'));};request.onblocked=()=>{clearTimeout(timeout);reject(Error('IndexedDB заблокирован'));}}catch(e){reject(e);}
 });
 return dbPromise;
}
async function idbGet(){const db=await openDB();return new Promise((resolve,reject)=>{const req=db.transaction('data','readonly').objectStore('data').get('project');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function idbPut(value){const db=await openDB();return new Promise((resolve,reject)=>{const tx=db.transaction('data','readwrite');tx.objectStore('data').put(value,'project');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('save aborted'));});}
async function loadProject(){
 // A successfully saved backup is checked in both stores. Latest timestamp wins.
 let candidates=[];
 try{const value=await idbGet();if(value)candidates.push(value);}catch{}
 try{const raw=localStorage.getItem(STORE);if(raw)candidates.push(JSON.parse(raw));}catch{}
 candidates.sort((a,b)=>(b.time||0)-(a.time||0));
 for(const c of candidates){try{const data=M.normalize(c.project);baseFingerprint=typeof c.baseFingerprint==='string'?c.baseFingerprint:'';lastExported=typeof c.lastExported==='string'?c.lastExported:'';return data;}catch{}}
 return initial();
}
function dirty(a){
 if(a&&section==='articles')a.updated=new Date().toISOString();
 revision++;setState('Изменения…');clearTimeout(timer);timer=setTimeout(()=>saveNow(),650);
}
function saveNow(){
 clearTimeout(timer);if(!project)return Promise.resolve(false);
 const r=revision,snapshot={time:Date.now(),baseFingerprint,lastExported,project:M.copy(project)};
 if(savedRevision===r&&storageType)return Promise.resolve(true);
 setState('Сохранение…');
 saveQueue=saveQueue.catch(()=>{}).then(async()=>{
  let ok=true;
  try{await idbPut(snapshot);storageType='IndexedDB';try{localStorage.removeItem(STORE);}catch{}}
  catch{try{localStorage.setItem(STORE,JSON.stringify(snapshot));storageType='локальное хранилище';}catch{ok=false;}}
  if(ok){savedRevision=Math.max(savedRevision,r);if(revision===r)setState('Сохранено на этом устройстве');}
  else{setState('Не сохранено — скачай копию',true);message('Браузер не смог сохранить проект. Скачай резервную копию, чтобы не потерять изменения.',true);}
  return ok;
 });return saveQueue;
}
function current(){return project?.[section].find(a=>a.id===selected)||null;}
function isAlive(a){return project.articles.includes(a)||project.videos.includes(a)||project.questions.includes(a);}
function changed(a,sidebar=false){if(!isAlive(a))return;dirty(a);if(sidebar)renderSidebar();updateActions();}
function changedBody(a){if(project.questions.includes(a)){a.replied=false;const check=$('questionReplySent');if(check)check.checked=false;}changed(a);}
function blockTypes(a){return project.questions.includes(a)?M.QUESTION_TYPES:M.TYPES;}
function action(text,fn,cls='',title=''){const b=E('button',cls,text);b.type='button';b.onclick=fn;if(title){b.title=title;b.setAttribute('aria-label',title);}return b;}
function field(label,input){const wrap=E('div','field');const l=E('label','',label);input.id='field-'+M.uid();l.htmlFor=input.id;wrap.append(l,input);return wrap;}
function input(type,value,placeholder,fn,maxLength){const e=E('input');e.type=type;e.value=value||'';e.placeholder=placeholder||'';if(maxLength)e.maxLength=maxLength;e.oninput=()=>fn(e.value);return e;}
function area(value,placeholder,fn,rows=5){const e=E('textarea');e.value=value||'';e.placeholder=placeholder||'';e.rows=rows;e.oninput=()=>fn(e.value);return e;}
function select(options,value,fn){const s=E('select');for(const [v,t] of options){const o=E('option','',t);o.value=v;s.append(o);}s.value=value;s.onchange=()=>fn(s.value);return s;}
function status(a){return a.status==='published'?'Для сайта':'Черновик';}
const sectionLabels={articles:['Статьи','Редактор статьи','Создать статью'],videos:['Видеозаписи','Редактор видеозаписи','Добавить видео'],questions:['Ответы на вопросы','Редактор ответа','Создать ответ']};
function updateActions(){const a=current(),labels=sectionLabels[section];$('workKicker').textContent=labels[0]+(a?' · '+status(a):'');$('workTitle').textContent=labels[1];$('statusBtn').textContent=a?.status==='published'?'Снять с сайта':'Включить в сайт';$('statusBtn').disabled=!a;$('saveBtn').disabled=!a;$('newItem').textContent='+ '+labels[2];$('emptyCreate').textContent=labels[2];}
function renderSidebar(){
 const q=$('searchItems').value.toLocaleLowerCase('ru').trim();const list=$('itemList');list.replaceChildren();
 for(const a of project[section]){
  if(filter!=='all'&&filter!==a.status)continue;if(q&&!((a.title||'Без названия')+' '+(a.author||'')+' '+(a.category||'')+' '+(a.question||'')).toLocaleLowerCase('ru').includes(q))continue;
  const b=action('',()=>choose(a.id),'item-row'+(a.id===selected?' active':''));
  b.setAttribute('aria-current',a.id===selected?'true':'false');b.append(E('strong','',a.title.trim()||'Без названия'),E('small',a.status==='published'?'is-published':'',status(a)));list.append(b);
 }
 if(!list.children.length)list.append(E('p','small-status','Нет материалов по этому фильтру.'));
 updateActions();
}
function choose(id){selected=id;view='edit';expandedInsert=null;const a=current();collapsed=new Set(a?.blocks?.length>9?a.blocks.slice(2).map(b=>b.id):[]);message('');renderSidebar();renderEditor();}
function setSection(s){
 section=s;filter='all';$('searchItems').value='';document.querySelectorAll('.filter-tabs button').forEach(b=>{const on=b.dataset.filter==='all';b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
 for(const [key,id] of [['articles','navArticles'],['videos','navVideos'],['questions','navQuestions']]){const on=key===s;$(id).classList.toggle('active',on);$(id).setAttribute('aria-pressed',String(on));}
 choose(project[s][0]?.id||null);
}
function newItem(){
 const a=section==='articles'?M.newArticle():section==='questions'?M.newQuestion():{id:M.uid(),title:'',description:'',youtubeId:'',status:'draft'};
 project[section].unshift(a);filter='all';$('searchItems').value='';document.querySelectorAll('.filter-tabs button').forEach(b=>{const active=b.dataset.filter==='all';b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
 dirty(a);choose(a.id);requestAnimationFrame(()=>$('editContent').querySelector('input')?.focus());}
function updateTab(){for(const [id,v] of [['editTab','edit'],['previewTab','preview']]){$(id).classList.toggle('active',view===v);$(id).setAttribute('aria-pressed',String(view===v));}$('editContent').hidden=view!=='edit';$('previewContent').hidden=view!=='preview';}
function renderEditor(){
 const a=current();$('emptyEditor').hidden=!!a;$('editorView').hidden=!a;updateActions();if(!a)return;
 updateTab();if(view==='preview'){renderPreview(a);return;}
 const panel=$('editContent');panel.replaceChildren();
 if(section==='articles')renderArticleForm(a,panel);else if(section==='questions')renderQuestionForm(a,panel);else renderVideoForm(a,panel);
}
function setView(v){view=v;renderEditor();}
function headerFields(a){
 const panel=E('section','editor-panel');
 const title=input('text',a.title,'Название статьи',v=>{a.title=v;changed(a,true);},400);title.className='title-input';
 panel.append(field('Заголовок',title));
 const meta=E('div','meta-fields');
 meta.append(field('Автор',input('text',a.author,'Имя автора',v=>{a.author=v;changed(a);},250)),field('Рубрика',input('text',a.category,'Например: Исследования',v=>{a.category=v;changed(a);},250)),field('Дата',input('date',a.date,'',v=>{a.date=v;changed(a);})));
 panel.append(meta,field('Краткое описание для списка статей',area(a.summary,'Если оставить пустым, будет использовано начало статьи.',v=>{a.summary=v;changed(a);},3)));
 const coverTitle=E('h3','','Обложка статьи');coverTitle.style.marginTop='16px';panel.append(coverTitle,E('p','metadata-hint','Обложка показывается целиком, без обрезки, в списке статей. Для иллюстрации в тексте добавь блок «Фотография».'));
 panel.append(imageControl(a,a.cover,im=>{a.cover=im;changed(a);renderEditor();},{label:'Выбрать обложку',caption:false}));
 return panel;
}
function renderArticleForm(a,root){
 root.append(headerFields(a));renderBodyEditor(a,root,'Содержание','Вставь текст целиком или добавляй его по блокам. Фотографии можно разместить в любом месте.');
}
function renderBodyEditor(a,root,title,hint){
 const panel=E('section','editor-panel');panel.append(E('h2','',title),E('p','metadata-hint',hint));
 const toolbar=E('div','block-toolbar');for(const type of blockTypes(a))toolbar.append(action('+ '+LABEL[type],()=>addBlock(a,type)));panel.append(toolbar);
 const stack=E('div','block-stack');a.blocks.forEach((b,i)=>stack.append(renderBlock(a,b,i)));if(!a.blocks.length)stack.append(E('p','small-status','Добавь первый блок.'));panel.append(stack);
 if(a.blocks.length){const more=E('div','block-toolbar');more.style.marginTop='15px';for(const type of blockTypes(a))more.append(action('+ '+LABEL[type],()=>addBlock(a,type)));panel.append(more);}
 root.append(panel);root.append(footnotePanel(a));
}
function addBlock(a,type,after){
 const b=M.newBlock(type),index=after===undefined?a.blocks.length:a.blocks.findIndex(x=>x.id===after)+1;
 a.blocks.splice(Math.max(0,index),0,b);collapsed.delete(b.id);expandedInsert=null;changedBody(a);renderEditor();
 requestAnimationFrame(()=>{const node=document.getElementById('block-'+b.id);node?.scrollIntoView({block:'center',behavior:'smooth'});node?.querySelector('textarea,input:not([type=file])')?.focus({preventScroll:true});});
}
function blockSummary(b){if(b.type==='image')return b.caption||b.alt||(b.src?'Фотография загружена':'');if(b.type==='gallery')return b.images.length+' фото';return (b.text||'').replace(/\s+/g,' ').slice(0,80);}
function renderBlock(a,b,index){
 const item=E('section','edit-block');item.id='block-'+b.id;
 const head=E('div','block-head'),label=E('span','block-label',LABEL[b.type]+(blockSummary(b)?' · '+blockSummary(b):''));
 const tools=E('div','block-tools'),isCollapsed=collapsed.has(b.id);
 const fold=action(isCollapsed?'▸':'▾',()=>{if(collapsed.has(b.id))collapsed.delete(b.id);else collapsed.add(b.id);renderEditor();},'icon-button',isCollapsed?'Развернуть блок':'Свернуть блок');fold.setAttribute('aria-expanded',String(!isCollapsed));
 head.append(label,tools);tools.append(fold);
 const up=action('↑',()=>shift(a,b,-1),'icon-button','Переместить блок вверх'),down=action('↓',()=>shift(a,b,1),'icon-button','Переместить блок вниз');up.disabled=index===0;down.disabled=index===a.blocks.length-1;
 tools.append(up,down,action('+',()=>{expandedInsert=expandedInsert===b.id?null:b.id;renderEditor();},'icon-button','Вставить блок после этого'),action('×',()=>{if(!M.meaningful(b)||confirm('Удалить этот блок?')){a.blocks=a.blocks.filter(x=>x.id!==b.id);changedBody(a);renderEditor();}},'icon-button','Удалить блок'));
 item.append(head);
 const updateLabel=()=>label.textContent=LABEL[b.type]+(blockSummary(b)?' · '+blockSummary(b):'');
 if(!isCollapsed){
  const body=E('div','block-body');
  if(b.type==='image'){
   body.append(imageControl(a,b,im=>{Object.assign(b,im||{src:'',alt:'',caption:''});changedBody(a);renderEditor();},{label:'Загрузить фотографию',caption:true}));
   const options=E('div','block-extra');
   const placement=select([['center','По центру · без обтекания'],['left','Слева · без обтекания'],['right','Справа · без обтекания'],['wrap-left','Слева · текст справа'],['wrap-right','Справа · текст слева']],b.wrap?'wrap-'+b.align:b.align,v=>{
    if(v.startsWith('wrap-')){
     b.wrap=true;b.align=v.slice(5);
     if(b.width==='full'){b.width='large';size.value='large';}
    }else{delete b.wrap;b.align=v;}
    changedBody(a);
   });
   const size=select([['small','Небольшая'],['medium','Средняя'],['large','Большая'],['full','На всю ширину']],b.width,v=>{
    b.width=v;
    if(v==='full'&&b.wrap){delete b.wrap;placement.value=b.align;}
    changedBody(a);
   });
   options.append(field('Размер',size),field('Расположение и обтекание',placement));body.append(options,E('p','metadata-hint','Для обтекания поставь фотографию перед текстом, который должен идти рядом. На узком экране фотография будет отдельным блоком. Размер «На всю ширину» выключает обтекание.'));
  }else if(b.type==='gallery'){
   const gallery=E('div','gallery-editor');b.images.forEach((im,i)=>{
    const box=imageControl(a,im,next=>{if(next)b.images[i]=next;else b.images.splice(i,1);changedBody(a);renderEditor();},{label:'Заменить фото',caption:true});
    gallery.append(box);
   });
   gallery.append(uploadButton('Добавить фотографии',true,async files=>{
    await uploadFiles(files,a,imgs=>{if(!a.blocks.includes(b))return;b.images.push(...imgs);changedBody(a);renderEditor();});
   }));body.append(gallery);
  }else{
   const text=area(b.text,b.type==='list'?'Каждый пункт с новой строки.':b.type==='heading'?'Введите подзаголовок':'Напиши или вставь текст',v=>{b.text=v;changedBody(a);updateLabel();refreshFootnoteLabels(a);},b.type==='heading'?2:b.text?.length>500?7:4);
   if(b.type==='heading')text.className='heading-text';
   if(b.type==='list'){const kind=field('Вид списка',select([['false','Маркированный'],['true','Нумерованный']],String(b.ordered),v=>{b.ordered=v==='true';changedBody(a);}));body.append(kind);}
   body.append(formatTools(text,a,b.type==='quote'),text);
   if(b.type==='quote')body.append(field('Источник цитаты',input('text',b.attribution,'Например: Матфея 23:1-12',v=>{b.attribution=v;changedBody(a);},2000)),E('p','metadata-hint','Номера стихов распознаются по диапазону в источнике. При необходимости выдели цифру и нажми «Номер стиха».'));
  }item.append(body);
 }
 if(expandedInsert===b.id){
  const between=E('div','insert-between'),picker=select([['','Выбрать блок…'],...blockTypes(a).map(t=>[t,LABEL[t]])],'',v=>{if(v)addBlock(a,v,b.id);});
  between.append(picker,action('Отмена',()=>{expandedInsert=null;renderEditor();}));item.append(between);
 }
 return item;
}
function shift(a,b,d){const i=a.blocks.indexOf(b),j=i+d;if(j<0||j>=a.blocks.length)return;[a.blocks[i],a.blocks[j]]=[a.blocks[j],a.blocks[i]];changedBody(a);renderEditor();requestAnimationFrame(()=>document.getElementById('block-'+b.id)?.scrollIntoView({block:'nearest'}));}
function formatTools(t,a,quote=false){
 const row=E('div','format-tools');
 const format=(before,after,placeholder)=>{
  const from=t.selectionStart,to=t.selectionEnd;const v=t.value.slice(from,to)||placeholder;
  t.setRangeText(before+v+after,from,to,'select');t.focus();t.setSelectionRange(from+before.length,from+before.length+v.length);t.dispatchEvent(new Event('input',{bubbles:true}));
 };
 row.append(action('Жирный',()=>format('**','**','текст')),action('Курсив',()=>format('*','*','текст')),action('Подчеркнуть',()=>format('__','__','текст')),action('Выделить цветом',()=>format('==','==','текст')),action('Зачеркнуть',()=>format('~~','~~','текст')),action('Ссылка',()=>{
  const url=prompt('Введи адрес ссылки (https://…)','https://');if(!url)return;
  try{const u=new URL(url);if(!['http:','https:'].includes(u.protocol))throw Error();format('[',']('+u.href+')','название ссылки');}catch{message('Введи действительный адрес http:// или https://.',true);}
 }));
 if(quote)row.append(action('Номер стиха',()=>{
  const from=t.selectionStart,to=t.selectionEnd,selected=t.value.slice(from,to);
  const number=selected||prompt('Введи номер стиха','1');
  if(number===null)return;
  if(!/^[1-9]\d{0,2}$/.test(number)){message('Выдели только цифры номера стиха (от 1 до 999).',true);return;}
  t.setRangeText('^{'+number+'}',from,to,'end');t.focus();t.dispatchEvent(new Event('input',{bubbles:true}));
 },'','Сделать номер стиха надстрочным'));
 if(a)row.append(action('Сноска',()=>insertFootnote(a,t),'footnote-tool','Вставить сноску в текст'));return row;
}
function footnoteLabel(a,id){
 const position=M.footnoteIds(a.blocks).indexOf(id);
 return 'Сноска [^'+id+']'+(position<0?' · нет ссылки в тексте':' · № '+(position+1)+' на сайте');
}
function refreshFootnoteLabels(a){
 const labels=$('footnoteList')?.querySelectorAll('[data-footnote-label]')||[];
 const ids=M.footnoteIds(a.blocks);
 for(const label of labels){
  const id=label.dataset.footnoteLabel,position=ids.indexOf(id);
  label.textContent='Сноска [^'+id+']'+(position<0?' · нет ссылки в тексте':' · № '+(position+1)+' на сайте');
 }
}
function footnotePanel(a){
 const panel=E('section','editor-panel footnote-editor');panel.append(E('h2','','Сноски'),E('p','metadata-hint','Поставь курсор в нужном месте текста и нажми «Сноска» над текстовым полем. Метка [^1] в редакторе станет надстрочным номером на сайте. Сноски автоматически появятся в конце материала.'));
 const list=E('div','footnote-editor-list');list.id='footnoteList';panel.append(list);
 renderFootnoteList(a,list);return panel;
}
function renderFootnoteList(a,list=$('footnoteList')){
 if(!list)return;
 list.replaceChildren();
 if(!a.footnotes?.length){list.append(E('p','small-status','Сносок пока нет.'));return;}
 for(const note of a.footnotes){
  const row=E('div','footnote-editor-row');
  const box=E('div','footnote-editor-field');
  const text=area(note.text,'Текст сноски или источник',v=>{note.text=v;changedBody(a);},3);text.maxLength=50000;
  const wrap=field(footnoteLabel(a,note.id),text);wrap.querySelector('label').dataset.footnoteLabel=note.id;box.append(wrap);
  const remove=action('Удалить',()=>{
   if(!confirm('Удалить эту сноску и все её ссылки в тексте?'))return;
   const marker='[^'+note.id+']';
   for(const b of a.blocks)if(typeof b.text==='string')b.text=b.text.split(marker).join('');
   a.footnotes=a.footnotes.filter(n=>n.id!==note.id);
   changedBody(a);renderEditor();
  },'danger');
  row.append(box,remove);list.append(row);
 }
}
function insertFootnote(a,t){
 // Capture the caret before the dialog takes focus. Selected words are retained.
 const at=t.selectionEnd??t.value.length;
 const dialog=E('dialog','footnote-dialog');dialog.setAttribute('aria-label','Добавить сноску');
 const form=E('form'),head=E('h2','','Добавить сноску');
 const text=area('','Напиши пояснение, источник или библиографическую ссылку',()=>{},5);text.required=true;text.maxLength=50000;
 const hint=E('p','metadata-hint','Ссылка будет вставлена в указанное место текста; пояснение появится в конце материала.');
 const footer=E('div','footnote-dialog-actions'),cancel=action('Отмена',()=>dialog.close(),'secondary'),submit=E('button','','Вставить сноску');submit.type='submit';
 footer.append(cancel,submit);form.append(head,hint,field('Текст сноски',text),footer);dialog.append(form);document.body.append(dialog);
 dialog.addEventListener('close',()=>{dialog.remove();if(t.isConnected)t.focus({preventScroll:true});});
 form.onsubmit=e=>{
  e.preventDefault();const value=text.value.trim();if(!value){text.focus();return;}if(!isAlive(a)||!t.isConnected){dialog.close();return;}
  const id=M.nextFootnoteId(a);(a.footnotes??=[]).push({id,text:value});
  t.setRangeText('[^'+id+']',at,at,'end');t.dispatchEvent(new Event('input',{bubbles:true}));
  renderFootnoteList(a);dialog.close();
 };
 dialog.showModal();text.focus();
}
function uploadButton(label,multiple,onFiles){
 const wrap=E('div','media-buttons'),f=E('input');f.type='file';f.accept='image/jpeg,image/png,image/webp,image/gif,image/avif';f.multiple=multiple;f.hidden=true;
 f.onchange=()=>{const files=[...f.files];f.value='';if(files.length)onFiles(files);};wrap.append(action(label,()=>f.click(),'secondary'),f);return wrap;
}
function readData(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error||Error('Чтение файла не удалось'));r.readAsDataURL(file);});}
function decode(src){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Не удалось декодировать изображение'));i.src=src;});}
async function processImage(file){
 if(!/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type))throw Error('Поддерживаются JPG, PNG, WebP, GIF и AVIF.');
 if(file.size>18*1024*1024)throw Error('Фотография больше 18 МБ. Уменьши файл и повтори.');
 const data=await readData(file),img=await decode(data);
 if(!M.imageSrc(data))throw Error('Файл не поддерживается.');
 if(img.width*img.height>100000000)throw Error('Слишком большое разрешение фотографии.');
 let src=data,ratio=Math.min(1,2000/Math.max(img.width,img.height));
 // Preserve small originals and animated GIFs; resize large still images for page loading.
 if(file.type==='image/gif'&&file.size>5*1024*1024)throw Error('GIF должен быть не больше 5 МБ.');
 if(file.type!=='image/gif'&&(ratio<1||file.size>1300000)){
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));const ctx=canvas.getContext('2d');if(!ctx)throw Error('Браузер не поддерживает обработку фото.');
  ctx.drawImage(img,0,0,canvas.width,canvas.height);src=canvas.toDataURL('image/webp',.88);
  if(!M.imageSrc(src))throw Error('Не удалось сохранить изображение.');
 }
 return {src,alt:file.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' '),caption:''};
}
async function uploadFiles(files,a,done){
 imageTasks++;message('Подготавливаю фотографии…');
 const results=[],errors=[];
 try{for(const f of files){try{results.push(await processImage(f));}catch(e){errors.push(f.name+': '+e.message);}}
 if(isAlive(a)&&results.length)done(results);
 if(errors.length)message(errors.join(' • '),true);else message(results.length+' фото добавлено.');
 }finally{imageTasks--;}}
function imageControl(a,im,onChange,opts={}){
 const has=!!im?.src&&!!R.asset(im.src,PREFIX),box=E('div','media-box'+(!has?' no-image':''));
 if(has){const pic=E('img');pic.src=R.asset(im.src,PREFIX);pic.alt=im.alt||'Фотография';box.append(pic);}
 const fields=E('div','media-fields');
 if(!has)fields.append(E('p','media-empty','Выбери изображение или перетащи файл сюда.'));
 else{
  fields.append(field('Описание изображения (для доступности)',input('text',im.alt,'Что на фотографии?',v=>{im.alt=v;changed(a);},2000)));
  if(opts.caption)fields.append(field('Подпись под фотографией',input('text',im.caption,'Подпись (необязательно)',v=>{im.caption=v;changed(a);},2000)));
 }
 const buttons=uploadButton(has?'Заменить':opts.label||'Загрузить фото',false,files=>uploadFiles(files,a,imgs=>onChange(imgs[0])));
 if(has)buttons.append(action('Удалить фото',()=>{if(confirm('Убрать фотографию?'))onChange(null);},'secondary'));
 fields.append(buttons);box.append(fields);
 box.ondragover=e=>{e.preventDefault();box.style.borderColor='#203d50';};box.ondragleave=()=>box.style.borderColor='';box.ondrop=e=>{e.preventDefault();box.style.borderColor='';const files=[...e.dataTransfer.files];if(files.length)uploadFiles(files.slice(0,1),a,imgs=>onChange(imgs[0]));};return box;
}
function renderQuestionForm(a,root){
 // Legacy title was the question. Retain it before allowing a separate topic.
 if(typeof a.question!=='string')a.question=a.title;
 if(!Array.isArray(a.blocks))a.blocks=M.questionBlocks(a).map(b=>({...b,id:M.uid()}));
 const panel=E('section','editor-panel');
 const title=input('text',a.title,'Например: Смысл притчи о неправедном судье',v=>{a.title=v;changed(a,true);},600);title.className='title-input';
 const prompt=area(a.question,'Вставь сам вопрос читателя, без личных сведений',v=>{a.question=v;changed(a,true);},5);prompt.maxLength=500000;
 panel.append(field('Тема (заголовок)',title),field('Вопрос читателя (описание темы)',prompt),E('p','metadata-hint','Тема и начало вопроса появятся в списке. При открытии ответа будет виден полный вопрос.'),field('Подпись к ответу (необязательно)',input('text',a.author,'Имя автора',v=>{a.author=v;changed(a);},250)));root.append(panel);
 renderBodyEditor(a,root,'Ответ','Добавляй текст, цитаты с источниками, подзаголовки, списки и сноски. Для выделения текста используй кнопки над полем.');
 const mail=E('section','editor-panel');mail.append(E('h2','','Личный ответ читателю'));
 const check=E('input');check.type='checkbox';check.id='questionReplySent';check.checked=!!a.replied;
 const label=E('label');label.append(check,document.createTextNode(' Личный ответ отправлен по электронной почте'));
 check.onchange=()=>{a.replied=check.checked;changed(a);};
 const reply=action('Ответить по почте',()=>{if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email||'')){message('Введи корректную почту читателя.',true);return;}const text=M.answerText(a);if(!text.trim()){message('Сначала напиши ответ.',true);return;}location.href='mailto:'+encodeURIComponent(a.email)+'?subject='+encodeURIComponent('Кэрэн Ор — '+(a.title||'Ответ на вопрос'))+'&body='+encodeURIComponent(text);message('Отправь письмо в почтовой программе, затем отметь отправку.');},'secondary');
 mail.append(field('Почта читателя (не публикуется)',input('email',a.email||'','Адрес из входящего письма',v=>{a.email=v.trim();a.replied=false;check.checked=false;changed(a);},254)),reply,label,E('p','metadata-hint','Сначала отправь личный ответ и подтверди отправку. Почта читателя останется только в приватном проекте. В письмо попадёт обычный текст, включая источники и сноски.'));root.append(mail);
}
function renderVideoForm(a,root){
 const panel=E('section','editor-panel');panel.append(field('Название видео',input('text',a.title,'Название',v=>{a.title=v;changed(a,true);},300)));
 const link=input('url',a.youtubeId?'https://youtu.be/'+a.youtubeId:'','https://www.youtube.com/watch?v=…',v=>{a.youtubeId=M.videoId(v);changed(a);});
 panel.append(field('Ссылка на видео YouTube',link),E('p','metadata-hint','Ролик не загружается в файлы сайта. Посетитель сможет смотреть его через встроенный YouTube-плеер.'),field('Описание',area(a.description,'Необязательное описание',v=>{a.description=v;changed(a);},5)));root.append(panel);
}
function renderPreview(a){
 const root=$('previewContent');root.replaceChildren();
 const surface=E('div','preview-surface');
 if(section==='articles'){const card=E('div','preview-card');card.append(E('p','small-status','В списке статей'),R.card(a,PREFIX));surface.append(card);const read=E('div','article-reader');R.article(read,a,PREFIX);surface.append(read);}
 else if(section==='questions'){const card=E('div','preview-card');card.append(E('p','small-status','В списке ответов'),R.questionCard(a));surface.append(card);const read=E('div','question-reader');R.answer(read,a);surface.append(read);}
 else if(M.videoId(a.youtubeId))surface.append(R.youtube(a));
 else surface.append(E('p','','Добавь действительную ссылку YouTube, чтобы увидеть видео.'));
 root.append(surface);for(const a of surface.querySelectorAll('a.scripture-ref')){a.href='../'+a.getAttribute('href');a.target='_blank';a.rel='noopener';}
}
function toggleStatus(){
 const a=current();if(!a)return;
 if(a.status==='published'){a.status='draft';changed(a,true);message('Материал исключён из следующей публикации. Нажми «Опубликовать / обновить сайт», чтобы применить изменения.');return;}
 const problem=section==='articles'?M.validateArticle(a):section==='questions'?M.validateQuestion(a):M.validateVideo(a);if(problem){message(problem,true);return;}
 a.status='published';changed(a,true);message('Материал включён в следующую версию сайта. Нажми «Опубликовать / обновить сайт», чтобы применить изменения.');
}
function duplicateItem(){
 const a=current();if(!a)return;
 const next=section==='articles'?M.duplicate(a):{...M.copy(a),id:M.uid(),title:a.title+' — копия',status:'draft'};if(section==='questions'){next.email='';next.replied=false;if(next.blocks)next.blocks.forEach(b=>b.id=M.uid());}
 project[section].unshift(next);dirty(next);filter='all';$('searchItems').value='';document.querySelectorAll('.filter-tabs button').forEach(b=>{const active=b.dataset.filter==='all';b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});choose(next.id);
}
function deleteItem(){
 const a=current();if(!a)return;if(!confirm('Удалить «'+(a.title||'Без названия')+'» из проекта?'+(a.status==='published'?' На сайте материал исчезнет после обновления.':'')))return;
 project[section]=project[section].filter(x=>x.id!==a.id);dirty();choose(project[section][0]?.id||null);message('Материал удалён из проекта.');
}
function download(filename,content,type){
 const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function backup(){
 if(!project)return;
 download('keren-or-project-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(M.normalize(project),null,2),'application/json;charset=utf-8');message('Резервная копия подготовлена для загрузки. Сохрани её в надёжном месте.');
}
async function importProject(file){
 if(!file)return;
 if(file.size>100*1024*1024){message('Файл резервной копии слишком велик (больше 100 МБ).',true);return;}
 let next;try{next=M.normalize(JSON.parse(await file.text()));}catch(e){message('Не удалось прочитать резервную копию: '+e.message,true);return;}
 if(!confirm('Восстановить проект из файла? Текущие материалы в редакторе будут заменены. Рекомендуется сначала скачать резервную копию.'))return;
 project=next;dirty();setSection('articles');await saveNow();message('Проект восстановлен. Проверь статьи и нажми «Обновить сайт», когда будешь готов.');
}
function result(text,error=false){const p=$('publishResult');p.textContent=text;p.classList.toggle('error',error);}
function preparePublic(){
 if(imageTasks)throw Error('Дождись окончания загрузки фотографий.');
 return M.serialize(project);
}
async function fingerprint(text){
 const bytes=new TextEncoder().encode(text),result=await crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(result)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
async function readPublic(){
 const response=await fetch('../site-content.js?editor-check='+Date.now(),{cache:'no-store',credentials:'same-origin'});
 if(!response.ok)throw Error('Не удалось прочитать опубликованный сайт.');
 const text=await response.text(),match=text.match(/^\s*window\.KEREN_CONTENT\s*=\s*([\s\S]+?)\s*;\s*$/);
 if(!match)throw Error('Формат публичного файла не распознан.');
 const data=M.normalize(JSON.parse(match[1])); return {data,fingerprint:await fingerprint(M.serialize(data))};
}
let publishingCheck=false,checkedFingerprint='';
async function verifyPublic(){
 const fresh=await readPublic(),local=await fingerprint(preparePublic());
 if(!baseFingerprint||fresh.fingerprint===local||fresh.fingerprint===lastExported){
  if(baseFingerprint!==fresh.fingerprint){baseFingerprint=fresh.fingerprint;dirty();await saveNow();}
 }
 if(fresh.fingerprint!==baseFingerprint)throw Error('Сайт обновился после открытия редактора. Скачай резервную копию и нажми «Сверить с опубликованным сайтом», прежде чем публиковать.');
 checkedFingerprint=fresh.fingerprint;return fresh;
}
async function syncPublic(){
 if(!project||publishingCheck)return;
 try{
  const fresh=await readPublic(),local=await fingerprint(preparePublic());
  if(fresh.fingerprint===local||fresh.fingerprint===lastExported||fresh.fingerprint===baseFingerprint){
   baseFingerprint=fresh.fingerprint;dirty();await saveNow();message('Редактор сверён с опубликованным сайтом. Твои черновики сохранены.');return;
  }
  if(!confirm('На сайте есть другая версия материалов. Загрузить её в редактор? Текущий проект будет скачан как резервная копия, а черновики будут сохранены.'))return;
  backup();
  const merged=M.copy(fresh.data),ids=new Set([...merged.articles,...merged.questions,...merged.videos].map(x=>x.id));
  for(const key of ['articles','videos','questions'])for(const item of project[key])if(item.status==='draft'){
   const copy=M.copy(item);if(ids.has(copy.id))copy.id=M.uid();ids.add(copy.id);merged[key].push(copy);
  }
  project=M.normalize(merged);baseFingerprint=fresh.fingerprint;lastExported='';dirty();setSection('articles');await saveNow();
  message('Актуальные публикации загружены. Черновики сохранены; прежние материалы находятся в скачанной резервной копии.');
 }catch(e){message(e.message,true);}
}
async function openPublish(){
 if(!project||publishingCheck)return;
 let data;try{data=M.publicData(project);preparePublic();}catch(e){message(e.message,true);return;}
 $('publishCount').textContent='Статей: '+data.articles.length+'. Видео: '+data.videos.length+'. Ответов: '+data.questions.length+'.';
 $('downloadSite').disabled=true;$('folderSupport').textContent='Проверяю опубликованную версию…';result('');$('publishDialog').showModal();publishingCheck=true;
 try{await verifyPublic();$('downloadSite').disabled=false;$('folderSupport').textContent='Версия проверена. Можно скачать файл.';}
 catch(e){$('folderSupport').textContent='Проверка не прошла.';result(e.message,true);}
 finally{publishingCheck=false;saveNow();}
}
async function exportSite(){
 if(publishingCheck)return;publishingCheck=true;$('downloadSite').disabled=true;
 try{await verifyPublic();const text=preparePublic();lastExported=await fingerprint(text);dirty();await saveNow();download('site-content.js',text,'application/javascript;charset=utf-8');result('Файл скачан. Открой загрузку GitHub и загрузи именно site-content.js.');}
 catch(e){result(e.message,true);}
 finally{publishingCheck=false;$('downloadSite').disabled=false;}
}
async function checkPublished(){
 if(!project)return;
 $('checkPublished').disabled=true;result('Проверяю размещённый сайт…');
 try{
  const fresh=await readPublic(),expected=lastExported||await fingerprint(preparePublic());
  if(fresh.fingerprint===expected){
   baseFingerprint=fresh.fingerprint;dirty();await saveNow();result('Готово! Материалы опубликованы и доступны посетителям. Можно открыть сайт.');
  }else{result('На сайте пока другая версия материалов. Проверь, что в GitHub загружен файл site-content.js и сборка завершилась. Затем повтори проверку.',true);}
 }catch(e){result('Не удалось проверить сайт: '+e.message,true);}
 finally{$('checkPublished').disabled=false;}
}
async function init(){
 try{try{const fresh=await readPublic();window.KEREN_CONTENT=fresh.data;}catch{}project=await loadProject();if(!baseFingerprint){baseFingerprint=await fingerprint(M.serialize(initial()));}revision=1;setSection('articles');setState('Проект открыт');saveNow();}
 catch(e){message('Не удалось открыть редактор: '+e.message,true);setState('Ошибка загрузки',true);return;}
 $('navArticles').onclick=()=>setSection('articles');$('navVideos').onclick=()=>setSection('videos');$('navQuestions').onclick=()=>setSection('questions');
 $('newItem').onclick=newItem;$('emptyCreate').onclick=newItem;$('searchItems').oninput=renderSidebar;
 document.querySelectorAll('.filter-tabs button').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll('.filter-tabs button').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});renderSidebar();});
 $('saveBtn').onclick=async()=>{const ok=await saveNow();if(ok)message('Проект сохранён на этом устройстве.');};
 $('statusBtn').onclick=toggleStatus;$('editTab').onclick=()=>setView('edit');$('previewTab').onclick=()=>setView('preview');$('duplicateBtn').onclick=duplicateItem;$('deleteBtn').onclick=deleteItem;
 $('backupBtn').onclick=backup;$('importBtn').onclick=()=>$('importFile').click();$('importFile').onchange=()=>{const f=$('importFile').files[0];$('importFile').value='';importProject(f);};
 $('publishSite').onclick=openPublish;$('closeDialog').onclick=()=>$('publishDialog').close();$('syncPublic').onclick=syncPublic;$('downloadSite').onclick=exportSite;$('checkPublished').onclick=checkPublished;
 window.addEventListener('beforeunload',e=>{if(revision!==savedRevision||imageTasks){e.preventDefault();e.returnValue='';}});
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveNow();}});
}
init();
})();

