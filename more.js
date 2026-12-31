'use strict';
// Daily playlists, the DJ page, repeat and Up next.
const IMG='https://pickasso.spotifycdn.com/image/ab67c0de0000deef/dt/v1/img/';
const daily=mixes.filter(Array.isArray).map(([id,name,i,top])=>({id,name,top,uri:'spotify:playlist:'+id,images:i?[{url:i.startsWith('http')?i:IMG+i,width:300}]:[]}));mixes=[];
let djArt='';const next=()=>state&&state.track_window.next_tracks||[],inDJ=()=>!!(state&&state.context&&state.context.uri===DJ),pause=ms=>new Promise(r=>setTimeout(r,ms));
const djPic=()=>djArt?pic([{url:djArt,width:300}],1):svg(WAVE);
api('GET','/playlists/'+DJ.split(':')[2]).then(j=>{djArt=((j.images||[])[0]||{}).url||'';paintDJ()}).catch(()=>{});
// Spotify has no "switch it up" for outside players, so restart the DJ and, if the same music comes back, jump ahead.
const switchUp=()=>run(async()=>{say('Switching it up...',9000);const heard=new Set([now,...next().map(t=>t.uri)]);await start({context_uri:DJ});await pause(3000);
  for(let i=0;i<5&&heard.has(now);i++){await player.nextTrack();await pause(1200)}say('')});
function page(title,art){turn++;const v=$('view'),h=el('h2','',title);v.scrollTop=0;v.more=null;v.back=()=>open(tab,1);v.className='';$('keys').hidden=true;if(art)h.prepend(art);v.replaceChildren(h);return v}
const act=(t,go)=>{const b=btn('act',go);b.textContent=t;return b};
function djPage(){const v=page('DJ',djPic()),a=el('div','acts');a.append(act(inDJ()?'Switch it up':'Start DJ',()=>inDJ()?switchUp():playDJ()),act('Back',v.back));const line=el('p','note');line.id='djnow';v.append(a,line);
  const moods=daily.filter(p=>p.top);if(moods.length)v.append(...shelf('Change the mood',moods.map(listMix)));a.firstChild.focus({preventScroll:true});djLine()}
function djLine(){const l=$('djnow');if(!l)return;const t=state&&state.track_window.current_track,n=next().map(x=>x.name);
  l.textContent=inDJ()&&t?'Playing '+t.name+' by '+t.artists.map(a=>a.name).join(', ')+'.'+(n.length?' Next: '+n.join(', then ')+'.':''):'DJ picks songs for you and keeps going.';$('view').querySelector('.act').textContent=inDJ()?'Switch it up':'Start DJ'}
const listMix=p=>tile(p.name,p.images.length?pic(p.images,1):svg(SUN),()=>playlist(p));
function paintDJ(){for(const b of $('view').querySelectorAll('.tile,.q'))if(b.querySelector('span').textContent==='DJ'){b.go=()=>{if(!inDJ())playDJ();djPage()};const o=b.firstChild;if(djArt&&o.tagName!=='IMG'){const n=djPic();if(b.className==='q')n.className='';o.replaceWith(n)}}}
{const old=views.home;views.home=async()=>{const my=turn;await old();if(my!==turn)return;const s=$('view').querySelector('.shelf');if(!s)return;s.append(...daily.filter(p=>!p.top).map(listMix));s.after(...shelf('Your top mixes',daily.filter(p=>p.top).map(listMix)));paintDJ()}}
// Up next
async function upNext(){const v=page('Up next'),my=turn;let l=[];try{l=(await api('GET','/me/player/queue')).queue||[]}catch{l=next()}if(my!==turn)return;
  l=l.filter(t=>t&&t.name).slice(0,20);v.append(...l.map((t,n)=>song(t,()=>run(async()=>{say('Skipping ahead...',6000);for(let i=0;i<=n;i++){await player.nextTrack();if(i<n)await pause(500)}}))));if(!l.length)v.append(el('p','note','Nothing lined up yet. Start a playlist first.'));(v.querySelector('button')||ex.firstChild).focus({preventScroll:true})}
const icon=(d,label,go)=>{const b=btn('',go);b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>';b.setAttribute('aria-label',label);return b};
const rep=icon('M7 4 4 7l3 3M4 7h13a3 3 0 0 1 3 3v2M17 20l3-3-3-3M20 17H7a3 3 0 0 1-3-3v-2','Repeat',()=>run(()=>api('PUT','/me/player/repeat?state='+['context','track','off'][state?state.repeat_mode:0]+'&device_id='+device)));rep.id='repeat';$('controls').append(rep);
const ex=el('div');ex.id='extra';ex.dataset.zone='controls';const djb=act('DJ',()=>inDJ()?switchUp():(playDJ(),djPage()));ex.append(icon('M4 6h16M4 12h16M4 18h9','Up next',upNext),djb);$('now').append(ex);
// Keep the player bar right for DJ and repeat
let drawn;setInterval(()=>{const s=state;if(s&&s!==drawn){drawn=s;const m=s.repeat_mode||0;rep.classList.toggle('on',m>0);rep.dataset.n=m===2?'1':'';djb.classList.toggle('on',inDJ());$('from').textContent=inDJ()?'DJ is playing':'Playing from Spotify';if(inDJ()&&$('art').hidden&&djArt){$('art').src=djArt;$('art').hidden=false;$('noart').hidden=true}djLine()}},400);
const css=el('style','',`#controls{left:460px;width:360px}#repeat{opacity:.6;position:relative}#repeat.on{opacity:1;color:var(--gold)}#repeat[data-n="1"]::after{content:"1";position:absolute;right:8px;top:2px;font-size:15px;font-weight:700}
#extra{position:absolute;left:935px;top:26px;display:flex;gap:10px}#extra button{height:48px;min-width:54px;padding:0 14px;border-radius:24px;display:grid;place-items:center;background:none;color:var(--ink);font-weight:700}#extra .act{border:2px solid #fff5}#extra .act.on{background:var(--gold);border-color:var(--gold);color:#1a1509}
#extra button:focus,#controls #repeat:focus{background:var(--ink);color:#14161a;opacity:1}.idle #extra{display:none}`);document.head.append(css);
if(localStorage.r)open('home',1);
