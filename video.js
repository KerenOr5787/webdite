/* Official YouTube embedded player. Never invent an HTTP referrer for file://. */
(() => {
'use strict';
const isHttp=()=>['http:','https:'].includes(location.protocol);
function embedUrl(id,origin){const u=new URL('https://www.youtube-nocookie.com/embed/'+id);u.searchParams.set('enablejsapi','1');if(origin)u.searchParams.set('origin',origin);u.searchParams.set('rel','0');return u.href;}
let apiLoading=false,queue=[];
function withApi(fn){if(window.YT?.Player){fn();return;}queue.push(fn);if(apiLoading)return;apiLoading=true;const old=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{old?.();const tasks=queue;queue=[];tasks.forEach(f=>{try{f();}catch{}});};const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.async=true;document.head.append(script);}
function message(box,id,txt){const note=document.createElement('div');note.className='video-notice';const p=document.createElement('p');p.textContent=txt;const a=document.createElement('a');a.href='https://youtu.be/'+id;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Открыть на YouTube (запасной вариант)';note.append(p,a);box.append(note);}
function mount(box,id,title){
 box.replaceChildren();
 if(!/^[\w-]{11}$/.test(id))return;
 if(!isHttp()){message(box,id,'Для встроенного видео откройте сайт через start_site.bat (Windows) или команду python3 start_site.py. При открытии HTML как файла YouTube не получает HTTP-адрес страницы (ошибка 153).');return;}
 const frame=document.createElement('iframe');frame.src=embedUrl(id,location.origin);frame.title=title||'Видео YouTube';frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';box.append(frame);
 withApi(()=>{if(!frame.isConnected)return;new YT.Player(frame,{events:{onError:e=>{const messages={153:'YouTube не получил адрес страницы. Проверьте, что сайт открыт через HTTP(S), и разрешена передача Referer в браузере.',101:'Владелец запретил встроенное воспроизведение этого видео.',150:'Владелец запретил встроенное воспроизведение этого видео.',100:'Видео недоступно или удалено.'};if(!box.querySelector('.video-notice'))message(box,id,messages[e.data]||'YouTube не смог воспроизвести видео.');}}});});
}
window.KerenVideo={mount,embedUrl,isHttp};
})();
