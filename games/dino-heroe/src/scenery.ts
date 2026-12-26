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
    <path d="${path}" transform="translate(0 11)" fill="#103759" stroke="#103759" stroke-width="25"/>
    <path d="${path}" stroke="#103759" stroke-width="25"/>
    <path d="${path}" transform="translate(0 7)" fill="${dark}" stroke="${dark}" stroke-width="9"/>
    <path d="${path}" fill="url(#${id})" stroke="url(#${id})" stroke-width="8"/>
    <path d="${path}" fill="none" stroke="#ffffd5" stroke-width="2.8" opacity=".8"/>
  </g>`;
}

export const logo = svg(670, 435, `
  ${gradient('gold', '#fff966', '#ffb21a')}${gradient('lime', '#caff50', '#47df47')}
  ${gradient('red', '#ff5943', '#ed1f42')}
  <g transform="translate(114 40)">${lettering(superLetters, 'gold', '#dc7114')}</g>
  <g transform="translate(54 161)">${lettering(dinoLetters, 'lime', '#10a475')}</g>
  <g stroke="#113452" stroke-width="9" fill="#ca2044">
   <path d="M143 343L46 333L64 372L42 404L167 413Z M527 343L624 333L606 372L628 404L503 413Z"/>
   <path d="M114 309Q335 327 556 309L548 392Q335 409 122 392Z" fill="url(#red)"/>
  </g>
  <text x="335" y="374" text-anchor="middle" fill="#fffdf3" stroke="#fffdf3" stroke-width="2" font-family="Arial Rounded MT Bold,Arial,sans-serif" font-weight="900" font-size="56" textLength="359" lengthAdjust="spacingAndGlyphs">vs. Oleadas</text>
  <g transform="translate(36 57) rotate(-17) scale(.6)">${star}</g>
  <g transform="translate(581 49) rotate(18) scale(.67)">${star}</g>
  <path d="M29 144h-18 M47 118L21 99 M625 119l28 -17 M633 146h24" stroke="white" stroke-width="10"/>`);

const cloud = `<path d="M0 68Q8 38 41 46C52 -16 140 -12 150 40Q189 20 207 55Q226 46 248 68Z" fill="white"/>`;
function palm(x: number, y: number, scale: number) {
  return `<g transform="translate(${x} ${y})scale(${scale})">
   <path d="M-25 168Q-39 99 0 0Q-16 109 10 168" fill="#904d31" stroke="#653633" stroke-width="5"/>
   ${[-74,-34,6,56,95].map((a,i) => `<g transform="rotate(${a})">
    <path d="M0 0Q-42 -58 24 -118Q41 -71 28 -43L17 -58L24 -35Q20 -18 0 0" fill="${i%2 ? '#22ab52' : '#68d039'}" stroke="#097257" stroke-width="4"/>
    <path d="M0 0Q-7 -29 18 -98" fill="none" stroke="#abed42" stroke-width="5"/>
   </g>`).join('')}
  </g>`;
}

function foliage(x: number, y: number, scale: number, light: string, dark: string) {
  return `<g transform="translate(${x} ${y})scale(${scale})">
   ${[-70,-40,-10,24,61].map((a,i) => `<g transform="rotate(${a})">
    <path d="M0 0Q-56 -54 0 -${i%2 ? 108 : 85}Q45 -42 0 0" fill="${i%2 ? light : dark}"/>
    <path d="M0 0L0 -66" stroke="#d4ff65" opacity=".45" stroke-width="4"/>
   </g>`).join('')}
  </g>`;
}

const flower = (x: number, y: number, color: string) => `<g transform="translate(${x} ${y})">
  ${[0,72,144,216,288].map(a => `<circle transform="rotate(${a})" cy="-13" r="10" fill="${color}"/>`).join('')}
  <circle r="9" fill="#ffbc10"/></g>`;

export const sky = svg(1440,810, `
 ${gradient('sky','#21baf9','#c6ffff')}${gradient('grass','#bbef4a','#5eca2a')}
 <rect width="1440" height="810" fill="url(#sky)"/>
 <g opacity=".17" fill="white">${Array.from({length:18},(_,i) => `<path transform="translate(765 350)rotate(${20*i})" d="M0 0L-50 -920H60Z"/>`).join('')}</g>
 <g transform="translate(-140 172)scale(1.95)">${cloud}</g>
 <g transform="translate(1160 107)scale(1.47)">${cloud}</g>
 <g transform="translate(655 92)scale(.74)">${cloud}</g>
 <g transform="translate(935 275)scale(2)">${cloud}</g>
 <path d="M0 318Q80 219 169 321T385 360T695 370T984 343T1440 295V550H0Z" fill="#69d6e0"/>
 <path d="M0 410Q152 357 203 237Q242 225 284 241Q328 356 523 437L819 463Q1016 377 1116 303Q1163 251 1220 267L1311 411L1440 294V612H0Z" fill="#37bbbf"/>
 <path d="M0 425 Q40 369 115 404 Q144 338 222 408Q355 404 402 469 Q596 418 739 463 Q913 413 1120 436 Q1149 368 1233 404Q1288 315 1353 393Q1409 345 1440 366V620H0Z" fill="#13a684"/>
 <path d="M0 428Q279 528 679 468Q1029 429 1440 462V810H0Z" fill="url(#grass)"/>
 <path d="M707 470Q414 529 725 635L467 810H1007L826 641Q536 512 761 470" fill="#ffe584"/>
 ${palm(59,300,1.58)}${palm(1370,274,1.62)}
 ${[0,1].map(n => `<g transform="translate(${n*1440} 0)scale(${n?-1:1} 1)">
  ${foliage(46,540,1.65,'#28b33e','#138750')}${flower(49,477,'#ff7461')}
  ${foliage(94,840,2.4,'#16ae67','#04796a')}${foliage(220,854,1.4,'#62cd32','#109552')}
  ${foliage(3,758,2,'#83de30','#1aad56')}${flower(91,744,'#ff6a58')}${flower(149,775,'#fff')}
 </g>`).join('')}`).replace('<svg ', '<svg preserveAspectRatio="none" ');

const peaks = `<path d="M0 135L63 48L140 137L236 27L340 128L374 80L432 135V187H0Z" fill="#9685ca"/>
 <path d="M167 130L246 19L294 19L394 135Z" fill="#704d91"/>
 <path d="M206 75L246 19H294L349 84L281 42L270 74L254 42Z" fill="#ff6a36"/>
 <path d="M219 58L247 20H294L326 57L281 32L270 51L255 29Z" fill="#ffdf4f"/>`;

export function landscape(level: number) {
  const forest = level === 2, volcano = level === 3;
  return svg(420,180,`
   ${gradient('sky',volcano ? '#ff7b5d' : forest ? '#12b8cf' : '#46caff',volcano ? '#fff892':'#eaffff')}
   <rect width="420" height="180" fill="url(#sky)"/>
   <circle cx="130" cy="51" r="32" fill="#fff27d" stroke="#fffbc0" stroke-width="6"/>
   <g transform="translate(167 12)scale(.55)">${cloud}</g>
   <g transform="translate(18 54)scale(.5)">${cloud}</g>
   ${volcano ? peaks : forest ? `
    <path d="M0 83L138 35H291L420 67V180H0Z" fill="#167e76"/>
    <path d="M181 50H249L263 137H163Z" fill="#63eeff"/>
    <path d="M195 49L189 114M224 59L223 97M240 73L244 118" stroke="white" stroke-width="8"/>
    <path d="M0 32Q39 0 93 23Q137 -12 172 29Q217 -2 245 20Q295 -28 338 16Q395 -19 420 23V102Q331 99 287 61Q260 70 245 50H171Q128 99 80 71L0 103Z" fill="#068956"/>
    <ellipse cx="224" cy="153" rx="211" ry="38" fill="#25dfea"/>
    <ellipse cx="216" cy="128" rx="70" ry="12" fill="white"/>
    ${palm(60,45,.8)}${palm(357,40,.9)}` : `
    <path d="M0 149Q108 84 165 101Q233 86 262 45Q299 46 318 68L420 137V180H0Z" fill="#45b4b2"/>
    <path d="M0 137Q258 81 420 116V180H0Z" fill="#7bd529"/>
    <path d="M188 180Q97 144 223 111Q182 136 286 160L295 180" fill="#ffe58b"/>
    ${palm(325,62,.68)}${palm(363,85,.42)}`}
   <path d="M0 117Q146 125 202 180Q316 111 420 124V180H0Z" fill="${volcano?'#f68b2a':forest?'#05955a':'#abec37'}"/>
   ${volcano ? [12,74,341,391].map((x,i) => `<g transform="translate(${x} 187)rotate(${i%2?18:-12})scale(${i%2?.62:1})">${crystal}</g>`).join('') :
    [0,1].map(n => `<g transform="translate(${n*420} 0)scale(${n?-1:1} 1)">
      ${foliage(39,194,.98,'#25ba49','#108954')}${flower(85,159,forest?'#ff648a':'#ffffff')}
    </g>`).join('')}`);
}

export const crystal = `<path d="M-16 0L-30 -57L-4 -99L21 -56L12 0Z" fill="#9148df" stroke="#602990" stroke-width="5"/>
  <path d="M-26 -56L-4 -94L-9 -55L-5 -3Z" fill="#e1a3ff"/><path d="M-9 -55L-4 -94L19 -56Z" fill="#f3d9ff"/>`;
