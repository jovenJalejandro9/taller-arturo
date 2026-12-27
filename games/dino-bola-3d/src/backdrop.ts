// Cut paper scenery behind the book. Each depth has its own edge and cast shadow.
const repeat = (n: number, draw: (i: number) => string) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const leaf = (x: number, y: number, angle: number, size: number, color: string) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
    <path d="M0 0Q-42 -38 -28 -105L-16 -96L-27 -118Q-17 -151 0 -171Q23 -142 27 -89L12 -78L28 -83Q31 -28 0 0" fill="${color}"/>
    <path d="M0 0L0 -171Q23 -142 27 -89L12 -78L28 -83Q31 -28 0 0" fill="#001f29" opacity=".23"/>
    <path d="M0 0L-1 -151" stroke="#fff5a9" opacity=".44" stroke-width="2"/>
  </g>`;

function fern(x: number, y: number, angle: number, scale: number, color: string) {
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" fill="${color}">
    <path d="M0 0Q-46 -128 0 -224Q-34 -126 0 0"/>
    ${repeat(10, i => `<g transform="translate(${-19 * Math.sin(i * 0.28 + 0.36)} ${-34 - i * 18}) scale(${1.04 - i * 0.059})">
      <path d="M0 0Q-44 1 -58 -36Q-25 -37 0 -5Q18 -41 48 -46Q42 -18 0 0"/>
      <path d="M0 0L-58 -36Q-44 1 0 0L48 -46Q42 -18 0 0" fill="#00231f" opacity=".15"/></g>`)}
  </g>`;
}

function garland() {
  const pos = (i: number) => [i * 34, 30 + 104 * Math.sin(i * Math.PI / 14) - 6 * i];
  return `<path fill="none" stroke="#3d281b" stroke-width="3" d="M${repeat(15, i => pos(i).join(' ') + ' ')}"/>
    ${repeat(14, i => `<g transform="translate(${pos(i).join(' ')})">
      <circle r="39" fill="url(#light)"/><path stroke="#76542f" stroke-width="4" d="M0 0v5"/>
      <ellipse cy="7" rx="3.6" ry="5.6" fill="#ffffcd"/></g>`)}`;
}

function fringe() {
  const palette = ['#245c48', '#759d53', '#388663', '#96b961', '#327257'];
  return `<g class="layer">
    <path fill="#183c38" d="M0 0H523L360 60L242 58L114 195L0 336Z"/>
    <path fill="#7c4f30" d="M0 390L37 209L114 121L181 47L365 0H180L43 54L0 117"/>
    ${repeat(13, i => leaf(20 + i * 30, -12, 132 + i % 4 * 19, 0.46 + 0.22 * (i % 3), palette[i % 5]))}
    ${fern(120, 27, 159, 1.07, '#96ba61')}
    ${fern(222, -32, 206, 0.77, '#50894d')}
    ${garland()}
    ${repeat(9, i => leaf(-28, 301 + i * 53, 24 + i % 4 * 19, 0.74 + (i % 3) * 0.25, palette[i % 5]))}
    ${fern(10, 663, 28, 1.25, '#8eaf60')}
    ${fern(64, 833, 53, 1.27, '#689e64')}
    ${repeat(14, i => leaf(i * 31, 851, -39 + i % 5 * 21, 0.69 + 0.13 * (i % 4), palette[(i + 2) % 5]))}
  </g>`;
}

