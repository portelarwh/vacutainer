// Entrega 5b · juiz 2: a devolução dos N<k> (mapa com fora:{id:[N<k>]}) no celular ADM, nos limites e com duas abas. Módulo celular/cadastro avulso,
// como em cad-celular-editar (Pixel 7; a ponte VAC_LINHA_CAD de teste lê linha.mapa). Prova:
//  D1 limites: uma enviada com 50 equipamentos novos e 60 fotos volta inteira ao rascunho vazio (os arquivos passam para o id do rascunho);
//     com 1 novo a mais no rascunho não cabe: nada muda, a enviada fica com "fechada na plataforma; … quando couber" e, depois do Desfazer, volta;
//  D2 duas abas do mesmo celular: a aba A abre com o mapa novo e devolve N1 ao rascunho que a aba B mostra; B redesenha (evento storage), edita
//     por cima sem perder nem repetir nada; reabrir B não devolve de novo; duas abas abrindo juntas com o mapa novo devolvem uma vez só.
// Exclusivamente dados fictícios; sem internet (pedido externo reprova).
const assert = require('assert/strict'), http = require('http');
const { chromium, devices } = require('playwright');
const H = require('../../scripts/html.cjs').current();
const MOD = H.text('celular/cadastro');
const ok = m => console.log('ok ' + m);
const ARV = [{ c: 'EQ01', n: 'Área fictícia de envase' }, { c: 'EQ02', n: 'Esteira fictícia', p: 'EQ01' }, { c: 'EQ10', n: 'Área fictícia de inspeção' }, { c: 'EQ11', n: 'Câmera fictícia', p: 'EQ10' }];
const M0 = { a: 'linha-mapa', v: 1, id: 'mj0', geradoEm: '2026-12-23T10:00:00.000Z', vb: [1000, 600], arv: ARV, pontos: [
  { id: '9', n: '1', nome: 'Envase fictício', x: 20, y: 30, eqs: ['EQ01'], niv: 1, pol: '5,10 45,10 45,60 5,60' },
  { id: '6', n: '2', nome: 'Inspeção fictícia', x: 75, y: 50, eqs: ['EQ10'], niv: 1, pol: '60,30 95,30 95,80 60,80' }] };
