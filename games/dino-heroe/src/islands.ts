import { gradient, svg } from './art';
import { cloud, flower, foliage, palm } from './scenery';
import { worlds } from './adventure';

const fir = `<path fill="#2981b4" stroke="#3560a0" stroke-width="5" d="M0-159L-42-78H-29L-63-4Q0 24 63-4L32-78H44Z"/>
  <path fill="#eaffff" d="M0-162Q-11-162-48-76Q-37-68-17-72L-59-19Q-54-5-23-18Q1 2 22-18Q43-8 59-19L22-75Q35-66 49-76Q10-165 0-162"/>
  <path fill="#a2e3ff" d="M-23-79L0-127L20-79L0-86ZM-24-28L0-64L26-33L2-41Z"/>`;
const cactus = `<g fill="#8ad76a" stroke="#31785d" stroke-width="5">
 <path d="M-20 1V-36Q-66-36-63-82Q-50-100-42-83Q-42-58-20-61V-115Q2-145 20-113V-78Q47-75 40-105Q59-123 68-103Q72-51 20-50V0"/>
 <path fill="none" stroke="#cff563" d="M-9-11V-110M-53-77V-68M53-99V-85"/></g>${flower(0, -129, '#ff5770')}`;
const mushroom = `<g stroke="#165465" stroke-width="5">
 <path d="M-20-79Q-6-38-31-10Q-9 12 27-6Q8-50 24-74Z" fill="#fff3c1"/>
 <path d="M-65-57Q-34-158 27-119Q93-59 56-49Q-10-72-60-45Z" fill="#fa6372"/>
 </g><path fill="#ffb28e" d="M-50-70Q-31-122 9-119Q-22-99-22-73Z"/>
 <g fill="#fffabe"><ellipse cx="-23" cy="-95" rx="14" ry="10"/><circle cx="23" cy="-81" r="13"/><circle cx="-44" cy="-68" r="7"/></g>`;
const tower = `<path d="M-48-4L-38-128H38L48-4Z" fill="#ffdfa3" stroke="#613578" stroke-width="5"/>
 <path d="M-39-114L-44-11H-17L-19-113Z" fill="#fff7d1"/>
 <path d="M25-109L28-5H46L36-113Z" fill="#ee9788"/>
 <path d="M-14-55V-80Q-2-111 14-80V-55Z" fill="#502983" stroke="#cd779c" stroke-width="5"/>
 <path d="M0-212V-256L49-237L0-230" fill="#ffcc22" stroke="#9e4251" stroke-width="5"/>
 <path d="M-56-116L-3-222Q3-228 9-216L57-116Z" fill="#ed4482" stroke="#602472" stroke-width="6"/>
 <path d="M-39-126L-1-205L-11-126" fill="#ff9a9b"/><circle cy="-217" r="9" fill="#ffd53b"/>`;
const boneArch = `<g stroke="#ad6042" stroke-width="5" fill="#ffefc7">
 <path d="M-93 0Q-130-168 14-143Q-87-113-53-3ZM90-4Q124-113 38-105Q76-72 49-5Z"/>
 <path d="M-95-102Q-107-139-69-142Q-29-125-61-96Q-82-80-95-102"/>
 </g><path d="M-85-117L-76-126M-88-72L-87-28M87-48L69-86" stroke="#fff9e6" stroke-width="9"/>`;
const fern = foliage(0, 0, .91, '#b3ed43', '#30bb55') + flower(8, -38, '#ff795b');
const palmTree = palm(14, -133, .84) + foliage(0, 12, .54, '#ade441', '#22a14e');
const amethyst = `<path d="M-24-3L-36-83L-5-123L31-81L21-2Z" fill="#a857d7" stroke="#6037a3" stroke-width="6"/>
 <path d="M-32-82L-5-118L-17-78L0-6Z" fill="#f3bdff"/><path d="M-16-79L-4-118L25-81Z" fill="white"/>`;
const props = [[fern, palmTree], [mushroom, foliage(0, 0, 1.58, '#6ada51', '#0b856f') + mushroom],
[cactus, boneArch], [fir, `<g transform="scale(.9)">${fir}</g><g transform="translate(-60 4)scale(.62)">${fir}</g>`],
[amethyst, tower]];
const put = (x: number, y: number, scale: number, source: string) => `<g transform="translate(${x} ${y})scale(${scale})">${source}</g>`;

