// Painel de paradas do operador no Linha (PAROU-AGORA, entrega 11): um toque liga, outro volta; app fechado, virada do dia, sem sinal, toque errado, relógio mexido, esquecida e perfil.
const { comPainel, ok, T0, MIN, GENTE } = require('./par-base.cjs'), assert = require('assert/strict');
const dur = x => (Date.parse(x.r.fimEm) - Date.parse(x.r.inicioEm)) / MIN;
comPainel(async ({ drive, celular, ate }) => {
  { // abre direto, um toque liga, um toque volta, chega ao Drive uma vez só
    const D = drive(), m = await celular(D);
    assert.equal(await m.tela(), 'produzindo'); assert.match(await m.locator('.mq').innerText(), /Metro/); assert.equal(await m.locator('main').count(), 1, 'a tela do menu não fica por baixo');
    for (const b of await m.locator('#p button:visible').all()) { const r = await b.boundingBox(); assert.ok(r.height >= 44 && r.width >= 44, 'toque de 44 px: ' + await b.innerText()); }
    await m.bt('parada').tap(); assert.equal(await m.tela(), 'parado'); assert.equal((await m.regs()).length, 1, 'guardada no mesmo toque');
    await m.passa(3000); assert.equal(D.pedidos.length, 0, 'espera o Desfazer'); await m.passa(8000); await ate(() => D.regs().length === 1, 'parada aberta no Drive');
    assert.equal(await m.desf().count(), 0); await m.passa(12 * MIN); assert.match(await m.locator('[data-crono]').innerText(), /^12:1\d$/);
    await m.volta().tap(); assert.equal(await m.tela(), 'produzindo'); await m.passa(10000); await ate(() => D.regs()[0].fimEm, 'volta no Drive');
    const [r] = D.regs(), [x] = await m.regs(); assert.deepEqual([D.regs().length, r.botao, r.cod, r.maq, r.porId, r.dia, r.turno, r.motivo || ''], [1, 'parada', '101', 'MET', 'P1', '2026-12-23', '2', '']); assert.ok(dur(x) > 12 && dur(x) < 12.5); assert.equal(x.est, 'ok');
    assert.match(await m.locator('[data-lista]').innerText(), /Aguardando o líder/);
    // motivo depois, com um toque na lista de tipos do cadastro
    await m.locator('.ult').tap(); await m.locator('[data-mot="Tubo preso"]').tap(); await m.passa(2000); await ate(() => D.regs()[0].motivo === 'Tubo preso', 'motivo no Drive'); assert.equal(D.regs()[0].cod, '101', 'o tipo continua o do botão');
    await m.context().close(); ok('um toque liga, um toque volta, motivo depois e um registro só no Drive');
  }
  { // toque errado, troca direta e toque duplo
    const D = drive(), m = await celular(D);
    await m.bt('parada').tap(); await m.passa(2000); await m.desf().tap(); assert.equal(await m.tela(), 'produzindo'); await m.passa(12000); assert.deepEqual([D.pedidos.length, (await m.regs()).length], [0, 0], 'desfeito na hora: nem foi ao Drive');
    await m.bt('parada').tap(); await m.volta().tap({ timeout: 2000 }); assert.equal(await m.tela(), 'parado', 'toque repetido da luva não fecha a parada'); await m.passa(5 * MIN);
    await m.bt('manutencao').tap(); let L = await m.regs(); assert.equal(L.length, 2); assert.equal(L[0].r.fimEm, L[1].r.inicioEm); await m.passa(1000);
    await m.desf().tap(); L = await m.regs(); assert.deepEqual([L.length, L[0].r.fimEm, L[0].r.botao], [1, undefined, 'parada']); assert.match(await m.locator('[data-crono]').innerText(), /^05:0/, 'volta com o início de antes');
    await m.context().close(); ok('Desfazer apaga o toque errado; trocar fecha uma e abre a outra');
  }
  { // sem sinal, app fechado, virada do dia, resposta perdida
    const D = drive(), m = await celular(D, { t: Date.parse('2026-12-24T02:50:00Z') }); D.modo = 'cai'; await m.context().setOffline(true);
    await m.bt('insumo').tap(); await m.passa(9000); assert.match(await m.locator('[data-lista]').innerText(), /Sem sinal. 1 guardada/);
    await m.context().setOffline(false); await m.goto('about:blank'); await m.clock.fastForward(40 * MIN); await m.abre(); await m.locator('[data-crono]').waitFor();
    assert.match(await m.locator('[data-crono]').innerText(), /^4\d:/, 'com o app fechado o tempo continua'); assert.match(await m.locator('.rel p').innerText(), /ontem 23:50/);
    await m.volta().tap(); D.modo = 'perde'; await m.passa(40000); await ate(() => D.regs().length === 1, 'chegou ao Drive, resposta perdida'); assert.notEqual((await m.regs())[0].est, 'ok');
    await m.locator('[data-lista]').tap(); await m.locator('.it').first().tap(); await m.locator('[data-mot="Setup"]').tap(); await m.locator('[data-salva]').tap();
    D.modo = ''; await m.passa(6 * MIN); await ate(async () => (await m.regs())[0].est === 'ok', 'confirmada'); const [r] = D.regs(); assert.deepEqual([D.regs().length, r.dia, r.turno, r.motivo], [1, '2026-12-23', '3', 'Setup']); assert.equal(D.regs('2026-12-24').length, 0);
    await m.context().close(); ok('sem sinal guarda; app fechado e meia-noite não param o tempo; reenvio pelo mesmo ID não repete');
  }
  { // acertar a hora e apagar
    const D = drive(), m = await celular(D); await m.bt('outro').tap(); await m.passa(20 * MIN); await m.volta().tap(); await m.passa(10000); await ate(async () => (await m.regs())[0].est === 'ok', 'enviada');
    await m.locator('[data-lista]').tap(); await m.locator('.it').tap(); const fim = m.locator('[data-i="fim"]'); assert.equal(await fim.inputValue(), '14:25');
    await m.locator('[data-h="fim"][data-n="-5"]').tap(); assert.equal(await fim.inputValue(), '14:20'); await fim.fill('1410'); assert.equal(await fim.inputValue(), '14:10'); assert.match(await m.locator('#dur').innerText(), /[45] min/);
    await fim.fill('1504'); await m.locator('[data-salva]').tap(); assert.match(await m.locator('.err').innerText(), /ainda não chegou/); await fim.fill('1410'); await m.locator('[data-salva]').tap(); await m.passa(2000);
    await ate(() => D.regs()[0].corrigida, 'correção no Drive'); assert.equal(new Date(D.regs()[0].fimEm).getUTCMinutes(), 10);
    await m.locator('.it').tap(); await m.locator('[data-apaga]').tap(); assert.equal(D.regs()[0].apagado || false, false); await m.locator('[data-apaga]').tap(); await m.passa(2000); await ate(() => D.regs()[0].apagado, 'apagada no Drive'); assert.equal(await m.locator('.it').count(), 0);
    await m.context().close(); ok('hora acertada pela lista, futuro recusado, apagar em dois toques');
  }
  { // relógio do celular volta no meio; celular adiantado avisa
    const D = drive(), m = await celular(D); await m.bt('parada').tap(); await m.passa(10 * MIN); await m.clock.setSystemTime(new Date(T0 - 60 * MIN)); await m.passa(1500);
    assert.match(await m.locator('#relo').innerText(), /relógio/); assert.equal(await m.locator('[data-crono]').innerText(), 'Confira a hora'); await m.volta().tap(); const [x] = await m.regs(); assert.equal(dur(x), 0, 'nunca negativa'); assert.match(await m.locator('.ult').innerText(), /Confira a hora/);
    D.adianta = -9 * MIN; await m.passa(12000); await ate(() => m.locator('#relo').count(), 'aviso de relógio adiantado'); assert.match(await m.locator('#relo').innerText(), /9 min adiantado|8 min adiantado/);
    await m.context().close(); ok('relógio mexido não gera duração negativa e avisa');
  }
  { // esquecida aberta: no painel, no menu e em outro módulo
    const D = drive(), m = await celular(D); await m.bt('parada').tap(); await m.passa(10000); await m.clock.fastForward(7.5 * 60 * MIN); await m.passa(1500); assert.equal(await m.locator('#esq').count(), 0, '21:35 ainda não'); await m.clock.fastForward(20 * MIN); await m.passa(1500);
    assert.match(await m.locator('#esq').innerText(), /acaba às 22:00/); await m.locator('#vacHome').tap(); await m.locator('#dados').waitFor(); await m.passa(1500); assert.match(await m.locator('#avFaixa').innerText(), /Metro parada desde 14:05/); assert.match(await m.locator('[data-m="par"]').innerText(), /PARADA há 7 h/);
    await m.locator('[data-m="op"]').tap(); await m.locator('#app').waitFor(); await m.passa(1500); await m.locator('#avVer').tap(); await m.locator('#esq').waitFor(); await m.clock.fastForward(30 * MIN); await m.passa(1500);
    await m.locator('[data-acerta]').tap(); await m.getByText('Voltou no fim do turno (22:00)').tap(); await m.locator('[data-salva]').tap(); assert.equal(await m.tela(), 'produzindo'); assert.equal((await m.regs())[0].r.fimEm, '2026-12-24T01:00:00.000Z');
    await m.context().close(); ok('esquecida avisa antes do fim do turno, no painel, no menu e na Operação');
  }
  { // trocar de máquina com parada aberta e primeira vez
    const D = drive(), m = await celular(D, { maq: null }); assert.equal(await m.tela(), 'maquina'); assert.equal(await m.locator('.mb').count(), 6, 'só as principais'); await m.locator('[data-todas]').tap(); assert.equal(await m.locator('.mb').count(), 9);
    await m.locator('#bm').fill('envas'); await m.locator('[data-m="ENV"]').tap(); assert.equal(await m.tela(), 'produzindo'); await m.bt('parada').tap(); await m.passa(1000); await m.locator('.mq').tap(); await m.locator('[data-m="TAM"]').tap(); await m.locator('[data-q="errei"]').tap();
    assert.equal(await m.tela(), 'parado'); assert.deepEqual((await m.regs()).map(x => x.r.maq), ['TAM']); await m.passa(5 * MIN); await m.locator('.mq').tap(); await m.locator('[data-m="FOR"]').tap(); await m.locator('[data-q="fecha"]').tap(); assert.equal(await m.tela(), 'produzindo'); assert.match(await m.locator('.mq').innerText(), /Formadora/); assert.ok((await m.regs())[0].r.fimEm);
    await ate(() => m.evaluate(() => !location.hash), 'voltou da escolha da máquina');   // recarregar no meio do Voltar do navegador cancela a recarga
    await m.reload(); await m.locator('.mq').waitFor(); assert.match(await m.locator('.mq').innerText(), /Formadora/, 'lembrada'); await m.context().close(); ok('máquina lembrada, trocável e sem deixar parada na máquina errada');
  }
  { // perfil: cadastro antigo e líder não mudam; Home mostra o menu só uma vez
    const velho = JSON.parse(JSON.stringify(GENTE)); for (const p of velho.perfis) delete p.celular.par;
    for (const op of [{ eu: 'L1' }, { ls: { 'linha.gente': velho } }, { eu: '' , ls: { 'linha.eu.depois': '1' } }]) { const m = await celular(null, op); assert.equal(await m.tela(), 'menu'); assert.equal(await m.locator('[data-m="par"]').count(), 0); await m.context().close(); }
    const m = await celular(null); await m.locator('#vacHome').tap(); await m.locator('#dados').waitFor(); assert.equal(await m.tela(), 'menu'); await m.waitForLoadState('load'); await m.reload(); await m.locator('.mq').waitFor(); assert.equal(await m.tela(), 'produzindo');
    await m.bt('parada').tap(); await m.passa(10000); assert.match(await m.locator('[data-lista]').innerText(), /só neste celular/, 'sem Drive funciona e diz'); await m.context().close(); ok('só o perfil ligado vê o painel; Home abre o menu uma vez; sem Drive funciona');
  }
  { // receptor antigo, recusa do Drive e memória cheia
    const D = drive(); D.modo = 'v8'; const m = await celular(D); await m.bt('parada').tap(); await m.passa(12000); await ate(async () => /ainda não recebe paradas/.test(await m.locator('[data-lista]').innerText()), 'diz que o Drive não recebe'); assert.equal(D.pedidos.length, 0); D.modo = ''; await m.passa(6 * MIN); await ate(() => D.regs().length === 1, 'vai depois de atualizar o receptor');
    await m.evaluate(() => { const s = Storage.prototype.setItem; window.__s = s; Storage.prototype.setItem = function (k, v) { if (k === 'linha.par') throw new DOMException('cheio', 'QuotaExceededError'); return s.call(this, k, v); }; });
    await m.volta().tap(); assert.equal(await m.tela(), 'parado', 'não finge que gravou'); assert.match(await m.locator('.fx.c').innerText(), /Não ficou guardado/); await m.context().close(); ok('receptor antigo segura a fila; sem espaço, a tela diz que não gravou');
  }
  { // o Drive ficou com outra versão, e data do celular muito errada
    const D = drive(), m = await celular(D); await m.bt('parada').tap(); await m.passa(10 * MIN); await m.volta().tap(); await m.passa(12000); await ate(async () => (await m.regs())[0].est === 'ok', 'enviada');
    D.troca = { antigo: true, vale: { porId: 'P1', editadoEm: '2026-12-23T17:30:00.000Z', recebidoEm: '2026-12-23T17:30:00.000Z' } }; await m.locator('.ult').tap(); await m.locator('[data-mot="Setup"]').tap(); await m.passa(3000); await ate(async () => (await m.regs())[0].vale, 'outra versão'); D.troca = null;
    assert.match(await m.locator('[data-lista]').innerText(), /para conferir/); await m.locator('[data-lista]').tap(); assert.match(await m.locator('.it').innerText(), /vale outra versão, das 14:30[\s\S]*salve de novo/); assert.equal((await m.regs())[0].r.motivo, 'Setup', 'o registro do operador continua');
    await m.locator('.it').tap(); await m.locator('[data-salva]').tap(); await m.passa(3000); await ate(() => D.regs()[0].motivo === 'Setup', 'a do operador volta a valer'); await m.context().close();
    const V = drive(), n = await celular(V, { t: T0 - 90 * 864e5 }); V.relogio = null; V.R.sim.agora = T0 + 15 * MIN; await n.bt('parada').tap(); await n.passa(10 * MIN); await n.volta().tap(); await n.passa(12000); await ate(async () => (await n.regs())[0].aviso, 'fora da janela');
    await n.passa(1500); assert.match(await n.locator('#relo').innerText(), /atrasado/); await n.clock.setSystemTime(new Date(T0 + 15 * MIN)); await n.passa(1500); assert.equal(await n.locator('#relo').count(), 0, 'acertou o relógio, o aviso sai'); await n.locator('[data-lista]').tap(); assert.match(await n.locator('.it').innerText(), /data do celular está errada/);
    await n.locator('.it').tap(); await n.locator('[data-salva]').tap(); await n.passa(3000); await ate(() => V.regs().length === 1, 'no dia certo'); assert.equal(V.regs('2026-09-24')[0].apagado, true); assert.equal(await n.locator('.it').count(), 1); await n.context().close(); ok('outra versão no Drive e data errada: a tela diz, nada se perde e salvar de novo resolve');
  }
  for (const tela of [{ width: 360, height: 640 }, { width: 320, height: 568 }]) { // sem rolar e sem cortar texto em celular pequeno
    const m = await celular(null, { tela }), mede = async q => { const r = await m.evaluate(() => ({ s: document.documentElement.scrollHeight, l: document.documentElement.scrollWidth, h: innerHeight, w: innerWidth, c: [...document.querySelectorAll('#p button,#p output,#p b')].filter(e => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).map(e => e.textContent) })); assert.deepEqual([r.l <= r.w, r.c], [true, []], q + ' sem corte ' + JSON.stringify(r)); if (tela.width === 360) assert.ok(r.s <= r.h + 1, q + ' sem rolar: ' + r.s + ' > ' + r.h); };
    await mede('produzindo'); await m.bt('manutencao').tap(); await m.passa(75 * MIN); await mede('parado'); await m.volta().tap(); await m.passa(10000); await mede('depois'); await m.context().close();
  } ok('cabe em 360×640 sem rolar e em 320×568 sem cortar');
}).catch(e => { console.error(e); process.exitCode = 1; });
