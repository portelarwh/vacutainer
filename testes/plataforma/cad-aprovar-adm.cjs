// Entrega 5b · Task 3: passo 1 da proposta de cadastro do celular. A Administração cria os equipamentos novos pela fila do cadastro.
// Dados fictícios; as fotos são desenhadas em canvas no próprio teste. Prova:
//  A1 cria N1 e N2 com códigos seguidos de EqMes.proximo (N2.pai = código de N1), deixa N3 de fora ("pai não existe mais"), grava propostaCel e
//     papel 'equipamento'; "gravado" só depois de Cad.confirmar; cd.prov e cd.passo1 (pessoa pelo ID); a foto que falta é nomeada, relendo o IndexedDB;
//  A2 repetir: tudo "repetida", nenhuma op, nenhum código novo;
//  A3 a mesma N1 em outra proposta cria outro equipamento; nome igual sob o mesmo pai pede escolha e "Usar o existente" não grava no cadastro;
//  A4 quem só consulta Equipamentos: botão desabilitado com o motivo; aplicar forçado e Cad.ops recusam, nada vai para a fila;
//  A5 nenhum equipamento antigo muda; exports da Produção e das Paradas iguais; a base sem propostaCel abre como antes;
//  A6 (pasta fictícia) a fila do cadastro não gravada: "guardada neste navegador"; recarregar e repetir não duplica; com a pasta de volta, grava uma vez só;
//  A7 (duas estações) mesmo código: a segunda só descarta (regra 2), o item avisa e o passo 1 refeito pega o próximo código.
process.env.FIXTURE_ADM_EDITA = '1';   // CAD-FILA-PERM: a gravação confere o perfil de quem fez; a pessoa do teste edita de verdade os assuntos da Administração
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert/strict');
const abrirPasta = require('./pasta-ficticia.cjs');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const EM = '2026-12-02T09:00:00.000Z';
const prop = (id, porId, novos, fotos = []) => ({ a: 'linha-cadastro-proposta', v: 1, id, baseMapa: 'mapa-1', geradoEm: '2026-12-02T09:30:00.000Z', porId,
  mudancas: { posicoes: [], novos: novos.map(([prov, nome, pai]) => ({ prov, nome, pai, em: EM })), fotos } });

