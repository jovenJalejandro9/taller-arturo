// Shared vector artwork. All fragments live in one SVG sprite in the overlay.
const gradient = (id: string, ...colors: string[]) =>
  `<linearGradient id="${id}" x2="0" y2="1">${colors
    .map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;

const sparkle = '<path d="M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12" fill="#ffffcf"/>';
const star =
  '<path d="M50 5 Q54 4 65 32 L92 36 Q99 38 93 45 L73 64 L78 90 Q78 97 71 94 L50 82 L27 94 Q20 96 22 88 L27 64 L6 44 Q1 37 10 36 L36 32 Q46 5 50 5Z"/>';
const egg = `<path d="M50 4 C27 4 9 46 10 65 C12 108 88 108 90 65 C91 46 73 4 50 4" fill="url(#pearl)" stroke="#542692" stroke-width="4"/>
  <g fill="#c693ff"><circle cx="27" cy="68" r="6"/><circle cx="63" cy="24" r="5"/><circle cx="72" cy="76" r="8"/><circle cx="28" cy="45" r="4"/></g>
  <g transform="translate(22 26) scale(.55)" fill="url(#honey)" stroke="#ee7a15" stroke-width="5">${star}</g>
  <ellipse cx="36" cy="24" rx="6" ry="12" transform="rotate(36 36 24)" fill="white"/>`;
const dino = `<g stroke="#103456" stroke-width="4" stroke-linejoin="round">
  <path fill="#ff9846" d="M17 56Q-4 49 9 34L19 32Q8 9 36 17Q44 -9 58 16Q85 0 79 30L23 61"/>
  <path fill="url(#lime)" d="M13 95Q25 76 19 53C6 3 82 -3 83 46Q108 71 76 82L58 85L59 97"/>
  <path d="M38 96L44 77Q94 92 94 61Q101 83 63 86L64 96" fill="#ffef9a" stroke="none"/>
  <path d="M37 61Q50 74 75 67Q53 96 37 61" fill="#462353" stroke-width="2"/>
  <path d="M47 73Q55 67 64 74Q57 81 47 73" fill="#ff729a" stroke="none"/>
  </g><g fill="#13325a"><ellipse cx="47" cy="39" rx="7" ry="11"/><ellipse cx="73" cy="36" rx="5" ry="9"/>
  <circle cx="75" cy="55" r="2"/><circle cx="84" cy="54" r="2"/></g>
  <g fill="white"><circle cx="49" cy="35" r="3"/><circle cx="74" cy="33" r="2.5"/><path d="M41 65L46 72L50 68Z"/></g>
  <ellipse cx="33" cy="54" rx="8" ry="4" fill="#ff9587"/><path d="M30 33Q34 25 42 23" stroke="white" opacity=".65" stroke-width="5" fill="none" stroke-linecap="round"/>`;

const icons: Record<string, string> = {
  star: `<g fill="url(#honey)" stroke="#fb8321" stroke-width="4">${star}</g><path fill="#fffdd5" d="M15 42L40 38L49 16L46 43Z"/>`,
  empty: `<g fill="#0b163f" stroke="#7186c0" stroke-width="5">${star}</g>`,
  giant: `<g transform="rotate(13 50 50)">${egg}</g><g transform="translate(84 24)">${sparkle}</g>`,
  triple: `<g fill="none" stroke-width="9">${['#ff5b83', '#ffbf26', '#a7ff41', '#3deeff', '#a675ff']
    .map((c, i) => `<circle cx="50" cy="59" r="${45 - i * 7}" stroke="${c}"/>`)
    .join('')}</g>
    <g transform="translate(17 11) scale(.48)">${egg}</g><g transform="translate(-2 42) scale(.55)">${egg}</g>
    <g transform="translate(42 35) scale(.62)">${egg}</g>`,
  magnet: `<g transform="rotate(35 50 50)" stroke="#55237b" stroke-width="4" stroke-linejoin="round">
    <path d="M12 17H37V55C37 76 63 76 63 55V17H88V55C88 109 12 109 12 55Z" fill="url(#red)"/>
    <path fill="url(#pearl)" d="M12 15H37V36H12ZM63 15H88V36H63Z"/>
    <path fill="none" stroke="white" stroke-opacity=".65" d="M19 41V56Q19 81 40 85"/></g>
    <path d="M55 5L39 16L48 18L41 31L61 15L52 14ZM93 64L76 69L83 75L72 85L94 78L88 73Z" fill="#ffec49"/>`,
  dino,
  note: '<path d="M37 69V25L85 12V60" fill="none" stroke="#ffed65" stroke-width="12" stroke-linejoin="round"/><g fill="#ffed65"><ellipse cx="25" cy="72" rx="18" ry="15"/><ellipse cx="73" cy="62" rx="18" ry="15"/></g>',
  lock: '<path d="M27 44V32C27 3 73 3 73 32V44" fill="none" stroke="#fffadf" stroke-width="12"/><rect x="12" y="38" width="76" height="55" rx="14" fill="url(#pearl)"/><path d="M50 58V74" stroke="#584581" stroke-width="13" stroke-linecap="round"/>',
  pause:
    '<rect x="20" y="15" width="23" height="70" rx="9" fill="#fff"/><rect x="57" y="15" width="23" height="70" rx="9" fill="#fff"/>',
  book: `<g transform="rotate(-10 50 50)" stroke="#4e2276" stroke-width="4">
    <rect x="13" y="9" width="74" height="87" rx="12" fill="url(#red)"/><rect x="16" y="70" width="68" height="20" rx="9" fill="#fff2c3"/>
    <rect x="13" y="5" width="75" height="73" rx="11" fill="url(#red)"/><path d="M28 8V77" stroke="#ffdfa1" stroke-width="6"/>
    <g transform="translate(30 16) scale(.5)" fill="url(#honey)">${star}</g></g>`,
  chest: `<g stroke="#642258" stroke-width="4" stroke-linejoin="round"><path fill="url(#honey)" d="M5 46V30Q5 10 26 10H75Q95 10 95 30V46Z"/>
    <path d="M8 48H92V88H8Z" fill="url(#red)"/><path d="M22 48V89M78 48V89M9 85H91M7 47H93" stroke="#ffd04e" stroke-width="9"/>
    <rect x="37" y="35" rx="5" width="26" height="30" fill="#ffed85"/><path d="M50 45V55" stroke-width="7" stroke-linecap="round"/></g>`,
  hand: '<path fill="white" stroke="#55247f" stroke-linecap="round" stroke-linejoin="round" stroke-width="5" d="M35 54V13Q35 1 48 7Q52 10 52 16V35Q62 28 67 40Q77 34 81 47Q95 41 93 58L88 78L79 95H37Q36 84 26 75L10 58Q5 44 21 46Z"/>',
  feather:
    '<path fill="url(#honey)" stroke="white" stroke-width="6" d="M16 91L26 56L23 34L43 12L80 8L78 43L63 47L70 56L33 70Z"/>',
  light:
    '<ellipse cx="50" cy="61" rx="22" ry="28" fill="url(#honey)"/><circle cx="50" cy="31" r="18" fill="#794ab6"/><ellipse cx="21" cy="37" rx="15" ry="23" fill="white"/><ellipse cx="79" cy="37" rx="15" ry="23" fill="white"/>',
  gold: '<path fill="url(#honey)" stroke="#ef7d23" stroke-width="5" d="M50 5C29 5 11 46 12 64C13 106 88 106 88 64C88 46 71 5 50 5"/><ellipse cx="34" cy="33" rx="7" ry="14" fill="#fffdd3" transform="rotate(31 34 33)"/>',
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
    '<path fill="#ff5c51" d="M18 50Q6 35 44 31L67 55Q63 91 49 80L38 64Z"/><path fill="#ffdf45" d="M18 60L6 93L40 78Z"/><path fill="url(#pearl)" d="M20 53Q59 2 94 6Q98 42 47 80Z"/><circle cx="64" cy="35" r="12" fill="#35b6ff" stroke="#6547a8" stroke-width="4"/><path fill="#ff5c51" d="M65 11Q81 4 94 6Q96 17 89 35Z"/>',
};

export const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${gradient('lime', '#eaff81', '#7ded3f', '#13bf73')}
  ${gradient('honey', '#fffdae', '#ffda27', '#ff961a')}
  ${gradient('pearl', '#fff', '#fff5ff', '#b397ff')}
  ${gradient('red', '#ff9399', '#ff316b', '#aa24a8')}
  ${Object.entries(icons)
    .map(([id, path]) => `<symbol id="i-${id}" viewBox="0 0 100 100">${path}</symbol>`)
    .join('')}
  </defs></svg>`;

