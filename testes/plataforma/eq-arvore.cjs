// Árvore de equipamentos (entrega 1): campo Equipamento pai na Administração, com dados fictícios da demonstração.
// - validação: ciclo, o próprio como pai, pai inexistente, pai desativado (só ao definir ou trocar), LINHA sem pai e nunca pai;
// - opções de pai: ativos, sem a LINHA, sem o próprio e sem os descendentes; a ficha mantém o valor atual desativado;
// - ficha: caminho e filhos; inativar um pai pede confirmação (cancelar não grava; os filhos não são reescritos).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/portal'; });
    const el = page.locator('iframe[title="Módulo Administração"]'); await el.waitFor();
    const f = await (await el.elementHandle()).contentFrame(); await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D);

    // A) validação sobre uma cópia do cadastro: EQ01 pai de EQ02, EQ03 desativado
    const R = await f.evaluate(() => {
      const D = JSON.parse(JSON.stringify(Cad.D)), q = c => D.equipamentos.find(x => x.codigo === c);
      q('EQ02').pai = 'EQ01'; q('EQ03').ativo = false;
      // a demonstração não traz o item da linha: acrescenta um na cópia
      const lin = { codigo: 'LINHA', nome: 'Linha inteira', linha: q('EQ01').linha, posicao: 0, tipo: 'linha', ativo: true }; D.equipamentos.push(lin);
      const v = (c, mud, novo = false) => cadValidarItem('equipamentos', { ...q(c), ...mud }, D, { novo });
      const r = { lin: lin.codigo, ok: v('EQ02', { pai: 'EQ01' }), ciclo: v('EQ01', { pai: 'EQ02' }), si: v('EQ02', { pai: 'EQ02' }),
        nao: v('EQ02', { pai: 'NAOEXISTE' }), inativo: v('EQ02', { pai: 'EQ03' }),
        novoInativo: cadValidarItem('equipamentos', { ...q('EQ02'), codigo: 'EQ99', codigoMes: null, pai: 'EQ03' }, D, { novo: true }),
        linhaFilha: v(lin.codigo, { pai: 'EQ01' }), linhaPai: v('EQ02', { pai: lin.codigo }), viraLinha: v('EQ01', { tipo: 'linha' }), semFilho: v('EQ04', { tipo: 'linha' }),
        opcoes: eqPaiOpcoes('EQ01', D).map(o => o.codigo), novas: eqPaiOpcoes(null, D).map(o => o.codigo), um: eqPaiOpcoes(null, D)[0] };
      q('EQ02').pai = 'EQ03';
      r.mantido = v('EQ02', { pai: 'EQ03', nome: 'x' });
      q('EQ01').pai = 'EQ02'; q('EQ02').pai = 'EQ01';
      r.gravado = [v('EQ01', {}), v('EQ02', {})];
      return r;
    });
    const tem = (es, t) => es.some(e => e.includes(t));
    assert.ok(!R.ok.some(e => /pai|ciclo/.test(e)), 'EQ01 como pai de EQ02 é aceito: ' + R.ok);
    assert.ok(tem(R.ciclo, 'o pai escolhido forma um ciclo (ele está abaixo deste equipamento)'), 'ciclo: ' + R.ciclo);
    assert.ok(tem(R.si, 'o equipamento não pode ser pai de si mesmo'), 'si mesmo: ' + R.si);
    assert.ok(!tem(R.si, 'ciclo'), 'si mesmo não repete como ciclo');
    assert.ok(tem(R.nao, 'não existe em Equipamentos'), 'inexistente: ' + R.nao);
    assert.ok(R.gravado.every(es => tem(es, 'forma um ciclo')), 'ciclo já gravado exige corrigir os dois: ' + JSON.stringify(R.gravado));
    console.log('ok pai: aceito, ciclo, próprio e inexistente');
    assert.ok(tem(R.inativo, 'o pai "EQ03" está desativado'), 'trocar para pai desativado: ' + R.inativo);
    assert.ok(tem(R.novoInativo, 'o pai "EQ03" está desativado'), 'novo com pai desativado: ' + R.novoInativo);
    assert.ok(!tem(R.mantido, 'está desativado'), 'manter o pai já gravado salva normal: ' + R.mantido);
    console.log('ok pai desativado: recusado ao definir ou trocar; o já gravado não bloqueia');
    assert.ok(tem(R.linhaFilha, 'a linha não tem pai'), 'linha com pai: ' + R.linhaFilha);
    assert.ok(tem(R.linhaPai, 'a linha não pode ser pai'), 'linha como pai: ' + R.linhaPai);
    assert.ok(tem(R.viraLinha, 'a linha não pode ser pai'), 'equipamento com filhos vira linha: ' + R.viraLinha);
    assert.ok(!tem(R.semFilho, 'a linha não'), 'sem filhos pode virar linha: ' + R.semFilho);
    console.log('ok LINHA não tem pai nem é pai');
    for (const c of ['EQ01', 'EQ02', 'EQ03', R.lin]) assert.ok(!R.opcoes.includes(c), c + ' fora das opções de EQ01');
    assert.ok(R.opcoes.length > 0); assert.ok(R.novas.includes('EQ01') && R.novas.includes('EQ02') && !R.novas.includes('EQ03') && !R.novas.includes(R.lin));
    assert.deepEqual(Object.keys(R.um), ['codigo', 'nome']);
    console.log('ok opções de pai: ativos, sem a linha, sem o próprio e sem descendentes');

    // B) ficha: o select usa as opções e mantém o pai atual mesmo desativado
    const S = await f.evaluate(async () => {
      const D = Cad.D, q = c => D.equipamentos.find(x => x.codigo === c), antes = [q('EQ02').pai, q('EQ03').ativo];
      q('EQ02').pai = 'EQ03'; q('EQ03').ativo = false;
      Ficha.abrir('equipamentos', 'EQ02'); await new Promise(r => setTimeout(r, 300));
      const s = document.querySelector('#fBox select[data-p="pai"]');
      const r = { valor: s.value, texto: s.selectedOptions[0].textContent, cods: [...s.options].map(o => o.value) };
      q('EQ02').pai = antes[0]; q('EQ03').ativo = antes[1];
      return r;
    });
    assert.equal(S.valor, 'EQ03'); assert.ok(!S.texto.includes('fora do cadastro'), S.texto);
    assert.ok(S.cods.includes('EQ01') && !S.cods.includes('EQ02') && !S.cods.includes(R.lin), 'opções da ficha: ' + S.cods);
    console.log('ok ficha: Equipamento pai lista as opções válidas e mantém o atual desativado');

    // C) importar planilha: o pai é conferido contra o estado resultante do lote (gravado + linhas válidas)
    const I = await f.evaluate(() => {
      const D = JSON.parse(JSON.stringify(Cad.D)), q = c => D.equipamentos.find(x => x.codigo === c);
      const plano = linhas => { const P = CargaTab.plano('equipamentos', D, [['codigo', 'nome', 'pai', 'tipo']].concat(linhas), 'pai.xlsx');
        return { r: Object.fromEntries(P.L.map(x => [x.cod, x.erros.join(' · ') || 'ok'])), ops: CargaTab.ops(P).map(o => o.codigo), conf: P.L }; };
      const res = (l) => { const { r, ops } = plano(l); return { r, ops }; };
      const ciclo = res([['EQ01', '', 'EQ02', ''], ['EQ02', '', 'EQ01', ''], ['EQ04', '', 'EQ05', '']]);
      const linha = res([['EQ01', '', '', 'linha'], ['EQ02', '', 'EQ01', ''], ['EQ04', '', 'EQ05', '']]);
      const novo = res([['EQ01', '', '', 'linha'], ['EQ98', 'Novo sob a linha', 'EQ01', '']]);
      q('EQ02').pai = 'EQ01';
      const soUm = res([['EQ01', '', 'EQ02', ''], ['EQ02', 'Nome novo', 'EQ01', '']]);
      const viraLinha = res([['EQ01', '', '', 'linha'], ['EQ04', '', 'EQ05', '']]);
      const inversao = plano([['EQ01', '', 'EQ02', ''], ['EQ02', '', 'EQ03', '']]);
      const metade = eqPaiConf(D, inversao.conf.filter(x => x.cod === 'EQ01')).size;
      return { ciclo, linha, novo, soUm, viraLinha, inversao: { r: inversao.r, ops: inversao.ops }, metade };
    });
    for (const c of ['EQ01', 'EQ02']) assert.match(I.ciclo.r[c], /o pai escolhido forma um ciclo/, 'ciclo na planilha: ' + JSON.stringify(I.ciclo.r));
    assert.equal(I.ciclo.r.EQ04, 'ok'); assert.deepEqual(I.ciclo.ops, ['EQ04']);
    console.log('ok planilha: duas linhas em ciclo são recusadas; a linha válida passa');
    assert.match(I.linha.r.EQ02, /a linha não pode ser pai/, JSON.stringify(I.linha.r)); assert.deepEqual(I.linha.ops, ['EQ01', 'EQ04']);
    assert.match(I.novo.r.EQ98, /a linha não pode ser pai/, JSON.stringify(I.novo.r)); assert.deepEqual(I.novo.ops, ['EQ01']);
    console.log('ok planilha: pai que vira linha no mesmo lote é recusado (item existente e novo)');
    assert.match(I.viraLinha.r.EQ01, /a linha não pode ser pai/, JSON.stringify(I.viraLinha.r)); assert.deepEqual(I.viraLinha.ops, ['EQ04']);
    console.log('ok planilha: equipamento com filhos gravados não vira linha');
    assert.match(I.soUm.r.EQ01, /ciclo/); assert.equal(I.soUm.r.EQ02, 'ok', 'quem não muda o pai não é recusado junto');
    assert.deepEqual(I.inversao.r, { EQ01: 'ok', EQ02: 'ok' }, 'inversão de pai e filho no mesmo lote é aceita');
    assert.equal(I.metade, 1, 'gravar só metade da inversão é barrado');
    console.log('ok planilha: inversão pai/filho no lote é aceita; só metade dela não');

    // D) vista em árvore (Cadastros › Equipamentos › Lista | Árvore), gravando na demonstração
    await f.evaluate(async () => { Modal.close(true); location.hash = '#cadastros/equipamentos';
      await Cad.ops(['EQ02', 'EQ03'].map(c => ({ acao: 'edição', tipo: 'equipamentos', codigo: c, mudancas: { pai: { antes: null, depois: 'EQ01' } } }))); });
    const no = c => f.locator(`[data-arv-no="${c}"]`), vista = v => f.locator('#cadVista button', { hasText: v }).click();
    await f.locator('#cadVista').waitFor(); await vista('Árvore');
    await no('EQ01').waitFor();
    assert.equal(await no('EQ02').count(), 0, 'fechado: filho não aparece'); assert.equal(await no('EQ03').count(), 0);
    assert.match(await no('EQ01').textContent(), /2 subsistemas/);
    const foco = () => f.evaluate(() => document.activeElement.getAttribute('data-arv-abre'));
    await no('EQ01').locator('[data-arv-abre]').click(); await no('EQ02').waitFor(); await no('EQ03').waitFor();
    assert.equal(await foco(), 'EQ01', 'o foco fica no botão ao abrir');
    await no('EQ01').locator('[data-arv-abre]').click(); await no('EQ02').waitFor({ state: 'detached' });
    assert.equal(await foco(), 'EQ01', 'o foco fica no botão ao fechar');
    await no('EQ01').locator('[data-arv-abre]').click(); await no('EQ02').waitFor();
    console.log('ok árvore: abrir e fechar o nó mantém o foco');
    const ativo3 = v => f.evaluate(v => { cadItem('equipamentos', 'EQ03').ativo = v; App.render(); }, v);
    await ativo3(false); await no('EQ03').waitFor({ state: 'detached' });
    assert.match(await no('EQ01').textContent(), /1 subsistema(?!s)/, 'conta só o que o filtro mostra');
    await ativo3(true); await no('EQ03').waitFor();
    console.log('ok árvore: a contagem de subsistemas segue o filtro');
    assert.equal(await f.evaluate(() => localStorage.getItem('vac.cad.eqVista')), 'arvore');
    await f.locator('#cadSit button[data-v="todos"]').click(); await f.locator('#cadSit button[data-v="ativos"]').click();
    await no('EQ02').waitFor(); assert.equal(await f.locator('#cadVista button.on').textContent(), 'Árvore', 'a escolha persiste ao redesenhar');
    console.log('ok árvore: seletor persiste, abre o nó e mostra os subsistemas');
    // o cenário da demonstração não traz componentes: grava dois no EQ02
    const comps = ['EQ02-C01', 'EQ02-C02'];
    await f.evaluate(cs => Cad.ops(cs.map(c => ({ acao: 'criação', tipo: 'componentes', codigo: c, item: { codigo: c, equipamento: 'EQ02', nome: 'Componente ' + c, sistema: 'mecânico', criticidade: 'B', materialSAP: null, ativo: true } }))), comps);
    await no('EQ02').locator('[data-arv-abre]').click();
    for (const c of comps) assert.ok(await f.locator(`[data-arv-c="${c}"]`).isVisible(), 'componente ' + c);
    console.log('ok árvore: componentes aparecem como folhas');
    const nova = () => f.evaluate(() => ({ t: Ficha.t, novo: Ficha.novo, pai: Ficha.W.pai, eq: Ficha.W.equipamento, cod: Ficha.W.codigo }));
    const proxEq = await f.evaluate(() => EqMes.proximo(Cad.D, []));
    const linhaPai = await f.evaluate(() => { const x = cadItem('equipamentos', 'EQ01'), a = x.linha; x.linha = 'L2'; return a; });
    await no('EQ01').locator('[data-arv-filho="EQ01"]').click(); await f.locator('#fBox').waitFor();
    let n = await nova(); assert.deepEqual([n.t, n.novo, n.pai, n.cod], ['equipamentos', true, 'EQ01', proxEq]);
    assert.equal(await f.locator('#fBox select[data-p="pai"]').inputValue(), 'EQ01');
    assert.equal(await f.evaluate(() => Ficha.W.linha), 'L2', '+ filho herda a linha do pai');
    await f.evaluate(a => { Modal.close(true); cadItem('equipamentos', 'EQ01').linha = a; }, linhaPai);
    console.log('ok árvore: + filho abre a ficha nova ' + proxEq + ' com o pai preenchido');
    const proxC = await f.evaluate(() => proxComp('EQ02'));
    await no('EQ02').locator('[data-arv-comp="EQ02"]').click(); await f.locator('#fBox').waitFor();
    n = await nova(); assert.deepEqual([n.t, n.novo, n.eq, n.cod], ['componentes', true, 'EQ02', proxC]); assert.match(proxC, /^EQ02-C\d\d$/);
    const voltouArvore = async msg => {
      await no('EQ02').waitFor({ timeout: 5000 }); assert.ok(await no('EQ02').isVisible(), msg);
      assert.equal(await f.evaluate(() => location.hash), '#cadastros/equipamentos', msg);
    };
    await f.locator('#fBox input[data-p="nome"]').fill('Componente novo'); await f.locator('#fSalvar').click();
    await f.waitForFunction(c => !Ficha.novo && Ficha.cod === c && !Cad.fila.length, proxC);
    await f.locator('#coreModal .x').click(); await voltouArvore('fechar a ficha criada por + componente volta à árvore');
    await f.locator(`[data-arv-c="${proxC}"]`).waitFor();
    await f.locator(`[data-arv-c="${comps[0]}"] a`).click(); await f.locator('#fBox').waitFor();
    await f.locator('#coreModal .x').click(); await voltouArvore('fechar a ficha de um componente folha volta à árvore');
    console.log('ok árvore: + componente abre a ficha nova ' + proxC + '; fechar volta à árvore');
    await f.evaluate(() => { Cad.ui.arv = new Set(); });
    await f.locator('#cadQ').fill('Gel dispensor'); await no('EQ02').waitFor({ state: 'detached' }); await no('EQ03').waitFor();
    assert.equal(await no('EQ01').count(), 1, 'o pai aparece aberto acima'); assert.equal(await no('EQ02').count(), 0);
    await f.locator('#cadQ').fill(''); await no('EQ03').waitFor({ state: 'detached' }); await f.locator('#cadQ').blur();
    console.log('ok árvore: a busca mostra o achado com os ancestrais abertos');
    await f.evaluate(() => Cad.ops([{ acao: 'edição', tipo: 'equipamentos', codigo: 'EQ04', mudancas: { pai: { antes: null, depois: 'EQ99' } } }]));
    await no('EQ04').filter({ hasText: 'pai não encontrado' }).waitFor();
    assert.equal(await no('EQ04').getAttribute('data-nivel'), '1');
    await f.evaluate(() => Cad.ops([{ acao: 'edição', tipo: 'equipamentos', codigo: 'EQ01', mudancas: { ativo: { antes: true, depois: false } } }]));
    await no('EQ02').filter({ hasText: 'pai desativado' }).waitFor();
    assert.equal(await no('EQ02').getAttribute('data-nivel'), '1'); assert.equal(await no('EQ01').count(), 0);
    console.log('ok árvore: pai inexistente ou desativado deixa o filho como raiz, com aviso');
    await f.evaluate(async () => { Store.mode = 'local'; App.render(); });
    await no('EQ02').waitFor(); assert.equal(await f.locator('[data-arv-filho], [data-arv-comp]').count(), 0, 'sem permissão não há + filho / + componente');
    await vista('Lista'); await f.locator('tr[data-cod="EQ02"]').waitFor(); assert.equal(await f.locator('[data-arv-no]').count(), 0);
    console.log('ok árvore: somente leitura sem botões de criar; Lista volta à tabela');

    // E) ficha com caminho e filhos; inativar um pai avisa (página nova: demonstração limpa)
    const p2 = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); p2.on('pageerror', e => erros.push(e.message));
    const dialogos = []; let aceitaPai = false;
    p2.on('dialog', d => { dialogos.push(d.message()); return d.message().includes('é pai de') && !aceitaPai ? d.dismiss() : d.accept(); });
    await p2.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await p2.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await p2.evaluate(() => { location.hash = '#/portal'; });
    const el2 = p2.locator('iframe[title="Módulo Administração"]'); await el2.waitFor();
    const g = await (await el2.elementHandle()).contentFrame(); await g.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D);
    const nomes = await g.evaluate(async () => { location.hash = '#cadastros/equipamentos';
      await Cad.ops(['EQ02', 'EQ03'].map(c => ({ acao: 'edição', tipo: 'equipamentos', codigo: c, mudancas: { pai: { antes: null, depois: 'EQ01' } } })));
      return Object.fromEntries(['EQ01', 'EQ02', 'EQ03'].map(c => [c, cadItem('equipamentos', c).nome])); });
    const fichaDe = c => g.waitForFunction(c => Ficha.aberta() && Ficha.cod === c, c);
    await g.evaluate(() => Ficha.abrir('equipamentos', 'EQ02'));
    assert.equal(await g.locator('#eqCaminho').textContent({ timeout: 5000 }), `${nomes.EQ01} › ${nomes.EQ02}`);
    assert.equal(await g.locator('#eqCaminho a').count(), 1, 'só o ancestral é link');
    assert.equal(await g.locator('#eqFilhos').count(), 0, 'sem filhos não há lista');
    await g.locator('#eqCaminho a').click(); await fichaDe('EQ01');
    assert.equal(await g.locator('#eqCaminho').count(), 0, 'a raiz não tem caminho');
    assert.deepEqual(await g.locator('#eqFilhos a').allTextContents(), ['EQ02', 'EQ03'].map(c => `${c} · ${nomes[c]}`));
    await g.locator('#eqFilhos a', { hasText: 'EQ03' }).click(); await fichaDe('EQ03');
    console.log('ok ficha: caminho e filhos com link');

    const estado = () => g.evaluate(() => ({ itens: ['EQ01', 'EQ02', 'EQ03'].map(c => { const x = cadItem('equipamentos', c); return [x.ativo !== false, x.pai ?? null]; }), audit: Cad.D.auditoria.length, fila: Cad.fila.length }));
    await g.evaluate(() => Ficha.abrir('equipamentos', 'EQ01')); await fichaDe('EQ01');
    const antes = await estado(), doPai = () => dialogos.filter(m => m.includes('é pai de'));
    await g.locator('#fMot').fill('teste árvore'); await g.locator('#fInat').click();
    assert.equal(doPai().length, 1, 'confirmação: ' + dialogos);
    assert.equal(doPai()[0], `Este equipamento é pai de: EQ02 · ${nomes.EQ02}, EQ03 · ${nomes.EQ03}. Eles continuam ativos e passam a mostrar "pai desativado". Desativar mesmo assim?`);
    assert.deepEqual(await estado(), antes, 'cancelar não grava');
    console.log('ok inativar pai: cancelar não grava');
    aceitaPai = true; await g.locator('#fInat').click();
    await g.waitForFunction(() => cadItem('equipamentos', 'EQ01').ativo === false);
    assert.equal(doPai().length, 2);
    assert.deepEqual((await estado()).itens, [[false, null], [true, 'EQ01'], [true, 'EQ01']], 'os filhos não são reescritos');
    await g.evaluate(() => Modal.close(true));
    await g.locator('#cadVista button', { hasText: 'Árvore' }).click();
    for (const c of ['EQ02', 'EQ03']) await g.locator(`[data-arv-no="${c}"]`).filter({ hasText: 'pai desativado' }).waitFor();
    console.log('ok inativar pai: filhos continuam ativos e mostram "pai desativado"');
    await g.evaluate(() => Ficha.abrir('equipamentos', 'EQ02')); await fichaDe('EQ02');
    assert.equal(await g.locator('#eqCaminho').textContent(), `${nomes.EQ01} (inativo) › ${nomes.EQ02}`);
    await g.evaluate(() => Modal.close(true));
    console.log('ok ficha: o caminho marca o ancestral inativo');

    // o pai é desativado com a ficha "+ filho" já aberta
    await g.locator('[data-arv-filho="EQ03"]').click(); await g.locator('#fBox').waitFor();
    await g.evaluate(() => Cad.ops([{ acao: 'inativação', tipo: 'equipamentos', codigo: 'EQ03', mudancas: { ativo: { antes: true, depois: false } }, motivo: 'teste' }]));
    await g.locator('#fSalvar').click();
    assert.match(await g.locator('#fErr').textContent(), /o pai "EQ03" está desativado/);
    console.log('ok + filho: pai desativado durante o preenchimento é recusado ao criar');

    // F) "Substituir código…" também inativa o pai: a mesma confirmação lista os filhos ativos
    const p3 = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); p3.on('pageerror', e => erros.push(e.message));
    const pedidos = [];
    p3.on('dialog', d => { pedidos.push(d.message()); return d.type() === 'prompt' ? d.accept('EQ90') : d.message().startsWith('Criar EQ90') ? d.dismiss() : d.accept(); });
    await p3.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await p3.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await p3.evaluate(() => { location.hash = '#/portal'; });
    const el3 = p3.locator('iframe[title="Módulo Administração"]'); await el3.waitFor();
    const h = await (await el3.elementHandle()).contentFrame(); await h.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D);
    await h.evaluate(async () => { location.hash = '#cadastros/equipamentos';
      await Cad.ops(['EQ02', 'EQ03'].map(c => ({ acao: 'edição', tipo: 'equipamentos', codigo: c, mudancas: { pai: { antes: null, depois: 'EQ01' } } }))); });
    const foto = () => h.evaluate(() => ({ eq: JSON.stringify(Cad.D.equipamentos), audit: Cad.D.auditoria.length, fila: Cad.fila.length }));
    await h.evaluate(() => Ficha.abrir('equipamentos', 'EQ01')); await h.waitForFunction(() => Ficha.aberta() && Ficha.cod === 'EQ01');
    const gravado = await foto();
    await h.locator('#fMot').fill('teste árvore'); await h.locator('#fSubst').click();
    const conf = pedidos.find(m => m.startsWith('Criar EQ90'));
    assert.ok(conf, 'confirmação da troca: ' + pedidos);
    assert.ok(conf.endsWith(`\nEQ01 é pai de: EQ02 · ${nomes.EQ02}, EQ03 · ${nomes.EQ03}. Eles continuam apontando para EQ01 e passam a mostrar "pai desativado".`), conf);
    assert.deepEqual(await foto(), gravado, 'cancelar não grava');
    console.log('ok substituir código do pai: a confirmação lista os filhos; cancelar não grava');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok árvore de equipamentos: sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
