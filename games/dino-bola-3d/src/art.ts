import { worlds, skins } from './content';
const paths = {
  album: 'M12 7Q8 3 2 5V19Q8 17 12 21Q16 17 22 19V5Q16 3 12 7V21M5 10H8M5 14H8M16 10H19M16 14H19',
  pause: 'M8 5V19M16 5V19',
  lock: 'M5 11H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 15V17',
  next: 'M8 4L16 12L8 20',
  prev: 'M16 4L8 12L16 20',
  retry: 'M4 10A8.3 8.3 0 1 1 5 17M3 4V11H10',
  crown: 'M4 17L2 6L8 10L12 3L16 10L22 6L20 17ZM5 21H19',
  tick: 'M3 12L9 18L21 5',
  map: 'M2 5L9 2L15 5L22 2V19L15 22L9 19L2 22ZM9 2V19M15 5V22',
  bin: 'M3 6H21M6 6L7 21H17L18 6M10 3H14M10 10V17M14 10V17',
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
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="var(--zenith,#1cbaff)"/><stop offset=".55" stop-color="var(--horizon,#a1f4ff)"/></linearGradient>
      <linearGradient id="grass" x2="0" y2="1"><stop stop-color="var(--summit,#f0fa49)"/><stop offset=".3" stop-color="var(--bank,#b0ed28)"/><stop offset="1" stop-color="var(--shore,#36c447)"/></linearGradient>
      <g id="cloud" fill="white"><rect width="250" height="38" rx="20"/><circle cx="78" cy="-6" r="38"/>
        <circle cx="133" cy="-20" r="54"/><circle cx="186" cy="-6" r="35"/></g>
    </defs>
    <path fill="url(#sky)" d="M0 0H1440V800H0Z"/>
    <g opacity=".87" class="clouds"><use href="#cloud" x="-54" y="185"/><use href="#cloud" x="547" y="281"/>
      <use href="#cloud" x="1075" y="116"/><use href="#cloud" x="1273" y="252"/></g>
    <g fill="none" stroke-width="15" opacity=".8">${['#ff637f', '#ffb22e', '#fff789', '#47deba', '#6da3ff'].map((c, j) =>
    `<path d="M${330 + j * 14} 450 A${390 - j * 14} ${327 - j * 14} 0 0 1 ${1110 - j * 14} 450" stroke="${c}"/>`).join('')}</g>
    <g opacity=".78">${hills}</g>
    ${plants}
    <path d="M393 365Q435 342 490 370L518 497Q453 515 358 501Z" fill="#61faff"/>
    <path d="M392 366L368 486M415 369L411 465M455 380L464 491M486 374L506 479" stroke="white" opacity=".85" stroke-linecap="round" stroke-width="9"/>
    <path fill="#19c9d7" d="M0 456Q385 436 773 453T1440 451V650H0"/>
    <path stroke="#bafcff" stroke-width="8" stroke-linecap="round" d="M50 489h154m84 -22h42m214 14h119m73 -10h98m372 13h76"/>
    <rect y="754" width="1440" height="1200" fill="var(--shore,#36c447)"/>
    <ellipse cx="710" cy="762" rx="1060" ry="258" fill="url(#grass)"/>
    ${Array.from({ length: 65 }, (_, i) => `<ellipse cx="${i * 417 % 1492}" cy="${605 + i * 131 % 204}" rx="${7 + i % 14}" ry="${3 + i % 5}" fill="${i % 2 ? '#edff59' : '#30ba3f'}" opacity=".46"/>`).join('')}
    <g class="birds" fill="none" stroke="#1b7bb6" stroke-width="6" stroke-linecap="round">
      <path d="M255 123Q272 118 282 135Q295 116 315 120M332 90Q346 89 355 101Q363 86 378 88M1010 229Q1024 223 1030 239Q1044 222 1056 225"/></g>
    <g transform="translate(-65 205) scale(4.3)">${palm}</g>
    <g transform="translate(1498 175) scale(-4.3 4.3)">${palm}</g>
    <g transform="translate(18 823) scale(1.34)">${leaves}</g>
    <g transform="translate(234 865) scale(.71)">${leaves}</g>
    <g transform="translate(1422 830) scale(-1.39 1.39)">${leaves}</g>
    <g transform="translate(1152 879) scale(-.74 .74)">${leaves}</g>
  </svg>`;
}

const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const transform = (art: string, x: number, y: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;
const summit = `<path fill="#5866c8" d="M0 94L36 16Q46 -4 57 16L98 94"/>
  <path fill="#92bbff" d="M0 94L41 10L47 10L39 66L61 49L54 94"/>
  <path fill="#edffff" d="M18 54L37 13Q46 -4 57 15L76 54L55 43L46 58L36 41Z"/>`;
const flower = `<g fill="#fffdf3">${repeat(5, i => `<circle cy="-5" r="4.3" transform="rotate(${i * 72})"/>`)}</g><circle r="4" fill="#ffb400"/>`;
const shell = `<g stroke="#d5416c" stroke-width="2">${repeat(5, i => `<ellipse cx="0" cy="-14" rx="8" ry="15" transform="rotate(${i * 29 - 58})" fill="${i % 2 ? '#ff8dac' : '#ffc0b2'}"/>`)}</g><ellipse rx="12" ry="5" fill="#ff7874"/>`;
const tree = `<path fill="#90432a" d="M-5 5L-4 -28H4L5 5Z"/><circle cy="-31" r="22" fill="#029b66"/>
  <circle cx="-4" cy="-37" r="20" fill="#73d717"/><ellipse cx="-8" cy="-46" rx="11" ry="7" fill="#c6f43b"/>
  <circle cx="-12" cy="-27" r="5" fill="#ff5157"/><circle cx="7" cy="-36" r="4" fill="#ffba23"/>`;
const pine = `<path d="M-5 0V-30H5V0" fill="#924456"/>${repeat(3, i =>
  `<path d="M-20 0L0 -37L20 0Z" fill="#06a4a4" transform="translate(0 ${-6 - i * 13}) scale(${1 - i * 0.14})"/>
  <path d="M-19 0L0 -32L19 0L9 -4L4 2L0 -4L-10 2" fill="#fff" transform="translate(0 ${-11 - i * 13}) scale(${1 - i * 0.14})"/>`)}`;

export function island(id: number) {
  const turf = ['#b5ef38', '#49df80', '#ffdd75', '#defbff', '#cf83ee'][id];
  const art = [
    transform(tree, 77, 107, 1.31) + transform(tree, 172, 98) + transform(egg(0, 0, -13, '#fffde4', '#fc4772'), 112, 94, 1.17) + transform(egg(0, 0, 18, '#fff8c6', '#fe9415'), 148, 103, 0.87),
    transform(palm, 38, 5, 1.26) + transform(palm, 105, 24, 1.0) + transform(palm, 146, 62, 0.75) + transform(flower, 111, 118),
    transform(palm, 45, 19, 1.14) + transform(shell, 138, 122, 1.8) + transform(shell, 181, 125, 0.85),
    transform(summit, 92, 16, 1.05) + transform(summit, 40, 47, 0.83) + transform(pine, 84, 125) + transform(pine, 181, 115, 0.78),
    transform(volcano, 89, 20, 1.07) + transform(volcano, 40, -2, 1.32) + transform(gleam, 166, 63, 0.58),
  ][id];
  const base = 'M21 112Q19 88 60 81Q89 61 153 72Q190 72 201 87Q242 93 227 121Q242 144 183 153Q160 168 93 156Q53 158 45 144Q3 137 21 112';
  return `<svg viewBox="0 0 250 190" aria-hidden="true" class="isle">
    <g class="foam"><ellipse cx="125" cy="133" rx="124" ry="51" fill="#69ffef" opacity=".66"/>
      <ellipse cx="125" cy="135" rx="116" ry="44" stroke="white" stroke-width="3" stroke-dasharray="27 7 11 18" fill="none"/></g>
    <path d="${base}" fill="#0876a3" transform="translate(0 13)"/>
    <path d="${base}" fill="#d88946" transform="translate(0 9)"/>
    <path d="${base}" fill="#fff19c" transform="translate(0 5)"/>
    <path d="${base}" fill="${turf}"/>
    <ellipse cx="122" cy="110" rx="86" ry="21" fill="#18385d" opacity=".14"/>
    ${art}
    ${repeat(13, i => `<ellipse cx="${36 + i * 14}" cy="${139 - Math.cos(i) * 6 - Math.abs(6 - i) * 1.6}" rx="${2 + i % 4}" ry="2.4" fill="#fffccc" opacity=".79"/>`)}
    ${id < 2 ? transform(flower, 57, 122, 0.83) + transform(flower, 187, 128, 0.66) : ''}
  </svg>`;
}

// Eight silhouettes with distinct crests, tails, poses and markings in each habitat.
export function dino(n: number, skin = false) {
  const w = Math.floor(n / 8), f = n % 8;
  const colors = ['#73d931', '#ffa521', '#ff7a96', '#1accaa', '#43c3ff', '#bc87ff', '#f95149', '#ffc43d'];
  const hex = (v: number) => '#' + v.toString(16).padStart(6, '0');
  const suit = skin ? n : f === 7 ? w + 1 : null;
  const body = suit !== null ? hex(skins[suit][1]) : colors[(f + 3 * w) % 8];
  const trim = suit !== null ? hex(skins[suit][2]) : ['#ef6645', '#009d85', '#bc4296', '#446de7', '#ff9031'][w];
  const head = [
    `<path d="M25 42Q3 12 23 14L37 20Q43 -6 54 18Q82 -5 72 28L57 43Z" fill="${trim}"/>`,
    `<path d="M24 39Q-2 17 30 18Q-1 0 38 11L57 32" fill="${trim}"/>`,
    `<path d="M26 27Q27 3 35 4L43 26M46 23Q47 0 54 6L61 27" fill="#fffbeb"/>`,
    `<path d="M32 36Q-5 34 9 10Q41 7 44 31M47 25Q70 0 78 21L59 41" fill="${trim}"/>`,
    `<path d="M27 29Q20 9 39 15Q52 0 60 15Q77 11 73 32" fill="#fff6ec"/>`,
    `<path d="M33 25Q17 -2 41 13Q64 -5 63 22" fill="${trim}"/><circle cx="43" cy="17" r="6" fill="#ffda3d"/>`,
    `<path d="M28 34Q8 16 21 8Q28 8 37 25M49 22Q78 2 70 26L56 35" fill="${trim}"/>`,
    `<path d="M28 23L24 6L39 12L49 2L57 13L73 7L66 25" fill="#ffcb23"/><circle cx="49" cy="14" r="4" fill="#fa476a"/>`,
  ][f];
  const eyes = f === 3 || f === 6
    ? '<path d="M37 39Q43 27 51 39" stroke="#1b2045" stroke-width="4" fill="none" stroke-linecap="round"/>'
    : '<ellipse cx="43" cy="36" rx="9" ry="11" fill="white"/><ellipse cx="45" cy="37" rx="7.5" ry="9" fill="#1e1e3a"/><circle cx="43" cy="33" r="3" fill="white"/><circle cx="48" cy="40" r="1.6" fill="white"/>';
  const prop = [
    transform(egg(0, 0, 17, '#fffae4', trim), 65, 68, 0.42),
    '<path d="M61 79Q49 59 69 47Q80 66 61 79" fill="#81e729"/><path d="M59 83L66 59" stroke="#078762"/>',
    transform(shell, 65, 78, 0.57),
    '<path fill="#f43165" d="M24 50Q47 64 72 56L75 65Q55 74 31 64L13 75L9 62Z"/><circle cx="30" cy="59" r="6" fill="#ffb52e"/>',
    '<path d="M48 62L59 61L54 69L64 68L46 86L50 74L42 75Z" fill="#ffe122" stroke="#e77621"/>',
  ][w];
  const tail = [
    'M40 77Q8 84 6 50Q17 66 40 56',
    'M41 78Q-3 73 9 33Q17 65 40 56',
    'M41 77Q8 88 4 60L16 65Q10 51 24 48L40 56',
    'M36 80Q-2 86 13 54Q26 42 39 61',
    'M40 77L4 88L15 69L7 47L36 59',
  ][w];
  const crest = skin && n === 5 ? '<path d="M28 23L24 6L39 12L49 2L57 13L73 7L66 25" fill="#ffcb23"/>' : head;
  return `<svg class="dino" viewBox="0 0 100 100" aria-hidden="true"><g transform="rotate(${w * 3 - 6} 50 50)" fill="${body}" stroke="#23385b" stroke-width="2.6" stroke-linejoin="round">
    <path d="${tail}" />
    ${repeat(3, i => `<circle cx="${17 + 5 * i}" cy="${58 - i * 4}" r="${4 + i}" fill="${trim}"/>`)}
    <ellipse cx="47" cy="67" rx="26" ry="21"/><ellipse cx="54" cy="71" rx="15" ry="16" stroke="none" fill="#fff2bb"/>
    ${crest}
    <path d="M23 45Q14 13 51 15Q76 13 77 36Q99 38 88 54Q78 66 48 60Q28 58 23 45"/>
    <path d="M50 54Q62 55 73 50Q65 67 50 54" fill="#fe6a77" stroke-width="1.75"/>
    <g stroke="none">${eyes}<ellipse cx="34" cy="47" rx="6" ry="3.3" fill="#ff787e"/><circle cx="78" cy="43" r="2" fill="#384565"/>
    ${repeat(w + 1, i => `<circle cx="${28 + i * 5}" cy="${28 - i % 2 * 4}" r="2.3" fill="${trim}"/>`)}
    <ellipse cx="48" cy="22" rx="8" ry="3" fill="white" opacity=".54"/></g>
    <ellipse cx="35" cy="84" rx="12" ry="8" transform="rotate(-20 35 84)"/>
    <ellipse cx="62" cy="85" rx="12" ry="8" transform="rotate(18 62 85)"/>
    ${skin ? '' : prop}
    ${w === 0 && !skin && f % 2 ? transform(flower, 26, 23, 0.8) : ''}
    ${w === 2 && !skin ? '<path d="M12 50Q-5 41 13 33Q24 29 11 17" stroke="#53dbe1" fill="none"/><circle cx="12" cy="14" r="5" fill="#bdffff"/>' : ''}
    <ellipse cx="37" cy="66" rx="11" ry="6" transform="rotate(${f * 13 - 45} 37 66)"/>
    <ellipse cx="72" cy="66" rx="9" ry="6" transform="rotate(${-18 - w * 8} 72 66)"/>
  </g></svg>`;
}

export function ocean(id: number) {
  const sea = ['#09bfdd', '#07abb5', '#00b9ec', '#647de5', '#a54cbd'][id];
  return `<div class="ocean" style="--sea:${sea};--light:${worlds[id].mist}">
  <svg width="100%" height="100%" aria-hidden="true">
    <defs><pattern id="ripples" width="240" height="160" patternUnits="userSpaceOnUse">
      <path d="M20 60Q30 69 40 60T60 60M178 140Q188 146 198 140T218 140" fill="none" stroke="#fff" stroke-width="4" opacity=".42" stroke-linecap="round"/>
      <path d="M120 45q17 -6 45 0q-20 7 -45 0M50 120q17 -6 45 0q-20 7 -45 0" fill="#fff" opacity=".13"/>
      ${transform(gleam, 106, 82, 0.34)}</pattern></defs>
    <rect x="-20%" y="-20%" width="150%" height="150%" class="foam" fill="url(#ripples)"/>
  </svg>
  ${repeat(14, i => `<b style="left:${(i * 41) % 100}%;top:${i * 29 % 100}%;animation-delay:-${i * 1.7}s"></b>`)}
  </div>`;
}
