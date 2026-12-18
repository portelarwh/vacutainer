// Checklist e formulários · fase 1 · Task 10: o ADM envia a proposta (Drive Checklist/, QR em partes MT1 ou arquivo) e o rascunho se limpa quando a oficial a aprova.
// Receptor v5 em Node (testes/receptor-sim.cjs, sem mudança); celular ADM simulado (Pixel 7).
//  N1 envio grava Checklist/<nome>.json igual a RASC.proposta() e mantém o rascunho (marca enviada);  N2 reenviar o mesmo rascunho não duplica o arquivo; mudou, é outro arquivo;
//  N3 falha de rede: "Não enviou, tente de novo.", rascunho e marca intactos;  N4 QR em partes MT1 remonta a proposta fora de ordem;  N5 arquivo baixado é a mesma proposta;
//  N6 oficial com `aprovadas` com o id enviado limpa o rascunho;  N7 oficial nova sem `aprovadas` mantém e marca "pode conflitar" só onde a oficial mexeu depois da base;
//  N8 rascunho mudado depois do envio não é apagado pela aprovação da proposta antiga.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const { receptor } = require('../receptor-sim.cjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-ENVIO/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio';
const ok = m => console.log('ok ' + m);
const it = (id, cat, o, extra) => ({ id, cat, o, como: 'Como ' + id, crit: 'Critério ' + id, resp: 'Operador', min: 5, nivel: 1, gmp: false, ativo: true, vezes: 1, periodo: 'dia', equip: 'GERAL', req: { bloqueio: [], ferramentas: [], autorizacao: [] }, ...extra });
const PAC = (extra, itens) => ({ a: 'linha-modelos', v: 1, id: 'pk1', rev: 3, geradoEm: '2026-12-18T10:00:00.000Z', semente: '1.4', aprovadas: [],
  cil: { categorias: [{ id: 'SEG', nome: '1 · Segurança', ordem: 1, ativo: true }, { id: 'LIM', nome: '2 · Limpeza', ordem: 2, ativo: true }],
    itens: itens || [it('SEG-01', 'SEG', 'Paramentação e EPI'), it('LIM-07', 'LIM', 'Limpar a calha de saída', { min: 3 })], centerline: [] }, form: { modelos: [] }, ...extra });
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'modelos-envio-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html', erros = [], externos = [], R = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x' }), est = { falha: false, posts: [] };
    const ini = ([u, pc]) => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true }));
      localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001'] })); localStorage.setItem('linha.modelos', JSON.stringify(pc)); };
    const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fallback(); externos.push(r.request().url()); return r.abort(); });
    await ctx.route(URL_RX + '*', r => { const q = r.request(); if (q.method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(R.get()) });
      if (est.falha) return r.abort('failed'); const o = JSON.parse(q.postData()); est.posts.push(o); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(R.post(o)) }); });
    await ctx.addInitScript(([f, a]) => { if (!sessionStorage.getItem('ini')) { sessionStorage.setItem('ini', '1'); (0, eval)('(' + f + ')')(a); } }, [ini.toString(), [{ url: URL_RX, grava: GRAVA }, PAC()]]);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto(base); await p.waitForSelector('.mods2 .mod'); await p.click('[data-m="chk"]'); await p.waitForSelector('#ckCab');
    const RS = (fn, ...a) => p.evaluate(([f, a]) => window.VAC_RASCUNHO[f](...a), [fn, a]), chip = async () => (await p.locator('#ckRasc').innerText()).trim();
    const abre = async () => { await p.click('#ckRasc'); await p.waitForSelector('#ckRascTela'); };
    const pastaCk = () => R.pasta('Checklist') ? R.pasta('Checklist').arquivos.filter(a => !a.lixo).map(a => a.nome).sort() : [];
    await RS('editarItem', 'LIM-07', { min: 4 }); await RS('novoItem', 'LIM', { o: 'Conferir a vedação', min: 4, nivel: 1 });
    await p.reload(); await p.waitForSelector('.mods2 .mod'); await p.click('[data-m="chk"]'); await p.waitForSelector('#ckCab'); assert.equal(await chip(), 'Rascunho (2)');

    // N1 · envio
    await abre(); await p.click('#rEnviar'); await p.waitForFunction(() => /Enviado:/.test(document.querySelector('#rSt').textContent), null, { timeout: 15000 });
    const P1 = await RS('proposta'), nome1 = 'proposta-r3-7001-1.json'; assert.match(await p.locator('#rSt').innerText(), /Enviado: proposta-r3-7001-1\.json/); assert.deepEqual(pastaCk(), [nome1]);
    assert.deepEqual(R.json('Checklist/' + nome1), P1, 'o arquivo do Drive é a proposta do rascunho'); assert.equal(P1.porId, '7001'); assert.equal(P1.base, 3);
    const L1 = await RS('ler'); assert.equal(L1.mudancas.length, 2); assert.equal(L1.enviada.id, P1.id); assert.equal(L1.enviada.nome, nome1); assert.ok(Date.parse(L1.enviada.em));
    assert.match(await p.locator('#rEnv').innerText(), /Enviada ao Drive/); await p.click('#ckFecha'); assert.equal(await chip(), 'Rascunho (2)', 'as mudanças ficam até a aprovação');
    ok('N1 envio grava Checklist/proposta-r3-7001-1.json igual à proposta, marca enviada e mantém as mudanças');

    // N2 · reenviar não duplica
    await abre(); await p.click('#rEnviar'); await p.waitForFunction(() => /Enviado:/.test(document.querySelector('#rSt').textContent)); assert.deepEqual(pastaCk(), [nome1], 'mesmo rascunho, mesmo arquivo'); await p.click('#ckFecha');
    await RS('editarItem', 'SEG-01', { crit: 'Critério novo' }); await abre(); assert.equal(await p.locator('#rEnv').count(), 1, 'a marca de envio continua visível'); await p.click('#rEnviar'); await p.waitForFunction(() => /proposta-r3-7001-2/.test(document.querySelector('#rSt').textContent));
    assert.deepEqual(pastaCk(), [nome1, 'proposta-r3-7001-2.json']); const P2 = await RS('proposta'); assert.notEqual(P2.id, P1.id); assert.deepEqual(R.json('Checklist/proposta-r3-7001-2.json'), P2); assert.deepEqual(R.json('Checklist/' + nome1), P1, 'o envio anterior não é tocado');
    await p.click('#ckFecha'); ok('N2 reenviar igual reusa o arquivo; rascunho mudado vira um arquivo novo (contador), sem tocar no anterior');

    // N3 · falha de rede
    await RS('editarItem', 'SEG-01', { crit: 'Critério mais novo' }); const antes = await RS('ler'); est.falha = true; await abre(); await p.click('#rEnviar'); await p.waitForFunction(() => /Não enviou/.test(document.querySelector('#rSt').textContent), null, { timeout: 15000 });
    assert.match(await p.locator('#rSt').innerText(), /Não enviou, tente de novo\./); assert.deepEqual(await RS('ler'), antes, 'rascunho e marca intactos'); assert.equal(pastaCk().length, 2); assert.equal(await p.locator('#rEnviar').isDisabled(), false, 'pode tentar de novo');
    est.falha = false; await p.click('#rEnviar'); await p.waitForFunction(() => /Enviado:/.test(document.querySelector('#rSt').textContent)); assert.equal(pastaCk().length, 3, 'e a nova tentativa funciona (sem pular número: foi o 3)'); assert.ok(pastaCk().includes('proposta-r3-7001-3.json'));
    ok('N3 sem rede: "Não enviou, tente de novo.", nada se perde; tentar de novo envia');

    // N4 · QR
    await p.click('#rQr'); await p.waitForSelector('#rQrImg svg'); const P3 = await RS('proposta'), partes = await p.evaluate(() => window.VAC_RASCUNHO.partesQR);
    assert.ok(partes.length >= 1); assert.match(await p.locator('#rQrK').innerText(), partes.length > 1 ? new RegExp('Parte \\d+ de ' + partes.length) : /Parte única/);
    const junta = await p.evaluate(async ([partes]) => { const emb = partes.slice().reverse(), m = emb.map(s => /^MT1:([^:]+):(\d+)\/(\d+):(.*)$/s.exec(s)), b64 = m.slice().sort((a, b) => a[2] - b[2]).map(x => x[4]).join('');
      const u8 = Uint8Array.from(atob(b64.slice(1)), c => c.charCodeAt(0)), txt = await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); return { tipo: b64[0], N: +m[0][3], ids: new Set(m.map(x => x[1])).size, p: JSON.parse(txt) }; }, [partes]);
    assert.equal(junta.tipo, 'Z'); assert.equal(junta.N, partes.length); assert.equal(junta.ids, 1); assert.deepEqual(junta.p, P3, 'o QR remonta a proposta, lido fora de ordem');
    if (partes.length > 1) { const k1 = await p.locator('#rQrK').innerText(); await p.click('#rQrP'); await p.click('#rQrN'); assert.notEqual(await p.locator('#rQrK').innerText(), k1, 'avançar parte a parte'); }
    ok('N4 QR em partes MT1 (' + partes.length + ') remonta a proposta, também fora de ordem');

    // N5 · arquivo
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#rArq')]); assert.equal(dl.suggestedFilename(), 'proposta-modelos.json');
    const conteudo = JSON.parse(fs.readFileSync(await dl.path(), 'utf8')); assert.deepEqual(conteudo, P3, 'arquivo = QR = Drive'); await p.click('#ckFecha');
    ok('N5 arquivo proposta-modelos.json igual à proposta');

    // N6 · aprovada → limpa sozinho
    const idEnv = (await RS('ler')).enviada.id; assert.equal(idEnv, P3.id);
    await p.evaluate(m => localStorage.setItem('linha.modelos', JSON.stringify(m)), PAC({ id: 'pk2', rev: 4, geradoEm: '2026-12-19T09:00:00.000Z', aprovadas: [idEnv] }, [it('SEG-01', 'SEG', 'Paramentação e EPI', { crit: 'Critério mais novo' }), it('LIM-07', 'LIM', 'Limpar a calha de saída', { min: 4 })]));
    await p.reload(); await p.waitForSelector('.mods2 .mod'); await p.click('[data-m="chk"]'); await p.waitForSelector('#ckCab'); assert.equal(await chip(), 'Rascunho (0)', 'a oficial aprovou: o rascunho se limpou');
    assert.equal(await p.evaluate(() => localStorage.getItem('linha.modelos.rascunho')), null); ok('N6 oficial com `aprovadas` com o id enviado limpa o rascunho sozinha');

    // N7 · oficial nova sem aprovadas: mantém e marca conflito
    await p.evaluate(m => localStorage.setItem('linha.modelos', JSON.stringify(m)), PAC());
    await RS('editarItem', 'LIM-07', { min: 6 }); await RS('editarItem', 'SEG-01', { crit: 'Meu critério' });
    await p.evaluate(m => localStorage.setItem('linha.modelos', JSON.stringify(m)), PAC({ id: 'pk3', rev: 4, geradoEm: '2026-12-19T09:00:00.000Z' }, [it('SEG-01', 'SEG', 'Paramentação e EPI'), it('LIM-07', 'LIM', 'Limpar a calha de saída', { min: 5, atualizadoEm: '2026-12-19T08:00:00.000Z' })]));
    await p.reload(); await p.waitForSelector('.mods2 .mod'); await p.click('[data-m="chk"]'); await p.waitForSelector('#ckCab'); assert.equal(await chip(), 'Rascunho (2)', 'oficial nova sem aprovação mantém o rascunho');
    await abre(); assert.match(await p.locator('#rNova').innerText(), /versão 4/); assert.equal(await p.locator('[data-rconf]').count(), 1); assert.match(await p.locator('[data-rmud]:has([data-rconf])').innerText(), /LIM-07/); assert.equal(await p.locator('[data-rmud]:has-text("SEG-01") [data-rconf]').count(), 0);
    assert.equal((await RS('ler')).base, 3, 'a base do rascunho continua a antiga'); await p.click('#ckFecha'); ok('N7 oficial nova sem aprovação mantém o rascunho e marca "pode conflitar" só onde a oficial mexeu depois da base');

    // N8 · mudou depois do envio
    await RS('limpar'); await RS('editarItem', 'SEG-01', { crit: 'Primeiro' }); await abre(); await p.click('#rEnviar'); await p.waitForFunction(() => /Enviado:/.test(document.querySelector('#rSt').textContent)); await p.click('#ckFecha');
    const idA = (await RS('ler')).enviada.id; await RS('editarItem', 'LIM-07', { min: 9 });
    await p.evaluate(m => localStorage.setItem('linha.modelos', JSON.stringify(m)), PAC({ id: 'pk4', rev: 5, geradoEm: '2026-12-20T09:00:00.000Z', aprovadas: [idA] })); await p.reload(); await p.waitForSelector('.mods2 .mod'); await p.click('[data-m="chk"]'); await p.waitForSelector('#ckCab');
    assert.equal(await chip(), 'Rascunho (2)', 'o que foi mexido depois do envio não é apagado'); assert.equal((await RS('ler')).enviada, undefined, 'a marca do envio já aprovado some'); ok('N8 aprovação da proposta antiga não apaga o que mudou depois do envio');
    // N9 · proposta grande: várias partes, lidas embaralhadas
    await RS('limpar'); await p.evaluate(() => { const al = n => Array.from({ length: n }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join(''); for (let i = 0; i < 30; i++) window.VAC_RASCUNHO.novoItem('LIM', { o: 'Pergunta grande ' + i + ' ' + al(20), como: al(560), crit: al(250), min: 4, nivel: 1 }); });
    await abre(); await p.click('#rQr'); await p.waitForSelector('#rQrImg svg'); const P9 = await RS('proposta'), partes9 = await p.evaluate(() => window.VAC_RASCUNHO.partesQR);
    assert.ok(partes9.length > 3, 'proposta grande: várias partes (' + partes9.length + ')'); assert.match(await p.locator('#rQrK').innerText(), new RegExp('Parte \\d+ de ' + partes9.length));
    const j9 = await p.evaluate(async ([partes]) => { const emb = partes.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), m = emb.map(s => /^MT1:([^:]+):(\d+)\/(\d+):(.*)$/s.exec(s)), b64 = m.slice().sort((a, b) => a[2] - b[2]).map(x => x[4]).join('');
      const u8 = Uint8Array.from(atob(b64.slice(1)), c => c.charCodeAt(0)), txt = await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); return { N: +m[0][3], n: m.length, p: JSON.parse(txt) }; }, [partes9]);
    assert.equal(j9.N, partes9.length); assert.deepEqual(j9.p, P9, 'a proposta grande remonta mesmo embaralhada'); await p.click('#ckFecha');
    ok('N9 proposta grande em ' + partes9.length + ' partes remonta embaralhada');
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | ')); assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
