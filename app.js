'use strict';
// Personal TV screen using Spotify's official Web Playback SDK. No keys are stored in this file.
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
let hush;const say=(t,ms)=>{$('msg').textContent=t||'';clearTimeout(hush);if(ms)hush=setTimeout(()=>say(''),ms)};
const h=new URLSearchParams(location.hash.slice(1));
if(h.get('r')&&h.get('c')){localStorage.r=h.get('r');localStorage.c=h.get('c')}
if(location.hash)history.replaceState(null,'',location.pathname);
let access='',until=0,busy=null,player,device='',state=null,at=0,me='',tab='',turn=0,now='';
function token(){
  if(access&&Date.now()<until)return Promise.resolve(access);
  return busy||(busy=(async()=>{
    const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',body:new URLSearchParams({grant_type:'refresh_token',refresh_token:localStorage.r,client_id:localStorage.c})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok){if(j.error==='invalid_grant')localStorage.removeItem('r');throw new Error(j.error==='invalid_grant'?'signin':'token')}
    if(j.refresh_token)localStorage.r=j.refresh_token;
    access=j.access_token;until=Date.now()+(j.expires_in-90)*1000;return access})().finally(()=>busy=null))}
async function api(method,path,body){
  const r=await fetch('https://api.spotify.com/v1'+path,{method,headers:{Authorization:'Bearer '+await token(),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});
  if(r.status===429)throw new Error('busy');if(!r.ok)throw new Error('api '+r.status);
  const t=await r.text();try{return t?JSON.parse(t):null}catch{return null}}
const why=e=>e.message==='signin'?'Please sign in again on Alexandria.':e.message==='busy'?'Spotify is busy. Try again in a minute.':'That did not work ('+e.message+'). Try again.';
const fail=e=>say(why(e),8000);
// Now playing
const clock=ms=>{const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function tint(img){try{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(img,0,0,16,16);const d=x.getImageData(0,0,16,16).data;let r=0,g=0,b=0,n=0;
  for(let i=0;i<d.length;i+=4){const w=Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2])+4;r+=d[i]*w;g+=d[i+1]*w;b+=d[i+2]*w;n+=w}
  r/=n;g/=n;b/=n;const k=62/Math.max(40,.3*r+.59*g+.11*b),f=v=>Math.round(Math.min(150,v*k));document.body.style.setProperty('--c','rgb('+f(r)+','+f(g)+','+f(b)+')')}catch{}}
$('art').crossOrigin='anonymous';$('art').onload=()=>tint($('art'));
function show(s){state=s;at=Date.now();if(!s)return;const t=s.track_window.current_track;
  if(t){now=t.uri;$('title').textContent=t.name;$('artist').textContent=t.artists.map(a=>a.name).join(', ');const u=(t.album.images.slice().sort((a,b)=>(b.width||0)-(a.width||0))[0]||{}).url||'';if(u&&$('art').src!==u)$('art').src=u;$('art').hidden=!u;$('noart').hidden=!!u}
  if(!s.paused&&$('msg').textContent.startsWith('Starting'))say('');document.body.classList.toggle('playing',!s.paused);$('toggle').setAttribute('aria-label',s.paused?'Play':'Pause');$('shuffle').classList.toggle('on',!!s.shuffle);mark();bar()}
