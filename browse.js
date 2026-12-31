'use strict';
// Browse the whole catalog. Spotify gives small apps no charts or categories, so every page here is built from its full search.
{const b=el('button');b.dataset.tab='browse';b.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z"/></svg>';b.append('Browse');$('tabs').querySelector('[data-tab=podcasts]').before(b)}
// name | playlist words | Spotify genre name, when it has one
const GENRES=`Hip-hop|hip hop|hip hop
Latin|latin hits|latin
Regional Mexican|musica mexicana|musica mexicana
Corridos|corridos tumbados|corridos tumbados
Reggaeton|reggaeton|reggaeton
Pop|pop hits|pop
R&B|r&b|r&b
Rock|rock|rock
Country|country hits|country
Dance|dance electronic|edm
Afrobeats|afrobeats|afrobeats
Jazz|jazz|jazz
Soul and funk|soul funk classics|soul
Oldies|oldies but goodies|
80s|80s hits|
90s|90s hits|
2000s|2000s hits|
Reggae|reggae|reggae
Classical|classical music|classical
Gospel|gospel|gospel
Workout|workout|
Focus|focus instrumental|
Chill|chill|
Sleep|sleep music|
Party|party|
Road trip|road trip|`.split('\n').map(l=>l.split('|'));
const HUES=[18,142,205,344,40,262,176,300];
// Answers are kept for an hour so moving around does not ask Spotify twice.
const memo=new Map(),ask=p=>{const m=memo.get(p);if(m&&Date.now()-m.t<36e5)return m.j;const j=api('GET',p).catch(e=>{memo.delete(p);throw e});memo.set(p,{t:Date.now(),j});return j};
const hunt=(type,text,o=0)=>ask('/search?type='+type+'&limit=10&offset='+o+'&q='+encodeURIComponent(text)).then(j=>((j||{})[type+'s']||{}).items||[]).then(l=>l.filter(x=>x&&x.uri)),soft=p=>p.catch(e=>{if(e.message==='signin')throw e;return[]});
const once=(l,k)=>{const s=new Set();return l.filter(x=>{const v=k(x);if(s.has(v))return false;s.add(v);return true})};
const names=x=>(x.artists||[]).map(a=>a.name).join(', '),same=a=>(a.name+'|'+names(a)).toLowerCase();
const albumCard=(a,sub)=>card(a.name,sub||names(a),pic(a.images,1),()=>playlist(a)),listTile=p=>card(p.name,by(p),pic(p.images,1),()=>playlist(p));
const artistCard=a=>{const p=pic(a.images,1);p.classList.add('round');const t=tile(a.name,p,()=>artistPage(a));return t};
const yr=()=>new Date().getFullYear(),wall=cards=>{const g=el('div','grid');g.append(...cards);return g};
const put=(v,kids)=>{v.querySelector('.note')?.remove();v.append(...kids);mark()};
// New albums and singles from the artists he plays most
async function mine(){const top=((await api('GET','/me/top/artists?limit=10'))||{}).items||[],got=await Promise.allSettled(top.filter(Boolean).slice(0,8).map(a=>ask('/artists/'+a.id+'/albums?include_groups=album,single&limit=5')));
const old=new Date(Date.now()-120*864e5).toISOString().slice(0,10);return{top,fresh:once(got.flatMap(r=>(r.value||{}).items||[]).filter(a=>a&&a.uri&&String(a.release_date)>=old),same).sort((a,b)=>String(b.release_date).localeCompare(String(a.release_date))).slice(0,14)}}
views.browse=async()=>{const my=turn,v=$('view'),tiles=el('div','genres');
GENRES.forEach((g,n)=>{const b=btn('genre',()=>genrePage(g));b.style.setProperty('--h',HUES[n%8]);b.append(el('span','',g[0]));tiles.append(b)});
v.replaceChildren(el('p','hi','Browse'),el('h2','','Browse all'),tiles);
const [a,b,m]=await Promise.all([soft(hunt('album','tag:new')),soft(hunt('album','tag:new',10)),mine().catch(e=>{if(e.message==='signin')throw e;return{top:[],fresh:[]}})]);if(my!==turn)return;
const at=v.querySelector('h2');at.before(...shelf('New from artists you play',m.fresh.map(x=>albumCard(x))),...shelf('New on Spotify',once([...a,...b],same).map(x=>albumCard(x))),...shelf('Your top artists',m.top.filter(x=>x&&x.uri).map(artistCard)));
if(v.scrollTop){const f=document.activeElement;if(v.contains(f))v.scrollTop=Math.max(0,f.offsetTop-200)}};
async function genrePage([name,words,genre]){const v=page(name),my=turn,a=el('div','acts'),b=act('Back',v.back);a.append(b);v.append(a,el('p','note','Loading...'));b.focus({preventScroll:true});
try{const [P,S,A,Q]=await Promise.all([hunt('playlist',words),soft(genre?hunt('track','genre:"'+genre+'" year:'+(yr()-1)+'-'+yr()):Promise.resolve([])),soft(genre?hunt('artist','genre:"'+genre+'"'):Promise.resolve([])),soft(hunt('playlist',words,10))]);if(my!==turn)return;
const T=once(S,same),L=once([...P,...Q],x=>x.uri),out=[];
if(T.length){const k=act('Play',()=>playUri(from(T,0),name));a.prepend(k);if(document.activeElement===b)k.focus({preventScroll:true})}
out.push(...shelf('Playlists',L.slice(0,10).map(listTile)),...shelf('Artists',A.map(artistCard)));
if(T.length)out.push(el('h2','','New songs'),...T.map((t,n)=>song(t,()=>playUri(from(T,n),t.name))));
if(L.length>10)out.push(el('h2','','More playlists'),wall(L.slice(10).map(listTile)));
put(v,out.length?out:[el('p','note','Spotify found nothing here. Try another one.')])}
catch(e){if(my===turn)put(v,[el('p','note',why(e))])}}
async function artistPage(x){const p=pic(x.images,1);p.classList.add('round');const v=page(x.name,p),my=turn,a=el('div','acts'),id=x.id||String(x.uri).split(':').pop();
const f=act('Follow',()=>run(async()=>{try{await api('PUT','/me/library?uris='+encodeURIComponent(x.uri));f.textContent='Following'}catch(e){if(!shut(e))throw e;say('To follow artists from the TV, sign in once more.',7000)}}));
a.append(act('Play',()=>run(async()=>{say('Starting '+x.name+'...',6000);await shuffle(false).catch(()=>{});await start({context_uri:x.uri})})),act('Shuffle',()=>run(async()=>{say('Starting '+x.name+'...',6000);await shuffle(true).catch(()=>{});await start({context_uri:x.uri})})),f,act('Back',v.back));
v.append(a,el('p','note','Loading...'));a.firstChild.focus({preventScroll:true});
const kind=k=>soft(ask('/artists/'+id+'/albums?include_groups='+k+'&limit=10').then(j=>once(((j||{}).items||[]).filter(Boolean),same))),year=l=>String(l.release_date||'').slice(0,4);
try{const [S,A,N]=await Promise.all([hunt('track','artist:"'+x.name.replace(/"/g,'')+'"'),kind('album'),kind('single')]);if(my!==turn)return;
const T=once(S.filter(t=>(t.artists||[]).some(q=>q.id===id||q.uri===x.uri||(!q.id&&q.name===x.name))),same),out=[];
if(T.length)out.push(el('h2','','Songs'),...T.map((t,n)=>song(t,()=>playUri(from(T,n),t.name))));
out.push(...shelf('Albums',A.map(l=>albumCard(l,year(l)))),...shelf('Singles',N.map(l=>albumCard(l,year(l)))));
put(v,out.length?out:[el('p','note','Spotify did not list songs for this one, but Play works.')])}
catch(e){if(my===turn)put(v,[el('p','note',why(e))])}}
// Podcasts and audiobooks show picks from the whole catalog, not only saved ones
const fill=(tabName,type,rows,go)=>{const old=views[tabName];views[tabName]=async()=>{const my=turn;await old();if(my!==turn)return;const v=$('view'),got=await Promise.all(rows.map(([,w])=>soft(hunt(type,w))));if(my!==turn||tab!==tabName)return;const have=new Set([...v.querySelectorAll('.tile span')].map(x=>x.textContent)),
at=[...v.querySelectorAll('h2')].pop();rows.forEach(([title],n)=>{const l=once(got[n],x=>x.name).filter(x=>!have.has(x.name));l.forEach(x=>have.add(x.name));at.before(...shelf(title,l.map(go)))})}};
fill('podcasts','show',[['Featured talk shows','interview podcast'],['Comedy','comedy podcast'],['True crime','true crime podcast'],['Business','business podcast'],['En español','podcast en español']],showCard);
fill('books','audiobook',[['Featured books','best seller'],['Mystery','mystery thriller'],['Business','business success'],['History','history'],['En español','audiolibro español']],bookCard);
document.head.append(el('style','',`#lib{top:376px}.round{border-radius:50%!important}.genres{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding-bottom:20px}
.genre{height:84px;padding:0 18px;border-radius:10px;font-size:22px;font-weight:700;background:hsl(var(--h) 34% 30%);display:flex;align-items:center}.genre:focus{background:var(--ink);color:#14161a}`));
if(localStorage.r&&tab==='home')open('home',1);
// In search results, an artist opens their page instead of just playing.
{const seenA=new Map(),f=api,r=row;api=async(m,p,b)=>{const j=await f(m,p,b);if(p.startsWith('/search?'))for(const a of (((j||{}).artists||{}).items)||[])if(a&&a.uri)seenA.set(a.name,a);return j};
row=(n,s,im,uri,right,go)=>r(n,s,im,uri,right,s==='Artist'&&seenA.has(n)?()=>artistPage(seenA.get(n)):go)}
