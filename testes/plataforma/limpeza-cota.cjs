// Plataforma 3.2.106 (Linha 360° 3.8.0) · CIL-03: checklist do dia por cota de período.
// Demonstração, dados fictícios (nada é gravado em pasta). O que este teste prova (uma seção por etapa; ver
// docs/superpowers/specs/2026-12-17-cil-rotina-por-periodo-design.md):
//  1. modelo de frequência (vezes + período), texto da frequência, validação e semente v1.4;
//  2. dias úteis e períodos; 3. motor de cota; 4. Plano do dia; 5. cadastro, CSV e lista por frequência;
//  6. agenda; 7. cumprimento, exports e pendências.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const fonte = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../docs/checklist-3-niveis/itens.json'), 'utf8'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    // segunda-feira, 07/12/2026, 02:30: ainda é o 3º turno de domingo, 06/12
    await page.clock.setFixedTime(new Date('2026-12-07T02:30:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#ficha');
    await f.evaluate(() => ir('cil')); await f.waitForSelector('#cilNova');

    // 1) modelo de frequência por cota e semente v1.4
    const m = await f.evaluate(() => {
      const fq = o => cilFreq(cilDef({ id: 'X-01', o: 'x', cat: 'LIM', ...o })), tx = o => cilFreqTxt(cilDef({ id: 'X-01', o: 'x', cat: 'LIM', ...o }));
      const val = o => cilItemValidar({ cat: 'LIM', o: 'Atividade de teste', min: 5, nivel: 1, ...o });
      const S = CIL_SEMENTE.itens, g = id => S.find(i => i.id === id);
      return { f1: fq({ freq: 1 }), f7: fq({ freq: 7 }), f30: fq({ freq: 30 }), f31: fq({ freq: 31 }), f3: fq({ freq: 3 }), s2: fq({ periodo: 'semana', vezes: 2 }), d4: fq({ periodo: 'dia', vezes: 4 }),
        t1: tx({ periodo: 'semana', vezes: 2 }), t2: tx({ periodo: 'mes', vezes: 1 }), t3: tx({ periodo: 'dias', freq: 3 }), t4: tx({ periodo: 'semana', vezes: 2, freqTxt: 'Texto livre' }), t5: tx({ freq: 1 }),
        tEv: tx({ evento: 'troca', freq: 7 }), tDia: tx({ diaSemana: 1, freq: 7 }),
        ver: CIL_SEMENTE.versao, todos: S.every(i => i.periodo && i.vezes >= 1), lur: [g('LUR-02').periodo, g('LUR-02').vezes], met: [g('MET-01').periodo, g('MET-01').freq],
        som: [1, 2, 3].map(n => cilPrevisto(n)),
        v: [val({ periodo: 'semana', vezes: 8 }), val({ periodo: 'mes', vezes: 32 }), val({ periodo: 'dia', vezes: 2 }), val({ vezes: 0 }), val({ periodo: 'ano' }), val({ periodo: 'semana', vezes: 2 })] };
    });
    assert.deepEqual(m.f1, { periodo: 'dia', vezes: 1, freq: 1 }); assert.deepEqual(m.f7, { periodo: 'semana', vezes: 1, freq: 7 });
    assert.deepEqual(m.f30, { periodo: 'mes', vezes: 1, freq: 30 }); assert.deepEqual(m.f31, { periodo: 'mes', vezes: 1, freq: 30 }, 'mês normaliza o intervalo para 30');
    assert.deepEqual(m.f3, { periodo: 'dias', vezes: 1, freq: 3 }); assert.deepEqual(m.s2, { periodo: 'semana', vezes: 2, freq: 7 }); assert.equal(m.d4.vezes, 1, 'por dia só 1 vez');
    assert.deepEqual([m.t1, m.t2, m.t3, m.t4, m.t5, m.tEv, m.tDia], ['2× por semana', '1× por mês', 'A cada 3 dias', 'Texto livre', 'Diária', 'Na troca de catálogo/setup', 'Toda segunda-feira']);
    assert.equal(m.ver, '1.4'); assert.equal(fonte.versao, '1.4'); assert.equal(fonte.itens.length, 91); assert.ok(m.todos && fonte.itens.every(i => i.periodo && i.vezes >= 1));
    assert.deepEqual(m.lur, ['semana', 2]); assert.deepEqual(m.met, ['dias', 3]); assert.deepEqual(m.som, [375, 595, 1130]);
    assert.equal(m.v[5], '', 'semana 2× é válido'); for (const k of [0, 1, 2, 3, 4]) assert.match(m.v[k], /Quantas vezes|Por/, 'mensagem cita o campo: ' + m.v[k]);
    // o resto do conteúdo não mudou: frequência, dia fixo e evento dos itens seguem como na semente v1.3
    const cont = k => fonte.itens.filter(k).length;
    assert.deepEqual([cont(i => i.freq === 1), cont(i => i.freq === 7), cont(i => i.freq === 30), cont(i => i.freq === 3), cont(i => i.diaSemana != null), cont(i => i.evento === 'troca')], [42, 38, 9, 2, 11, 14]);
    console.log('ok modelo de frequência: cilFreq (dia/semana/mês/a cada X dias), texto, validação e semente v1.4 (LUR-02 = 2×/semana)');

    // 2) dias úteis e períodos
    const d2 = await f.evaluate(() => {
      const util = d => ![0, 6].includes(cilDow(d)), sem = d => util(d) && d !== '2026-12-24' && d !== '2026-12-25', orig = window.vacCad;
      const R = { sem1: cilPeriodo('2026-12-09', 'semana'), sem2: cilPeriodo('2026-12-13', 'semana').de, mes: cilPeriodo('2026-12-09', 'mes'), mesFev: cilPeriodo('2028-02-10', 'mes').ate,
        u: cilDiasUteis('2026-12-09', 'semana', util), mes23: cilDiasUteis('2026-12-09', 'mes', util).length, mes21: cilDiasUteis('2026-12-09', 'mes', sem).length };
      const demo = ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-12'].map(d => [cilDiaUtil(d), vacTurnosEm(d).length > 0]);
      R.demoIgual = demo.every(x => x[0] === x[1]);
      try {
        window.vacCad = () => null; R.semCad = ['2026-12-07', '2026-12-06', '2026-12-12'].map(cilDiaUtil);
        const T = [{ codigo: 'T1', nome: 'T1', ativo: true, vigencias: [{ de: '2020-01-01', dias: [1, 2, 3, 4, 5], inicio: '06:00', fim: '14:30' }] }];
        window.vacCad = () => ({ turnos: T, calendario: [{ codigo: '2026-12-08', tipo: 'sem produção' }, { codigo: '2026-12-06', tipo: 'dia extra' }, { codigo: '2026-12-09', tipo: 'sem produção', ativo: false }] });
        R.cal = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-06', '2026-12-12'].map(cilDiaUtil);
        window.vacCad = () => ({ turnos: [], calendario: [] }); R.vazio = ['2026-12-07', '2026-12-06'].map(cilDiaUtil);
        window.vacCad = () => { throw new Error('ilegível'); }; R.erro = ['2026-12-07', '2026-12-06'].map(cilDiaUtil);
      } finally { window.vacCad = orig; }
      return R;
    });
    assert.deepEqual(d2.sem1, { de: '2026-12-07', ate: '2026-12-13' }); assert.equal(d2.sem2, '2026-12-07', 'domingo fecha a semana'); assert.deepEqual(d2.mes, { de: '2026-12-01', ate: '2026-12-31' }); assert.equal(d2.mesFev, '2028-02-29');
    assert.deepEqual(d2.u, ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']); assert.equal(d2.mes23, 23); assert.equal(d2.mes21, 21);
    assert.ok(d2.demoIgual, 'sem calendário, dia útil = há turno no cadastro');
    assert.deepEqual(d2.semCad, [true, false, false], 'sem cadastro: segunda a sexta');
    assert.deepEqual(d2.cal, [true, false, true, true, false], '"sem produção" fecha o dia, "dia extra" abre, inativo é ignorado (09/12 tem turno)');
    assert.deepEqual(d2.vazio, [true, false], 'cadastro sem turno ativo: segunda a sexta'); assert.deepEqual(d2.erro, [true, false], 'cadastro ilegível: segunda a sexta, sem erro');
    console.log('ok dias úteis e períodos: semana seg–dom, mês do calendário, turnos + calendário de produção, fallback segunda a sexta');

    // 3) motor de cota: cilCota(ref, itens, H, util)
    const c3 = await f.evaluate(() => {
      const util = d => ![0, 6].includes(cilDow(d)), it = (id, o) => cilDef({ id, o: 'x', cat: 'LIM', min: 10, pessoas: 1, nivel: 2, ...o });
      const H = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, new Set(v)]));
      const venc = m => [...m.entries()].filter(([, v]) => v.venc).map(([k]) => k).sort();
      const W = ['W1', 'W2', 'W3', 'W4', 'W5'].map(id => it(id, { periodo: 'semana', vezes: 1 })), T = it('T', { periodo: 'semana', vezes: 2 });
      const ser = m => JSON.stringify([...m.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1));
      const R = {};
      R.w07 = venc(cilCota('2026-12-07', W, {}, util)); R.w08 = venc(cilCota('2026-12-08', W, {}, util));
      const w08 = cilCota('2026-12-08', W, H({ W1: ['2026-12-07'] }), util); R.w08b = venc(w08); R.w1 = { restante: w08.get('W1').restante, venc: w08.get('W1').venc };
      const w11 = cilCota('2026-12-11', W, H({ W1: ['2026-12-07'], W2: ['2026-12-08'], W3: ['2026-12-09'], W4: ['2026-12-10'] }), util); R.w11 = venc(w11); R.w11f = w11.get('W5').forca;
      const t07 = cilCota('2026-12-07', [T], {}, util).get('T'); R.t07 = [t07.venc, t07.forca, t07.alvos];
      const t08 = cilCota('2026-12-08', [T], H({ T: ['2026-12-07'] }), util).get('T'); R.t08 = [t08.venc, t08.alvos, t08.restante];
      const t09 = cilCota('2026-12-09', [T], H({ T: ['2026-12-07'] }), util).get('T'); R.t09 = [t09.venc, t09.forca];
      const t11 = cilCota('2026-12-11', [T], {}, util).get('T'); R.t11 = [t11.venc, t11.forca];
      const M = ['M1', 'M2', 'M3', 'M4'].map(id => it(id, { periodo: 'mes', vezes: 1 })); R.m01 = venc(cilCota('2026-12-01', M, {}, util));
      const M23 = Array.from({ length: 23 }, (_, k) => it('N' + String(k).padStart(2, '0'), { periodo: 'mes', vezes: 1 })), m23 = cilCota('2026-12-01', M23, {}, util);
      R.m23 = new Set([...m23.values()].map(v => v.alvos[0])).size;
      const a = cilCota('2026-12-07', [W[0]], H({ W1: ['2026-11-23'] }), util).get('W1'); R.atr = [a.atrasada, a.forca, a.atraso, /atrasada/.test(a.tag), a.venc];
      R.semHist = cilCota('2026-12-07', [W[0]], {}, util).get('W1').atrasada; R.prevOk = cilCota('2026-12-07', [W[0]], H({ W1: ['2026-12-03'] }), util).get('W1').atrasada;
      R.atrRec = cilCota('2026-12-08', [W[0]], H({ W1: ['2026-11-23', '2026-12-07'] }), util).get('W1').venc;
      const fh = cilCota('2026-12-07', [W[0]], H({ W1: ['2026-12-07'] }), util).get('W1'); R.fh = [fh.venc, fh.feitoHoje, /feita hoje/.test(fh.tag), fh.restante];
      R.dom = venc(cilCota('2026-12-06', [...W, T, ...M], {}, util));
      const u2 = d => ['2026-12-07', '2026-12-08'].includes(d), u3 = d => ['2026-12-07', '2026-12-08', '2026-12-09'].includes(d), V = it('V', { periodo: 'semana', vezes: 5 });
      R.u2 = cilCota('2026-12-07', [T], {}, u2).get('T').forca; R.u3 = ['2026-12-07', '2026-12-08', '2026-12-09'].map(d => { const v = cilCota(d, [V], {}, u3).get('V'); return [v.forca, v.venc, v.alvos.length <= 3]; });
      const outros = [it('D1', { periodo: 'dia' }), it('X1', { periodo: 'dias', freq: 3 }), it('E1', { periodo: 'semana', evento: 'troca' }), it('F1', { periodo: 'semana', diaSemana: 1 })];
      R.outros = [...cilCota('2026-12-07', [...outros, W[0]], {}, util).keys()];
      const hA = H({ W1: ['2026-12-07', '2026-12-02'], T: ['2026-12-08'] }), hB = { T: new Set(['2026-12-08']), W1: new Set(['2026-12-02', '2026-12-07', '2026-12-07']) };
      R.det = ser(cilCota('2026-12-09', [...W, T, ...M], hA, util)) === ser(cilCota('2026-12-09', [...M, T, ...W].reverse(), hB, util));
      return R;
    });
    assert.deepEqual(c3.w07, ['W1']); assert.deepEqual(c3.w08, ['W1', 'W5']); assert.deepEqual(c3.w08b, ['W2']); assert.deepEqual(c3.w1, { restante: 0, venc: false });
    assert.deepEqual(c3.w11, ['W5']); assert.equal(c3.w11f, true, 'último dia: obrigatória');
    assert.deepEqual(c3.t07, [true, false, ['2026-12-07', '2026-12-09']], '2×/semana: espaçamento de 2 dias úteis'); assert.deepEqual(c3.t08, [false, ['2026-12-09'], 1]);
    assert.deepEqual(c3.t09, [true, false]); assert.deepEqual(c3.t11, [true, true]);
    assert.deepEqual(c3.m01, ['M1']); assert.equal(c3.m23, 23, '23 mensais de mesmo esforço: um alvo por dia útil');
    assert.deepEqual(c3.atr, [true, true, 3, true, true]); assert.equal(c3.semHist, false, 'sem histórico não é atrasada'); assert.equal(c3.prevOk, false, 'feita na semana anterior'); assert.equal(c3.atrRec, false, 'atrasada feita na semana atual deixa de vencer');
    assert.deepEqual(c3.fh, [true, true, true, 1], 'feita hoje continua na lista (restante é o do início do dia)'); assert.deepEqual(c3.dom, [], 'dia sem turno: nada por cota vence');
    assert.equal(c3.u2, true, 'semana de 2 dias úteis: 2×/semana é obrigatória'); assert.deepEqual(c3.u3, [[true, true, true], [true, true, true], [true, true, true]], '5× em 3 dias úteis: obrigatória todo dia');
    assert.deepEqual(c3.outros, ['W1'], 'dia, a cada X dias, evento e dia fixo ficam fora da cota'); assert.ok(c3.det, 'resultado igual com itens e histórico em outra ordem; Feito duplicado não conta duas vezes');
    console.log('ok motor de cota: 1×/semana espalhado, 2×/semana com espaçamento, mensal, atrasada, feita hoje, dia sem turno, semanas curtas, determinismo');

    // 4) Plano do dia usa a cota
    const p4 = await f.evaluate(() => {
      const origUtil = window.cilDiaUtil; window.cilDiaUtil = d => ![0, 6].includes(cilDow(d));
      try {
        const base = (data, o) => ({ data, turno: 'T3', tempo: 600, pessoas: 3, troca: false, ...o }), quota = cilItens().filter(i => !i.essencial && !i.evento && i.diaSemana == null && ['semana', 'mes'].includes(i.periodo));
        const ids = R => R.esc.map(c => c.i.id).concat(R.fora.map(c => c.i.id)), R = {}, D0 = { cil: { feitos: [] } };
        const seg = cilPlanejar(base('2026-12-07'), D0); R.nQuota = quota.length; R.segQuota = ids(seg).filter(id => quota.some(q => q.id === id)).length;
        R.segFixos = ['GEL-D2', 'PKT-01', 'SIL-02', 'EDT-02'].map(id => ids(seg).includes(id)); R.atr0 = seg.atrasadas; R.hojeN = [seg.hojeN, ids(seg).filter(id => quota.some(q => q.id === id)).length];
        // semana simulada: marca como feito tudo o que o plano escolhe, de segunda a sexta
        const D = { cil: { feitos: [] } }, vezesDe = {}, aparece = {}; for (const q of quota.filter(q => q.periodo === 'semana')) { vezesDe[q.id] = q.vezes; aparece[q.id] = 0 }
        for (const d of ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']) {
          const r = cilPlanejar(base(d), D);
          for (const c of r.esc) { if (c.i.id in aparece) aparece[c.i.id]++; D.cil.feitos.push({ id: c.i.id + '|' + d + '|T3', item: c.i.id, dia: d, turno: 'T3' }) }
        }
        const H = cilHistAtiv(D); R.semana = Object.keys(vezesDe).filter(id => [...H[id] || []].length !== vezesDe[id] || aparece[id] !== vezesDe[id]); R.nSemana = Object.keys(vezesDe).length;
        // feita hoje continua na lista; atrasada vem primeiro; sem histórico não há atrasada
        const fh = cilPlanejar(base('2026-12-07'), { cil: { feitos: [{ id: 'LIM-08|2026-12-07|T3', item: 'LIM-08', dia: '2026-12-07', turno: 'T3' }] } }); const l8 = fh.esc.find(c => c.i.id === 'LIM-08'); R.fh = [!!l8, l8 && l8.feitoHoje];
        const at = cilPlanejar(base('2026-12-07'), { cil: { feitos: [{ id: 'LIM-08|2026-11-23|T3', item: 'LIM-08', dia: '2026-11-23', turno: 'T3' }] } }); R.atr = [at.atrasadas, at.esc[0].i.id, at.esc[0].atrasada, at.esc[0].forca];
        // forçada passa por cima da capacidade, mas não de pessoas e tempo
        const sex = cilPlanejar(base('2026-12-11', { tempo: 30 }), D0); R.forca = [sex.esc.some(c => c.forca), sex.esc.filter(c => c.forca).every(c => c.i.min <= 30 && c.i.pessoas <= 3), sex.fora.filter(c => c.forca).every(c => c.porque !== 'capacidade'), sex.forcadas === sex.esc.filter(c => c.forca).length];
        const fs = sex.esc.map(c => !!c.forca); R.ordem = fs.every((x, k) => !k || !(x && !fs[k - 1]));
        const dom = cilPlanejar(base('2026-12-06'), D0); R.dom = ids(dom).filter(id => quota.some(q => q.id === id));
        const vh = cilVencemHoje('2026-12-07', D0), big = cilPlanejar(base('2026-12-07', { tempo: 600, pessoas: 10 }), D0);
        R.vh = [vh.map(i => i.id).sort().join() === [...big.ess, ...big.esc.map(c => c.i), ...big.fora.map(c => c.i)].map(i => i.id).sort().join(), vh.some(i => i.essencial), vh.length > 0];
        return R;
      } finally { window.cilDiaUtil = origUtil; }
    });
    assert.ok(p4.nQuota >= 25 && p4.segQuota >= 1 && p4.segQuota < p4.nQuota, 'segunda: só uma parte das atividades por cota (' + p4.segQuota + ' de ' + p4.nQuota + ')');
    assert.deepEqual(p4.segFixos, [true, true, true, true], 'dia fixo continua como antes'); assert.equal(p4.atr0, 0, 'catálogo sem histórico: nenhuma atrasada'); assert.deepEqual(p4.hojeN, [p4.segQuota, p4.segQuota]);
    assert.ok(p4.nSemana >= 20); assert.deepEqual(p4.semana, [], 'ao fim da semana cada semanal por cota foi feita exatamente "vezes" e só apareceu no dia em que foi feita');
    assert.deepEqual(p4.fh, [true, true], 'feita hoje continua na folha, marcada'); assert.deepEqual(p4.atr, [1, 'LIM-08', true, true], 'atrasada entra primeiro');
    assert.deepEqual(p4.forca, [true, true, true, true], 'obrigatória passa por cima da capacidade, mas não de pessoas e tempo'); assert.ok(p4.ordem, 'obrigatórias e atrasadas antes das demais'); assert.deepEqual(p4.dom, [], 'domingo sem turno: nenhuma por cota');
    assert.deepEqual(p4.vh, [true, true, true], 'cilVencemHoje = essenciais + o que vence, sem corte por capacidade');
    await f.evaluate(() => { App.cil.sub = 'plano'; App.cil.plano = null; render(); }); await f.waitForSelector('#cilPlResumo');
    const ui4 = await f.evaluate(() => { const R = cilPlanejar(App.cil.plano), q = R.esc.concat(R.fora).find(c => c.q && c.venc); return { resumo: document.querySelector('#cilPlResumo').textContent, a4: JSON.stringify(cilPlanoFolhas(R, App.cil.plano)).includes(cilPlanoResumo(R)), motivo: q ? cilMotivo(q).join(' | ') : '' }; });
    assert.match(ui4.resumo, /^\d+ a vencer hoje · \d+ atrasadas? · \d+ ficam para depois$/); assert.ok(ui4.a4, 'folha A4 traz o mesmo resumo'); assert.match(ui4.motivo, /alvo de hoje|obrigatória hoje|feita hoje|atrasada/);
    console.log(`ok Plano do dia por cota: segunda ${p4.segQuota} de ${p4.nQuota} por cota; semana simulada fecha ${p4.nSemana} semanais; feita hoje fica; atrasada e obrigatória primeiro`);

    // 5) cadastro, CSV e lista por frequência
    await f.evaluate(() => { App.cil.sub = 'exec'; App.cil.catAberto = true; App.cil.form = null; render(); }); await f.waitForSelector('#cilNovoItem');
    const n0 = await f.evaluate(() => cilItens(null, true).length);
    await f.click('#cilNovoItem'); await f.waitForSelector('#cilNfPor');
    await f.fill('#cilNfO', 'Passar pano na bancada da Herma'); await f.fill('#cilNfMin', '10'); await f.fill('#cilNfVezes', '3'); await f.selectOption('#cilNfPor', 'dia');
    assert.equal(await f.locator('#cilNfFreqL').isHidden(), true, 'a cada (dias) só aparece com "a cada X dias"');
    await f.click('#cilItemSalvar'); assert.equal(await f.evaluate(() => cilItens(null, true).length), n0, '1× por dia é o máximo: não grava com 3');
    await f.selectOption('#cilNfPor', 'semana'); await f.fill('#cilNfVezes', '2'); await f.click('#cilItemSalvar'); await f.waitForSelector('#cilNovoItem');
    const nov = await f.evaluate(() => { const i = cilItens(null, true).find(x => x.o === 'Passar pano na bancada da Herma'); return i && { id: i.id, periodo: i.periodo, vezes: i.vezes, txt: cilFreqTxt(i), freqTxt: i.freqTxt || '', nivel: i.nivel, freq: i.freq }; });
    assert.deepEqual([nov.periodo, nov.vezes, nov.txt, nov.freqTxt, nov.nivel, nov.freq], ['semana', 2, '2× por semana', '', 2, 7], 'item novo 2× por semana: nível 2 por padrão, texto gerado');
    // editar item da semente: 1× por mês, só o override entra na base e o histórico guarda de → para
    await f.click('[data-cilited="LIM-08"]'); await f.waitForSelector('#cilNfPor'); await f.selectOption('#cilNfPor', 'mes'); await f.fill('#cilNfVezes', '1'); await f.click('#cilItemSalvar'); await f.waitForSelector('#cilNovoItem');
    const ed = await f.evaluate(() => { const C = Store.data.cil, h = C.historico[C.historico.length - 1]; return { it: C.itens.find(i => i.id === 'LIM-08'), mudou: h.mudou, alvo: h.alvo, atual: [cilItens().find(i => i.id === 'LIM-08').periodo, cilItens().find(i => i.id === 'LIM-08').vezes] }; });
    assert.deepEqual(ed.mudou.periodo, ['semana', 'mes']); assert.equal(ed.alvo, 'LIM-08'); assert.deepEqual(ed.atual, ['mes', 1]); assert.equal(ed.it.periodo, 'mes');
    // seletor 1 clique na lista
    await f.selectOption('[data-cilfreq="LIM-08"]', 'semana:2'); await f.waitForSelector('[data-cilfreq="LIM-08"]');
    const sel = await f.evaluate(() => { const i = cilItens().find(x => x.id === 'LIM-08'), h = Store.data.cil.historico; return { f: [i.periodo, i.vezes, i.freq], h: h[h.length - 1].mudou.periodo, ev: !!document.querySelector('[data-cilfreq="GEL-D2"]') }; });
    assert.deepEqual(sel.f, ['semana', 2, 7]); assert.deepEqual(sel.h, ['mes', 'semana']); assert.equal(sel.ev, false, 'item de dia fixo/evento não tem o seletor (a regra deles é outra)');
    const perm = await f.evaluate(() => { const o = window.vacPodeAqui; window.vacPodeAqui = fn => fn !== 'configurar'; try { render(); return [...document.querySelectorAll('[data-cilfreq]')].every(x => x.disabled) || document.querySelectorAll('[data-cilfreq]').length === 0; } finally { window.vacPodeAqui = o; render(); } });
    assert.ok(perm, 'sem permissão configurar o seletor não edita');
    // lista por frequência
    await f.selectOption('#cilCatGrupo', 'freq'); await f.waitForSelector('tr.cil-grp');
    const gr = await f.evaluate(() => ({ g: [...document.querySelectorAll('#cilCat tr.cil-grp th')].map(t => t.textContent.trim().replace(/ ·.*$/, '')), linhas: document.querySelectorAll('#cilCat tr[data-cilit]').length, total: cilItens(null, true).length }));
    assert.deepEqual(gr.g, ['Diárias', 'Semanais', 'Mensais', 'A cada X dias', 'Por evento / dia fixo']); assert.equal(gr.linhas, gr.total, 'os grupos somam o catálogo');
    await f.selectOption('#cilCatGrupo', 'cat');
    // CSV: colunas novas no fim; CSV antigo não mexe; Por inválido vira erro de linha
    const csv = await f.evaluate(() => {
      const R = cilCatalogoCsv(), tx = A => A.map(r => r.map(cilCsvCel).join(';')).join('\r\n'), cab = R[0], iv = cab.indexOf('Vezes'), ip = cab.indexOf('Por'), ii = cab.indexOf('Código'), k = R.findIndex(r => r[ii] === 'LIM-09');
      const alt = R.map(r => r.slice()); alt[k][iv] = 2; alt[k][ip] = 'mês';
      const velho = R.map(r => r.slice(0, -2)), ruim = R.map(r => r.slice()); ruim[k][ip] = 'ano';
      const r1 = cilCatalogoLer(tx(alt)), r2 = cilCatalogoLer(tx(velho)), r3 = cilCatalogoLer(tx(ruim)), f = (r, id) => r.itens ? r.itens.find(x => x.id === id) : (r.L || r.linhas || []).find(x => x.id === id);
      return { ult: cab.slice(-2), r1: Object.keys(r1), a: (r1.L || r1.linhas || r1.itens || []).filter(x => x.tipo === 'alterado').map(x => [x.id, x.x]), v: (r2.L || r2.linhas || r2.itens || []).filter(x => x.tipo !== 'igual').length, e: (r3.L || r3.linhas || r3.itens || []).filter(x => x.tipo === 'erro').map(x => [x.id, x.erros.join('|')]) };
    });
    assert.deepEqual(csv.ult, ['Vezes', 'Por']); assert.deepEqual(csv.a, [['LIM-09', { vezes: 2, periodo: 'mes', freq: 30 }]]); assert.equal(csv.v, 0, 'CSV antigo, sem as duas colunas, não altera nada'); assert.equal(csv.e.length, 1); assert.match(csv.e[0][1], /Por/);
    console.log('ok cadastro por cota: Quantas vezes + Por, seletor na lista, lista por frequência e CSV com Vezes/Por (CSV antigo intacto)');

    // 6) agenda da semana e do mês
    const a6 = await f.evaluate(() => {
      const orig = window.cilDiaUtil; window.cilDiaUtil = d => ![0, 6].includes(cilDow(d));
      try {
        const q = per => cilItens({ cil: { feitos: [] } }).filter(i => !i.essencial && !i.evento && i.diaSemana == null && i.periodo === per), esf = i => i.min * i.pessoas, R = {};
        const sem = cilAgenda('2026-12-09', 'semana', { cil: { feitos: [] } }), qs = q('semana');
        R.dias = sem.dias; R.nLinhas = [sem.linhas.length, qs.length]; R.ids = sem.linhas.every(l => qs.some(x => x.id === l.i.id));
        R.cels = sem.linhas.filter(l => Object.values(l.cel).filter(Boolean).length !== l.i.vezes).map(l => l.i.id);
        const tot = qs.reduce((a, i) => a + i.vezes * esf(i), 0), mx = Math.max(...qs.map(esf)); R.carga = [sem.dias.map(d => sem.carga[d] || 0), tot, mx];
        R.limite = sem.dias.every(d => (sem.carga[d] || 0) <= Math.ceil(tot / 3) + mx); R.cap = sem.cap;
        const atr = cilAgenda('2026-12-09', 'semana', { cil: { feitos: [{ id: 'LIM-08|2026-11-23|T3', item: 'LIM-08', dia: '2026-11-23', turno: 'T3' }, { id: 'LIM-09|2026-12-07|T3', item: 'LIM-09', dia: '2026-12-07', turno: 'T3' }] } });
        R.atr = atr.linhas.find(l => l.i.id === 'LIM-08').cel['2026-12-09']; R.feito = atr.linhas.find(l => l.i.id === 'LIM-09').cel['2026-12-07'];
        const mes = cilAgenda('2026-12-09', 'mes', { cil: { feitos: [] } }); R.mes = [mes.dias.length, mes.linhas.length, q('mes').length, mes.linhas.every(l => Object.values(l.cel).filter(Boolean).length === 1)];
        return R;
      } finally { window.cilDiaUtil = orig; }
    });
    assert.deepEqual(a6.dias, ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']); assert.equal(a6.nLinhas[0], a6.nLinhas[1]); assert.ok(a6.nLinhas[0] >= 20 && a6.ids, 'só semanais por cota');
    assert.deepEqual(a6.cels, [], 'cada linha tem exatamente "vezes" células marcadas'); assert.deepEqual(a6.carga[0].slice(0, 2), [0, 0], 'dias que já passaram não recebem alvo'); assert.ok(a6.limite, 'carga nivelada nos dias que restam'); assert.ok(a6.cap > 0);
    assert.equal(a6.atr, 'atrasada'); assert.equal(a6.feito, 'feito'); assert.deepEqual([a6.mes[0], a6.mes[1] === a6.mes[2], a6.mes[3]], [23, true, true]);
    await f.evaluate(() => { App.cil.sub = 'agenda'; render(); }); await f.waitForSelector('table.cil-ag');
    const t6 = await f.evaluate(() => { const ref = (App.cil.plano || cilPlanoPadrao()).data; return { th: document.querySelectorAll('table.cil-ag th[data-dia]').length, esp: cilDiasUteis(ref, 'semana').length, barras: document.querySelectorAll('table.cil-ag .cil-agc .cil-bar-p').length }; });
    assert.ok(t6.th >= 1); assert.equal(t6.th, t6.esp); assert.equal(t6.barras, t6.th, 'uma barra de carga por dia');
    await f.click('[data-cilagper="mes"]'); await f.waitForFunction(() => document.querySelectorAll('table.cil-ag th[data-dia]').length > 15);
    await f.click('[data-cilagper="semana"]'); await f.waitForFunction(() => document.querySelectorAll('table.cil-ag th[data-dia]').length < 8);
    await f.evaluate(() => { App.cil.sub = 'exec'; render(); });
    console.log('ok agenda: grade semana/mês, carga por dia nivelada, ✓ feito, ● alvo e ! atrasada');

    // 7) cumprimento, exports e pendências
    const c7 = await f.evaluate(() => {
      const orig = window.cilDiaUtil; window.cilDiaUtil = d => ![0, 6].includes(cilDow(d));
      try {
        const fe = (item, dia) => ({ id: item + '|' + dia + '|T3', item, dia, turno: 'T3' }), mes = cilItens().find(i => i.periodo === 'mes' && !i.essencial && !i.evento && i.diaSemana == null).id;
        const D = { cil: { feitos: [fe('LIM-08', '2026-11-10'), fe('LIM-08', '2026-12-03'), fe('LIM-09', '2026-11-10'), fe(mes, '2026-10-15')], execucoes: [], historico: [] } }, R = {};
        const C = cilCumprimento('2026-12-07', D); R.n = C.periodos.map(p => p.periodo).join();
        const s1 = C.periodos[0]; R.s1 = [s1.de, s1.ate, s1.previstas, s1.cumpridas, s1.naoCumpridas.map(x => x.id), s1.naoCumpridas.map(x => [x.vezes, x.feitas])];
        const s2 = C.periodos[1]; R.s2 = [s2.previstas, s2.cumpridas, s2.naoCumpridas.map(x => x.id).sort()];
        const nov = C.periodos.find(p => p.periodo === 'mes' && p.de === '2026-11-01'), out = C.periodos.find(p => p.periodo === 'mes' && p.de === '2026-10-01');
        R.nov = [nov.previstas, nov.cumpridas, nov.naoCumpridas.map(x => x.id)]; R.out = [out.previstas, out.cumpridas, out.naoCumpridas.length];
        R.semHist = cilCumprimento('2026-12-07', { cil: { feitos: [], execucoes: [], historico: [] } }).periodos.every(p => p.previstas === 0 && p.naoCumpridas.length === 0);
        const D2 = { cil: { feitos: [fe('LIM-08', '2026-11-23')], execucoes: [], historico: [] } }, x = cilExports(D2, '2026-12-07');
        R.atr = x.atrasadas.map(a => [a.id, a.periodo, a.desde]); const P = cilPendencias(x).filter(p => p.tipo === 'cilAtrasada'); R.pend = [P.length, P.every(p => p.sev === 2), P.map(p => p.id)];
        R.semAtr = cilExports({ cil: { feitos: [], execucoes: [], historico: [] } }, '2026-12-07').atrasadas.length; R.cump = !!x.cumprimento && x.cumprimento.periodos.length === 7;
        return R;
      } finally { window.cilDiaUtil = orig; }
    });
    assert.equal(c7.n, 'semana,semana,semana,semana,mes,mes,mes', '4 semanas e 3 meses fechados, do mais novo ao mais antigo');
    assert.deepEqual(c7.s1, ['2026-11-30', '2026-12-06', 2, 1, ['LIM-09'], [[1, 0]]]); assert.deepEqual(c7.s2, [2, 0, ['LIM-08', 'LIM-09']]);
    assert.deepEqual(c7.nov.slice(0, 2), [1, 0]); assert.equal(c7.nov[2].length, 1); assert.deepEqual(c7.out, [1, 1, 0]); assert.ok(c7.semHist, 'item sem nenhum histórico não conta como não cumprido');
    assert.deepEqual(c7.atr, [['LIM-08', 'semana', '2026-11-30']]); assert.deepEqual(c7.pend, [1, true, ['LIM-08']]); assert.equal(c7.semAtr, 0); assert.ok(c7.cump);
    await f.evaluate(() => { App.cil.sub = 'agenda'; render(); }); await f.waitForSelector('#cilCumpr');
    assert.equal(await f.locator('#cilCumpr tbody tr').count(), 7, 'tabela de cumprimento: 4 semanas + 3 meses');
    await f.evaluate(() => { App.cil.sub = 'exec'; render(); });
    console.log('ok cumprimento: 4 semanas e 3 meses fechados, não cumpridas no prazo, atrasadas nos exports e pendência sev 2 (cilAtrasada)');

    // 8) estabilidade no dia: marcar "Feito" não pode mudar o que vence hoje (a folha impressa de manhã continua valendo)
    const e8 = await f.evaluate(() => {
      const D = { cil: { feitos: [] } }, ref = '2026-12-09', P = { data: ref, turno: '', tempo: 100000, pessoas: 10, troca: false };
      const ids = () => cilPlanejar(P, D).esc.filter(c => c.q && c.q.venc).map(c => c.i.id).sort();
      const a = ids(), alvo = cilPlanejar(P, D).esc.filter(c => c.q && c.q.venc && !c.feitoHoje).map(c => c.i.id), muda = [];
      for (const id of alvo) { D.cil.feitos.push({ id: id + '|' + ref + '|T3', item: id, dia: ref, turno: 'T3' }); const n = ids(); muda.push([n.filter(x => !a.includes(x)).length, a.filter(x => !n.includes(x)).length]); }
      const ap = cilPlanejar(P, D), atrDepois = ap.esc.filter(c => c.atrasada).length;
      return { n: a.length, muda: JSON.stringify(muda), semFeitoNaFolha: alvo.length, atrDepois };
    });
    assert.ok(e8.n > 0 && e8.semFeitoNaFolha === e8.n, 'há itens de cota a vencer hoje: ' + JSON.stringify(e8));
    assert.equal(e8.muda, JSON.stringify(Array.from({ length: e8.n }, () => [0, 0])), 'marcar Feito não faz entrar nem sair item da lista do dia: ' + e8.muda);
    assert.equal(e8.atrDepois, 0, 'item feito hoje deixa de contar como atrasada');
    console.log('ok estabilidade no dia: marcar Feito não muda o que vence hoje');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