function mark(){for(const e of document.querySelectorAll('.row em'))e.textContent=e.parentNode.dataset.uri===now&&now?'Playing':e.dataset.t||''}
function bar(){if(state&&state.duration){const p=Math.min(state.duration,state.position+(state.paused?0:Date.now()-at));$('fill').style.transform='scaleX('+p/state.duration+')';$('t0').textContent=clock(p);$('t1').textContent=clock(state.duration)}}
const acts={prev:()=>player.previousTrack(),next:()=>player.nextTrack(),toggle:()=>player.togglePlay(),shuffle:()=>shuffle(!(state&&state.shuffle))};
const shuffle=v=>api('PUT','/me/player/shuffle?state='+v+'&device_id='+device),start=b=>api('PUT','/me/player/play?device_id='+device,b);
async function run(f){try{if(!device)return say('Still connecting to Spotify...',5000);if(player.activateElement)await player.activateElement();await f()}catch(e){fail(e)}}
const playUri=(b,name)=>run(async()=>{say('Starting '+name+'...',6000);await start(b)});
// Building blocks
const pic=(im,big)=>{const l=(im||[]).slice().sort((a,b)=>(a.width||0)-(b.width||0)),u=(l.find(i=>(i.width||0)>=(big?180:60))||l[l.length-1]||{}).url;if(!u)return el('i','pic');const i=new Image();i.src=u;i.alt='';i.loading='lazy';if(big)i.className='pic';return i};
const btn=(c,go)=>{const b=el('button',c);b.go=go;return b};
function row(name,sub,im,uri,right,go){const b=btn('row',go),s=el('span'),m=el('em');b.dataset.uri=uri||'';m.dataset.t=right||'';s.append(el('b','',name),el('small','',sub));b.append(pic(im),s,m);return b}
const song=(t,go)=>row(t.name,(t.artists||[]).map(a=>a.name).join(', '),t.album&&t.album.images,t.uri,clock(t.duration_ms||0),go);
function tile(name,p,go){const b=btn('tile',go);b.append(p,el('span','',name));return b}
const heart=()=>{const d=el('i','pic mark');d.innerHTML='<svg viewBox="0 0 24 24"><path class="f" d="M12 21 4 13a5.3 5.3 0 0 1 8-7 5.3 5.3 0 0 1 8 7z"/></svg>';return d};
const note=t=>$('view').replaceChildren(el('p','note',t));
// A long list that loads more as you scroll. play(tracks,index) starts the chosen song.
async function songs(path,pickTrack,play,head){const my=turn,v=$('view'),all=[];let next=path,loading=null;v.replaceChildren(...(head||[]),el('p','note','Loading...'));
  const more=()=>loading||(next?loading=(async()=>{const j=await api('GET',next);if(my!==turn)return;next=j.next?j.next.replace('https://api.spotify.com/v1',''):'';v.querySelector('.note')?.remove();
    for(const x of j.items||[]){const t=pickTrack(x);if(!t||!t.uri||t.is_local)continue;const n=all.push(t)-1;v.append(song(t,()=>play(all,n)))}mark();if(!all.length&&!next)v.append(el('p','note','No songs here yet.'))})().finally(()=>loading=null):Promise.resolve());
  v.more=()=>more().catch(fail);await more();return all}
const from=(all,n)=>({uris:all.slice(n,n+100).map(t=>t.uri)});
const views={
  async playlists(){const my=turn,v=$('view'),g=el('div','grid');v.replaceChildren(g);g.append(tile('Liked Songs',heart(),()=>open('liked',1)));
    for(let p='/me/playlists?limit=50';p;){const j=await api('GET',p);if(my!==turn)return;for(const x of j.items||[])if(x)g.append(tile(x.name,pic(x.images,1),()=>playlist(x)));p=j.next?j.next.replace('https://api.spotify.com/v1',''):''}},
  async liked(){const play=(all,n)=>playUri(from(all,n),all[n].name);let all=[];
    const whole=mix=>run(async()=>{say('Starting Liked Songs...',6000);if(mix)await shuffle(true);try{await start({context_uri:'spotify:user:'+me+':collection'})}catch{const u=from(all,0);if(mix)u.uris.sort(()=>Math.random()-.5);await start(u)}});
    try{all=await songs('/me/tracks?limit=50',x=>x.track||x.item,play,[buttons(whole)])}catch(e){if(e.message==='api 403')note('To show your Liked Songs, sign in once more on Alexandria.');else throw e}},
  async recent(){const seen=new Set();try{await songs('/me/player/recently-played?limit=50',x=>{const t=x.track;if(!t||seen.has(t.uri))return;seen.add(t.uri);return t},(all,n)=>playUri(from(all,n),all[n].name))}catch(e){if(e.message==='api 403')note('To show what you played lately, sign in once more on Alexandria.');else throw e}},
  async search(){note(q?'Searching...':'Spell a song, artist or playlist. Results show up here as you go.');if(q)await find()}};
