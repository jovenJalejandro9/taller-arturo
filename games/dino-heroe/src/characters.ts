import { gradient, star, svg } from './art';
import { stickerNames } from './adventure';

// Three shades of lacquer, from the rim light to the occlusion under the chin.
const coats = [
  ['#d4ff58', '#5ae348', '#159e70'], ['#ffb3d5', '#ff638a', '#c73468'],
  ['#67fff6', '#26bee6', '#3562c9'], ['#f5bcff', '#be7aff', '#6344b7'],
  ['#ffec71', '#ff9e2e', '#da5352'], ['#d1fff9', '#67e8be', '#168785'],
  ['#ffe392', '#ff7969', '#d33e54'], ['#fffca4', '#ffcb2f', '#ee8321'],
  ['#aeedff', '#839dff', '#6053b5'],
];
const ink = '#553627';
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
function visitor(i: number, startled = false) {
  const [hi, mid] = coats[[0, 4, 2, 3, 5, 8, 7, 6, 2, 1, 8, 3][i]];
  const detail = [
    '<path d="M47 29Q15 26 19 6L48 14L54 25L60 11L87 5L76 23Z" fill="#71903e"/>', '<path d="M23 33Q4 6 24 6L40 25M61 23Q87-6 79 28" fill="#ffc94e"/>',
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
  const wings = [2, 3, 11].includes(i), round = i === 5 || i === 7;
  const bunny = i === 1, knight = i === 10;
  const outline = wings ? 'M22 64Q23 19 52 21Q87 21 86 66Q85 93 55 95Q25 95 22 64' :
    round ? 'M6 57L17 25L50 10L86 23L102 57L94 84L60 99L24 94Z' :
    knight ? 'M13 44L25 16L84 16L96 44L90 87L53 100L18 87Z' :
    i === 6 || i === 9 ? 'M6 75L30 31L74 21L103 65L93 89L19 94Z' :
    'M10 72L19 39L47 20L79 28L98 64L87 90L38 96L14 86Z';
  const face = startled ? '<ellipse cx="57" cy="76" rx="6" ry="8" fill="#642e34"/>' :
    round || knight ? '<path d="M47 75L65 73L70 70" fill="none" stroke="#573234" stroke-width="4"/>' :
    wings ? '<path d="M44 70Q50 81 56 70Q62 81 69 70" fill="none" stroke="#573234" stroke-width="3"/>' :
    '<path d="M44 68Q55 95 69 67Q59 73 44 68" fill="#683d2c"/><path d="M50 71L54 76L57 71" fill="#fff"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" viewBox="0 0 108 108" stroke-linejoin="round" stroke-linecap="round">
    <g stroke="#743e31" stroke-width="2">
      ${wings ? '<path d="M40 56L10 15L2 52L15 63L4 76L17 88L41 76M70 56L96 13L106 48L94 62L104 78L88 89L68 76" fill="#fff4ba"/><path d="M11 30L34 64L11 48M99 30L75 64L99 48" fill="#f3a5ab" stroke="none"/>' : ''}
      ${!wings ? '<path d="M25 86L12 100L43 99L45 80M65 84L70 100L99 100L84 82" fill="#b87741"/>' : ''}
      <path d="${outline}" fill="${mid}"/>
      <path d="${outline}" transform="translate(7 8) scale(.87)" fill="none" stroke="#fff3cd" stroke-width="2" stroke-dasharray="4 5"/>
      <path d="M26 41L48 25L77 33L50 34Z" fill="${hi}" stroke="none"/>
      <g transform="translate(2 1)" stroke-width="1.7">${detail}</g>
      ${bunny ? '<path d="M33 35L10 10Q18-6 34 10L43 32M62 30L72 11Q88-5 94 13L76 35" fill="#ffb448"/><path d="M30 22L20 11M75 23L85 11" stroke="#ff7376" stroke-width="6"/>' : ''}
      ${knight ? '<path d="M12 43V29L28 36L40 16L59 32L79 9L86 36L99 25L97 46Z" fill="#ffbf35"/><path d="M55 23L66 34L56 45L47 34Z" fill="#f25056"/>' : ''}
    </g>
    ${face}
    ${[39, 75].map((x, side) => `<g transform="translate(${x} 57)">
      <ellipse rx="${startled ? 12 : 9}" ry="12" fill="#fffbe7"/>
      <ellipse cx="2" rx="${startled ? 5 : 7}" ry="${startled ? 7 : 10}" fill="#352623"/><circle cx="4" cy="-4" r="2.7" fill="white"/>
      <ellipse cx="-2" cy="16" rx="6" ry="3" fill="#f9806b"/>
      <path transform="scale(${side ? -1 : 1} 1)" d="${startled ? 'M-6 -16Q0 -24 7 -16' : knight || round ? 'M-8 -13L7 -7' : 'M-7 -13L2 -15'}" stroke="#56362c" fill="none" stroke-width="4"/>
    </g>`).join('')}</svg>`;
}

export const characters: Record<string, string> = {
  ...Object.fromEntries(stickerNames.map((_, i) => ['baby' + i, baby(i)])),
  ...Object.fromEntries(critters.flatMap((name, i) => [
    ['visitor-' + name, visitor(i)], ['visitor-surprise-' + name, visitor(i, true)],
  ])),
};
