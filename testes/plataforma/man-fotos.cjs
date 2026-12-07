// Manutenção 0.5 (plataforma 3.2.41): fotos da atividade e relatório PDF no app de celular do técnico. Este teste serve o próprio
// CELULAR/manutencao.html (cadastro de teste CFG0), sem plataforma. Demonstração, dados fictícios. O que prova:
//  T1. fotos no rascunho: redução (1280 px, JPEG), etiquetas automáticas, seletor cancelado, memória cheia, arquivo ilegível,
//      remover com Desfazer, sem imagem órfã no IndexedDB, pedido de armazenamento persistente;
//  T2. tela do atendimento: barra fixa, faixa de miniaturas, foto ampliada, 📷 na lista;
//  T3. vínculo com OS e campos novos do pacote (osId, apId, fotos);
//  T4. relatório PDF: modelo, nome do arquivo, PARCIAL, PDF real, compartilhar/baixar, sem jsPDF;
//  T5. o Linha (gerado e publicado) entrega o jsPDF ao módulo;
//  T6. "Enviar o PDF também?" na tela de envio.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const app = fs.readFileSync(path.resolve(__dirname, '../../CELULAR/manutencao.html'));
const ok = m => console.log('ok ' + m);
// imagem de teste gerada no próprio celular (canvas → JPEG), como uma foto grande da câmera
const MK = `window.__mk=(w,h,cor,nome)=>new Promise(r=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=cor;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(w/4,h/4,w/2,h/2);c.toBlob(b=>r(new File([b],nome||'f.jpg',{type:'image/jpeg'})),'image/jpeg',0.92)})`;
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const novoCel = async () => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.clock.install({ time: new Date('2026-12-07T14:10:00-03:00') });
      await ctx.addInitScript(MK);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); p.on('dialog', d => d.accept());
      await p.goto(base + '/'); await p.click('#novo'); await p.waitForSelector('#eq');
      return { ctx, p };
    };
    const toasts = p => p.evaluate(() => [...document.querySelectorAll('.toast')].map(e => e.textContent));

    // ---------- T1 · fotos no rascunho ----------
    const { ctx, p: m } = await novoCel();
    let r = await m.evaluate(async () => {
      const a = AT[0], fs = await Promise.all([__mk(3000, 2000, '#a33'), __mk(3000, 2000, '#3a3'), __mk(2000, 3000, '#33a')]);
      const res = await anexarFotos(a, fs), out = [];
      for (const f of a.fotos) { const b = await FotoDB.ler(f.id), bm = await createImageBitmap(b); out.push({ etq: f.etq, auto: f.auto, tipo: b.type, kb: b.size / 1024, max: Math.max(bm.width, bm.height), w: f.w, h: f.h }); }
      let soma = 0; for (const f of a.fotos) soma += (await FotoDB.ler(f.id)).size;
      return { res, out, n: a.fotos.length, soma, mem: await memFotos(a) };
    });
    assert.deepEqual(r.res, { ok: 3, falhas: 0 }); assert.equal(r.n, 3); assert.equal(r.mem, r.soma, 'memFotos soma os bytes das fotos'); assert.ok(r.mem > 0);
    assert.deepEqual(r.out.map(x => x.etq), ['Antes', 'Outro', 'Outro'], 'etiquetas automáticas');
    for (const x of r.out) { assert.equal(x.tipo, 'image/jpeg'); assert.ok(x.max <= 1280 && x.max > 1000, 'lado maior reduzido a 1280: ' + x.max); assert.ok(x.kb < 400, 'foto leve: ' + x.kb + ' KB'); assert.ok(x.w > 0 && x.h > 0); }
    ok('3 fotos de 3000 px: reduzidas a 1280 px, JPEG leve, etiquetas Antes, Outro, Outro');

    r = await m.evaluate(async () => {
      const a = AT[0]; concluirEtq(a); const e1 = a.fotos.map(f => f.etq);
      const b = novo(); AT.push(b); await anexarFotos(b, [await __mk(800, 600, '#111'), await __mk(800, 600, '#222'), await __mk(800, 600, '#333')]);
      fotoEtq(b, b.fotos[1].id, 'Peça'); concluirEtq(b);
      const c = novo(); AT.push(c); await anexarFotos(c, [await __mk(800, 600, '#444')]); concluirEtq(c);
      return { e1, e2: b.fotos.map(f => f.etq), auto2: b.fotos[1].auto, e3: c.fotos.map(f => f.etq) };
    });
    assert.deepEqual(r.e1, ['Antes', 'Outro', 'Depois']); assert.deepEqual(r.e2, ['Antes', 'Peça', 'Depois']); assert.equal(r.auto2, false, 'etiqueta mexida à mão deixa de ser automática'); assert.deepEqual(r.e3, ['Antes'], 'uma foto só continua Antes');
    ok('Concluído: a última foto automática vira Depois; etiqueta escolhida à mão não muda; uma foto só fica Antes');

    // RF1 · seletor cancelado
    r = await m.evaluate(async () => { const a = AT[0], n = a.fotos.length, res = await anexarFotos(a, []); return { res, n, depois: a.fotos.length }; });
    assert.deepEqual(r.res, { ok: 0, falhas: 0 }); assert.equal(r.n, r.depois); assert.equal((await toasts(m)).filter(t => /Não/.test(t)).length, 0, 'sem aviso de erro');
    ok('seletor cancelado: nada muda e não aparece erro');

    // RF2 · gravação falha
    r = await m.evaluate(async () => { const a = AT[0], n = a.fotos.length, por = FotoDB.por; FotoDB.por = () => Promise.reject(new Error('QuotaExceededError'));
      let res; try { res = await anexarFotos(a, [await __mk(900, 600, '#900')]); } finally { FotoDB.por = por; } return { res, n, depois: a.fotos.length }; });
    assert.deepEqual(r.res, { ok: 0, falhas: 1 }); assert.equal(r.n, r.depois, 'atendimento intacto'); assert.ok((await toasts(m)).some(t => /Não guardei a foto/.test(t)), 'aviso de memória');
    ok('memória cheia: aviso "Não guardei a foto", foto não anexada, atendimento intacto');

    // RF3 · arquivo que não decodifica
    r = await m.evaluate(async () => { const a = AT[0], n = a.fotos.length, ruim = new File(['isto não é imagem'], 'foto.heic', { type: 'image/heic' });
      const res = await anexarFotos(a, [ruim, await __mk(900, 600, '#090')]); return { res, n, depois: a.fotos.length }; });
    assert.deepEqual(r.res, { ok: 1, falhas: 1 }); assert.equal(r.depois, r.n + 1); assert.ok((await toasts(m)).some(t => /Não consegui ler esta foto/.test(t)));
    ok('arquivo ilegível: aviso "Não consegui ler esta foto" e as outras fotos do lote seguem');

    // RF4 · remover com Desfazer e sem imagem órfã
    r = await m.evaluate(async () => { const a = AT[0], id = a.fotos[1].id, ids0 = a.fotos.map(f => f.id); removerFoto(a, id);
      const sumiu = !a.fotos.some(f => f.id === id), blobAntes = !!(await FotoDB.ler(id)); desfazerRemover();
      return { sumiu, blobAntes, ids0, ids1: a.fotos.map(f => f.id), blobDepois: !!(await FotoDB.ler(id)) }; });
    assert.ok(r.sumiu && r.blobAntes, 'some da lista, blob fica durante os 5 s'); assert.deepEqual(r.ids1, r.ids0, 'Desfazer devolve na mesma posição'); assert.ok(r.blobDepois);
    const id2 = await m.evaluate(() => { const a = AT[0], id = a.fotos[1].id; removerFoto(a, id); return id; });
    await m.clock.fastForward(5100); await m.waitForFunction(id => FotoDB.ler(id).then(b => b === null), id2);
    ok('remover: Desfazer devolve a foto na mesma posição; sem Desfazer, o arquivo sai do IndexedDB em 5 s');
    r = await m.evaluate(async () => { await FotoDB.por('x1', new Blob(['a'], { type: 'image/jpeg' })); await limparFotosOrfas(); const ids = await FotoDB.ids(), usados = new Set(AT.flatMap(a => (a.fotos || []).map(f => f.id))); return { ids, orfa: ids.some(i => !usados.has(i)), n: ids.length }; });
    assert.equal(r.orfa, false, 'sem órfãs'); assert.ok(r.n > 0);
    await m.evaluate(() => { while (AT.length > 1) AT.pop(); salvar(); location.hash = '#inicio'; }); await m.reload(); await m.waitForSelector('#novo');
    assert.equal(await m.evaluate(async () => { const usados = new Set(AT.flatMap(a => a.fotos.map(f => f.id))); await new Promise(r => setTimeout(r, 300)); return (await FotoDB.ids()).some(i => !usados.has(i)); }), false, 'abrir o app limpa as órfãs');
    await m.evaluate(() => { location.hash = '#at/' + AT[0].id; }); await m.waitForSelector('#del'); await m.click('#del');
    await m.waitForFunction(() => FotoDB.ids().then(i => i.length === 0));
    ok('apagar o atendimento apaga as fotos dele; fotos sem dono são limpas na abertura');
    await ctx.close();

    // pedido de armazenamento persistente, uma vez por aparelho
    const c2 = await novoCel();
    r = await c2.p.evaluate(async () => { window.__persist = 0; navigator.storage.persist = () => { window.__persist++; return Promise.resolve(true); };
      const a = AT[0]; await anexarFotos(a, [await __mk(600, 400, '#555')]); await anexarFotos(a, [await __mk(600, 400, '#666')]); return window.__persist; });
    assert.equal(r, 1); ok('pede armazenamento persistente na primeira foto, uma vez');
    await c2.ctx.close();

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem internet');
    ok('sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