const buttons=go=>{const d=el('div','acts');for(const[t,m]of[['Play',false],['Shuffle',true]]){const b=btn('act',()=>go(m));b.textContent=t;d.append(b)}return d};
async function open(t,focus){tab=t;turn++;const v=$('view');v.more=null;v.back=null;v.scrollTop=0;v.className=t==='search'?'short':'';$('keys').hidden=t!=='search';for(const b of $('tabs').children)b.classList.toggle('on',b.dataset.tab===t);
  const my=turn;note('Loading...');try{await views[t]()}catch(e){if(my===turn)note(why(e))}if(focus&&my===turn)(v.querySelector('button')||$('tabs').querySelector('.on')).focus({preventScroll:true})}
async function playlist(x){const my=++turn,v=$('view');v.scrollTop=0;v.back=()=>open(tab,1);v.className='';$('keys').hidden=true;
  const all=(mix)=>run(async()=>{say('Starting '+x.name+'...',6000);await shuffle(mix).catch(()=>{});await start({context_uri:x.uri})}),b=buttons(all),k=btn('act',v.back);k.textContent='Back';b.append(k);const head=[el('h2','',x.name),b];
  v.replaceChildren(...head);b.firstChild.focus({preventScroll:true});
  try{await songs((x.uri.includes(':album:')?'/albums/'+x.id+'/tracks':'/playlists/'+x.id+'/items')+'?limit=50',i=>i.item||i.track||i,(l,n)=>playUri({context_uri:x.uri,offset:{uri:l[n].uri}},l[n].name),head);if(my===turn&&!v.contains(document.activeElement))b.firstChild.focus({preventScroll:true})}
  catch(e){if(my===turn){v.replaceChildren(...head,el('p','note','Spotify does not share the song list for this one, but Play and Shuffle work.'));b.firstChild.focus({preventScroll:true})}}}
