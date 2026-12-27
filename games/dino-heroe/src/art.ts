export const svg = (width: number, height: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

export const uri = (source: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
export const gradient = (id: string, a: string, b: string) =>
  `<linearGradient id="${id}" x2="0" y2="100%"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

export const star = `<path fill="#f6c048" d="M50 4L65 32L97 38L74 62L79 94L50 80L20 94L25 61L3 38L35 32Z"/>
  <path fill="#fff5a9" d="M50 4V51L35 32ZM3 38L50 51L25 61ZM50 51L65 32L97 38ZM20 94L50 51V80Z"/>
  <path fill="#bc7129" d="M97 38L50 51L74 62L79 94L50 80V51Z"/>`;
export const drawings = {
  apple: svg(100, 100, `<path d="M47 35L33 13L41 9L50 22L66 8L86 9L76 24Z" fill="#638e46"/>
    <path d="M51 34L28 25L10 43L13 69L32 92L51 88L72 92L91 61L88 39L73 25Z" fill="#e24f40"/>
    <path d="M51 34L72 92L91 61L88 39L73 25Z" fill="#ae3630"/>
    <path d="M14 50L28 29L47 37L32 40L16 65Z" fill="#ffb57d"/>`),
  bolt: svg(100, 100, `<path d="M47 5H84L58 40H84L21 96L40 55H15Z" fill="#f4b52f"/>
    <path d="M47 5H84L47 47L15 55Z" fill="#ffec89"/>
    <path d="M47 47L84 40L21 96Z" fill="#cc762b"/>`),
  meteor: svg(100, 100, `<path d="M9 55L53 12L49 30L95 4L78 49L91 41L50 94Z" fill="#d95242"/>
    <path d="M14 60L83 16L54 88Z" fill="#efb039"/><path d="M21 71L73 29L51 83Z" fill="#65c7b5"/>
    <g transform="translate(4 36)scale(.62)">${star}</g>`),
  star: svg(100, 100, star),
  heart: svg(100, 100, `<path d="M50 91C-38 34 22 -11 50 24C78 -11 138 34 50 91Z" fill="#d73732"/>
    <path d="M50 83C-22 34 22 1 50 33C78 1 122 34 50 83Z" fill="none" stroke="#ffb590" stroke-width="3" stroke-dasharray="5 5"/>`),
};
