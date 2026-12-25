'use strict';
// BEGIN SAMPLE
const sample = {"duration":6.998,"starts":[0.24,2.051,4.022],"ends":[1.621,2.942,4.998],"peaks":[3,3,3,3,3,3,3,4,6,6,17,23,14,30,33,31,32,32,33,16,26,23,32,15,12,29,32,32,21,11,8,7,4,5,5,3,3,3,3,3,3,3,3,3,4,4,5,10,33,32,20,29,26,27,17,15,15,29,29,21,5,4,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,5,8,31,33,25,33,29,13,26,26,18,13,19,19,15,8,6,5,4,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3]};
// END SAMPLE
const el = selector => document.querySelector(selector);
const audio = el('#sampleAudio');
const play = el('#play');
const scrub = el('.scrub input');
const lines = Array.from(document.querySelectorAll('.utterance'));
const demo = el('.sample');
const draft = el('#revision .draft');
// Give readers time to see the draft before the recorded example changes.
const correctionTime = sample.ends[2] + .56;
function rowAt(seconds) {
  return seconds < sample.starts[1] ? 0 : seconds < sample.starts[2] ? 1 : 2;
}
const russian = document.documentElement.lang === 'ru';
// Keep old shared links working on static hosts without redirect rules.
const legacy = new URL(location.href);
const language = legacy.searchParams.get('lang');
if (language === 'ru' || language === 'en') {
  legacy.searchParams.delete('lang');
  legacy.pathname = el('.languages a[lang="' + language + '"]').getAttribute('href');
  if (language !== document.documentElement.lang) location.replace(legacy.href);
  else history.replaceState(null, '', legacy.href);
}

function svg(parent, tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent.append(node);
  return node;
}

// Two sets of ink strokes meet behind the bilingual transcript.
const ribbons = el('#ribbons');
const strokes = [];
for (const side of [0, 1]) {
  const group = svg(ribbons, 'g', {fill:'none',transform:side ? 'translate(1600 0) scale(-1 1)' : ''});
  for(let i = 0; i < 48; i++) {
    const t = i / 47;
    const path = svg(group,'path',{stroke:side?'#a03154':'#841e40','stroke-opacity':.16 + .44*(1-t),'stroke-width':1.15});
    strokes.push({path,side,t});
  }
}

const motion = el('#motion');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduced.matches, onscreen = false, animation, lastFrame, phase = 0, energy = 0;
function labelMotion() {
  el('#motion span').textContent = paused ? (russian ? 'Включить волны' : 'Animate waves')
    : (russian ? 'Остановить волны' : 'Pause waves');
  el('#motion path').setAttribute('d', paused ? 'M4 2L16 9 4 16Z' : 'M4 3h3.2v12H4zm6.8 0H14v12h-3.2z');
}
// Each strand follows its neighbors with a small phase shift. The sample
// uses the same precomputed amplitude envelope as the playback scrubber.
function drawRibbons() {
  const speaker = rowAt(audio.currentTime) === 0 ? 0 : 1;
  const round = n => Math.round(n * 10) / 10;
  for (const {path,side,t} of strokes) {
    const p = phase + side * 2.55 + t * 1.15;
    const voice = energy * (side === speaker ? 1 : .36);
    const direction = side ? -1 : 1;
    const bow = Math.sin(p) * 24 + voice * Math.sin(3 * p) * 17;
    const crest = round((side ? 390 : 56) + direction * (171*t + 27*Math.sin(p + .65) - 24*voice));
    const dip = round((side ? 36 : 444) - direction * (138*t + 21*Math.cos(p - .4) - 14*voice));
    const start = round((side ? 142+133*t : 303-155*t) + 39*Math.sin(p - 1.7));
    const control = round((side ? 116+210*t : 370-234*t) + 30*Math.cos(p));
    const x = round(151 + 68*t + bow);
    const end = round(352 + 66*t + 28*Math.sin(p - 1.4) + 11*voice);
    path.setAttribute('d', 'M-35 '+start+' C62 '+control+' '+(x-68)+' '+crest+' '+x+' '+crest+
      ' S'+round(268-t*18+bow*.45)+' '+dip+' '+end+' '+dip+' S537 187 820 241');
  }
}
function step(now) {
  animation = requestAnimationFrame(step);
  const delta = now-lastFrame;
  // A rounded frame timestamp can fall just short of two 60 Hz frames.
  if (delta < 1000/30 - 1) return;
  const seconds = Math.min(.075,delta/1000);
  lastFrame = now;
  const index = Math.floor(audio.currentTime / (audio.duration || sample.duration) * bars.length);
  const level = audio.paused || !bars[index] ? 0 : Math.max(0,Number(bars[index].getAttribute('height')) - 3) / 30;
  energy += (level-energy) * (1-Math.exp(-seconds * (level > energy ? 12 : 5)));
  phase += seconds * (.81 + 2.6*energy);
  drawRibbons();
}
function runMotion() {
  cancelAnimationFrame(animation);
  if (!paused && onscreen && !document.hidden) {
    lastFrame = performance.now();
    animation = requestAnimationFrame(step);
  }
}
motion.hidden = false;
motion.onclick = () => { paused = !paused; labelMotion(); runMotion(); };
reduced.addEventListener('change', event => { paused = event.matches; labelMotion(); runMotion(); });
document.addEventListener('visibilitychange',runMotion);
new IntersectionObserver(([entry]) => { onscreen = entry.isIntersecting; runMotion(); }).observe(ribbons);
drawRibbons();

