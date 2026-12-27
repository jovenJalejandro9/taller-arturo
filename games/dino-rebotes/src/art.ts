// Shared vector artwork. All fragments live in one SVG sprite in the overlay.
const gradient = (id: string, ...colors: string[]) =>
  `<linearGradient id="${id}" x2="0" y2="1">${colors
    .map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;

const sparkle = '<path d="M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12" fill="#ffffcf"/>';
const star =
  '<path d="M50 5 Q54 4 65 32 L92 36 Q99 38 93 45 L73 64 L78 90 Q78 97 71 94 L50 82 L27 94 Q20 96 22 88 L27 64 L6 44 Q1 37 10 36 L36 32 Q46 5 50 5Z"/>';
const egg = `<path d="M50 4 C27 4 9 46 10 65 C12 108 88 108 90 65 C91 46 73 4 50 4" fill="url(#pearl)" stroke="#75492a" stroke-width="4"/>
  <g fill="#d9a03c"><circle cx="27" cy="68" r="6"/><circle cx="63" cy="24" r="5"/><circle cx="72" cy="76" r="8"/><circle cx="28" cy="45" r="4"/></g>
  <g transform="translate(22 26) scale(.55)" fill="url(#honey)" stroke="#ae6d21" stroke-width="5">${star}</g>
  <ellipse cx="36" cy="24" rx="6" ry="12" transform="rotate(36 36 24)" fill="white"/>`;
const dino = `<g stroke="#473424" stroke-width="4" stroke-linejoin="round">
  <path fill="#df8450" d="M17 56Q-4 49 9 34L19 32Q8 9 36 17Q44 -9 58 16Q85 0 79 30L23 61"/>
  <path fill="url(#lime)" d="M13 95Q25 76 19 53C6 3 82 -3 83 46Q108 71 76 82L58 85L59 97"/>
  <path d="M38 96L44 77Q94 92 94 61Q101 83 63 86L64 96" fill="#ffebbd" stroke="none"/>
  <path d="M37 61Q50 74 75 67Q53 96 37 61" fill="#502018" stroke-width="2"/>
  <path d="M47 73Q55 67 64 74Q57 81 47 73" fill="#e2826e" stroke="none"/>
  </g><g fill="#33271f"><ellipse cx="47" cy="39" rx="7" ry="11"/><ellipse cx="73" cy="36" rx="5" ry="9"/>
  <circle cx="75" cy="55" r="2"/><circle cx="84" cy="54" r="2"/></g>
  <g fill="white"><circle cx="49" cy="35" r="3"/><circle cx="74" cy="33" r="2.5"/><path d="M41 65L46 72L50 68Z"/></g>
  <ellipse cx="33" cy="54" rx="8" ry="4" fill="#ec9a82"/><path d="M30 33Q34 25 42 23" stroke="white" opacity=".65" stroke-width="5" fill="none" stroke-linecap="round"/>`;

const icons: Record<string, string> = {
  pair: `<g transform="translate(-2 9) scale(.72)">${dino}</g>
    <g transform="translate(101 32) scale(-.7 .7)">${dino.replace('url(#lime)', '#fdaf59')}</g>`,
  rival: `<g transform="translate(0 10) scale(.93)">${dino.replace('url(#lime)', '#76c7bc')}</g>
    <path d="M12 38L17 6L34 20L48 1L58 23L80 15L70 43Z" fill="url(#honey)" stroke="#773921" stroke-width="4"/>
    <circle cx="45" cy="27" r="7" fill="#db5646"/>`,
  star: `<g fill="url(#honey)" stroke="#9e5420" stroke-width="4">${star}</g><path fill="#fffdd5" d="M15 42L40 38L49 16L46 43Z"/>`,
  empty: `<g fill="#925c35" stroke="#d7ae79" stroke-width="5">${star}</g>`,
  giant: `<g transform="rotate(13 50 50)">${egg}</g><g transform="translate(84 24)">${sparkle}</g>`,
  triple: `<g fill="none" stroke-width="9">${['#cb5541', '#f09042', '#f7cd60', '#81b473', '#508599']
    .map((c, i) => `<circle cx="50" cy="59" r="${45 - i * 7}" stroke="${c}"/>`)
    .join('')}</g>
    <g transform="translate(17 11) scale(.48)">${egg}</g><g transform="translate(-2 42) scale(.55)">${egg}</g>
    <g transform="translate(42 35) scale(.62)">${egg}</g>`,
  magnet: `<g transform="rotate(35 50 50)" stroke="#723d25" stroke-width="4" stroke-linejoin="round">
    <path d="M12 17H37V55C37 76 63 76 63 55V17H88V55C88 109 12 109 12 55Z" fill="url(#red)"/>
    <path fill="url(#pearl)" d="M12 15H37V36H12ZM63 15H88V36H63Z"/>
    <path fill="none" stroke="white" stroke-opacity=".65" d="M19 41V56Q19 81 40 85"/></g>
    <path d="M55 5L39 16L48 18L41 31L61 15L52 14ZM93 64L76 69L83 75L72 85L94 78L88 73Z" fill="#ffdc65"/>`,
  dino,
  note: '<path d="M37 69V25L85 12V60" fill="none" stroke="#9a4025" stroke-width="12" stroke-linejoin="round"/><g fill="#9a4025"><ellipse cx="25" cy="72" rx="18" ry="15"/><ellipse cx="73" cy="62" rx="18" ry="15"/></g>',
  lock: '<path d="M27 44V32C27 3 73 3 73 32V44" fill="none" stroke="#6f4521" stroke-width="12"/><rect x="12" y="38" width="76" height="55" rx="12" fill="url(#honey)" stroke="#754626" stroke-width="5"/><path d="M50 58V74" stroke="#51341d" stroke-width="13" stroke-linecap="round"/>',
  pause:
    '<rect x="20" y="15" width="23" height="70" rx="9" fill="#fff"/><rect x="57" y="15" width="23" height="70" rx="9" fill="#fff"/>',
  book: `<g transform="rotate(-10 50 50)" stroke="#522c17" stroke-width="4">
    <rect x="13" y="9" width="74" height="87" rx="12" fill="url(#red)"/><rect x="16" y="70" width="68" height="20" rx="9" fill="#fff2c3"/>
    <rect x="13" y="5" width="75" height="73" rx="11" fill="url(#red)"/><path d="M28 8V77" stroke="#ffdfa1" stroke-width="6"/>
    <g transform="translate(30 16) scale(.5)" fill="url(#honey)">${star}</g></g>`,
  chest: `<g stroke="#623416" stroke-width="4" stroke-linejoin="round"><path fill="url(#honey)" d="M5 46V30Q5 10 26 10H75Q95 10 95 30V46Z"/>
    <path d="M8 48H92V88H8Z" fill="url(#red)"/><path d="M22 48V89M78 48V89M9 85H91M7 47H93" stroke="#e6ac48" stroke-width="9"/>
    <rect x="37" y="35" rx="5" width="26" height="30" fill="#ffdc85"/><path d="M50 45V55" stroke-width="7" stroke-linecap="round"/></g>`,
  hand: '<path fill="white" stroke="#6d492e" stroke-linecap="round" stroke-linejoin="round" stroke-width="5" d="M35 54V13Q35 1 48 7Q52 10 52 16V35Q62 28 67 40Q77 34 81 47Q95 41 93 58L88 78L79 95H37Q36 84 26 75L10 58Q5 44 21 46Z"/>',
  feather:
    '<path fill="url(#honey)" stroke="white" stroke-width="6" d="M16 91L26 56L23 34L43 12L80 8L78 43L63 47L70 56L33 70Z"/>',
  light:
    '<ellipse cx="50" cy="61" rx="22" ry="28" fill="url(#honey)"/><circle cx="50" cy="31" r="18" fill="#523324"/><ellipse cx="21" cy="37" rx="15" ry="23" fill="white"/><ellipse cx="79" cy="37" rx="15" ry="23" fill="white"/>',
  gold: egg,
  check:
    '<path d="M18 51L40 73L84 26" fill="none" stroke="white" stroke-width="17" stroke-linejoin="round" stroke-linecap="round"/>',
  back: '<path d="M42 17L10 48Q7 51 12 56L42 84Q49 87 49 80V63H83Q91 63 91 56V43Q91 37 83 37H49V21Q49 13 42 17" fill="white"/>',
  home: '<path fill="white" d="M7 46L45 11Q50 7 55 11L93 46Q98 52 88 54H81V85H58V61H42V85H19V54H10Q2 53 7 46"/>',
  sound:
    '<path fill="white" d="M9 35H25L47 15Q52 12 52 20V80Q52 88 47 85L25 65H9Z"/><path d="M64 35Q78 50 64 65M76 22Q102 50 76 78" fill="none" stroke="white" stroke-width="9" stroke-linecap="round"/>',
  silent:
    '<path fill="white" d="M9 35H25L47 15Q52 12 52 20V80Q52 88 47 85L25 65H9Z"/><path d="M66 38L89 62M89 38L66 62" stroke="white" stroke-width="9" stroke-linecap="round"/>',
  play: '<path d="M23 17 Q23 6 34 12 L87 43 Q96 50 87 57 L34 88 Q23 94 23 83Z" fill="white"/>',
  rocket:
    '<path fill="#c74c35" d="M18 50Q6 35 44 31L67 55Q63 91 49 80L38 64Z"/><path fill="#ffdf45" d="M18 60L6 93L40 78Z"/><path fill="url(#pearl)" d="M20 53Q59 2 94 6Q98 42 47 80Z"/><circle cx="64" cy="35" r="12" fill="#4caaac" stroke="#6b4227" stroke-width="4"/><path fill="#c74c35" d="M65 11Q81 4 94 6Q96 17 89 35Z"/>',
};

export const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${gradient('lime', '#b3ce85', '#83b461', '#407744')}
  ${gradient('honey', '#fff5c3', '#f5ca63', '#c57b23')}
  ${gradient('pearl', '#fff', '#fff4d2', '#dabb8d')}
  ${gradient('red', '#ed9365', '#ce583b', '#8c2c1d')}
  ${Object.entries(icons)
    .map(([id, path]) => `<symbol id="i-${id}" viewBox="0 0 100 100">${path}</symbol>`)
    .join('')}
  </defs></svg>`;

