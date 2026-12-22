import { PushupCounter } from './counter.js';
import { MONSTERS, battle, monster, picture } from './monsters.js';
import { STREAKS, WEAPONS, damage, hit, level, progress, streakBonus, weaponFor, weaponPicture } from './progress.js';
const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- хранение: сначала телефон, затем личная база страницы ----------
const KEY = 'pushups-v1';
let data = { sets: {}, unsent: {}, cfg: { goal: 50, depth: 'normal', sound: 'voice' } };
try {
  const old = JSON.parse(localStorage.getItem(KEY));
  if (old) data = { sets: old.sets || {}, unsent: old.unsent || {}, cfg: { ...data.cfg, ...old.cfg } };
} catch {}
let col = null;
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} };

// unsent: id -> 1 (сохранить) или 0 (удалить)
let flushing = false;
async function flush() {
  if (!col || flushing) return;
  flushing = true;
  try {
    for (const id of Object.keys(data.unsent)) {
      const op = data.unsent[id];
      if (op) await col.doc(id).set(id === 'cfg' ? data.cfg : data.sets[id]);
      else await col.doc(id).delete();
      if (data.unsent[id] === op) delete data.unsent[id];
    }
    $('store').textContent = 'История сохраняется в твоём аккаунте.';
  } catch { $('store').textContent = 'Нет связи: история пока сохранена только на этом телефоне.'; }
  flushing = false; keep();
}
const save = (id, op) => { data.unsent[id] = op; keep(); flush(); draw(); };

async function connect() {
  $('store').textContent = 'История сохраняется на этом телефоне.';
  try {
    const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]);
    const uid = await user?.id();
    if (!db || !uid) return;
    col = db.collection('data/users/' + uid);
    await flush();
    col.onSnapshot(snap => {
      if (snap.metadata?.fromCache) return;
      const next = {};
      for (const d of snap.docs) {
        const x = d.data();
        if (d.id === 'cfg') { if (!('cfg' in data.unsent)) data.cfg = { ...data.cfg, ...x }; }
        else if (data.unsent[d.id] !== 0 && Number.isFinite(x.t) && Number.isFinite(x.n)) next[d.id] = { t: x.t, n: x.n };
      }
      for (const id in data.unsent) if (data.unsent[id] && data.sets[id]) next[id] = data.sets[id];
      data.sets = next; keep(); draw();
    }, () => {});
  } catch {}
}