const peaks = el('#peaks');
const bars = sample.peaks.map((n, i) => svg(peaks,'rect',{x:i*4+.7,y:18-n/2,width:2.55,height:n,rx:1.3,fill:'#cfc7cb'}));
function showTime() {
  const time = audio.currentTime;
  const length = audio.duration || sample.duration;
  const progress = Math.min(1, time / length);
  scrub.max = length;
  scrub.value = time;
  bars.forEach((bar, i) => bar.setAttribute('fill', i < bars.length * progress ? '#781631' : '#cfc7cb'));
  const started = !audio.ended && (!audio.paused || time > 0);
  const preview = started && time < correctionTime;
  demo.classList.toggle('playing', !audio.paused && !audio.seeking);
  demo.classList.toggle('preview', preview);
  if (draft.getAttribute('aria-hidden') !== String(!preview)) draft.setAttribute('aria-hidden', String(!preview));
  const active = rowAt(time);
  lines.forEach((line,i) => line.classList.toggle('active', started && i === active));
  const seconds = Math.max(0, Math.ceil(length-time));
  el('#clock').textContent = '0:' + String(seconds).padStart(2, '0');
}
function updatePlayer() {
  const paused = audio.paused;
  const title = audio.ended ? (russian ? 'Ещё раз' : 'Replay') : paused ?
    (russian ? (audio.currentTime ? 'Продолжить' : 'Послушать') : (audio.currentTime ? 'Resume' : 'Play sample')) :
    (russian ? 'Пауза' : 'Pause');
  play.setAttribute('aria-label', title);
  el('#soundLabel').textContent = title;
  el('#play path').setAttribute('d', paused ? 'M7 4.6a1 1 0 0 1 1.5-.8l11 7.3a1.1 1.1 0 0 1 0 1.8l-11 7.3A1 1 0 0 1 7 19.4Z' : 'M6 5h4v14H6zM14 5h4v14h-4z');
  showTime();
}
play.onclick = async () => {
  if (!audio.paused) return audio.pause();
  if (audio.ended) audio.currentTime = 0;
  try { await audio.play(); }
  catch { el('#soundLabel').textContent = russian ? 'Не удалось воспроизвести' : 'Audio unavailable'; }
};
scrub.oninput = () => { audio.currentTime = Number(scrub.value); updatePlayer(); };
for (const name of ['play','pause','ended','loadedmetadata','seeked']) audio.addEventListener(name,updatePlayer);
audio.addEventListener('timeupdate',showTime);
labelMotion();
updatePlayer();
el('.player').hidden = false;