export const icon = (id: string) => `<svg aria-hidden="true" class="icon ${id}"><use href="#i-${id}"/></svg>`;

const letters = (word: string, x: number, y: number, width: number, color: string) =>
  `<g transform="translate(${x} ${y})" text-anchor="middle" stroke-linejoin="round" font-size="90">
    ${[['#42210f', 16, 7], ['#945326', 10, 4], [color, 2, 0]].map(([fill, stroke, dy]) =>
      `<text textLength="${width}" lengthAdjust="spacingAndGlyphs" y="${dy}" stroke="${fill}" stroke-width="${stroke}" fill="${fill}">${word}</text>`
    ).join('')}
  </g>`;

export const logo = `<svg viewBox="0 0 760 194" aria-hidden="true">
  <defs>
    ${gradient('kraft','#d2a272','#c78e52','#835232')}
    ${gradient('leaf','#ffeca2','#fff6c1','#edb947','#ffd773','#b7732a')}
    ${gradient('ribbon','#47836a','#256455','#154539')}
    <pattern id="fibres" width="160" height="160" patternUnits="userSpaceOnUse">
      <image id="grain" width="160" height="160"/>
    </pattern>
    <path id="sign" d="M37 45 Q379 -28 723 45 L707 136 Q380 104 53 136Z"/>
    <path id="fold" d="M194 112 Q381 90 566 112 L559 179 Q380 157 201 179Z"/>
  </defs>
  <g stroke-linejoin="round">
    <use href="#sign" fill="#6a3b21" stroke="#432611" stroke-width="6" y="6"/>
    <use href="#sign" fill="url(#kraft)" stroke="#efc68d" stroke-width="3"/>
    <use href="#sign" fill="url(#fibres)"/>
    <path d="M51 52 Q380 -17 709 52" stroke="#ffe0a2" stroke-width="3" stroke-dasharray="7 6" fill="none"/>
    <g transform="rotate(-4 188 78)">${letters('DINO',186,107,223,'url(#pearl)')}</g>
    <g transform="rotate(2 496 78)">${letters('REBOTES',497,104,354,'url(#leaf)')}</g>
    <path d="M103 122L195 112L207 174L103 183L130 149ZM657 122L565 112L553 174L657 183L630 149Z" fill="#326552" stroke="#402817" stroke-width="5"/>
    <path d="M153 117L193 112L201 183L155 159ZM607 117L567 112L559 183L605 159Z" fill="#15392e"/>
    <use href="#fold" fill="#352218" stroke="#482719" stroke-width="5" y="5"/>
    <use href="#fold" fill="url(#ribbon)" stroke="#e9b55e" stroke-width="4"/>
    <use href="#fold" fill="url(#fibres)"/>
    <text x="380" y="155" text-anchor="middle" font-size="52" letter-spacing="5" stroke="#15372b" stroke-width="5" paint-order="stroke" fill="#fff1bc">MÁGICOS</text>
    ${[47,713].map((x,i) => `<g transform="translate(${x} 88) rotate(${i ? 16 : -16})">
      <use href="#i-star" x="-35" y="-35" width="70" height="70"/></g>`).join('')}
    <g transform="translate(304 24)">${sparkle}</g>
    <g transform="translate(660 56)">${sparkle}</g>
  </g>
</svg>`;
