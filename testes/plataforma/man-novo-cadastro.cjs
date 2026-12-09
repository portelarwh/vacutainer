// Manutenção 2.1.0 · plataforma 3.2.49 (pedido do responsável, 09/12/2026): o técnico viu um equipamento que não está no cadastro
// e quer registrar um modo de falha ou tipo de melhoria novo. Demonstração, dados fictícios. O que prova:
//  N1. app: "Não está na lista (escrever)" no equipamento pede o nome (e onde fica); sem nome, o envio é recusado;
//  N2. app: modo de falha novo (e, na melhoria, "Tipo de melhoria") pede o nome escrito; o pacote leva `eqNovo`, `eqn` e `mfn`, com `eq` e `mf` vazios;
//  N3. plataforma: equipamento novo não vira OS sozinho (aviso e gravação recusada); ligado a um equipamento cadastrado, vira OS e o nome do técnico fica no detalhe;
//  N4. plataforma: na caixa de entrada, a ligação fica no item (`eqVinc`), o pacote original não muda e o botão Criar OS só habilita depois de ligar;
//  N5. atendimento com equipamento cadastrado continua igual (sem `eqNovo`); nenhum erro de JavaScript e nenhum pedido à internet.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const app = fs.readFileSync(path.resolve(__dirname, '../../CELULAR/manutencao.html'));
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
const CFG = { linha: 'Linha 3', maqs: [{ c: 'EQ1', n: 'Seladora 2' }], modos: [{ c: 'M1', n: 'Desgaste' }], pessoas: [] };
(async () => {
  const srvApp = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  const srvPlat = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srvApp.listen(0, '127.0.0.1', r)); await new Promise(r => srvPlat.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const erros = [], externos = [];

    // ---------- N1 e N2 · o app ----------
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.addInitScript(cfg => { if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(cfg)); localStorage.setItem('mm.atend', '[]'); } }, CFG);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); p.on('dialog', d => d.accept());
    await p.goto('http://127.0.0.1:' + srvApp.address().port + '/');
    await p.click('#novo'); await p.waitForSelector('#eq');
    assert.deepEqual(await p.locator('#eq option').allTextContents(), ['— escolha —', 'EQ1 · Seladora 2', '＋ Não está na lista (escrever)'], 'a lista traz a opção de escrever');
    assert.equal(await p.locator('#eqTxt').count(), 0, 'o campo só aparece depois de escolher a opção');
    await p.selectOption('#eq', '__novo'); await p.waitForSelector('#eqTxt');
    assert.equal(await p.evaluate(() => AT[0].eqNovo + '|' + AT[0].eq), 'true|', 'equipamento vazio e marcado como novo');
    assert.ok((await p.evaluate(() => faltaEnvio(AT[0]))).includes('nome do equipamento novo'), 'sem nome, o envio é recusado');
    await p.fill('#eqTxt', 'Seladora 9 (nova)'); await p.fill('#eqOnde', 'Linha 3, ao lado da Seladora 2');
    assert.ok(!(await p.evaluate(() => faltaEnvio(AT[0]))).some(x => /equipamento/.test(x)), 'com o nome, o equipamento não falta');
    assert.equal(await p.evaluate(() => eqNome(AT[0])), 'Seladora 9 (nova)', 'o nome escrito aparece nos títulos');
    ok('N1: opção "Não está na lista (escrever)" pede o nome e onde fica; sem nome o envio é recusado; o nome aparece nos títulos');

    assert.equal(await p.locator('label.f', { hasText: 'Modo de falha' }).count(), 1, 'sem tipo: o campo é Modo de falha');
    await p.click('[data-tipo="melhoria"]'); await p.waitForSelector('label.f:has-text("Tipo de melhoria")');
    assert.equal(await p.locator('label.f', { hasText: 'Modo de falha' }).count(), 0, 'na melhoria o campo vira Tipo de melhoria');
    await p.selectOption('#mf', '_'); await p.waitForSelector('#mfTxt');
    assert.ok((await p.evaluate(() => faltaEnvio(AT[0]))).includes('nome do novo tipo de melhoria'), 'sem nome, o envio é recusado');
    await p.fill('#mfTxt', 'Proteção de segurança');
    await p.click('[data-tipo="corretiva"]'); await p.waitForSelector('label.f:has-text("Modo de falha")');
    assert.equal(await p.locator('#mfTxt').inputValue(), 'Proteção de segurança', 'o texto escrito fica ao voltar para corretiva');
    assert.equal(await p.locator('label.f', { hasText: 'Nome do novo modo de falha' }).count(), 1);
    await p.click('[data-tipo="melhoria"]');
    const r = await p.evaluate(() => { const a = AT[0]; a.tec = 'João'; const P = pacote(a); return { eq: P.eq, eqn: P.eqn, eqNovo: P.eqNovo, mf: P.mf, mfn: P.mfn, tipo: P.tipo }; });
    assert.deepEqual(r, { eq: '', eqn: 'Seladora 9 (nova)', eqNovo: { nome: 'Seladora 9 (nova)', onde: 'Linha 3, ao lado da Seladora 2' }, mf: '', mfn: 'Proteção de segurança', tipo: 'melhoria' });
    ok('N2: modo de falha novo e Tipo de melhoria pedem o nome escrito; o pacote leva eqNovo, eqn e mfn com eq e mf vazios');

    // N5 · equipamento cadastrado: pacote como antes
    const c = await p.evaluate(() => { const a = AT[0]; a.eqNovo = false; a.eq = 'EQ1'; const P = pacote(a); return { eq: P.eq, eqn: P.eqn, tem: 'eqNovo' in P }; });
    assert.deepEqual(c, { eq: 'EQ1', eqn: 'Seladora 2', tem: false }, 'equipamento da lista: nada de eqNovo');
    ok('N5: atendimento com equipamento cadastrado continua igual (sem eqNovo)');
    await ctx.close();

    // ---------- N3 e N4 · a plataforma ----------
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push('plataforma: ' + e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
    await page.goto('http://127.0.0.1:' + srvPlat.address().port + '/?demo=1#/equip?rota=%23aba%3Dos');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.os-k', { timeout: 30000 });
    const pac = (o = {}) => ({ a: 'manutencao', v: 1, id: 'novo1', apId: 'novo1', eq: '', eqn: 'Seladora 9 (nova)', eqNovo: { nome: 'Seladora 9 (nova)', onde: 'Linha 3' }, mf: '', mfn: 'Proteção de segurança', tipo: 'melhoria', cond: 'roda', parou: false,
      ini: '2026-11-10T08:00', fim: '2026-11-10T08:40', dur: 40, sint: 'Faltava proteção', causa: '', acao: 'Instalada', pecas: [], sit: 'concluida', tec: 'João', tecId: '', ...o });
    const n0 = await f.evaluate(() => Store.data.os.length);
    const pl = await f.evaluate(P => { const X = EqImp.plano(P); return { e: !!X.e, av: X.av.join(' | '), pode: EqImp.podeGravar(X), prev: EqImp.prevHtml(X) }; }, pac());
    assert.equal(pl.e, false); assert.equal(pl.pode, false, 'sem ligar, não grava'); assert.match(pl.av, /Seladora 9 \(nova\).*informado pelo técnico.*não está no cadastro/);
    assert.match(pl.prev, /data-vinc/); assert.match(pl.prev, /Tipo de melhoria/); assert.match(pl.prev, /EQ03 ·/);
    const erro = await f.evaluate(P => { try { EqImp.aplicar(P); return ''; } catch (e) { return e.message; } }, pac()); assert.match(erro, /informado pelo técnico/);
    assert.equal(await f.evaluate(() => Store.data.os.length), n0, 'nada foi criado');
    assert.equal(await f.evaluate(() => (vacCad().equipamentos || []).length) > 0, true); // o cadastro não é tocado por este fluxo
    const cad0 = await f.evaluate(() => (vacCad().equipamentos || []).length);
    const lig = pac({ eq: 'EQ03' });
    const pl2 = await f.evaluate(P => { const X = EqImp.plano(P); return { e: X.e && X.e.codigo, pode: EqImp.podeGravar(X) }; }, lig); assert.deepEqual(pl2, { e: 'EQ03', pode: true });
    const id = await f.evaluate(P => EqImp.aplicar(P), lig);
    const os = await f.evaluate(i => JSON.parse(JSON.stringify(Store.data.os.find(o => o.id === i))), id);
    assert.equal(os.equipamento, 'EQ03'); assert.equal(os.tipo, 'melhoria'); assert.match(os.descricao, /Equipamento informado pelo técnico: Seladora 9 \(nova\) \(Linha 3\)/);
    assert.match(os.titulo, /Proteção de segurança/); assert.equal(await f.evaluate(() => (vacCad().equipamentos || []).length), cad0, 'nenhum equipamento foi cadastrado');
    ok('N3: equipamento novo não vira OS sozinho; ligado a um cadastrado vira OS (tipo melhoria) com o nome do técnico no detalhe; o cadastro não muda');

    // caixa de entrada
    const nk = await f.evaluate(P => { vacCelCaixa.receber(P); return vacCelCaixa.lista('mm').map(i => i.k); }, pac({ id: 'cx1', apId: 'cx1' }));
    assert.ok(nk.includes('manutencao:cx1'));
    assert.match(await f.evaluate(() => vacCelCaixa.resumo(vacCelCaixa.lista('mm').find(i => i.k === 'manutencao:cx1')).oque), /^novo · Seladora 9/);
    await f.evaluate(() => EqImp.caixa()); await f.waitForSelector('#cxTab');
    const lin = f.locator('#cxTab tr[data-k="manutencao:cx1"]');
    assert.equal(await lin.locator('[data-cxg]').isDisabled(), true, 'sem ligar, Criar OS fica desabilitado');
    assert.match(await lin.innerText(), /informado pelo técnico/);
    await lin.locator('[data-cxv]').click(); await f.waitForSelector('#cxPrev [data-vinc]');
    await f.selectOption('#cxPrev [data-vinc]', 'EQ03'); await f.waitForSelector('#cxTab tr[data-k="manutencao:cx1"] [data-cxg]:not([disabled])');
    const item = await f.evaluate(() => { const i = vacCelCaixa.lista('mm').find(x => x.k === 'manutencao:cx1'); return { vinc: i.eqVinc, eqPacote: i.p.eq, tem: !!i.p.eqNovo }; });
    assert.deepEqual(item, { vinc: 'EQ03', eqPacote: '', tem: true }, 'a ligação fica no item; o pacote original não muda');
    const n1 = await f.evaluate(() => Store.data.os.length);
    await f.locator('#cxTab tr[data-k="manutencao:cx1"] [data-cxg]').click(); await f.waitForFunction(n => Store.data.os.length === n + 1, n1);
    assert.equal(await f.evaluate(() => { const i = vacCelCaixa.lista('mm').find(x => x.k === 'manutencao:cx1'); return i.st; }), 'gravado');
    ok('N4: na caixa, a ligação fica no item (eqVinc), o pacote não muda e Criar OS só habilita depois de ligar');

    assert.deepEqual(erros, [], 'nenhum erro de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'nenhum pedido à internet');
    ok('N5: nenhum erro de JavaScript e nenhum pedido à internet');
  } finally { if (browser) await browser.close(); srvApp.close(); srvPlat.close(); }
})().catch(e => { console.error(e); process.exit(1); });