async function demo(browser, port) {
  const url = () => 'http://127.0.0.1:' + port + '/?demo=1';
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }), page = await ctx.newPage(), erros = [];
  page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
  await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
  await page.goto(url()); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
  // exports calculados nos quadros da Produção e das Paradas, recarregados para lerem o cadastro do momento (a demonstração fica na memória da casca)
  const exportsDe = async () => {
    const R = {};
    for (const [rota, titulo] of [['oee', 'Módulo Produção'], ['paradas', 'Módulo Paradas']]) {
      await page.evaluate(r => { location.hash = '#/' + r; }, rota);
      let f2 = await require('./quadro-pronto.cjs')(page, titulo);
      await f2.evaluate(() => location.reload()); await page.waitForTimeout(500);
      f2 = await require('./quadro-pronto.cjs')(page, titulo);
      await f2.waitForFunction(r => window.vacPagina?.pronto() && (r === 'oee' ? typeof Exports !== 'undefined' && db().productionDays.length : typeof calcExports === 'function' && Store.data), rota, { timeout: 60000 });
      R[rota] = await f2.evaluate(r => JSON.stringify(r === 'oee' ? Exports.build(db()) : calcExports(Store.data), (k, v) => k === 'geradoEm' ? undefined : v), rota);
    }
    return R;
  };
  const exp0 = await exportsDe();

  await page.evaluate(() => { location.hash = '#/importacoes'; }); await page.locator('.import-row').first().waitFor();
  await page.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
  const adm = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
  await adm.waitForSelector('#impCel', { timeout: 30000 });
  await adm.evaluate(async () => {
    localStorage.removeItem(vacCelCaixa.chave()); vacCelCaixa.sim.limpar();
    const as = (o, d = 'ver') => Object.fromEntries(ADM_ASSUNTOS.map(a => [a.id, o[a.id] || d]));
    await Cad.ops([
      { acao: 'criação', tipo: 'perfis', codigo: 'TEQP', item: { codigo: 'TEQP', nome: 'Teste equipamentos', paginaInicial: 'Portal', semSenha: true, permissoes: permDe(['ver']), assuntos: as({ equipamentos: 'editar' }), ativo: true }, motivo: 'teste' },
      { acao: 'criação', tipo: 'perfis', codigo: 'TVER', item: { codigo: 'TVER', nome: 'Teste só consulta', paginaInicial: 'Portal', semSenha: true, permissoes: permDe(['ver']), assuntos: as({}), ativo: true }, motivo: 'teste' },
      { acao: 'criação', tipo: 'usuarios', codigo: '3101', item: { codigo: '3101', nome: 'ADM Fictício', perfil: 'TEQP', paginaInicial: '(do perfil)', ativo: true }, motivo: 'teste' },
      { acao: 'criação', tipo: 'usuarios', codigo: '3102', item: { codigo: '3102', nome: 'Consulta Fictícia', perfil: 'TVER', paginaInicial: '(do perfil)', ativo: true }, motivo: 'teste' }]);
    localStorage.setItem('vac.userId', '3101'); localStorage.setItem('vac.user', 'ADM Fictício'); ImpCel.msg = ''; App.render();
  });
  assert.equal(await adm.evaluate(() => Cad.podeEditarAssunto('equipamentos', true)), true, 'o perfil TEQP edita Equipamentos');

  const jpg = Buffer.from(await adm.evaluate(() => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'); g.fillStyle = '#2f6fe0'; g.fillRect(0, 0, 320, 240); return c.toDataURL('image/jpeg', 0.7).split(',')[1]; }), 'base64');
  const foto = (nome, eq) => ({ nome, eq, w: 320, h: 240, bytes: jpg.length, sha256: sha(jpg), marcas: [], em: EM });
  const F1 = 'N1_Esteira-2_20261202_01.jpg', F2 = 'EQ10_Tray-Loader_20261202_01.jpg';
  const A = '20261202-3101-1-ab12', PA = prop(A, '3101', [['N1', 'Esteira 2', 'EQ10'], ['N2', 'Motor da esteira', 'N1'], ['N3', 'Bomba', 'EQ99']], [foto(F1, 'N1'), foto(F2, 'EQ10')]);
  await adm.setInputFiles('#icArq', [{ name: 'proposta.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(PA)) }, ...[F1, F2].map(name => ({ name, mimeType: 'image/jpeg', buffer: jpg }))]);
  await adm.waitForFunction(() => document.getElementById('icRes').innerText.trim());
  // a foto F1 some do IndexedDB (despejo de memória): o item ainda a lista como recebida
  await adm.evaluate(([id, n]) => vacCelArq.op('readwrite', s => s.delete(id + '/' + n)), [A, F1]);
  const item = id => adm.evaluate(id => { const i = vacCelCaixa.lista('cd').find(i => i.p.id === id); return i && JSON.parse(JSON.stringify(i)); }, id);
  assert.deepEqual((await item(A)).faltam, [], 'a lista do item diz que nada falta');

  const antes = await adm.evaluate(() => ({ eqs: JSON.stringify(Cad.D.equipamentos), n: Cad.D.equipamentos.length, prox: EqMes.proximo(Cad.D, []), semCampo: !JSON.stringify(Cad.base).includes('propostaCel'), valida: cadValida(Cad.base), prob: cadProblemas(Cad.D).length }));
  assert.equal(antes.prox, 'EQ14'); assert.ok(antes.semCampo, 'a base da demonstração não tem propostaCel'); assert.deepEqual(antes.valida, []);

  // A1) passo 1 pelo botão da caixa
  const K = k => 'linha-cadastro-proposta:' + k;
  await adm.evaluate(() => { App.render(); });
  await adm.click(`[data-iccad="${K(A)}"]`); await adm.waitForSelector('#cp1Tab');
  const linha = prov => adm.locator(`#cp1Tab tr[data-prov="${prov}"]`).innerText();
  assert.match(await linha('N1'), /Esteira 2[\s\S]*EQ10[\s\S]*Novo/i);
  assert.match(await linha('N2'), /Motor da esteira[\s\S]*N1/);
  assert.match(await linha('N3'), /pai não existe mais/);
  const fotosTxt = await adm.locator('#cp1Fotos').innerText();
  assert.match(fotosTxt, new RegExp('falta a foto ' + F1.replace(/\./g, '\\.')), 'a foto que sumiu do IndexedDB é nomeada');
  assert.doesNotMatch(fotosTxt, new RegExp(F2.replace(/\./g, '\\.')), 'a foto guardada não aparece como faltando');
  await adm.evaluate(() => { const o = Cad.confirmar; window.__conf = []; Cad.confirmar = async function (...a) { __conf.push({ antes: document.getElementById('cp1Res').innerText }); const r = await o.apply(this, a); __conf.at(-1).r = r; __conf.at(-1).logo = document.getElementById('cp1Res').innerText; return r; }; });
  await adm.click('#cp1Ok'); await adm.waitForFunction(() => /Gravado/.test(document.getElementById('cp1Res').innerText), null, { timeout: 15000 });
  const conf = await adm.evaluate(() => __conf);
  assert.equal(conf.length, 1); assert.equal(conf[0].r, 'gravado');
  assert.doesNotMatch(conf[0].antes + ' ' + conf[0].logo, /gravad/i, '"gravado" só depois de Cad.confirmar devolver');
  const res1 = await adm.locator('#cp1Res').innerText();
  assert.match(res1, /N1 → EQ14[\s\S]*N2 → EQ15/); assert.match(res1, /N3[\s\S]*pai não existe mais/);
  const D1 = await adm.evaluate(() => ({ n: Cad.D.equipamentos.length, base: Cad.base.equipamentos.filter(e => e.propostaCel).map(e => JSON.parse(JSON.stringify(e))), fila: Cad.fila.length, aud: Cad.base.auditoria.filter(a => /proposta do celular/.test(a.origem || '')).map(a => [a.codigo, a.origem]) }));
  assert.equal(D1.n, antes.n + 2); assert.equal(D1.fila, 0);
  const [e14, e15] = D1.base;
  assert.deepEqual(e14, { codigo: 'EQ14', nome: 'Esteira 2', pai: 'EQ10', linha: 'VAC', posicao: null, tipo: 'equipamento', papel: 'equipamento', categoria: 'linha', fabricante: null, modelo: null, numeroSerie: null, ano: null, dados: {}, foto: null, documentos: [], ativo: true, propostaCel: { id: A, prov: 'N1' } });
  assert.equal(e15.codigo, 'EQ15'); assert.equal(e15.pai, 'EQ14', 'N2.pai = código de N1'); assert.deepEqual(e15.propostaCel, { id: A, prov: 'N2' }); assert.equal(e15.papel, 'equipamento');
  assert.deepEqual(D1.aud, [['EQ14', 'proposta do celular ' + A], ['EQ15', 'proposta do celular ' + A]]);
  let I = await item(A);
  assert.deepEqual(I.prov, { N1: 'EQ14', N2: 'EQ15' }); assert.equal(I.passo1.porId, '3101'); assert.equal(I.passo1.por, 'ADM Fictício'); assert.ok(I.passo1.em);
  assert.deepEqual(I.passo1.fora, [{ prov: 'N3', nome: 'Bomba', motivo: 'pai não existe mais' }]);
  assert.equal(I.st, 'pendente', 'a proposta segue pendente até o passo 2');
  await adm.evaluate(() => Modal.close(true));
  ok('A1 cria N1 e N2 (EQ14, EQ15, N2.pai = EQ14), N3 fica de fora; "gravado" só depois de Cad.confirmar; cd.prov e passo1 pelo ID; falta a foto nomeada');

  // A2) de novo: tudo repetida, nada na fila, nenhum código novo
  const an2 = await adm.evaluate(id => CadPasso1.analisar(vacCelCaixa.lista('cd').find(i => i.p.id === id).p, Cad.D).map(r => [r.prov, r.estado, r.cod || null]), A);
  assert.deepEqual(an2, [['N1', 'repetida', 'EQ14'], ['N2', 'repetida', 'EQ15'], ['N3', 'ausente', null]]);
  await adm.evaluate(() => { const o = Cad.ops; window.__ops = 0; Cad.ops = function (L) { __ops += L.length; return o.call(this, L); }; });
  await adm.click(`[data-iccad="${K(A)}"]`); await adm.waitForSelector('#cp1Tab');
  assert.match(await linha('N1'), /Já criado[\s\S]*EQ14/i);
  await adm.click('#cp1Ok'); await adm.waitForFunction(() => document.getElementById('cp1Res').innerText.trim() && !/Enviando/.test(document.getElementById('cp1Res').innerText));
  assert.match(await adm.locator('#cp1Res').innerText(), /Nada novo a criar/);
  assert.deepEqual(await adm.evaluate(() => [__ops, Cad.D.equipamentos.length, EqMes.proximo(Cad.D, []), Cad.fila.length]), [0, antes.n + 2, 'EQ16', 0]);
  await adm.evaluate(() => Modal.close(true));
  ok('A2 repetir o passo 1: tudo repetida, nenhuma op e nenhum código novo');

  // A3) a mesma N1 em outra proposta cria outro; nome igual sob o mesmo pai pede escolha e "Usar o existente" não grava
  const B = '20261202-3101-2-cd34', C = '20261202-3101-3-ef56';
  await adm.evaluate(([b, c]) => { vacCelCaixa.receber(b); vacCelCaixa.receber(c); App.render(); },
    [prop(B, '3101', [['N1', 'Bomba de vácuo', 'EQ10']]), prop(C, '3101', [['N1', 'esteira  2', 'EQ10'], ['N2', 'Sensor', 'N1'], ['N3', 'motor da esteira', 'N1']])]);
  await adm.click(`[data-iccad="${K(B)}"]`); await adm.waitForSelector('#cp1Tab'); await adm.click('#cp1Ok');
  await adm.waitForFunction(() => /Gravado/.test(document.getElementById('cp1Res').innerText));
  assert.deepEqual((await item(B)).prov, { N1: 'EQ16' });
  assert.deepEqual(await adm.evaluate(b => Cad.D.equipamentos.find(e => e.codigo === 'EQ16').propostaCel, B), { id: B, prov: 'N1' });
  await adm.evaluate(() => Modal.close(true));
  const an3 = await adm.evaluate(id => CadPasso1.analisar(vacCelCaixa.lista('cd').find(i => i.p.id === id).p, Cad.D), C);
  assert.equal(an3[0].estado, 'ok'); assert.deepEqual(an3[0].parecido, { codigo: 'EQ14', nome: 'Esteira 2' });
  await adm.evaluate(() => { __ops = 0; });
  const rev3 = await adm.evaluate(() => Cad.base.rev);
  await adm.click(`[data-iccad="${K(C)}"]`); await adm.waitForSelector('#cp1Tab');
  assert.match(await linha('N1'), /Nome igual[\s\S]*EQ14/i);
  await adm.click('#cp1Ok'); await adm.waitForFunction(() => /Escolha/.test(document.getElementById('cp1Res').innerText));
  assert.equal(await adm.evaluate(() => __ops), 0, 'sem escolha nada é aplicado');
  // N1 resolvido para o existente EQ14: o filho N3 tem nome igual ao filho EQ15 dele e passa a pedir escolha (a tabela é refeita)
  await adm.selectOption('[data-cp1esc="N1"]', 'EQ14'); await adm.waitForSelector('[data-cp1esc="N3"]', { timeout: 5000 });
  assert.match(await linha('N3'), /Nome igual[\s\S]*EQ15/i);
  await adm.click('#cp1Ok'); await adm.waitForFunction(() => /Escolha[\s\S]*N3/.test(document.getElementById('cp1Res').innerText));
  assert.equal(await adm.evaluate(() => __ops), 0, 'filho com nome igual sob o existente: nada aplicado sem escolha');
  await adm.selectOption('[data-cp1esc="N3"]', 'EQ15'); await adm.click('#cp1Ok');
  await adm.waitForFunction(() => /Gravado/.test(document.getElementById('cp1Res').innerText));
  I = await item(C);
  assert.equal(I.prov.N1, 'EQ14', 'cd.prov.N1 = o existente'); assert.deepEqual(I.usar, { N1: 'EQ14', N3: 'EQ15' });
  assert.equal(I.prov.N2, 'EQ17', 'o filho de N1 vai para o existente'); assert.equal(I.prov.N3, 'EQ15', 'o filho igual usa o existente');
  assert.deepEqual(await adm.evaluate(() => [__ops, Cad.D.equipamentos.find(e => e.codigo === 'EQ17').pai, Cad.D.equipamentos.find(e => e.codigo === 'EQ14').propostaCel.id]), [1, 'EQ14', A], 'só o filho é gravado; o existente não muda');
  assert.equal(await adm.evaluate(() => Cad.base.rev), rev3 + 1);
  await adm.evaluate(() => Modal.close(true));
  // escolhido "Usar o existente" e nada mais a criar: nada vai ao cadastro
  const E = '20261202-3101-4-gh78';
  await adm.evaluate(e => { vacCelCaixa.receber(e); App.render(); }, prop(E, '3101', [['N1', 'Esteira 2', 'EQ10']]));
  const r3 = await adm.evaluate(async e => { __ops = 0; const rev = Cad.base.rev, r = await CadPasso1.aplicar(vacCelCaixa.lista('cd').find(i => i.p.id === e).p, { N1: 'EQ14' }); return { estado: r.estado, ops: __ops, rev: Cad.base.rev - rev, it: vacCelCaixa.lista('cd').find(i => i.p.id === e).prov }; }, E);
  assert.deepEqual(r3, { estado: 'gravado', ops: 0, rev: 0, it: { N1: 'EQ14' } });
  // escolha guardada que aponta para um existente desativado depois não vale mais
  assert.equal(await adm.evaluate(e => { const D2 = clone(Cad.D); D2.equipamentos.find(x => x.codigo === 'EQ14').ativo = false; return CadPasso1.analisar(vacCelCaixa.lista('cd').find(i => i.p.id === e).p, D2, { N1: 'EQ14' })[0].estado; }, E), 'ok');
  // dois novos com o mesmo nome sob o mesmo pai, na mesma proposta: o segundo pede escolha; "o mesmo de N1" não cria outro
  const Fp = '20261202-3101-6-kl12';
  const r5 = await adm.evaluate(async f => { vacCelCaixa.receber(f); const P = vacCelCaixa.lista('cd').find(i => i.p.id === f.id).p, a = await CadPasso1.aplicar(P, {}); __ops = 0; const b = await CadPasso1.aplicar(P, { N2: 'N1' });
    return { a: [a.estado, a.falta], b: b.estado, ops: __ops, prov: b.prov }; }, prop(Fp, '3101', [['N1', 'Filtro', 'EQ12'], ['N2', 'filtro', 'EQ12']]));
  assert.deepEqual(r5, { a: ['escolha', ['N2']], b: 'gravado', ops: 1, prov: { N1: 'EQ18', N2: 'EQ18' } });
  ok('A3 a mesma N1 em outra proposta cria EQ16; nome igual pede escolha; "Usar o existente" só põe o código em cd.prov');

  // AUTOR-ESPERA: a pessoa da sessão muda enquanto a pasta grava: o passo 1, já pedido, fica no nome de quem clicou
  const r6 = await adm.evaluate(async f => { vacCelCaixa.receber(f); const c = Cad.confirmar; Cad.confirmar = async function (...a) { const r = await c.apply(this, a); localStorage.setItem('vac.userId', '3102'); return r; };
    try { const r = await CadPasso1.aplicar(f, {}); return [r.estado, vacCelCaixa.lista('cd').find(i => i.p.id === f.id).passo1]; } finally { Cad.confirmar = c; localStorage.setItem('vac.userId', '3101'); } }, prop('20261202-3101-7-mn34', '3101', [['N1', 'Quadro de teste', 'EQ11']]));
  assert.equal(r6[0], 'gravado'); assert.equal(r6[1].porId, '3101'); assert.equal(r6[1].por, 'ADM Fictício'); ok('A3b a pessoa muda durante a gravação: o passo 1 fica no nome de quem clicou');

  // A4) quem só consulta Equipamentos
  const G = '20261202-3101-5-ij90', PG = prop(G, '3101', [['N1', 'Painel', 'EQ11']]);
  await adm.evaluate(g => { vacCelCaixa.receber(g); localStorage.setItem('vac.userId', '3102'); localStorage.setItem('vac.user', 'Consulta Fictícia'); App.render(); }, PG);
  const bt = adm.locator(`[data-iccad="${K(G)}"]`);
  assert.equal(await bt.isDisabled(), true, 'botão desabilitado');
  assert.match(await adm.locator(`#icTab tr[data-k="${K(G)}"]`).innerText(), /só consulta/, 'com o motivo');
  const r4 = await adm.evaluate(async g => { const f0 = Cad.fila.length, n0 = Cad.D.equipamentos.length; __ops = 0;
    const r = await CadPasso1.aplicar(g, {}); const direto = Cad.ops(CadPasso1.plano(g, {}, Cad.D).ops);
    return { estado: r.estado, direto, fila: Cad.fila.length - f0, n: Cad.D.equipamentos.length - n0, prov: vacCelCaixa.lista('cd').find(i => i.p.id === g.id).prov || null }; }, PG);
  assert.deepEqual(r4, { estado: 'recusado', direto: false, fila: 0, n: 0, prov: null });
  await adm.evaluate(() => { localStorage.setItem('vac.userId', '3101'); localStorage.setItem('vac.user', 'ADM Fictício'); App.render(); });
  ok('A4 quem só consulta: botão desabilitado com o motivo; aplicar forçado e Cad.ops recusam; nada na fila');

  // A5) regra 2 e números: os antigos não mudam; exports iguais; base com propostaCel valida e não acusa problema novo
  const depois = await adm.evaluate(n => ({ eqs: JSON.stringify(Cad.D.equipamentos.slice(0, n)), valida: cadValida(Cad.base), prob: cadProblemas(Cad.D).length, ver: Cad.base.schemaVersion }), antes.n);
  assert.equal(depois.eqs, antes.eqs, 'nenhum equipamento existente mudou');
  assert.deepEqual(depois.valida, []); assert.equal(depois.prob, antes.prob, 'propostaCel não gera problema no cadastro'); assert.equal(depois.ver, 3, 'schemaVersion igual');
  const exp1 = await exportsDe();
  // o único acréscimo permitido: os equipamentos novos aparecem como itens próprios (lista do cadastro e estados por equipamento); o resto é igual
  const NOVOS = new Set(['EQ14', 'EQ15', 'EQ16', 'EQ17', 'EQ18', 'EQ19']), tira = v => Array.isArray(v) ? v.filter(x => !(x && typeof x === 'object' && (NOVOS.has(x.codigo) || NOVOS.has(x.equipamento)))).map(tira) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tira(x)])) : v;
  assert.notEqual(exp1.oee, exp0.oee, 'os novos aparecem no export da Produção');
  assert.equal(JSON.stringify(tira(JSON.parse(exp1.oee))), JSON.stringify(tira(JSON.parse(exp0.oee))), 'exports da Produção iguais, fora os itens dos equipamentos novos');
  assert.equal(exp1.paradas, exp0.paradas, 'exports das Paradas iguais');
  assert.deepEqual(erros, []);
  ok('A5 nenhum equipamento antigo muda; exports da Produção e das Paradas iguais; base com propostaCel valida, sem problema novo');
  await ctx.close();
}

async function pasta() {
  await abrirPasta('portal', 'Módulo Administração', async (f, p, erros) => {
    p.removeAllListeners('dialog'); p.on('dialog', d => d.accept());
    // pasta fora só para o cadastro, também depois de recarregar
    const fora = () => { if (FileSystemFileHandle.prototype.__fora) return; const o = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.__fora = 1; FileSystemFileHandle.prototype.createWritable = function (...a) { if (this.name === 'vacutainer-cadastros.json' && sessionStorage.getItem('teste.fora') === '1') return Promise.reject(new DOMException('pasta fora (teste)', 'NotAllowedError')); return o.apply(this, a); }; };
    await p.context().addInitScript(fora);
    // stubs de permissão nesta parte: aqui se prova a retomada pela fila; a permissão real é provada em A4 (demonstração)
    const prepara = async f => {
      await f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 });
      await f.evaluate(fora);
      await f.evaluate(() => { Cad.podeEditarAssunto = s => Cad.podeEditar(typeof s === 'boolean' ? s : true); Cad.nivelAssunto = () => 'editar'; Lock.ok = () => true; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); });
    };
    await prepara(f);
    const ler = () => p.evaluate(async () => JSON.parse(await (await (await fixtureDir.getFileHandle('vacutainer-cadastros.json')).getFile()).text()));
    const c0 = await ler();
    assert.ok(!JSON.stringify(c0).includes('propostaCel'), 'cadastro da pasta sem propostaCel');
    assert.deepEqual(await f.evaluate(() => [Cad.fonte, Cad.err, Cad.podeEditar(true)]), ['pasta', '', true], 'a base sem propostaCel abre como antes');
    const pai = c0.equipamentos.find(e => e.ativo !== false && e.tipo !== 'linha' && e.codigo !== 'LINHA').codigo;
    const H = '20261115-9099-1-zz11', PH = prop(H, '9099', [['N1', 'Esteira fictícia', pai], ['N2', 'Motor fictício', 'N1']]);
    await f.evaluate(h => vacCelCaixa.receber(h), PH);
    const prox = await f.evaluate(() => EqMes.proximo(Cad.D, [])), n0 = c0.equipamentos.length;
    await p.evaluate(() => sessionStorage.setItem('teste.fora', '1'));
    await f.evaluate(k => CadPasso1.abrir(k), 'linha-cadastro-proposta:' + H); await f.waitForSelector('#cp1Tab');
    await f.click('#cp1Ok'); await f.waitForFunction(() => document.getElementById('cp1Res').innerText.trim() && !/Enviando/.test(document.getElementById('cp1Res').innerText), null, { timeout: 20000 });
    const t1 = await f.locator('#cp1Res').innerText();
    assert.match(t1, /guardada neste navegador/i); assert.doesNotMatch(t1, /Gravado/);
    let st = await f.evaluate(h => ({ fila: Cad.fila.length, it: vacCelCaixa.lista('cd').find(i => i.p.id === h) }), H);
    assert.equal(st.fila, 2); assert.equal(st.it.passo1, undefined, 'passo 1 não fica como feito'); assert.equal((await ler()).rev, c0.rev, 'nada foi gravado na pasta');

    // recarregar (fora da Administração, como em cad-perdidas-24h) com a pasta ainda fora
    await p.evaluate(() => { location.hash = '#/oee'; }); await p.waitForTimeout(500); await p.reload();
    await p.evaluate(async () => { window.fixtureDir = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); });
    await p.locator('.folder-info strong').filter({ hasText: 'Somente-Ficticio' }).waitFor(); await p.waitForTimeout(1500);
    await p.evaluate(() => { location.hash = '#/portal'; });
    f = await require('./quadro-pronto.cjs')(p, 'Módulo Administração'); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await prepara(f);
    await f.waitForFunction(() => Cad.fila.length === 2, null, { timeout: 15000 }); await f.evaluate(() => vacCelCaixa.pronto());   // a caixa é lida do IndexedDB
    const an = await f.evaluate(h => CadPasso1.analisar(vacCelCaixa.lista('cd').find(i => i.p.id === h).p, Cad.D).map(r => [r.prov, r.estado, r.cod || null]), H);
    const n2 = 'EQ' + String(+prox.slice(2) + 1).padStart(2, '0');
    assert.deepEqual(an, [['N1', 'repetida', prox], ['N2', 'repetida', n2]], 'repetida pelas ops da fila (Cad.D recomposto)');
    await f.evaluate(() => { const o = Cad.ops; window.__ops = 0; Cad.ops = function (L) { __ops += L.length; return o.call(this, L); }; });
    await f.evaluate(k => CadPasso1.abrir(k), 'linha-cadastro-proposta:' + H); await f.waitForSelector('#cp1Tab');
    await f.click('#cp1Ok'); await f.waitForFunction(() => document.getElementById('cp1Res').innerText.trim() && !/Enviando/.test(document.getElementById('cp1Res').innerText));
    assert.match(await f.locator('#cp1Res').innerText(), /ainda na fila deste navegador/);
    assert.deepEqual(await f.evaluate(() => [__ops, Cad.fila.length, EqMes.proximo(Cad.D, [])]), [0, 2, 'EQ' + String(+prox.slice(2) + 2).padStart(2, '0')], 'sem código em dobro');
    await f.evaluate(() => Modal.close(true));

    // a pasta volta: a fila grava uma vez; repetir conclui o passo 1
    await p.evaluate(() => sessionStorage.removeItem('teste.fora'));
    await f.evaluate(async () => { while (Cad.gravando) await new Promise(r => setTimeout(r, 20)); await Cad.gravar(); });
    await f.waitForFunction(() => !Cad.fila.length && !Cad.gravando, null, { timeout: 15000 });
    await f.evaluate(k => CadPasso1.abrir(k), 'linha-cadastro-proposta:' + H); await f.waitForSelector('#cp1Tab'); await f.click('#cp1Ok');
    await f.waitForFunction(() => /Passo 1 gravado/.test(document.getElementById('cp1Res').innerText));
    const c1 = await ler(), meus = c1.equipamentos.filter(e => e.propostaCel && e.propostaCel.id === H);
    assert.equal(c1.equipamentos.length, n0 + 2); assert.deepEqual(meus.map(e => [e.codigo, e.propostaCel.prov, e.pai]), [[prox, 'N1', pai], [n2, 'N2', prox]]);
    st = await f.evaluate(h => vacCelCaixa.lista('cd').find(i => i.p.id === h), H);
    assert.deepEqual(st.prov, { N1: prox, N2: n2 }); assert.equal(st.passo1.porId, '9099');
    // a base com propostaCel lida de novo da pasta abre normal e o campo fica numa edição comum
    await f.evaluate(() => Modal.close(true));
    const rl = await f.evaluate(async c => { Cad.mod = 0; await Cad.ler(); const r = await Cad.confirmar(Cad.op({ acao: 'edição', tipo: 'equipamentos', codigo: c, mudancas: { nome: { antes: 'Esteira fictícia', depois: 'Esteira fictícia A' } }, motivo: 'teste' }), 'ok');
      return [Cad.fonte, Cad.err, Cad.formato, r]; }, prox);
    assert.deepEqual(rl, ['pasta', '', '', 'gravado']);
    const c2 = await ler(); assert.deepEqual(c2.equipamentos.find(e => e.codigo === prox).propostaCel, { id: H, prov: 'N1' }, 'edição comum mantém propostaCel');
    assert.equal(c2.schemaVersion, c0.schemaVersion);
    // "Usar o existente" com a fila ainda sem a pasta: a escolha fica no item e vale depois de recarregar
    const J = '20261115-9099-2-zz22', PJ = prop(J, '9099', [['N1', 'Esteira fictícia A', pai], ['N2', 'Peça fictícia', 'N1']]);
    await p.evaluate(() => sessionStorage.setItem('teste.fora', '1'));
    const rj = await f.evaluate(async ([j, c]) => { vacCelCaixa.receber(j); const r = await CadPasso1.aplicar(j, { N1: c }); return [r.estado, vacCelCaixa.lista('cd').find(i => i.p.id === j.id).usar || null]; }, [PJ, prox]);
    assert.deepEqual(rj, ['fila', { N1: prox }]);
    await p.evaluate(() => sessionStorage.removeItem('teste.fora'));
    await f.evaluate(async () => { while (Cad.gravando) await new Promise(r => setTimeout(r, 20)); await Cad.gravar(); });
    assert.deepEqual(await f.evaluate(j => CadPasso1.analisar(j, Cad.D, vacCelCaixa.lista('cd').find(i => i.p.id === j.id).usar).map(r => [r.prov, r.estado]), PJ), [['N1', 'repetida'], ['N2', 'repetida']]);
    assert.deepEqual(erros.filter(e => !/pasta fora/.test(e)), []);
    ok('A6 fila não gravada: "guardada neste navegador"; recarregar e repetir = repetida, sem código em dobro; a pasta volta e grava uma vez só');
  });
}

