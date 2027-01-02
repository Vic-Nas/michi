// All of Michi's drawings, made for it: icons, characters, story scenes and marking signs.
// The strings here are fixed code, never learner or network data.

function svg(box, body, { cls = '', label = '' } = {}) {
  const t = document.createElement('template');
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  t.innerHTML = `<svg viewBox="${box}" class="${cls}" ${a11y} xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  return t.content.firstChild;
}

// ---------- icons (24 × 24, drawn with the current colour) ----------

const ICONS = {
  today: '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 7V4M5.6 11.6 3.5 9.5M18.4 11.6l2.1-2.1"/>',
  road: '<path d="M6 21c0-5 12-4 12-9S9 9 9 5.500M9 5.500V3l6 2-6 2"/>',
  library: '<path d="M4 5h5v15H4zM9 7h5v13H9zM15 6.5l4-1 3.200 13.500-4 1z"/>',
  me: '<circle cx="12" cy="8" r="3.500"/><path d="M5 20c.5-4 3.500-6 7-6s6.500 2 7 6"/>',
  lesson: '<path d="M12 21v-9M12 12C12 8 9 6 5 6c0 4 2.500 6 7 6zM12 14c0-3 2.500-5 7-5 0 3-2.500 5-7 5z"/>',
  review: '<path d="M4 12a8 8 0 0 1 13.700-5.600L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.700 5.600L4 15M4 20v-5h5"/>',
  read: '<path d="M12 6c-2-1.500-5-2-9-1v13c4-1 7-.5 9 1 2-1.500 5-2 9-1V5c-4-1-7-.5-9 1zM12 6v13"/>',
  listen: '<path d="M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H6a2 2 0 0 1-2-2zM20 14h-3v6h1a2 2 0 0 0 2-2z"/>',
  story: '<path d="M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5"/>',
  pattern: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.500 13v7M13 16.500h7"/>',
  brush: '<path d="M20 4 10 13M10 13c2 0 3 2 2 3.500C10 20 6 20 3 19c3-1 2.500-3 3.500-4.500S9 13 10 13z"/>',
  talk: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
  check: '<path d="M6 21V4h11l-2 4 2 4H6"/>',
  contrast: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  sprint: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  compose: '<path d="M4 6h6v5H4zM14 6h6v5h-6zM4 15h10v4H4zM17 17h3"/>',
  forms: '<path d="M4 8h12l-3-3M20 16H8l3 3"/>',
  leap: '<path d="M4 18c2-8 10-10 15-7M19 11l-5-1M19 11l-2 5"/>',
  day: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1.5 1.5M16.500 16.500 18 18M18 6l-1.5 1.5M7.500 16.500 6 18"/>',
  ears: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0M9.500 9.500a2.500 2.500 0 0 1 5 0c0 2-2 2-2 3.500"/>',
  life: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5"/>',
  welcome: '<path d="M12 3v3M5 6l2 2M19 6l-2 2M4 20a8 8 0 0 1 16 0z"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  prev: '<path d="M15 5l-7 7 7 7"/>',
  gear: '<path d="M10.2 5.3l.2-2.5h3.2l.2 2.5 1.600.7 2-1.600 2.200 2.200-1.600 2 .7 1.600 2.500.2v3.200l-2.500.2-.7 1.600 1.600 2-2.200 2.200-2-1.600-1.600.7-.2 2.500h-3.200l-.2-2.500-1.600-.7-2 1.600-2.200-2.200 1.600-2-.7-1.600-2.500-.2v-3.200l2.500-.2.7-1.600-1.600-2 2.200-2.200 2 1.600z"/><circle cx="12" cy="12" r="3"/>',
  volume: '<path d="M4 9h4l5-4v14l-5-4H4zM16.500 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>',
  slow: '<path d="M4 9h4l5-4v14l-5-4H4zM17 10a3 3 0 0 1 0 4"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>',
  tick: '<path d="M5 12.500l4.500 4.500L19 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
};

export const icon = name => svg('0 0 24 24', `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] ?? ICONS.story}</g>`, { cls: 'icon' });

// ---------- characters ----------

const SKIN = '#f3c9a5';
const face = ({ hair, back = '', front, clothes, collar = '', extra = '', skin = SKIN }) => ({ hair, back, front, clothes, collar, extra, skin });

const PEOPLE = {
  Hana: face({ hair: '#4a2f27', clothes: '#c8442c',
    back: '<path d="M22 44c0-22 12-32 28-32s28 10 28 32c0 14 3 22 4 28H66V44H34v28H18c1-6 4-14 4-28z"/>',
    front: '<path d="M27 42c0-17 10-24 23-24s23 7 23 24c-9-2-16-8-19-14-5 8-15 13-27 14z"/>',
    extra: '<circle cx="68" cy="34" r="3.500" fill="#f2b134"/>' }),
  Ken: face({ hair: '#1d1c22', clothes: '#2f4a7a',
    front: '<path d="M27 43c-3-17 7-28 22-28l4-5 3 6 8-2-2 7c8 4 12 12 11 23-4-3-6-8-7-12-10 5-24 7-33 3-2 3-3 6-6 8z"/>',
    collar: '<path d="M36 82c4 7 24 7 28 0" fill="none" stroke="#1f3355" stroke-width="3"/>' }),
  Sato: face({ hair: '#c9c6bf', clothes: '#33415c', skin: '#eabf9b',
    front: '<path d="M27 46c-2-9 0-15 5-19-1 8-1 13-5 19zM73 46c2-9 0-15-5-19 1 8 1 13 5 19z"/>',
    collar: '<path d="M38 76l12 20 12-20" fill="none" stroke="#f3ede0" stroke-width="5"/>',
    extra: '<path d="M40 58c3-3 8-2 10 0 2-2 7-3 10 0-4 3-7 2-10 1-3 1-6 2-10-1z" fill="#d8d5ce"/>' }),
  Midori: face({ hair: '#6d625c', clothes: '#3f7a55',
    back: '<circle cx="50" cy="15" r="11"/>',
    front: '<path d="M27 46c-2-19 9-28 23-28s25 9 23 28c-6-6-8-14-9-19-7 7-22 10-33 9-1 4-2 7-4 10z"/>',
    extra: '<path d="M44 12l14 7" stroke="#b9852f" stroke-width="2.500"/>' }),
  Shop: face({ hair: '#33272a', clothes: '#b08a55',
    front: '<path d="M28 41c0-14 9-22 22-22s22 8 22 22c-14-5-30-5-44 0z"/>',
    collar: '<path d="M38 78h24v18H38z" fill="#efe4cd"/>',
    extra: '<path d="M27 33c15-7 31-7 46 0l-1 7c-14-6-30-6-44 0z" fill="#2f4a7a"/>' }),
  Tanaka: face({ hair: '#26211f', clothes: '#4b4f58',
    front: '<path d="M27 44c-2-19 9-27 24-27 13 0 23 8 22 27-5-5-6-12-7-16-9 6-20 7-28 4-4 2-8 7-11 12z"/>',
    collar: '<path d="M40 76l10 9 10-9 3 20H37z" fill="#f3ede0"/><path d="M48 84h4l2 12h-8z" fill="#8c2f2f"/>',
    extra: '<g fill="none" stroke="#2a2a2a" stroke-width="1.600"><rect x="34" y="44" width="13" height="9" rx="2"/><rect x="53" y="44" width="13" height="9" rx="2"/><path d="M47 47h6"/></g>' }),
  Mother: face({ hair: '#5a3b2c', clothes: '#b76e79',
    back: '<path d="M23 45c0-21 12-31 27-31s27 10 27 31c4 8 1 14 4 20-8 2-13-1-15-8V42H34v15c-2 7-7 10-15 8 3-6 0-12 4-20z"/>',
    front: '<path d="M28 41c1-14 10-22 22-22s21 8 22 22c-10 0-18-5-22-11-4 7-12 11-22 11z"/>' }),
  Teacher: face({ hair: '#2b2226', clothes: '#2c3a63',
    back: '<path d="M68 22c14 2 18 16 12 34-6-2-9-8-9-14z"/>',
    front: '<path d="M27 45c-2-18 8-28 23-28s25 9 23 27c-9-1-17-6-21-13-5 8-14 13-25 14z"/>',
    collar: '<path d="M40 76l10 12 10-12" fill="none" stroke="#f3ede0" stroke-width="4"/>',
    extra: '<g fill="none" stroke="#7a4a2a" stroke-width="1.600"><circle cx="41" cy="49" r="6"/><circle cx="59" cy="49" r="6"/><path d="M47 49h6"/></g>' }),
  Priest: face({ hair: '#b9a28c', clothes: '#3a3530', skin: '#e8bd98',
    front: '<path d="M31 34c4-11 11-16 19-16s15 5 19 16c-11-6-27-6-38 0z" opacity="0.45"/>',
    collar: '<path d="M36 78l14 18 14-18" fill="none" stroke="#f3ede0" stroke-width="4"/><path d="M27 84l30 12h-14l-19-7z" fill="#c9862f"/>' }),
  Haru: face({ hair: '#33232b', clothes: '#d98a9b',
    back: '<path d="M21 46c0-23 13-33 29-33s29 10 29 33c0 20 4 30 6 40H66V44H34v42H15c2-10 6-20 6-40z"/>',
    front: '<path d="M27 43c1-16 10-24 23-24s22 8 23 24c-12-2-20-9-23-16-3 9-12 15-23 16z"/>',
    extra: '<g fill="#f7c9d2"><circle cx="31" cy="30" r="3.500"/><circle cx="36" cy="27" r="3"/><circle cx="31" cy="36" r="2.500"/></g><circle cx="33" cy="31" r="1.500" fill="#c8442c"/>' }),
  Father: face({ hair: '#55504d', clothes: '#6d7a8c', skin: '#eabf9b',
    front: '<path d="M27 43c-1-17 10-25 23-25s24 8 23 25c-7-10-13-12-23-12s-16 2-23 12z"/>',
    collar: '<path d="M40 76l10 9 10-9" fill="none" stroke="#f3ede0" stroke-width="4"/>' }),
  Mori: face({ hair: '#2b2a30', clothes: '#7a4b3a',
    front: '<path d="M27 45c-3-20 9-29 23-29 16 0 26 10 23 27-12 0-24-6-29-15-3 8-9 14-17 17z"/>',
    extra: '<g fill="none" stroke="#2a2a2a" stroke-width="1.600"><circle cx="41" cy="49" r="5.500"/><circle cx="59" cy="49" r="5.500"/><path d="M46.500 49h7"/></g>' }),
  Aoki: face({ hair: '#5b3d2b', clothes: '#3f6f8f',
    back: '<path d="M26 44c0-18 10-28 24-28s24 10 24 28l-3 14H29z"/>',
    front: '<path d="M27 41c2-14 11-22 23-22 10 0 20 7 22 20-10-1-18-6-21-12-4 8-13 13-24 14z"/>' }),
  Kobayashi: face({ hair: '#1f1b1d', clothes: '#8c8f4a',
    back: '<circle cx="73" cy="38" r="9"/>',
    front: '<path d="M27 42c0-16 10-25 23-25s23 9 23 25c-16-8-30-8-46 0z"/>' }),
  Nomura: face({ hair: '#d8d4cc', clothes: '#5d6b52', skin: '#e8bd98',
    front: '<path d="M29 40c1-14 10-21 21-21s20 7 21 21c-5-7-11-9-21-9s-16 2-21 9z"/>',
    collar: '<path d="M38 77l12 16 12-16" fill="none" stroke="#f3ede0" stroke-width="3"/>' }),
};

/** Passing characters get one of these, the same one each time for the same name. */
const PASSERS = [
  face({ hair: '#3b2a24', clothes: '#6b8f71',
    front: '<path d="M27 45c-2-18 8-28 23-28s25 10 23 28c-7-3-11-9-12-15-8 7-21 10-34 8z"/>',
    collar: '<path d="M40 76c3 6 17 6 20 0" fill="none" stroke="#f3ede0" stroke-width="3"/>' }),
  face({ hair: '#8d857c', clothes: '#8a5a7a', skin: '#eabf9b',
    front: '<path d="M28 43c-1-17 9-25 22-25s23 8 22 25c-5-9-12-13-22-13s-17 4-22 13z"/>',
    collar: '<path d="M39 76l11 14 11-14" fill="none" stroke="#f3ede0" stroke-width="4"/>' }),
  face({ hair: '#20191c', clothes: '#4a7a9c',
    back: '<path d="M24 44c0-20 12-29 26-29s26 9 26 29v22H68V44H32v22h-8z"/>',
    front: '<path d="M28 40c2-13 11-21 22-21s20 8 22 21c-14-3-30-3-44 0z"/>' }),
];

// A voice that tells the story is a book, not a face.
const BOOK = '<path d="M50 30c-8-6-20-8-32-6v46c12-2 24 0 32 6 8-6 20-8 32-6V24c-12-2-24 0-32 6z" fill="#efe4cd" stroke="#8a6a3f" stroke-width="3"/><path d="M50 30v46M26 36c6 0 11 1 16 3M26 47c6 0 11 1 16 3M74 36c-6 0-11 1-16 3M74 47c-6 0-11 1-16 3" fill="none" stroke="#8a6a3f" stroke-width="2"/>';
const CAT = `<path d="M22 44 24 14l18 14M78 44 76 14 58 28" fill="#fdfbf6" stroke="#c9bfae" stroke-width="2"/>
  <ellipse cx="50" cy="54" rx="32" ry="28" fill="#fdfbf6" stroke="#c9bfae" stroke-width="2"/>
  <g class="eyes" fill="#2a2222"><ellipse cx="38" cy="50" rx="3" ry="4"/><ellipse cx="62" cy="50" rx="3" ry="4"/></g>
  <path d="M46 60h8l-4 4z" fill="#e8927c"/><path d="M12 56l18 3M12 68l18-4M88 56l-18 3M88 68l-18-4" stroke="#c9bfae" stroke-width="1.500"/>
  <path class="mouth shut" d="M44 69q3 3 6-1 3 4 6 1" fill="none" stroke="#9c4a3c" stroke-width="2" stroke-linecap="round"/>
  <ellipse class="mouth open" cx="50" cy="71" rx="4" ry="4" fill="#8a3d33"/>`;

export const speakers = () => Object.keys(PEOPLE);

/** A portrait. The mouth moves while the class "speaking" is on it or on a parent. */
export function portrait(name) {
  if (name === 'Narrator' || name === 'Mochi') return svg('0 0 100 100', name === 'Mochi' ? CAT : BOOK, { cls: 'portrait', label: name });
  const p = PEOPLE[name] ?? PASSERS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % PASSERS.length];
  return svg('0 0 100 100', `
    <g fill="${p.hair}">${p.back}</g>
    <path d="M16 100c2-18 16-26 34-26s32 8 34 26z" fill="${p.clothes}"/>
    <path d="M42 62h16v13c-4 5-12 5-16 0z" fill="${p.skin}"/>
    <ellipse cx="50" cy="46" rx="23" ry="25" fill="${p.skin}"/>
    <g fill="${p.hair}">${p.front}</g>
    <g class="eyes" fill="#2a2222"><ellipse cx="41" cy="49" rx="2.600" ry="3.200"/><ellipse cx="59" cy="49" rx="2.600" ry="3.200"/></g>
    <g fill="#e8927c" opacity="0.45"><ellipse cx="35" cy="57" rx="4" ry="2.500"/><ellipse cx="65" cy="57" rx="4" ry="2.500"/></g>
    <path class="mouth shut" d="M44 61q6 4 12 0" fill="none" stroke="#9c4a3c" stroke-width="2" stroke-linecap="round"/>
    <ellipse class="mouth open" cx="50" cy="63" rx="4.500" ry="3.500" fill="#8a3d33"/>
    ${p.collar}${p.extra}`, { cls: 'portrait', label: name });
}

// ---------- scenes (360 × 180) ----------

const SKIES = { day: ['#bfe0ee', '#f4efdc'], evening: ['#f2a56b', '#f8dfae'], night: ['#1c2448', '#3d4a7d'], rain: ['#8c9aa8', '#c3cbd0'] };

const sky = time => {
  const [a, b] = SKIES[time] ?? SKIES.day;
  const stars = time === 'night' ? '<g fill="#fff8d8">' + [[30, 20], [80, 40], [130, 18], [210, 34], [268, 14], [330, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.600"/>`).join('') + '</g><circle cx="308" cy="30" r="13" fill="#f4ecc6"/><circle cx="313" cy="26" r="12" fill="#1c2448"/>' : '';
  const sun = time === 'day' || !time ? '<circle cx="308" cy="34" r="16" fill="#f7d36b"/>' : time === 'evening' ? '<circle cx="280" cy="84" r="22" fill="#fbe08a"/>' : '';
  return `<defs><linearGradient id="sky-${time}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="360" height="180" fill="url(#sky-${time})"/>${stars}${sun}`;
};
const hills = '<path d="M0 118q60-48 130-10t120-18q60-20 110 16v74H0z" fill="#9db88b"/><path d="M0 134q90-30 180 0t180-6v52H0z" fill="#7fa06f"/>';
const tree = (x, y, s, leaf = '#5f8a52') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0h10V-34h-10z" fill="#6d4a35"/><circle cy="-48" r="24" fill="${leaf}"/><circle cx="-18" cy="-36" r="15" fill="${leaf}"/><circle cx="18" cy="-36" r="15" fill="${leaf}"/></g>`;
const lantern = (x, y, glow) => `<g transform="translate(${x} ${y})"><path d="M0-14v6" stroke="#3a2a20" stroke-width="2"/><ellipse cy="6" rx="11" ry="15" fill="${glow ? '#ffb45c' : '#c8442c'}"/><path d="M-9-2h18M-11 6h22M-9 14h18" stroke="#00000033" stroke-width="1.500"/><path d="M-6-9h12M-6 21h12" stroke="#3a2a20" stroke-width="3"/></g>`;
const shoji = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f6efd9" stroke="#8a6a48" stroke-width="3"/>` + [1, 2, 3].map(i => `<path d="M${x + w * i / 4} ${y}v${h}" stroke="#8a6a48" stroke-width="1.500"/>`).join('') + [1, 2].map(i => `<path d="M${x} ${y + h * i / 3}h${w}" stroke="#8a6a48" stroke-width="1.500"/>`).join('');
const roof = (x, y, w, colour = '#4a4f63') => `<path d="M${x - 14} ${y}q${w / 2 + 14} 10 ${w + 28} 0l-22-30H${x + 8}z" fill="${colour}"/>`;

