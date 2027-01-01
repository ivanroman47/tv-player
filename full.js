'use strict';
(function () {
const screen = el('section'), art = el('img'), info = el('div','fullInfo');
screen.id = 'full';
screen.hidden = true;
screen.tabIndex = -1;
screen.dataset.zone = 'full';
screen.setAttribute('role','dialog');
screen.setAttribute('aria-label','Now playing');
art.alt = '';
const title = el('div','fullTitle'), artist = el('p','fullArtist');
const rail = el('div','rail'), fill = el('i'), times = el('div','fullTimes');
const elapsed = el('span'), total = el('span'), controls = el('nav');
rail.append(fill);
times.append(elapsed,total);
info.append(el('div','eyebrow','NOW PLAYING'), title, artist, rail, times, controls);
screen.append(art,info);
document.body.append(screen);
let saved, timer, ratio;
const put = (node,value) => { if (node.textContent !== value) node.textContent = value; };
const attr = (node,name,value) => { if (node.getAttribute(name) !== value) node.setAttribute(name,value); };
const hide = (node,value) => { if (node.hidden !== value) node.hidden = value; };
const focus = node => node.focus({preventScroll:true});
function transport(action) {
const source = $('controls').querySelector('[data-do='+action+']');
const b = btn(action, () => run(acts[action]));
b.append(source.querySelector('svg').cloneNode(true));
controls.append(b);
return b;
}
const prev = transport('prev'), play = transport('toggle'), next = transport('next'), shuffle = transport('shuffle');
controls.append(act('Close', closeFull));
function render() {
const t = state?.track_window?.current_track, duration = state?.duration || 0;
const position = duration ? Math.min(duration,state.position+(state.paused ? 0 : Date.now()-at)) : 0;
put(title,t ? t.name : 'Pick something to play');
put(artist,t ? $('artist').textContent : '');
const url = t && !$('art').hidden && $('art').src;
if (url) attr(art,'src',url);
else if (art.hasAttribute('src')) art.removeAttribute('src');
put(elapsed,hms(position));
put(total,hms(duration));
const progress = duration ? position/duration : 0;
if (ratio !== progress) {
ratio = progress;
fill.style.transform = 'scaleX('+ratio+')';
}
for (const b of [prev,play,next,shuffle]) {
attr(b,'aria-label',$('controls').querySelector('[data-do='+b.className+']').getAttribute('aria-label'));
}
attr(shuffle,'aria-pressed',String(!!state?.shuffle));
const podcast = spoken();
if (podcast && document.activeElement === shuffle) focus(play);
hide(shuffle,podcast);
}
function openFull(auto) {
if (!screen.hidden) return;
render();
if (auto) wake();
saved = document.activeElement;
screen.hidden = false;
controls.hidden = auto;
focus(auto ? screen : play);
timer = setInterval(render,1000);
}
function closeFull() {
clearInterval(timer);
wake();
screen.hidden = true;
focus(saved);
if (document.activeElement === document.body) focus(expand);
}
const expand = icon('M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6','Full screen',() => openFull(false));
expand.id = 'expand';
// Let home.js own the idle deadline and restore its saved focus before taking over.
new MutationObserver(() => {
if (!document.body.classList.contains('idle')) return;
if (screen.hidden) openFull(true);
else wake();
}).observe(document.body,{attributes:true,attributeFilter:['class']});
window.addEventListener('keydown', e => {
if (screen.hidden) return;
const k = e.key, back = ['Back','Escape','Backspace','BrowserBack','GoBack'].includes(k);
const ok = k === 'Enter' || k === 'OK' || k === 'Select';
if (!back && !ok && !/^Arrow/.test(k) && k !== 'Tab') return;
e.preventDefault();
e.stopImmediatePropagation();
if (back) return closeFull();
wake();
if (controls.hidden) {
controls.hidden = false;
return focus(play);
}
const buttons = Array.from(controls.children).filter(b => !b.hidden);
const i = buttons.indexOf(document.activeElement);
if (i < 0) return focus(play);
if (ok) buttons[i].click();
else {
const step = k === 'ArrowLeft' || k === 'ArrowUp' || e.shiftKey ? -1 : 1;
focus(buttons[(i+step+buttons.length)%buttons.length]);
}
},true);
$('controls').append(expand);
})();