// ---------- главный экран ----------
const day = t => { const d = new Date(t); return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
function draw() {
  const all = Object.entries(data.sets).sort((a, b) => b[1].t - a[1].t);
  const sum = {};
  for (const [, s] of all) sum[day(s.t)] = (sum[day(s.t)] || 0) + s.n;
  const today = sum[day(Date.now())] || 0, goal = data.cfg.goal;
  $('total').textContent = today;
  $('goalText').textContent = today >= goal ? `сегодня, цель ${goal} выполнена` : `сегодня, до цели ещё ${goal - today}`;
  drawMonsters();
  $('fill').style.width = Math.min(100, today / goal * 100) + '%';
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - 6 + i); return d; });
  const max = Math.max(1, ...days.map(d => sum[day(d)] || 0));
  $('week').replaceChildren(...days.map(d => {
    const n = sum[day(d)] || 0, box = document.createElement('div'), bar = document.createElement('i');
    bar.style.height = n / max * 112 + 'px';
    box.append(String(n), bar, d.toLocaleDateString('ru', { weekday: 'short' }));
    return box;
  }));
  $('sets').replaceChildren(...all.slice(0, 30).map(([id, s]) => {
    const li = document.createElement('li'), b = document.createElement('b'), when = document.createElement('span'), del = document.createElement('button');
    b.textContent = s.n;
    when.textContent = new Date(s.t).toLocaleString('ru', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    del.textContent = 'Удалить'; del.className = 'soft'; del.onclick = () => remove(id);
    li.append(b, when, del); return li;
  }));
  $('weekBox').hidden = !all.length;
  if (!all.length) $('sets').textContent = 'Пока пусто. Первый подход появится здесь.';
  for (const k of ['goal', 'depth', 'sound']) if (document.activeElement !== $(k)) $(k).value = data.cfg[k];
}
const status = () => progress(Object.values(data.sets));
const plural = (n, one, few, many) => `${n} ` + (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const inDays = n => plural(n, 'день', 'дня', 'дней'), pushups = n => plural(n, 'отжимание', 'отжимания', 'отжиманий');
const bonusText = b => b.every === 1 ? 'каждое отжимание бьёт на 1 HP сильнее' : `каждое ${b.every}-е отжимание бьёт на 1 HP сильнее`;
function drawHero(p) {
  const l = level(p.reps), bonus = streakBonus(p.streakNow), w = weaponFor(p.record), nextW = WEAPONS.find(x => x.record > p.record);
  $('rank').textContent = `Уровень ${l.n}, ${l.title}`;
  $('streakShort').textContent = p.streak ? `Серия: ${inDays(p.streak)}` : '';
  $('levelHead').textContent = `Уровень ${l.n}, ${l.title}`;
  $('xp').style.width = l.part * 100 + '%';
  $('xpText').textContent = `До ${l.n + 1} уровня: ${pushups(l.left)}.` + (l.next ? ` Звание «${l.next[1]}» откроется на ${l.next[0]} уровне.` : '');
  $('streakHead').textContent = p.streak ? `Серия: ${inDays(p.streak)}` : 'Серия дней';
  $('streakText').textContent = (!p.streak ? 'Отжимайся каждый день, и удары станут сильнее.' : p.doneToday ? 'Сегодня засчитано. Возвращайся завтра, чтобы продолжить.' : 'Сделай подход сегодня, иначе серия прервётся.') + (p.best > p.streak ? ` Лучшая серия: ${inDays(p.best)}.` : '');
  $('streaks').replaceChildren(...STREAKS.map(s => {
    const li = document.createElement('li'), b = document.createElement('b'), t = document.createElement('span');
    b.textContent = inDays(s.days); t.textContent = bonusText(s); li.className = s === bonus ? 'on' : ''; li.append(b, t); return li;
  }));
  $('weaponText').textContent = (p.record ? `Твой рекорд за подход: ${p.record}. ` : '') + (w ? `${w.name}: каждое 10-е отжимание бьёт на ${w.power} HP сильнее.` : 'Оружие открывается рекордом за один подход.') + (nextW ? ` Дальше: ${nextW.name.toLowerCase()}, ${nextW.record} за подход.` : '');
  $('weapons').replaceChildren(...WEAPONS.map(x => {
    const box = document.createElement('div'), b = document.createElement('b');
    box.innerHTML = weaponPicture(x); box.className = x.record <= p.record ? '' : 'no';
    b.textContent = x.name; box.append(b, `${x.record} за подход`); return box;
  }));
}
function drawMonsters() {
  const p = status(), { beaten, now, hp } = battle(p.dealt);
  drawHero(p);
  $('foe').innerHTML = picture(now);
  $('foeName').textContent = now.title;
  $('foeHp').textContent = `${hp} из ${now.hp} HP`;
  $('foeBar').style.width = hp / now.hp * 100 + '%';
  $('trophyHead').textContent = `Побеждено монстров: ${beaten}`;
  $('trophies').replaceChildren(...MONSTERS.map((m, i) => {
    const times = Math.floor(beaten / MONSTERS.length) + (i < beaten % MONSTERS.length ? 1 : 0);
    const box = document.createElement('div'), b = document.createElement('b');
    box.innerHTML = picture(monster(i));
    box.className = times ? '' : 'no';
    b.textContent = times ? m.name : '???';
    box.append(b, times > 1 ? `побед: ${times}` : `${m.hp} HP`);
    return box;
  }));
}
let toastTimer;
function toast(text, undo) {
  const t = $('toast'), b = t.lastElementChild;
  t.firstElementChild.textContent = text; b.hidden = !undo;
  b.onclick = () => { t.hidden = true; undo(); };
  t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 8000);
}
function remove(id) {
  const old = data.sets[id];
  delete data.sets[id]; save(id, 0);
  toast('Подход удалён', () => { data.sets[id] = old; save(id, 1); });
}
$('goal').onchange = e => { const n = Math.round(+e.target.value); if (n >= 1 && n <= 9999) data.cfg.goal = n; e.target.blur(); save('cfg', 1); };
for (const k of ['depth', 'sound']) $(k).onchange = e => { data.cfg[k] = e.target.value; save('cfg', 1); };

