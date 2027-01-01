// PAROU-AGORA, entrega 12, no celular: o líder confirma as paradas dos operadores (Operação › Paradas a confirmar). Recebe de todos pelo receptor v9, responde em um toque, desfaz, junta, acerta hora e máquina;
// sem sinal guarda e envia depois; o que falta aparece ao fechar o turno; o operador vê a resposta; tudo vai à plataforma no pacote de sempre. Dados fictícios.
const { comPainel, ok, T0, MIN, GENTE, PAINEL } = require('./par-base.cjs'), assert = require('assert/strict'), fs = require('fs'), path = require('path');
const DIR = process.env.CAPTURAS || '', tela = { width: 360, height: 640 }, iso = m => new Date(T0 + m * MIN).toISOString();
const gente = { ...GENTE, perfis: GENTE.perfis.map(p => p.c === 'LID' ? { ...p, celular: { ...p.celular, conf: true, enviar: true } } : p) }, LS = { 'linha.gente': gente, 'linha.painel': { ...PAINEL, micro: 5 }, 'linha.meta': { linha: 'Linha Fictícia', geradoEm: GENTE.geradoEm, cadRev: 7, adms: [] } };
const slot = (de, ate) => ({ de, ate, min: 60, real: 45, par: [], sug: false });
const TURNO = { id: 'tlid', data: '2026-12-23', turno: '2', cat: '0001', lote: 'L1', op: '', operador: 'Lia Fictícia', operadorId: 'L1', obs: '', scrapModo: 'total', scrapTotal: 0, scrapMaq: {}, gel: { itens: {}, aplicadoKg: null }, slots: [14, 15, 16, 17, 18, 19, 20, 21].map(h => slot(h + ':00', h + 1 + ':00')), fechado: false };
TURNO.slots[0].par = [{ id: 'dig1', min: 10, mot: 'Setup', motc: 'Setup', maq: 'Formadora', maqc: 'FOR', obs: '' }];
comPainel(async ({ drive, celular, ate }) => {
  const foto = async (m, n) => { if (DIR) { fs.mkdirSync(DIR, { recursive: true }); await m.screenshot({ path: path.join(DIR, n + '.png') }); } };
  const D = drive(), reg = (id, porId, maq, botao, a, b, x = {}) => ({ v: 1, tipo: 'parada', id: 'par-20261223-' + id, dia: '2026-12-23', turno: '2', porId, aparelho: 'cel-' + porId.toLowerCase(), criadoEm: iso(a), editadoEm: iso(b ?? a), maq, botao, cod: '101', inicioEm: iso(a), ...(b != null ? { fimEm: iso(b) } : {}), ...x });
  const manda = (L, agora = 60, erro = 0) => { D.R.sim.agora = T0 + agora * MIN; const j = D.R.post({ token: 'grava-ficticio', acao: 'regEnviar', aparelho: L[0].aparelho, porId: L[0].porId, enviadoEm: new Date(D.R.sim.agora + erro * MIN).toISOString(), reg: { registros: L } }); assert.ok(j.ok && j.resultados.every(r => r.ok), JSON.stringify(j)); };
  const dec = id => (D.R.json('Registros/2026-12-23.json').itens || {})['dec-20261223-' + id];
  // operador de verdade marca e volta; os outros chegam direto no receptor
  const op = await celular(D, { tela }); await op.bt('parada').tap(); await op.passa(20 * MIN); await op.volta().tap(); await op.passa(10000); await ate(() => D.regs().length === 1 && D.regs()[0].fimEm, 'parada do operador no Drive'); const idOp = D.regs()[0].id.slice(13);
  manda([reg('formaaa', 'P2', 'FOR', 'manutencao', 5, 25, { motivo: 'Falha elétrica' }), reg('esteira', 'P2', 'MET-01', 'insumo', 62, 74), reg('microaa', 'P2', 'ENV', 'outro', 30, 32), reg('microbb', 'P2', 'ENV', 'outro', 40, 43), reg('abertaa', 'P2', 'ROT', 'parada', 80)], 85);

  const m = await celular(D, { eu: 'L1', maq: null, tela, t: T0 + 90 * MIN, ls: { ...LS, 'mt.turnos': [TURNO] } });
  { // recebe de todos, agrupado por hora, microparada recolhida
    await m.evaluate(() => LINHA_TICK = 0).catch(() => {}); await m.locator('[data-m="op"]').tap(); await m.locator('.cfi').waitFor(); await m.passa(2000); await ate(async () => /6 paradas do painel sem resposta/.test(await m.locator('.cfi').innerText()), 'início mostra quantas faltam'); await foto(m, '1-inicio');
    await m.locator('.cfi').tap(); await m.locator('#cf').waitFor(); await m.passa(500); assert.deepEqual(await m.locator('.cfgr h3').allInnerTexts(), ['14h às 15h', '15h às 16h']); assert.equal(await m.locator('.cfgr > .cf').count(), 4); assert.match(await m.locator('.cfx summary').first().innerText(), /2 microparadas/); assert.equal(await m.locator('[data-cf$="microaa"]').isVisible(), false);
    assert.match(await m.locator('[data-cf$="formaaa"]').innerText(), /Formadora[\s\S]*14:10 às 14:30[\s\S]*Falha elétrica[\s\S]*Beto Fictício/); assert.match(await m.locator('[data-cf$="abertaa"]').innerText(), /ainda parada/);
    for (const b of await m.locator('#cf button:visible').all()) { const r = await b.boundingBox(); assert.ok(r.height >= 44 && r.width >= 44, 'toque de 44 px: ' + await b.innerText()); } assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral em 360'); await foto(m, '2-a-confirmar');
    ok('o líder recebe as paradas de todos, por hora, com as microparadas recolhidas');
  }
  { // um toque, desfazer, e a decisão no Drive
    const c = id => m.locator(`[data-cf$="${id}"]`); await c(idOp).locator('[data-cfl]').tap(); await foto(m, '3-desfazer'); await m.passa(2000); assert.equal(dec(idOp), undefined, 'espera o Desfazer'); await m.locator('#cfZ').tap(); await m.passa(12000); assert.equal(dec(idOp), undefined, 'desfeito na hora: nem foi ao Drive'); assert.equal(await m.locator('.cfgr > .cf').count(), 4);
    await c(idOp).locator('[data-cfl]').tap(); await m.passa(12000); await ate(() => dec(idOp), 'decisão no Drive'); const d = dec(idOp); assert.deepEqual([d.escolha, d.causaMaq, d.porId, d.parada, d.turno, d.apagado || false], ['linha', 'MET', 'L1', 'par-20261223-' + idOp, '2', false]);
    await m.locator('.cfgr .cfx summary').tap(); await m.locator('[data-cft]').tap(); await m.passa(12000); await ate(() => dec('microaa') && dec('microbb'), 'micro em um toque'); assert.equal(dec('microbb').escolha, 'maquina');
    await c('formaaa').locator('[data-cfj]').tap(); await m.locator('.sheet').waitFor(); const A = await m.locator('[data-j]').allInnerTexts(); assert.match(A[0], /Metro/); assert.ok(A.some(t => /14:00 · 10 min[\s\S]*Setup/.test(t)), 'a digitada no turno também: ' + A.join(' | ')); await foto(m, '4-juntar');
    await m.locator('[data-j]').first().tap(); await m.passa(12000); await ate(() => dec('formaaa'), 'juntar'); assert.deepEqual([dec('formaaa').escolha, dec('formaaa').juntarA], ['juntar', 'par-20261223-' + idOp]);
    ok('um toque responde, Desfazer volta, Juntar aponta a parada que fica e as microparadas saem num toque');
  }
  { // outra máquina e outra hora
    const c = m.locator('[data-cf$="esteira"]'); await c.locator('[data-cfo]').tap(); await m.locator('#cfMq').selectOption('TAM'); await m.locator('#cfF').fill('15:15'); await foto(m, '5-outra-maquina'); await m.locator('#cfS1').tap(); await m.passa(12000); await ate(() => dec('esteira'), 'com máquina e hora'); const d = dec('esteira');
    assert.deepEqual([d.escolha, d.causaMaq, new Date(d.fimEm).getUTCMinutes()], ['linha', 'TAM', 15]); ok('o líder troca a máquina que causou e acerta a hora');
  }
  { // o que falta no turno, sem impedir
    await m.evaluate(() => { location.hash = 'turno'; }); await m.locator('#fechar').waitFor(); await m.passa(300); const txt = await m.evaluate(() => faltasT(atual()).map(x => x[1]).join()); assert.match(txt, /1 parada a confirmar/); await m.locator('#fechar').tap(); await m.locator('#pend').waitFor(); assert.match(await m.locator('#pend').innerText(), /1 parada do painel sem resposta: 15:25 Rotuladora/); assert.equal(await m.locator('#fok').isDisabled(), false, 'não impede fechar'); await foto(m, '6-fechar-turno');
    await m.locator('#fok').tap(); await m.passa(500); await m.evaluate(() => { location.hash = 'conf'; }); await m.locator('#cf').waitFor(); assert.match(await m.locator('.cfgr').first().innerText(), /Chegaram depois/); await foto(m, '7-chegou-depois'); ok('sem resposta aparece ao fechar o turno e não impede; depois vira Chegaram depois');
  }
  { // sem sinal guarda; muda depois; outro líder mais novo vence
    D.modo = 'cai'; await m.locator('[data-cf$="abertaa"] [data-cfq]').tap(); await m.passa(12000); await m.locator('.cfx summary').last().tap(); assert.match(await m.locator('[data-cf$="abertaa"]').innerText(), /guardada, envia sozinha/); assert.equal(dec('abertaa'), undefined);
    D.modo = 'perde'; await m.passa(40000); await ate(() => dec('abertaa'), 'chegou, resposta perdida'); D.modo = ''; await m.passa(90000); await ate(() => m.evaluate(() => !Object.keys(JSON.parse(localStorage.getItem('linha.lid')).dec).length), 'confirmada sem repetir');
    await m.locator('[data-cf$="abertaa"] [data-cfm]').tap(); await m.locator('[data-a="x"]').tap(); await m.passa(12000); await ate(() => dec('abertaa').apagado, 'voltou para sem resposta'); await foto(m, '8-respondidas');
    ok('sem sinal guarda e envia uma vez só; a resposta pode mudar ou voltar atrás');
  }
  { // relógio do operador adiantado avisa e acerta; outro líder que respondeu depois vence
    manda([reg('relogio', 'P2', 'FOR', 'parada', 95, 110)], 98, 12); await m.locator('#cfA').tap(); await ate(() => m.locator('[data-cf$="relogio"]').isVisible(), 'chegou na hora de Atualizar'); const c = m.locator('[data-cf$="relogio"]'); assert.match(await c.innerText(), /O relógio do celular de Beto Fictício estava 12 min adiantado/); await foto(m, '8b-relogio'); await m.passa(20 * MIN);
    await c.locator('[data-cfr]').tap(); assert.equal(await m.locator('#cfI').inputValue(), '15:28'); await m.locator('#cfS2').tap(); await m.passa(12000); await ate(() => dec('relogio'), 'com a hora certa'); assert.deepEqual([dec('relogio').escolha, new Date(dec('relogio').inicioEm).getUTCMinutes(), new Date(dec('relogio').fimEm).getUTCMinutes()], ['maquina', 28, 43]);
    const d = dec('relogio'), { recebidoEm, r, ...x } = d, t = new Date(Date.parse(d.editadoEm) + 3 * MIN).toISOString(); D.modo = 'cai'; await c.locator('[data-cfm]').tap(); await m.locator('[data-a="l"]').tap(); manda([{ ...x, porId: 'P1', aparelho: 'cel-p1', escolha: 'linha', causaMaq: 'TAM', editadoEm: t }], 125); D.modo = ''; await m.passa(60000); await m.passa(60000);
    await ate(async () => /Tampadora/.test(await c.innerText()), 'vale a resposta mais nova'); assert.equal(dec('relogio').causaMaq, 'TAM'); assert.match(await m.locator('#cfOutro').innerText(), /Ana Fictícia respondeu depois de você/); ok('relógio errado avisa e acerta a hora; a resposta mais nova de outro líder vale e o primeiro é avisado');
  }
  { // o operador vê a resposta; sem permissão não entra
    await op.passa(11 * MIN); await ate(() => op.evaluate(() => /parou a linha/.test(VAC_PARADAS.situacao(VAC_PARADAS.L()[0]).txt)), 'o celular do operador leu a resposta'); await op.locator('[data-lista]').tap(); assert.match(await op.locator('.it').first().innerText(), /O líder confirmou: parou a linha/); await foto(op, '9-operador');
    assert.equal(await op.evaluate(() => VAC_LIDER.pode()), false); assert.equal(await op.evaluate(() => VAC_LIDER.decidir(['x'], { escolha: 'linha' }).ok), false); ok('o operador vê na lista dele o que o líder respondeu e não responde por ele');
  }
  { // pacote para a plataforma
    const P = await m.evaluate(() => VAC_LIDER.paraEnviar(false)); assert.equal(P.length, 7); const a = P.find(p => p.id.endsWith(idOp)), j = P.find(p => p.id.endsWith('formaaa')); assert.deepEqual([a.a, a.d, a.t, a.maq, a.cod, a.porId, a.dec.esc, a.dec.causaMaq, a.dec.porId], ['parada-operador', '2026-12-23', '2', 'MET', '101', 'P1', 'linha', 'MET', 'L1']); assert.equal(j.dec.juntarA, a.id); assert.equal(P.find(p => p.id.endsWith('abertaa')).dec, undefined, 'sem resposta também vai, para não sumir'); assert.ok(P.every(p => Number.isFinite(Date.parse(p.editadoEm))));
    await m.evaluate(() => VAC_LINHA.trocar()); await m.locator('#dados').waitFor(); await m.locator('#dados').tap(); await m.locator('#envp').tap(); await m.locator('[data-env="pa:todas"]').waitFor(); assert.match(await m.locator('#vl').innerText(), /6 paradas respondidas pelo líder/); await m.passa(1500); await m.locator('#envQR').tap(); await m.locator('#envOk').waitFor(); await foto(m, '10-enviar'); await m.locator('#envOk').click(); await m.locator('#envfim').waitFor(); assert.equal(await m.evaluate(() => VAC_LIDER.paraEnviar(false).length), 0, 'enviadas uma vez');
    if (process.env.PACOTE) fs.writeFileSync(process.env.PACOTE, JSON.stringify(P)); ok('as paradas vão à plataforma no envio de sempre, com as sem resposta marcadas, e só uma vez');
  }
}).catch(e => { console.error(e); process.exit(1); });
