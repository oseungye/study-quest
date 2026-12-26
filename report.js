// 인증 기록을 휴대폰에서 바로 열리는 이미지(PNG)와 PDF로 만든다. 외부 라이브러리 없이 캔버스에 직접 그린다.
const REPORT = (() => {
  const W = 1080, X = 72, R = W - X, A4 = Math.round(W * 297 / 210), TALL = 9000;
  const INK = '#474d5a', MUTE = '#737a89', LINE = '#e4e9f1';
  const SANS = "'Pretendard Variable',Pretendard,'Apple SD Gothic Neo','Noto Sans KR',sans-serif", SERIF = "'Gowun Batang',serif", LOGO = "'Cormorant Garamond',serif";
  const pen = document.createElement('canvas').getContext('2d');
  const tone = hue => ({ a: `hsl(${hue}, 42%, 79%)`, b: `hsl(${hue}, 52%, 89%)`, c: `hsl(${hue}, 55%, 97%)`, d: `hsl(${hue}, 16%, 42%)`, l: `hsl(${hue}, 14%, 62%)` });

  // 캔버스는 CSS 변수를 모르므로 날개 색을 직접 채워 넣은 뒤 그림으로 바꾼다.
  const wings = new Map();
  function wing(stage, hue) {
    const key = stage + '/' + hue;
    if (!wings.has(key)) wings.set(key, new Promise(done => {
      const t = tone(hue), art = document.getElementById('s' + stage).innerHTML.replace(/var\(--([a-dl])\)/g, (_, k) => t[k]), img = new Image();
      img.onload = () => done(img); img.onerror = () => done(null);
      img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="600" viewBox="0 0 120 100">${art}</svg>`);
    }));
    return wings.get(key);
  }

  function text(c, s, x, y, font, color = INK, align = 'left') { c.font = font; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); }
  const cut = (s, max) => { if (pen.measureText(s).width <= max) return s; while (s && pen.measureText(s + '…').width > max) s = [...s].slice(0, -1).join(''); return s + '…'; };
  function fit(c, s, x, y, max, size, weight, color) {
    pen.font = `${weight} ${size}px ${SANS}`; const w = pen.measureText(s).width;
    const px = Math.max(size * .72, Math.min(size, size * max / w)); pen.font = `${weight} ${px}px ${SANS}`;
    text(c, cut(s, max), x, y, pen.font, color);
  }
  function wrap(s, font, max) {
    pen.font = font; const out = [];
    for (const para of String(s).split('\n')) {
      let row = '';
      for (const word of para.split(/(?<=\s)/)) {
        if (pen.measureText(row + word.trimEnd()).width <= max) { row += word; continue; }
        if (row) { out.push(row.trimEnd()); row = ''; }
        for (const ch of word) { if (row && pen.measureText(row + ch).width > max) { out.push(row); row = ''; } row += ch; }
      }
      out.push(row.trimEnd());
    }
    return out;
  }
  function box(c, x, y, w, h, r, fill, stroke) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); } }
  const bar = (c, x, y, w, n, t) => { box(c, x, y, w, 14, 7, LINE); if (n) box(c, x, y, Math.max(14, w * n / 100), 14, 7, t.a); };
  const rule = (c, y) => { c.fillStyle = LINE; c.fillRect(X, y, R - X, 2); };

  /* 블록: 높이와 그리는 법. keep은 다음 블록과 같은 쪽에 있어야 한다는 뜻 */
  const heading = (title, sub) => ({ h: 232, draw: (c, y) => {
    text(c, 'STUDY QUEST', X, y + 62, `500 42px ${LOGO}`, '#566073');
    text(c, title, X, y + 138, `700 52px ${SERIF}`); text(c, sub, X, y + 188, `400 28px ${SANS}`, MUTE);
  } });
  const stats = items => ({ h: 176, draw: (c, y) => { const w = (R - X - 32) / 3; items.forEach(([label, n], i) => { const x = X + i * (w + 16); box(c, x, y, w, 136, 24, '#fff', LINE); text(c, label, x + 28, y + 48, `400 26px ${SANS}`, MUTE); text(c, n, x + 28, y + 104, `600 44px ${SANS}`); }); } });
  const DAYS = '일월화수목금토', dow = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };
  const cells = days => { const x0 = 430, w = 440 / days.length; return { x0, w, r: Math.min(17, w * .36) }; };
  const dayHead = days => { const { x0, w } = cells(days), month = days.length > 7; return { h: 44, keep: 1, draw: (c, y) => { days.forEach((d, i) => { const n = +d.slice(-2); if (!month || n === 1 || n % 5 === 0) text(c, month ? String(n) : DAYS[dow(d)], x0 + (i + .5) * w, y + 26, `400 ${month ? 19 : 24}px ${SANS}`, MUTE, 'center'); }); text(c, '날개', R, y + 26, `400 24px ${SANS}`, MUTE, 'right'); } }; };
  const memberRow = (m, days, today, img) => ({ h: 66, draw: (c, y) => {
    const t = tone(m.hue); rule(c, y); y -= 3;
    if (img) c.drawImage(img, X, y + 8, 68, 57);
    fit(c, m.name, X + 84, y + 46, 262, 29, 600, INK);
    if (days) { const { x0, w, r } = cells(days); days.forEach((d, i) => { const x = x0 + (i + .5) * w, on = m.days.has(d); c.beginPath(); c.arc(x, y + 37, r, 0, 7); c.fillStyle = on ? t.a : '#fff'; c.fill(); c.strokeStyle = on ? t.a : d > today ? '#eef1f6' : '#d5dce8'; c.lineWidth = 2; c.stroke(); }); }
    else text(c, `인증한 날 ${m.days.size}일`, 650, y + 46, `400 26px ${SANS}`, MUTE, 'center');
    text(c, String(m.wings), R, y + 47, `600 30px ${SANS}`, t.d, 'right');
  } });
  const rankRow = (m, img) => ({ h: 70, draw: (c, y) => {
    const t = tone(m.hue); rule(c, y); y -= 6;
    text(c, m.rank ? String(m.rank) : '', X + 26, y + 54, `600 36px ${SANS}`, t.d, 'center');
    if (img) c.drawImage(img, X + 64, y + 12, 68, 57);
    fit(c, m.name, X + 150, y + 52, 262, 29, 600, INK);
    if (!m.days.size) return text(c, '아직 인증 전이에요', R, y + 51, `400 26px ${SANS}`, MUTE, 'right');
    bar(c, 510, y + 35, 250, m.rate, t); text(c, `${m.days.size}일`, 850, y + 51, `400 26px ${SANS}`, MUTE, 'right'); text(c, `${m.rate}%`, R, y + 53, `600 32px ${SANS}`, t.d, 'right');
  } });
  const strip = (m, days, today) => ({ h: days.length > 7 ? 40 + Math.ceil((days.length + (dow(days[0]) + 6) % 7) / 7) * 70 : 126, draw: (c, y) => {
    const t = tone(m.hue), w = (R - X) / 7, lead = (dow(days[0]) + 6) % 7;
    for (let i = 0; i < 7; i++) text(c, '월화수목금토일'[i], X + (i + .5) * w, y + 24, `400 24px ${SANS}`, MUTE, 'center');
    days.forEach((d, i) => { const k = i + lead, x = X + (k % 7 + .5) * w, yy = y + 68 + Math.floor(k / 7) * 70, on = m.days.has(d); c.beginPath(); c.arc(x, yy, 27, 0, 7); if (on) { c.fillStyle = t.b; c.fill(); } text(c, String(+d.slice(-2)), x, yy + 9, `${on ? 600 : 400} 25px ${SANS}`, on ? t.d : d > today ? '#b9c0cc' : MUTE, 'center'); });
  } });
  const row = (label, value) => wrap(value, `400 27px ${SANS}`, R - X - 210).map((s, i) => ({ h: 42, draw: (c, y) => { if (!i) text(c, label, X, y + 30, `400 24px ${SANS}`, MUTE); text(c, s, X + 210, y + 30, `400 27px ${SANS}`); } }));
  const gap = h => ({ h, draw() {} });
  const plan = (m, img) => [
    { h: 118, keep: 1, draw: (c, y) => { box(c, X, y, R - X, 92, 24, tone(m.hue).c); if (img) c.drawImage(img, X + 18, y + 9, 88, 74); fit(c, m.name, X + 128, y + 58, 700, 36, 700, INK); } },
    ...m.facts.flatMap(([l, v]) => row(l, v)), ...(m.facts.length ? [gap(14)] : []),
    ...m.subjects.flatMap(s => [{ h: 68, keep: 1, draw: (c, y) => { const t = tone(m.hue); rule(c, y); fit(c, s.name, X, y + 46, 500, 29, 600, INK); bar(c, 640, y + 30, 250, s.progress, t); text(c, `${s.progress}%`, R, y + 46, `600 27px ${SANS}`, t.d, 'right'); } }, ...s.lines.flatMap(([l, v]) => row(l, v)), gap(18)]),
    ...(m.goal ? [{ h: 60, keep: 1, draw: (c, y) => { rule(c, y); text(c, '겨울방학 목표', X, y + 44, `600 27px ${SANS}`); } }, ...wrap(m.goal, `400 27px ${SANS}`, R - X).map(s => ({ h: 42, draw: (c, y) => text(c, s, X, y + 30, `400 27px ${SANS}`) }))] : []), gap(44)];
  const profile = (m, img) => ({ h: 196, draw: (c, y) => { const t = tone(m.hue); box(c, X, y, R - X, 164, 28, t.c); if (img) c.drawImage(img, X + 24, y + 7, 180, 150); fit(c, m.name, X + 232, y + 76, 660, 42, 700, INK); text(c, `누적 날개 ${m.total}개, 지금은 ${m.stage}`, X + 232, y + 122, `400 28px ${SANS}`, t.d); } });
  function record(r, m) {
    const t = tone(m.hue), out = [{ h: 74, keep: 1, draw: (c, y) => { rule(c, y); text(c, r.date, X, y + 52, `600 29px ${SANS}`); if (r.wings) text(c, `날개 ${r.wings}`, R, y + 52, `600 27px ${SANS}`, t.d, 'right'); } }];
    for (const [label, value] of r.lines) out.push(...row(label, value));
    out.push(gap(22)); return out;
  }
  const note = s => ({ h: 120, draw: (c, y) => text(c, s, W / 2, y + 66, `400 28px ${SANS}`, MUTE, 'center') });

  function paint(blocks, h, page) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = h; const c = cv.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, h);
    for (const [x, y, r, color] of [[140, 60, 620, '#e9f2fb'], [980, 180, 560, '#f8eef6']]) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(0, 0, W, Math.min(h, 800)); }
    let y = 40; for (const b of blocks) { b.draw(c, y); y += b.h; }
    text(c, 'Little steps, little wings.', X, h - 42, `italic 400 28px ${LOGO}`, '#737d90'); if (page) text(c, page, R, h - 42, `400 22px ${SANS}`, MUTE, 'right');
    return cv;
  }
  function pages(blocks, limit, fixed) {
    const room = limit - 40 - 90, out = [[]]; let used = 0;
    blocks.forEach((b, i) => { const need = b.h + (b.keep && blocks[i + 1] ? blocks[i + 1].h : 0); if (used && used + need > room) { out.push([]); used = 0; } out.at(-1).push(b); used += b.h; });
    return out.map((bs, i) => paint(bs, fixed ? limit : bs.reduce((a, b) => a + b.h, 0) + 130, out.length > 1 ? `${i + 1} / ${out.length}` : ''));
  }

  // d: { kind: status·rank·logs·curr, title, sub, days(없으면 전체 기간), today, members }
  async function blocks(d) {
    const all = JSON.stringify([d.title, d.sub, d.members.map(m => [m.name, m.recs, m.facts, m.subjects, m.goal])]) + '%참여율전이에요겨울방학목표아직작성한커리큘럼이0123456789함께모은날개인증참여멤버한날누적지금은월화수목금토일개번명아직이기간의기록없어요';
    await Promise.all([`400 27px 'Pretendard Variable'`, `600 27px 'Pretendard Variable'`, `700 42px 'Pretendard Variable'`, `700 52px 'Gowun Batang'`, `500 42px 'Cormorant Garamond'`, `italic 400 28px 'Cormorant Garamond'`].map(f => document.fonts.load(f, all).catch(() => {})));
    const imgs = await Promise.all(d.members.map(m => wing(m.level, m.hue)));
    if (d.kind === 'curr') return [heading(d.title, d.sub), ...(d.members.length ? d.members.flatMap((m, i) => plan(m, imgs[i])) : [note('아직 작성한 커리큘럼이 없어요.')])];
    if (d.kind === 'logs') { const m = d.members[0];
      return [heading(d.title, d.sub), profile(m, imgs[0]), stats([['모은 날개', `${m.wings}개`], ['인증', `${m.recs.length}번`], ['인증한 날', `${m.days.size}일`]]), ...(d.days ? [strip(m, d.days, d.today)] : []), ...(m.recs.length ? m.recs.flatMap(r => record(r, m)) : [note('이 기간의 인증 기록이 아직 없어요.')])]; }
    const sum = f => d.members.reduce((a, m) => a + f(m), 0);
    const joined = sum(m => m.recs.length ? 1 : 0), head = [heading(d.title, d.sub), stats([['참여율', `${Math.round(joined / (d.members.length || 1) * 100)}%`], ['인증한 멤버', `${joined}명 / ${d.members.length}명`], d.kind === 'rank' ? ['인증', `${sum(m => m.recs.length)}번`] : ['함께 모은 날개', `${sum(m => m.wings)}개`]])];
    if (d.kind === 'rank') return [...head, ...d.members.map((m, i) => rankRow(m, imgs[i]))];
    return [...head, ...(d.days ? [dayHead(d.days)] : []), ...d.members.map((m, i) => memberRow(m, d.days, d.today, imgs[i]))];
  }
  const blob = (cv, type, q) => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(Error('그림을 만들지 못했어요')), type, q));
  const images = async d => Promise.all(pages(await blocks(d), TALL).map(cv => blob(cv, 'image/png')));

  // 쪽마다 JPEG 한 장을 담은 PDF. 글꼴이 그림에 들어 있어 어느 휴대폰에서나 한글이 똑같이 보인다.
  async function pdf(d) {
    const shots = await Promise.all(pages(await blocks(d), A4, true).map(async cv => new Uint8Array(await (await blob(cv, 'image/jpeg', .92)).arrayBuffer())));
    const parts = [], at = [], enc = new TextEncoder(); let size = 0;
    const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length; };
    const obj = (n, ...body) => { at[n] = size; put(`${n} 0 obj\n`); body.forEach(put); put('\nendobj\n'); };
    put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<</Type/Catalog/Pages 2 0 R>>');
    obj(2, `<</Type/Pages/Count ${shots.length}/Kids[${shots.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
    shots.forEach((s, i) => { const n = 3 + i * 3, draw = 'q 595.28 0 0 841.89 0 0 cm /P Do Q';
      obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</P ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`);
      obj(n + 1, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
      obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${A4}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${s.length}>>stream\n`, s, '\nendstream'); });
    const xref = size;
    put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }
  return { images, pdf };
})();
