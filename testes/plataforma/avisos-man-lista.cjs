// Avisos do Linha · lista do que falta no turno e "Continua no próximo turno", na Manutenção (23/12/2026). Dados fictícios.
//  L1. card do turno no Início (hora, contagem) abre #falta; cada item leva ao atendimento ou à rotina; turnos anteriores em grupo próprio; Voltar;
//  L2. quando o card aparece: cedo não, depois do fim sim, sem turno sem hora, sem nada aberto não;
//  L3. Continua: motivo obrigatório, texto até 60 letras, sai da contagem, Desfazer; o "N para fechar" do menu não muda;
//  L4. pendente com motivo registrado não conta e aparece com o motivo; vazio ou só espaços conta;
//  L5. o atendimento e o pacote da plataforma ficam idênticos; o item da equipe muda só por _continua, com o mesmo editadoEm; L6. duas abas.
const assert = require('assert/strict'), { montar, novoReceptor, at, rot } = require('./avisos-base.cjs');
const ok = m => console.log('ok ' + m), limpo = t => t.replace(/\s+/g, ' ').trim();
const ATS = [at('an1', { ini: '2026-12-14T10:00', fim: '' }), at('pe1', { sit: 'pendente', ini: '2026-12-14T09:00', fim: '', eq: 'EQ2' }), at('fa1', { ini: '2026-12-14T07:00', fim: '2026-12-14T07:30', acao: '' }),
  at('ve1', { ini: '2026-12-11T10:00', fim: '', criadoEm: '2026-12-11T13:00:00.000Z' }), at('ou1', { tec: 'Bia', tecId: '9003', fim: '' }), at('ok1')];
