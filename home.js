'use strict';
// Home page, library sidebar, DJ, daily mixes and the big now-playing view.
{const f=api;api=async(m,p,b)=>{const j=await f(m,p,b);if(p.startsWith('/me/playlists'))for(const x of j.items||[])if(x&&!(x.name||'').trim())x.name='Untitled playlist';return j}}
const DJ='spotify:playlist:37i9dQZF1EYkqdzj48dyYq',svg=d=>{const p=el('i','pic mark');p.innerHTML='<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>';return p};
const WAVE='M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4',SUN='M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19';
async function mix(){const got=await Promise.allSettled(['/me/tracks?limit=50','/me/player/recently-played?limit=50'].map(p=>api('GET',p)));
  const u=[...new Set(got.flatMap(r=>r.value?r.value.items||[]:[]).map(x=>(x.track||x.item||{}).uri).filter(x=>x&&x.startsWith('spotify:track:')))];
  for(let i=u.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[u[i],u[j]]=[u[j],u[i]]}return u}
const playDJ=()=>run(async()=>{say('Starting DJ...',8000);
  try{await start({context_uri:DJ})}
  catch(e){if(!/^api 4/.test(e.message))throw e;const u=await mix();if(!u.length)throw e;await start({uris:u});say('Spotify would not start DJ ('+e.message+'), so this is a mix of your own songs.',15000)}});
let all,nick='',mixes=[];try{mixes=JSON.parse(localStorage.m||'[]')}catch{}
const lists=()=>all||(all=(async()=>{const l=[];for(let p='/me/playlists?limit=50';p;){const j=await api('GET',p);l.push(...(j.items||[]).filter(Boolean));p=j.next?j.next.replace('https://api.spotify.com/v1',''):''}return l})().catch(e=>{all=null;throw e}));
const own=p=>(p.owner||{}).id===me,spot=p=>(p.owner||{}).id==='spotify',by=p=>own(p)?'':'By '+((p.owner||{}).display_name||'Spotify');
const card=(n,sub,p,go)=>{const t=tile(n,p,go);if(sub)t.append(el('small','',sub));return t};
const quick=(n,p,go)=>{const b=btn('q',go);p.classList.remove('pic');b.append(p,el('span','',n));return b};
const listCard=p=>card(p.name,by(p),pic(p.images,1),()=>playlist(p));
const shelf=(name,cards)=>{if(!cards.length)return[];const s=el('div','shelf');s.append(...cards);return[el('h2','',name),s]};
views.home=async()=>{const my=turn,[pl,rec]=await Promise.all([lists().catch(e=>{if(e.message==='signin')throw e;return[]}),api('GET','/me/player/recently-played?limit=50').catch(()=>null),nick||api('GET','/me').then(j=>{me=j.id;nick=(j.display_name||'').split(' ')[0]}).catch(()=>{})]);if(my!==turn)return;
  const hr=new Date().getHours(),albums=new Map();for(const i of (rec&&rec.items)||[]){const a=i.track&&i.track.album;if(a&&a.uri&&!albums.has(a.uri))albums.set(a.uri,a)}
  const q=el('div','quick');q.append(quick('DJ',svg(WAVE),playDJ),quick('Liked Songs',heart(),()=>open('liked',1)),...pl.slice(0,6).map(p=>quick(p.name,pic(p.images),()=>playlist(p))));
  $('view').replaceChildren(el('p','hi',(hr<5?'Up late':hr<12?'Good morning':hr<17?'Good afternoon':'Good evening')+(nick?', '+nick:'')),q,
    ...shelf('Made for you',[card('DJ','Picks songs for you',svg(WAVE),playDJ),...mixes.map(m=>card(m.n,m.s||'',m.i?pic([{url:m.i,width:300}],1):svg(SUN),()=>playUri({context_uri:m.u},m.n))),...pl.filter(spot).map(listCard)]),
    ...shelf('Jump back in',[...albums.values()].slice(0,14).map(a=>card(a.name,(a.artists||[]).map(x=>x.name).join(', '),pic(a.images,1),()=>playlist(a)))),
    ...shelf('Your playlists',pl.filter(own).map(listCard)),
    ...shelf('Playlists by other people',pl.filter(p=>!own(p)&&!spot(p)).map(listCard)))};
// Playlist pages get their cover next to the name
{const old=playlist;playlist=x=>{const r=old(x),t=$('view').querySelector('h2');if(t)t.prepend(pic(x.images,1));return r}}
// Sidebar library
const side=()=>lists().then(l=>$('lib').replaceChildren(...l.map(p=>{const b=btn('',()=>playlist(p));b.append(pic(p.images),el('span','',p.name));return b})));
document.addEventListener('focusin',e=>{const t=e.target,s=t.closest('.shelf'),l=$('lib');
  if(s)s.scrollLeft=t===s.firstChild?0:Math.max(0,t.offsetLeft-s.offsetLeft-364);
  if(l.contains(t))l.scrollTop=Math.max(0,t.offsetTop-150)});
// Big now-playing view after a minute without the remote
let last=Date.now(),spotAt;const wake=()=>{last=Date.now();const w=document.body.classList.contains('idle');document.body.classList.remove('idle');if(w&&spotAt)spotAt.focus({preventScroll:true});return w};
document.addEventListener('keydown',e=>{if(wake()&&!/^Media/.test(e.key)){e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener('click',wake,true);
const tick=()=>{$('clock').textContent=new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});if(state&&!state.paused&&Date.now()-last>60000&&!document.body.classList.contains('idle')){spotAt=document.activeElement;document.body.classList.add('idle')}};
setInterval(tick,2000);tick();
if(localStorage.r){open('home',1);side().catch(()=>{})}