const arch = (x: number, y: number, w: number, h: number, color: string) => `<path d="M${x - w} ${y}q${w} ${-h * 2} ${2 * w} 0" fill="${color}"/>`;
function panorama(i: number) {
  switch (i) {
    case 0: return `${arch(270, 328, 195, 182, '#48bd9d')}${arch(640, 322, 229, 191, '#1ea999')}
      <path d="M255 310Q354 199 391 101Q435 78 477 103Q510 219 582 314" fill="#289e8b"/>
      <path d="M344 205L391 101Q436 80 477 103L518 215L458 143L434 175L413 133Z" fill="#bbf55e"/>
      <path d="M391 110Q408 92 436 98" fill="none" stroke="#edffb1" stroke-width="8"/>
      ${put(280, 300, .87, palmTree)}${put(595, 284, .65, palmTree)}`;
    case 1: return `<path d="M110 304V163L773 157V314" fill="#136264"/>
      <path d="M359 169H516L552 342H329Z" fill="#35deed"/>
      <path d="M377 198L366 310M402 204L387 276M479 218L485 300M503 192L528 318" stroke="#bcffff" stroke-width="13"/>
      ${Array.from({ length: 8 }, (_, j) => `<circle cx="${130 + j * 92}" cy="${138 - Math.sin(j * .9) * 30}" r="75" fill="${j % 2 ? '#128564' : '#24a667'}" stroke="#7ee470" stroke-width="7"/>`).join('')}
      ${put(275, 296, 1.44, mushroom)}${put(630, 302, .96, mushroom)}`;
    case 2: return `<path d="M144 319L243 125L363 113L473 334M385 324L523 67L611 75L733 323" fill="#d36555"/>
      <path d="M173 277L243 125L337 116L284 306M459 236L523 67L576 70L560 275" fill="#f88857"/>
      <path d="M213 180L380 168M504 114L624 120" stroke="#ffb265" stroke-width="22"/>
      ${put(405, 314, 1.48, boneArch)}${put(652, 307, .97, cactus)}`;
    case 3: return `<path d="M80 329L285 80L407 302L559 33L806 328" fill="#6776d8"/>
      <path d="M174 215L285 80L344 188L291 161L264 214L245 174Z M453 222L559 33L707 210L591 137L565 184L537 126Z" fill="#f7fcff"/>
      <path d="M214 302L425 82L582 317Z" fill="#4191d8"/>
      <path d="M310 202L425 82L488 178L419 144L392 205L373 166" fill="#caefff"/>
      ${put(264, 290, .84, fir)}${put(650, 302, 1.1, fir)}`;
    default: return `${put(430, 277, 1.06, tower)}
      <path d="M290 301V184H591V306" fill="#ffc187" stroke="#783482" stroke-width="6"/>
      <path d="M392 303V247Q432 170 470 247V303" fill="#522b88" stroke="#fff8b6" stroke-width="9"/>
      ${put(295, 302, .87, tower)}${put(582, 302, .81, tower)}`;
  }
}

// The same five miniature sets appear on the world buttons and as landmarks.
export function island(i: number) {
  const { land, path, shade, water } = worlds[i];
  return svg(880, 530, `
   ${gradient('turf', land[0], land[1])}
   <ellipse cx="437" cy="391" rx="424" ry="128" fill="#0c589d" opacity=".29"/>
   <ellipse cx="437" cy="369" rx="415" ry="125" fill="${shade}" stroke="#cfffff" stroke-width="9"/>
   <ellipse cx="437" cy="341" rx="410" ry="121" fill="url(#turf)" stroke="${shade}" stroke-width="6"/>
   ${panorama(i)}
   <path d="M88 319Q137 276 243 294Q339 321 426 299Q566 271 791 327L745 401L177 409Z" fill="url(#turf)"/>
   <path d="M194 351C265 422 423 440 443 362S625 249 688 336" stroke="${shade}" opacity=".28" stroke-width="64" fill="none"/>
   <path d="M194 346C265 417 423 435 443 357S625 244 688 331" stroke="${path}" stroke-width="56" fill="none"/>
   <path d="M194 346C265 417 423 435 443 357S625 244 688 331" stroke="white" stroke-width="9" stroke-dasharray="4 20" fill="none"/>
   <ellipse cx="570" cy="406" rx="78" ry="22" fill="${water}"/>
   <path d="M526 401L557 403M572 415H598" stroke="#fff" stroke-width="6"/>
   ${put(117, 345, .82, props[i][1])}${put(757, 384, .79, props[i][0])}
   ${put(300, 442, .42, props[i][0])}${put(680, 419, .34, props[i][1])}
   ${Array.from({ length: 19 }, (_, j) => put(134 + ((j * 193) % 613), 312 + (j * 83 % 93), .23, flower(0, 0, j % 2 ? 'white' : '#ff8294'))).join('')}`);
}

export function vista(i: number) {
  const { sky } = worlds[i];
  return svg(1400, 850, `
  ${gradient('air', sky[0], sky[1])}${gradient('sea', '#42eadd', '#138bea')}
  <rect width="1400" height="850" fill="url(#air)"/>
  <circle cx="980" cy="191" r="97" fill="white" opacity=".2"/><circle cx="980" cy="191" r="76" fill="#fff8b0"/>
  ${put(-110, 110, 1.71, cloud)}${put(859, 214, 1.39, cloud)}
  <g fill="white">${Array.from({ length: 43 }, (_, j) => `<circle cx="${j * 373 % 1400}" cy="${j * 137 % 512}" r="${j % 4 + 1}" opacity=".58"/>`).join('')}</g>
  <g fill="${worlds[i].shade}" opacity=".44">${Array.from({ length: 12 }, (_, j) => arch(106 * j + 72, 563, 156, 132 + 117 * Math.cos(j * 2.7), worlds[i].shade)).join('')}</g>
  <rect y="552" width="1400" height="300" fill="url(#sea)"/>
  ${Array.from({ length: 51 }, (_, j) => `<path d="M${j * 431 % 1400} ${559 + j * 227 % 288}q22 5 51 0" stroke="white" stroke-width="5" opacity=".47" fill="none"/>`).join('')}`);
}
export const terrain: Record<string, string> = {};
worlds.forEach((_, i) => props[i].forEach((body, j) => {
  terrain['prop' + i + j] = svg(260, 300, put(130, 271, 1, body));
}));
terrain.bloom = svg(140, 126, put(70, 113, .69, fern) + flower(70, 42, '#ff6e98'));
terrain.mushroom = svg(150, 150, put(75, 139, 1, mushroom));
terrain.cloud = svg(250, 80, cloud);
