// Entrega 5b · Task 4: passo 2 da proposta de cadastro do celular. A Linha 360° aplica posições, pinos e fotos (CadProp), na pasta fictícia.
// Dados fictícios; as fotos são desenhadas em canvas no próprio teste. Prova:
//  B0 a base sem cadPropostas abre e grava como antes (sem o bloco, schemaVersion igual); cadPropostas que não é lista é recusado;
//  L1 aprovar: o ponto movido fica em "para"; o N1 (código do passo 1) ganha o ponto pc-<id>-N1 com o vínculo; as 3 fotos vão para
//     IMAGENS/Linha/<COD> Esteira-2/ com o prefixo trocado; cadPropostas tem o id e o sha256 de cada foto; "Gravado" só depois da confirmação;
//     caixa gravada; a cópia do navegador (vacCelArq) fica até "Arquivar e limpar";
//  L2 aprovar de novo (a proposta importada de novo): repetida, nenhuma op e nenhum arquivo novo;
//  L3 sem o passo 1: linhas semCodigo com o link para Importações › 07; a posição do ponto existente entra; depois do passo 1 a proposta conclui;
//  L4 a pasta que já existe para o código (<COD>_Esteira) é usada; arquivo de mesmo nome e outro conteúdo: a foto ganha _2 e o original fica igual;
//  L5 ponto movido aqui depois do "de" e pino de equipamento que já tem ponto: conflito com escolha; sem escolha nada entra; ponto desativado fica de fora;
//  L6 sem "configurar": botão desabilitado; aplicar forçado recusa sem op e sem arquivo; applyOp recusa a op e a gravação não a aplica;
//  L7 foto trocada na pasta depois da aprovação (outro computador gravou o mesmo nome): "Arquivar e limpar" confere o SHA-256, copia de novo
//     para _k, grava o nome novo, avisa e não apaga a cópia do navegador dessa foto; as conferidas saem; na 2ª vez tudo confere e arquiva.
const assert = require('assert/strict');
const abrirPasta = require('./pasta-ficticia.cjs');
const { sha, K, prop, foto, jpg, receber, arquivos, poe, baseLinha, cadastro, portal, linha, passo1, cadNaLinha, propostas } = require('./cad-passo2-ajuda.cjs');
const ok = m => console.log('ok ' + m);
const mais = (q, d) => ({ x: +(q.x + d).toFixed(2), y: +(q.y + d).toFixed(2) });

