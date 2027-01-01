// N-COR (26/12/2026) · o mesmo OEE tem a mesma cor em toda tela, pela faixa de Administração › Parâmetros (verde, amarelo, vermelho).
// Gabarito escrito à mão. O dia é lançado na Produção (pasta fictícia), o resumo publicado dela (Exports.build) alimenta os consumidores, e a cor é lida em:
// Produção, Situação da linha, relatório, TV, Reunião diária, ficha do dia, newsletter, PDF, Outlook e Gestão de Gel. Só dados fictícios.
// Dia de 1.000 min (06:00 às 22:40) a 1.200 peças/h: capacidade 20.000; 72% = 14.400 boas.
const assert = require('assert/strict'), genPath = require.resolve('./generate-fixtures.cjs'), gen = require(genPath), falhas = [];
require.cache[genPath].exports = async h => { const r = await gen(h); r.bases.cad.catalogos.find(x => x.codigo === '360060').vigencias.forEach(v => { v.pphNominal = 1200; }); return r; };
const abrir = require('./pasta-ficticia.cjs'), quadro = require('./quadro-pronto.cjs');
const conf = (nome, obtido, esperado) => { try { assert.deepEqual(obtido, esperado); console.log('ok ' + nome); } catch (e) { falhas.push(nome); console.error('FALHA ' + nome + ': obtido ' + JSON.stringify(obtido) + ' · esperado ' + JSON.stringify(esperado)); } };
const ONTEM = '2026-11-14', HOJE = '2026-11-15';   /* o relógio da pasta fictícia está em 15/11/2026: os dois dias têm os mesmos números */
const VD = 'verde', AM = 'amarelo', VM = 'vermelho', SEM = 'sem cor', F0 = { semaforoVerdePct: 100, semaforoAmareloPct: 90, semaforoAmarelo: true };
/* nome, boas (null = dia sem lançamento), meta % (null = sem meta), faixa, cor */
const CASOS = [
  ['72% com meta 77,5% (92,9%)', 14400, 77.5, F0, AM], ['77,5% com meta 77,5%', 15500, 77.5, F0, VD], ['77,49% com meta 77,5%', 15498, 77.5, F0, AM],
  ['69,75% com meta 77,5% (90% exato)', 13950, 77.5, F0, AM], ['69,74% com meta 77,5%', 13948, 77.5, F0, VM],
  ['72% com meta 80% (90% exato, 0,72 ÷ 0,80 = 0,8999…)', 14400, 80, F0, AM], ['71,99% com meta 80%', 14398, 80, F0, VM],
  ['0% digitado', 0, 77.5, F0, VM], ['72% sem meta', 14400, null, F0, SEM], ['dia sem lançamento', null, 77.5, F0, SEM],
  ['72% sem amarelo', 14400, 77.5, { ...F0, semaforoAmarelo: false }, VM], ['74% na faixa 95/85', 14800, 77.5, { semaforoVerdePct: 95, semaforoAmareloPct: 85 }, VD],
  ['faixa em parte: só verde 95, 74%', 14800, 77.5, { semaforoVerdePct: 95 }, VD], ['faixa em parte: só verde 95, 72%', 14400, 77.5, { semaforoVerdePct: 95 }, AM],
  ['faixa em parte: só "Usar amarelo" desligado, 72%', 14400, 77.5, { semaforoAmarelo: false }, VM], ['faixa em parte: só amarelo 80, 63%', 12600, 77.5, { semaforoAmareloPct: 80 }, AM],
  ['nenhuma faixa gravada, 72%', 14400, 77.5, {}, AM]
];
const PCT = ['72,0%', '77,5%', '77,5%', '69,8%', '69,7%', '72,0%', '72,0%', '0,0%', '72,0%', '–', '72,0%', '74,0%', '74,0%', '72,0%', '72,0%', '63,0%', '72,0%'];
const COR = { ok: VD, good: VD, positive: VD, warn: AM, crit: VM, bad: VM, none: SEM, '': SEM };
/* contraste do texto e do traço contra o fundo de verdade, no tema pedido */
const CONTRASTE = () => { window.contraste = (el, prop = 'color') => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = s => { c.clearRect(0, 0, 1, 1); c.fillStyle = s; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
  const lum = v => { const [r, g, b] = v.slice(0, 3).map(x => (x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }; let e = el, f; do f = rgb(getComputedStyle(e).backgroundColor); while (f[3] < 255 && (e = e.parentElement)); if (f[3] < 255) f = [255, 255, 255];
  const a = lum(rgb(getComputedStyle(el)[prop])), b = lum(f); return Math.round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) * 10) / 10; }; };

