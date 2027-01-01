// PAROU-AGORA, entrega 12: a parada do painel do operador, decidida pelo líder, entra na Produção pela caixa do celular. Prova com números: o OEE é o mesmo da parada digitada à mão;
// pendente, só a máquina e juntar não mexem no OEE; decisão trocada não deixa resto; reenvio não duplica; hora cheia, turno fechado e virada do dia. Demonstração, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    // navegador em outro fuso: a hora da parada segue o fuso da planta
    const ctx = await browser.newContext({ timezoneId: 'Asia/Tokyo', viewport: { width: 1440, height: 1000 } }), p = await ctx.newPage(), erros = [], externos = [];
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    p.on('pageerror', e => erros.push(e.message)); const perguntas = []; p.on('dialog', d => { perguntas.push(d.message()); d.accept(); });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=launch');
    const q = p.locator('iframe[title="Módulo Produção"]'); await q.contentFrame().locator('body').waitFor({ state: 'attached', timeout: 60000 });
    const f = await (await q.elementHandle()).contentFrame(); await f.waitForFunction(() => window.vacPagina?.pronto() && typeof ParCel !== 'undefined' && db(), null, { timeout: 60000 });
    await f.evaluate(() => {
      const D = () => db(), L = 'line_vac', T = window.PT = { seq: 0 };
      const orig = vacCad.param; vacCad.param = k => k === 'fusoHorario' ? 'America/Sao_Paulo' : k === 'limiteMicroMin' ? 10 : orig(k);
      // dia novo, com produção igual em todas as horas
      T.novoDia = data => { let d = D().productionDays.find(x => !x.deleted && x.date === data && x.lineId === L); if (d) throw new Error('dia em uso ' + data); d = Actions.createDay(data, L, pontoOee(L)); d = D().productionDays.find(x => x.date === data && !x.deleted);
        for (const ps of d.shifts) for (const iv of ps.intervals) iv.good = 20000; for (const ps of d.shifts) ps.scrap = 0; return T.dia(data); };
      T.dia = data => D().productionDays.find(x => !x.deleted && x.date === data && x.lineId === L);
      T.num = data => { const r = Engine.computeDay(D(), T.dia(data)), x = r.r; if (!(x.oee > 0)) throw new Error("sem OEE"); return JSON.stringify({ dia: [x.oee, x.a, x.p, x.q, x.aMin, x.pMin, x.netMin], horas: r.flat.map(f => [f.iv.start, f.a, f.p, f.deduct]), turnos: r.shifts.map(s => s.r && [s.r.oee, s.r.aMin, s.r.pMin]) }); };
      T.iso = (data, hm) => new Date(data + 'T' + hm + ':00-03:00').toISOString();
      T.maq = D().machines.filter(m => !m.deleted && m.active !== false && m.role !== 'oee'); T.cod = D().downtimeCodes.filter(c => !c.deleted && c.active !== false && !c.requiresPrevCatalog && !c.requiresNextCatalog);
      T.item = (id, data, i, fim, dec, x = {}) => ({ a: 'parada-operador', v: 1, id: 'par-' + data.replace(/-/g, '') + '-' + id, editadoEm: new Date(Date.UTC(2030, 0, 1) + (++T.seq) * 1000).toISOString(), d: data, t: 'T1', maq: T.maq[0].code, botao: 'parada', cod: T.cod.find(c => c.affectsA).code, ini: T.iso(data, i), ...(fim ? { fim: T.iso(data, fim) } : {}), porId: 'P1', ...(dec ? { dec: { esc: 'linha', porId: 'L1', ...dec } } : {}), ...x });
      T.manda = (...I) => vacCelCaixa.receber({ a: 'linha-plataforma', v: 1, mt: [], mm: [], pa: I });
      T.grava = (id, ind = true) => { const i = vacCelCaixa.lista('pa').find(x => x.p.id.endsWith('-' + id)), r = ParCel.gravar(i, ind); return r; };
      T.plano = id => { const X = ParCel.plano(vacCelCaixa.lista('pa').find(x => x.p.id.endsWith('-' + id)).p); return { est: X.est, falta: X.falta, conf: X.conf.map(c => c.id), av: X.av }; };
      T.evs = (data, id) => T.dia(data).events.filter(e => !e.deleted && (!id || (e.paradaCel || '').endsWith('-' + id)) && !e.auto);
      vacCelCaixa.gravar({ v: 1, itens: [] });
      // quatro dias úteis seguidos sem lançamento
      T.datas = []; for (let d = '2031-03-03'; T.datas.length < 9; d = U.addDays(d, 1)) if (Engine.activeShiftsAt(D(), d, L).length > 1 && !T.dia(d)) T.datas.push(d);
    });
    const E = (fn, a) => f.evaluate(fn, a);
    { // mesma parada, à mão e pelo painel: todos os números iguais, e uma parada só cruzando horas
      const r = await E(() => { const T = PT, d = T.datas[0]; T.novoDia(d); const zero = T.num(d), c = T.cod.find(c => c.affectsA);
        Actions.saveEvent(T.dia(d).id, { codeId: c.id, start: 405, end: 490, equipmentId: T.maq[0].id, note: 'à mão' }); const mao = T.num(d); Actions.deleteEvent(T.dia(d).id, T.evs(d)[0].id, 'teste');
        const volta = T.num(d); T.manda(T.item('aaaaaa', d, '06:45', '08:10', { causaMaq: T.maq[1].code })); const pend0 = T.num(d); T.grava('aaaaaa'); const ev = T.evs(d);
        return { zero, mao, volta, pend0, cel: T.num(d), n: ev.length, ev: ev[0], maq: T.maq[1].id, horas: Engine.computeDay(db(), T.dia(d)).flat.filter(f => f.a > 0).map(f => [f.iv.start, f.a, f.iv.end - f.iv.start]) }; });
      assert.notEqual(r.mao, r.zero, 'a parada mexe no OEE'); assert.equal(r.volta, r.zero); assert.equal(r.pend0, r.zero, 'na caixa, sem gravar, nada muda'); assert.equal(r.cel, r.mao, 'OEE, horas e turnos iguais aos da parada digitada');
      assert.equal(r.n, 1, 'uma parada só'); assert.deepEqual([r.ev.start, r.ev.end, r.ev.equipmentId, r.ev.porId, r.ev.decPorId, /-aaaaaa$/.test(r.ev.paradaCel)], [405, 490, r.maq, 'P1', 'L1', true]); assert.equal(r.horas.reduce((s, h) => s + h[1], 0), 85); assert.ok(r.horas.length >= 2 && r.horas.every(h => h[1] <= h[2]));
      ok('OEE igual ao da parada digitada à mão; uma parada só, dividida entre as horas, na máquina que causou, com ID de origem e pessoas');
    }
    { // sem resposta, só a máquina, ainda parada e menos de 1 min
      const r = await E(() => { const T = PT, d = T.datas[1]; T.novoDia(d); const z = T.num(d), o = {}; T.manda(T.item('bbbbb1', d, '07:00', '07:30'), T.item('bbbbb2', d, '08:00', '08:20', { esc: 'maquina' }), T.item('bbbbb3', d, '09:00', null, {}));
        o.pend = T.plano('bbbbb1').est; o.pendErro = T.grava('bbbbb1').erro; o.aberta = T.plano('bbbbb3').est; T.grava('bbbbb2'); o.igual = T.num(d) === z; o.evs = T.evs(d).length;
        const base = Timeline.modelo(db(), { a: ServerData.dayStartMin(d) + 360, b: ServerData.dayStartMin(d) + 720, lineId: 'line_vac', machineId: '', tipo: '', origem: '', agora: ServerData.dayStartMin(d) + 2000 }); o.chaves = Object.keys(base);
        const C = Timeline.coletar ? Timeline.coletar(db(), ServerData.dayStartMin(d) + 360, ServerData.dayStartMin(d) + 720, 'line_vac', ServerData.dayStartMin(d) + 2000) : null; if (C) { o.linha = C.linha.filter(e => e.id.endsWith('bbbbb2')).length; o.maq = (C.porMaq.get(T.maq[0].id) || []).filter(e => e.id.endsWith('bbbbb2')).map(e => [e.a - ServerData.dayStartMin(d), e.b - ServerData.dayStartMin(d)]); }
        o.modelo = JSON.stringify(base).includes('bbbbb2'); o.reg = db().paradasCel.find(x => x.id.endsWith('bbbbb2')); return o; });
      assert.deepEqual([r.pend, r.aberta, r.igual, r.evs], ['espera', 'aberta', true, 0]); assert.ok(r.pendErro); assert.ok(r.modelo, 'a faixa da máquina tem a parada'); if (r.maq) { assert.equal(r.linha, 0); assert.deepEqual(r.maq, [[480, 500]]); } assert.deepEqual([r.reg.esc, r.reg.start, r.reg.end], ['maquina', 480, 500]);
      ok('pendente, ainda parada e só a máquina: OEE igual; só a máquina fica na faixa dela na Linha do tempo');
    }
    { // decisão trocada, desfeita e apagada; reenvio e pacote mais velho
      const r = await E(() => { const T = PT, d = T.datas[2], o = {}; T.novoDia(d); const z = T.num(d), a = T.item('cccccc', d, '07:00', '07:40', {}); T.manda(a); T.grava('cccccc'); o.um = T.num(d);
        T.manda(a); T.grava('cccccc'); T.manda({ ...a, editadoEm: new Date(Date.parse(a.editadoEm) + 500).toISOString() }); T.grava('cccccc'); o.repete = [T.num(d) === o.um, T.evs(d).length, db().paradasCel.filter(x => x.id === a.id).length];
        vacCelCaixa.gravar({ v: 1, itens: [] }); T.manda(a); o.outroPc = T.plano('cccccc').est; T.grava('cccccc'); o.repete2 = T.evs(d).length;   // outro computador, caixa vazia
        T.manda(T.item('cccccc', d, '07:00', '07:20', {})); T.grava('cccccc'); o.menor = T.evs(d).map(e => [e.start, e.end]);
        T.manda(T.item('cccccc', d, '07:00', '07:20', { esc: 'maquina' })); T.grava('cccccc'); o.maquina = [T.num(d) === z, T.evs(d).length];
        T.manda(T.item('cccccc', d, '07:00', '07:20', {})); T.grava('cccccc'); o.linhaDeNovo = T.evs(d).length; T.manda(T.item('cccccc', d, '07:00', '07:20', null)); o.desfeita = T.plano('cccccc').est; T.grava('cccccc'); o.semResto = [T.num(d) === z, T.evs(d).length, db().paradasCel.find(x => x.id === a.id).esc];
        T.manda(a); o.velha = vacCelCaixa.lista('pa')[0].p.editadoEm !== a.editadoEm; return o; });
      assert.deepEqual(r.repete, [true, 1, 1]); assert.equal(r.outroPc, 'feita'); assert.equal(r.repete2, 1); assert.deepEqual(r.menor, [[420, 440]]); assert.deepEqual(r.maquina, [true, 0]); assert.equal(r.linhaDeNovo, 1); assert.equal(r.desfeita, 'pronta'); assert.deepEqual(r.semResto, [true, 0, '']); assert.ok(r.velha, 'versão antiga não volta');
      ok('decisão trocada ou desfeita corrige a parada lançada sem deixar resto; reenvio, outro computador e versão antiga não duplicam');
    }
    { // comparação com o que foi digitado: juntar, são duas, hora cheia
      const r = await E(() => { const T = PT, d = T.datas[3], o = {}; T.novoDia(d); const day = T.dia(d), c = T.cod.find(c => c.affectsA && c.allowsManualDuration) || T.cod.find(c => c.affectsA); db().downtimeCodes.find(x => x.id === c.id).allowsManualDuration = true; const iv = h => day.shifts.flatMap(s => s.intervals).find(i => i.start === h * 60).id;
        const m = Actions.saveEvent(day.id, { codeId: c.id, minutes: 30, intervalId: iv(7), equipmentId: null, note: 'digitada' }), h = Actions.saveEvent(day.id, { codeId: c.id, start: 490, end: 510, equipmentId: null, note: 'com hora' }), z = T.num(d);
        T.manda(T.item('dddddd', d, '07:10', '07:25', {})); const X = T.plano('dddddd'); o.pede = [X.est, X.conf.join() === m.id, T.grava('dddddd', false).ok || false, T.num(d) === z];
        ParCel.escolhas[vacCelCaixa.lista('pa').find(x => x.p.id.endsWith('dddddd')).p.id] = { junto: m.id }; T.grava('dddddd'); o.junta = [T.num(d) === z, T.evs(d).length, db().paradasCel.find(x => x.id.endsWith('dddddd')).junto === m.id];
        T.manda(T.item('dddde1', d, '08:00', '08:20', {})); o.pede2 = T.plano('dddde1').conf.join() === h.id; ParCel.escolhas[vacCelCaixa.lista('pa').find(x => x.p.id.endsWith('dddde1')).p.id] = { duas: [h.id] }; T.grava('dddde1'); o.duas = T.evs(d, 'dddde1').map(e => [e.start, e.end]); o.comum = Engine.computeDay(db(), T.dia(d)).flat.find(f => f.iv.start === 480).a;
        T.manda(T.item('dddde2', d, '07:00', '07:50', {})); ParCel.escolhas[vacCelCaixa.lista('pa').find(x => x.p.id.endsWith('dddde2')).p.id] = { duas: [m.id] }; o.cheia = T.plano('dddde2').falta;
        // juntar a outra do celular: segue a que fica; quando ela sai, pede de novo
        T.manda(T.item('dddde3', d, '10:00', '10:12', {}), T.item('dddde4', d, '10:03', '10:09', { esc: 'juntar', juntarA: 'par-' + d.replace(/-/g, '') + '-dddde3' })); o.antes = T.plano('dddde4').est; T.grava('dddde3'); const n = T.num(d); T.grava('dddde4'); o.junta2 = [T.num(d) === n, T.plano('dddde4').est];
        T.manda(T.item('dddde3', d, '10:00', '10:12', { esc: 'maquina' })); T.grava('dddde3'); o.solta = T.plano('dddde4').est; o.passa = Engine.computeDay(db(), T.dia(d)).flat.every(f => f.a + f.p + f.deduct <= f.iv.end - f.iv.start + 0.01); return o; });
      assert.deepEqual(r.pede, ['falta', true, false, true]); assert.deepEqual(r.junta, [true, 2, true]); assert.ok(r.pede2); assert.deepEqual(r.duas, [[480, 500]], 'a parada entra inteira'); assert.equal(r.comum, 30, '08:00 a 08:20 e 08:10 a 08:30 somam 30 min, não 40'); assert.match(r.cheia, /passariam de 60 min/); assert.equal(r.antes, 'falta'); assert.deepEqual(r.junta2, [true, 'feita']); assert.equal(r.solta, 'falta'); assert.ok(r.passa);
      ok('compara com a parada digitada (com hora ou só minutos): Juntar não soma, São duas não conta o trecho comum, e a hora não passa da duração');
    }
    { // turno fechado, reaberto; muda o dia de produção; mudança local; pausa
      const r = await E(() => { const T = PT, d = T.datas[4], o = {}; T.novoDia(d); const day = T.dia(d); const t1 = day.shifts[0]; t1.status = 'fechado'; const z = T.num(d); T.manda(T.item('eeeee1', d, '07:00', '07:15', {})); o.tarde = T.plano('eeeee1').est; o.nao = T.grava('eeeee1').erro; try { Actions.paradaCelular(vacCelCaixa.lista('pa').find(x => x.p.id.endsWith('eeeee1')).p, { e: {} }); o.forca = 'gravou'; } catch (e) { o.forca = e.message; } o.igual = T.num(d) === z;
        T.dia(d).shifts[0].status = 'em lançamento'; o.reaberto = T.grava('eeeee1').ok; o.n = T.evs(d).length;
        const ev = T.evs(d)[0]; Actions.saveEvent(T.dia(d).id, { ...ev, end: 430 }); T.manda(T.item('eeeee1', d, '07:00', '07:20', {})); const L = T.grava('eeeee1', false); o.lote = [!!L.fica, T.evs(d)[0].end]; T.grava('eeeee1', true); o.ind = T.evs(d).map(e => [e.start, e.end]);
        // vira o dia de produção: 05:50 às 06:20 do dia seguinte
        const d5 = T.datas[6], d6 = U.addDays(d5, 1), i5 = T.item('fffff1', d5, '06:10', '06:30', {}); i5.ini = T.iso(d6, '05:50'); i5.fim = T.iso(d6, '06:20'); const tem3 = Engine.activeShiftsAt(db(), d5, 'line_vac').length; const antes = !!T.dia(d6); T.manda(i5); o.virada = [T.plano('fffff1'), T.grava('fffff1')]; o.v5 = T.dia(d5) ? T.evs(d5).map(e => [e.start, e.end]) : []; o.v6 = T.dia(d6) ? T.evs(d6).map(e => [e.start, e.end]) : []; o.tem3 = tem3;
        return o; });
      assert.equal(r.tarde, 'tarde'); assert.ok(r.nao); assert.match(r.forca, /fechado/); assert.ok(r.igual && r.reaberto); assert.equal(r.n, 1); assert.deepEqual(r.lote, [true, 430]); assert.deepEqual(r.ind, [[420, 440]]); assert.ok(perguntas.some(t => /mudada no Lançamento/.test(t)));
      assert.deepEqual(r.v6, [[360, 380]], 'a parte depois das 06:00 é do dia seguinte: ' + JSON.stringify(r)); ok('turno fechado fica em Chegaram depois até reabrir; parada mudada à mão pergunta; virada do dia vai para o dia certo');
    }
    { // a mesma coisa pela tela: caixa do celular na Produção, com Juntar, São duas, Gravar e Chegaram depois
      await E(() => { const T = PT, d = T.datas[8]; T.novoDia(d); const day = T.dia(d), c = T.cod.find(c => c.affectsA); vacCelCaixa.gravar({ v: 1, itens: [] }); ParCel.escolhas = {};
        Actions.saveEvent(day.id, { codeId: c.id, start: 490, end: 510, equipmentId: null, note: 'digitada' }); day.shifts[1].status = 'fechado'; const h = day.shifts[1].intervals[0].start, hm = m => U.hhmm(h + m); T.antes = T.num(d);
        T.manda(T.item('ggggg1', d, '07:00', '07:20', {}), T.item('ggggg2', d, '08:12', '08:22', {}), T.item('ggggg3', d, '08:25', '08:40', {}), T.item('ggggg4', d, '09:00', '09:15', { esc: 'maquina' }), T.item('ggggg5', d, '09:20', '09:30', null), T.item('ggggg6', d, '10:00', '10:04', {}), T.item('ggggg7', d, hm(5), hm(20), {}, { t: 'T2' })); CelImp.caixa(); });
      const L = id => f.locator(`#pcSec tr[data-k$="-${id}"]`), est = id => L(id).getAttribute('data-est'); await f.locator('#pcSec').waitFor(); await f.locator('#pcSec').scrollIntoViewIfNeeded(); if (process.env.CAPTURAS) await p.screenshot({ path: path.join(process.env.CAPTURAS, '11-producao-caixa.png') });
      assert.deepEqual([await est('ggggg1'), await est('ggggg2'), await est('ggggg3'), await est('ggggg4'), await est('ggggg5'), await est('ggggg6'), await est('ggggg7')], ['pronta', 'falta', 'falta', 'pronta', 'espera', 'pronta', 'tarde']); assert.equal(await L('ggggg6').isVisible(), false, 'microparada recolhida'); assert.equal(await L('ggggg5').locator('[data-pcg]').count(), 0, 'sem resposta não grava');
      assert.match(await f.locator('#pcSec').innerText(), /Chegaram depois \(1\)[\s\S]*reabra o turno/); await L('ggggg2').locator('[data-pcj]').click(); assert.equal(await est('ggggg2'), 'pronta'); await L('ggggg3').locator('[data-pcd]').click(); assert.equal(await est('ggggg3'), 'pronta'); await f.locator('#pcTodas').click();
      const r = await E(() => { const T = PT, d = T.datas[8]; return { ev: T.evs(d).map(e => [e.start, e.end]).sort((a, b) => a[0] - b[0]), reg: db().paradasCel.filter(x => x.d === d).map(x => [x.id.slice(-6), x.esc]).sort(), mudou: T.num(d) !== T.antes }; });
      assert.deepEqual(r.ev, [[420, 440], [490, 510], [505, 520], [600, 604]], 'junta não soma; a outra entra inteira; a do turno fechado e a sem resposta ficam fora'); assert.deepEqual(r.reg, [['ggggg1', 'linha'], ['ggggg2', 'juntar'], ['ggggg3', 'linha'], ['ggggg4', 'maquina'], ['ggggg6', 'linha']]); assert.ok(r.mudou);
      assert.deepEqual([await est('ggggg5'), await est('ggggg7')], ['espera', 'tarde']); ok('na tela da caixa: compara, junta, confirma que são duas, grava as prontas e deixa de fora as que faltam');
    }
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
