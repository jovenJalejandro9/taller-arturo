import { gradient, star, svg } from './art';

const superLetters = `
 M76 17Q48 -1 20 13Q-4 30 12 57Q17 64 44 69Q51 76 41 78Q26 79 11 71L5 95Q30 113 61 101Q84 92 76 66Q71 48 43 44Q31 42 35 36Q40 31 68 41Z
 M90 11H118V67Q120 84 136 74Q140 70 140 66V11H168V69Q167 105 129 105Q90 105 90 69Z M111 0L128 -20H154L133 0Z
 M184 11H225Q262 11 262 45Q261 80 213 79V102H184Z M213 35V55Q235 56 234 44Q234 33 213 35Z
 M275 11H341V35H303V46H335V66H303V78H343V102H275Z
 M357 11H400Q438 11 436 44Q436 61 421 68L442 102H409L389 73H385V102H357Z M385 34V53Q409 54 407 43Q406 32 385 34Z`;
const dinoLetters = `
 M0 3H63Q141 3 141 82Q141 162 65 162H0Z M51 46V119Q90 121 90 82Q89 43 51 46Z
 M157 3H211V162H157Z
 M231 3H279L331 79V3H379V162H333L279 85V162H231Z
 M395 82C395 -29 562 -29 562 82C562 196 395 196 395 82Z M446 82C446 136 511 136 511 82C511 29 446 29 446 82Z`;

function lettering(path: string, id: string, dark: string) {
  return `<g fill-rule="evenodd">
    <path d="${path}" transform="translate(0 11)" fill="#603d29" stroke="#603d29" stroke-width="25"/>
    <path d="${path}" stroke="#603d29" stroke-width="25"/>
    <path d="${path}" transform="translate(0 7)" fill="${dark}" stroke="${dark}" stroke-width="9"/>
    <path d="${path}" fill="url(#${id})" stroke="url(#${id})" stroke-width="8"/>
    <path d="${path}" fill="none" stroke="#fff4c4" stroke-width="2.8" stroke-dasharray="5 7" opacity=".98"/>
  </g>`;
}

export const logo = svg(670, 435, `
  ${gradient('gold', '#fff2ab', '#f7be55')}${gradient('lime', '#fffbe4', '#f1dbab')}
  ${gradient('red', '#df6647', '#b83a30')}
  <g transform="translate(114 40)">${lettering(superLetters, 'gold', '#bd722d')}</g>
  <g transform="translate(54 161)">${lettering(dinoLetters, 'lime', '#c18d54')}</g>
  <g stroke="#723b28" stroke-width="9" fill="#9d3d32">
   <path d="M143 343L46 333L64 372L42 404L167 413Z M527 343L624 333L606 372L628 404L503 413Z"/>
   <path d="M114 309Q335 327 556 309L548 392Q335 409 122 392Z" fill="url(#red)"/>
  </g>
  <text x="335" y="366" text-anchor="middle" fill="#fffdf3" stroke="#fffdf3" stroke-width="2" font-family="Arial Rounded MT Bold,Arial,sans-serif" font-weight="900" font-size="38" textLength="375" lengthAdjust="spacingAndGlyphs">Los cinco mundos</text>
  <g transform="translate(36 57) rotate(-17) scale(.6)">${star}</g>
  <g transform="translate(581 49) rotate(18) scale(.67)">${star}</g>
  <path d="M29 144h-18 M47 118L21 99 M625 119l28 -17 M633 146h24" stroke="white" stroke-width="10"/>`);

export const cloud = `<path d="M0 68Q8 38 41 46C52 -16 140 -12 150 40Q189 20 207 55Q226 46 248 68Z" fill="white"/>`;
export function palm(x: number, y: number, scale: number) {
  return `<g transform="translate(${x} ${y})scale(${scale})">
   <path d="M-25 168Q-39 99 0 0Q-16 109 10 168" fill="#904d31" stroke="#653633" stroke-width="5"/>
   ${[-74,-34,6,56,95].map((a,i) => `<g transform="rotate(${a})">
    <path d="M0 0Q-42 -58 24 -118Q41 -71 28 -43L17 -58L24 -35Q20 -18 0 0" fill="${i%2 ? '#22ab52' : '#68d039'}" stroke="#097257" stroke-width="4"/>
    <path d="M0 0Q-7 -29 18 -98" fill="none" stroke="#abed42" stroke-width="5"/>
   </g>`).join('')}
  </g>`;
}

export function foliage(x: number, y: number, scale: number, light: string, dark: string) {
  return `<g transform="translate(${x} ${y})scale(${scale})">
   ${[-70,-40,-10,24,61].map((a,i) => `<g transform="rotate(${a})">
    <path d="M0 0Q-56 -54 0 -${i%2 ? 108 : 85}Q45 -42 0 0" fill="${i%2 ? light : dark}"/>
    <path d="M0 0L0 -66" stroke="#d4ff65" opacity=".45" stroke-width="4"/>
   </g>`).join('')}
  </g>`;
}

export const flower = (x: number, y: number, color: string) => `<g transform="translate(${x} ${y})">
  ${[0,72,144,216,288].map(a => `<circle transform="rotate(${a})" cy="-13" r="10" fill="${color}"/>`).join('')}
  <circle r="9" fill="#ffbc10"/></g>`;
