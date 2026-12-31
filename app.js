'use strict';
// Personal TV remote screen using Spotify's official Web Playback SDK. No keys are stored in this file.
const $=i=>document.getElementById(i),say=t=>{$('msg').textContent=t||''};
const h=new URLSearchParams(location.hash.slice(1));
if(h.get('r')&&h.get('c')){localStorage.r=h.get('r');localStorage.c=h.get('c')}
if(location.hash)history.replaceState(null,'',location.pathname);
let access='',until=0,busy=null,player,device='',state=null,at=0;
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
const fail=e=>say(e.message==='signin'?'Please sign in again on Alexandria.':e.message==='busy'?'Spotify is busy. Try again in a minute.':'That did not work ('+e.message+'). Try again.');
function show(s){state=s;at=Date.now();if(!s)return;const t=s.track_window.current_track;if(t){$('title').textContent=t.name;$('artist').textContent=t.artists.map(a=>a.name).join(', ');const u=(t.album.images[0]||{}).url||'';if($('art').src!==u&&u)$('art').src=u}
  $('toggle').textContent=s.paused?'Play':'Pause';$('shuffle').textContent='Shuffle: '+(s.shuffle?'on':'off');if(!s.paused)say('');bar()}
function bar(){if(state&&state.duration){const p=state.position+(state.paused?0:Date.now()-at);$('fill').style.transform='scaleX('+Math.min(1,p/state.duration)+')'}}
const acts={prev:()=>player.previousTrack(),next:()=>player.nextTrack(),toggle:()=>player.togglePlay(),
  shuffle:()=>api('PUT','/me/player/shuffle?state='+!(state&&state.shuffle)+'&device_id='+device)};
async function run(f){try{if(!device)return say('Still connecting to Spotify...');if(player.activateElement)await player.activateElement();await f()}catch(e){fail(e)}}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.uri)run(()=>{say('Starting '+b.dataset.name+'...');return api('PUT','/me/player/play?device_id='+device,{context_uri:b.dataset.uri})});else run(acts[b.dataset.do])});
const rows=()=>[...document.querySelectorAll('.row')].map(r=>[...r.querySelectorAll('button')]).filter(r=>r.length);
document.addEventListener('keydown',e=>{const R=rows(),k=e.key;let y=R.findIndex(r=>r.includes(document.activeElement)),x=y<0?0:R[y].indexOf(document.activeElement);
  if(k==='MediaPlayPause'||k==='MediaPlay'||k==='MediaPause'){e.preventDefault();return run(acts.toggle)}
  if(k==='MediaTrackNext'){e.preventDefault();return run(acts.next)}if(k==='MediaTrackPrevious'){e.preventDefault();return run(acts.prev)}
  if(!/^Arrow/.test(k))return;e.preventDefault();
  if(y<0){y=0;x=0}else if(k==='ArrowRight')x=Math.min(x+1,R[y].length-1);else if(k==='ArrowLeft')x=Math.max(x-1,0);
  else{const ny=y+(k==='ArrowDown'?1:-1);if(!R[ny])return;y=ny;x=Math.min(y?0:1,R[y].length-1)}
  const b=R[y][x];b.focus({preventScroll:true});if(y===1){const L=$('lists');L.scrollLeft=Math.max(0,b.offsetLeft-552)}});
async function lists(){const j=await api('GET','/me/playlists?limit=20');$('lists').replaceChildren(...(j.items||[]).filter(Boolean).map(p=>{const b=document.createElement('button'),i=new Image(),s=document.createElement('span');
  const im=p.images||[];if(im.length)i.src=(im[1]||im[0]).url;i.alt='';s.textContent=p.name;b.dataset.uri=p.uri;b.dataset.name=p.name;b.append(i,s);return b}));
  const f=$('lists').querySelector('button')||$('toggle');f.focus({preventScroll:true});if(!(j.items||[]).length)say('No playlists found on this account.')}
window.onSpotifyWebPlaybackSDKReady=()=>{
  player=new Spotify.Player({name:'Bedroom TV',getOAuthToken:cb=>token().then(cb,fail),volume:1});
  player.addListener('ready',d=>{device=d.device_id;say('')});player.addListener('not_ready',()=>{device='';say('Lost the connection. Trying again...')});
  player.addListener('player_state_changed',show);player.addListener('autoplay_failed',()=>say('Press OK on Play to start.'));
  for(const[k,m]of[['initialization_error','This TV could not start the player.'],['authentication_error','Please sign in again on Alexandria.'],['account_error','Spotify Premium is needed for this.'],['playback_error','That song would not play. Try Skip.']])player.addListener(k,e=>say(m+' ('+e.message+')'));
  player.connect()};
if(!localStorage.r)say('Not signed in yet. Run the sign-in on Alexandria.');
else{say('Connecting to Spotify...');lists().catch(fail);const s=document.createElement('script');s.src='https://sdk.scdn.co/spotify-player.js';s.onerror=()=>say('Could not load Spotify. Check the internet.');document.head.append(s)}
setInterval(bar,1000);