// ---------- звук ----------
let audio;
function unlockSound() { // iPhone разрешает звук только после нажатия
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
  if (data.cfg.sound === 'voice') speak('Поехали');
}
function beep() {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.frequency.value = 880; g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .15);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .16);
}
function speak(text) {
  if (!window.speechSynthesis) return beep();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'ru-RU'; u.rate = 1.2;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
const sound = text => { if (data.cfg.sound === 'voice') speak(text); else if (data.cfg.sound === 'beep') beep(); };

// ---------- распознавание тела ----------
const SIZES = { 'vision_wasm_internal.wasm': 0, 'pose-model.json': 0 };
const TOTAL = 22.6e6;
async function bytes(name) {
  const r = await fetch('./' + name);
  if (!r.ok) throw new Error(name + ' ' + r.status);
  const rd = r.body.getReader(), parts = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); SIZES[name] += value.length; }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
const decode = raw => {
  const bin = atob(JSON.parse(new TextDecoder().decode(raw)).data), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
let posePromise;
function loadPose() {
  return posePromise ??= (async () => {
    SIZES['pose-model.json'] = SIZES['vision_wasm_internal.wasm'] = 0;
    const [{ PoseLandmarker }, model] = await Promise.all([import('./vision.js'), bytes('pose-model.json'), bytes('vision_wasm_internal.wasm')]);
    const at = f => new URL(f, document.baseURI).href;
    return PoseLandmarker.createFromOptions(
      { wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') },
      { baseOptions: { modelAssetBuffer: decode(model), delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 1 });
  })().catch(e => { posePromise = null; console.error('pose', e); throw e; });
}

// ---------- экран подхода ----------
const video = $('v'), canvas = $('c'), ctx = canvas.getContext('2d');
let run = 0, counter, stream, facing = 'user', fromFile = false, lock, left = null, holdSay = 0, lastTs = 0;
const say = (text, good) => { $('say').textContent = text; $('say').className = good ? 'good' : ''; };
let before, bonus, weapon, foe = null, lastCount = 0, deadTimer; // before: прогресс до этого подхода
const replay = (el, name) => { el.className = ''; void el.offsetWidth; el.className = name; };
function drawFoe() {
  $('fightPic').className = ''; $('fightPic').innerHTML = picture(foe.now);
  $('fightBar').style.width = foe.hp / foe.now.hp * 100 + '%';
  $('fightText').textContent = `${foe.now.title} ${foe.hp}/${foe.now.hp}`;
}
// Обновляет счёт и бой. Возвращает побеждённого монстра, если он только что упал.
function show() {
  $('n').textContent = counter.count;
  const old = foe;
  const rose = counter.count - lastCount;
  lastCount = counter.count;
  foe = battle(before.dealt + damage(counter.count, bonus, weapon));
  clearTimeout(deadTimer);
  if (!old || foe.beaten < old.beaten || rose <= 0) { drawFoe(); return null; }
  const force = hit(counter.count, bonus, weapon);
  $('blow').textContent = '−' + force;
  replay($('blow'), force > 1 ? 'crit' : 'go');
  if (foe.beaten === old.beaten) { drawFoe(); replay($('fightPic'), 'hit'); return null; }
  $('fightBar').style.width = 0;
  $('fightText').textContent = `${old.now.name} ${old.now.win}!`;
  $('fightPic').innerHTML = picture(old.now); replay($('fightPic'), 'dead');
  deadTimer = setTimeout(drawFoe, 1300);
  return old.now;
}

async function openCamera() {
  stream?.getTracks().forEach(t => t.stop());
  stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } } });
  video.srcObject = stream;
  video.classList.toggle('flip', facing === 'user'); canvas.classList.toggle('flip', facing === 'user');
  await video.play();
}

