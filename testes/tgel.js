// Fase 4 do briefing (Gel dentro da Produção). Passo 4a (D10, G2/G3): parâmetros do gel no Portal, lidos pelo Gel sem mudar nenhuma conta.
// node testes/tgel.js → código 1 se alguma conferência falhar
const SP = require('path').resolve(__dirname, '..') + '/'; const S = 'file://' + SP + '__modulos__/';
const { chromium } = require('playwright');
(async () => {
  const b = require('./relogio-meio-dia.cjs')(await chromium.launch());   /* TESTE-MEIA-NOITE */ const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } }); const errs = [];
  const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FALHA ') + msg); if (!c) errs.push('falhou: ' + msg); };
  // As entradas históricas das regressões são reapresentadas no formato do cadastro atual.
  const cadastroGelTeste = doc => {
    const { formatos, ...parametros } = doc.parametros.gel;
    let sobra = null;
    const peso = f => ({ tuboG: f.tubo, gelG: f.gel, aditivoG: f.adit, tampaRolhaG: f.tr });
    const locais = [];
    for (const { codigo, nome, gel } of doc.equipamentos) {
      for (const d of gel.descs) {
        const id = d.id;   // o local é achado pelo ID + equipamento (o campo legado saiu: base limpa)
        locais.push({ id, equipamento: codigo, local: d.local || nome, comp: d.comp, categoria: d.cat,
          motivos: d.mots || [], embalagemG: d.cat === 'P' ? null : (gel.tara || null), ativo: true, ordem: locais.length });
      }
    }
    return { ...doc, schemaVersion: 2, parametros: { gel: parametros }, gel: { locais, formatos: formatos.map(v => {
      sobra = v.sobra ?? sobra;
      return { de: v.from, ate: null, embalagemG: v.tara, folhaPurgaG: v.taraP, sobraBarrilKg: sobra,
        tubos: { '100': peso(v.f['100']), '75': peso(v.f['75']) } };
    }) } };
  };
  const nova = async (arq, tag, hash = '') => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(tag + ' ' + e.message)); p.on('dialog', d => d.accept()); await p.addInitScript({ content: 'window.cadastroGelTeste = ' + cadastroGelTeste.toString() + ';' }); await p.goto(S + encodeURI(arq) + hash); await p.waitForTimeout(1500); return p; };

  /* ---------- Gel: contas iguais com os parâmetros vindos do Portal ---------- */
  const g = await nova('Gestão-Gel-Vacutainer.html', 'Gel');
  await g.evaluate(() => { document.querySelectorAll('.overlay').forEach(o => o.remove()); localStorage.removeItem('vac.cadastros'); enterDemo();
    // configuração rica, como a da pasta real (a demonstração vem com os padrões)
    S.config.params = [{ from: '2000-01-01', g: 0.97, pT: 2.1, pB: 0.71, pP: 0.5 }, { from: addDays(todayISO(), -10), g: 0.96, pT: 2.0, pB: 0.7, pP: 0.48 }];
    S.config.fmts = [{ from: '2000-01-01', tara: 70, taraP: 4, sobra: 1.3, f: { '100': { tubo: 4.8, gel: 0.83, adit: 0.02, tr: 2.31 }, '75': { tubo: 3.55, gel: 0.82, adit: 0.015, tr: 2.29 } } }];
    S.config.motivos = [{ id: 'm1', name: 'Gel com bolha', comps: [], active: true }, { id: 'm2', name: 'Etiqueta ruim', comps: ['completo'], active: true }];
    S.config.equips = [{ id: 'eq-1', name: 'Máquina de gel', tara: 80, active: true, descs: [{ id: 'd1', comp: 'tubogel', cat: 'T', mots: ['m1'] }, { id: 'd2', comp: 'gel', cat: 'P' }] }];
    S.catalogs.forEach((k, i) => { k.fmt = i % 2 ? '75' : '100'; k.lotSize = 900000; k.rateH = 38000 + i; k.vig = [{ from: '2000-01-01', gTubo: 0.85 + i / 100, bomKg: 8.84, bomBase: 10000, tol: 6 }, { from: addDays(todayISO(), -5), gTubo: 0.86 + i / 100, bomKg: 8.9, bomBase: 10000, tol: 6 }]; });
    const C = { schema: 'vac-cadastros', rev: 8, parametros: { gel: { processo: JSON.parse(JSON.stringify(S.config.params)), formatos: JSON.parse(JSON.stringify(S.config.fmts)), motivos: JSON.parse(JSON.stringify(S.config.motivos)), registroPelaProducaoDesde: '2026-12-01' } },
      equipamentos: [{ codigo: 'EQ90', nome: 'Máquina de gel', ativo: true, categoria: 'gel', gel: { tara: 80, descs: JSON.parse(JSON.stringify(S.config.equips[0].descs)) } }],
      catalogos: S.catalogs.map(k => ({ codigo: k.num, tipoItem: 'tubo', nome: k.desc, cor: k.color, ativo: k.active !== false, formato: '13x' + k.fmt, gel: { fmt: k.fmt, lotSize: k.lotSize, rateH: k.rateH, vig: JSON.parse(JSON.stringify(k.vig)) } })), materiais: [], bom: [] };
    localStorage.setItem('vac.cadastros', JSON.stringify(cadastroGelTeste(C))); render(); });
  const marca = () => g.evaluate(() => { const ex = gelExports(); delete ex.geradoEm; const h = todayISO();
    const dias = Object.keys(S.prodlog || {}).sort().slice(-6).map(d => { const r = prodCalc(d, S.prodlog[d]); return [d, JSON.stringify(r, (k, v) => typeof v === 'function' ? undefined : v)]; });
    const cats = S.catalogs.map(c => [c.num, gelReal(c.id, h), JSON.stringify(bomInfo(c.id, h)), gelReal(c.id, addDays(h, -8)), catFmt(c.id)]);
    return JSON.stringify({ ex, dias, cats, p: [paramsAt(h), paramsAt(addDays(h, -20))], f: vacCad.gel.formato(h), sob: sobraAt(h), mot: motList(), locais: vacCad.gel.locais() }); });
  const g0 = await marca();
  const nDias = await g.evaluate(() => Object.keys(S.prodlog || {}).length);
  await g.evaluate(() => {
    // Apagar as cópias antigas da página não altera a leitura do cadastro central.
    delete S.config.params; delete S.config.fmts; delete S.config.motivos; delete S.config.equips;
    render();
  });
  const g1 = await marca();
  ok(nDias > 0, `GEL-06: base de exemplo com ${nDias} dia(s) de registro para comparar`);
  ok(g0 === g1, 'GEL-06 / 4a: com processo, formatos, motivos, descartes e gel do catálogo vindos do Portal, todas as contas do gel dão os mesmos números');
  const mud = await g.evaluate(() => { const C = JSON.parse(localStorage.getItem('vac.cadastros')); const h = todayISO(); const antes = paramsAt(h).pT;
    C.parametros.gel.processo.push({ from: addDays(h, -1), g: 0.96, pT: 3.5, pB: 0.7, pP: 0.48 }); localStorage.setItem('vac.cadastros', JSON.stringify(C)); render(); return [antes, paramsAt(h).pT, paramsAt(addDays(h, -3)).pT]; });
  ok(mud[0] === 2.0 && mud[1] === 3.5 && mud[2] === 2.0, '4a: vigência nova de perdas no Portal vale da data dela em diante (dias anteriores ficam com a anterior)');
  const cruz = await g.evaluate(() => Object.keys(S.prodlog || {}).map(d => { const rec = S.prodlog[d], pc = prodCalc(d, rec); const t = {}; recOrdersEff(rec).forEach(o => t[o.cat] = (t[o.cat] || 0) + (+o.t || 0));
    const k = vacGel.teorico({ tubosPorCat: t, date: d, cg: id => ({ fmt: catFmt(id), vig: catVigList(catById(id)) }) }); return [d, pc.teo, k.teo, pc.gelBons, k.gelBons]; }).filter(x => Math.abs(x[1] - x[2]) > 1e-9 || Math.abs(x[3] - x[4]) > 1e-9));
  ok(!cruz.length, '4b: teórico do kit (vacGel.teorico) igual ao prodCalc do Gel em todos os dias registrados' + (cruz.length ? ' · ' + JSON.stringify(cruz[0]) : ''));
  /* 1.8.47 · CFG-ADM: processo, formatos, motivos e equipamentos são cadastro da Administração; o Gel não tem mais tela para eles */
  const trav = await g.evaluate(() => { const ir = [], o = window.vacIrPortal; window.vacIrPortal = h => ir.push(h); const r = {};
    for (const sec of ['proc', 'fmts', 'motivos', 'equip']) { ir.length = 0; openConfig(sec); r[sec] = { ir: ir.slice(), cons: !!document.querySelector('#ov .cfgbody [data-vcc]') }; }
    window.vacIrPortal = o; return r; });
  for (const [sec, r] of Object.entries(trav)) ok(!r.ir.length && r.cons, `4a/CAD-CONS: Gel › Configuração › ${sec} abre a Consulta de cadastros (só leitura), sem tela de edição no Gel`);
  await g.evaluate(() => localStorage.removeItem('vac.cadastros'));

  /* ---------- 4b: a pesagem do Gel é a do kit (vacGel), com os mesmos resultados de antes ---------- */
  const ref = require('./bases/gel-pesagens.json');
  const g4b = await nova('Gestão-Gel-Vacutainer.html', 'Gel 4b');
  const dif = await g4b.evaluate(ref => { document.querySelectorAll('.overlay').forEach(o => o.remove()); localStorage.removeItem('vac.cadastros'); enterDemo();
    S.config.params = [{ from: '2000-01-01', g: 0.97, pT: 2.1, pB: 0.71, pP: 0.5 }, { from: '2026-06-01', g: 0.95, pT: 2, pB: 0.7, pP: 0.48 }];
    S.config.fmts = [{ from: '2000-01-01', tara: 70, taraP: 4, sobra: 1.3, f: { '100': { tubo: 4.8, gel: 0.83, adit: 0.02, tr: 2.31 }, '75': { tubo: 3.55, gel: 0.82, adit: 0.015, tr: 2.29 } } }, { from: '2026-06-01', tara: 72, taraP: 5, f: { '100': { tubo: 4.81, gel: 0.84, adit: 0.021, tr: 2.3 }, '75': { tubo: 3.56, gel: 0.83, adit: 0.016, tr: 2.3 } } }];
    const comps = ['completo', 'tubogel', 'spray', 'gel', 'barril'], cats = ['T', 'B', 'P'];
    S.config.equips = [{ id: 'eqA', name: 'A', tara: '', active: true, descs: [] }, { id: 'eqB', name: 'B', tara: 90, active: true, descs: [] }];
    for (const e of S.config.equips) comps.forEach(c => cats.forEach(k => e.descs.push({ id: c + '-' + k, comp: c, cat: k })));
    S.catalogs = [{ id: 'c1', num: '111111', fmt: '100', vig: [{ from: '2000-01-01', gTubo: 0.85, bomKg: 8.8, bomBase: 10000, tol: 6 }, { from: '2026-07-01', gTubo: 0.87, bomKg: 8.9, bomBase: 10000, tol: 6 }] }, { id: 'c2', num: '222222', fmt: '75' }, { id: 'c3', num: '333333', fmt: '100', vig: [{ from: '2000-01-01', gTubo: 0.9 }] }];
    localStorage.setItem('vac.cadastros', JSON.stringify(cadastroGelTeste({
      parametros: { gel: { formatos: S.config.fmts, processo: S.config.params } },
      equipamentos: S.config.equips.map(e => ({ codigo: e.id, nome: e.name, gel: e })),
    })));
    const eqv = (a, b) => JSON.stringify(a, (k, v) => typeof v === 'number' ? +v.toFixed(9) : v) === JSON.stringify(b, (k, v) => typeof v === 'number' ? +v.toFixed(9) : v);
    return ref.filter(c => !eqv(scrapCalc(c.ent, c.date), c.r)).slice(0, 3).map(c => [c, scrapCalc(c.ent, c.date)]); }, ref);
  ok(ref.length === 1440 && dif.length === 0, `4b: pesagem do Gel pela conta comum (vacGel) igual à anterior nos ${ref.length} casos (5 composições × 3 categorias × 2 formatos × vigências × embalagem)${dif.length ? ' · diferença: ' + JSON.stringify(dif[0]).slice(0, 300) : ''}`);
  const kt = await g4b.evaluate(() => {
    const cad = vacCad();
    cad.parametros.gel.processo = [{ from: '2000-01-01', g: 0.97, pT: 2, pB: 1, pP: 1 }];
    localStorage.setItem('vac.cadastros', JSON.stringify(cad));
    const r = vacGel.teorico({ tubosPorCat: { a: 1000000 }, date: '2026-03-10', cg: () => ({ fmt: '100', vig: [{ from: '2000-01-01', gTubo: 0.85 }] }) }); return r; });
  ok(Math.abs(kt.gelBons - 850) < 1e-9 && Math.abs(kt.teo - 850 / 0.96) < 1e-9 && Math.abs(kt.sTeo.T - kt.teo * 0.02) < 1e-9, '4b: vacGel.teorico = gel nos tubos bons ÷ (1 − perdas), com a parte de cada categoria');

  /* ---------- Portal: Administração › Gel (motivos e parâmetros) e fichas ---------- */
  const po = await nova('Portal.html', 'Portal', '#geral');
  await po.evaluate(() => enterTest()); await po.waitForTimeout(300);
  await po.evaluate(() => { location.hash = '#cadastros/gel'; }); await po.waitForTimeout(500);
  ok(await po.evaluate(() => !!document.querySelector('#gelPar') && !document.querySelector('#gpOk') && !document.querySelector('#parGel')), '4a Portal: Administração › Gel tem Motivos e parâmetros do gel (só consulta sem a senha)');
  await po.evaluate(() => { Lock.on(Cad.D.seguranca.senhaHash); App.render(); }); await po.waitForTimeout(300);
  const hoje0 = await po.evaluate(() => todayISO());   /* a vigência nova nasce com o dia do clique: a meia-noite pode cair antes da conferência */
  await po.click('#gelPar [data-pgadd="processo"]'); await po.waitForTimeout(200);
  for (const [k, v] of [['g', '0.98'], ['pT', '2.5'], ['pB', '0.7'], ['pP', '0.5']]) await po.fill(`#gelPar [data-pg="processo.0.${k}"]`, v);   /* vigência nova exige o gel padrão e as três perdas (contrato 1) */ await po.evaluate(() => { const i = document.querySelector('#gelPar [data-pg="registroPelaProducaoDesde"]'); i.value = '2026-12-01'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); });   /* kit: o campo de data visível é o texto DD/MM/AAAA */
  await po.click('#gelPar [data-pgadd="motivos"]'); await po.waitForTimeout(200); await po.fill('#gelPar [data-pg="motivos.0.name"]', 'Gel com bolha');
  await po.click('#gpOk'); await po.waitForTimeout(600);
  const pg = await po.evaluate(() => (Cad.D.parametros || {}).gel || null), hoje = await po.evaluate(() => todayISO());
  ok(pg && pg.processo && pg.processo[0].pT === 2.5 && [hoje0, hoje].includes(pg.processo[0].from) && pg.registroPelaProducaoDesde === '2026-12-01' && pg.motivos[0].name === 'Gel com bolha' && /^m-/.test(pg.motivos[0].id), '4a Portal: grava parametros.gel (perdas com vigência a partir de hoje, motivos com id, data de corte G3)');
  const recusa = await po.evaluate(() => { App.render(); const W = ParGel.W; W.processo[0].from = '2020-01-01'; W.processo[0].pT = 9; $('#gpOk').click(); return Cad.D.parametros.gel.processo[0].pT; });
  ok(recusa === 2.5, '4a Portal: vigência gravada não muda (data no passado é recusada)');
  await po.waitForTimeout(1200);
  const ficha = await po.evaluate(async () => { const e = Cad.D.equipamentos[0]; location.hash = '#cadastros/equipamentos/' + e.codigo; await new Promise(r => setTimeout(r, 400));
    const sel = document.querySelector('#fBox [data-p="categoria"]'); sel.value = 'gel'; sel.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 200));
    const temBloco = !!document.querySelector('#fBox [data-irhash="#cadastros/gel/locais"]') && !document.querySelector('#fBox [data-add="gel.descs"]') && !/Gel: embalagem e descartes/i.test(document.querySelector('#fBox').innerText);
    const c = Cad.D.catalogos.find(x => x.tipoItem !== 'preparacao'); Ficha.fechar && Ficha.fechar(); location.hash = '#cadastros/catalogos/' + c.codigo; await new Promise(r => setTimeout(r, 400));
    return { temBloco, cat: /Gel do catálogo|<b>Gel<\/b>/.test(document.querySelector('#fBox').innerHTML) || /\bGel\b/.test(document.querySelector('#fBox details.cd summary') ? document.querySelector('#fBox').innerText : '') }; });
  if (!ficha.temBloco) console.log('ficha:', JSON.stringify(ficha));
  ok(ficha.temBloco, '4a Portal: ficha do Equipamento – Gel só com o link para Administração › Gel (os locais e a embalagem saíram da ficha)');
  ok(ficha.cat, '4a Portal: ficha do catálogo com o bloco Gel (formato, lote, velocidade e vigências de gel/BOM)');

  /* ---------- 4c (GEL-03 / PRD-10): Registrar scrap de gel no turno da Produção ---------- */
  const o = await nova('OEE-Vacutainer.html', 'Produção 4c');
  const p4c = await o.evaluate(async () => { document.querySelectorAll('.overlay').forEach(x => x.remove()); Demo.enterExample(); await new Promise(r => setTimeout(r, 300));
    const day = Store.S.db.productionDays.filter(x => !x.deleted && x.status !== 'fechado' && x.shifts.some(p => !p.deleted && p.status !== 'fechado')).sort((a, b) => a.date < b.date ? 1 : -1)[0];
    const res = Engine.computeDay(db(), day), ps = day.shifts.find(p => !p.deleted && p.status !== 'fechado' && res.flat.some(f => f.ps === p && f.cat));
    const catCode = ((db().catalogs || []).find(c => c.id === res.flat.find(f => f.ps === ps && f.cat).cat) || {}).code;
    const C = { schema: 'vac-cadastros', rev: 11, parametros: { gel: { formatos: [{ from: '2000-01-01', tara: 70, taraP: 4, sobra: 1.3, f: { '100': { tubo: 4.8, gel: 0.83, adit: 0.02, tr: 2.31 }, '75': { tubo: 3.55, gel: 0.82, adit: 0.015, tr: 2.29 } } }], registroPelaProducaoDesde: '2000-01-01', processo: [{ from: '2000-01-01', g: 0.97, pT: 2.1, pB: 0.71, pP: 0.5 }], motivos: [{ id: 'm1', name: 'Gel com bolha', comps: [], active: true }] } },
      equipamentos: [{ codigo: 'EQ90', nome: 'Máquina de gel', ativo: true, categoria: 'gel', gel: { tara: 80, descs: [{ id: 'd1', comp: 'tubogel', cat: 'T', mots: [] }, { id: 'd2', comp: 'barril', cat: 'B' }] } }],
      catalogos: [{ codigo: catCode, tipoItem: 'tubo', nome: 'Tubo', ativo: true, formato: '13x100', gel: { fmt: '100', vig: [{ from: '2000-01-01', gTubo: 0.85, bomKg: 8.84, bomBase: 10000, tol: 6 }] } }], materiais: [], bom: [] };
    localStorage.setItem('vac.cadastros', JSON.stringify(cadastroGelTeste(C))); Engine.bumpConfig();
    App.sel.dayId = day.id; App.sel.date = day.date; go('launch'); await new Promise(r => setTimeout(r, 400));
    /* 2.4.41 (PRD-13): o gel fica no popup "Lançar scrap" do turno → "Registrar scrap de gel (pesagem)" */
    const sb = document.querySelector(`[data-scrapturno="${ps.id}"]`); if (!sb) return { semBotao: true };
    sb.click(); await new Promise(r => setTimeout(r, 300));
    /* 2.6.40: o gel fica no mesmo popup, ao lado do scrap de máquina (um só Gravar) */
    if (!document.querySelector('.overlay .sc-lado #gBox')) return { semBotao: true };
    /* 2.6.40 · GEL-08: o formulário mostra todos os pontos de descarte (como o Registrar scrap do Gel); peso digitado no ponto, "+ motivo" */
    const m = document.querySelector('.overlay'); const kg = m.querySelector('[data-gkg="EQ90|d1"]'); kg.value = '2,345'; kg.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 100));
    m.querySelector('[data-gmotadd="EQ90|d1"]').click(); await new Promise(r => setTimeout(r, 100));
    const mot = m.querySelector('[data-gmot="EQ90|d1|0"]'); if (mot) { mot.value = 'm1'; mot.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 100)); }
    const prev = m.querySelector('[data-gc="EQ90|d1"]').innerText;
    m.querySelector('#scOk').click(); await new Promise(r => setTimeout(r, 500));
    const d2 = Store.S.db.productionDays.find(x => x.id === day.id), ps2 = d2.shifts.find(p => p.id === ps.id), gs = ps2.gelScrap;
    const esperado = vacGel.pesagem({ local: vacGel.localGel('EQ90', 'd1'), kg: 2.345, cg: { fmt: '100', vig: [{ from: '2000-01-01', gTubo: 0.85 }] }, date: day.date });
    d2.demo = false;   // o exports ignora dias de demonstração; aqui o dia faz papel de dia real
    const ex = Exports.build(db()), linha = (ex.porDiaTurno || []).find(x => x.dia === day.date && x.turno === (ps.snap.code || ps.snap.name));
    // tela do turno (operador)
    App.op = true; App.opSel = { date: day.date, shiftId: ps.shiftId }; go('shift'); await new Promise(r => setTimeout(r, 400)); const naTelaTurno = !!document.querySelector(`[data-gelscrap="${ps.id}"]`); App.op = false;
    return { gs, prev, esperado, linha: linha ? { gel: linha.gel, extraMin: linha.extraMin } : null, naTelaTurno, catCode };
  });
  ok(!p4c.semBotao, 'GEL-03 / PRD-10: o Lançar scrap do turno mostra o gel ao lado do scrap de máquina (catálogo do turno usa gel e há equipamento de gel no Portal)');
  ok(p4c.gs && p4c.gs.eq.length === 1 && p4c.gs.eq[0].e === 'EQ90' && p4c.gs.eq[0].kg === 2.345 && p4c.gs.eq[0].cat === p4c.catCode && (p4c.gs.eq[0].mots || [])[0].m === 'm1' && p4c.gs.por, 'G1: a pesagem fica gravada no turno da Produção (equipamento do Portal, descarte, catálogo, peso, motivo, quem)');
  ok(p4c.linha && p4c.linha.gel && Math.abs(p4c.linha.gel.kg.T - Math.round(p4c.esperado.gel * 1000) / 1000) < 1e-9 && p4c.linha.gel.pesagens.length === 1 && p4c.linha.extraMin != null, 'GEL-03: exports porDiaTurno[].gel com as pesagens e o gel por categoria pela conta comum (vacGel), e a hora extra do turno');
  ok(/gel/.test(p4c.prev) && p4c.prev.includes(String(p4c.esperado.gel.toFixed(3)).replace('.', ',')), 'GEL-03: o formulário mostra o gel calculado de cada pesagem antes de gravar');
  ok(p4c.naTelaTurno, 'PRD-10: o Registrar scrap também está na tela do turno (operador)');

  /* 3.2.27 · SCRAP-GEL-PECAS: só o gel, em "Tubo completo", sem scrap de máquina → o turno NÃO fica "Não informado" e os tubos completos contam como peças */
  const pc = await o.evaluate(async () => {
    const day = Store.S.db.productionDays.filter(x => !x.deleted && x.status !== 'fechado' && x.shifts.some(p => !p.deleted && p.status !== 'fechado')).sort((a, b) => a.date < b.date ? 1 : -1)[0];
    const res0 = Engine.computeDay(db(), day), ps = day.shifts.find(p => !p.deleted && p.status !== 'fechado' && res0.flat.some(f => f.ps === p && f.cat));
    const catCode = ((db().catalogs || []).find(c => c.id === res0.flat.find(f => f.ps === ps && f.cat).cat) || {}).code;
    const C = { schema: 'vac-cadastros', rev: 12, parametros: { gel: { formatos: [{ from: '2000-01-01', tara: 70, taraP: 4, sobra: 1.3, f: { '100': { tubo: 4.8, gel: 0.83, adit: 0.02, tr: 2.31 }, '75': { tubo: 3.55, gel: 0.82, adit: 0.015, tr: 2.29 } } }], registroPelaProducaoDesde: '2000-01-01', processo: [{ from: '2000-01-01', g: 0.97, pT: 2.1, pB: 0.71, pP: 0.5 }], motivos: [] } },
      equipamentos: [{ codigo: 'EQ91', nome: 'Descarte tubo completo', ativo: true, categoria: 'gel', gel: { tara: 80, descs: [{ id: 'dc1', comp: 'completo', cat: 'T', mots: [] }] } }],
      catalogos: [{ codigo: catCode, tipoItem: 'tubo', nome: 'Tubo', ativo: true, formato: '13x100', gel: { fmt: '100', vig: [{ from: '2000-01-01', gTubo: 0.85, bomKg: 8.84, bomBase: 10000, tol: 6 }] } }], materiais: [], bom: [] };
    localStorage.setItem('vac.cadastros', JSON.stringify(cadastroGelTeste(C))); Engine.bumpConfig();
    ps.scrap = null; delete ps.scrapCat; delete ps.scrapMaq; delete ps.gelScrap; Engine.bumpConfig();   /* turno sem scrap nenhum: o caso reportado */
    const antes = Engine.computeDay(db(), day).shifts.find(s => s.ps.id === ps.id);
    const scrapAntes = antes.ps.scrap, knownAntes = antes.agg.scrapKnown;
    GelTurno.salvar(day.id, ps.id, { none: false, eq: [{ e: 'EQ91', d: 'dc1', cat: catCode, kg: 3.2, nb: 0, mots: [] }] });
    const d2 = Store.S.db.productionDays.find(x => x.id === day.id), ps2 = d2.shifts.find(p => p.id === ps.id);
    const depois = Engine.computeDay(db(), d2).shifts.find(s => s.ps.id === ps.id);
    const scrapPs0 = ps2.scrap, n = scrapGelPecas(ps2, d2.date), esp = vacGel.pesagem({ local: vacGel.localGel('EQ91', 'dc1'), kg: 3.2, cg: { fmt: '100', vig: [{ from: '2000-01-01', gTubo: 0.85 }] }, date: d2.date });
    App.sel.dayId = d2.id; App.sel.date = d2.date; go('launch'); await new Promise(r => setTimeout(r, 400));
    const cel = document.querySelector(`[data-scrapturno="${ps2.id}"]`), blocoTxt = cel ? (cel.closest('.tl-sccat, .sc-cat, td, .kv, section, div') || document.body).parentElement.innerText : '';
    /* editar o scrap de máquina depois não soma os tubos do gel duas vezes */
    Actions.setShiftField(d2.id, ps2.id, 'scrap', 100);
    const ed = Engine.computeDay(db(), Store.S.db.productionDays.find(x => x.id === d2.id)).shifts.find(s => s.ps.id === ps2.id);
    return { scrapAntes, knownAntes, scrapPs: scrapPs0, knownDepois: depois.agg.scrapKnown, aggDepois: depois.agg.scrap, n, espN: Math.round(esp.n), comp: esp.comp, blocoTxt, aggEd: ed.agg.scrap, scrapPsEd: ps2.scrap };
  });
  ok(pc.knownAntes === false && pc.scrapPs == null && pc.knownDepois === true && pc.n > 0 && pc.n === pc.espN && pc.aggDepois === pc.n, `SCRAP-GEL-PECAS: só o gel (composição "Tubo completo") deixa o turno informado e conta os ${pc.espN} tubos completos como peças de scrap (ps.scrap continua vazio; antes de lançar o gel: informado ${pc.knownAntes})`);
  ok(pc.aggEd === 100 + pc.n && pc.scrapPsEd === 100, 'SCRAP-GEL-PECAS: com 100 peças de máquina o total é 100 + tubos do gel, e ps.scrap guarda só as 100 (sem somar duas vezes ao editar)');
  await o.evaluate(() => localStorage.removeItem('vac.cadastros'));

  /* ---------- 4d (GEL-02 / GEL-05, G3 / G5): o Gel lê da Produção a partir da data de corte ---------- */
  const g4d = await nova('Gestão-Gel-Vacutainer.html', 'Gel 4d');
  const r4d = await g4d.evaluate(async () => { document.querySelectorAll('.overlay').forEach(o => o.remove()); enterDemo();
    const h = todayISO(), X = addDays(h, -1), A = addDays(h, -3), num = S.catalogs[0].num;
    S.prodlog[A] = S.prodlog[A] || { date: A, turns: {}, orders: [{ cat: S.catalogs[0].id, t: 123000 }], sT: '5', sB: '2', sP: '1', resp: 'Gel', obs: 'registro manual fictício' };
    const antesA = JSON.stringify(S.prodlog[A]);
    S.config.equips = [{ id: 'eq-1', name: 'Máquina de gel', tara: '', active: true, descs: [] }];
    const G = { formatos: [{ from: '2000-01-01', tara: 70, taraP: 4, sobra: 1.3, f: { '100': { tubo: 4.8, gel: 0.83, adit: 0.02, tr: 2.31 }, '75': { tubo: 3.55, gel: 0.82, adit: 0.015, tr: 2.29 } } }], processo: [{ from: '2000-01-01', g: 0.97, pT: 2.1, pB: 0.71, pP: 0.5 }], motivos: [], registroPelaProducaoDesde: addDays(h, -2) };
    localStorage.setItem('vac.cadastros', JSON.stringify(cadastroGelTeste({ schema: 'vac-cadastros', rev: 12, parametros: { gel: G }, equipamentos: [{ codigo: 'EQ90', nome: 'Máquina de gel', ativo: true, categoria: 'gel', gel: { tara: 80, descs: [{ id: 'd1', comp: 'tubogel', cat: 'T', mots: [] }] } }],
      catalogos: S.catalogs.map(k => ({ codigo: k.num, tipoItem: 'tubo', nome: k.desc, ativo: true, gel: { fmt: '100', vig: [{ from: '2000-01-01', gTubo: 0.85, bomKg: 8.84, bomBase: 10000, tol: 6 }] } })), materiais: [], bom: [] })));
    GelProd.oee = { estado: 'pasta', geradoEm: h + 'T07:00', d: { porDiaTurno: [{ dia: X, turno: 'T1', boa: 500000, extraMin: 30, semProducao: null, gel: { none: false, pesagens: [{ e: 'EQ90', d: 'd1', cat: num, kg: 2.345, nb: 0, mots: [] }], kg: { T: 0.4, B: 0, P: 0 } } }, { dia: X, turno: 'T2', boa: 400000, extraMin: 0, semProducao: null, gel: { none: true, pesagens: [], kg: { T: 0, B: 0, P: 0 } } }, { dia: A, turno: 'T1', boa: 999000 }],
      porDiaCatalogo: [{ dia: X, turno: 'T1', catalogo: num, boa: 500000 }, { dia: X, turno: 'T2', catalogo: num, boa: 400000 }, { dia: A, turno: 'T1', catalogo: num, boa: 999000 }] } };
    GelProd.lidoEm = Date.now(); render();
    const rec = S.prodlog[X], pc = prodCalc(X, rec);
    const pes = vacGel.pesagem({ local: vacGel.localGel('EQ90', 'd1'), kg: 2.345, cg: { fmt: '100', vig: [{ from: '2000-01-01', gTubo: 0.85 }] }, date: X });
    const teo = vacGel.teorico({ tubosPorCat: { x: 900000 }, date: X, cg: () => ({ fmt: '100', vig: [{ from: '2000-01-01', gTubo: 0.85 }] }) });
    ui.tab = 'prod'; ui.rgDate = X; ui.rgDraft = null; render(); await new Promise(r => setTimeout(r, 200));
    const fs = document.querySelector('fieldset[disabled] .rgform'), aba = (TABS.find(t => t[0] === 'prod') || [])[1];
    return { from: rec && rec.fromProd, tubes: pc.tubes, x: rec.turns.T1.x, none: !!rec.turns.T2.none, sT: rec.sT, pesGel: +pes.gel.toFixed(3), teoGel: pc.teo, teoKit: teo.teo, aEscopo: (() => { GelProd.aplicar(); GelProd.aplicar();   /* revisão do PR #108: sincronizar de novo não apaga o scrap manual */
      const a = S.prodlog[A], o = JSON.parse(antesA), e = (gelExports().porDiaGel || []).find(x => x.dia === A);
      return { vista: !!a._vista, tubos: recTubes(a), scrap: [a.sT, a.sB, a.sP, a.obs].join('|') === [o.sT, o.sB, o.sP, o.obs].join('|'), base: JSON.stringify(snapshotData().prodlog[A]) === antesA, exp: !e || e.tubos === (o.orders || []).reduce((t, x) => t + (+x.t || 0), 0) };   /* o registro original (o do teste, ou o da demonstração quando o dia já existe) */ })(), fs: !!fs, aba, txt: /vêm da Produção/.test(document.body.innerText), salvar: (() => { const b = document.querySelector('[data-act="rgSave"]'); return b ? b.closest('fieldset') && b.closest('fieldset').disabled : true; })() };
  });
  ok(r4d.from && r4d.tubes === 900000, 'GEL-02: a partir do corte, os tubos bons do dia vêm da Produção (por catálogo, somando os turnos)');
  ok(r4d.x === 0.5 && r4d.none, 'G5: hora extra (30 min → 0,5 h) e "sem scrap no turno" vêm dos turnos da Produção');
  ok(r4d.sT === r4d.pesGel, 'GEL-03/G1: o scrap do dia é o das pesagens registradas na Produção, pela conta comum');
  ok(Math.abs(r4d.teoGel - r4d.teoKit) < 1e-9, 'GEL-04 (base): o teórico do Gel com os dados da Produção é o mesmo do kit');
  ok(r4d.aEscopo.vista && r4d.aEscopo.tubos === 999000 && r4d.aEscopo.scrap, 'G3 (GEL-07): antes do corte os tubos vêm da Produção (vista) e o scrap manual do Gel continua, mesmo sincronizando de novo ' + JSON.stringify(r4d.aEscopo));
  ok(r4d.aEscopo.base && r4d.aEscopo.exp, 'G3 (GEL-07): a base e os exports do Gel guardam o registro original do dia (a vista da Produção fica só na tela)');
  ok(r4d.fs && r4d.salvar && r4d.txt && r4d.aba === 'Resumo do dia', 'GEL-05: Registro do dia vira Resumo do dia (só leitura, com o aviso de que vem da Produção)');

  /* ---------- 4e (GEL-04): Teórico × Real na Produção, só com catálogo que usa gel ---------- */
  const eg = await g4d.evaluate(() => { const ex = gelExports(), L = ex.porDiaGel || [], x = L[L.length - 1]; if (!x) return null; const c = prodCalc(x.dia, S.prodlog[x.dia]); return { n: L.length, ok: Math.abs(x.teoKg - Math.round(c.teo * 1000) / 1000) < 1e-9 && x.baixadoKg === Math.round(c.baixKg * 1000) / 1000 }; });
  ok(eg && eg.n > 0 && eg.ok, 'GEL-04: o exports do Gel publica o teórico × real de cada dia (porDiaGel), com as baixas de barril (G4)');
  await g4d.evaluate(() => localStorage.removeItem('vac.cadastros'));
  const o5 = await nova('OEE-Vacutainer.html', 'Produção 4e');
  const r4e = await o5.evaluate(async () => { document.querySelectorAll('.overlay').forEach(x => x.remove()); Demo.enterExample(); await new Promise(r => setTimeout(r, 300));
    const day = Store.S.db.productionDays.filter(x => !x.deleted && x.status !== 'fechado').sort((a, b) => a.date < b.date ? 1 : -1)[0];
    const res0 = Engine.computeDay(db(), day), ps = day.shifts.find(p => res0.flat.some(f => f.ps === p && f.cat));
    const catId = res0.flat.find(f => f.ps === ps && f.cat).cat, code = ((db().catalogs || []).find(c => c.id === catId) || {}).code;
    const cad = gel => ({ schema: 'vac-cadastros', rev: 13, parametros: { gel: { formatos: [{ from: '2000-01-01', tara: 70, taraP: 4, sobra: 1.3, f: { '100': { tubo: 4.8, gel: 0.83, adit: 0.02, tr: 2.31 }, '75': { tubo: 3.55, gel: 0.82, adit: 0.015, tr: 2.29 } } }], processo: [{ from: '2000-01-01', g: 0.97, pT: 2.1, pB: 0.71, pP: 0.5 }] } },
      equipamentos: [{ codigo: 'EQ90', nome: 'Máquina de gel', ativo: true, categoria: 'gel', gel: { tara: 80, descs: [{ id: 'd1', comp: 'tubogel', cat: 'T' }] } }],
      catalogos: [{ codigo: code, tipoItem: 'tubo', nome: 'Tubo', ativo: true, ...(gel ? { gel: { fmt: '100', vig: [{ from: '2000-01-01', gTubo: 0.85, bomKg: 8.84, bomBase: 10000, tol: 6 }] } } : {}) }], materiais: [], bom: [] });
    // sem gel no catálogo: o quadro não aparece
    localStorage.setItem('vac.cadastros', JSON.stringify(cadastroGelTeste(cad(false)))); App.sel.dayId = day.id; App.sel.date = day.date; go('launch'); await new Promise(r => setTimeout(r, 300)); const semGel = !document.querySelector('#gelDia');
    localStorage.setItem('vac.cadastros', JSON.stringify(cadastroGelTeste(cad(true))));
    GelTurno.salvar(day.id, ps.id, { none: false, eq: [{ e: 'EQ90', d: 'd1', cat: code, kg: 2.345, nb: 0, mots: [] }] });
    GelDia.gel = { geradoEm: day.date + 'T23:00', d: { porDiaGel: [{ dia: day.date, baixadoKg: 900, barris: 5 }] } }; GelDia.lidoEm = Date.now();
    render(); await new Promise(r => setTimeout(r, 300));
    const card = document.querySelector('#gelDia'); const res = Engine.computeDay(db(), Store.S.db.productionDays.find(x => x.id === day.id)), x = GelDia.calc(Store.S.db.productionDays.find(x => x.id === day.id), res);
    const tub = res.flat.filter(f => f.cat === catId && f.good > 0).reduce((a, f) => a + f.good, 0);
    const C = vacGel.ctx(), teo = vacGel.teorico({ tubosPorCat: { [code]: tub }, date: day.date, cg: c => C.cat(c) });
    return { semGel, card: !!card, txt: card ? card.innerText : '', tubos: x.tubos, tub, teo: x.teo.teo, teoK: teo.teo, desvio: x.desvio, idx: x.idx, sT: x.sc.T };
  });
  ok(r4e.semGel, 'GEL-04: sem catálogo com gel no dia, o quadro de Teórico × Real nem aparece');
  ok(r4e.card && r4e.tubos === r4e.tub && Math.abs(r4e.teo - r4e.teoK) < 1e-9, 'GEL-04: com catálogo de gel, o dia da Produção mostra o Teórico × Real (tubos bons da Produção, teórico pela conta comum)');
  ok(Math.abs(r4e.desvio - (900 / r4e.teo - 1)) < 1e-9 && r4e.sT > 0 && r4e.idx > 0, 'GEL-04/G4: o real usa as baixas de barril do Gel (baixado × teórico) e o scrap pesado nos turnos (índice de uso)');
  await o5.evaluate(() => localStorage.removeItem('vac.cadastros'));

  await b.close();
  if (errs.length) { console.log('\n' + errs.join('\n')); process.exit(1); } else console.log('\nsem erros');
})();
