const paths = {
  coin: 'M24 2A22 22 0 1 1 23.99 2ZM24 8A16 16 0 1 0 24.01 8ZM24 10 28 20 38 20 30 27 33 37 24 31 15 37 18 27 10 20 20 20Z',
  egg: 'M24 2C14 2 6 22 6 30C6 52 42 52 42 30C42 22 34 2 24 2ZM16 21 22 16 26 24 31 20 34 24 25 32 20 23 16 26Z',
  shell: 'M20 44 3 21Q5 9 15 11Q23 0 31 10Q41 7 45 21L28 44ZM12 17 9 20 20 36ZM22 12 26 12 24 34ZM36 17 39 20 28 36Z',
  magnet: 'M4 5H16V28A8 8 0 0 0 32 28V5H44V28A20 20 0 0 1 4 28ZM6 10V15H14V10ZM34 10V15H42V10Z',
  mirror: 'M22 3H26V45H22ZM2 9 18 19V41L2 31ZM46 9 30 19V41L46 31Z',
  timeTrial: 'M18 1H30V6H18ZM24 8A19 19 0 1 1 23.99 8ZM24 13A14 14 0 1 0 24.01 13ZM22 16H26V26L34 30 32 34 22 29Z',
  kart: 'M2 14H12V23H2ZM36 14H46V23H36ZM2 32H12V43H2ZM36 32H46V43H36ZM14 43V15L20 4H28L34 15V43ZM18 20V32H30V20Z',
  back: 'M26 7 11 22 26 37V27H43V17H26Z',
  play: 'M11 5 41 24 11 43Z',
  left: 'M34 4 6 24 34 44Z',
  right: 'M14 4 42 24 14 44Z',
  next: 'M5 8H15L28 24 15 40H5L18 24ZM23 8H33L46 24 33 40H23L36 24Z',
  bolt: 'M26 2H40L28 19H41L12 47 20 29H7Z',
  confetti: 'M5 44 14 17 32 35ZM19 11 21 5 25 10ZM32 9 40 4 42 9 34 14ZM34 21 43 18 42 24 35 25ZM37 33 42 30 45 37Z',
  shield: 'M24 3 43 10Q44 35 24 45 4 35 5 10Z',
  star: 'M24 2 31 16 47 19 35 30 38 46 24 38 10 46 13 30 1 19 17 16Z',
  trophy: 'M12 5H36V9H45V14Q45 26 33 27Q31 31 27 32V38H35V44H13V38H21V32Q17 31 15 27Q3 26 3 14V9H12ZM12 14H8Q9 20 14 22ZM36 14 34 22Q39 20 40 14Z',
  check: 'M4 23 11 16 20 25 37 7 44 14 20 40Z',
  pause: 'M9 6H19V42H9ZM29 6H39V42H29Z',
  sound: 'M3 16H11L23 5V43L11 32H3ZM29 15Q40 24 29 33L26 30Q33 24 26 18ZM35 8Q53 24 35 40L32 36Q46 24 32 12Z',
  muted: 'M3 16H11L23 5V43L11 32H3ZM28 16 32 12 37 19 43 12 47 16 41 24 47 32 43 36 37 29 32 36 28 32 34 24Z',
  flag: 'M5 3H10V46H5ZM13 5H44V30H13ZM19 6V12H25V6ZM31 6V12H37V6ZM13 12V18H19V12ZM25 12V18H31V12ZM37 12V18H43V12ZM19 18V24H25V18ZM31 18V24H37V18ZM13 24V30H19V24ZM25 24V30H31V24ZM37 24V30H43V24Z',
};

export function icon(name: keyof typeof paths) {
  return `<svg aria-hidden="true" viewBox="0 0 48 48" class="icon ${name}"><path fill="currentColor" fill-rule="evenodd" d="${paths[name]}"/></svg>`;
}

function banner(side: number) {
  return `<g transform="translate(${side < 0 ? 119 : 781} 119) scale(${side} 1) rotate(25)">
    <path d="M0 0V-101" stroke="#f8cc6f" stroke-width="8" stroke-linecap="round"/>
    <circle cy="-102" r="6" fill="#ffefae"/>
    <path d="M3-96C34-108 58-82 85-97L85-38C52-24 39-48 3-37Z" stroke="#fff4ce" stroke-width="4" fill="url(#checks)"/>
    <path d="M3-96C34-108 58-82 85-97L85-38C52-24 39-48 3-37Z" fill="url(#fold)"/>
  </g>`;
}

export const title = `<svg class="wordmark" viewBox="0 0 900 152" role="img" aria-label="DINO MINI-KARTS">
  <defs>
    <pattern id="checks" width="30" height="30" patternUnits="userSpaceOnUse"><path fill="#fff2cd" d="M0 0H30V30H0Z"/><path fill="#3c3028" d="M0 0H15V15H0ZM15 15H30V30H15Z"/></pattern>
    <linearGradient id="fold"><stop stop-color="#6f3a1c" stop-opacity=".44"/><stop offset=".5" stop-color="#fff5c3" stop-opacity=".12"/><stop offset=".75" stop-color="#431d04" stop-opacity=".44"/><stop offset="1" stop-color="#ffc76d" stop-opacity=".18"/></linearGradient>
    <linearGradient id="foil" x2="0" y2="100%"><stop stop-color="#fff8b6"/><stop offset=".34" stop-color="#ffdf68"/><stop offset=".48" stop-color="#ffef9f"/><stop offset=".51" stop-color="#ffc948"/><stop offset=".85" stop-color="#ed9629"/><stop offset="1" stop-color="#ffdc64"/></linearGradient>
    <text id="letters" x="450" y="106" text-anchor="middle" textLength="695" lengthAdjust="spacingAndGlyphs" font-size="87" font-weight="1000" font-style="italic" letter-spacing="1">DINO MINI-KARTS</text>
  </defs>
  ${banner(-1)} ${banner(1)}
  <g stroke-linejoin="round" transform="rotate(-2 450 78)">
    <use href="#letters" y="9" stroke="#361d1c" stroke-width="21"/>
    <use href="#letters" y="4" stroke="#ffe8ac" stroke-width="19"/>
    <use href="#letters" y="3" stroke="#66311b" stroke-width="14"/>
    <use href="#letters" y="5" stroke="#a7541a" stroke-width="6"/>
    <use href="#letters" stroke="#fff4a8" stroke-width="3" fill="url(#foil)"/>
  </g>
  <path fill="#fffcd9" d="M300 10l5 18 16 4-16 4-5 18-4-18-16-4 16-4ZM673 87l4 14 13 4-13 3-4 15-3-15-14-3 14-4Z"/>
</svg>`;