async function begin(file) {
  unlockSound();
  const me = ++run;
  fromFile = !!file; left = null; holdSay = 0;
  counter = new PushupCounter({ depth: data.cfg.depth }); before = status(); bonus = streakBonus(before.streakNow); weapon = weaponFor(before.record); foe = null; lastCount = 0; show();
  $('cam').hidden = false; $('home').inert = true; $('toast').hidden = true; $('swap').hidden = fromFile;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  say(fromFile ? 'Открываю видео' : 'Разреши доступ к камере');
  try {
    if (fromFile) {
      video.classList.remove('flip'); canvas.classList.remove('flip');
      video.srcObject = null; video.src = URL.createObjectURL(file);
      await new Promise((ok, no) => { video.onloadeddata = ok; video.onerror = no; video.load(); });
    } else {
      if (!navigator.mediaDevices) throw new DOMException('', 'NotAllowedError');
      await openCamera();
    }
  } catch (e) {
    if (me !== run) return;
    close();
    toast(fromFile ? 'Это видео не открылось. Попробуй другое.' : e.name === 'NotFoundError' ? 'Камера не найдена.' : 'Камера недоступна. Разреши её в настройках iPhone или выбери готовое видео внизу.');
    return;
  }
  const timer = setInterval(() => me === run && say(`Загружаю распознавание: ${Math.min(99, Math.round((SIZES['pose-model.json'] + SIZES['vision_wasm_internal.wasm']) / TOTAL * 100))}%`), 200);
  let pose;
  try { pose = await loadPose(); }
  catch { clearInterval(timer); if (me === run) { close(); toast('Распознавание не загрузилось. Проверь интернет и нажми «Начать подход» ещё раз.'); } return; }
  clearInterval(timer);
  if (me !== run) return;
  try { lock = await navigator.wakeLock?.request('screen'); } catch {}
  say('Встань в упор на прямых руках');
  if (fromFile) { video.onended = () => me === run && finish(); video.play().catch(() => {}); }
  loop(me, pose);
}

async function loop(me, pose) {
  let seen = -1;
  while (me === run) {
    if (video.readyState >= 2 && video.currentTime !== seen && video.videoWidth) {
      seen = video.currentTime;
      const now = lastTs = Math.max(lastTs + 1, performance.now());
      let lm;
      try { lm = pose.detectForVideo(video, now).landmarks[0]; } catch (e) { console.error('detect', e); }
      frame(lm, fromFile ? seen * 1000 : now, now);
    }
    await new Promise(requestAnimationFrame);
  }
}

