// Painel de paradas do operador, lado da Administração (PAROU-AGORA, entrega 11): cartão que liga cada botão a um tipo de parada do cadastro, pacote que vai ao celular e o Linha.html gerado
// abrindo no painel com o tipo escolhido. Dados fictícios. CAPTURAS=<pasta> grava a tela.
const assert = require('assert/strict'), http = require('http'), path = require('path'), { chromium } = require('playwright'), abrir = require('./pasta-ficticia.cjs'), CAP = process.env.CAPTURAS || '', ok = m => console.log('ok ' + m);
(async () => {
  let G;
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    p.on('dialog', d => d.accept().catch(() => {}));
    await f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 }); await p.waitForTimeout(1500);
    const tp = await f.evaluate(async () => {
      window.__ler = async () => JSON.parse(await (await (await parent.fixtureDir.getFileHandle('vacutainer-cadastros.json')).getFile()).text());
      const g = [Cad.podeEditar, Cad.podeEditarAssunto, Cad.nivelAssunto], as = o => Object.fromEntries(ADM_ASSUNTOS.map(a => [a.id, o[a.id] || 'ver'])); Cad.podeEditar = Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar';
      const pf = (codigo, assuntos) => ({ acao: 'criação', tipo: 'perfis', codigo, item: { codigo, nome: 'Perfil ' + codigo, paginaInicial: 'Portal', semSenha: true, permissoes: permDe(['ver', 'lancar', 'configurar']), assuntos, ativo: true }, motivo: 'teste' });
      const us = (codigo, perfil) => ({ acao: 'criação', tipo: 'usuarios', codigo, item: { codigo, nome: 'Pessoa ' + codigo + ' fictícia', perfil, paginaInicial: '(do perfil)', ativo: true }, motivo: 'teste' });
      await Cad.confirmar(Cad.ops([pf('ZSIS', as({ sistema: 'editar' })), pf('ZVE', as({})), pf('ZOPER', as({})), us('8801', 'ZSIS'), us('8802', 'ZVE'), us('8803', 'ZOPER'),
        { acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { celular: { antes: Cad.D.parametros.celular ?? null, depois: { mensagemWhats: 'Mensagem fictícia', futuro: { a: 1 } } } }, motivo: 'teste' }]), 'criados');
      [Cad.podeEditar, Cad.podeEditarAssunto, Cad.nivelAssunto] = g;
      window.__quem = id => { for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = id; localStorage.setItem('vac.userId', id); localStorage.setItem('vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000 })); Cad.ui.sec = 'apps'; App.show('cad'); };
      return PainelCel.tipos(Cad.D).slice(0, 2).map(x => x.c);
    });
    await f.waitForFunction(() => !Cad.gravando && Cad.D.parametros.celular?.futuro); assert.equal(tp.length, 2);
    assert.deepEqual(await f.evaluate(() => MT_APP.pacoteCad(Cad.D).painel.botoes), { parada: '', manutencao: '', insumo: '', outro: '' }, 'sem configurar: vai sem tipo');
    await f.evaluate(() => __quem('8802')); await f.locator('#parCel').waitFor(); assert.equal(await f.locator('#parCel select:enabled').count(), 0, 'Consulta só vê'); assert.equal(await f.locator('#parCelOk').count(), 0);
    await f.evaluate(() => __quem('8801')); await f.locator('#parCelOk').waitFor(); await f.click('#parCelOk'); assert.match(await f.locator('#parCelOkMsg').innerText(), /Nada mudou/);
    await f.selectOption('[data-parcel="parada"]', tp[0]); await f.selectOption('[data-parcel="insumo"]', tp[1]); await f.click('#parCelOk'); let D; for (let i = 0; i < 75; i++) { D = await f.evaluate(() => __ler()); if (D.parametros.celular.painel) break; await p.waitForTimeout(200); }
    assert.deepEqual(D.parametros.celular, { mensagemWhats: 'Mensagem fictícia', futuro: { a: 1 }, painel: { parada: tp[0], insumo: tp[1] } }, 'grava só o escolhido e não mexe no resto'); assert.ok(D.auditoria.some(a => a.tipo === 'parametros' && a.campo === 'celular' && a.depois?.painel), 'auditoria');
    if (CAP) { await f.locator('#parCel').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(CAP, 'adm-painel.png') }); }
    G = await f.evaluate(() => { const D = clone(Cad.D), eq = (codigo, pai) => ({ codigo, nome: codigo + ' fictício', linha: D.linhas[0].codigo, ativo: true, ...(pai ? { pai } : {}) }); D.equipamentos.push(eq('ZPAI'), eq('ZFILHO', 'ZPAI')); const par = D.paradas.find(x => String(x.codigo) === D.parametros.celular.painel.insumo); par.ativo = false; const pac = MT_APP.pacoteCad(D); return { h: MT_APP.gerarLinha(D), painel: pac.painel, pf: pac.perfis.filter(x => /^Z/.test(x.c)).map(x => [x.c, x.celular.par]) }; });
    assert.deepEqual(G.painel.botoes, { parada: tp[0], manutencao: '', insumo: '', outro: '' }, 'tipo desativado vai sem tipo'); assert.ok(G.painel.maqs.includes('ZPAI') && !G.painel.maqs.includes('ZFILHO') && !G.painel.maqs.includes('LINHA'), 'só as máquinas principais');
    assert.deepEqual(G.pf.sort(), [['ZOPER', true], ['ZSIS', false], ['ZVE', false]], 'Paradas já vem ligado no perfil de operador'); assert.deepEqual(erros, []);
    ok('cartão grava o tipo de cada botão, com auditoria, e o pacote leva só o que vale');
  });
  const srv = http.createServer((_q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(G.h); }); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const b = await chromium.launch(require('./chromium.cjs')());
  try {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), m = await ctx.newPage(), E = []; m.on('pageerror', e => E.push(e.message)); await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort());
    await m.goto('http://127.0.0.1:' + srv.address().port + '/Linha.html'); await m.locator('[data-pf="8803"]').first().tap(); await m.locator('#pfSim').tap(); await m.locator('[data-m="ZPAI"]').waitFor(); await m.waitForTimeout(600); /* o app ignora o segundo toque no mesmo lugar em menos de 400 ms */ await m.locator('[data-m="ZPAI"]').tap(); await m.locator('[data-b="parada"]').tap(); await m.locator('[data-volta]').waitFor();
    const [x] = await m.evaluate(() => JSON.parse(localStorage.getItem('linha.par'))); assert.deepEqual([x.r.botao, x.r.maq, x.r.porId, x.r.cod], ['parada', 'ZPAI', '8803', G.painel.botoes.parada]); assert.match(x.r.aparelho || 'cel-', /^cel-/);
    await m.reload(); await m.locator('[data-volta]').waitFor(); assert.deepEqual(E, []); ok('Linha.html gerado: diz quem é, escolhe a máquina, marca, e daí em diante abre no painel');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