const shop = (sign, noren, time) => `<rect width="360" height="180" fill="${time === 'night' ? '#4a3527' : '#e9d5b0'}"/>
  <path d="M0 22h360" stroke="#6d4a35" stroke-width="10"/>
  <g fill="${noren}">${[0, 1, 2, 3].map(i => `<path d="M${96 + i * 43} 26h39v52l-19-6-20 6z"/>`).join('')}</g>
  <text x="180" y="58" text-anchor="middle" font-size="26" font-weight="700" fill="#fdf6e6" font-family="serif">${sign}</text>
  ${lantern(46, 52, time === 'night')}${lantern(314, 52, time === 'night')}
  <rect y="128" width="360" height="52" fill="#8a5c3b"/><rect y="122" width="360" height="10" fill="#b07c50"/>
  <g fill="#fdf6e6"><ellipse cx="96" cy="121" rx="18" ry="6"/><ellipse cx="262" cy="121" rx="18" ry="6"/></g>
  <path d="M150 104h16v18h-16z" fill="#5c7a8a"/><path d="M196 110h22l-3 12h-16z" fill="#c8442c"/>`;

const SCENES = {
  pond: t => sky(t) + hills + '<ellipse cx="180" cy="156" rx="150" ry="30" fill="#6fa8b8"/><g fill="#4f8a5a"><ellipse cx="110" cy="150" rx="16" ry="5"/><ellipse cx="238" cy="166" rx="20" ry="6"/></g><path d="M196 152q14-10 26 0q-12 10-26 0l-9-7v14z" fill="#e8733f"/><path d="M52 160v-34M60 162v-28M306 158v-30M316 162v-40" stroke="#4f7a45" stroke-width="3"/>' + tree(40, 128, 0.8),
  park: t => sky(t) + hills + tree(68, 152, 1.25) + tree(300, 146, 0.9) + '<path d="M150 180q20-40 70-46h30q-46 18-50 46z" fill="#e3d2ac"/><path d="M190 132h48v6h-48zM194 138v16M232 138v16" stroke="#8a5c3b" stroke-width="4" fill="#8a5c3b"/>',
  cherry: t => sky(t) + hills + tree(120, 165, 1.7, '#f2b8c6') + tree(292, 150, 0.9, '#eda7b9') + '<g fill="#f7cdd7">' + [[200, 60], [230, 96], [184, 120], [258, 130], [210, 160], [60, 110], [320, 70]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2.500" transform="rotate(30 ${x} ${y})"/>`).join('') + '</g>',
  street: t => sky(t) + `<path d="M12 60h70v90H12z" fill="#b9987a"/><path d="M92 40h58v110H92z" fill="#8a8f9e"/><path d="M230 52h62v98h-62z" fill="#a8766a"/><path d="M300 74h52v76h-52z" fill="#9a9c84"/><g fill="${t === 'night' ? '#ffd98a' : '#eef3f3'}">${[[22, 74], [50, 74], [22, 106], [50, 106], [102, 54], [126, 54], [102, 86], [126, 86], [242, 66], [266, 66], [242, 100], [310, 88]].map(([x, y]) => `<rect x="${x}" y="${y}" width="16" height="18"/>`).join('')}</g><rect y="150" width="360" height="30" fill="#6b6b73"/><path d="M0 165h40M80 165h40M160 165h40M240 165h40M320 165h40" stroke="#eee8d8" stroke-width="3"/><path d="M196 30v122M178 42h36" stroke="#4a3b32" stroke-width="4"/>` + roof(12, 62, 70, '#5d5560'),
  house: t => sky(t) + hills + '<rect x="70" y="86" width="220" height="66" fill="#d9c49a"/>' + roof(70, 88, 220) + shoji(92, 98, 72, 54) + shoji(206, 98, 62, 54) + '<rect y="152" width="360" height="28" fill="#b9a77e"/><g fill="#8f958f"><ellipse cx="180" cy="162" rx="18" ry="6"/><ellipse cx="196" cy="174" rx="16" ry="5"/></g>' + tree(34, 154, 0.9),
  room: t => `<rect width="360" height="180" fill="${t === 'night' ? '#574a44' : '#e8dcc0'}"/>` + shoji(28, 22, 150, 96) + `<rect x="224" y="30" width="62" height="78" fill="#fdf6e6" stroke="#8a6a48" stroke-width="3"/><path d="M240 92c8-40 20-8 34-50" stroke="#3a3530" stroke-width="3" fill="none"/><circle cx="268" cy="54" r="6" fill="#c8442c"/><rect y="130" width="360" height="50" fill="#c4b176"/><path d="M0 152h360M120 130v22M250 152v28" stroke="#8d7c4a" stroke-width="2"/><rect x="122" y="126" width="118" height="12" rx="3" fill="#7a4f34"/><path d="M134 138v22M228 138v22" stroke="#7a4f34" stroke-width="7"/><path d="M158 114h18v12h-18zM190 118h12v8h-12z" fill="#5c7a8a"/>`,
  attic: () => '<rect width="360" height="180" fill="#6b5848"/><path d="M0 40 180 0l180 40M60 0v180M300 0v180" stroke="#4a3b30" stroke-width="12" fill="none"/><rect x="150" y="44" width="60" height="44" fill="#f7e3a6"/><path d="M180 44v44M150 66h60" stroke="#4a3b30" stroke-width="3"/><rect y="136" width="360" height="44" fill="#57463a"/><g fill="#a97f52" stroke="#6d4a35" stroke-width="3"><rect x="70" y="104" width="62" height="38"/><rect x="236" y="112" width="74" height="34"/></g><path d="M146 122l66-8 8 30-66 8z" fill="#efe0bd"/><path d="M156 134q20-14 34-2t22-10" stroke="#c8442c" stroke-width="2" fill="none" stroke-dasharray="4 4"/>',
  sushi: t => shop('寿司', '#2f4a7a', t),
  ramen: t => shop('ラーメン', '#c8442c', t),
  tea: t => shop('お茶', '#3f6f4e', t),
  cafe: t => shop('珈琲', '#6d4a35', t),
  music: t => shop('楽器', '#5b4a7a', t),
  classroom: () => '<rect width="360" height="180" fill="#eadfc4"/><rect x="56" y="18" width="248" height="88" fill="#2f5446" stroke="#8a6a48" stroke-width="7"/><text x="180" y="72" text-anchor="middle" font-size="34" fill="#eef5ee" font-family="serif">あいうえお</text><rect y="140" width="360" height="40" fill="#b98d60"/><g fill="#8a5c3b"><rect x="34" y="126" width="72" height="10"/><rect x="144" y="126" width="72" height="10"/><rect x="254" y="126" width="72" height="10"/></g><path d="M44 136v30M96 136v30M154 136v30M206 136v30M264 136v30M316 136v30" stroke="#8a5c3b" stroke-width="4"/>',
  library: () => { let books = ''; const c = ['#c8442c', '#2f4a7a', '#3f7a55', '#b9852f', '#6d625c', '#b76e79']; for (let row = 0; row < 3; row++) for (let i = 0, x = 16; x < 340; i++) { const w = 9 + ((i * 7 + row * 5) % 8); books += `<rect x="${x}" y="${22 + row * 46 + (i % 3) * 3}" width="${w}" height="${34 - (i % 3) * 3}" fill="${c[(i + row * 2) % 6]}"/>`; x += w + 2; } return `<rect width="360" height="180" fill="#8a6a48"/><rect x="10" y="12" width="340" height="146" fill="#5d4330"/>${books}<path d="M10 58h340M10 104h340M10 150h340" stroke="#a9825c" stroke-width="5"/><rect y="158" width="360" height="22" fill="#b98d60"/>`; },
  sea: t => sky(t) + '<path d="M0 96h360v60H0z" fill="#4f92ad"/><g stroke="#bfe0ee" stroke-width="3" fill="none"><path d="M20 112q14-8 28 0t28 0M170 124q14-8 28 0t28 0M264 108q14-8 28 0t28 0M80 140q14-8 28 0t28 0"/></g><path d="M0 150q90-16 180 0t180 0v30H0z" fill="#ead9ad"/><path d="M96 96l22-34v34z" fill="#fdf6e6"/><path d="M86 96h44l-8 9H94z" fill="#c8442c"/>',
  temple: t => sky(t) + hills + '<rect x="100" y="92" width="160" height="54" fill="#d9c49a"/>' + roof(100, 94, 160, '#38404f') + '<path d="M122 146v-46M158 146v-46M202 146v-46M238 146v-46" stroke="#a8432f" stroke-width="7"/><path d="M120 146h120v10H120zM104 156h152v10H104zM88 166h184v14H88z" fill="#a9a89c"/>' + tree(44, 150, 1) + tree(322, 150, 1),
  station: t => sky(t) + '<rect y="112" width="360" height="68" fill="#b8b4a8"/><path d="M0 126h360" stroke="#f2d04f" stroke-width="5"/><rect x="34" y="52" width="250" height="60" rx="10" fill="#e9eef0"/><path d="M34 88h250" stroke="#3f7a55" stroke-width="10"/><g fill="#5c7a8a">' + [52, 98, 144, 190, 236].map(x => `<rect x="${x}" y="62" width="32" height="20" rx="3"/>`).join('') + '</g><g fill="#3a3a42"><circle cx="72" cy="114" r="8"/><circle cx="246" cy="114" r="8"/></g><path d="M318 40v100" stroke="#4a4f63" stroke-width="5"/><rect x="298" y="34" width="44" height="22" fill="#fdf6e6" stroke="#4a4f63" stroke-width="3"/>',
  festival: () => sky('night') + '<g stroke-width="3" stroke-linecap="round">' + [[80, 52, '#f2b134'], [204, 34, '#f07457'], [292, 66, '#8fd3c1']].map(([x, y, c]) => Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<path d="M${(x + Math.cos(a) * 9).toFixed(1)} ${(y + Math.sin(a) * 9).toFixed(1)}L${(x + Math.cos(a) * 28).toFixed(1)} ${(y + Math.sin(a) * 28).toFixed(1)}" stroke="${c}"/>`; }).join('')).join('') + '</g><path d="M0 112q180 34 360 0" stroke="#d8cfb6" stroke-width="2" fill="none"/>' + [40, 100, 160, 220, 280, 335].map((x, i) => lantern(x, 122 + (i === 2 || i === 3 ? 8 : i === 1 || i === 4 ? 4 : 0), true)).join('') + '<rect y="156" width="360" height="24" fill="#231c2c"/>',
};

const RAIN = '<g stroke="#eef3f8" stroke-width="1.500" opacity="0.6">' + Array.from({ length: 46 }, (_, i) => `<path d="M${(i * 53) % 372} ${(i * 37) % 166}l-6 14"/>`).join('') + '</g>';


let drawn = 0;
export function scene(name, time = 'day') {
  const draw = SCENES[name] ?? SCENES.park;
  const id = `sky${++drawn}`; // gradients are found by id, so each picture needs its own
  return svg('0 0 360 180', (draw(time) + (time === 'rain' ? RAIN : '')).replace(/sky-[a-z]+/g, id), { cls: 'scene', label: `Scene: ${name}` });
}

const STAGE_SCENES = ['pond', 'classroom', 'street', 'station', 'library', 'house', 'temple', 'cherry'];
export const stageScene = n => STAGE_SCENES[n] ?? 'park';

// ---------- marking, as Japanese teachers do it ----------

const BRUSH = 'fill="none" stroke="currentColor" stroke-linecap="round" pathLength="1" class="brushstroke"';

/** 丸: right. */
export const maru = () => svg('0 0 60 60', `<path d="M33 7C17 5 7 17 7 31s10 23 24 23 23-11 22-25S43 8 29 9" stroke-width="5" ${BRUSH}/>`, { cls: 'mark-sign', label: 'Right' });

/** 罰: not yet. */
export const batsu = () => svg('0 0 60 60', `<path d="M13 13q18 16 35 35" stroke-width="5" ${BRUSH}/><path d="M48 12Q30 30 12 48" stroke-width="5" ${BRUSH}/>`, { cls: 'mark-sign', label: 'Not quite' });

/** 花丸: the flower circle for work done without a mistake. */
export function hanamaru() {
  let petals = '';
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const b = (i + 1) * Math.PI / 4;
    const p = (r, t) => `${(60 + r * Math.cos(t)).toFixed(1)} ${(60 + r * Math.sin(t)).toFixed(1)}`;
    petals += `${i ? '' : 'M' + p(34, a)}C${p(54, a + 0.05)} ${p(54, b - 0.05)} ${p(34, b)}`;
  }
  return svg('0 0 120 120', `<path d="M60 60q8-6 6 6t-16 6q-12-8-4-22t26-8q14 12 6 30t-30 14" stroke-width="5" ${BRUSH}/><path d="${petals}" stroke-width="5" ${BRUSH}/>`, { cls: 'hanamaru', label: 'Flower circle: no mistakes' });
}

/** A red seal for a milestone. */
export function hanko(text, earned) {
  const size = text.length > 1 ? 26 : 40;
  return svg('0 0 80 80', `<g class="${earned ? 'seal' : 'seal empty'}"><circle cx="40" cy="40" r="36" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="40" cy="40" r="30" fill="none" stroke="currentColor" stroke-width="1.500"/><text x="40" y="${40 + size * 0.35}" text-anchor="middle" font-size="${size}" font-weight="700" fill="currentColor" font-family="serif">${text}</text></g>`, { cls: 'hanko' });
}