const DOIS = [ATS[0], ATS[1]], base = { 'mm.atend': ATS, 'mm.rotinas': [rot('r1')] };
(async () => {
  const T = await montar();
  // o lembrete em faixa já visto: ele cobre o alto da tela e tem teste próprio (avisos-man-app)
  const abre0 = T.abrir, VISTOS = Object.fromEntries(['14', '15'].flatMap(d => ['antes', 'depois'].map(h => [`9002|2026-12-${d}|T1|${h}`, '2026-12-14T17:00:00.000Z']))); T.abrir = o => abre0({ ...o, ls: { 'linha.av.vistos': VISTOS, ...o.ls } });
  try {
    // L1
    let p = await T.abrir({ ls: base }); await T.man(p); const card = p.locator('#avCard'); await card.waitFor();
    let t = limpo(await card.innerText()); assert.match(t, /Turno termina às 14:30/); assert.match(t, /2 para fechar · 1 com dado faltando · rotina aberta/);
    await T.foto(p, 'card'); await card.click(); await p.locator('#avLista').waitFor(); assert.equal(await p.evaluate(() => location.hash), '#falta');
    const grupo = g => p.locator(`[data-avg="${g}"]`), ids = g => grupo(g).locator('[data-avi]').evaluateAll(L => L.map(x => x.dataset.avi));
    assert.deepEqual(await ids('fechar'), ['pe1', 'an1']); assert.deepEqual(await ids('falta'), ['fa1']); assert.deepEqual(await ids('rotina'), ['r1']); assert.deepEqual(await ids('antes'), ['ve1']);
    assert.match(await grupo('antes').innerText(), /De turnos anteriores/i); assert.match(await grupo('falta').innerText(), /Falta: ação feita/); assert.doesNotMatch(await p.locator('#avLista').innerText(), /Bia|undefined|null|NaN/);
    assert.equal(await p.locator('[data-avi="an1"] [data-avab]').innerText(), 'Completar'); assert.equal(await p.locator('[data-avi="pe1"] [data-avab]').innerText(), 'Retomar');
    for (const [w, h] of [[360, 640], [390, 844]]) { await p.setViewportSize({ width: w, height: h }); assert.deepEqual(await T.medir(p, '#avLista'), { lat: 0, baixos: [], corta: [] }); }
    await T.foto(p, 'lista');
    for (const id of ['an1', 'pe1', 'fa1', 've1']) { await p.click(`[data-avi="${id}"] [data-avab]`); assert.equal(await p.evaluate(() => location.hash), '#at/' + id); await p.evaluate(() => VAC_LINHA.voltar()); await p.locator('#avLista').waitFor(); }
    await p.click('[data-avi="r1"] [data-avab]'); await p.locator('#rFechar').waitFor(); assert.equal(await p.evaluate(() => location.hash), '#rot'); await p.evaluate(() => VAC_LINHA.voltar()); await p.locator('#avLista').waitFor();
    await p.evaluate(() => VAC_LINHA.voltar()); await card.waitFor(); ok('L1 card do turno, lista por grupo, Completar, Retomar, rotina e Voltar');
    const r = await p.evaluate(() => { const x = VAC_MAN_AVISO.resumo(); VAC_MAN_AVISO.abrir(); return x; }); await p.locator('#avLista').waitFor();
    assert.deepEqual(r.dados, { fechar: 2, falta: 1, rotina: 1 }); assert.equal(r.janela.fim, '2026-12-14T14:30'); await p.context().close();

    // L2
    for (const [hora, ls, espera] of [['2026-12-14T13:50', base, null], ['2026-12-14T15:35', base, /Turno terminou às 14:30/], ['2026-12-14T14:05', { 'mm.atend': [at('ok1')], 'mm.rotinas': [rot('r1', { fechada: true })] }, null],
      ['2026-12-14T14:05', { 'mm.atend': [at('s1', { tecId: '9005', tec: 'Rui', fim: '' })], 'mm.tec': '"Rui"', 'mm.tecId': '"9005"' }, /1 para fechar/], ['2026-12-14T14:05', { ...base, 'linha.avisos': { ev: { man: { on: false } } } }, null],
      ['2026-12-14T14:05', { ...base, 'linha.avisos': { ev: { man: { on: true, antes: false } } } }, null], ['2026-12-14T14:35', { ...base, 'linha.avisos': { ev: { man: { on: true, antes: false } } } }, /Turno terminou às 14:30/]]) {
      p = await T.abrir({ hora, ls }); await T.man(p); const n = await p.locator('#avCard').count(), txt = n ? limpo(await p.locator('#avCard').innerText()) : ''; await (espera ? assert.match(txt, espera) : assert.equal(n, 0, hora + ' ' + txt));
      if (ls['mm.tecId']) { assert.doesNotMatch(txt, /\d\d:\d\d/, 'sem turno não cita horário'); await p.click('#avCard'); await p.locator('[data-avg="fechar"] [data-avi="s1"]').waitFor(); assert.match(await p.locator('#avLista').innerText(), /sem turno no cadastro/i); }
      await p.context().close(); }
    p = await T.abrir({ ls: { ...base, 'mm.atend': [...DOIS, at('si1', { tecId: '', tec: 'Alguém', fim: '' })] } }); await T.man(p); assert.match(limpo(await p.locator('#avCard').innerText()), /2 para fechar/); await p.click('#avCard');
    await p.locator('[data-avg="semId"] [data-avi="si1"]').waitFor(); await p.context().close(); ok('L2 card só na hora certa, sem hora para quem não tem turno; item sem ID aparece na lista e não conta');

    // L3
    p = await T.abrir({ ls: { 'mm.atend': DOIS } }); assert.match(await p.locator('[data-m="man"] span').innerText(), /^2 para fechar/); await T.man(p); await p.click('#avCard');
    const antes = await p.evaluate(() => [localStorage.getItem('mm.atend'), JSON.stringify(MM.pacote(AT.find(a => a.id === 'an1'), CFG, AT))]);
    await p.click('[data-avi="an1"] [data-avc]'); await p.locator('#avFolha').waitFor(); await p.click('#avSim'); assert.match(await p.locator('#avErro').innerText(), /Escolha o motivo/);
    await T.foto(p, 'continua'); await p.click('[data-avm="outro"]'); await p.fill('#avTxt', '   '); await p.click('#avSim'); assert.match(await p.locator('#avErro').innerText(), /Escreva o motivo/); assert.equal(await p.evaluate(() => localStorage.getItem('mm.continua')), null);
    await p.fill('#avTxt', ''); await p.locator('#avTxt').pressSequentially('x'.repeat(61)); assert.equal((await p.inputValue('#avTxt')).length, 60);
    await p.fill('#avTxt', '<b>Falta</b> o selo'); await p.click('#avSim'); await p.waitForFunction(() => !document.querySelector('#avFolha'));
    assert.deepEqual(await ids2(p, 'fechar'), ['pe1']); assert.deepEqual(await ids2(p, 'continua'), ['an1']); assert.match(limpo(await p.locator('[data-avg="continua"]').innerText()), /Continua no próximo turno.*Outro · <b>Falta<\/b> o selo.*Desfazer/i);
    await T.foto(p, 'lista-continua');
    const c = await p.evaluate(() => JSON.parse(localStorage.getItem('mm.continua')).an1); assert.deepEqual({ ...c, em: 0 }, { dia: '2026-12-14', turno: 'T1', motivo: 'outro', txt: '<b>Falta</b> o selo', porId: '9002', em: 0 }); assert.ok(Date.parse(c.em));
    const depois = await p.evaluate(() => [localStorage.getItem('mm.atend'), JSON.stringify(MM.pacote(AT.find(a => a.id === 'an1'), CFG, AT))]); assert.equal(depois[0], antes[0]); assert.equal(depois[1], antes[1]);
    await p.evaluate(() => VAC_LINHA.voltar()); assert.match(limpo(await p.locator('#avCard').innerText()), /1 para fechar/);
    await p.evaluate(() => VAC_LINHA.trocar()); await p.locator('.mods2').waitFor(); assert.match(await p.locator('[data-m="man"] span').innerText(), /^2 para fechar/, 'o menu não muda');
    await T.man(p); await p.click('#avCard'); await p.click('[data-avi="an1"] [data-avd]'); await p.locator('[data-avg="fechar"] [data-avi="an1"]').waitFor(); assert.deepEqual(await ids2(p, 'fechar'), ['pe1', 'an1']); assert.equal(await p.locator('[data-avg="continua"]').count(), 0); await p.context().close();
    p = await T.abrir({ hora: '2026-12-15T14:05', ls: { 'mm.atend': [ATS[0]], 'mm.continua': { an1: { dia: '2026-12-14', turno: 'T1', motivo: 'peca', txt: '', porId: '9002', em: '2026-12-14T17:05:00.000Z' }, velho: { dia: '2026-12-01', turno: 'T1', motivo: 'peca', txt: '', porId: '9002', em: '2026-12-01T17:05:00.000Z' } } } });
    await T.man(p); await p.evaluate(() => VAC_MAN_AVISO.abrir()); await p.locator('#avLista').waitFor(); assert.deepEqual(await ids2(p, 'antes'), ['an1'], 'a marca de ontem não vale hoje');
    await p.click('[data-avi="an1"] [data-avc]'); await p.click('[data-avm="turno"]'); await p.click('#avSim'); assert.deepEqual(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mm.continua')))), ['an1'], 'some depois de 7 dias'); await p.context().close();
    // só restam itens que continuam: linha discreta no Início, sem cor de alerta, que leva à lista e ao Desfazer
    p = await T.abrir({ ls: { 'mm.atend': DOIS } }); await T.man(p); assert.equal(await p.locator('#avCont').count(), 0); await p.click('#avCard');
    for (const id of ['an1', 'pe1']) { await p.click(`[data-avi="${id}"] [data-avc]`); await p.click('[data-avm="peca"]'); await p.click('#avSim'); await p.locator(`[data-avg="continua"] [data-avi="${id}"]`).waitFor(); if (id === 'an1') { await p.evaluate(() => VAC_LINHA.voltar()); await p.locator('#avCard').waitFor(); assert.equal(await p.locator('#avCont').count(), 0, 'com card, sem a linha'); await p.click('#avCard'); } }
    await p.evaluate(() => VAC_LINHA.voltar()); await p.locator('#avCont').waitFor(); assert.equal(await p.locator('#avCard').count(), 0); assert.equal(limpo(await p.locator('#avCont').innerText()), '2 continuam no próximo turno · ver'); assert.deepEqual(await T.medir(p, '#avBox'), { lat: 0, baixos: [], corta: [] });
    const cores = await p.evaluate(() => { const v = n => { const i = document.createElement('i'); i.style.color = `var(${n})`; document.body.appendChild(i); const c = getComputedStyle(i).color; i.remove(); return c; }, c = getComputedStyle(document.querySelector('#avCont')); return { usa: [c.color, c.borderTopColor], alerta: [v('--warn'), v('--crit')] }; }); assert.ok(!cores.usa.some(c => cores.alerta.includes(c)), JSON.stringify(cores));
    await T.foto(p, 'continua-inicio'); await p.click('#avCont'); await p.click('[data-avi="an1"] [data-avd]'); await p.click('[data-avi="pe1"] [data-avd]'); await p.waitForFunction(() => !document.querySelector('[data-avg="continua"]')); await p.evaluate(() => VAC_LINHA.voltar()); await p.locator('#avCard').waitFor(); assert.equal(await p.locator('#avCont').count(), 0); await p.context().close();
    p = await T.abrir({ ls: { 'mm.atend': [at('m1', { sit: 'pendente', fim: '', motivoPend: 'terceiro' })] } }); await T.man(p); assert.equal(limpo(await p.locator('#avCont').innerText()), '1 continua no próximo turno · ver', 'pendente com motivo vale como continua'); await p.context().close();
    ok('L3 Continua: motivo, texto até 60, sai da contagem, Desfazer, só naquele turno; atendimento, pacote e menu iguais');

    // L4
    const PM = [at('m1', { sit: 'pendente', fim: '', motivoPend: 'terceiro' }), at('m2', { sit: 'pendente', fim: '', motivoPend: '  ' }), at('m3', { sit: 'pendente', fim: '', motivoPend: '' }), at('m4', { fim: '', motivoPend: 'peca' })];
    p = await T.abrir({ ls: { 'mm.atend': PM } }); assert.match(await p.locator('[data-m="man"] span').innerText(), /^4 para fechar/); await T.man(p); assert.match(limpo(await p.locator('#avCard').innerText()), /3 para fechar$|3 para fechar /); await p.click('#avCard'); await p.locator('#avLista').waitFor();
    assert.deepEqual(await ids2(p, 'motivo'), ['m1']); assert.match(await p.locator('[data-avg="motivo"]').innerText(), /Aguardando terceiro/); assert.equal(await p.locator('[data-avi="m1"] [data-avc]').count(), 0); assert.equal(await p.locator('[data-avi="m1"] [data-avab]').innerText(), 'Retomar');
    assert.deepEqual((await ids2(p, 'fechar')).sort(), ['m2', 'm3', 'm4']); assert.equal(await p.evaluate(() => localStorage.getItem('mm.atend')), JSON.stringify(PM)); await T.foto(p, 'lista-motivo'); await p.context().close();
    p = await T.abrir({ ls: { 'mm.atend': [PM[0]] } }); await T.man(p); assert.equal(await p.locator('#avCard').count(), 0, 'só com motivo registrado, não avisa'); await p.context().close(); ok('L4 pendente com motivo registrado não conta; sem motivo, só espaços ou em andamento conta');

    // L5
    const R = novoReceptor(), corpos = []; p = await T.abrir({ R, corpos, ls: { 'mm.atend': DOIS, 'mm.rotinas': [rot('r1')] } }); const mm = () => corpos.filter(c => c.item && c.item.k === 'mm' && c.item.id === 'an1');
    const espera = async f => { for (let i = 0; i < 40 && !f(); i++) { await p.clock.runFor(1000); await p.waitForTimeout(50); } assert.ok(f(), 'pedido não chegou'); };
    await espera(() => mm().length === 1 && corpos.some(c => c.item && c.item.k === 'rt')); await T.man(p); await p.click('#avCard'); await p.click('[data-avi="an1"] [data-avc]'); await p.click('[data-avm="peca"]'); await p.click('#avSim'); await espera(() => mm().length === 2);
    const [a, b] = mm().map(c => JSON.parse(c.conteudo)), { _continua, ...resto } = b.mm[0]; assert.deepEqual(resto, a.mm[0]); assert.equal(a.mm[0]._continua, undefined); assert.equal(b.item.editadoEm, a.item.editadoEm);
    assert.equal(_continua.motivo, 'peca'); assert.equal(_continua.dia, '2026-12-14'); assert.equal(_continua.turno, 'T1'); assert.ok(_continua.em); assert.equal(mm()[1].resp.ok, true); assert.equal(mm()[1].resp.antigo, undefined);
    assert.equal(R.json('Gestao/equipe/2026-12-14.json').mm.find(x => x.id === 'an1')._continua.motivo, 'peca'); assert.equal(R.json('Gestao/equipe/2026-12-14.json').rt[0]._criadaEm, '2026-12-14T09:00');
    await p.click('[data-avi="an1"] [data-avd]'); await espera(() => mm().length === 3); assert.deepEqual(JSON.parse(mm()[2].conteudo).mm[0], { ...a.mm[0], _continua: null }, 'o dono desmarcou: diz ao Drive uma vez'); assert.equal(R.json('Gestao/equipe/2026-12-14.json').mm.find(x => x.id === 'an1')._continua || null, null);
    await p.clock.runFor(20000); await p.waitForTimeout(200); assert.equal(mm().length, 3, 'não repete'); assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('mm.continua.tiradas'))), {});
    /* marca que venceu, marca de outra pessoa e colega que nunca marcou não apagam nada */
    await p.evaluate(() => { localStorage.setItem('mm.continua', JSON.stringify({ an1: { dia: '2026-12-01', turno: 'T1', motivo: 'peca', porId: '9002', em: '2026-12-01T10:00:00Z' }, pe1: { dia: '2026-12-14', turno: 'T1', motivo: 'peca', porId: '9003', em: '2026-12-14T10:00:00Z' } })); VAC_AVISO.marcar('pe1', null); VAC_AVISO.marcar('an1', null); });
    await p.clock.runFor(20000); await p.waitForTimeout(200); assert.ok(corpos.filter(c => c.item && c.conteudo).slice(3).every(c => !/"_continua":null/.test(c.conteudo) || c === mm()[2])); assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('mm.continua.tiradas'))), {});
    await p.context().close(); ok('L5 item da equipe muda só por _continua, com o mesmo editadoEm; Desfazer do dono manda _continua nulo uma vez; ninguém mais apaga a marca');

    // L6
    p = await T.abrir({ ls: { 'mm.atend': DOIS } }); const q = await p.context().newPage(); await q.goto(p.url()); await q.locator('.mods2').waitFor();
    for (const x of [p, q]) { await T.man(x); await x.click('#avCard'); await x.locator('#avLista').waitFor(); }
    await p.click('[data-avi="an1"] [data-avc]'); await p.click('[data-avm="peca"]'); await q.click('[data-avi="pe1"] [data-avc]'); await q.click('[data-avm="turno"]'); await p.click('#avSim'); await q.click('#avSim');
    assert.deepEqual(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mm.continua'))).sort()), ['an1', 'pe1']); await p.waitForFunction(() => document.querySelectorAll('[data-avg="continua"] [data-avi]').length === 2); await p.context().close(); ok('L6 duas abas: uma marca não apaga a outra');
    assert.deepEqual(T.erros, []); assert.deepEqual(T.externos, []); ok('sem erro de JavaScript e sem pedido à internet');
  } finally { await T.fim(); }
})().catch(e => { console.error(e); process.exit(1); });
function ids2(p, g) { return p.locator(`[data-avg="${g}"] [data-avi]`).evaluateAll(L => L.map(x => x.dataset.avi)); }
