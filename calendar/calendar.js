/* Employee initials take the team colour. */
function TCOL(t) {
  return CALENDAR_DATA.teamColours[t] || "#60646c";
}
/* Day counts (Olaf 26.10.2026): "2/mo 12/d", months of 30 days; under 30 days only "12/d". */
function DUR(n) {
  const m = Math.floor(n / 30), d = n % 30;
  return (m ? m + "/mo" : "") + (m && d ? " " : "") + (d || !m ? d + "/d" : "");
}
(function () {
  'use strict';
  /* ---------- icons ----------
     Tabler icons, drawn as CSS masks so they take the text colour. The shapes live in icons.css
     (class ic-<name>). Property types keep the coloured Projera shapes. */
  const ic = (n, c) => `<i class="i ${c || ''} ic-${n}" aria-hidden="true"></i>`;
  const tyIc = t => `<i class="i ty t-${t} ic-${t}" aria-hidden="true"></i>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const q = (t, cls) => `<span class="q ${cls || ''}" tabindex="0" aria-label="Help">${ic('help', 's14')}<span class="tip" role="tooltip">${esc(t)}</span></span>`;
  /* A person: their portrait from the app when there is one, else initials in the team colour. */
  const avatar = (e, size) => {
    const photo = CalendarBridge.photo(e.name);
    return photo ? `<span class="av ${size || ''}"><img src="${photo}" alt=""></span>` : `<span class="av ${size || ''} avt" style="--tc:${TCOL(e.team)}">${initials(e.name)}</span>`;
  };
  const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  /* ---------- dates ---------- */
  const D = CALENDAR_DATA;
  const DAY = 864e5, N = D.nights;
  const START = (([d, m, y]) => Date.UTC(+y, +m - 1, +d))(D.start.split('.'));
  const pad = n => String(n).padStart(2, '0');
  const dt = i => new Date(START + i * DAY);
  const fmt = i => {
    const d = dt(i);
    return d.getUTCDate() + '.' + pad(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear();
  };
  const fmtS = i => {
    const d = dt(i);
    return d.getUTCDate() + '.' + pad(d.getUTCMonth() + 1);
  };
  const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dow = i => DOW[((i % 7) + 7) % 7];
  const fmtL = i => dow(i) + ' ' + fmt(i);
  function isoWeek(i) {
    const d = dt(i);
    const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const n = (t.getUTCDay() + 6) % 7;
    t.setUTCDate(t.getUTCDate() - n + 3);
    const f = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
    return 1 + Math.round(((t - f) / DAY - 3 + ((f.getUTCDay() + 6) % 7)) / 7);
  }
  function P(s) {
    const m = /^\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\s*$/.exec(s || '');
    if (!m)
      return null;
    const t = Date.UTC(+m[3], +m[2] - 1, +m[1]);
    const d = new Date(t);
    if (d.getUTCDate() !== +m[1] || d.getUTCMonth() !== +m[2] - 1)
      return null;
    return Math.round((t - START) / DAY);
  }
  const TODAY = P(D.today);
  function timeLeft(a, b) {
    const A = dt(a), B = dt(b);
    let m = (B.getUTCFullYear() - A.getUTCFullYear()) * 12 + B.getUTCMonth() - A.getUTCMonth();
    let x = new Date(Date.UTC(A.getUTCFullYear(), A.getUTCMonth() + m, A.getUTCDate()));
    if (x > B) {
      m--;
      x = new Date(Date.UTC(A.getUTCFullYear(), A.getUTCMonth() + m, A.getUTCDate()));
    }
    const d = Math.round((B - x) / DAY);
    if (m <= 0 && d <= 0)
      return 'Today';
    return [m > 0 ? m + ' /mo' : '', d > 0 ? d + ' /d' : ''].filter(Boolean).join(' ');
  }
  /* ---------- structure ---------- */
  const PROPS = D.properties.map(p => p.contractEnd ? { ...p, contractEnd: P(p.contractEnd) } : { ...p });
  const BEDS = {}, GB = {}, GROUPS = {}, BEDORDER = [];
  for (const p of PROPS) {
    GROUPS[p.id] = { id: p.id, name: p.name, type: p.type, prop: p };
    if (p.type !== 'camp') {
      GB[p.id] = p.beds.map((l, i) => {
        const id = p.id + '-' + (i + 1);
        BEDS[id] = {
          id, label: l, row: p.type === 'apartment' ? 'Bedroom ' + (i + 1) : l.split(',')[0], prop: p, type: p.type, full: l + ', ' + p.name
        };
        BEDORDER.push(id);
        return id;
      });
    }
    else {
      GB[p.id] = [];
      for (const r of p.rigs) {
        GROUPS[r.id] = { id: r.id, name: r.name, type: 'camp', prop: p, rig: r };
        GB[r.id] = [];
        for (let i = 1; i <= 50; i++) {
          const id = r.id + '-' + pad(i);
          const l = r.p + pad(i);
          BEDS[id] = {
            id, label: l, row: l, prop: p, rig: r, type: 'camp', full: 'Room ' + l + ', ' + r.name + ', ' + p.name
          };
          GB[r.id].push(id);
          GB[p.id].push(id);
          BEDORDER.push(id);
        }
      }
    }
  }
  for (const p of PROPS)
    if (p.type === 'hotel') {
      p.rooms = [];
      for (const b of GB[p.id]) {
        const B = BEDS[b];
        const rn = B.label.split(',')[0];
        const rid = p.id + '-r' + rn.replace(/\D/g, '');
        if (!GROUPS[rid]) {
          GROUPS[rid] = { id: rid, name: rn, type: 'hotel', prop: p, hroom: true };
          GB[rid] = [];
          p.rooms.push(rid);
        }
        GB[rid].push(b);
        B.hroom = GROUPS[rid];
        B.disp = 'Bed ' + (B.label.split('bed ')[1] || '');
      }
    }
  const SUPPLIERS = D.suppliers;
  /* ---------- state ---------- */
  let S;
  /* Placed stays and view choices survive a reload (user-core.md 3.1). */
  const KEY = 'projera-calendar', VIEW_KEY = 'projera-calendar-view';
  function seed() {
    const st = { emps: [], stays: [], cleans: [], seq: 1 };
    const nid = p => p + (st.seq++);
    const emp = (name, team) => {
      const e = { id: nid('e'), name, no: 'EMP-' + String(100 + st.emps.length).padStart(5, '0'), team: team || '' };
      st.emps.push(e);
      return e;
    };
    const stay = (e, bed, s, en, series) => {
      const x = {
        id: nid('s'), emp: e.id, bed, s: P(s), e: en ? P(en) : null
      };
      if (series)
        x.series = series;
      st.stays.push(x);
      return x;
    };
    for (const [name, team, bed, from, to] of D.employees) {
      const e = emp(name, team);
      if (bed)
        stay(e, bed, from, to);
    }
    const F = D.rotation.firstNames, L = D.rotation.lastNames;
    let k = 0;
    const gen = team => {
      const a = k % 40, b = Math.floor(k / 40);
      k++;
      return emp(F[a] + ' ' + L[(b + a * 7) % 30], team);
    };
    const until = P(D.rotation.until);
    const series = (e, bed, s0) => {
      const sid = nid('r');
      for (let s = s0; s < until; s += 28) {
        st.stays.push({
          id: nid('s'), emp: e.id, bed, s, e: s + 14, series: sid
        });
      }
    };
    const A0 = P(D.rotation.startA), B0 = P(D.rotation.startB);
    for (let i = 1; i <= 38; i++) {
      series(gen('Rig A crew A'), 'rA-' + pad(i), A0);
      series(gen('Rig A crew B'), 'rA-' + pad(i), B0);
    }
    for (let i = 39; i <= 50; i++) {
      series(gen('Rig A crew A'), 'rA-' + pad(i), A0);
    }
    for (let i = 1; i <= 24; i++) {
      series(gen('Rig B crew A'), 'rB-' + pad(i), A0);
      series(gen('Rig B crew B'), 'rB-' + pad(i), B0);
    }
    for (let i = 1; i <= 20; i++) {
      series(gen('Rig C crew B'), 'rC-' + pad(i), B0);
    }
    for (const [name, team] of D.standby)
      emp(name, team);
    { // busy week 2.11 to 8.11.2026: fill free camp rooms so Capacity shows amber days and two full days (4.11 and 5.11)
      const W0 = P('2.11.2026'), W1 = P('9.11.2026'), tgt = [4, 3, 0, 0, 2, 3, 4];
      const occ = (b, d) => st.stays.some(x => x.bed === b && x.s <= d && (x.e == null || x.e > d));
      const camp = BEDORDER.filter(b => BEDS[b].type === 'camp' && !tgt.some((_, i) => occ(b, W0 + i))).reverse();
      const cf = tgt.map((t, i) => Math.max(0, t - (BEDORDER.filter(b => !occ(b, W0 + i)).length - camp.length)));
      const TM = ['Team Nord', 'Team Sør', 'Electricians'];
      camp.forEach((b, j) => {
        const on = cf.map(c => j >= c);
        const a = on.indexOf(true);
        if (a < 0)
          return;
        const z = on.lastIndexOf(true);
        let s0 = W0 + a;
        if (a === 0)
          s0 -= j % 3;
        stay(gen(TM[j % 3]), b, fmt(s0), fmt(W0 + z + 1));
      });
    }
    st.cleans = demoCleans(nid);
    return st;
  }
  function demoCleans(nid) {
    const rooms = ([L, a, b]) => {
      const o = [];
      for (let i = a; i <= b; i++)
        o.push('r' + L + '-' + pad(i));
      return o;
    };
    return D.cleaning.map(({ range, s, ...c }) => ({ id: nid('c'), kind: 'routine', skip: [], ...c, ...(range ? { rooms: rooms(range) } : {}), s: P(s) }));
  }
  function load() {
    try {
      const v = localStorage.getItem(KEY);
      if (v) {
        const o = JSON.parse(v);
        if (o && o.stays && o.emps) {
          o.stays = o.stays.filter(x => BEDS[x.bed]);
          return o;
        }
      }
    }
    catch (e) {
    }
    return seed();
  }
  let REAL = null; /* the demo data while an empty-state demo (no employees) runs on a copy; nothing is saved then */
  function save() {
    if (REAL)
      return;
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    }
    catch (e) {
    }
    /* Employees created in the calendar also go to the app's Employees list. */
    const added = S.emps.filter(e => e.added);
    if (added.length)
      CalendarBridge.post('employees', { list: added.map(e => ({ no: e.no, name: e.name, team: e.team, phone: e.phone || '', placed: S.stays.some(x => x.emp === e.id) })) });
    /* A current or next stay that differs from what the app has goes back, so Employees, the Overview
       and the property pages match the calendar. */
    if (!APP_STAY)
      return;
    const shared = S.emps.filter(e => APP_STAY.get(e.name) !== JSON.stringify(stayFor(e.id)));
    if (!shared.length)
      return;
    CalendarBridge.post('stays', { list: shared.map(e => ({ name: e.name, stay: stayFor(e.id) })) });
    for (const e of shared)
      APP_STAY.set(e.name, JSON.stringify(stayFor(e.id)));
  }
  /* The stay running tonight, else the next one: { property, start, end, rotation } with D.MM.YYYY dates, or null. */
  function stayFor(emp, st = S) {
    const x = currentStay(emp, st);
    return x ? { property: BEDS[x.bed].prop.name, start: fmt(x.s), end: x.e == null ? '' : fmt(x.e), rotation: x.rp || '' } : null;
  }
  function currentStay(emp, st = S) {
    return st.stays.filter(s => s.emp === emp && (s.e == null || s.e > TODAY)).sort((a, b) => a.s - b.s)[0];
  }
  /* Each person's stay as the app has it, after the last context. null until the app has sent one. */
  let APP_STAY = null;
  /* Stays running tonight or later end tonight if they started before today, the rest are removed. */
  function clearFrom(emp, day) {
    S.stays = S.stays.filter(x => x.emp !== emp || (x.e != null && x.e <= day) || x.s < day);
    for (const x of S.stays)
      if (x.emp === emp && x.s < day && (x.e == null || x.e > day))
        x.e = day;
  }
  /* A free bed in the property for the nights, the demo bed of a named person first. */
  function bedIn(prop, s, e, hint) {
    const beds = BEDORDER.filter(b => BEDS[b].prop === prop);
    return [hint, ...beds].find(b => b && BEDS[b] && BEDS[b].prop === prop && bedFree(b, s, e)) || null;
  }
  /* The app's Employees are the calendar's people (bridge.js people): who is in the project, their team
     and their current or next stay. People the app deleted or moved to another project leave the calendar. */
  function applyRoster(list) {
    const byName = new Map(list.map(p => [p.name.toLowerCase(), p]));
    const gone = new Set(S.emps.filter(e => !byName.has(e.name.toLowerCase())).map(e => e.id));
    S.emps = S.emps.filter(e => !gone.has(e.id));
    S.stays = S.stays.filter(x => !gone.has(x.emp));
    const hint = new Map(D.employees.map(r => [r[0], r[2]]));
    const named = [...list].sort((a, b) => Number(hint.has(b.name)) - Number(hint.has(a.name)));
    for (const p of named) {
      let e = S.emps.find(x => x.name.toLowerCase() === p.name.toLowerCase());
      if (!e) {
        e = { id: nid('e'), name: p.name, no: p.no, team: p.team };
        S.emps.push(e);
      }
      Object.assign(e, { no: p.no, team: p.team, phone: p.phone || e.phone, email: p.email || e.email });
      const a = p.stay, prop = a && PROPS.find(q => q.name === a.property);
      const s = a && P(a.start), en = a && a.end ? P(a.end) : null;
      const x = currentStay(e.id);
      if (!prop || s == null || (en != null && en <= TODAY)) {
        clearFrom(e.id, prop && x && en != null && en > x.s ? en : TODAY);
        continue;
      }
      if (x && BEDS[x.bed].prop === prop && x.s === s) {
        x.e = en;
        continue;
      }
      clearFrom(e.id, TODAY);
      const bed = bedIn(prop, s, en, hint.get(p.name));
      if (bed)
        S.stays.push({ id: nid('s'), emp: e.id, bed, s, e: en, rp: a.rotation || undefined });
    }
    APP_STAY = new Map(S.emps.map(e => [e.name, JSON.stringify(stayFor(e.id))]));
  }
  S = load();
  const UI = {
    dw: 78, collapsed: new Set(['rB', 'rC']), types: new Set(['apartment', 'hotel', 'camp']), q: '', qi: -1, sel: new Set(), placing: null, panel: null, pop: null, menu: null, flash: null, cfi: -1, pci: -1, fs: false, fsNative: false, sort: 'default', thumb: null, density: 'auto', showFree: true, lwc: false, lwW: 0, mode: 'drag', legend: true, m2: 'edit', intent: 'emp', showClean: true, grp: 'loc', drafts: [], dwin: null, dseq: 1, dg: {}, aopen: new Set(), aedit: null, asel: new Set(), team: null, fopen: false, fi: -1, demo: null
  };
  const HIST = [];
  function snap() {
    HIST.push(JSON.stringify(S));
    if (HIST.length > 40)
      HIST.shift();
  }
  function undo() {
    if (!HIST.length)
      return;
    S = JSON.parse(HIST.pop());
    save();
    UI.sel.clear();
    closePanel(true);
    renderAll();
    toast('Undone', false);
  }
  const EMP = id => S.emps.find(e => e.id === id);
  const STAY = id => S.stays.find(s => s.id === id);
  const nid = p => p + (S.seq++);
  /* ---------- derived ---------- */
  let OCC, ISS;
  function derive() {
    {
      let ch = false;
      const keep = [];
      for (const st of S.stays) {
        const B = BEDS[st.bed];
        const ce = B && B.prop.contractEnd;
        if (ce != null) {
          if (st.s >= ce) {
            ch = true;
            continue;
          }
          if (st.e == null || st.e > ce) {
            st.e = ce;
            st.cend = 1;
            ch = true;
          }
        }
        keep.push(st);
      }
      if (ch) {
        S.stays = keep;
        save();
      }
    }
    OCC = {};
    for (const id in BEDS) {
      OCC[id] = new Uint8Array(N);
      const ce = BEDS[id].prop.contractEnd;
      if (ce != null)
        for (let i = Math.max(0, ce); i < N; i++)
          OCC[id][i] = 1;
    }
    for (const s of S.stays) {
      const o = OCC[s.bed];
      if (!o)
        continue;
      const a = Math.max(0, s.s), b = Math.min(N, s.e == null ? N : s.e);
      for (let i = a; i < b; i++)
        o[i] = 1;
    }
    for (const x of UI.drafts) {
      const o = OCC[x.bed];
      if (!o)
        continue;
      for (let i = Math.max(0, x.s); i < Math.min(N, x.e); i++)
        o[i] = 1;
    }
    const by = {};
    for (const s of S.stays)
      (by[s.bed] = by[s.bed] || []).push(s);
    const cf = new Set(), pc = new Set();
    for (const k in by) {
      const a = by[k].sort((x, y) => x.s - y.s);
      for (let i = 0; i < a.length; i++) {
        const x = a[i], xe = x.e == null ? 1e9 : x.e;
        for (let j = i + 1; j < a.length; j++) {
          const y = a[j];
          if (y.s < xe) {
            cf.add(x.id);
            cf.add(y.id);
          }
          else
            break;
        }
      }
    }
    ISS = { cf, pc, by };
    deriveClean(by);
  }
  function freeOf(ids) {
    const f = new Int16Array(N);
    for (const id of ids) {
      const o = OCC[id];
      for (let i = 0; i < N; i++)
        if (!o[i])
          f[i]++;
    }
    return f;
  }
  function cleanDays(c) {
    const out = [];
    if (!c.every) {
      if (c.s >= 0 && c.s < N)
        out.push(c.s);
    }
    else if (c.every === 'm') {
      const d0 = dt(c.s);
      for (let m = 0; m < 12; m++) {
        const y = d0.getUTCFullYear(), mo = d0.getUTCMonth() + m;
        const last = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
        const i = Math.round((Date.UTC(y, mo, Math.min(d0.getUTCDate(), last)) - START) / DAY);
        if (i >= N)
          break;
        if (c.until != null && i > c.until)
          break;
        if (i >= 0)
          out.push(i);
      }
    }
    else if (c.every === 'w') {
      for (let i = Math.max(0, c.s); i < N; i++) {
        if (c.until != null && i > c.until)
          break;
        if ((c.days || []).includes(((i % 7) + 7) % 7))
          out.push(i);
      }
    }
    else if (c.every === 'co') {
    }
    else {
      for (let i = c.s; i < N; i += c.every) {
        if (c.until != null && i > c.until)
          break;
        if (i >= 0)
          out.push(i);
      }
    }
    return out.filter(i => !(c.skip || []).includes(i));
  }
  function ruleText(c) {
    let r;
    if (!c.every)
      r = 'One time, ' + fmt(c.s);
    else if (c.every === 'co')
      r = 'After each check-out';
    else if (c.every === 'm')
      r = 'Every month from ' + fmt(c.s);
    else if (c.every === 'w')
      r = 'Every ' + (c.days || []).map(d => DOW[d]).join(', ') + ' from ' + fmt(c.s);
    else
      r = (c.every === 7 ? 'Every week' : 'Every ' + (c.every / 7) + ' weeks') + ' from ' + fmt(c.s);
    return r + (c.every && c.until != null ? ' until ' + fmt(c.until) : '');
  }
  function unplaced() {
    const has = new Set();
    for (const s of S.stays)
      if (s.e == null || s.e > TODAY)
        has.add(s.emp);
    return S.emps.filter(e => !has.has(e.id));
  }
  function currentOf(empId) {
    const now = S.stays.filter(s => s.emp === empId && s.s <= TODAY && (s.e == null || s.e > TODAY));
    if (now.length)
      return 'Now: ' + BEDS[now[0].bed].full;
    const nx = S.stays.filter(s => s.emp === empId && s.s > TODAY).sort((a, b) => a.s - b.s)[0];
    return nx ? 'From ' + fmt(nx.s) + ': ' + BEDS[nx.bed].full : '';
  }
  let QC = null;
  /* Find ignores case and accents, like Projera Search (ø, æ, å, ė). A picked team filters the grid to its members (09.11.2026). */
  function fold(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/đ/g, 'd');
  }
  function qInfo() {
    if (!UI.q && !UI.team)
      return null;
    const key = UI.q + '|' + (UI.team || '') + '|' + S.stays.length + '|' + S.emps.length + '|' + HIST.length;
    if (QC && QC.key === key)
      return QC;
    const t = fold(UI.q);
    const em = new Set(S.emps.filter(e => (!UI.team || e.team === UI.team) && (!t || fold(e.name + ' ' + e.no + ' ' + e.team).includes(t))).map(e => e.id));
    const loc = UI.team || !t ? new Set() : new Set(BEDORDER.filter(b => {
      const B = BEDS[b];
      return fold(B.full + ' ' + B.row + ' ' + (B.rig ? B.rig.name : '')).includes(t);
    }));
    const stays = S.stays.filter(x => em.has(x.emp) || loc.has(x.bed));
    const beds = new Set(loc);
    for (const x of stays)
      beds.add(x.bed);
    QC = {
      key, stays, beds, loc, em
    };
    return QC;
  }
  function matchSet() {
    const q = qInfo();
    return q ? q.stays : null;
  }
  /* ---------- elements ---------- */
  const $ = id => document.getElementById(id);
  const cal = $('cal'), cin = $('cin'), layer = $('layer'), dock = $('dock'), htip = $('htip');
  /* ---------- toolbar ---------- */
  const ZOOMS = [['Week', 132], ['2 weeks', 78], ['Month', 40], ['Quarter', 14]];
  const SORTS = [['default', 'Property order', ''], ['name', 'Name, A to Z', ''], ['free-desc', 'Most free first', 'Tonight'], ['free-asc', 'Fewest free first', 'Tonight']];
  function renderToolbar() {
    if (UI.cmk && UI.cmk.length && (UI.intent !== 'clean' || UI.m2 === 'pan')) {
      UI.cmk = [];
      drawCmk();
      renderCBar();
    }
    cin.classList.toggle('memp', UI.m2 !== 'pan' && UI.intent === 'emp');
    cin.classList.toggle('mcln', UI.m2 !== 'pan' && UI.intent === 'clean');
    const on = ZOOMS.find(z => Math.abs(z[1] - UI.dw) < 3);
    const m = matchSet();
    const nm = m ? m.length : 0;
    const vc = (3 - UI.types.size) + (UI.sort !== 'default' ? 1 : 0) + (UI.showClean ? 0 : 1) + (UI.grp === 'clean' ? 1 : 0);
    const dd = (k, btn, menu) => `<div class="ddw">${btn}${UI.menu === k ? menu() : ''}</div>`;
    const mode = UI.m2 === 'pan' ? 'pan' : UI.intent;
    const mb = (v, icn, l, k) => `<button type="button" role="radio" aria-checked="${mode === v}" class="${mode === v ? 'on' : ''}" data-act="mode3" data-v="${v}" aria-label="${l}" title="${l} (${k})">${icn}</button>`;
    $('tbx').innerHTML = `
 <div class="fwrap"><label class="search sb">${ic('search')}${UI.team ? `<span class="fchip" title="Showing ${esc(UI.team)} only">${ic('team', 's12')}<span>${esc(UI.team)}</span><button class="qx" type="button" data-act="fteamx" aria-label="Show every team">${ic('x', 's12')}</button></span>` : ''}<input id="qin" type="search" placeholder="${UI.team ? 'Filter' : 'Search people or rooms'}" value="${esc(UI.q)}" aria-label="Search employee, team, property, room or rig" aria-controls="fdd" aria-autocomplete="list" autocomplete="off">${UI.q || UI.team ? `<span class="sc">${nm}</span>${nm ? `<button class="qx" type="button" data-act="qnext" aria-label="Next match" title="Next match (Enter)">${ic('down', 's14')}</button><button class="qx" type="button" data-act="qsel" aria-label="Select all matches" title="Select all matches">${ic('selall', 's14')}</button>` : ''}<button class="qx" type="button" data-act="qclr" aria-label="Clear search">${ic('x', 's14')}</button>` : '<span class="kbd">/</span>'}</label><div class="fdd menu" id="fdd" role="listbox" aria-label="Matches" hidden></div></div>
 ${dd('view', `<button class="btn btn-s" type="button" data-act="viewm" aria-expanded="${UI.menu === 'view'}">View${vc ? `<span class="n">${vc}</span>` : ''}</button>`, viewMenu)}
 <div class="grow"></div>
 <div class="seg tg md3" role="radiogroup" aria-label="What the mouse does">${mb('pan', ic('hand'), 'Move around', 'H or hold Space')}${mb('emp', ic('userp'), 'Click adds employees', 'E')}${mb('clean', ic('clean'), 'Click adds cleaning', 'C')}</div>
 <button class="btn btn-s btn-ico" type="button" data-act="pan" data-v="-1" aria-label="Earlier" title="Earlier">${ic('left')}</button><button class="btn btn-s" type="button" data-act="today">Today</button><button class="btn btn-s btn-ico" type="button" data-act="pan" data-v="1" aria-label="Later" title="Later">${ic('right')}</button>
 ${dd('zoom', `<button class="btn btn-s zsel" type="button" data-act="zoomm" aria-expanded="${UI.menu === 'zoom'}" aria-label="Zoom, ${on ? on[0] : 'custom'}">${on ? on[0] : 'Custom'}${ic('down', 's14')}</button>`, zoomMenu)}
 <button class="btn btn-p capb${UI.cap ? ' on' : ''}" type="button" data-act="cap" aria-pressed="${!!UI.cap}" aria-label="Capacity" aria-haspopup="dialog" aria-expanded="${!!UI.cap}" title="Capacity">Capacity</button>`;
    cin.classList.toggle('pan', UI.m2 === 'pan' || SPACE);
    updRange();
    updFind();
  }
  let SPACE = false;
  const ck = on => `<span class="cb ${on ? 'on' : ''}">${on ? ic('check') : ''}</span>`;
  const tick = on => `<span class="tk">${on ? ic('check') : ''}</span>`;
  function viewMenu() {
    const t = (k, l) => `<button class="mi" type="button" data-act="ftype" data-v="${k}">${ck(UI.types.has(k))}${tyIc(k)}${l}</button>`;
    const so = o => `<button class="mi" type="button" data-act="sort" data-v="${o[0]}">${o[1]}${o[2] ? `<span class="k">${o[2]}</span>` : ''}${tick(UI.sort === o[0])}</button>`;
    const cmp = UI.density !== 'comfortable';
    return `<div class="menu vm" role="menu"><div class="mh">Show</div>${t('apartment', 'Apartments')}${t('hotel', 'Hotels')}${t('camp', 'Camps')}
 <div class="msep"></div><div class="mh">Sort</div>${SORTS.map(so).join('')}
 <div class="msep"></div><div class="mh">Group rooms</div><button class="mi" type="button" data-act="grp" data-v="loc">By property and rig${tick(UI.grp !== 'clean')}</button><button class="mi" type="button" data-act="grp" data-v="clean">By cleaning routine<span class="k">Same days</span>${tick(UI.grp === 'clean')}</button>
 <div class="msep"></div><div class="mh">Display</div>
 <button class="mi" type="button" data-act="dens" data-v="compact">Compact rows${tick(cmp)}</button><button class="mi" type="button" data-act="dens" data-v="comfortable">Comfortable rows${tick(!cmp)}</button>
 <button class="mi" type="button" data-act="vclean">${ck(UI.showClean)}Show cleaning</button>
 <button class="mi" type="button" data-act="vfree">${ck(UI.showFree)}Available bedrooms in the header</button>
 <div class="msep"></div><button class="mi" type="button" data-act="fsm">${ic(UI.fs ? 'min' : 'max')}${UI.fs ? 'Exit full screen' : 'Full screen'}<span class="k">F</span></button><button class="mi" type="button" data-act="legtog">${ck(UI.legend)}Show legend</button>
 <div class="msep"></div>${(3 - UI.types.size) || UI.sort !== 'default' || UI.grp === 'clean' ? `<button class="mi" type="button" data-act="vreset">Reset view</button>` : ''}</div>`;
  }
  function zoomMenu() {
    const on = ZOOMS.find(z => Math.abs(z[1] - UI.dw) < 3);
    return `<div class="menu" role="menu" style="left:auto;right:0;width:220px">${ZOOMS.map((z, i) => `<button class="mi" type="button" data-act="zoom" data-v="${z[1]}">${z[0]}<span class="k">${i + 1}</span>${tick(z === on)}</button>`).join('')}<div class="msep"></div><button class="mi" type="button" data-act="zstep" data-v="1">${ic('plus')}Zoom in<span class="k">+</span></button><button class="mi" type="button" data-act="zstep" data-v="-1">${ic('minus')}Zoom out<span class="k">−</span></button></div>`;
  }
  function moreMenu() {
    return `<div class="menu" role="menu" style="left:auto;right:0;width:220px"><button class="mi" type="button" data-act="fsm">${ic(UI.fs ? 'min' : 'max')}${UI.fs ? 'Exit full screen' : 'Full screen'}<span class="k">F</span></button><button class="mi" type="button" data-act="legtog">${ck(UI.legend)}Show legend</button></div>`;
  }
  function addMenu() {
    return `<div class="menu" role="menu" style="left:auto;right:0;width:260px"><button class="mi two" type="button" data-act="add-stays">${ic('team')}<span class="mt"><span>Stays</span><span class="ms">Several employees or a whole team</span></span></button><button class="mi two" type="button" data-act="add-clean">${ic('clean')}<span class="mt"><span>Cleaning</span><span class="ms">Several properties or rigs at once</span></span></button></div>`;
  }
  function updRange() {
    const el = $('rng');
    if (!el)
      return;
    const lw = labW();
    const a = Math.max(0, Math.floor(cal.scrollLeft / UI.dw));
    let b = Math.min(N - 1, Math.floor((cal.scrollLeft + cal.clientWidth - lw) / UI.dw) - 1);
    b = Math.max(a, b);
    el.textContent = (dt(a).getUTCFullYear() === dt(b).getUTCFullYear() ? fmtS(a) : fmt(a)) + ' to ' + fmt(b);
  }
  const labW = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lw')) || 260;
  /* ---------- calendar ---------- */
  let ROWMETA = [];
  const LWH = '<span class="lwh" role="separator" aria-orientation="vertical" aria-label="Resize the bedroom column" tabindex="0" title="Drag to resize. Double-click to reset."></span>';
  function setLw(w, live) {
    w = Math.max(140, Math.min(520, Math.round(w)));
    document.documentElement.style.setProperty('--lw', w + 'px');
    if (live) {
      cin.style.width = (w + N * UI.dw) + 'px';
    }
  }
  function storeLw() {
    UI.lwW = labW();
    saveView();
  }
  function setLwc(on) {
    if (on === UI.lwc)
      return;
    if (on) {
      UI.lwW = labW();
      UI.lwc = true;
      document.documentElement.style.setProperty('--lw', '56px');
    }
    else {
      UI.lwc = false;
      if (UI.lwW && UI.lwW !== 56)
        setLw(UI.lwW);
      else
        document.documentElement.style.removeProperty('--lw');
    }
    render();
    updRange();
    saveView();
  }
  let svT = 0;
  function saveView() {
    clearTimeout(svT);
    svT = setTimeout(() => {
      try {
        localStorage.setItem(VIEW_KEY, JSON.stringify({
          dw: UI.dw, collapsed: [...UI.collapsed], types: [...UI.types], sort: UI.sort, density: UI.density, showFree: UI.showFree, mode: UI.mode, m2: UI.m2, intent: UI.intent, showClean: UI.showClean, grp: UI.grp, legend: UI.legend, lwc: UI.lwc, lwW: UI.lwW, sl: cal.scrollLeft, st: cal.scrollTop
        }));
      }
      catch (_) {
      }
    }, 250);
  }
  function freeTonight(id) {
    let f = 0;
    for (const b of GB[id])
      if (!OCC[b][TODAY])
        f++;
    return f;
  }
  function sortG(ids) {
    if (UI.sort === 'default')
      return ids;
    const a = ids.slice();
    if (UI.sort === 'name')
      a.sort((x, y) => GROUPS[x].name.localeCompare(GROUPS[y].name, 'nb'));
    else
      a.sort((x, y) => UI.sort === 'free-desc' ? freeTonight(y) - freeTonight(x) : freeTonight(x) - freeTonight(y));
    return a;
  }
  function sortB(ids) {
    if (UI.sort !== 'free-desc' && UI.sort !== 'free-asc')
      return ids;
    return ids.slice().sort((x, y) => {
      const fx = OCC[x][TODAY], fy = OCC[y][TODAY];
      return UI.sort === 'free-desc' ? fx - fy : fy - fx;
    });
  }
  function shortRule(c) {
    const k = c.kind === 'deep' ? 'Deep, ' : '';
    let r;
    if (c.every === 'co')
      r = 'After each check-out';
    else if (c.every === 'm')
      r = 'Every month, day ' + dt(c.s).getUTCDate();
    else if (c.every === 'w')
      r = 'Every ' + (c.days || []).map(d => DOW[d]).join(', ');
    else
      r = (c.every === 7 ? 'Every week' : 'Every ' + (c.every / 7) + ' weeks') + ', ' + DOW[((c.s % 7) + 7) % 7];
    return k + r;
  }
  function cSig(beds) {
    return S.cleans.filter(c => c.every && cBeds(c).some(b => beds.includes(b))).map(c => c.id).sort().join('|');
  }
  function sigLabel(sig) {
    if (!sig)
      return 'No cleaning routine';
    return sig.split('|').map(id => {
      const c = S.cleans.find(x => x.id === id);
      return c ? shortRule(c) : '';
    }).join(' + ');
  }
  function leafRows(gid, units, d) {
    const out = [];
    const push = (u) => out.push({ k: 'b', id: u[0], d, unit: u });
    if (UI.grp !== 'clean') {
      units.forEach(push);
      return out;
    }
    const m = new Map();
    for (const u of units) {
      const k = cSig(u);
      if (!m.has(k))
        m.set(k, []);
      m.get(k).push(u);
    }
    const keys = [...m.keys()].sort((a, b) => (a === '' ? 1 : 0) - (b === '' ? 1 : 0) || sigLabel(a).localeCompare(sigLabel(b)));
    for (const k of keys) {
      const us = m.get(k);
      out.push({
        k: 'sg', id: gid + '|' + k, label: sigLabel(k), n: us.length, d, deep: /Deep/.test(sigLabel(k)), none: !k
      });
      us.forEach(push);
    }
    return out;
  }
  function buildRows() {
    const rows = [];
    const qi = qInfo();
    const vis = b => !qi || qi.beds.has(b);
    const col = id => !qi && UI.collapsed.has(id);
    for (const pid of sortG(PROPS.map(p => p.id))) {
      const p = GROUPS[pid].prop;
      if (!UI.types.has(p.type))
        continue;
      if (p.type === 'hotel') {
        const units = p.rooms.map(rid => GB[rid].filter(vis)).filter(u => u.length);
        if (qi && !units.length)
          continue;
        rows.push({ k: 'g', id: p.id, d: 0, cl: true });
        if (!col(p.id))
          rows.push(...leafRows(p.id, units, 1));
      }
      else if (p.type !== 'camp') {
        const bs = sortB(GB[p.id]).filter(vis);
        if (qi && !bs.length)
          continue;
        rows.push({ k: 'g', id: p.id, d: 0, cl: true });
        if (!col(p.id))
          rows.push(...leafRows(p.id, bs.map(b => [b]), 1));
      }
      else {
        const rg = sortG(p.rigs.map(r => r.id)).map(rid => [rid, sortB(GB[rid]).filter(vis)]).filter(x => !qi || x[1].length);
        if (qi && !rg.length)
          continue;
        rows.push({ k: 'g', id: p.id, d: 0, cl: false });
        if (!col(p.id))
          for (const [rid, bs] of rg) {
            rows.push({ k: 'g', id: rid, d: 1, cl: true });
            if (!col(rid))
              rows.push(...leafRows(rid, bs.map(b => [b]), 2));
          }
      }
    }
    return rows;
  }
  function render() {
    _render();
    rowHl();
    drawCmk();
    alignCe();
    if (UI.pop && UI.pop.k === 'qemp')
      drawQePv();
  }
  function drawQePv() {
    cin.querySelectorAll('.qepv').forEach(n => n.remove());
    const p = UI.qp;
    if (!p)
      return;
    const c = qeSegs();
    if (!c.segs)
      return;
    const row = cin.querySelector(`.r[data-bed="${rowBed(p.bed)}"]`);
    const tk = row && row.querySelector(':scope > .trk');
    if (!tk)
      return;
    const cmp = UI.density !== 'comfortable';
    const bh = cmp ? 21 : 28, pd = cmp ? 3 : 5, pitch = bh + 2;
    const B = BEDS[p.bed];
    const dw = UI.dw;
    const e = p.emp && EMP(p.emp);
    for (const [a, b] of c.segs) {
      const L = (a + .5) * dw, W = (b - a) * dw;
      let top = pd;
      if (B.hroom) {
        const used = new Set([...tk.querySelectorAll('.bk,.dft')].filter(el => {
          const l = parseFloat(el.style.left), w = parseFloat(el.style.width);
          return l < L + W - 1 && l + w > L + 1;
        }).map(el => Math.round(parseFloat(el.style.top))));
        for (let l = 0; l < 8; l++) {
          const t = pd + l * pitch;
          if (!used.has(t)) {
            top = t;
            break;
          }
        }
      }
      const el = document.createElement('div');
      el.className = 'dft qepv';
      el.style.cssText = `left:${L}px;width:${W}px;top:${top}px;height:${bh}px;pointer-events:none;z-index:4`;
      el.innerHTML = `<span class="dl">${W > 120 ? (e ? esc(e.name) + '<span class="rsd"></span>' : '') + `${fmtS(a)} to ${fmtS(b)}` : ''}</span>`;
      tk.appendChild(el);
    }
  }
  function alignCe() {
    const top0 = cin.getBoundingClientRect().top;
    for (const el of cin.querySelectorAll('.ce')) {
      const y = el.getBoundingClientRect().top - top0, x = el.offsetLeft;
      el.style.backgroundPosition = `${-x}px ${-y}px`;
    }
  }
  function hotelFreeTop(row, d) {
    const B = BEDS[row.dataset.bed];
    const ub = GB[B.hroom.id];
    if (!ub.some(b => !OCC[b][d]))
      return null;
    const tk = row.querySelector(':scope > .trk');
    const x = (d + .5) * UI.dw;
    const used = new Set();
    let bh = 0;
    for (const el of tk.querySelectorAll('.bk,.dft,.dgh')) {
      const l = parseFloat(el.style.left), w = parseFloat(el.style.width);
      if (l < x + UI.dw / 2 && l + w > x - UI.dw / 2) {
        used.add(Math.round(parseFloat(el.style.top)));
        bh = parseFloat(el.style.height);
      }
    }
    const cmp = UI.density !== 'comfortable';
    bh = cmp ? 21 : 28;
    const pd = cmp ? 3 : 5, pitch = bh + 2;
    for (let l = 0; l < ub.length; l++) {
      const t = pd + l * pitch;
      if (!used.has(Math.round(t)))
        return t + bh / 2;
    }
    return null;
  }
  function wkBars(tot, max, dw) {
    let h = '';
    for (let i = 0; i < N; i += 7) {
      const e = Math.min(N, i + 7);
      let v = Infinity;
      for (let k = i; k < e; k++)
        v = Math.min(v, tot[k]);
      const on = TODAY >= i && TODAY < e;
      h += `<div class="fc fw${on ? ' on' : ''}${UI.cap ? (v === 0 ? ' c0' : v <= 4 ? ' c1' : '') : ''}" style="left:${i * dw}px;width:${(e - i) * dw}px" title="Week ${isoWeek(i)}, ${fmtS(i)} to ${fmt(e - 1)}: ${v} ${v === 1 ? 'bedroom' : 'bedrooms'} free every night"><span class="${v === 0 ? 'z' : ''}">${v}</span></div>`;
    }
    return h;
  }
  function _render() {
    if (UI.lwc) {
      UI.lwc = false;
      document.documentElement.style.removeProperty('--lw');
    }
    derive();
    const dw = UI.dw, W = N * dw;
    cin.style.setProperty('--dw', dw + 'px');
    cin.classList.toggle('zq', dw < 20);
    const lw = labW();
    cin.style.width = (lw + W) + 'px';
    const visBeds = BEDORDER.filter(b => UI.types.has(BEDS[b].type));
    const tot = freeOf(visBeds);
    const cap = !!UI.cap, sf = UI.showFree || cap;
    const capc = v => cap ? (v === 0 ? ' c0' : v <= 4 ? ' c1' : '') : '';
    let h = '<div class="hd">';
    h += `<div class="r hdy${sf ? '' : ' nf'}${dw >= 20 ? ' wkr' : ''}"><div class="lab"><span class="hz0">Quarter</span><span class="hz1">Month</span>${dw >= 20 ? '<span class="hz1 hzw">Week</span>' : ''}<span class="hz2">${dw < 20 ? 'Week' : 'Day / Date'}</span>${sf ? `<span class="hz3">${UI.lwc ? 'Avail.' : 'Available bedrooms'} ${UI.lwc ? '' : q('Bedrooms with nobody staying that night, across the property types shown. Amber means none are free.')}</span>` : ''}</div><div class="trk" style="width:${W}px">`;
    for (let i = 0; i < N;) {
      const d = dt(i);
      const y = d.getUTCFullYear(), qq = Math.floor(d.getUTCMonth() / 3);
      let j = i + 1;
      while (j < N && Math.floor(dt(j).getUTCMonth() / 3) === qq && dt(j).getUTCFullYear() === y)
        j++;
      h += `<div class="qb" style="left:${i * dw}px;width:${(j - i) * dw}px"><span>Q${qq + 1} <em>${y}</em></span></div>`;
      i = j;
    }
    for (let i = 0; i < N;) {
      const d = dt(i);
      const y = d.getUTCFullYear(), mo = d.getUTCMonth();
      let j = i + 1;
      while (j < N && dt(j).getUTCMonth() === mo)
        j++;
      h += `<div class="mb" style="left:${i * dw}px;width:${(j - i) * dw}px"><span>${MONTHS[mo]} <em>${y}</em></span></div>`;
      i = j;
    }
    const max = visBeds.length || 1;
    if (dw >= 20) {
      for (let i = 0; i < N;) {
        const w = isoWeek(i);
        let j = i + 1;
        while (j < N && isoWeek(j) === w)
          j++;
        h += `<div class="wb" style="left:${i * dw}px;width:${(j - i) * dw}px"><span>Week ${w}</span></div>`;
        i = j;
      }
    }
    if (dw >= 20) {
      for (let i = 0; i < N; i++) {
        const we = i % 7 >= 5, v = tot[i];
        h += `<div class="dc${we ? ' we' : ''}${i === TODAY ? ' on' : ''}${cap && i === UI.capD ? ' cd' : ''}" style="left:${i * dw}px;width:${dw}px"><span class="wd">${dw >= 36 ? dow(i) : dow(i)[0]}</span><b>${dt(i).getUTCDate()}</b></div>`;
        if (sf && dw >= 28)
          h += `<div class="fc${we ? ' we' : ''}${i === TODAY ? ' on' : ''}${capc(v)}${cap && i === UI.capD ? ' cd' : ''}" style="left:${i * dw}px;width:${dw}px"><span class="${v === 0 ? 'z' : ''}">${v}</span></div>`;
      }
      if (sf && dw < 28)
        h += wkBars(tot, max, dw);
    }
    else {
      for (let i = 0; i < N; i += 7) {
        const on = TODAY >= i && TODAY < i + 7;
        h += `<div class="wk${on ? ' on' : ''}" style="left:${i * dw}px;width:${7 * dw}px"><span class="wd">Week ${isoWeek(i)}</span><b>${fmtS(i)}</b></div>`;
      }
      if (sf)
        h += wkBars(tot, max, dw);
    }
    h += `</div></div></div>`;
    const TDL = `<i class="tdl" style="left:${(TODAY + .5) * dw}px"></i>`;
    // rows
    const ms = matchSet();
    const mIds = ms ? new Set(ms.map(s => s.id)) : null;
    const rows = buildRows();
    for (const r of rows) {
      if (r.k === 'g') {
        const g = GROUPS[r.id];
        const ids = GB[r.id];
        const cap = ids.length;
        let occ = 0;
        for (const b of ids)
          if (OCC[b][TODAY])
            occ++;
        const c = UI.collapsed.has(r.id);
        const ce = g.prop.contractEnd;
        h += `<div class="r g" data-g="${r.id}"${r.cl ? ' data-cl="1"' : ''}><div class="lab" style="padding-left:${12 + r.d * 18}px"><button class="chev${c ? ' c' : ''}" type="button" data-act="tog" data-v="${r.id}" aria-expanded="${!c}" aria-label="${c ? 'Expand' : 'Collapse'} ${esc(g.name)}">${ic('down', 's14')}</button>${tyIc(g.type)}<span class="nm">${esc(g.name)}</span>${gcnt(r.id, cap - occ)}</div><div class="trk" style="width:${W}px">`;
        if (ce != null)
          h += `<div class="ce" style="left:${(ce + .5) * dw}px"></div><i class="cel" style="left:${(ce + .5) * dw}px"></i><span class="cetag" style="left:${(ce + .5) * dw}px" title="The contract for ${esc(g.prop.name)} ends ${fmt(ce)}. Stays end there.">Contract ends ${fmtS(ce)}</span>`;
        h += TDL;
        if (UI.showClean && CLG[r.id] && !(r.d === 0 && g.type === 'camp')) {
          for (const k in CLG[r.id]) {
            const d = +k, o = CLG[r.id][k], n = o.units.size;
            h += `<button class="gch${o.deep ? ' deep' : ''}${dw < 20 ? ' thin' : ''}" type="button" data-cg="${r.id}" data-d="${d}" style="left:${d * dw + (dw >= 28 ? (dw - Math.min(dw - 6, n > 1 && dw >= 40 ? 34 : 18)) / 2 : 1)}px;width:${dw >= 28 ? Math.min(dw - 6, n > 1 && dw >= 40 ? 34 : 18) : Math.max(3, dw - 2)}px" aria-label="${o.deep ? 'Deep clean' : 'Cleaning'} ${fmt(d)}, ${n} ${n === 1 ? 'room' : 'rooms'}" title="${o.deep ? 'Deep clean' : 'Cleaning'} ${fmt(d)}, ${n} ${n === 1 ? 'room' : 'rooms'}">${dw >= 28 ? ic('clean', 's12') : ''}${n > 1 && dw >= 40 ? `<span>${n}</span>` : ''}</button>`;
          }
        }
        h += '</div></div>';
      }
      else if (r.k === 'sg') {
        h += `<div class="r sg"><div class="lab" style="padding-left:${20 + r.d * 18}px"><span class="sgi${r.none ? ' none' : r.deep ? ' deep' : ''}">${ic('clean', 's12')}</span><span class="sgt">${esc(r.label)}</span><span class="sgn">${r.n}</span></div><div class="trk" style="width:${W}px">${TDL}</div></div>`;
      }
      else {
        const b = BEDS[r.id];
        const ub = b.hroom ? GB[b.hroom.id] : [r.id];
        const arr = ub.flatMap(x => ISS.by[x] || []).sort((x, y) => x.s - y.s);
        const dr = UI.drafts.filter(x => ub.includes(x.bed));
        const ends = [], ln = {};
        for (const s of arr) {
          const e = s.e == null ? 1e9 : s.e;
          let l = ends.findIndex(o => o.every(iv => iv[1] <= s.s));
          if (l < 0) {
            l = ends.length;
            ends.push([]);
          }
          ends[l].push([s.s, e]);
          ln[s.id] = l;
        }
        for (const x of dr.slice().sort((a, b) => a.s - b.s)) {
          let l = 0;
          for (const st of arr)
            if (st.s < x.e && (st.e == null ? 1e9 : st.e) > x.s)
              l = Math.max(l, ln[st.id] + 1);
          while (ends[l] && ends[l].some(iv => iv[0] < x.e && x.s < iv[1]))
            l++;
          while (ends.length <= l)
            ends.push([]);
          ends[l].push([x.s, x.e]);
          ln[x.id] = l;
        }
        for (const x of dr) {
          if (!dRot(x))
            continue;
          dSegs(x).slice(1).forEach(([a, b, oi]) => {
            let l = 0;
            for (const st of arr)
              if (st.s < b && (st.e == null ? 1e9 : st.e) > a)
                l = Math.max(l, ln[st.id] + 1);
            while (ends[l] && ends[l].some(iv => iv[0] < b && a < iv[1]))
              l++;
            while (ends.length <= l)
              ends.push([]);
            ends[l].push([a, b]);
            ln[x.id + '|g' + oi] = l;
          });
        }
        const cmp = UI.density !== 'comfortable';
        const CL = 0;
        const nl = Math.max(1, ends.length, b.hroom ? ub.length : 1), bh = cmp ? 21 : 28, pd0 = cmp ? 3 : 5, pitch = bh + 2, RH = CL + (nl > 1 ? pd0 * 2 + nl * pitch - 1 : (cmp ? 28 : 40)), pd = CL + pd0;
        const unit = b.hroom ? b.hroom.id : r.id;
        let lbl = esc(b.disp || b.row);
        if (b.hroom) {
          let oc = 0;
          for (const x of ub)
            if (OCC[x][TODAY])
              oc++;
          lbl = `${esc(b.hroom.name)}`;
        }
        h += `<div class="r${cmp ? ' cp' : ''}" data-bed="${r.id}" style="height:${RH}px"><div class="lab" style="padding-left:${20 + r.d * 18}px"><span class="bl">${lbl}</span></div><div class="trk" style="width:${W}px">${TDL}`;
        if (UI.showClean) {
          const src = b.hroom ? CLG[b.hroom.id] : CLB[r.id];
          if (src)
            for (const k in src) {
              const d = +k;
              const dp = b.hroom ? src[k].deep : src[k] === 'deep';
              h += `<button class="cch${dp ? ' deep' : ''}" type="button" data-cu="${unit}" data-d="${d}" style="left:${d * dw}px;width:${dw}px" aria-label="${dp ? 'Deep clean' : 'Cleaning'}, ${fmt(d)}" title="${dp ? 'Deep clean' : 'Cleaning'} ${fmt(d)}"></button><i class="cov${dp ? ' deep' : ''}" style="left:${d * dw}px;width:${dw}px"></i>`;
            }
        }
        const ce = b.prop.contractEnd;
        if (ce != null)
          h += `<div class="ce" style="left:${(ce + .5) * dw}px"></div><i class="cel" style="left:${(ce + .5) * dw}px"></i>`;
        for (const s of arr) {
          const x0 = (s.s + .5) * dw, x1 = s.e == null ? W : (s.e + .5) * dw;
          if (x1 <= 0 || x0 >= W)
            continue;
          const L = Math.max(0, x0), R = Math.min(W, x1), w = R - L;
          if (w < 2)
            continue;
          const e = EMP(s.emp);
          const nm = e ? e.name : 'Unknown';
          const cls = ['bk', b.type];
          if (cmp)
            cls.push('cp');
          if (dw >= 28)
            cls.push('ei');
          if (s.e == null)
            cls.push('op');
          if (ISS.cf.has(s.id))
            cls.push('cf');
          if (s.cend && s.e === b.prop.contractEnd)
            cls.push('bce');
          if (UI.sel.has(s.id))
            cls.push('sel');
          if (mIds && !mIds.has(s.id))
            cls.push('dim');
          if (UI.flash === s.id)
            cls.push('fl');
          const warn = ISS.cf.has(s.id) || ISS.pc.has(s.id);
          const label = w > 90 ? esc(nm) + (s.e == null && w > 200 ? '<span class="rsd"></span><span class="oe">Open end</span>' : '') : w > 34 ? esc(initials(nm)) : '';
          h += `<div class="${cls.join(' ')}" data-id="${s.id}" role="button" tabindex="0" aria-label="${esc(nm)}, ${s.e == null ? 'from ' + fmt(s.s) + ', Open end' : fmt(s.s) + ' to ' + fmt(s.e)}" style="left:${L}px;width:${w}px;top:${pd + ln[s.id] * pitch}px;height:${bh}px"><span class="lb">${warn && w > 50 ? `<span class="wi" style="display:inline-flex">${ic('warn', 's12')}</span>` : ''}<span>${label}</span></span>${(() => {
            let o = '';
            for (const z of UI.drafts) {
              if (z.bed !== s.bed || !dRot(z))
                continue;
              for (const [ga, gb] of dSegs(z).slice(1)) {
                const oa = Math.max(ga, s.s), ob = Math.min(gb, s.e == null ? 1e9 : s.e);
                if (ob > oa)
                  o += `<i class="dgo" style="left:${(oa + .5) * dw - L}px;width:${(ob - oa) * dw}px"></i>`;
              }
            }
            return o;
          })()}<span class="hl"></span><span class="hr"></span></div>`;
        }
        for (const x of dr) {
          const L = (x.s + .5) * dw, w = (x.e - x.s) * dw, n = x.e - x.s;
          const e0 = x.emp && EMP(x.emp);
          const days = DUR(n);
          const note = x.note || '';
          const sib = !e0 && b.hroom && dr.some(y => y !== x && !y.emp && y.b && y.b === x.b && y.s === x.s && y.e === x.e && UI.drafts.indexOf(y) < UI.drafts.indexOf(x));
          const lab = sib ? '' : e0 ? (w > 130 ? `<b class="dn">${esc(e0.name)}</b><span class="rsd"></span>${days}` : w > 50 ? `<b class="dn">${esc(w > 100 ? e0.name : initials(e0.name))}</b>` : '') : w > 130 ? `${fmtS(x.s)} to ${fmtS(x.e)}<span class="rsd"></span>${days}` : w > 64 ? days : '';
          const nt = w >= (lab ? 300 : 230);
          h += `<div class="dft${e0 ? ' asg' : ''}${note ? ' hasn' : ''}" data-draft="${x.id}" title="Marked, not saved yet: ${fmt(x.s)} to ${fmt(x.e)}, ${days}${note ? '. Note: ' + esc(note) : ''}" style="left:${L}px;width:${w}px;top:${pd + ln[x.id] * pitch}px;height:${bh}px"><span class="hl"></span><span class="dl">${lab}</span>${nt ? `<span class="rsd nd"></span><input class="dnote" data-note="${x.id}" value="${esc(note)}" placeholder="Add note" aria-label="Note" autocomplete="off" spellcheck="false">` : ''}<span class="hr"></span><button class="dx" type="button" data-act="drm" data-v="${x.id}" aria-label="Remove marked stay" title="Remove">${ic('trash', 's14')}</button></div>`;
        }
        for (const x of dr) {
          if (!dRot(x))
            continue;
          const e0 = x.emp && EMP(x.emp);
          for (const [a, b, oi] of dSegs(x).slice(1)) {
            const gi = oi - 1;
            const L = (a + .5) * dw, w = (b - a) * dw;
            const ovs = overlapsFor(x.bed, [[a, b]]);
            let ov = '';
            for (const o of ovs) {
              const oa = Math.max(a, o.s), ob = Math.min(b, o.e == null ? 1e9 : o.e);
              if (ob > oa)
                ov += `<i class="dgo" style="left:${(oa - a) * dw}px;width:${(ob - oa) * dw}px"></i>`;
            }
            h += `<div class="dgh${ovs.length ? ' cl' : ''}${b === BEDS[x.bed].prop.contractEnd ? ' gce' : ''}${UI.gflash === x.id + '|' + (gi + 1) ? ' gfl' : ''}" title="${e0 ? esc(e0.name) + ', ' : ''}${fmt(a)} to ${fmt(b)}${ovs.length ? ', overlaps ' + esc(EMP(ovs[0].emp).name) : ''}" style="left:${L}px;width:${w}px;top:${pd + (ln[x.id + '|g' + (gi + 1)] ?? ln[x.id]) * pitch}px;height:${bh}px">${ov}<span class="dgl">${w > 110 ? (e0 ? esc(e0.name) : `${fmtS(a)} to ${fmtS(b)}`) : ''}</span></div>`;
          }
        }
        if (dw >= 28) {
          const byS = {}, byE = {};
          for (const x of arr) {
            const ks = x.bed + '|' + x.s;
            (byS[ks] = byS[ks] || []).push(x);
            if (x.e != null) {
              const ke = x.bed + '|' + x.e;
              (byE[ke] = byE[ke] || []).push(x);
            }
          }
          const ev = [];
          for (const k in byS) {
            const d = +k.split('|')[1];
            ev.push(byE[k] ? ['sw', d, byS[k][0], byE[k][0]] : ['in', d, byS[k][0]]);
          }
          for (const k in byE) {
            const d = +k.split('|')[1];
            if (!byS[k])
              ev.push([byE[k][0].cend && d === b.prop.contractEnd ? 'ce' : 'out', d, byE[k][0]]);
          }
          const sz = cmp ? 14 : 16;
          const dk = new Set(), dev = [];
          for (const x of dr) {
            for (const [d, isS] of [[x.s, 1], [x.e, 0]]) {
              const k = x.bed + '|' + d;
              if (dk.has(k))
                continue;
              dk.add(k);
              const adj = isS ? (arr.some(y => y.bed === x.bed && y.e === d) || dr.some(y => y !== x && y.bed === x.bed && y.e === d)) : (arr.some(y => y.bed === x.bed && y.s === d) || dr.some(y => y !== x && y.bed === x.bed && y.s === d));
              dev.push([adj ? 'sw' : isS ? 'in' : d === b.prop.contractEnd ? 'ce' : 'out', d, x]);
            }
          }
          for (const [t, d, x] of dev) {
            if (d < 0 || d >= N)
              continue;
            h += `<span class="ev ev-${t} evp" style="left:${(d + .5) * dw}px;top:${pd + ln[x.id] * pitch + (bh - sz) / 2}px;width:${sz}px;height:${sz}px" aria-hidden="true">${ic(t === 'sw' ? 'swap' : t === 'in' ? 'login' : 'logout')}</span>`;
          }
          for (const [t, d, x] of ev) {
            if (d < 0 || d >= N || dk.has(x.bed + '|' + d))
              continue;
            h += `<span class="ev ev-${t}" style="left:${(d + .5) * dw}px;top:${pd + ln[x.id] * pitch + (bh - sz) / 2}px;width:${sz}px;height:${sz}px" aria-hidden="true">${ic(t === 'sw' ? 'swap' : t === 'in' ? 'login' : 'logout')}</span>`;
          }
        }
        h += '</div></div>';
      }
    }
    {
      const qi = qInfo();
      if (qi && !rows.length) {
        const sb = S.emps.filter(e => qi.em.has(e.id) && !S.stays.some(x => x.emp === e.id && (x.e == null || x.e > TODAY))).slice(0, 6);
        h += `<div class="fnone" role="status"><b>${UI.team && !UI.q ? `Nobody in ${esc(UI.team)} has a stay` : `No stays match “${esc(UI.q)}”`}</b>${sb.map(e => `<div class="fnr">${avatar(e)}<span class="fnn">${esc(e.name)}</span><span class="muted small">${esc(e.no)}${e.team ? ' · ' + esc(e.team) : ''}</span><span class="fns">No stay</span><button class="btn btn-s btn-sm" type="button" data-act="place" data-emp="${e.id}">Place</button></div>`).join('')}</div>`;
      }
    }
    if (cap && UI.capD != null && UI.capD >= 0 && UI.capD < N)
      h += `<div class="capday" style="left:${lw + UI.capD * dw}px;width:${dw}px" aria-hidden="true"></div>`;
    if (cap) {
      for (let i = 0; i < N;) {
        if (tot[i] !== 0) {
          i++;
          continue;
        }
        let j = i;
        while (j < N && tot[j] === 0)
          j++;
        h += `<div class="capz" style="left:${lw + i * dw}px;width:${(j - i) * dw}px" aria-hidden="true"></div>`;
        i = j;
      }
    }
    h += `<div class="hv" id="hv" hidden></div>`;
    cin.classList.toggle('lwc', UI.lwc);
    cin.classList.toggle('mclick', UI.mode === 'click');
    cin.classList.toggle('memp', UI.m2 !== 'pan' && UI.intent === 'emp');
    cin.classList.toggle('mcln', UI.m2 !== 'pan' && UI.intent === 'clean');
    cin.innerHTML = h;
    cin.style.setProperty('--hdh', cin.querySelector('.hd').offsetHeight + 'px');
    ROWMETA = [...cin.querySelectorAll('.r[data-bed]')].map(el => ({ bed: el.dataset.bed, top: el.offsetTop, h: el.offsetHeight, el }));
    UI.flash = null;
    UI.gflash = null;
    saveView();
  }
  function renderLegend() {
    const evi = (c, i) => `<span class="ev ev-${c}" style="position:static;transform:none;width:16px;height:16px;box-shadow:none">${ic(i)}</span>`;
    $('legend').hidden = !UI.legend;
    $('legend').innerHTML = `
 <span class="lg"><span class="sw" style="background:var(--stay-bg);border-color:var(--stay-bd)"></span>Stay</span>
 <span class="lsep"></span>
 <span class="lg">${evi('in', 'login')}Check-in</span>
 <span class="lg">${evi('out', 'logout')}Check-out</span>
 <span class="lg">${evi('sw', 'swap')}Changeover</span>
 <span class="lg"><span class="gch" style="position:static;width:34px;height:12px">${ic('clean', 's12')}<span>12</span></span>Rig or property: rooms cleaned that day</span>
 <span class="lg"><span class="cov" style="position:static;display:inline-block;width:16px;height:14px;border-radius:2px"></span>Room cleaned that day</span>
 <span class="lg"><span class="cov deep" style="position:static;display:inline-block;width:16px;height:14px;border-radius:2px"></span>Deep clean</span>
 <span class="lsep"></span>
 <span class="lg"><span style="display:inline-block;width:3px;height:14px;border-radius:2px;background:var(--ce)"></span>Contract ends: stays end there</span>
 ${UI.cap ? `<span class="lsep"></span><span class="lg"><span class="sw" style="background:var(--dan-bg);border-color:var(--dan-bd)"></span>0 free</span><span class="lg"><span class="sw" style="background:var(--warn-bg);border-color:var(--warn-bd)"></span>1 to 4 free</span>` : ''}
 <span class="lg">How it works ${q('Add employee mode: drag down over several beds to mark stays in one go, keep marking, then press Done. Drag across free days in one bed to add one stay. Drag a stay to move it, drag its ends to change dates. Click mode: click a day or a stay and make changes in the panel, nothing moves by accident. Shift-click to select several stays. Click a day on a property or rig row to add cleaning. Keys: / search, 1 to 4 zoom, plus and minus, F full screen, Cmd or Ctrl Z undo.', 'up')}</span>
`;
  }
  function renderAll() {
    render();
    renderToolbar();
    renderBulk();
    renderDraftBar();
    if (UI.panel)
      renderPanel();
  }
  /* ---------- zoom and pan ---------- */
  function setDw(nw, ax) {
    const lw = labW();
    nw = Math.max(10, Math.min(160, nw));
    if (ax == null)
      ax = lw + (cal.clientWidth - lw) / 2;
    const day = (cal.scrollLeft + ax - lw) / UI.dw;
    UI.dw = nw;
    render();
    renderToolbar();
    cal.scrollLeft = day * nw - ax + lw;
    updRange();
  }
  function scrollToDay(d, smooth) {
    cal.scrollTo({ left: Math.max(0, d * UI.dw), behavior: smooth ? 'smooth' : 'auto' });
  }
  function setFs(on) {
    if (on === UI.fs)
      return;
    const day = (cal.scrollLeft + (cal.clientWidth - labW()) / 2) / UI.dw;
    UI.fs = on;
    document.querySelector('.app').classList.toggle('fs', on);
    if (on) {
      UI.fsNative = false;
      const el = document.documentElement;
      if (el.requestFullscreen) {
        try {
          el.requestFullscreen().then(() => {
            UI.fsNative = true;
          }).catch(() => {
          });
        }
        catch (_) {
        }
      }
    }
    else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {
      });
    }
    render();
    renderToolbar();
    cal.scrollLeft = day * UI.dw - (cal.clientWidth - labW()) / 2;
    updRange();
  }
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) {
      UI.fsNative = true;
    }
    else if (UI.fs && UI.fsNative) {
      UI.fsNative = false;
      setFs(false);
    }
    else
      UI.fsNative = false;
  });
  cal.addEventListener('wheel', e => {
    if (!(e.ctrlKey || e.metaKey))
      return;
    e.preventDefault();
    const r = cal.getBoundingClientRect();
    setDw(UI.dw * Math.exp(-e.deltaY * 0.004), e.clientX - r.left);
  }, { passive: false });
  let rq = 0;
  cal.addEventListener('scroll', () => {
    if (rq)
      return;
    rq = requestAnimationFrame(() => {
      rq = 0;
      updRange();
      saveView();
    });
  });
  /* ---------- jump ---------- */
  function jump(id) {
    const s = STAY(id);
    if (!s)
      return;
    const b = BEDS[s.bed];
    let ch = false;
    for (const g of [b.prop.id, b.rig && b.rig.id])
      if (g && UI.collapsed.has(g)) {
        UI.collapsed.delete(g);
        ch = true;
      }
    if (!UI.types.has(b.type)) {
      UI.types.add(b.type);
      ch = true;
    }
    UI.flash = id;
    render();
    if (ch)
      renderToolbar();
    const m = ROWMETA.find(r => r.bed === s.bed);
    if (m)
      cal.scrollTo({ left: Math.max(0, s.s * UI.dw - 160), top: Math.max(0, m.top - 160), behavior: 'smooth' });
  }
  function issueList(set) {
    return S.stays.filter(s => set.has(s.id)).sort((a, b) => BEDORDER.indexOf(a.bed) - BEDORDER.indexOf(b.bed) || a.s - b.s);
  }
  /* ---------- tooltip ---------- */
  function showTip(el, x, y) {
    if (drag && drag.t === 'sel')
      return;
    const s = STAY(el.dataset.id);
    if (!s)
      return;
    const e = EMP(s.emp);
    const n = s.e == null ? null : s.e - s.s;
    let t = `<b>${esc(e ? e.name : '')}</b><br>${esc(BEDS[s.bed].full)}<br>${s.e == null ? 'From ' + fmt(s.s) + ' · Open end' : fmt(s.s) + ' to ' + fmt(s.e)}${n != null ? ` · ${n} ${n === 1 ? 'night' : 'nights'}` : ''}`;
    if (e && e.team)
      t += '<br>' + esc(e.team);
    if (s.series) {
      const ser = S.stays.filter(x => x.series === s.series).sort((a, b) => a.s - b.s);
      t += '<br>Rotation ' + (s.rn ? esc(s.rn) + ' · ' : '') + rpOf(s) + ', stay ' + (ser.indexOf(s) + 1) + ' of ' + ser.length;
    }
    if (s.cend)
      t += '<br><span class="w">Ends when the contract ends, ' + fmt(BEDS[s.bed].prop.contractEnd) + '</span>';
    if (s.note)
      t += '<br><span style="opacity:.8">' + esc(s.note) + '</span>';
    if (ISS.cf.has(s.id))
      t += '<br><span class="w">Double booking in this bedroom</span>';
    if (ISS.pc.has(s.id))
      t += '<br><span class="w">Runs past the contract end, ' + fmt(BEDS[s.bed].prop.contractEnd) + '</span>';
    htip.innerHTML = t;
    htip.hidden = false;
    placeTip(x, y);
  }
  function placeTip(x, y) {
    const w = htip.offsetWidth, h = htip.offsetHeight;
    let l = x + 14, t = y + 16;
    if (l + w > innerWidth - 8)
      l = x - w - 14;
    if (t + h > innerHeight - 8)
      t = y - h - 12;
    htip.style.left = l + 'px';
    htip.style.top = t + 'px';
  }
  function hideTip() {
    htip.hidden = true;
  }
  /* ---------- pointer interactions ---------- */
  let drag = null;
  const dayAt = (trk, x) => Math.max(0, Math.min(N - 1, Math.floor((x - trk.getBoundingClientRect().left) / UI.dw)));
  cin.addEventListener('pointerdown', e => {
    if (e.button !== 0)
      return;
    closePop();
    if (UI.menu) {
      UI.menu = null;
      renderToolbar();
    }
    if ((UI.m2 === 'pan' || SPACE) && !e.target.closest('.lwh,button')) {
      drag = { t: 'pan', x0: e.clientX, y0: e.clientY, sl: cal.scrollLeft, st: cal.scrollTop, moved: false };
      cin.classList.add('panning');
      cin.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (UI.intent === 'clean' && !UI.placing && !e.target.closest('.cch,.gch,.cm') && !e.target.closest('.lwh,.rl,.lab,button:not(.cch):not(.gch):not(.cm),input,select')) {
      const st = cleanStart(e);
      if (st) {
        drag = st;
        const hv = $('hv');
        if (hv)
          hv.hidden = true;
        drawCmkPv(st);
        cin.setPointerCapture(e.pointerId);
        e.preventDefault();
        return;
      }
    }
    const lh = e.target.closest('.lwh');
    if (lh) {
      if (UI.lwc) {
        UI.lwc = false;
        cin.classList.remove('lwc');
      }
      drag = { t: 'lw', x0: e.clientX, w0: labW(), el: lh };
      lh.classList.add('on');
      lh.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    const bar = e.target.closest('.bk');
    if (bar) {
      const s = STAY(bar.dataset.id);
      if (!s)
        return;
      const mode = e.target.classList.contains('hl') ? 'l' : e.target.classList.contains('hr') ? 'r' : 'm';
      drag = {
        t: 'bar', nodrag: false, id: s.id, mode, x0: e.clientX, y0: e.clientY, el: bar, row: bar.closest('.r'), started: false, mod: e.shiftKey || e.metaKey || e.ctrlKey, sl0: cal.scrollLeft, st0: cal.scrollTop, L0: parseFloat(bar.style.left), W0: parseFloat(bar.style.width), tbed: rowBed(s.bed), dd: 0
      };
      bar.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    const dh = e.target.closest('.dft .hl,.dft .hr');
    if (dh) {
      const el = dh.closest('.dft');
      const x = UI.drafts.find(z => z.id === el.dataset.draft);
      if (!x)
        return;
      drag = {
        t: 'dres', id: x.id, mode: dh.classList.contains('hl') ? 'l' : 'r', x0: e.clientX, sl0: cal.scrollLeft, el, dd: 0, ok: true
      };
      el.classList.add('rsz');
      dh.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    {
      const df = e.target.closest('.dft');
      if (df && !e.target.closest('input,button')) {
        const x = UI.drafts.find(z => z.id === df.dataset.draft);
        if (x) {
          drag = {
            t: 'dmov', id: x.id, x0: e.clientX, y0: e.clientY, sl0: cal.scrollLeft, L0: parseFloat(df.style.left), T0: parseFloat(df.style.top), el: df, dd: 0, tbed: x.bed, started: false
          };
          df.setPointerCapture(e.pointerId);
          e.preventDefault();
          return;
        }
      }
    }
    if (e.target.closest('.cch,.dft'))
      return;
    const trk = e.target.closest('.r[data-bed] > .trk');
    if (trk) {
      const d = dayAt(trk, e.clientX);
      {
        const r0 = ROWMETA.findIndex(m => m.bed === trk.parentNode.dataset.bed);
        drag = {
          t: 'sel', nodrag: false, bed: trk.parentNode.dataset.bed, a: d, b: d, x0: e.clientX, y0: e.clientY, r0, r1: r0, pv: [], trk, started: false, rs: null
        };
      }
      ;
      trk.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
  });
  function autoscroll(e) {
    const r = cal.getBoundingClientRect(), lw = labW();
    if (e.clientX > r.right - 40)
      cal.scrollLeft += 14;
    else if (e.clientX < r.left + lw + 30)
      cal.scrollLeft -= 14;
    if (e.clientY > r.bottom - 30)
      cal.scrollTop += 12;
    else if (e.clientY < r.top + 130)
      cal.scrollTop -= 12;
  }
  window.addEventListener('pointermove', e => {
    if (!drag) {
      if (UI.intent === 'clean' && UI.m2 !== 'pan' && !SPACE && !UI.placing) {
        hideTip();
        const hv = $('hv');
        if (!hv)
          return;
        const row = e.target.closest && e.target.closest('.r[data-bed]');
        const tk = row && row.querySelector(':scope > .trk');
        const ceH = row && BEDS[row.dataset.bed] && BEDS[row.dataset.bed].prop.contractEnd;
        if (tk && e.clientX >= tk.getBoundingClientRect().left && !e.target.closest('.cmk:not(.pv)') && !(ceH != null && dayAt(tk, e.clientX) > ceH)) {
          const d = dayAt(tk, e.clientX);
          hv.hidden = false;
          hv.classList.add('hvc');
          hv.style.left = (labW() + d * UI.dw) + 'px';
          hv.style.top = row.offsetTop + 'px';
          hv.style.width = UI.dw + 'px';
          hv.style.height = (row.offsetHeight - 1) + 'px';
          hv.innerHTML = `<span class="hvcp">${ic('plus', 's14')}</span>`;
        }
        else
          hv.hidden = true;
        return;
      }
      {
        const hv0 = $('hv');
        if (hv0)
          hv0.classList.remove('hvc');
      }
      const bar = e.target.closest && e.target.closest('.bk');
      if (bar && cin.contains(bar)) {
        showTip(bar, e.clientX, e.clientY);
      }
      else
        hideTip();
      {
        const row = e.target.closest && e.target.closest('.r[data-bed]');
        const B = row && BEDS[row.dataset.bed];
        if (B && B.hroom && UI.intent === 'emp' && UI.m2 !== 'pan' && !e.target.closest('.dft,.cch,.cm')) {
          const hv = $('hv');
          const tk = row.querySelector(':scope > .trk');
          const d = dayAt(tk, e.clientX);
          const lt = hotelFreeTop(row, d);
          if (hv && lt != null) {
            hv.hidden = false;
            hv.classList.remove('hvc');
            hv.style.left = (labW() + d * UI.dw) + 'px';
            hv.style.top = row.offsetTop + 'px';
            hv.style.width = UI.dw + 'px';
            hv.style.height = (row.offsetHeight - 1) + 'px';
            hv.innerHTML = UI.dw >= 20 ? `<span class="hvp" style="left:50%;top:${lt}px;transform:translate(-50%,-50%)">${ic('plus', 's14')}</span>` : '';
            return;
          }
        }
      }
      const hv = $('hv');
      if (!hv)
        return;
      const trk = e.target.closest && e.target.closest('.r[data-bed] > .trk');
      if (trk && !bar && !e.target.closest('.cm,.cch,.gch,.dft')) {
        const d = dayAt(trk, e.clientX);
        const row = trk.parentNode;
        hv.hidden = false;
        hv.style.left = (labW() + d * UI.dw) + 'px';
        hv.style.top = row.offsetTop + 'px';
        hv.style.width = UI.dw + 'px';
        hv.style.height = (row.offsetHeight - 1) + 'px';
        let px = 50;
        const rb = row.dataset.bed;
        if (rb) {
          const B = BEDS[rb];
          const ub = B.hroom ? GB[B.hroom.id] : [rb];
          const its = ub.flatMap(x => ISS.by[x] || []).concat(UI.drafts.filter(x => ub.includes(x.bed)));
          const en = its.some(x => x.e === d), st = its.some(x => x.s === d);
          if (en && !st)
            px = 75;
          else if (st && !en)
            px = 25;
        }
        hv.innerHTML = UI.dw >= 28 && rb ? `<span class="hvp" style="left:${px}%">${ic('plus', 's14')}</span>` : '';
      }
      else
        hv.hidden = true;
      return;
    }
    if (drag.t === 'pan') {
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (Math.abs(dx) + Math.abs(dy) > 3)
        drag.moved = true;
      cal.scrollLeft = drag.sl - dx;
      cal.scrollTop = drag.st - dy;
      return;
    }
    if (drag.t === 'lw') {
      setLw(drag.w0 + e.clientX - drag.x0, true);
      return;
    }
    if (drag.nodrag)
      return;
    if (drag.t === 'dmov') {
      const d = drag;
      if (!d.started && Math.abs(e.clientX - d.x0) < 4 && Math.abs(e.clientY - d.y0) < 4)
        return;
      d.started = true;
      autoscroll(e);
      const x = UI.drafts.find(z => z.id === d.id);
      if (!x)
        return;
      d.dd = Math.round((e.clientX - d.x0 + cal.scrollLeft - d.sl0) / UI.dw);
      d.el.style.pointerEvents = 'none';
      const under = document.elementFromPoint(e.clientX, e.clientY);
      d.el.style.pointerEvents = '';
      const row = under && under.closest('.r[data-bed]');
      if (row)
        d.tbed = row.dataset.bed;
      d.el.classList.add('rsz', 'mov');
      d.el.style.left = (d.L0 + d.dd * UI.dw) + 'px';
      d.el.style.transform = `translateY(${e.clientY - d.y0}px)`;
      const tb = d.tbed === rowBed(x.bed) ? x.bed : d.tbed;
      const ok = x.s + d.dd >= 0 && dFree(tb, x.s + d.dd, x.e + d.dd, x.id);
      d.el.classList.toggle('dclash', !ok);
      return;
    }
    if (drag.t === 'dres') {
      autoscroll(e);
      const x = UI.drafts.find(z => z.id === drag.id);
      if (!x)
        return;
      const dw = UI.dw;
      const dd = Math.round((e.clientX - drag.x0 + cal.scrollLeft - drag.sl0) / dw);
      let ns = x.s, ne = x.e;
      if (drag.mode === 'l') {
        ns = Math.max(0, Math.min(x.s + dd, x.e - 1));
        drag.dd = ns - x.s;
      }
      else {
        const ce = BEDS[x.bed].prop.contractEnd;
        ne = Math.min(ce != null ? ce : N, N, Math.max(x.s + 1, x.e + dd));
        drag.dd = ne - x.e;
      }
      drag.el.style.left = ((ns + .5) * dw) + 'px';
      drag.el.style.width = ((ne - ns) * dw) + 'px';
      drag.ok = !!dFitKeep(x, ns, ne);
      drag.el.classList.toggle('dclash', !drag.ok);
      const l = drag.el.querySelector('.dl');
      if (l)
        l.innerHTML = drag.ok ? `${fmtS(ns)} to ${fmtS(ne)}<span class="rsd"></span>${DUR(ne - ns)}` : 'Taken on these dates';
      return;
    }
    if (drag.t === 'bar') {
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.started) {
        if (Math.abs(dx) < 4 && Math.abs(dy) < 4)
          return;
        drag.started = true;
        drag.el.classList.add('drg');
        drag.row.classList.add('rdrg');
        hideTip();
        const hv = $('hv');
        if (hv)
          hv.hidden = true;
      }
      autoscroll(e);
      const s = STAY(drag.id), dw = UI.dw;
      const dd = Math.round((dx + cal.scrollLeft - drag.sl0) / dw);
      drag.dd = dd;
      if (drag.mode === 'm') {
        const y = e.clientY - cin.getBoundingClientRect().top;
        let tr = ROWMETA.find(r => y >= r.top && y < r.top + r.h);
        const orig = ROWMETA.find(r => r.bed === rowBed(s.bed));
        if (!tr)
          tr = ROWMETA.find(r => r.bed === drag.tbed) || orig;
        drag.tbed = tr.bed;
        drag.el.style.transform = `translate(${dd * dw}px,${tr.top - orig.top}px)`;
        const tb = BEDS[tr.bed];
        drag.el.classList.remove('apartment', 'hotel', 'camp');
        drag.el.classList.add(tb.type);
      }
      else if (drag.mode === 'l') {
        const ns = Math.min(s.s + dd, (s.e == null ? N : s.e) - 1);
        drag.dd = ns - s.s;
        const nl = (ns + .5) * dw;
        drag.el.style.left = nl + 'px';
        drag.el.style.width = (drag.L0 + drag.W0 - nl) + 'px';
      }
      else {
        const base = s.e == null ? N : s.e;
        const ne = Math.max(s.s + 1, base + dd);
        drag.dd = ne - base;
        drag.el.style.width = ((ne + .5) * dw - drag.L0) + 'px';
        drag.el.classList.remove('op');
      }
      return;
    }
    if (drag.t === 'sel') {
      const d = dayAt(drag.trk, e.clientX);
      if (!drag.started) {
        if (Math.abs(e.clientX - drag.x0) < 6 && Math.abs(e.clientY - drag.y0) < 6)
          return;
        drag.started = true;
      }
      if (UI.intent === 'clean') {
        if (drag.r0 < 0)
          return;
        autoscroll(e);
        drag.cy = e.clientY;
        drag.r1 = rowIdxAt(e.clientY);
        drawCmkPv(drag);
        return;
      }
      autoscroll(e);
      drag.b = d;
      const canD = UI.intent === 'emp' && !UI.placing && drag.r0 >= 0;
      const hb = canD && BEDS[drag.bed] && BEDS[drag.bed].hroom;
      if (hb) {
        drag.r1 = drag.r0;
        drag.k = hLanes(drag, e.clientY);
        drag.multi = drag.k > 1 || UI.drafts.length > 0;
      }
      else {
        drag.r1 = canD ? rowIdxAt(e.clientY) : drag.r0;
        drag.multi = canD && (drag.r1 !== drag.r0 || UI.drafts.length > 0);
      }
      if (drag.multi) {
        if (drag.rs) {
          drag.rs.remove();
          drag.rs = null;
        }
        drawDraftPv(drag);
        return;
      }
      clearPv(drag);
      const a = Math.min(drag.a, d), b = Math.max(drag.a, d);
      if (!drag.rs) {
        drag.rs = document.createElement('div');
        drag.rs.className = 'rs';
        drag.trk.appendChild(drag.rs);
      }
      drag.rs.style.left = ((a + .5) * UI.dw) + 'px';
      drag.rs.style.width = ((b - a) * UI.dw) + 'px';
      drag.rs.style.display = b > a ? '' : 'none';
      drag.rs.innerHTML = b > a ? fmtS(a) + ' to ' + fmtS(b) + '<span class="rsd"></span>' + DUR(b - a) : '';
    }
  });
  window.addEventListener('pointerup', e => {
    if (!drag)
      return;
    const d = drag;
    drag = null;
    if (d.t === 'pan') {
      cin.classList.remove('panning');
      UI.justPanned = d.moved;
      setTimeout(() => {
        UI.justPanned = false;
      }, 0);
      return;
    }
    if (d.t === 'lw') {
      d.el.classList.remove('on');
      render();
      updRange();
      storeLw();
      return;
    }
    if (d.t === 'dmov') {
      const x = UI.drafts.find(z => z.id === d.id);
      if (!x || !d.started) {
        render();
        return;
      }
      const ns = x.s + d.dd, ne = x.e + d.dd;
      const tb = d.tbed === rowBed(x.bed) ? x.bed : d.tbed;
      if (ns < 0 || (!d.dd && tb === x.bed)) {
        render();
        return;
      }
      const B = BEDS[tb];
      const cand = B.hroom ? [tb, ...GB[B.hroom.id].filter(b => b !== tb)] : [tb];
      const nb = cand.find(b => dFree(b, ns, ne, x.id));
      if (!nb) {
        render();
        toast('That bed is taken on those dates', false);
        return;
      }
      dSnap();
      {
        const ok = aKey(x), nk = aGid({ ...x, bed: nb }) + '|' + ns + '|' + ne;
        if (UI.dg[ok] && !UI.dg[nk])
          UI.dg[nk] = { pat: UI.dg[ok].pat || null };
      }
      x.s = ns;
      x.e = ne;
      x.bed = nb;
      x.fix = null;
      UI.dwin = { s: Math.min(...UI.drafts.map(z => z.s)), e: Math.max(...UI.drafts.map(z => z.e)) };
      if (FX) {
        FX.id === x.id && (UI.rowhl = rowBed(nb));
      }
      render();
      renderDraftBar();
      renderAssign();
      if (FX)
        fxRender();
      return;
    }
    if (d.t === 'dres') {
      const x = UI.drafts.find(z => z.id === d.id);
      if (!x || !d.dd) {
        render();
        return;
      }
      const ns = d.mode === 'l' ? x.s + d.dd : x.s, ne = d.mode === 'r' ? x.e + d.dd : x.e;
      const nb = dFitKeep(x, ns, ne);
      if (!nb) {
        render();
        toast('That bed is taken on those dates', false);
        return;
      }
      dSnap();
      {
        const ok = aKey(x), nk = aGid(x) + '|' + ns + '|' + ne;
        if (UI.dg[ok] && !UI.dg[nk])
          UI.dg[nk] = { pat: UI.dg[ok].pat || null };
      }
      x.s = ns;
      x.e = ne;
      x.bed = nb;
      UI.dwin = { s: ns, e: ne };
      render();
      renderDraftBar();
      return;
    }
    if (d.t === 'bar') {
      if (!d.started) {
        if (d.mod) {
          UI.sel.has(d.id) ? UI.sel.delete(d.id) : UI.sel.add(d.id);
          render();
          renderBulk();
        }
        else {
          UI.sel = new Set([d.id]);
          openStay(d.id);
        }
        return;
      }
      const s = STAY(d.id);
      const e0 = EMP(s.emp);
      if (d.mode === 'm' && d.dd === 0 && d.tbed === rowBed(s.bed)) {
        render();
        return;
      }
      if (d.mode !== 'm' && d.dd === 0) {
        render();
        return;
      }
      snap();
      let msg;
      if (d.mode === 'm') {
        s.s += d.dd;
        if (s.e != null)
          s.e += d.dd;
        const moved = d.tbed !== rowBed(s.bed);
        s.bed = fitBed(moved ? d.tbed : s.bed, s.s, s.e, s.id);
        msg = moved ? `Moved ${e0.name} to ${BEDS[s.bed].full}` : `Moved ${e0.name}'s stay to ${fmt(s.s)}`;
      }
      else if (d.mode === 'l') {
        s.s += d.dd;
        msg = `${e0.name} now checks in ${fmt(s.s)}`;
      }
      else {
        const base = s.e == null ? N : s.e;
        s.e = base + d.dd;
        msg = d.dd > 0 || base === N ? `Extended ${e0.name} to ${fmt(s.e)}` : `${e0.name} now checks out ${fmt(s.e)}`;
      }
      save();
      renderAll();
      warnToast(msg, [s.id]);
      return;
    }
    if (d.t === 'sel') {
      if (d.rs)
        d.rs.remove();
      clearPv(d);
      hideCmkChip();
      const a = Math.min(d.a, d.b), b = Math.max(d.a, d.b);
      if (!UI.placing && UI.intent === 'emp' && d.r0 >= 0 && (d.multi || UI.drafts.length)) {
        commitDrafts(d);
        return;
      }
      if (UI.placing) {
        const em = UI.placing;
        UI.placing = null;
        renderBanner();
        openQuickEmp(d.bed, a, d.started && b > a ? b : null, e.clientX, e.clientY);
        UI.qp.emp = em;
        rqp();
        return;
      }
      if (UI.intent === 'clean') {
        if (d.started && d.r0 >= 0) {
          addCmk(d);
          return;
        }
        if (d.clean && (d.onChip || !d.onRow))
          return;
        if (UI.cmk.length) {
          toggleCmk(rowBed(d.bed), d.a);
          return;
        }
        const hb = BEDS[d.bed].hroom;
        openQuickClean(hb ? { g: hb.id } : { bed: d.bed }, a, e.clientX, e.clientY);
        return;
      }
      openQuickEmp(d.bed, a, d.started && b > a ? b : null, e.clientX, e.clientY);
    }
  });
  window.addEventListener('pointercancel', () => {
    if (drag) {
      if (drag.rs)
        drag.rs.remove();
      clearPv(drag);
      drag = null;
      render();
    }
  });
  cin.addEventListener('click', e => {
    const cu0 = e.target.closest('.cch');
    if (cu0) {
      e.stopPropagation();
      const r = cu0.getBoundingClientRect();
      openCleanRoom(cu0.dataset.cu, +cu0.dataset.d, r.left, r.bottom + 4);
      return;
    }
    const cm0 = e.target.closest('.gch,.cm');
    if (cm0) {
      e.stopPropagation();
      const r = cm0.getBoundingClientRect();
      if (cm0.dataset.cg)
        openCleanDay(cm0.dataset.cg, +cm0.dataset.d, r.left, r.bottom + 4);
      else
        openCleanInfo(cm0.dataset.cm, +cm0.dataset.d, r.left, r.bottom + 4);
      return;
    }
    if (UI.m2 === 'pan' || SPACE || UI.justPanned)
      return;
    {
      const df = e.target.closest('.dft');
      if (df) {
        if (UI.panel && UI.panel.kind === 'assign' && !e.target.closest('.dx,.dnote'))
          aFocus(df.dataset.draft);
        return;
      }
    }
    const trk = e.target.closest('.r.g[data-cl] > .trk');
    if (trk) {
      const d = dayAt(trk, e.clientX);
      const g = trk.parentNode.dataset.g;
      if (UI.intent === 'clean')
        openQuickClean({ g }, d, e.clientX, e.clientY);
      else
        openQuickEmp(GB[g].find(b => !OCC[b][d]) || GB[g][0], d, null, e.clientX, e.clientY);
    }
  });
  cin.addEventListener('dblclick', e => {
    if (e.target.closest('.lwh')) {
      document.documentElement.style.removeProperty('--lw');
      UI.lwc = false;
      UI.lwW = 0;
      render();
      updRange();
      saveView();
    }
  });
  cin.addEventListener('keydown', e => {
    if (e.target.closest('.lwh') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      setLw(labW() + (e.key === 'ArrowLeft' ? -16 : 16));
      render();
      storeLw();
      const h = cin.querySelector('.hdy .lwh');
      if (h)
        h.focus({ preventScroll: true });
      return;
    }
    const bar = e.target.closest('.bk');
    if (bar && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      UI.sel = new Set([bar.dataset.id]);
      openStay(bar.dataset.id);
    }
  });
  cal.addEventListener('pointerleave', () => {
    hideTip();
    const hv = $('hv');
    if (hv)
      hv.hidden = true;
  });
  /* ---------- marking beds (draft stays) ---------- */
  let LASTD = null;
  function rowIdxAt(cy) {
    const y = cy - cin.getBoundingClientRect().top;
    let k = 0;
    for (let i = 0; i < ROWMETA.length; i++) {
      if (ROWMETA[i].top <= y)
        k = i;
      else
        break;
    }
    return k;
  }
  function dFree(b, s, e, ex) {
    if (!bedFree(b, s, e))
      return false;
    return !UI.drafts.some(x => x.id !== ex && x.bed === b && x.s < e && x.e > s);
  }
  function dFitKeep(x, s, e) {
    const B = BEDS[x.bed];
    const u = B.hroom ? [x.bed, ...GB[B.hroom.id].filter(b => b !== x.bed)] : [x.bed];
    return u.find(b => dFree(b, s, e, x.id)) || null;
  }
  let DH = [], DF = [];
  const dState = () => JSON.stringify({ d: UI.drafts, w: UI.dwin, g: UI.dg });
  function dRestore(t) {
    const o = JSON.parse(t);
    UI.drafts = o.d;
    UI.dwin = o.w;
    UI.dg = o.g || {};
  }
  function dSnap() {
    DH.push(dState());
    if (DH.length > 60)
      DH.shift();
    DF = [];
  }
  function dUndo() {
    if (!DH.length)
      return;
    DF.push(dState());
    dRestore(DH.pop());
    render();
    renderDraftBar();
  }
  function dRedo() {
    if (!DF.length)
      return;
    DH.push(dState());
    dRestore(DF.pop());
    render();
    renderDraftBar();
  }
  function dEnd() {
    DH = [];
    DF = [];
    UI.drafts = [];
    UI.dwin = null;
    render();
    renderDraftBar();
  }
  const dOn = () => UI.drafts.length || DH.length || DF.length;
  function dFit(rb, s, e) {
    const B = BEDS[rb];
    const u = B.hroom ? GB[B.hroom.id] : [rb];
    return u.find(x => dFree(x, s, e)) || null;
  }
  function dRange(d) {
    const a = Math.min(d.a, d.b), b = Math.max(d.a, d.b);
    const last = UI.drafts[UI.drafts.length - 1];
    const len = b > a ? b - a : (last ? last.e - last.s : 14);
    return [a, a + len];
  }
  function hLanes(d, cy) {
    const m = ROWMETA[d.r0];
    const n = GB[BEDS[m.bed].hroom.id].length;
    const cmp = UI.density !== 'comfortable';
    const pd = cmp ? 3 : 5, pitch = (cmp ? 21 : 28) + 2;
    const top = cin.getBoundingClientRect().top + m.top;
    const ln = y => Math.max(0, Math.min(n - 1, Math.floor((y - top - pd) / pitch)));
    if (d.l0 == null)
      d.l0 = ln(d.y0);
    return Math.abs(ln(cy) - d.l0) + 1;
  }
  function dRows(d, s, e) {
    if (d.k > 1 && d.r0 >= 0) {
      const m = ROWMETA[d.r0];
      const B = BEDS[m.bed];
      const ce = B.prop.contractEnd;
      if (ce != null && s >= ce)
        return [{ m, bed: null, why: 'ce', e }];
      const ee = ce != null ? Math.min(e, ce) : e;
      const fr = GB[B.hroom.id].filter(b => dFree(b, s, ee));
      const out = [];
      for (let i = 0; i < d.k; i++)
        out.push(fr[i] ? { m, bed: fr[i], e: ee } : { m, bed: null, why: 'taken', e: ee });
      return out;
    }
    const i0 = Math.min(d.r0, d.r1), i1 = Math.max(d.r0, d.r1);
    const out = [];
    for (let i = i0; i <= i1; i++) {
      const m = ROWMETA[i];
      if (!m)
        continue;
      const ce = BEDS[m.bed].prop.contractEnd;
      if (ce != null && s >= ce) {
        out.push({ m, bed: null, why: 'ce', e });
        continue;
      }
      const ee = ce != null ? Math.min(e, ce) : e;
      out.push({ m, bed: dFit(m.bed, s, ee), e: ee });
    }
    return out;
  }
  function clearPv(d) {
    if (d && d.pv) {
      for (const el of d.pv)
        el.remove();
      d.pv = [];
    }
    if (d && d.grow && d.grow.length) {
      for (const [el, h] of d.grow)
        el.style.height = h;
      d.grow = [];
      for (const m of ROWMETA) {
        m.top = m.el.offsetTop;
        m.h = m.el.offsetHeight;
      }
    }
  }
  function drawDraftPv(d) {
    clearPv(d);
    const [s, e] = dRange(d);
    const R = dRows(d, s, e);
    const nf = R.filter(x => x.bed).length;
    let first = true;
    const dw = UI.dw;
    for (const x of R) {
      const xe = x.e;
      const el = document.createElement('div');
      el.className = 'rs ' + (x.bed ? 'dpv' : 'dpx') + (x.bed && xe < e ? ' dpce' : '');
      el.style.left = ((s + .5) * dw) + 'px';
      el.style.width = ((xe - s) * dw) + 'px';
      if (x.bed && first) {
        el.innerHTML = `${nf} ${nf === 1 ? 'bed' : 'beds'}<span class="rsd"></span>${fmtS(s)} to ${fmtS(xe)}<span class="rsd"></span>${DUR(xe - s)}`;
        first = false;
      }
      else if (!x.bed)
        el.textContent = x.why === 'ce' ? 'Contract ended' : 'Taken';
      const t = x.m.el.querySelector('.trk');
      if (t) {
        t.appendChild(el);
        d.pv.push(el);
        if (BEDS[x.m.bed].hroom) {
          const L = (s + .5) * dw, R = (xe + .5) * dw;
          const bs = [...t.querySelectorAll('.bk,.dft,.rs.dpv,.rs.dpx')].filter(b => b !== el && b.style.top !== '' && !isNaN(parseFloat(b.style.top))).filter(b => {
            const l = parseFloat(b.style.left), w = parseFloat(b.style.width);
            return l < R - 1 && l + w > L + 1;
          });
          if (bs.length) {
            const bh = parseFloat(bs[0].style.height);
            const top = Math.max(...bs.map(b => parseFloat(b.style.top) + parseFloat(b.style.height))) + 2;
            el.style.top = top + 'px';
            el.style.height = bh + 'px';
            const need = top + bh + (UI.density !== 'comfortable' ? 3 : 5);
            if (need > x.m.el.offsetHeight) {
              d.grow = d.grow || [];
              d.grow.push([x.m.el, x.m.el.style.height]);
              x.m.el.style.height = need + 'px';
              for (const m of ROWMETA) {
                m.top = m.el.offsetTop;
                m.h = m.el.offsetHeight;
              }
            }
          }
          else {
            const cmp = UI.density !== 'comfortable';
            el.style.top = (cmp ? 3 : 5) + 'px';
            el.style.height = (cmp ? 21 : 28) + 'px';
          }
        }
      }
    }
  }
  function commitDrafts(d) {
    const [s, e] = dRange(d);
    const R = dRows(d, s, e);
    let n = 0, sk = 0, skc = 0;
    if (R.some(x => x.bed))
      dSnap();
    const bm = {};
    for (const x of R) {
      if (x.bed) {
        const xe = x.e;
        const g = (BEDS[x.bed].rig || BEDS[x.bed].prop).id;
        let b = bm[g];
        if (!b) {
          const ex = UI.drafts.find(y => y.b && aGid(y) === g && y.s === s && y.e === xe);
          b = bm[g] = ex ? ex.b : 'b' + (UI.dseq++);
        }
        UI.drafts.push({
          id: 'd' + (UI.dseq++), bed: x.bed, s, e: xe, b
        });
        n++;
      }
      else if (x.why === 'ce')
        skc++;
      else
        sk++;
    }
    if (n)
      UI.dwin = { s, e };
    render();
    renderDraftBar();
    const msg = [sk ? `${sk} ${sk === 1 ? 'bed' : 'beds'} already taken` : '', skc ? `${skc} after the contract ends` : ''].filter(Boolean).join(', ');
    if (msg)
      toast(`Skipped: ${msg}`, false);
  }
  function gcnt(g, tonight) {
    return '' /* no "N free" next to names (Olaf 26.10.2026) */;
    if (UI.drafts.length && UI.dwin) {
      const { s, e } = UI.dwin;
      let n = 0;
      for (const b of GB[g]) {
        let f = true;
        for (let i = Math.max(0, s); i < Math.min(N, e); i++)
          if (OCC[b][i]) {
            f = false;
            break;
          }
        if (f)
          n++;
      }
      return `<span class="cnt cw" title="${n} free every night ${fmt(s)} to ${fmt(e)}">${n} free</span>`;
    }
    return `<span class="cnt" title="Available tonight">${tonight} free</span>`;
  }
  function renderDraftBar() {
    let b = $('draftbar');
    const n = UI.drafts.length;
    if (UI.panel && UI.panel.kind === 'assign') {
      if (n) {
        if (b)
          b.remove();
        renderAssign();
        return;
      }
      closePanel(true);
      return;
    }
    if (!dOn()) {
      if (b)
        b.remove();
      return;
    }
    const props = new Set(UI.drafts.map(x => BEDS[x.bed].prop.id)).size;
    if (!b) {
      b = document.createElement('div');
      b.id = 'draftbar';
      b.className = 'bulk dbar';
      dock.appendChild(b);
    }
    b.innerHTML = `<button class="btn btn-sm btn-ico" type="button" data-act="dundo2" aria-label="Undo" title="Undo (Cmd Z)"${DH.length ? '' : ' disabled'}>${ic('undo', 's14')}</button><button class="btn btn-sm btn-ico" type="button" data-act="dredo" aria-label="Redo" title="Redo (Cmd Shift Z)"${DF.length ? '' : ' disabled'}>${ic('redo', 's14')}</button><span class="sep"></span>${n ? `<span><b style="font-weight:600">${n}</b> ${n === 1 ? 'stay' : 'stays'} marked <span class="mw">in ${props} ${props === 1 ? 'property' : 'properties'}</span></span>` : '<span class="mw">No stays marked</span>'}${q('Keep dragging over free beds to mark more. Drag down to mark several beds at once. Click a bed to mark the same number of days from that day. Drag the ends of a marked stay to change its dates. Hover it and use the trash can to remove it. Nothing is saved until you add employees.', 'up')}<span class="sep"></span>${n ? `<button class="btn btn-sm" type="button" data-act="dclr">Clear</button><button class="btn btn-sm dok" type="button" data-act="ddone">Done</button>` : `<button class="btn btn-sm btn-ico" type="button" data-act="dend" aria-label="Close" title="Close">${ic('x', 's14')}</button>`}`;
  }
  /* ---------- assign marked stays ---------- */
  let LASTSAVE = null, AC = null;
  function dg(k) {
    return UI.dg[k] || (UI.dg[k] = { pat: null });
  }
  function effPat(x) {
    return x.pat || null;
  }
  function samePat(a, b) {
    return (!a && !b) || (!!a && !!b && a.off === b.off && (a.name || '') === (b.name || '') && !!a.endOn === !!b.endOn && (a.until ?? null) === (b.until ?? null));
  }
  function pLabel(p, len) {
    if (!p)
      return 'Single stay';
    const on = p.on ?? len;
    return (p.name ? `${p.name} · ${on}/${p.off}` : `${on}/${p.off}`) + (p.until != null ? ` · to ${fmtS(p.until)}` : '');
  }
  function aGid(x) {
    const B = BEDS[x.bed];
    return B.rig ? B.rig.id : B.prop.id;
  }
  function aKey(x) {
    return aGid(x) + '|' + (x.b || (x.s + '|' + x.e));
  }
  function dRot(x) {
    const p = effPat(x);
    if (!p)
      return null;
    return { on: p.on ?? (x.e - x.s), off: p.off, until: p.until != null ? p.until : null, name: p.name || '' };
  }
  function dSegsRaw(x) {
    const r = dRot(x);
    let sg = [[x.s, x.e, 0]];
    if (r) {
      const end = r.until == null ? N : r.until;
      let a = x.e + r.off;
      while (a < end && sg.length < 80) {
        const b = Math.min(a + r.on, end);
        if (b <= a)
          break;
        sg.push([a, b, sg.length]);
        a += r.on + r.off;
      }
    }
    const ce = BEDS[x.bed].prop.contractEnd;
    if (ce != null)
      sg = sg.filter(([a]) => a < ce).map(([a, b, i]) => [a, Math.min(b, ce), i]);
    return sg;
  }
  function segClash(x, a, b) {
    if (overlapsFor(x.bed, [[a, b]]).length)
      return true;
    return !!(x.emp && S.stays.some(z => z.emp === x.emp && z.s < b && (z.e == null ? 1e9 : z.e) > a));
  }
  function rawClashIdx(x) {
    return dSegsRaw(x).filter(([a, b]) => segClash(x, a, b)).map(g => g[2]);
  }
  function dSegs(x) {
    let sg = dSegsRaw(x);
    if (x.fix === 'skip')
      sg = sg.filter(([a, b, i]) => i === 0 || !segClash(x, a, b));
    else if (x.fix === 'end') {
      const k = sg.findIndex(([a, b, i]) => i > 0 && segClash(x, a, b));
      if (k > 0)
        sg = sg.slice(0, k);
    }
    return sg;
  }
  function aOpen(x) {
    return x.fix === 'keep' ? [] : aClashes(x);
  }
  function cWho(x) {
    const cl = aClashes(x);
    const ns = [...new Set(cl.map(c => c.kind === 'bed' ? c.who : 'their other stay in ' + c.where))];
    return ns.length > 1 ? ns[0] + ' and ' + (ns.length - 1) + ' more' : ns[0] || '';
  }
  function cCount(n) {
    return n + ' ' + (n === 1 ? 'stay' : 'stays');
  }
  function freeBedFor(x) {
    const segs = dSegsRaw(x).map(g => [g[0], g[1]]);
    const B = BEDS[x.bed];
    const ok = b => b !== x.bed && BEDS[b].type === B.type && !UI.drafts.some(z => z.id !== x.id && z.bed === b && dSegs(z).some(([a, c]) => segs.some(([p, q]) => a < q && p < c))) && !overlapsFor(b, segs).length;
    const same = BEDORDER.filter(b => BEDS[b].prop === B.prop);
    return same.find(ok) || BEDORDER.find(ok) || null;
  }
  function aGOrd(x) {
    return BEDORDER.indexOf(GB[aGid(x)][0]);
  }
  function aOrder() {
    return [...UI.drafts].sort((a, b) => aGOrd(a) - aGOrd(b) || a.s - b.s || a.e - b.e || BEDORDER.indexOf(a.bed) - BEDORDER.indexOf(b.bed));
  }
  function aCands(x, qs) {
    const segs = dSegs(x);
    const t = (qs || '').trim().toLowerCase();
    const hold = new Set(unplaced().map(e => e.id));
    const ov = (A, B) => A.some(([a, b]) => B.some(([c, d]) => a < (d == null ? 1e9 : d) && c < (b == null ? 1e9 : b)));
    const out = [];
    for (const e of S.emps) {
      if (t && !(e.name + ' ' + e.no + ' ' + e.team).toLowerCase().includes(t))
        continue;
      let why = '';
      const o = UI.drafts.find(y => y.id !== x.id && y.emp === e.id && ov(dSegs(y), segs));
      if (o)
        why = 'Picked for ' + bedLbl(o.bed) + ', ' + placeOf(o.bed);
      else {
        const st = S.stays.filter(z => z.emp === e.id && segs.some(([a, b]) => a < (z.e == null ? 1e9 : z.e) && z.s < b)).sort((a, b) => a.s - b.s)[0];
        if (st)
          why = 'In ' + bedLbl(st.bed) + ' ' + fmtS(st.s) + ' to ' + (st.e == null ? 'open end' : fmtS(st.e));
      }
      out.push({ e, why, hold: hold.has(e.id) });
    }
    out.sort((a, b) => (!!a.why - !!b.why) || (b.hold - a.hold) || a.e.name.localeCompare(b.e.name, 'nb'));
    return out;
  }
  function empSub(e) {
    return esc(e.no) + (e.team ? '<span class="rsd"></span>' + esc(e.team) : '');
  }
  function aList(id) {
    const x = UI.drafts.find(z => z.id === id);
    if (!x)
      return '';
    const c = aCands(x, AC.q);
    const free = c.filter(o => !o.why), busy = c.filter(o => o.why);
    let h = free.slice(0, 40).map((o, i) => `<button type="button" class="mi${i === AC.i ? ' on' : ''}" data-act="apick" data-v="${id}" data-emp="${o.e.id}">${avatar(o.e)}<span class="mt"><span>${esc(o.e.name)}</span><span class="ms">${empSub(o.e)}</span></span>${o.hold ? `<span style="margin-left:auto">${stPill(['hold', 'Standby'])}</span>` : ''}</button>`).join('');
    if (!free.length)
      h += '<div class="mh">Nobody is free on these dates</div>';
    else if (free.length > 40)
      h += `<div class="mh">${free.length - 40} more, type to narrow</div>`;
    if (busy.length)
      h += `<div class="msep"></div><div class="mh">Busy on these dates</div>` + busy.slice(0, 6).map(o => `<div class="mi dis" title="${esc(o.why)}">${avatar(o.e)}<span class="mt"><span>${esc(o.e.name)}</span><span class="ms">${empSub(o.e)}</span></span></div>`).join('') + (busy.length > 6 ? `<div class="mh">${busy.length - 6} more busy</div>` : '');
    return h;
  }
  function aShowList() {
    if (!AC)
      return;
    const inp = layer.querySelector(`input[data-ain="${AC.id}"]`);
    layer.querySelectorAll('.acl').forEach(n => {
      if (!inp || !inp.closest('.apk').contains(n))
        n.remove();
    });
    if (!inp)
      return;
    const host = inp.closest('.apk');
    let l = host.querySelector('.acl');
    if (!l) {
      l = document.createElement('div');
      l.className = 'acl';
      l.setAttribute('role', 'listbox');
      host.appendChild(l);
    }
    l.innerHTML = aList(AC.id);
    const on = l.querySelector('.mi.on');
    if (on)
      on.scrollIntoView({ block: 'nearest' });
  }
  function aHideList() {
    layer.querySelectorAll('.acl').forEach(n => n.remove());
  }
  function aPick(id, emp) {
    const x = UI.drafts.find(z => z.id === id);
    if (!x)
      return;
    dSnap();
    x.emp = emp;
    AC = null;
    const ord = aOrder();
    const i = ord.findIndex(z => z.id === id);
    const nx = ord.slice(i + 1).concat(ord.slice(0, i)).find(z => !z.emp);
    if (nx)
      UI.aopen.add(aGid(nx));
    render();
    renderAssign(nx ? `input[data-ain="${nx.id}"]` : null);
  }
  function aClashes(x) {
    const segs = dSegs(x);
    const out = [];
    segs.forEach(([a, b, i]) => {
      const ov = overlapsFor(x.bed, [[a, b]]);
      if (ov.length) {
        out.push({
          i, a, b, who: EMP(ov[0].emp).name, kind: 'bed', os: ov[0].s, oe: ov[0].e, oid: ov[0].id
        });
        return;
      }
      if (x.emp) {
        const st = S.stays.find(z => z.emp === x.emp && z.s < b && (z.e == null ? 1e9 : z.e) > a);
        if (st)
          out.push({
            i, a, b, kind: 'emp', where: bedLbl(st.bed) + ', ' + placeOf(st.bed), os: st.s, oe: st.e, oid: st.id
          });
      }
    });
    return out;
  }
  function clashTxt(c, x) {
    return `${c.i === 0 ? 'The marked stay' : 'Stay ' + (c.i + 1)} ${fmtS(c.a)} to ${fmtS(c.b)}: ${c.kind === 'bed' ? `${esc(c.who)} is in ${esc(bedLbl(x.bed))} ${fmtS(c.os)} to ${c.oe == null ? 'open end' : fmtS(c.oe)}` : `${esc(EMP(x.emp).name)} is already in ${esc(c.where)} then`}`;
  }
  function aWarn(x) {
    const cl = aOpen(x);
    if (cl.length) {
      const fx = FX && FX.id === x.id;
      return `<button type="button" class="awarn${fx ? ' on' : ''}" data-act="fxopen" data-v="${x.id}">${ic('warn', 's12')}<span>Clashes with ${esc(cWho(x))} (${cCount(cl.length)})</span><span class="awf">How to fix</span></button>`;
    }
    if (x.fix) {
      const n = rawClashIdx(x).length;
      const t = x.fix === 'skip' ? `Skips the ${cCount(n)} that clash` : x.fix === 'end' ? `Rotation ends before the first clash` : `Placed anyway, ${cCount(n)} double booked`;
      return `<div class="ainfo"><span>${t}</span><span class="rsd"></span><button type="button" class="alink" data-act="fxundo" data-v="${x.id}">Undo</button></div>`;
    }
    const segs = dSegs(x);
    const ce = BEDS[x.bed].prop.contractEnd;
    if (ce != null && segs.length && segs[segs.length - 1][1] === ce)
      return `<div class="ainfo"><i class="ced"></i><span>Ends ${fmt(ce)}, when the contract ends</span></div>`;
    return '';
  }
  function aRow(x, hs, he) {
    const e = x.emp && EMP(x.emp);
    const B = BEDS[x.bed];
    const rl = B.type === 'camp' ? B.label : B.hroom ? B.hroom.name.replace('Room ', '') + ', ' + (B.disp || '').toLowerCase() : B.label;
    const p = effPat(x);
    const sel = UI.asel.has(x.id);
    return `<div class="arow${sel ? ' sel' : ''}" data-draft="${x.id}"><button type="button" class="qx acb" data-act="asel" data-v="${x.id}" role="checkbox" aria-checked="${sel}" aria-label="Select ${esc(rl)}">${ck(sel)}</button><button type="button" class="arl" data-act="ajump" data-v="${x.id}" title="Show in the calendar">${esc(rl)}</button><div class="apk">${e ? `<span class="chp">${avatar(e)}<span>${esc(e.name)}</span><button type="button" data-act="aclr" data-v="${x.id}" aria-label="Remove ${esc(e.name)}">${ic('x', 's14')}</button></span>` : `<label class="in">${ic('search')}<input data-ain="${x.id}" placeholder="Add employee" autocomplete="off" aria-label="Employee for ${esc(rl)}"></label>`}</div><button type="button" class="pchip${p ? ' rot' : ''}" data-act="pmenu" data-v="${x.id}" aria-haspopup="menu" title="${esc(pLabel(p, x.e - x.s))}"><span>${esc(pLabel(p, x.e - x.s))}</span>${ic('down', 's12')}</button><button type="button" class="qx adel" data-act="drm" data-v="${x.id}" aria-label="Remove marked stay" title="Remove">${ic('trash', 's14')}</button>${aWarn(x)}
 <div class="asub">${hs != null && (x.s !== hs || x.e !== he) ? `<span class="adt">${fmtS(x.s)} to ${fmtS(x.e)} · ${DUR(x.e - x.s)}</span><span class="rsd"></span>` : ''}<input class="anote${x.note ? ' has' : ''}" data-note="${x.id}" value="${esc(x.note || '')}" placeholder="Add note" aria-label="Note" autocomplete="off" spellcheck="false"></div></div>`;
  }
  function stForm(o) {
    const pat = o.pat;
    const rot = !!pat;
    const att = o.t === 'sec' ? `data-t="sec" data-k="${o.k}"` : `data-t="row" data-v="${o.id}"`;
    const ce = GROUPS[o.gid].prop.contractEnd;
    let h = `<div class="stf" ${att}><span class="stl">Stay type</span><div class="rds" role="radiogroup" aria-label="Stay type"><button type="button" class="rdo" role="radio" aria-checked="${!rot}" data-act="stset" data-v="single"><span class="rd ${rot ? '' : 'on'}"></span>Single stay</button><button type="button" class="rdo" role="radio" aria-checked="${rot}" data-act="stset" data-v="rot"><span class="rd ${rot ? 'on' : ''}"></span>Rotation</button>${q(o.t === 'sec' ? 'Applies to every bed in this section. Single stay keeps the marked dates. Rotation repeats them: days on, then days off, until it ends. To give one person something else, use Change for this person on their row.' : 'Only for this person. Same as section takes them back to the section.')}</div>`;
    if (rot) {
      const sug = pSugs(o.len, true).filter(z => !(z.on === o.len && z.off === pat.off && (z.name || '') === (pat.name || ''))).filter(z => z.n > 0).slice(0, 4);
      h += `<span class="stl">Days</span><div class="stg">${stStep('on', o.len)}<span class="small">on</span>${stStep('off', pat.off)}<span class="small">off</span></div>`;
      if (sug.length)
        h += `<span class="stl"></span><div class="stu"><span class="small muted">Used before</span>${sug.map(z => `<button type="button" class="uch" data-act="stuse" data-on="${z.on}" data-off="${z.off}" data-name="${esc(z.name || '')}" title="${z.n} ${z.n === 1 ? 'person' : 'people'}">${z.name ? esc(z.name) + ' · ' : ''}${z.on}/${z.off}</button>`).join('')}</div>`;
      h += `<span class="stl">Ends</span><div class="ste"><button type="button" class="stck" role="checkbox" aria-checked="${!!pat.endOn}" data-act="stend">${ck(!!pat.endOn)}On a set date</button>${pat.endOn ? `<div class="in">${ic('cal')}<input data-stuntil="1" data-dp data-min="${o.t === 'sec' ? '' : ''}" value="${pat.until != null ? fmt(pat.until) : ''}" placeholder="Pick the last day" aria-label="Last day"></div>` : `<span class="small muted">${ce != null ? `Runs until the contract ends, ${fmt(ce)}` : 'Keeps going, no end date'}</span>`}</div>`;
      h += `<span class="stl">Name <span class="opt">Optional</span></span><div class="in"><input data-stname="1" value="${esc(pat.name || '')}" placeholder="For example Team B" autocomplete="off"></div>`;
    }
    return h + '</div>';
  }
  function stStep(f, v) {
    return `<span class="stp3"><button type="button" data-act="stn" data-f="${f}" data-d="-1" aria-label="Fewer">${ic('minus', 's14')}</button><input data-stn="${f}" value="${v}" inputmode="numeric" aria-label="Days ${f}"><button type="button" data-act="stn" data-f="${f}" data-d="1" aria-label="More">${ic('plus', 's14')}</button></span>`;
  }
  function stT(el) {
    const f = el.closest('.stf');
    if (!f)
      return null;
    if (f.dataset.t === 'sec') {
      const k = f.dataset.k;
      const all = UI.drafts.filter(x => aKey(x) === k);
      const xs = all.filter(x => x.pat === undefined);
      return {
        t: 'sec', k, xs, all, pat: dg(k).pat || null
      };
    }
    const x = UI.drafts.find(z => z.id === f.dataset.v);
    return x ? {
      t: 'row', x, xs: [x], all: [x], pat: effPat(x)
    } : null;
  }
  function stPut(T, pat) {
    if (T.t === 'sec')
      dg(T.k).pat = pat;
    else
      T.x.pat = pat;
  }
  function stLen(T, on) {
    const cap = x => {
      const ce = BEDS[x.bed].prop.contractEnd;
      return ce != null ? Math.min(x.s + on, ce) : x.s + on;
    };
    const xs = T.xs.length ? T.xs : T.all;
    const bad = xs.find(x => cap(x) <= x.s || !dFitKeep(x, x.s, cap(x)));
    if (bad) {
      toast(`Can't make it ${on} days: ${bedLbl(bad.bed)} is taken`, false);
      return false;
    }
    for (const x of xs) {
      const ne = cap(x);
      x.bed = dFitKeep(x, x.s, ne);
      x.e = ne;
    }
    return true;
  }
  function stDone() {
    render();
    renderAssign();
    if (STP)
      renderSTP();
  }
  let STP = null;
  function openSTP(btn) {
    closeSTP();
    closePM();
    STP = { t: btn.dataset.t, k: btn.dataset.k, id: btn.dataset.v, rect: btn.getBoundingClientRect() };
    renderSTP();
  }
  function closeSTP() {
    const el = $('stpop');
    if (el)
      el.remove();
    STP = null;
  }
  function renderSTP() {
    if (!STP)
      return;
    let o;
    if (STP.t === 'sec') {
      const all = UI.drafts.filter(x => aKey(x) === STP.k);
      if (!all.length) {
        closeSTP();
        return;
      }
      const f = all.find(x => x.pat === undefined) || all[0];
      o = { t: 'sec', k: STP.k, gid: aGid(f), len: f.e - f.s, pat: dg(STP.k).pat || null };
    }
    else {
      const x = UI.drafts.find(z => z.id === STP.id);
      if (!x) {
        closeSTP();
        return;
      }
      o = { t: 'row', id: x.id, gid: aGid(x), len: x.e - x.s, pat: effPat(x), own: x.pat !== undefined };
    }
    let el = $('stpop');
    if (!el) {
      el = document.createElement('div');
      el.id = 'stpop';
      el.className = 'stpop';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', 'Stay type');
      layer.appendChild(el);
    }
    el.innerHTML = `<div class="stph"><b>${o.t === 'sec' ? 'All beds in this section' : 'Only this person'}</b></div>${stForm(o)}<div class="stpf">${o.own ? `<button type="button" class="btn btn-g btn-sm" data-act="ownreset" data-v="${o.id}">Same as section</button>` : ''}<span class="grow"></span><button type="button" class="btn btn-s btn-sm" data-act="stclose">Done</button></div>`;
    const r = STP.rect;
    const w = el.offsetWidth, h = el.offsetHeight;
    let l = Math.max(8, Math.min(r.right - w, innerWidth - w - 8));
    let t = r.bottom + 6;
    if (t + h > innerHeight - 8)
      t = Math.max(8, r.top - h - 6);
    el.style.left = l + 'px';
    el.style.top = t + 'px';
  }
  function openAssign() {
    closePop();
    aHideList();
    UI.panel = { kind: 'assign' };
    const o = aOrder();
    UI.aopen = new Set(o.length ? [aGid(o[0])] : []);
    const b = $('draftbar');
    if (b)
      b.remove();
    renderAssign();
    render();
  }
  function renderAssign(focusSel) {
    if (!UI.panel || UI.panel.kind !== 'assign')
      return;
    for (const id of [...UI.asel])
      if (!UI.drafts.some(x => x.id === id))
        UI.asel.delete(id);
    const props = new Map();
    for (const x of aOrder()) {
      const gid = aGid(x);
      if (!props.has(gid))
        props.set(gid, new Map());
      const m = props.get(gid);
      const k = aKey(x);
      if (!m.has(k))
        m.set(k, []);
      m.get(k).push(x);
    }
    let body = '';
    {
      const sx = aOrder().filter(x => UI.asel.has(x.id));
      if (!sx.length)
        UI.bsnap = null;
      if (sx.length) {
        const labs = [...new Set(sx.map(x => pLabel(effPat(x), x.e - x.s)))];
        body += `<div class="abulk"><span><b>${sx.length}</b> selected</span><span class="sep"></span><button type="button" class="pchip dark" data-act="pmenu" data-v="${sx[0].id}" aria-haspopup="menu"><span>${esc(labs.length === 1 ? labs[0] : 'Mixed')}</span>${ic('down', 's12')}</button><span class="grow"></span>${(() => {
          const k = sx.filter(x => x.emp).length;
          return `<button type="button" class="btn btn-sm btn-ico" data-act="aselsave" aria-label="Save" title="Save">${ic('check', 's14')}</button>`;
        })()}<button type="button" class="btn btn-sm btn-ico" data-act="aselrm" aria-label="Remove the selected marked stays" title="Remove">${ic('trash', 's14')}</button><button type="button" class="btn btn-sm btn-ico" data-act="aselclr" aria-label="Discard changes" title="Discard changes">${ic('x', 's14')}</button></div>`;
      }
    }
    for (const [gid, secs] of props) {
      const all = [...secs.values()].flat();
      const na = all.filter(x => x.emp).length;
      const op = UI.aopen.has(gid);
      const G = GROUPS[gid];
      const nm = G.rig ? G.name + ', ' + G.prop.name : G.name;
      const ns = all.filter(x => UI.asel.has(x.id)).length;
      body += `<div class="agrp${op ? ' open' : ''}"><div class="aghw"><button type="button" class="qx acb" data-act="aselall" data-v="${gid}" role="checkbox" aria-checked="${ns === all.length}" aria-label="Select everyone in ${esc(nm)}">${ns && ns < all.length ? `<span class="cb on">${ic('minus')}</span>` : ck(ns === all.length)}</button><button type="button" class="agh" data-act="atog" data-v="${gid}" aria-expanded="${op}"><span class="chev${op ? '' : ' c'}">${ic('down', 's14')}</span>${tyIc(G.type)}<b>${esc(nm)}</b>${(() => {
        const n = all.filter(x => aOpen(x).length).length;
        return n ? `<span class="aclb">${n} ${n === 1 ? 'clash' : 'clashes'}</span>` : '';
      })()}<span class="agc${na === all.length ? ' ok' : ''}">${na === all.length ? ic('check', 's12') : ''}${na} of ${all.length} assigned</span></button></div>`;
      if (op) {
        for (const [k, xs] of secs) {
          const g = dg(k);
          const cnt = {};
          const base = xs.filter(x => x.pat === undefined);
          for (const x of (base.length ? base : xs)) {
            const q2 = x.s + '|' + x.e;
            cnt[q2] = (cnt[q2] || 0) + 1;
          }
          const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || (+a.split('|')[0]) - (+b.split('|')[0]))[0].split('|');
          const s = +top[0], e = +top[1], on = e - s;
          body += `<section class="asec"><div class="ash"><b>${fmtS(s)} to ${fmtS(e)}<span class="rsd"></span>${DUR(on)}</b><span class="muted small">${xs.length} ${xs.length === 1 ? 'bed' : 'beds'}</span></div>
`;
          for (const x of xs)
            body += aRow(x, s, e);
          body += '</section>';
        }
      }
      body += '</div>';
    }
    if (!S.emps.length)
      body = emptyEmps(`Add employees to the project, then place them in the ${UI.drafts.length === 1 ? 'bed' : UI.drafts.length + ' beds'} you marked.`);
    const n = UI.drafts.length, a = UI.drafts.filter(x => x.emp).length;
    const nsel = UI.drafts.filter(x => UI.asel.has(x.id)).length;
    mountPanel(panelShell('Assign employees', `${n} marked ${n === 1 ? 'stay' : 'stays'}, ${a} assigned`, body, `<button class="btn btn-g" type="button" data-act="aback">${ic('left', 's14')}Back to marking</button><span class="grow"></span><button class="btn btn-p" type="button" data-act="asave"${a ? '' : ' disabled'}>${a ? `Place ${a} ${a === 1 ? 'employee' : 'employees'}` : 'Place employees'}${(() => {
      const n = UI.drafts.filter(x => x.emp && aOpen(x).length).length;
      return n ? `<span class="bsep"></span><span class="bcl">${n} ${n === 1 ? 'clash' : 'clashes'}</span>` : '';
    })()}</button>`), focusSel);
  }
  function aFocus(id) {
    const x = UI.drafts.find(z => z.id === id);
    if (x && !UI.aopen.has(aGid(x))) {
      UI.aopen.add(aGid(x));
      renderAssign();
    }
    const r = layer.querySelector(`.arow[data-draft="${id}"]`);
    if (!r)
      return;
    r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    r.classList.add('fl2');
    setTimeout(() => r.classList.remove('fl2'), 900);
    const i = r.querySelector('input');
    if (i)
      i.focus({ preventScroll: true });
  }
  function aJump(id) {
    const x = UI.drafts.find(z => z.id === id);
    if (!x)
      return;
    const B = BEDS[x.bed];
    let ch = false;
    for (const g of [B.prop.id, B.rig && B.rig.id])
      if (g && UI.collapsed.has(g)) {
        UI.collapsed.delete(g);
        ch = true;
      }
    if (ch)
      render();
    const m = ROWMETA.find(r => r.bed === rowBed(x.bed));
    if (m)
      cal.scrollTo({ left: Math.max(0, x.s * UI.dw - 160), top: Math.max(0, m.top - 160), behavior: 'smooth' });
    const d = cin.querySelector(`.dft[data-draft="${id}"]`);
    if (d) {
      d.classList.add('dhl');
      setTimeout(() => d.classList.remove('dhl'), 1200);
    }
  }
  function placeClick(ids) {
    const ass = UI.drafts.filter(x => x.emp && (!ids || ids.has(x.id)));
    if (!ass.length)
      return;
    const list = [];
    for (const x of ass)
      if (aOpen(x).length)
        list.push({ x, c: aOpen(x)[0], ch: aOpen(x)[0].i === 0 ? 'keep' : 'skip' });
    if (!list.length) {
      saveAssign({}, ids);
      return;
    }
    CD = { list, all: 'skip', ids };
    renderCD();
  }
  let CD = null;
  let FX = null;
  function rowHl() {
    cin.querySelectorAll('.r.rhl').forEach(r => r.classList.remove('rhl'));
    if (UI.rowhl) {
      const r = cin.querySelector(`.r[data-bed="${UI.rowhl}"]`);
      if (r)
        r.classList.add('rhl');
    }
  }
  function fxOpen(btn) {
    const x = UI.drafts.find(z => z.id === btn.dataset.v);
    if (!x)
      return;
    closePM();
    closeSTP();
    FX = { id: x.id, rect: btn.getBoundingClientRect() };
    UI.rowhl = rowBed(x.bed);
    const c = aClashes(x)[0];
    if (c)
      clashJump(x, c);
    else
      rowHl();
    renderAssign();
    fxRender();
  }
  function fxClose() {
    const el = $('fxp');
    if (el)
      el.remove();
    if (FX) {
      FX = null;
      UI.rowhl = null;
      rowHl();
      renderAssign();
    }
  }
  function fxRender() {
    const x = FX && UI.drafts.find(z => z.id === FX.id);
    if (!x) {
      fxClose();
      return;
    }
    const cl = aClashes(x);
    const e = EMP(x.emp);
    const raw = dSegsRaw(x).length;
    const n = cl.length;
    const first = cl.find(c => c.i > 0);
    const fb = cl.every(c => c.kind === 'bed') ? freeBedFor(x) : null;
    let el = $('fxp');
    if (!el) {
      el = document.createElement('div');
      el.id = 'fxp';
      el.className = 'pm fxp';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-label', 'Fix the clash');
      layer.appendChild(el);
    }
    const opt = (act, t, sub, v) => `<button type="button" class="mi" data-act="${act}" data-v="${x.id}"${v ? ` data-b="${v}"` : ''}><span class="mt"><span>${t}</span><span class="ms">${sub}</span></span></button>`;
    const c0 = cl[0];
    const where = c0 ? (c0.kind === 'bed' ? `${esc(c0.who)} is already in ${esc(bedLbl(x.bed))}, ${fmtS(c0.os)} to ${c0.oe == null ? 'open end' : fmtS(c0.oe)}` : `${esc(e.name)} is already in ${esc(c0.where)}`) : '';
    let h = `<div class="fxh"><b>${esc(e.name)} clashes with ${esc(cWho(x))}</b><span class="small muted">${n} of ${raw} ${raw === 1 ? 'stay' : 'stays'} overlap. ${where}.</span></div><div class="fxl">`;
    if (first)
      h += opt('fxset', 'Skip the stays that clash', `Keeps ${cCount(raw - n)}, the rotation runs around ${esc(cWho(x))}`, 'skip');
    if (first)
      h += opt('fxset', `End the rotation before ${fmtS(first.a)}`, first.i === 1 ? 'Keeps only the marked stay' : `Keeps the first ${cCount(first.i)}`, 'end');
    if (fb)
      h += opt('fxbed', `Move to ${esc(bedLbl(fb))}${BEDS[fb].prop !== BEDS[x.bed].prop ? ', ' + esc(placeOf(fb)) : ''}`, `Free for all ${cCount(raw)}`, fb);
    h += opt('fxset', 'Place anyway', 'Saved as a double booking', 'keep');
    h += `</div><div class="fxt small muted">You can also drag the marked stay to other dates or another bed.</div>`;
    el.innerHTML = h;
    const r = FX.rect;
    const w = el.offsetWidth, hh = el.offsetHeight;
    let l = Math.max(8, Math.min(r.left, innerWidth - w - 8));
    let t = r.bottom + 6;
    if (t + hh > innerHeight - 8)
      t = Math.max(8, r.top - hh - 6);
    el.style.left = l + 'px';
    el.style.top = t + 'px';
  }
  function clashJump(x, c) {
    const B = BEDS[x.bed];
    let ch = false;
    for (const g of [B.prop.id, B.rig && B.rig.id])
      if (g && UI.collapsed.has(g)) {
        UI.collapsed.delete(g);
        ch = true;
      }
    if (c.i === 0) {
      render();
    }
    else {
      UI.gflash = x.id + '|' + c.i;
      if (c.oid)
        UI.flash = c.oid;
      render();
    }
    if (c.i === 0) {
      const d = cin.querySelector(`.dft[data-draft="${x.id}"]`);
      if (d) {
        d.classList.add('dhl');
        setTimeout(() => d.classList.remove('dhl'), 2400);
      }
    }
    const m = ROWMETA.find(r => r.bed === rowBed(x.bed));
    const vw = cal.clientWidth - labW();
    cal.scrollTo({ left: Math.max(0, ((c.a + c.b) / 2) * UI.dw - vw / 2), top: m ? Math.max(0, m.top - cal.clientHeight / 2 + 40) : cal.scrollTop, behavior: 'smooth' });
  }
  function renderPeek() {
    let b = $('cdpeek');
    if (!CD || CD.peek == null) {
      if (b)
        b.remove();
      return;
    }
    const o = CD.list[CD.peek];
    if (!b) {
      b = document.createElement('div');
      b.id = 'cdpeek';
      b.className = 'bulk cdpk';
      dock.appendChild(b);
    }
    b.innerHTML = `${CD.list.length > 1 ? `<span>${CD.peek + 1} of ${CD.list.length}</span><span class="sep"></span>` : ''}<span class="mw">${esc(EMP(o.x.emp).name)} clashes with ${esc(cWho(o.x))} (${cCount(aClashes(o.x).length)})</span><span class="sep"></span><button class="btn btn-sm btn-ico" type="button" data-act="cdpeekn" data-v="-1" aria-label="Previous clash"${CD.peek ? '' : ' disabled'}>${ic('left', 's14')}</button><button class="btn btn-sm btn-ico" type="button" data-act="cdpeekn" data-v="1" aria-label="Next clash"${CD.peek < CD.list.length - 1 ? '' : ' disabled'}>${ic('right', 's14')}</button><span class="sep"></span><button class="btn btn-sm dok" type="button" data-act="cdback">Back to clashes</button>`;
  }
  function renderCD() {
    let el = $('cdlg');
    renderPeek();
    if (!CD) {
      if (el)
        el.remove();
      const sc = $('cdscr');
      if (sc)
        sc.remove();
      return;
    }
    if (!el) {
      const sc = document.createElement('div');
      sc.id = 'cdscr';
      sc.className = 'scrim';
      sc.style.zIndex = 55;
      layer.appendChild(sc);
      el = document.createElement('div');
      el.id = 'cdlg';
      el.className = 'cdlg';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Clashes');
      layer.appendChild(el);
    }
    const opts = [['skip', 'Skip the stays that clash'], ['end', 'End before the first clash'], ['keep', 'Place anyway']];
    const sel = (v, id) => `<div class="in cdsel"><select data-cd="${id}">${opts.map(o => `<option value="${o[0]}"${o[0] === v ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
    const n = UI.drafts.filter(x => x.emp && (!CD.ids || CD.ids.has(x.id))).length;
    const hide = CD.peek != null;
    el.hidden = hide;
    const scr = $('cdscr');
    if (scr)
      scr.hidden = hide;
    el.innerHTML = `<div class="cdh"><h2>${CD.list.length === 1 ? '1 person clashes' : CD.list.length + ' people clash'} ${q('Skip the stays that clash: the rotation runs, only the clashing periods are left out. End the rotation before the first clash: nothing from that date on. Place anyway: saved as a double booking and shown red in the calendar.')}</h2><button class="btn btn-g btn-ico" type="button" data-act="cdclose" aria-label="Close">${ic('x')}</button></div>
 ${CD.list.length > 1 ? `<div class="cdall"><span class="fl">For all</span>${sel(CD.all, 'all')}</div>` : ''}
 <div class="cdl">${CD.list.map((o, i) => `<div class="cdr"><button type="button" class="cdt" data-act="cdpeek" data-v="${i}" title="Show where in the calendar"><b>${esc(EMP(o.x.emp).name)}</b><span class="muted small">${esc(bedLbl(o.x.bed))}, ${esc(placeOf(o.x.bed))}</span><span class="small">Clashes with ${esc(cWho(o.x))} (${cCount(aClashes(o.x).length)})</span><span class="cdsee">${ic('cal', 's12')}Show in the calendar</span></button>${sel(o.ch, i)}</div>`).join('')}</div>
 <div class="cdf"><button class="btn btn-s" type="button" data-act="cdclose">Cancel</button><button class="btn btn-p" type="button" data-act="cdok">Place ${n} ${n === 1 ? 'employee' : 'employees'}</button></div>`;
  }
  function saveAssign(res, only) {
    res = res || {};
    const ass = UI.drafts.filter(x => x.emp && (!only || only.has(x.id)));
    if (!ass.length)
      return;
    LASTSAVE = dState();
    snap();
    const ids = [];
    for (const x of ass) {
      const r = dRot(x);
      const sid = r ? nid('r') : null;
      for (const [a, b] of dSegs(x)) {
        const st = { id: nid('s'), emp: x.emp, bed: x.bed, s: a, e: b };
        if (sid) {
          st.series = sid;
          st.rp = r.on + '/' + r.off;
          if (r.name)
            st.rn = r.name;
        }
        if (x.note)
          st.note = x.note;
        S.stays.push(st);
        ids.push(st.id);
      }
    }
    UI.drafts = UI.drafts.filter(x => !ass.includes(x));
    for (const x of ass)
      UI.asel.delete(x.id);
    DH = [];
    DF = [];
    if (!UI.drafts.length) {
      UI.dwin = null;
      UI.dg = {};
    }
    save();
    aHideList();
    if (!UI.drafts.length)
      closePanel(true);
    render();
    renderToolbar();
    renderDraftBar();
    derive();
    const w = ids.some(i => ISS.cf.has(i)) ? 'Double booking' : ids.some(i => ISS.pc.has(i)) ? 'Past contract end' : '';
    const left = UI.drafts.length;
    toast(`Placed ${ass.length} ${ass.length === 1 ? 'employee' : 'employees'}, ${ids.length} ${ids.length === 1 ? 'stay' : 'stays'}${left ? `. ${left} still marked` : ''}`, true, w, 'asundo');
  }
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('.q');
    document.querySelectorAll('.q.open').forEach(x => {
      if (x !== t)
        x.classList.remove('open');
    });
    if (t) {
      t.classList.toggle('open');
      if (t.classList.contains('open'))
        t.focus({ preventScroll: true });
    }
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape')
      document.querySelectorAll('.q.open').forEach(x => x.classList.remove('open'));
  }, true);
  document.addEventListener('focusin', e => {
    const t = e.target;
    if (t.matches && t.matches('input[data-ain]')) {
      AC = { id: t.dataset.ain, i: 0, q: t.value };
      aShowList();
    }
  });
  document.addEventListener('focusout', e => {
    if (e.target.matches && e.target.matches('input[data-ain]'))
      setTimeout(() => {
        const a = document.activeElement;
        if (!(a && a.matches && a.matches('input[data-ain]'))) {
          aHideList();
          AC = null;
        }
      }, 150);
  });
  document.addEventListener('pointerdown', e => {
    if (e.target.closest && e.target.closest('.acl'))
      e.preventDefault();
  }, true);
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.matches && t.matches('input[data-ain]') && AC) {
      AC.q = t.value;
      AC.i = 0;
      aShowList();
      e.stopImmediatePropagation();
    }
  }, true);
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset && t.dataset.dgk != null) {
      dSnap();
      dg(t.dataset.dgk).until = t.value;
      render();
      renderAssign();
      e.stopImmediatePropagation();
    }
  }, true);
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (!(t.matches && t.matches('input[data-ain]')) || !AC)
      return;
    const x = UI.drafts.find(z => z.id === AC.id);
    if (!x)
      return;
    const free = aCands(x, AC.q).filter(o => !o.why);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      AC.i = Math.min(Math.max(0, free.length - 1), AC.i + 1);
      aShowList();
    }
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      AC.i = Math.max(0, AC.i - 1);
      aShowList();
    }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (free[AC.i])
        aPick(x.id, free[AC.i].e.id);
    }
    else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      aHideList();
      t.blur();
    }
  }, true);
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'pmq' && PM) {
      PM.q = t.value;
      PM.i = 0;
      const T = pmT();
      if (T) {
        PM.items = pmItems(T);
        $('pml').innerHTML = pmList(T);
      }
      e.stopImmediatePropagation();
    }
  }, true);
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset && (t.dataset.stn != null || t.dataset.stname != null || t.dataset.stuntil != null)) {
      const T = stT(t);
      e.stopImmediatePropagation();
      if (!T || !T.pat)
        return;
      dSnap();
      if (t.dataset.stname != null)
        stPut(T, { ...T.pat, name: t.value.trim() });
      else if (t.dataset.stuntil != null)
        stPut(T, { ...T.pat, until: P(t.value), endOn: true });
      else {
        const n = Math.max(1, Math.min(90, parseInt(t.value, 10) || 0));
        if (t.dataset.stn === 'off')
          stPut(T, { ...T.pat, off: n });
        else {
          if (T.t === 'row' && T.x.pat === undefined)
            T.x.pat = { ...T.pat };
          stLen(T, n);
        }
      }
      stDone();
      return;
    }
    if (t.dataset && t.dataset.cd != null && CD) {
      const v = t.value;
      if (t.dataset.cd === 'all') {
        CD.all = v;
        for (const o of CD.list)
          o.ch = v;
      }
      else
        CD.list[+t.dataset.cd].ch = v;
      renderCD();
      e.stopImmediatePropagation();
      return;
    }
    if (PM && /^pe-(on|off|name|until)$/.test(t.id || '')) {
      e.stopImmediatePropagation();
      const f = t.id.slice(3);
      if (f === 'name') {
        const v = t.value.trim();
        pmSet(p => p.name = v);
      }
      else if (f === 'until') {
        const v = P(t.value);
        PM.endOn = v != null;
        pmSet(p => p.until = v);
      }
      else {
        const v = pmN(t.value);
        pmSet(p => {
          if (p.on == null) {
            const T = pmT();
            p.on = T ? T.len : v;
          }
          p[f] = v;
        });
      }
      return;
    }
    if (PM && PM.nf && t.id === 'pn-until') {
      pmSync();
      PM.nf.until = P(t.value);
      pmRender();
      e.stopImmediatePropagation();
      return;
    }
    if (PM && PM.nf && /^pn-(on|off|name)$/.test(t.id || '')) {
      pmSync();
      e.stopImmediatePropagation();
      return;
    }
    if (t.id === 'pmuntil' && PM) {
      const v = P(t.value);
      PM.endOn = v != null;
      pmSet(p => p.until = v);
      e.stopImmediatePropagation();
      return;
    }
    if (t.id === 'pnuntil' && PM && PM.nf) {
      pmSync();
      PM.nf.until = P(t.value);
      pmRender();
      e.stopImmediatePropagation();
      return;
    }
    if ((t.id === 'pnon' || t.id === 'pnoff' || t.id === 'pnname') && PM && PM.nf) {
      pmSync();
      e.stopImmediatePropagation();
      return;
    }
    if (t.dataset && t.dataset.note != null) {
      const x = UI.drafts.find(z => z.id === t.dataset.note);
      if (x) {
        const v = t.value.trim();
        if (v !== (x.note || '')) {
          dSnap();
          x.note = v;
          const ae = document.activeElement;
          const aeGrid = ae && ae.classList && ae.classList.contains('dnote') && ae !== t;
          if (!aeGrid)
            render();
          else {
            const d = cin.querySelector(`.dft[data-draft="${x.id}"]`);
            if (d)
              d.classList.toggle('hasn', !!v);
          }
          if (UI.panel && UI.panel.kind === 'assign') {
            const r = layer.querySelector(`.anote[data-note="${x.id}"]`);
            if (r && r !== t) {
              r.value = v;
            }
            if (r)
              r.classList.toggle('has', !!v);
          }
        }
      }
      e.stopImmediatePropagation();
    }
  }, true);
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (t.id === 'pmq' && PM) {
      const n = (PM.items || []).length;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        PM.i = Math.min(n - 1, PM.i + 1);
        $('pml').innerHTML = pmList(pmT());
      }
      else if (e.key === 'ArrowUp') {
        e.preventDefault();
        PM.i = Math.max(0, PM.i - 1);
        $('pml').innerHTML = pmList(pmT());
      }
      else if (e.key === 'Enter') {
        e.preventDefault();
        pmApply(PM.i);
      }
      else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const an = PM.anchor;
        closePM();
        if (an && an.isConnected)
          an.focus();
      }
      return;
    }
    if (t.id === 'pmname' && e.key === 'Enter') {
      e.preventDefault();
      t.blur();
      return;
    }
    if (/^pe-(on|off|name)$/.test(t.id || '') && e.key === 'Enter') {
      e.preventDefault();
      t.blur();
      return;
    }
    if (/^pn-(on|off|name)$/.test(t.id || '') && e.key === 'Enter') {
      e.preventDefault();
      const b = document.querySelector('[data-act="pnewok"]');
      if (b)
        b.click();
      return;
    }
    if (t.dataset && (t.dataset.stn != null || t.dataset.stname != null) && e.key === 'Enter') {
      e.preventDefault();
      t.blur();
      return;
    }
    if (t.dataset && t.dataset.note != null) {
      if (e.key === 'Enter') {
        e.preventDefault();
        t.blur();
      }
      else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const x = UI.drafts.find(z => z.id === t.dataset.note);
        t.value = x && x.note || '';
        t.blur();
      }
    }
  }, true);
  let HLID = null;
  document.addEventListener('mouseover', e => {
    const r = e.target.closest && e.target.closest('.arow');
    const id = r ? r.dataset.draft : null;
    if (id === HLID)
      return;
    HLID = id;
    cin.querySelectorAll('.dft.dhl').forEach(n => n.classList.remove('dhl'));
    if (id) {
      const d = cin.querySelector(`.dft[data-draft="${id}"]`);
      if (d)
        d.classList.add('dhl');
    }
  });
  /* ---------- pattern menu ---------- */
  let PM = null;
  function pSugs(len, saved) {
    const m = new Map();
    const add = (on, off, name, who) => {
      const k = (name || '').trim().toLowerCase() + '|' + on + '/' + off;
      const o = m.get(k) || { on, off, name: (name || '').trim(), w: new Set() };
      if (who)
        o.w.add(who);
      m.set(k, o);
    };
    const seen = new Set();
    for (const st of S.stays)
      if (st.series && !seen.has(st.series)) {
        seen.add(st.series);
        const r = rpParse(rpOf(st));
        if (r)
          add(r[0], r[1], st.rn, st.emp);
      }
    if (!saved)
      for (const x of UI.drafts) {
        const p = effPat(x);
        if (p)
          add(p.on ?? (x.e - x.s), p.off, p.name, x.emp || x.id);
      }
    const all = [...m.values()].map(o => ({ on: o.on, off: o.off, name: o.name, n: o.w.size }));
    if (!all.some(o => o.on === len && o.off === len && !o.name))
      all.push({ on: len, off: len, name: '', n: 0 });
    all.sort((a, b) => ((b.on === len) - (a.on === len)) || (b.n - a.n) || (a.on - b.on));
    return all;
  }
  function pmT() {
    if (!PM)
      return null;
    const x = UI.drafts.find(z => z.id === PM.id);
    if (!x)
      return null;
    const xs = UI.asel.has(x.id) ? UI.drafts.filter(z => UI.asel.has(z.id)) : [x];
    return { x, xs, len: x.e - x.s, cur: effPat(x) };
  }
  function pKey(o) {
    return o.on + '/' + o.off + '|' + (o.name || '').trim().toLowerCase() + '|' + (o.until ?? '');
  }
  function pmItems(T) {
    const it = [{ single: true }];
    const seen = new Set();
    for (const y of aOrder()) {
      const p = effPat(y);
      if (!p)
        continue;
      const o = { grp: 'here', on: p.on ?? (y.e - y.s), off: p.off, name: p.name || '', until: p.until ?? null };
      const k = pKey(o);
      if (seen.has(k))
        continue;
      seen.add(k);
      it.push(o);
    }
    for (const o of pSugs(T.len, true)) {
      if (!o.n)
        continue;
      const z = { grp: 'saved', on: o.on, off: o.off, name: o.name || '', until: null, n: o.n };
      const k = pKey(z);
      if (seen.has(k))
        continue;
      seen.add(k);
      it.push(z);
    }
    return it.slice(0, 9);
  }
  function pmIsCur(c, o) {
    return !!c && (c.on ?? null) === o.on && c.off === o.off && (c.name || '') === (o.name || '') && (c.until ?? null) === (o.until ?? null);
  }
  function pmList(T) {
    let h = '', grp = '';
    const cur = T.cur;
    PM.items.forEach((o, i) => {
      if (o.single) {
        h += `<button type="button" class="mi" data-act="papply" data-i="${i}">Single stay ${q('Only the dates you marked.')}${tick(!cur)}</button>`;
        return;
      }
      const g = o.grp === 'here' ? 'In this panel' : 'Used before';
      if (g !== grp) {
        h += `<div class="mh">${g}</div>`;
        grp = g;
      }
      h += `<button type="button" class="mi" data-act="papply" data-i="${i}"${o.n ? ` title="${o.n} ${o.n === 1 ? 'person has' : 'people have'} this rotation"` : ''}>${o.name ? esc(o.name) + ' <span class="muted">· ' + o.on + '/' + o.off + '</span>' : o.on + '/' + o.off}${o.until != null ? `<span class="muted">&nbsp;· to ${fmtS(o.until)}</span>` : ''}${tick(pmIsCur(cur, o))}</button>`;
    });
    return h + `<div class="msep"></div><button type="button" class="mi" data-act="pnew">${ic('plus')}New rotation</button>`;
  }
  function rotForm(px, v, endOn, ce, minE) {
    const tip = ce != null ? `Without an end date the rotation runs until the contract ends, ${fmt(ce)}.` : 'Without an end date the rotation keeps going.';
    return `<div class="pmform">
 <div class="pmrow"><span class="fl">Rotation ${q('Days on / days off. The stay you marked is the first period on. The rotation continues after it.')}</span><div class="rpair"><input id="${px}-on" value="${v.on}" inputmode="numeric" aria-label="Days on"><span>/</span><input id="${px}-off" value="${v.off}" inputmode="numeric" aria-label="Days off"></div></div>
 <div class="pmrow"><span class="fl">Name <span class="opt">Optional</span> ${q('Shown with the days, like Team B · 14/14. Anyone in the panel can then get the same rotation in one click.')}</span><div class="in"><input id="${px}-name" value="${esc(v.name || '')}" autocomplete="off" aria-label="Name"></div></div>
 <div class="pmrow"><span class="fl">End date <span class="opt">Optional</span> ${q(tip)}</span><div class="pmed"><button type="button" class="qx" data-act="pmend" data-p="${px}" role="checkbox" aria-checked="${endOn}" aria-label="End date">${ck(endOn)}</button>${endOn ? `<div class="in">${ic('cal')}<input id="${px}-until" data-dp data-min="${minE}" value="${v.until != null ? fmt(v.until) : ''}" placeholder="Pick a date" aria-label="End date"></div>` : ''}</div></div>
</div>`;
  }
  function pmRender() {
    const T = pmT();
    if (!T) {
      closePM();
      return;
    }
    PM.items = pmItems(T);
    let el = $('pm');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pm';
      el.className = 'pm';
      el.setAttribute('role', 'menu');
      layer.appendChild(el);
    }
    const c = T.cur;
    const ce = BEDS[T.x.bed].prop.contractEnd;
    const many = T.xs.length > 1 ? `<div class="mh" style="padding-top:6px">${T.xs.length} selected</div>` : '';
    if (PM.view === 'new') {
      const f = PM.nf;
      el.innerHTML = `<div class="pmh"><button type="button" class="qx" data-act="pnewback" aria-label="Back">${ic('left', 's14')}</button><b>New rotation</b>${T.xs.length > 1 ? `<span class="small muted" style="margin-left:auto">${T.xs.length} selected</span>` : ''}</div>${rotForm('pn', f, f.endOn, ce, T.x.e)}<div class="pmfoot"><button type="button" class="btn btn-g btn-sm" data-act="pnewback">Cancel</button><button type="button" class="btn btn-p btn-sm" data-act="pnewok">Add rotation</button></div>`;
    }
    else {
      const endOn = !!c && (c.until != null || !!PM.endOn);
      el.innerHTML = `${many}<div class="pmchips">${pmChips(T)}</div>${c ? `${rotForm('pe', { on: c.on ?? T.len, off: c.off, name: c.name, until: c.until }, endOn, ce, T.x.e)}` : ''}`;
    }
    pmPlace();
  }
  function pmPlace() {
    const el = $('pm');
    if (!el || !PM)
      return;
    const r = PM.rect;
    const w = el.offsetWidth, h = el.offsetHeight;
    let l = Math.max(8, Math.min(r.right - w, innerWidth - w - 8));
    let t = r.bottom + 4;
    if (t + h > innerHeight - 8)
      t = Math.max(8, r.top - h - 4);
    el.style.left = l + 'px';
    el.style.top = t + 'px';
  }
  function pmChips(T) {
    const det = { on: T.len, off: T.len, name: '', until: null, det: true };
    const list = [det];
    const seen = new Set([pKey(det)]);
    for (const o of PM.items) {
      if (o.single)
        continue;
      const k = pKey(o);
      if (seen.has(k))
        continue;
      seen.add(k);
      list.push(o);
    }
    return `<button type="button" class="pchp${T.cur ? '' : ' on'}" data-act="pchip" data-single="1" title="Only the dates you marked">Single stay</button>` + list.map(o => {
      const on = pmIsCur(T.cur, o);
      return `<button type="button" class="pchp${on ? ' on' : ''}" data-act="pchip" data-on="${o.on}" data-off="${o.off}" data-name="${esc(o.name || '')}" data-until="${o.until ?? ''}" title="${o.det ? `Detected from the ${T.len} days you marked` : o.n ? `${o.n} ${o.n === 1 ? 'person has' : 'people have'} this rotation` : 'Used in this panel'}">${o.name ? esc(o.name) + ' · ' : ''}${o.on}/${o.off}${o.until != null ? ` · to ${fmtS(o.until)}` : ''}${o.det ? '<span class="pdt">Detected</span>' : ''}</button>`;
    }).join('');
  }
  function openPM(btn) {
    closePM();
    closeSTP();
    PM = { id: btn.dataset.v, view: 'list', anchor: btn, rect: btn.getBoundingClientRect() };
    pmRender();
  }
  function closePM() {
    const el = $('pm');
    if (el)
      el.remove();
    PM = null;
  }
  const pmN = v => Math.max(1, Math.min(90, parseInt(v, 10) || 1));
  function pmSync() {
    if (!PM || !PM.nf)
      return;
    const g = id => $(id);
    if (g('pn-on'))
      PM.nf.on = pmN(g('pn-on').value);
    if (g('pn-off'))
      PM.nf.off = pmN(g('pn-off').value);
    if (g('pn-name'))
      PM.nf.name = g('pn-name').value;
  }
  function pmUse(T, o) {
    dSnap();
    for (const x of T.xs) {
      x.pat = o.single ? undefined : { on: o.on, off: o.off, name: (o.name || '').trim(), until: o.until ?? null };
    }
    return true;
  }
  function pmApply(i) {
    const T = pmT();
    const o = PM.items[i];
    if (!T || !o)
      return;
    pmUse(T, o);
    PM.endOn = false;
    render();
    renderAssign();
    if (o.single)
      closePM();
    else
      pmRender();
  }
  function pmSet(fn) {
    const T = pmT();
    if (!T || !T.cur)
      return;
    dSnap();
    for (const x of T.xs) {
      if (x.pat)
        fn(x.pat);
    }
    render();
    renderAssign();
    pmRender();
  }
  /* ---------- capacity ---------- */
  function capFree(d) {
    const vis = BEDORDER.filter(b => UI.types.has(BEDS[b].type));
    const by = new Map();
    let n = 0;
    for (const b of vis) {
      if (OCC[b][d])
        continue;
      n++;
      const P0 = BEDS[b].prop;
      by.set(P0, (by.get(P0) || 0) + 1);
    }
    return { n, by: [...by.entries()] };
  }
  function capAnswer() {
    const d = UI.capD;
    const k = parseInt(UI.capN, 10);
    const pl = (n, w) => n + ' ' + (n === 1 ? w : w + 's');
    if (d == null || d < 0 || d >= N)
      return `<div class="cap-q"><span class="muted">Pick a date.</span></div>`;
    const f = capFree(d);
    if (!(k > 0))
      return `<div class="cap-q"><span class="muted">Type how many employees need a bed.</span><span class="small muted">${pl(f.n, 'bed')} free on ${fmt(d)}</span></div>`;
    if (k <= f.n)
      return `<div class="cap-r ok"><span class="cap-i">${ic('check')}</span><span class="cap-t"><b>Yes, ${pl(k, 'employee')} fit</b><span>${fmt(d)}<span class="rsd"></span>${pl(f.n - k, 'bed')} left</span></span></div>`;
    const need = k - f.n;
    return `<div class="cap-r no"><span class="cap-i">${ic('x')}</span><span class="cap-t"><b>No, you need ${pl(need, 'more bed')}</b><span>${fmt(d)}<span class="rsd"></span>${pl(f.n, 'bed')} free</span></span></div><button class="btn btn-p btn-sm cap-btn" type="button" data-act="capreq" data-n="${need}">Request ${pl(need, 'more bed')}</button>`;
  }
  function capHtml() {
    return `<div class="pop-h"><b>Capacity</b><span>Can we fit them on this date?</span></div><div class="pop-b capb2"><div class="capf"><div class="fld"><label class="fl" for="capd">Date</label><div class="in">${ic('cal')}<input id="capd" data-dp value="${UI.capD != null ? fmt(UI.capD) : ''}" aria-label="Date"></div></div><div class="fld"><label class="fl" for="capn">Employees</label><div class="in">${ic('user')}<input id="capn" inputmode="numeric" value="${esc(UI.capN || '')}" placeholder="0" autocomplete="off"></div></div></div><div id="capans" class="capans">${capAnswer()}</div></div>`;
  }
  function openReq(n, d) {
    closePop();
    UI.panel = { kind: 'req', n: String(n || ''), s: fmt(d != null ? d : TODAY + 1), e: '', type: 'any', note: '' };
    renderPanel('#rq-n');
  }
  function readReq() {
    const p = UI.panel;
    const v = id => {
      const el = $(id);
      return el ? el.value : null;
    };
    if (v('rq-n') != null)
      p.n = v('rq-n').replace(/[^0-9]/g, '');
    if (v('rq-s') != null)
      p.s = v('rq-s');
    if (v('rq-e') != null)
      p.e = v('rq-e');
    if (v('rq-note') != null)
      p.note = v('rq-note');
  }
  function renderReq(focusSel) {
    const p = UI.panel;
    const T = [['any', 'Any'], ['apartment', 'Apartment'], ['hotel', 'Hotel'], ['camp', 'Camp']];
    const body = `<div class="fld" style="padding-top:16px"><span class="fl">Project</span><div class="in" style="background:var(--bg-subtle)">${ic('proj')}<input value="Pegasus Data Centre" readonly aria-label="Project"></div></div>
 <div class="fld"><label class="fl" for="rq-n">Beds needed</label><div class="in" style="max-width:160px">${ic('user')}<input id="rq-n" inputmode="numeric" value="${esc(p.n)}" autocomplete="off"></div></div>
 <div class="fld"><span class="fl">From / To <span class="opt">Optional end</span></span><div class="dr"><label>${ic('login')}<input id="rq-s" data-dp value="${esc(p.s)}" aria-label="From"></label><label>${ic('logout')}<input id="rq-e" data-dp data-opt="1" value="${esc(p.e)}" placeholder="Open end" aria-label="To"></label></div></div>
 <div class="fld"><span class="fl">Housing type</span><div class="seg qseg" role="radiogroup" aria-label="Housing type">${T.map(([v, l]) => `<button type="button" role="radio" aria-checked="${p.type === v}" class="${p.type === v ? 'on' : ''}" data-act="rqtype" data-v="${v}">${l}</button>`).join('')}</div></div>
 <div class="fld"><label class="fl" for="rq-note">Note <span class="opt">Optional</span></label><div class="in"><input id="rq-note" value="${esc(p.note)}" placeholder="For example close to site" autocomplete="off"></div></div>`;
    const n = parseInt(p.n, 10) || 0;
    mountPanel(panelShell('Request housing', 'HomeShare finds the beds and confirms', body, `<button class="btn btn-s" type="button" data-act="pclose">Cancel</button><button class="btn btn-p" type="button" data-act="rqsend"${n && P(p.s) != null ? '' : ' disabled'}>${n ? `Request ${n} ${n === 1 ? 'bed' : 'beds'}` : 'Request beds'}</button>`), focusSel);
  }
  function capScroll() {
    const d = UI.capD;
    if (d == null)
      return;
    cal.scrollTo({ left: Math.max(0, d * UI.dw - Math.max(UI.dw * 2, (cal.clientWidth - labW() - 400) / 2)), behavior: 'smooth' });
  }
  function openCap(btn) {
    const r = btn.getBoundingClientRect();
    if (UI.capD == null)
      UI.capD = TODAY;
    if (UI.capN == null)
      UI.capN = '';
    UI.cap = true;
    render();
    renderLegend();
    openPop(capHtml(), r.right - 372, r.bottom - 4, 'qpop cappop');
    UI.pop = { k: 'cap' };
    renderToolbar();
    capScroll();
    {
      const n = $('capn');
      if (n)
        n.focus({ preventScroll: true });
    }
  }
  function capUpd() {
    const el = $('capans');
    if (el)
      el.innerHTML = capAnswer();
  }
  document.addEventListener('input', e => {
    if (UI.panel && UI.panel.kind === 'req' && /^rq-/.test(e.target.id || '')) {
      readReq();
      const b = document.querySelector('[data-act="rqsend"]');
      const n = parseInt(UI.panel.n, 10) || 0;
      if (b) {
        b.disabled = !(n && P(UI.panel.s) != null);
        b.textContent = n ? `Request ${n} ${n === 1 ? 'bed' : 'beds'}` : 'Request beds';
      }
      if (e.target.id === 'rq-n' && e.target.value !== UI.panel.n)
        e.target.value = UI.panel.n;
    }
  });
  document.addEventListener('change', e => {
    if (UI.panel && UI.panel.kind === 'req' && /^rq-/.test(e.target.id || '')) {
      readReq();
      const b = document.querySelector('[data-act="rqsend"]');
      const n = parseInt(UI.panel.n, 10) || 0;
      if (b)
        b.disabled = !(n && P(UI.panel.s) != null);
    }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'capn') {
      UI.capN = e.target.value.replace(/[^0-9]/g, '');
      if (e.target.value !== UI.capN)
        e.target.value = UI.capN;
      capUpd();
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'capd') {
      const v = P(e.target.value);
      if (v != null) {
        UI.capD = v;
        render();
        capUpd();
        capScroll();
      }
    }
  });
  /* ---------- popovers ---------- */
  function openPop(html, x, y, cls) {
    closePop();
    const p = document.createElement('div');
    p.className = 'pop' + (cls ? ' ' + cls : '');
    p.id = 'pop';
    p.innerHTML = html;
    layer.appendChild(p);
    const w = p.offsetWidth, h = p.offsetHeight;
    let l = x + 8, t = y + 8;
    if (l + w > innerWidth - 12)
      l = Math.max(12, x - w - 8);
    if (t + h > innerHeight - 12)
      t = Math.max(12, innerHeight - h - 12);
    p.style.left = l + 'px';
    p.style.top = t + 'px';
    const f = p.querySelector('button,input,select');
    if (f)
      f.focus({ preventScroll: true });
  }
  function closePop() {
    const p = $('pop');
    if (p)
      p.remove();
    const wc = UI.pop && UI.pop.k === 'cap';
    UI.pop = null;
    if (wc) {
      UI.cap = false;
      render();
      renderToolbar();
      renderLegend();
    }
    cin.querySelectorAll('.qepv').forEach(n => n.remove());
  }
  function openCellMenu(bed, d, x, y) {
    const b = BEDS[bed];
    const g = b.rig ? b.rig.id : b.prop.id;
    openPop(`<div class="pop-h"><b>${esc(b.prop.name + ', ' + (b.rig ? 'Room ' + b.label + ', ' + b.rig.name : b.type === 'hotel' ? b.row : b.label))}</b><span>${fmtL(d)}</span></div><div class="mis">
 <button class="mi" type="button" data-act="cell-add" data-bed="${bed}" data-d="${d}">${ic('plus')}Add stay</button>
 <button class="mi" type="button" data-act="cell-clean" data-g="${g}" data-d="${d}">${ic('clean')}Add cleaning</button></div>`, x, y, 'cellpop');
  }
  function openGroupMenu(g, d, x, y) {
    const G = GROUPS[g];
    openPop(`<div class="pop-h"><b>${esc(G.rig ? G.prop.name + ', ' + G.name : G.name)}</b><span>${fmtL(d)}</span></div><div class="mis">
 <button class="mi" type="button" data-act="cell-clean" data-g="${g}" data-d="${d}">${ic('clean')}Add cleaning</button>
 <button class="mi" type="button" data-act="grp-stay" data-g="${g}" data-d="${d}">${ic('plus')}Add stay</button></div>`, x, y, 'cellpop');
  }
  function openCleanAdd(g, d, x, y) {
    UI.pop = {
      k: 'cadd', g, d, rep: false, every: 14, by: GROUPS[g].type === 'camp' ? 'Ofoten Camp AS' : 'Narvik Renhold AS'
    };
    renderCleanAdd(x, y);
  }
  function renderCleanAdd(x, y) {
    const p = UI.pop;
    const g = GROUPS[p.g];
    const ev = [[7, 'Every week'], [14, 'Every 2 weeks'], [21, 'Every 3 weeks'], ['m', 'Every month']];
    const html = `<div class="pop-h"><b>Add cleaning</b><span>${esc(g.name)}${g.rig ? ', ' + esc(g.prop.name) : ''} · ${fmtL(p.d)}</span></div><div class="pop-b">
 <div class="rds" role="radiogroup" aria-label="How often"><button type="button" class="rdo" data-act="crep" data-v="0"><span class="rd ${!p.rep ? 'on' : ''}"></span>One time</button><button type="button" class="rdo" data-act="crep" data-v="1"><span class="rd ${p.rep ? 'on' : ''}"></span>Repeats</button></div>
 ${p.rep ? `<div class="fld"><span class="fl">How often ${q('The first cleaning is on the day you clicked. It repeats on the same weekday, or on the same date each month.')}</span><div class="rds v">${ev.map(v => `<button type="button" class="rdo" data-act="cev" data-v="${v[0]}"><span class="rd ${p.every === v[0] ? 'on' : ''}"></span>${v[1]}</button>`).join('')}</div></div>` : ''}
 <div class="fld"><label class="fl" for="cby">Cleaning done by</label><div class="in"><select id="cby">${SUPPLIERS.map(s => `<option${s === p.by ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></div></div>
</div><div class="pop-f"><button class="btn btn-s" type="button" data-act="popclose">Cancel</button><button class="btn btn-p" type="button" data-act="cadd">Add cleaning</button></div>`;
    const old = $('pop');
    if (old && x == null) {
      old.innerHTML = html;
    }
    else {
      openPop(html, x, y);
      UI.pop = p;
    }
  }
  function openCleanInfo(cid, d, x, y) {
    const c = S.cleans.find(c => c.id === cid);
    if (!c)
      return;
    const g = GROUPS[c.target];
    openPop(`<div class="pop-h"><b>Cleaning</b><span>${esc(g.name)} · ${fmtL(d)}</span></div><div class="pop-b"><dl class="kv"><dt>Repeats</dt><dd>${esc(ruleText(c))}</dd><dt>Done by</dt><dd>${esc(c.by)}</dd></dl></div><div class="mis">
 ${c.every ? `<button class="mi" type="button" data-act="cskip" data-c="${cid}" data-d="${d}">${ic('x')}Skip ${fmtS(d)} only</button><button class="mi" type="button" data-act="cend" data-c="${cid}" data-d="${d}">${ic('logout')}Stop from ${fmtS(d)}</button><div class="msep"></div><button class="mi d" type="button" data-act="crm" data-c="${cid}">${ic('trash')}Remove every date</button>` : `<button class="mi d" type="button" data-act="crm" data-c="${cid}">${ic('trash')}Remove cleaning</button>`}
</div>`, x, y);
    UI.pop = { k: 'cinfo' };
  }
  /* ---------- panels ---------- */
  function closePanel(silent) {
    UI.panel = null;
    layer.querySelectorAll('.scrim,.panel').forEach(n => n.remove());
    if (document.querySelector('.app').classList.contains('dk')) {
      document.querySelector('.app').classList.remove('dk');
      requestAnimationFrame(updRange);
    }
    if (!silent) {
      render();
      renderBulk();
    }
    renderDraftBar();
  }
  function panelShell(title, sub, body, foot) {
    return `<aside class="panel" role="complementary" aria-labelledby="pt"><div class="panel-h"><div class="grow" style="display:flex;flex-direction:column;gap:4px"><h2 id="pt">${title}</h2>${sub ? `<span class="sub" id="psub">${sub}</span>` : ''}</div><button class="btn btn-g btn-ico" type="button" data-act="pclose" aria-label="Close">${ic('x')}</button></div><div class="panel-b" id="pbody">${body}</div>${foot ? `<div class="panel-f">${foot}</div>` : ''}</aside>`;
  }
  function mountPanel(html, focusSel) {
    const keep = layer.querySelector('.panel-b');
    const st = keep ? keep.scrollTop : 0;
    layer.querySelectorAll('.scrim,.panel').forEach(n => n.remove());
    const t = document.createElement('div');
    t.innerHTML = html;
    while (t.firstChild)
      layer.appendChild(t.firstChild);
    if (!document.querySelector('.app').classList.contains('dk')) {
      document.querySelector('.app').classList.add('dk');
      requestAnimationFrame(updRange);
    }
    const b = layer.querySelector('.panel-b');
    if (b)
      b.scrollTop = st;
    if (focusSel) {
      const f = layer.querySelector(focusSel);
      if (f)
        f.focus({ preventScroll: true });
    }
  }
  function renderPanel(focusSel) {
    const p = UI.panel;
    if (!p)
      return;
    if (p.kind === 'add')
      renderAdd(focusSel);
    else if (p.kind === 'stay')
      renderStay();
    else if (p.kind === 'unplaced')
      renderUnplaced();
    else if (p.kind === 'bstay')
      renderBStay(focusSel);
    else if (p.kind === 'bclean')
      renderBClean();
    else if (p.kind === 'assign')
      renderAssign(focusSel);
    else if (p.kind === 'req')
      renderReq(focusSel);
  }
  function bedSelect(id, val) {
    let h = `<select id="${id}">`;
    for (const p of PROPS) {
      if (p.type !== 'camp') {
        h += `<optgroup label="${esc(p.name)}">` + GB[p.id].map(b => `<option value="${b}"${b === val ? ' selected' : ''}>${esc(BEDS[b].label)}</option>`).join('') + '</optgroup>';
      }
      else
        for (const r of p.rigs) {
          h += `<optgroup label="${esc(p.name + ', ' + r.name)}">` + GB[r.id].map(b => `<option value="${b}"${b === val ? ' selected' : ''}>Room ${esc(BEDS[b].label)}</option>`).join('') + '</optgroup>';
        }
    }
    return h + '</select>';
  }
  function bedField() {
    const p = UI.panel;
    const cur = BEDS[p.bed];
    const lbl = b => {
      const B = BEDS[b];
      return B.type === 'camp' ? 'Room ' + B.label : B.type === 'hotel' ? B.row : B.label;
    };
    const grp = B => B.prop.name + (B.rig ? ', ' + B.rig.name : '');
    const trig = `<input type="hidden" id="abed" value="${p.bed}"><button class="btn btn-s" type="button" data-act="bedm" aria-expanded="${!!p.bedOpen}" style="width:100%;justify-content:space-between"><span>${esc(lbl(p.bed))}</span>${ic('down', 's14')}</button>`;
    if (!p.bedOpen)
      return trig;
    const s = P(p.s);
    const seen = new Set();
    let h = '', last = '';
    for (const b of BEDORDER) {
      const B = BEDS[b];
      if (B.type !== cur.type)
        continue;
      if (b !== p.bed && s != null && OCC[b][s])
        continue;
      if (B.type === 'hotel') {
        const k = B.prop.id + '|' + B.row;
        if (seen.has(k))
          continue;
        seen.add(k);
      }
      const sel = B.type === 'hotel' ? (cur.prop === B.prop && cur.row === B.row) : b === p.bed;
      const g = grp(B);
      if (g !== last) {
        h += `<div class="mh">${esc(g)}</div>`;
        last = g;
      }
      h += `<button class="mi" type="button" data-act="pickbed" data-bed="${b}">${esc(lbl(b))}${s == null || !OCC[b][s] ? '<span style="margin-left:auto;font-size:12px;font-weight:500;color:var(--ok)">Available</span>' : ''}<span style="margin-left:${s == null || !OCC[b][s] ? '8px' : 'auto'};width:16px;height:16px;display:inline-flex;flex-shrink:0">${sel ? ic('check') : ''}</span></button>`;
    }
    return trig + `<div class="menu" role="menu" style="position:static;width:100%;max-height:240px;overflow:auto;margin-top:4px">${h}</div>`;
  }
  function openAdd(o) {
    closePop();
    if (o.bed && o.s != null)
      o.bed = fitBed(o.bed, o.s, o.e);
    UI.panel = {
      kind: 'add', mode: o.mode || 'existing', emp: o.emp || null, q: '', name: '', no: '', team: '', bed: o.bed || BEDORDER[0], s: fmt(o.s != null ? o.s : TODAY + 1), e: o.e != null ? fmt(o.e) : '', rot: 'none', until: '31.01.2027'
    };
    renderPanel(UI.panel.emp || UI.panel.mode === 'new' ? (UI.panel.mode === 'new' ? '#an' : null) : '#aq');
  }
  function addCandidate() {
    const p = UI.panel;
    const s = P(p.s);
    if (s == null)
      return { err: 'Type the start date as D.MM.YYYY.' };
    if (p.rot === 'none') {
      let e = null;
      if (p.e.trim()) {
        e = P(p.e);
        if (e == null)
          return { err: 'Type the end date as D.MM.YYYY, or leave it empty for an open end.' };
        if (e <= s)
          return { err: 'The end date must be after the start date.' };
      }
      return { segs: [[s, e]] };
    }
    const u = P(p.until);
    if (u == null)
      return { err: 'Type the last date of the rotation as D.MM.YYYY.' };
    if (u < s + 14)
      return { err: 'The rotation needs at least one full period of 14 days.' };
    const segs = [];
    for (let a = s; a + 14 <= u; a += 28)
      segs.push([a, a + 14]);
    return { segs };
  }
  function overlapsFor(bed, segs, skipId) {
    const out = [];
    for (const x of S.stays) {
      if (x.bed !== bed || x.id === skipId)
        continue;
      const xe = x.e == null ? 1e9 : x.e;
      for (const [a, b] of segs) {
        const be = b == null ? 1e9 : b;
        if (a < xe && x.s < be) {
          out.push(x);
          break;
        }
      }
    }
    return out;
  }
  function addWarnings() {
    const p = UI.panel;
    const c = addCandidate();
    if (c.err)
      return `<div class="note dan">${ic('warn')}<span>${esc(c.err)}</span></div>`;
    let h = '';
    const ov = overlapsFor(p.bed, c.segs);
    if (ov.length)
      h += `<div class="note dan">${ic('warn')}<span>Double booking: ${ov.slice(0, 3).map(x => esc(EMP(x.emp).name) + ' stays here ' + fmt(x.s) + ' to ' + (x.e == null ? 'open end' : fmt(x.e))).join('; ')}${ov.length > 3 ? ` and ${ov.length - 3} more` : ''}. You can still add it and fix it later.</span></div>`;
    const ce = BEDS[p.bed].prop.contractEnd;
    if (ce != null && c.segs.some(([a, b]) => b == null || b > ce))
      h += `<div class="small muted" style="display:flex;align-items:center;gap:6px"><i class="ced"></i>Ends ${fmt(ce)}, when the contract of ${esc(BEDS[p.bed].prop.name)} ends.</div>`;
    if (p.rot !== 'none' && !c.err)
      h += `<div class="small muted">${c.segs.length} ${c.segs.length === 1 ? 'stay' : 'stays'}: ${c.segs.slice(0, 3).map(([a, b]) => fmtS(a) + ' to ' + fmtS(b)).join(', ')}${c.segs.length > 3 ? ', …' : ''}</div>`;
    return h;
  }
  function empList() {
    const p = UI.panel;
    const t = p.q.toLowerCase();
    const u = new Set(unplaced().map(e => e.id));
    let list = S.emps.filter(e => (!p.team || e.team === p.team) && (!t || (e.name + ' ' + e.no + ' ' + e.team).toLowerCase().includes(t)));
    list.sort((a, b) => (u.has(b.id) - u.has(a.id)) || a.name.localeCompare(b.name));
    const n = list.length;
    list = list.slice(0, 40);
    return list.map(e => `<button class="erow" type="button" data-act="pickemp" data-emp="${e.id}">${avatar(e)}<span class="t"><b style="font-weight:500">${esc(e.name)}</b><span>${esc(e.no)}${e.team ? ' · ' + esc(e.team) : ''}</span></span>${u.has(e.id) ? '<span class="tag">No bedroom</span>' : '<span class="tag" style="color:var(--ok)">Assigned</span>'}</button>`).join('') + (n > 40 ? `<div class="erow muted small" style="cursor:default">${n - 40} more, type to narrow</div>` : '') + (n === 0 ? `<div class="erow muted small" style="cursor:default">No match.</div>` : '');
  }
  function teamList() {
    const p = UI.panel;
    const t = p.q.toLowerCase();
    const m = {};
    for (const e of S.emps)
      if (e.team && !/^Rig /.test(e.team))
        m[e.team] = (m[e.team] || 0) + 1;
    const ks = Object.keys(m).filter(k => !t || k.toLowerCase().includes(t)).sort((a, b) => a.localeCompare(b));
    return ks.map(k => `<button class="erow" type="button" data-act="pickteam" data-team="${esc(k)}"><span class="av">${esc(initials(k))}</span><span class="t"><b style="font-weight:500">${esc(k)}</b><span>${m[k]} ${m[k] === 1 ? 'employee' : 'employees'}</span></span>${ic('right', 's14')}</button>`).join('') || '<div class="erow muted small" style="cursor:default">No match.</div>';
  }
  function listHtml() {
    const p = UI.panel;
    if (p.view === 'teams' && !p.team)
      return teamList();
    const back = p.view === 'teams' && p.team ? `<button class="erow" type="button" data-act="teamback">${ic('left', 's14')}<span class="t"><b style="font-weight:500">${esc(p.team)}</b><span>All teams</span></span></button>` : '';
    return back + empList();
  }
  function renderAdd(focusSel) {
    const p = UI.panel;
    const e = p.emp && EMP(p.emp);
    let emp = '';
    if (p.mode === 'existing') {
      emp = e ? `<div><span class="chp">${avatar(e)}${esc(e.name)}<span class="d">${esc(e.no)}</span><button type="button" data-act="clremp" aria-label="Remove ${esc(e.name)}">${ic('x', 's14')}</button></span></div>` : `<div class="seg" style="display:flex;width:100%" role="radiogroup" aria-label="Browse by"><button type="button" role="radio" aria-checked="${p.view !== 'teams'}" class="${p.view !== 'teams' ? 'on' : ''}" data-act="aview" data-v="emps" style="flex:1">Employees</button><button type="button" role="radio" aria-checked="${p.view === 'teams'}" class="${p.view === 'teams' ? 'on' : ''}" data-act="aview" data-v="teams" style="flex:1">Teams</button></div><label class="in">${ic('search')}<input id="aq" placeholder="${p.view === 'teams' && !p.team ? 'Find team' : 'Find employee'}" value="${esc(p.q)}" autocomplete="off"></label><div class="elist" id="alist">${listHtml()}</div>`;
    }
    else
      emp = `<div class="fld"><label class="fl" for="an">Full name</label><div class="in"><input id="an" value="${esc(p.name)}" autocomplete="off"></div></div><div class="fgrid"><div class="fld"><label class="fl" for="ano">Employee number <span class="opt">Optional</span></label><div class="in"><input id="ano" value="${esc(p.no)}" placeholder="EMP-00000"></div></div><div class="fld"><label class="fl" for="ateam">Team <span class="opt">Optional</span></label><div class="in"><input id="ateam" value="${esc(p.team)}"></div></div></div>`;
    const body = `
 <div class="fld"><span class="fl">Employee ${q('Pick someone already in Projera, or create a new employee here. People with no bedroom are listed first.')}</span>
 ${emp}</div>
 <div class="fld"><span class="fl">${BEDS[p.bed].type === 'apartment' ? 'Bedroom' : 'Room'} ${q('Only rooms of this property type that are free on the start date are listed.')}</span><div id="bedfld">${bedField()}</div></div>
 <div class="fld"><span class="fl">Stay type ${q('A rotation is a chain of stays: 14 days on, 14 days off, each on-period is one stay. The bedroom is free while they are off, and they come back to the same bedroom.')}</span><div class="rds" role="radiogroup" aria-label="Stay type"><button type="button" class="rdo" data-act="arot" data-v="none"><span class="rd ${p.rot === 'none' ? 'on' : ''}"></span>Single stay</button><button type="button" class="rdo" data-act="arot" data-v="14"><span class="rd ${p.rot === '14' ? 'on' : ''}"></span>Rotation 14/14</button></div></div>
 ${p.rot === 'none' ? `<div class="fld"><span class="fl">Start date / End date <span class="opt">Optional</span> ${q('Check-in is the first night, check-out the morning they leave. Leave the end empty if there is no end date yet. Back-to-back stays on the same day are fine.')}</span><div class="dr"><label>${ic('login')}<input id="as" value="${esc(p.s)}" placeholder="D.MM.YYYY" aria-label="Start date"></label><label>${ic('logout')}<input id="ae" value="${esc(p.e)}" placeholder="Open end" aria-label="End date"></label></div></div>`
      : `<div class="fld"><span class="fl">First day / Last day ${q('The first stay starts on the first day. A new stay starts every 28 days until the last day.')}</span><div class="dr"><label>${ic('login')}<input id="as" value="${esc(p.s)}" placeholder="D.MM.YYYY" aria-label="First day"></label><label>${ic('cal')}<input id="au" value="${esc(p.until)}" placeholder="D.MM.YYYY" aria-label="Last day"></label></div></div>`}
 <div id="awarn" style="display:flex;flex-direction:column;gap:8px">${addWarnings()}</div>`;
    mountPanel(panelShell('Add stay', esc(BEDS[p.bed].full), body, `<button class="btn btn-s" type="button" data-act="pclose">Cancel</button><button class="btn btn-p" type="button" data-act="addsave" id="abtn">Add stay</button>`), focusSel);
    updAddBtn();
  }
  function updAddBtn() {
    const p = UI.panel;
    const b = $('abtn');
    if (!b)
      return;
    const ok = (p.mode === 'existing' ? !!p.emp : p.name.trim().length > 1) && !addCandidate().err;
    b.disabled = !ok;
    const c = addCandidate();
    b.textContent = p.rot === '14' && c.segs ? `Add ${c.segs.length} stays` : 'Add stay';
  }
  function readAdd() {
    const p = UI.panel;
    const v = id => {
      const el = $(id);
      return el ? el.value : null;
    };
    if (v('aq') != null)
      p.q = v('aq');
    if (v('an') != null)
      p.name = v('an');
    if (v('ano') != null)
      p.no = v('ano');
    if (v('ateam') != null)
      p.team = v('ateam');
    if (v('abed') != null)
      p.bed = v('abed');
    if (v('as') != null)
      p.s = v('as');
    if (v('ae') != null)
      p.e = v('ae');
    if (v('au') != null)
      p.until = v('au');
  }
  function saveAdd() {
    readAdd();
    const p = UI.panel;
    const c = addCandidate();
    if (c.err)
      return;
    snap();
    let e;
    if (p.mode === 'new') {
      e = { id: nid('e'), name: p.name.trim(), no: p.no.trim() || 'EMP-' + String(100 + S.emps.length).padStart(5, '0'), team: p.team.trim(), added: true };
      S.emps.push(e);
    }
    else
      e = EMP(p.emp);
    const sid = p.rot === '14' ? nid('r') : null;
    const ids = [];
    for (const [a, b] of c.segs) {
      const x = { id: nid('s'), emp: e.id, bed: p.bed, s: a, e: b };
      if (sid) {
        x.series = sid;
        x.rp = '14/14';
      }
      S.stays.push(x);
      ids.push(x.id);
    }
    save();
    UI.placing = null;
    renderBanner();
    closePanel(true);
    UI.sel = new Set();
    jump(ids[0]);
    renderToolbar();
    renderBulk();
    warnToast(p.rot === '14' ? `Added rotation for ${e.name}, ${ids.length} stays` : `Added ${e.name} to ${BEDS[p.bed].full}`, ids);
  }
  function groupOpts() {
    const o = [];
    for (const p of PROPS) {
      if (p.type !== 'camp')
        o.push([p.id, p.name, p.type]);
      else
        for (const r of p.rigs)
          o.push([r.id, p.name + ', ' + r.name, 'camp']);
    }
    return o;
  }
  function openBulkStays() {
    closePop();
    UI.menu = null;
    renderToolbar();
    UI.panel = { kind: 'bstay', view: 'emps', q: '', team: null, sel: [], g: 'rA', s: fmt(TODAY + 1), e: '', rot: 'none', until: '31.01.2027' };
    renderPanel('#bq');
  }
  function readB() {
    const p = UI.panel;
    const v = id => {
      const el = $(id);
      return el ? el.value : null;
    };
    if (v('bq') != null)
      p.q = v('bq');
    if (v('bg') != null)
      p.g = v('bg');
    if (v('bs') != null)
      p.s = v('bs');
    if (v('be') != null)
      p.e = v('be');
    if (v('bu') != null)
      p.until = v('bu');
  }
  function bSegs() {
    const p = UI.panel;
    const s = P(p.s);
    if (s == null)
      return { err: 'Type the start date as D.MM.YYYY.' };
    if (p.rot === 'none') {
      let e = null;
      if (p.e.trim()) {
        e = P(p.e);
        if (e == null)
          return { err: 'Type the end date as D.MM.YYYY, or leave it empty.' };
        if (e <= s)
          return { err: 'The end date must be after the start date.' };
      }
      return { segs: [[s, e]] };
    }
    const u = P(p.until);
    if (u == null)
      return { err: 'Type the last day as D.MM.YYYY.' };
    if (u < s + 14)
      return { err: 'The rotation needs at least one full period of 14 days.' };
    const segs = [];
    for (let a = s; a + 14 <= u; a += 28)
      segs.push([a, a + 14]);
    return { segs };
  }
  function bPlan() {
    const p = UI.panel;
    const c = bSegs();
    if (c.err)
      return c;
    const used = new Set();
    const out = [];
    for (const id of p.sel) {
      let bed = null;
      for (const b of GB[p.g]) {
        if (used.has(b))
          continue;
        if (!overlapsFor(b, c.segs).length) {
          bed = b;
          break;
        }
      }
      if (bed)
        used.add(bed);
      out.push({ emp: id, bed });
    }
    return { segs: c.segs, plan: out };
  }
  function bList() {
    const p = UI.panel;
    const t = p.q.toLowerCase();
    const sel = new Set(p.sel);
    const u = new Set(unplaced().map(e => e.id));
    if (p.view === 'teams' && !p.team) {
      const m = {};
      for (const e of S.emps)
        if (e.team) {
          (m[e.team] = m[e.team] || []).push(e.id);
        }
      const ks = Object.keys(m).filter(k => !t || k.toLowerCase().includes(t)).sort((a, b) => a.localeCompare(b, 'nb'));
      return ks.map(k => {
        const n = m[k].length, ns = m[k].filter(i => sel.has(i)).length;
        return `<button class="ck-row" type="button" data-act="bteam" data-team="${esc(k)}">${ck(ns === n)}<span class="t"><b style="font-weight:500">${esc(k)}</b><span>${n} ${n === 1 ? 'employee' : 'employees'}${ns && ns < n ? `, ${ns} selected` : ''}</span></span></button>`;
      }).join('') || '<div class="ck-row muted small" style="cursor:default">No team matches.</div>';
    }
    let list = S.emps.filter(e => !t || (e.name + ' ' + e.no + ' ' + e.team).toLowerCase().includes(t));
    list.sort((a, b) => (u.has(b.id) - u.has(a.id)) || a.name.localeCompare(b.name, 'nb'));
    const n = list.length;
    list = list.slice(0, 60);
    return list.map(e => `<button class="ck-row" type="button" data-act="btog" data-emp="${e.id}">${ck(sel.has(e.id))}${avatar(e)}<span class="t"><b style="font-weight:500">${esc(e.name)}</b><span>${esc(e.team || e.no)}</span></span>${u.has(e.id) ? '<span class="tag">No bedroom</span>' : ''}</button>`).join('') + (n > 60 ? `<div class="ck-row muted small" style="cursor:default">${n - 60} more, type to narrow</div>` : '') + (n === 0 ? '<div class="ck-row muted small" style="cursor:default">No employee matches.</div>' : '');
  }
  function bPreview() {
    const p = UI.panel;
    if (!p.sel.length)
      return '<div class="small muted">Pick employees or a team to see where they go.</div>';
    const r = bPlan();
    if (r.err)
      return `<div class="note dan">${ic('warn')}<span>${esc(r.err)}</span></div>`;
    const placed = r.plan.filter(x => x.bed).length;
    return `<div class="small muted">${placed} of ${r.plan.length} placed in free ${GROUPS[p.g].type === 'apartment' ? 'bedrooms' : 'rooms'}${r.segs.length > 1 ? `, ${r.segs.length} periods each` : ''}</div><div class="plan">${r.plan.map(x => {
      const e = EMP(x.emp);
      return `<div>${avatar(e)}${esc(e.name)}${x.bed ? `<span class="to">${esc(BEDS[x.bed].type === 'camp' ? 'Room ' + BEDS[x.bed].label : BEDS[x.bed].label)}</span>` : '<span class="no">No free bedroom</span>'}</div>`;
    }).join('')}</div>`;
  }
  function updBBtn() {
    const b = $('bbtn');
    if (!b)
      return;
    const r = UI.panel.sel.length ? bPlan() : { plan: [] };
    const n = r.plan ? r.plan.filter(x => x.bed).length : 0;
    b.disabled = !n || !!r.err;
    b.textContent = n ? `Add ${n} ${n === 1 ? 'stay' : 'stays'}` : 'Add stays';
  }
  function renderBStay(focusSel) {
    const p = UI.panel;
    const body = `
 <div class="fld"><span class="fl">Who ${q('Tick employees one by one, or tick a team to add everyone in it.')}${p.sel.length ? `<span class="opt" style="margin-left:auto">${p.sel.length} selected · <button class="qx" type="button" data-act="bclr" style="width:auto;padding:0 4px;font-size:13px">Clear</button></span>` : ''}</span>
 <div class="seg" style="display:flex;width:100%" role="radiogroup" aria-label="Browse by"><button type="button" role="radio" aria-checked="${p.view !== 'teams'}" class="${p.view !== 'teams' ? 'on' : ''}" data-act="bview" data-v="emps" style="flex:1">Employees</button><button type="button" role="radio" aria-checked="${p.view === 'teams'}" class="${p.view === 'teams' ? 'on' : ''}" data-act="bview" data-v="teams" style="flex:1">Teams</button></div>
 <label class="in">${ic('search')}<input id="bq" placeholder="${p.view === 'teams' ? 'Find team' : 'Find employee'}" value="${esc(p.q)}" autocomplete="off"></label>
 <div class="elist" id="blist">${bList()}</div></div>
 <div class="fld"><label class="fl" for="bg">Where ${q('Everyone goes into free bedrooms or rooms here, in room order.')}</label><div class="in"><select id="bg">${groupOpts().map(o => `<option value="${o[0]}"${o[0] === p.g ? ' selected' : ''}>${esc(o[1])} · ${freeTonight(o[0])} free tonight</option>`).join('')}</select></div></div>
 <div class="fld"><span class="fl">Stay type</span><div class="rds" role="radiogroup" aria-label="Stay type"><button type="button" class="rdo" data-act="brot" data-v="none"><span class="rd ${p.rot === 'none' ? 'on' : ''}"></span>Single stay</button><button type="button" class="rdo" data-act="brot" data-v="14"><span class="rd ${p.rot === '14' ? 'on' : ''}"></span>Rotation 14/14</button></div></div>
 ${p.rot === 'none' ? `<div class="fld"><span class="fl">Start date / End date <span class="opt">Optional</span></span><div class="dr"><label>${ic('login')}<input id="bs" value="${esc(p.s)}" placeholder="D.MM.YYYY" aria-label="Start date"></label><label>${ic('logout')}<input id="be" value="${esc(p.e)}" placeholder="Open end" aria-label="End date"></label></div></div>`
      : `<div class="fld"><span class="fl">First day / Last day</span><div class="dr"><label>${ic('login')}<input id="bs" value="${esc(p.s)}" placeholder="D.MM.YYYY" aria-label="First day"></label><label>${ic('cal')}<input id="bu" value="${esc(p.until)}" placeholder="D.MM.YYYY" aria-label="Last day"></label></div></div>`}
 <div class="fld"><span class="fl">Placement ${q('Check this before you add. People who do not fit are not added.')}</span><div id="bprev" style="display:flex;flex-direction:column;gap:8px">${bPreview()}</div></div>`;
    mountPanel(panelShell('Add stays', 'Several employees at once', body, `<button class="btn btn-s" type="button" data-act="pclose">Cancel</button><button class="btn btn-p" type="button" data-act="bsave" id="bbtn">Add stays</button>`), focusSel);
    updBBtn();
  }
  function bRefresh(listToo) {
    if (listToo)
      $('blist').innerHTML = bList();
    $('bprev').innerHTML = bPreview();
    updBBtn();
  }
  function saveBStay() {
    readB();
    const p = UI.panel;
    const r = bPlan();
    if (r.err)
      return;
    const pl = r.plan.filter(x => x.bed);
    if (!pl.length)
      return;
    snap();
    const ids = [];
    for (const x of pl) {
      const sid = r.segs.length > 1 ? nid('r') : null;
      for (const [a, b] of r.segs) {
        const st = { id: nid('s'), emp: x.emp, bed: x.bed, s: a, e: b };
        if (sid)
          st.series = sid;
        S.stays.push(st);
        ids.push(st.id);
      }
    }
    save();
    closePanel(true);
    UI.sel = new Set();
    jump(ids[0]);
    renderToolbar();
    renderBulk();
    const miss = r.plan.length - pl.length;
    toast(`Added ${pl.length} ${pl.length === 1 ? 'employee' : 'employees'} to ${GROUPS[p.g].name}`, true, miss ? `${miss} did not fit` : '');
  }
  function openBulkClean() {
    closePop();
    UI.menu = null;
    renderToolbar();
    UI.panel = { kind: 'bclean', sel: [], s: fmt(TODAY + 1), every: 14, by: 'Narvik Renhold AS' };
    renderPanel();
  }
  function renderBClean() {
    const p = UI.panel;
    const sel = new Set(p.sel);
    const all = groupOpts();
    const ev = [[0, 'One time'], [7, 'Every week'], [14, 'Every 2 weeks'], [21, 'Every 3 weeks'], ['m', 'Every month']];
    const body = `
 <div class="fld"><span class="fl">Where${p.sel.length ? `<span class="opt" style="margin-left:auto">${p.sel.length} selected</span>` : ''}</span>
 <div class="elist" style="max-height:none"><button class="ck-row" type="button" data-act="bcall">${ck(sel.size === all.length)}<span class="t"><b style="font-weight:500">All properties and rigs</b></span></button>${all.map(o => `<button class="ck-row" type="button" data-act="bctog" data-g="${o[0]}">${ck(sel.has(o[0]))}${tyIc(o[2])}<span class="t"><b style="font-weight:500">${esc(o[1])}</b></span></button>`).join('')}</div></div>
 <div class="fld"><label class="fl" for="bcs">First cleaning ${q('Repeats on the same weekday, or on the same date each month.')}</label><div class="in">${ic('cal')}<input id="bcs" value="${esc(p.s)}" placeholder="D.MM.YYYY"></div></div>
 <div class="fld"><span class="fl">How often</span><div class="rds v" role="radiogroup" aria-label="How often">${ev.map(v => `<button type="button" class="rdo" data-act="bcev" data-v="${v[0]}"><span class="rd ${p.every === v[0] ? 'on' : ''}"></span>${v[1]}</button>`).join('')}</div></div>
 <div class="fld"><label class="fl" for="bcby">Done by</label><div class="in"><select id="bcby">${SUPPLIERS.map(x => `<option${x === p.by ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div></div>
 <div id="bcerr"></div>`;
    const n = p.sel.length;
    mountPanel(panelShell('Add cleaning', 'Several places at once', body, `<button class="btn btn-s" type="button" data-act="pclose">Cancel</button><button class="btn btn-p" type="button" data-act="bcsave"${n ? '' : ' disabled'}>${n ? `Add to ${n} ${n === 1 ? 'place' : 'places'}` : 'Add cleaning'}</button>`));
  }
  function readBC() {
    const p = UI.panel;
    if ($('bcs'))
      p.s = $('bcs').value;
    if ($('bcby'))
      p.by = $('bcby').value;
  }
  function openStay(id) {
    closePop();
    UI.panel = { kind: 'stay', id };
    renderPanel();
    render();
    renderBulk();
  }
  function empStatus(id) {
    if (S.stays.some(x => x.emp === id && x.s <= TODAY && (x.e == null || x.e > TODAY)))
      return ['ok', 'Mobilized', 'login'];
    if (!S.stays.some(x => x.emp === id && (x.e == null || x.e > TODAY)))
      return ['hold', 'Standby', ''];
    return ['off', 'Demobilized', 'logout'];
  }
  const stPill = st => `<span class="qpill ${st[0]}"><i class="qpd"></i>${st[1]}</span>`;
  function qkv(i, l, v) {
    return `<div class="qkv">${ic(i, 's16')}<span>${l}</span><b>${v}</b></div>`;
  }
  function dLen(a, b) {
    return b == null ? 'Open end' : DUR(b - a);
  }
  function empContact(e) {
    const parts = e.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z ]/g, '').split(' ').filter(Boolean);
    let h = 0;
    for (const ch of e.no || e.name)
      h = (h * 31 + ch.charCodeAt(0)) % 1e7;
    const n = String(9e7 + h * 7 % 1e7).padStart(8, '0');
    return { phone: e.phone || `+47 ${n.slice(0, 3)} ${n.slice(3, 5)} ${n.slice(5, 8)}`, email: e.email || `${parts[0]}.${parts[parts.length - 1]}@mecwide.no` };
  }
  function renderStay() {
    const s = STAY(UI.panel.id);
    if (!s) {
      closePanel();
      return;
    }
    const e = EMP(s.emp);
    const b = BEDS[s.bed];
    const act = UI.panel.act || '';
    const ser = s.series ? S.stays.filter(x => x.series === s.series).sort((a, b) => a.s - b.s) : null;
    let warn = '';
    if (ISS.cf.has(s.id)) {
      const ov = overlapsFor(s.bed, [[s.s, s.e]], s.id);
      warn += `<div class="note dan">${ic('warn')}<span>Double booking with ${ov.map(x => esc(EMP(x.emp).name) + ' (' + fmt(x.s) + ' to ' + (x.e == null ? 'open end' : fmt(x.e)) + ')').join(', ')}.</span></div>`;
    }
    if (ISS.pc.has(s.id))
      warn += `<div class="note warn">${ic('warn')}<span>Runs past the contract end of ${esc(b.prop.name)}, ${fmt(b.prop.contractEnd)}.</span></div>`;
    const st = empStatus(e.id);
    const ct = empContact(e);
    const ab = (k, i, l, cls) => `<button class="btn btn-s${act === k ? ' on' : ''}${cls ? ' ' + cls : ''}" type="button" data-act="sact" data-v="${k}" aria-expanded="${act === k}">${i ? ic(i, 's14') : ''}${l}</button>`;
    const seg = (k, opts, cur) => `<div class="seg qseg qs2" role="radiogroup">${opts.map(([v, l]) => `<button type="button" role="radio" aria-checked="${cur === v}" class="${cur === v ? 'on' : ''}" data-act="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
    let actBox = '';
    /* 09.11.2026: Swap (exchanging two people's beds) is out of the spec; move a stay by dragging it instead */
    if (act === 'end') {
      const sc = ser ? (UI.panel.endScope || 'stay') : 'stay';
      const fut = s.s > TODAY;
      actBox = `<div class="qact col">${ser ? seg('endscope', [['stay', 'This stay'], ['rot', 'Whole rotation']], sc) : ''}
 ${fut ? `<div class="qrow2"><span class="grow"></span>${q(sc === 'rot' ? `Removes this stay and the ${ser.filter(x => x.s > s.s).length} later stays in the rotation.` : 'This stay has not started, so it is removed.', 'up lt')}<button class="btn btn-d btn-sm" type="button" data-act="sendgo" data-v="${sc}">${sc === 'rot' ? 'Remove rotation' : 'Remove stay'}</button></div>`
        : `<div class="qrow2"><span class="qal">Check-out</span><div class="in">${ic('logout')}<input id="send" value="${fmt(Math.max(s.s + 1, TODAY + 1))}" aria-label="Check-out date" data-dp></div><button class="btn btn-d btn-sm" type="button" data-act="sendgo" data-v="${sc}">${sc === 'rot' ? 'End rotation' : 'End stay'}</button>${sc === 'rot' ? q(`Ends this stay on that date and removes the ${ser.filter(x => x.s > s.s).length} later stays.`, 'up lt') : ''}</div>`}</div>`;
    }
    if (act === 'edit') {
      actBox = `<div class="qact col"><div class="fld"><span class="fl">Check-in / Check-out</span><div class="dr"><label>${ic('login')}<input id="ds" value="${fmt(s.s)}" aria-label="Check-in date"></label><label>${ic('logout')}<input id="de" value="${s.e == null ? '' : fmt(s.e)}" placeholder="Open end" aria-label="Check-out date"></label></div></div><div class="fld"><label class="fl" for="snote">Note <span class="opt">Optional</span></label><div class="in"><input id="snote" value="${esc(s.note || '')}" autocomplete="off"></div></div><div class="qrow2"><span class="grow"></span><button class="btn btn-p btn-sm" type="button" data-act="sdates">Save dates</button></div></div>`;
    }
    const room = b.type === 'camp' ? 'Room ' + b.label : b.hroom ? b.hroom.name : b.label;
    const kv = (l, v) => `<dt>${l}</dt><dd>${v}</dd>`;
    const nil = '<span class="muted">None</span>';
    const cp = (v, l) => `<span class="qdv">${esc(v)}</span><button class="qcp" type="button" data-act="copy" data-v="${esc(v)}" aria-label="Copy ${l}" title="Copy">${ic('copy', 's14')}</button>`;
    let det = kv('Phone', cp(ct.phone, 'phone')) + kv('Email', cp(ct.email, 'email')) + kv('Employee ID', e.no ? esc(e.no) : nil) + kv('Team', e.team ? esc(e.team) : nil);
    let sty = kv('Stay type', ser ? `Rotation<span class="rsd"></span>${s.rn ? esc(s.rn) + '<span class="rsd"></span>' : ''}${rpOf(s)}` : 'Single stay') + kv('Dates', s.e == null ? `From ${fmt(s.s)}<span class="rsd"></span>Open end` : `${fmt(s.s)} to ${fmt(s.e)}<span class="rsd"></span>${dLen(s.s, s.e)}`);
    if (ser) {
      const k = ser.indexOf(s);
      const nx = ser[k + 1];
      const last = ser[ser.length - 1];
      sty += kv('Whole rotation', `${fmtS(ser[0].s)} to ${last.e == null ? 'open end' : fmt(last.e)}<span class="rsd"></span>stay ${k + 1} of ${ser.length}`) + kv('Next stay', nx ? fmt(nx.s) : nil);
    }
    if (s.note)
      sty += kv('Note', esc(s.note));
    const TYN = { apartment: 'Apartment', hotel: 'Hotel', camp: 'Camp' };
    const lr = (act, icn, name, ctx, lbl) => `<button type="button" class="qlr" data-act="${act}" aria-label="${esc(lbl)}">${icn}<span class="grow qln">${name}</span><span class="qd">${ctx}</span>${ic('right', 's14')}</button>`;
    const body = `${warn ? `<div style="display:flex;flex-direction:column;gap:8px;padding-top:16px">${warn}</div>` : ''}
 <section class="qsec qs"><h3>Details</h3><dl class="qdl">${det}</dl></section>
 <section class="qsec qs"><h3>Stay</h3><dl class="qdl">${sty}</dl>${ser ? `<div><button class="btn btn-g btn-sm qtb" type="button" data-act="rmore">${ic('plus', 's14')}Extend rotation</button></div>` : ''}</section>
 ${actBox ? `<section class="qsec qs" id="qactsec">${actBox.replace('class="qact', 'class="qact qact0')}<div id="serr" class="qerr"></div></section>` : ''}
 <section class="qsec qs"><h3>Linked</h3><div class="qlist">${lr('empopen', `${avatar(e)}`, 'Open employee', 'Employees', 'Open employee ' + e.name)}${lr('sjump', tyIc(b.type), `${esc(placeOf(s.bed))}<span class="muted">, ${esc(room)}</span>`, TYN[b.type], 'Show ' + placeOf(s.bed) + ', ' + room + ' in the calendar')}${lr('projopen', ic('proj'), 'Pegasus Data Centre', 'Project', 'Open project Pegasus Data Centre')}</div></section>`;
    const head = `<aside class="panel qlook" role="complementary" aria-labelledby="pt"><div class="panel-h">${avatar(e, 'xl')}<div class="grow" style="display:flex;flex-direction:column;gap:4px;min-width:0"><h2 id="pt">${esc(e.name)}</h2><span class="sub qst">${stPill(st)}</span></div><button class="btn btn-g btn-ico" type="button" data-act="pclose" aria-label="Close">${ic('x')}</button></div>`;
    mountPanel(`${head}<div class="panel-b" id="pbody">${body}</div><div class="panel-f">${ab('edit', '', 'Edit')}<span class="grow"></span>${ab('end', '', ser ? 'End stay or rotation' : 'End stay', 'dan-t')}</div></aside>`);
    if (act) {
      const q = $('qactsec');
      if (q)
        q.scrollIntoView({ block: 'nearest' });
    }
  }
  function stayErr(m) {
    const el = $('serr');
    if (el)
      el.innerHTML = `<div class="note dan">${ic('warn')}<span>${esc(m)}</span></div>`;
  }
  function openUnplaced() {
    closePop();
    UI.panel = { kind: 'unplaced' };
    renderPanel();
  }
  function renderUnplaced() {
    const u = unplaced();
    if (!S.emps.length) {
      mountPanel(panelShell('No bedroom', '0 employees', emptyEmps('Add employees to the project, then place them in free beds.'), `<button class="btn btn-s" type="button" data-act="pclose">Done</button>`));
      return;
    }
    const body = `<div style="padding-top:16px" class="small muted">Employees with no current or future stay.</div>${u.length ? `<div class="elist" style="max-height:none">${u.map(e => `<div class="erow" style="cursor:default">${avatar(e)}<span class="t"><b style="font-weight:500">${esc(e.name)}</b><span>${esc(e.no)}${e.team ? ' · ' + esc(e.team) : ''}</span></span><button class="btn btn-s btn-sm" type="button" data-act="place" data-emp="${e.id}">Place</button></div>`).join('')}</div>` : '<div class="note warn" style="background:var(--bg-subtle);border-color:var(--border);color:var(--fg)">Everyone has a bedroom.</div>'}`;
    mountPanel(panelShell('No bedroom', u.length + ' ' + (u.length === 1 ? 'employee' : 'employees'), body, `<button class="btn btn-s" type="button" data-act="newemp">${ic('userp')}New employee</button><button class="btn btn-s" type="button" data-act="pclose">Done</button>`));
  }
  function renderBanner() {
    const b = $('banner');
    if (!UI.placing) {
      b.hidden = true;
      b.innerHTML = '';
      return;
    }
    const e = EMP(UI.placing);
    b.hidden = false;
    b.className = 'banner';
    b.innerHTML = `${ic('userp')}<span class="grow">Placing <b style="font-weight:600">${esc(e.name)}</b>. Click a free bedroom on the day they arrive, or drag across the days of the stay.</span><button class="btn btn-s btn-sm" type="button" data-act="cancelplace">Cancel</button>`;
  }
  /* ---------- bulk and toast ---------- */
  let toastT = 0, toastEl = null;
  function renderBulk() {
    let b = $('bulkbar');
    if (UI.sel.size < 2) {
      if (b)
        b.remove();
      return;
    }
    const html = `<span>${UI.sel.size} selected</span><span class="sep"></span><button class="btn btn-sm" type="button" data-act="bext" data-v="7">${ic('plus', 's14')}7/d</button><button class="btn btn-sm" type="button" data-act="bext" data-v="14">${ic('plus', 's14')}14/d</button><span class="sep"></span><input id="bend" placeholder="D.MM.YYYY" aria-label="New check-out date"><button class="btn btn-sm" type="button" data-act="bendb">Set check-out</button><span class="sep"></span><button class="btn btn-sm" type="button" data-act="bclr">Clear</button>`;
    if (!b) {
      b = document.createElement('div');
      b.id = 'bulkbar';
      b.className = 'bulk';
      dock.appendChild(b);
    }
    if (!b.contains(document.activeElement))
      b.innerHTML = html;
    else {
      const s = b.querySelector('span');
      if (s)
        s.textContent = UI.sel.size + ' selected';
    }
  }
  function toast(msg, canUndo, warn, act) {
    if (toastEl)
      toastEl.remove();
    clearTimeout(toastT);
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.setAttribute('role', 'status');
    toastEl.innerHTML = `${ic('done', 'tok')}<span>${esc(msg)}${warn ? ` <span class="w">· ${esc(warn)}</span>` : ''}</span>${canUndo !== false ? `<button class="btn btn-sm btn-u" type="button" data-act="${act || 'undo'}">Undo</button>` : ''}<button class="btn btn-sm btn-ico" type="button" data-act="tclose" aria-label="Dismiss">${ic('x', 's14')}</button>`;
    dock.prepend(toastEl);
    toastT = setTimeout(() => {
      if (toastEl) {
        toastEl.remove();
        toastEl = null;
      }
    }, 7000);
  }
  function warnToast(msg, ids) {
    derive();
    const w = ids.some(i => ISS.cf.has(i)) ? 'Double booking' : ids.some(i => ISS.pc.has(i)) ? 'Past contract end' : '';
    toast(msg, true, w);
  }
  /* ---------- actions ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act],[data-noop]');
    if (PM && !e.target.closest('.pm') && !(a && a.dataset.act === 'pmenu'))
      closePM();
    if (FX && !e.target.closest('.fxp') && !(a && a.dataset.act === 'fxopen'))
      fxClose();
    if (STP && !e.target.closest('.stpop') && !(a && a.dataset.act === 'stpop'))
      closeSTP();
    if (!a) {
      if (UI.menu && !e.target.closest('.menu')) {
        UI.menu = null;
        renderToolbar();
      }
      if (!e.target.closest('.pop') && !e.target.closest('#cin') && !e.target.closest('.dp'))
        closePop();
      return;
    }
    if (a.hasAttribute('data-noop')) {
      e.preventDefault();
      return;
    }
    const act = a.dataset.act, v = a.dataset.v;
    const s = UI.panel && UI.panel.kind === 'stay' ? STAY(UI.panel.id) : null;
    switch (act) {
      case 'zoom':
        UI.menu = null;
        setDw(+v);
        renderToolbar();
        break;
      case 'pan':
        cal.scrollBy({ left: +v * Math.max(UI.dw * 7, (cal.clientWidth - labW()) * .8), behavior: 'smooth' });
        break;
      case 'today':
        scrollToDay(TODAY - 2, true);
        break;
      case 'filter':
        UI.menu = UI.menu === 'filter' ? null : 'filter';
        renderToolbar();
        break;
      case 'projm':
        UI.menu = UI.menu === 'proj' ? null : 'proj';
        renderToolbar();
        break;
      case 'projx':
        UI.menu = null;
        renderToolbar();
        toast('Only Pegasus Data Centre has demo data', false);
        break;
      case 'menuclose':
        UI.menu = null;
        renderToolbar();
        break;
      case 'viewm':
        UI.menu = UI.menu === 'view' ? null : 'view';
        renderToolbar();
        break;
      case 'dens':
        UI.density = v;
        render();
        renderToolbar();
        break;
      case 'vfree':
        UI.showFree = !UI.showFree;
        render();
        renderToolbar();
        break;
      case 'cap':
        if (UI.pop && UI.pop.k === 'cap')
          closePop();
        else
          openCap(a);
        break;
      case 'capreq':
        openReq(+a.dataset.n, UI.capD);
        break;
      case 'rqtype':
        readReq();
        UI.panel.type = v;
        renderPanel();
        break;
      case 'rqsend': {
        readReq();
        const p = UI.panel;
        const n = parseInt(p.n, 10) || 0;
        const sd = P(p.s);
        if (!n || sd == null)
          break;
        closePanel();
        CalendarBridge.post('request-housing', { beds: n, from: fmt(sd), to: P(p.e) == null ? '' : fmt(P(p.e)), housingType: p.type, note: p.note.trim() });
        toast(`Request sent to HomeShare: ${n} ${n === 1 ? 'bed' : 'beds'} from ${fmt(sd)}`, false);
        break;
      }
      case 'lwc':
        setLwc(!UI.lwc);
        renderToolbar();
        break;
      case 'mode':
        UI.mode = v;
        cin.classList.toggle('mclick', v === 'click');
        renderToolbar();
        saveView();
        toast(v === 'click' ? 'Click mode: nothing moves by dragging' : 'Drag mode: drag stays to move them', false);
        break;
      case 'qclr':
        UI.q = '';
        UI.team = null;
        UI.qi = -1;
        UI.fi = -1;
        render();
        renderToolbar();
        break;
      case 'zoomm':
        UI.menu = UI.menu === 'zoom' ? null : 'zoom';
        renderToolbar();
        break;
      case 'morem':
        UI.menu = UI.menu === 'more' ? null : 'more';
        renderToolbar();
        break;
      case 'addm':
      case 'afopen':
        openAF();
        break;
      case 'm2':
        UI.m2 = v;
        renderToolbar();
        saveView();
        break;
      case 'intent':
        UI.intent = v;
        renderToolbar();
        saveView();
        break;
      case 'vclean':
        UI.showClean = !UI.showClean;
        render();
        renderToolbar();
        break;
      case 'qepick':
        UI.qp.emp = a.dataset.emp;
        rqp();
        break;
      case 'qenew':
        UI.qp.newName = UI.qp.q.trim();
        rqp();
        break;
      case 'qeclr':
        UI.qp.emp = null;
        UI.qp.newName = '';
        rqp();
        {
          const f = $('qe');
          if (f)
            f.focus();
        }
        break;
      case 'qetype':
        UI.qp.type = v;
        rqp();
        break;
      case 'qemore': {
        const p = UI.qp;
        closePop();
        openAdd({ bed: p.bed, s: p.s, e: p.type === 'single' ? p.e : null, emp: p.emp });
        break;
      }
      case 'qesave':
        saveQuickEmp();
        break;
      case 'cuopen': {
        const r = a.getBoundingClientRect();
        openCleanRoom(a.dataset.u, +a.dataset.d, r.left, r.bottom + 4);
        break;
      }
      case 'cskipu': {
        const c = S.cleans.find(x => x.id === a.dataset.c);
        const u = a.dataset.u, d = +a.dataset.d;
        const beds = GROUPS[u] && GROUPS[u].hroom ? GB[u] : [u];
        snap();
        c.skipB = c.skipB || {};
        for (const b of beds)
          (c.skipB[b] = c.skipB[b] || []).push(d);
        save();
        closePop();
        render();
        toast(`Cleaning removed for ${unitLbl(u)} on ${fmt(d)}`);
        break;
      }
      case 'cmove': {
        const c = S.cleans.find(x => x.id === a.dataset.c);
        const u = a.dataset.u, d = +a.dataset.d;
        const nd = P(($('cmv-' + c.id) || {}).value);
        if (nd == null) {
          toast('Pick the new date first', false);
          break;
        }
        const beds = GROUPS[u] && GROUPS[u].hroom ? GB[u] : [u];
        snap();
        c.skipB = c.skipB || {};
        for (const b of beds)
          (c.skipB[b] = c.skipB[b] || []).push(d);
        S.cleans.push({ id: nid('c'), rooms: beds.slice(), s: nd, every: 0, kind: c.kind, by: c.by, skip: [] });
        save();
        closePop();
        render();
        toast(`${unitLbl(u)} moved to ${fmt(nd)}`);
        break;
      }
      case 'qcmode':
        UI.qc.mode = v;
        UI.qc.by = $('qcby').value;
        rqp();
        break;
      case 'qcev':
        UI.qc.every = v === 'm' ? 'm' : +v;
        UI.qc.by = $('qcby').value;
        rqp();
        break;
      case 'qckind':
        UI.qc.kind = v;
        UI.qc.by = $('qcby').value;
        rqp();
        break;
      case 'qcsave':
        UI.qc.by = $('qcby').value;
        if (UI.qc.multi)
          saveCmk();
        else
          saveQuickClean();
        break;
      case 'cmkclr':
        UI.cmk = [];
        closePop();
        drawCmk();
        renderCBar();
        break;
      case 'cmkdone':
        cmkDone(a);
        break;
      case 'lock': {
        const l = UI.mode !== 'click';
        UI.mode = l ? 'click' : 'drag';
        cin.classList.toggle('mclick', l);
        renderToolbar();
        saveView();
        toast(l ? 'Locked: stays cannot be dragged' : 'Unlocked: drag stays to move them', false);
        break;
      }
      case 'fsm':
        UI.menu = null;
        setFs(!UI.fs);
        renderToolbar();
        break;
      case 'legtog':
        UI.legend = !UI.legend;
        $('legend').hidden = !UI.legend;
        renderToolbar();
        saveView();
        break;
      case 'grp':
        UI.grp = v;
        render();
        renderToolbar();
        saveView();
        break;
      case 'mode3':
        if (v === 'pan')
          UI.m2 = 'pan';
        else {
          UI.m2 = 'edit';
          UI.intent = v;
        }
        cin.classList.toggle('memp', UI.m2 !== 'pan' && UI.intent === 'emp');
        cin.classList.toggle('mcln', UI.m2 !== 'pan' && UI.intent === 'clean');
        renderToolbar();
        saveView();
        break;
      case 'vreset':
        UI.grp = 'loc';
        UI.types = new Set(['apartment', 'hotel', 'camp']);
        UI.sort = 'default';
        render();
        renderToolbar();
        break;
      case 'add-stays':
        openBulkStays();
        break;
      case 'add-clean':
        openBulkClean();
        break;
      case 'cell-clean': {
        const r = a.getBoundingClientRect();
        openCleanAdd(a.dataset.g, +a.dataset.d, r.left, r.top);
        break;
      }
      case 'grp-stay': {
        const d = +a.dataset.d, g = a.dataset.g;
        const b = GB[g].find(x => !OCC[x][d]) || GB[g][0];
        const r = a.getBoundingClientRect();
        openQuickEmp(b, d, null, r.left, r.bottom);
        break;
      }
      case 'bview':
        readB();
        UI.panel.view = v;
        UI.panel.team = null;
        UI.panel.q = '';
        renderPanel('#bq');
        break;
      case 'btog': {
        readB();
        const p = UI.panel, id = a.dataset.emp, i = p.sel.indexOf(id);
        if (i < 0)
          p.sel.push(id);
        else
          p.sel.splice(i, 1);
        renderPanel();
        break;
      }
      case 'bteam': {
        readB();
        const p = UI.panel, ids = S.emps.filter(e => e.team === a.dataset.team).map(e => e.id);
        const all = ids.every(i => p.sel.includes(i));
        if (all)
          p.sel = p.sel.filter(i => !ids.includes(i));
        else
          for (const i of ids)
            if (!p.sel.includes(i))
              p.sel.push(i);
        renderPanel();
        break;
      }
      case 'bclr':
        readB();
        UI.panel.sel = [];
        renderPanel();
        break;
      case 'brot':
        readB();
        UI.panel.rot = v;
        renderPanel();
        break;
      case 'bsave':
        saveBStay();
        break;
      case 'bctog': {
        readBC();
        const p = UI.panel, g = a.dataset.g, i = p.sel.indexOf(g);
        if (i < 0)
          p.sel.push(g);
        else
          p.sel.splice(i, 1);
        renderPanel();
        break;
      }
      case 'bcall': {
        readBC();
        const p = UI.panel, all = groupOpts().map(o => o[0]);
        p.sel = p.sel.length === all.length ? [] : all;
        renderPanel();
        break;
      }
      case 'bcev':
        readBC();
        UI.panel.every = v === 'm' ? 'm' : +v;
        renderPanel();
        break;
      case 'bcsave': {
        readBC();
        const p = UI.panel;
        const d = P(p.s);
        if (d == null) {
          $('bcerr').innerHTML = `<div class="note dan">${ic('warn')}<span>Type the first cleaning as D.MM.YYYY.</span></div>`;
          break;
        }
        snap();
        for (const g of p.sel)
          S.cleans.push({ id: nid('c'), target: g, s: d, every: p.every, by: p.by, skip: [] });
        save();
        const n = p.sel.length;
        closePanel();
        toast(`Cleaning added to ${n} ${n === 1 ? 'place' : 'places'}, ${p.every ? ruleText({ every: p.every, s: d }).toLowerCase() : 'on ' + fmt(d)}`);
        break;
      }
      case 'sortm':
        UI.menu = UI.menu === 'sort' ? null : 'sort';
        renderToolbar();
        break;
      case 'sort':
        UI.sort = v;
        render();
        renderToolbar();
        break;
      case 'zstep': {
        const z = ZOOMS.map(x => x[1]).sort((a, b) => a - b);
        let nw;
        if (+v > 0) {
          nw = z.find(x => x > UI.dw + 2);
          if (nw == null)
            nw = Math.min(160, UI.dw * 1.25);
        }
        else {
          nw = z.slice().reverse().find(x => x < UI.dw - 2);
          if (nw == null)
            nw = Math.max(10, UI.dw / 1.25);
        }
        setDw(nw);
        break;
      }
      case 'ftype':
        if (UI.types.has(v)) {
          if (UI.types.size > 1)
            UI.types.delete(v);
        }
        else
          UI.types.add(v);
        render();
        renderToolbar();
        break;
      case 'fall':
        UI.types = new Set(['apartment', 'hotel', 'camp']);
        UI.menu = null;
        render();
        renderToolbar();
        break;
      case 'tog':
        UI.collapsed.has(v) ? UI.collapsed.delete(v) : UI.collapsed.add(v);
        render();
        break;
      case 'nextcf': {
        const l = issueList(ISS.cf);
        if (l.length) {
          UI.cfi = (UI.cfi + 1) % l.length;
          jump(l[UI.cfi].id);
        }
        break;
      }
      case 'nextpc': {
        const l = issueList(ISS.pc);
        if (l.length) {
          UI.pci = (UI.pci + 1) % l.length;
          jump(l[UI.pci].id);
        }
        break;
      }
      case 'qnext': {
        const m = matchSet().sort((x, y) => BEDORDER.indexOf(x.bed) - BEDORDER.indexOf(y.bed) || x.s - y.s);
        if (m.length) {
          UI.qi = (UI.qi + 1) % m.length;
          jump(m[UI.qi].id);
        }
        break;
      }
      case 'qsel':
        UI.sel = new Set(matchSet().map(x => x.id));
        render();
        renderBulk();
        break;
      case 'fs':
        setFs(!UI.fs);
        break;
      case 'addstay':
        openAdd({});
        break;
      case 'unplaced':
        openUnplaced();
        break;
      case 'reset':
        closePop();
        snap();
        UI.drafts = [];
        UI.dwin = null;
        UI.dg = {};
        DH = [];
        DF = [];
        renderDraftBar();
        S = seed();
        save();
        UI.sel.clear();
        UI.placing = null;
        renderBanner();
        closePanel(true);
        renderAll();
        toast('Demo data reset');
        break;
      case 'pclose':
        closePanel();
        break;
      case 'popclose':
        closePop();
        break;
      case 'undo':
        undo();
        break;
      case 'tclose':
        if (toastEl) {
          toastEl.remove();
          toastEl = null;
        }
        break;
      case 'cell-add': {
        const r = a.getBoundingClientRect();
        openQuickEmp(a.dataset.bed, +a.dataset.d, null, r.left, r.bottom);
        break;
      }
      case 'cell-new':
        openAdd({ bed: a.dataset.bed, s: +a.dataset.d, e: +a.dataset.d + 14, mode: 'new' });
        break;
      case 'cell-emp': {
        const r = a.getBoundingClientRect();
        const em = a.dataset.emp;
        openQuickEmp(a.dataset.bed, +a.dataset.d, null, r.left, r.bottom);
        UI.qp.emp = em;
        rqp();
        break;
      }
      case 'place':
        UI.placing = a.dataset.emp;
        UI.q = '';
        UI.team = null;
        UI.fopen = false;
        closePanel();
        renderToolbar();
        renderBanner();
        break;
      case 'gsopen':
        openGS();
        break;
      case 'fteamx':
        UI.team = null;
        UI.fi = -1;
        render();
        renderToolbar();
        {
          const n = $('qin');
          if (n)
            n.focus();
        }
        break;
      case 'fpick':
        findPick(a.dataset.k);
        break;
      case 'demo':
        UI.menu = null;
        setDemo(UI.demo === v ? null : v);
        break;
      case 'esreq':
        openReq('', null);
        break;
      case 'esaddp':
        if (!CalendarBridge.post('navigate', { to: '/user/properties/new' }))
          toast('Opens Add property in Assets. Not wired in this prototype.', false);
        break;
      case 'esaddemp':
        closePop();
        startFlow('emp');
        break;
      case 'cancelplace':
        UI.placing = null;
        renderBanner();
        break;
      case 'newemp':
        openAdd({ mode: 'new' });
        break;
      // add panel
      case 'amode':
        readAdd();
        UI.panel.mode = v;
        renderPanel(v === 'new' ? '#an' : '#aq');
        break;
      case 'arot':
        readAdd();
        UI.panel.rot = v;
        renderPanel();
        break;
      case 'pickemp':
        readAdd();
        UI.panel.emp = a.dataset.emp;
        renderPanel();
        break;
      case 'clremp':
        readAdd();
        UI.panel.emp = null;
        renderPanel('#aq');
        break;
      case 'aview':
        readAdd();
        UI.panel.view = v;
        UI.panel.team = null;
        renderPanel('#aq');
        break;
      case 'pickteam':
        readAdd();
        UI.panel.team = a.dataset.team;
        UI.panel.q = '';
        renderPanel('#aq');
        break;
      case 'teamback':
        readAdd();
        UI.panel.team = null;
        UI.panel.q = '';
        renderPanel('#aq');
        break;
      case 'bedm':
        readAdd();
        UI.panel.bedOpen = !UI.panel.bedOpen;
        $('bedfld').innerHTML = bedField();
        break;
      case 'pickbed':
        UI.panel.bed = a.dataset.bed;
        UI.panel.bedOpen = false;
        $('bedfld').innerHTML = bedField();
        $('psub').textContent = BEDS[UI.panel.bed].full;
        $('awarn').innerHTML = addWarnings();
        updAddBtn();
        break;
      case 'addsave':
        saveAdd();
        break;
      // cleaning
      case 'crep':
        UI.pop.rep = v === '1';
        UI.pop.by = $('cby').value;
        renderCleanAdd();
        break;
      case 'cev':
        UI.pop.every = v === 'm' ? 'm' : +v;
        UI.pop.by = $('cby').value;
        renderCleanAdd();
        break;
      case 'cadd': {
        const p = UI.pop;
        snap();
        S.cleans.push({ id: nid('c'), target: p.g, s: p.d, every: p.rep ? p.every : 0, by: $('cby').value, skip: [] });
        save();
        closePop();
        render();
        toast(p.rep ? 'Cleaning added, ' + ruleText(S.cleans[S.cleans.length - 1]).toLowerCase() : 'Cleaning added on ' + fmt(p.d));
        break;
      }
      case 'cskip': {
        const c = S.cleans.find(c => c.id === a.dataset.c);
        snap();
        c.skip = (c.skip || []).concat(+a.dataset.d);
        save();
        closePop();
        render();
        toast('Skipped cleaning on ' + fmt(+a.dataset.d));
        break;
      }
      case 'cend': {
        const c = S.cleans.find(c => c.id === a.dataset.c);
        snap();
        if (+a.dataset.d <= c.s)
          S.cleans = S.cleans.filter(x => x !== c);
        else
          c.until = +a.dataset.d - 1;
        save();
        closePop();
        render();
        toast('Cleaning stops from ' + fmt(+a.dataset.d));
        break;
      }
      case 'crm':
        snap();
        S.cleans = S.cleans.filter(x => x.id !== a.dataset.c);
        save();
        closePop();
        render();
        toast('Cleaning removed');
        break;
      // stay panel
      case 'sdates': {
        const ns = P($('ds').value), de = $('de').value.trim(), ne = de ? P(de) : null;
        if (ns == null || (de && ne == null))
          return stayErr('Type dates as D.MM.YYYY.');
        if (ne != null && ne <= ns)
          return stayErr('Check-out must be after check-in.');
        snap();
        s.s = ns;
        s.e = ne;
        save();
        renderAll();
        warnToast('Dates saved for ' + EMP(s.emp).name, [s.id]);
        break;
      }
      case 'sext':
        snap();
        s.e += +v;
        save();
        renderAll();
        warnToast(`Extended ${EMP(s.emp).name} to ${fmt(s.e)}`, [s.id]);
        break;
      case 'rmore': {
        const ser = S.stays.filter(x => x.series === s.series).sort((a, b) => a.s - b.s);
        const last = ser[ser.length - 1];
        const rp = rpParse(rpOf(s)) || [14, 14];
        const per = rp[0] + rp[1];
        snap();
        const ids = [];
        for (let k = 1; k <= 2; k++) {
          const x = { id: nid('s'), emp: s.emp, bed: last.bed, s: last.s + per * k, e: last.s + per * k + rp[0], series: s.series, rp: rpOf(s) };
          S.stays.push(x);
          ids.push(x.id);
        }
        save();
        renderAll();
        warnToast(`Rotation extended to ${fmt(last.s + per * 2 + rp[0])}`, ids);
        break;
      }
      case 'rstop': {
        snap();
        const n0 = S.stays.length;
        S.stays = S.stays.filter(x => !(x.series === s.series && x.s > s.s));
        save();
        renderAll();
        toast(`Rotation ends after this stay. ${n0 - S.stays.length} later ${n0 - S.stays.length === 1 ? 'stay' : 'stays'} removed`);
        break;
      }
      case 'sact':
        UI.panel.act = UI.panel.act === v ? '' : v;
        renderPanel();
        break;
      case 'endscope':
        UI.panel.endScope = v;
        renderPanel();
        break;
      case 'copy': {
        e.stopPropagation();
        try {
          navigator.clipboard.writeText(v);
        }
        catch (_) {
        }
        toast('Copied ' + v, false);
        break;
      }
      case 'empopen':
        if (!CalendarBridge.post('open-employee', { name: EMP(s.emp).name }))
          toast('Opens the employee in Projera. Not wired in this prototype.', false);
        break;
      case 'projopen':
        if (!CalendarBridge.post('navigate', { to: '/user/overview' }))
          toast('Opens the project in Projera. Not wired in this prototype.', false);
        break;
      case 'sendgo': {
        const ser = s.series ? S.stays.filter(x => x.series === s.series) : [];
        const later = v === 'rot' ? ser.filter(x => x.s > s.s).map(x => x.id) : [];
        const nm = EMP(s.emp).name;
        if (s.s > TODAY) {
          snap();
          const rm = new Set([s.id, ...later]);
          S.stays = S.stays.filter(x => !rm.has(x.id));
          save();
          closePanel(true);
          renderAll();
          toast(v === 'rot' ? `Removed the rotation for ${nm}, ${rm.size} stays` : `Removed the stay for ${nm}`);
          break;
        }
        const ne = P($('send').value);
        if (ne == null)
          return stayErr('Type the check-out date as D.MM.YYYY.');
        if (ne <= s.s)
          return stayErr('Check-out must be after check-in, ' + fmt(s.s) + '.');
        if (s.e != null && ne > s.e)
          return stayErr('That is later than the current check-out, ' + fmt(s.e) + '.');
        snap();
        s.e = ne;
        if (later.length) {
          const rm = new Set(later);
          S.stays = S.stays.filter(x => !rm.has(x.id));
        }
        save();
        UI.panel.act = '';
        renderAll();
        toast(v === 'rot' ? `Rotation for ${nm} ends ${fmt(ne)}` : `${nm} checks out ${fmt(ne)}`);
        break;
      }
      case 'sopen':
        openStay(v);
        jump(v);
        break;
      case 'sjump':
        jump(s.id);
        break;
      case 'smove': {
        const nb = $('mbed').value;
        if (nb === s.bed)
          return;
        snap();
        s.bed = nb;
        save();
        renderAll();
        warnToast(`Moved ${EMP(s.emp).name} to ${BEDS[nb].full}`, [s.id]);
        jump(s.id);
        break;
      }
      case 'sendb': {
        const ne = P($('send').value);
        if (ne == null)
          return stayErr('Type the check-out date as D.MM.YYYY.');
        if (ne <= s.s)
          return stayErr('Check-out must be after check-in, ' + fmt(s.s) + '.');
        if (s.e != null && ne >= s.e)
          return stayErr('That is not earlier than the current check-out, ' + fmt(s.e) + '. Use Extend instead.');
        snap();
        s.e = ne;
        save();
        renderAll();
        toast(`${EMP(s.emp).name} checks out ${fmt(ne)}`);
        break;
      }
      case 'srm': {
        snap();
        const nm = EMP(s.emp).name;
        S.stays = S.stays.filter(x => x.id !== s.id);
        UI.sel.delete(s.id);
        save();
        closePanel(true);
        renderAll();
        toast('Removed stay for ' + nm);
        break;
      }
      // bulk
      case 'bext': {
        snap();
        let n = 0;
        for (const id of UI.sel) {
          const x = STAY(id);
          if (x && x.e != null) {
            x.e += +v;
            n++;
          }
        }
        save();
        renderAll();
        warnToast(`Extended ${n} ${n === 1 ? 'stay' : 'stays'} by ${v} days`, [...UI.sel]);
        break;
      }
      case 'bendb': {
        const ne = P($('bend').value);
        if (ne == null) {
          toast('Type the check-out date as D.MM.YYYY.', false);
          return;
        }
        snap();
        let n = 0, sk = 0;
        for (const id of UI.sel) {
          const x = STAY(id);
          if (!x)
            continue;
          if (ne > x.s) {
            x.e = ne;
            n++;
          }
          else
            sk++;
        }
        save();
        renderAll();
        warnToast(`${n} ${n === 1 ? 'stay checks' : 'stays check'} out ${fmt(ne)}${sk ? `, ${sk} skipped because they start later` : ''}`, [...UI.sel]);
        break;
      }
      case 'bclr':
        UI.sel.clear();
        render();
        renderBulk();
        break;
      case 'drm':
        dSnap();
        UI.drafts = UI.drafts.filter(x => x.id !== v);
        if (!UI.drafts.length)
          UI.dwin = null;
        render();
        renderDraftBar();
        break;
      case 'dclr':
        dSnap();
        UI.drafts = [];
        UI.dwin = null;
        render();
        renderDraftBar();
        break;
      case 'dundo2':
        dUndo();
        break;
      case 'dredo':
        dRedo();
        break;
      case 'dend':
        dEnd();
        break;
      case 'dundo':
        if (LASTD) {
          UI.drafts = LASTD.d;
          UI.dwin = LASTD.w;
          LASTD = null;
          render();
          renderDraftBar();
        }
        if (toastEl) {
          toastEl.remove();
          toastEl = null;
        }
        break;
      case 'ddone':
        openAssign();
        break;
      case 'arep': {
        dSnap();
        dg(a.dataset.k).rep = v === '1';
        render();
        renderAssign();
        break;
      }
      case 'aoff': {
        const k = a.dataset.k;
        const on = +k.split('|')[2] - +k.split('|')[1];
        const g = dg(k);
        dSnap();
        g.off = Math.max(1, Math.min(60, (g.off || on) + (+v)));
        render();
        renderAssign();
        break;
      }
      case 'apick':
        aPick(v, a.dataset.emp);
        break;
      case 'aclr': {
        const x = UI.drafts.find(z => z.id === v);
        if (x) {
          dSnap();
          x.emp = null;
          render();
          renderAssign(`input[data-ain="${v}"]`);
        }
        break;
      }
      case 'ajump':
        aJump(v);
        break;
      case 'aback':
        closePM();
        closeSTP();
        closePanel();
        break;
      case 'stset': {
        const T = stT(a);
        if (!T)
          break;
        dSnap();
        const len = (T.xs[0] || T.all[0]);
        const L = len.e - len.s;
        stPut(T, v === 'rot' ? (T.pat || { off: L, name: '', until: null, endOn: false }) : null);
        stDone();
        break;
      }
      case 'stn': {
        const T = stT(a);
        if (!T || !T.pat)
          break;
        const f = a.dataset.f, d = +a.dataset.d;
        dSnap();
        if (f === 'off') {
          stPut(T, { ...T.pat, off: Math.max(1, Math.min(90, T.pat.off + d)) });
        }
        else {
          const x0 = T.xs[0] || T.all[0];
          const L = Math.max(1, Math.min(90, x0.e - x0.s + d));
          if (T.t === 'row' && T.x.pat === undefined)
            T.x.pat = { ...T.pat };
          stLen(T, L);
        }
        stDone();
        break;
      }
      case 'stuse': {
        const T = stT(a);
        if (!T)
          break;
        dSnap();
        const on = +a.dataset.on;
        const x0 = T.xs[0] || T.all[0];
        if (on !== x0.e - x0.s && !stLen(T, on))
          break;
        stPut(T, { off: +a.dataset.off, name: a.dataset.name || '', until: T.pat ? T.pat.until : null, endOn: T.pat ? !!T.pat.endOn : false });
        stDone();
        break;
      }
      case 'stend': {
        const T = stT(a);
        if (!T || !T.pat)
          break;
        dSnap();
        stPut(T, { ...T.pat, endOn: !T.pat.endOn });
        stDone();
        if (!T.pat.endOn) {
          const i = layer.querySelector(`.stf[${T.t === 'sec' ? `data-k="${T.k}"` : `data-v="${T.x.id}"`}] input[data-stuntil]`);
          if (i)
            setTimeout(() => i.click(), 0);
        }
        break;
      }
      case 'stpop':
        if (STP && ((STP.t === 'sec' && STP.k === a.dataset.k) || (STP.t === 'row' && STP.id === a.dataset.v)))
          closeSTP();
        else
          openSTP(a);
        break;
      case 'stclose':
        closeSTP();
        break;
      case 'ownreset': {
        const x = UI.drafts.find(z => z.id === v);
        if (x) {
          dSnap();
          x.pat = undefined;
          closeSTP();
          stDone();
        }
        break;
      }
      case 'aselsave': {
        const n = UI.asel.size;
        const ch = UI.bsnap && UI.bsnap !== dState();
        UI.bsnap = null;
        UI.asel.clear();
        closePM();
        renderAssign();
        if (ch)
          toast(`Saved for ${n} ${n === 1 ? 'person' : 'people'}`, true);
        break;
      }
      case 'fxopen':
        if (FX && FX.id === v)
          fxClose();
        else
          fxOpen(a);
        break;
      case 'fxset': {
        const x = UI.drafts.find(z => z.id === v);
        if (x) {
          dSnap();
          x.fix = a.dataset.b;
          fxClose();
          render();
          renderAssign();
        }
        break;
      }
      case 'fxbed': {
        const x = UI.drafts.find(z => z.id === v);
        if (x) {
          dSnap();
          x.bed = a.dataset.b;
          x.fix = null;
          fxClose();
          render();
          renderAssign();
          aJump(x.id);
        }
        break;
      }
      case 'fxundo': {
        const x = UI.drafts.find(z => z.id === v);
        if (x) {
          dSnap();
          x.fix = null;
          render();
          renderAssign();
        }
        break;
      }
      case 'pmenu':
        if (a.closest('.abulk') && !UI.bsnap)
          UI.bsnap = dState();
        if (PM && PM.id === a.dataset.v) {
          closePM();
        }
        else
          openPM(a);
        break;
      case 'papply':
        pmApply(+a.dataset.i);
        break;
      case 'pnew': {
        const T = pmT();
        if (!T)
          break;
        PM.view = 'new';
        PM.nf = { on: T.len, off: T.len, name: '', endOn: false, until: null };
        pmRender();
        const f = $('pn-on');
        if (f) {
          f.focus();
          f.select();
        }
        break;
      }
      case 'pmtype': {
        const T = pmT();
        if (!T)
          break;
        if (v === 'single') {
          pmUse(T, { single: true });
        }
        else if (!T.cur) {
          pmUse(T, { on: T.len, off: T.len, name: '', until: null });
        }
        PM.endOn = false;
        render();
        renderAssign();
        pmRender();
        break;
      }
      case 'pchip': {
        const T = pmT();
        if (!T)
          break;
        if (a.dataset.single) {
          pmUse(T, { single: true });
          PM.endOn = false;
          render();
          renderAssign();
          pmRender();
          break;
        }
        pmUse(T, { on: +a.dataset.on, off: +a.dataset.off, name: a.dataset.name || '', until: a.dataset.until === '' ? null : +a.dataset.until });
        PM.endOn = false;
        render();
        renderAssign();
        pmRender();
        break;
      }
      case 'pnewback':
        if (PM) {
          PM.view = 'list';
          pmRender();
        }
        break;
      case 'pmend': {
        if (!PM)
          break;
        if (a.dataset.p === 'pn') {
          pmSync();
          PM.nf.endOn = !PM.nf.endOn;
          if (!PM.nf.endOn)
            PM.nf.until = null;
          pmRender();
          if (PM.nf.endOn) {
            const i = $('pn-until');
            if (i)
              setTimeout(() => i.click(), 0);
          }
        }
        else {
          const T = pmT();
          if (!T || !T.cur)
            break;
          const on = T.cur.until != null || PM.endOn;
          if (on) {
            PM.endOn = false;
            if (T.cur.until != null)
              pmSet(p => p.until = null);
            else
              pmRender();
          }
          else {
            PM.endOn = true;
            pmRender();
            const i = $('pe-until');
            if (i)
              setTimeout(() => i.click(), 0);
          }
        }
        break;
      }
      case 'pnewok': {
        const T = pmT();
        if (!T)
          break;
        pmSync();
        const f = PM.nf;
        pmUse(T, { on: f.on, off: f.off, name: f.name, until: f.endOn ? f.until : null });
        PM.view = 'list';
        PM.endOn = false;
        render();
        renderAssign();
        pmRender();
        break;
      }
      case 'aselrm': {
        const n = UI.asel.size;
        if (!n)
          break;
        UI.bsnap = null;
        dSnap();
        UI.drafts = UI.drafts.filter(x => !UI.asel.has(x.id));
        UI.asel.clear();
        closePM();
        render();
        renderDraftBar();
        toast(`Removed ${n} marked ${n === 1 ? 'stay' : 'stays'}`, false);
        break;
      }
      case 'asel': {
        UI.asel.has(v) ? UI.asel.delete(v) : UI.asel.add(v);
        renderAssign();
        break;
      }
      case 'aselall': {
        const ids = UI.drafts.filter(x => aGid(x) === v).map(x => x.id);
        const all = ids.every(i => UI.asel.has(i));
        for (const i of ids)
          all ? UI.asel.delete(i) : UI.asel.add(i);
        renderAssign();
        break;
      }
      case 'aselclr':
        if (UI.bsnap && UI.bsnap !== dState()) {
          dSnap();
          dRestore(UI.bsnap);
          render();
          toast('Changes discarded', false);
        }
        UI.bsnap = null;
        UI.asel.clear();
        closePM();
        renderAssign();
        break;
      case 'atog': {
        UI.aopen.has(v) ? UI.aopen.delete(v) : UI.aopen.add(v);
        aHideList();
        renderAssign();
        break;
      }
      case 'asave':
        placeClick();
        break;
      case 'cdclose':
        CD = null;
        renderCD();
        break;
      case 'cdpeek': {
        CD.peek = +v;
        renderCD();
        const o = CD.list[CD.peek];
        clashJump(o.x, o.c);
        break;
      }
      case 'cdpeekn': {
        CD.peek = Math.max(0, Math.min(CD.list.length - 1, CD.peek + (+v)));
        renderCD();
        const o = CD.list[CD.peek];
        clashJump(o.x, o.c);
        break;
      }
      case 'cdback':
        CD.peek = null;
        renderCD();
        break;
      case 'clashgo': {
        const x = UI.drafts.find(z => z.id === v);
        if (x) {
          const c = aClashes(x)[0];
          if (c)
            clashJump(x, c);
        }
        break;
      }
      case 'cdok': {
        for (const o of CD.list)
          o.x.fix = o.ch;
        const ids = CD.ids;
        CD = null;
        renderCD();
        saveAssign(null, ids);
        break;
      }
      case 'asundo': {
        undo();
        if (LASTSAVE) {
          dRestore(LASTSAVE);
          LASTSAVE = null;
          render();
          openAssign();
        }
        break;
      }
    }
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'qe' && UI.qp) {
      UI.qp.q = t.value;
      const l = $('qel');
      if (l)
        l.innerHTML = qeList();
      return;
    }
    if (UI.panel && UI.panel.kind === 'bstay' && t.closest('.panel')) {
      readB();
      bRefresh(t.id === 'bq');
      return;
    }
    if (t.id === 'qin') {
      UI.q = t.value.trim();
      UI.qi = -1;
      UI.fi = -1;
      UI.fopen = true;
      render();
      const pos = t.selectionStart;
      renderToolbar();
      const n = $('qin');
      n.focus();
      try {
        n.setSelectionRange(pos, pos);
      }
      catch (_) {
      }
      return;
    }
    if (UI.panel && UI.panel.kind === 'add' && t.closest('.panel')) {
      readAdd();
      if (t.id === 'aq') {
        $('alist').innerHTML = listHtml();
        return;
      }
      const sub = $('psub');
      if (sub)
        sub.textContent = BEDS[UI.panel.bed].full;
      if (t.id === 'as' && $('bedfld'))
        $('bedfld').innerHTML = bedField();
      $('awarn').innerHTML = addWarnings();
      updAddBtn();
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'snote' && UI.panel && UI.panel.kind === 'stay') {
      const st = STAY(UI.panel.id);
      if (st) {
        snap();
        st.note = e.target.value.trim();
        save();
        render();
        toast('Note saved', true);
      }
      return;
    }
    if (UI.pop && UI.pop.k === 'qemp' && e.target.closest('.pop')) {
      const t = e.target, p = UI.qp;
      if (t.id === 'qbed')
        p.bed = t.value;
      else if (t.id === 'qs') {
        const v = P(t.value);
        if (v != null) {
          const len = p.e != null ? p.e - p.s : 14;
          p.s = v;
          if (p.type === 'single' && (p.e == null || p.e <= v))
            p.e = v + len;
        }
      }
      else if (t.id === 'qend')
        p.e = P(t.value);
      else if (t.id === 'qrp')
        p.rp = t.value;
      else if (t.id === 'quntil')
        p.until = t.value;
      else if (t.id === 'qon')
        p.on = +t.value;
      else if (t.id === 'qoff')
        p.off = +t.value;
      else
        return;
      rqp();
      return;
    }
    if (UI.pop && UI.pop.k === 'qclean' && e.target.id === 'qcu') {
      UI.qc.until = e.target.value;
      UI.qc.by = $('qcby').value;
      rqp();
      return;
    }
    if (UI.pop && UI.pop.k === 'qclean' && e.target.id === 'qcby') {
      UI.qc.by = e.target.value;
      return;
    }
    if (UI.panel && UI.panel.kind === 'bstay' && e.target.id === 'bg') {
      readB();
      bRefresh(false);
      return;
    }
    if (e.target.id === 'abed') {
      readAdd();
      $('psub').textContent = BEDS[UI.panel.bed].full;
      $('awarn').innerHTML = addWarnings();
      updAddBtn();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (DPS) {
        closeDP();
        return;
      }
      if (CD && CD.peek != null) {
        CD.peek = null;
        renderCD();
        return;
      }
      if (CD) {
        CD = null;
        renderCD();
        return;
      }
      if (FX) {
        fxClose();
        return;
      }
      if (PM) {
        closePM();
        return;
      }
      if (STP) {
        closeSTP();
        return;
      }
      if ($('pop')) {
        closePop();
        return;
      }
      if (AF)
        return;
      if (UI.panel) {
        closePanel();
        return;
      }
      if (UI.placing) {
        UI.placing = null;
        renderBanner();
        return;
      }
      if (UI.menu) {
        UI.menu = null;
        renderToolbar();
        return;
      }
      if (UI.sel.size) {
        UI.sel.clear();
        render();
        renderBulk();
        return;
      }
      if (UI.fs)
        setFs(false);
    }
    if (AF)
      return;
    if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest('input,textarea,select,button') && e.key === ' ') {
      e.preventDefault();
      if (!SPACE) {
        SPACE = true;
        cin.classList.add('pan');
      }
      return;
    }
    if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest('input,textarea,select') && !UI.panel && !$('pop')) {
      if (e.key === 'e' || e.key === 'E') {
        UI.m2 = 'edit';
        UI.intent = 'emp';
        renderToolbar();
        return;
      }
      if (e.key === 'c' || e.key === 'C') {
        UI.m2 = 'edit';
        UI.intent = 'clean';
        renderToolbar();
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        UI.m2 = 'pan';
        renderToolbar();
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        const n = $('qin');
        if (n)
          n.focus();
        return;
      }
      if (/^[1-4]$/.test(e.key)) {
        e.preventDefault();
        setDw(ZOOMS[+e.key - 1][1]);
        return;
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        document.querySelector('[data-act="zstep"][data-v="1"]').click();
        return;
      }
      if (e.key === '-') {
        e.preventDefault();
        document.querySelector('[data-act="zstep"][data-v="-1"]').click();
        return;
      }
    }
    if ((e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest('input,textarea,select') && !UI.panel && !$('pop')) {
      e.preventDefault();
      setFs(!UI.fs);
    }
    if (e.key === 'Enter' && e.target.id === 'qin') {
      e.preventDefault();
      const m = matchSet();
      if (m && m.length) {
        const l = m.sort((x, y) => BEDORDER.indexOf(x.bed) - BEDORDER.indexOf(y.bed) || x.s - y.s);
        UI.qi = (UI.qi + 1) % l.length;
        jump(l[UI.qi].id);
      }
    }
    if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y') && !e.target.closest('input,textarea,select')) {
      e.preventDefault();
      if (dOn()) {
        if (e.shiftKey || e.key.toLowerCase() === 'y')
          dRedo();
        else
          dUndo();
      }
      else if (e.key.toLowerCase() === 'z')
        undo();
    }
  });
  window.addEventListener('resize', () => {
    render();
    updRange();
  });
  {
    const h2 = $('lwh2');
    h2.addEventListener('pointerdown', e => {
      if (e.button !== 0)
        return;
      closePop();
      if (UI.lwc) {
        UI.lwc = false;
        cin.classList.remove('lwc');
      }
      drag = { t: 'lw', x0: e.clientX, w0: labW(), el: h2 };
      h2.classList.add('on');
      h2.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    h2.addEventListener('dblclick', () => {
      document.documentElement.style.removeProperty('--lw');
      UI.lwc = false;
      UI.lwW = 0;
      render();
      updRange();
      saveView();
    });
    h2.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        setLw(labW() + (e.key === 'ArrowLeft' ? -16 : 16));
        render();
        storeLw();
      }
    });
  }
  document.addEventListener('keyup', e => {
    if (e.key === ' ' && SPACE) {
      SPACE = false;
      cin.classList.toggle('pan', UI.m2 === 'pan');
    }
  });
  /* ---------- rotation helpers ---------- */
  const RPS = ['7/7', '14/14', '21/21', '28/28', '14/7'];
  function rpParse(t) {
    const m = /(\d+)\s*\/\s*(\d+)/.exec(t || '');
    return m ? [+m[1], +m[2]] : null;
  }
  function rotSegs(s, on, off, until) {
    const segs = [];
    const end = until == null ? N : until;
    for (let a = s; a < end && segs.length < 80; a += on + off) {
      if (a + on > end && segs.length)
        break;
      segs.push([a, a + on]);
    }
    return segs;
  }
  const rpOf = x => x.rp || '14/14';
  function bedLbl(b) {
    const B = BEDS[b];
    return B.type === 'camp' ? 'Room ' + B.label : B.label;
  }
  function placeOf(b) {
    const B = BEDS[b];
    return B.rig ? B.rig.name + ', ' + B.prop.name : B.prop.name;
  }
  function gName(g) {
    const G = GROUPS[g];
    return G.rig || G.hroom ? G.name + ', ' + G.prop.name : G.name;
  }
  /* ---------- cleaning model ---------- */
  function rowBed(b) {
    const h = BEDS[b] && BEDS[b].hroom;
    return h ? GB[h.id][0] : b;
  }
  function bedFree(b, a, e, ex) {
    const E = e == null ? 1e9 : e;
    return !S.stays.some(x => x.id !== ex && x.bed === b && x.s < E && (x.e == null ? 1e9 : x.e) > a);
  }
  function fitBed(b, a, e, ex) {
    const h = BEDS[b] && BEDS[b].hroom;
    if (!h)
      return b;
    const u = GB[h.id];
    const c = [b, ...u.filter(x => x !== b)];
    return c.find(x => bedFree(x, a, e, ex)) || b;
  }
  function cBeds(c) {
    if (c.rooms)
      return c.rooms.filter(b => BEDS[b]);
    if (BEDS[c.target])
      return [c.target];
    return GB[c.target] || [];
  }
  let CLB = {}, CLG = {}, CLBC = {};
  function deriveClean(by) {
    CLB = {};
    CLG = {};
    CLBC = {};
    for (const c of S.cleans) {
      const base = c.every === 'co' ? null : cleanDays(c);
      const deep = c.kind === 'deep';
      const sk = c.skip || [];
      for (const b of cBeds(c)) {
        let ds;
        if (c.every === 'co') {
          ds = [];
          for (const x of (by[b] || []))
            if (x.e != null && x.e >= c.s && (c.until == null || x.e <= c.until) && x.e >= 0 && x.e < N && !sk.includes(x.e))
              ds.push(x.e);
        }
        else
          ds = base;
        {
          const ce0 = BEDS[b] && BEDS[b].prop.contractEnd;
          if (ce0 != null)
            ds = ds.filter(d => d <= ce0);
        }
        if (c.skipEmpty)
          ds = ds.filter(d => OCC[b][d] || (d > 0 && OCC[b][d - 1]));
        if (c.skipB && c.skipB[b])
          ds = ds.filter(d => !c.skipB[b].includes(d));
        const B = BEDS[b];
        const gs = [B.prop.id];
        if (B.rig)
          gs.push(B.rig.id);
        if (B.hroom)
          gs.push(B.hroom.id);
        const unit = B.hroom ? B.hroom.id : b;
        for (const d of ds) {
          const m = CLB[b] || (CLB[b] = {});
          m[d] = (m[d] === 'deep' || deep) ? 'deep' : 'r';
          const mc = CLBC[b] || (CLBC[b] = {});
          (mc[d] = mc[d] || new Set()).add(c.id);
          for (const g of gs) {
            const gm = CLG[g] || (CLG[g] = {});
            const o = gm[d] || (gm[d] = { beds: new Set(), units: new Set(), deep: false, cl: new Set() });
            o.beds.add(b);
            o.units.add(unit);
            if (deep)
              o.deep = true;
            o.cl.add(c.id);
          }
        }
      }
    }
  }
  function unitLbl(u) {
    return GROUPS[u] && GROUPS[u].hroom ? GROUPS[u].name : bedLbl(u);
  }
  function openCleanDay(g, d, x, y) {
    const o = CLG[g] && CLG[g][d];
    if (!o)
      return;
    const items = [...o.cl].map(id => S.cleans.find(c => c.id === id)).filter(Boolean);
    const blocks = items.map(c => {
      const us = [...new Set(cBeds(c).filter(b => o.beds.has(b) && CLBC[b] && CLBC[b][d] && CLBC[b][d].has(c.id)).map(b => BEDS[b].hroom ? BEDS[b].hroom.id : b))];
      return `<div class="cli"><div class="row" style="gap:8px;flex-wrap:nowrap"><span class="gch${c.kind === 'deep' ? ' deep' : ''}" style="position:static;width:28px;height:16px;flex-shrink:0">${ic('clean', 's12')}</span><b style="font-weight:600">${c.kind === 'deep' ? 'Deep clean' : 'Routine clean'}</b><span class="muted small" style="margin-left:auto;white-space:nowrap">${us.length} ${us.length === 1 ? 'room' : 'rooms'}</span></div><div class="small muted">${esc(ruleText(c))} · ${esc(c.by)}</div><div class="rchips">${us.map(u => `<button type="button" class="rc" data-act="cuopen" data-u="${u}" data-d="${d}">${esc(unitLbl(u).replace('Room ', ''))}</button>`).join('')}</div>${c.every ? `<div class="row" style="gap:4px"><button class="btn btn-s btn-sm" type="button" data-act="cskip" data-c="${c.id}" data-d="${d}">Skip all ${us.length} this day</button></div>` : ''}</div>`;
    }).join('<div class="msep"></div>');
    openPop(`<div class="pop-h"><b>Cleaning, ${o.units.size} ${o.units.size === 1 ? 'room' : 'rooms'}</b><span>${esc(gName(g))} · ${fmtL(d)}</span></div><div class="pop-b" style="gap:12px;max-height:60vh;overflow:auto">${blocks}<div class="small muted">Click a room to change only that room.</div></div>`, x, y, 'qpop');
    UI.pop = { k: 'cday', g, d };
  }
  function openCleanRoom(u, d, x, y) {
    const beds = GROUPS[u] && GROUPS[u].hroom ? GB[u] : [u];
    const ids = new Set();
    for (const b of beds)
      if (CLBC[b] && CLBC[b][d])
        for (const c of CLBC[b][d])
          ids.add(c);
    const items = [...ids].map(id => S.cleans.find(c => c.id === id)).filter(Boolean);
    if (!items.length)
      return;
    const place = GROUPS[u] && GROUPS[u].hroom ? gName(u) : bedLbl(u) + ', ' + placeOf(u);
    openPop(`<div class="pop-h"><b>${items.length > 1 ? items.length + ' cleanings' : items[0].kind === 'deep' ? 'Deep clean' : 'Routine clean'}</b><span>${esc(place)} · ${fmtL(d)}</span></div><div class="pop-b" style="gap:14px">${items.map(c => {
      const n = new Set(cBeds(c).map(b => BEDS[b].hroom ? BEDS[b].hroom.id : b)).size;
      return `<div class="cli"><div class="row" style="gap:8px;flex-wrap:nowrap"><span class="gch${c.kind === 'deep' ? ' deep' : ''}" style="position:static;width:28px;height:16px;flex-shrink:0">${ic('clean', 's12')}</span><b style="font-weight:600">${c.kind === 'deep' ? 'Deep clean' : 'Routine clean'}</b></div><dl class="kv"><dt>${c.every ? 'Routine' : 'When'}</dt><dd>${esc(ruleText(c))}</dd><dt>Covers</dt><dd>${n} ${n === 1 ? 'room' : 'rooms'}</dd><dt>Done by</dt><dd>${esc(c.by)}</dd></dl>
 <div class="fld"><span class="fl">Move this room to</span><div class="row" style="flex-wrap:nowrap"><div class="in">${ic('cal')}<input id="cmv-${c.id}" data-dp data-min="${Math.max(0, TODAY)}" value="" placeholder="Pick a date"></div><button class="btn btn-s" type="button" data-act="cmove" data-c="${c.id}" data-u="${u}" data-d="${d}">Move</button></div></div>
 <div class="row" style="gap:4px">${c.every ? `<button class="btn btn-s btn-sm" type="button" data-act="cskipu" data-c="${c.id}" data-u="${u}" data-d="${d}">Skip this room this day</button><button class="btn btn-s btn-sm" type="button" data-act="cend" data-c="${c.id}" data-d="${d}">Stop routine from here</button>` : ''}<button class="btn btn-d btn-sm" type="button" data-act="${c.every ? 'crm' : 'cskipu'}" data-c="${c.id}" data-u="${u}" data-d="${d}">${c.every ? (n > 1 ? `Remove routine, all ${n} rooms` : 'Remove routine') : n > 1 ? 'Remove for this room' : 'Remove cleaning'}</button></div></div>`;
    }).join('<div class="msep"></div>')}</div>`, x, y, 'qpop');
    UI.pop = { k: 'croom' };
  }
  /* ---------- date picker ---------- */
  const DPSEL = 'input#as,input#ae,input#au,input#ds,input#de,input#send,input#bend,input[data-dp]';
  let DPS = null;
  function dpIdx(y, m, d) {
    return Math.round((Date.UTC(y, m, d) - START) / DAY);
  }
  function dpPair(inp) {
    const dr = inp.closest('.dr');
    if (!dr)
      return null;
    const ins = [...dr.querySelectorAll('input')];
    return ins.length === 2 ? { a: ins[0], b: ins[1], isEnd: inp === ins[1] } : null;
  }
  function openDP(inp) {
    if (DPS && DPS.inp === inp)
      return;
    closeDP();
    const v = P(inp.value);
    const pr = dpPair(inp);
    let bi = v;
    if (bi == null && pr && pr.isEnd) {
      const a = P(pr.a.value);
      if (a != null)
        bi = a;
    }
    if (bi == null && inp.dataset.min)
      bi = +inp.dataset.min;
    if (bi == null)
      bi = TODAY;
    const b = dt(bi);
    DPS = { inp, y: b.getUTCFullYear(), m: b.getUTCMonth(), view: 'days' };
    const el = document.createElement('div');
    el.className = 'dp';
    el.id = 'dp';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Choose a date');
    const host = inp.closest('.pm .pmform');
    if (host) {
      el.classList.add('inl');
      host.appendChild(el);
    }
    else
      document.body.appendChild(el);
    DPS.el = el;
    renderDP();
    placeDP();
    if (host)
      pmPlace();
  }
  function closeDP() {
    const inl = DPS && DPS.el && DPS.el.classList.contains('inl');
    if (DPS && DPS.el)
      DPS.el.remove();
    DPS = null;
    if (inl)
      pmPlace();
  }
  function placeDP() {
    if (DPS && DPS.el && DPS.el.classList.contains('inl'))
      return;
    const host = DPS.inp.closest('.dr,.in') || DPS.inp;
    const r = host.getBoundingClientRect();
    const el = DPS.el;
    const w = el.offsetWidth, h = el.offsetHeight;
    const pr = dpPair(DPS.inp);
    let l = r.left;
    if (pr && pr.isEnd)
      l = Math.max(r.left, r.right - w);
    if (l + w > innerWidth - 8)
      l = innerWidth - w - 8;
    let t = r.bottom + 6;
    if (t + h > innerHeight - 8)
      t = Math.max(8, r.top - h - 6);
    el.style.left = Math.max(8, l) + 'px';
    el.style.top = t + 'px';
  }
  function renderDP() {
    const { inp, y, m, view } = DPS;
    const pr = dpPair(inp);
    const sel = P(inp.value);
    let ra = null, rb = null, min = inp.dataset.min != null && inp.dataset.min !== '' ? +inp.dataset.min : null;
    if (pr) {
      ra = P(pr.a.value);
      rb = P(pr.b.value);
      if (pr.isEnd && ra != null)
        min = ra + 1;
    }
    const opt = inp.dataset.opt === '1' || /open end|optional|runs on|no end/i.test(inp.placeholder || '');
    let body = '';
    if (view === 'days') {
      const off = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
      const st = dpIdx(y, m, 1) - off;
      body = '<div class="dp-wd">' + ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(x => `<span>${x}</span>`).join('') + '</div><div class="dp-g">';
      for (let k = 0; k < 42; k++) {
        const i = st + k;
        const d = dt(i);
        const c = ['dp-d'];
        if (d.getUTCMonth() !== m)
          c.push('out');
        if (i === TODAY)
          c.push('td');
        if (i === sel)
          c.push('on');
        if (pr && ra != null && rb != null && i > ra && i < rb)
          c.push('in');
        if (pr && i === ra)
          c.push('ra');
        if (pr && i === rb)
          c.push('rb');
        const dis = min != null && i < min;
        if (dis)
          c.push('dis');
        body += `<button type="button" class="${c.join(' ')}" data-dpd="${i}"${dis ? ' disabled' : ''} aria-label="${fmtL(i)}">${d.getUTCDate()}</button>`;
      }
      body += '</div>';
    }
    else if (view === 'months')
      body = '<div class="dp-mg">' + MONTHS.map((n, i) => `<button type="button" class="dp-m${i === m ? ' on' : ''}" data-dpm="${i}">${n.slice(0, 3)}</button>`).join('') + '</div>';
    else {
      const y0 = y - 4;
      body = '<div class="dp-mg">' + Array.from({ length: 12 }, (_, k) => y0 + k).map(yy => `<button type="button" class="dp-m${yy === y ? ' on' : ''}" data-dpy="${yy}">${yy}</button>`).join('') + '</div>';
    }
    DPS.el.innerHTML = `<div class="dp-h"><button type="button" class="qx" data-dpn="-1" aria-label="Previous">${ic('left', 's14')}</button><span class="grow"></span><button type="button" class="dp-t" data-dpv="months" aria-label="Choose month">${MONTHS[m]}${ic('down', 's12')}</button><button type="button" class="dp-t" data-dpv="years" aria-label="Choose year">${y}${ic('down', 's12')}</button><span class="grow"></span><button type="button" class="qx" data-dpn="1" aria-label="Next">${ic('right', 's14')}</button></div>${body}<div class="dp-f">${opt ? `<button type="button" class="btn btn-g btn-sm" data-dpc="1">${pr && pr.isEnd ? 'Open end' : 'No date'}</button>` : '<span></span>'}<button type="button" class="btn btn-g btn-sm" data-dpd="${TODAY}"${min != null && TODAY < min ? ' disabled' : ''}>Today</button></div>`;
  }
  function dpSet(inp, val) {
    inp.value = val;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  }
  document.addEventListener('click', e => {
    if (DPS && DPS.el.contains(e.target)) {
      e.stopPropagation();
      const b = e.target.closest('button');
      if (!b || b.disabled)
        return;
      const inp = DPS.inp;
      if (b.dataset.dpn) {
        const n = +b.dataset.dpn;
        if (DPS.view === 'years')
          DPS.y += 12 * n;
        else if (DPS.view === 'months')
          DPS.y += n;
        else {
          DPS.m += n;
          if (DPS.m < 0) {
            DPS.m = 11;
            DPS.y--;
          }
          if (DPS.m > 11) {
            DPS.m = 0;
            DPS.y++;
          }
        }
        renderDP();
        return;
      }
      if (b.dataset.dpv) {
        DPS.view = DPS.view === b.dataset.dpv ? 'days' : b.dataset.dpv;
        renderDP();
        return;
      }
      if (b.dataset.dpm) {
        DPS.m = +b.dataset.dpm;
        DPS.view = 'days';
        renderDP();
        return;
      }
      if (b.dataset.dpy) {
        DPS.y = +b.dataset.dpy;
        DPS.view = 'months';
        renderDP();
        return;
      }
      if (b.dataset.dpc) {
        closeDP();
        dpSet(inp, '');
        return;
      }
      if (b.dataset.dpd) {
        const i = +b.dataset.dpd;
        const pr = dpPair(inp);
        const endId = pr && !pr.isEnd ? pr.b.id : null;
        closeDP();
        dpSet(inp, fmt(i));
        if (endId) {
          setTimeout(() => {
            const nb = document.getElementById(endId);
            if (nb) {
              const ev = P(nb.value);
              if (ev == null || ev <= i)
                openDP(nb);
            }
          }, 0);
        }
        return;
      }
      return;
    }
    const inp = e.target.closest && e.target.closest(DPSEL);
    if (inp) {
      e.preventDefault();
      openDP(inp);
      return;
    }
    if (DPS && !e.target.closest('.dp'))
      closeDP();
  }, true);
  document.addEventListener('keydown', e => {
    const t = e.target;
    if (!(t.matches && t.matches(DPSEL)))
      return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault();
      openDP(t);
    }
    else if ((e.key === 'Backspace' || e.key === 'Delete') && (t.dataset.opt === '1' || /open end|optional|runs on|no end/i.test(t.placeholder || ''))) {
      e.preventDefault();
      dpSet(t, '');
    }
    else if (e.key !== 'Tab' && e.key !== 'Escape' && e.key.length === 1)
      e.preventDefault();
  }, true);
  new MutationObserver(() => {
    for (const i of document.querySelectorAll(DPSEL)) {
      if (!i.readOnly) {
        i.readOnly = true;
        i.classList.add('dpi');
        i.setAttribute('inputmode', 'none');
        i.setAttribute('autocomplete', 'off');
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('scroll', e => {
    if (DPS && !(e.target.closest && e.target.closest('.dp')))
      closeDP();
  }, true);
  window.addEventListener('resize', () => closeDP());
  /* ---------- quick add: employee ---------- */
  function rqp() {
    const el = $('pop');
    if (!el)
      return;
    if (UI.pop && UI.pop.k === 'qemp') {
      el.innerHTML = quickEmpHtml();
      drawQePv();
    }
    else if (UI.pop && UI.pop.k === 'qclean')
      el.innerHTML = qcHtml();
  }
  function openQuickEmp(bed, s, e, x, y) {
    closePop();
    bed = fitBed(bed, s, e != null && e > s ? e : s + 14);
    UI.qp = {
      bed, s, e: e != null && e > s ? e : s + 14, emp: null, newName: '', q: '', type: 'single', rp: '14/14', on: 14, off: 14, until: ''
    };
    openPop(quickEmpHtml(), x, y, 'qpop');
    UI.pop = { k: 'qemp' };
    drawQePv();
    const f = $('qe');
    if (f)
      f.focus({ preventScroll: true });
  }
  function qeSegs() {
    const p = UI.qp;
    if (p.s == null)
      return { err: 'Pick a start date.' };
    if (p.type === 'single') {
      if (p.e == null)
        return { err: 'Pick an end date.' };
      if (p.e <= p.s)
        return { err: 'The end date must be after the start date.' };
      return { segs: [[p.s, p.e]] };
    }
    const rp = p.rp === 'custom' ? [Math.max(1, +p.on || 0), Math.max(1, +p.off || 0)] : rpParse(p.rp);
    const u = P(p.until);
    if (u != null && u < p.s + rp[0])
      return { err: 'The last day must allow at least one full stay.' };
    return { segs: rotSegs(p.s, rp[0], rp[1], u), rp };
  }
  function qeList() {
    const p = UI.qp;
    const t = p.q.trim().toLowerCase();
    const u = new Set(unplaced().map(e => e.id));
    let list = S.emps.filter(e => !t || (e.name + ' ' + e.no + ' ' + e.team).toLowerCase().includes(t));
    list.sort((a, b) => (u.has(b.id) - u.has(a.id)) || a.name.localeCompare(b.name, 'nb'));
    list = list.slice(0, 5);
    let h = list.map(e => `<button class="mi" type="button" data-act="qepick" data-emp="${e.id}">${avatar(e)}<span class="mt"><span>${esc(e.name)}</span><span class="ms">${esc(e.team || e.no)}</span></span>${u.has(e.id) ? '<span class="tag" style="margin-left:auto">No bedroom</span>' : ''}</button>`).join('');
    if (t.length >= 2 && !S.emps.some(e => e.name.toLowerCase() === t))
      h += `<button class="mi" type="button" data-act="qenew">${ic('userp')}<span>Create “${esc(p.q.trim())}” as new employee</span></button>`;
    if (!S.emps.length && !t)
      return `<div class="qempty"><b>No employees yet</b><span>Type a name to create one, or add several at once.</span><button class="btn btn-s btn-sm" type="button" data-act="esaddemp">${ic('userp', 's14')}Add employees</button></div>`;
    return h || '<div class="mi muted small" style="cursor:default">No match</div>';
  }
  function quickEmpHtml() {
    const p = UI.qp;
    const B = BEDS[p.bed];
    const g = B.rig ? B.rig.id : B.prop.id;
    const e = p.emp && EMP(p.emp);
    const rooms = GB[g].map(b => `<option value="${b}"${b === p.bed ? ' selected' : ''}>${esc(bedLbl(b))}${OCC[b][p.s] && b !== p.bed ? ' (taken)' : ''}</option>`).join('');
    let who;
    if (e)
      who = `<div><span class="chp">${avatar(e)}${esc(e.name)}<span class="d">${esc(e.team || e.no)}</span><button type="button" data-act="qeclr" aria-label="Remove ${esc(e.name)}">${ic('x', 's14')}</button></span></div>`;
    else if (p.newName)
      who = `<div><span class="chp"><span class="av">${initials(p.newName)}</span>${esc(p.newName)}<span class="d">New employee</span><button type="button" data-act="qeclr" aria-label="Remove">${ic('x', 's14')}</button></span></div>`;
    else
      who = `<label class="in">${ic('search')}<input id="qe" placeholder="Find employee or type a new name" value="${esc(p.q)}" autocomplete="off"></label><div class="qel" id="qel">${qeList()}</div>`;
    const c = qeSegs();
    const ok = (p.emp || p.newName) && c.segs && c.segs.length;
    let warn = '';
    if (c.err)
      warn = `<div class="small" style="color:var(--dan)">${esc(c.err)}</div>`;
    else {
      const ov = overlapsFor(p.bed, c.segs);
      if (ov.length)
        warn = `<div class="note dan">${ic('warn')}<span>${esc(bedLbl(p.bed))} is taken by ${esc(EMP(ov[0].emp).name)} ${fmtS(ov[0].s)} to ${ov[0].e == null ? 'open end' : fmtS(ov[0].e)}${ov.length > 1 ? ` and ${ov.length - 1} more` : ''}.</span></div>`;
      else if (p.type === 'rot')
        warn = `<div class="small muted">${c.segs.length} ${c.segs.length === 1 ? 'stay' : 'stays'}, the first ${fmtS(c.segs[0][0])} to ${fmtS(c.segs[0][1])}${P(p.until) == null ? ', runs on' : ''}</div>`;
    }
    return `<div class="pop-h"><b>Add employee</b><span>${esc(placeOf(p.bed))}</span></div><div class="pop-b">
 <div class="fld"><span class="fl">Employee</span>${who}</div>
 <div class="fld"><label class="fl" for="qbed">${B.type === 'apartment' ? 'Bedroom' : 'Room'}</label><div class="in"><select id="qbed">${rooms}</select></div></div>
 <div class="seg qseg" role="radiogroup" aria-label="Stay type"><button type="button" role="radio" aria-checked="${p.type === 'single'}" class="${p.type === 'single' ? 'on' : ''}" data-act="qetype" data-v="single">Single stay</button><button type="button" role="radio" aria-checked="${p.type === 'rot'}" class="${p.type === 'rot' ? 'on' : ''}" data-act="qetype" data-v="rot">Rotation</button></div>
 ${p.type === 'single' ? `<div class="fld"><span class="fl">Start date / End date</span><div class="dr"><label>${ic('login')}<input id="qs" data-dp value="${fmt(p.s)}" aria-label="Start date"></label><label>${ic('logout')}<input id="qend" data-dp value="${p.e != null ? fmt(p.e) : ''}" placeholder="End date" aria-label="End date"></label></div></div>`
      : `<div class="fgrid"><div class="fld"><span class="fl">Start date</span><div class="in">${ic('login')}<input id="qs" data-dp value="${fmt(p.s)}" aria-label="Start date"></div></div><div class="fld"><label class="fl" for="qrp">Rotation</label><div class="in"><select id="qrp">${RPS.map(r => `<option${r === p.rp ? ' selected' : ''}>${r}</option>`).join('')}<option value="custom"${p.rp === 'custom' ? ' selected' : ''}>Custom</option></select></div></div></div>
 ${p.rp === 'custom' ? `<div class="fgrid"><div class="fld"><label class="fl" for="qon">Days on</label><div class="in"><input id="qon" type="number" min="1" max="60" value="${p.on}"></div></div><div class="fld"><label class="fl" for="qoff">Days off</label><div class="in"><input id="qoff" type="number" min="1" max="60" value="${p.off}"></div></div></div>` : ''}
 <div class="fld"><span class="fl">Last day <span class="opt">Optional</span></span><div class="in">${ic('cal')}<input id="quntil" data-dp data-opt="1" data-min="${p.s + 1}" value="${esc(p.until)}" placeholder="Runs on"></div></div>`}
 <div id="qwarn">${warn}</div>
</div><div class="pop-f"><button class="btn btn-s" type="button" data-act="popclose">Cancel</button><button class="btn btn-p" type="button" data-act="qesave"${ok ? '' : ' disabled'}>${p.type === 'rot' && c.segs ? `Add ${c.segs.length} stays` : 'Add stay'}</button></div>`;
  }
  function saveQuickEmp() {
    const p = UI.qp;
    const c = qeSegs();
    if (!c.segs || !(p.emp || p.newName))
      return;
    snap();
    let e = p.emp && EMP(p.emp);
    if (!e) {
      e = { id: nid('e'), name: p.newName, no: 'EMP-' + String(100 + S.emps.length).padStart(5, '0'), team: '', added: true };
      S.emps.push(e);
    }
    const sid = p.type === 'rot' ? nid('r') : null;
    const ids = [];
    const rp = c.rp ? c.rp[0] + '/' + c.rp[1] : null;
    for (const [a, b] of c.segs) {
      const x = { id: nid('s'), emp: e.id, bed: p.bed, s: a, e: b };
      if (sid) {
        x.series = sid;
        x.rp = rp;
      }
      S.stays.push(x);
      ids.push(x.id);
    }
    save();
    closePop();
    UI.flash = ids[0];
    render();
    renderToolbar();
    warnToast(sid ? `Added rotation ${rp} for ${e.name}, ${ids.length} stays` : `Added ${e.name} to ${bedLbl(p.bed)}`, ids);
  }
  /* ---------- quick add: cleaning ---------- */
  UI.cmk = [];
  function cleanStart(e) {
    const row = e.target.closest('.r');
    if (!row)
      return null;
    const tk = row.querySelector(':scope > .trk');
    if (!tk)
      return null;
    const tr = tk.getBoundingClientRect();
    if (e.clientX < tr.left)
      return null;
    const d = dayAt(tk, e.clientX);
    const y = e.clientY - cin.getBoundingClientRect().top;
    let r0 = ROWMETA.findIndex(m => m.el === row);
    if (r0 < 0) {
      r0 = ROWMETA.findIndex(m => m.top >= y);
      if (r0 < 0)
        return null;
    }
    const m = ROWMETA[r0];
    return {
      t: 'sel', clean: true, nodrag: false, bed: m.bed, a: d, b: d, x0: e.clientX, y0: e.clientY, r0, r1: r0, pv: [], trk: m.el.querySelector(':scope > .trk'), started: false, rs: null, onChip: !!e.target.closest('.cch,.gch,.cm'), onRow: ROWMETA[r0].el === row
    };
  }
  function cmkRows(d) {
    const i0 = Math.min(d.r0, d.r1), i1 = Math.max(d.r0, d.r1);
    const out = [];
    for (let i = i0; i <= i1; i++) {
      const m = ROWMETA[i];
      if (m)
        out.push(m.bed);
    }
    return out;
  }
  function cmkEl(bed, day, pv) {
    const t = cin.querySelector(`.r[data-bed="${bed}"] > .trk`);
    if (!t)
      return null;
    const el = document.createElement('div');
    el.className = 'cmk' + (pv ? ' pv' : '');
    el.style.left = (day * UI.dw + 3) + 'px';
    el.style.width = (UI.dw - 6) + 'px';
    el.innerHTML = UI.dw >= 24 ? `<span>${ic('clean', 's12')}</span>` : '';
    t.appendChild(el);
    return el;
  }
  function drawCmkPv(d) {
    clearPv(d);
    hideTip();
    const rows = cmkRows(d);
    rows.forEach(b => {
      const el = cmkEl(b, d.a, true);
      if (el)
        d.pv.push(el);
    });
    let c = $('cmkchip');
    if (!c) {
      c = document.createElement('div');
      c.id = 'cmkchip';
      document.body.appendChild(c);
    }
    const n = rows.length;
    c.innerHTML = `${n} ${n === 1 ? 'room' : 'rooms'}<span class="rsd"></span>${fmtL(d.a)}`;
    const r = d.trk.getBoundingClientRect();
    c.style.left = (r.left + (d.a + 1) * UI.dw + 8) + 'px';
    c.style.top = (d.cy || d.y0) - 12 + 'px';
  }
  function hideCmkChip() {
    const c = $('cmkchip');
    if (c)
      c.remove();
  }
  function drawCmk() {
    cin.querySelectorAll('.cmk:not(.pv)').forEach(n => n.remove());
    for (const m of UI.cmk) {
      const el = cmkEl(m.bed, m.d);
      if (el) {
        el.dataset.cmk = m.bed + '|' + m.d;
        el.title = `${bedLbl(m.bed)}, ${placeOf(m.bed)}, ${fmt(m.d)}. Click to remove`;
      }
    }
  }
  function addCmk(d) {
    clearPv(d);
    hideCmkChip();
    let n = 0;
    for (const b of cmkRows(d)) {
      const ce = BEDS[b].prop.contractEnd;
      if (ce != null && d.a > ce)
        continue;
      if (!UI.cmk.some(m => m.bed === b && m.d === d.a)) {
        UI.cmk.push({ bed: b, d: d.a });
        n++;
      }
    }
    closePop();
    drawCmk();
    renderCBar();
  }
  function toggleCmk(b, day) {
    {
      const ce = BEDS[b].prop.contractEnd;
      if (ce != null && day > ce) {
        toast('The contract has ended there', false);
        return;
      }
    }
    const i = UI.cmk.findIndex(m => m.bed === b && m.d === day);
    if (i >= 0)
      UI.cmk.splice(i, 1);
    else
      UI.cmk.push({ bed: b, d: day });
    drawCmk();
    renderCBar();
  }
  function renderCBar() {
    let b = $('cleanbar');
    const n = UI.cmk.length;
    if (!n) {
      if (b)
        b.remove();
      return;
    }
    const days = new Set(UI.cmk.map(m => m.d)).size;
    if (!b) {
      b = document.createElement('div');
      b.id = 'cleanbar';
      b.className = 'bulk dbar cbar';
      dock.appendChild(b);
    }
    b.innerHTML = `<span class="cbi">${ic('clean', 's14')}</span><span><b style="font-weight:600">${n}</b> ${n === 1 ? 'room' : 'rooms'} marked <span class="mw">${days === 1 ? 'on ' + fmtS(UI.cmk[0].d) : 'on ' + DUR(days)}</span></span>${q('Drag down a day to mark several rooms. Keep dragging to mark more, also on other days. Click a mark to remove it. Each marked day is the first cleaning, and a repeat counts from that day.', 'up')}<span class="sep"></span><button class="btn btn-sm" type="button" data-act="cmkclr">Clear</button><button class="btn btn-sm dok" type="button" data-act="cmkdone">Done</button>`;
  }
  function cmkDone(btn) {
    const r = btn.getBoundingClientRect();
    const m0 = UI.cmk[0];
    const B = BEDS[m0.bed];
    UI.qc = {
      multi: true, d: Math.min(...UI.cmk.map(m => m.d)), mode: 'rec', every: 7, until: '', kind: 'routine', by: B.type === 'camp' ? 'Ofoten Camp AS' : 'Narvik Renhold AS'
    };
    openPop(qcHtml(), r.left, r.top - 470, 'qpop');
    UI.pop = { k: 'qclean' };
  }
  function saveCmk() {
    const p = UI.qc;
    const u = P(p.until);
    snap();
    const byDay = {};
    for (const m of UI.cmk)
      (byDay[m.d] = byDay[m.d] || []).push(m.bed);
    let k = 0;
    const base = { every: p.mode === 'rec' ? p.every : 0, until: p.mode === 'rec' ? u : null, kind: p.kind, by: p.by, skip: [] };
    for (const d of Object.keys(byDay)) {
      const rooms = [];
      for (const b of byDay[d]) {
        const h = BEDS[b].hroom;
        if (h) {
          S.cleans.push({
            id: nid('c'), s: +d, ...base, target: h.id, skip: []
          });
          k++;
        }
        else
          rooms.push(b);
      }
      if (rooms.length) {
        S.cleans.push({
          id: nid('c'), s: +d, ...base, rooms, skip: []
        });
        k++;
      }
    }
    const n = UI.cmk.length;
    let ex = ruleText({ s: +Object.keys(byDay)[0], ...base });
    if (Object.keys(byDay).length > 1)
      ex = ex.replace(/ from [0-9.]+/, ' from each marked day').replace(/^One time, [0-9.]+/, 'One time on each marked day');
    UI.cmk = [];
    save();
    closePop();
    render();
    renderCBar();
    toast(`${base.kind === 'deep' ? 'Deep clean' : 'Cleaning'} added for ${n} ${n === 1 ? 'room' : 'rooms'}, ${ex.charAt(0).toLowerCase() + ex.slice(1)}`);
  }
  function openQuickClean(scope, d, x, y) {
    {
      const P0 = scope.bed ? BEDS[scope.bed].prop : GROUPS[scope.g].prop;
      if (P0 && P0.contractEnd != null && d > P0.contractEnd) {
        toast('The contract has ended there', false);
        return;
      }
    }
    closePop();
    const t = scope.bed ? BEDS[scope.bed].type : GROUPS[scope.g].type;
    UI.qc = {
      ...scope, d, mode: 'rec', every: 7, until: '', kind: 'routine', by: t === 'camp' ? 'Ofoten Camp AS' : 'Narvik Renhold AS'
    };
    openPop(qcHtml(), x, y, 'qpop');
    UI.pop = { k: 'qclean' };
  }
  function qcHtml() {
    const p = UI.qc;
    const days = p.multi ? [...new Set(UI.cmk.map(m => m.d))] : [p.d];
    const md = days.length > 1;
    const where = p.multi ? `${UI.cmk.length} ${UI.cmk.length === 1 ? 'room' : 'rooms'}` : p.bed ? `${bedLbl(p.bed)}, ${placeOf(p.bed)}` : GROUPS[p.g].hroom ? gName(p.g) : `${gName(p.g)}, all ${new Set(GB[p.g].map(b => BEDS[b].hroom ? BEDS[b].hroom.id : b)).size} ${GROUPS[p.g].type === 'apartment' ? 'bedrooms' : 'rooms'}`;
    const when = md ? DUR(days.length) : fmtL(days[0]);
    const ev = [[7, 'Every week'], [14, 'Every 2 weeks'], [21, 'Every 3 weeks'], ['m', 'Every month']];
    const typ = `<div class="fld"><span class="fl">Type</span><div class="rds" role="radiogroup" aria-label="Type"><button type="button" class="rdo" data-act="qckind" data-v="routine"><span class="rd ${p.kind === 'routine' ? 'on' : ''}"></span><span class="csw"></span>Routine</button><button type="button" class="rdo" data-act="qckind" data-v="deep"><span class="rd ${p.kind === 'deep' ? 'on' : ''}"></span><span class="csw dk"></span>Deep clean</button></div></div>`;
    return `<div class="pop-h"><b>Add cleaning</b><span>${esc(where)}<span class="rsd"></span>${esc(when)}</span></div><div class="pop-b">
 <div class="seg qseg" role="radiogroup" aria-label="Cleaning"><button type="button" role="radio" aria-checked="${p.mode === 'rec'}" class="${p.mode === 'rec' ? 'on' : ''}" data-act="qcmode" data-v="rec">Recurring</button><button type="button" role="radio" aria-checked="${p.mode === 'one'}" class="${p.mode === 'one' ? 'on' : ''}" data-act="qcmode" data-v="one">One-off</button></div>
 ${typ}
 ${p.mode === 'rec' ? `<div class="fld"><span class="fl">How often ${q(md ? 'Each marked day is the first cleaning. The repeat counts from that day.' : 'The first cleaning is ' + fmtL(days[0]) + '. The repeat counts from that day.')}</span><div class="rds v" role="radiogroup" aria-label="How often">${ev.map(v => `<button type="button" class="rdo" data-act="qcev" data-v="${v[0]}"><span class="rd ${p.every === v[0] ? 'on' : ''}"></span>${v[1]}</button>`).join('')}</div></div>
 <div class="fld"><span class="fl">End date <span class="opt">Optional</span></span><div class="in">${ic('cal')}<input id="qcu" data-dp data-opt="1" data-min="${p.d + 1}" value="${esc(p.until)}" placeholder="No end"></div></div>` : ''}
 <div class="fld"><label class="fl" for="qcby">Done by</label><div class="in"><select id="qcby">${SUPPLIERS.map(s => `<option${s === p.by ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></div></div>
</div><div class="pop-f"><button class="btn btn-s" type="button" data-act="popclose">Cancel</button><button class="btn btn-p" type="button" data-act="qcsave">${p.multi ? `Add cleaning to ${UI.cmk.length} ${UI.cmk.length === 1 ? 'room' : 'rooms'}` : 'Add cleaning'}</button></div>`;
  }
  function saveQuickClean() {
    const p = UI.qc;
    const u = P(p.until);
    snap();
    const c = { id: nid('c'), s: p.d, every: p.mode === 'rec' ? p.every : 0, until: p.mode === 'rec' ? u : null, kind: p.kind, by: p.by, skip: [] };
    if (p.bed)
      c.rooms = [p.bed];
    else
      c.target = p.g;
    S.cleans.push(c);
    save();
    closePop();
    render();
    toast(`${c.kind === 'deep' ? 'Deep clean' : 'Cleaning'} added, ${ruleText(c).charAt(0).toLowerCase() + ruleText(c).slice(1)}`);
  }
  /* ---------- full add flow ---------- */
  const AFL = document.createElement('div');
  AFL.id = 'afl';
  AFL.hidden = true;
  document.body.appendChild(AFL);
  let AF = null;
  const PADDR = D.addresses;
  const FIELDS = [['', 'Ignore'], ['name', 'Full name'], ['first', 'First name'], ['last', 'Last name'], ['id', 'Employee ID'], ['phone', 'Phone'], ['team', 'Team'], ['place', 'Property or address'], ['room', 'Room'], ['bedroom', 'Bedroom or bed'], ['start', 'Start date'], ['end', 'End date'], ['rot', 'Rotation']];
  const AFE_STEPS = [['type', 'Type'], ['who', 'Who'], ['cols', 'Columns'], ['fix', 'Fix values'], ['place', 'Place the rest'], ['review', 'Review']];
  const AFC_STEPS = [['type', 'Type'], ['what', 'What and when'], ['where', 'Where'], ['rules', 'Rules'], ['review', 'Review']];
  function openAF() {
    closePop();
    closeDP();
    UI.menu = null;
    renderToolbar();
    AF = { flow: null, step: 'type', reached: new Set(['type']), e: null, c: null, done: null, plan: null };
    AFL.hidden = false;
    renderAF();
  }
  /* Opens Add employees ('emp') or Add cleaning ('clean') at its first real step. Inside the app the
     wizard has its own full-screen page, so the app opens that page, which loads the calendar again. */
  function startFlow(f) {
    if (!CalendarBridge.inWizardRoute && CalendarBridge.post('open-wizard', { flow: f === 'emp' ? 'add-employees' : 'add-cleaning' }))
      return;
    openAF();
    afStart(f);
    AF.reached = new Set(['type']);
    afNext();
  }
  function closeAF(stay) {
    if (CalendarBridge.inWizardRoute && CalendarBridge.post('close-wizard', { stay: stay || null }))
      return;
    AF = null;
    AFL.hidden = true;
    AFL.innerHTML = '';
    render();
    renderToolbar();
    if (UI.panel)
      renderPanel();
  }
  function afStart(f) {
    AF.flow = f;
    if (f === 'emp' && !AF.e)
      AF.e = {
        src: 'file', file: null, headers: [], data: [], map: [], rows: [], placeMap: {}, roomMap: {}, over: {}, pick: [], pickView: 'emps', pickQ: '', upd: true, pair: true, teams: true, place: { on: false, gs: [], type: 'rot', rp: '14/14', on: 14, off: 14, s: fmt(TODAY + 10), e: '', until: '', alt: true }, fixSel: new Set(), bulk: { g: '', type: 'single', s: '', e: '', rp: '14/14', until: '' }, filter: 'all', revSel: new Set()
      };
    if (f === 'clean' && !AF.c)
      AF.c = {
        kind: 'routine', freq: 14, days: [0], s: fmt(TODAY + 1), until: '', by: 'Ofoten Camp AS', sel: new Set(), open: new Set(), skipEmpty: true, range: '', session: []
      };
  }
  function afSteps() {
    return AF.flow === 'clean' ? AFC_STEPS : AF.flow === 'emp' ? AFE_STEPS : [['type', 'Type']];
  }
  function afSkip(k) {
    if (AF.flow !== 'emp')
      return false;
    const E = AF.e;
    if (k === 'cols')
      return E.src === 'pick';
    if (k === 'fix')
      return E.src === 'pick' || !afFixInfo().any;
    if (k === 'place')
      return !(AF.plan || afPlan()).some(r => r.st === 'emp' && !(E.over[r.i] && E.over[r.i].empOnly) && !r.placed) && !E.place.on;
    return false;
  }
  function afGo(k) {
    AF.step = k;
    AF.reached.add(k);
    AF.scroll = 0;
    renderAF();
  }
  function afNext() {
    const st = afSteps();
    let i = st.findIndex(x => x[0] === AF.step);
    do {
      i++;
    } while (i < st.length && afSkip(st[i][0]));
    if (i < st.length)
      afGo(st[i][0]);
  }
  function afBack() {
    const st = afSteps();
    let i = st.findIndex(x => x[0] === AF.step);
    do {
      i--;
    } while (i > 0 && afSkip(st[i][0]));
    if (i >= 0)
      afGo(st[i][0]);
  }
  /* --- file parsing --- */
  function parseCSV(t) {
    t = String(t).replace(/^﻿/, '');
    const first = t.split(/\r?\n/)[0] || '';
    const cnt = c => (first.split(c).length - 1);
    const dl = cnt('\t') ? '\t' : cnt(';') > cnt(',') ? ';' : ',';
    const rows = [];
    let row = [], f = '', qd = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (qd) {
        if (ch === '"') {
          if (t[i + 1] === '"') {
            f += '"';
            i++;
          }
          else
            qd = false;
        }
        else
          f += ch;
      }
      else if (ch === '"')
        qd = true;
      else if (ch === dl) {
        row.push(f);
        f = '';
      }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && t[i + 1] === '\n')
          i++;
        row.push(f);
        rows.push(row);
        row = [];
        f = '';
      }
      else
        f += ch;
    }
    if (f !== '' || row.length) {
      row.push(f);
      rows.push(row);
    }
    return rows.filter(r => r.some(x => String(x).trim() !== ''));
  }
  function loadXLSX() {
    return new Promise((res, rej) => {
      if (window.XLSX)
        return res(window.XLSX);
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.onload = () => res(window.XLSX);
      s.onerror = () => rej(new Error('Excel reader could not load'));
      document.head.appendChild(s);
    });
  }
  function guessField(h) {
    const t = h.toLowerCase().trim();
    if (/first|fornavn/.test(t))
      return 'first';
    if (/last|etternavn|surname/.test(t))
      return 'last';
    if (/^(full ?name|name|navn|employee name|ansatt|ansattnavn)$/.test(t))
      return 'name';
    if (/phone|mobil|tlf|telefon/.test(t))
      return 'phone';
    if (/\bid\b|employee ?(no|nr|number|id)|ansattnr|emp/.test(t))
      return 'id';
    if (/team|crew|lag|avdeling/.test(t))
      return 'team';
    if (/bedroom|\bbed\b|soverom|seng/.test(t))
      return 'bedroom';
    if (/^room|^rom\b|romnr/.test(t))
      return 'room';
    if (/rotation|turnus|pattern/.test(t))
      return 'rot';
    if (/start|check.?in|^from|^fra|innflytt/.test(t))
      return 'start';
    if (/^end|check.?out|^to$|^til|utflytt|slutt/.test(t))
      return 'end';
    if (/property|address|adresse|eiendom|place|location|bolig|camp/.test(t))
      return 'place';
    return '';
  }
  function parseDate(v) {
    if (v == null)
      return { v: null };
    const s = String(v).trim();
    if (!s)
      return { v: null };
    if (/^\d{5}(\.\d+)?$/.test(s)) {
      const n = +s;
      if (n > 20000 && n < 80000) {
        const t = Date.UTC(1899, 11, 30) + Math.floor(n) * DAY;
        return { v: Math.round((t - START) / DAY) };
      }
    }
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    if (m)
      return { v: Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - START) / DAY) };
    m = /^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})$/.exec(s);
    if (m) {
      let y = +m[3];
      if (y < 100)
        y += 2000;
      const t = Date.UTC(y, +m[2] - 1, +m[1]);
      const d = new Date(t);
      if (d.getUTCDate() === +m[1])
        return { v: Math.round((t - START) / DAY) };
    }
    return { v: null, bad: true };
  }
  function normPhone(v) {
    const s = String(v || '').trim();
    if (!s)
      return { p: '' };
    let d = s.replace(/[^\d+]/g, '');
    if (d.startsWith('0047'))
      d = '+47' + d.slice(4);
    if (/^\d{8}$/.test(d))
      d = '+47' + d;
    if (/^\+47\d{8}$/.test(d))
      return { p: '+47 ' + d.slice(3, 6) + ' ' + d.slice(6, 8) + ' ' + d.slice(8) };
    if (/^\+\d{8,15}$/.test(d))
      return { p: d };
    return { p: s, bad: true };
  }
  function norm(s) {
    return String(s || '').toLowerCase().replace(/[.,\-\/]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function sim(a, b) {
    const bg = x => {
      const o = [];
      for (let i = 0; i < x.length - 1; i++)
        o.push(x.slice(i, i + 2));
      return o;
    };
    const A = bg(a), B = bg(b);
    if (!A.length || !B.length)
      return 0;
    let n = 0;
    const used = new Array(B.length).fill(false);
    for (const x of A) {
      const j = B.findIndex((y, k) => !used[k] && y === x);
      if (j >= 0) {
        used[j] = true;
        n++;
      }
    }
    return 2 * n / (A.length + B.length);
  }
  function matchPlace(raw) {
    const n = norm(raw);
    if (!n)
      return null;
    for (const p of PROPS)
      if (p.rigs)
        for (const r of p.rigs) {
          const rn = norm(r.name);
          if (n === rn || (n.includes(rn) && (n.includes('pegasus') || n.includes('camp'))))
            return { g: r.id, sure: true };
        }
    let best = null, bs = 0;
    for (const p of PROPS) {
      const full = norm(PADDR[p.id]);
      const street = norm(PADDR[p.id].split(',')[0]);
      for (const c of [norm(p.name), full, street]) {
        if (n === c || n.startsWith(c) || (c.startsWith(n) && n.length > 6))
          return { g: p.id, sure: true };
        const s = sim(n, c);
        if (s > bs) {
          bs = s;
          best = p.id;
        }
      }
    }
    return bs >= 0.5 ? { g: best, sure: false, score: bs } : { g: null, sure: false };
  }
  function resolveBed(g, room, bedroom) {
    const ids = GB[g];
    if (!ids)
      return {};
    const G = GROUPS[g];
    const r = norm(room).replace(/^room /, '').replace(/\s/g, '');
    const bd = norm(bedroom);
    if (G.type === 'camp') {
      if (!r)
        return { auto: true };
      const m = /^([abc])0*(\d{1,2})$/.exec(r);
      if (!m)
        return { bad: true };
      const rid = 'r' + m[1].toUpperCase();
      const id = rid + '-' + pad(+m[2]);
      if (BEDS[id] && (g === 'peg' || g === rid))
        return { bed: id };
      return { bad: true };
    }
    if (G.type === 'hotel') {
      if (!r)
        return { auto: true };
      const beds = ids.filter(b => norm(BEDS[b].row).replace(/^room /, '') === r);
      if (!beds.length)
        return { bad: true };
      const k = parseInt((bd.match(/\d+/) || [])[0]);
      if (k && beds[k - 1])
        return { bed: beds[k - 1] };
      return { room: beds };
    }
    const v = bd || r;
    if (!v)
      return { auto: true };
    const k = parseInt((v.match(/\d+/) || [])[0]);
    if (k && ids[k - 1])
      return { bed: ids[k - 1] };
    return { bad: true };
  }
  function afLoad(name, rows) {
    const E = AF.e;
    if (!rows.length) {
      E.err = 'The file is empty.';
      return;
    }
    E.err = '';
    E.file = { name, n: rows.length - 1 };
    E.headers = rows[0].map(x => String(x).trim());
    E.data = rows.slice(1).map(r => E.headers.map((_, i) => r[i] == null ? '' : String(r[i]).trim()));
    E.map = E.headers.map(guessField);
    E.placeMap = {};
    E.roomMap = {};
    E.over = {};
    E.fixSel = new Set();
    E.revSel = new Set();
    afBuild();
  }
  function afBuild() {
    const E = AF.e;
    if (E.src === 'pick') {
      E.rows = E.pick.map((id, i) => {
        const e = EMP(id);
        return {
          i, name: e.name, id: e.no, phone: e.phone || '', team: e.team || '', empId: id, intent: false
        };
      });
      return;
    }
    const ix = k => E.map.indexOf(k);
    const get = (r, k) => {
      const i = ix(k);
      return i < 0 ? '' : r[i] || '';
    };
    E.rows = E.data.map((r, i) => {
      const name = (get(r, 'name') || [get(r, 'first'), get(r, 'last')].filter(Boolean).join(' ')).trim();
      const ph = normPhone(get(r, 'phone'));
      const sd = parseDate(get(r, 'start')), ed = parseDate(get(r, 'end'));
      const rotRaw = get(r, 'rot');
      const rp = rpParse(rotRaw);
      const place = get(r, 'place'), room = get(r, 'room'), bedroom = get(r, 'bedroom');
      const id = get(r, 'id');
      const intent = !!(place || room || bedroom || get(r, 'start') || get(r, 'end') || rotRaw);
      const ex = id ? S.emps.find(e => e.no.toLowerCase() === id.toLowerCase()) : null;
      return {
        i, name, id, phone: ph.p, phoneBad: !!ph.bad, team: get(r, 'team'), place, room, bedroom, s: sd.v, e: ed.v, dateBad: !!(sd.bad || ed.bad), rp, rotBad: !!(rotRaw && !rp), intent, exist: ex || null
      };
    }).filter(r => r.name);
  }
  function afEval(r) {
    const E = AF.e;
    const o = E.over[r.i] || {};
    if (o.empOnly)
      return { ...r, st: 'emp', why: [], forced: true };
    const intent = r.intent || !!o.g;
    if (!intent)
      return { ...r, st: 'emp', why: [] };
    let g = o.g || null, unconf = false;
    if (!g && r.place) {
      const k = norm(r.place);
      const pm = E.placeMap[k];
      if (pm && pm.ok)
        g = pm.g;
      else {
        const m = matchPlace(r.place);
        if (m && m.g && m.sure)
          g = m.g;
        else
          unconf = true;
      }
    }
    const why = [];
    if (!g)
      why.push(unconf ? 'Property not confirmed' : 'No property');
    const s = o.s !== undefined ? o.s : r.s;
    const rp = o.rp !== undefined ? o.rp : r.rp;
    let type = o.type || null;
    const e = o.e !== undefined ? o.e : (type === 'rot' || (!type && r.rp) ? null : r.e);
    const until = o.until !== undefined ? o.until : (rp ? r.e : null);
    if (!type) {
      if (rp && s != null)
        type = 'rot';
      else if (s != null && r.e != null)
        type = 'single';
    }
    if (r.dateBad && o.s === undefined)
      why.push('Date not readable');
    if (!type)
      why.push(s == null ? 'No start date' : 'No end date or rotation');
    else if (type === 'single' && (s == null || e == null || e <= s))
      why.push('Needs start and end');
    else if (type === 'rot' && (s == null || !rp))
      why.push('Needs start and rotation');
    if (why.length)
      return { ...r, st: 'need', why, g };
    let bedHint = null, roomBeds = null;
    if (o.bed !== 'auto' && (r.room || r.bedroom)) {
      const key = g + '|' + norm(r.room) + '|' + norm(r.bedroom);
      const rm = E.roomMap[key];
      if (rm) {
        if (rm !== 'auto')
          bedHint = rm;
      }
      else {
        const rb = resolveBed(g, r.room, r.bedroom);
        if (rb.bed)
          bedHint = rb.bed;
        else if (rb.room)
          roomBeds = rb.room;
        else if (rb.bad)
          return {
            ...r, st: 'need', why: ['Room not found'], g, roomKey: key
          };
      }
    }
    const segs = type === 'single' ? [[s, e]] : rotSegs(s, rp[0], rp[1], until);
    return {
      ...r, st: 'ready', g, type, s, e, rp, until, segs, bedHint, roomBeds, why: []
    };
  }
  function afPlan() {
    const E = AF.e;
    if (!E)
      return [];
    const rows = E.rows.map(afEval);
    const PL = E.place;
    const cand = PL.on ? rows.filter(r => r.st === 'emp' && !r.forced) : [];
    if (cand.length) {
      const s = P(PL.s), e = P(PL.e), u = P(PL.until);
      const rp = PL.type === 'rot' ? (PL.rp === 'custom' ? [Math.max(1, +PL.on || 1), Math.max(1, +PL.off || 1)] : rpParse(PL.rp)) : null;
      const ok = PL.gs.length && s != null && (PL.type === 'single' ? (e != null && e > s) : !!rp);
      if (ok) {
        const teams = [...new Set(cand.map(r => r.team || ''))];
        for (const r of cand) {
          let ss = s;
          if (PL.type === 'rot' && PL.alt && teams.length > 1 && teams.indexOf(r.team || '') % 2 === 1)
            ss = s + rp[0];
          r.st = 'ready';
          r.gs = PL.gs;
          r.type = PL.type;
          r.s = ss;
          r.e = PL.type === 'single' ? e : null;
          r.rp = rp;
          r.until = u;
          r.segs = PL.type === 'single' ? [[ss, e]] : rotSegs(ss, rp[0], rp[1], u);
          r.placed = true;
        }
      }
    }
    const plan = new Map();
    const free = (b, segs) => {
      if (overlapsFor(b, segs).length)
        return false;
      for (const [a, bb] of (plan.get(b) || []))
        for (const [c, d] of segs) {
          const be = bb == null ? 1e9 : bb, de = d == null ? 1e9 : d;
          if (c < be && a < de)
            return false;
        }
      return true;
    };
    const add = (b, segs) => plan.set(b, (plan.get(b) || []).concat(segs));
    const ready = rows.filter(r => r.st === 'ready');
    for (const r of ready)
      if (r.bedHint) {
        if (free(r.bedHint, r.segs)) {
          r.bed = r.bedHint;
          add(r.bed, r.segs);
        }
        else
          r.st = 'conflict';
      }
    let rest = ready.filter(r => !r.bedHint);
    if (E.teams)
      rest = rest.slice().sort((a, b) => (a.team || '').localeCompare(b.team || '', 'nb'));
    for (const r of rest) {
      const pool = r.roomBeds || (r.gs ? r.gs.flatMap(g => GB[g]) : GB[r.g]);
      let pick = null;
      if (E.pair && r.type === 'rot')
        pick = pool.find(b => plan.has(b) && free(b, r.segs));
      if (!pick)
        pick = pool.find(b => !plan.has(b) && free(b, r.segs)) || pool.find(b => free(b, r.segs));
      if (pick) {
        r.bed = pick;
        add(pick, r.segs);
      }
      else
        r.st = 'nofit';
    }
    for (const r of rows)
      if (r.bed) {
        const ce = BEDS[r.bed].prop.contractEnd;
        r.pc = ce != null && r.segs.some(([a, b]) => b == null || b > ce);
      }
    return rows;
  }
  function afCounts(rows) {
    const c = { all: rows.length, placed: 0, emp: 0, need: 0, conflict: 0, nofit: 0, exist: 0, phone: 0 };
    for (const r of rows) {
      if (r.st === 'ready')
        c.placed++;
      else
        c[r.st]++;
      if (r.exist)
        c.exist++;
      if (r.phoneBad)
        c.phone++;
    }
    return c;
  }
  function afFixInfo() {
    const E = AF.e;
    const rows = AF.plan || afPlan();
    const places = {};
    const rooms = {};
    for (const r of E.rows) {
      if (r.place && !(E.over[r.i] && (E.over[r.i].g || E.over[r.i].empOnly))) {
        const m = matchPlace(r.place);
        if (!m || !m.sure) {
          const k = norm(r.place);
          (places[k] = places[k] || { raw: r.place, n: 0, sug: m && m.g, score: m && m.score }).n++;
        }
      }
    }
    for (const r of rows)
      if (r.why && r.why.includes('Room not found')) {
        (rooms[r.roomKey] = rooms[r.roomKey] || { g: r.g, room: r.room || r.bedroom, n: 0 }).n++;
      }
    const need = rows.filter(r => r.st === 'need' && !r.why.includes('Room not found') && !r.why.includes('Property not confirmed'));
    const exist = rows.filter(r => r.exist), phone = rows.filter(r => r.phoneBad);
    return {
      places, rooms, need, exist, phone, any: Object.keys(places).length + Object.keys(rooms).length + need.length + exist.length + phone.length > 0
    };
  }
  /* --- render --- */
  const fact = (icn, l, v, cls) => `<div class="afr${cls ? ' ' + cls : ''}"><span class="afr-i">${icn}</span><span>${l}</span><span class="v">${v}</span></div>`;
  function afSide() {
    if (AF.flow === 'clean')
      return afcSide();
    if (AF.flow !== 'emp')
      return `<span class="af-side-h">Summary</span><div class="af-empty">${ic('team')}<span>Pick what you want to add.</span></div>`;
    const E = AF.e;
    const rows = AF.plan;
    const c = afCounts(rows);
    const plc = {};
    for (const r of rows)
      if (r.bed) {
        const k = placeOf(r.bed);
        plc[k] = (plc[k] || 0) + 1;
      }
    let h = `<span class="af-side-h">Summary</span><div class="af-shead"><span class="tile">${ic('team')}</span><div><div class="af-sname">${E.src === 'pick' ? 'Picked in Projera' : E.file ? esc(E.file.name) : 'No file yet'}</div><div class="small muted">${rows.length} ${rows.length === 1 ? 'employee' : 'employees'}</div></div></div>`;
    if (!rows.length)
      return h;
    h += `<div class="afrs">${fact(ic('check'), 'With stays', c.placed, 'ok')}${fact(ic('user'), 'Employees only', c.emp)}${c.need ? fact(ic('warn'), 'Needs details', c.need, 'bad') : ''}${c.conflict ? fact(ic('warn'), 'Room taken', c.conflict, 'bad') : ''}${c.nofit ? fact(ic('warn'), 'No free room', c.nofit, 'warn') : ''}${c.exist ? fact(ic('rot'), 'Already in Projera', c.exist) : ''}</div>`;
    const ks = Object.keys(plc);
    if (ks.length)
      h += `<span class="af-side-h" style="margin-top:8px">Placed in</span><div class="afrs">${ks.map(k => fact(ic('cal'), esc(k), plc[k])).join('')}</div>`;
    return h;
  }
  function afRail() {
    const st = afSteps();
    const cur = st.findIndex(x => x[0] === AF.step);
    return st.map(([k, l], i) => {
      const sk = afSkip(k);
      const done = i < cur && !sk;
      const cls = ['af-step'];
      if (k === AF.step)
        cls.push('on');
      if (done)
        cls.push('done');
      if (sk)
        cls.push('sk');
      const can = AF.reached.has(k) && !sk;
      return `<button type="button" class="${cls.join(' ')}" data-act="afgo" data-v="${k}"${can ? '' : ' disabled'}${k === AF.step ? ' aria-current="step"' : ''}><span class="n">${done ? ic('check') : i + 1}</span><span>${l}</span>${sk ? '<span class="o">Not needed</span>' : k === 'rules' ? '<span class="o">Optional</span>' : ''}</button>`;
    }).join('');
  }
  function renderAF() {
    if (!AF)
      return;
    const m = AFL.querySelector('.af-main');
    if (m)
      AF.scroll = m.scrollTop;
    if (AF.flow === 'emp')
      AF.plan = afPlan();
    if (AF.step === 'done') {
      AFL.innerHTML = `<div class="af af-d"><header class="af-top"><span class="af-crumb">Calendar${ic('right', 's14')}</span><h1 class="af-title">${AF.flow === 'clean' ? 'Add cleaning' : 'Add employees'}</h1><span class="af-saved">${ic('check', 's12')}Saved</span><span class="grow"></span><button class="btn btn-g btn-sm" type="button" data-act="afclose">${ic('x', 's14')}Close</button></header>${afDone()}</div>`;
      return;
    }
    const v = afView();
    const title = AF.flow === 'emp' ? 'Add employees' : AF.flow === 'clean' ? 'Add cleaning' : 'Add';
    AFL.innerHTML = `<div class="af" role="dialog" aria-modal="true" aria-label="${title}"><header class="af-top"><span class="af-crumb">Calendar${ic('right', 's14')}</span><h1 class="af-title">${title}</h1>${AF.flow === 'clean' && AF.c.session.length ? `<span class="af-saved">${ic('check', 's12')}${AF.c.session.length} saved in this session</span>` : ''}<span class="grow"></span><button class="btn btn-g btn-sm" type="button" data-act="afclose">${ic('x', 's14')}Close</button></header>
<div class="af-body"><nav class="af-rail" aria-label="Steps">${afRail()}<div class="grow"></div><p class="af-req">${AF.flow === 'clean' ? '<span class="strong">A routine is one rhythm for a set of rooms.</span> Add several in one session when rooms differ.' : '<span class="strong">Only a name is required.</span> A stay needs a property and a stay type.'}</p></nav>
<main class="af-main"><div class="af-inner">${v.main}</div></main><aside class="af-side" aria-label="Summary">${afSide()}</aside></div>
<footer class="af-foot">${AF.step !== 'type' ? `<button class="btn btn-g" type="button" data-act="afback">${ic('left', 's14')}Back</button>` : ''}${v.note ? `<span class="af-note">${v.note}</span>` : ''}<span class="grow"></span><button class="btn btn-g" type="button" data-act="afclose">Save draft and close</button><button class="btn btn-p" type="button" data-act="${v.act || 'afnext'}"${v.dis ? ' disabled' : ''}>${v.label || 'Continue'}</button></footer></div>`;
    const m2 = AFL.querySelector('.af-main');
    if (m2)
      m2.scrollTop = AF.scroll || 0;
  }
  function afView() {
    const s = AF.step;
    if (s === 'type')
      return { main: `<section class="af-sec"><div class="af-sec-h"><h2>What do you want to add?</h2></div><div class="tcards c2">
 <button type="button" class="tcard${AF.flow === 'emp' ? ' on' : ''}" data-act="aftype" data-v="emp">${ic('team')}<span class="tt">Employees and stays</span><span class="td">One person or hundreds. Upload a CSV or Excel file, or pick people and teams already in Projera.</span></button>
 <button type="button" class="tcard${AF.flow === 'clean' ? ' on' : ''}" data-act="aftype" data-v="clean">${ic('clean')}<span class="tt">Cleaning routines</span><span class="td">Routine or deep cleaning for properties, rigs or single rooms, at any rhythm.</span></button></div></section>`, dis: !AF.flow };
    if (AF.flow === 'emp')
      return afeView(s);
    return afcView(s);
  }
  function afeView(s) {
    const E = AF.e;
    const rows = AF.plan;
    const c = afCounts(rows);
    if (s === 'who') {
      let main = `<section class="af-sec"><div class="af-sec-h"><h2>Who</h2>${q('Upload a file with your crew, or pick people who are already in Projera.')}</div>
 <div class="seg af-seg2" role="radiogroup" aria-label="Source"><button type="button" class="${E.src === 'file' ? 'on' : ''}" data-act="afsrc" data-v="file">${ic('import', 's14')}Upload a file</button><button type="button" class="${E.src === 'pick' ? 'on' : ''}" data-act="afsrc" data-v="pick">${ic('team', 's14')}Pick in Projera</button></div>`;
      if (E.src === 'file') {
        main += E.file ? `<div class="afile">${ic('docs')}<span class="grow"><b>${esc(E.file.name)}</b><span class="small muted">${rows.length} employees read</span></span><button class="btn btn-g btn-sm" type="button" data-act="affclr">${ic('x', 's14')}Remove</button></div>`
          : `<label class="drop" for="afile">${ic('import')}<span class="t">Drop a CSV or Excel file, or click to choose</span><span class="c">.csv, .xlsx or .xls. One row per employee.</span><input id="afile" type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" hidden></label>
  <div class="row"><span class="grow"></span><button class="btn btn-g btn-sm" type="button" data-act="afsample">${ic('docs', 's14')}Try the sample file, 120 rows</button></div>`; /* 09.11.2026: pasting rows from Excel is out of the spec; upload the file instead */
        if (E.err)
          main += `<div class="note dan">${ic('warn')}<span>${esc(E.err)}</span></div>`;
        main += `<div class="fld"><span class="fl">Columns we read ${q('Only the name is required. Add a property and a stay type in the file to place people directly, or leave them out and place people in the next steps.')}</span><div class="aftw" style="max-height:none"><table class="aft"><tbody>
  ${[['Name', 'Required', 'Full name, or first and last name in two columns'], ['Employee ID', 'Recommended', 'Used to recognise people already in Projera'], ['Phone', 'Recommended', 'For the check-in SMS. 8 digits become +47'], ['Team', 'Optional', 'Keeps teams together'], ['Property or address', 'For a stay', 'Name or street address, or Pegasus camp, Rig B'], ['Room, Bedroom', 'Optional', 'B07, 201, Bedroom 2. Empty means Projera picks'], ['Start, End', 'For a stay', '1.11.2026, 2026-11-01 and Excel dates'], ['Rotation', 'For a rotation', '14/14, 7/7. With a start, End is the last day']].map(x => `<tr><td><b style="font-weight:500">${x[0]}</b></td><td><span class="stp ${x[1] === 'Required' ? 'bad' : x[1] === 'Optional' ? 'emp' : 'warn'}">${x[1]}</span></td><td class="muted" style="white-space:normal">${x[2]}</td></tr>`).join('')}</tbody></table></div><div><button class="btn btn-g btn-sm" type="button" data-act="afcopyh">${ic('docs', 's14')}Copy header row</button></div></div>`;
      }
      else {
        const t = E.pickQ.toLowerCase();
        const sel = new Set(E.pick);
        const u = new Set(unplaced().map(e => e.id));
        let list;
        if (E.pickView === 'teams') {
          const mm = {};
          for (const e of S.emps)
            if (e.team)
              (mm[e.team] = mm[e.team] || []).push(e.id);
          list = Object.keys(mm).filter(k => !t || k.toLowerCase().includes(t)).sort((a, b) => a.localeCompare(b, 'nb')).map(k => {
            const n = mm[k].length, ns = mm[k].filter(i => sel.has(i)).length;
            return `<button class="ck-row" type="button" data-act="afpteam" data-team="${esc(k)}">${ck(ns === n)}<span class="t"><b style="font-weight:500">${esc(k)}</b><span>${n} ${n === 1 ? 'employee' : 'employees'}${ns && ns < n ? `, ${ns} selected` : ''}</span></span></button>`;
          }).join('');
        }
        else {
          let l = S.emps.filter(e => !t || (e.name + ' ' + e.no + ' ' + e.team).toLowerCase().includes(t));
          l.sort((a, b) => (u.has(b.id) - u.has(a.id)) || a.name.localeCompare(b.name, 'nb'));
          const n = l.length;
          list = l.slice(0, 80).map(e => `<button class="ck-row" type="button" data-act="afptog" data-emp="${e.id}">${ck(sel.has(e.id))}${avatar(e)}<span class="t"><b style="font-weight:500">${esc(e.name)}</b><span>${esc(e.no)}${e.team ? ' · ' + esc(e.team) : ''}</span></span>${u.has(e.id) ? '<span class="tag">No bedroom</span>' : ''}</button>`).join('') + (n > 80 ? `<div class="ck-row muted small" style="cursor:default">${n - 80} more, type to narrow</div>` : '');
        }
        main += `<div class="row" style="flex-wrap:nowrap"><div class="seg" role="radiogroup" aria-label="Browse by"><button type="button" class="${E.pickView !== 'teams' ? 'on' : ''}" data-act="afpview" data-v="emps">Employees</button><button type="button" class="${E.pickView === 'teams' ? 'on' : ''}" data-act="afpview" data-v="teams">Teams</button></div><label class="in" style="flex:1">${ic('search')}<input id="afpq" placeholder="${E.pickView === 'teams' ? 'Find team' : 'Find employee'}" value="${esc(E.pickQ)}" autocomplete="off"></label></div>
  <div class="row small muted"><span>${E.pick.length} selected</span>${E.pick.length ? '<button class="qx" type="button" data-act="afpclr" style="width:auto;padding:0 6px;font-size:13px">Clear</button>' : ''}</div><div class="elist" id="afplist" style="max-height:460px">${list || '<div class="ck-row muted small" style="cursor:default">No match</div>'}</div>`;
      }
      main += '</section>';
      return { main, dis: !rows.length, label: rows.length ? `Continue with ${rows.length}` : 'Continue' };
    }
    if (s === 'cols') {
      const req = E.map.includes('name') || (E.map.includes('first') && E.map.includes('last'));
      const main = `<section class="af-sec"><div class="af-sec-h"><h2>Columns</h2>${q('Projera guessed what each column is. Change the ones that are wrong, or ignore columns you do not need.')}</div>
 <div class="aftw" style="max-height:none"><table class="aft"><thead><tr><th>Column in your file</th><th>First values</th><th style="width:220px">Read as</th></tr></thead><tbody>${E.headers.map((h, i) => `<tr><td><b style="font-weight:500">${esc(h || 'Column ' + (i + 1))}</b></td><td class="muted">${E.data.slice(0, 3).map(r => esc(r[i])).filter(Boolean).join(', ') || 'Empty'}</td><td><div class="in"><select data-afmap="${i}">${FIELDS.map(f => `<option value="${f[0]}"${E.map[i] === f[0] ? ' selected' : ''}>${f[1]}</option>`).join('')}</select></div></td></tr>`).join('')}</tbody></table></div>
 ${req ? '' : `<div class="note dan">${ic('warn')}<span>Choose which column holds the name. It is the only required column.</span></div>`}</section>`;
      return { main, dis: !req };
    }
    if (s === 'fix') {
      const F = afFixInfo();
      let main = `<section class="af-sec"><div class="af-sec-h"><h2>Fix values</h2>${q('Each value is fixed once, for every row that has it.')}</div>`;
      const pk = Object.keys(F.places);
      if (pk.length)
        main += `<div class="fxb"><div class="fxh">${ic('cal', 's14')}<b>Confirm properties</b><span class="muted small">${pk.length} ${pk.length === 1 ? 'value' : 'values'}</span></div>${pk.map((k, j) => {
          const it = F.places[k];
          const pm = E.placeMap[k];
          const cur = pm ? pm.g : (it.sug || '');
          return `<div class="fxr"><span class="grow"><b style="font-weight:500">${esc(it.raw)}</b><span class="small muted">${it.n} ${it.n === 1 ? 'row' : 'rows'}${!pm && it.sug ? ' · Suggested' : ''}</span></span><div class="in" style="width:240px"><select data-afpm="${esc(k)}"><option value="">Choose property</option>${groupOpts().concat([['peg', 'Pegasus camp, any rig', 'camp']]).map(o => `<option value="${o[0]}"${o[0] === cur ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>${pm && pm.ok ? `<span class="stp ok">${ic('check', 's12')}Confirmed</span>` : `<button class="btn btn-s btn-sm" type="button" data-act="afpmok" data-k="${esc(k)}"${cur ? '' : ' disabled'}>Confirm</button>`}</div>`;
        }).join('')}</div>`;
      const rk = Object.keys(F.rooms);
      if (rk.length)
        main += `<div class="fxb"><div class="fxh">${ic('warn', 's14')}<b>Rooms not found</b><span class="muted small">${rk.length}</span></div>${rk.map(k => {
          const it = F.rooms[k];
          return `<div class="fxr"><span class="grow"><b style="font-weight:500">${esc(it.room)}</b><span class="small muted">${esc(gName(it.g))} · ${it.n} ${it.n === 1 ? 'row' : 'rows'}</span></span><div class="in" style="width:240px"><select data-afrm="${esc(k)}"><option value="">Choose room</option><option value="auto">Let Projera pick a free room</option>${GB[it.g].map(b => `<option value="${b}">${esc(bedLbl(b))}</option>`).join('')}</select></div></div>`;
        }).join('')}</div>`;
      if (F.need.length) {
        const B = E.bulk;
        const allSel = F.need.every(r => E.fixSel.has(r.i));
        main += `<div class="fxb"><div class="fxh">${ic('warn', 's14')}<b>Needs details</b><span class="muted small">${F.need.length} ${F.need.length === 1 ? 'row has' : 'rows have'} something about a stay, but not a property and a stay type</span></div>
 <div class="fxbulk"><span class="small muted">For the ${E.fixSel.size || 'selected'} rows:</span><div class="in" style="width:220px"><select id="afb-g"><option value="">Keep property</option>${groupOpts().concat([['peg', 'Pegasus camp, any rig', 'camp']]).map(o => `<option value="${o[0]}"${o[0] === B.g ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select></div>
  <div class="seg" role="radiogroup" aria-label="Stay type"><button type="button" class="${B.type === 'single' ? 'on' : ''}" data-act="afbtype" data-v="single">Single stay</button><button type="button" class="${B.type === 'rot' ? 'on' : ''}" data-act="afbtype" data-v="rot">Rotation</button></div>
  ${B.type === 'single' ? `<div class="dr" style="width:260px"><label>${ic('login')}<input id="afb-s" data-dp value="${esc(B.s)}" placeholder="Start" aria-label="Start date"></label><label>${ic('logout')}<input id="afb-e" data-dp value="${esc(B.e)}" placeholder="End" aria-label="End date"></label></div>` : `<div class="in" style="width:130px">${ic('login')}<input id="afb-s" data-dp value="${esc(B.s)}" placeholder="Start" aria-label="Start date"></div><div class="in" style="width:100px"><select id="afb-rp">${RPS.map(r => `<option${r === B.rp ? ' selected' : ''}>${r}</option>`).join('')}</select></div><div class="in" style="width:140px">${ic('cal')}<input id="afb-u" data-dp data-opt="1" value="${esc(B.until)}" placeholder="Last day" aria-label="Last day"></div>`}
  <button class="btn btn-p btn-sm" type="button" data-act="afbapply"${E.fixSel.size ? '' : ' disabled'}>Apply</button><button class="btn btn-s btn-sm" type="button" data-act="afbemp"${E.fixSel.size ? '' : ' disabled'}>Make employees only</button></div>
 <div class="aftw"><table class="aft"><thead><tr><th style="width:36px"><button class="qx" type="button" data-act="afbsall" aria-label="Select all">${ck(allSel)}</button></th><th>Employee</th><th>In the file</th><th>Missing</th></tr></thead><tbody>${F.need.map(r => `<tr class="${E.fixSel.has(r.i) ? 'on' : ''}"><td><button class="qx" type="button" data-act="afbsel" data-i="${r.i}" aria-label="Select ${esc(r.name)}">${ck(E.fixSel.has(r.i))}</button></td><td><b style="font-weight:500">${esc(r.name)}</b></td><td class="muted">${esc([r.place, r.room, r.bedroom, r.s != null ? fmt(r.s) : '', r.e != null && !r.rp ? fmt(r.e) : '', r.rp ? r.rp.join('/') : ''].filter(Boolean).join(' · ') || 'Unreadable values')}</td><td><span class="stp bad">${esc(r.why.join(', '))}</span></td></tr>`).join('')}</tbody></table></div></div>`;
      }
      if (F.exist.length)
        main += `<div class="fxb"><div class="fxh">${ic('rot', 's14')}<b>Already in Projera</b><span class="muted small">${F.exist.length} employee IDs match</span></div><button class="ck-row" type="button" data-act="afupd" style="border:0">${ck(E.upd)}<span class="t"><b style="font-weight:500">Update their phone and team from the file</b><span>${esc(F.exist.slice(0, 4).map(r => r.name).join(', '))}${F.exist.length > 4 ? ` and ${F.exist.length - 4} more` : ''}. Stays in the file are added to them.</span></span></button></div>`;
      if (F.phone.length)
        main += `<div class="fxb"><div class="fxh">${ic('warn', 's14')}<b>Phone numbers that look wrong</b><span class="muted small">${F.phone.length}</span></div><div class="small muted" style="padding:0 16px 14px">${esc(F.phone.map(r => r.name + ' (' + r.phone + ')').join(', '))}. They are added as written, without the check-in SMS until fixed.</div></div>`;
      if (!F.any)
        main += `<div class="af-empty">${ic('check')}<span>Nothing to fix.</span></div>`;
      main += '</section>';
      return { main, note: c.need ? `<span style="color:var(--dan)">${c.need} ${c.need === 1 ? 'row needs' : 'rows need'} details</span>` : '' };
    }
    if (s === 'place') {
      const PL = E.place;
      const n = rows.filter(r => (r.st === 'emp' && !r.forced) || r.placed).length;
      let main = `<section class="af-sec"><div class="af-sec-h"><h2>Place the rest</h2>${q('These employees have no stay in the file. Keep them as employees, or place them now. Placing always needs a property and a stay type.')}</div>
 <div class="ocards"><button type="button" class="ocard${!PL.on ? ' on' : ''}" data-act="afplon" data-v="0"><span class="rd ${!PL.on ? 'on' : ''}"></span><span><b>Keep as employees only</b><span class="small muted">${n} go to the No bedroom list. Place them later from the calendar.</span></span></button><button type="button" class="ocard${PL.on ? ' on' : ''}" data-act="afplon" data-v="1"><span class="rd ${PL.on ? 'on' : ''}"></span><span><b>Place them now</b><span class="small muted">Pick where they stay and for how long.</span></span></button></div>`;
      if (PL.on) {
        const opts = groupOpts();
        main += `<div class="fld"><span class="fl">Where ${q('Projera fills free rooms in these places, in the order shown.')}</span><div class="elist" style="max-height:none">${opts.map(o => `<button class="ck-row" type="button" data-act="afplg" data-g="${o[0]}">${ck(PL.gs.includes(o[0]))}${tyIc(o[2])}<span class="t"><b style="font-weight:500">${esc(o[1])}</b><span>${freeTonight(o[0])} of ${GB[o[0]].length} free tonight</span></span></button>`).join('')}</div></div>
  <div class="fld"><span class="fl">Stay type</span><div class="seg" role="radiogroup" aria-label="Stay type" style="align-self:flex-start"><button type="button" class="${PL.type === 'single' ? 'on' : ''}" data-act="afpltype" data-v="single">Single stay</button><button type="button" class="${PL.type === 'rot' ? 'on' : ''}" data-act="afpltype" data-v="rot">Rotation</button></div></div>
  ${PL.type === 'single' ? `<div class="fld"><span class="fl">Start date / End date</span><div class="dr" style="max-width:360px"><label>${ic('login')}<input id="afpl-s" data-dp value="${esc(PL.s)}" aria-label="Start date"></label><label>${ic('logout')}<input id="afpl-e" data-dp value="${esc(PL.e)}" placeholder="End date" aria-label="End date"></label></div></div>`
          : `<div class="fgrid"><div class="fld"><span class="fl">First day</span><div class="in">${ic('login')}<input id="afpl-s" data-dp value="${esc(PL.s)}" aria-label="First day"></div></div><div class="fld"><label class="fl" for="afpl-rp">Rotation</label><div class="in"><select id="afpl-rp">${RPS.map(r => `<option${r === PL.rp ? ' selected' : ''}>${r}</option>`).join('')}<option value="custom"${PL.rp === 'custom' ? ' selected' : ''}>Custom</option></select></div></div></div>
  ${PL.rp === 'custom' ? `<div class="fgrid"><div class="fld"><label class="fl" for="afpl-on">Days on</label><div class="in"><input id="afpl-on" type="number" min="1" value="${PL.on}"></div></div><div class="fld"><label class="fl" for="afpl-off">Days off</label><div class="in"><input id="afpl-off" type="number" min="1" value="${PL.off}"></div></div></div>` : ''}
  <div class="fld"><span class="fl">Last day <span class="opt">Optional</span></span><div class="in" style="max-width:240px">${ic('cal')}<input id="afpl-u" data-dp data-opt="1" value="${esc(PL.until)}" placeholder="Runs on"></div></div>
  <button class="ck-row" type="button" data-act="afplalt" style="border:1px solid var(--border);border-radius:8px">${ck(PL.alt)}<span class="t"><b style="font-weight:500">Teams alternate</b><span>Every second team starts one stay later, so crews A and B can share rooms.</span></span></button>`}`;
      }
      main += '</section>';
      const bad = PL.on && (!PL.gs.length || P(PL.s) == null || (PL.type === 'single' && !(P(PL.e) > P(PL.s))));
      return { main, dis: bad };
    }
    if (s === 'review') {
      const f = E.filter;
      const shown = rows.filter(r => f === 'all' || (f === 'placed' ? r.st === 'ready' : f === 'prob' ? (r.st === 'conflict' || r.st === 'nofit') : r.st === f));
      const chip = (k, l, n, cls) => n || k === 'all' ? `<button type="button" class="fch${f === k ? ' on' : ''}${cls ? ' ' + cls : ''}" data-act="affilt" data-v="${k}">${l}<span class="c">${n}</span></button>` : '';
      const stx = r => r.st === 'ready' ? `<span class="stp ok">Placed</span>${r.pc ? ' <span class="stp warn">Past contract end</span>' : ''}` : r.st === 'emp' ? '<span class="stp emp">Employee only</span>' : r.st === 'need' ? `<span class="stp bad">${esc(r.why.join(', '))}</span>` : r.st === 'conflict' ? '<span class="stp bad">Room taken</span>' : '<span class="stp warn">No free room</span>';
      const stay = r => !r.segs ? '<span class="muted">No stay</span>' : r.type === 'single' ? `${fmtS(r.s)} to ${fmt(r.e)}` : `Rotation ${r.rp.join('/')} from ${fmt(r.s)}<span class="muted"> · ${r.segs.length} stays</span>`;
      const plc = r => r.bed ? `${esc(placeOf(r.bed))} · <b style="font-weight:500">${esc(bedLbl(r.bed))}</b>` : r.g ? esc(gName(r.g)) : r.gs ? esc(r.gs.map(gName).join(', ')) : '<span class="muted">None</span>';
      const allSel = shown.length && shown.every(r => E.revSel.has(r.i));
      const main = `<section class="af-sec"><div class="af-sec-h"><h2>Review</h2>${q('Nothing is saved until you add. Fix problems here, or add and fix them later in the calendar.')}</div>
 <div class="row" style="gap:8px">${chip('all', 'All', c.all)}${chip('placed', 'With stays', c.placed)}${chip('emp', 'Employees only', c.emp)}${chip('prob', 'No room', c.conflict + c.nofit, 'warn')}${chip('need', 'Needs details', c.need, 'bad')}<span class="grow"></span>
  <button class="ck-row inl" type="button" data-act="afpair">${ck(E.pair)}Share rooms between opposite rotations</button><button class="ck-row inl" type="button" data-act="afteams">${ck(E.teams)}Keep teams together</button></div>
 ${E.revSel.size ? `<div class="fxbulk" style="border:1px solid var(--border);border-radius:8px"><span class="small"><b>${E.revSel.size} selected</b></span><button class="btn btn-s btn-sm" type="button" data-act="afrauto">Let Projera pick a room</button><button class="btn btn-s btn-sm" type="button" data-act="afremp">Make employees only</button><button class="btn btn-g btn-sm" type="button" data-act="afrclr">Clear</button></div>` : ''}
 <div class="aftw" style="max-height:calc(100vh - 360px)"><table class="aft"><thead><tr><th style="width:36px"><button class="qx" type="button" data-act="afrsall" aria-label="Select all">${ck(allSel)}</button></th><th>Employee</th><th>Team</th><th>Place</th><th>Stay</th><th>Status</th></tr></thead><tbody>${shown.map(r => `<tr class="${E.revSel.has(r.i) ? 'on' : ''}"><td><button class="qx" type="button" data-act="afrsel" data-i="${r.i}" aria-label="Select ${esc(r.name)}">${ck(E.revSel.has(r.i))}</button></td><td><b style="font-weight:500">${esc(r.name)}</b>${r.id ? `<span class="muted"> · ${esc(r.id)}</span>` : ''}</td><td class="muted">${esc(r.team)}</td><td>${plc(r)}</td><td>${stay(r)}</td><td>${stx(r)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Nothing here</td></tr>'}</tbody></table></div></section>`;
      const add = c.all - c.need;
      const ws = c.placed;
      return {
        main, act: 'afcommit', dis: !!c.need || !add, label: `Add ${add} ${add === 1 ? 'employee' : 'employees'}${ws && ws < add ? `, ${ws} with stays` : ''}`, note: c.need ? `<span style="color:var(--dan)">Fix ${c.need} ${c.need === 1 ? 'row' : 'rows'} that ${c.need === 1 ? 'needs' : 'need'} details first, or make them employees only.</span>` : (c.conflict + c.nofit) ? `${c.conflict + c.nofit} without a free room are added as employees only.` : ''
      };
    }
    return { main: '' };
  }
  function afDone() {
    const D = AF.done;
    if (D.kind === 'clean') {
      const ss = AF.c.session;
      return `<div class="af-done"><span class="af-done-i">${ic('check')}</span><h1>Routine added</h1><p class="muted">${ss.length} ${ss.length === 1 ? 'routine' : 'routines'} saved in this session</p><div class="af-st"><div class="af-st-c">${ss.map(x => `<div class="af-ck"><span class="cm${x.kind === 'deep' ? ' deep' : ''}" style="position:static;margin:0;width:16px;height:16px">${ic('clean', 's12')}</span><span class="af-fv">${esc(x.text)}</span><span class="muted small">${x.rooms} rooms</span></div>`).join('')}</div></div><div class="row" style="gap:8px;justify-content:center"><button class="btn btn-s" type="button" data-act="afclose">Go to calendar</button><button class="btn btn-p" type="button" data-act="afcagain">${ic('plus')}Add another routine</button></div></div>`;
    }
    return `<div class="af-done"><span class="af-done-i">${ic('check')}</span><h1>${D.total} ${D.total === 1 ? 'employee' : 'employees'} added</h1><div class="af-st"><div class="af-st-c"><span class="af-sh">Added</span><div class="af-ck">${ic('cal')}<span class="af-fv">With stays</span><b>${D.nSt}</b></div><div class="af-ck">${ic('user')}<span class="af-fv">Employees only, in No bedroom</span><b>${D.nEmp}</b></div><div class="af-ck">${ic('userp')}<span class="af-fv">New in Projera</span><b>${D.nNew}</b></div>${D.nUpd ? `<div class="af-ck">${ic('rot')}<span class="af-fv">Updated</span><b>${D.nUpd}</b></div>` : ''}</div>${D.places.length ? `<div class="af-st-c"><span class="af-sh">Placed in</span>${D.places.map(([k, n]) => `<div class="af-ck">${ic('cal')}<span class="af-fv">${esc(k)}</span><b>${n}</b></div>`).join('')}</div>` : ''}</div><div class="row" style="gap:8px;justify-content:center"><button class="btn btn-s" type="button" data-act="afgocal">Go to calendar</button><button class="btn btn-p" type="button" data-act="afagain">${ic('plus')}Add more</button></div></div>`;
  }
  function afCommit() {
    const E = AF.e;
    const rows = afPlan();
    if (rows.some(r => r.st === 'need'))
      return;
    snap();
    let nNew = 0, nUpd = 0, nSt = 0, nEmp = 0;
    const ids = [];
    const plc = {};
    for (const r of rows) {
      let emp = r.empId ? EMP(r.empId) : (r.exist || null);
      if (emp) {
        if (!r.empId) {
          if (E.upd) {
            if (r.phone)
              emp.phone = r.phone;
            if (r.team)
              emp.team = r.team;
          }
          nUpd++;
        }
      }
      else {
        emp = { id: nid('e'), name: r.name, no: r.id || ('EMP-' + String(100 + S.emps.length).padStart(5, '0')), team: r.team || '', phone: r.phone || '', added: true };
        S.emps.push(emp);
        nNew++;
      }
      if (r.st === 'ready' && r.bed) {
        const sid = r.type === 'rot' ? nid('r') : null;
        for (const [a, b] of r.segs) {
          const x = { id: nid('s'), emp: emp.id, bed: r.bed, s: a, e: b };
          if (sid) {
            x.series = sid;
            x.rp = r.rp.join('/');
          }
          S.stays.push(x);
          ids.push(x.id);
        }
        nSt++;
        const k = placeOf(r.bed);
        plc[k] = (plc[k] || 0) + 1;
      }
      else
        nEmp++;
    }
    save();
    AF.done = {
      kind: 'emp', total: rows.length, nNew, nUpd, nSt, nEmp, first: ids[0], places: Object.entries(plc)
    };
    AF.step = 'done';
    render();
    renderToolbar();
    renderAF();
  }
  function sampleCSV() {
    const H = ['Name', 'Employee ID', 'Phone', 'Team', 'Property', 'Room', 'Start', 'End', 'Rotation'];
    const F = D.sampleFile.firstNames, L = D.sampleFile.lastNames;
    let k = 0;
    const nm = () => {
      const a = k % 30, b = Math.floor(k / 30);
      k++;
      return F[a] + ' ' + L[(b + a * 7) % 30];
    };
    const id = () => 'EMP-' + String(2001 + k).padStart(5, '0');
    const ph = () => '9' + String(10000000 + ((k * 7919) % 89999999)).slice(1);
    const rows = [H];
    for (let i = 31; i <= 50; i++)
      rows.push([nm(), id(), ph(), 'Mek crew A', 'Pegasus camp', 'B' + i, '2.11.2026', '31.01.2027', '14/14']);
    for (let i = 0; i < 20; i++)
      rows.push([nm(), id(), ph(), 'Mek crew B', 'Pegasus camp, Rig B', '', '16.11.2026', '31.01.2027', '14/14']);
    for (let i = 0; i < 20; i++)
      rows.push([nm(), id(), ph(), 'Elektro Nord', 'Pegasus camp', '', '9.11.2026', '4.12.2026', '']);
    rows.push([nm(), id(), ph(), 'Site office', 'Framnesvn 117', '', '2.11.2026', '20.11.2026', '']);
    rows.push([nm(), id(), ph(), 'Site office', 'Kongens gt 33, Narvik', '103', '26.10.2026', '6.11.2026', '']);
    for (let i = 0; i < 4; i++)
      rows.push([nm(), id(), ph(), 'Rør Vest', 'Storgata 8, Narvik', '', '2.11.2026', '27.11.2026', '']);
    for (let i = 0; i < 10; i++)
      rows.push([nm(), id(), ph(), 'Stillas', '', 'A' + (12 + i), '2.11.2026', '13.11.2026', '']);
    for (let i = 0; i < 8; i++)
      rows.push([nm(), id(), ph(), 'Stillas', 'Pegasus camp', '', '2.11.2026', '', '']);
    for (let i = 0; i < 25; i++)
      rows.push([nm(), id(), ph(), i < 12 ? 'Betong' : '', '', '', '', '', '']);
    for (let i = 0; i < 4; i++) {
      const e = S.emps[i];
      rows.push([e.name, e.no, '4' + String(7000000 + i * 1113), '', '', '', '', '', '']);
    }
    rows.push([nm(), id(), '12345', '', '', '', '', '', '']);
    rows.push([nm(), id(), '555-01', '', '', '', '', '', '']);
    return rows;
  }
  /* --- cleaning flow --- */
  const CFREQ = [[0, 'One time'], [7, 'Every week'], [14, 'Every 2 weeks'], [21, 'Every 3 weeks'], ['m', 'Every month'], ['w', 'On set weekdays'], ['co', 'After each check-out']];
  function afcRule() {
    const C = AF.c;
    return { s: P(C.s) ?? 0, every: C.freq, days: C.days, until: P(C.until), kind: C.kind };
  }
  function afcValid() {
    const C = AF.c;
    if (P(C.s) == null)
      return 'Pick the first date.';
    if (C.freq === 'w' && !C.days.length)
      return 'Pick at least one weekday.';
    const u = P(C.until);
    if (u != null && u < P(C.s))
      return 'The last date must be after the first.';
    return '';
  }
  function afcCount() {
    const C = AF.c;
    const r = afcRule();
    const c = { ...r, rooms: [...C.sel], skipEmpty: C.skipEmpty, skip: [] };
    const s = r.s, e = s + 28;
    let n = 0;
    const by = {};
    for (const x of S.stays)
      (by[x.bed] = by[x.bed] || []).push(x);
    const base = c.every === 'co' ? null : cleanDays(c);
    for (const b of C.sel) {
      let ds;
      if (c.every === 'co') {
        ds = (by[b] || []).filter(x => x.e != null && x.e >= s).map(x => x.e);
      }
      else
        ds = base;
      if (c.skipEmpty)
        ds = ds.filter(d => OCC[b][d] || (d > 0 && OCC[b][d - 1]));
      n += ds.filter(d => d >= s && d < e).length;
    }
    return n;
  }
  function hasRoutine(b) {
    return S.cleans.some(c => c.every && cBeds(c).includes(b));
  }
  function afcSide() {
    const C = AF.c;
    const r = afcRule();
    const txt = ruleText({ ...r, every: C.freq });
    let h = `<span class="af-side-h">This routine</span><div class="af-shead"><span class="cm${C.kind === 'deep' ? ' deep' : ''}" style="position:static;margin:0;width:28px;height:28px">${ic('clean', 's14')}</span><div><div class="af-sname">${C.kind === 'deep' ? 'Deep clean' : 'Routine clean'}</div><div class="small muted">${esc(txt)}</div></div></div>
 <div class="afrs">${fact(ic('cal'), 'Rooms', C.sel.size)}${fact(ic('user'), 'Done by', esc(C.by))}${C.skipEmpty ? fact(ic('check'), 'Skips empty rooms', 'Yes') : ''}${C.sel.size ? fact(ic('clean'), 'Cleanings, first 4 weeks', afcCount(), 'ok') : ''}</div>`;
    if (C.session.length)
      h += `<span class="af-side-h" style="margin-top:8px">This session</span><div class="afrs">${C.session.map(x => fact(`<span class="cm${x.kind === 'deep' ? ' deep' : ''}" style="position:static;margin:0;width:14px;height:14px"></span>`, esc(x.text), x.rooms)).join('')}</div>`;
    return h;
  }
  function afcView(s) {
    const C = AF.c;
    if (s === 'what') {
      const err = afcValid();
      const main = `<section class="af-sec"><div class="af-sec-h"><h2>What and when</h2></div>
 <div class="fld"><span class="fl">Type</span><div class="ocards"><button type="button" class="ocard${C.kind === 'routine' ? ' on' : ''}" data-act="afckind" data-v="routine"><span class="cm" style="position:static;margin:0;width:20px;height:20px;flex-shrink:0">${ic('clean', 's12')}</span><span><b>Routine clean</b><span class="small muted">The regular clean. Light green in the calendar.</span></span></button><button type="button" class="ocard${C.kind === 'deep' ? ' on' : ''}" data-act="afckind" data-v="deep"><span class="cm deep" style="position:static;margin:0;width:20px;height:20px;flex-shrink:0">${ic('clean', 's12')}</span><span><b>Deep clean</b><span class="small muted">Thorough clean, less often. Dark green in the calendar.</span></span></button></div></div>
 <div class="fld"><span class="fl">How often</span><div class="rds v" role="radiogroup" aria-label="How often">${CFREQ.map(v => `<button type="button" class="rdo" data-act="afcfreq" data-v="${v[0]}"><span class="rd ${C.freq === v[0] ? 'on' : ''}"></span>${v[1]}${v[0] === 'co' ? '<span class="small muted">&nbsp;· follows the stays, cleans the day someone leaves</span>' : ''}</button>`).join('')}</div>
 ${C.freq === 'w' ? `<div class="wdc" role="group" aria-label="Weekdays">${DOW.map((d, i) => `<button type="button" class="${C.days.includes(i) ? 'on' : ''}" data-act="afcday" data-v="${i}" aria-pressed="${C.days.includes(i)}">${d}</button>`).join('')}</div>` : ''}</div>
 <div class="fgrid"><div class="fld"><span class="fl">${C.freq === 'co' ? 'From' : C.freq === 0 ? 'Date' : 'First cleaning'}</span><div class="in">${ic('cal')}<input id="afc-s" data-dp value="${esc(C.s)}" aria-label="First date"></div></div>${C.freq !== 0 ? `<div class="fld"><span class="fl">Last date <span class="opt">Optional</span></span><div class="in">${ic('cal')}<input id="afc-u" data-dp data-opt="1" value="${esc(C.until)}" placeholder="No end" aria-label="Last date"></div></div>` : '<div></div>'}</div>
 <div class="fld" style="max-width:360px"><label class="fl" for="afc-by">Done by</label><div class="in"><select id="afc-by">${SUPPLIERS.map(x => `<option${x === C.by ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div></div>
 ${err ? `<div class="small" style="color:var(--dan)">${esc(err)}</div>` : ''}</section>`;
      return { main, dis: !!err };
    }
    if (s === 'where') {
      const tri = ids => {
        const n = ids.filter(b => C.sel.has(b)).length;
        return n === 0 ? ck(false) : n === ids.length ? ck(true) : `<span class="cb on">${ic('minus')}</span>`;
      };
      const groupRow = (g, d) => {
        const ids = GB[g];
        const n = ids.filter(b => C.sel.has(b)).length;
        const G = GROUPS[g];
        const op = C.open.has(g);
        const hr = ids.some(hasRoutine);
        return `<div class="tr-g" style="padding-left:${12 + d * 24}px"><button class="chev${op ? '' : ' c'}" type="button" data-act="afcopen" data-g="${g}" aria-expanded="${op}" aria-label="${op ? 'Hide' : 'Show'} rooms in ${esc(G.name)}">${ic('down', 's14')}</button><button class="qx" type="button" data-act="afcg" data-g="${g}" aria-label="Select all in ${esc(G.name)}">${tri(ids)}</button>${tyIc(G.type)}<b style="font-weight:600">${esc(G.name)}</b><span class="muted small">${n} of ${ids.length}</span>${hr ? '<span class="small" style="color:#218358;margin-left:auto">Has a routine</span>' : ''}</div>`;
      };
      const roomsRow = g => `<div class="tr-rooms" style="padding-left:${GROUPS[g].rig ? 92 : 68}px">${GB[g].map(b => `<button type="button" class="rc${C.sel.has(b) ? ' on' : ''}" data-act="afcb" data-b="${b}" aria-pressed="${C.sel.has(b)}" title="${esc(BEDS[b].full)}${hasRoutine(b) ? ', has a routine' : ''}">${esc(BEDS[b].type === 'camp' ? BEDS[b].label : BEDS[b].type === 'hotel' ? BEDS[b].label.replace('Room ', '').replace(', bed ', '·') : BEDS[b].label.replace('Bedroom ', 'B'))}${hasRoutine(b) ? '<i class="hrd"></i>' : ''}</button>`).join('')}</div>`;
      let tree = '';
      for (const p of PROPS) {
        if (p.type !== 'camp') {
          tree += groupRow(p.id, 0);
          if (C.open.has(p.id))
            tree += roomsRow(p.id);
        }
        else {
          tree += groupRow(p.id, 0);
          if (C.open.has(p.id))
            for (const r of p.rigs) {
              tree += groupRow(r.id, 1);
              if (C.open.has(r.id))
                tree += roomsRow(r.id);
            }
        }
      }
      const s0 = P(C.s);
      const main = `<section class="af-sec"><div class="af-sec-h"><h2>Where</h2>${q('Pick whole properties or rigs, or open them and pick single rooms. A green dot means the room already has a routine.')}</div>
 <div class="row" style="gap:8px"><button class="btn btn-s btn-sm" type="button" data-act="afcall">All rooms</button><button class="btn btn-s btn-sm" type="button" data-act="afcnone"${C.sel.size ? '' : ' disabled'}>Clear</button><button class="btn btn-s btn-sm" type="button" data-act="afcocc"${s0 == null ? ' disabled' : ''}>Only rooms with someone staying on ${s0 != null ? fmtS(s0) : 'the first date'}</button><span class="grow"></span><label class="in" style="width:260px">${ic('search')}<input id="afc-range" value="${esc(C.range)}" placeholder="Add rooms, e.g. A01-A20 or 101-103"></label><button class="btn btn-s btn-sm" type="button" data-act="afcrange">Add</button></div>
 <div class="small muted">${C.sel.size} ${C.sel.size === 1 ? 'room' : 'rooms'} selected</div>
 <div class="elist tree" style="max-height:none">${tree}</div></section>`;
      return { main, dis: !C.sel.size };
    }
    if (s === 'rules') {
      const main = `<section class="af-sec"><div class="af-sec-h"><h2>Rules</h2><span class="opt small" style="color:var(--fg-subtle)">Optional</span></div>
 <button class="ck-row" type="button" data-act="afcskip" style="border:1px solid var(--border);border-radius:8px">${ck(C.skipEmpty)}<span class="t"><b style="font-weight:500">Skip the date when the room is empty</b><span>No cleaning when nobody stayed the night before or stays that night. Saves cleanings on rotations.</span></span></button>
 ${C.freq === 'co' ? `<div class="note warn" style="background:var(--bg-subtle);border-color:var(--border);color:var(--fg)">${ic('rot')}<span>After each check-out follows the stays. When a stay moves, its cleaning moves with it.</span></div>` : ''}</section>`;
      return { main };
    }
    if (s === 'review') {
      const r = afcRule();
      const pl = {};
      for (const b of C.sel) {
        const k = placeOf(b);
        pl[k] = (pl[k] || 0) + 1;
      }
      const main = `<section class="af-sec"><div class="af-sec-h"><h2>Review</h2></div>
 <div class="fxb"><div class="fxh"><span class="cm${C.kind === 'deep' ? ' deep' : ''}" style="position:static;margin:0;width:18px;height:18px">${ic('clean', 's12')}</span><b>${C.kind === 'deep' ? 'Deep clean' : 'Routine clean'}</b><span class="muted small">${esc(ruleText({ ...r, every: C.freq }))}</span></div>
  <div class="afrs" style="padding:0 16px 12px">${Object.entries(pl).map(([k, n]) => fact(ic('cal'), esc(k), n + ' ' + (n === 1 ? 'room' : 'rooms'))).join('')}${fact(ic('user'), 'Done by', esc(C.by))}${fact(ic('clean'), 'Cleanings in the first 4 weeks', afcCount(), 'ok')}${C.skipEmpty ? fact(ic('check'), 'Skips empty rooms', 'Yes') : ''}</div></div>
 <div class="small muted">Rooms can have more than one routine, for example a weekly routine clean and a monthly deep clean. Add the next one after this.</div></section>`;
      return { main, act: 'afcsave', label: 'Add routine' };
    }
    return { main: '' };
  }
  function afcSave() {
    const C = AF.c;
    const r = afcRule();
    snap();
    const rooms = [...C.sel];
    let c = {
      id: nid('c'), s: r.s, every: C.freq, days: C.freq === 'w' ? C.days.slice() : undefined, until: r.until, kind: C.kind, by: C.by, skipEmpty: C.skipEmpty, skip: []
    };
    const g = Object.keys(GB).find(k => GB[k].length === rooms.length && GB[k].every(b => C.sel.has(b)));
    if (g)
      c.target = g;
    else
      c.rooms = rooms;
    S.cleans.push(c);
    save();
    C.session.push({ kind: C.kind, text: (C.kind === 'deep' ? 'Deep clean, ' : 'Routine, ') + ruleText(c).charAt(0).toLowerCase() + ruleText(c).slice(1), rooms: rooms.length });
    AF.done = { kind: 'clean' };
    AF.step = 'done';
    render();
    renderAF();
  }
  function afcRange() {
    const C = AF.c;
    const t = C.range.trim().toUpperCase().replace(/\s/g, '');
    const m = /^([A-C]?)(\d{1,3})-([A-C]?)(\d{1,3})$/.exec(t);
    if (!m) {
      toast('Write a range like A01-A20 or 101-103', false);
      return;
    }
    const L = m[1] || m[3];
    const a = +m[2], b = +m[4];
    let n = 0;
    for (const id of BEDORDER) {
      const B = BEDS[id];
      if (L) {
        if (B.type === 'camp' && B.label[0] === L) {
          const k = +B.label.slice(1);
          if (k >= a && k <= b) {
            C.sel.add(id);
            n++;
          }
        }
      }
      else if (B.type === 'hotel') {
        const k = +(B.row.match(/\d+/) || [0])[0];
        if (k >= a && k <= b) {
          C.sel.add(id);
          n++;
        }
      }
    }
    if (L)
      C.open.add('peg'), C.open.add('r' + L);
    else
      C.open.add('sca');
    toast(n ? `Added ${n} rooms` : 'No rooms match that range', false);
    renderAF();
  }
  /* --- AF events --- */
  AFL.addEventListener('click', e => {
    const a = e.target.closest('[data-act]');
    if (!a || !AF)
      return;
    const act = a.dataset.act, v = a.dataset.v;
    const E = AF.e, C = AF.c;
    switch (act) {
      case 'afclose':
        closeAF();
        break;
      case 'afgocal': {
        const f = AF.done && AF.done.first;
        closeAF(f);
        if (f)
          jump(f);
        break;
      }
      case 'afagain':
        AF.e = null;
        AF.flow = null;
        AF.step = 'type';
        AF.reached = new Set(['type']);
        AF.done = null;
        afStart('emp');
        afGo('who');
        break;
      case 'afcagain': {
        const by = C.by;
        AF.c = null;
        afStart('clean');
        AF.c.by = by;
        AF.c.session = C.session;
        AF.done = null;
        AF.reached = new Set(['type', 'what']);
        afGo('what');
        break;
      }
      case 'aftype':
        afStart(v);
        AF.reached = new Set(['type']);
        afNext();
        break;
      case 'afnext':
        afNext();
        break;
      case 'afback':
        afBack();
        break;
      case 'afgo':
        afGo(v);
        break;
      case 'afsrc':
        E.src = v;
        afBuild();
        renderAF();
        break;
      case 'affclr':
        E.file = null;
        E.rows = [];
        E.headers = [];
        E.data = [];
        renderAF();
        break;
      case 'afsample':
        afLoad(D.sampleFile.name, sampleCSV());
        renderAF();
        break;
      case 'afcopyh': {
        const t = ['Name', 'Employee ID', 'Phone', 'Team', 'Property', 'Room', 'Bedroom', 'Start', 'End', 'Rotation'].join('\t');
        try {
          navigator.clipboard.writeText(t).then(() => toast('Header row copied. Paste it into row 1 in Excel.', false), () => toast(t, false));
        }
        catch (_) {
          toast(t, false);
        }
        break;
      }
      case 'afpview':
        E.pickView = v;
        renderAF();
        break;
      case 'afptog': {
        const i = E.pick.indexOf(a.dataset.emp);
        if (i < 0)
          E.pick.push(a.dataset.emp);
        else
          E.pick.splice(i, 1);
        afBuild();
        renderAF();
        break;
      }
      case 'afpteam': {
        const ids = S.emps.filter(x => x.team === a.dataset.team).map(x => x.id);
        const all = ids.every(i => E.pick.includes(i));
        E.pick = all ? E.pick.filter(i => !ids.includes(i)) : E.pick.concat(ids.filter(i => !E.pick.includes(i)));
        afBuild();
        renderAF();
        break;
      }
      case 'afpclr':
        E.pick = [];
        afBuild();
        renderAF();
        break;
      case 'afpmok': {
        const k = a.dataset.k;
        const sel = AFL.querySelector(`select[data-afpm="${CSS.escape(k)}"]`);
        if (sel && sel.value) {
          E.placeMap[k] = { g: sel.value, ok: true };
          renderAF();
        }
        break;
      }
      case 'afbtype':
        E.bulk.type = v;
        renderAF();
        break;
      case 'afbsel': {
        const i = +a.dataset.i;
        E.fixSel.has(i) ? E.fixSel.delete(i) : E.fixSel.add(i);
        renderAF();
        break;
      }
      case 'afbsall': {
        const need = afFixInfo().need;
        const all = need.every(r => E.fixSel.has(r.i));
        for (const r of need)
          all ? E.fixSel.delete(r.i) : E.fixSel.add(r.i);
        renderAF();
        break;
      }
      case 'afbapply': {
        const B = E.bulk;
        const s = P(B.s);
        if (s == null) {
          toast('Pick a start date first', false);
          break;
        }
        const o = { s };
        if (B.g)
          o.g = B.g;
        o.type = B.type;
        if (B.type === 'single') {
          const e2 = P(B.e);
          if (e2 == null || e2 <= s) {
            toast('Pick an end date after the start', false);
            break;
          }
          o.e = e2;
        }
        else {
          o.rp = rpParse(B.rp);
          o.until = P(B.until);
        }
        for (const i of E.fixSel)
          E.over[i] = { ...(E.over[i] || {}), ...o };
        const n = E.fixSel.size;
        E.fixSel.clear();
        renderAF();
        toast(`Applied to ${n} rows`, false);
        break;
      }
      case 'afbemp': {
        for (const i of E.fixSel)
          E.over[i] = { empOnly: true };
        const n = E.fixSel.size;
        E.fixSel.clear();
        renderAF();
        toast(`${n} rows will be employees only`, false);
        break;
      }
      case 'afupd':
        E.upd = !E.upd;
        renderAF();
        break;
      case 'afplon':
        E.place.on = v === '1';
        renderAF();
        break;
      case 'afplg': {
        const g = a.dataset.g, i = E.place.gs.indexOf(g);
        if (i < 0)
          E.place.gs.push(g);
        else
          E.place.gs.splice(i, 1);
        renderAF();
        break;
      }
      case 'afpltype':
        E.place.type = v;
        renderAF();
        break;
      case 'afplalt':
        E.place.alt = !E.place.alt;
        renderAF();
        break;
      case 'affilt':
        E.filter = v;
        renderAF();
        break;
      case 'afpair':
        E.pair = !E.pair;
        renderAF();
        break;
      case 'afteams':
        E.teams = !E.teams;
        renderAF();
        break;
      case 'afrsel': {
        const i = +a.dataset.i;
        E.revSel.has(i) ? E.revSel.delete(i) : E.revSel.add(i);
        renderAF();
        break;
      }
      case 'afrsall': {
        const f = E.filter;
        const shown = AF.plan.filter(r => f === 'all' || (f === 'placed' ? r.st === 'ready' : f === 'prob' ? (r.st === 'conflict' || r.st === 'nofit') : r.st === f));
        const all = shown.every(r => E.revSel.has(r.i));
        for (const r of shown)
          all ? E.revSel.delete(r.i) : E.revSel.add(r.i);
        renderAF();
        break;
      }
      case 'afrauto': {
        for (const i of E.revSel)
          E.over[i] = { ...(E.over[i] || {}), bed: 'auto' };
        E.revSel.clear();
        renderAF();
        break;
      }
      case 'afremp': {
        for (const i of E.revSel)
          E.over[i] = { empOnly: true };
        E.revSel.clear();
        renderAF();
        break;
      }
      case 'afrclr':
        E.revSel.clear();
        renderAF();
        break;
      case 'afcommit':
        afCommit();
        break;
      case 'afckind':
        C.kind = v;
        renderAF();
        break;
      case 'afcfreq':
        C.freq = /^\d+$/.test(v) ? +v : v;
        renderAF();
        break;
      case 'afcday': {
        const d = +v, i = C.days.indexOf(d);
        if (i < 0)
          C.days.push(d);
        else
          C.days.splice(i, 1);
        C.days.sort();
        renderAF();
        break;
      }
      case 'afcopen': {
        const g = a.dataset.g;
        C.open.has(g) ? C.open.delete(g) : C.open.add(g);
        renderAF();
        break;
      }
      case 'afcg': {
        const ids = GB[a.dataset.g];
        const all = ids.every(b => C.sel.has(b));
        for (const b of ids)
          all ? C.sel.delete(b) : C.sel.add(b);
        renderAF();
        break;
      }
      case 'afcb': {
        const b = a.dataset.b;
        C.sel.has(b) ? C.sel.delete(b) : C.sel.add(b);
        renderAF();
        break;
      }
      case 'afcall':
        for (const b of BEDORDER)
          C.sel.add(b);
        renderAF();
        break;
      case 'afcnone':
        C.sel.clear();
        renderAF();
        break;
      case 'afcocc': {
        const s = P(C.s);
        for (const b of [...C.sel])
          if (!OCC[b][s])
            C.sel.delete(b);
        if (!C.sel.size)
          for (const b of BEDORDER)
            if (OCC[b][s])
              C.sel.add(b);
        renderAF();
        break;
      }
      case 'afcrange':
        afcRange();
        break;
      case 'afcskip':
        C.skipEmpty = !C.skipEmpty;
        renderAF();
        break;
      case 'afcsave':
        afcSave();
        break;
    }
  });
  AFL.addEventListener('input', e => {
    if (!AF)
      return;
    const t = e.target;
    const E = AF.e, C = AF.c;
    if (t.id === 'afpq') {
      E.pickQ = t.value;
      const pos = t.selectionStart;
      renderAF();
      const n = $('afpq');
      if (n) {
        n.focus();
        try {
          n.setSelectionRange(pos, pos);
        }
        catch (_) {
        }
      }
      return;
    }
    if (t.id === 'afc-range') {
      C.range = t.value;
      return;
    }
    if (t.id === 'afpl-on' || t.id === 'afpl-off') {
      E.place[t.id === 'afpl-on' ? 'on' : 'off'] = +t.value;
      return;
    }
  });
  AFL.addEventListener('change', e => {
    if (!AF)
      return;
    const t = e.target;
    const E = AF.e, C = AF.c;
    if (t.id === 'afile' && t.files && t.files[0]) {
      const f = t.files[0];
      if (/\.xlsx?$/i.test(f.name)) {
        f.arrayBuffer().then(buf => loadXLSX().then(X => {
          const wb = X.read(buf, { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          afLoad(f.name, X.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' }));
          renderAF();
        })).catch(err => {
          E.err = 'Could not read the Excel file. Save it as CSV and try again.';
          renderAF();
        });
      }
      else
        f.text().then(tx => {
          afLoad(f.name, parseCSV(tx));
          renderAF();
        });
      return;
    }
    if (t.dataset.afmap != null) {
      E.map[+t.dataset.afmap] = t.value;
      afBuild();
      renderAF();
      return;
    }
    if (t.dataset.afpm != null) {
      E.placeMap[t.dataset.afpm] = t.value ? { g: t.value, ok: false } : undefined;
      if (!t.value)
        delete E.placeMap[t.dataset.afpm];
      renderAF();
      return;
    }
    if (t.dataset.afrm != null) {
      if (t.value)
        E.roomMap[t.dataset.afrm] = t.value;
      renderAF();
      return;
    }
    const map = {
      'afb-g': ['bulk', 'g'], 'afb-s': ['bulk', 's'], 'afb-e': ['bulk', 'e'], 'afb-rp': ['bulk', 'rp'], 'afb-u': ['bulk', 'until'], 'afpl-s': ['place', 's'], 'afpl-e': ['place', 'e'], 'afpl-rp': ['place', 'rp'], 'afpl-u': ['place', 'until']
    };
    if (map[t.id]) {
      E[map[t.id][0]][map[t.id][1]] = t.value;
      renderAF();
      return;
    }
    if (t.id === 'afc-s') {
      C.s = t.value;
      renderAF();
      return;
    }
    if (t.id === 'afc-u') {
      C.until = t.value;
      renderAF();
      return;
    }
    if (t.id === 'afc-by') {
      C.by = t.value;
      renderAF();
      return;
    }
  });
  AFL.addEventListener('dragover', e => {
    if (e.target.closest('.drop')) {
      e.preventDefault();
      e.target.closest('.drop').classList.add('hov');
    }
  });
  AFL.addEventListener('dragleave', e => {
    const d = e.target.closest('.drop');
    if (d)
      d.classList.remove('hov');
  });
  AFL.addEventListener('drop', e => {
    const d = e.target.closest('.drop');
    if (!d)
      return;
    e.preventDefault();
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f)
      return;
    const inp = $('afile');
    const dtf = new DataTransfer();
    dtf.items.add(f);
    inp.files = dtf.files;
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  });
  /* ---------- shared helpers (09.11.2026) ---------- */
  function hl(text, qq) {
    const s = String(text == null ? '' : text);
    const t = fold(qq).trim();
    if (!t)
      return esc(s);
    let f = '';
    const map = [];
    for (let i = 0; i < s.length; i++) {
      const c = fold(s[i]);
      for (let j = 0; j < c.length; j++)
        map.push(i);
      f += c;
    }
    const k = f.indexOf(t);
    if (k < 0)
      return esc(s);
    const a = map[k], b = map[k + t.length - 1] + 1;
    return esc(s.slice(0, a)) + '<b>' + esc(s.slice(a, b)) + '</b>' + esc(s.slice(b));
  }
  /* The stay to show for an employee: tonight's, else the next one. None means Standby: "No stay". */
  function empStay(id) {
    const a = S.stays.filter(x => x.emp === id && (x.e == null || x.e > TODAY));
    if (!a.length)
      return null;
    return a.find(x => x.s <= TODAY) || a.sort((p, q) => p.s - q.s)[0];
  }
  function stayWhen(st) {
    return st.s <= TODAY ? (st.e == null ? 'Now, Open end' : 'Now to ' + fmtS(st.e)) : 'From ' + fmtS(st.s);
  }
  function emptyEmps(text) {
    return `<div class="empty"><span class="tile">${ic('user')}</span><h3>No employees yet</h3><p class="sub">${esc(text)}</p><div class="row"><button class="btn btn-p btn-sm" type="button" data-act="esaddemp">${ic('userp', 's14')}Add employees</button></div></div>`;
  }
  /* ---------- calendar find: result list (09.11.2026) ----------
   Several matches show a list under the box. A team filters the grid to its members (chip in the box).
   An employee jumps to their stay; a Standby employee shows "No stay" and starts placing. */
  UI.flist = [];
  function findItems() {
    if (!UI.fopen || !UI.q)
      return null;
    const t = fold(UI.q);
    const tm = {};
    for (const e of S.emps)
      if (e.team)
        tm[e.team] = (tm[e.team] || 0) + 1;
    const teams = UI.team ? [] : Object.keys(tm).filter(k => fold(k).includes(t)).sort((a, b) => a.localeCompare(b, 'nb')).map(k => ({ k: 't:' + k, name: k, n: tm[k] }));
    const emps = S.emps.filter(e => (!UI.team || e.team === UI.team) && fold(e.name + ' ' + e.no).includes(t)).sort((a, b) => a.name.localeCompare(b.name, 'nb')).map(e => ({ k: 'e:' + e.id, e, st: empStay(e.id) }));
    return { teams, emps };
  }
  function updFind() {
    const el = $('fdd');
    if (!el)
      return;
    const r = findItems();
    const n = r ? r.teams.length + r.emps.length : 0;
    const show = n > 1 || (n === 1 && r.emps.length === 1 && !r.emps[0].st);
    if (!show) {
      el.hidden = true;
      el.innerHTML = '';
      UI.flist = [];
      return;
    }
    const T = r.teams.slice(0, 4), E = r.emps.slice(0, 8);
    UI.flist = [...T, ...E];
    if (UI.fi >= UI.flist.length)
      UI.fi = UI.flist.length - 1;
    let i = 0, h = '';
    if (T.length)
      h += `<div class="mh">Teams</div>` + T.map(o => `<button type="button" class="mi${i === UI.fi ? ' on' : ''}" role="option" aria-selected="${i === UI.fi}" data-act="fpick" data-k="${esc(o.k)}" data-i="${i++}"><span class="tav" style="--tc:${TCOL(o.name)}">${ic('team', 's12')}</span><span class="ell">${hl(o.name, UI.q)}</span><span class="k">${o.n} ${o.n === 1 ? 'member' : 'members'}</span></button>`).join('');
    if (E.length)
      h += `<div class="mh">Employees</div>` + E.map(o => `<button type="button" class="mi two${i === UI.fi ? ' on' : ''}" role="option" aria-selected="${i === UI.fi}" data-act="fpick" data-k="${esc(o.k)}" data-i="${i++}">${avatar(o.e)}<span class="mt"><span>${hl(o.e.name, UI.q)}</span><span class="ms">${o.st ? esc(bedLbl(o.st.bed) + ', ' + placeOf(o.st.bed)) : esc(o.e.no + (o.e.team ? ' · ' + o.e.team : ''))}</span></span>${o.st ? `<span class="k">${esc(stayWhen(o.st))}</span>` : '<span class="fns">No stay</span>'}</button>`).join('');
    if (r.emps.length > E.length)
      h += `<div class="mh fmore">${r.emps.length - E.length} more, type to narrow</div>`;
    el.innerHTML = h;
    el.hidden = false;
  }
  function findPick(k) {
    if (!k)
      return;
    UI.fopen = false;
    UI.fi = -1;
    if (k.startsWith('t:')) {
      UI.team = k.slice(2);
      UI.q = '';
      render();
      renderToolbar();
      cal.scrollTop = 0;
      return;
    }
    const e = EMP(k.slice(2));
    if (!e)
      return;
    const st = empStay(e.id);
    if (!st) {
      UI.q = '';
      render();
      renderToolbar();
      UI.placing = e.id;
      renderBanner();
      return;
    }
    UI.q = e.name;
    render();
    renderToolbar();
    jump(st.id);
  }
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'qin')
      return;
    const el = $('fdd');
    if (!el || el.hidden || !UI.flist.length)
      return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopImmediatePropagation();
      const n = UI.flist.length;
      UI.fi = e.key === 'ArrowDown' ? Math.min(n - 1, UI.fi + 1) : Math.max(-1, UI.fi - 1);
      updFind();
      const on = el.querySelector('.mi.on');
      if (on)
        on.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key === 'Enter' && UI.fi >= 0) {
      e.preventDefault();
      e.stopImmediatePropagation();
      findPick(UI.flist[UI.fi].k);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      UI.fopen = false;
      updFind();
    }
  }, true);
  document.addEventListener('focusin', e => {
    if (e.target.id === 'qin' && !UI.fopen) {
      UI.fopen = true;
      UI.fi = -1;
      updFind();
    }
  });
  document.addEventListener('focusout', e => {
    if (e.target.id === 'qin')
      setTimeout(() => {
        const a = document.activeElement;
        if (a && a.id === 'qin')
          return;
        if (UI.fopen) {
          UI.fopen = false;
          updFind();
        }
      }, 150);
  });
  document.addEventListener('pointerdown', e => {
    if (e.target.closest && e.target.closest('.fdd'))
      e.preventDefault();
  }, true);
  /* ---------- Search, Command K: the same overlay as Projera (09.11.2026) ----------
   640 px dialog near the top. Groups: Projects, Properties (with rigs and rooms), Employees, Teams, Cars, Suppliers, Requests, Actions.
   5 per group, "See all" after that. Empty box: recent records and common actions. Cars, suppliers, requests and other projects are mock rows. */
  const GSD = D.search;
  let GS = null, GS_RECENT = null;
  function gsItem(k) {
    const x = k.indexOf(':'), p = k.slice(0, x), id = k.slice(x + 1);
    const np = UI.demo === 'props';
    if (p === 'e') {
      const e = EMP(id);
      if (!e)
        return null;
      const st = np ? null : empStay(e.id);
      return { k, ic: `${avatar(e)}`, name: e.name, sub: [e.no, e.team, st ? placeOf(st.bed) : 'No stay'].filter(Boolean).join(' · ') };
    }
    if (p === 'p') {
      if (np)
        return null;
      const G = GROUPS[id];
      if (!G)
        return null;
      const ids = GB[id];
      let oc = 0;
      for (const b of ids)
        if (OCC[b][TODAY])
          oc++;
      const sub = G.rig ? `Rig · ${oc} / ${ids.length} rooms` : G.type === 'camp' ? `Camp · ${oc} / ${ids.length} rooms` : G.type === 'hotel' ? `Hotel · ${oc} / ${ids.length} beds` : `${(PADDR[id] || '').split(', ')[1] || 'Apartment'} · ${oc} / ${ids.length} bedrooms`;
      return { k, ic: tyIc(G.type), name: G.rig ? G.name + ', ' + G.prop.name : G.name, sub };
    }
    if (p === 'b') {
      if (np)
        return null;
      const B = BEDS[id];
      if (!B)
        return null;
      let sub;
      if (B.hroom) {
        const u = GB[B.hroom.id];
        sub = `${u.filter(b => !OCC[b][TODAY]).length} of ${u.length} beds free tonight`;
      }
      else {
        const w = S.stays.find(z => z.bed === id && z.s <= TODAY && (z.e == null || z.e > TODAY));
        sub = w ? EMP(w.emp).name : 'Free tonight';
      }
      return { k, ic: tyIc(B.type), name: (B.hroom ? B.hroom.name : 'Room ' + B.label) + ', ' + (B.rig ? B.rig.name + ', ' : '') + B.prop.name, sub };
    }
    if (p === 't') {
      const n = S.emps.filter(e => e.team === id).length;
      if (!n)
        return null;
      return { k, ic: `<span class="tav" style="--tc:${TCOL(id)}">${ic('team', 's12')}</span>`, name: id, sub: n + ' ' + (n === 1 ? 'member' : 'members') };
    }
    const src = { j: GSD.projects, c: GSD.cars, s: GSD.suppliers, r: GSD.requests, a: GSD.actions }[p];
    if (!src)
      return null;
    const o = src.find(z => z.id === id);
    if (!o)
      return null;
    return { k, ic: { j: ic('proj'), c: ic('car'), s: ic('provider'), r: ic('request') }[p] || ic(o.icon), name: o.name, sub: o.sub };
  }
  function gsBuild() {
    const t = fold(GS.q).trim();
    const m = s => fold(s).includes(t);
    const G = [];
    const np = UI.demo === 'props';
    if (!t) {
      const rec = GS_RECENT.map(gsItem).filter(Boolean).slice(0, 5);
      if (rec.length)
        G.push(['Recent', rec]);
      G.push(['Actions', ['addemp', 'addprop', 'req', 'addclean'].map(a => gsItem('a:' + a))]);
      return G;
    }
    const grp = (title, list, word) => {
      list = list.filter(Boolean);
      if (!list.length)
        return;
      G.push([title, list.slice(0, 5), list.length > 5 ? { more: true, name: `See all ${list.length} ${word}` } : null]);
    };
    grp('Projects', GSD.projects.filter(o => m(o.name)).map(o => gsItem('j:' + o.id)), 'projects');
    const gids = np ? [] : [...PROPS.map(p => p.id), ...PROPS.filter(p => p.rigs).flatMap(p => p.rigs.map(r => r.id))].filter(g => {
      const Gr = GROUPS[g];
      return m(Gr.name + ' ' + (Gr.rig ? Gr.prop.name : '') + ' ' + (PADDR[Gr.prop.id] || ''));
    });
    const rooms = np || t.length < 2 ? [] : BEDORDER.filter(b => {
      const B = BEDS[b];
      if (B.hroom)
        return GB[B.hroom.id][0] === b && (fold(B.hroom.name).startsWith(t) || fold(B.hroom.name.replace('Room ', '')).startsWith(t));
      return B.type === 'camp' && (fold(B.label).startsWith(t) || fold('room ' + B.label).startsWith(t));
    });
    grp('Properties', [...gids.map(g => gsItem('p:' + g)), ...rooms.map(b => gsItem('b:' + b))], 'places');
    grp('Employees', S.emps.filter(e => m(e.name + ' ' + e.no)).sort((a, b) => a.name.localeCompare(b.name, 'nb')).map(e => gsItem('e:' + e.id)), 'employees');
    grp('Teams', [...new Set(S.emps.map(e => e.team).filter(Boolean))].filter(m).sort((a, b) => a.localeCompare(b, 'nb')).map(n => gsItem('t:' + n)), 'teams');
    grp('Cars', GSD.cars.filter(o => m(o.name + ' ' + o.sub)).map(o => gsItem('c:' + o.id)), 'cars');
    grp('Suppliers', GSD.suppliers.filter(o => m(o.name)).map(o => gsItem('s:' + o.id)), 'suppliers');
    grp('Requests', GSD.requests.filter(o => m(o.name + ' ' + o.sub)).map(o => gsItem('r:' + o.id)), 'requests');
    grp('Actions', GSD.actions.filter(o => m(o.name)).map(o => gsItem('a:' + o.id)), 'actions');
    return G;
  }
  function gsRender() {
    const G = gsBuild();
    GS.items = [];
    for (const [, list, more] of G) {
      GS.items.push(...list);
      if (more)
        GS.items.push(more);
    }
    if (GS.i >= GS.items.length)
      GS.i = Math.max(0, GS.items.length - 1);
    let h = '', i = 0;
    for (const [title, list, more] of G) {
      h += `<div class="mgrp">${title}</div>`;
      for (const it of list) {
        h += `<button type="button" class="mi${i === GS.i ? ' is-h' : ''}" role="option" aria-selected="${i === GS.i}" data-gi="${i}">${it.ic}<span class="ell">${hl(it.name, GS.q)}</span><span class="k">${esc(it.sub)}</span></button>`;
        i++;
      }
      if (more) {
        h += `<button type="button" class="mi cmd-more${i === GS.i ? ' is-h' : ''}" role="option" aria-selected="${i === GS.i}" data-gi="${i}">${esc(more.name)}</button>`;
        i++;
      }
    }
    if (!i)
      h = `<div class="gsnone">Nothing matches “${esc(GS.q.trim())}”</div>`;
    const r = $('gsres');
    r.innerHTML = h;
    r.scrollTop = 0;
  }
  function gsMark() {
    const r = $('gsres');
    if (!r)
      return;
    r.querySelectorAll('[data-gi]').forEach(b => {
      const on = +b.dataset.gi === GS.i;
      b.classList.toggle('is-h', on);
      b.setAttribute('aria-selected', on);
    });
    const on = r.querySelector('.is-h');
    if (on)
      on.scrollIntoView({ block: 'nearest' });
  }
  function openGS() {
    if (GS) {
      const i = $('gsq');
      if (i)
        i.focus();
      return;
    }
    closePop();
    if (DPS)
      closeDP();
    if (UI.menu) {
      UI.menu = null;
      renderToolbar();
    }
    UI.fopen = false;
    updFind();
    hideTip();
    if (!GS_RECENT) {
      const sm = S.emps.find(e => e.name === 'Simon Marshall');
      GS_RECENT = [sm ? 'e:' + sm.id : '', 'p:ytt', 't:Team Nord', 'c:c1'].filter(Boolean);
    }
    GS = { q: '', i: 0, items: [], back: document.activeElement };
    const w = document.createElement('div');
    w.id = 'gsw';
    w.className = 'gs-wrap';
    w.innerHTML = `<div class="gs-scrim" data-gsx="1"></div><div class="gs" role="dialog" aria-modal="true" aria-label="Search"><div class="gsq">${ic('search')}<input id="gsq" placeholder="Search projects, properties, employees, teams, cars, suppliers, requests…" autocomplete="off" spellcheck="false" aria-label="Search" aria-controls="gsres"><span class="kbd">Esc</span></div><div class="res" id="gsres" role="listbox" aria-label="Results"></div><div class="gsf"><span class="kbd">↑</span><span class="kbd">↓</span><span>to move</span><span class="kbd">↵</span><span>to open</span><span class="grow"></span><span>Searches every project you can see</span></div></div>`;
    document.body.appendChild(w);
    w.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target.closest('[data-gsx]')) {
        closeGS();
        return;
      }
      const b = e.target.closest('[data-gi]');
      if (b)
        gsOpen(GS.items[+b.dataset.gi]);
    });
    w.addEventListener('pointerdown', e => {
      if (e.target.closest('[data-gi]'))
        e.preventDefault();
    });
    w.addEventListener('pointermove', e => {
      const b = e.target.closest('[data-gi]');
      if (b && +b.dataset.gi !== GS.i) {
        GS.i = +b.dataset.gi;
        gsMark();
      }
    });
    w.addEventListener('input', e => {
      if (e.target.id === 'gsq') {
        GS.q = e.target.value;
        GS.i = 0;
        gsRender();
      }
    });
    gsRender();
    $('gsq').focus();
  }
  function closeGS() {
    const w = $('gsw');
    if (w)
      w.remove();
    const b = GS && GS.back;
    GS = null;
    if (b && b.isConnected && b.focus)
      try {
        b.focus({ preventScroll: true });
      }
      catch (_) {
      }
  }
  function gsOpen(it) {
    if (!it)
      return;
    const q = GS.q.trim();
    closeGS();
    if (it.more) {
      UI.team = null;
      UI.q = q;
      UI.fi = -1;
      render();
      renderToolbar();
      cal.scrollTop = 0;
      return;
    }
    GS_RECENT = [it.k, ...GS_RECENT.filter(k => k !== it.k)].slice(0, 5);
    const x = it.k.indexOf(':'), p = it.k.slice(0, x), id = it.k.slice(x + 1);
    if (p === 'e') {
      gsEmp(id);
      return;
    }
    if (p === 'p') {
      showPlace(id);
      return;
    }
    if (p === 'b') {
      showPlace(null, id);
      return;
    }
    if (p === 't') {
      UI.q = '';
      UI.team = id;
      UI.fi = -1;
      render();
      renderToolbar();
      cal.scrollTop = 0;
      return;
    }
    if (p === 'j') {
      const here = CalendarBridge.context.project;
      if (here && id !== here.id && CalendarBridge.post('select-project', { id }))
        return;
      toast(id === (here ? here.id : 'pdc') ? 'You are in ' + it.name : `Switches to ${it.name}. Only Pegasus Data Centre has demo data in this prototype.`, false);
      return;
    }
    if (p === 'a') {
      if ((id === 'addclean' || id === 'cap') && UI.demo === 'props') {
        toast('Add a property first', false);
        return;
      }
      if (id === 'addemp' || id === 'addclean')
        startFlow(id === 'addemp' ? 'emp' : 'clean');
      else if (id === 'req')
        openReq('', null);
      else if (id === 'cap') {
        const b = document.querySelector('#tbx [data-act="cap"]');
        if (b && !(UI.pop && UI.pop.k === 'cap'))
          openCap(b);
      }
      else if (!CalendarBridge.post('navigate', { to: '/user/properties/new' }))
        toast('Opens Add property in Assets. Not wired in this prototype.', false);
      return;
    }
    if (!CalendarBridge.post('open-record', { kind: { c: 'car', s: 'supplier', r: 'request' }[p], name: it.name }))
      toast(`Opens ${it.name} in Projera. Not wired in this prototype.`, false);
  }
  /* Opening an employee: clear the filters, open their quick look and scroll to their stay. Standby (no stay): start placing them. */
  function gsEmp(id) {
    const e = EMP(id);
    if (!e)
      return;
    const st = UI.demo === 'props' ? null : empStay(id);
    if (!st) {
      if (UI.demo === 'props') {
        toast(`${e.name} has no stay`, false);
        return;
      }
      UI.q = '';
      UI.team = null;
      render();
      renderToolbar();
      UI.placing = id;
      renderBanner();
      return;
    }
    if (UI.q || UI.team) {
      UI.q = '';
      UI.team = null;
      renderToolbar();
    }
    UI.sel = new Set([st.id]);
    openStay(st.id);
    jump(st.id);
  }
  /* Opening a property, rig or room: expand it, scroll it to the top and flash the row. */
  function showPlace(gid, bed) {
    if (bed) {
      const B = BEDS[bed];
      gid = B.rig ? B.rig.id : B.prop.id;
    }
    const G = GROUPS[gid];
    if (!G)
      return;
    UI.q = '';
    UI.team = null;
    UI.collapsed.delete(G.prop.id);
    UI.collapsed.delete(gid);
    if (!UI.types.has(G.type))
      UI.types.add(G.type);
    render();
    renderToolbar();
    const row = bed ? cin.querySelector(`.r[data-bed="${rowBed(bed)}"]`) : cin.querySelector(`.r.g[data-g="${gid}"]`);
    if (!row)
      return;
    let y = 0;
    for (let n = cin.firstElementChild; n && n !== row; n = n.nextElementSibling)
      if (!n.classList.contains('hd'))
        y += n.offsetHeight;
    cal.scrollTo({ top: Math.max(0, y - (bed ? (G.rig ? 64 : 32) : 0)), behavior: 'smooth' });
    row.classList.add('rflash');
    setTimeout(() => row.classList.remove('rflash'), 1800);
  }
  document.addEventListener('keydown', e => {
    const k = (e.key || '').toLowerCase();
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && k === 'k') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (GS)
        closeGS();
      else
        openGS();
      return;
    }
    if (!GS)
      return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      closeGS();
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = GS.items.length;
      if (!n)
        return;
      GS.i = (GS.i + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
      gsMark();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      gsOpen(GS.items[GS.i]);
      return;
    }
    if (e.key === 'Tab')
      e.preventDefault();
  }, true);
  /* ---------- empty states (09.11.2026) ----------
   View menu > Empty states, or open the page with #empty-properties or #empty-employees.
   No employees runs on a copy of the demo data; nothing is saved while it is on. */
  function renderDemo() {
    const b = $('demob'), es = $('emptyst');
    const m = UI.demo;
    document.querySelector('.app').classList.toggle('noprops', m === 'props');
    if (!m) {
      b.hidden = true;
      b.innerHTML = '';
      es.hidden = true;
      es.innerHTML = '';
      return;
    }
    b.hidden = false;
    b.className = 'banner demob';
    b.innerHTML = `<span class="grow">${m === 'props' ? 'Empty state: a project with no properties.' : 'Empty state: properties but no employees. Mark beds and press Done to see the Assign panel.'}</span><button class="btn btn-s btn-sm" type="button" data-act="demo" data-v="${m}">Show demo data</button>`;
    es.hidden = m !== 'props';
    es.innerHTML = m === 'props' ? `<div class="empty"><span class="tile">${ic('assets')}</span><h3>No properties yet</h3><p class="sub">Add the housing you already have, or ask HomeShare to find housing near Pegasus Data Centre.</p><div class="row"><button class="btn btn-s btn-sm" type="button" data-act="esreq">${ic('mail', 's14')}Request housing</button><button class="btn btn-p btn-sm" type="button" data-act="esaddp">${ic('plus', 's14')}Add property</button></div></div>` : '';
  }
  function setDemo(m) {
    m = m === 'props' || m === 'emps' ? m : null;
    if (m === UI.demo)
      return;
    if (GS)
      closeGS();
    closePop();
    closePM();
    closeSTP();
    if (FX)
      fxClose();
    if (CD) {
      CD = null;
      renderCD();
    }
    if (AF)
      closeAF();
    closePanel(true);
    UI.drafts = [];
    UI.dwin = null;
    UI.dg = {};
    DH = [];
    DF = [];
    UI.sel.clear();
    UI.placing = null;
    renderBanner();
    UI.q = '';
    UI.team = null;
    UI.fopen = false;
    UI.cmk = [];
    renderCBar();
    if (REAL) {
      S = REAL;
      REAL = null;
    }
    if (m === 'emps') {
      REAL = S;
      S = JSON.parse(JSON.stringify(S));
      S.emps = [];
      S.stays = [];
    }
    UI.demo = m;
    HIST.length = 0;
    renderDemo();
    renderAll();
    renderLegend();
    cal.scrollTop = 0;
    cal.scrollLeft = (TODAY - 2) * UI.dw;
    updRange();
    try {
      const h = m ? '#empty-' + (m === 'props' ? 'properties' : 'employees') : '';
      if ((location.hash || '') !== h)
        history.replaceState(null, '', h || location.pathname + location.search);
    }
    catch (_) {
    }
  }
  window.addEventListener('hashchange', () => {
    const x = /^#empty-(properties|employees)$/.exec(location.hash || '');
    setDemo(x ? (x[1] === 'properties' ? 'props' : 'emps') : null);
  });
  /* ---------- boot ---------- */
  let VW = null;
  try {
    VW = JSON.parse(localStorage.getItem(VIEW_KEY) || 'null');
  }
  catch (_) {
  }
  if (VW) {
    if (VW.dw)
      UI.dw = Math.max(10, Math.min(160, VW.dw));
    if (Array.isArray(VW.collapsed))
      UI.collapsed = new Set(VW.collapsed);
    if (Array.isArray(VW.types) && VW.types.length)
      UI.types = new Set(VW.types);
    if (VW.sort)
      UI.sort = VW.sort;
    if (VW.density)
      UI.density = VW.density;
    if (typeof VW.showFree === 'boolean')
      UI.showFree = VW.showFree;
    if (VW.m2 === 'pan')
      UI.m2 = 'pan';
    if (VW.intent === 'clean')
      UI.intent = 'clean';
    if (VW.showClean === false)
      UI.showClean = false;
    if (VW.grp === 'clean')
      UI.grp = 'clean';
    if (VW.legend === false)
      UI.legend = false;
    UI.lwW = VW.lwW || 0;
    if (UI.lwW)
      setLw(UI.lwW);
  }
  renderLegend();
  renderAll();
  {
    const x = /^#empty-(properties|employees)$/.exec(location.hash || '');
    if (x)
      setDemo(x[1] === 'properties' ? 'props' : 'emps');
  }
  requestAnimationFrame(() => {
    if (VW && VW.sl != null) {
      cal.scrollLeft = VW.sl;
      cal.scrollTop = VW.st || 0;
    }
    else
      cal.scrollLeft = (TODAY - 2) * UI.dw;
    updRange();
    startFromApp();
  });
  /* What the app asked for in the address (bridge.js): a wizard, the Capacity popover or one stay. */
  function startFromApp() {
    const st = CalendarBridge.start;
    if (st === 'add-employees' || st === 'add-cleaning')
      startFlow(st === 'add-employees' ? 'emp' : 'clean');
    else if (st === 'capacity') {
      const b = document.querySelector('#tbx [data-act="cap"]');
      if (b)
        openCap(b);
    }
    else if (st && STAY(st.slice(5))) {
      const id = st.slice(5);
      UI.sel = new Set([id]);
      openStay(id);
      jump(id);
    }
  }
  CalendarBridge.onContext(c => {
    if (c.projects)
      GSD.projects = c.projects;
    /* The app was opened or reloaded: start from its demo data, like the app does. */
    if (S.session !== c.session) {
      S = { emps: [], stays: [], cleans: [], seq: 1, session: c.session };
      S.cleans = demoCleans(nid);
      HIST.length = 0;
    }
    applyRoster(c.people);
    save();
    renderAll();
    if (UI.panel)
      renderPanel();
  });
})();
