// CHK-PEDIDOS · NOK no celular pede ação ou OS, contra o receptor de verdade em Node e com dados fictícios.
//  1. desligado (de fábrica): documento, tela do NOK e resposta são os de sempre;
//  2. ligado: pede, vê o pedido, troca, tira, e OK não leva pedido; o pedido chega no documento que a Linha 360° importa;
//  3. receptor antigo que descarta a escolha é avisado; celular antigo responde no mesmo checklist.
const path = require('path');
require('./chk-telas-base.cjs')('chk-pedidos', ({ assert, ok, ate, cabe, celular, pronto, monta }) => {
  const liga = m => m.evaluate(() => localStorage.setItem('linha.avisos', JSON.stringify({ v: 1, geradoEm: '2026-12-23T12:00:00.000Z', ev: {}, pedidos: true })));
  const abre = async (m, id) => { await m.a('abrir', `[data-id="${id}"]`).click(); await m.locator('#tnDoc').waitFor(); await ate(async () => (await m.t('sincronizar', id)).ok, 'lido'); await m.a('irPreencher').click(); await m.a('abaP', '[data-k="todos"]').click(); };
  const nok = async (m, i) => { await m.a('resp', `[data-id="${i}"][data-k="nok"]`).click(); await m.h('Registrar NOK'); }, salva = async m => { await m.a('salvaR').click(); await m.diz(/^(Resposta guardada|Nada mudou)\.$/); }, escreve = async m => { await m.fill('#tnObs', 'Correia solta'); await m.fill('#tnSem', 'Área molhada'); };
  const novo = async com => { const p = await pronto(); if (com) await liga(p.m); await monta(p.m); await p.m.a('enviar').click(); const folha = await p.m.locator('.ov').innerText(); await p.m.a('mandar').click(); await p.m.diz(/^Enviado ao 3º turno: [^.]*\.$/); await p.m.context().close(); return { D: p.D, id: p.D.ids()[0], folha }; };
  return {
    async desligado() {
      const { D, id, folha } = await novo(false), d = D.doc(id), i = d.lista.find(x => x.cat === 'LIM').id; assert.equal('pedir' in d, false); assert.doesNotMatch(folha, /ação ou OS/); const a = await celular(D, { eu: 'P1' }); await liga(a); await abre(a, id); await nok(a, i); assert.equal(await a.locator('#tnPede').count(), 0, 'vale o que foi no checklist'); await escreve(a); await salva(a);
      await ate(() => D.doc(id).respostas.length === 1, 'no Drive'); assert.equal('pede' in D.doc(id).respostas[0], false); assert.equal('pedidos' in D.doc(id), false); await a.context().close(); ok('desligado: documento, tela e resposta de sempre'); },
    async ligado() {
      const { D, id, folha } = await novo(true), d = D.doc(id), L = d.lista.filter(x => x.cat === 'LIM').map(x => x.id), P = () => (D.doc(id).pedidos || []).map(p => [p.item, p.tipo, p.porId]); assert.equal(d.pedir, true); assert.match(folha, /No NOK\s+Pode pedir ação ou OS/);
      const a = await celular(D, { eu: 'P1', w: 320, h: 568 }); await abre(a, id); await nok(a, L[0]); assert.equal(await a.a('pede', '[data-k=""]').getAttribute('aria-pressed'), 'true', 'começa em Não'); await escreve(a); await a.a('pede', '[data-k="os"]').click(); assert.equal(await a.inputValue('#tnObs'), 'Correia solta'); await cabe(a, 'pedido no NOK');
      for (const b of await a.a('pede').all()) { const r = await b.boundingBox(); assert.ok(r.height >= 44 && r.width >= 44, 'toque'); } if (process.env.CAPTURAS) { await a.locator('#tnPede').scrollIntoViewIfNeeded(); await a.screenshot({ path: path.join(process.env.CAPTURAS, 'pedido-320.png') }); }
      await salva(a); await ate(() => P().length === 1, 'pedido no Drive'); assert.deepEqual(P(), [[L[0], 'os', 'P1']]); await a.locator(`[data-q="${L[0]}"]`, { hasText: 'Pediu OS' }).waitFor();
      const b = await celular(D, { eu: 'P2' }); await abre(b, id); await b.a('tambem', `[data-id="${L[0]}"]`).click(); await nok(b, L[0]); assert.match(await b.innerText('#tnPede'), /OS já pedida por/); await escreve(b); await b.a('pede', '[data-k="acao"]').click(); await salva(b); await ate(() => P().length === 2, 'ação também'); await b.context().close();
      // trocar e tirar; repetir igual não grava outra
      await nok(a, L[0]); assert.equal(await a.a('pede', '[data-k="os"]').getAttribute('aria-pressed'), 'true', 'volta com o que pediu'); const n = D.doc(id).respostas.length; await salva(a); assert.equal(D.doc(id).respostas.length, n); await nok(a, L[0]); await a.a('pede', '[data-k=""]').click(); await salva(a); await ate(() => P().length === 1, 'tirou'); assert.deepEqual(P(), [[L[0], 'acao', 'P2']]);
      // mudou de ideia dentro da tela: OK não leva pedido
      await nok(a, L[1]); await a.a('pede', '[data-k="os"]').click(); await a.a('vItem', '[data-k="ok"]').click(); assert.equal(await a.locator('#tnPede').count(), 0); await salva(a); await ate(() => D.doc(id).respostas.some(r => r.item === L[1]), 'OK'); assert.equal('pede' in D.doc(id).respostas.find(r => r.item === L[1]), false); assert.equal(P().length, 1); await a.context().close();
      ok('ligado: pede, troca e tira; duas pessoas; OK não leva pedido'); },
    async antigo() {
      const p = await pronto(), post = p.D.R.post; p.D.R.post = o => { if (o.acao === 'chkEnviar') { o = JSON.parse(JSON.stringify(o)); for (const k of Object.keys(o.chk)) if (o.chk[k] && o.chk[k].pedir) delete o.chk[k].pedir; } return post(o); }; await liga(p.m); await monta(p.m); await p.m.a('enviar').click(); await p.m.a('mandar').click(); await p.m.diz(/^Enviado .*Sem o pedido de ação ou OS: o Drive ainda não aceita/); await p.m.context().close();
      // modelo com cronômetro num receptor que descarta a escolha: salva e avisa
      const q = await pronto(), pq = q.D.R.post; q.D.R.post = o => { o = JSON.parse(JSON.stringify(o)); for (const k of Object.keys(o.chk || {})) if (o.chk[k] && o.chk[k].crono) delete o.chk[k].crono; return pq(o); }; await monta(q.m); await q.m.a('crPor', '[data-k="total"]').click(); await q.m.evaluate(() => history.back()); await q.m.sub('2 de 3'); await q.m.a('salvarModelo').click(); await q.m.fill('#tnMod', 'Modelo fictício'); await q.m.a('modNovo').click(); await q.m.diz(/^Modelo salvo: Modelo fictício\. Sem o cronômetro: o Drive ainda não aceita/); await q.m.context().close(); ok('receptor antigo: avisa e o checklist segue'); },
  };
});