export function landscape() {
  return `<div id="land" aria-hidden="true">
  <svg viewBox="0 0 1440 800" preserveAspectRatio="none">
    <defs>
      <radialGradient id="sky"><stop stop-color="#a7cf9f"/><stop offset=".58" stop-color="#397e72"/><stop offset="1" stop-color="#123e42"/></radialGradient>
      <radialGradient id="light"><stop stop-color="#fff5aa"/><stop offset=".18" stop-color="#ffbf43" stop-opacity=".62"/><stop offset="1" stop-color="#ffa329" stop-opacity="0"/></radialGradient>
      <linearGradient id="gold" x2=".8" y2="1"><stop stop-color="#fffbab"/><stop offset=".39" stop-color="#f8b82f"/><stop offset=".53" stop-color="#ffef80"/><stop offset="1" stop-color="#e98717"/></linearGradient>
    </defs>
    <path fill="url(#sky)" d="M0 0H1440V800H0Z"/>
    ${repeat(68, i => `<g transform="translate(${i * 439 % 1411} ${i * 97 % 515}) scale(${0.27 + i % 6 * 0.12})">
      <path fill="#fff3ac" opacity=".8" d="M0 -13Q1 -2 9 0Q1 2 0 13Q-1 2 -9 0Q-1 -2 0 -13"/></g>`)}
    <g class="layer"><path fill="#659775" d="M0 289L220 170L396 329L502 210L682 384L922 220L991 299L1215 158L1440 300V800H0Z"/>
      <path fill="#b8cb85" d="M220 170L396 329L191 322ZM1215 158L1440 300L1194 350Z"/>
      <path fill="#cfe2b7" d="M140 213L220 170L274 219L222 206L203 225L191 204ZM1143 203L1215 158L1298 210L1229 195L1207 210L1187 191Z"/></g>
    <g class="layer"><path fill="#246055" d="M0 355Q220 161 398 316T788 331T1240 278L1440 390V800H0Z"/>
      ${repeat(31, i => `<circle cx="${i * 50}" cy="${383 + Math.sin(0.39 * i) * 51}" r="${45 + i % 4 * 12}" fill="${['#427d51','#73a057','#437e5a'][i % 3]}"/>`)}
    </g>
    <path fill="#164640" d="M0 465Q185 390 450 493T978 471T1440 446V800H0Z"/>
    ${fringe()}<g transform="translate(1440) scale(-1 1)">${fringe()}</g>
  </svg><div class="fan"></div></div>`;
}

export function title() {
  const letters = (words: string, start: number, color: string) => [...words].map((letter, i) => {
    const x = start + (words === 'DINO' ? [10, 78, 151, 246][i] : i * 85), tilt = (x - 360) * 0.039;
    return `<text x="${x}" y="132" transform="translate(0 ${tilt * tilt * 0.14}) rotate(${tilt} ${x} 132)"
      fill="${color}" text-anchor="middle">${letter}</text>`;
  }).join('');
  return `<svg class="logo" role="img" aria-label="Dino Bola Tragona 3D" viewBox="0 0 720 240">
    <defs><g id="letters" stroke-linejoin="round">${letters('DINO', 57, '#fff3bc')}${letters('BOLA', 414, 'url(#gold)')}</g></defs>
    <g font-size="118" font-weight="1000">
      <use href="#letters" y="12" stroke="#37251b" stroke-width="17"/>
      <use href="#letters" y="7" stroke="#ad5928" stroke-width="14"/>
      <use href="#letters" stroke="#663219" stroke-width="11"/>
      <use href="#letters" stroke="#fff1b1" stroke-width="3"/>
    </g>
    <g transform="translate(360 183)"><path fill="#9d3524" d="M-166 -7L-300 -9L-270 23L-298 56L-159 43H159L298 56L270 23L300 -9L166 -7"/>
    <path fill="#632b1d" d="M-228 26L-159 43V7H159V43L228 26"/>
    <path fill="#da5235" stroke="#903b24" stroke-width="3" d="M-228 -36Q0 -62 228 -36V27Q0 6 -228 27Z"/>
    <path stroke="#ffca78" stroke-width="2" fill="none" stroke-dasharray="7 5" d="M-220 -29Q0 -54 220 -29M-220 19Q0 -1 220 19"/>
    <text y="-1" font-size="44" font-weight="900" text-anchor="middle" fill="#fff4d0" letter-spacing="3">TRAGONA 3D</text>
    ${[-1,1].map(s => `<path fill="url(#gold)" transform="translate(${s*190} -10)" d="M0 -16L5 -6L16 -4L8 4L10 15L0 10L-10 15L-8 4L-16 -4L-5 -6Z"/>`).join('')}</g>
  </svg>`;
}
