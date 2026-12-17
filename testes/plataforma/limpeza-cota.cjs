// Plataforma 3.2.105 (Linha 360° 3.6.0) · CIL-03: checklist do dia por cota de período.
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

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