const comFora = (id, fora) => ({ ...M0, id: id, geradoEm: '2026-12-23T11:00:00.000Z', fora });
const PLANTA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600"/>';
/* enviada fictícia: n novos (N1 sob EQ10, os outros sob N1) com pino no N1 e f fotos distribuídas entre eles */
const enviada = (id, n, f) => { const novos = Array.from({ length: n }, (_, k) => ({ prov: 'N' + (k + 1), nome: 'Equipamento fictício ' + (k + 1), pai: k ? 'N1' : 'EQ10' }));
  const fotos = Array.from({ length: f }, (_, k) => ({ nome: 'N' + (k % n + 1) + '_Equipamento-ficticio_20261223_' + String(Math.floor(k / n) + 1).padStart(2, '0') + '.jpg', eq: 'N' + (k % n + 1) }));
  return { id, em: '2026-12-23T09:00:00.000Z', nomes: fotos.map(x => x.nome), fim: 'drive',
    prop: { a: 'linha-cadastro-proposta', v: 1, id, baseMapa: 'mj0', geradoEm: '2026-12-23T08:00:00.000Z', porId: '7001', mudancas: { posicoes: [{ eq: 'N1', para: { x: 70, y: 40 } }], novos, fotos } } }; };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(MOD); });
  let browser; const erros = [], externos = [];
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/';
    const contexto = async () => { const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); return r.abort(); });
      await ctx.addInitScript(([m, svg]) => { if (!localStorage.getItem('teste.ini')) { localStorage.setItem('teste.ini', '1'); localStorage.setItem('linha.mapa', JSON.stringify(m)); }
        window.VAC_LINHA_PLANTA = async () => svg; window.VAC_LINHA_CAD = { ehAdm: () => true, admId: () => '7001', mapa: () => JSON.parse(localStorage.getItem('linha.mapa') || 'null') }; }, [M0, PLANTA]);
      return ctx; };
    const aba = async ctx => { const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.locator('#cadCab').waitFor({ timeout: 8000 }); await p.evaluate(() => window.VAC_CAD_RASC.pronto); return p; };
    const rasc = p => p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.rascunho') || 'null'));
    const env = p => p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]'));
    const chaves = p => p.evaluate(() => window.VAC_CAD_RASC.idb.chaves());
    /* põe a enviada e os arquivos das fotos dela no IndexedDB */
    const semeia = (p, E) => p.evaluate(async E => { const L = JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]'); L.push(E); localStorage.setItem('linha.cad.enviadas', JSON.stringify(L));
      localStorage.setItem('linha.cad.envios', String(Math.max(+localStorage.getItem('linha.cad.envios') || 0, +E.id.split('-')[2])));
      for (const f of E.prop.mudancas.fotos) await window.VAC_CAD_RASC.idb.poe(E.id, f.nome, new Blob([new Uint8Array([255, 216, 255, 224, ...new TextEncoder().encode(f.nome)])], { type: 'image/jpeg' })); }, E);
    const mapa = (p, M) => p.evaluate(M => localStorage.setItem('linha.mapa', JSON.stringify(M)), M);
    const reabre = async p => { await p.reload(); await p.locator('#cadCab').waitFor(); await p.evaluate(() => window.VAC_CAD_RASC.pronto); };
    const unico = (L, n) => assert.equal(new Set(L).size, L.length, n + ' sem repetição: ' + L.join(','));

    // D1 · limites: 50 novos e 60 fotos
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-1-dv01', EX = enviada(X, 50, 60);
      await semeia(p, EX); await mapa(p, comFora('mj1', { [X]: ['N1'] })); await reabre(p);
      const r = await rasc(p); assert.ok(r && r.id !== X, 'um rascunho novo');
      assert.equal(r.mudancas.novos.length, 50, '50 novos de volta'); assert.equal(r.mudancas.fotos.length, 60, '60 fotos de volta'); assert.deepEqual(r.mudancas.posicoes, [{ eq: 'N1', para: { x: 70, y: 40 } }]);
      unico(r.mudancas.novos.map(v => v.prov), 'novos'); unico(r.mudancas.fotos.map(f => f.nome), 'fotos'); assert.equal(r.prox, 51, 'o próximo N<k> não repete');
      const k = await chaves(p); assert.equal(k.filter(x => x.startsWith(r.id + '/')).length, 60, 'os 60 arquivos no id do rascunho'); assert.ok(!k.some(x => x.startsWith(X + '/')), 'nada sobra no id da enviada');
      assert.deepEqual(await env(p), [], 'a enviada sai');
      // 1 novo a mais no rascunho: 51 não cabe
      const Y = '20261223-7001-2-dv02', EY = enviada(Y, 50, 10);
      await p.evaluate(() => { for (let i = 0; i < 120; i++) try { window.VAC_CAD_RASC.desfazer(); } catch (e) { break; } });
      assert.equal(((await rasc(p)) || { mudancas: { novos: [] } }).mudancas.novos.length, 0, 'rascunho vazio');
      await semeia(p, EY); await mapa(p, comFora('mj2', {})); await reabre(p);
      await p.evaluate(() => window.VAC_CAD_RASC.novo('Equipamento fictício a mais', 'EQ01'));
      const r1 = await rasc(p); await mapa(p, comFora('mj3', { [Y]: ['N1'] })); await reabre(p);
      assert.deepEqual((await rasc(p)).mudancas.novos.map(v => v.prov), r1.mudancas.novos.map(v => v.prov), 'não cabe: o rascunho fica como estava');
      assert.deepEqual((await env(p)).map(x => x.id), [Y], 'a enviada fica'); assert.equal((await chaves(p)).filter(x => x.startsWith(Y + '/')).length, 10, 'com os arquivos');
      assert.match(await p.locator(`#cadEnviadas [data-env="${Y}"]`).innerText(), /fechada na plataforma; o que ficou de fora volta ao rascunho quando couber \(até 50 equipamentos novos e 60 fotos\)/);
      await p.click('#cadDesfazer'); await reabre(p);
      const r2 = await rasc(p); assert.equal(r2.mudancas.novos.length, 50, 'depois do Desfazer, volta'); assert.equal(r2.mudancas.fotos.length, 10); assert.deepEqual(await env(p), []);
      await ctx.close(); ok('D1 50 equipamentos novos e 60 fotos voltam inteiros ao rascunho; com 1 a mais não cabe, a enviada fica com o aviso e volta depois do Desfazer'); }

    // D2 · duas abas
    { const ctx = await contexto(), B = await aba(ctx), Z = '20261223-7001-3-dv03', EZ = enviada(Z, 2, 2);
      await B.evaluate(() => window.VAC_CAD_RASC.pino('EQ11', 80, 60)); await semeia(B, EZ); await reabre(B);
      await B.evaluate(() => { location.hash = '#inicio'; }); await B.locator('#cadRascLista').waitFor();
      assert.equal(await B.locator('#cadRascLista li').count(), 1, 'B mostra o pino do rascunho');
      await mapa(B, comFora('mj4', { [Z]: ['N1'] }));
      const A = await aba(ctx);   /* A abre com o mapa novo e devolve N1 e N2 */
      const r = await rasc(A); assert.deepEqual(r.mudancas.novos.map(v => v.prov), ['N1', 'N2'], 'N1 e o filho voltam'); assert.equal(r.mudancas.posicoes.length, 2, 'o pino do EQ11 fica e o do N1 volta');
      await B.waitForFunction(() => document.querySelectorAll('#cadRascLista li').length === 6, null, { timeout: 8000 });   /* pino EQ11, N1, N2, pino N1 e 2 fotos */
      assert.match(await B.locator('#cadRasc [data-voltou]').innerText(), new RegExp('a plataforma fechou a proposta ' + Z));
      await B.evaluate(() => window.VAC_CAD_RASC.novo('Equipamento fictício de B', 'EQ10'));
      const r2 = await rasc(B); assert.deepEqual(r2.mudancas.novos.map(v => v.prov), ['N1', 'N2', 'N3'], 'B edita por cima: nada se perde e o número não repete');
      assert.equal(r2.mudancas.fotos.length, 2); assert.equal(r2.id, r.id, 'o mesmo rascunho');
      await reabre(B); const r3 = await rasc(B); assert.deepEqual(r3, r2, 'reabrir B não devolve de novo');
      assert.equal((await B.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.voltou')))).length, 1, 'um aviso só');
      await ctx.close(); }
    // duas abas abrindo juntas com o mapa novo
    { const ctx = await contexto(), p = await aba(ctx), W = '20261223-7001-4-dv04', EW = enviada(W, 3, 4);
      await semeia(p, EW); await mapa(p, comFora('mj5', { [W]: ['N1'] })); await p.close();
      const [A, B] = await Promise.all([aba(ctx), aba(ctx)]);
      const r = await rasc(A); assert.deepEqual(r.mudancas.novos.map(v => v.prov), ['N1', 'N2', 'N3']); unico(r.mudancas.fotos.map(f => f.nome), 'fotos'); assert.equal(r.mudancas.fotos.length, 4);
      assert.deepEqual(await rasc(B), r, 'as duas abas veem o mesmo rascunho');
      const k = await chaves(A); assert.equal(k.filter(x => x.startsWith(r.id + '/')).length, 4, 'os 4 arquivos no id do rascunho: ' + k.join(' | ')); assert.ok(!k.some(x => x.startsWith(W + '/')));
      assert.deepEqual(await env(A), []); assert.equal((await A.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.voltou')))).length, 1, 'devolvida uma vez');
      await ctx.close(); }
    ok('D2 duas abas: a que abre com o mapa novo devolve; a outra redesenha e edita por cima sem perder nem repetir; abrindo juntas, devolve uma vez só');
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'nenhum pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
  console.log('ok cad-celular-devolve');
})().catch(e => { console.error(e); process.exit(1); });
