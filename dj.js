'use strict';
// DJ tile: asks Spotify to start its DJ. If Spotify refuses, plays a mix of your own liked and recent songs and says so.
const DJ='spotify:playlist:37i9dQZF1EYkqdzj48dyYq';
async function mix(){const got=await Promise.allSettled(['/me/tracks?limit=50','/me/player/recently-played?limit=50'].map(p=>api('GET',p)));
  const u=[...new Set(got.flatMap(r=>r.value?r.value.items||[]:[]).map(x=>(x.track||x.item||{}).uri).filter(x=>x&&x.startsWith('spotify:track:')))];
  for(let i=u.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[u[i],u[j]]=[u[j],u[i]]}return u}
const playDJ=()=>run(async()=>{say('Starting DJ...',8000);
  try{await start({context_uri:DJ})}
  catch(e){if(!/^api 4/.test(e.message))throw e;const u=await mix();if(!u.length)throw e;await start({uris:u});say('Spotify would not start DJ ('+e.message+'), so this is a mix of your own songs.',15000)}});
function addDJ(){const g=document.querySelector('#view .grid');if(!g||g.querySelector('.dj')||!g.firstChild)return;const p=el('i','pic mark');
  p.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/></svg>';const t=tile('DJ',p,playDJ);t.classList.add('dj');g.firstChild.after(t)}
{const old=views.playlists;views.playlists=()=>{const r=old();addDJ();return r}}
addDJ();