// Regra 2 com duas estações: as duas fazem o passo 1 e calculam o mesmo código. A segunda só pode descartar; o equipamento da outra não muda.
async function duasEstacoes() {
  await require('./duas-estacoes.cjs')('portal', 'Módulo Administração', async (A, B) => {
    for (const x of [A, B]) {
      await x.f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 }); await x.p.waitForTimeout(1200);
      await x.f.evaluate(() => { Cad.podeEditar = () => true; Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar'; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); window.__lerOrig = Cad.ler; });
    }
    const ler = () => A.p.evaluate(() => __ler('vacutainer-cadastros.json')), c0 = await ler();
    const pai = c0.equipamentos.find(e => e.ativo !== false && e.tipo !== 'linha' && e.codigo !== 'LINHA').codigo, n0 = c0.equipamentos.length;
    const PA = prop('20261115-9099-1-aa11', '9099', [['N1', 'Esteira da estação A', pai], ['N2', 'Motor da estação A', 'N1']]);
    const PB = prop('20261115-9089-1-bb22', '9089', [['N1', 'Esteira da estação B', pai], ['N2', 'Motor da estação B', 'N1']]);
    await A.f.evaluate(x => vacCelCaixa.receber(x), PA); await B.f.evaluate(x => { vacCelCaixa.receber(x); Cad.ler = async () => false; }, PB);   // B ainda não viu a gravação de A
    const ra = await A.f.evaluate(x => CadPasso1.aplicar(x).then(r => [r.estado, r.prov]), PA);
    assert.equal(ra[0], 'gravado'); const [c1, c2] = [ra[1].N1, ra[1].N2], dA = (await ler()).equipamentos.find(e => e.codigo === c1);
    assert.equal(await B.f.evaluate(() => EqMes.proximo(Cad.D, [])), c1, 'B calcula o mesmo código');
    assert.equal(await B.f.evaluate(x => CadPasso1.aplicar(x).then(r => r.estado), PB), 'conflito');
    await B.f.waitForSelector('#coreModal [data-cd]');
    const card = await B.f.evaluate(() => ({ ca: document.querySelectorAll('#coreModal [data-ca]').length, cd: document.querySelectorAll('#coreModal [data-cd]').length, txt: document.querySelector('#coreModal').innerText }));
    assert.equal(card.ca, 0, 'sem "Aplicar a minha" para o passo 1'); assert.ok(card.cd >= 1); assert.match(card.txt, /passo 1 só cria/);
    await B.f.click('#coreModal [data-cd]'); await B.f.waitForFunction(() => !document.querySelector('#coreModal.on') && !Cad.gravando && Cad.status === 'salvo' && !Cad.fila.length, null, { timeout: 15000 });
    let c = await ler();
    assert.deepEqual(c.equipamentos.find(e => e.codigo === c1), dA, 'o equipamento da estação A não muda');
    assert.equal(c.equipamentos.length, n0 + 2, 'nada da proposta de B foi gravado'); assert.ok(!c.equipamentos.some(e => e.propostaCel && e.propostaCel.id === PB.id));
    const itB = await B.f.evaluate(id => vacCelCaixa.lista('cd').find(i => i.p.id === id), PB.id);
    assert.match(itB.aviso, new RegExp('O código ' + c1 + ' já é de outro equipamento[\\s\\S]*passo 1 de novo')); assert.equal(itB.passo1, undefined);
    assert.match(await B.f.evaluate(i => CadPasso1.botao(i), itB), /data-iccadav/, 'a linha da caixa mostra o aviso');
    // refazer o passo 1 em B pega os códigos seguintes e tira o aviso
    const rb = await B.f.evaluate(async x => { Cad.ler = __lerOrig; Cad.mod = 0; await Cad.ler(); const r = await CadPasso1.aplicar(x); return [r.estado, r.prov, vacCelCaixa.lista('cd').find(i => i.p.id === x.id).aviso]; }, PB);
    const prox = k => 'EQ' + String(+c2.slice(2) + k).padStart(2, '0');
    assert.deepEqual(rb, ['gravado', { N1: prox(1), N2: prox(2) }, null]);
    c = await ler(); assert.deepEqual(c.equipamentos.find(e => e.codigo === c1), dA); assert.equal(c.equipamentos.find(e => e.codigo === prox(2)).pai, prox(1));
    // outra op do Portal com o mesmo conflito continua com "Aplicar a minha"
    const op = n => ({ acao: 'criação', tipo: 'equipamentos', codigo: 'EQ90', item: { codigo: 'EQ90', nome: n, tipo: 'equipamento', ativo: true }, motivo: 'teste', origem: 'teste' });
    await B.f.evaluate(() => { Cad.ler = async () => false; });
    assert.equal(await A.f.evaluate(o => Cad.confirmar(Cad.op(o), 'ok'), op('Equipamento fictício A')), 'gravado');
    assert.equal(await B.f.evaluate(o => Cad.confirmar(Cad.op(o), 'ok'), op('Equipamento fictício B')), 'conflito');
    await B.f.waitForSelector('#coreModal [data-cd]');
    assert.equal(await B.f.locator('#coreModal [data-ca]').count(), 1, 'op comum mantém "Aplicar a minha"');
    await B.f.click('#coreModal [data-cd]'); await B.f.evaluate(() => { Cad.ler = __lerOrig; });
    assert.deepEqual([...A.erros, ...B.erros], []);
    ok('A7 duas estações, mesmo código: a segunda só descarta, junto com o filho; o equipamento da outra não muda; o passo 1 refeito pega o próximo código; op comum mantém "Aplicar a minha"');
  });
}

(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const so = process.argv[2];
    if (!so || so === 'demo') await demo(browser, srv.address().port);
    if (!so || so === 'pasta') await pasta();
    if (!so || so === 'duas') await duasEstacoes();
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
