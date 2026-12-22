// Plataforma 3.2.11 (Linha 360° 3.3.0) · CIL-01: semente v1.3, tempo pela equipe e Plano do dia da Limpeza e organização em 3 níveis.
// Demonstração, dados fictícios (nada é gravado em pasta). O que este teste prova:
//  1. a semente v1.3 de docs/checklist-3-niveis/itens.json (91 atividades, categoria QUA) com os campos de planejamento;
//     soma das durações 375 / 595 / 1130 min (42 / 65 / 91 atividades) e tempo pela equipe = esforço ÷ equipe, nunca menor que a
//     atividade mais longa: com 3 pessoas N1 2h05, N2 3h18, N3 7h28 (N1 e N3 dentro da janela; N2 com folga); com 2 pessoas o N3 passa da janela;
//  2. tabela de tempo por equipamento (todo dia, semanal por semana, troca de catálogo) somando o catálogo ativo;
//  3. Plano do dia com a regra do protótipo (modelo.html): essenciais sempre; vencimento por frequência, dia fixo (segunda-feira)
//     e evento "troca"; pontuação 0,40·atraso + 0,30·criticidade + 0,30·efetividade (CIL_PESOS); não cabe por pessoas e por tempo;
//  4. histórico por atividade: "Feito" do plano (operação {k:'cil',t:'feito'} idempotente; desmarcar não apaga) e OK numa execução;
//     data = início do turno (3º turno que passa da meia-noite fica no dia em que começou);
//  5. vínculo com o equipamento do cadastro só por leitura (apelido normalizado; ambíguo fica no texto; seletor grava na base da
//     Linha 360°, não no cadastro);
//  6. folha A4 do plano (cabeçalho e "Página x de N" em todas, sem corte), CSV e JSON; tela sem erro de JavaScript.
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
    // a partida do módulo ainda pode redesenhar e voltar a aba: repete ir('cil') até ela ficar (intermitente no CI)
    await f.waitForFunction(() => { if (document.querySelector('#cilNova')) return true; ir('cil'); return false; }, null, { polling: 500, timeout: 60000 });

    // 1) semente v1.4 e tempo pela equipe
    assert.equal(fonte.versao, '1.4'); assert.equal(fonte.itens.length, 91);
    const t = await f.evaluate(() => ({ v: CIL_SEMENTE.versao, n: cilItens().length, qua: cilItens().filter(i => i.cat === 'QUA').map(i => i.id), cats: CIL_SEMENTE.categorias.map(c => c.id),
      som: [1, 2, 3].map(n => cilPrevisto(n)), cnt: [1, 2, 3].map(n => cilDoNivel(cilItens(), n).length), esf: [1, 2, 3].map(n => cilEsforco(cilDoNivel(cilItens(), n))),
      t3: [1, 2, 3].map(n => Math.round(cilTempoNivel(n, 3))), t2: [1, 2, 3].map(n => Math.round(cilTempoNivel(n, 2))), hm: [1, 2, 3].map(n => cilHm(cilTempoNivel(n, 3))),
      jan3: [1, 2, 3].map(n => cilJanela(n, cilTempoNivel(n, 3))[1]), jan2: cilJanela(3, cilTempoNivel(3, 2))[1], eqRef: CIL_SEMENTE.equipeReferencia,
      maxDur: cilTempoEq([{ min: 30, pessoas: 1 }, { min: 5, pessoas: 1 }], 4), campos: (({ equip, freq, diaSemana, evento, criticidade, efetividade, pessoas, req, parada, est }) => ({ equip, freq, diaSemana, evento, criticidade, efetividade, pessoas, bl: req.bloqueio.length, parada, est: est.length > 0 }))(cilItens().find(i => i.id === 'SIL-02')),
      base: 'cil' in Store.data }));
    assert.equal(t.v, '1.4'); assert.equal(t.n, 91); assert.deepEqual(t.qua, ['QUA-01', 'QUA-02', 'QUA-03', 'QUA-04']);
    assert.deepEqual(t.cats, ['SEG', 'LIM', 'INS', 'LUB', 'CL', 'QUA', 'GMP', 'REG']);
    assert.deepEqual(t.som, [375, 595, 1130], 'soma das durações'); assert.deepEqual(t.cnt, [42, 65, 91]); assert.deepEqual(t.esf, [375, 595, 1345], 'esforço (min × pessoas)');
    assert.deepEqual(t.t3, [125, 198, 448]); assert.deepEqual(t.hm, ['2h05', '3h18', '7h28'], 'com 3 pessoas'); assert.deepEqual(t.t2, [188, 298, 673]);
    assert.deepEqual(t.jan3, ['dentro da janela', 'cabe com folga', 'dentro da janela'], 'N2 (3h18) abaixo de 210 min: cabe com folga'); assert.equal(t.jan2, 'acima da janela', 'com 2 pessoas o N3 não cabe');
    assert.equal(t.eqRef, 3); assert.equal(t.maxDur, 30, 'nunca menor que a atividade mais longa');
    assert.deepEqual(t.campos, { equip: 'SILICA COATER', freq: 7, diaSemana: 1, evento: 'troca', criticidade: 3, efetividade: 3, pessoas: 2, bl: 3, parada: true, est: true });
    assert.equal(t.base, false, 'abrir a aba não cria o bloco "cil"');
    // o mesmo cálculo a partir do itens.json (fonte), sem a plataforma
    const tempo = (n, p) => { const L = fonte.itens.filter(i => i.nivel <= n); return Math.max(Math.max(...L.map(i => i.min)), L.reduce((s, i) => s + i.min * i.pessoas, 0) / p); };
    assert.deepEqual([1, 2, 3].map(n => Math.round(tempo(n, 3))), t.t3);
    console.log('ok semente v1.3: 91 atividades (QUA-01..04); soma 375/595/1130 min; com 3 pessoas N1 2h05, N2 3h18, N3 7h28; com 2 pessoas o N3 (11h13) passa da janela');

    // tela "Tempos e equipe": seletor de equipe e tabelas
    await f.click('[data-cilsub="tempos"]'); await f.waitForSelector('#cilTEq');
    assert.deepEqual(await f.$$eval('[data-cilnt] .v', L => L.map(x => x.textContent)), ['2h05', '3h18', '7h28']);
    await f.selectOption('#cilEquipe', '2'); await f.waitForSelector('[data-cilnt="3"].crit');
    assert.deepEqual(await f.$$eval('[data-cilnt] .v', L => L.map(x => x.textContent)), ['3h08', '4h58', '11h13']);
    assert.equal(await f.locator('#cilTEq [data-fora]').count(), 6, 'acima da janela: os três níveis com 1 e com 2 pessoas; nenhum com 3 ou 4');
    await f.selectOption('#cilEquipe', '3');

    // 2) tabela por equipamento
    const eq = await f.evaluate(() => { const rows = [...document.querySelectorAll('#cilTEquip tbody tr')].map(tr => [...tr.cells].map(c => c.textContent.trim())); return { n: rows.length, tot: rows[rows.length - 1], sil: rows.find(r => r[0].startsWith('SILICA COATER')) }; });
    const fA = fonte.itens, dia = fA.filter(i => !i.evento && i.freq <= 1).reduce((s, i) => s + i.min, 0), troca = fA.filter(i => i.evento).reduce((s, i) => s + i.min, 0);
    const hm = m => { m = Math.round(m); const h = Math.floor(m / 60); return h ? `${h}h${String(m % 60).padStart(2, '0')}` : `${m} min`; };
    assert.equal(eq.n, new Set(fA.map(i => i.equip)).size + 1, 'uma linha por equipamento + total');
    assert.equal(eq.tot[1], hm(dia)); assert.equal(eq.tot[3], hm(troca)); assert.equal(eq.tot[5], '91');
    assert.equal(eq.sil[3], hm(fA.filter(i => i.equip === 'SILICA COATER' && i.evento).reduce((s, i) => s + i.min, 0)));
    console.log(`ok tempo por equipamento: ${eq.n - 1} equipamentos, todo dia ${eq.tot[1]}, troca de catálogo ${eq.tot[3]}`);

    // 3) Plano do dia: data = início do turno (02:30 de segunda → 3º turno de domingo, 06/12)
    await f.click('[data-cilsub="plano"]'); await f.waitForSelector('#cilPlForm');
    assert.deepEqual(await f.evaluate(() => [App.cil.plano.data, App.cil.plano.turno, App.cil.plano.pessoas, App.cil.plano.tempo]), ['2026-12-06', 'T3', 3, 180], 'plano abre no dia de início do turno');
    const pl = await f.evaluate(() => {
      const ess = cilItens().filter(i => i.essencial).map(i => i.id), C = CIL_PESOS;
      const seg = cilPlanejar({ data: '2026-12-07', turno: 'T3', tempo: 600, pessoas: 3, troca: false });
      const dom = cilPlanejar({ data: '2026-12-06', turno: 'T3', tempo: 600, pessoas: 3, troca: false });
      const tro = cilPlanejar({ data: '2026-12-08', turno: 'T3', tempo: 600, pessoas: 3, troca: true });
      const ids = R => R.esc.map(c => c.i.id).concat(R.fora.map(c => c.i.id));
      const gel = seg.esc.concat(seg.fora).find(c => c.i.id === 'GEL-D2');
      return { pesos: C, ess, essSeg: seg.ess.map(i => i.id), usEss: seg.usEss, cap: seg.cap,
        segunda: ['GEL-D2', 'PKT-01', 'SIL-02', 'EDT-02'].map(id => ids(seg).includes(id)), segEv: ['GEL-D5', 'EDT-05'].map(id => ids(seg).includes(id)),
        domingo: ['LUR-03', 'GEL-D2'].map(id => ids(dom).includes(id)), troca: ['GEL-D5', 'EDT-05', 'SIL-02', 'MET-06'].map(id => ids(tro).includes(id)), trocaTag: tro.esc.concat(tro.fora).find(c => c.i.id === 'GEL-D5').tag,
        gelTag: gel.tag, gelScore: Math.round(gel.score * 1000) / 1000, ordem: seg.esc.every((c, k, A) => !k || (!!A[k - 1].forca !== !!c.forca ? !!A[k - 1].forca : A[k - 1].score >= c.score)),
        nunca: seg.esc.concat(seg.fora).filter(c => c.u == null && !c.i.evento && c.i.diaSemana == null && ['dia', 'dias'].includes(c.i.periodo)).every(c => c.atraso === 3 && c.venc) };
    });
    assert.deepEqual(pl.pesos, { atraso: 0.4, criticidade: 0.3, efetividade: 0.3 });
    assert.deepEqual(pl.essSeg, pl.ess); assert.equal(pl.ess.length, fonte.itens.filter(i => i.essencial).length); assert.ok(pl.ess.includes('QUA-01') && pl.ess.includes('SEG-02'), 'desafios e segurança são essenciais');
    assert.deepEqual(pl.segunda, [true, true, true, true], 'segunda-feira puxa as tarefas de dia fixo');
    assert.deepEqual(pl.segEv, [false, false], 'setup só na troca de catálogo (sem dia fixo)');
    assert.deepEqual(pl.domingo, [true, false], 'domingo: lubrificação do carrossel; a membrana fica para segunda');
    assert.deepEqual(pl.troca, [true, true, true, true], 'troca de catálogo puxa os setups e as trocas de componentes'); assert.equal(pl.trocaTag, 'troca de catálogo/setup hoje');
    assert.equal(pl.gelTag, 'programada para hoje (segunda-feira)');
    assert.equal(pl.gelScore, Math.round((0.4 * 3 / 3 + 0.3 * 3 / 3 + 0.3 * 3 / 3) * 1000) / 1000, 'nunca registrada, dia fixo hoje: atraso 3');
    assert.ok(pl.ordem && pl.nunca, 'ordem por pontuação (obrigatórias e atrasadas primeiro); diária e a cada X dias nunca registrada = atraso 3 e vencida (as por cota, CIL-03, se espalham pelos dias úteis)');
    console.log(`ok Plano do dia: ${pl.ess.length} essenciais sempre; segunda-feira (GEL-D2, PKT-01, SIL-02, EDT-02), domingo (LUR-03), troca de catálogo (setups); pesos 0,40/0,30/0,30`);

    // não cabe por pessoas e por tempo; essenciais acima da capacidade
    const nc = await f.evaluate(() => {
      const um = cilPlanejar({ data: '2026-12-07', turno: 'T3', tempo: 600, pessoas: 1 }), curto = cilPlanejar({ data: '2026-12-07', turno: 'T3', tempo: 20, pessoas: 3 }), zero = cilPlanejar({ data: '2026-12-07', turno: 'T3', tempo: 30, pessoas: 1 });
      const p = c => [c.i.id, c.porque];
      return { pes: um.fora.filter(c => c.i.pessoas > 1).map(p).slice(0, 3), pesEsc: um.esc.every(c => c.i.pessoas <= 1),
        tempo: curto.fora.filter(c => c.i.min > 20).map(c => c.porque).every(x => x === 'tempo'), tempoEsc: curto.esc.every(c => c.i.min <= 20), cap: curto.fora.some(c => c.porque === 'capacidade'),
        esfOk: curto.usado <= curto.cap || curto.esc.length === 0, essFalta: zero.essFalta, cabe: cilPlanejar({ data: '2026-12-07', turno: 'T3', tempo: 150, pessoas: 3 }).cabe };
    });
    assert.ok(nc.pes.length && nc.pes.every(x => x[1] === 'pessoas') && nc.pesEsc, 'com 1 pessoa, atividade de 2 pessoas fica para depois (pessoas)');
    assert.ok(nc.tempo && nc.tempoEsc && nc.cap && nc.esfOk, 'mais longa que o tempo → tempo; sem capacidade restante → capacidade');
    assert.equal(nc.essFalta, true, '30 min × 1 pessoa não cobre os essenciais');
    assert.deepEqual(nc.cabe, [[1, true], [2, false], [3, false]], '150 min × 3 = 450 pessoa·min: cabe o N1 (375)');
    await f.fill('#cilPlPes', '1'); await f.dispatchEvent('#cilPlPes', 'change'); await f.waitForSelector('#cilPlFora');
    assert.ok(await f.locator('#cilPlFora').textContent().then(x => x.includes('precisa de mais pessoas do que as disponíveis')));
    await f.fill('#cilPlPes', '3'); await f.dispatchEvent('#cilPlPes', 'change');
    await f.check('#cilPlTroca'); await f.waitForSelector('#cilPlEsc [data-cilpl="GEL-D5"], #cilPlFora [data-cilpl="GEL-D5"]');
    await f.uncheck('#cilPlTroca');
    console.log('ok não cabe por pessoas (1 pessoa) e por tempo (20 min); essenciais acima da capacidade avisados; caixa "hoje tem troca de catálogo" na tela');

    // 4) histórico: "Feito" (idempotente; desmarcar não apaga) e OK numa execução, pela data de início do turno
    const h = await f.evaluate(() => {
      const D = completar(vazio()), op = { k: 'cil', t: 'feito', it: { id: 'LIM-08|2026-12-01|T3', item: 'LIM-08', dia: '2026-12-01', turno: 'T3', feito: true } };
      applyOp(D, op); const a = JSON.stringify(D.cil); applyOp(D, op); applyOp(D, op); const igual = a === JSON.stringify(D.cil);
      const H1 = cilHistAtiv(D), u1 = cilUltima(H1, 'LIM-08', '2026-12-07');
      applyOp(D, { k: 'cil', t: 'feito', it: { ...op.it, feito: false } }); const u2 = cilUltima(cilHistAtiv(D), 'LIM-08', '2026-12-07'), n = D.cil.feitos.length;
      applyOp(D, { k: 'cil', t: 'exec', it: { id: 'CIL-H-1', nivel: 1, dia: '2026-12-06', status: 'aberta', itens: { 'LIM-01': { v: 'ok' }, 'LIM-02': { v: 'nok', obs: 'x' } } } });
      applyOp(D, { k: 'cil', t: 'exec', it: { id: 'CIL-H-2', nivel: 1, dia: '2026-12-05', status: 'cancelada', itens: { 'LIM-03': { v: 'ok' } } } });
      const H3 = cilHistAtiv(D);
      return { igual, u1, u2, n, ok: cilUltima(H3, 'LIM-01', '2026-12-07'), nok: cilUltima(H3, 'LIM-02', '2026-12-07'), canc: cilUltima(H3, 'LIM-03', '2026-12-07'), antes: cilUltima(H3, 'LIM-01', '2026-12-05'), val: validarBase(D) };
    });
    assert.deepEqual(h, { igual: true, u1: '2026-12-01', u2: null, n: 1, ok: '2026-12-06', nok: null, canc: null, antes: null, val: [] });
    // pela tela: marcar Feito no plano de 06/12 (3º turno); a LIM-08 (semanal) sai do vencido
    await f.fill('#cilPlTempo', '600'); await f.dispatchEvent('#cilPlTempo', 'change'); await f.waitForSelector('[data-cilfeito="LIM-08"]');
    await f.click('[data-cilfeito="LIM-08"]'); await page.waitForTimeout(150);
    const fe = await f.evaluate(() => ({ r: Store.data.cil.feitos.map(x => [x.id, x.item, x.dia, x.turno, x.feito, !!x.porId]), venc: cilPlanejar({ data: '2026-12-07', turno: 'T3', tempo: 600, pessoas: 3 }).esc.concat(cilPlanejar({ data: '2026-12-07', turno: 'T3', tempo: 600, pessoas: 3 }).fora).some(c => c.i.id === 'LIM-08'),
      tag: cilMotivo(cilPlanejar({ data: '2026-12-14', turno: 'T3', tempo: 600, pessoas: 3 }).esc.concat(cilPlanejar({ data: '2026-12-14', turno: 'T3', tempo: 600, pessoas: 3 }).fora).find(c => c.i.id === 'LIM-08'))[0] }));
    assert.deepEqual(fe.r, [['LIM-08|2026-12-06|T3', 'LIM-08', '2026-12-06', 'T3', true, true]], 'Feito gravado na data de início do turno, com quem pelo ID');
    assert.equal(fe.venc, false, 'feita ontem (semanal): não vence hoje'); assert.equal(fe.tag, 'atrasada (semana de 07/12)', 'CIL-03: semanal por cota; a semana de 07/12 fechou sem ela');
    assert.equal(await f.locator('[data-cilfeito="LIM-08"]:checked').count(), 1, 'CIL-03: feita hoje continua na lista, marcada');
    await f.click('#cilPlEmDia'); await f.waitForSelector('[data-cilfeito="LIM-08"]:checked');
    await f.click('[data-cilfeito="LIM-08"]'); await page.waitForTimeout(150);
    assert.deepEqual(await f.evaluate(() => Store.data.cil.feitos.map(x => [x.id, x.feito])), [['LIM-08|2026-12-06|T3', false]], 'desmarcar grava feito:false (nada se apaga)');
    // OK numa execução (3º turno, 02:30 de 07/12 → dia 06/12) aparece marcado no plano de 06/12
    await f.evaluate(() => { const e = cilNova(1); e.itens['LIM-06'] = { v: 'ok' }; App.cil.e = e; cilSalvar(); App.cil.e = null; App.cil.sub = 'plano'; render(); });
    await f.waitForSelector('[data-cilfeito="LIM-06"]');
    assert.deepEqual(await f.evaluate(() => { const e = Store.data.cil.execucoes[0], c = document.querySelector('[data-cilfeito="LIM-06"]'); return [e.dia, e.turno, c.checked, c.disabled]; }), ['2026-12-06', 'T3', true, true], 'OK na execução do 3º turno conta para o dia de início');
    console.log('ok histórico por atividade: Feito idempotente pelo id (item|dia|turno), desmarcar grava feito:false; OK na execução do 3º turno vale para 06/12');

    // 5) vínculo com o equipamento do cadastro (só leitura)
    const vc = await f.evaluate(() => {
      const nomes = eqs().map(e => e.nome), m = id => { const c = cilEquipCad(cilItens().find(i => i.id === id)); return c && [c.codigo, c.auto]; };
      const r = { metro: m('MET-01'), kal: m('KAL-01'), tul: m('TUL-01'), geral: m('SEG-01'), eva: m('QUA-03') };
      // apelido do cadastro (sem gravar nada): "Gel dispensor" com apelido "Gel machine" casa com GEL DOSADOR pelo glossário
      const orig = window.vacCad, cad = orig(), antes = JSON.stringify(cad);
      window.vacCad = () => ({ ...cad, equipamentos: cad.equipamentos.map(e => e.nome === 'Gel dispensor' ? { ...e, apelidos: ['Gel machine'] } : e).concat([{ codigo: 'EQ99', nome: 'Label printer', ativo: true }]) });
      try { r.gel = m('GEL-D1'); r.label = m('LBL-01'); } finally { window.vacCad = orig; }
      r.semGravar = JSON.stringify(orig()) === antes; r.nomes = nomes.length; return r;
    });
    assert.deepEqual([vc.metro, vc.kal, vc.geral, vc.eva], [['EQ04', true], ['EQ09', true], null, ['EQ05', true]], 'Metro, Kallfass e Evacuator pelo nome; GERAL não liga');
    assert.equal(vc.tul, null, 'TULLIP é ambíguo (Tullip A e Tullip B): fica o texto');
    assert.deepEqual([vc.gel, vc.label], [['EQ03', true], ['EQ99', true]], 'apelido "Gel machine" e Label printer'); assert.equal(vc.semGravar, true, 'nada muda no cadastro');
    // seletor: vínculo explícito gravado na base da Linha 360° (não no cadastro), com histórico
    await f.click('[data-cilsub="exec"]'); await f.waitForSelector('#cilCat'); await f.evaluate(() => { document.querySelector('#cilCat').open = true; App.cil.catAberto = true; });
    await f.click('[data-cilited="TUL-01"]'); await f.waitForSelector('#cilNfCad');
    assert.equal(await f.isDisabled('#cilNfO'), false, 'item da semente: texto liberado para edição (decisão do responsável, 18/12/2026; código e categoria seguem fixos)');
    await f.selectOption('#cilNfCad', 'EQ01'); await f.fill('#cilNfPes', '3'); await f.click('#cilItemSalvar'); await page.waitForTimeout(150);
    const sel = await f.evaluate(() => { const i = cilItens().find(x => x.id === 'TUL-01'), h = Store.data.cil.historico.slice(-1)[0], c = cilEquipCad(i); return { cod: i.equipCod, pes: i.pessoas, est: i.est.includes('pessoas'), c: [c.codigo, c.auto], h: Object.keys(h.mudou).sort(), cad: (vacCad().equipamentos.find(e => e.codigo === 'EQ01') || {}).nome, txt: document.querySelector('[data-cileqc="TUL-01"]').textContent }; });
    assert.deepEqual(sel, { cod: 'EQ01', pes: 3, est: false, c: ['EQ01', false], h: ['equipCod', 'pessoas'], cad: 'Tullip A', txt: 'TULLIP › Herma EQ01' });
    console.log('ok vínculo com o cadastro por leitura: Metro/Kallfass/Evacuator pelo nome, Gel machine e Label printer pelo apelido, TULLIP ambíguo fica no texto; seletor grava só na Linha 360°');

    // 6) folha A4, CSV e JSON do plano
    await f.click('[data-cilsub="plano"]'); await f.waitForSelector('#cilPlImp');
    const A4 = await f.evaluate(async () => {
      const R = cilPlanejar({ ...App.cil.plano, tempo: 600 }), box = document.createElement('div'); box.innerHTML = cilPlanoFolhas(R); document.body.appendChild(box);
      const P = [...box.querySelectorAll('.fm-pg')], r = P[0].getBoundingClientRect(), mm = [Math.round(r.width / 96 * 25.4), Math.round(r.height / 96 * 25.4)];
      const cab = P.every(p => /Plano do dia/.test(p.querySelector('.fm-tt h1').textContent)), rod = P.map(p => p.querySelector('.fm-rod span:last-child').textContent);
      const cortado = P.some(p => { const c = p.querySelector('.fm-corpo'); return c.scrollHeight > c.clientHeight + 2; }), li = box.querySelectorAll('.cil-fl li').length; box.remove();
      let n = -1; window.print = () => { n = document.querySelectorAll('#fmPrint .fm-pg').length; }; document.querySelector('#cilPlImp').click(); await new Promise(r => setTimeout(r, 400));
      return { n: P.length, mm, cab, rod, cortado, li, esperado: R.ess.length + R.esc.length + R.fora.length, imp: n };
    });
    assert.deepEqual(A4.mm, [210, 297]); assert.ok(A4.cab, 'cabeçalho em todas'); assert.deepEqual(A4.rod, A4.rod.map((_, i) => `Página ${i + 1} de ${A4.n}`));
    assert.equal(A4.cortado, false); assert.equal(A4.li, A4.esperado, 'todas as atividades do plano na folha'); assert.ok(A4.imp >= 1, 'Imprimir / PDF leva as folhas');
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#cilPlCsv')]);
    const csv = fs.readFileSync(await dl.path(), 'utf8').replace(/^\uFEFF/, '').split('\r\n');
    assert.match(csv[0], /^Data \(início do turno\);Turno;Grupo;Código;Atividade;Equipamento/); assert.ok(csv.some(l => /;Essencial;QUA-01;/.test(l)));
    const [dj] = await Promise.all([page.waitForEvent('download'), f.click('#cilPlJson')]);
    const js = JSON.parse(fs.readFileSync(await dj.path(), 'utf8'));
    assert.equal(js.schema, 'vac-linha360-cil-plano'); assert.deepEqual(js.pesos, { atraso: 0.4, criticidade: 0.3, efetividade: 0.3 }); assert.equal(js.entradas.data, '2026-12-06');
    assert.equal(csv.length - 1, js.essenciais.length + js.escolhidas.length + js.ficam.length, 'CSV e JSON com as mesmas atividades');
    console.log(`ok folha A4 do plano (${A4.n} página(s), sem corte), CSV e JSON (pesos e entradas)`);

    // permissões: sem "lançar", Feito não grava
    const pm = await f.evaluate(() => { const orig = window.vacPodeAqui; window.vacPodeAqui = fn => fn !== 'lancar'; try { const n = Store.data.cil.feitos.length; return { r: cilMarcarFeito('LIM-09', '2026-12-06', 'T3', true), n: Store.data.cil.feitos.length === n, mapa: VAC_PODE_MAPA.linha.lancar.includes('[data-cilfeito]') }; } finally { window.vacPodeAqui = orig; } });
    assert.deepEqual(pm, { r: false, n: true, mapa: true });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok permissão lançar no Feito; sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
