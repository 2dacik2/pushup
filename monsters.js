// Монстры: обычное отжимание снимает 1 HP. Прогресс считается из всех записанных подходов,
// поэтому отдельно его хранить не нужно: удалил подход, и монстр снова здоров.
const eye = (x, y, r = 8, look = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + look}" cy="${y + 1}" r="${r * .45}" fill="#241312" stroke="none"/>`;

// win: как звучит победа, с правильным родом
export const MONSTERS = [
  { name: 'Слизень', hp: 10, win: 'повержен', art: `<path d="M14 104C8 62 34 28 60 28s54 34 46 76c-8 8-14-2-22 2s-14 6-22 0-16 4-24 0-16 6-24-2Z" fill="#7ccf4e"/><path d="M34 54c4-9 10-13 17-14" stroke="#d9f5c4"/>${eye(46, 66, 11, 2)}${eye(76, 66, 11, -2)}<path d="M48 88q13 9 26 0"/>` },
  { name: 'Летучая мышь', hp: 15, win: 'повержена', art: `<path d="M44 58C30 34 14 34 4 40c8 8 8 18 8 30 8-6 14-4 18 4 6-6 12-4 16 2ZM76 58c14-24 30-24 40-18-8 8-8 18-8 30-8-6-14-4-18 4-6-6-12-4-16 2Z" fill="#6d4ba3"/><path d="M42 44 40 20l14 12h12l14-12-2 24c6 26-6 46-18 46S36 70 42 44Z" fill="#8d68c9"/>${eye(51, 52, 8, 2)}${eye(69, 52, 8, -2)}<path d="M50 70h20l-5 9-5-8-5 8Z" fill="#fff"/>` },
  { name: 'Гоблин', hp: 20, win: 'повержен', art: `<path d="M34 86h52l8 26H26Z" fill="#8a5a33"/><path d="M30 54 4 38l10 30 18 6ZM90 54l26-16-10 30-18 6Z" fill="#5fa04a"/><path d="M28 58c0-24 14-38 32-38s32 14 32 38-14 36-32 36-32-12-32-36Z" fill="#79bd5c"/>${eye(47, 52, 8, 2)}${eye(73, 52, 8, -2)}<path d="m36 40 16 6M84 40l-16 6"/><path d="M60 54l-5 14h10Z" fill="#5fa04a"/><path d="M44 78q16 8 32 0"/><path d="M50 80v-8l6 9M70 80v-8l-6 9" fill="#fff"/>` },
  { name: 'Паук', hp: 30, win: 'повержен', art: `<path d="M36 62 14 40 6 60M34 72 10 66 4 86M36 82 16 90 12 110M84 62l22-22 8 20M86 72l24-6 6 20M84 82l20 8 4 20" stroke-width="7"/><circle cx="60" cy="50" r="30" fill="#4b3a57"/><path d="m52 34 16 20M68 34 52 54" stroke="#ff8a3d" stroke-width="6"/><circle cx="60" cy="82" r="22" fill="#6a5279"/>${eye(50, 78, 7, 1)}${eye(70, 78, 7, -1)}${eye(56, 66, 4)}${eye(66, 66, 4)}<path d="m52 98 2 11 5-9M68 98l-2 11-5-9" fill="#fff"/>` },
  { name: 'Скелет', hp: 40, win: 'повержен', art: `<path d="M60 78v36M38 90h44M42 102h36" stroke="#241312" stroke-width="13"/><path d="M60 78v36M38 90h44M42 102h36" stroke="#f3ead9" stroke-width="6"/><path d="M26 44c0-22 15-34 34-34s34 12 34 34c0 12-5 18-11 22v14H37V66c-6-4-11-10-11-22Z" fill="#f3ead9"/><circle cx="46" cy="46" r="10" fill="#241312"/><circle cx="74" cy="46" r="10" fill="#241312"/><circle cx="47" cy="47" r="3" fill="#ff5a4a" stroke="none"/><circle cx="73" cy="47" r="3" fill="#ff5a4a" stroke="none"/><path d="m60 56-4 8h8Z" fill="#241312"/><path d="M49 70v10M60 70v10M71 70v10"/>` },
  { name: 'Призрак', hp: 50, win: 'повержен', art: `<path d="M24 108V56c0-26 16-42 36-42s36 16 36 42v52l-12-10-12 10-12-10-12 10-12-10Z" fill="#dff1f7"/><path d="M24 66 6 58l6 20 12 4ZM96 66l18-8-6 20-12 4Z" fill="#dff1f7"/><ellipse cx="47" cy="50" rx="7" ry="11" fill="#241312"/><ellipse cx="73" cy="50" rx="7" ry="11" fill="#241312"/><ellipse cx="60" cy="76" rx="9" ry="12" fill="#3f6d80"/>` },
  { name: 'Орк', hp: 65, win: 'повержен', art: `<path d="M8 114c0-24 18-34 52-34s52 10 52 34Z" fill="#5a4a42"/><path d="m20 92-8-16 18 8M100 92l8-16-18 8" fill="#cfc6bd"/><path d="M26 50c0-24 14-36 34-36s34 12 34 36l-6 34c-8 12-48 12-56 0Z" fill="#4f8a5b"/><path d="m34 42 20 8M86 42l-20 8" stroke-width="7"/>${eye(46, 56, 6, 1)}${eye(74, 56, 6, -1)}<path d="M54 66h12"/><path d="M38 80h44"/><path d="m42 82 3-18 8 18M78 82l-3-18-8 18" fill="#fff"/>` },
  { name: 'Голем', hp: 80, win: 'повержен', art: `<path d="M4 52h22v46H6ZM116 52H94v46h20Z" fill="#8c8478"/><path d="M24 44h72l6 46-14 22H32L18 90Z" fill="#a89f91"/><path d="M38 10h44l6 38H32Z" fill="#bdb4a5"/><path d="M42 30h12M66 30h12" stroke="#ffb52e" stroke-width="8"/><path d="m60 58-8 12 14 8-6 14" stroke="#ffb52e" stroke-width="5"/><path d="M34 60l8 8M84 96l-8-6"/><path d="M50 42h20"/>` },
  { name: 'Минотавр', hp: 100, win: 'повержен', art: `<path d="M10 114c2-24 20-32 50-32s48 8 50 32Z" fill="#6f4028"/><path d="M34 36C14 38 6 24 10 6c8 12 16 14 30 16ZM86 36c20 2 28-12 24-30-8 12-16 14-30 16Z" fill="#f3ead9"/><path d="M32 44 14 52l16 10ZM88 44l18 8-16 10Z" fill="#7d4a2f"/><path d="M32 40c0-14 12-22 28-22s28 8 28 22l-8 34H40Z" fill="#93583a"/><path d="M36 76c0-10 10-14 24-14s24 4 24 14-10 20-24 20-24-10-24-20Z" fill="#d9a07c"/><path d="m40 38 14 7M80 38l-14 7"/>${eye(47, 50, 6, 1)}${eye(73, 50, 6, -1)}<circle cx="51" cy="74" r="3" fill="#241312"/><circle cx="69" cy="74" r="3" fill="#241312"/><path d="M52 80q8 14 16 0" stroke="#ffcf3f" stroke-width="5"/>` },
  { name: 'Дракон', hp: 150, win: 'повержен', art: `<path d="M34 66C22 34 12 26 2 26c4 12 2 20 4 32 8-2 12 2 12 10 8-2 12 2 16 8ZM86 66c12-32 22-40 32-40-4 12-2 20-4 32-8-2-12 2-12 10-8-2-12 2-16 8Z" fill="#8f2f6b"/><path d="M34 114c-4-26 6-44 26-44s30 18 26 44Z" fill="#b8408a"/><path d="M46 114c-2-20 4-32 14-32s16 12 14 32Z" fill="#ffd27a"/><path d="M40 28 30 4l20 14ZM80 28 90 4 70 18Z" fill="#f3ead9"/><path d="M34 40c0-16 12-26 26-26s26 10 26 26l-8 14 2 14c-4 14-36 14-40 0l2-14Z" fill="#c94f9a"/>${eye(47, 40, 8, 2)}${eye(73, 40, 8, -2)}<path d="m36 28 16 6M84 28l-16 6"/><circle cx="54" cy="58" r="2" fill="#241312"/><circle cx="66" cy="58" r="2" fill="#241312"/><path d="M44 68h32"/><path d="m48 68 3 7 4-7M65 68l4 7 3-7" fill="#fff"/>` },
];

export const picture = m => `<svg viewBox="-2 -2 124 122" aria-hidden="true" style="filter:hue-rotate(${m.round * 70}deg)"><g stroke="#241312" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="none">${m.art}</g></svg>`;

// Монстр номер i. После дракона круг начинается заново, а здоровья становится вдвое, втрое больше.
export function monster(i) {
  const round = Math.floor(i / MONSTERS.length), m = MONSTERS[i % MONSTERS.length];
  return { ...m, round, hp: m.hp * (round + 1), title: round ? `${m.name}, ${round + 1} уровень` : m.name };
}

// Сколько монстров побеждено, если нанести dealt HP урона, и сколько HP осталось у текущего.
export function battle(dealt) {
  let i = 0, left = Math.max(0, dealt);
  for (let m = monster(0); left >= m.hp; m = monster(++i)) left -= m.hp;
  const now = monster(i);
  return { beaten: i, now, hp: now.hp - left };
}
