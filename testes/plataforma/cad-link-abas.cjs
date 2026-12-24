// Entrega 5b, juiz 5 (iii), junção com a 3.2.223: o link direto e as abas da casca (3.2.222, a casca pergunta a aba ao módulo) valem para as
// telas do cadastro de campo. Pasta fictícia, dados fictícios. Prova:
//  K1 Linha 360°: o link #/linha?tab=config&rota=caixa=cadastro abre Configuração com Propostas de cadastro aberta; a aba da casca é Configuração;
//     fechar, ir para Visão da linha pela aba da casca e voltar: Configuração com o botão Propostas de cadastro, que abre a caixa de novo;
//  K2 Linha 360°: o endereço #caixa=cadastro dentro do módulo abre a caixa em Configuração; o link sem a aba (#/linha?rota=caixa=cadastro) abre a
//     caixa, como o #caixa=celular da main (a aba é a que a casca entrega depois da rota);
//  K3 Importações › 07: o link "Importações › 07" da linha que espera o passo 1 (vacImportacaoHref('celular'), clicado dentro da Linha 360°) abre a
//     Administração em Importações › 07 com a proposta e o botão do passo 1; ir para Central de importações e voltar pela aba: a 07 de novo;
//     o link direto (#/importacoes?tab=por-pagina&rota=#importacao/celular) também.
const assert = require('assert/strict');
const abrirPasta = require('./pasta-ficticia.cjs'), quadro = require('./quadro-pronto.cjs');
const { prop, receber, cadastro, portal, linha } = require('./cad-passo2-ajuda.cjs');
const ok = m => console.log('ok ' + m);

abrirPasta('portal', 'Módulo Administração', async (_adm, p, erros) => {
  p.removeAllListeners('dialog'); p.on('dialog', d => d.accept());
  const c0 = await cadastro(p), pai = c0.equipamentos.filter(e => e.ativo !== false && e.tipo !== 'linha' && e.codigo !== 'LINHA')[0].codigo;
  const A = '20261115-9099-41-lk41', PA = prop(A, '9099', { posicoes: [{ eq: 'N1', para: { x: 30, y: 30 } }], novos: [['N1', 'Esteira fictícia do link', pai]] });
  await receber(await portal(p), PA);   /* a caixa é deste navegador: as duas páginas a veem */
  const abaCasca = () => p.evaluate(() => [...document.querySelectorAll('main nav button, main [role=tab]')].filter(b => b.getAttribute('aria-selected') === 'true' || /\bactive\b/.test(b.className)).map(b => b.textContent.trim()));
  const clicaAba = t => p.locator('main').getByText(t, { exact: true }).first().click();

  // K1
  await p.evaluate(() => { location.hash = '#/linha?tab=config&rota=caixa%3Dcadastro'; });
  let f = await quadro(p, 'Módulo Linha 360°');
  await f.waitForFunction(() => window.vacPagina?.pronto() && App.tab === 'config' && !!document.getElementById('cdCaixa'), null, { timeout: 30000 });
  await p.waitForTimeout(2500);   /* a casca ouve o módulo de novo (vacPagina.info a cada 1,8 s): a caixa e a aba continuam */
  assert.deepEqual(await f.evaluate(() => [App.tab, !!document.getElementById('cdCaixa')]), ['config', true], 'o link abre Configuração com a caixa');
  assert.match(await f.locator('#cdCaixa').innerText(), new RegExp(A), 'a proposta na caixa');
  assert.deepEqual(await abaCasca(), ['Configuração'], 'aba da casca');
  await f.click('[data-cdfecha]'); await f.waitForFunction(() => !document.getElementById('cdCaixa'));
  await clicaAba('Visão da linha'); await f.waitForFunction(() => App.tab === 'mapa', null, { timeout: 15000 });
  await clicaAba('Configuração'); await f.waitForFunction(() => App.tab === 'config' && !!document.getElementById('cadProp'), null, { timeout: 15000 });
  await f.waitForFunction(() => { if (document.getElementById('cdCaixa')) return true; const b = document.getElementById('cadProp'); if (b && !b.disabled) b.click(); return !!document.getElementById('cdCaixa'); }, null, { timeout: 15000 });
  assert.deepEqual(await abaCasca(), ['Configuração']);
  await f.click('[data-cdfecha]'); await f.waitForFunction(() => !document.getElementById('cdCaixa'));
  ok('K1 link com a aba: Configuração com Propostas de cadastro aberta; Visão da linha e volta pela aba da casca: o botão abre a caixa de novo');

  // K2
  await clicaAba('Visão da linha'); await f.waitForFunction(() => App.tab === 'mapa', null, { timeout: 15000 });
  await f.evaluate(() => { location.hash = '#caixa=cadastro'; });
  await f.waitForFunction(() => App.tab === 'config' && !!document.getElementById('cdCaixa'), null, { timeout: 15000 });
  await f.click('[data-cdfecha]'); await f.waitForFunction(() => !document.getElementById('cdCaixa'));
  await clicaAba('Visão da linha'); await f.waitForFunction(() => App.tab === 'mapa', null, { timeout: 15000 });
  await p.evaluate(() => { location.hash = '#/linha?rota=caixa%3Dcadastro'; });
  await f.waitForFunction(() => !!document.getElementById('cdCaixa'), null, { timeout: 15000 });
  await f.click('[data-cdfecha]'); await f.waitForFunction(() => !document.getElementById('cdCaixa'));
  ok('K2 #caixa=cadastro dentro do módulo abre a caixa em Configuração; o link sem a aba também abre a caixa');

  // K3
  f = await linha(p);
  await f.evaluate(() => { const a = document.createElement('a'); a.href = vacImportacaoHref('celular'); a.id = 'kLink'; a.textContent = 'Importações › 07'; document.body.prepend(a); });
  await f.click('#kLink');
  const imp07 = async () => { const q = await quadro(p, 'Módulo Administração');
    await q.waitForFunction(id => window.vacPagina?.pronto() && Imp.sec === 'celular' && !!document.getElementById('icCaixa') && !!document.querySelector(`[data-iccad="linha-cadastro-proposta:${id}"]`), A, { timeout: 30000 });
    return q; };
  await imp07();
  assert.match(await p.evaluate(() => location.hash), /^#\/importacoes\?tab=por-pagina&rota=%23importacao%2Fcelular$/, 'endereço da casca');
  assert.deepEqual(await abaCasca(), ['Importação por página']);
  await clicaAba('Central de importações'); await p.waitForFunction(() => /^#\/importacoes(\?tab=central)?$/.test(location.hash), null, { timeout: 15000 });
  await p.goBack(); await imp07();
  assert.deepEqual(await abaCasca(), ['Importação por página'], 'Voltar do navegador: a 07 de novo');
  await clicaAba('Central de importações'); await p.waitForFunction(() => /^#\/importacoes(\?tab=central)?$/.test(location.hash), null, { timeout: 15000 });
  await p.evaluate(() => { location.hash = '#/importacoes?tab=por-pagina&rota=%23importacao%2Fcelular'; }); await imp07();
  ok('K3 Importações › 07 pelo link da Linha 360° e pelo link direto: a proposta e o passo 1; Central de importações e volta: a 07 de novo');
  assert.deepEqual(erros, [], 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exit(1); });