export const icon = (id: string) => `<svg aria-hidden="true" class="icon ${id}"><use href="#i-${id}"/></svg>`;

export const logo = `<svg viewBox="0 0 740 192" aria-hidden="true">
  <g transform="translate(-6 12) rotate(-10 70 70)"><use href="#i-dino" width="130" height="130"/></g>
  <path d="M165 112L254 125L484 125L578 112L554 146L577 177L492 169L245 169L164 177L186 144Z" fill="#8036df" stroke="#241055" stroke-width="9" stroke-linejoin="round"/>
  <path d="M232 113Q370 94 510 113L503 174Q370 157 237 174Z" fill="#a24bff" stroke="#481b97" stroke-width="5"/>
  ${[
    ['DINO', 222, 204, 'lime', '#078447'],
    ['REBOTES', 530, 369, 'honey', '#de530a'],
    ['MÁGICOS', 370, 240, 'pearl', '#5528b7'],
  ]
    .map(
      ([word, x, w, color, edge], i) =>
        `<g transform="translate(${x} ${i === 2 ? 154 : 103}) rotate(${[-5, 2, 0][i]})" text-anchor="middle" font-size="${i === 2 ? 47 : 94}" stroke-linejoin="round">
     ${[
       ['#1a124a', i === 2 ? 10 : 21, 6],
       [edge, i === 2 ? 5 : 12, 5],
       [`url(#${color})`, i === 2 ? 2 : 5, 0],
     ]
       .map(
         ([c, s, dy]) =>
           `<text textLength="${w}" lengthAdjust="spacingAndGlyphs" y="${dy}" stroke="${c}" stroke-width="${s}" fill="${c}">${word}</text>`,
       )
       .join('')}</g>`,
    )
    .join('')}
  <g transform="translate(605 130) rotate(19)"><use href="#i-star" width="52" height="52"/></g>
  <g transform="translate(164 19)">${sparkle}</g><g transform="translate(695 33) scale(1.6)">${sparkle}</g>
  <g transform="translate(306 16)">${sparkle}</g><g transform="translate(97 153)">${sparkle}</g>
</svg>`;
