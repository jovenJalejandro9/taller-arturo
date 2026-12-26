const paths = {
  sound: 'M3 9H8L14 4V20L8 15H3Z M17 9Q20 12 17 15 M20 6Q25 12 20 18',
  mute: 'M3 9H8L14 4V20L8 15H3Z M17 9L22 15M22 9L17 15',
  home: 'M2 11L12 2L22 11M5 10V21H10V15H14V21H19V10',
  back: 'M20 12H4M11 5L4 12L11 19',
  play: 'M7 4L20 12L7 20Z',
  bolt: 'M13 1L3 14H11L9 23L21 9H13L16 1Z',
  star: 'M12 2L15.3 8.2L22.4 9.3L17.2 14.4L18.6 21.3L12 18.1L5.4 21.3L6.8 14.4L1.6 9.3L8.7 8.2Z',
  infinity: 'M12 12C9 -1 0 5 1 12S9 22 12 12C16 1 23 5 23 12S16 23 12 12Z',
};
export function icon(name: keyof typeof paths) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"
    fill="${['star', 'bolt', 'play'].includes(name) ? 'currentColor' : 'none'}" stroke="currentColor"
    stroke-width="${name === 'infinity' ? 2.8 : 2.35}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export const stars = (count: number) => [1, 2, 3].map(i =>
  `<i class="star ${i <= count ? 'lit' : ''}">${icon('star')}</i>`).join('');

const gleam = '<path fill="#fffddd" d="M0 -17Q1 -2 14 0Q1 2 0 17Q-1 2 -14 0Q-1 -2 0 -17"/>';
function logoText(word: string, x: number, y: number, width: number, size: number, color: string, angle: number) {
  const text = `<text x="${x}" y="${y}" textLength="${width}" lengthAdjust="spacingAndGlyphs"
    font-size="${size}" stroke-linejoin="round">${word}</text>`;
  return `<g transform="rotate(${angle} ${x} ${y})">
    <g stroke="#fffde7" stroke-width="23" transform="translate(0 5)">${text}</g>
    <g stroke="#133b63" stroke-width="17" transform="translate(0 7)">${text}</g>
    <g stroke="#133b63" stroke-width="17">${text}</g>
    <g fill="#e36115" stroke="#dc4f13" stroke-width="5" transform="translate(0 4)">${text}</g>
    <g fill="${color}" stroke="${color}" stroke-width="4">${text}</g>
  </g>`;
}

export function logo(won: boolean) {
  return `<svg class="logo" role="img" aria-label="${won ? '¡Nivel superado!' : 'Dino Bola Tragona 3D'}" viewBox="0 0 640 224">
    <defs><linearGradient id="sun" x2="0" y2="1">
      <stop stop-color="#fff994"/><stop offset=".43" stop-color="#ffe63b"/><stop offset="1" stop-color="#ffac0b"/>
    </linearGradient></defs>
    <g transform="rotate(-4 320 112)">
      ${won ? logoText('¡GENIAL!', 65, 169, 510, 112, 'url(#sun)', 0) :
      logoText('DINO', 32, 117, 278, 113, 'url(#sun)', -1) + logoText('BOLA', 339, 112, 275, 113, 'url(#sun)', 2) +
      logoText('TRAGONA', 108, 191, 341, 76, '#fffef3', 0) + logoText('3D', 468, 191, 90, 75, '#ff6035', -5)}
    </g>
    <g transform="translate(57 179)">${gleam}</g><g transform="translate(608 18)">${gleam}</g>
    <g transform="translate(89 38) scale(.6)">${gleam}</g>
  </svg>`;
}

const egg = (x: number, y: number, angle: number, c: string, s: string) => `
  <g transform="translate(${x} ${y}) rotate(${angle})">
    <path d="M0 -29C-13 -29 -22 -7 -22 5A22 21 0 0 0 22 5C22 -7 13 -29 0 -29" fill="${c}"/>
    <g fill="${s}"><circle cx="-11" cy="3" r="6"/><circle cx="7" cy="-11" r="7"/><circle cx="11" cy="11" r="5"/></g>
    <ellipse cx="-8" cy="-15" rx="3" ry="6" transform="rotate(28 -8 -15)" fill="white"/>
  </g>`;
const palm = `<path d="M32 84Q52 52 47 28" stroke="#ae4e18" stroke-width="10" fill="none"/>
  <path d="M32 81Q49 50 46 28" stroke="#fcab36" stroke-width="5" fill="none"/>
  <path fill="#038b59" d="M47 29Q20 20 4 54Q19 43 23 46L31 38L29 45L47 29Q54 59 81 62Q78 38 47 29"/>
  <path fill="#62d41c" d="M46 30Q24 35 6 22Q27 3 46 27Q52 1 82 9Q75 26 46 30Q79 12 91 40Q64 41 46 30"/>
  <path fill="#b9f635" d="M43 27Q14 5 7 22Q23 19 43 27M52 24Q57 5 83 9Q64 13 52 24"/>
  <circle cx="43" cy="34" r="6" fill="#993d1e"/><circle cx="53" cy="33" r="6" fill="#d4681b"/>`;
const volcano = `<path fill="#5a316e" d="M-5 90Q22 61 32 35H61Q71 62 100 90"/>
  <path fill="#904b96" d="M-1 90L33 35H43L23 80L55 52L40 88"/>
  <path fill="#ff5724" d="M20 59L32 32Q46 27 61 32L76 60Q59 45 60 59T48 56T40 49T32 48Z"/>
  <ellipse cx="46" cy="33" rx="16" ry="5" fill="#ffec34"/>
  <path fill="#fff1d2" d="M39 24C22 23 25 4 40 9C45 -6 67 0 63 8C79 -1 84 19 70 17Q57 16 53 24Z"/>`;