abrirPasta('portal', 'Módulo Administração', async (_adm, p, erros) => {
  p.removeAllListeners('dialog'); p.on('dialog', d => d.accept());
  let f = await linha(p);

  // B0) base sem cadPropostas
  const b0 = await baseLinha(p);
  assert.ok(!('cadPropostas' in b0), 'a base da pasta não tem cadPropostas');
  assert.deepEqual(await f.evaluate(() => [Store.readErr, 'cadPropostas' in Store.data, typeof CadProp]), ['', false, 'object'], 'abre sem erro e sem criar o bloco');
  await f.evaluate(async () => { Store.commit({ k: 'ponto', it: { id: '14', nome: 'Ponto fictício renomeado' } }, { silencio: true }); clearTimeout(Store.t); await Store.save(); });
  const b1 = await baseLinha(p);
  assert.equal(b1.rev, b0.rev + 1); assert.ok(!('cadPropostas' in b1), 'gravar sem proposta não cria o bloco'); assert.equal(b1.schemaVersion, b0.schemaVersion);
  assert.deepEqual(await f.evaluate(b => [validarBase(b), validarBase({ ...b, cadPropostas: 'x' })], b1), [[], ['cadPropostas não é lista']]);
  ok('B0 a base sem cadPropostas abre e grava como antes; cadPropostas que não é lista é recusado');

  const c0 = await cadastro(p), E = c0.equipamentos.filter(e => e.ativo !== false && e.tipo !== 'linha' && e.codigo !== 'LINHA');
  const pai = E[0].codigo, X = E[1].codigo;
  const J = []; for (const c of ['#1f6fe0', '#14804a', '#b26f00', '#c23b3a', '#6b4fbb', '#0e7c86', '#5a6b7b']) J.push(await jpg(f, c));
  const pt = id => f.evaluate(id => { const q = P(id); return { x: +q.x, y: +q.y }; }, id);
  const item = id => f.evaluate(async id => { await vacCelCaixa.pronto(); const i = vacCelCaixa.lista('cd').find(i => i.p.id === id); return i && JSON.parse(JSON.stringify(i)); }, id);
  const naBase = (b, id) => (b.pontos || []).find(q => String(q.id) === id);
  const comEq = (b, c) => (b.pontos || []).filter(q => q.ativo !== false && (q.equipamentos || []).map(String).includes(String(c))).map(q => String(q.id));

  // L1) passo 1 na Administração e passo 2 pela tela
  const A = '20261115-9099-1-aa11', FN = k => 'N1_Esteira-2_20261115_0' + k + '.jpg', p7 = await pt('7');
  const PA = prop(A, '9099', { posicoes: [{ ponto: '7', de: p7, para: mais(p7, 1.5) }, { eq: 'N1', para: { x: 40, y: 40 } }], novos: [['N1', 'Esteira 2', pai]], fotos: [1, 2, 3].map(k => foto(FN(k), 'N1', J[k - 1])) });
  await receber(await portal(p), PA, { [FN(1)]: J[0], [FN(2)]: J[1], [FN(3)]: J[2] });
  const r1 = await passo1(p, PA); assert.equal(r1.estado, 'gravado'); const cod = r1.prov.N1;
  f = await linha(p); await cadNaLinha(f, A, 1);
  await p.locator('main').getByText('Configuração', { exact: true }).first().click();
  await f.waitForFunction(() => App.tab === 'config' && !!document.getElementById('cadProp'), null, { timeout: 30000 });
  assert.match(await f.locator('#cadProp').innerText(), /Propostas de cadastro \(1\)/);
  await propostas(p, f, '#cdLinhas');
  const linhaTxt = k => f.locator(`#cdLinhas tr[data-cdl="${k}"]`).innerText();
  assert.match(await linhaTxt('pos:0'), /Ponto 7[\s\S]*Pode aplicar/);
  assert.match(await linhaTxt('pos:1'), new RegExp(cod + '[\\s\\S]*N1[\\s\\S]*Pode aplicar'));
  assert.match(await linhaTxt('foto:0'), new RegExp('IMAGENS/Linha/' + cod + ' Esteira-2/' + cod + '_Esteira-2_20261115_01\\.jpg'));
  await f.evaluate(() => { const o = Store.save; window.__sv = []; window.__svO = o; Store.save = async function (...a) { __sv.push(document.getElementById('cdRes').innerText); return o.apply(this, a); }; });
  await f.click('#cdAprovar'); await f.waitForFunction(() => /Gravado/.test(document.getElementById('cdRes').innerText), null, { timeout: 30000 });
  const sv = await f.evaluate(() => { Store.save = __svO; return __sv; });
  assert.ok(sv.length >= 1 && sv.every(t => !/Gravado/.test(t)), '"Gravado" só depois da confirmação: ' + JSON.stringify(sv)); assert.ok(sv.some(t => /Aguardando gravação/i.test(t)), 'antes: aguardando gravação');
  assert.match(await f.locator('#cdRes').innerText(), /1 posição[\s\S]*1 pino[\s\S]*3 foto/);
  let b = await baseLinha(p);
  assert.deepEqual([+naBase(b, '7').x, +naBase(b, '7').y], [PA.mudancas.posicoes[0].para.x, PA.mudancas.posicoes[0].para.y], 'o ponto 7 fica em "para"');
  const pc = naBase(b, 'pc-' + A + '-N1'); assert.ok(pc, 'ponto do pino'); assert.deepEqual([pc.x, pc.y, pc.equipamentos], [40, 40, [cod]]); assert.deepEqual(comEq(b, cod), ['pc-' + A + '-N1']);
  assert.equal(b.cadPropostas.length, 1); const cp = b.cadPropostas[0];
  assert.deepEqual([cp.id, cp.porId, cp.propostoPorId, cp.n], [A, '9099', '9099', { posicoes: 1, pinos: 1, fotos: 3 }]);
  assert.deepEqual(cp.fotos.map(x => [x.de, x.para, x.marcas.length, x.sha256, x.bytes]), [1, 2, 3].map(k => [FN(k), 'IMAGENS/Linha/' + cod + ' Esteira-2/' + cod + '_Esteira-2_20261115_0' + k + '.jpg', 1, sha(J[k - 1]), J[k - 1].length]));
  assert.equal(b.schemaVersion, b0.schemaVersion, 'schemaVersion igual');
  let F = await arquivos(p);
  assert.deepEqual(F, Object.fromEntries([1, 2, 3].map(k => [cod + ' Esteira-2/' + cod + '_Esteira-2_20261115_0' + k + '.jpg', sha(J[k - 1])])), 'as 3 fotos, renomeadas, com o conteúdo do celular');
  let I = await item(A); assert.deepEqual([I.st, I.ref, I.ok, I.porId], ['gravado', 'Linha 360°', 5, '9099']);
  assert.equal((await f.evaluate(id => vacCelArq.nomes(id), A)).length, 3, 'a cópia do navegador fica até Arquivar e limpar');
  await f.evaluate(() => document.querySelector('[data-cdfecha]').click());
  ok('L1 aprovar: ponto movido, pino pc-<id>-N1 com o vínculo, 3 fotos em IMAGENS/Linha/' + cod + ' Esteira-2/, cadPropostas com o sha256, "Gravado" depois da confirmação, caixa gravada, cópia do navegador mantida');

  // L2) a mesma proposta importada de novo
  await f.evaluate(async k => { await vacCelCaixa.remover(k); }, K(A));
  await receber(f, PA, { [FN(1)]: J[0], [FN(2)]: J[1], [FN(3)]: J[2] });
  const r2 = await f.evaluate(async id => { let n = 0; const o = Store.commit; Store.commit = function (...a) { n++; return o.apply(this, a); };
    try { const it = vacCelCaixa.lista('cd').find(i => i.p.id === id), A0 = await CadProp.analisar(it.p, Store.data, it), r = await CadProp.aplicar(it.p, it, {}); return { rep: A0.repetida, estado: r.estado, n }; } finally { Store.commit = o; } }, A);
  assert.deepEqual(r2, { rep: true, estado: 'repetida', n: 0 });
  assert.deepEqual(await arquivos(p), F, 'nenhum arquivo novo'); b = await baseLinha(p); assert.equal(b.cadPropostas.length, 1);
  I = await item(A); assert.equal(I.st, 'gravado'); assert.equal((await f.evaluate(id => vacCelArq.nomes(id), A)).length, 3, 'aprovar não apaga a cópia do navegador');
  ok('L2 aprovar de novo: a proposta inteira repetida, nenhuma op e nenhum arquivo novo');

  // L3) sem o passo 1
  const B = '20261115-9099-2-bb22', p3 = await pt('3'), FB = 'N1_Bomba-nova_20261115_01.jpg';
  const PB = prop(B, '9099', { posicoes: [{ ponto: '3', de: p3, para: mais(p3, 1) }, { eq: 'N1', para: { x: 45, y: 45 } }], novos: [['N1', 'Bomba nova', pai]], fotos: [foto(FB, 'N1', J[3])] });
  await receber(f, PB, { [FB]: J[3] });
  await f.evaluate(k => CadProp.abrir(k), K(B)); await f.waitForSelector('#cdLinhas');
  for (const k of ['pos:1', 'foto:0']) assert.match(await linhaTxt(k), /faça o passo 1 na Administração/);
  assert.match(await f.getAttribute('#cdLinhas tr[data-cdl="pos:1"] a', 'href'), /importacao\/celular/, 'link para Importações › 07');
  assert.match(await linhaTxt('pos:0'), /Pode aplicar/);
  await f.click('#cdAprovar'); await f.waitForFunction(() => /passo 1/.test(document.getElementById('cdRes').innerText) && !/Aguardando/.test(document.getElementById('cdRes').innerText), null, { timeout: 30000 });
  b = await baseLinha(p); assert.deepEqual([+naBase(b, '3').x, +naBase(b, '3').y], [PB.mudancas.posicoes[0].para.x, PB.mudancas.posicoes[0].para.y], 'a posição do ponto existente entra');
  assert.ok(!b.cadPropostas.some(x => x.id === B), 'a proposta fica aberta'); assert.equal((await item(B)).st, 'pendente');
  assert.ok(!naBase(b, 'pc-' + B + '-N1')); assert.deepEqual(await arquivos(p), F, 'nenhuma foto sem código');
  await f.evaluate(() => document.querySelector('[data-cdfecha]').click());
  const r3 = await passo1(p, PB); assert.equal(r3.estado, 'gravado'); const cod3 = r3.prov.N1;
  f = await linha(p); await cadNaLinha(f, B, 1);
  const r3b = await f.evaluate(async id => { const it = vacCelCaixa.lista('cd').find(i => i.p.id === id), A0 = await CadProp.analisar(it.p, Store.data, it), r = await CadProp.aplicar(it.p, it, {}); return { est: A0.linhas.map(l => l.estado), estado: r.estado }; }, B);
  assert.deepEqual(r3b, { est: ['repetida', 'ok', 'ok', 'repetida'], estado: 'gravado' });   // juiz P1: a linha do N1, criado no passo 1
  b = await baseLinha(p); assert.deepEqual(naBase(b, 'pc-' + B + '-N1').equipamentos, [cod3]); assert.deepEqual(b.cadPropostas.find(x => x.id === B).n, { posicoes: 1, pinos: 1, fotos: 1 });
  F = await arquivos(p); assert.equal(F[cod3 + ' Bomba-nova/' + cod3 + '_Bomba-nova_20261115_01.jpg'], sha(J[3]));
  ok('L3 sem o passo 1: semCodigo com o link para Importações › 07; a posição entra e a proposta fica aberta; depois do passo 1 conclui');

  // L4) pasta que já existe para o código e arquivo de mesmo nome com outro conteúdo
  const C = '20261115-9099-3-cc33', FC = X + '_Tray_20261115_01.jpg', FC2 = X + '_Tray_20261115_01_2.jpg';
  await poe(p, X + '_Esteira', FC, J[4]);
  const PC = prop(C, '9099', { fotos: [foto(FC, X, J[5])] });
  await receber(f, PC, { [FC]: J[5] });
  const r4 = await f.evaluate(async id => { const it = vacCelCaixa.lista('cd').find(i => i.p.id === id), A0 = await CadProp.analisar(it.p, Store.data, it), gr = CadProp.gravar, eu = vacPessoa.eu;
    /* AUTOR-ESPERA: outra pessoa entra enquanto a pasta confirma; a caixa fica com quem clicou, como a base */
    CadProp.gravar = function (...a) { vacPessoa.eu = () => ({ id: '9089', nome: 'Outra Fictícia' }); return gr.apply(this, a); };
    try { const r = await CadProp.aplicar(it.p, it, {}); return { destino: A0.linhas[0].destino, estado: r.estado, quem: vacCelCaixa.item(it.k).porId }; } finally { CadProp.gravar = gr; vacPessoa.eu = eu; } }, C);
  assert.deepEqual(r4, { destino: 'IMAGENS/Linha/' + X + '_Esteira/' + FC, estado: 'gravado', quem: '9099' });
  const F4 = await arquivos(p);
  assert.equal(F4[X + '_Esteira/' + FC], sha(J[4]), 'o original fica igual'); assert.equal(F4[X + '_Esteira/' + FC2], sha(J[5]), 'a foto do celular ganha _2');
  assert.ok(!Object.keys(F4).some(k => k.startsWith(X + ' ')), 'nenhuma pasta nova para o código');
  assert.deepEqual((await baseLinha(p)).cadPropostas.find(x => x.id === C).fotos.map(x => x.para), ['IMAGENS/Linha/' + X + '_Esteira/' + FC2]);
  ok('L4 a pasta ' + X + '_Esteira é reaproveitada; mesmo nome com outro conteúdo ganha _2 e o original fica igual');

  // L5) conflito e ponto desativado
  const D = '20261115-9099-4-dd44', p9 = await pt('9'), p5 = await pt('5');
  await f.evaluate(async ([p9, X]) => { Store.commit({ k: 'ponto', it: { id: '9', x: +(p9.x + 3).toFixed(2), y: +(p9.y + 3).toFixed(2) } }, { silencio: true }); Store.commit({ k: 'ponto', it: { id: '5', ativo: false } }, { silencio: true });
    Store.commit({ k: 'vinculo', cod: X, ponto: '2' }, { silencio: true }); clearTimeout(Store.t); await Store.save(); }, [p9, X]);
  const PD = prop(D, '9099', { posicoes: [{ ponto: '9', de: p9, para: mais(p9, 1) }, { ponto: '5', de: p5, para: mais(p5, 1) }, { eq: X, para: { x: 50, y: 50 } }] });
  await receber(f, PD);
  await f.evaluate(k => CadProp.abrir(k), K(D)); await f.waitForSelector('#cdLinhas');
  assert.match(await linhaTxt('pos:0'), /Mudou aqui depois/); assert.match(await linhaTxt('pos:1'), /ponto desativado/); assert.match(await linhaTxt('pos:2'), /Mudou aqui depois[\s\S]*Ponto 2/);
  assert.deepEqual(await f.locator('[data-cdesc="pos:0"] option').allInnerTexts(), ['— escolha —', 'Manter o da plataforma', 'Usar o do celular']);
  assert.deepEqual(await f.locator('[data-cdesc="pos:2"] option').allInnerTexts(), ['— escolha —', 'Manter no Ponto 2', 'Mover para cá']);
  const q0 = await f.evaluate(() => { window.__n = 0; const o = Store.commit; window.__cO = o; Store.commit = function (...a) { __n++; return o.apply(this, a); }; return Store.queue.length; });
  await f.click('#cdAprovar'); await f.waitForFunction(() => /Escolha/.test(document.getElementById('cdRes').innerText));
  assert.deepEqual(await f.evaluate(() => [__n, Store.queue.length]), [0, q0], 'sem escolha nada entra');
  await f.selectOption('[data-cdesc="pos:0"]', 'celular'); await f.selectOption('[data-cdesc="pos:2"]', 'plataforma');
  await f.click('#cdAprovar'); await f.waitForFunction(() => /Gravado/.test(document.getElementById('cdRes').innerText), null, { timeout: 30000 });
  await f.evaluate(() => { Store.commit = __cO; });
  b = await baseLinha(p);
  assert.deepEqual([+naBase(b, '9').x, +naBase(b, '9').y], [PD.mudancas.posicoes[0].para.x, PD.mudancas.posicoes[0].para.y], '"Usar o do celular" aplica');
  assert.deepEqual(comEq(b, X), ['2'], '"Manter" deixa o equipamento onde está'); assert.ok(!naBase(b, 'pc-' + D + '-' + X));
  assert.deepEqual([naBase(b, '5').ativo, naBase(b, '5').x], [false, undefined], 'o ponto desativado fica de fora');
  assert.deepEqual(b.cadPropostas.find(x => x.id === D).n, { posicoes: 1, pinos: 0, fotos: 0 });
  await f.evaluate(() => document.querySelector('[data-cdfecha]').click());
  ok('L5 conflito pede escolha ("Manter o da plataforma / Usar o do celular", "Manter no Ponto / Mover para cá"); sem escolha nada entra; ponto desativado fica de fora');

  // L6) sem permissão para configurar
  const G = '20261115-9099-5-ee55', FG = X + '_Tray_20261115_02.jpg', p11 = await pt('11');
  const PG = prop(G, '9099', { posicoes: [{ ponto: '11', de: p11, para: mais(p11, 1) }], fotos: [foto(FG, X, J[6])] });
  await receber(f, PG, { [FG]: J[6] });
  const F6 = await arquivos(p), b6 = await baseLinha(p);
  const r6 = await f.evaluate(async id => { window.__p = window.vacPodeAqui; window.vacPodeAqui = fn => fn !== 'configurar'; App.tab = 'config'; render();
    const bt = document.getElementById('cadProp'), q = Store.queue.length, it = vacCelCaixa.lista('cd').find(i => i.p.id === id), r = await CadProp.aplicar(it.p, it, {});
    const D2 = clone(Store.data), ap = [applyOp(D2, { k: 'cadProp', it: { id }, cadProp: id }), applyOp(D2, { k: 'ponto', it: { id: '11', x: 1, y: 1 }, cadProp: id })];
    return { dis: bt.disabled, r, fila: Store.queue.length - q, ap, tem: (D2.cadPropostas || []).some(x => x.id === id), x11: D2.pontos.find(p => p.id === '11')?.x }; }, G);
  assert.deepEqual(r6, { dis: true, r: false, fila: 0, ap: [false, false], tem: false, x11: naBase(b6, '11')?.x });
  // op da proposta na fila de quem não pode configurar: não é aplicada na gravação nem entra na auditoria
  await f.evaluate(async id => { Store.commit({ k: 'cadProp', it: { id }, cadProp: id }, { silencio: true }); clearTimeout(Store.t); await Store.save(); }, G);
  b = await baseLinha(p); assert.ok(!b.cadPropostas.some(x => x.id === G)); assert.ok(!b.auditoria.some(a => a.ref === G), 'fora da auditoria');
  assert.deepEqual(await arquivos(p), F6, 'nenhum arquivo'); assert.equal((await item(G)).st, 'pendente');
  await f.evaluate(() => { window.vacPodeAqui = window.__p; const L = Store.queue.filter(o => o.k === 'cadProp'); Store.queue = Store.queue.filter(o => !L.includes(o)); Store.fila.esquecer(L.map(o => o.qid)); Store.cache(); });
  ok('L6 sem "configurar": botão desabilitado; aplicar forçado recusa sem op e sem arquivo; applyOp recusa; a fila não grava a op');
  // L7) foto trocada na pasta depois da aprovação: Arquivar e limpar
  const dest = k => cod + ' Esteira-2/' + cod + '_Esteira-2_20261115_0' + k + '.jpg';
  await poe(p, cod + ' Esteira-2', cod + '_Esteira-2_20261115_02.jpg', J[6]);   // outro computador gravou por cima da foto 2
  await propostas(p, f, `#cdArq [data-cdarq="${K(A)}"]`);
  await f.evaluate(k => document.querySelector(`[data-cdarq="${k}"]`).click(), K(A));
  await f.waitForFunction(() => /trocada/.test(document.getElementById('cdArqRes').innerText), null, { timeout: 30000 });
  const t7 = await f.locator('#cdArqRes').innerText();
  assert.match(t7, new RegExp(FN(2).replace(/\./g, '\\.') + '[\\s\\S]*trocada[\\s\\S]*_02_2\\.jpg'), t7);
  F = await arquivos(p);
  assert.equal(F[dest(2)], sha(J[6]), 'o arquivo do outro computador fica'); assert.equal(F[dest(2).replace('.jpg', '_2.jpg')], sha(J[1]), 'a foto do celular volta como _2');
  b = await baseLinha(p); let f2 = b.cadPropostas.find(x => x.id === A).fotos[1];
  assert.deepEqual([f2.para, f2.sha256, f2.trocas.map(t => t.antes)], ['IMAGENS/Linha/' + dest(2).replace('.jpg', '_2.jpg'), sha(J[1]), ['IMAGENS/Linha/' + dest(2)]], 'o nome novo fica gravado');
  assert.deepEqual(await f.evaluate(id => vacCelArq.nomes(id), A), [FN(2)], 'as conferidas saem; a trocada fica no navegador');
  I = await item(A); assert.equal(I.arquivado, undefined, 'o item fica');
  const r7 = await f.evaluate(async k => { const r = await CadProp.arquivar(k); return { estado: r.estado, ok: r.ok }; }, K(A));
  assert.deepEqual(r7, { estado: 'arquivado', ok: 1 });
  assert.deepEqual(await f.evaluate(id => vacCelArq.nomes(id), A), []); I = await item(A); assert.ok(I.arquivado && I.arquivado.porId === '9099', 'arquivado, pelo ID');
  assert.deepEqual(await arquivos(p), F, 'conferir de novo não grava nada');
  ok('L7 foto trocada na pasta depois da aprovação: Arquivar e limpar copia de novo como _2, grava o nome novo, avisa e mantém a cópia do navegador; na 2ª vez arquiva');
  // L8) FOTO-DUPLICADA: enquanto outra estação fecha a gravação, o arquivo some (ou fica com 0 byte) por um instante bem na conferência
  const r8 = await f.evaluate(async cor => { const P = FileSystemDirectoryHandle.prototype, F = FileSystemFileHandle.prototype, o = P.getFileHandle, g = F.getFile, R = {};
    const blob = new Blob(['foto fictícia ' + cor]), sh = await cadSha(blob), nomes = async () => { const L = [], d = await Store.sub('IMAGENS/Linha/ZZ_Some'); for await (const n of d.keys()) L.push(n); return L.sort(); };
    for (const [modo, nome] of [['some', 'ZZ_a.jpg'], ['vazio', 'ZZ_b.jpg'], ['outro', 'ZZ_c.jpg']]) { let n = 0;
      const conf = CadProp.copiar; CadProp.copiar = async function (d, ...a) { const r = await conf.call(this, d, ...a); if (!n) { n = 3; if (modo === 'outro') { const w = await (await o.call(d, r.nome)).createWritable(); await w.write('outra estação'); await w.close(); n = -1; } } return r; };
      P.getFileHandle = function (x, op) { if (modo === 'some' && x === nome && n > 1 && !(op && op.create)) { n--; return Promise.reject(new DOMException('sumiu', 'NotFoundError')); } return o.call(this, x, op); };
      F.getFile = function () { if (modo === 'vazio' && this.name === nome && n > 1) { n--; return Promise.resolve(new File([], nome)); } return g.call(this); };
      try { R[modo] = (await CadProp.copiarConferido('ZZ_Some', nome, blob, sh)).nome; } finally { CadProp.copiar = conf; P.getFileHandle = o; F.getFile = g; } }
    return { ...R, nomes: await nomes() }; }, 'azul');
  assert.deepEqual(r8, { some: 'ZZ_a.jpg', vazio: 'ZZ_b.jpg', outro: 'ZZ_c_2.jpg', nomes: ['ZZ_a.jpg', 'ZZ_b.jpg', 'ZZ_c.jpg', 'ZZ_c_2.jpg'] });
  ok('L8 o arquivo some por um instante na conferência: a foto não sai repetida; com outro conteúdo no lugar, continua ganhando _2');
  assert.deepEqual(erros, [], 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exitCode = 1; });
