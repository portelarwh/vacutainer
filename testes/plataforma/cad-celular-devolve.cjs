// Entrega 5b · juiz 2: a devolução dos N<k> (mapa com fora:{id:[N<k>]}) no celular ADM, nos limites e com duas abas. Módulo celular/cadastro avulso,
// como em cad-celular-editar (Pixel 7; a ponte VAC_LINHA_CAD de teste lê linha.mapa). Prova:
//  D1 limites: uma enviada com 50 equipamentos novos e 60 fotos volta inteira ao rascunho vazio (os arquivos passam para o id do rascunho);
//     com 1 novo a mais no rascunho não cabe: nada muda, a enviada fica com "fechada na plataforma; … quando couber" e, depois do Desfazer, volta;
//  D2 duas abas do mesmo celular: a aba A abre com o mapa novo e devolve N1 ao rascunho que a aba B mostra; B redesenha (evento storage), edita
//     por cima sem perder nem repetir nada; reabrir B não devolve de novo; duas abas abrindo juntas com o mapa novo devolvem uma vez só;
//  D2b (juiz 3) o + Filho com o nome digitado, sem foco, fica com o texto quando a outra aba muda o rascunho;
//  D3 (juiz 3) memória cheia ao registrar as fotos fora e o aviso da devolução: as enviadas ficam com as fotos; com espaço, o próximo abrir conclui, com aviso,
//     Baixar e Apagar;
//  D4 (juiz 3) pai fora do cadastro e N<k> desfeito: textos próprios, Enviar e Baixar travados até trocar o pai;
//  D12b a D12e (juiz): marca de envio com hora no futuro não segura a devolução; a recusa por envio em andamento tem texto próprio; cada aba só tira a própria marca;
//  D8 a D12, D8b, D10b (juiz 5): desfeito antes do envio, motivos do limite e do mapa, o mesmo N<k> em outra enviada, envio e devolução juntos;
//  D5, D5a, D5b (juiz 4) devolução pela metade: Enviar e Baixar terminam antes ou recusam por falta de espaço; nada volta repetido, nem com a nova já enviada;
//  D6 (juiz 4) o aviso das fotos fora não mostra foto que não está no celular; D7 (juiz 4) abrir sem espaço não acumula cópias de fotos;
//  D2c (juiz 4) o equipamento de cima escolhido, sem foco, fica quando a outra aba muda o rascunho.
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
        window.VAC_LINHA_PLANTA = async () => svg; window.__share = [];
        window.VAC_LINHA_CAD = { ehAdm: () => true, admId: () => '7001', mapa: () => JSON.parse(localStorage.getItem('linha.mapa') || 'null'), compartilhar: async A => { window.__share.push(A.map(x => x.name)); return 'Compartilhado'; } };
        /* juiz 3: teste.cheio = memória cheia para as chaves novas (o registro das fotos fora e o aviso da devolução); juiz 4: teste.cheioRx = só as chaves dessa expressão */
        const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (this === localStorage && set && ((localStorage.getItem('teste.cheio') && /^linha\.cad\.(fotosFora|voltou)$/.test(k)) || (localStorage.getItem('teste.cheioRx') && new RegExp(localStorage.getItem('teste.cheioRx')).test(k)))) throw new DOMException('cheio', 'QuotaExceededError'); return set.call(this, k, v); };
      }, [M0, PLANTA]);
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
    const RVn = r => r ? r.mudancas.posicoes.length + r.mudancas.novos.length + r.mudancas.fotos.length : 0;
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

    // D2b · juiz 3 (P3-4): o + Filho com o nome digitado, sem foco, não some quando a outra aba muda algo
    { const ctx = await contexto(), B = await aba(ctx);
      await B.evaluate(() => { location.hash = '#eq=EQ10'; }); await B.locator('#cadFicha').waitFor(); await B.click('#cadFilho'); await B.fill('#cadFilhoN', 'Nome fictício digitado');
      await B.locator('#cadCab').click(); assert.notEqual(await B.evaluate(() => document.activeElement && document.activeElement.id), 'cadFilhoN', 'sem foco no campo');
      const A = await aba(ctx); await A.evaluate(() => window.VAC_CAD_RASC.pino('EQ11', 81, 61)); await B.waitForTimeout(400);
      assert.equal(await B.locator('#cadFilhoN').inputValue(), 'Nome fictício digitado', 'o formulário e o texto ficam');
      await B.click('#cadFilhoOk'); await B.locator('#cadFilhoF').waitFor({ state: 'detached' });
      const r = await rasc(B); assert.deepEqual(r.mudancas.novos.map(v => v.nome), ['Nome fictício digitado'], 'Propor grava'); assert.equal(r.mudancas.posicoes.length, 1, 'e o pino da outra aba fica');
      await B.evaluate(() => { location.hash = '#inicio'; }); await B.locator('#cadRascLista').waitFor(); assert.equal(await B.locator('#cadRascLista li').count(), 2, 'a tela mostra as duas mudanças');
      await ctx.close(); ok('D2b o + Filho com o nome digitado e sem foco fica, com o texto, quando a outra aba muda o rascunho; Propor grava por cima'); }

    // D3 · juiz 3 (P2): memória cheia ao guardar o registro das fotos fora e o aviso da devolução: a enviada fica; com espaço, o próximo abrir conclui
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-5-dv05', Y = '20261223-7001-6-dv06';
      const EX = enviada(X, 1, 2); EX.prop.mudancas.fotos[1] = { nome: 'EQ11_Camera-ficticia_20261223_01.jpg', eq: 'EQ11' }; EX.nomes = EX.prop.mudancas.fotos.map(f => f.nome);
      const EY = enviada(Y, 2, 2); EY.prop.mudancas.fotos[1] = { nome: 'EQ11_Camera-ficticia_20261223_02.jpg', eq: 'EQ11' }; EY.nomes = EY.prop.mudancas.fotos.map(f => f.nome);
      await semeia(p, EX); await semeia(p, EY);
      const M = { ...comFora('mj6', { [Y]: ['N1'] }), aprovadas: [X], fotosFora: { [X]: [EX.nomes[1]], [Y]: [EY.nomes[1]] } };
      await mapa(p, M); await p.evaluate(() => localStorage.setItem('teste.cheio', '1')); await reabre(p);
      assert.deepEqual((await env(p)).map(x => x.id).sort(), [X, Y], 'sem espaço, as duas enviadas ficam');
      let k = await chaves(p); assert.equal(k.filter(x => x.startsWith(X + '/')).length, 2, 'com as fotos da aprovada'); assert.equal(k.filter(x => x.startsWith(Y + '/')).length, 2, 'e da devolvida');
      assert.equal(await p.evaluate(() => localStorage.getItem('linha.cad.fotosFora')), null); assert.equal(await p.locator('[data-fotofora]').count(), 0);
      const r0 = await rasc(p); await reabre(p); const r1 = await rasc(p);   /* de novo cheio: o que já voltou não repete */
      assert.deepEqual(r1 && r1.mudancas.novos.map(v => v.prov), r0 && r0.mudancas.novos.map(v => v.prov), 'tentar de novo não repete'); assert.deepEqual((await env(p)).map(x => x.id).sort(), [X, Y]);
      await p.evaluate(() => localStorage.removeItem('teste.cheio')); await reabre(p);
      assert.deepEqual(await env(p), [], 'com espaço, as duas saem'); const r = await rasc(p);
      assert.deepEqual(r.mudancas.novos.map(v => v.prov), ['N1', 'N2'], 'N1 e N2 voltam uma vez'); assert.deepEqual(r.mudancas.fotos.map(f => f.nome), [EY.nomes[0]]);
      k = await chaves(p); assert.deepEqual(k.filter(x => x.startsWith(X + '/')), [X + '/' + EX.nomes[1]], 'fica só a foto que a plataforma não guardou'); assert.deepEqual(k.filter(x => x.startsWith(Y + '/')), [Y + '/' + EY.nomes[1]]);
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator(`[data-fotofora="${X}"]`).waitFor();
      assert.match(await p.locator(`[data-fotofora="${X}"]`).innerText(), new RegExp(EX.nomes[1].replace(/\./g, '\\.'))); assert.equal(await p.locator(`[data-fotofora="${Y}"]`).count(), 1);
      await p.click(`[data-fotofora="${X}"] [data-ffbaixa]`); await p.waitForFunction(() => window.__share.length === 1); assert.deepEqual(await p.evaluate(() => window.__share[0]), [EX.nomes[1]], 'Baixar entrega');
      await p.click(`[data-fotofora="${X}"] [data-ffapaga]`); await p.locator(`[data-fotofora="${X}"]`).waitFor({ state: 'detached' });
      assert.ok(!(await chaves(p)).some(x => x.startsWith(X + '/')), 'Apagar tira');
      await ctx.close(); ok('D3 memória cheia: a aprovada e a devolvida ficam, com as fotos, e tentar de novo não repete; com espaço, saem, a foto fora fica com aviso, Baixar entrega e Apagar tira'); }

    // D4 · juiz 3 (P3-3): pai fora do cadastro ou N<k> desfeito trava o envio até a troca
    { const ctx = await contexto(), p = await aba(ctx), Z = '20261223-7001-7-dv07', EZ = enviada(Z, 1, 0); EZ.prop.mudancas.novos[0].pai = 'EQ99';
      await semeia(p, EZ); await mapa(p, comFora('mj7', { [Z]: ['N1'] })); await reabre(p);
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadBloq').waitFor();
      assert.match(await p.locator('#cadBloq').innerText(), /Antes de enviar, escolha outro equipamento de cima para N1 \(Equipamento fictício 1\): o equipamento de cima \(EQ99\) não está mais no cadastro\./);
      assert.ok(await p.locator('#cadEnviar').isDisabled() && await p.locator('#cadBaixar').isDisabled(), 'Enviar e Baixar travados');
      assert.match((await p.evaluate(() => { try { window.VAC_CAD_RASC.proposta(); return ''; } catch (e) { return e.message; } })), /não está mais no cadastro/, 'a chamada direta recusa');
      await p.evaluate(() => window.VAC_CAD_RASC.trocaPai('N1', 'EQ10')); await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRascLista').waitFor();
      assert.equal(await p.locator('#cadBloq').count(), 0); assert.ok(!(await p.locator('#cadEnviar').isDisabled()), 'depois da troca, Enviar solta');
      // N<k> desfeito: N2 sob EQ10, N1 passa para baixo de N2, e Desfazer tira N2
      await p.evaluate(() => window.VAC_CAD_RASC.novo('Equipamento fictício de cima', 'EQ10'));
      const n2 = (await rasc(p)).mudancas.novos.at(-1).prov; await p.evaluate(n2 => window.VAC_CAD_RASC.trocaPai('N1', n2), n2); await p.evaluate(() => window.VAC_CAD_RASC.desfazer());
      await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadBloq').waitFor();
      assert.match(await p.locator('#cadBloq').innerText(), new RegExp('o equipamento de cima \\(' + n2 + '\\) foi desfeito\\.')); assert.doesNotMatch(await p.locator('#cadBloq').innerText(), /não está mais no cadastro/);
      assert.match(await p.locator('#cadRascLista').innerText(), new RegExp('N1 · Equipamento fictício 1 \\(abaixo de ' + n2 + '\\) · o equipamento de cima \\(' + n2 + '\\) foi desfeito'));
      assert.ok(await p.locator('#cadEnviar').isDisabled());
      await p.evaluate(() => { location.hash = '#eq=N1'; }); await p.locator('#cadPaiFora').waitFor(); assert.match(await p.locator('#cadPaiFora').innerText(), new RegExp('O equipamento de cima \\(' + n2 + '\\) foi desfeito'));
      await p.selectOption('#cadPaiP', 'EQ01'); await p.click('#cadPaiOk'); await p.locator('#cadPaiFora').waitFor({ state: 'detached' });
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRascLista').waitFor(); assert.equal(await p.locator('#cadBloq').count(), 0); assert.ok(!(await p.locator('#cadEnviar').isDisabled()));
      await ctx.close(); ok('D4 pai fora do cadastro e N<k> desfeito: textos próprios, Enviar e Baixar travados (e a chamada direta recusa) até trocar o pai; depois, soltos'); }
    // D5 · juiz 4 (P2): devolução pela metade (o rascunho gravou, o aviso não): Enviar e Baixar tentam terminar antes; sem espaço, recusam; com espaço,
    // terminam e enviam; ao reabrir, nada volta repetido
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-8-dv08', EX = enviada(X, 2, 2);
      await semeia(p, EX); await mapa(p, comFora('mj8', { [X]: ['N1'] }));
      await p.evaluate(() => localStorage.setItem('teste.cheioRx', '^linha\\.cad\\.voltou$')); await reabre(p);
      assert.deepEqual((await rasc(p)).mudancas.novos.map(v => v.prov), ['N1', 'N2'], 'o rascunho gravou'); assert.deepEqual((await env(p)).map(x => x.id), [X], 'a enviada ficou (o aviso não gravou)');
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadDevMetade').waitFor();
      assert.match(await p.locator('#cadDevMetade').innerText(), /falta espaço no celular para terminar a devolução/i);
      await p.click('#cadBaixar'); await p.waitForFunction(() => /falta espaço no celular para terminar a devolução/i.test(document.getElementById('cadEnvSt').textContent), null, { timeout: 8000 });
      assert.equal(await p.evaluate(() => window.__share.length), 0, 'sem espaço, nada é enviado'); assert.deepEqual((await env(p)).map(x => x.id), [X]);
      assert.match(await p.evaluate(() => { try { window.VAC_CAD_RASC.proposta(); return ''; } catch (e) { return e.message; } }), /falta espaço no celular/i, 'a chamada direta recusa');
      await p.evaluate(() => localStorage.removeItem('teste.cheioRx'));   /* libera espaço sem reabrir e envia */
      await p.click('#cadBaixar'); await p.waitForFunction(() => window.__share.length === 1, null, { timeout: 8000 });
      const L = await env(p); assert.deepEqual(L.map(x => x.id).filter(i => i === X), [], 'a devolução terminou antes do envio'); assert.equal(L.length, 1);
      assert.deepEqual(L[0].prop.mudancas.novos.map(v => v.prov), ['N1', 'N2'], 'a proposta nova leva N1 e N2');
      await reabre(p); const r = await rasc(p), provs = [...(r ? r.mudancas.novos : []), ...(await env(p)).flatMap(x => x.prop.mudancas.novos)].map(v => v.prov);
      assert.deepEqual(provs.sort(), ['N1', 'N2'], 'ao reabrir nada volta repetido');
      await ctx.close(); ok('D5 devolução pela metade: sem espaço, Baixar diz que falta espaço e nada sai; com espaço, termina a devolução e envia; ao reabrir, N1 e N2 não se repetem'); }

    // D5a · juiz 4 (P2), o ciclo do juiz: o aviso da devolução não grava; libera espaço sem reabrir e envia; ao reabrir, nada repetido e nada mais a enviar de novo
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-15-dv15', EX = enviada(X, 2, 2);
      await semeia(p, EX); await mapa(p, comFora('mj13', { [X]: ['N1'] }));
      await p.evaluate(() => localStorage.setItem('teste.cheioRx', '^linha\\.cad\\.voltou$')); await reabre(p);
      assert.deepEqual((await env(p)).map(x => x.id), [X], 'a devolução ficou pela metade');
      await p.evaluate(() => localStorage.removeItem('teste.cheioRx')); await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadBaixar').waitFor();
      await p.click('#cadBaixar'); await p.waitForFunction(() => window.__share.length === 1, null, { timeout: 8000 });
      await reabre(p); const r = await rasc(p), L = await env(p), provs = [...(r ? r.mudancas.novos : []), ...L.flatMap(x => x.prop.mudancas.novos)].map(v => v.prov);
      assert.deepEqual(provs.sort(), ['N1', 'N2'], 'N1 e N2 uma vez só: ' + provs); assert.ok(!L.some(x => x.id === X), 'a antiga saiu');
      assert.equal(RVn(r), 0, 'nada voltou ao rascunho para enviar de novo');
      await ctx.close(); ok('D5a o ciclo do juiz (aviso não grava, libera espaço sem reabrir, envia, reabre): N1 e N2 uma vez só e nada para reenviar'); }

    // D5b · juiz 4 (P2): o segundo envio já aconteceu (versão anterior): a enviada antiga sai sem devolver de novo o que está na nova
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-9-dv09', Y = '20261223-7001-10-dv10', EX = enviada(X, 2, 2), EY = enviada(Y, 2, 2);
      await semeia(p, EX); await semeia(p, EY); await mapa(p, comFora('mj9', { [X]: ['N1'] })); await reabre(p);
      assert.deepEqual((await env(p)).map(x => x.id), [Y], 'a antiga sai, a nova fica'); const r = await rasc(p);
      assert.deepEqual(r ? r.mudancas.novos.map(v => v.prov) : [], [], 'nada repetido no rascunho'); assert.deepEqual(r ? r.mudancas.fotos : [], []); assert.deepEqual(r ? r.mudancas.posicoes : [], []);
      assert.ok(!(await chaves(p)).some(k => k.startsWith(X + '/')), 'as fotos da antiga saem'); assert.equal((await chaves(p)).filter(k => k.startsWith(Y + '/')).length, 2);
      await ctx.close(); ok('D5b com a proposta nova já enviada: a antiga sai sem devolver N1, N2, o pino e as fotos de novo'); }

    // D6 · juiz 4 (P3-2): o aviso das fotos fora nunca mostra foto que não existe
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-11-dv11', EX = enviada(X, 1, 2); EX.prop.mudancas.fotos[1] = { nome: 'EQ11_Camera-ficticia_20261223_03.jpg', eq: 'EQ11' }; EX.nomes = EX.prop.mudancas.fotos.map(f => f.nome);
      await semeia(p, EX); await mapa(p, { ...comFora('mj10', { [X]: ['N1'] }), fotosFora: { [X]: [EX.nomes[1]] } });
      await p.evaluate(() => localStorage.setItem('teste.cheioRx', '^linha\\.cad\\.voltou$')); await reabre(p);
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator(`[data-fotofora="${X}"]`).waitFor();
      await p.click(`[data-fotofora="${X}"] [data-ffapaga]`); await p.locator(`[data-fotofora="${X}"]`).waitFor({ state: 'detached' });
      assert.ok(!(await chaves(p)).includes(X + '/' + EX.nomes[1]), 'a foto saiu');
      await p.evaluate(() => localStorage.removeItem('teste.cheioRx')); await reabre(p); await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRasc').waitFor();
      assert.deepEqual(await env(p), [], 'a devolução termina'); assert.equal(await p.locator(`[data-fotofora="${X}"]`).count(), 0, 'sem aviso da foto apagada');
      assert.ok(!JSON.stringify(await p.evaluate(() => localStorage.getItem('linha.cad.fotosFora'))).includes(EX.nomes[1]));
      /* registro de uma foto cujo arquivo sumiu (limpeza do navegador): sai ao abrir */
      await p.evaluate(() => localStorage.setItem('linha.cad.fotosFora', JSON.stringify([{ id: '20261223-7001-12-dv12', nomes: ['EQ11_Camera-ficticia_20261223_04.jpg'], em: '2026-12-23T10:00:00.000Z' }])));
      await reabre(p); await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRasc').waitFor();
      assert.equal(await p.locator('[data-fotofora]').count(), 0, 'sem aviso de foto que não está no celular'); assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.fotosFora') || '[]').length), 0);
      await ctx.close(); ok('D6 o aviso das fotos fora não volta para a foto apagada nem mostra registro sem arquivo'); }

    // D7 · juiz 4 (P3-3): sem espaço para o rascunho, abrir de novo não acumula cópias das fotos
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-13-dv13', EX = enviada(X, 1, 2);
      await semeia(p, EX); await mapa(p, comFora('mj11', { [X]: ['N1'] }));
      await p.evaluate(() => localStorage.setItem('teste.cheioRx', '^linha\\.cad\\.rascunho$'));
      for (let i = 0; i < 3; i++) { await reabre(p); assert.equal((await chaves(p)).length, 2, 'abertura ' + (i + 1) + ': só as 2 fotos da enviada: ' + (await chaves(p)).join(' | ')); }
      assert.deepEqual((await env(p)).map(x => x.id), [X]); assert.equal(await rasc(p), null);
      await p.evaluate(() => localStorage.removeItem('teste.cheioRx')); await reabre(p);
      const r = await rasc(p), k = await chaves(p); assert.deepEqual(r.mudancas.novos.map(v => v.prov), ['N1']); assert.equal(k.length, 2, 'as 2 fotos agora no rascunho: ' + k.join(' | ')); assert.ok(k.every(x => x.startsWith(r.id + '/')));
      await ctx.close(); ok('D7 três aberturas sem espaço para o rascunho: o IndexedDB continua com as 2 fotos; com espaço, elas passam para o rascunho'); }

    // D2c · juiz 4 (P3-1): o equipamento de cima escolhido (select, sem foco) não volta ao primeiro quando a outra aba muda algo
    { const ctx = await contexto(), B = await aba(ctx), Z = '20261223-7001-14-dv14', EZ = enviada(Z, 1, 0); EZ.prop.mudancas.novos[0].pai = 'EQ99';
      await semeia(B, EZ); await mapa(B, comFora('mj12', { [Z]: ['N1'] })); await reabre(B);
      await B.evaluate(() => { location.hash = '#eq=N1'; }); await B.locator('#cadPaiFora').waitFor();
      const ops = await B.locator('#cadPaiP option').evaluateAll(o => o.map(x => x.value)); assert.ok(ops.length >= 3, 'opções: ' + ops); const esc = ops[2];
      await B.selectOption('#cadPaiP', esc); await B.locator('#cadCab').click();
      const A = await aba(ctx); await A.evaluate(() => window.VAC_CAD_RASC.pino('EQ11', 82, 62)); await B.waitForTimeout(400);
      assert.equal(await B.locator('#cadPaiP').inputValue(), esc, 'a escolha fica');
      await B.click('#cadPaiOk'); await B.locator('#cadPaiFora').waitFor({ state: 'detached' });
      const r = await rasc(B); assert.equal(r.mudancas.novos.find(v => v.prov === 'N1').pai, esc, 'Trocar grava o escolhido'); assert.ok(r.mudancas.posicoes.some(q => q.eq === 'EQ11'), 'o pino da outra aba fica');
      await ctx.close(); ok('D2c a escolha do equipamento de cima (sem foco) fica quando a outra aba muda o rascunho; Trocar grava o escolhido'); }

    const metade = async (p, X) => { await p.evaluate(() => localStorage.setItem('teste.cheioRx', '^linha\\.cad\\.voltou$')); await reabre(p);
      assert.deepEqual((await env(p)).map(x => x.id), [X], 'a devolução ficou pela metade'); await p.evaluate(() => localStorage.removeItem('teste.cheioRx')); };
    const inicio = async p => { await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRasc').waitFor(); };
    const status = (p, re) => p.waitForFunction(re => new RegExp(re, 'i').test(document.getElementById('cadEnvSt').textContent), re.source, { timeout: 8000 });

    // D8 · juiz 5 (P3-1): a pessoa desfez algo depois da devolução pela metade; o Enviar/Baixar termina a devolução, que muda o rascunho: o envio para e
    // pede para conferir a lista; o segundo toque envia o que está na tela
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-16-dv16', EX = enviada(X, 2, 2);
      await semeia(p, EX); await mapa(p, comFora('mj14', { [X]: ['N1'] })); await metade(p, X); await inicio(p);
      const antes = await rasc(p); await p.click('#cadDesfazer'); const desfeito = await rasc(p); assert.equal(RVn(desfeito), RVn(antes) - 1, 'desfez uma mudança');
      await p.click('#cadBaixar'); await status(p, /A devolução terminou e mudou o rascunho; confira a lista e envie de novo/);
      assert.equal(await p.evaluate(() => window.__share.length), 0, 'nada foi enviado'); assert.deepEqual(await env(p), [], 'a devolução terminou');
      const r = await rasc(p); assert.equal(RVn(r), RVn(antes), 'o que voltou está na lista, à vista');
      await p.click('#cadBaixar'); await p.waitForFunction(() => window.__share.length === 1, null, { timeout: 8000 });
      const L = await env(p); assert.equal(L.length, 1); assert.deepEqual(L[0].prop.mudancas.novos.map(v => v.prov), ['N1', 'N2']);
      await ctx.close(); ok('D8 a devolução que termina no Enviar/Baixar e muda o rascunho para o envio e pede para conferir; o segundo toque envia o que está na lista'); }

    // D9 · juiz 5 (P3-2): devolução pela metade que não cabe (50 equipamentos novos no rascunho), com memória livre: o motivo é o limite e a saída é o Desfazer
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-17-dv17', EX = enviada(X, 50, 0);
      await semeia(p, EX); await mapa(p, comFora('mj15', { [X]: ['N1'] })); await metade(p, X); await inicio(p);
      await p.click('#cadDesfazer'); await p.click('#cadDesfazer');   /* o pino do N1 e o N50 */
      await p.evaluate(() => window.VAC_CAD_RASC.novo('Equipamento fictício a mais', 'EQ01')); await reabre(p); await inicio(p);
      assert.deepEqual((await env(p)).map(x => x.id), [X], 'não coube: a enviada fica');
      const t = await p.locator('#cadDevMetade').innerText(); assert.match(t, /não cabe no rascunho \(até 50 equipamentos novos e 60 fotos\)/); assert.match(t, /Desfazer/); assert.doesNotMatch(t, /falta espaço/i);
      await p.click('#cadBaixar'); await status(p, /não cabe no rascunho/); assert.equal(await p.evaluate(() => window.__share.length), 0);
      await p.click('#cadDesfazer'); await p.click('#cadBaixar'); await status(p, /A devolução terminou e mudou o rascunho/);
      assert.deepEqual(await env(p), [], 'depois do Desfazer, a devolução termina'); assert.equal((await rasc(p)).mudancas.novos.length, 50);
      await ctx.close(); ok('D9 a devolução pela metade que não cabe diz o limite (não falta de espaço) e o Desfazer abre caminho'); }

    // D9b · juiz 5 (P3-2): o mapa novo não traz mais a proposta: o motivo é o mapa e a saída é Descartar a proposta
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-18-dv18', EX = enviada(X, 2, 2);
      await semeia(p, EX); await mapa(p, comFora('mj16', { [X]: ['N1'] })); await metade(p, X);
      await mapa(p, comFora('mj17', {})); await reabre(p); await inicio(p);
      const t = await p.locator('#cadDevMetade').innerText(); assert.match(t, /O mapa recebido não traz mais a proposta/); assert.match(t, /Descartar/); assert.doesNotMatch(t, /falta espaço/i);
      await p.click('#cadBaixar'); await status(p, /O mapa recebido não traz mais a proposta/); assert.equal(await p.evaluate(() => window.__share.length), 0);
      await p.click(`[data-desc="${X}"]`); await p.locator('#cadDevMetade').waitFor({ state: 'detached' });
      await p.click('#cadBaixar'); await p.waitForFunction(() => window.__share.length === 1, null, { timeout: 8000 });
      const L = await env(p); assert.equal(L.length, 1); assert.deepEqual(L[0].prop.mudancas.novos.map(v => v.prov), ['N1', 'N2'], 'o que já tinha voltado vai');
      await ctx.close(); ok('D9b o mapa sem a proposta diz isso (não falta de espaço) e Descartar a proposta solta o envio'); }

    // D10 · juiz 5 (P3-3): o mesmo N<k> em outra enviada, mas outro equipamento (nome ou pai diferentes): não some; a devolução espera, com aviso, e nada se perde
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-19-dv19', Y = '20261223-7001-20-dv20', EX = enviada(X, 2, 2), EY = enviada(Y, 1, 0);
      EY.prop.mudancas.novos[0] = { prov: 'N1', nome: 'Outro equipamento fictício', pai: 'EQ01' }; EY.prop.mudancas.posicoes = [];
      await semeia(p, EX); await semeia(p, EY); await mapa(p, comFora('mj18', { [X]: ['N1'] })); await reabre(p); await inicio(p);
      assert.deepEqual((await env(p)).map(x => x.id).sort(), [X, Y].sort(), 'a enviada X fica (não some)'); assert.equal(RVn(await rasc(p)), 0, 'nada misturado no rascunho');
      assert.equal((await chaves(p)).filter(k => k.startsWith(X + '/')).length, 2, 'as fotos de X ficam');
      const t = await p.locator(`[data-conflito="${X}"]`).innerText(); assert.match(t, /N1/); assert.match(t, /Equipamento fictício 1/); assert.match(t, /Outro equipamento fictício/); assert.match(t, new RegExp(Y));
      await p.click(`[data-desc="${Y}"]`); await reabre(p); await inicio(p);
      assert.deepEqual(await env(p), [], 'sem o outro N1, X volta'); const r = await rasc(p);
      assert.deepEqual(r.mudancas.novos.map(v => [v.prov, v.nome]), [['N1', 'Equipamento fictício 1'], ['N2', 'Equipamento fictício 2']]); assert.equal(await p.locator('[data-conflito]').count(), 0);
      await ctx.close(); ok('D10 o mesmo N<k> com outro nome ou pai em outra enviada: a devolução espera com aviso, nada some; sem o conflito, volta inteira'); }

    // D11 · juiz 5: envio em andamento numa aba e a devolução na outra: a devolução espera o envio; o envio leva a proposta de antes e nada se perde nem repete
    { const ctx = await contexto(), A = await aba(ctx), X = '20261223-7001-21-dv21', EX = enviada(X, 2, 2);
      await semeia(A, EX); await A.evaluate(() => window.VAC_CAD_RASC.pino('EQ11', 82, 62)); await inicio(A);
      await A.evaluate(() => { window.VAC_LINHA_CAD.compartilhar = L => new Promise(r => { window.__solta = () => { window.__share.push(L.map(x => x.name)); r('Compartilhado'); }; }); });
      await A.click('#cadBaixar'); await A.waitForFunction(() => typeof window.__solta === 'function', null, { timeout: 8000 });
      await mapa(A, comFora('mj19', { [X]: ['N1'] }));
      const B = await ctx.newPage(); B.on('pageerror', e => erros.push(e.message)); B.on('dialog', d => d.accept()); await B.goto(base); await B.locator('#cadCab').waitFor({ timeout: 8000 }); await B.waitForTimeout(800);
      assert.deepEqual((await env(B)).map(x => x.id), [X], 'durante o envio, a devolução espera'); assert.deepEqual((await rasc(B)).mudancas.novos, [], 'o rascunho do envio não muda');
      await A.evaluate(() => window.__solta()); await A.waitForFunction(() => window.__share.length === 1, null, { timeout: 8000 }); await B.evaluate(() => window.VAC_CAD_RASC.pronto);
      await B.waitForFunction(X => !JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]').some(x => x.id === X), X, { timeout: 8000 });
      const L = await env(B), r = await rasc(B); assert.equal(L.length, 1, 'só a proposta enviada'); assert.deepEqual(L[0].prop.mudancas.novos, [], 'o envio levou a proposta de antes (só o pino)');
      assert.ok(L[0].prop.mudancas.posicoes.some(q => q.eq === 'EQ11'));
      assert.deepEqual(r.mudancas.novos.map(v => v.prov), ['N1', 'N2'], 'N1 e N2 voltam ao rascunho novo'); assert.ok(r.id !== L[0].id);
      const k = await chaves(B); assert.equal(k.filter(x => x.startsWith(r.id + '/')).length, 2, 'as fotos no rascunho novo'); assert.ok(!k.some(x => x.startsWith(X + '/')));
      await ctx.close(); ok('D11 envio em andamento numa aba e devolução na outra: a devolução espera o envio terminar; nada se perde nem repete'); }

    // D11b · juiz 5: o mesmo com o Enviar ao Drive (preso no "Conferindo o que já está no Drive…", antes de a proposta.json sair)
    { const ctx = await contexto(), A = await aba(ctx), X = '20261223-7001-22-dv22', EX = enviada(X, 2, 2);
      await semeia(A, EX); await A.evaluate(() => window.VAC_CAD_RASC.pino('EQ11', 82, 62)); await inicio(A);
      await A.evaluate(() => { const C = window.VAC_LINHA_CAD; window.__drive = []; C.cap = async () => ({ cad: true });
        C.listar = () => new Promise(r => { window.__solta = () => r({ ok: true, arquivos: [] }); }); C.enviar = async (id, nome) => { window.__drive.push(nome); return { ok: true }; }; });
      await A.click('#cadEnviar'); await A.waitForFunction(() => typeof window.__solta === 'function', null, { timeout: 8000 });
      await mapa(A, comFora('mj20', { [X]: ['N1'] }));
      const B = await ctx.newPage(); B.on('pageerror', e => erros.push(e.message)); B.on('dialog', d => d.accept()); await B.goto(base); await B.locator('#cadCab').waitFor({ timeout: 8000 }); await B.waitForTimeout(800);
      assert.deepEqual((await env(B)).map(x => x.id), [X], 'durante o envio ao Drive, a devolução espera'); assert.deepEqual((await rasc(B)).mudancas.novos, [], 'o rascunho do envio não muda');
      await A.evaluate(() => window.__solta()); await A.waitForFunction(() => window.__drive.includes('proposta.json'), null, { timeout: 8000 }); await B.evaluate(() => window.VAC_CAD_RASC.pronto);
      await B.waitForFunction(X => !JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]').some(x => x.id === X), X, { timeout: 8000 });
      const L = await env(B), r = await rasc(B); assert.equal(L.length, 1); assert.equal(L[0].fim, 'drive'); assert.deepEqual(L[0].prop.mudancas.novos, [], 'o Drive recebeu a proposta de antes');
      assert.deepEqual(r.mudancas.novos.map(v => v.prov), ['N1', 'N2'], 'N1 e N2 no rascunho novo, uma vez'); assert.equal((await chaves(B)).filter(x => x.startsWith(r.id + '/')).length, 2);
      await ctx.close(); ok('D11b envio ao Drive em andamento numa aba e devolução na outra: a devolução espera; nada se perde nem repete'); }

    // D8b · juiz 5 (ajuste b): memória ainda cheia depois de desfazer algo: o primeiro toque já diz "Falta espaço…", não "A devolução terminou"
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-23-dv23', EX = enviada(X, 2, 2);
      await semeia(p, EX); await mapa(p, comFora('mj21', { [X]: ['N1'] })); await p.evaluate(() => localStorage.setItem('teste.cheioRx', '^linha\\.cad\\.voltou$')); await reabre(p); await inicio(p);
      assert.deepEqual((await env(p)).map(x => x.id), [X], 'pela metade'); await p.click('#cadDesfazer');
      await p.click('#cadBaixar'); await status(p, /Falta espaço no celular para terminar a devolução/);
      assert.doesNotMatch(await p.locator('#cadEnvSt').innerText(), /terminou/); assert.equal(await p.evaluate(() => window.__share.length), 0); assert.deepEqual((await env(p)).map(x => x.id), [X]);
      await ctx.close(); ok('D8b memória cheia depois de desfazer: o primeiro toque diz que falta espaço e nada sai'); }

    // D10b · juiz 5 (ajustes c e d): no aviso do conflito, cada saída com a sua frase e o seu botão; descartar a outra proposta já devolve, sem reabrir
    { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-24-dv24', Y = '20261223-7001-25-dv25', EX = enviada(X, 2, 2), EY = enviada(Y, 1, 0);
      EY.prop.mudancas.novos[0] = { prov: 'N1', nome: 'Outro equipamento fictício', pai: 'EQ01' }; EY.prop.mudancas.posicoes = [];
      await semeia(p, EX); await semeia(p, EY); await mapa(p, comFora('mj22', { [X]: ['N1'] })); await reabre(p); await inicio(p);
      const c = p.locator(`[data-conflito="${X}"]`), t = await c.innerText();
      assert.match(t, new RegExp(`Para ela voltar, descarte a proposta ${Y}: ${Y} sai deste celular, com as fotos, e não volta\\.`));
      assert.match(t, new RegExp(`Ou descarte a proposta ${X}: ${X} sai deste celular, com as fotos, e não volta\\.`));
      assert.equal(await c.locator(`[data-cdesc="${Y}"]`).count(), 1); assert.equal(await c.locator(`[data-cdesc="${X}"]`).count(), 1);
      await c.locator(`[data-cdesc="${Y}"]`).click(); await p.locator('[data-conflito]').waitFor({ state: 'detached', timeout: 8000 });
      await p.waitForFunction(() => JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]').length === 0, null, { timeout: 8000 });
      assert.deepEqual((await rasc(p)).mudancas.novos.map(v => v.prov), ['N1', 'N2'], 'X voltou sem reabrir');
      await ctx.close(); ok('D10b o aviso do conflito separa as saídas (descartar Y ou X, que não voltam), com botões; descartar a outra devolve na hora'); }

    // D10c · CAD-CONFLITO-RASC (25/12/2026): o rascunho do conflito foi enviado, ou o N1 dele foi desfeito: o aviso diz onde o outro N1 está agora
    for (const enviou of [true, false]) { const ctx = await contexto(), p = await aba(ctx), X = '20261223-7001-27-dv27'; await p.evaluate(() => window.VAC_CAD_RASC.novo('Outro equipamento fictício', 'EQ01'));
      await semeia(p, enviada(X, 2, 2)); await mapa(p, comFora('mj24', { [X]: ['N1'] })); await reabre(p); await inicio(p); const c = p.locator(`[data-conflito="${X}"]`); assert.match(await c.innerText(), /deste rascunho/);
      if (enviou) { const Y = (await rasc(p)).id; await p.click('#cadBaixar'); await p.waitForFunction(() => window.__share.length === 1, null, { timeout: 8000 }); await p.locator(`[data-env="${Y}"]`).waitFor(); const t = await c.innerText(); assert.ok(!/deste rascunho/.test(t), 'texto velho: ' + t); assert.ok(t.includes('(Outro equipamento fictício) da proposta ' + Y)); assert.equal(await c.locator(`[data-cdesc="${Y}"]`).count(), 1); }
      else { await p.click('#cadDesfazer'); const t = await c.innerText(); assert.ok(!/deste rascunho/.test(t), 'texto velho: ' + t); assert.match(t, /já pode voltar/); await reabre(p); assert.deepEqual((await rasc(p)).mudancas.novos.map(v => v.prov), ['N1', 'N2'], 'voltou'); }
      await ctx.close(); ok('D10c o aviso do conflito acompanha o rascunho ' + (enviou ? 'enviado' : 'desfeito')); }

    // D12 · juiz 5 (ajuste a): sem Web Locks, a devolução não mexe no rascunho enquanto um envio está marcado; termina quando o envio acaba
    { const ctx = await contexto(); await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'locks', { get: () => undefined, configurable: true }));
      const A = await aba(ctx), X = '20261223-7001-26-dv26', EX = enviada(X, 2, 2);
      assert.equal(await A.evaluate(() => navigator.locks), undefined, 'sem Web Locks');
      await semeia(A, EX); await A.evaluate(() => window.VAC_CAD_RASC.pino('EQ11', 82, 62)); await inicio(A);
      await A.evaluate(() => { window.VAC_LINHA_CAD.compartilhar = L => new Promise(r => { window.__solta = () => { window.__share.push(L.map(x => x.name)); r('Compartilhado'); }; }); });
      await A.click('#cadBaixar'); await A.waitForFunction(() => typeof window.__solta === 'function', null, { timeout: 8000 });
      await mapa(A, comFora('mj23', { [X]: ['N1'] }));
      const B = await ctx.newPage(); B.on('pageerror', e => erros.push(e.message)); B.on('dialog', d => d.accept()); await B.goto(base); await B.locator('#cadCab').waitFor({ timeout: 8000 }); await B.evaluate(() => window.VAC_CAD_RASC.pronto); await B.waitForTimeout(300);
      assert.deepEqual((await env(B)).map(x => x.id), [X], 'durante o envio, a devolução espera'); const r0 = await rasc(B); assert.deepEqual(r0.mudancas.novos, [], 'o rascunho do envio não muda');
      assert.equal(r0.mudancas.posicoes.length, 1);
      await A.evaluate(() => window.__solta()); await A.waitForFunction(() => window.__share.length === 1, null, { timeout: 8000 });
      await B.waitForFunction(X => !JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]').some(x => x.id === X), X, { timeout: 8000 });
      const L = await env(B), r = await rasc(B); assert.equal(L.length, 1); assert.deepEqual(L[0].prop.mudancas.novos, [], 'o envio levou a proposta de antes');
      assert.deepEqual(r.mudancas.novos.map(v => v.prov), ['N1', 'N2'], 'N1 e N2 no rascunho novo, uma vez'); assert.equal((await chaves(B)).filter(x => x.startsWith(r.id + '/')).length, 2);
      await ctx.close(); ok('D12 sem Web Locks: durante o envio marcado, a devolução não mexe no rascunho; quando o envio termina, ela volta, sem perder nem repetir'); }

    // D12b a D12d · juiz: a marca de envio (sem Web Locks)
    { const semLocks = async () => { const ctx = await contexto(); await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'locks', { get: () => undefined, configurable: true })); return ctx; };
      const marca = (p, ms) => p.evaluate(ms => localStorage.setItem('linha.cad.envioAtivo', JSON.stringify({ id: 'x', vivo: Date.now() + ms, aba: 'outra' })), ms);
      { const ctx = await semLocks(), p = await aba(ctx), X = '20261223-7001-27-dv27', EX = enviada(X, 2, 2);
        await semeia(p, EX); await marca(p, 3600000); await mapa(p, comFora('mj24', { [X]: ['N1'] })); await reabre(p);
        assert.deepEqual(await env(p), [], 'relógio errado: a marca no futuro não segura a devolução'); assert.deepEqual((await rasc(p)).mudancas.novos.map(v => v.prov), ['N1', 'N2']);
        await ctx.close(); ok('D12b marca de envio com hora 1 h no futuro: vale como velha, a devolução termina'); }
      { const ctx = await semLocks(), p = await aba(ctx), X = '20261223-7001-28-dv28', EX = enviada(X, 2, 2);
        await semeia(p, EX); await mapa(p, comFora('mj25', { [X]: ['N1'] })); await p.evaluate(() => localStorage.setItem('teste.cheioRx', '^linha\\.cad\\.voltou$')); await reabre(p); await inicio(p);
        assert.deepEqual((await env(p)).map(x => x.id), [X], 'pela metade'); await p.evaluate(() => localStorage.removeItem('teste.cheioRx')); await marca(p, 0);
        await p.click('#cadBaixar'); await status(p, /Há um envio em andamento neste celular; espere ele terminar e tente de novo\./);
        assert.doesNotMatch(await p.locator('#cadEnvSt').innerText(), /Falta espaço/); assert.equal(await p.evaluate(() => window.__share.length), 0); assert.deepEqual((await env(p)).map(x => x.id), [X]);
        await ctx.close(); ok('D12c recusa por envio em andamento: texto próprio, sem falar em falta de espaço'); }
      { const ctx = await semLocks(), p = await aba(ctx);
        await p.evaluate(() => window.VAC_CAD_RASC.pino('EQ11', 82, 62)); await inicio(p);
        await p.evaluate(() => { window.VAC_LINHA_CAD.compartilhar = L => new Promise(r => { window.__solta = () => { window.__share.push(L.map(x => x.name)); r('Compartilhado'); }; }); });
        await p.click('#cadBaixar'); await p.waitForFunction(() => typeof window.__solta === 'function', null, { timeout: 8000 });
        await marca(p, 0); await p.evaluate(() => window.__solta()); await p.waitForFunction(() => window.__share.length === 1, null, { timeout: 8000 }); await p.waitForTimeout(500);
        assert.equal(await p.evaluate(() => (JSON.parse(localStorage.getItem('linha.cad.envioAtivo') || 'null') || {}).aba), 'outra', 'a marca da outra aba fica');
        await ctx.close(); ok('D12d o envio que termina só tira a própria marca; a da outra aba fica'); }
      { const ctx = await semLocks(), p = await aba(ctx);
        await p.evaluate(() => window.VAC_CAD_RASC.pino('EQ11', 82, 62)); await inicio(p); await p.click('#cadBaixar'); await p.waitForFunction(() => window.__share.length === 1, null, { timeout: 8000 }); await p.waitForTimeout(500);
        assert.equal(await p.evaluate(() => localStorage.getItem('linha.cad.envioAtivo')), null, 'a própria marca sai');
        await ctx.close(); ok('D12e a própria marca sai quando o envio termina'); } }

    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'nenhum pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
  console.log('ok cad-celular-devolve');
})().catch(e => { console.error(e); process.exit(1); });