// Search
let q='',typing;
function key(k){q=k==='Delete'?q.slice(0,-1):k==='Clear'?'':k==='Space'?(q&&q+' '):q+k;q=q.replace(/ +/g,' ').slice(0,40);$('q').textContent=q?'\u200e'+q.replace(/ $/,'\u00a0')+'\u200e':'';clearTimeout(typing);turn++;if(!q.trim())return views.search();typing=setTimeout(()=>find().catch(fail),600)}
async function find(){const my=++turn,j=await api('GET','/search?type=track,artist,album,playlist&limit=10&q='+encodeURIComponent(q.trim()));if(my!==turn)return;const v=$('view'),L=k=>((j[k]||{}).items||[]).filter(Boolean),T=L('tracks'),out=[];v.scrollTop=0;
  const add=(t,l)=>{if(l.length)out.push(el('h2','',t),...l)};
  add('Songs',T.map((t,n)=>song(t,()=>playUri(from(T,n),t.name))));
  add('Artists',L('artists').slice(0,4).map(a=>row(a.name,'Artist',a.images,'','',()=>playUri({context_uri:a.uri},a.name))));
  add('Albums',L('albums').slice(0,5).map(a=>row(a.name,(a.artists||[]).map(x=>x.name).join(', '),a.images,'','',()=>playlist(a))));
  add('Playlists',L('playlists').map(p=>row(p.name,'By '+((p.owner||{}).display_name||'Spotify'),p.images,'','',()=>playlist(p))));
  if(out.length)v.replaceChildren(...out);else note('Nothing found for "'+q.trim()+'". Check the spelling.');mark()}
{const g=el('div'),box=el('p');box.id='q';for(const k of [...'abcdefghijklmnopqrstuvwxyz1234567890','Space','Delete','Clear']){const b=btn(k.length>1?'w':'',()=>key(k));b.textContent=k;g.append(b)}$('keys').append(box,g)}
// Remote control
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.go)b.go();else if(b.dataset.tab)open(b.dataset.tab);else run(acts[b.dataset.do])});
const seen=(b,r)=>{const v=b.closest('#view');if(!v)return true;const c=v.getBoundingClientRect();return r.bottom>c.top+4&&r.top<c.bottom-4};
function move(k){const a=document.activeElement,z=a.closest&&a.closest('[data-zone]');if(!z||!a.offsetParent)return $('tabs').querySelector('.on').focus();
  const r=a.getBoundingClientRect(),flat=k==='ArrowLeft'||k==='ArrowRight',sign=k==='ArrowRight'||k==='ArrowDown'?1:-1;let best,score=1e9;
  for(const b of document.querySelectorAll('button')){if(b===a||!b.offsetParent)continue;const c=b.getBoundingClientRect(),same=b.closest('[data-zone]')===z;if(!same&&!seen(b,c))continue;
    const d=flat?(sign>0?c.left-r.right:r.left-c.right):(sign>0?c.top-r.bottom:r.top-c.bottom);if(d<-6)continue;
    const off=flat?Math.max(0,c.top-r.bottom,r.top-c.bottom):Math.max(0,c.left-r.right,r.left-c.right),mid=flat?Math.abs(c.top+c.bottom-r.top-r.bottom)/2:Math.abs(c.left+c.right-r.left-r.right)/2;
    if(same&&flat&&off>0)continue;const s=d+off*4+mid*.3+(same?0:200);if(s<score){score=s;best=b}}
  if(!best)return;if(best.dataset.tab&&!a.dataset.tab)best=$('tabs').querySelector('.on');best.focus({preventScroll:true});const v=$('view');
  if(v.contains(best)){const c=best.getBoundingClientRect(),w=v.getBoundingClientRect(),first=best===v.querySelector('button');if(first)v.scrollTop=0;else if(c.bottom>w.bottom-70)v.scrollTop+=c.bottom-w.bottom+190;else if(c.top<w.top+60)v.scrollTop-=w.top-c.top+150;
    if(v.more&&v.scrollHeight-v.scrollTop<1600)v.more()}}
document.addEventListener('keydown',e=>{const k=e.key,m={MediaPlayPause:'toggle',MediaPlay:'toggle',MediaPause:'toggle',MediaTrackNext:'next',MediaTrackPrevious:'prev'}[k];
  if(m){e.preventDefault();return run(acts[m])}
  if((k==='Backspace'||k==='Escape'||k==='GoBack'||k==='BrowserBack')&&$('view').back){e.preventDefault();return $('view').back()}
  if(/^Arrow/.test(k)){e.preventDefault();move(k)}});
// Start
window.onSpotifyWebPlaybackSDKReady=()=>{
  player=new Spotify.Player({name:'Bedroom TV',getOAuthToken:cb=>token().then(cb,fail),volume:1});
  player.addListener('ready',d=>{device=d.device_id;say('')});player.addListener('not_ready',()=>{device='';say('Lost the connection. Trying again...')});
  player.addListener('player_state_changed',show);player.addListener('autoplay_failed',()=>say('Press OK on the play button to start.',9000));
  for(const[k,m]of[['initialization_error','This TV could not start the player.'],['authentication_error','Please sign in again on Alexandria.'],['account_error','Spotify Premium is needed for this.'],['playback_error','That song would not play. Try Skip.']])player.addListener(k,e=>say(m+' ('+e.message+')',12000));
  player.connect()};
if(!localStorage.r)say('Not signed in yet. Run the sign-in on Alexandria.');
else{say('Connecting to Spotify...');api('GET','/me').then(j=>me=j.id).catch(()=>{});open('playlists',1);const s=document.createElement('script');s.src='https://sdk.scdn.co/spotify-player.js';s.onerror=()=>say('Could not load Spotify. Check the internet.');document.head.append(s)}
setInterval(bar,1000);
