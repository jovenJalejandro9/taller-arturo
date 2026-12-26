import { drawings, gradient, star, svg } from './art';
import { stickerNames } from './adventure';

// Three shades of lacquer, from the rim light to the occlusion under the chin.
const coats = [
  ['#d4ff58', '#5ae348', '#159e70'], ['#ffb3d5', '#ff638a', '#c73468'],
  ['#67fff6', '#26bee6', '#3562c9'], ['#f5bcff', '#be7aff', '#6344b7'],
  ['#ffec71', '#ff9e2e', '#da5352'], ['#d1fff9', '#67e8be', '#168785'],
  ['#ffe392', '#ff7969', '#d33e54'], ['#fffca4', '#ffcb2f', '#ee8321'],
  ['#aeedff', '#839dff', '#6053b5'],
];
const ink = '#193353';
export const crown = `<path d="M5 18L27 40L49 10L73 40L95 18L83 79Q50 96 17 79Z" fill="#ffb31c" stroke="#923940" stroke-width="6"/>
 <path d="M12 32L31 52L50 20L70 51L88 32L83 57Q45 73 18 57Z" fill="#ffe852"/>
 <path d="M20 72Q43 82 80 72" fill="none" stroke="#fff276" stroke-width="7"/>
 <path d="M50 41L61 55L50 67L39 55Z" fill="#ff4481" stroke="#bb2766" stroke-width="4"/>`;
const wing = `<path d="M-2 2Q-72 -2 -65 -56Q-28 -49 -2 2" fill="#abf4ff"/>
 <path d="M-3 -1Q-61 27 -63 -13Q-24 -28 -3 -1" fill="#fff"/>`;
const frill = `<path d="M0 0Q-48-5-26-26Q-52-54-16-53Q-20-80 17-64Q38-81 51-51L49 5" fill="#ff8577"/>
 <path d="M-12 -19L-29 -44L-2 -31M6 -40L-5 -59L16 -51" fill="#ffe189" stroke="none"/>`;
const horn = `<path d="M-9 0Q-11-8 9-27L6 0" fill="#fffae5" stroke="${ink}" stroke-width="3"/>`;
const fins = `<path d="M0 0L-24-11L-12-24L-28-39L-9-44L-13-61L8-58L18-76L40-56L52-5Z" fill="#ffe143"/>`;

function hero(i: number) {
  if (i === 0) return drawings.rex;
  const [hi, mid, lo] = coats[i];
  const back = [
    '', `<g transform="translate(207 194) scale(2.38)">${frill}</g>`,
    `<g transform="translate(214 232) rotate(15) scale(2.9)">${wing}</g>`,
    `<g transform="translate(208 208)scale(2.5)">${fins.replace('#ffe143', '#81eaff')}</g>`,
  ];
  const head = ['', `<g transform="translate(300 61)scale(2)">${horn}</g><g transform="translate(384 115)scale(1.7)">${horn}</g>`,
    '<path d="M207 74L104 50Q126 15 261 39Z" fill="#8affed" stroke-width="6"/>',
    '<path d="M220 36L214 11L251 28L277 4L301 32L286 45Z" fill="#8fffff" stroke-width="6"/>'];
  return drawings.rex.replaceAll('#b5ff45', hi).replaceAll('#3fdf59', mid).replaceAll('#0dab63', lo)
    .replaceAll('#093f3a', ink).replaceAll('#ff5943', ['', '#6acfff', '#ffef44', '#82faff'][i])
    .replaceAll('#ed123c', ['', '#6a36ef', '#ff7b32', '#199bfd'][i])
    .replace('<path fill="#ffb628"', back[i] + '<path fill="#ffb628"')
    .replace('</g></svg>', head[i] + '</g></svg>');
}

const eyes = [0, 1].map(i => `<g transform="translate(${i ? 139 : 93} 74) scale(${i ? .84 : 1} 1)" stroke="none">
 <ellipse rx="12" ry="16" fill="white" stroke="${ink}" stroke-width="2.8"/>
 <ellipse rx="9" ry="13" cx="2" cy="1" fill="#182943"/>
 <ellipse rx="5" ry="3" cx="2" cy="10" fill="#378aaf"/>
 <circle r="4.3" cx="-1" cy="-5" fill="white"/><circle r="2" cx="7" cy="3" fill="white"/></g>`).join('');

