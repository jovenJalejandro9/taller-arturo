import { drawings, gradient, star, svg, uri } from './art';
import { characters, crown } from './characters';
import { island, terrain } from './islands';

const icon = (body: string, color = '#ffcb27') => svg(100, 100, `<g stroke="#613b2b" stroke-width="3.6" fill="${color}">${body}</g>`);
const white = (d: string) => svg(64, 64, `<path d="${d}" stroke="white" fill="none" stroke-width="8"/>`);
const flame = '<path d="M22 84Q6 58 34 31L32 52Q53 41 49 6Q99 49 78 81Q49 106 22 84" fill="#ff712e"/><path d="M35 81Q29 68 51 49Q57 69 67 71Q61 99 35 81" stroke="none" fill="#fff55b"/>';
const logs = '<path d="M18 88L78 62M21 62L81 88" stroke-width="19"/><path d="M18 88L78 62M21 62L81 88" stroke="#dc7c36" stroke-width="10"/>';
const gate = '<path d="M14 88V12L43 25L14 38M86 88V12L56 25L86 38" fill="#ff476c"/>';
const portal = '<path d="M10 91V49A40 40 0 0 1 90 49V91Z" fill="#ffc739"/><path d="M25 90V49A25 25 0 0 1 75 49V90Z" fill="#17677a"/><path d="M15 42L25 44M75 44L85 42M50 14V21" stroke="#fffacb"/>';
const chest = '<path d="M8 46V34Q8 16 24 16H76Q92 16 92 34V46L88 50V84H12V50Z" fill="#b85d32"/><path d="M9 35Q8 16 24 16H76Q92 16 91 35" fill="#ffc633" stroke="none"/><path d="M12 64H88V71H12ZM8 45H92V57H8ZM17 18H27V45H17ZM72 18H82V45H72Z"/><rect x="37" y="40" width="26" height="28" rx="6"/><path d="M50 51V56"/>';
const hand = '<path d="M42 88L16 54Q13 42 27 46L34 53L32 15Q37 2 47 15L49 39Q54 30 63 39Q69 33 76 43Q87 39 88 53L83 79L76 93Z" fill="#ffffec"/><path d="M47 85L75 88" stroke="#ffbf3e" stroke-width="9"/>';
export const icons: Record<string, string> = {
  ...drawings, ...characters, ...terrain,
  ...Object.fromEntries([0, 1, 2, 3, 4].map(i => ['island' + i, island(i)])),
  dash: svg(100, 100, '<path d="M22 19L50 50L22 81M55 19L83 50L55 81" stroke="#fff9cd" stroke-width="15" fill="none"/>'),
  boomerang: icon('<path d="M7 67L40 14Q50 2 60 14L93 67Q94 92 77 84L50 50L23 84Q6 92 7 67Z" fill="#fd9c41"/><path d="M27 37L43 50M74 37L58 50" stroke="#bd4228" stroke-width="9"/><path d="M16 57L31 66M84 57L69 66" stroke="#59e9e9" stroke-width="8"/>'),
  play: svg(64, 64, '<path d="M15 10Q15 4 22 8L56 28Q61 32 56 36L22 56Q15 60 15 54Z" fill="white"/>'),
  next: white('M22 12L43 32L22 52'), back: white('M42 12L21 32L42 52'), pause: white('M21 14V50M43 14V50'),
  home: white('M7 30L32 9L57 30M14 28V54H25V39H39V54H50V28'),
  sound: white('M8 25H16L28 14V50L16 39H8ZM41 24Q49 32 41 40M50 15Q67 32 50 49'),
  mute: white('M8 25H16L28 14V50L16 39H8ZM42 23L57 41M57 23L42 41'),
  tick: white('M11 33L26 48L55 16'), again: white('M14 32A19 19 0 1 1 29 51M9 16L13 34L29 27'),
  hand: icon(hand), chest: icon(chest), crown: svg(100, 100, crown), bonus: icon(chest),
  balloon: svg(116, 150, `${gradient('balloon', '#ff93ba', '#e12275')}
    <path d="M58 93Q40 108 60 124T53 147" fill="none" stroke="#542661" stroke-width="4"/>
    <path d="M47 108L58 89L70 108Z" fill="#ff4974" stroke="#542661" stroke-width="4"/>
    <path d="M58 99C2 91 -12 7 58 4C128 7 114 91 58 99Z" fill="url(#balloon)" stroke="#542661" stroke-width="6"/>
    <path d="M22 40Q26 20 47 16" stroke="white" fill="none" stroke-width="9"/>
    <g transform="translate(34 29)scale(.5)">${star}</g>`),
  album: icon('<path d="M10 19L70 8L91 17V86L28 94L10 81Z" fill="#88503a"/><path d="M27 29L91 17V86L27 94Z" fill="#d45b45"/><path d="M55 38L62 49L76 49L66 59L69 74L55 67L43 75L45 60L35 53L49 49Z"/>'),
  locked: icon('<path d="M28 52V33A22 22 0 1 1 72 33V52" fill="none" stroke-width="10"/><rect x="13" y="40" rx="12" width="74" height="52" fill="#fff2b0"/><circle cx="50" cy="61" r="6"/><path d="M50 61V75" stroke-width="8"/>'),
  map: icon('<path d="M6 22L36 8L63 21L94 10L92 81L62 92L36 80L9 92Z" fill="#91eb56"/><path d="M35 12V77M63 24V88" stroke="#318d72"/><path d="M19 62Q27 39 47 60T83 44" fill="none" stroke="#fff572" stroke-width="10"/><circle cx="79" cy="41" r="13" fill="#ff4c53"/>'),
  nest: icon('<path d="M18 64Q14 20 34 20Q50 20 53 51Q60 8 73 25Q86 39 82 66" fill="#fff3cd"/><path d="M9 49Q47 67 92 49Q78 110 25 82Z" fill="#cd6b2a"/><path d="M14 57L67 79M81 57L32 79" fill="none" stroke="#ffa432" stroke-width="9"/>'),
  fruit: drawings.apple, berry: drawings.apple,
  dew: icon('<path d="M50 6Q-22 89 50 94Q121 91 50 6Z" fill="#41e8ff"/><path d="M29 65L36 48" stroke="white" stroke-width="9"/>'),
  flower: terrain.bloom, bud: icon('<path d="M50 94Q50 56 40 38M47 73Q76 74 85 48Q52 42 47 73" fill="#8cef53"/><path d="M42 58Q7 48 11 17L31 24L39 8L52 28L69 14Q68 57 42 58" fill="#ff74bd"/>'),
  fly: icon('<path d="M50 48Q2 54 7 19Q28 4 50 48Q78 2 93 19Q96 51 50 48" fill="#bcffff"/><circle cx="50" cy="63" r="29" fill="#fffc55"/><path d="M39 59V63M60 59V63"/>'),
  bone: icon('<path d="M21 61Q1 55 11 41Q20 27 35 42L66 27Q68 7 82 12Q96 15 89 31Q102 50 81 53L72 48L38 68Q39 92 21 89Q7 85 21 61" fill="#fff6d5"/>'),
  pit: icon('<ellipse cx="50" cy="51" rx="43" ry="15" fill="#af602c" stroke="#dc873b"/>'),
  flame: icon(flame), fire: icon(logs), bonfire: icon(logs + '<g transform="translate(12 0) scale(.75)">' + flame + '</g>'),
  gate: icon(gate), flag: icon('<path d="M23 90V9L85 25L23 50" fill="#ff4476"/>'),
  key: icon('<path fill-rule="evenodd" d="M38 43A26 26 0 1 1 55 59L30 88L22 79L12 87L6 75ZM59 29A9 9 0 1 0 77 29A9 9 0 1 0 59 29"/>'),
  door: icon(portal + '<path d="M50 57V76" stroke="#ffd842" stroke-width="9"/>'), portal: icon(portal),
  hug: drawings.heart, love: drawings.heart,
  wind: icon('<path d="M11 30H52Q87-6 89 26Q91 45 68 45H14M12 62H67Q109 84 54 91L47 77H22" fill="#6efdea"/>'),
  snow: icon('<g stroke-width="11"><path d="M50 10V90M13 29L87 71M13 71L87 29"/><path d="M50 10V90M13 29L87 71M13 71L87 29" stroke="#7eeaff" stroke-width="6"/></g><circle cx="50" cy="50" r="13" fill="white"/>'),
  music: icon('<path d="M29 65V20L84 7V68Q68 93 54 76Q50 55 72 56V31L41 40V78Q33 102 10 87Q3 64 29 65" fill="#df6552"/>'),
  sun: icon('<path d="M50 5V95M5 50H95M19 17L81 83M19 83L81 17" stroke="#f68215" stroke-width="10"/><circle cx="50" cy="50" r="31" fill="#ffed32"/><path d="M37 44V47M63 44V47M44 58Q50 65 56 58" fill="none"/>'),
  bubble: svg(110, 110, `${gradient('soap', '#ffffff90', '#4ceeff80')}
    <circle cx="55" cy="55" r="50" fill="url(#soap)" stroke="#1487c8" stroke-width="5"/>
    <circle cx="55" cy="55" r="46" fill="none" stroke="white" stroke-width="4"/>
    <path d="M22 38Q28 26 41 22" fill="none" stroke="white" stroke-width="9"/>`),
};
const cache = new Map<string, string>();
export function source(key: string) {
  if (!cache.has(key)) cache.set(key, uri(icons[key]));
  return cache.get(key)!;
}
