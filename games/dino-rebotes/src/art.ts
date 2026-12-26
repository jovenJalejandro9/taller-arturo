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

const crystal = `<path fill="url(#ice)" stroke="#bfffff" stroke-width="1.5" d="M0 0L-18 -65L-4 -99L16 -73L10 -5Z"/>
  <path fill="#88fff9" d="M0 0L-6 -69L-4 -99L16 -73L10 -5Z"/><path fill="url(#ice)" d="M-6 -69L16 -73L10 -5Z"/><path fill="white" d="M-4 -99L-2 -68L-18 -65Z"/>`;
const palm = `<path d="M0 0Q-4 -42 10 -68" stroke="#193555" stroke-width="8" fill="none"/>
  <path fill="#125264" d="M10 -68Q-21 -69 -24 -41Q-12 -52 10 -62Q36 -61 44 -42Q45 -69 12 -69Q33 -86 47 -77Q32 -98 8 -72Q-9 -101 -30 -81Q-3 -86 10 -68"/>`;
const crystals: [number, number][] = [[-49, 0.65], [-24, 0.97], [5, 1.08], [35, 0.8], [59, 0.54]];
const sparkles: [number, number][] = [[75, 47], [190, 81], [208, 29], [90, 93], [250, 66], [40, 80]];
const scenes = [
  `<rect width="280" height="150" fill="url(#cave)"/><circle cx="140" cy="88" r="62" fill="#29faff" opacity=".18"/>
  <path d="M0 0H280V139L241 102L227 51L194 26L160 18L128 44L119 24L61 59L22 133H0Z" fill="#312675"/>
  <path d="M0 0H280V55L240 34L222 72L199 24L101 12L71 32L40 86L0 99Z" fill="#18184d"/>
  ${crystals.map(([angle, s]) => `<g transform="translate(140 132) rotate(${angle}) scale(${s})">${crystal}</g>`)
    .join('')}
  <path fill="#113169" d="M0 79L48 101L73 91L111 124L143 111L177 122L235 87L280 99V150H0Z"/>
  <g transform="translate(50 133) rotate(16) scale(.55)">${crystal}</g><g transform="translate(225 133) rotate(-18) scale(.53)">${crystal}</g>`,
  `<rect width="280" height="150" fill="url(#sky)"/><circle cx="163" cy="32" r="24" fill="#fffbc4"/>
  <path fill="#379da4" d="M0 27L55 52L97 12L129 55L206 30L280 17V150H0Z"/>
  <path fill="#13615e" d="M0 30L56 52L92 37L189 38L235 50L280 24V150H0Z"/>
  <path fill="#70dd4c" d="M0 28L56 46L95 31L187 34L227 43L280 20V36L227 55L180 45H103L57 62L0 44Z"/>
  <path fill="url(#water)" stroke="#cefff9" stroke-width="4" d="M105 37H179L188 91L207 127H76L100 81Z"/>
  <path fill="#e1fffc" d="M115 39L103 109L126 39ZM145 39L141 78L154 39ZM177 46L168 50L181 109Z"/>
  ${[80, 100, 124, 145, 167, 197].map((x) => `<circle cx="${x}" cy="${126 + (x % 13)}" r="22" fill="#eaffff"/>`).join('')}
  <g transform="translate(26 120) scale(1.2)">${palm}</g><g transform="translate(230 128) scale(-1 1)">${palm}</g>
  <path fill="#13385a" d="M0 84L83 114L96 150H0ZM280 73L213 114L191 150H280Z"/>`,
  `<rect width="280" height="150" fill="url(#night)"/>
  <path fill="#ffa5ee" d="M235 1L153 47L143 43Z"/><g transform="translate(121 19) scale(.46)" fill="url(#honey)">${star}</g>
  <path fill="#582584" d="M0 36L47 67L77 54L121 98L229 52L280 80V150H0Z"/>
  <path fill="#292055" d="M0 125L86 96L115 65H173L209 100L280 112V150H0Z"/>
  <path fill="url(#red)" d="M58 144L121 65H170L210 133L159 83L181 124L140 79L97 144L113 103Z"/>
  <ellipse cx="143" cy="67" rx="32" ry="6" fill="#fffb9a"/>
  <path fill="#171740" d="M0 79L80 108L108 145H0ZM280 95L211 117L189 150H280Z"/>`,
];

export const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${gradient('lime', '#eaff81', '#7ded3f', '#13bf73')}
  ${gradient('honey', '#fffdae', '#ffda27', '#ff961a')}
  ${gradient('pearl', '#fff', '#fff5ff', '#b397ff')}
  ${gradient('red', '#ff9399', '#ff316b', '#aa24a8')}
  ${gradient('ice', '#f7ffff', '#08eaff', '#5734f8')}
  ${gradient('sky', '#23cafa', '#fff8a4', '#00d1bc')}
  ${gradient('water', '#f4ffff', '#14e6f4', '#069bd9')}
  ${gradient('cave', '#5536ad', '#168bdb', '#31fff4')}
  ${gradient('night', '#291571', '#a233cd', '#ff8045')}
  ${Object.entries(icons)
    .map(([id, path]) => `<symbol id="i-${id}" viewBox="0 0 100 100">${path}</symbol>`)
    .join('')}
  ${scenes
    .map(
      (
        scene,
        i,
      ) => `<symbol id="i-world${i}" viewBox="0 0 280 150" preserveAspectRatio="xMidYMid slice">${scene}
  ${sparkles.map(([x, y], j) => `<g transform="translate(${x} ${y}) scale(${j % 2 ? 0.8 : 0.43})">${sparkle}</g>`)
    .join('')}</symbol>`,
    )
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