function baby(id: number) {
  const shape = id % 9, world = Math.floor(id / 9), boss = shape === 8;
  const [light, mid, dark] = coats[boss ? [0, 3, 4, 2, 6][world] : (shape + world * 4) % 9];
  const h = boss ? [0, 5, 3, 2, 8][world] : shape;
  const silhouette = [frill, fins, wing,
    '<path d="M2 5Q-39-22-12-41Q-32-66-1-60Q12-82 21-48" fill="#ff964a"/>',
    '<path d="M25-40Q-11-79-46-50L6-23" fill="url(#scales)"/>',
    '<path d="M18-32Q-95-103-36-14Q-76 21-4 16" fill="#ff8bcc"/><circle cx="-24" cy="-27" r="13" fill="#ffe26e"/>',
    '<path d="M-10-24Q-17-85 30-65Q58-60 49-36" fill="#ff6669"/><path d="M-1-27Q-1-66 33-58" fill="none" stroke="#ffdb72"/>',
    '<path d="M-5-2Q-13-73 1-59L14-39L22-65L40-39" fill="url(#scales)"/>', fins][h];
  const hats = [
    '<path d="M97 43Q68 46 69 21Q89 18 97 43Q96 14 122 19Q125 39 97 43Z" fill="#9de82a"/>',
    '<path d="M95 44Q94 21 80 16M108 43Q111 17 125 15" fill="none"/><circle cx="80" cy="16" r="7" fill="#fff762"/><circle cx="125" cy="15" r="7" fill="#fff762"/>',
    '<path d="M63 56Q81 18 129 36L140 52Q91 47 63 65" fill="#fc576f"/><circle cx="111" cy="42" r="9" fill="#65edfa"/>',
    '<path d="M67 52Q59 7 110 35Q136 10 143 49" fill="#85f8ff"/><circle cx="83" cy="34" r="9" fill="white"/>',
    `<g transform="translate(75 -2)scale(.62)">${crown}</g>`,
  ];
  return svg(190, 166, `
    ${gradient('scales', light, mid)}
    <g fill="url(#scales)" stroke="${ink}" stroke-width="4.2">
     <path d="M66 103Q39 109 18 89Q7 83 11 109Q26 149 76 138"/>
     <path d="M101 127Q135 126 133 149Q131 158 104 154L98 147" fill="${dark}"/>
     <ellipse cx="88" cy="117" rx="41" ry="32"/>
     <ellipse cx="103" cy="123" rx="23" ry="21" fill="#fff5bb" stroke="none"/>
     <path d="M78 129Q54 114 51 142Q45 151 62 155L81 155Q94 151 83 142"/>
     <g transform="translate(66 99)">${silhouette}</g>
     <path d="M69 99C36 64 79 21 125 38Q152 43 154 78C187 78 187 109 156 116Q97 133 69 99Z"/>
     <path d="M70 87Q98 98 131 93L166 90Q181 110 144 114Q83 123 70 87" fill="#fff1bc" stroke="none"/>
     <path d="M75 57Q86 41 110 43" fill="none" stroke="#ffffff" opacity=".8" stroke-width="5"/>
     ${eyes}
     <path d="M116 88Q135 75 158 79" fill="${mid}"/>
     <path d="M113 97Q119 116 141 98Q123 102 113 97" fill="#f25768" stroke-width="3"/>
     <circle cx="150" cy="89" r="2.7" fill="${ink}" stroke="none"/><circle cx="164" cy="88" r="2.3" fill="${ink}" stroke="none"/>
     <ellipse cx="86" cy="94" rx="10" ry="5" fill="#ff9298" stroke="none"/>
     <path d="M78 110Q100 130 82 134Q61 130 65 116"/>
     ${h === 0 || h === 3 ? `<g transform="translate(155 80)">${horn}</g>` : ''}
     ${h === 2 || h === 4 ? `<g transform="translate(73 117)scale(.76)">${wing}</g>` : ''}
     ${boss || h !== world ? hats[world] : ''}
     ${boss ? `<g transform="translate(91 112)scale(.33)">${star}</g>` : ''}
    </g>`);
}

const critters = ['sprout', 'hopper', 'puff', 'moth', 'bud', 'roller', 'dune', 'beetle', 'snow', 'skater', 'knight', 'wisp'];
function visitor(i: number) {
  const [hi, mid] = coats[[0, 4, 2, 3, 5, 8, 7, 6, 2, 1, 8, 3][i]];
  const detail = [
    '', '<path d="M23 33Q4 6 24 6L40 25M61 23Q87-6 79 28" fill="#ffc94e"/>',
    '<path d="M18 45Q5 29 22 17Q35 6 41 23Q63 0 73 25Q96 23 89 53" fill="#f4ffff"/>',
    '<path d="M43 32Q39 9 23 9M65 31Q65 15 83 8" fill="none"/>',
    '<path d="M18 37Q8 16 21 13L43 24L52 7L65 26L86 16L84 42" fill="#ff8caf"/>', '',
    '<path d="M18 49L9 33Q19 37 29 24Q49 9 62 23L72 15L99 41L71 33" fill="#ff9f3c"/>',
    '<path d="M47 29L40 7L53 15L67 5L63 30" fill="#973e64"/>',
    '<path d="M15 43Q31-12 77 19L94 43Z" fill="#fff"/><circle cx="49" cy="12" r="8" fill="#78eeff"/>',
    '<path d="M22 48Q42 29 87 47L80 57H28Z" fill="#d2f9ff"/>',
    '<path d="M10 44Q19 14 50 12Q83 10 95 43L63 40L53 49L40 40Z" fill="#ffce3d"/>',
    '<path d="M26 31L18 11L39 18L62 11L78 25L91 12L84 41" fill="#c3a2ff"/>',
  ][i];
  return (i === 1 ? drawings.compy : i === 0 ? drawings.slime : i === 5 ? drawings.roller : drawings.bubble)
    .replace('#ffc7ef', hi).replace('#ff57ab', mid).replace('#772457', ink)
    .replace('</svg>', `<g stroke="${ink}" stroke-width="4">${i === 1 ? '' : detail}</g></svg>`);
}
export const characters: Record<string, string> = {
  ...Object.fromEntries([0, 1, 2, 3].map(i => ['hero' + i, hero(i)])),
  ...Object.fromEntries(stickerNames.map((_, i) => ['baby' + i, baby(i)])),
  ...Object.fromEntries(critters.map((name, i) => [name, visitor(i)])),
};
