// COR-CELULAR (28/12/2026) · os Indicadores do celular pintam o OEE e a Produção boa pela faixa de Administração › Parâmetros, como o computador (N-COR).
// 7 dias sorteados, com turno da noite (22h às 6h), lançados na Produção; o resumo publicado alimenta o cartão da Administração e o pacote do celular. Em cada faixa, dia e turno,
// as duas cores são iguais. Mais o gabarito escrito à mão, o pacote antigo (sem a faixa) e o tamanho do QR. Só dados fictícios.
const quadro = require('./quadro-pronto.cjs'), celular = require('./celular-indicadores-aux.cjs');
require('./oee-hoje-aux.cjs')('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros, sessao }) => {
  await alvo('2026-11-23', 10, 0); await sessao(p);
  const R = celular.sorteio(20261228), n = (a, b) => a + Math.round(R() * (b - a)), DIAS = [];   /* seg 16/11 a dom 22/11: inclui o sábado */
  for (let i = 0; i < 7; i++) DIAS.push(['2026-11-' + (16 + i), [[6, 14], [14, 22], [22, 30]].map(([a, b]) => { const m = [660, 710, 750, 810, 870][n(0, 4)]; return [a, b, R() < .12 ? null : Array.from({ length: b - a }, () => n(m - 40, Math.min(1000, m + 40))), n(0, 90)]; })]);
  const ex = await f.evaluate(L => { por(L.map(([d, t]) => { const x = dia(d, t, [], { status: 'fechado' }); x.shifts.forEach((s, i) => { s.snap.code = 'T' + (i + 1); }); return x; })); return JSON.parse(JSON.stringify(Exports.build(db()))); }, DIAS);
  /* 2h de segunda: o domingo, com o turno da noite, ainda está em andamento. A cor da Produção boa usa a meta sem arredondar (N-HOJE): 19.204 peças contra 19.200 (a escrita é 20.000) */
  await alvo('2026-11-23', 2, 0); const noite = await f.evaluate(L => L.map(t => { por([dia('2026-11-22', t)].map(x => { x.shifts.forEach((s, i) => { s.snap.code = 'T' + (i + 1); }); return x; })); return JSON.parse(JSON.stringify(Exports.build(db()))); }),
    [[[6, 14, 800, 0], [14, 22, 800, 0], [22, 30, [800, 800, 800, 800, 800, 800, 800, 804], 0]], ...Array.from({ length: 6 }, () => [[6, 14], [14, 22], [22, 30]].map(([a, b]) => { const m = [700, 730, 790, 810, 950][n(0, 4)]; return [a, b, Array.from({ length: 8 }, () => n(m - 30, m + 30)), 0]; })), [[6, 14, 800, 0], [14, 22, 760, 0], [22, 30, [800, 800], 0]]]);
  await alvo('2026-11-23', 10, 0);
  await p.evaluate(() => { location.hash = '#/portal'; }); const a = await quadro(p, 'Módulo Administração'); await a.waitForFunction(() => window.vacPagina?.pronto() && typeof kpisPer === 'function' && Cad.D && MOD.data.oee, null, { timeout: 60000 });
  /* o que o computador pinta, dia a dia e turno a turno, e o pacote que ele envia, com a mesma faixa */
  const pc = (ex, faixa) => a.evaluate(async ({ ex, faixa }) => {
    const P0 = Cad.D.parametros, D0 = MOD.data, cx = document.createElement('div'), nome = { good: 'bom', warn: 'aten', bad: 'ruim', '': '' };
    try { const P = structuredClone(P0); for (const k of ['semaforoVerdePct', 'semaforoAmareloPct', 'semaforoAmarelo']) delete P[k]; Cad.D.parametros = Object.assign(P, faixa); MOD.data = { ...D0, oee: { ...D0.oee, ex } };
      const pac = MT_APP.pacoteGestao(), cor = {}, le = () => { const k = kpisPer('oee').kpis, c = i => k[i] && k[i][1] !== '–' ? nome[k[i][3] || ''] : ''; return [c(0), c(1)]; };
      for (const d of pac.dias) { Object.assign(Per, { sel: 'custom', de: d.dia, ate: d.dia }); const o = { dia: le(), turnos: {} }; for (const t of d.turnos) { Object.assign(Per, { sel: 'turno', dia: d.dia, turno: t.turno }); o.turnos[t.turno] = le(); } cor[d.dia] = o; }
      const sem = structuredClone(pac); sem.dias.forEach(d => delete d.faixa); sem.id = pac.id; return { pac, cor, qr: [(await MT_APP.partes(sem)).length, (await MT_APP.partes(pac)).length], bytes: [JSON.stringify(sem).length, JSON.stringify(pac).length] };
    } finally { Cad.D.parametros = P0; MOD.data = D0; }
  }, { ex, faixa });
  const F0 = { semaforoVerdePct: 100, semaforoAmareloPct: 90, semaforoAmarelo: true }, FAIXAS = [['100/90', F0], ['95/85', { semaforoVerdePct: 95, semaforoAmareloPct: 85 }], ['sem amarelo', { ...F0, semaforoAmarelo: false }], ['só verde 95', { semaforoVerdePct: 95 }], ['só amarelo 80', { semaforoAmareloPct: 80 }], ['nenhuma gravada', {}]];
  await celular(p.context().browser(), '2026-11-23T10:00:00-03:00', async (m, casa, errosCel) => {
    let seg = 0;
    const abre = async pac => { await m.evaluate(async ({ pac, em }) => { await VAC_LINHA_QR.aplicar({ ...pac, geradoEm: em }); }, { pac, em: new Date(Date.parse('2026-11-23T12:00:00Z') + 1000 * ++seg).toISOString() }); await casa(); await m.click('[data-m="ges"]'); await m.locator('[data-card="oee"]').waitFor(); };
    const nd = c => (String(c || '').match(/\b(bom|aten|ruim)\b/) || [''])[0];
    const le = async () => { const o = {}; for (;;) { const dd = (await m.locator('#gesDia').innerText()).match(/(\d\d)\/(\d\d)/), k = '2026-' + dd[2] + '-' + dd[1], L = { dia: [nd(await m.locator('[data-card="oee"]').getAttribute('class')), nd(await m.locator('[data-card="prod"]').getAttribute('class'))], turnos: {} };
      await m.click('[data-card="oee"]'); if (await m.locator('#gesDet').count()) { for (const r of await m.locator('#gesDet tr:has(td)').evaluateAll(T => T.map(r => [...r.cells].slice(0, 3).map(c => [c.textContent, c.className])))) L.turnos[r[0][0]] = [nd(r[1][1]), nd(r[2][1])]; await m.click('#gesDetFecha'); }
      o[k] = L; if (await m.locator('#gesAnt').isDisabled()) break; await m.click('#gesAnt'); } return o; };
    const ord = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]])), vistas = new Set(); let comp = 0;
    for (const [nome, faixa] of FAIXAS) { const c = await pc(ex, faixa); await abre(c.pac); const t = await le(); conf('faixa ' + nome + ' · celular = computador (7 dias e turnos)', ord(t), ord(c.cor));
      for (const d of Object.values(c.cor)) for (const x of [d.dia, ...Object.values(d.turnos)]) { x.forEach(v => vistas.add(v)); comp += 2; }
      if (nome === '100/90') { conf('dia fechado não leva o campo da cor', /metaCor/.test(JSON.stringify(c.pac)), false); console.log('      QR do pacote: ' + c.qr[0] + ' parte(s) sem a faixa, ' + c.qr[1] + ' com; ' + c.bytes.join(' → ') + ' letras'); conf('a faixa acrescenta no máximo 1 parte ao QR', c.qr[1] - c.qr[0] <= 1, true); } }
    conf('o sorteio passou por verde, amarelo, vermelho e sem cor', [...vistas].sort(), ['', 'aten', 'bom', 'ruim']); console.log('      ' + comp + ' cores comparadas');

    await alvo('2026-11-23', 2, 0);
    for (let i = 0; i < noite.length; i++) { const c = await pc(noite[i], F0), falta = i === noite.length - 1; await abre(c.pac); const t = await le(), D = '2026-11-22';
      if (!falta) { conf('2h, domingo completo e aberto, sorteio ' + i + ' · celular = computador', ord(t), ord(c.cor)); if (!i) { conf('19.204 peças, meta escrita 20.000: verde', [t[D].dia, c.pac.dias.find(d => d.dia === D).boa, c.pac.dias.find(d => d.dia === D).metaOp], [['bom', 'bom'], 19204, 20000]); console.log('      QR: ' + c.qr[1] + ' parte(s)'); } }
      else { conf('2h, turno da noite pela metade · turnos completos iguais ao computador', [t[D].turnos.T1, t[D].turnos.T2], [c.cor[D].turnos.T1, c.cor[D].turnos.T2]); conf('2h, turno da noite pela metade · o dia segue inteiro, contra a meta escrita', t[D].dia, ['ruim', 'ruim']); } }

    /* gabarito à mão: OEE, meta, faixa → cor e texto do cartão */
    const um = (oee, meta, faixa) => ({ a: 'linha-gestao', v: 1, id: 'fic', linha: 'Fictícia', ate: '2026-11-22', estado: null, dias: [{ dia: '2026-11-22', oee, oeeMeta: meta, boa: 1000, metaOp: meta == null ? null : meta && 1000, scrap: 0, turnos: [], paradas: null, ...(faixa ? { faixa } : {}) }] });
    for (const [oee, meta, F, cor, txt] of [[.72, .775, { v: 100, a: 90 }, 'aten', 'meta 77,5%'], [.72, .8, { v: 100, a: 90 }, 'aten', 'meta 80%'], [.7199, .8, { v: 100, a: 90 }, 'ruim', 'meta 80%'], [.8, .8, { v: 100, a: 90 }, 'bom', 'meta 80%'], [.74, .775, { v: 95, a: 85 }, 'bom', 'meta 77,5%'], [.72, .775, { v: 100, a: 100 }, 'ruim', 'meta 77,5%'],
      [0, .8, { v: 100, a: 90 }, 'ruim', 'meta 80%'], [null, .8, { v: 100, a: 90 }, '', 'meta 80%'], [.72, null, { v: 100, a: 90 }, '', 'sem meta'], [.72, 0, { v: 100, a: 90 }, '', 'sem meta'],
      /* pacote antigo, sem a faixa: abre e fica como era, verde na meta e vermelho abaixo */
      [.72, .775, null, 'ruim', 'meta 77,5%'], [.78, .775, null, 'bom', 'meta 77,5%'], [.72, null, null, '', 'sem meta']]) {
      await abre(um(oee, meta, F)); const c = m.locator('[data-card="oee"]'); conf(`OEE ${oee}, meta ${meta}, ${F ? 'faixa ' + F.v + '/' + F.a : 'sem a faixa'}`, [nd(await c.getAttribute('class')), (await c.innerText()).includes(txt)], [cor, true]); }

    /* a atenção se lê nos dois temas */
    await abre(um(.72, .775, { v: 100, a: 90 }));
    for (const tema of ['claro', 'escuro']) conf('tema ' + tema + ' · contraste do amarelo (4,5 ou mais)', await m.evaluate(t => { document.documentElement.dataset.tema = t; const c = document.querySelector('[data-card="oee"]'), l = s => { const [r, g, b] = s.match(/\d+/g).map(x => (x /= 255) <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, x = l(getComputedStyle(c.querySelector('strong')).color), y = l(getComputedStyle(c).backgroundColor); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) >= 4.5; }, tema), true);
    conf('celular sem erro', errosCel, []);
  });
  conf('sem erro de página', erros, []);
});
