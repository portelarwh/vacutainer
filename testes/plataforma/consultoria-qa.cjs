// Consultoria de QA (20/12/2026): regressão dos defeitos confirmados e corrigidos nesta rodada (IDs no RELATORIO_CONSULTORIA.md).
// Dados fictícios (demonstração e pasta OPFS temporária), relógio fixo. Cada caso falhava na versão 3.2.125.
const { chromium } = require('playwright'), path = require('path'), assert = require('assert/strict');
const ROOT = path.resolve(__dirname, '../..');
process.chdir(ROOT);
const espera = ms => new Promise(r => setTimeout(r, ms));

async function moduloSolto(browser, porta, pagina, pronto) {
  const p = await (await browser.newContext()).newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://127.0.0.1:' + porta + '/__modulos__/' + pagina);
  await p.waitForFunction(pronto, null, { timeout: 60000 });
  return { p, erros };
}
async function casca(browser, porta, hash, titulo, agora, tz, pronto) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, timezoneId: tz || 'America/Sao_Paulo' }), erros = [];
  page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept('Pessoa de teste'));
  await page.clock.setFixedTime(new Date(agora || '2026-11-27T13:00:00Z'));
  await page.goto('http://127.0.0.1:' + porta + '/Plataforma.html?demo=1');
  await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
  await page.evaluate(h => { location.hash = h; }, hash);
  const f = await (await page.locator('iframe[title="' + titulo + '"]').elementHandle({ timeout: 60000 })).contentFrame();
  await f.waitForFunction(pronto || (() => typeof Store !== 'undefined' && Store.data), null, { timeout: 60000 });
  await espera(1500);
  return { page, f, erros };
}

