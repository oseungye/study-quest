{
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const int = (v, lo, hi, d = lo) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /* ── 날짜 ── */
  const p2 = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const day = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y || 2000, (m || 1) - 1, d || 1); };
  const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const monday = d => plus(d, -((d.getDay() + 6) % 7));
  const weekKey = s => ymd(monday(day(s)));
  const weekName = d => { const t = plus(monday(d), 3); return `${t.getMonth() + 1}월 ${Math.ceil(t.getDate() / 7)}주차`; };
  const today = () => ymd(new Date());
  const dateName = s => { const d = day(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`; };

  /* ── 상수 ── */
  const STAGES = [[0, '첫 깃털'], [10, 'Little Wing'], [30, 'Cloud Step'], [50, 'Sky Journey'], [100, 'Dream Wings'], [200, 'Beyond the Sky']];
  const stageOf = n => STAGES.reduce((s, [k], i) => n >= k ? i : s, 0);
  const CATS = { daily: ['DAILY QUEST', '하루에 한 번'], weekly: ['WEEKLY QUEST', '한 주에 한 번'], special: ['SPECIAL QUEST', '성취할 때마다'] };
  const FIELDS = [['subject', '공부 과목', 1, 100], ['goal', '공부 목표', 1, 300], ['content', '공부 내용 및 분량', 3, 2000], ['review', '오답 및 복습', 2, 2000], ['reflection', '간단한 성찰', 2, 2000]];
  const HUES = [258, 340, 205, 160, 22, 230, 300, 45, 182, 320, 140, 280, 5, 215, 60, 100];
  const theme = hue => { const n = int(hue, 0, 360, 258); return `--a:hsl(${n} 42% 79%);--b:hsl(${n} 52% 89%);--c:hsl(${n} 55% 97%);--d:hsl(${n} 16% 42%);--l:hsl(${n} 14% 62%)`; };

  /* ── 화면 상태 ── */
  const S = { view: 'home', book: null, page: null, fresh: null, more: 1, cur: null, tab: 'members', aDate: today(), aMid: '', q: null, c: null };
  const D = () => STORE.docs, me = () => STORE.me;
  const list = (col, sort) => Object.entries(D()).filter(([p]) => p.startsWith(col + '/') && p.split('/').length === 2).map(([p, d]) => ({ ...d, id: p.slice(col.length + 1) })).sort(sort);
  const byOrder = (a, b) => (a.order ?? 999) - (b.order ?? 999) || (a.id < b.id ? -1 : 1);

  /* ── 계산: 날개는 항상 기록에서 다시 계산하므로 수정·삭제가 그대로 반영된다 ── */
  let M; // {members, by, missions}
  function compute() {
    const missions = list('missions', byOrder), mById = Object.fromEntries(missions.map(m => [m.id, m]));
    const members = list('members', byOrder).map((m, i) => {
      const pf = (m.uid && D()['profiles/' + m.uid]) || D()['profiles/' + m.id];
      const own = pf && (pf.at || 0) > (m.nameAt || 0) ? pf : null;
      return { ...m, name: String(own?.name || m.name || '이름 없음').slice(0, 40), hue: own?.hue ?? m.hue ?? HUES[i % HUES.length], recs: [], total: 0, stickers: [] };
    });
    const by = Object.fromEntries(members.map(m => [m.id, m])), byKey = { ...by };
    for (const m of members) if (m.uid) byKey[m.uid] = m;
    for (const [path, d] of Object.entries(D())) {
      const s = path.split('/');
      const m = s[0] === 'logs' && s.length === 4 ? byKey[s[1]] : s[0] === 'adminlogs' ? by[d.mid] : null;
      if (m) m.recs.push({ ...d, path, id: s.at(-1), at: Number(d.at) || 0, date: /^\d{4}-\d\d-\d\d$/.test(d.date) ? d.date : ymd(new Date(Number(d.at) || 0)) });
    }
    for (const m of members) {
      m.recs.sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
      const seen = new Set();
      for (const r of m.recs) {
        r.items = [];
        if (r.kind === 'grant') r.items.push({ name: r.reason || '관리자 지급', n: int(r.n, 0, 100), cat: 'grant' });
        else for (const q of Array.isArray(r.quests) ? r.quests.slice(0, 60) : []) {
          const x = mById[q.id], cat = x?.cat || q.cat;
          const key = cat === 'daily' ? q.id + r.date : cat === 'weekly' ? q.id + weekKey(r.date) : null;
          const dup = key && seen.has(key); if (key) seen.add(key);
          r.items.push({ id: q.id, name: x?.name || q.name || '미션', note: q.note, cat, n: dup ? 0 : int(q.w, 0, 20), dup });
        }
        r.wings = r.items.reduce((a, q) => a + q.n, 0);
        for (const q of r.items) for (let i = 0; i < q.n; i++) m.stickers.push({ rec: r.id, name: q.name, date: r.date });
      }
      m.total = m.stickers.length;
    }
    M = { members, by, missions, active: members.filter(m => m.active !== false) };
    if (STORE.mode === 'artifact' && me()) me().mid = members.find(m => m.uid === me().key)?.id || (me().admin ? members.find(m => m.admin)?.id : null);
  }
  const solo = () => STORE.mode === 'local';
  const mine = () => me()?.mid ? M.by[me().mid] : null;
  const isAdmin = () => !!me()?.admin;
  const canEdit = mid => STORE.state === 'live' && !me()?.readonly && (isAdmin() || (me()?.mid && me().mid === mid));
  const canEditRec = (m, r) => canEdit(m.id) && (isAdmin() || r.path.startsWith(`logs/${me().key}/`));
  // 같은 날/같은 주에 이미 달성한 미션
  const taken = (mid, x, date, except) => x.cat !== 'special' && (M.by[mid]?.recs || []).some(r => r.path !== except && r.items.some(q => q.id === x.id && !q.dup) && (x.cat === 'daily' ? r.date === date : weekKey(r.date) === weekKey(date)));

  /* ── 공통 조각 ── */
  const wingN = n => `<b class="wn">${n}</b>`;
  const pill = m => `<span class="pill" style="${theme(m.hue)}">${h(m.name)}</span>`;
  const picker = (sel, act) => solo() ? '' : `<div class="scroll chips" role="group" aria-label="멤버">${M.active.map(m => `<button data-act="${act}" data-id="${h(m.id)}" aria-pressed="${m.id === sel}" style="${theme(m.hue)}">${h(m.name)}</button>`).join('')}</div>`;
  const recCard = (m, r, who) => `<article class="rec" style="${theme(m.hue)}">
    <header>${who ? `<button class="name" data-act="book" data-id="${h(m.id)}">${h(m.name)}</button>` : ''}<time>${h(dateName(r.date))}</time>${r.subject ? `<span>${h(r.subject)}</span>` : ''}${r.wings ? `<span class="got">날개 ${r.wings}</span>` : ''}</header>
    ${r.items.length ? `<ul class="quests">${r.items.map(q => `<li>${h(q.name)}${q.note ? `<em>${h(q.note)}</em>` : ''}${q.dup ? '<em>이미 적립된 미션</em>' : ''}</li>`).join('')}</ul>` : ''}
    ${FIELDS.slice(1).filter(([k]) => r[k]).map(([k, l]) => `<p><b>${l}</b>${h(r[k])}</p>`).join('')}
    ${canEditRec(m, r) ? `<div class="acts">${r.kind !== 'grant' && m.id === me()?.mid ? `<button class="text kakao" data-act="share" data-id="${h(r.path)}">카톡 인증글</button>` : ''}${r.kind === 'grant' ? '' : `<button class="text" data-act="rec-edit" data-id="${h(r.path)}">수정</button>`}<button class="text" data-act="rec-del" data-id="${h(r.path)}">${r.kind === 'grant' ? '지급 취소' : '삭제'}</button></div>` : ''}</article>`;
  const empty = (t, b = '') => `<div class="empty">${ghostSvg(1)}<p>${t}</p>${b}</div>`;

  /* ── HOME ── */
  function home() {
    const now = new Date(), my = mine();
    const notices = list('notices', (a, b) => (b.at || 0) - (a.at || 0));
    const feed = M.active.flatMap(m => m.recs.filter(r => r.kind !== 'grant').map(r => [m, r])).sort((a, b) => b[1].at - a[1].at).slice(0, 9);
    const all = M.active.reduce((a, m) => a + m.total, 0);
    const mon = monday(now), who = my ? [my] : M.active;
    const days = Array.from({ length: 7 }, (_, i) => { const d = plus(mon, i), k = ymd(d), rs = who.flatMap(m => m.recs.filter(r => r.date === k)), n = rs.reduce((a, r) => a + r.wings, 0);
      const names = [...new Set(rs.map(r => r.subject).filter(Boolean))].slice(0, 2);
      return `<li class="${k === today() ? 'now' : k > today() ? 'next' : ''}"><span>${'월화수목금토일'[i]}</span><b>${d.getDate()}</b><div>${names.map(x => `<em>${h(x)}</em>`).join('')}${n ? `<i aria-label="날개 ${n}개"><svg viewBox="8 28 104 46" aria-hidden="true"><use href="#s0" width="120" height="100"/></svg>${n}</i>` : ''}</div></li>`; }).join('');
    const half = c => `<svg class="half ${c}" viewBox="-4 -4 54 48" aria-hidden="true"><use href="#right"/></svg>`, spark = '<svg class="spark" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0V10M0 5H10"/></svg>';
    return `<section class="hero"><div class="mist" aria-hidden="true">${half('l')}${half('r')}</div>${spark.repeat(4)}<div class="in">
      <div class="title">${half('l')}<h1>STUDY QUEST</h1>${half('r')}</div><p class="slogan">Little steps, little wings.</p>
      <div class="planner"><h2>${dateName(today())}</h2><p>${weekName(now)}${my ? '' : ', 모두의 기록'}</p><ol>${days}</ol>
      <div class="go"><button class="main" data-act="go" data-id="quest">오늘 인증하기</button><button class="soft" data-act="book" data-id="${h(my?.id || M.active[0]?.id || '')}">${my ? '내 스티커북' : '스티커북 보기'}</button></div></div></div></section>
    ${solo() ? keepNote() : ''}${!solo() && (notices.length || isAdmin()) ? `<section class="band notice"><div class="in"><h2>공지</h2><div>${notices.slice(0, 3).map(n => `<article><h3>${h(n.title)}</h3>${n.body ? `<p>${h(n.body)}</p>` : ''}<time>${h(dateName(ymd(new Date(Number(n.at) || 0))))}</time></article>`).join('') || '<p class="mute">등록된 공지가 없어요.</p>'}</div>${isAdmin() ? '<button class="soft" data-act="notice-new">공지 쓰기</button>' : ''}</div></section>` : ''}
    ${solo() ? '' : `<section class="band"><div class="in"><div class="head"><h2>모두의 날개</h2><p>함께 모은 날개 ${wingN(all)}개</p></div>
      <div class="wall">${M.active.map(m => { const on = m.total % 10; return `<button class="tile" data-act="book" data-id="${h(m.id)}" style="${theme(m.hue)}">${wingSvg(stageOf(m.total))}<strong>${h(m.name)}</strong><span>${wingN(m.total)} ${STAGES[stageOf(m.total)][1]}</span><i class="meter" role="img" aria-label="이번 스티커판 10칸 중 ${on}칸"><i style="width:${on * 10}%"></i></i></button>`; }).join('')}</div></div></section>`}
    <section class="band tint"><div class="in"><h2>최근 공부 인증</h2>${feed.length ? `<div class="feed">${feed.map(([m, r]) => recCard(m, r, !solo())).join('')}</div>` : empty('첫 번째 인증을 기다리고 있어요.')}</div></section>`;
  }

  /* ── QUEST ── */
  const blankQ = () => ({ mid: mine()?.id || (isAdmin() ? M.active[0]?.id : '') || '', date: today(), text: {}, picks: [], specials: [], path: null });
  function quest() {
    const q = S.q ||= blankQ(), my = M.by[q.mid];
    if (!q.touched && !q.path) { if (!my) q.mid = blankQ().mid; q.date = today(); }
    if (!canEdit(q.mid)) return `<section class="band"><div class="in">${gate()}${board()}</div></section>`;
    const sum = q.picks.reduce((a, id) => a + wOf(id), 0) + q.specials.reduce((a, s) => a + wOf(s.id), 0);
    return `<section class="band"><form class="in questform" id="qform" style="${theme(M.by[q.mid]?.hue)}">
      <div class="write"><div class="head"><h1>${q.path ? '인증 수정' : '공부 인증'}</h1><p>필요한 칸만 적어도 돼요.</p></div>
        <div class="two"><label>닉네임<select id="q-mid" data-q="mid" ${isAdmin() && !solo() && !q.path ? '' : 'disabled'}>${M.active.map(m => `<option value="${h(m.id)}" ${m.id === q.mid ? 'selected' : ''}>${h(m.name)}</option>`).join('')}</select></label>
        <label>날짜<input id="q-date" type="date" data-q="date" max="${today()}" value="${h(q.date)}" required></label></div>
        ${FIELDS.map(([k, l, rows, max]) => `<label>${l}${rows > 1 ? `<textarea id="q-${k}" data-t="${k}" rows="${rows}" maxlength="${max}">${h(q.text[k])}</textarea>` : `<input id="q-${k}" data-t="${k}" maxlength="${max}" value="${h(q.text[k])}">`}</label>`).join('')}</div>
      <div class="pick"><h2>달성한 미션</h2>${board(q)}
        <div class="submit"><p>${sum ? `날개 ${wingN(sum)}개가 붙어요` : '미션을 고르면 날개가 붙어요'}</p>${q.path ? '<button type="button" class="soft" data-act="q-cancel">취소</button>' : ''}<button class="main" id="q-save">${q.path ? '수정 저장' : '인증하기'}</button></div></div></form></section>`;
  }
  const wOf = id => S.q.old?.[id] ?? int(M.missions.find(x => x.id === id)?.wings, 0, 20);
  function board(q) {
    return Object.entries(CATS).map(([cat, [title, sub]]) => { const xs = M.missions.filter(x => x.cat === cat && (x.active !== false || q?.picks.includes(x.id)));
      return `<fieldset class="cat ${cat}"><legend>${title}<small>${sub}</small></legend>${xs.map(x => {
        const w = `<span class="w">날개 ${q ? wOf(x.id) : int(x.wings, 0, 20)}</span>`;
        if (!q) return `<div class="mission"><span>${h(x.name)}</span>${w}</div>`;
        if (cat === 'special') return `<div class="mission sp"><span>${h(x.name)}</span>${w}<button type="button" class="add" data-act="sp-add" data-id="${h(x.id)}" aria-label="${h(x.name)} 기록 추가">추가</button>${q.specials.map((s, i) => s.id === x.id ? `<div class="note"><input id="sp-${i}" data-sp="${i}" maxlength="120" value="${h(s.note)}" placeholder="무엇을 해냈나요?" aria-label="${h(x.name)} 내용"><button type="button" class="text" data-act="sp-del" data-id="${i}">빼기</button></div>` : '').join('')}</div>`;
        const t = taken(q.mid, x, q.date, q.path);
        return `<label class="mission${t ? ' done' : ''}"><input type="checkbox" id="m-${h(x.id)}" data-pick="${h(x.id)}" ${t || q.picks.includes(x.id) ? 'checked' : ''} ${t ? 'disabled' : ''}><span>${h(x.name)}${t ? `<small>${cat === 'daily' ? '이 날' : '이번 주'} 적립 완료</small>` : ''}</span>${w}</label>`;
      }).join('') || '<p class="mute">등록된 미션이 없어요.</p>'}</fieldset>`; }).join('');
  }
  async function saveQuest() {
    const q = S.q, x = Object.fromEntries(M.missions.map(m => [m.id, m]));
    if (!canEdit(q.mid)) return toast('본인의 기록만 저장할 수 있어요');
    if (!/^\d{4}-\d\d-\d\d$/.test(q.date) || q.date > today()) return toast('날짜를 확인해 주세요');
    const quests = [...q.picks.filter(id => x[id] && !taken(q.mid, x[id], q.date, q.path)).map(id => ({ id, cat: x[id].cat, name: x[id].name, w: wOf(id) })),
      ...q.specials.filter(s => x[s.id]).map(s => ({ id: s.id, cat: 'special', name: x[s.id].name, w: wOf(s.id), ...(s.note?.trim() ? { note: s.note.trim() } : {}) }))];
    const text = Object.fromEntries(FIELDS.map(([k]) => [k, (q.text[k] || '').trim()]).filter(e => e[1]));
    if (!quests.length && !Object.keys(text).length) return toast('공부 내용을 적거나 미션을 골라 주세요');
    const id = q.path ? q.path.split('/').pop() : newId(), own = q.mid === me().mid;
    const path = q.path || (own && !(isAdmin() && STORE.mode === 'artifact' && !M.by[q.mid].uid) ? `logs/${me().key}/items/${id}` : `adminlogs/${id}`);
    const before = M.by[q.mid].total, mid = q.mid;
    const data = { mid, date: q.date, ...text, quests, at: q.path ? D()[q.path]?.at || Date.now() : Date.now() };
    if (!await save([{ path, data }], q.path ? '수정했어요' : '')) return;
    const edited = !!q.path; S.q = null;
    const m = M.by[mid];
    if (edited || m.total <= before) { openBook(mid); if (!edited) { if (mid === me()?.mid) share(path); toast('인증을 기록했어요'); } return; }
    S.fresh = { rec: id, from: before }; S.book = mid; S.page = Math.floor((m.total - 1) / 10); go('book');
    const st = stageOf(m.total), done = Math.floor(m.total / 10) > Math.floor(before / 10);
    setTimeout(() => {
      S.fresh = null;
      if (st > stageOf(before)) open(`<div class="unlock" style="${theme(m.hue)}">${wingSvg(st)}<h2>${STAGES[st][1]}</h2><p>날개 ${STAGES[st][0]}개를 모아 새로운 날개가 열렸어요.</p>${mid === me()?.mid ? `<button class="main" data-act="share" data-id="${h(path)}">카톡 인증글 만들기</button><button class="text" data-act="close">스티커북 보기</button>` : '<button class="main" data-act="close">스티커북 보기</button>'}</div>`);
      else { if (mid === me()?.mid && S.view === 'book') share(path); toast(done ? '스티커판을 완성했어요. 다음 페이지가 열렸어요' : `날개 ${m.total - before}개가 붙었어요`); }
    }, 900 + Math.min(10, m.total - before) * 160);
  }

  /* ── 카톡 인증글: 저장한 기록으로 글을 채우고, 붙여 넣기는 멤버가 직접 한다 ── */
  const SLOTS = ['오전', '오후', '새벽'], ALLDAY = '하루';
  let post = null; // {path, slots}
  const findRec = path => { for (const m of M.members) { const r = m.recs.find(r => r.path === path); if (r) return [m, r]; } return []; };
  const slotOf = r => { const d = new Date(r.at), n = d.getHours(); return ymd(d) !== r.date ? ALLDAY : n < 6 ? '새벽' : n < 12 ? '오전' : '오후'; };
  function postText() {
    const [m, r] = findRec(post.path); if (!r) return '';
    const all = post.slots[0] === ALLDAY, recs = all ? m.recs.filter(x => x.date === r.date && x.kind !== 'grant') : [r], d = day(r.date);
    const body = recs.map(x => [...FIELDS.filter(([k]) => x[k]).map(([k, l]) => `• ${l}: ${x[k]}`), ...(x.items.length ? [`• 달성 미션: ${x.items.map(q => q.name + (q.note ? ` (${q.note})` : '')).join(', ')}`] : [])].join('\n')).join('\n\n');
    const n = recs.reduce((a, x) => a + x.wings, 0);
    return `🪽 ${d.getMonth() + 1}월 ${d.getDate()}일 ${all ? ALLDAY : SLOTS.filter(x => post.slots.includes(x)).join('·')} 공부 인증\n\n${body}${n ? `\n\n날개 ${n}개를 모았어요 (누적 ${m.total}개)` : ''}`;
  }
  function share(path) {
    const [, r] = findRec(path); if (!r) return;
    post = { path, slots: [slotOf(r)] };
    open(`<div class="post"><h2>카톡 인증글</h2><p class="mute">시간대를 고르고 복사해서 오픈 카톡방에 붙여 넣어 주세요. 사진은 카톡에서 함께 올리면 돼요.</p>
      <div class="chips" role="group" aria-label="인증 시간대">${[...SLOTS, ALLDAY].map(x => `<button data-act="slot" data-id="${x}" aria-pressed="${post.slots.includes(x)}">${x}</button>`).join('')}</div>
      <textarea id="post-text" rows="9" aria-label="인증글">${h(postText())}</textarea>
      <div class="submit"><button class="text" data-act="close">닫기</button>${navigator.share ? '<button class="soft" data-act="post-send">공유하기</button>' : ''}<button class="main" data-act="post-copy">복사하기</button></div></div>`);
  }
  function pickSlot(x) {
    const was = post.slots[0] === ALLDAY, on = post.slots.includes(x);
    post.slots = x === ALLDAY ? [x] : was ? [x] : on ? post.slots.filter(y => y !== x) : [...post.slots, x];
    if (!post.slots.length) post.slots = [x];
    const el = $('#post-text'), text = postText(), cut = el.value.indexOf('\n');
    // 하루 전체와 시간대를 오갈 때만 내용을 다시 채우고, 그 밖에는 직접 고친 글을 지키며 첫 줄만 바꾼다.
    el.value = was !== (x === ALLDAY) ? text : text.split('\n')[0] + (cut < 0 ? '' : el.value.slice(cut));
    $$('[data-act=slot]').forEach(b => b.setAttribute('aria-pressed', post.slots.includes(b.dataset.id)));
  }
  async function copyPost() {
    const el = $('#post-text'); let ok = true;
    try { await navigator.clipboard.writeText(el.value); } catch { el.select(); ok = document.execCommand('copy'); }
    toast(ok ? '복사했어요. 오픈 카톡방에 붙여 넣어 주세요' : '글을 길게 눌러 복사해 주세요');
  }

  /* ── 기록 저장: 참여 현황, 달성률 순위, 공부 기록, 커리큘럼을 이미지와 PDF로 만든다 ── */
  const SPANS = { week: '이번 주', last: '지난주', month: '이번 달', all: '전체' };
  const KINDS = { status: '참여 현황', rank: '달성률 순위', logs: '공부 기록', curr: '커리큘럼' };
  let rep = null; // {kind, who, span, data, files, urls, run}
  function spanOf(k) {
    const now = new Date(), mon = plus(monday(now), k === 'last' ? -7 : 0);
    if (k === 'all') return { label: '전체 기간' };
    if (k === 'month') { const n = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(); return { label: `${now.getMonth() + 1}월`, days: Array.from({ length: n }, (_, i) => ymd(new Date(now.getFullYear(), now.getMonth(), i + 1))) }; }
    return { label: weekName(mon), days: Array.from({ length: 7 }, (_, i) => ymd(plus(mon, i))) };
  }
  const shortDay = s => { const d = day(s); return `${d.getMonth() + 1}월 ${d.getDate()}일`; };
  function planData() {
    const has = m => D()[curPath(m)], ms = (rep.who ? [M.by[rep.who]] : M.active).filter(has);
    return { kind: 'curr', title: `${rep.who ? M.by[rep.who].name : '모두'}의 커리큘럼`, sub: `${shortDay(today())} 저장`, members: ms.map(m => { const c = has(m);
      return { name: m.name, hue: m.hue, level: stageOf(m.total), goal: c.goal || '', facts: CF.map(([k, l]) => [l, k === 'pass' && c.solo ? [c.pass, '독학'].filter(Boolean).join(', ') : c[k]]).filter(f => f[1]),
        subjects: (Array.isArray(c.subjects) ? c.subjects : []).map(s => ({ name: s.subject || '과목', progress: int(s.progress, 0, 100, 0), lines: [['강의', [s.teacher, s.course].filter(Boolean).join(' ')], ['교재', s.book], ['메모', s.memo]].filter(x => x[1]) })) }; }) };
  }
  function reportData() {
    if (rep.kind === 'curr') return planData();
    const { label, days } = spanOf(rep.span), inside = r => !days || (r.date >= days[0] && r.date <= days.at(-1)), one = rep.kind === 'logs', rank = rep.kind === 'rank';
    const members = (one ? [M.by[rep.who]] : M.active).map(m => { const rs = m.recs.filter(inside), own = rs.filter(r => r.kind !== 'grant').sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at);
      return { name: m.name, hue: m.hue, total: m.total, level: stageOf(m.total), stage: STAGES[stageOf(m.total)][1], wings: rs.reduce((a, r) => a + r.wings, 0), days: new Set(own.map(r => r.date)),
        recs: own.map(r => ({ date: dateName(r.date), wings: r.wings, lines: [...FIELDS.filter(([k]) => r[k]).map(([k, l]) => [l, r[k]]), ...(r.items.length ? [['달성 미션', r.items.map(q => q.name + (q.note ? ` (${q.note})` : '')).join(', ')]] : [])] })) }; });
    let sub = days ? `${shortDay(days[0])}부터 ${shortDay(days.at(-1))}까지, ${shortDay(today())} 저장` : `${shortDay(today())} 저장`;
    if (rank) {
      // 달성률 = 인증한 날 / 지난 날. 모임의 첫 인증보다 앞선 날은 세지 않고, 달성률이 같으면 같은 순위로 둔다.
      const first = M.active.flatMap(m => m.recs.filter(r => r.kind !== 'grant').map(r => r.date)).sort()[0] || today();
      const from = days && days[0] > first ? days[0] : first, to = days && days.at(-1) < today() ? days.at(-1) : today();
      const n = Math.max(0, Math.round((day(to) - day(from)) / 864e5) + 1);
      for (const m of members) m.rate = n ? Math.round(m.days.size / n * 100) : 0;
      members.sort((a, b) => b.days.size - a.days.size);
      for (const m of members) m.rank = m.days.size ? 1 + members.filter(x => x.days.size > m.days.size).length : 0;
      sub = n ? `${shortDay(from)}부터 ${shortDay(to)}까지 ${n}일 중 인증한 날의 비율` : '이 기간에는 아직 인증이 없어요';
    }
    return { kind: rep.kind, title: `${label} ${one ? '공부 기록' : rank ? '달성률 순위' : '참여 현황'}`, sub, days, today: today(), members };
  }
  const repName = () => `study-quest-${today()}-${[KINDS[rep.kind], rep.who && M.by[rep.who].name, rep.kind !== 'curr' && SPANS[rep.span]].filter(Boolean).map(x => x.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean).join('-')}`;
  // 순위와 다른 멤버의 파일은 관리자만 만든다.
  const repMids = () => isAdmin() ? M.members : M.active.filter(m => m.id === me()?.mid);
  function report(id) {
    const [kind, who] = id.split(':'), mids = repMids();
    rep = { kind, who: mids.some(m => m.id === who) ? who : '', span: 'week', urls: [] };
    open(`<div class="post"><h2>이미지·PDF 저장</h2><div class="two"><label>내용<select id="rep-kind">${Object.entries(KINDS).filter(([k]) => solo() ? k === 'logs' || k === 'curr' : k !== 'rank' || isAdmin()).map(([k, l]) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label id="rep-whom">멤버<select id="rep-who"></select></label></div>
      <div class="chips" id="rep-spans" role="group" aria-label="기간">${Object.entries(SPANS).map(([k, l]) => `<button data-act="rep-span" data-id="${k}" aria-pressed="${k === rep.span}">${l}</button>`).join('')}</div>
      <div class="shot" id="rep-shot" aria-live="polite"></div>
      <p class="mute">저장이 안 되면 그림을 길게 누르거나, 크롬이나 사파리에서 사이트를 열어 주세요.</p>
      <div class="submit save"><button class="soft" data-act="rep-pdf" disabled>PDF 저장</button><button class="${navigator.canShare ? 'soft' : 'main'}" data-act="rep-img" disabled>이미지 저장</button>${navigator.canShare ? '<button class="main" data-act="rep-send" disabled>공유하기</button>' : ''}<button class="text" data-act="close">닫기</button></div></div>`);
    repKind(kind);
  }
  function repKind(kind) {
    const mids = repMids(), whom = kind === 'logs' || kind === 'curr', every = kind === 'curr' && isAdmin() && !solo();
    rep.kind = kind; if (!whom) rep.who = ''; else if (!rep.who && !every) rep.who = me()?.mid && mids.some(m => m.id === me().mid) ? me().mid : mids[0]?.id || '';
    $('#rep-whom').hidden = !whom || solo(); $('#rep-spans').hidden = kind === 'curr';
    $('#rep-who').innerHTML = `${every ? '<option value="">모두</option>' : ''}${mids.map(m => `<option value="${h(m.id)}" ${m.id === rep.who ? 'selected' : ''}>${h(m.name)}</option>`).join('')}`;
    drawReport();
  }
  async function drawReport() {
    const run = rep.run = {}, box = $('#rep-shot'), keys = $$('[data-act^=rep-]:not([data-act=rep-span])');
    keys.forEach(b => b.disabled = true); box.innerHTML = '<p class="mute">그림을 만드는 중이에요</p>';
    try {
      const data = reportData(), blobs = await REPORT.images(data); if (rep.run !== run) return;
      rep.urls.forEach(u => URL.revokeObjectURL(u)); rep.urls = blobs.map(b => URL.createObjectURL(b)); rep.data = data;
      // 공유 창은 버튼을 누른 순간 바로 열려야 하므로 파일을 미리 만들어 둔다.
      rep.files = blobs.map((b, i) => new File([b], `${repName()}${blobs.length > 1 ? '-' + (i + 1) : ''}.png`, { type: 'image/png' }));
      box.innerHTML = rep.urls.map((u, i) => `<img src="${u}" alt="${h(data.title)} ${i + 1}">`).join(''); box.scrollTop = 0; keys.forEach(b => b.disabled = false);
    } catch { if (rep.run === run) box.innerHTML = '<p class="mute">그림을 만들지 못했어요. 기간을 다시 골라 주세요.</p>'; }
  }
  async function sendReport() {
    if (!navigator.canShare({ files: rep.files })) return toast('이 브라우저에서는 공유할 수 없어요. 이미지 저장을 눌러 주세요');
    try { await navigator.share({ files: rep.files }); } catch (e) { if (e.name !== 'AbortError') toast('공유 창을 열지 못했어요. 이미지 저장을 눌러 주세요'); }
  }

  /* ── WING BOOK ── */
  function openBook(mid) { S.book = mid; S.page = null; S.more = 1; go('book'); }
  function book() {
    const m = M.by[S.book] || mine() || M.active[0];
    if (!m) return `<section class="band"><div class="in">${empty('아직 멤버가 없어요.')}</div></section>`;
    const last = Math.floor(m.total / 10), page = int(S.page ?? last, 0, last), st = stageOf(m.total), next = STAGES[st + 1];
    const slots = Array.from({ length: 10 }, (_, i) => { const n = page * 10 + i, s = m.stickers[n], stg = stageOf(n), fr = s && S.fresh?.rec === s.rec;
      return `<li>${s ? `<span class="stk${fr ? ' new' : ''}" style="--r:${[-7, 5, -3, 8, -5, 6, -8, 3, 7, -4][i]}deg;${fr ? `animation-delay:${Math.max(0, n - Math.max(S.fresh.from, page * 10)) * .16 + .25}s` : ''}" title="${h(s.name)} · ${h(dateName(s.date))}">${wingSvg(stg)}</span>` : ghostSvg(stg)}<small>${n + 1}</small></li>`; }).join('');
    const recs = [...m.recs].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at), shown = recs.slice(0, S.more * 15);
    const sumBy = key => { const o = {}; for (const r of m.recs) { const k = key(r.date); o[k] = (o[k] || 0) + r.wings; } return o; };
    const wk = sumBy(weekKey), mo = sumBy(s => s.slice(0, 7)), now = new Date();
    const weeks = Array.from({ length: 8 }, (_, i) => { const d = plus(monday(now), -7 * i); return [weekName(d), wk[ymd(d)] || 0]; });
    const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); return [`${d.getFullYear()}년 ${d.getMonth() + 1}월`, mo[ymd(d).slice(0, 7)] || 0]; });
    const bars = xs => { const top = Math.max(10, ...xs.map(x => x[1])); return `<ol class="bars">${xs.map(([l, n]) => `<li><span>${l}</span><i><i style="width:${n / top * 100}%"></i></i><b>${n}</b></li>`).join('')}</ol>`; };
    return `<div style="${theme(m.hue)}"><section class="band cover"><div class="in">${picker(m.id, 'book')}
      <div class="bookhead"><div><h1>${h(m.name)}</h1><p>누적 날개 ${wingN(m.total)}개, 지금은 <b>${STAGES[st][1]}</b></p>${canEdit(m.id) ? `<button class="text" data-act="name" data-id="${h(m.id)}">닉네임과 색 바꾸기</button>` : ''}</div>
      <p class="nextup">${next ? `${next[1]}까지 ${wingN(next[0] - m.total)}개<i class="meter"><i style="width:${(m.total - STAGES[st][0]) / (next[0] - STAGES[st][0]) * 100}%"></i></i>` : '모든 날개를 완성했어요'}</p></div>
      <div class="binder"><div class="sheet"><div class="pager"><button class="round" data-act="page" data-id="${page - 1}" ${page ? '' : 'disabled'} aria-label="이전 스티커판">‹</button><p><b>${page + 1}</b>번째 스티커판${page < last ? '<span class="full">완성</span>' : ''}</p><button class="round" data-act="page" data-id="${page + 1}" ${page < last ? '' : 'disabled'} aria-label="다음 스티커판">›</button></div><ol class="slots">${slots}</ol></div></div></div></section>
      <section class="band"><div class="in"><h2>성장 단계</h2><ol class="stages">${STAGES.slice(1).map(([k, n], i) => `<li class="${m.total >= k ? 'on' : ''}">${m.total >= k ? wingSvg(i + 1) : ghostSvg(i + 1)}<strong>${n}</strong><span>${m.total >= k ? '해금 완료' : `날개 ${k}개`}</span></li>`).join('')}</ol></div></section>
      <section class="band tint"><div class="in grow"><div><h2>주간 성장</h2>${bars(weeks)}</div><div><h2>월간 성장</h2>${bars(months)}</div></div></section>
      <section class="band"><div class="in"><div class="head"><h2>날짜별 기록</h2>${recs.length && canEdit(m.id) ? `<button class="soft" data-act="report" data-id="logs:${h(m.id)}">이미지·PDF 저장</button>` : ''}</div>${recs.length ? `<div class="feed">${shown.map(r => recCard(m, r)).join('')}</div>${recs.length > shown.length ? '<p class="center"><button class="soft" data-act="more">이전 기록 더 보기</button></p>' : ''}` : empty('아직 기록이 없어요.', canEdit(m.id) ? '<button class="main" data-act="go" data-id="quest">첫 날개 붙이기</button>' : '')}</div></section></div>`;
  }

  /* ── CURRICULUM ── */
  const CF = [['grade', '학년', 40], ['exam', '수험 유형', 60], ['major', '희망 학과', 60], ['pass', '이용 중인 인강 패스', 80]];
  const SF = [['subject', '과목', 60], ['teacher', '강사', 60], ['course', '강좌명', 120], ['book', '교재명', 120], ['memo', '메모', 200]];
  const curPath = m => m.uid && D()['curr/' + m.uid] ? 'curr/' + m.uid : 'curr/' + m.id;
  function curriculum() {
    const m = M.by[S.cur] || mine() || M.active[0];
    if (!m) return `<section class="band"><div class="in">${empty('아직 멤버가 없어요.')}</div></section>`;
    if (S.c?.mid === m.id) return curForm(m);
    const c = D()[curPath(m)], subs = Array.isArray(c?.subjects) ? c.subjects : [];
    const facts = c ? CF.map(([k, l]) => [l, k === 'pass' && c.solo ? [c.pass, '독학'].filter(Boolean).join(', ') : c[k]]).filter(f => f[1]) : [];
    return `<div style="${theme(m.hue)}"><section class="band cover"><div class="in">${picker(m.id, 'cur')}<div class="bookhead"><div><h1>${h(m.name)}</h1><p>인강과 과목별 공부 계획</p></div>${canEdit(m.id) ? `<button class="main" data-act="c-edit">${c ? '수정하기' : '커리큘럼 쓰기'}</button>${c ? `<button class="soft" data-act="report" data-id="curr:${h(m.id)}">이미지·PDF 저장</button>` : ''}` : ''}</div>
      ${facts.length ? `<dl class="facts">${facts.map(([l, v]) => `<div><dt>${l}</dt><dd>${h(v)}</dd></div>`).join('')}</dl>` : ''}</div></section>
      <section class="band"><div class="in">${c ? `<h2>과목별 계획</h2><ul class="subs">${subs.map(s => { const p = int(s.progress, 0, 100, 0); return `<li><strong>${h(s.subject || '과목')}</strong><div><b>${h([s.teacher, s.course].filter(Boolean).join(' '))}</b>${s.book ? `<span>교재 ${h(s.book)}</span>` : ''}${s.memo ? `<span>${h(s.memo)}</span>` : ''}</div><p><i class="meter"><i style="width:${p}%"></i></i>${p}%</p></li>`; }).join('') || '<li class="mute">등록된 과목이 없어요.</li>'}</ul>
      ${c.goal || c.worry ? `<div class="grow words">${c.goal ? `<div><h2>겨울방학 목표</h2><p>${h(c.goal)}</p></div>` : ''}${c.worry ? `<div><h2>고민</h2><p>${h(c.worry)}</p></div>` : ''}</div>` : ''}` : empty('아직 작성한 커리큘럼이 없어요.')}</div></section></div>`;
  }
  function curForm(m) {
    const c = S.c.data;
    return `<section class="band" style="${theme(m.hue)}"><form class="in" id="cform"><h1>${h(m.name)}의 커리큘럼</h1><div class="four">${CF.map(([k, l, n]) => `<label>${l}<input id="c-${k}" data-c="${k}" maxlength="${n}" value="${h(c[k])}"></label>`).join('')}</div>
      <label class="check"><input type="checkbox" id="c-solo" data-c="solo" ${c.solo ? 'checked' : ''}>인강 없이 독학해요</label>
      <h2>과목</h2>${c.subjects.map((s, i) => `<fieldset class="subrow"><legend>${h(s.subject || `과목 ${i + 1}`)}</legend>${SF.map(([k, l, n]) => `<label>${l}<input id="c-${i}-${k}" data-ci="${i}" data-c="${k}" maxlength="${n}" value="${h(s[k])}"></label>`).join('')}<label>학습 진행률 <output>${int(s.progress, 0, 100, 0)}%</output><input type="range" id="c-${i}-progress" min="0" max="100" step="5" data-ci="${i}" data-c="progress" value="${int(s.progress, 0, 100, 0)}"></label><button type="button" class="text" data-act="c-del" data-id="${i}">과목 삭제</button></fieldset>`).join('')}
      <button type="button" class="soft" data-act="c-add">과목 추가</button>
      <div class="two gap"><label>겨울방학 공부 목표<textarea id="c-goal" data-c="goal" rows="4" maxlength="2000">${h(c.goal)}</textarea></label><label>커리큘럼 관련 고민<textarea id="c-worry" data-c="worry" rows="4" maxlength="2000">${h(c.worry)}</textarea></label></div>
      <div class="submit"><button type="button" class="soft" data-act="c-cancel">취소</button><button class="main" id="c-save">저장하기</button></div></form></section>`;
  }

  /* ── ADMIN ── */
  const TABS = { members: '멤버', missions: '미션', grant: '날개 지급', records: '인증 기록', notices: '공지', backup: '백업' };
  function admin() {
    if (!isAdmin()) return `<section class="band"><div class="in">${empty('관리자만 볼 수 있는 페이지예요.')}</div></section>`;
    const body = {
      members() {
        const claims = list('claims', (a, b) => (a.at || 0) - (b.at || 0)).filter(c => M.by[c.mid] && !M.members.some(m => m.uid === c.id));
        return `${claims.length ? `<div class="ask"><h2>연결 요청</h2><p>멤버가 단톡방에서 알려 준 확인 번호와 같을 때만 승인해 주세요.</p>${claims.map(c => `<div class="row"><strong>${h(M.by[c.mid].name)}</strong><span>확인 번호 <b>${h(c.pin)}</b></span><button class="main" data-act="claim-ok" data-id="${h(c.id)}">승인</button><button class="text" data-act="claim-no" data-id="${h(c.id)}">거절</button></div>`).join('')}</div>` : ''}
        <div class="head"><h2>멤버 ${M.active.length}명</h2><button class="main" data-act="member-new">멤버 추가</button></div>
        <div class="rows">${M.members.map(m => `<div class="row${m.active === false ? ' off' : ''}" style="${theme(m.hue)}">${wingSvg(stageOf(m.total))}<strong>${h(m.name)}</strong><span>${m.active === false ? '숨김' : m.admin ? '관리자' : STORE.mode === 'artifact' ? m.uid ? '연결됨' : '미연결' : ''}</span><button class="text" data-act="name" data-id="${h(m.id)}">수정</button>${STORE.invite ? `<button class="text" data-act="invite" data-id="${h(m.id)}">초대 코드 발급</button>` : m.uid && !m.admin ? `<button class="text" data-act="unlink" data-id="${h(m.id)}">연결 해제</button>` : ''}${m.admin ? '' : `<button class="text" data-act="member-off" data-id="${h(m.id)}">${m.active === false ? '다시 보이기' : '숨기기'}</button>`}</div>`).join('')}</div>`; },
      missions: () => `<div class="head"><h2>미션과 날개 보상</h2><button class="main" data-act="mission" data-id="">미션 추가</button></div><p class="mute">보상을 바꾸면 이후 인증부터 적용돼요.</p>${Object.entries(CATS).map(([c, [t]]) => `<h3>${t}</h3><div class="rows">${M.missions.filter(x => x.cat === c).map(x => `<div class="row${x.active === false ? ' off' : ''}"><strong>${h(x.name)}</strong><span>날개 ${int(x.wings, 0, 20)}개${x.active === false ? ', 숨김' : ''}</span><button class="text" data-act="mission" data-id="${h(x.id)}">수정</button><button class="text" data-act="mission-off" data-id="${h(x.id)}">${x.active === false ? '다시 보이기' : '숨기기'}</button></div>`).join('')}</div>`).join('')}`,
      grant() { const gs = M.members.flatMap(m => m.recs.filter(r => r.kind === 'grant').map(r => [m, r])).sort((a, b) => b[1].at - a[1].at);
        return `<div class="head"><h2>날개 직접 지급</h2><button class="main" data-act="grant">날개 지급</button></div>${gs.length ? `<div class="rows">${gs.map(([m, r]) => `<div class="row">${pill(m)}<strong>${h(r.reason || '관리자 지급')}</strong><span>${h(dateName(r.date))}, 날개 ${r.wings}개</span><button class="text" data-act="rec-del" data-id="${h(r.path)}">지급 취소</button></div>`).join('')}</div>` : empty('직접 지급한 날개가 없어요.')}`; },
      records() { const rs = M.members.filter(m => !S.aMid || m.id === S.aMid).flatMap(m => m.recs.filter(r => r.kind !== 'grant' && (!S.aDate || r.date === S.aDate)).map(r => [m, r])).sort((a, b) => a[1].date < b[1].date ? 1 : a[1].date > b[1].date ? -1 : b[1].at - a[1].at);
        return `<div class="head"><h2>날짜별 인증 현황</h2><button class="main" data-act="report" data-id="${S.aMid ? 'logs:' + h(S.aMid) : 'status:'}">이미지·PDF 저장</button></div><div class="two filter"><label>날짜<input type="date" id="a-date" data-a="aDate" value="${h(S.aDate)}"></label><label>멤버<select id="a-mid" data-a="aMid"><option value="">전체 멤버</option>${M.members.map(m => `<option value="${h(m.id)}" ${m.id === S.aMid ? 'selected' : ''}>${h(m.name)}</option>`).join('')}</select></label><button class="soft" data-act="a-all">전체 날짜</button></div>
        ${S.aDate ? `<div class="status">${M.active.map(m => `<span style="${theme(m.hue)}" class="${m.recs.some(r => r.kind !== 'grant' && r.date === S.aDate) ? 'on' : ''}">${h(m.name)}</span>`).join('')}</div><p class="mute">색이 채워진 멤버가 이날 인증한 멤버예요.</p>` : ''}
        ${rs.length ? `<div class="feed">${rs.slice(0, 100).map(([m, r]) => recCard(m, r, 1)).join('')}</div>${rs.length > 100 ? '<p class="mute">최근 100건을 보여 주고 있어요. 날짜나 멤버로 좁혀 보세요.</p>' : ''}` : empty('해당하는 인증 기록이 없어요.')}`; },
      notices: () => `<div class="head"><h2>공지</h2><button class="main" data-act="notice-new">공지 쓰기</button></div><div class="rows">${list('notices', (a, b) => (b.at || 0) - (a.at || 0)).map(n => `<div class="row"><strong>${h(n.title)}</strong><span>${h(dateName(ymd(new Date(Number(n.at) || 0))))}</span><button class="text" data-act="notice-edit" data-id="${h(n.id)}">수정</button><button class="text" data-act="notice-del" data-id="${h(n.id)}">삭제</button></div>`).join('') || empty('등록된 공지가 없어요.')}</div>`,
      backup: () => `<h2>데이터 백업</h2><div class="cards"><div><h3>이미지와 PDF</h3><p>참여 현황, 달성률 순위, 멤버별 기록, 커리큘럼을 휴대폰에서 바로 보고 공유할 수 있어요.</p><button class="main" data-act="report" data-id="status:">이미지·PDF 저장</button></div><div><h3>전체 백업</h3><p>사이트를 되돌릴 때 쓰는 파일이에요. 휴대폰에서 열어 보는 용도는 아니에요.</p><button class="soft" data-act="out-json">백업 파일 저장</button></div><div><h3>인증 기록 표</h3><p>엑셀이나 구글 시트 앱이 있어야 열려요.</p><button class="soft" data-act="out-csv">CSV로 내보내기</button></div><div><h3>백업 불러오기</h3><p>같은 항목은 백업 파일의 내용으로 바뀌어요.</p><label class="soft file">파일 선택<input type="file" id="in-json" accept=".json,application/json"></label></div></div>`
    };
    if (solo()) { body.members = body.backup = keepPanel; if (S.tab !== 'missions') S.tab = 'backup'; }
    return `<section class="band"><div class="in"><h1>${solo() ? '설정' : '관리자'}</h1><div class="scroll chips tabs">${Object.entries(TABS).filter(([k]) => !solo() || k === 'missions' || k === 'backup').map(([k, l]) => `<button data-act="tab" data-id="${k}" aria-pressed="${k === S.tab}">${l}</button>`).join('')}</div><div class="panel">${(body[S.tab] || body.members)()}</div></div></section>`;
  }

  /* ── 이 기기에만 저장할 때: 시작 화면과 백업 안내 ── */
  const KAKAO = /KAKAOTALK/i.test(navigator.userAgent);
  const lastBackup = () => { try { return Number(localStorage.getItem('sq-backup')) || 0; } catch { return 0; } };
  const pickFile = l => `<label class="soft file">${l}<input type="file" id="in-json"></label>`;
  const outside = () => `<a class="main go-out" href="kakaotalk://web/openExternal?url=${encodeURIComponent(location.origin + location.pathname + (/^#give=/.test(location.hash) ? location.hash : ''))}">다른 브라우저로 열기</a>`;
  // 새 주소(config.js의 home)가 정해지면, 예전 주소에서는 기록을 새 주소로 옮기게 안내한다.
  const HOME = window.SQ_CONFIG?.home, away = HOME && /\.github\.io$/.test(location.hostname) && !HOME.startsWith(location.origin);
  async function moveLink() {
    const docs = Object.fromEntries(Object.entries(D()).filter(([p]) => !p.startsWith('claims/')));
    const buf = new Uint8Array(await new Response(new Blob([JSON.stringify({ app: 'study-quest', docs })]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode(...buf.subarray(i, i + 8192));
    return HOME + '#give=' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function keepNote() {
    if (away) return `<section class="band notice"><div class="in"><h2>새 주소</h2><p>STUDY QUEST 주소가 바뀌었어요. 지금 기록을 새 주소로 옮겨 주세요.</p><button class="main" data-act="move">기록 옮기기</button></div></section>`;
    const recs = mine()?.recs.length || 0, at = lastBackup(), old = Date.now() - at > 7 * 864e5;
    if (KAKAO) return `<section class="band notice"><div class="in"><h2>안내</h2><p>카톡 안에서 쓴 기록은 다른 브라우저에서 안 보여요.</p>${outside()}</div></section>`;
    return recs && old ? `<section class="band notice"><div class="in"><h2>백업</h2><p>기록이 이 기기에만 있어요. ${at ? '백업한 지 일주일이 지났어요.' : '백업 파일을 만들어 두세요.'}</p><button class="soft" data-act="out-json">백업하기</button></div></section>` : '';
  }
  const keepPanel = () => `<h2>기록 보관</h2><p class="mute">기록은 이 기기의 브라우저에만 저장돼요. 브라우저 데이터를 지우거나 휴대폰을 바꾸면 사라지니 백업 파일을 만들어 두세요.</p><div class="cards"><div><h3>백업 파일 만들기</h3><p>${lastBackup() ? `마지막 백업은 ${h(dateName(ymd(new Date(lastBackup()))))}이에요.` : '아직 백업한 적이 없어요.'}</p><button class="main" data-act="out-json">백업하기</button></div><div><h3>기록 불러오기</h3><p>백업 파일이나 전달받은 예전 기록 파일을 지금 기록에 합쳐요.</p><div class="go">${pickFile('파일 선택')}<button class="soft" data-act="give">링크 붙여 넣기</button></div></div><div><h3>이미지와 PDF</h3><p>공부 기록과 커리큘럼을 휴대폰에서 바로 보고 공유할 수 있어요.</p><button class="soft" data-act="report" data-id="logs:me">이미지·PDF 저장</button></div><div><h3>인증 기록 표</h3><p>엑셀이나 구글 시트 앱이 있어야 열려요.</p><button class="soft" data-act="out-csv">CSV로 내보내기</button></div></div>`;
  const welcome = () => `<section class="hero login"><div class="in"><div class="say">${wingSvg(1)}<h1>STUDY QUEST</h1><p class="slogan">Little steps, little wings.</p>${KAKAO ? `<form><p>카톡 안에서는 기록이 따로 저장돼요. 쓰던 브라우저에서 열어 주세요.</p>${outside()}<p class="mute">버튼이 안 되면 카톡 메뉴에서 '다른 브라우저로 열기'를 눌러 주세요.</p></form>` : `<form id="begin"><label>닉네임<input id="nick" autocomplete="off" maxlength="40" required></label><button class="main">시작하기</button><p class="mute">기록은 이 기기에만 저장돼요.</p></form><div class="again"><p>예전 기록이 있나요?</p><div class="go"><button class="soft" data-act="give">링크 붙여 넣기</button>${pickFile('파일 불러오기')}</div></div>`}</div></div></section>`;
  // 기록 파일을 이 기기에 합친다. 여러 명이 담긴 파일이면 누구의 기록인지 고른다.
  function adoptFile(j) {
    const docs = Object.fromEntries(Object.entries(j.docs).filter(([p, d]) => /^((members|missions|profiles|curr|adminlogs)\/[\w.~:@+-]+|logs\/[\w.~:@+-]+\/items\/[\w.~:@+-]+)$/.test(p) && d && typeof d === 'object'));
    const ids = Object.keys(docs).filter(p => p.startsWith('members/')).map(p => p.slice(8));
    const take = mid => { try { const n = STORE.adopt(docs, mid); if (n == null) { toast('이 파일에서 기록을 찾지 못했어요'); return false; } render(true); toast(n ? `기록 ${n}개를 가져왔어요` : '새로 가져올 기록이 없어요'); } catch (e) { toast(e.message); return false; } };
    if (ids.length === 1) return take(ids[0]);
    if (!ids.length) return toast('이 파일에서 기록을 찾지 못했어요');
    form('누구의 기록인가요?', [{ k: 'mid', l: '닉네임', v: '', opts: ids.map(i => [i, docs['profiles/' + i]?.name || docs['members/' + i].name || i]) }], f => take(f.mid), '가져오기');
  }

  // 기록 링크: 주소의 # 뒤에 압축한 기록이 들어 있다. # 뒤는 서버로 전송되지 않는다.
  async function openGift(link) {
    const z = /#give=([\w-]+)/.exec(link)?.[1]; if (!z || !solo() || KAKAO) return !!z;
    let j; try {
      const bytes = Uint8Array.from(atob(z.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      j = JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()); if (j.app !== 'study-quest' || !j.docs) throw 0;
    } catch { toast(window.DecompressionStream ? '기록 링크가 잘렸어요. 링크 전체를 다시 복사해 주세요' : '이 브라우저에서는 링크를 열 수 없어요. 브라우저를 업데이트해 주세요'); return true; }
    const name = Object.entries(j.docs).filter(([p]) => /^(profiles|members)\//.test(p)).sort().at(-1)?.[1].name || '';
    form('예전 기록 가져오기', [{ html: `<p>${h(name)} 님의 기록을 이 기기에 저장할까요?</p>` }], () => { const done = adoptFile(j); if (done !== false && location.hash.startsWith('#give=')) history.replaceState(null, '', '#' + S.view); return done; }, '저장하기');
    return true;
  }

  /* ── 접속 안내 ── */
  function gate() {
    if (STORE.state !== 'live') return `<div class="gate"><h1>연결을 기다리고 있어요</h1><p>저장소와 연결되면 인증할 수 있어요.</p></div>`;
    if (me()?.readonly) return `<div class="gate"><h1>지금은 보기만 할 수 있어요</h1><p>인증하려면 관리자에게 이 사이트의 편집자 초대를 요청해 주세요.</p></div>`;
    const c = D()['claims/' + me()?.key];
    if (c && M.by[c.mid]) return `<div class="gate"><h1>관리자 승인을 기다리고 있어요</h1><p>${h(M.by[c.mid].name)} 님의 확인 번호를 단톡방에서 관리자에게 알려 주세요.</p><p class="pin">${h(c.pin)}</p><button class="text" data-act="claim-cancel">닉네임 다시 고르기</button></div>`;
    return `<div class="gate"><h1>내 닉네임을 골라 주세요</h1><p>관리자가 승인하면 내 스티커북에 기록할 수 있어요.</p><div class="chips wrap">${M.active.filter(m => !m.uid && !m.admin).map(m => `<button data-act="claim" data-id="${h(m.id)}" style="${theme(m.hue)}">${h(m.name)}</button>`).join('')}</div></div>`;
  }
  const NOTE = {
    login: () => solo() ? welcome() : `<section class="hero login"><div class="in"><div class="say">${wingSvg(1)}<h1>STUDY QUEST</h1><p class="slogan">Little steps, little wings.</p><form id="login"><label>초대 코드<input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label><button class="main">들어가기</button><p id="loginmsg" role="alert"></p></form></div></div></section>`,
    nodb: () => `<section class="band"><div class="in"><div class="gate"><h1>저장소를 열 수 없어요</h1><p>Claude에 로그인한 뒤 초대받은 계정으로 다시 열어 주세요.</p></div></div></section>`
  };

  /* ── 그리기 ── */
  const VIEWS = { home: ['HOME', home], quest: ['QUEST', quest], book: ['WING BOOK', book], curriculum: ['CURRICULUM', curriculum], admin: ['ADMIN', admin] };
  let stale = false, held = 0;
  const typing = () => { const a = document.activeElement; return a && $('#main').contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox'; };
  function render(force) {
    if (!force && (typing() || S.fresh || held)) { compute(); sync(); stale = true; return; }
    stale = false; compute(); sync();
    const main = $('#main'), a = document.activeElement, fid = a && main.contains(a) ? a.id : '', sx = $$('.scroll', main).map(e => e.scrollLeft);
    const wait = STORE.state === 'loading' || (STORE.state === 'slow' && !M.members.length);
    $('#nav').innerHTML = NOTE[STORE.state] ? '' : Object.entries(VIEWS).filter(([k]) => k !== 'admin' || isAdmin()).map(([k, [l]]) => `<a href="#${k}" ${k === S.view ? 'aria-current="page"' : ''}>${k === 'admin' && solo() ? '설정' : l}</a>`).join('');
    $('#who').innerHTML = me() && !NOTE[STORE.state] ? mine() ? `<button data-act="book" data-id="${h(mine().id)}" style="${theme(mine().hue)}">${h(mine().name)}</button>${STORE.logout ? '<button class="text" data-act="logout">나가기</button>' : ''}` : me().admin ? '' : '<button data-act="go" data-id="quest">닉네임 연결</button>' : '';
    main.innerHTML = NOTE[STORE.state] ? NOTE[STORE.state]() : wait ? `<p class="loading">${STORE.state === 'slow' ? '연결이 늦어지고 있어요. 네트워크를 확인해 주세요' : '스티커북을 펼치는 중이에요'}</p>` : VIEWS[S.view][1]();
    $$('.scroll', main).forEach((e, i) => { e.scrollLeft = sx[i] || 0; if (!sx.length) { const p = $('[aria-pressed=true]', e); if (p) e.scrollLeft = p.offsetLeft - e.offsetLeft - 40; } });
    if (fid) document.getElementById(fid)?.focus({ preventScroll: true });
  }
  function sync() { $('#sync').textContent = { live: solo() ? '이 기기에만 저장돼요' : '공동 저장소에 연결됨', slow: '연결을 기다리고 있어요', lost: '연결이 끊겼어요. 새로고침해 주세요' }[STORE.state] || ''; $('#sync').dataset.s = STORE.state; }
  function go(v) { $('#toast').className = ''; if (v !== 'quest' && S.q?.path) S.q = null; S.view = VIEWS[v] ? v : 'home'; if (location.hash.slice(1) !== S.view) history.replaceState(null, '', '#' + S.view); render(true); scrollTo(0, 0); }
  let tt; function toast(t, undo) { const el = $('#toast'); el.textContent = t; if (undo) { const b = document.createElement('button'); b.textContent = '되돌리기'; b.onclick = () => { el.className = ''; undo(); }; el.append(b); } if ($('#dlg').open) $('#dlg').append(el); else document.body.append(el); el.className = 'on'; clearTimeout(tt); tt = setTimeout(() => el.className = '', undo ? 8000 : 3200); }
  let busy = false;
  async function save(ops, ok) {
    if (busy) return false; busy = true; document.body.classList.add('busy');
    const old = ops.map(o => [o.path, D()[o.path]]);
    try {
      await STORE.write(ops);
      STORE.docs = { ...STORE.docs }; for (const o of ops) o.data ? STORE.docs[o.path] = o.data : delete STORE.docs[o.path];
      compute(); if (ok) toast(ok); return old;
    } catch (e) { toast(e.message || '저장하지 못했어요'); return false; }
    finally { busy = false; document.body.classList.remove('busy'); }
  }
  async function remove(path, msg) {
    const d = D()[path]; if (!d || !await save([{ path }])) return;
    render(true); toast(msg, async () => { if (await save([{ path, data: d }], '되돌렸어요')) render(true); });
  }
  const open = html => { $('#dlg').innerHTML = html; if (!$('#dlg').open) $('#dlg').showModal(); };
  const close = () => { document.body.append($('#toast')); $('#dlg').close(); };
  let onForm;
  function form(title, fields, fn, btn = '저장하기') {
    open(`<form id="dform"><h2>${title}</h2>${fields.map(f => f.html || `<label>${f.l}${f.opts ? `<select id="d-${f.k}" name="${f.k}">${f.opts.map(([v, l]) => `<option value="${h(v)}" ${v === f.v ? 'selected' : ''}>${h(l)}</option>`).join('')}</select>` : f.rows ? `<textarea id="d-${f.k}" name="${f.k}" rows="${f.rows}" maxlength="2000">${h(f.v)}</textarea>` : `<input id="d-${f.k}" name="${f.k}" type="${f.t || 'text'}" ${f.t === 'number' ? `min="${f.min}" max="${f.max}" inputmode="numeric"` : f.k === 'link' ? '' : 'maxlength="80"'} ${f.opt ? '' : 'required'} value="${h(f.v)}">`}</label>`).join('')}<div class="submit"><button type="button" class="soft" data-act="close">취소</button><button class="main">${btn}</button></div></form>`);
    onForm = fn;
  }
  const hues = v => ({ html: `<fieldset class="hues"><legend>테마 색</legend>${HUES.map((x, i) => `<label style="${theme(x)}"><input type="radio" name="hue" id="d-hue-${i}" value="${x}" ${x === int(v, 0, 360) ? 'checked' : ''} aria-label="색 ${i + 1}"><i></i></label>`).join('')}</fieldset>` });
  const strip = m => { const o = { ...D()['members/' + m] }; return o; };

  /* ── 내보내기 ── */
  async function download(filename, text, type) {
    try {
      const blob = new Blob([text], { type });
      if (STORE.mode === 'artifact') { const d = await claude.use('downloads'); if (!d) return toast('이 화면에서는 파일을 저장할 수 없어요'); await d.save({ filename, data: blob }); }
      else if (/iPhone|iPad|iPod/.test(navigator.userAgent) && type === 'application/json' && navigator.canShare?.({ files: [new File([blob], filename, { type })] })) await navigator.share({ files: [new File([blob], filename, { type })] });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
      return true;
    } catch { toast('파일 저장이 취소되었어요'); }
  }
  const csv = () => { const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
    const rows = [['닉네임', '날짜', '과목', '공부 목표', '공부 내용 및 분량', '오답 및 복습', '성찰', '미션', '날개']];
    for (const m of M.members) for (const r of m.recs) rows.push([m.name, r.date, ...FIELDS.map(([k]) => r[k]), r.items.map(q => q.name + (q.note ? ` (${q.note})` : '')).join(', '), r.wings]);
    return '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n'); };
  async function restore(file) {
    let docs; try { const j = JSON.parse(await file.text()); if (j.app !== 'study-quest' || !j.docs || typeof j.docs !== 'object') throw 0; if (solo()) return adoptFile(j); docs = j.docs; } catch { return toast('STUDY QUEST 백업 파일이 아니에요'); }
    const uids = {}; for (const [p, d] of Object.entries(docs)) if (p.startsWith('members/') && d.uid) uids[d.uid] = p.slice(8);
    const ops = [];
    for (const [p, d] of Object.entries(docs)) {
      if (!/^((members|missions|notices|profiles|curr|adminlogs)\/[\w.~:@+-]+|logs\/[\w.~:@+-]+\/items\/[\w.~:@+-]+)$/.test(p) || !d || typeof d !== 'object') continue;
      let path = p, data = d;
      if (STORE.mode === 'supabase') { const s = p.split('/'); if (/^(logs|profiles|curr)$/.test(s[0]) && uids[s[1]]) { s[1] = uids[s[1]]; path = s.join('/'); } if (s[0] === 'members') { data = { ...d }; delete data.uid; } if (s[0] === 'adminlogs' && d.kind !== 'grant' && d.mid) path = `logs/${d.mid}/items/${s[1]}`; }
      if (JSON.stringify(D()[path]) !== JSON.stringify(data)) ops.push({ path, data });
    }
    if (!ops.length) return toast('이미 백업 파일과 같은 상태예요');
    form('백업 불러오기', [{ html: `<p>${ops.length}개 항목을 백업 파일의 내용으로 바꿔요. 파일에 없는 기록은 그대로 남아요.</p>` }], async () => { for (let i = 0; i < ops.length; i += 100) if (!await save(ops.slice(i, i + 100))) return false; toast('백업을 불러왔어요'); }, '불러오기');
  }

  /* ── 동작 ── */
  const ACT = {
    go: id => go(id), book: id => openBook(id), close,
    page: id => { S.page = +id; render(true); }, more: () => { S.more++; render(true); },
    cur: id => { S.cur = id; render(true); },
    'sp-add': id => { S.q.touched = 1; S.q.specials.push({ id, note: '' }); render(true); $(`#sp-${S.q.specials.length - 1}`)?.focus(); },
    'sp-del': id => { S.q.specials.splice(+id, 1); render(true); },
    'q-cancel': () => { const b = S.q.mid; S.q = null; openBook(b); },
    'rec-edit': path => { const m = M.members.find(x => x.recs.some(r => r.path === path)), r = m?.recs.find(r => r.path === path); if (!r) return;
      const qs = Array.isArray(r.quests) ? r.quests : [], sp = q => (M.missions.find(x => x.id === q.id)?.cat || q.cat) === 'special';
      S.q = { mid: m.id, date: r.date, path, touched: 1, text: Object.fromEntries(FIELDS.map(([k]) => [k, r[k] || ''])), picks: qs.filter(q => !sp(q)).map(q => q.id), specials: qs.filter(sp).map(q => ({ id: q.id, note: q.note || '' })), old: Object.fromEntries(qs.map(q => [q.id, int(q.w, 0, 20)])) }; go('quest'); },
    'rec-del': path => remove(path, '삭제했어요. 날개 개수에도 반영됐어요'),
    'c-edit': () => { const m = M.by[S.cur] || mine() || M.active[0], c = D()[curPath(m)]; S.cur = m.id; S.c = { mid: m.id, data: JSON.parse(JSON.stringify({ ...c, subjects: Array.isArray(c?.subjects) && c.subjects.length ? c.subjects : [{}] })) }; render(true); scrollTo(0, 0); },
    'c-add': () => { S.c.data.subjects.push({}); render(true); $(`#c-${S.c.data.subjects.length - 1}-subject`)?.focus(); },
    'c-del': i => { S.c.data.subjects.splice(+i, 1); render(true); },
    'c-cancel': () => { S.c = null; render(true); },
    tab: id => { S.tab = id; render(true); }, 'a-all': () => { S.aDate = ''; render(true); },
    name: id => { const m = M.by[id]; form('닉네임과 색', [{ k: 'name', l: '닉네임', v: m.name }, hues(m.hue)], f => { const name = f.name.trim(), hue = +f.hue || m.hue, at = Date.now(); if (!name) return false;
      return save([isAdmin() ? { path: 'members/' + id, data: { ...strip(id), name, hue, nameAt: at } } : { path: 'profiles/' + me().key, data: { name, hue, at } }], '저장했어요'); }); },
    'member-new': () => form('멤버 추가', [{ k: 'name', l: '닉네임', v: '' }, hues(HUES[M.members.length % HUES.length])], f => f.name.trim() ? save([{ path: 'members/' + newId(), data: { name: f.name.trim(), hue: +f.hue || 258, order: Math.max(0, ...M.members.map(m => m.order || 0)) + 1, active: true } }], '스티커북을 만들었어요') : false),
    'member-off': async id => { if (await save([{ path: 'members/' + id, data: { ...strip(id), active: M.by[id].active === false } }])) render(true); },
    unlink: async id => { const d = strip(id), u = d.uid; delete d.uid; if (await save([{ path: 'members/' + id, data: d }, { path: 'claims/' + u }])) { render(true); toast('연결을 해제했어요', async () => { if (await save([{ path: 'members/' + id, data: { ...d, uid: u } }], '되돌렸어요')) render(true); }); } },
    claim: async id => { if (await save([{ path: 'claims/' + me().key, data: { mid: id, pin: String(1000 + Math.floor(Math.random() * 9000)), at: Date.now() } }])) render(true); },
    'claim-cancel': async () => { if (await save([{ path: 'claims/' + me().key }])) render(true); },
    'claim-ok': async id => { const c = D()['claims/' + id]; if (M.by[c.mid].uid) return toast('이미 다른 계정과 연결된 닉네임이에요'); if (await save([{ path: 'members/' + c.mid, data: { ...strip(c.mid), uid: id } }], '연결했어요')) render(true); },
    'claim-no': async id => { if (await save([{ path: 'claims/' + id }], '거절했어요')) render(true); },
    invite: async id => { try { const r = await STORE.invite(id); open(`<div class="unlock"><h2>${h(M.by[id].name)} 님의 초대 코드</h2><p class="pin">${h(r.code)}</p><p>본인에게만 보내 주세요. 새로 발급하면 이전 코드는 쓸 수 없어요.</p><button class="soft" data-act="copy" data-id="${h(r.code)}">코드 복사</button> <button class="main" data-act="close">닫기</button></div>`); } catch (e) { toast(e.message); } },
    copy: async t => { try { await navigator.clipboard.writeText(t); toast('복사했어요'); } catch { toast('코드를 길게 눌러 복사해 주세요'); } },
    share: path => share(path), slot: x => pickSlot(x), 'post-copy': () => copyPost(),
    'post-send': () => navigator.share({ text: $('#post-text').value }).catch(e => { if (e.name !== 'AbortError') toast('공유 창을 열지 못했어요. 복사하기를 눌러 주세요'); }),
    report: id => report(id), 'rep-send': () => sendReport(),
    'rep-span': k => { rep.span = k; $$('[data-act=rep-span]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === k)); drawReport(); },
    'rep-img': () => rep.files.forEach((f, i) => setTimeout(() => download(f.name, f, f.type), i * 400)),
    'rep-pdf': async () => { try { await download(repName() + '.pdf', await REPORT.pdf(rep.data), 'application/pdf'); } catch { toast('PDF를 만들지 못했어요'); } },
    move: async () => {
      let link; try { link = await moveLink(); } catch { return toast('이 브라우저에서는 옮길 수 없어요. 설정에서 백업한 뒤 새 주소에서 불러와 주세요'); }
      open(`<div class="post"><h2>기록 옮기기</h2><p>새 주소에서 '저장하기'를 누르면 끝나요.</p><p class="mute">새 주소를 홈 화면에 설치했다면 링크를 복사해서, 설치한 앱의 '링크 붙여 넣기'에 넣어 주세요.</p><div class="submit"><button class="soft" data-act="copy" data-id="${h(link)}">링크 복사</button><a class="main" href="${h(link)}">새 주소로 가기</a></div></div>`);
    },
    give: () => form('기록 링크 붙여 넣기', [{ k: 'link', l: '받은 링크', v: '' }], async f => { if (!await openGift(f.link)) toast('기록 링크가 아니에요'); return false; }, '확인'),
    logout: () => STORE.logout(),
    mission: id => { const x = M.missions.find(m => m.id === id); form(id ? '미션 수정' : '미션 추가', [{ k: 'name', l: '미션 이름', v: x?.name }, { k: 'cat', l: '종류', v: x?.cat || 'daily', opts: Object.entries(CATS).map(([k, [t]]) => [k, t]) }, { k: 'wings', l: '날개 개수', t: 'number', min: 1, max: 20, v: x?.wings ?? 1 }],
      f => f.name.trim() ? save([{ path: 'missions/' + (id || newId()), data: { ...D()['missions/' + id], name: f.name.trim(), cat: f.cat, wings: int(f.wings, 1, 20), order: x?.order ?? Math.max(0, ...M.missions.map(m => m.order || 0)) + 1, active: x?.active ?? true } }], '저장했어요') : false); },
    'mission-off': async id => { const d = D()['missions/' + id]; if (await save([{ path: 'missions/' + id, data: { ...d, active: d.active === false } }])) render(true); },
    grant: () => form('날개 지급', [{ k: 'mid', l: '멤버', v: '', opts: M.active.map(m => [m.id, m.name]) }, { k: 'n', l: '날개 개수', t: 'number', min: 1, max: 100, v: 1 }, { k: 'reason', l: '사유', v: '', opt: 1 }], f => save([{ path: 'adminlogs/' + newId(), data: { kind: 'grant', mid: f.mid, n: int(f.n, 1, 100), reason: f.reason.trim(), date: today(), at: Date.now() } }], '날개를 지급했어요'), '지급하기'),
    'notice-new': () => notice(), 'notice-edit': id => notice(id), 'notice-del': id => remove('notices/' + id, '공지를 삭제했어요'),
    'out-json': async () => { if (await saveBackup() && solo()) { try { localStorage.setItem('sq-backup', Date.now()); } catch {} render(true); toast('백업 파일을 만들었어요. 안전한 곳에 보관해 주세요'); } },
    'out-csv': () => download(`study-quest-${today()}.csv`, csv(), 'text/csv')
  };
  const saveBackup = () => download(`study-quest-${today()}.json`, JSON.stringify({ app: 'study-quest', savedAt: new Date().toISOString(), docs: D() }, null, 1), 'application/json');
  const notice = id => { const n = D()['notices/' + id]; form(id ? '공지 수정' : '공지 쓰기', [{ k: 'title', l: '제목', v: n?.title }, { k: 'body', l: '내용', v: n?.body, rows: 5 }], f => f.title.trim() ? save([{ path: 'notices/' + (id || newId()), data: { title: f.title.trim(), body: f.body.trim(), at: n?.at || Date.now() } }], '공지를 등록했어요') : false); };

  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) { e.preventDefault(); ACT[b.dataset.act]?.(b.dataset.id); } });
  document.addEventListener('input', e => { const t = e.target, d = t.dataset, v = t.type === 'checkbox' ? t.checked : t.value;
    if (d.t) { S.q.text[d.t] = v; S.q.touched = 1; } else if (d.sp) S.q.specials[d.sp].note = v;
    else if (d.c) { const o = d.ci ? S.c.data.subjects[d.ci] : S.c.data; o[d.c] = d.c === 'progress' ? +v : v; if (d.c === 'progress') t.previousElementSibling.textContent = v + '%'; } });
  document.addEventListener('change', e => { const t = e.target, d = t.dataset;
    if (d.q && t.value) { S.q[d.q] = t.value; S.q.touched = 1; render(true); }
    else if (d.pick) { S.q.touched = 1; S.q.picks = S.q.picks.filter(x => x !== d.pick); if (t.checked) S.q.picks.push(d.pick); render(true); }
    else if (d.a) { S[d.a] = t.value; render(true); }
    else if (t.id === 'rep-who') { rep.who = t.value; drawReport(); } else if (t.id === 'rep-kind') repKind(t.value);
    else if (t.id === 'in-json' && t.files[0]) { restore(t.files[0]); t.value = ''; } });
  document.addEventListener('submit', async e => { e.preventDefault(); const id = e.target.id;
    if (id === 'qform') saveQuest();
    else if (id === 'cform') { const m = M.by[S.c.mid], d = S.c.data; d.subjects = d.subjects.filter(s => Object.entries(s).some(([k, v]) => k !== 'progress' && String(v || '').trim())); d.at = Date.now();
      const path = isAdmin() ? curPath(m) : 'curr/' + me().key; if (await save([{ path, data: d }], '커리큘럼을 저장했어요')) { S.c = null; render(true); scrollTo(0, 0); } }
    else if (id === 'dform') { const f = Object.fromEntries(new FormData(e.target)); if (await onForm(f) !== false) { close(); render(true); } }
    else if (id === 'begin') { const n = $('#nick').value.trim(); if (n) try { STORE.begin(n); render(true); } catch (x) { toast(x.message); } }
    else if (id === 'login') { $('#loginmsg').textContent = ''; try { await STORE.login($('#code').value); render(true); } catch (x) { const el = $('#loginmsg'); if (el) el.textContent = x.message; } } });
  // 입력 중이거나 버튼을 누르는 동안에는 다른 기기의 변경을 바로 다시 그리지 않는다.
  document.addEventListener('pointerdown', () => { held = 1; });
  for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => setTimeout(() => { held = 0; if (stale) render(); }, 60));
  document.addEventListener('focusout', () => setTimeout(() => { if (stale) render(); }, 250));
  setInterval(() => { if (stale) render(); }, 1500);
  $('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') close(); });
  $('#dlg').addEventListener('close', () => document.body.append($('#toast')));
  addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS[v] && v !== S.view) go(v); else openGift(location.hash); });

  STORE.onchange = () => render();
  STORE.onmoved = () => { render(true); toast('예전 기록을 이 기기로 가져왔어요'); };
  const start = saved => { const v = location.hash.slice(1); if (saved?.S) { const { q, c, view, book, page, cur, tab } = saved.S; Object.assign(S, { q, c, view, book, page, cur, tab }); } if (VIEWS[v]) S.view = v; render(true); STORE.start(); if (away && STORE.state === 'login') return location.replace(HOME + location.hash); openGift(location.hash); };
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S: JSON.parse(JSON.stringify(S)) }));
  hot?.ready ? hot.ready(start) : start(hot?.data);
}
