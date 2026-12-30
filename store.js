/* 저장소 어댑터. 화면 코드는 STORE.docs(경로 → 문서)와 STORE.write(ops)만 사용한다.
   경로: members/{id} missions/{id} notices/{id} claims/{key} profiles/{key} curr/{key}
         logs/{key}/items/{id}(본인 기록) adminlogs/{id}(관리자가 남긴 기록·지급)
   key는 Artifact에서는 접속자 id, Supabase에서는 멤버 id이다. */
const STORE = { docs: {}, me: null, mode: '', state: 'loading', onchange() {}, async write() { throw Error('연결 전이에요'); } };
{
  const setState = s => { if (STORE.state !== s) { STORE.state = s; STORE.onchange(); } };

  async function artifact() {
    STORE.mode = 'artifact';
    let late = setTimeout(() => setState('slow'), 10000);
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const uid = await user?.id();
    if (!db || !uid) { clearTimeout(late); return setState('nodb'); }
    const owner = (await user.isOwner()) ?? false, can = await user.can('data.write');
    STORE.me = { key: uid, admin: owner, readonly: !owner && can === false };
    const need = new Set(), subs = new Map();
    const sub = path => {
      if (subs.has(path)) return;
      need.add(path);
      subs.set(path, db.collection(path).onSnapshot(q => {
        for (const p in STORE.docs) if (p.startsWith(path + '/') && p.split('/').length === path.split('/').length + 1) delete STORE.docs[p];
        for (const d of q.docs) STORE.docs[path + '/' + d.id] = d.data();
        if (path === 'members') for (const d of q.docs) if (d.data().uid) sub(`logs/${d.data().uid}/items`);
        if (!q.metadata.fromCache) need.delete(path);
        if (!need.size) { clearTimeout(late); STORE.state = 'live'; }
        STORE.onchange();
      }, () => { clearTimeout(late); setState('lost'); }));
    };
    ['members', 'missions', 'notices', 'claims', 'profiles', 'curr', 'adminlogs'].forEach(sub);
    STORE.write = async ops => {
      if (STORE.state !== 'live') throw Error('저장소와 연결된 뒤에 저장할 수 있어요');
      for (const o of ops) {
        const run = () => o.data ? db.doc(o.path).set(o.data) : db.doc(o.path).delete();
        try { await run(); }
        catch (e) {
          if (e?.code === 'unavailable') { await new Promise(r => setTimeout(r, 600 + Math.random() * 600)); await run(); }
          else throw Error(e?.code === 'invalid_argument' ? '저장 권한이 없어요. 관리자에게 편집자 초대를 요청해 주세요' : e?.code === 'quota_exceeded' ? '저장 공간이 가득 찼어요' : '저장하지 못했어요. 잠시 후 다시 시도해 주세요');
        }
      }
    };
  }

  async function supabase(cfg) {
    STORE.mode = 'supabase';
    let code = '', rev = -1, busy = false;
    try { code = localStorage.getItem('sq-code') || ''; } catch {}
    const rpc = async (fn, args) => {
      const r = await fetch(`${cfg.supabaseUrl}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: cfg.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify(args) }).catch(() => { throw Error(navigator.onLine ? '기록 저장소가 응답하지 않아요. 초대 코드 문제는 아니니 잠시 뒤 다시 열어 주세요' : '인터넷 연결을 확인해 주세요'); });
      const j = await r.json().catch(() => null);
      if (!r.ok) throw Object.assign(Error(j?.message || '서버에 연결하지 못했어요'), { denied: j?.message === '초대 코드를 확인해 주세요' });
      return j;
    };
    const pull = async force => {
      if (!code || (busy && !force)) return;
      busy = true;
      try {
        const r = await rpc('sq_pull', { p_code: code, p_rev: rev });
        if (r.docs) { STORE.docs = r.docs; rev = r.rev; }
        const changed = r.docs || STORE.state !== 'live';
        STORE.me = { key: r.me.mid, mid: r.me.mid, admin: r.me.admin };
        STORE.state = 'live';
        if (changed) STORE.onchange();
      } catch (e) {
        if (e.denied) { code = ''; STORE.docs = {}; STORE.me = null; setState('login'); throw e; }
        setState(STORE.state === 'loading' ? 'slow' : STORE.state === 'login' ? 'login' : 'lost');
        if (force) throw e;
      } finally { busy = false; }
    };
    STORE.login = async c => {
      // 코드는 숫자와 A~F 12글자: 띄어쓰기나 줄표가 달라도, O/I/L로 적어도 받아 줍니다.
      const raw = c.normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]/gu, '').replace(/O/g, '0').replace(/[IL]/g, '1');
      if (raw.length !== 12) throw Error(`코드는 12글자예요. 지금은 ${raw.length}글자예요`);
      const odd = raw.match(/[^0-9A-F]/u);
      if (odd) throw Error(`코드에는 숫자와 A~F만 있어요. '${odd[0]}'를 확인해 주세요`);
      code = raw.match(/.{4}/g).join('-'); rev = -1;
      await pull(true);
      try { localStorage.setItem('sq-code', code); } catch {}
    };
    STORE.logout = () => { try { localStorage.removeItem('sq-code'); } catch {} code = ''; rev = -1; STORE.docs = {}; STORE.me = null; setState('login'); };
    STORE.invite = mid => rpc('sq_invite', { p_code: code, p_mid: mid });
    STORE.write = async ops => { await rpc('sq_push', { p_code: code, p_ops: ops.map(o => ({ path: o.path, data: o.data || null })) }); await pull(true).catch(() => {}); };
    if (code) await pull(false).catch(() => {}); else setState('login');
    setInterval(() => document.hidden || pull(false).catch(() => {}), 8000);
    document.addEventListener('visibilitychange', () => document.hidden || pull(false).catch(() => {}));
  }

  STORE.start = () => {
    const cfg = window.SQ_CONFIG || {};
    const run = cfg.supabaseUrl ? supabase(cfg) : window.claude?.use ? artifact() : Promise.reject();
    run.catch(() => setState('nodb'));
  };
}