const CASOS = {
  // MOT-01: no mês corrente, MTBF/disponibilidade publicados não contam dias futuros como tempo programado
  async 'MOT-01 paradas mês corrente até hoje'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/paradas', 'Módulo Paradas');
    // dois casos: tempo estimado pelo cadastro dos turnos (o de sempre; o Forms importado cobre o mês, N-MTBF 01/01/2027) e tempo medido pela Produção
    for (const medido of [false, true]) {
    const r = await f.evaluate(medido => {
      Store.data.importacoes = medido ? [] : [{ id: 'imp-mes', de: '2026-11-01', ate: '2026-11-27', erros: 0 }];
      if (medido) Ext.oee = { ...(Ext.oee || { exportsVersion: 1 }), tempoProgramadoTurnos: Array.from({ length: 27 }, (_, i) => Cad.turnos().map(t => ({ dia: '2026-11-' + String(i + 1).padStart(2, '0'), turno: t.codigo, minutosProgramados: 480, semProducao: null, fechado: true }))).flat() };
      const ex = calcExports(Store.data), eq = ex.porEquipamentoMes.find(x => x.mes === '2026-11' && x.equipamento === 'EQ03');
      const L = eventosTodos().filter(e => e.dia.slice(0, 7) === '2026-11' && e.equipamento === 'EQ03');
      const hoje = statsEquip(L, '2026-11-01', '2026-11-27')[0], mes = statsEquip(L, '2026-11-01', '2026-11-30')[0];
      return { pub: eq && eq.mtbfH, hoje: hoje && hoje.mtbf, mes: mes && mes.mtbf, fonte: hoje && hoje.fonte };
    }, medido);
    assert.equal(r.fonte === 'OEE', medido, 'fonte do tempo: ' + r.fonte);
    assert.ok(r.pub != null && r.hoje != null, 'EQ03 publicado em nov/26');
    assert.equal(r.pub, r.hoje, 'MTBF publicado usa o período até hoje');
    assert.notEqual(r.hoje, r.mes, 'o cenário distingue até hoje × mês inteiro');
    }
    assert.deepEqual(erros, []); await page.close();
  },
  // MOT-03: sem coluna ID, duas paradas iguais em horários diferentes viram dois eventos
  async 'MOT-03 paradas iguais no mesmo turno'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/paradas', 'Módulo Paradas');
    const r = await f.evaluate(() => {
      const c = Cad.codes.find(x => x.grupo === 7 && /^\d{3}$/.test(x.numero)), eq = Cad.eqs.find(e => !e.prov && e.tipo !== 'linha');
      const row = ini => ({ 'Data da parada': '2026-11-20', 'Turno': 'T1', 'Máquina': eq.codigo + ' · ' + eq.nome, 'Código da parada': c.numero + ' ' + c.codigo, 'Início da parada': ini, 'Duração (min)': '10', 'O que aconteceu': 'Travou' });
      const M = montarImport([row('13:00'), row('08:00')], 'xlsx'), M2 = montarImport([row('08:00'), row('13:00')], 'xlsx');
      const D = JSON.parse(JSON.stringify(Store.data)), n0 = D.eventos.length;
      aplicarImportacao(D, { lote: { id: 'I-T' }, itens: M.ev.map(e => ({ evento: e, esperada: null })) });
      const id = x => Object.fromEntries(x.ev.map(e => [e.inicio, e.id]));
      const R = montarImport([row('08:00'), row('08:00')], 'xlsx').ev.map(e => e.id);   // a mesma linha enviada duas vezes
      return { gravadas: D.eventos.length - n0, a: id(M), b: id(M2), reenvio: R };
    });
    assert.equal(r.gravadas, 2, 'as duas paradas gravadas');
    assert.deepEqual(r.a, r.b, 'ids estáveis: reimportar o mesmo arquivo não duplica');
    assert.ok(!/-2$/.test(r.a['08:00']) && /-2$/.test(r.a['13:00']), 'a primeira pelo início mantém o id de sempre');
    assert.equal(r.reenvio.length, 2); assert.equal(r.reenvio[0], r.reenvio[1], 'linha reenviada idêntica continua sendo uma parada só');
    assert.deepEqual(erros, []); await page.close();
  },
  // PER-01: restaurar um backup não é desfeito pela recuperação R-01 da própria estação
  async 'PER-01 paradas restauração persiste'(b, porta) {
    const { p, erros } = await moduloSolto(b, porta, 'Paradas.html', () => typeof Store !== 'undefined' && Store.fila);
    const r = await p.evaluate(async () => {
      const esp = async () => { for (let i = 0; i < 200; i++) { await new Promise(r => setTimeout(r, 100)); if (!Store.saving && !Store.queue.length) return; } throw new Error('não gravou'); };
      const opfs = await navigator.storage.getDirectory(); try { await opfs.removeEntry('QA-PER01', { recursive: true }); } catch (e) {}
      const raiz = await opfs.getDirectoryHandle('QA-PER01', { create: true }); await Store.usar(raiz); await esp();
      const le = async () => JSON.parse(await (await (await (await raiz.getDirectoryHandle('00. Bases')).getFileHandle('paradas-base.json')).getFile()).text());
      Store.commit({ k: 'cfg', key: 'marcaBoa', v: 'ok', aud: 'boa' }); await new Promise(r => setTimeout(r, 900)); await esp();
      await Store.backupAgora(); const L = await Store.listBackups();
      Store.commit({ k: 'cfg', key: 'marcaRuim', v: 'errado', aud: 'ruim' }); await new Promise(r => setTimeout(r, 900)); await esp();
      await Store.restaurar(L.find(x => /_\d{2}h\d{2}\.json$/.test(x.nome) && !/antes/.test(x.nome)));
      await Store.reload(); await new Promise(r => setTimeout(r, 400)); await esp();
      const f = await le(); return { ruim: f.config.marcaRuim || null, boa: f.config.marcaBoa || null, aud: f.auditoria.map(a => a.acao) };
    });
    assert.equal(r.ruim, null, 'a alteração desfeita não volta'); assert.equal(r.boa, 'ok');
    assert.ok(r.aud.includes('restauração') && r.aud.includes('cfg'), 'trilha de auditoria preservada');
    assert.deepEqual(erros, []); await p.context().close();
  },
  // PER-05: base ausente em 00. Bases não é lida nem gravada numa subpasta qualquer
  async 'PER-05 paradas sem subpasta'(b, porta) {
    const { p, erros } = await moduloSolto(b, porta, 'Paradas.html', () => typeof Store !== 'undefined' && Store.fila);
    const r = await p.evaluate(async () => {
      const esp = async () => { for (let i = 0; i < 200; i++) { await new Promise(r => setTimeout(r, 100)); if (!Store.saving && !Store.queue.length) return; } };
      const opfs = await navigator.storage.getDirectory(); try { await opfs.removeEntry('QA-PER05', { recursive: true }); } catch (e) {}
      const raiz = await opfs.getDirectoryHandle('QA-PER05', { create: true }); await Store.usar(raiz); await esp();
      Store.commit({ k: 'cfg', key: 'marca', v: 'oficial', aud: 'x' }); await new Promise(r => setTimeout(r, 900)); await esp();
      const bases = await raiz.getDirectoryHandle('00. Bases'), txt = await (await (await bases.getFileHandle('paradas-base.json')).getFile()).text();
      const copia = await raiz.getDirectoryHandle('Copia', { create: true }), o = JSON.parse(txt); o.config.marca = 'CÓPIA';
      const w = await (await copia.getFileHandle('paradas-base.json', { create: true })).createWritable(); await w.write(JSON.stringify(o)); await w.close();
      await bases.removeEntry('paradas-base.json'); await Store.reload();
      Store.commit({ k: 'cfg', key: 'nova', v: 'depois', aud: 'y' }); await new Promise(r => setTimeout(r, 900)); await esp();
      const c = JSON.parse(await (await (await copia.getFileHandle('paradas-base.json')).getFile()).text());
      return { sumiu: Store.sumiu, novaNaCopia: c.config.nova || null, fila: Store.queue.length };
    });
    assert.equal(r.novaNaCopia, null, 'nada gravado na cópia'); assert.equal(r.sumiu, true, 'aviso de base sumida'); assert.equal(r.fila, 1, 'alteração fica na fila');
    assert.deepEqual(erros, []); await p.context().close();
  },
  // MOT-02: fora do Paradas, minutos de parada = perdas (sem utilização, velocidade e qualidade em peças)
  async 'MOT-02 portal soma só perdas'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/portal', 'Módulo Administração', null, null, () => typeof pendDoModulo === 'function' && typeof paradasPeriodo === 'function');
    const r = await f.evaluate(() => {
      const d = '2026-11-20', ev = [{ dia: d, turno: 'T1', classe: 'quebra', minutos: 10, ocorrencias: 1, equipamento: 'EQ03' }, { dia: d, turno: 'T1', classe: 'utilizacao', minutos: 480, equipamento: 'LINHA' }, { dia: d, turno: 'T1', classe: 'qualidade', minutos: 1500, equipamento: 'EQ03' }, { dia: d, turno: 'T1', classe: 'velocidade', minutos: 30, equipamento: 'EQ03' }];
      const p = paradasPeriodo({ eventos: ev, eventosCobertura: { de: '2026-11-01', ate: '2026-11-30' } }, d, d);
      return { min: p.eventos.reduce((s, e) => s + e.minutos, 0), quebras: p.quebras };
    });
    assert.equal(r.min, 10, 'só a quebra entra nos minutos'); assert.equal(r.quebras, 1);
    assert.deepEqual(erros, []); await page.close();
  },
  // MOT-02: o Linha 360° e o porOrdem do Paradas também contam só minutos de perda
  async 'MOT-02 linha 360 e porOrdem só perdas'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/paradas', 'Módulo Paradas');
    const po = await f.evaluate(() => {
      const D = JSON.parse(JSON.stringify(Store.data)), base = D.eventos.find(e => classe(e) === 'quebra'), cq = Cad.codes.find(c => c.classe === 'emPecas' || c.classe === 'calculada'), np = base && cq && { ...base, codigo: cq.codigo };
      if (!base || !np) return { pulou: true };
      D.eventos.push({ ...base, id: 'QA-P1', ordem: '7770001', minutos: 12 }, { ...np, id: 'QA-P2', ordem: '7770001', minutos: 600 });
      const o = calcExports(D).porOrdem.find(x => x.ordem === '7770001'); return { min: o && o.minutos, ev: o && o.eventos, cls: classe(np) };
    });
    assert.ok(!po.pulou, 'cenário tem quebra e evento sem perda'); { assert.equal(po.min, 12, 'porOrdem: só a quebra soma minutos'); assert.equal(po.ev, 2, 'porOrdem: ocorrências continuam todas'); }
    await page.evaluate(() => { location.hash = '#/linha'; });
    const lf = await (await page.locator('iframe[title^="Módulo Linha"]').first().elementHandle({ timeout: 60000 })).contentFrame();
    await lf.waitForFunction(() => typeof eventos === 'function' && typeof Ext !== 'undefined' && typeof App !== 'undefined' && App.f, null, { timeout: 60000 });
    const r = await lf.evaluate(() => {
      const salva = Ext.par, sf = { ...App.f }, d = hoje();
      Ext.par = { eventos: [{ dia: d, turno: 'T1', classe: 'quebra', minutos: 10, ocorrencias: 1, equipamento: 'EQ03' }, { dia: d, turno: 'T1', classe: 'utilizacao', minutos: 480, equipamento: 'LINHA' }, { dia: d, turno: 'T1', classe: 'qualidade', minutos: 1500, equipamento: 'EQ03' }, { dia: d, turno: 'T1', classe: 'velocidade', minutos: 30, equipamento: 'EQ03' }] };
      App.f = { ...sf, per: '0', turno: '', ordem: '' }; const L = eventos(); Ext.par = salva; App.f = sf;
      return L.map(e => e.classe);
    });
    assert.deepEqual(r, ['quebra'], 'Linha 360°: só perdas entram nos minutos');
    assert.deepEqual(erros, []); await page.close();
  },
  // MOT-05: pendência do módulo leva o ID do responsável até a fila "Minhas"
  async 'MOT-05 fila minhas por ID'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/portal', 'Módulo Administração', null, null, () => typeof pendDoModulo === 'function' && typeof paradasPeriodo === 'function');
    const r = await f.evaluate(() => pendDoModulo({ pendencias: [{ sev: 1, txt: 'OS atrasada', tipo: 'osAtrasada', responsavel: 'Ana', responsavelId: '1001', apoios: ['Bruno'], apoiosIds: ['1002'] }] }, 'equip')[0]);
    assert.equal(r.responsavelId, '1001'); assert.deepEqual(r.apoiosIds, ['1002']);
    assert.deepEqual(erros, []); await page.close();
  },
  // MOT-04 e MOT-10: filtro de responsável pelo ID; "concluídas no mês" pelo dia local
  async 'MOT-04 MOT-10 iniciativas'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/inic', 'Módulo Iniciativas / Ações', '2026-12-01T00:30:00Z');
    const r = await f.evaluate(() => {
      const A = Store.data.acoes, p = A.find(a => a.responsavelId), salva = { ...App.f }, out = {};
      App.f = { ...salva, fechadas: true, resp: p.responsavel }; out.filtro = filtradas().length;
      out.esperado = A.filter(visivel).filter(a => a.responsavelId === p.responsavelId || (a.apoiosIds || []).includes(p.responsavelId)).length;
      A.push({ ...p, id: 'AC-QA-SEMID', responsavel: 'Fulano Digitado', responsavelId: '', apoios: [], apoiosIds: [] });
      App.f = { ...salva, fechadas: true, resp: '(sem)' }; out.semId = filtradas().some(a => a.id === 'AC-QA-SEMID'); A.pop(); App.f = salva;
      const D = JSON.parse(JSON.stringify(Store.data)), x = D.acoes.find(a => aberta(a));
      const antes = +calcExports(JSON.parse(JSON.stringify(Store.data))).kpis[2][1];
      x.status = 'concluída'; x.concluidaEm = new Date().toISOString(); out.dia = hoje(); out.mais = +calcExports(D).kpis[2][1] - antes;
      return out;
    });
    assert.ok(r.esperado > 0); assert.equal(r.filtro, r.esperado, 'filtro por responsável acha as ações dele');
    assert.equal(r.semId, true, '"(sem)" mostra ação com nome e sem ID');
    assert.equal(r.dia, '2026-11-30'); assert.equal(r.mais, 1, 'conclusão às 21:30 de 30/11 conta em novembro');
    assert.deepEqual(erros, []); await page.close();
  },
  // MOT-08: importar ações liga o responsável pelo ID ou pelo nome único
  async 'MOT-08 importar ações com pessoa'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/inic', 'Módulo Iniciativas / Ações');
    const ids = await f.evaluate(async () => {
      ImpAcoes.abrir(ABAS[0][0]); await new Promise(r => setTimeout(r, 300));
      document.querySelector('#iaTxt').value = 'Título\tResponsável\tPrazo\nQA nome único\tAna Líder (TESTE)\t30/11/2026\nQA por código\t1001\t30/11/2026\nQA desconhecido\tFulano Sem Cadastro\t30/11/2026';
      document.querySelector('#iaPrev').click(); await new Promise(r => setTimeout(r, 200));
      const ok = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Importar'); ok.click(); await new Promise(r => setTimeout(r, 500));
      return Store.data.acoes.filter(a => /^QA /.test(a.titulo)).map(a => [a.titulo, a.responsavel, a.responsavelId]);
    });
    const m = Object.fromEntries(ids.map(([t, n, i]) => [t, [n, i]]));
    assert.deepEqual(m['QA nome único'], ['Ana Líder (TESTE)', '1001']); assert.deepEqual(m['QA por código'], ['Ana Líder (TESTE)', '1001']);
    assert.deepEqual(m['QA desconhecido'], ['Fulano Sem Cadastro', ''], 'não cadastrado fica sem ID');
    assert.deepEqual(erros, []); await page.close();
  },
  // OEE-01, OEE-03, OEE-05, OEE-06, OEE-08, OEE-09: Produção (cenários montados em memória sobre a base da demonstração)
  async 'OEE produção'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/oee', 'Módulo Produção', '2026-11-27T15:00:00Z', null, () => typeof Store !== 'undefined' && Store.S && Store.S.db && Store.S.db.productionDays && Store.S.db.productionDays.length > 0);
    const R = await f.evaluate(() => {
      const mk = (base, days) => { const d = JSON.parse(JSON.stringify(base)); d.productionDays = days; d.monthPlans = []; d.calendar = []; d.server = { segments: [], gaps: [], mes: [], lotClass: {}, dayLot: {}, imports: [] }; return d; };
      let n = 0; const id = p => p + '_qa' + (n++);
      const day = (date, shifts, events = []) => ({ id: id('day'), date, lineId: 'line_vac', machineId: 'mac_line', status: 'em lançamento', scrapMode: 'shift', scrapDay: null, _rev: 1,
        shifts: shifts.map(s => ({ id: id('ps'), shiftId: s.shiftId || ('sh_' + s.code.toLowerCase()), snap: { code: s.code, name: s.code, start: s.start, end: s.end }, initialCatalogId: 'cat_360060_2025-01-19', status: 'em lançamento', scrap: s.scrap === undefined ? 0 : s.scrap, off: false, intervals: (s.ivs || []).map(v => ({ id: id('iv'), start: v[0], end: v[1], good: v[2], catalogId: v[3] || null, kind: 'padrão' })), summary: null })), events });
      const B = Store.S.db, R = {};
      // OEE-03: madrugada com o dia seguinte "sem produção"
      const T3 = { code: 'T3', shiftId: 'sh_t3', start: '23:00', end: '30:00', ivs: [[1380, 1440, 1000], [1440, 1500, 1000], [1500, 1560, 1000], [1560, 1620, 1000], [1620, 1680, 1000], [1680, 1740, 1000], [1740, 1800, 1000]], scrap: 70 };
      const db2 = mk(B, [day('2026-11-28', [T3]), day('2026-11-29', [{ code: 'T1', shiftId: 'sh_t1', start: '06:00', end: '14:30', ivs: [] }])]);
      db2.calendar = [{ id: 'cal1', date: '2026-11-29', lineId: 'line_vac', kind: 'off', reason: 'domingo' }];
      R.o3 = Engine.periodResult(db2, Engine.daysIn(db2, { lineId: 'line_vac' })).good;
      // OEE-01: nenhum scrap informado → Q e scrap ausentes
      const db4 = mk(B, [day('2026-11-24', [{ code: 'T1', start: '06:00', end: '14:30', ivs: [[360, 870, 400]], scrap: null }])]);
      const ex4 = Exports.build(db4, '2026-11-27'), m4 = ex4.porMes.find(x => x.mes === '2026-11');
      R.o1 = { Q: Engine.computeDayRaw(db4, db4.productionDays[0]).r.Q, porMesQ: m4.Q, porMesScrap: m4.scrap, porDia: ex4.porDia.map(x => x.scrap) };
      // OEE-09: catálogo sem PPH com produção → erro do intervalo
      const dbx = mk(B, []), c2 = dbx.catalogs.find(c => c.id === 'cat_360056_2026-10-19'); c2.pph = null; dbx.targets.forEach(t => { if (t.familyId === c2.familyId) t.pph = null; });
      const D9 = day('2026-11-24', [{ code: 'T1', shiftId: 'sh_t1', start: '06:00', end: '14:30', ivs: [[360, 600, 230400, 'cat_360060_2025-01-19'], [600, 870, 300000, 'cat_360056_2026-10-19']], scrap: 0 }]);
      dbx.productionDays = [D9]; R.o9 = Engine.computeDayRaw(dbx, D9).msgs.filter(m => m.level === 'erro').map(m => m.msg).join(' | ');
      // OEE-05 (só aviso na prévia; regra mantida) e OEE-06: reimportação parcial do RELATÓRIO; planilha sem scrap
      const dbr = mk(B, []), row = (line, shift, good, scrap) => ({ line, date: '2026-11-20', dateRaw: '20/11/2026', shift, machine: 'SST', catalog: '360060', good, scrap, pphTarget: 72000, oeeTarget: 0.775, plannedMin: 510, extra: 0, abono: 0 });
      const o = { lineId: 'line_vac', machineId: 'mac_line', by: 'x' };
      const p1 = Importers.planRelatorio(dbr, { rows: [row(2, '1', 400000, 1000), row(3, '2', 380000, 900)] }, { ...o, importId: 'i1' }); for (const d of p1.days) dbr.productionDays.push(d);
      const p2 = Importers.planRelatorio(dbr, { rows: [row(2, '1', 410000, 1000)] }, { ...o, importId: 'i2' });
      if (p2.days.length) dbr.productionDays[0] = p2.days[0];
      R.o5 = { boa: Engine.computeDayRaw(dbr, dbr.productionDays[0]).r.good, aviso: p2.issues.some(i => /não veio na planilha/.test(i.msg)) };
      const dby = mk(B, []), p3 = Importers.planRelatorio(dby, { rows: [row(2, '1', 400000, null)] }, { ...o, importId: 'i3' }); dby.productionDays.push(p3.days[0]);
      R.o6 = Engine.computeDayRaw(dby, p3.days[0]).r.Q;
      // OEE-08: parada sem horário que desconta mais que o turno resumido
      const D8 = day('2026-11-24', [{ code: 'T1', shiftId: 'sh_t1', start: '06:00', end: '14:30', ivs: [] }]);
      D8.shifts[0].summary = { segments: [{ grossMin: 510, deductMin: 0, pph: 72000, oee: 0.775, good: 300000, catalogId: 'cat_360060_2025-01-19' }] };
      D8.events = [{ id: 'ev_qa8', codeId: 'dc_rtb', start: null, end: null, minutes: 600, productionShiftId: D8.shifts[0].id }];
      const dbz = mk(B, [D8]);
      const c8 = Engine.computeDayRaw(dbz, D8); R.o8 = { oee: c8.r.oee, net: c8.r.netMin, erro: c8.msgs.some(m => m.level === 'erro' && /descontados sem horário/.test(m.msg)) };
      return R;
    });
    assert.equal(R.o3, 7000, 'OEE-03: a madrugada fica no período');
    assert.equal(R.o1.Q, null, 'OEE-01: Q ausente'); assert.equal(R.o1.porMesQ, null); assert.equal(R.o1.porMesScrap, null); assert.deepEqual(R.o1.porDia, [null]);
    assert.match(R.o9, /não tem PPH/, 'OEE-09: erro do intervalo');
    assert.equal(R.o5.boa, 790000, 'OEE-05 e D03 (01/01/2027): T1 novo (410.000) + T2 que não veio e fica (380.000)'); assert.equal(R.o5.aviso, true, 'OEE-05: a prévia avisa o turno que não veio');
    assert.equal(R.o6, null, 'OEE-06: planilha sem scrap não vira Q 100%');
    assert.ok(R.o8.net >= 0 && (R.o8.oee == null || R.o8.oee >= 0), 'OEE-08: sem tempo/OEE negativo · ' + JSON.stringify(R.o8)); assert.equal(R.o8.erro, true, 'OEE-08: erro');
    assert.deepEqual(erros, []); await page.close();
  },
  // PER-04: escrita feita, conferência falhou ou viu versão mais nova → a mesma alteração não é reaplicada
  async 'PER-04 produção sem reaplicar'(b, porta) {
    const { p, erros } = await moduloSolto(b, porta, 'OEE-Vacutainer.html', () => typeof Store !== 'undefined' && Store.S && Store.S.db && typeof MemoryBackend === 'function');
    const r = await p.evaluate(async () => {
      const out = {};
      for (const caso of ['releitura-falhou', 'versao-mais-nova']) {
        const b0 = Model.emptyBase('teste'); b0.databaseVersion = 40; const be = MemoryBackend(JSON.stringify(b0)); await Store.connect(be); Store.S.lastDailyBackup = Store.S.db.baseId + '|' + U.today();
        const rd = be.read.bind(be), wr = be.write.bind(be); let armar = true;
        be.write = async t => { await wr(t); if (armar) { armar = false;
          if (caso === 'releitura-falhou') be.read = async () => { be.read = rd; throw new DOMException('rede instável (simulada)', 'NetworkError'); };
          else { const d = JSON.parse(be.files.base); d.databaseVersion++; d.saveId = 'svB'; d.settings.marcaB = 'B'; be.files.base = JSON.stringify(d); } } };
        Store.mutate(db => { db.settings.lista = (db.settings.lista || []).concat([{ id: U.uid('ev'), minutos: 15 }]); });
        try { await Store.flush(); } catch (e) {}
        Store.mutate(db => { db.settings.outra = 'x'; }); try { await Store.flush(); } catch (e) {}
        const f = JSON.parse(be.files.base); out[caso] = { itens: (f.settings.lista || []).length, outra: f.settings.outra || null, marcaB: f.settings.marcaB || null, status: Store.S.status };
      }
      return out;
    });
    assert.equal(r['releitura-falhou'].itens, 1, 'releitura falhou: item uma vez só'); assert.equal(r['releitura-falhou'].outra, 'x');
    assert.equal(r['versao-mais-nova'].itens, 1, 'versão mais nova: item uma vez só'); assert.equal(r['versao-mais-nova'].outra, 'x'); assert.equal(r['versao-mais-nova'].marcaB, 'B', 'a gravação da outra estação fica');
    assert.notEqual(r['releitura-falhou'].status, 'conflito'); assert.notEqual(r['versao-mais-nova'].status, 'conflito');
    assert.deepEqual(erros, []); await p.context().close();
  },
  // LIN-01: "ordem atual" do Linha 360° pela hora da planta (antes UTC: 3 h adiantado em São Paulo)
  async 'LIN-01 ordem atual hora local'(b, porta) {
    const page = await b.newPage({ timezoneId: 'America/Sao_Paulo' }), erros = []; page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-27T10:00:00Z'));   // 07:00 em São Paulo
    await page.goto('http://127.0.0.1:' + porta + '/Plataforma.html?demo=1'); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    await page.evaluate(() => { location.hash = '#/linha'; });
    const el = await page.locator('iframe[title^="Módulo Linha"]').first().elementHandle({ timeout: 60000 }), f = await el.contentFrame();
    await f.waitForFunction(() => typeof ordemAtual === 'function' && typeof Ext !== 'undefined', null, { timeout: 60000 });
    const r = await f.evaluate(() => { const salva = Ext.oee; Ext.oee = { ordens: [{ ordem: 'A', inicioReal: '2026-11-27T06:00' }, { ordem: 'B', inicioReal: '2026-11-27T09:00' }] }; const o = ordemAtual(); Ext.oee = salva; return o && o.ordem; });
    assert.equal(r, 'A', 'às 07:00 a ordem que começa às 09:00 ainda não é a atual');
    assert.deepEqual(erros, []); await page.close();
  },
};

(async () => {
  const srv = require(ROOT + '/scripts/servidor-testes.cjs').server(); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('./chromium.cjs')()), porta = srv.address().port;
  const so = process.argv.slice(2), falhas = [];
  try {
    for (const [nome, fn] of Object.entries(CASOS)) {
      if (so.length && !so.some(s => nome.startsWith(s))) continue;
      try { await fn(browser, porta); console.log('ok  ', nome); } catch (e) { falhas.push(nome); console.log('FALHA', nome, '·', e.message); }
    }
  } finally { await browser.close(); srv.close(); }
  if (falhas.length) { console.log(falhas.length + ' caso(s) falharam'); process.exit(1); }
  console.log('consultoria-qa: todos os casos passaram');
})().catch(e => { console.error(e); process.exit(1); });
