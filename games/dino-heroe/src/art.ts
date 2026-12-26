// All drawings are local vector shapes. The same Rex is used on the cover and in Phaser.
export const svg = (width: number, height: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

export const uri = (source: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
export const gradient = (id: string, a: string, b: string) =>
  `<linearGradient id="${id}" x2="0" y2="100%"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

export const star = `<path d="M50 5 Q55 5 66 32 L94 36 Q101 39 94 46 L74 65 L79 91 Q79 99 71 95 L50 83 L26 95 Q19 98 20 89 L25 64 L5 45 Q-1 37 8 36 L35 32 Q46 5 50 5Z" fill="#ffda23" stroke="#ad5312" stroke-width="5"/><path d="M14 42 L39 39 L50 14 L54 34 L41 48Z" fill="#fff788"/>`;
const eye = `<ellipse rx="23" ry="33" fill="white" stroke="#12333b" stroke-width="5"/>
 <ellipse cx="6" cy="3" rx="17" ry="26" fill="#133044"/><ellipse cx="8" cy="18" rx="10" ry="7" fill="#247a83"/>
 <circle cy="-10" r="8" fill="white"/><circle cx="14" cy="6" r="4" fill="white"/>`;

function dinosaur(kind: 'rex' | 'spino' | 'compy') {
  const boss = kind === 'spino';
  const compy = kind === 'compy';
  const edge = boss ? '#3d2068' : compy ? '#7b2c26' : '#093f3a';
  const shadow = boss ? '#9052d7' : compy ? '#ef6228' : '#0dab63';
  const light = boss ? '#eeaaff' : compy ? '#ffe55a' : '#b5ff45';
  return svg(440, 360, `
  ${gradient('skin', light, boss ? '#bd65f2' : compy ? '#ff9033' : '#3fdf59')}
  ${gradient('cape', '#ff5943', '#ed123c')}
  <g stroke="${edge}" stroke-width="7" fill="url(#skin)">
  ${compy ? '' : boss ? `<path fill="#ff8350" d="M61 262 Q48 89 111 51 Q149 29 199 98 L231 239Z"/>
  <path d="M90 208L85 97 M128 193L135 75 M159 201L175 97" stroke="#ffed6b" stroke-width="14"/>` :
  `<path fill="url(#cape)" stroke="#791738" d="M232 208C146 211 137 76 17 111C75 129 28 179 9 192C89 157 102 278 215 234Z"/>
  <path fill="#ac1041" stroke="none" d="M55 139Q117 157 141 219Q85 159 32 183Q65 157 55 139"/>
  <path fill="#ff9170" stroke="none" d="M44 114Q114 105 145 171Q83 113 52 126Z"/>`}
  <path fill="#ffbc27" d="M127 263Q120 235 135 229L157 239Q151 209 165 205L192 215L224 260Z"/>
  <path fill="${shadow}" d="M229 268Q308 263 290 304Q304 304 307 319Q309 332 292 332H251Q231 331 229 268Z"/>
  <path d="M203 176C152 215 168 301 64 244Q55 239 60 256Q104 334 195 300C271 341 297 271 276 201Z"/>
  <path d="M260 205Q198 211 208 285Q224 318 264 299Q300 278 271 204" fill="#fff19c" stroke="none"/>
  <path d="M190 270Q151 248 145 296Q142 306 132 317Q124 335 145 339L173 342Q182 342 185 322L207 301"/>
  <path d="M134 315L148 334 M150 320L162 337" stroke="#fff9cd" stroke-width="8"/>
  <path d="M270 231Q301 244 313 222Q334 210 342 231L348 247Q352 265 328 266Q284 281 263 256"/>
  <path d="M328 254L338 263 M318 257L324 266" stroke-width="4"/>
  <path fill="#ffb628" d="M177 158Q130 109 180 109Q130 51 203 66Q190 15 247 37Q246 1 292 30L285 125Z"/>
  <path fill="#ffed64" stroke="none" d="M170 73Q175 65 197 77L175 90Z M212 43Q215 30 242 45L218 55Z"/>
  <path d="M195 187C126 82 227 3 315 33Q377 45 379 103C431 103 449 160 409 191Q362 237 257 213Z"/>
  <path d="M182 133Q194 39 303 38Q194 28 182 133" fill="#efff9d" stroke="#efff9d" stroke-width="4"/>
  <g fill="${shadow}" stroke="none">
   <ellipse cx="205" cy="105" rx="9" ry="13"/><circle cx="193" cy="130" r="6"/><circle cx="218" cy="86" r="6"/>
   <circle cx="180" cy="242" r="8"/><circle cx="159" cy="258" r="5"/>
  </g>
  <g stroke="none">
   <g transform="translate(347 98) scale(.8 .9)">${eye}</g>
   <g transform="translate(261 107) rotate(7) scale(1.13)">${eye}</g>
  </g>
  <path d="M231 63Q245 51 260 55 M321 54L333 58" fill="none" stroke-width="6"/>
  <path d="M304 129Q331 99 382 103Q427 104 428 147" fill="url(#skin)"/>
  <path d="M319 129Q342 110 384 113" stroke="#dfff82" stroke-width="7" fill="none"/>
  <ellipse cx="370" cy="138" rx="6" ry="8" stroke="none" fill="${edge}"/><ellipse cx="404" cy="133" rx="5" ry="7" stroke="none" fill="${edge}"/>
  <path d="M221 171Q284 153 319 164Q375 183 422 165Q399 224 288 218Q226 216 221 171Z" fill="#fff2aa" stroke="none"/>
  <path d="M261 155Q322 183 392 166Q320 257 261 155Z" fill="#641737" stroke-width="6"/>
  <path d="M296 190Q311 177 353 193Q324 213 296 190" fill="#ff6379" stroke="none"/>
  <path d="M270 160L284 181L294 166 M354 171L362 184L378 170" fill="white" stroke-width="3"/>
  <path d="M250 159Q254 151 263 151" fill="none" stroke-width="5"/>
  <ellipse cx="226" cy="151" rx="15" ry="8" fill="#ff9978" stroke="none"/>
  ${boss || compy ? '' : `<path d="M185 185Q216 209 278 215L270 237Q218 239 174 211Z" fill="url(#cape)" stroke="#761936"/>
   <g transform="translate(207 194) scale(.55)">${star}</g>`}
  <path d="M197 226Q177 222 168 237Q143 223 134 241Q121 265 148 270Q184 277 199 249"/>
  <path d="M138 256L145 246 M151 260L157 250" stroke-width="4"/>
  </g>`);
}

function critter(kind: 'slime' | 'bubble' | 'roller') {
  const slime = kind === 'slime', blue = kind === 'roller';
  const edge = slime ? '#15512b' : blue ? '#1b3484' : '#772457';
  return svg(106, 106, `
    ${gradient('c', slime ? '#e5ff51' : blue ? '#63edff' : '#ffc7ef', slime ? '#59dc2b' : blue ? '#5687ff' : '#ff57ab')}
    <g stroke="${edge}" stroke-width="5" fill="url(#c)">
    ${slime ? `<path d="M51 31Q25 37 24 11Q46 6 51 31Q59 7 80 13Q76 35 51 31Z" fill="#57d749"/>
    <path d="M9 73C22 5 84 9 97 73Q103 96 76 94L30 95Q3 96 9 73Z"/>` :
    `${blue ? '<path fill="#ffb529" d="M9 52L4 33L23 30L23 11L43 15L56 2L66 18L91 12L90 38L101 54L87 70H13Z"/>' : ''}
    <circle cx="53" cy="56" r="42"/>`}
    <path d="M24 50Q28 39 40 37" stroke="#fff" stroke-width="6" fill="none"/>
    <path d="M43 69Q53 86 65 69" fill="#ff8066" stroke-width="4"/>
    </g>
    ${[36,71].map(x => `<ellipse cx="${x}" cy="60" rx="6" ry="9" fill="#22263e"/><circle cx="${x-1}" cy="56" r="2" fill="white"/>`).join('')}
    <path d="M24 71L30 71 M77 71L83 71" stroke="#ff8b79" stroke-width="6"/>`);
}

export const drawings = {
  rex: dinosaur('rex'), spino: dinosaur('spino'), compy: dinosaur('compy'),
  slime: critter('slime'), roller: critter('roller'), bubble: critter('bubble'),
  apple: svg(100, 100, `<path d="M51 34Q47 11 76 10Q75 29 51 34L40 13" fill="#9bef42" stroke="#244626" stroke-width="7"/>
    <path d="M49 35C-4 8 5 102 49 88C90 105 108 11 49 35Z" fill="#ff3151" stroke="#871439" stroke-width="7"/>
    <path d="M23 56Q24 43 34 44" stroke="white" fill="none" stroke-width="7"/>`),
  eggs: svg(100, 100, `${gradient('egg', '#fff', '#ffefaf')}
    <path d="M50 5C22 5 -11 91 50 95C111 91 78 5 50 5Z" fill="url(#egg)" stroke="#60318b" stroke-width="6"/>
    <g fill="#b456f5"><circle cx="39" cy="36" r="10"/><circle cx="61" cy="63" r="14"/><circle cx="32" cy="71" r="6"/></g>`),
  bolt: svg(100, 100, `<path d="M47 6H84L58 40H84L23 96L40 55H16Z" fill="#ffcf19" stroke="#144081" stroke-width="6"/>
    <path d="M51 12H72L48 42H32Z" fill="#fff895"/>`),
  meteor: svg(100, 100, `<path d="M12 57L52 17L49 31L93 6L76 49L90 43L54 89Z" fill="#ff5252" stroke="#8f2053" stroke-width="5"/>
    <path d="M18 64L77 24L52 82Z" fill="#ffdf24"/><circle cx="36" cy="65" r="28" fill="#ff9022" stroke="#fff69f" stroke-width="6"/>
    <g transform="translate(16 44)scale(.4)">${star}</g>`),
  star: svg(100, 100, star),
  heart: svg(100, 100, `<path d="M50 90C-37 33 21 -10 50 24C79 -10 137 33 50 90Z" fill="#ff3654" stroke="#80143a" stroke-width="7"/>
    <path d="M18 38Q19 27 30 26" stroke="#ffdbcf" fill="none" stroke-width="8"/>`),
  ...Object.fromEntries(['#35deff', '#ffd816', '#ff62ce'].map((color, i) => ['gem' + i,
    svg(80, 80, `<path d="M40 3L69 31L40 77L11 31Z" fill="${color}" stroke="#44317d" stroke-width="6"/>
    <path d="M40 9L62 30H18Z" fill="white" opacity=".8"/><path d="M40 69L18 31H32Z" fill="white" opacity=".6"/>`)])),
};