function frame(lm, t, now) {
  const w = video.videoWidth, h = video.videoHeight;
  const r = counter.update(lm, w / h, t);
  paint(lm, w, h, r.state !== 'search');
  const tell = (text, good, ms = 0) => { say(text, good); holdSay = now + ms; };
  if (r.event === 'ready') { tell('Начинай', true, 1200); sound('Начинай'); }
  else if (r.event === 'rep') {
    const won = show();
    const now = level(before.reps + r.count).n, up = now > level(before.reps + r.count - 1).n;
    const news = [won && `${won.name} ${won.win}!`, up && `Уровень ${now}!`].filter(Boolean).join(' ');
    if (news) { tell(news, true, 1800); sound(`${r.count}. ${news}`); }
    else { tell('Засчитано', true, 700); sound(String(r.count)); }
  }
  else if (r.event === 'shallow') { tell('Опустись ниже, повтор не засчитан', false, 1500); if (data.cfg.sound === 'voice') speak('Ниже'); }
  else if (now > holdSay) {
    if (r.state === 'up') say('Вниз');
    else if (r.state === 'down') say('Вверх');
    else say(lm ? 'Встань в упор на прямых руках' : 'Не вижу тебя: нужны голова, руки и таз в кадре');
  }
  // Встал после подхода: записываем сами через 10 секунд.
  if (r.state !== 'search') left = null;
  else if (!fromFile && counter.count > 0) {
    left ??= now;
    const s = Math.ceil((10000 - (now - left)) / 1000);
    if (s <= 0) finish(); else if (s <= 7) say(`Запишу подход через ${s} с`);
  }
}

const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
function paint(lm, w, h, ok) {
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  ctx.clearRect(0, 0, w, h);
  if (!lm) return;
  ctx.strokeStyle = ok ? '#fff' : '#ff8a7d'; ctx.lineWidth = Math.max(w, h) / 110; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [a, b] of BONES) if (Math.min(lm[a].visibility, lm[b].visibility) > .5) { ctx.moveTo(lm[a].x * w, lm[a].y * h); ctx.lineTo(lm[b].x * w, lm[b].y * h); }
  ctx.stroke();
}

function close() {
  run++;
  stream?.getTracks().forEach(t => t.stop()); stream = null;
  video.onended = video.onerror = null; video.pause(); video.srcObject = null;
  if (video.src) { URL.revokeObjectURL(video.src); video.removeAttribute('src'); video.load(); }
  lock?.release?.(); lock = null;
  $('cam').hidden = true; $('home').inert = false;
}
function finish() {
  const n = counter?.count || 0;
  close();
  if (!n) return toast('Повторов не было, подход не записан.');
  const id = 's' + Date.now();
  const old = status();
  data.sets[id] = { t: Date.now(), n }; save(id, 1);
  const p = status(), kills = battle(p.dealt).beaten - battle(old.dealt).beaten, l = level(p.reps), w = weaponFor(p.record);
  const news = [`Подход записан: ${n}`, kills > 0 && `Побеждено монстров: ${kills}`, l.n > level(old.reps).n && `Новый уровень: ${l.n}, ${l.title}`,
    w && w !== weaponFor(old.record) && `Новое оружие: ${w.name.toLowerCase()}`, p.streak > old.streak && p.streak > 1 && `Серия: ${inDays(p.streak)}`].filter(Boolean);
  scrollTo(0, 0);
  toast(news.join('. '), () => { delete data.sets[id]; save(id, 0); });
}

$('start').onclick = () => begin();
$('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) begin(f); };
$('stop').onclick = finish;
$('plus').onclick = () => { counter.count++; show(); };
$('minus').onclick = () => { counter.count = Math.max(0, counter.count - 1); show(); };
$('swap').onclick = async () => { facing = facing === 'user' ? 'environment' : 'user'; counter.reset(); try { await openCamera(); } catch { say('Другая камера не открылась'); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!$('cam').hidden && !fromFile && stream) finish(); } else draw(); });
addEventListener('online', flush);

draw(); connect(); wait(300).then(loadPose).catch(() => {});

// ---------- установка и работа без интернета ----------
$('install').hidden = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
navigator.storage?.persist?.().catch(() => {});
if (navigator.serviceWorker) {
  // Новая версия загрузилась: открываем её сразу, но не посреди подхода.
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if ($('cam').hidden) location.reload(); });
  navigator.serviceWorker.register('./sw.js').catch(e => console.error('sw', e));
}
