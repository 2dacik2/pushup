// Серия дней, уровни и оружие. Всё считается из записанных подходов, отдельно ничего не хранится.

// Серия: с такого дня подряд каждое every-е отжимание в подходе бьёт на 1 HP сильнее.
export const STREAKS = [{ days: 3, every: 5 }, { days: 7, every: 3 }, { days: 14, every: 2 }, { days: 30, every: 1 }];

const handle = '<path d="M36 84 20 100" stroke-width="15"/><path d="M36 84 20 100" stroke="#8a5a33" stroke-width="7"/>';
// Оружие открывается рекордом за один подход и усиливает каждое десятое отжимание на power HP.
export const WEAPONS = [
  { name: 'Деревянный меч', record: 10, power: 1, art: `${handle}<path d="M40 66 92 14l14 0 0 14L54 80Z" fill="#c98d52"/><path d="M28 62l30 30" stroke-width="13"/><path d="M28 62l30 30" stroke="#8a5a33" stroke-width="6"/>` },
  { name: 'Боевой топор', record: 20, power: 2, art: `<path d="M86 22 22 104" stroke-width="15"/><path d="M86 22 22 104" stroke="#8a5a33" stroke-width="7"/><path d="M62 20C46 24 34 38 34 56l28 4 20-26ZM72 68l24-30c12 8 18 20 14 38-14 4-28 2-38-8Z" fill="#b9c4cb"/>` },
  { name: 'Боевой молот', record: 30, power: 3, art: `<path d="M74 46 22 104" stroke-width="15"/><path d="M74 46 22 104" stroke="#8a5a33" stroke-width="7"/><path d="m44 32 26-24 44 48-26 24Z" fill="#8f9aa3"/><path d="m56 22 44 46" stroke="#ffcf3f" stroke-width="6"/>` },
  { name: 'Огненный клинок', record: 50, power: 5, art: `${handle}<path d="M40 66C44 46 60 48 62 34c8 4 10 0 14-10 6 4 14 0 32-14-6 20-12 28-8 34-10 2-14 8-12 16-12 0-16 16-34 20Z" fill="#ff8a1f"/><path d="M50 70 92 28" stroke="#ffe27a" stroke-width="8"/><path d="M28 62l30 30" stroke-width="13"/><path d="M28 62l30 30" stroke="#ffcf3f" stroke-width="6"/>` },
  { name: 'Трезубец', record: 75, power: 10, art: `<path d="M76 44 18 104" stroke-width="15"/><path d="M76 44 18 104" stroke="#2f8f9d" stroke-width="7"/><path d="M50 18l8 24c4 14 12 20 24 24l22 6-4-12-14-4 26-46-46 26-4-14Z" fill="#54d3df"/>` },
];
export const weaponPicture = w => `<svg viewBox="0 0 120 120" aria-hidden="true"><g stroke="#241312" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="none">${w.art}</g></svg>`;

const TITLES = [[1, 'новобранец'], [3, 'боец'], [5, 'воин'], [8, 'рыцарь'], [12, 'чемпион'], [16, 'герой'], [20, 'легенда']];
const xpFor = n => 10 * n * (n - 1); // сколько всего отжиманий нужно для уровня n

export function level(reps) {
  let n = 1;
  while (reps >= xpFor(n + 1)) n++;
  const from = xpFor(n), to = xpFor(n + 1);
  return { n, title: TITLES.filter(t => t[0] <= n).pop()[1], next: TITLES.find(t => t[0] > n), left: to - reps, part: (reps - from) / (to - from) };
}

export const dayNumber = t => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
export const streakBonus = days => STREAKS.filter(s => s.days <= days).pop() || null;
export const weaponFor = record => WEAPONS.filter(w => w.record <= record).pop() || null;

// Урон отжимания номер k в подходе.
export const hit = (k, bonus, weapon) => 1 + (bonus && k % bonus.every === 0 ? 1 : 0) + (weapon && k % 10 === 0 ? weapon.power : 0);
export function damage(n, bonus, weapon) {
  let sum = 0;
  for (let k = 1; k <= n; k++) sum += hit(k, bonus, weapon);
  return sum;
}

// Проигрывает все подходы по порядку. Каждый бьёт с той серией и тем оружием, что были тогда.
export function progress(sets, now = Date.now()) {
  let reps = 0, dealt = 0, record = 0, days = 0, last = null, best = 0;
  for (const s of [...sets].sort((a, b) => a.t - b.t)) {
    if (!(s.n > 0)) continue;
    const d = dayNumber(s.t);
    if (d !== last) days = d - last === 1 && last !== null ? days + 1 : 1;
    last = d; best = Math.max(best, days);
    dealt += damage(s.n, streakBonus(days), weaponFor(record));
    reps += s.n; record = Math.max(record, s.n);
  }
  const gap = last === null ? Infinity : dayNumber(now) - last;
  const streak = gap <= 1 ? days : 0, doneToday = gap <= 0;
  return { reps, dealt, record, best, streak, doneToday, streakNow: doneToday ? streak : streak + 1 }; // streakNow: серия, если отжаться сейчас
}
