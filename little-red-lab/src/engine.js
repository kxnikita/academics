/* Little Red Lab population engine. Every resident and number is synthetic, generated from a seed. */
(function (root) {
  'use strict';

  function xmur3(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return function () { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
  }
  function mulberry32(a) {
    return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function makeRng(seed) {
    const r = mulberry32(xmur3(String(seed))());
    r.norm = function (m, s) { let u = 0; while (u === 0) u = r(); const v = r(); return (m || 0) + (s === undefined ? 1 : s) * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    r.pick = function (a) { return a[Math.floor(r() * a.length)]; };
    r.int = function (a, b) { return a + Math.floor(r() * (b - a + 1)); };
    return r;
  }
  const hashU = (s) => xmur3(s)() / 4294967296;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const logistic = (x) => 1 / (1 + Math.exp(-x));
  const likert = (x) => clamp(Math.round(x), 1, 5);
  const r1 = (x) => Math.round(x * 10) / 10;

  /* District settings are teaching assumptions, not statistics about the real places. */
  const DISTRICTS = [
    { id: 'JUR', name: 'Jurong East', lon: 103.742, lat: 1.333, wealth: -0.1, age: 0, commute: 42, trust: 0, green: 5, noise: 7, themes: 'Employment, industrial development, healthcare accessibility', la: 'end', lx: -4, ly: 1.5 },
    { id: 'ORC', name: 'Orchard', lon: 103.832, lat: 1.304, wealth: 1.0, age: 2, commute: 14, trust: -0.1, green: 4, noise: 8, flat: 0.15, alone: 0.2, themes: 'Consumer behaviour, tourism, service-sector employment', la: 'start', lx: 4, ly: 1.5 },
    { id: 'WDL', name: 'Woodlands', lon: 103.786, lat: 1.437, wealth: -0.3, age: -1, commute: 58, trust: 0.05, green: 6, noise: 5, themes: 'Commuting, transport, cross-border mobility', la: 'end', lx: -4, ly: 1.5 },
    { id: 'YIS', name: 'Yishun', lon: 103.835, lat: 1.429, wealth: -0.35, age: 1, commute: 52, trust: 0.2, green: 6, noise: 5, themes: 'Community wellbeing, social support', la: 'start', lx: 4, ly: -2 },
    { id: 'PGL', name: 'Punggol', lon: 103.902, lat: 1.405, wealth: 0.2, age: -7, commute: 55, trust: 0, green: 7, noise: 4, alone: 0.05, themes: 'Parenting, young families, digital lifestyles', la: 'start', lx: 4, ly: 1.5 },
    { id: 'TAM', name: 'Tampines', lon: 103.945, lat: 1.354, wealth: 0.1, age: 0, commute: 46, trust: 0.05, green: 6, noise: 5, themes: 'Education, community facilities, town planning', la: 'start', lx: 4, ly: 1.5 },
    { id: 'BDK', name: 'Bedok', lon: 103.927, lat: 1.322, wealth: -0.05, age: 4, commute: 40, trust: 0.1, green: 6, noise: 5, themes: 'Food choices, lifestyle, chronic diseases', la: 'start', lx: 4, ly: 4 },
    { id: 'TPY', name: 'Toa Payoh', lon: 103.848, lat: 1.336, wealth: -0.1, age: 8, commute: 22, trust: 0.15, green: 5, noise: 6, three: 0.38, themes: 'Ageing, intergenerational households', la: 'start', lx: 4, ly: -1 },
    { id: 'BTM', name: 'Bukit Timah', lon: 103.79, lat: 1.335, wealth: 1.2, age: 3, commute: 28, trust: 0.05, green: 8, noise: 3, themes: 'Education expenditure, housing inequality', la: 'middle', lx: 0, ly: -5 },
    { id: 'QTN', name: 'Queenstown', lon: 103.8, lat: 1.294, wealth: 0.15, age: 9, commute: 20, trust: 0.1, green: 5, noise: 6, alone: 0.22, themes: 'Urban redevelopment, ageing in place', la: 'end', lx: -4, ly: 2 },
    { id: 'TGH', name: 'Tengah', lon: 103.73, lat: 1.368, wealth: 0.1, age: -8, commute: 60, trust: 0, green: 9, noise: 3, isNew: true, alone: 0.06, themes: 'Sustainability, green living, new estates', la: 'end', lx: -4, ly: 1.5 },
    { id: 'CTN', name: 'Chinatown', lon: 103.844, lat: 1.283, wealth: -0.3, age: 10, commute: 12, trust: 0.05, green: 2, noise: 9, alone: 0.26, themes: 'Heritage, cultural identity, social networks', la: 'start', lx: 4, ly: 4 }
  ];
  const HH_PER_DISTRICT = 76;
  const HOUSING = ['1–2 room HDB flat', '3-room HDB flat', '4-room HDB flat', '5-room or executive HDB flat', 'Condominium', 'Landed house'];
  const EDU = ['Primary or below', 'Secondary', 'Post-secondary (ITE or A-level)', 'Diploma', 'Degree', 'Postgraduate'];
  const EMP = { ft: 'Employed full-time', pt: 'Employed part-time', self: 'Self-employed', unemp: 'Unemployed', student: 'Student', home: 'Homemaker', retired: 'Retired' };
  const JOBS = [
    ['Cleaner', 'Delivery rider', 'Hawker stall assistant', 'Security officer', 'Factory operator', 'Retail assistant'],
    ['Cleaner', 'Delivery rider', 'Security officer', 'Factory operator', 'Retail assistant', 'Kitchen assistant'],
    ['Technician', 'Administrative assistant', 'Bus captain', 'Sales executive', 'Nursing aide', 'Chef'],
    ['Administrative executive', 'Staff nurse', 'Engineering technician', 'Logistics coordinator', 'Preschool teacher', 'IT support officer'],
    ['Teacher', 'Engineer', 'Accountant', 'Software developer', 'Marketing manager', 'Civil servant', 'Analyst', 'Pharmacist'],
    ['Doctor', 'Lawyer', 'Research scientist', 'Senior manager', 'Engineer', 'Lecturer']
  ];
  const SELF_JOBS = ['Private-hire driver', 'Freelance designer', 'Small business owner', 'Private tutor', 'Hawker', 'Property agent'];

  /* Name pools double as the ethnicity variable. Ethnicity has no effect on any other variable in the model. */
  const POOLS = [
    { eth: 'Chinese', w: 0.74, sur: ['Tan', 'Lim', 'Lee', 'Ng', 'Wong', 'Goh', 'Chua', 'Koh', 'Teo', 'Ong', 'Yeo', 'Sim', 'Low', 'Ho', 'Chan', 'Toh'],
      M: ['Wei Jie', 'Jun Hao', 'Zhi Hao', 'Kai Wen', 'Jia Jun', 'Boon Kiat', 'Yong Sheng', 'Ming Hui', 'Chee Keong', 'Wei Ming', 'Jun Wei', 'Zi Yang'],
      F: ['Hui Ling', 'Jia Hui', 'Xin Yi', 'Mei Lin', 'Hui Min', 'Li Ting', 'Shu Fen', 'Kai Xin', 'Pei Shan', 'Yu Ting', 'Siew Ling', 'Jia En'] },
    { eth: 'Malay', w: 0.135, sur: [],
      M: ['Farhan', 'Hafiz', 'Irfan', 'Amirul', 'Danial', 'Syafiq', 'Faizal', 'Rizwan', 'Azman', 'Haikal', 'Ismail', 'Rahim'],
      F: ['Aisyah', 'Nurul', 'Siti', 'Farah', 'Nadia', 'Liyana', 'Syazwani', 'Hidayah', 'Zarina', 'Amira'] },
    { eth: 'Indian', w: 0.09, sur: ['Nair', 'Pillai', 'Menon', 'Kumar', 'Rajan', 'Naidu', 'Iyer', 'Krishnan', 'Chandran', 'Singh'],
      M: ['Arjun', 'Rajesh', 'Vikram', 'Ganesh', 'Karthik', 'Prakash', 'Dinesh', 'Ashwin', 'Ravi', 'Sanjay'],
      F: ['Priya', 'Kavitha', 'Deepa', 'Anjali', 'Shalini', 'Meena', 'Revathi', 'Lakshmi', 'Divya', 'Sangeetha'] },
    { eth: 'Others', w: 0.035, sur: ['Pereira', 'De Souza', 'Fernandez', 'Rodrigues', 'Oliveiro', 'Clarke', 'Monteiro', 'Hendricks'],
      M: ['Daniel', 'Marcus', 'Ethan', 'Joshua', 'Nicholas', 'Gabriel', 'Adrian', 'Benjamin'],
      F: ['Sarah', 'Rachel', 'Chloe', 'Michelle', 'Natalie', 'Grace', 'Amanda', 'Olivia'] }
  ];
  function pickPool(r) { let u = r(); for (const p of POOLS) { if ((u -= p.w) < 0) return p; } return POOLS[0]; }

  const NOW_YEAR = 2027;
  const CONDOS = ['Selaras Residences', 'The Angsana', 'Parc Meranti', 'Kemuning Heights', 'The Tembusu', 'Saga Gardens'];

  function generate(code) {
    const CODE = String(code || 'SOC294').trim().toUpperCase() || 'SOC294';
    const r = makeRng('lrl2|' + CODE);
    const residents = [], households = [], buildings = [];
    const sx = () => (r() < 0.5 ? 'M' : 'F'), opp = (s) => (s === 'M' ? 'F' : 'M');
    const ghost = (pool, sex, why) => {
      const given = r.pick(pool[sex]), sur = pool.sur.length ? r.pick(pool.sur) : '';
      const name = pool.eth === 'Malay' ? given + (sex === 'M' ? ' bin ' : ' binti ') + r.pick(pool.M) : pool.eth === 'Chinese' ? sur + ' ' + given : given + ' ' + sur;
      return { ghost: true, given: given, sur: sur, name: name, sex: sex, gone: why || 'died' };
    };

    /* 1. households and their members */
    for (const d of DISTRICTS) {
      let seq = 0; const dh = [];
      for (let i = 0; i < HH_PER_DISTRICT; i++) {
        const h = d.wealth + r.norm(0, 0.8);
        const housing = h < -1.3 ? 0 : h < -0.45 ? 1 : h < 0.5 ? 2 : h < 1.2 ? 3 : h < 1.9 ? 4 : 5;
        const pool = pickPool(r), hh = { district: d.id, housing: housing, mem: [], pool: pool };
        const mk = (age, sex, role, pl, hv) => { seq++; const p = { id: d.id + '-' + String(seq).padStart(5, '0'), district: d.id, age: age, sex: sex, role: role, adult: age >= 18, eth: pl.eth, _pool: pl, _h: hv, _hh: hh, dad: null, mum: null, spouse: null, kids: [], pu: null }; hh.mem.push(p); return p; };
        const kids = (pa, n) => { for (let k = 0; k < n; k++) mk(clamp(Math.round(pa - r.int(24, 38)), 0, 30), sx(), 'child', pool, h); };
        const u = r(), flatP = d.flat || 0.04, aloneP = d.alone || 0.12, coupleP = 0.18, spP = 0.07, threeP = d.three || 0.2;
        if (u < flatP) { hh.type = 'Flatmates'; const n = r.int(2, 4); for (let k = 0; k < n; k++) mk(clamp(Math.round(r.norm(29, 5)), 21, 48), sx(), 'flatmate', pickPool(r), h + r.norm(0, 0.5)); }
        else if (u < flatP + aloneP) { hh.type = 'Living alone'; mk(clamp(Math.round(r.norm(52 + d.age * 1.5, 16)), 21, 94), sx(), 'alone', pool, h); }
        else if (u < flatP + aloneP + coupleP) { hh.type = 'Couple'; const a = clamp(Math.round(r.norm(50 + d.age * 1.5, 16)), 23, 90), s = sx(); mk(a, s, 'head', pool, h); mk(clamp(Math.round(a + r.norm(0, 3)), 21, 92), opp(s), 'partner', pool, h); }
        else if (u < flatP + aloneP + coupleP + spP) { hh.type = 'Single parent with children'; const a = clamp(Math.round(r.norm(42 + d.age * 0.4, 8)), 26, 62); mk(a, r() < 0.7 ? 'F' : 'M', 'head', pool, h); kids(a, r.int(1, 2)); }
        else {
          const three = r() < threeP; hh.type = three ? 'Three generations' : 'Couple with children';
          const a = clamp(Math.round(r.norm(43 + d.age * 0.4, 8)), 26, 62), s = sx();
          mk(a, s, 'head', pool, h); mk(clamp(Math.round(a + r.norm(0, 3)), 24, 66), opp(s), 'partner', pool, h);
          kids(Math.min(a, hh.mem[1].age + 2), r() < 0.3 ? 1 : r() < 0.75 ? 2 : 3);
          if (three) { const n = r() < 0.5 ? 1 : 2, g = r() < 0.65 ? 'F' : 'M'; for (let k = 0; k < n; k++) mk(clamp(Math.round(a + r.norm(28, 3)), Math.max(60, a + 21), 99), k === 0 ? g : opp(g), 'grand', pool, h); }
        }
        hh.owned = hh.type === 'Flatmates' ? false : housing === 0 ? r() < 0.2 : r() < 0.9;
        dh.push(hh);
      }
      /* buildings: HDB blocks by flat type, condominium towers, landed houses */
      let blk = 100 + r.int(1, 9), nCondo = 0, nHouse = 0;
      const put = (list, size, kind) => {
        for (let i = 0; i < list.length; i += size) {
          const chunk = list.slice(i, i + size); let b;
          if (kind === 'hdb') { blk += r.int(1, 4); b = { id: d.id + '-B' + blk, label: 'Block ' + blk, sub: HOUSING[chunk[0].housing] + 's' }; }
          else if (kind === 'condo') { b = { id: d.id + '-C' + String.fromCharCode(65 + nCondo), label: CONDOS[(nCondo + DISTRICTS.indexOf(d)) % CONDOS.length], sub: 'Condominium' }; nCondo++; }
          else { nHouse++; b = { id: d.id + '-H' + String(nHouse).padStart(2, '0'), label: 'House ' + (2 * nHouse + r.int(0, 1)), sub: 'Landed house' }; }
          b.kind = kind; b.district = d.id; b.type = chunk[0].housing; b.hhs = [];
          chunk.forEach((hh, j) => {
            if (kind === 'landed') { hh.id = b.id; hh.unit = ''; }
            else { const fl = 2 + j * (kind === 'condo' ? 3 : 2) + r.int(0, 1), un = 100 + r.int(1, 60); hh.unit = '#' + String(fl).padStart(2, '0') + '-' + un; hh.id = b.id + '-' + String(fl).padStart(2, '0') + '-' + un; }
            hh.place = b.label; hh.building = b.id; b.hhs.push(hh.id);
          });
          buildings.push(b);
        }
      };
      for (let t = 0; t < 4; t++) put(dh.filter((x) => x.housing === t), 8, 'hdb');
      put(dh.filter((x) => x.housing === 4), 10, 'condo');
      put(dh.filter((x) => x.housing === 5), 1, 'landed');
      dh.forEach((hh) => { hh.mem.forEach((m) => { m.hh = hh.id; }); households.push(hh); });
    }

    /* 2. family ties inside each household, and the parent units that other adults can be linked to */
    const units = [];
    households.forEach((hh, i) => {
      const ms = hh.mem, head = ms.find((m) => m.role === 'head'), partner = ms.find((m) => m.role === 'partner');
      const gr = ms.filter((m) => m.role === 'grand'), ch = ms.filter((m) => m.role === 'child');
      const by = (list, s) => list.find((m) => m && m.sex === s) || null;
      if (head && partner) { head.spouse = partner.id; partner.spouse = head.id; }
      if (head) {
        const par = [head, partner], u = { key: 'H:' + i, dad: by(par, 'M'), mum: by(par, 'F'), hh: hh, cap: ch.length ? r.int(0, 1) : r.int(0, 3) };
        if (!u.dad) u.gd = ghost(hh.pool, 'M', r() < 0.3 ? 'died' : 'away'); if (!u.mum) u.gm = ghost(hh.pool, 'F', r() < 0.3 ? 'died' : 'away');
        ch.forEach((c) => { c.dad = u.dad || u.gd; c.mum = u.mum || u.gm; c.pu = u.key; });
        units.push(u);
        if (gr.length) { const g = { key: 'G:' + i, dad: by(gr, 'M'), mum: by(gr, 'F'), hh: hh, cap: r.int(0, 2) }; if (!g.dad) g.gd = ghost(hh.pool, 'M'); if (!g.mum) g.gm = ghost(hh.pool, 'F'); head.dad = g.dad || g.gd; head.mum = g.mum || g.gm; head.pu = g.key; if (g.dad && g.mum) { g.dad.spouse = g.mum.id; g.mum.spouse = g.dad.id; } units.push(g); }
      } else if (ms[0].role === 'alone' && ms[0].age >= 45) {
        const a = ms[0], u = { key: 'A:' + i, dad: a.sex === 'M' ? a : null, mum: a.sex === 'F' ? a : null, hh: hh, cap: r.int(0, 3) };
        if (!u.dad) u.gd = ghost(hh.pool, 'M'); else u.gm = ghost(hh.pool, 'F');
        units.push(u);
      }
    });
    /* 3. link adults to living parents elsewhere, where ages and background fit */
    const all = []; households.forEach((hh) => hh.mem.forEach((m) => all.push(m)));
    const byIdTmp = {}; all.forEach((m) => { byIdTmp[m.id] = m; });
    const seekers = all.filter((m) => m.adult && !m.dad && !m.mum);
    for (let i = seekers.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = seekers[i]; seekers[i] = seekers[j]; seekers[j] = t; }
    for (const s of seekers) {
      const pl = s.age < 35 ? 0.75 : s.age < 50 ? 0.55 : s.age < 62 ? 0.3 : s.age < 72 ? 0.1 : 0;
      let u = null;
      if (r() < pl) {
        const sp = s.spouse ? byIdTmp[s.spouse] : null;
        const ok = units.filter((x) => x.cap > 0 && x.hh !== s._hh && x.hh.pool.eth === s.eth && (!sp || sp.pu !== x.key) && (!x.mum || (x.mum.age - s.age >= 20 && x.mum.age - s.age <= 40)) && (!x.dad || (x.dad.age - s.age >= 21 && x.dad.age - s.age <= 46)) && x.dad !== s && x.mum !== s);
        const near = ok.filter((x) => x.hh.district === s.district);
        const from = near.length && r() < 0.55 ? near : ok;
        if (from.length) u = r.pick(from);
      }
      if (u) { u.cap--; s.dad = u.dad || u.gd; s.mum = u.mum || u.gm; s.pu = u.key; }
      else { const away = s.age < 45 && r() < 0.25; s.dad = ghost(s._pool, 'M', away ? 'away' : 'died'); s.mum = ghost(s._pool, 'F', away ? 'away' : s.age < 50 && r() < 0.3 ? 'away' : 'died'); }
    }
    all.forEach((m) => { [m.dad, m.mum].forEach((par) => { if (par && !par.ghost) par.kids.push(m.id); }); });
    /* 4. names, oldest first so that surnames and patronyms follow the father */
    all.slice().sort((a, b) => b.age - a.age).forEach((m) => {
      const pl = m._pool, f = m.dad; m.given = r.pick(pl[m.sex]);
      if (f && (f._g1 !== undefined ? f._g1 : f.given) === m.given) m.given = r.pick(pl[m.sex]);
      m._g1 = m.given;
      const used = m._hh.used || (m._hh.used = {}), opts = pl[m.sex];
      for (let k = 0, i = opts.indexOf(m.given); k < opts.length && (used[m.given] || (f && f.given === m.given)); k++) m.given = opts[(i + k + 1) % opts.length];
      used[m.given] = true;
      if (pl.eth === 'Malay') { m.sur = ''; m.name = m.given + (m.sex === 'M' ? ' bin ' : ' binti ') + (f ? f.given : r.pick(pl.M)); }
      else { m.sur = f && f.sur ? f.sur : r.pick(pl.sur); m.name = pl.eth === 'Chinese' ? m.sur + ' ' + m.given : m.given + ' ' + m.sur; }
    });
    all.forEach((m) => { [m.dad, m.mum].forEach((g) => { if (g && g.ghost && g.gone === 'died' && !g.year) g.year = clamp(NOW_YEAR - m.age + r.int(8, Math.max(9, m.age + 20)), NOW_YEAR - m.age + 1, NOW_YEAR - 1); }); });
    /* 5. individual characteristics */
    households.forEach((hh) => {
      const members = hh.mem, d = DISTRICTS.find((x) => x.id === hh.district);
      const ctx = { size: members.length, kids: members.filter((m) => m.age < 18).length, partnered: members.some((m) => m.role === 'partner'), school: members.filter((m) => m.role === 'child' && m.age >= 7 && m.age <= 16).sort((a, b) => b.age - a.age)[0] || null };
      const h = members[0]._h;
      for (const m of members) { m.housing = hh.housing; m.hhSize = members.length; m.hhType = hh.type; if (m.adult) finishAdult(m, d, hh, ctx, CODE); }
      const hhInc = members.filter((m) => m.adult).reduce((s, m) => s + m.income, 0);
      hh.income = hhInc;
      hh.spend = Math.round((700 + 380 * members.length + 0.5 * hhInc * Math.exp(r.norm(0, 0.15))) / 50) * 50;
      if (ctx.school) {
        const parents = members.filter((m) => m.role === 'head' || m.role === 'partner');
        const pe = parents.reduce((s, m) => s + m.edu, 0) / parents.length;
        const prior = clamp(62 + 5 * (pe - 2.5) + 2.5 * h + r.norm(0, 10), 15, 99);
        let tuition = Math.round((180 + 220 * h + 60 * (pe - 2.5) - 4 * (prior - 62) + r.norm(0, 150)) / 10) * 10;
        if (tuition < 50) tuition = 0;
        const study = clamp(r1(8 + 0.004 * tuition + 0.05 * (prior - 62) + r.norm(0, 2.5)), 0, 40);
        const score = clamp(Math.round(18.5 + 0.72 * prior + 0.004 * tuition + 0.25 * (study - 9) + r.norm(0, 6)), 0, 100);
        hh.child = { id: ctx.school.id, age: ctx.school.age, prior: Math.round(prior), tuition: tuition, study: study, score: score };
      }
      hh.members = members.map((m) => m.id);
    });
    /* 6. friendships between adults of similar age, mostly within a district */
    const ad = all.filter((m) => m.adult); ad.forEach((m) => { m.fl = []; m._want = Math.min(m.friends, 7); });
    const byD = {}; ad.forEach((m) => { (byD[m.district] = byD[m.district] || []).push(m); });
    ad.forEach((m) => {
      for (let t = 0; t < 40 && m.fl.length < m._want; t++) {
        const c = r() < 0.8 ? r.pick(byD[m.district]) : r.pick(ad);
        if (c === m || c.hh === m.hh || Math.abs(c.age - m.age) > 12 || c.fl.length >= c._want || m.fl.indexOf(c.id) >= 0 || c.pu && c.pu === m.pu) continue;
        m.fl.push(c.id); c.fl.push(m.id);
      }
    });
    households.forEach((hh) => { delete hh.mem; delete hh.pool; delete hh.used; });
    all.forEach((m) => { delete m._pool; delete m._hh; delete m._h; delete m._want; delete m._g1; const fix = (g) => (g ? (g.ghost ? g : { id: g.id }) : null); m.dad = fix(m.dad); m.mum = fix(m.mum); residents.push(m); });

    function finishAdult(p, d, hh, ctx, CODE) {
      const q = makeRng(CODE + '|' + p.id), n = () => q.norm(), h = p._h, age = p.age;
      const extra = n(), agree = n(), consc = n();
      p.agree = agree; p.resp = Math.exp(0.35 * n());
      let edu = clamp(Math.round(2.6 + 0.75 * h - 0.035 * (age - 40) + 0.9 * n()), 0, 5);
      if (age < 20) edu = Math.min(edu, 2); else if (age < 23) edu = Math.min(edu, 3); else if (age < 25) edu = Math.min(edu, 4);
      p.edu = edu;
      const ue = q();
      let emp;
      if (age <= 24) { const ps = age <= 20 ? 0.75 : age <= 22 ? 0.5 : 0.25; emp = ue < ps ? 'student' : ue < ps + (1 - ps) * 0.75 ? 'ft' : ue < ps + (1 - ps) * 0.9 ? 'pt' : 'unemp'; }
      else if (age <= 61) { const hm = 0.07 + (ctx.kids > 0 ? 0.06 : 0); emp = ue < 0.69 ? 'ft' : ue < 0.77 ? 'pt' : ue < 0.86 ? 'self' : ue < 0.9 ? 'unemp' : ue < 0.9 + hm ? 'home' : 'ft'; }
      else if (age <= 69) emp = ue < 0.45 ? 'retired' : ue < 0.73 ? 'ft' : ue < 0.89 ? 'pt' : ue < 0.94 ? 'self' : 'home';
      else emp = ue < 0.85 ? 'retired' : ue < 0.93 ? 'pt' : 'home';
      p.emp = emp;
      const working = emp === 'ft' || emp === 'pt' || emp === 'self';
      p.job = emp === 'self' ? q.pick(SELF_JOBS) : working ? q.pick(JOBS[edu]) : emp === 'unemp' ? 'Looking for work' : EMP[emp];
      let inc;
      if (working) { inc = Math.exp(Math.log(4200) + 0.24 * (edu - 2.5) + 0.016 * clamp(age - 22, 0, 25) + 0.22 * h + (p.sex === 'F' ? -0.08 : 0) + 0.33 * n()); if (emp === 'pt') inc *= 0.45; if (emp === 'self') inc *= Math.exp(0.4 * n()); }
      else if (emp === 'retired') inc = Math.exp(Math.log(1200) + 0.4 * h + 0.5 * n());
      else if (emp === 'student') inc = Math.max(0, 350 + 300 * n());
      else inc = Math.max(0, 150 + 250 * n());
      p.income = Math.round(inc);
      const zInc = (Math.log(inc + 500) - Math.log(4500)) / 0.7;
      p.hours = emp === 'ft' ? clamp(Math.round(44 + 2.5 * zInc + 6 * n()), 30, 78) : emp === 'pt' ? clamp(Math.round(22 + 6 * n()), 6, 34) : emp === 'self' ? clamp(Math.round(42 + 12 * n()), 8, 85) : 0;
      const hx = working ? p.hours - 40 : -6;
      p.marital = ctx.partnered && (p.role === 'head' || p.role === 'partner') ? 'Married' : (function () { const u = q(); if (age < 30) return u < 0.92 ? 'Single' : 'Divorced or separated'; const w = clamp((age - 55) / 60, 0, 0.6); return u < w ? 'Widowed' : u < w + 0.25 ? 'Divorced or separated' : 'Single'; })();
      if (p.spouse) p.marital = 'Married'; else if (p.role === 'grand') p.marital = 'Widowed'; else if (p.marital === 'Married') p.marital = 'Single';
      /* transport */
      const travels = working || emp === 'student';
      const car = q() < logistic(-1.7 + 1.1 * h) && emp !== 'student';
      const um = q();
      p.mode = !travels ? null : car ? 'Car' : um < 0.58 ? 'MRT' : um < 0.86 ? 'Bus' : 'Walk or cycle';
      p.commute = !travels ? null : clamp(Math.round(d.commute * (car ? 0.6 : p.mode === 'Walk or cycle' ? 0.45 : 1) + 10 * n()), 4, 130);
      p.transportSpend = Math.max(0, Math.round((car ? 900 + 250 * n() : !travels ? 40 + 20 * n() : p.mode === 'Walk or cycle' ? 15 + 8 * n() : 60 + 1.1 * p.commute + 20 * n()) / 5) * 5);
      const cx = (p.commute === null ? 30 : p.commute) - 40;
      /* lifestyle */
      p.screen = Math.round(clamp(3.6 - 0.045 * (age - 40) + (d.id === 'PGL' ? 0.4 : 0) + 1.1 * n(), 0.5, 12) * 2) / 2;
      p.sleep = Math.round(clamp(7.0 - 0.035 * hx - 0.006 * cx - 0.15 * (p.screen - 3.6) + 0.75 * n(), 3.5, 10.5) * 2) / 2;
      p.exercise = clamp(Math.round(2.2 + 0.35 * (edu - 2.5) - 0.025 * hx + (emp === 'retired' ? 0.6 : 0) + 0.12 * (d.green - 5) + 1.6 * n()), 0, 7);
      p.greenVisits = clamp(Math.round(1.2 + 0.35 * (d.green - 5) + 0.3 * p.exercise + n()), 0, 14);
      p.hawker = clamp(Math.round(7 + 0.1 * hx - 1.0 * h + (ctx.size === 1 ? 1.5 : 0) + 2.5 * n()), 0, 21);
      p.fruitveg = clamp(Math.round(2.5 + 0.35 * (edu - 2.5) + 0.3 * h - 0.06 * (p.hawker - 7) + 1.1 * n()), 0, 8);
      p.smoker = q() < logistic(-1.9 - 0.35 * (edu - 2.5) + (p.sex === 'M' ? 0.9 : -0.6));
      p.kopi = clamp(Math.round(1.4 + 0.02 * (hx + 20) + 0.01 * (age - 40) + n()), 0, 6);
      p.friends = clamp(Math.round(4.2 + 1.3 * extra - 0.02 * (age - 40) + 1.5 * n()), 0, 15);
      p.foodSpend = Math.max(60, Math.round((180 + 6.5 * p.hawker * 4.3 * (1 + 0.15 * h) + 60 * n()) / 10) * 10);
      /* attitudes, community */
      const fin = 3.0 - 0.55 * h - 0.45 * zInc + 0.25 * ctx.kids + (emp === 'unemp' ? 0.8 : 0) + 0.7 * n();
      p.finStress = likert(fin);
      p.savings = clamp(Math.round(18 + 6 * zInc + 4 * h - 5 * (fin - 3) + 8 * n()), 0, 65);
      const trust = 3.0 + 0.22 * (edu - 2.5) + 0.012 * (age - 45) + d.trust + 0.25 * agree + 0.8 * n();
      p.trust = likert(trust);
      p.volunteer = q() < logistic(-1.3 + 0.3 * (edu - 2.5) + 0.5 * (trust - 3) + (emp === 'retired' ? 0.4 : 0) - 0.015 * hx);
      p.years = d.isNew ? q.int(0, 4) : clamp(Math.round(0.3 * age + 8 * n()), 0, age);
      const bel = 3.0 + 0.03 * (p.years - 12) + (p.volunteer ? 0.4 : 0) + 0.3 * (trust - 3) + 0.8 * n();
      p.belong = likert(bel);
      p.community = clamp(Math.round(0.8 + (p.volunteer ? 0.6 : 0) + 0.25 * (bel - 3) + (emp === 'retired' ? 0.5 : 0) + 0.9 * n()), 0, 12);
      p.merit = likert(3.4 + 0.3 * h + 0.1 * zInc + 0.9 * n());
      p.noiseHome = likert(0.9 + 0.38 * d.noise - (p.housing === 5 ? 0.5 : 0) + 0.8 * n());
      const lonely = 4.6 - 0.25 * (p.friends - 4) + (ctx.size === 1 ? 1.0 : 0) + (age > 65 && ctx.size === 1 ? 0.6 : 0) - 0.3 * p.community + 1.1 * n();
      p.lonely = clamp(Math.round(lonely), 3, 9);
      p.lifeSat = clamp(Math.round(6.7 + 0.32 * zInc + 0.25 * h - 0.55 * (fin - 3) + 0.12 * (p.friends - 4) + 0.3 * (p.sleep - 7) - 0.012 * cx + 0.06 * (d.green - 5) + 0.0011 * Math.pow(age - 45, 2) + 1.2 * n()), 0, 10);
      p.jobSat = working ? clamp(Math.round(6.8 - 0.02 * cx - 0.05 * hx + 0.35 * zInc + 1.4 * n()), 0, 10) : null;
      /* physical health: true values, before measurement error */
      const steps = Math.max(900, 4200 + 750 * p.exercise + (p.mode && p.mode !== 'Car' ? 1400 : 0) + 250 * (d.green - 5) - 25 * (age - 45) + 1400 * n());
      const height = (p.sex === 'M' ? 171 : 159) - 0.08 * (age - 40) + (p.sex === 'M' ? 6 : 5.5) * n();
      const bmi = clamp(23.4 + 0.035 * (age - 40) - 0.00035 * (steps - 7000) + 0.15 * (p.hawker - 7) - 0.2 * (p.fruitveg - 2.5) + 0.02 * hx + 3.0 * n(), 15.5, 45);
      const stress = 16 + 3 * (fin - 3) + 0.15 * hx - 1.2 * (p.sleep - 7) + 0.05 * cx + 4 * n();
      const sbp = 112 + 0.42 * (age - 40) + 1.3 * (bmi - 23) + (p.sex === 'M' ? 3 : 0) + 0.25 * (stress - 16) + (p.smoker ? 2 : 0) + 9 * n();
      const dbp = 72 + 0.12 * (age - 40) + 0.8 * (bmi - 23) + 6 * n();
      const chol = 5.0 + 0.012 * (age - 40) + 0.05 * (bmi - 23) + 0.02 * (p.hawker - 7) + 0.8 * n();
      const gz = n();
      const glucose = 5.2 + 0.012 * (age - 40) + 0.07 * (bmi - 23) + 0.55 * gz + (gz > 1.6 ? 1.5 : 0);
      const sleepq = 6.5 + 0.9 * (p.sleep - 7) - 0.08 * (stress - 16) - 0.012 * cx - 0.15 * (p.noiseHome - 3) + 1.2 * n();
      const wellbeing = 58 + 5 * (p.lifeSat - 6.7) - 2.5 * (lonely - 4.6) + 1.0 * (p.greenVisits - 1.5) + 9 * n();
      p.base = { steps: steps, height: height, bmi: bmi, stress: stress, sbp: sbp, dbp: dbp, chol: chol, glucose: glucose, sleepq: sleepq, wellbeing: wellbeing, hr: 72 - 1.2 * p.exercise + 0.05 * (age - 40) + 7 * n() };
      p.cond = { htn: sbp > 138 && q() < 0.7, dm: glucose > 7 && q() < 0.75, chol: chol > 6.2 && q() < 0.6 };
      p.chronic = (p.cond.htn ? 1 : 0) + (p.cond.dm ? 1 : 0) + (p.cond.chol ? 1 : 0);
      p.missed = p.chronic > 0 ? clamp(Math.round(1.2 - 0.8 * consc + n()), 0, 7) : null;
      p.gpVisits = clamp(Math.round(1.5 + 1.6 * p.chronic + 0.03 * (age - 40) + 1.3 * n()), 0, 20);
      p.adh = logistic(0.4 + 0.9 * consc - 0.02 * hx);
      /* behaviour as a research participant */
      p.pConsent = logistic(0.95 + 0.55 * (trust - 3) + 0.6 * agree - 0.03 * hx + 0.012 * (age - 45));
      p.uConsent = q();
      p.pAway = clamp(0.12 + 0.006 * hx + (emp === 'retired' || emp === 'home' ? -0.07 : 0), 0.03, 0.45);
      const pRef = 0.05 + (p.income > 12000 ? 0.2 : 0) + (working && p.income < 1500 ? 0.1 : 0) + (p.finStress >= 4 ? 0.05 : 0);
      p.incomeRefused = q() < pRef;
      const heap = q() < 0.4 ? 500 : 100;
      p.incomeReported = Math.round((p.income * (p.income > 9000 && q() < 0.5 ? 0.85 : 1)) / heap) * heap;
      p.smokerReported = p.smoker && q() < 0.25 ? false : p.smoker;
      p.exerciseReported = clamp(p.exercise + (q() < 0.3 ? 1 : 0), 0, 7);
      p.bioSeed = q();
    }

    const byId = {}; for (const p of residents) byId[p.id] = p;
    const hhById = {}; for (const hh of households) hhById[hh.id] = hh;
    const bById = {}; for (const b of buildings) bById[b.id] = b;
    return { code: CODE, districts: DISTRICTS, households: households, residents: residents, buildings: buildings, byId: byId, hhById: hhById, bById: bById };
  }

  /* ---- family and life history ---- */
  const kin = (w, ref) => (ref && ref.id ? w.byId[ref.id] : null);
  function siblings(p, w) {
    if (!p.pu) return [];
    return w.residents.filter((m) => m.pu === p.pu && m.id !== p.id);
  }
  function marriageYear(a, b, w) {
    const q = makeRng(w.code + '|m|' + [a.id, b.id].sort().join('+'));
    const ks = a.kids.filter((k) => b.kids.indexOf(k) >= 0).map((k) => NOW_YEAR - w.byId[k].age);
    let y = ks.length ? Math.min.apply(null, ks) - q.int(1, 4) : NOW_YEAR - q.int(1, Math.max(1, Math.min(a.age, b.age) - 23));
    return clamp(y, NOW_YEAR - Math.min(a.age, b.age) + 20, NOW_YEAR);
  }
  const friendYear = (a, b, w) => { const q = makeRng(w.code + '|f|' + [a.id, b.id].sort().join('+')); const lo = NOW_YEAR - Math.min(a.age, b.age) + 6; return q.int(Math.min(lo, NOW_YEAR - 1), NOW_YEAR - 1); };
  const an = (s) => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
  /* full = false gives the public record; full = true adds what a consenting participant tells you */
  function history(p, w, full) {
    const q = makeRng(w.code + '|hist|' + p.id), Y = NOW_YEAR, by = Y - p.age, ev = [];
    const add = (y, s, id, tail) => { y = Math.round(y); if (y >= by && y <= Y) ev.push({ y: y, s: s, id: id || null, tail: tail || '' }); };
    const dn = (id) => DISTRICTS.find((x) => x.id === id).name, here = dn(p.district);
    const moved = p.adult && p.years > 0 && p.years < p.age;
    add(by, 'Born in ' + (moved ? dn(q.pick(DISTRICTS.filter((x) => x.id !== p.district && !x.isNew)).id) : DISTRICTS.find((x) => x.id === p.district).isNew && p.age > 4 ? dn(q.pick(DISTRICTS.filter((x) => !x.isNew)).id) : here));
    if (moved) add(Y - p.years, 'Moved to ' + here);
    const sp = p.spouse ? w.byId[p.spouse] : null;
    if (sp) add(marriageYear(p, sp, w), 'Married ', sp.id);
    p.kids.forEach((k) => add(Y - w.byId[k].age, '', k, ' born'));
    [[p.dad, 'Father'], [p.mum, 'Mother']].forEach((x) => { if (x[0] && x[0].ghost && x[0].gone === 'died') add(x[0].year, x[1] + ' ' + x[0].name + ' died'); });
    if (!p.adult) { if (p.age >= 7) add(by + 7, 'Started primary school'); if (p.age >= 13) add(by + 13, 'Started secondary school'); }
    if (full && p.adult) {
      const ns = p.sex === 'M' && p.age <= 77 ? 2 : 0;
      add(by + 7, 'Started primary school');
      let end = 12;
      if (p.edu >= 1) { add(by + 13, 'Started secondary school'); end = 17; }
      if (p.edu === 0) add(by + 12, 'Left school after primary');
      if (p.edu === 2) { add(by + 17, 'Started post-secondary studies'); end = 19; }
      if (p.edu === 3) { add(by + 17, 'Started a polytechnic diploma'); end = 20; }
      if (ns && p.edu < 4) { const e = Math.max(18, end); if (p.age >= e) add(by + e, 'Enlisted for National Service'); end = e + 2; }
      if (p.edu >= 4) { if (ns && p.age >= 18) add(by + 18, 'Enlisted for National Service'); add(by + 19 + ns, 'Started university'); end = 23 + ns; add(by + end, 'Graduated with a degree'); }
      if (p.edu === 5) { const g = end + q.int(1, 6); add(by + g, 'Completed a postgraduate degree'); }
      if (p.emp !== 'student' && p.age > end) {
        const ws = by + Math.max(end, 15), pool = JOBS[p.edu].concat(JOBS[Math.max(0, p.edu - 1)]);
        const retY = p.emp === 'retired' ? by + Math.min(p.age, q.int(58, 67)) : null;
        const stop = retY || Y, n = Math.min(q.int(0, 3), Math.max(0, stop - ws - 1));
        const ys = []; for (let i = 0; i < n; i++) ys.push(q.int(ws + 1, stop - 1)); ys.sort((a, b) => a - b);
        const working = p.emp === 'ft' || p.emp === 'pt' || p.emp === 'self';
        const jobs = []; for (let i = 0; i <= n; i++) jobs.push(q.pick(pool)); if (working) jobs[n] = p.job;
        add(ws, 'Started work as ' + an(jobs[0]));
        ys.forEach((y, i) => { if (q() < 0.2) add(y, 'Out of work for several months'); add(y, 'Changed jobs to work as ' + an(jobs[i + 1])); });
        if (retY) add(retY, 'Retired');
        if (p.emp === 'home') add(p.kids.length ? Y - Math.max.apply(null, p.kids.map((k) => w.byId[k].age)) : q.int(ws + 1, Y), 'Left paid work to look after the family');
        if (p.emp === 'unemp') add(Y - q.int(0, 2), 'Lost a job and started looking for work');
        if (p.emp === 'pt' && p.age < 62) add(q.int(Math.max(ws, Y - 8), Y), 'Moved to part-time hours');
      }
      const st = Math.min(by + q.int(16, 24), Y);
      if (p.smokerReported) { add(st, 'Started smoking'); if (q() < 0.5 && Y - st > 6) { const qy = q.int(st + 2, Y - 3); add(qy, 'Quit smoking'); add(qy + q.int(0, 2), 'Started smoking again'); } }
      else if (q() < 0.2 && p.age > 26) { add(st, 'Started smoking'); add(q.int(st + 1, Y), 'Quit smoking'); }
      const dx = (flag, label) => { if (flag) add(Y - q.int(1, Math.max(1, Math.min(15, p.age - 30))), 'Diagnosed with ' + label); };
      dx(p.cond.htn, 'high blood pressure'); dx(p.cond.dm, 'diabetes'); dx(p.cond.chol, 'high cholesterol');
      const adm = (q() < 0.3 ? 1 : 0) + (p.age > 60 && q() < 0.4 ? 1 : 0);
      for (let i = 0; i < adm; i++) add(q.int(by + 5, Y), 'Admitted to hospital for ' + q.pick(['dengue fever', 'a fractured wrist', 'appendicitis', 'pneumonia', 'a knee operation', 'a gallbladder operation']) + ', then discharged');
      if (p.volunteer) add(Y - q.int(1, Math.min(12, Math.max(1, p.age - 17))), 'Started volunteering in the community');
      p.fl.forEach((f) => add(friendYear(p, w.byId[f], w), 'Became friends with ', f));
    }
    ev.sort((a, b) => a.y - b.y);
    return ev.map((e) => ({ y: e.y, age: e.y - by, s: e.s, id: e.id, tail: e.tail }));
  }

  /* ---- questionnaire items: one stable answer per resident ---- */
  const parentOf = (p, w) => { const hh = w.hhById[p.hh]; return hh.child && (p.role === 'head' || p.role === 'partner') ? hh.child : null; };
  const na = (v) => (v === null || v === undefined ? 'NA' : v);
  const SURVEY = [
    { id: 'ethnicity', dom: 'Demographics', label: 'Ethnic group', q: 'Which ethnic group do you identify with?', get: (p) => p.eth },
    { id: 'marital_status', dom: 'Demographics', label: 'Marital status', q: 'What is your marital status?', get: (p) => p.marital },
    { id: 'education', dom: 'Socioeconomic status', label: 'Highest education', q: 'What is your highest level of education?', get: (p) => EDU[p.edu] },
    { id: 'employment', dom: 'Socioeconomic status', label: 'Employment status', q: 'What is your current employment status?', get: (p) => EMP[p.emp] },
    { id: 'occupation', dom: 'Socioeconomic status', label: 'Occupation', q: 'What is your main occupation?', get: (p) => p.job },
    { id: 'income', dom: 'Socioeconomic status', label: 'Monthly personal income (S$)', q: 'What is your total monthly income from all sources?', get: (p) => (p.incomeRefused ? 'NA' : p.incomeReported) },
    { id: 'work_hours', dom: 'Socioeconomic status', label: 'Weekly work hours', q: 'How many hours do you work in a usual week?', get: (p) => p.hours },
    { id: 'job_satisfaction', dom: 'Socioeconomic status', label: 'Job satisfaction (0–10)', q: 'How satisfied are you with your job? 0 is not at all, 10 is completely.', get: (p) => na(p.jobSat) },
    { id: 'home_ownership', dom: 'Housing', label: 'Home owned or rented', q: 'Does your household own or rent this home?', get: (p, w) => (w.hhById[p.hh].owned ? 'Owned' : 'Rented') },
    { id: 'years_in_district', dom: 'Housing', label: 'Years in this district', q: 'How many years have you lived in this district?', get: (p) => p.years },
    { id: 'noise_at_home', dom: 'Environment', label: 'Noise at home (1–5)', q: 'How much does noise bother you at home? 1 is not at all, 5 is a great deal.', get: (p) => p.noiseHome },
    { id: 'green_visits', dom: 'Environment', label: 'Park visits per week', q: 'How many times a week do you visit a park or green space?', get: (p) => p.greenVisits },
    { id: 'commute_min', dom: 'Transport', label: 'Commute time (min, one way)', q: 'How many minutes is your one-way trip to work or school?', get: (p) => na(p.commute) },
    { id: 'commute_mode', dom: 'Transport', label: 'Commute mode', q: 'How do you usually travel to work or school?', get: (p) => na(p.mode) },
    { id: 'transport_spend', dom: 'Transport', label: 'Monthly transport spending (S$)', q: 'About how much do you spend on transport each month?', get: (p) => p.transportSpend },
    { id: 'sleep_hours', dom: 'Lifestyle', label: 'Sleep on weeknights (h)', q: 'How many hours do you sleep on a usual weeknight?', get: (p) => p.sleep },
    { id: 'screen_hours', dom: 'Lifestyle', label: 'Leisure screen time (h/day)', q: 'How many hours a day do you spend on screens outside work?', get: (p) => p.screen },
    { id: 'exercise_days', dom: 'Lifestyle', label: 'Exercise days per week', q: 'On how many days a week do you exercise for 30 minutes or more?', get: (p) => p.exerciseReported },
    { id: 'smoker', dom: 'Lifestyle', label: 'Currently smokes', q: 'Do you currently smoke?', get: (p) => (p.smokerReported ? 'Yes' : 'No') },
    { id: 'hawker_meals', dom: 'Lifestyle', label: 'Hawker meals per week', q: 'How many meals a week do you eat at a hawker centre or coffee shop?', get: (p) => p.hawker },
    { id: 'fruit_veg', dom: 'Lifestyle', label: 'Fruit and vegetable servings per day', q: 'How many servings of fruit and vegetables do you eat on a usual day?', get: (p) => p.fruitveg },
    { id: 'kopi_cups', dom: 'Lifestyle', label: 'Kopi or teh per day', q: 'How many cups of kopi or teh do you drink a day?', get: (p) => p.kopi },
    { id: 'food_spend', dom: 'Financial wellbeing', label: 'Monthly food spending (S$)', q: 'About how much do you spend on food each month?', get: (p) => p.foodSpend },
    { id: 'household_spend', dom: 'Financial wellbeing', label: 'Monthly household spending (S$)', q: 'About how much does your household spend each month in total?', get: (p, w) => w.hhById[p.hh].spend },
    { id: 'savings_rate', dom: 'Financial wellbeing', label: 'Share of income saved (%)', q: 'About what percentage of your income do you save each month?', get: (p) => p.savings },
    { id: 'financial_stress', dom: 'Financial wellbeing', label: 'Financial stress (1–5)', q: 'How often do you worry about paying for daily expenses? 1 is never, 5 is always.', get: (p) => p.finStress },
    { id: 'life_satisfaction', dom: 'Mental wellbeing', label: 'Life satisfaction (0–10)', q: 'All things considered, how satisfied are you with your life?', get: (p) => p.lifeSat },
    { id: 'loneliness', dom: 'Mental wellbeing', label: 'Loneliness scale (3–9)', q: 'Three-item loneliness scale. Higher means lonelier.', get: (p) => p.lonely },
    { id: 'close_friends', dom: 'Social behaviour', label: 'Close friends', q: 'How many close friends could you call on for help?', get: (p) => p.friends },
    { id: 'trust', dom: 'Social behaviour', label: 'Trust in others (1–5)', q: '"Most people can be trusted." 1 is strongly disagree, 5 is strongly agree.', get: (p) => p.trust },
    { id: 'volunteered', dom: 'Social behaviour', label: 'Volunteered in past year', q: 'Have you done any volunteer work in the past 12 months?', get: (p) => (p.volunteer ? 'Yes' : 'No') },
    { id: 'community_events', dom: 'Social behaviour', label: 'Community activities per month', q: 'How many community activities do you join in a usual month?', get: (p) => p.community },
    { id: 'belonging', dom: 'Social behaviour', label: 'Sense of belonging (1–5)', q: '"I feel that I belong in this neighbourhood."', get: (p) => p.belong },
    { id: 'hard_work', dom: 'Social behaviour', label: 'Hard work pays off (1–5)', q: '"Hard work usually brings a better life."', get: (p) => p.merit },
    { id: 'clinic_visits', dom: 'Healthcare', label: 'Clinic visits in past year', q: 'How many times did you see a GP or polyclinic doctor in the past 12 months?', get: (p) => p.gpVisits },
    { id: 'chronic_conditions', dom: 'Healthcare', label: 'Diagnosed chronic conditions (0–3)', q: 'Has a doctor diagnosed you with high blood pressure, diabetes or high cholesterol? Count how many.', get: (p) => p.chronic },
    { id: 'missed_doses', dom: 'Healthcare', label: 'Missed medication days per week', q: 'On how many days in a usual week do you forget your medication?', get: (p) => na(p.missed) },
    { id: 'child_age', dom: 'Education (parents)', label: 'Oldest school-age child: age', q: 'How old is your oldest child aged 7 to 16?', get: (p, w) => { const c = parentOf(p, w); return c ? c.age : 'NA'; } },
    { id: 'child_tuition', dom: 'Education (parents)', label: 'Child: monthly tuition spending (S$)', q: 'How much do you spend on private tuition for this child each month?', get: (p, w) => { const c = parentOf(p, w); return c ? c.tuition : 'NA'; } },
    { id: 'child_study_hours', dom: 'Education (parents)', label: 'Child: study hours per week', q: 'How many hours a week does this child study outside school?', get: (p, w) => { const c = parentOf(p, w); return c ? c.study : 'NA'; } },
    { id: 'child_score', dom: 'Education (parents)', label: 'Child: latest exam score (0–100)', q: 'What was this child\'s overall score in the latest year-end exam?', get: (p, w) => { const c = parentOf(p, w); return c ? c.score : 'NA'; } },
    { id: 'child_prior_score', dom: 'Education (parents)', label: 'Child: exam score the year before (0–100)', q: 'What was this child\'s overall score the year before?', get: (p, w) => { const c = parentOf(p, w); return c ? c.prior : 'NA'; } }
  ];
  function answer(p, w, qid) {
    if (qid !== 'income' && hashU(w.code + p.id + qid) < 0.02) return 'NA';
    return SURVEY_BY[qid].get(p, w);
  }

  /* ---- measurements: repeatable, with error, and they respond to programmes ---- */
  const MEASURES = [
    { id: 'height_cm', cat: 'Physiology', mins: 1, key: 'height', label: 'Height', unit: 'cm', sd: 0.5, lo: 130, hi: 205, dp: 1, dom: 'Physical health' },
    { id: 'weight_kg', cat: 'Physiology', mins: 1, key: 'bmi', label: 'Weight', unit: 'kg', sd: 0.6, lo: 30, hi: 180, dp: 1, dom: 'Physical health' },
    { id: 'systolic_bp', cat: 'Physiology', mins: 2, key: 'sbp', label: 'Systolic blood pressure', unit: 'mmHg', sd: 6, lo: 80, hi: 220, dp: 0, dom: 'Physical health' },
    { id: 'diastolic_bp', cat: 'Physiology', mins: 2, key: 'dbp', label: 'Diastolic blood pressure', unit: 'mmHg', sd: 4.5, lo: 45, hi: 130, dp: 0, dom: 'Physical health' },
    { id: 'cholesterol', cat: 'Physiology', mins: 5, key: 'chol', label: 'Total cholesterol', unit: 'mmol/L', sd: 0.25, lo: 2.5, hi: 10, dp: 1, dom: 'Physical health' },
    { id: 'glucose', cat: 'Physiology', mins: 2, key: 'glucose', label: 'Blood glucose, finger-prick', unit: 'mmol/L', sd: 0.3, lo: 3.2, hi: 18, dp: 1, dom: 'Physical health' },
    { id: 'heart_rate', cat: 'Physiology', mins: 1, key: 'hr', label: 'Pulse', unit: 'bpm', sd: 3, lo: 40, hi: 130, dp: 0, dom: 'Physical health' },
    { id: 'daily_steps', cat: 'Physiology', mins: 2, key: 'steps', label: 'Daily steps, 7-day pedometer average', unit: 'steps', sd: 900, lo: 300, hi: 30000, dp: -2, dom: 'Lifestyle' },
    { id: 'stress_score', cat: 'Mood and wellbeing scales', mins: 4, key: 'stress', label: 'Perceived stress scale', unit: '0–40', sd: 2.5, lo: 0, hi: 40, dp: 0, dom: 'Mental wellbeing' },
    { id: 'wellbeing_index', cat: 'Mood and wellbeing scales', mins: 3, key: 'wellbeing', label: 'Wellbeing index', unit: '0–100', sd: 6, lo: 0, hi: 100, dp: 0, dom: 'Mental wellbeing' },
    { id: 'sleep_quality', cat: 'Mood and wellbeing scales', mins: 1, key: 'sleepq', label: 'Sleep quality this week', unit: '1–10', sd: 0.8, lo: 1, hi: 10, dp: 0, dom: 'Mental wellbeing' }
  ];
  /* short tasks whose results move within a visit */
  MEASURES.push(
    { id: 'waist_cm', key: 'waist', acute: true, cat: 'Physiology', mins: 1, label: 'Waist circumference', unit: 'cm', sd: 1, lo: 50, hi: 160, dp: 1, dom: 'Physical health' },
    { id: 'body_temp', key: 'temp', acute: true, cat: 'Physiology', mins: 1, label: 'Body temperature', unit: '°C', sd: 0.12, lo: 35, hi: 40, dp: 1, dom: 'Physical health' },
    { id: 'peak_flow', key: 'peakflow', acute: true, cat: 'Physiology', mins: 2, label: 'Peak flow meter', unit: 'L/min', sd: 18, lo: 120, hi: 800, dp: 0, dom: 'Physical health' },
    { id: 'reaction_time', key: 'rt', acute: true, cat: 'Mental tasks', mins: 3, label: 'Reaction time, light flash', unit: 'ms', sd: 16, lo: 140, hi: 900, dp: 0, dom: 'Mental tasks', practice: -3, pmax: 5 },
    { id: 'stroop', key: 'stroop', acute: true, cat: 'Mental tasks', mins: 3, label: 'Stroop test, interference', unit: 'seconds', sd: 3, lo: 12, hi: 120, dp: 1, dom: 'Mental tasks', practice: -1, pmax: 4 },
    { id: 'memory_cards', key: 'memory', acute: true, cat: 'Mental tasks', mins: 5, label: 'Memory test cards', unit: 'cards of 20', sd: 1.5, lo: 0, hi: 20, dp: 0, dom: 'Mental tasks', practice: 0.4, pmax: 3 },
    { id: 'mental_arithmetic', key: 'arith', acute: true, cat: 'Mental tasks', mins: 4, label: 'Mental arithmetic, 4 minutes', unit: 'correct answers', sd: 3, lo: 0, hi: 80, dp: 0, dom: 'Mental tasks', practice: 0.8, pmax: 3 },
    { id: 'mood_now', key: 'mood', acute: true, cat: 'Mood and wellbeing scales', mins: 1, label: 'Mood right now', unit: '0–100', sd: 6, lo: 0, hi: 100, dp: 0, dom: 'Mental wellbeing' },
    { id: 'alertness', key: 'alert', acute: true, cat: 'Mood and wellbeing scales', mins: 1, label: 'Alertness right now', unit: '1–10', sd: 0.7, lo: 1, hi: 10, dp: 0, dom: 'Mental wellbeing' },
    { id: 'balance_eyes_closed', key: 'balance', acute: true, cat: 'Coordination and strength', mins: 2, label: 'Balance test, eyes closed', unit: 'seconds', sd: 4, lo: 1, hi: 60, dp: 0, dom: 'Physical health', practice: 1, pmax: 2 },
    { id: 'timed_up_and_go', key: 'tug', acute: true, cat: 'Coordination and strength', mins: 2, label: 'Timed up and go test', unit: 'seconds', sd: 0.5, lo: 4, hi: 40, dp: 1, dom: 'Physical health' },
    { id: 'grip_strength', key: 'grip', acute: true, cat: 'Coordination and strength', mins: 2, label: 'Grip strength', unit: 'kg', sd: 1.8, lo: 5, hi: 80, dp: 1, dom: 'Physical health' }
  );
  /* stable person-level scores for the short tasks, derived from the resident so the population itself is unchanged */
  function abase(p, w) {
    if (p._a) return p._a;
    const q = makeRng(w.code + '|acute|' + p.id), n = () => q.norm(), M = p.sex === 'M', age = p.age, b = p.base;
    p._a = {
      waist: (M ? 84 : 76) + 2.4 * (b.bmi - 23) + 0.08 * (age - 40) + 3 * n(), temp: 36.6 + 0.2 * n(),
      peakflow: (M ? 560 : 420) - 2.2 * Math.max(0, age - 35) + 1.6 * (b.height - (M ? 171 : 159)) - (p.smoker ? 45 : 0) + 45 * n(),
      rt: 240 + 1.5 * Math.max(0, age - 25) - 8 * (p.sleep - 7) + 25 * n(), stroop: 38 + 0.35 * (age - 40) - 1.5 * (p.edu - 2.5) + 6 * n(),
      memory: 11 - 0.06 * (age - 40) + 0.5 * (p.edu - 2.5) + 0.4 * (p.sleep - 7) + 1.8 * n(), arith: 28 + 4 * (p.edu - 2.5) - 0.12 * (age - 40) + 6 * n(),
      mood: 50 + 4 * (p.lifeSat - 6.7) + 8 * n(), alert: 6.2 + 0.5 * (p.sleep - 7) + 1.1 * n(),
      balance: Math.max(3, 28 - 0.55 * (age - 40) + 0.8 * p.exercise + 8 * n()), tug: 7 + 0.09 * Math.max(0, age - 45) + 0.1 * (b.bmi - 23) + 0.9 * n(),
      grip: (M ? 42 : 27) - 0.22 * Math.max(0, age - 40) + 0.6 * p.exercise + 5 * n()
    };
    return p._a;
  }
  /* treatments: each effect rises to its peak tp minutes after the treatment ends, then fades */
  const tol = (p) => Math.max(0.35, 1 - 0.12 * p.kopi);
  function compFx(c) {
    const fx = [];
    if (c.caf) { const k = c.caf / 80; fx.push({ key: 'rt', tp: 40, amp: (p) => -14 * k * tol(p) }, { key: 'alert', tp: 40, amp: (p) => 1.2 * k * tol(p) }, { key: 'stroop', tp: 40, amp: (p) => -2.5 * k * tol(p) }, { key: 'arith', tp: 40, amp: (p) => 1.0 * k * tol(p) }, { key: 'hr', tp: 40, amp: (p) => 3 * k * tol(p) }, { key: 'sbp', tp: 40, amp: (p) => 3 * k * tol(p) }); }
    if (c.gl) { const g = c.gl / 25; fx.push({ key: 'glucose', tp: 35, amp: (p) => 1.0 * g * (p.cond.dm ? 1.8 : 1) * (1 + 0.04 * (p.base.bmi - 23)) }, { key: 'mood', tp: 15, amp: () => 1.0 * g }); }
    if (c.meal) fx.push({ key: 'alert', tp: 60, amp: () => -1.0 }, { key: 'rt', tp: 60, amp: () => 8 }, { key: 'arith', tp: 60, amp: () => -1.5 });
    if (c.expect) fx.push({ key: 'alert', tp: 10, amp: () => 0.4 }, { key: 'rt', tp: 10, amp: () => -3 });
    if (c.warm) fx.push({ key: 'mood', tp: 5, amp: () => 1 });
    return fx;
  }
  const F = (key, amp, tp) => ({ key: key, tp: tp, amp: typeof amp === 'function' ? amp : () => amp });
  const TREATS = [
    { id: 'kopi_o', cat: 'Hot drinks', mins: 5, label: 'Kopi-O, 250 mL', c: { caf: 100, gl: 12, expect: 1, warm: 1 } },
    { id: 'kopi_o_kosong', cat: 'Hot drinks', mins: 5, label: 'Kopi-O kosong (no sugar), 250 mL', c: { caf: 100, expect: 1, warm: 1 } },
    { id: 'kopi_decaf', cat: 'Hot drinks', mins: 5, label: 'Decaffeinated kopi-O, 250 mL', c: { caf: 4, gl: 12, expect: 1, warm: 1 } },
    { id: 'teh', cat: 'Hot drinks', mins: 5, label: 'Teh, 250 mL', c: { caf: 50, gl: 14, warm: 1 } },
    { id: 'green_tea', cat: 'Hot drinks', mins: 5, label: 'Green tea, 250 mL', c: { caf: 30, warm: 1 } },
    { id: 'malt_drink', cat: 'Hot drinks', mins: 5, label: 'Hot malted chocolate drink, 250 mL', c: { caf: 5, gl: 18, warm: 1 } },
    { id: 'warm_water', cat: 'Hot drinks', mins: 5, label: 'Warm water, 250 mL', c: { warm: 1 } },
    { id: 'water', cat: 'Cold drinks', mins: 5, label: 'Water, 250 mL', c: {} },
    { id: 'sugar_water', cat: 'Cold drinks', mins: 5, label: 'Sugar water, 250 mL', c: { gl: 25 } },
    { id: 'barley', cat: 'Cold drinks', mins: 5, label: 'Barley water, 250 mL', c: { gl: 15 } },
    { id: 'soy_milk', cat: 'Cold drinks', mins: 5, label: 'Soya bean milk, 250 mL', c: { gl: 9 } },
    { id: 'isotonic', cat: 'Cold drinks', mins: 5, label: 'Isotonic drink, 250 mL', c: { gl: 15 } },
    { id: 'cola', cat: 'Cold drinks', mins: 5, label: 'Cola, caffeinated, 250 mL', c: { caf: 30, gl: 27 } },
    { id: 'cola_zero', cat: 'Cold drinks', mins: 5, label: 'Cola, sugar-free, 250 mL', c: { caf: 30 } },
    { id: 'energy', cat: 'Cold drinks', mins: 5, label: 'Energy drink, 250 mL', c: { caf: 80, gl: 27, expect: 1 } },
    { id: 'energy_sf', cat: 'Cold drinks', mins: 5, label: 'Energy drink, sugar-free, 250 mL', c: { caf: 80, expect: 1 } },
    { id: 'energy_decaf', cat: 'Cold drinks', mins: 5, label: 'Energy drink, caffeine-free, 250 mL', c: { gl: 27, expect: 1 } },
    { id: 'kaya_toast', cat: 'Food', mins: 10, label: 'Kaya toast, 2 slices', c: { gl: 22 } },
    { id: 'chicken_rice', cat: 'Food', mins: 20, label: 'Chicken rice, 1 plate', c: { gl: 45, meal: 1 } },
    { id: 'banana', cat: 'Food', mins: 5, label: 'Banana, 100 g', c: { gl: 12 } },
    { id: 'fruit_plate', cat: 'Food', mins: 10, label: 'Cut fruit, 150 g', c: { gl: 10 } },
    { id: 'curry_puff', cat: 'Food', mins: 5, label: 'Curry puff, 1 piece', c: { gl: 14 } },
    { id: 'dark_chocolate', cat: 'Food', mins: 5, label: 'Dark chocolate (70% cocoa), 50 g', c: { caf: 20, gl: 9 }, fx: [F('mood', 2, 10)] },
    { id: 'milk_chocolate', cat: 'Food', mins: 5, label: 'Milk chocolate, 50 g', c: { caf: 5, gl: 18 }, fx: [F('mood', 2, 10)] },
    { id: 'walk20', cat: 'Exercise', mins: 20, label: 'Brisk walk, 20 minutes', fx: [F('hr', 22, 3), F('mood', 6, 15), F('stress', -2, 20), F('alert', 0.8, 10), F('temp', 0.3, 3), F('glucose', -0.3, 30)] },
    { id: 'stairs5', cat: 'Exercise', mins: 5, label: 'Stair climbing, 5 minutes', fx: [F('hr', 30, 2), F('alert', 0.6, 5), F('temp', 0.2, 3), F('sbp', 8, 2)] },
    { id: 'taichi15', cat: 'Exercise', mins: 15, label: 'Tai chi, 15 minutes', fx: [F('stress', -3, 15), F('balance', 2, 10), F('mood', 3, 10), F('hr', -2, 10)] },
    { id: 'sit10', cat: 'Environment', mins: 10, label: 'Sit quietly, 10 minutes', fx: [] },
    { id: 'sit30', cat: 'Environment', mins: 30, label: 'Sit quietly, 30 minutes', fx: [] },
    { id: 'nap20', cat: 'Environment', mins: 20, label: 'Nap, 20 minutes', fx: [F('alert', 1.5, 20), F('rt', -8, 20), F('memory', 0.8, 20), F('arith', 1.5, 20)] },
    { id: 'heat15', cat: 'Environment', mins: 15, label: 'Sit outdoors at 33°C, 15 minutes', fx: [F('temp', 0.5, 5), F('hr', 8, 5), F('arith', -2, 5), F('mood', -4, 5), F('alert', -0.6, 5)] },
    { id: 'aircon15', cat: 'Environment', mins: 15, label: 'Sit in air-conditioning at 18°C, 15 minutes', fx: [F('temp', -0.2, 5), F('alert', 0.3, 5)] },
    { id: 'cat10', cat: 'Environment', mins: 10, label: 'Sit with a community cat, 10 minutes', fx: [F('mood', 5, 5), F('stress', -3, 8), F('hr', -3, 8)] },
    { id: 'breathing10', cat: 'Environment', mins: 10, label: 'Guided breathing, 10 minutes', fx: [F('stress', -4, 8), F('hr', -4, 8), F('sbp', -3, 8), F('mood', 2, 8)] },
    { id: 'massage10', cat: 'Environment', mins: 10, label: 'Massage chair, 10 minutes', fx: [F('stress', -3, 8), F('mood', 4, 8), F('sbp', -2, 8)] },
    { id: 'chat30', cat: 'Environment', mins: 30, label: 'Chat with a neighbour, 30 minutes', fx: [F('mood', (p) => 3 + 1.0 * (p.lonely - 4.6), 5), F('stress', -1, 8)] },
    { id: 'scroll30', cat: 'Environment', mins: 30, label: 'Scroll social media, 30 minutes', fx: [F('mood', -3, 5), F('stress', 1, 5), F('alert', -0.3, 5), F('rt', 5, 5)] },
    { id: 'comedy15', cat: 'Environment', mins: 15, label: 'Watch a comedy clip, 15 minutes', fx: [F('mood', 7, 5), F('stress', -2, 8)] },
    { id: 'prices5', cat: 'Environment', mins: 5, label: 'Read a news story on the rising cost of living, 5 minutes', fx: [F('stress', (p) => 1 + 0.8 * (p.finStress - 1), 5), F('arith', (p) => -0.9 * (p.finStress - 1), 5), F('memory', (p) => -0.35 * (p.finStress - 1), 5), F('mood', -3, 5)] },
    { id: 'geology5', cat: 'Environment', mins: 5, label: 'Read a news story on local geology, 5 minutes', fx: [] },
    { id: 'classical10', cat: 'Music', mins: 10, label: 'Classical music, 10 minutes', fx: [F('stress', -2.5, 8), F('hr', -3, 8), F('mood', 2, 8)] },
    { id: 'pop10', cat: 'Music', mins: 10, label: 'Pop music, 10 minutes', fx: [F('mood', 4, 5), F('alert', 0.4, 5)] },
    { id: 'metal10', cat: 'Music', mins: 10, label: 'Heavy metal music, 10 minutes', fx: [F('hr', 5, 5), F('arith', -1.5, 3), F('stress', 1, 5), F('mood', (p) => (p.age < 35 ? 3 : -3), 5)] },
    { id: 'whitenoise10', cat: 'Music', mins: 10, label: 'White noise, 10 minutes', fx: [] }
  ];
  TREATS.forEach((t) => { t.fx = (t.fx || []).concat(t.c ? compFx(t.c) : []); });
  const curve = (dt, tp) => (dt <= 0 ? 0 : (dt / tp) * Math.exp(1 - dt / tp));
  function acuteFx(p, key, st) {
    if (!st || !st.ev) return 0; let v = 0;
    for (const e of st.ev) { const t = TREAT_BY[e.id]; if (!t) continue; for (const f of t.fx) if (f.key === key) v += f.amp(p) * p.resp * curve(st.clock - e.t + f.tp * 0.25, f.tp); }
    return v;
  }
  /* documents: records a participant may agree to share; they carry no recall or reporting bias */
  const DOCS = [
    { id: 'payslip', label: 'Payslip or CPF statement', unit: 'S$ per month', share: 0.6, get: (p) => (p.hours > 0 ? Math.round(p.income / 10) * 10 : 'NA') },
    { id: 'clinic_record', label: 'Clinic attendance record, past year', unit: 'visits', share: 0.8, get: (p) => p.gpVisits },
    { id: 'step_history', label: 'Phone step history, past 4 weeks', unit: 'steps per day', share: 0.85, get: (p) => Math.round(p.base.steps / 10) * 10 },
    { id: 'food_diary', label: 'Food diary, 7 days', unit: 'hawker meals', share: 0.7, get: (p) => p.hawker },
    { id: 'sleep_diary', label: 'Sleep diary, 7 nights', unit: 'hours per night', share: 0.7, get: (p, w) => r1(p.sleep - 0.3 + 0.6 * (hashU(w.code + p.id + 'sd') - 0.5)) },
    { id: 'report_card', label: "Child's report card", unit: 'score 0–100', share: 0.9, get: (p, w) => { const c = parentOf(p, w); return c ? c.score : 'NA'; } }
  ];
  function document(p, w, did) { const d = DOC_BY[did]; return hashU(w.code + p.id + 'doc' + did) < d.share ? d.get(p, w) : 'NA'; }

  /* effect at full adherence once the programme has bedded in (about 12 weeks) */
  const PROGRAMMES = [
    { id: 'none', label: 'No programme (usual routine)', fx: {} },
    { id: 'steps10k', label: '10,000 Steps Challenge', fx: { steps: 2600, bmi: -0.5, sbp: -3.5, dbp: -2, stress: -1.5, wellbeing: 4, sleepq: 0.3, hr: -2 } },
    { id: 'leaflet', label: 'Healthy living leaflet', fx: { steps: 250 } },
    { id: 'sleep_app', label: 'Sleep hygiene app', fx: { sleepq: 0.9, stress: -1.2, wellbeing: 2 } },
    { id: 'mindfulness', label: 'Mindfulness course', fx: { stress: -3.5, wellbeing: 5, sbp: -1.5, sleepq: 0.4 } },
    { id: 'hawker_swap', label: 'Healthier hawker choices coaching', fx: { bmi: -0.35, chol: -0.25, glucose: -0.12 } }
  ];
  const byKey = (arr) => { const o = {}; for (const a of arr) o[a.id] = a; return o; };
  const MEASURE_BY = byKey(MEASURES), PROG_BY = byKey(PROGRAMMES), SURVEY_BY = byKey(SURVEY), TREAT_BY = byKey(TREATS), DOC_BY = byKey(DOCS);

  function progEffect(p, key, prog, week) {
    if (!prog || prog.id === 'none') return 0;
    const f = PROG_BY[prog.id].fx[key]; if (!f) return 0;
    const w = Math.max(0, week - prog.start);
    return f * p.adh * Math.exp(-w / 52) * p.resp * (1 - Math.exp(-w / 4));
  }
  /* st is the visit state { clock, ev: [{id, t}] }; counts holds how often each test has been taken */
  function measure(p, mid, week, prog, rnd, w, st, counts) {
    const m = MEASURE_BY[mid];
    let v = (m.acute ? abase(p, w)[m.key] : p.base[m.key]) + progEffect(p, m.key, prog, week) + acuteFx(p, m.key, st);
    if (m.practice && counts) { v += m.practice * Math.min(counts[mid] || 0, m.pmax); counts[mid] = (counts[mid] || 0) + 1; }
    if (mid === 'weight_kg') v = v * Math.pow(p.base.height / 100, 2);
    v += m.sd * rnd();
    const k = Math.pow(10, m.dp);
    return clamp(Math.round(v * k) / k, m.lo, m.hi);
  }
  function withdrawProb(p, contacts) { return clamp(0.012 * (1.6 - logistic(p.agree)) * (1 + contacts / 6), 0, 0.5); }

  /* ---- places where students can approach people; the weights create selection bias ---- */
  const VENUES = [
    { id: 'polyclinic', label: 'Polyclinic', about: 'Waiting area on a weekday morning.', mult: 1, w: (p) => 0.3 + p.gpVisits },
    { id: 'mrt', label: 'MRT station', about: 'Platform during the morning peak. People are in a hurry.', mult: 0.7, w: (p) => (p.mode === 'MRT' ? 5 : p.mode === 'Bus' ? 1.5 : 0.4) },
    { id: 'hawker', label: 'Hawker centre', about: 'Lunchtime crowd at the tables.', mult: 1, w: (p) => 0.5 + p.hawker },
    { id: 'cc', label: 'Community club', about: 'Weekend activities and interest groups.', mult: 1.1, w: (p) => 0.3 + 2 * p.community + (p.volunteer ? 2 : 0) },
    { id: 'mall', label: 'Shopping mall', about: 'Saturday afternoon shoppers.', mult: 0.8, w: (p) => Math.exp(0.4 * (p.edu - 2.5) * 0.6) * (p.age < 40 ? 2 : 1) * (1 + p.income / 8000) },
    { id: 'park', label: 'Neighbourhood park', about: 'Evening walkers and joggers.', mult: 1, w: (p) => 0.3 + p.greenVisits + 0.5 * p.exercise },
    { id: 'school', label: 'School gate', about: 'Parents waiting at dismissal time.', mult: 0.9, w: (p, w) => (parentOf(p, w) ? 6 : 0.1) }
  ];
  const VENUE_BY = byKey(VENUES);

  function relation(p, hh) {
    const f = p.sex === 'F';
    if (p.role === 'alone') return 'Lives alone';
    if (p.role === 'flatmate') return 'Flatmate';
    if (p.role === 'grand') return f ? 'Grandmother' : 'Grandfather';
    if (p.role === 'child') return f ? 'Daughter' : 'Son';
    const kids = hh.type !== 'Couple';
    return kids ? (f ? 'Mother' : 'Father') : (f ? 'Wife' : 'Husband');
  }
  function bio(p, w) {
    const hh = w.hhById[p.hh], ms = hh.members.map((id) => w.byId[id]).filter((m) => m.id !== p.id);
    const home = HOUSING[hh.housing].replace(/^(\d)/, 'a $1').replace(/^C/, 'a c').replace(/^L/, 'a l');
    const num = ['no', 'one', 'two', 'three', 'four'];
    let withWho;
    if (p.role === 'alone') withWho = 'I live on my own';
    else if (p.role === 'flatmate') withWho = 'I share a home with ' + num[ms.length] + ' flatmate' + (ms.length > 1 ? 's' : '');
    else {
      const parts = [];
      const kids = ms.filter((m) => m.role === 'child'), gr = ms.filter((m) => m.role === 'grand'), par = ms.filter((m) => m.role === 'head' || m.role === 'partner');
      if (p.role === 'head' || p.role === 'partner') {
        if (par.length) parts.push('my ' + (par[0].sex === 'F' ? 'wife' : 'husband'));
        if (kids.length) parts.push(kids.length === 1 ? 'our child' : 'our ' + num[kids.length] + ' children');
        const law = p.role === 'partner' ? '-in-law' : '';
        if (gr.length === 2) parts.push('my parents' + law); else if (gr.length === 1) parts.push('my ' + (gr[0].sex === 'F' ? 'mother' : 'father') + law);
      } else if (p.role === 'child') {
        parts.push(par.length === 2 ? 'my parents' : 'my ' + (par[0].sex === 'F' ? 'mother' : 'father'));
        if (kids.length) parts.push(kids.length === 1 ? 'one sibling' : num[kids.length] + ' siblings');
        if (gr.length) parts.push(gr.length === 2 ? 'my grandparents' : 'my ' + (gr[0].sex === 'F' ? 'grandmother' : 'grandfather'));
      } else {
        parts.push('my ' + (ms.find((m) => m.role === 'head').sex === 'F' ? 'daughter' : 'son') + '\'s family');
      }
      withWho = 'I live with ' + (parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0]);
    }
    let s = withWho + ' in ' + home.toLowerCase().replace('hdb', 'HDB') + '.';
    if (p.mode === 'Car') s += ' I drive to work.'; else if (p.mode === 'MRT' || p.mode === 'Bus') s += ' I take public transport to ' + (p.emp === 'student' ? 'school' : 'work') + '.'; else if (p.mode) s += ' My ' + (p.emp === 'student' ? 'school' : 'workplace') + ' is close enough to walk or cycle.';
    const wk = p.volunteer ? 'I help out with community activities when I can.' : p.exercise >= 4 ? 'I like to keep active in my free time.' : p.friends >= 6 ? 'On weekends I usually meet up with friends.' : p.hhSize > 1 && p.role !== 'flatmate' ? 'I usually spend my weekends with my family.' : 'On weekends I mostly rest at home.';
    return s + ' ' + wk;
  }

  root.LRL = {
    generate: generate, history: history, siblings: siblings, kin: kin, NOW_YEAR: NOW_YEAR, answer: answer, measure: measure, progEffect: progEffect, withdrawProb: withdrawProb, makeRng: makeRng, hashU: hashU,
    relation: relation, bio: bio, parentOf: parentOf, document: document, TREATS: TREATS, DOCS: DOCS, TREAT_BY: TREAT_BY, DOC_BY: DOC_BY,
    DISTRICTS: DISTRICTS, HOUSING: HOUSING, EDU: EDU, EMP: EMP,
    SURVEY: SURVEY, MEASURES: MEASURES, PROGRAMMES: PROGRAMMES, VENUES: VENUES,
    SURVEY_BY: SURVEY_BY, MEASURE_BY: MEASURE_BY, PROG_BY: PROG_BY, VENUE_BY: VENUE_BY
  };
})(typeof window !== 'undefined' ? window : globalThis);
