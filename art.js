// 날개 스티커: 모든 단계가 같은 동글동글한 날개를 쓰고, 단계마다 가운데 장식만 달라진다.
// 색은 멤버 테마의 --l(선) --b(연한 색)을 따른다.
{
  const O = 'M6 34C0 30 0 20 6 15C14 9 26 11 37 3C41 0 46 3 44 9C43 13 40 16 36 18C41 18 42 23 38 26C36 28 33 29 30 29C33 31 32 35 28 36C20 39 12 38 6 34Z';
  const I = 'M36 18Q32 20 28 20.500M30 29Q27 30 24 29.500';
  const line = 'stroke="var(--l)" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"';
  const wing = `<path d="${O}" fill="none" stroke="var(--b)" stroke-width="6" stroke-linejoin="round" opacity=".45"/><path d="${O}" fill="#fff"/><path d="M4.500 27C6 33 16 37 28 34.800C20 39 12 38 6 34C4.500 32.500 3.800 30 4.500 27Z" fill="var(--b)" opacity=".75"/><path d="${O}${I}" fill="none" ${line}/>`;
  const pair = (w, y, gap = 6, s = 1.120) => `<g transform="translate(60 ${y}) scale(${s})"><g transform="translate(${gap} 0)">${w}</g><g transform="scale(-1 1) translate(${gap} 0)">${w}</g></g>`;
  const deco = (x, y, k, d, fill = '#fff') => `<g transform="translate(${x} ${y}) scale(${k})"><path d="${d}" fill="${fill}" ${line} vector-effect="non-scaling-stroke"/></g>`;
  const HEART = 'M0 5C-7 .5-6-5-2.800-5C-1.200-5-.3-4 0-3C.3-4 1.200-5 2.800-5C6-5 7 .5 0 5Z';
  const CLOUD = 'M-9 5C-14 5-14-1-9.500-1.500C-8.500-7-1.500-7.500 0-3.500C3-6 8.500-4.500 8-1C13-1 13 5 8.500 5Z';
  const BOW = 'M-1 1L-4.500 8L-2.800 7.500M1 1L4.500 8L2.800 7.500M-1.500 0C-4-3-8-5.500-9.500-4.500C-11-3-11 3-9.500 4.500C-8 5.500-4 3-1.500 0ZM1.500 0C4-3 8-5.500 9.500-4.500C11-3 11 3 9.500 4.500C8 5.500 4 3 1.500 0ZM0-2A2 2 0 1 0 0 2A2 2 0 1 0 0-2Z';
  const MOON = 'M2-7A7 7 0 1 0 6.500 3.500A6 6 0 0 1 2-7Z';
  const art = [
    pair(wing, 29, 3),
    pair(wing, 29) + deco(60, 53, 1, HEART, 'var(--b)'),
    pair(wing, 26) + deco(60, 77, 1.250, CLOUD),
    pair(wing, 26) + deco(60, 74, 1.050, BOW, 'var(--b)'),
    pair(wing, 32) + deco(60, 24, 1.050, MOON, '#fbf3d9'),
    pair(wing, 32) + `<ellipse cx="60" cy="24" rx="12" ry="3.800" fill="none" stroke="#e9d9a6" stroke-width="2"/>` + deco(60, 56, 1, HEART, 'var(--b)') + deco(60, 84, 1.100, CLOUD)
  ];
  const Y = [[29, 3], [29, 6], [26, 6], [26, 6], [32, 6], [32, 6]];
  document.getElementById('defs').innerHTML = art.map((s, i) => `<symbol id="s${i}" viewBox="0 0 120 100">${s}</symbol>`).join('') +
    Y.map(([y, g], i) => `<symbol id="g${i}" viewBox="0 0 120 100">${pair(`<path d="${O}" fill="var(--c)" stroke="var(--b)" stroke-width="1.200" stroke-linejoin="round"/>`, y, g)}</symbol>`).join('') +
    `<symbol id="right" viewBox="-4 -4 54 48">${wing}</symbol>`;
}
const wingSvg = stage => `<svg class="wing" viewBox="0 0 120 100" aria-hidden="true"><use href="#s${stage}"/></svg>`;
const ghostSvg = stage => `<svg class="ghost" viewBox="0 0 120 100" aria-hidden="true"><use href="#g${stage}"/></svg>`;
