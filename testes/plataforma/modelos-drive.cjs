// Checklist e formulários · fase 1 · Task 6: o celular ADM recebe o pacote `linha-modelos` (QR/arquivo), publica Gestao/modelos.json e todo celular com leitura baixa;
// o ADM envia a proposta para Checklist/ no Drive. Receptor v5 em Node (testes/receptor-sim.cjs, o mesmo receptor, sem mudança); celular simulado (Pixel 7).
//  A1. ADM aplica o pacote → linha.modelos e Atualizar publica Gestao/modelos.json com md.h no índice;  A2. outro celular baixa o mesmo e não repete com o mesmo hash;
//  A3. pacote mais antigo, sem perguntas, corrompido e de outro tipo são recusados e o guardado fica intacto;  A4. pacote novo no ADM é publicado de novo e o leitor troca;
//  A5. pendência do ADM não é pisada pela baixa;  A6. enviar() grava Checklist/<nome>.json;  A7. fora do ADM, enviar() recusa e nada sai.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const { receptor } = require('../receptor-sim.cjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-MODELOS/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio';
const ok = m => console.log('ok ' + m);
const pac = (id, rev, em, extra) => ({ a: 'linha-modelos', v: 1, id, rev, geradoEm: em, semente: '1.4', aprovadas: [], cil: { categorias: [{ id: 'SEG', nome: '1 · Segurança', ordem: 1, ativo: true }],
  itens: [{ id: 'SEG-01', cat: 'SEG', o: 'Paramentação e EPI', como: 'Colocar EPI', crit: 'EPI completo', resp: 'Operador', min: 5, nivel: 1, gmp: false, ativo: true, vezes: 1, periodo: 'dia' }], centerline: [] }, form: { modelos: [] }, ...extra });
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'modelos-drive-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html', erros = [], externos = [];
    const novo = async (R, corpos, ini) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fallback(); externos.push(r.request().url()); return r.abort(); });
      await ctx.route(URL_RX + '*', r => { const q = r.request(); let j; if (q.method() === 'GET') j = R.get(); else { const o = JSON.parse(q.postData()); corpos.push(o); j = R.post(o); }
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
      await ctx.addInitScript(ini, { url: URL_RX, le: LE, grava: GRAVA });
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.waitForFunction(() => window.VAC_GESTAO && window.VAC_LINHA_QR && window.VAC_LINHA_MODELOS, null, { timeout: 30000 }); return { ctx, p };
    };
    const leitor = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: u.url, leitura: u.le })); localStorage.setItem('mm.tecId', JSON.stringify('9003')); };
    const admIni = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true }));
      localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001'] })); };
    const R = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x' }), cA = [], cL = [];
    const lerM = p => p.evaluate(() => JSON.parse(localStorage.getItem('linha.modelos') || 'null'));
    const tenta = (p, o) => p.evaluate(async m => { try { await VAC_LINHA_QR.aplicar(m); return 'aceitou'; } catch (e) { return e.message; } }, o);

    // A1
    const A = await novo(R, cA, admIni);
    const r1 = await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), pac('p1', 1, '2026-12-16T10:00:00Z'));
    assert.ok(/Modelos v1: 1 pergunta/.test(JSON.stringify(r1)), 'aplicar devolve o resumo: ' + JSON.stringify(r1));
    const gA = await lerM(A.p); assert.equal(gA.id, 'p1'); assert.equal(gA.rev, 1); assert.equal(gA.cil.itens.length, 1);
    await A.p.evaluate(() => VAC_GESTAO.atualizar());
    const pub = R.json('Gestao/modelos.json'); assert.ok(pub, 'Gestao/modelos.json publicado'); assert.equal(pub.a, 'linha-modelos'); assert.equal(pub.rev, 1);
    const idx = R.json('Gestao/indice.json'); assert.ok(idx && idx.md && idx.md.h, 'índice leva md.h');
    ok('A1 ADM aplica o pacote e Atualizar publica Gestao/modelos.json com o hash no índice');

    // A2
    const L = await novo(R, cL, leitor);
    await L.p.evaluate(() => VAC_GESTAO.atualizar());
    const gL = await lerM(L.p); assert.ok(gL && gL.id === 'p1' && gL.cil.itens.length === 1, 'leitor baixou os modelos');
    assert.equal(await L.p.evaluate(() => VAC_LINHA_MODELOS.oficial().rev), 1); assert.equal(await L.p.evaluate(() => VAC_LINHA_MODELOS.ehAdm()), false);
    const lerMd = () => cL.filter(o => o.acao === 'ler' && o.nome === 'modelos.json').length, n0 = lerMd();
    await L.p.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(lerMd(), n0, 'mesmo hash: não baixa de novo');
    ok('A2 outro celular baixa os modelos pelo índice e não repete com o mesmo hash');

    // A3
    const velho = await tenta(A.p, pac('p0', 0, '2026-12-18T10:00:00Z'));
    assert.match(velho, /anterior/); assert.equal((await lerM(A.p)).id, 'p1', 'o mais novo continua');
    const mesmaRev = await tenta(A.p, pac('p1b', 1, '2026-12-15T10:00:00Z')); assert.match(mesmaRev, /anterior/);
    for (const [rot, o, rx] of [['sem perguntas', pac('px', 5, '2026-12-19T10:00:00Z', { cil: { categorias: [], itens: [], centerline: [] } }), /inválid/], ['sem cil', pac('py', 5, '2026-12-19T10:00:00Z', { cil: null }), /inválid/],
      ['rev negativa', pac('pz', -1, '2026-12-19T10:00:00Z'), /inválid/], ['pergunta sem código', pac('pw', 5, '2026-12-19T10:00:00Z', { cil: { categorias: [], itens: [{ o: 'x' }], centerline: [] } }), /inválid/],
      ['sem data', pac('pv', 5, '', {}), /inválid/]]) { const m = await tenta(A.p, o); assert.match(m, rx, rot + ': ' + m); }
    const outro = await tenta(A.p, { a: 'qualquer-coisa' }); assert.match(outro, /não é/);
    const g3 = await lerM(A.p); assert.equal(g3.id, 'p1'); assert.equal(g3.rev, 1); assert.equal(g3.cil.itens.length, 1, 'o guardado ficou intacto');
    const igual = await A.p.evaluate(async m => { try { return await VAC_LINHA_QR.aplicar(m); } catch (e) { return e.message; } }, pac('p1', 1, '2026-12-16T10:00:00Z'));
    assert.ok(/já|Modelos v1/.test(JSON.stringify(igual)), 'o mesmo pacote de novo é aceito sem trocar: ' + JSON.stringify(igual));
    ok('A3 pacote mais antigo, sem perguntas, corrompido e de outro tipo são recusados; o guardado fica intacto; o mesmo pacote não troca nada');

    // A4
    await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), pac('p2', 2, '2026-12-17T10:00:00Z', { aprovadas: ['prop-1'] }));
    await A.p.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(R.json('Gestao/modelos.json').rev, 2);
    await L.p.evaluate(() => VAC_GESTAO.atualizar()); const g2 = await lerM(L.p); assert.equal(g2.rev, 2); assert.deepEqual(g2.aprovadas, ['prop-1']);
    ok('A4 pacote novo no ADM é publicado de novo e o leitor troca');

    // A5 · o mais novo vence: pacote pendente do ADM mais antigo que o do Drive é trocado; mais novo que o do Drive é publicado (nunca publica por cima de um mais novo)
    await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), pac('p3', 3, '2026-12-18T10:00:00Z'));    // fica pendente de publicar neste ADM
    const B = await novo(R, [], admIni); await B.p.evaluate(m => VAC_LINHA_QR.aplicar(m), pac('p9', 9, '2026-12-19T10:00:00Z')); await B.p.evaluate(() => VAC_GESTAO.atualizar());   // outro ADM publica a rev 9
    assert.equal(R.json('Gestao/modelos.json').rev, 9);
    await A.p.evaluate(() => VAC_GESTAO.atualizar()); assert.equal((await lerM(A.p)).rev, 9, 'o do Drive é mais novo que a pendência: o ADM adota o do Drive'); assert.equal(R.json('Gestao/modelos.json').rev, 9, 'e não publica a rev 3 por cima');
    await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), pac('p10', 10, '2026-12-20T10:00:00Z')); await A.p.evaluate(() => VAC_GESTAO.atualizar());
    assert.equal(R.json('Gestao/modelos.json').rev, 10, 'pendência mais nova que a do Drive é publicada'); assert.equal((await lerM(A.p)).rev, 10);
    ok('A5 pendente mais antiga que a do Drive é trocada pela do Drive; pendente mais nova é publicada');

    // A6 · enviar proposta
    const prop = { a: 'linha-modelos-proposta', v: 1, id: 'prop-9', base: 2, baseEm: '2026-12-17T10:00:00Z', porId: '7001', mudancas: [] };
    const e1 = await A.p.evaluate(p => VAC_LINHA_MODELOS.enviar('proposta-r2-1.json', JSON.stringify(p)), prop);
    assert.deepEqual(e1, { ok: true }); const j = R.json('Checklist/proposta-r2-1.json'); assert.ok(j, 'gravou em Checklist/'); assert.equal(j.id, 'prop-9'); assert.equal(j.a, 'linha-modelos-proposta');
    const e2 = await A.p.evaluate(() => VAC_LINHA_MODELOS.enviar('proposta-r2-1.json', JSON.stringify({ ...{ a: 'linha-modelos-proposta', v: 1, id: 'prop-9', base: 2, mudancas: [] }, regravou: true }))); assert.deepEqual(e2, { ok: true }); assert.equal(R.json('Checklist/proposta-r2-1.json').regravou, true, 'mesmo nome regrava');
    const e2b = await A.p.evaluate(() => VAC_LINHA_MODELOS.enviar('../x', '{}')); assert.equal(e2b.ok, false, 'nome inválido recusado');
    ok('A6 ADM envia a proposta: Checklist/proposta-r2-1.json no Drive');

    // A7 · fora do ADM
    const nGrav = cL.filter(o => o.nome && o.conteudo).length, e3 = await L.p.evaluate(() => VAC_LINHA_MODELOS.enviar('proposta-r2-2.json', '{}'));
    assert.equal(e3.ok, false); assert.match(e3.erro, /ADM/); assert.equal(cL.filter(o => o.nome && o.conteudo).length, nGrav, 'nada sai'); assert.equal(R.json('Checklist/proposta-r2-2.json'), null);
    ok('A7 celular que não é ADM não envia');
    assert.deepEqual(externos, [], 'nenhum pedido fora do receptor: ' + externos.join(' | '));
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