abrir('oee', 'Módulo Produção', async (f, p, erros) => {
  /* ---------- 1 · Produção: cor da tela e resumo publicado de cada caso ---------- */
  const prod = await f.evaluate(async ({ casos, dias }) => {
    const modelo = db().productionDays.find(d => !d.deleted && d.shifts.length), C0 = structuredClone(Store.S.cadDoc), out = [];
    const dia = (date, boas) => { const id = 'nc' + date, d = Object.assign(structuredClone(modelo), { id, date, _rev: 1, status: 'fechado', scrapMode: 'shift', scrapDay: null, events: [] }), L = []; let r = boas || 0;
      for (let m = 360, i = 0; m < 1360; m += 60, i++) { const fim = Math.min(m + 60, 1360), g = Math.min(r, (fim - m) * 20); r -= g; L.push({ id: id + 'i' + i, start: m, end: fim, catalogId: null, good: boas == null ? null : g, note: '' }); }
      d.shifts = [{ ...structuredClone(modelo.shifts[0]), id: id + 's', status: 'fechado', snap: { ...modelo.shifts[0].snap, start: '06:00', end: '22:40' }, scrap: boas == null ? null : 0, sqdcp: undefined, intervals: L }]; return d; };
    for (const [nome, boas, meta, faixa] of casos) {
      const C = structuredClone(C0); for (const k of ['semaforoVerdePct', 'semaforoAmareloPct', 'semaforoAmarelo']) delete C.parametros[k]; Object.assign(C.parametros, faixa);
      C.metasOee.forEach(m => m.vigencias.forEach(v => { v.pph = 1200; v.oeeMetaPct = meta || 77.5; }));
      Store.S.cadDoc = C; Store.aplicarCadastro(C); const d = db(); d.productionDays = dias.map(x => dia(x, boas)); d.server = null; Engine.bumpConfig();
      Object.assign(App.filters, { from: dias[0], to: dias[0], shiftId: '', catalogId: '', machineId: '', status: '' }); App.prefs.panel = { ...(App.prefs.panel || {}), view: 'padrao' }; go('overview'); renderNow(); await new Promise(r => setTimeout(r, 60));
      const st = document.querySelector('#main .vgl-st'), ex = JSON.parse(JSON.stringify(Exports.build(d))); if (meta == null) for (const L of [ex.porDia, ex.porDiaTurno, ex.porMes]) L.forEach(x => { x.oeeMeta = null; x.metaDec = null; x.metaOp = null; });   /* resumo com OEE e sem meta */
      out.push({ nome, params: C.parametros, tela: st ? st.className.replace('vgl-st', '').trim() : '', texto: st ? st.textContent : '', faixa: d.settings.semaphore, ex });
    }
    return out;
  }, { casos: CASOS, dias: [ONTEM, HOJE] });
  prod.forEach((r, i) => { const esp = CASOS[i][4]; if (CASOS[i][2] == null) return; conf(r.nome + ' · Produção', COR[r.tela], esp); conf(r.nome + ' · resumo publicado (OEE do mês)', COR[r.ex.kpis[0][3]], esp); });
  conf('Produção diz a situação por escrito', [0, 1, 4].map(i => prod[i].texto), ['Atenção: perto da meta', 'Na meta', 'Abaixo da meta']);

  /* cor pela faixa, frase pelo valor: 74% com meta 77,5% na faixa 95/85 é verde e está abaixo da meta */
  conf('faixa 95/85, 74% · Produção: frase pelo valor', prod[11].texto, 'Abaixo da meta');
  conf('faixa 95/85 · legenda e dica do gráfico, selo e e-mail', await f.evaluate(async () => {
    const S = db().settings, s0 = S.semaphore; try { S.semaphore = { green: 0.95, yellow: 0.85 }; Engine.bumpConfig();
      const e = document.createElement('div'); e.innerHTML = Charts.combo({ x: ['a', 'b'], xName: 'Dia', bars: [{ name: 'OEE', values: [0.74, 0.775], meta: [0.775, 0.775], color: 'red' }] }); const leg = e.querySelector('.legend').textContent;
      const selo = document.createElement('div'); selo.innerHTML = semB('ok', null, 0.74 / 0.775) + semB('ok', null, 1) + semB('warn', null, 0.9) + semB('crit', null, 0.5) + semB('sem', null, null); return [/a partir de 95% da meta/.test(leg), /na meta ou acima/.test(leg), [...selo.children].map(x => x.title)]; } finally { S.semaphore = s0; Engine.bumpConfig(); }
  }), [true, false, ['Abaixo', 'Na meta', 'Atenção', 'Abaixo', 'Sem dados']]);
  conf('faixa 95/85 · histórico do plano: selo pelo valor contra o ritmo esperado', await f.evaluate(() => { const S = db().settings, s0 = S.semaphore; try { S.semaphore = { green: 0.95, yellow: 0.85 }; Engine.bumpConfig(); const linha = real => { const e = document.createElement('div'); e.innerHTML = App.views.plan.table({ rows: [], P0: { total: 1000 }, PL: { total: 1000 }, real, mtd: real / 1000, saldo: real - 500, needRem: 10, paceTarget: 500 }); const x = e.querySelector('.total .sem'); return [x.title, x.classList.contains('ok')]; }; return [linha(480), linha(500)]; } finally { S.semaphore = s0; Engine.bumpConfig(); } }), [['Abaixo', true], ['Na meta', true]]);
  /* PDF e e-mail da Produção, e meta de OEE vazia com PPH preenchido. No PDF: atenção em amarelo escuro, abaixo em vermelho, na meta sem cor */
  const px = await f.evaluate(async ({ dia, L }) => {
    const out = {}, t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '', C0 = structuredClone(Store.S.cadDoc), J = await Libs.loadPDF();
    for (const [nome, boas, meta, faixa] of L) {
      const C = structuredClone(C0); Object.assign(C.parametros, { semaforoVerdePct: 100, semaforoAmareloPct: 90, semaforoAmarelo: true }, faixa); C.metasOee.forEach(m => m.vigencias.forEach(v => { v.pph = 1200; v.oeeMetaPct = meta; })); Store.S.cadDoc = C; Store.aplicarCadastro(C);
      const D = db().productionDays.find(x => x.date === dia); let r = boas; D.shifts[0].intervals.forEach(i => { i.good = Math.min(r, (i.end - i.start) * 20); r -= i.good; }); D._rev++; Engine.bumpConfig();
      App.rep = null; Object.assign(rpState(), { type: 'day', date: dia }); go('reports'); renderNow(); await new Promise(q => setTimeout(q, 300)); const dl = [], L0 = Libs.loadPDF;
      Libs.loadPDF = async () => function (o) { const d = new J(o), st = d.setTextColor.bind(d), tx = d.text.bind(d); let c; d.setTextColor = (...x) => { c = x.join(','); return st(...x); }; d.text = (s, ...x) => { dl.push([String(s), c]); return tx(s, ...x); }; d.save = () => { }; return d; };
      try { await rpPdf({ M: App.rep.model || rpModel(App.rep), sum: '', note: '', doc: document.querySelector('#rpDoc') || document.createElement('div') }); } finally { Libs.loadPDF = L0; }
      const em = document.createElement('div'); em.innerHTML = await EmailDia.html({ note: '' }, false); go('overview'); renderNow(); await new Promise(q => setTimeout(q, 60)); const v = document.querySelector('#main .vgl-oee');
      out[nome] = { pdf: dl[dl.findIndex(x => /^OEE/i.test(x[0])) + 1][1], email: (t(em).match(/OEE (na meta ou acima|perto da meta|abaixo da meta|sem meta)/) || [''])[0], tela: t(v.querySelector('.vgl-st')), cor: v.querySelector('.vgl-st').className.replace('vgl-st', '').trim(), meta: [...v.querySelectorAll('.mt b')].map(t) };
    }
    Store.S.cadDoc = C0; Store.aplicarCadastro(C0); Engine.bumpConfig(); return out;
  }, { dia: ONTEM, L: [['atenção', 14400, 77.5, {}], ['abaixo', 12600, 77.5, {}], ['na meta', 16000, 77.5, {}], ['95/85', 14800, 77.5, { semaforoVerdePct: 95, semaforoAmareloPct: 85 }], ['meta vazia', 14400, null, {}]] });
  for (const [n, esp] of [['atenção', ['143,90,0', 'OEE perto da meta', 'Atenção: perto da meta', AM]], ['abaixo', ['194,42,42', 'OEE abaixo da meta', 'Abaixo da meta', VM]], ['na meta', ['21,34,47', 'OEE na meta ou acima', 'Na meta', VD]], ['95/85', ['21,34,47', 'OEE abaixo da meta', 'Abaixo da meta', VD]], ['meta vazia', ['21,34,47', 'OEE sem meta', 'Sem meta vigente', SEM]]])
    conf('Produção, ' + n + ' · PDF, e-mail, frase e cor da tela', [px[n].pdf, px[n].email, px[n].tela, COR[px[n].cor]], esp);
  conf('Produção, meta vazia · meta e desvio como ausência', px['meta vazia'].meta, ['—', '—']);

  /* ---------- 2 · Administração: Situação, relatório, TV, Reunião, newsletter, PDF, Outlook e ficha do dia ---------- */
  await p.evaluate(() => { location.hash = '#/portal'; });
  const a = await quadro(p, 'Módulo Administração'); await a.waitForFunction(() => window.vacPagina?.pronto() && typeof kpisPer === 'function' && Cad.D, null, { timeout: 60000 }); await a.evaluate(CONTRASTE);
  const lerAdm = (ex, params, op = {}) => a.evaluate(async ({ ex, params, ontem, op }) => {
    const P0 = Cad.D.parametros, D0 = { ...MOD.data }, cx = document.createElement('div'), cls = e => e ? ['bad', 'good', 'warn', 'ok', 'crit'].filter(c => e.classList.contains(c)).join('+') : 'ausente', t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
    const por = (raiz, lab, sL, sV) => { const x = [...raiz.querySelectorAll(sL)].find(e => t(e).startsWith(lab)); return x && x.parentElement.querySelector(sV); };
    try {
      Cad.D.parametros = params; MOD.data = { oee: { sys: sysOf('oee'), kpis: ex.kpis, pend: [], ex } }; document.body.appendChild(cx); const r = {}, boa = {}, ctr = {};
      const le = (onde, raiz, sL, sV, lab = 'OEE') => { const e = por(raiz, lab, sL, sV); r[onde] = cls(e); ctr[onde] = e && r[onde] === 'warn' ? contraste(e) : null; const b = por(raiz, lab.replace('OEE', 'Produção boa'), sL, sV); if (b) boa[onde] = cls(b); return e; };
      Object.assign(Per, { sel: 'custom', de: ontem, ate: ontem });
      cx.innerHTML = card(sysOf('oee')); r.valor = t(le('Situação', cx, '.l', '.v')); r.sub = t(por(cx, 'OEE', '.l', '.s'));
      cx.innerHTML = Report.html(relDoc()); le('relatório', cx, '.rk span', 'b');
      cx.innerHTML = '<div class="tv">' + tvSlides()[0].html + '</div>'; le('TV', cx, '.l', '.v', sysOf('oee').nome + ' · OEE');
      Per.sel = 'turno'; Per.dia = ontem; Per.turno = ex.porDiaTurno.length ? ex.porDiaTurno[0].turno : 'T1'; cx.innerHTML = card(sysOf('oee')); if (por(cx, 'OEE', '.l', '.v')) le('Situação, 1 turno', cx, '.l', '.v'); Per.sel = 'custom';
      Reu.dia = ontem; Reu.rec = 'dia'; viewReuniao(cx); { const k = [...cx.querySelectorAll('.reu-k .kpi')].find(e => /^OEE/.test(t(e))); r['Reunião'] = cls(k); if (r['Reunião'] === 'warn') ctr['Reunião'] = contraste(k.querySelector('.v')); }
      { const x = adaptOEEBruto({ productionDays: [], exports: ex }).kpis[1]; if (x[0] === 'OEE do mês') r['OEE do mês (base)'] = x[3]; }
      News.modo = 'livre'; News.de = News.ate = ontem; Object.assign(News.secs, { proc: true, par: false, eq: false, waste: false, atr: false }); const nd = newsDoc(), it = (nd.blocos.find(b => b.titulo === 'O processo em números') || {}).itens;
      r.frase = ((nd.blocos.find(b => /resumo/i.test(b.titulo || '')) || {}).texto || '').split('\n')[0];
      if (it) { r.newsletter = it[0][3]; boa.newsletter = it[1][3];
        cx.innerHTML = vacEmail.html(await vacEmail.deDoc(nd, { img: false })); const v = [...cx.querySelectorAll('td>div')].filter(e => /^OEE$/i.test(t(e))).map(e => e.nextElementSibling)[0]; r.outlook = getComputedStyle(v).color; ctr.outlook = contraste(v); r.outlookFaixa = getComputedStyle(v.parentElement).borderLeftColor;
        cx.innerHTML = Report.html(nd, { inline: true }); { const e = [...cx.querySelectorAll('td>div')].find(e => t(e) === 'OEE').nextElementSibling; r.colado = getComputedStyle(e).color; ctr.colado = contraste(e); }
        const L0 = Libs.pdf, J = await Libs.pdf(), dl = []; try { Libs.pdf = async () => function (o) { const d = new J(o), st = d.setTextColor.bind(d), tx = d.text.bind(d); let c; d.setTextColor = (...x) => { c = x.join(','); return st(...x); }; d.text = (s, ...x) => { dl.push([String(s), c]); return tx(s, ...x); }; d.save = () => { }; return d; }; await Report.pdf({ ...nd, blocos: [{ tipo: 'kpis', itens: [it[0]] }] }); } finally { Libs.pdf = L0; }
        r.pdf = dl[dl.findIndex(x => x[0].trim() === 'OEE') + 1][1]; }
      vacFicha._S.dados = { oee: { estado: 'pasta', pasta: 'teste', geradoEm: ex.geradoEm, d: ex } }; vacFicha._S.idx = null; const c0 = vacFicha.carregar; vacFicha._S.aberto = null;
      await vacFicha.abrir('dia', ontem); await new Promise(q => setTimeout(q, 120)); vacFicha._S.dados = { oee: { estado: 'pasta', pasta: 'teste', geradoEm: ex.geradoEm, d: ex } }; document.querySelector('#vacFicha [data-vf-modo="res"]').click(); await new Promise(q => setTimeout(q, 30));
      { const e = document.querySelector('#vacFicha .vf-frase'); r.ficha = e ? cls(e) : ''; r.fichaTxt = t(e); if (r.ficha === 'warn') ctr.ficha = contraste(e, 'borderLeftColor'); } vacFicha.fechar();
      return { r, boa, ctr };
    } finally { cx.remove(); Cad.D.parametros = P0; MOD.data = D0; }
  }, { ex, params, ontem: ONTEM, op });
  const RGB = { 'rgb(29, 128, 72)': VD, '29,128,72': VD, 'rgb(20, 128, 74)': VD, 'rgb(143, 90, 0)': AM, '143,90,0': AM, 'rgb(215, 139, 17)': AM, 'rgb(194, 42, 42)': VM, '194,42,42': VM, 'rgb(201, 70, 69)': VM, 'rgb(21, 34, 47)': SEM, 'rgb(16, 47, 85)': SEM, '21,34,47': SEM, 'rgb(13, 94, 156)': SEM, 'rgb(27, 42, 58)': SEM };
  const cor = x => COR[x] !== undefined ? COR[x] : RGB[x] || x;
  for (let i = 0; i < prod.length; i++) {
    const { r, ctr } = await lerAdm(prod[i].ex, prod[i].params), esp = CASOS[i][4], nome = CASOS[i][0], sub = r.sub; conf(nome + ' · OEE mostrado', r.valor, PCT[i]);
    for (const onde of ['Situação', 'Situação, 1 turno', 'relatório', 'TV', 'Reunião', 'OEE do mês (base)', 'newsletter', 'outlook', 'outlookFaixa', 'colado', 'pdf', 'ficha']) if (r[onde] !== undefined) conf(nome + ' · ' + onde, cor(r[onde]), esp); else if (CASOS[i][1] != null) conf(nome + ' · ' + onde, 'não apareceu', esp);
    if (CASOS[i][2] != null && CASOS[i][1] != null) { const m = String(CASOS[i][2].toFixed(1)).replace('.', ',') + '%', na = CASOS[i][1] / 200 >= CASOS[i][2]; conf(nome + ' · a meta está escrita ao lado do valor', sub, 'meta ' + m);
      conf(nome + ' · frase pelo valor', [new RegExp((na ? 'dentro' : 'abaixo') + ' da meta').test(r.frase), new RegExp(na ? 'na meta' : 'abaixo da meta').test(r.fichaTxt)], [true, true]); }
    for (const [k, v] of Object.entries(ctr)) if (v != null && v < (/ficha/.test(k) ? 3 : 4.4)) conf(nome + ' · contraste em ' + k, v, '4,4 ou mais (traço: 3)');
  }

  /* produção boa: mesma faixa (meta operacional 78.000) */
  for (const [boas, esp] of [[78000, VD], [77999, AM], [72000, AM], [70200, AM], [70199, VM], [0, VM]]) {
    const ex = structuredClone(prod[0].ex); for (const L of [ex.porDia, ex.porDiaTurno]) L.forEach(x => { x.boa = boas; x.metaOp = 78000; x.cap = 100000; });
    const { boa } = await lerAdm(ex, prod[0].params); for (const onde of ['Situação', 'Situação, 1 turno', 'relatório', 'TV', 'newsletter']) conf(`produção boa ${boas} de 78.000 · ${onde}`, cor(boa[onde]), esp);
  }

  /* tema escuro: a cor de atenção continua legível, inclusive no relatório, que tem fundo branco nos dois temas */
  await a.evaluate(() => document.documentElement.setAttribute('data-vac-host-theme', 'dark'));
  { const { ctr } = await lerAdm(prod[0].ex, prod[0].params); for (const k of ['Situação', 'relatório', 'TV', 'Reunião', 'ficha']) conf('tema escuro · contraste em ' + k + ' (' + ctr[k] + ')', ctr[k] >= 4.4, true); }
  await a.evaluate(() => document.documentElement.setAttribute('data-vac-host-theme', 'light'));

  /* ---------- 3 · Gel baixado × teórico (na Administração) ---------- */
  for (const [nome, L, valor, esp, sub] of [
    ['100 kg de teórico, 0 baixado', [[100, 0]], '-100,0%', SEM, 'teórico 100 kg · sem baixa registrada'], ['dois dias sem baixa', [[100, 0], [100, 0]], '-100,0%', SEM, 'teórico 200 kg · sem baixa registrada'],
    ['100/0 e 100/190', [[100, 0], [100, 190]], '-5,0%', VD, 'teórico 200 kg'], ['100/100', [[100, 100]], '+0,0%', VD, 'teórico 100 kg'], ['100/101', [[100, 101]], '+1,0%', VM, 'teórico 100 kg'],
    /* GEL-COR-RESTO: abaixo de -8% (faixa da Gestão de Gel), falta baixa: sem cor */ ['baixa mínima', [[100, 0.5]], '-99,5%', SEM, 'teórico 100 kg · baixa incompleta'], ['9% abaixo', [[100, 91]], '-9,0%', SEM, 'teórico 100 kg · baixa incompleta'], ['7% abaixo', [[100, 93]], '-7,0%', VD, 'teórico 100 kg'], ['teórico 0, baixado 0', [[0, 0]], '–', SEM, ''], ['sem teórico', [[null, 0]], '–', SEM, '0 de 1 dias comparáveis'],
    ['parte dos dias comparáveis', [[100, 0], [null, 50]], '-100,0%', SEM, 'teórico 100 kg · sem baixa registrada · 1 de 2 dias comparáveis']])
    conf('gel ' + nome, await a.evaluate(({ L, cor }) => { const D0 = MOD.data; try { MOD.data = { gel: { sys: sysOf('gel'), kpis: [], pend: [], ex: { porDiaGel: L.map(([teoKg, baixadoKg], i) => ({ dia: '2026-11-0' + (i + 1), tubos: 100, teoKg, baixadoKg })) } } }; Object.assign(Per, { sel: 'custom', de: '2026-11-01', ate: '2026-11-09' }); const k = kpisPer('gel').kpis.find(x => x[0] === 'Baixado × teórico'); return [k[1], cor[k[3]], k[2]]; } finally { MOD.data = D0; } }, { L, cor: COR }), [valor, esp, sub]);

  /* ---------- 4 · Gestão de Gel: cartões, cor do relatório e gráfico ---------- */
  await p.evaluate(() => { location.hash = '#/gel'; });
  const g = await quadro(p, 'Módulo Gestão de Gel'); await g.waitForFunction(() => window.vacPagina?.pronto() && typeof tabKpis === 'function' && typeof S !== 'undefined' && S && S.config, null, { timeout: 60000 }); await g.evaluate(CONTRASTE);
  /* copiaEm sempre novo: a casca relê o cadastro da pasta no meio do teste e o navegador ignora a regravação de texto idêntico */
  const lerGel = (ex, params) => g.evaluate(({ ex, params, dia, hoje }) => {
    const o0 = GelProd.oee, og = GelProd.orig, k0 = localStorage.getItem('vac.cadastros'), pl = S.prodlog; try {
      localStorage.setItem('vac.cadastros', JSON.stringify({ ...JSON.parse(k0 || '{}'), parametros: params, copiaEm: 't' + Math.random() })); GelProd.oee = { d: ex, geradoEm: ex.geradoEm }; S.prodlog = {}; GelProd.orig = {}; GelProd.aplicar(); memoClear(); const r = {}, C = {};
      const k = (cls, l, v, s) => { if (/^OEE/.test(l)) C[l] = [cls, v, s]; return ''; }; tabKpis('prod', k); tabKpis('painel', k); r.semana = (C['OEE · semana'] || ['?'])[0].replace('k-', ''); r.hoje = (C['OEE · hoje'] || ['?'])[0].replace('k-', ''); r.subs = [C['OEE · semana'][2], C['OEE · hoje'][2]];
      r.relatorio = oeeColor(oeeProd([dia]), [dia]).replace(/var\(--(\w+)\)/, '$1').replace('inherit', ''); const v = oeeProd([dia]), op = oeeChartOpts([{ days: [{ k: dia }], s: { oee: v } }], [], 'col'); r.grafico = v == null ? '' : op.bars[0].cols[0].replace(/var\(--(\w+)\)/, '$1').replace('accent', ''); r.legenda = op.legBars.map(x => x[0]);
      const e = document.createElement('div'); e.innerHTML = '<div class="kpi k-warn"><span class="v">72%</span></div>'; document.querySelector('#kpis').appendChild(e); r.ctr = {}; const st = document.createElement('style'); st.textContent = '*{transition:none!important}'; document.head.appendChild(st); for (const t of ['light', 'dark']) { document.documentElement.setAttribute('data-vac-host-theme', t); r.ctr[t] = contraste(e.querySelector('.v')); } document.documentElement.setAttribute('data-vac-host-theme', 'light'); e.remove(); st.remove(); return r;
    } finally { GelProd.oee = o0; GelProd.orig = og; S.prodlog = pl; if (k0 == null) localStorage.removeItem('vac.cadastros'); else localStorage.setItem('vac.cadastros', k0); memoClear(); }
  }, { ex, params, dia: ONTEM, hoje: HOJE });
  for (let i = 0; i < prod.length; i++) { const r = await lerGel(prod[i].ex, prod[i].params), esp = CASOS[i][4], nome = CASOS[i][0];
    for (const onde of ['semana', 'hoje', 'relatorio', 'grafico']) conf(nome + ' · Gel, ' + onde, COR[r[onde]] ?? r[onde], esp);
    if (CASOS[i][1] != null && CASOS[i][2] != null) { conf(nome + ' · Gel mostra a meta nos dois cartões', r.subs.map(s => /meta (77,50?|80,00?)%/.test(s)), [true, true]);
      const semAm = prod[i].params.semaforoAmarelo === false; conf(nome + ' · legenda do gráfico', r.legenda.slice(0, -1), [+prod[i].params.semaforoVerdePct === 95 ? 'A partir de 95% da meta' : 'Na meta', ...(semAm ? [] : ['Na faixa de atenção']), 'Abaixo da meta']); }
    if (!i) conf('Gel · os dois temas foram medidos', r.ctr.light !== r.ctr.dark, true); if (!i) conf('Gel · contraste da atenção nos dois temas (' + JSON.stringify(r.ctr) + ')', r.ctr.light >= 4.4 && r.ctr.dark >= 4.4, true); }
  /* meta que mudou hoje (70% hoje, 80% nos 13 dias antes), OEE 72%: hoje é verde, os outros dias amarelo. A cor e a meta escrita saem da meta do período mostrado, não da média de 30 dias (79,29%) */
  /* N-HOJE: o OEE e a meta do dia no Gel saem de porDia; as linhas fictícias (um turno por dia) vão iguais nas duas listas, como a Produção publica */
  conf('Gel · meta nova no meio dos 30 dias', await g.evaluate(({ ex, H }) => {
    const k0 = localStorage.getItem('vac.cadastros'), o0 = GelProd.oee, og = GelProd.orig, pl = S.prodlog, li = GelProd.lidoEm, d0 = ui.rgDraft, r = {}, cor = x => (/(ok|warn|crit)/.exec(x || '') || ['nenhuma'])[0], cx = document.createElement('div');
    try {
      { const c = JSON.parse(k0 || '{}'); localStorage.setItem('vac.cadastros', JSON.stringify({ ...c, parametros: { ...c.parametros, semaforoVerdePct: 100, semaforoAmareloPct: 90, semaforoAmarelo: true }, copiaEm: 't' + Math.random() })); }   /* faixa explícita: a Administração pode ter publicado a faixa do caso anterior enquanto era lida */
      const t0 = ex.porDiaTurno.find(x => x.dia === H), tn = shiftAtRaw(H).turns[0].n, L = []; for (let i = 0; i < 14; i++) L.push({ ...t0, turno: tn, dia: addDays(H, -i), oeeMeta: i ? 0.8 : 0.7, oee: 0.72, boa: 14400, cap: 20000 });
      GelProd.oee = { d: { ...ex, porDiaTurno: L, porDia: L }, geradoEm: ex.geradoEm }; GelProd.lidoEm = Date.now(); S.prodlog = {}; GelProd.orig = {}; GelProd.aplicar(); memoClear(); document.body.appendChild(cx);
      const st = (h, l) => { cx.innerHTML = h; const e = [...cx.querySelectorAll('.stat')].find(x => x.textContent.trim().startsWith(l)); return [cor(e.querySelector('.v').getAttribute('style')), (/meta ([\d,]+%)/.exec(e.textContent) || [])[1]]; };
      r.media = pct(oeeMeta()); r.diaRegistro = st(rgResultHtml(prodCalc(H, S.prodlog[H] || { turns: {} })), 'OEE do dia')[0];
      r.relatorio = st(gelReportHtml(gelReport({ pre: 'custom', from: H, to: H })), 'OEE'); r.relatorioAntes = st(gelReportHtml(gelReport({ pre: 'custom', from: addDays(H, -3), to: addDays(H, -1) })), 'OEE');
      const C = {}, k = (c, l, v, s) => { if (/^OEE/.test(l)) C[l] = [cor(c), (/meta ([\d,]+%)/.exec(s) || [])[1]]; return ''; }; tabKpis('painel', k); tabKpis('prod', k); r.hoje = C['OEE · hoje']; const [a, b] = dbOpenWeek(), ks = []; for (let q = a; q <= b; q = addDays(q, 1)) ks.push(q); r.semanaMesmaMeta = C['OEE · semana'][1] === pct(oeeMeta(ks));
      cx.innerHTML = '<span data-rglive="' + tn + '|o"></span>'; ui.rgDraft = { date: H, turns: { [tn]: { t: 14400 } } }; rgTurnLive(); r.turno = cor(cx.firstChild.style.color); ui.rgDraft = d0;
      const G = dbData(addDays(H, -2), H, {}, 'dia', 'gel'), x = { G, T: G.T, o: { grp: 'dia', meas: 'gel' }, f: {}, csv: {}, a: addDays(H, -2), b: H }, op = oeeChartOpts(G.B, [], 'col'); r.colunas = op.bars[0].cols.map(cor); r.linhaMeta = [op.refs.length, (op.lines || []).map(l => [l.name, l.vals.map(v => Math.round(v))])];
      const um = oeeChartOpts(G.B.slice(0, 2), [], 'col'); r.metaUnica = [um.refs.map(q => Math.round(q.v)), (um.lines || []).length, um.legBars[um.legBars.length - 1][0]];
      const Gh = dbData(H, H, {}, 'dia', 'gel'), v = DBK.oee.c({ ...x, G: Gh, T: Gh.T }); r.painel = [cor(v.col), (/meta ([\d,]+%)/.exec(v.s) || [])[1]];
      cx.innerHTML = Object.values(DBB).find(b => b.l === 'Detalhe por período').r(x).h; r.detalhe = [...cx.querySelectorAll('tbody tr')].map(e => cor(e.children[5].getAttribute('style')));
      return r;
    } finally { cx.remove(); if (k0 == null) localStorage.removeItem('vac.cadastros'); else localStorage.setItem('vac.cadastros', k0); ui.rgDraft = d0; GelProd.oee = o0; GelProd.orig = og; S.prodlog = pl; GelProd.lidoEm = li; memoClear(); }
  }, { ex: prod[0].ex, H: HOJE }), { media: '79,29%', diaRegistro: 'ok', relatorio: ['ok', '70,00%'], relatorioAntes: ['warn', '80,00%'], hoje: ['ok', '70,00%'], semanaMesmaMeta: true, turno: 'ok', colunas: ['warn', 'warn', 'ok'], linhaMeta: [0, [['Meta do período', [80, 80, 70]]]], metaUnica: [[80], 0, 'Meta 80,00%'], painel: ['ok', '70,00%'], detalhe: ['warn', 'warn', 'ok'] });
  /* período sem OEE: a linha e a legenda da meta continuam, com a meta publicada do período (sem lançamento não há capacidade) */
  conf('Gel · período sem OEE mantém a meta no gráfico', await g.evaluate(({ ex, H }) => {
    const o0 = GelProd.oee, og = GelProd.orig, pl = S.prodlog, r = {}; const ver = (metas, com) => { const linhas = metas.map((m, i) => ({ dia: addDays(H, i - metas.length + 1), turno: 'T1', oeeMeta: m, oee: com[i] ? 0.72 : null, boa: com[i] ? 14400 : null, cap: com[i] ? 20000 : null, semLancamento: !com[i] })); GelProd.oee = { d: { ...ex, porDiaTurno: linhas, porDia: linhas }, geradoEm: ex.geradoEm }; memoClear();
      const B = metas.map((m, i) => { const k = addDays(H, i - metas.length + 1); return { days: [{ k }], s: { oee: oeeProd([k]) } }; }); return ['col', 'line'].map(q => { const o = oeeChartOpts(B, [], q), L = (o.lines || []).find(l => l.name === 'Meta do período'); return [o.refs.map(x => Math.round(x.v * 10) / 10), L ? L.vals.map(v => v == null ? null : Math.round(v)) : [], (o.legBars || []).map(x => x[0]).filter(x => /^Meta/.test(x))]; }); };
    try { r.vazio = ver([0.775, 0.775], [0, 0]); r.buraco = ver([0.8, 0.8, 0.7], [1, 0, 1]); return r; } finally { GelProd.oee = o0; GelProd.orig = og; S.prodlog = pl; memoClear(); }
  }, { ex: prod[0].ex, H: HOJE }), { vazio: [[[77.5], [], ['Meta 77,50%']], [[77.5], [], []]], buraco: [[[], [80, 80, 70], []], [[], [80, 80, 70], []]] });

  /* ---------- 5 · Início (Visão da linha): faixa 95/85, 74% com meta 77,5%: verde, e a frase diz abaixo da meta ---------- */
  /* produção boa: 14.800 contra a meta operacional publicada (arredondada para cima por hora) fica em atenção; ver N-COR nos documentos */
  conf('Início · razão da produção boa publicada', (x => x.boa / x.metaOp >= 0.85 && x.boa / x.metaOp < 0.95)(prod[11].ex.porDia.find(x => x.dia === HOJE)), true);
  await p.evaluate(async ({ ex }) => { const muda = async (nome, fn) => { const h = await window.fixtureDir.getFileHandle(nome), d = JSON.parse(await (await h.getFile()).text()); fn(d); const w = await h.createWritable(); await w.write(JSON.stringify(d)); await w.close(); };
    await muda('vacutainer-cadastros.json', d => { d.rev = (+d.rev || 0) + 1; Object.assign(d.parametros = d.parametros || {}, { semaforoVerdePct: 95, semaforoAmareloPct: 85, semaforoAmarelo: true }); }); await muda('oee-vacutainer-base.json', d => { d.exports = ex; }); location.hash = '#/inicio'; }, { ex: prod[11].ex });
  await p.locator('.executive-metrics .metric.positive').filter({ hasText: 'OEE publicado' }).waitFor({ timeout: 130000 }).catch(() => { });   /* a casca relê as bases a cada 60 s */
  conf('Início, faixa 95/85 · frase, selo e legenda', await p.evaluate(() => { const m = l => [...document.querySelectorAll('.executive-metrics .metric')].find(x => x.textContent.includes(l)), le = l => { const e = m(l), t = e.querySelector('.metric-sr'); return [e.className.replace('metric', '').trim(), t ? t.textContent.trim() : '', !!e.querySelector('.metric-delta svg')]; };
    return { oee: le('OEE publicado'), boa: le('Produção boa'), legenda: [...document.querySelectorAll('.chart-legend span')].map(x => x.textContent).slice(0, 3) }; }), { oee: ['positive', 'Abaixo da meta:', false], boa: ['attention', 'Atenção:', true], legenda: ['A partir de 95% da meta', 'Atenção', 'Abaixo da meta'] });
  conf('sem erro de JavaScript', erros, []);
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok cor-oee');
}).catch(e => { console.error(e); process.exit(1); });