export function badge(i: number) {
  const picture = [
    egg(58, 48, 17, '#ffe899', '#ff8616') + egg(32, 58, -20, '#fffdf4', '#ee5483'),
    palm, volcano,
    `<g fill="none" stroke-width="7">
      ${['#ff4a61', '#ff9714', '#ffed31', '#47dd60', '#3c9bff', '#8d59f7'].map((c, j) =>
      `<circle cx="46" cy="66" r="${42 - j * 6}" stroke="${c}"/>`).join('')}
      </g><g fill="white"><ellipse cx="17" cy="70" rx="24" ry="13"/><ellipse cx="75" cy="69" rx="25" ry="15"/></g>
      <g transform="translate(46 20)">${gleam}</g>`,
  ][i];
  return `<svg class="badge" aria-hidden="true" viewBox="0 0 92 92">
    <rect width="92" height="92" fill="${['#67dbff', '#5fe3ff', '#ffb04b', '#41c4fb'][i]}"/>
    <ellipse cx="8" cy="26" rx="19" ry="7" fill="#fff" opacity=".8"/>
    <path fill="${['#36cd55', '#00b9d1', '#cd568c', '#77e8ff'][i]}" d="M0 56Q45 44 92 60V92H0"/>
    <ellipse cx="48" cy="89" rx="60" ry="24" fill="${['#acdf22', '#ffe260', '#912681', '#aff8ff'][i]}"/>
    ${picture}
    <path fill="${i === 2 ? '#ff6441' : '#00b366'}" d="M0 92V65L14 82L16 72L23 85L36 79L27 92M92 92V62L81 81L75 71L71 85L60 79L64 92"/>
  </svg>`;
}

function frond(x: number, y: number, s: number, angle: number, c: string) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">
    <path d="M0 0Q-65 -110 -2 -213Q33 -188 41 -118L18 -99L43 -106Q45 -41 0 0" fill="${c}"/>
    <path d="M0 -8Q-15 -108 -4 -179Q-5 -104 0 -8" fill="#004e51" opacity=".55"/></g>`;
}

export function landscape() {
  const hills = Array.from({ length: 14 }, (_, i) => {
    const y = 390 + Math.sin(i * 9) * 67;
    return `<g transform="translate(${i * 113 - 50} ${y})">
      <rect x="-60" y="-104" width="130" height="300" rx="64" fill="#58c5b8"/>
      <rect x="-34" y="-100" width="112" height="280" rx="56" fill="#85dfb2"/>
      <ellipse cx="23" cy="-40" rx="60" ry="69" fill="#a0e778"/></g>`;
  }).join('');
  const plants = Array.from({ length: 16 }, (_, i) => `<circle cx="${i * 104 - 50}" cy="${463 + Math.sin(i * 3.4) * 43}"
    r="${74 + i % 4 * 11}" fill="${['#0cb98a', '#25cd80', '#4bdb62'][i % 3]}"/>`).join('');
  const leaves = Array.from({ length: 9 }, (_, i) => frond(0, 0, 0.7 + i % 3 * 0.26, i * 21 - 68,
    ['#04785a', '#10b564', '#86dc26', '#009c66'][i % 4])).join('');
  return `<svg id="land" aria-hidden="true" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#1cbaff"/><stop offset=".55" stop-color="#a1f4ff"/></linearGradient>
      <linearGradient id="grass" x2="0" y2="1"><stop stop-color="#f0fa49"/><stop offset=".3" stop-color="#b0ed28"/><stop offset="1" stop-color="#36c447"/></linearGradient>
      <g id="cloud" fill="white"><rect width="250" height="38" rx="20"/><circle cx="78" cy="-6" r="38"/>
        <circle cx="133" cy="-20" r="54"/><circle cx="186" cy="-6" r="35"/></g>
    </defs>
    <path fill="url(#sky)" d="M0 0H1440V800H0Z"/>
    <g opacity=".87"><use href="#cloud" x="-54" y="185"/><use href="#cloud" x="547" y="281"/>
      <use href="#cloud" x="1075" y="116"/><use href="#cloud" x="1273" y="252"/></g>
    <g opacity=".78">${hills}</g>
    ${plants}
    <path fill="#19c9d7" d="M0 456Q385 436 773 453T1440 451V650H0"/>
    <path stroke="#bafcff" stroke-width="8" stroke-linecap="round" d="M50 489h154m84 -22h42m214 14h119m73 -10h98m372 13h76"/>
    <rect y="754" width="1440" height="1200" fill="#36c447"/>
    <ellipse cx="710" cy="762" rx="1060" ry="258" fill="url(#grass)"/>
    ${Array.from({ length: 65 }, (_, i) => `<ellipse cx="${i * 417 % 1492}" cy="${605 + i * 131 % 204}" rx="${7 + i % 14}" ry="${3 + i % 5}" fill="${i % 2 ? '#edff59' : '#30ba3f'}" opacity=".46"/>`).join('')}
    <g transform="translate(-65 205) scale(4.3)">${palm}</g>
    <g transform="translate(1498 175) scale(-4.3 4.3)">${palm}</g>
    <g transform="translate(18 823) scale(1.34)">${leaves}</g>
    <g transform="translate(234 865) scale(.71)">${leaves}</g>
    <g transform="translate(1422 830) scale(-1.39 1.39)">${leaves}</g>
    <g transform="translate(1152 879) scale(-.74 .74)">${leaves}</g>
  </svg>`;
}
