// Manutenção 0.5 (plataforma 3.2.41): fotos da atividade e relatório PDF no app de celular do técnico. Este teste serve o próprio
// CELULAR/manutencao.html (cadastro de teste CFG0), sem plataforma. Demonstração, dados fictícios. O que prova:
//  T1. fotos no rascunho: redução (1280 px, JPEG), etiquetas automáticas, seletor cancelado, memória cheia, arquivo ilegível,
//      remover com Desfazer, sem imagem órfã no IndexedDB, pedido de armazenamento persistente;
//  T2. tela do atendimento: barra fixa, faixa de miniaturas, foto ampliada, 📷 na lista;
//  T3. vínculo com OS e campos novos do pacote (osId, apId, fotos);
//  T4. relatório PDF: modelo, nome do arquivo, PARCIAL, PDF real, compartilhar/baixar, sem jsPDF;
//  T5. o Linha (gerado e publicado) entrega o jsPDF ao módulo;
//  T6. "Enviar o PDF também?" na tela de envio.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { spawnSync } = require('child_process');
const app = require('../../scripts/html.cjs').current().text('celular/manutencao');
const ok = m => console.log('ok ' + m);
const JSPDF = require('../../scripts/html.cjs').load().text('biblioteca/jspdf');   // o mesmo jsPDF que o Linha entrega ao módulo
// imagem de teste gerada no próprio celular (canvas → JPEG), como uma foto grande da câmera
const MK = `window.__mk=(w,h,cor,nome)=>new Promise(r=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=cor;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(w/4,h/4,w/2,h/2);c.toBlob(b=>r(new File([b],nome||'f.jpg',{type:'image/jpeg'})),'image/jpeg',0.92)})`;
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const novoCel = async (op = {}) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.clock.install({ time: new Date('2026-12-07T14:10:00-03:00') });
      await ctx.addInitScript(MK);
      if (op.jspdf) await ctx.addInitScript('window.VAC_LINHA_JSPDF=()=>{if(!window.jspdf)(0,eval)(' + JSON.stringify(JSPDF) + ');return window.jspdf&&window.jspdf.jsPDF}');
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); p.on('dialog', d => d.accept());
      await p.addInitScript(() => (window.VAC_TUDO = true)); // formulário numa tela só (os passos têm teste próprio: man-passos)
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

    // ---------- T2 · tela do atendimento ----------
    const t2 = await novoCel(), m2 = t2.p, vp = m2.viewportSize();
    const jpgs = async (n, w = 3000, h = 2000) => (await m2.evaluate(async ([n, w, h]) => { const out = []; for (let i = 0; i < n; i++) { const f = await __mk(w, h, ['#a33', '#3a3', '#33a'][i % 3]); out.push(Array.from(new Uint8Array(await f.arrayBuffer()))); } return out; }, [n, w, h])).map((a, i) => ({ name: 'f' + i + '.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(a) }));
    const escolher = async (seletor, arquivos) => { const [fc] = await Promise.all([m2.waitForEvent('filechooser'), m2.click(seletor)]); const mult = fc.isMultiple(); await fc.setFiles(arquivos); return mult; };
    assert.equal(await m2.locator('#fotoCam').getAttribute('capture'), 'environment', 'câmera traseira'); assert.equal(await m2.locator('#fotoGal').getAttribute('capture'), null); assert.notEqual(await m2.locator('#fotoGal').getAttribute('multiple'), null);
    assert.equal(await escolher('#bFoto', await jpgs(1)), false, 'câmera: uma foto por vez');
    await m2.waitForFunction(() => document.querySelectorAll('#fotos .fth').length === 1); await m2.waitForSelector('#outra');
    const [fcO] = await Promise.all([m2.waitForEvent('filechooser'), m2.click('#outra')]); await fcO.setFiles([]);
    ok('📷 Foto abre a câmera traseira; depois da foto aparece "+ Outra foto", que abre a câmera de novo');
    assert.equal(await escolher('#bGal', await jpgs(2)), true, 'galeria: várias fotos de uma vez');
    await m2.waitForFunction(() => document.querySelectorAll('#fotos .fth').length === 3); assert.equal(await m2.locator('#outra').count(), 0, 'vindo da galeria, sem "+ Outra foto"');
    assert.deepEqual(await m2.locator('#fotos .fth i').allTextContents(), ['Antes', 'Outro', 'Outro']);
    await m2.waitForFunction(() => /Salvo neste celular · 3 fotos · (\d+,\d MB|\d+ KB)/.test(document.querySelector('#selo').textContent));
    await m2.evaluate(() => scrollTo(0, document.body.scrollHeight)); let bb = await m2.locator('#bFoto').boundingBox();
    assert.ok(bb.height >= 56 && bb.y >= 0 && bb.y + bb.height <= vp.height + 1, 'barra fixa visível no fim da rolagem: ' + JSON.stringify(bb));
    ok('galeria aceita várias fotos; faixa com 3 miniaturas e etiquetas; selo "Salvo neste celular · 3 fotos · tamanho"; barra fixa de 56 px');
    await m2.click('[data-s3="pend"]'); await m2.click('[data-s3="conc"]');
    assert.deepEqual(await m2.evaluate(() => AT[0].fotos.map(f => f.etq)), ['Antes', 'Outro', 'Depois']); ok('tocar em Concluído marca a última foto como Depois');

    await m2.click('#fotos .fth[data-i="1"]'); await m2.waitForSelector('#vw #vImg');
    assert.match(await m2.locator('#vw .vwt b').textContent(), /Foto 2 de 3/);
    await m2.click('#vw .chip[data-etq="Peça"]'); await m2.fill('#vLeg', 'selo novo');
    assert.deepEqual(await m2.evaluate(() => { const f = AT[0].fotos[1]; return [f.etq, f.auto, f.leg]; }), ['Peça', false, 'selo novo']);
    await m2.click('#vRem'); await m2.waitForFunction(() => !document.querySelector('#vw') && AT[0].fotos.length === 2);
    assert.equal(await m2.locator('.toast button').textContent(), 'Desfazer'); await m2.click('.toast button');
    assert.deepEqual(await m2.evaluate(() => AT[0].fotos.map(f => f.leg)), ['', 'selo novo', ''], 'Desfazer devolve a foto na mesma posição');
    await m2.click('#fotos .fth[data-i="0"]'); await m2.waitForSelector('#vw #vImg');
    const [fcT] = await Promise.all([m2.waitForEvent('filechooser'), m2.click('label[for="vArq"]')]); await fcT.setFiles(await jpgs(1, 600, 400));
    await m2.waitForFunction(() => AT[0].fotos[0].w === 600); assert.equal(await m2.evaluate(() => AT[0].fotos[0].etq), 'Antes', 'trocar mantém a etiqueta');
    assert.equal(await m2.evaluate(async () => (await createImageBitmap(await FotoDB.ler(AT[0].fotos[0].id))).width), 600, 'o arquivo guardado é o novo');
    await m2.click('#vFecha'); assert.equal(await m2.locator('#vw').count(), 0);
    ok('foto ampliada: etiqueta em 1 toque, legenda, remover com Desfazer na mesma posição, trocar mantém etiqueta, fechar');

    await m2.evaluate(() => { AT.push(novo()); salvar(); location.hash = '#inicio'; }); await m2.waitForSelector('[data-cam]');
    const alvo = await m2.evaluate(() => AT[1].id); await escolher(`[data-cam="${alvo}"]`, await jpgs(1));
    await m2.waitForFunction(() => AT[1].fotos.length === 1); assert.deepEqual(await m2.evaluate(() => [AT[0].fotos.length, location.hash]), [3, '#inicio'], 'o outro atendimento não mudou e a tela continua na lista');
    ok('📷 na lista anexa a foto ao atendimento certo, sem abrir o formulário');
    await t2.ctx.close();

    // ---------- T3 · vínculo com OS e pacote ----------
    const t3 = await novoCel(), m3 = t3.p;
    const novoAt = async () => { const id = await m3.evaluate(() => { const a = novo(); AT.push(a); salvar(); location.hash = '#at/' + a.id; return a.id; }); await m3.waitForFunction(i => location.hash === '#at/' + i && document.querySelector('#eq'), id); return id; };
    const pk = await m3.evaluate(() => { const a = AT[0]; a.eq = 'EQ02'; a.mf = 'MF01'; a.sint = 'Vazamento'; const p0 = JSON.parse(JSON.stringify(pacote(a)));
      a.osId = '1234'; a.fotos = [{ id: 'a', etq: 'Antes', leg: '' }, { id: 'b', etq: 'Peça', leg: 'selo novo' }]; return { p0, p1: JSON.parse(JSON.stringify(pacote(a))), id: a.id }; });
    for (const k of ['a', 'v', 'id', 'eq', 'eqn', 'mf', 'mfn', 'parou', 'ini', 'fim', 'dur', 'sint', 'causa', 'acao', 'pecas', 'sit', 'tec', 'tecId', 'obs', 'cr', 'cadRev']) assert.ok(k in pk.p1, 'chave antiga mantida: ' + k);
    assert.equal(pk.p1.v, 1, 'pacote continua v1'); assert.equal(pk.p0.osId, ''); assert.deepEqual(pk.p0.fotos, []); assert.equal(pk.p0.apId, pk.id);
    assert.equal(pk.p1.osId, '1234'); assert.equal(pk.p1.apId, pk.id); assert.deepEqual(pk.p1.fotos, [{ etq: 'Antes', leg: '' }, { etq: 'Peça', leg: 'selo novo' }]);
    const { osId: o0, apId: a0, fotos: f0, ...resto0 } = pk.p0, { osId: o1, apId: a1, fotos: f1, arq: q1, ...resto1 } = pk.p1; assert.deepEqual(resto0, resto1, 'só as 3 chaves novas diferem (e `arq`, aditivo, só com fotos: ANX-05)'); assert.ok(!('arq' in pk.p0) && /\.pdf$/.test(q1), 'arq só com fotos');
    ok('pacote: osId, apId e fotos (só etiqueta e legenda) acrescentados; todas as chaves antigas continuam, v1');
    assert.ok((await m3.evaluate(async () => (await qrPartes(pacote(Object.assign(novo(), { fotos: Array.from({ length: 10 }, (_, i) => ({ id: 'f' + i, etq: 'Outro', leg: ('Legenda de teste ' + i).padEnd(40, 'x') })) })))).length)) <= 2, 'dez fotos com legenda cabem em até 2 partes do QR');
    ok('10 fotos com legenda de 40 caracteres cabem em até 2 partes do QR');

    await m3.evaluate(() => { location.hash = '#at/' + AT[0].id; }); await m3.waitForSelector('#eq');
    await m3.evaluate(() => { AT[0].osId = ''; AT[0].fotos = []; AT[0].eq = ''; salvar(); render(); });
    await m3.selectOption('#eq', 'EQ02'); assert.equal(await m3.locator('#folhaOS').count(), 0, 'sem lista de OS, sem folha');
    await m3.fill('#osId', '1234'); await m3.locator('#osId').blur(); await m3.waitForSelector('#vinculo');
    assert.match(await m3.locator('#vinculo').textContent(), /Vinculado à OS 1234/); assert.equal(await m3.evaluate(() => AT[0].osId), '1234');
    await m3.fill('#osId', ''); await m3.locator('#osId').blur(); await m3.waitForFunction(() => !document.querySelector('#vinculo'));
    ok('sem lista de OS: o técnico digita o número e o cartão "Vinculado à OS" aparece; apagar o número tira o vínculo');

    await m3.evaluate(() => { CFG.os = [{ id: '1234', eq: 'EQ02', sint: 'Vazamento no selo', status: 'aberta', ab: '2026-12-05' }]; CFG.osEm = '2026-12-07T08:30:00-03:00'; });
    let id3 = await novoAt(); await m3.selectOption('#eq', 'EQ02'); await m3.waitForSelector('#folhaOS');
    const folha = await m3.locator('#folhaOS').textContent(); assert.match(folha, /OS 1234/); assert.match(folha, /Vazamento no selo/); assert.match(folha, /Lista de OS de 07\/12 08:30/);
    await m3.click('#osSim'); await m3.waitForFunction(() => !document.querySelector('#folhaOS') && document.querySelector('#vinculo'));
    assert.equal(await m3.evaluate(() => AT[AT.length - 1].osId), '1234'); ok('com a lista: escolher o equipamento abre "Já existe OS aberta"; Continuar na OS 1234 vincula');
    await m3.selectOption('#eq', 'EQ01'); await m3.waitForFunction(() => document.querySelector('#eq').value === 'EQ01' && !document.querySelector('#vinculo'));
    assert.equal(await m3.evaluate(() => AT[AT.length - 1].osId), '', 'trocar de equipamento solta o vínculo que era de outro equipamento'); ok('trocar para outro equipamento tira o vínculo com a OS do equipamento anterior');
    id3 = await novoAt(); await m3.selectOption('#eq', 'EQ02'); await m3.waitForSelector('#folhaOS'); await m3.click('#osNao'); await m3.waitForFunction(() => !document.querySelector('#folhaOS'));
    assert.deepEqual(await m3.evaluate(() => [AT[AT.length - 1].osId, AT[AT.length - 1].osRecusada]), ['', 'EQ02']);
    await m3.selectOption('#eq', 'EQ01'); await m3.selectOption('#eq', 'EQ02'); await m3.waitForTimeout(300); assert.equal(await m3.locator('#folhaOS').count(), 0, 'depois de "É um chamado novo", não pergunta de novo para o mesmo equipamento');
    ok('"É um chamado novo" guarda a resposta e não pergunta de novo para o mesmo equipamento');
    await t3.ctx.close();

    // ---------- T4 · relatório PDF ----------
    const t4 = await novoCel({ jspdf: true }), m4 = t4.p;
    r = await m4.evaluate(() => { CFG.maqs = [{ c: 'EQ02', n: 'Bomba 02' }]; const a = AT[0]; Object.assign(a, { eq: 'EQ02', ini: '2026-12-07T14:10', fim: '', sit: 'pendente', osId: '1234' }); const n1 = nomeRelatorio(a); a.osId = ''; return { n1, n2: nomeRelatorio(a), id: a.id }; });
    assert.match(r.n1, /^2026-12-07_BOMBA-02_OS-1234_AT-[A-F0-9]+\.pdf$/); assert.match(r.n2, /^2026-12-07_BOMBA-02_CHAMADO-[A-Z0-9]{6}\.pdf$/); assert.ok(r.n2.includes(r.id.replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase()));
    ok('nome do PDF: OS e ID do atendimento; sem OS, …_CHAMADO-<ID CURTO>');
    r = await m4.evaluate(() => { const a = AT[0]; a.sit = 'pendente'; a.fim = ''; const p1 = relModelo(a).parcial; a.sit = 'concluida'; const p2 = relModelo(a).parcial; a.fim = '2026-12-07T15:00'; const p3 = relModelo(a).parcial; a.sit = 'pendente'; const p4 = relModelo(a).parcial; return [p1, p2, p3, p4]; });
    assert.deepEqual(r, [true, true, false, true], 'PARCIAL quando pendente ou sem fim'); ok('PARCIAL: pendente ou sem fim; concluído com fim não é parcial');
    r = await m4.evaluate(async () => { const a = novo(), R = relModelo(a), b = await gerarPdf(a); return { tec: R.tec, acao: R.acao, eqn: R.eqn, pecas: R.pecas, tipo: b && b.type, tam: b && b.size }; });
    assert.equal(r.tec, '—'); assert.equal(r.acao, '—'); assert.equal(r.eqn, '—'); assert.equal(r.tipo, 'application/pdf'); assert.ok(r.tam > 500, 'atendimento vazio também gera PDF'); ok('atendimento vazio gera o PDF, com "—" nos campos');
    let pdf = await m4.evaluate(async () => { const a = AT[0]; a.fim = ''; a.sit = 'pendente'; a.acao = 'Ação de manutenção, troca do selo'; a.pecas = 'Selo mecânico 25 mm'; a.sint = 'Vazamento'; await anexarFotos(a, [await __mk(3000, 2000, '#a33'), await __mk(2000, 3000, '#3a3'), await __mk(3000, 2000, '#33a')]); a.fotos[1].leg = 'selo novo'; const b = await gerarPdf(a), u = new Uint8Array(await b.arrayBuffer()); let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return { tipo: b.type, tam: b.size, txt: t }; });
    assert.equal(pdf.tipo, 'application/pdf'); assert.ok(pdf.txt.startsWith('%PDF-'), 'começa com %PDF-'); assert.ok(pdf.tam < 1048576, 'PDF de 3 fotos leve: ' + pdf.tam); assert.ok(pdf.txt.includes('A\xe7\xe3o de manuten\xe7\xe3o, troca do selo'), 'acentos saem certos (WinAnsi)');
    assert.ok(pdf.txt.includes('07/12 14:10 \xb7 em andamento'), 'horários sem caractere fora da codificação do PDF (nada de seta)'); assert.ok(pdf.txt.includes('PARCIAL'), 'faixa PARCIAL no PDF'); assert.ok(pdf.txt.includes('Relat\xf3rio de atendimento'), 'título no PDF'); assert.equal((pdf.txt.match(/\/Subtype\s*\/Image/g) || []).length, 3, 'três imagens no PDF');
    ok(`PDF real: 3 fotos, ${(pdf.tam / 1024).toFixed(0)} KB, começa com %PDF-, acentos corretos, faixa PARCIAL, 3 imagens`);
    pdf = await m4.evaluate(async () => { const a = novo(); a.eq = 'EQ02'; a.ini = '2026-12-07T14:10'; await anexarFotos(a, await Promise.all(Array.from({ length: 12 }, (_, i) => __mk(3000, 2000, ['#a33', '#3a3', '#33a'][i % 3])))); const b = await gerarPdf(a), u = new Uint8Array(await b.arrayBuffer()); let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return { tam: b.size, txt: t }; });
    const paginas = (pdf.txt.match(/\/Type\s*\/Page(?![s\w])/g) || []).length; assert.ok(paginas >= 2, 'doze fotos paginam: ' + paginas + ' páginas'); assert.ok(pdf.tam <= 5 * 1048576, 'doze fotos em até 5 MB: ' + pdf.tam);
    ok(`12 fotos: ${paginas} páginas, ${(pdf.tam / 1048576).toFixed(1)} MB (meta: até 5 MB)`);

    // compartilhar e baixar
    await m4.evaluate(() => { const a = AT[0]; a.osId = '1234'; a.eq = 'EQ02'; salvar(); abrirEnviar([a.id], 'inicio'); }); await m4.waitForSelector('#rPdf');
    await m4.evaluate(() => { navigator.canShare = () => true; navigator.share = async d => { window.__sh = { n: d.files[0].name, t: d.files[0].type, sz: d.files[0].size }; }; });
    await m4.click('#rPdf'); await m4.waitForFunction(() => window.__sh);
    r = await m4.evaluate(() => window.__sh); assert.match(r.n, /^2026-12-07_BOMBA-02_OS-1234_AT-[A-F0-9]+\.pdf$/); assert.equal(r.t, 'application/pdf'); assert.ok(r.sz > 1000);
    ok('Enviar › PDF (salvar e compartilhar) chama o menu do celular com o arquivo .pdf certo');
    await m4.evaluate(() => { Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); });
    const [dl] = await Promise.all([m4.waitForEvent('download'), m4.click('#rPdf')]); assert.match(dl.suggestedFilename(), /^2026-12-07_BOMBA-02_OS-1234_AT-[A-F0-9]+\.pdf$/);
    ok('sem compartilhamento de arquivo no aparelho, PDF (salvar e compartilhar) baixa o PDF');

    // prévia
    assert.match(await m4.locator('.rl').textContent(), /PARCIAL/); await m4.evaluate(() => { const a = AT[0]; a.sit = 'concluida'; a.fim = '2026-12-07T15:00'; salvar(); render(); }); await m4.waitForSelector('.rl', { state: 'attached' });
    assert.doesNotMatch(await m4.locator('.rl').textContent(), /PARCIAL/, 'concluído com fim: sem faixa'); await m4.click('#rprev summary'); await m4.click('.rl a.ed >> nth=0'); await m4.waitForFunction(() => /^#at\//.test(location.hash));
    ok('prévia: faixa PARCIAL só em andamento; Editar volta ao atendimento'); await m4.waitForSelector('#bEnviar'); await m4.click('#bEnviar'); await m4.waitForSelector('#rprev'); ok('📤 Enviar na barra do atendimento abre a tela Enviar, com o relatório em "Ver relatório"');
    await t4.ctx.close();

    // RF5 · app avulso, sem jsPDF: cai no diálogo de impressão
    const t5 = await novoCel(), m5 = t5.p;
    await m5.evaluate(() => { window.__pr = 0; window.print = () => { window.__pr++; }; AT[0].eq = 'EQ02'; AT[0].acao = 'Troca do selo'; salvar(); abrirEnviar([AT[0].id], 'inicio'); }); await m5.waitForSelector('#rPdf');
    assert.equal(await m5.evaluate(async () => await gerarPdf(AT[0])), null, 'sem jsPDF, gerarPdf devolve null');
    await m5.click('#rPdf'); await m5.waitForFunction(() => window.__pr === 1); assert.match(await m5.locator('#print').textContent(), /Relatório de atendimento[\s\S]*Troca do selo/);
    await m5.click('#rWaPdf'); await m5.waitForFunction(() => window.__pr === 2); ok('sem jsPDF (app avulso): PDF e WhatsApp · PDF + texto abrem o diálogo de impressão, sem erro');
    await t5.ctx.close();

    // ---------- T5 · o Linha entrega o jsPDF ao módulo ----------
    assert.ok(require('../../scripts/html.cjs').current().text('celular/linha').includes('/*JSPDF*/null/*JSPDF*/'), 'o modelo do Linha no repositório tem o marcador do jsPDF');
    // abre um Linha.html no celular, entra na Manutenção, anexa uma foto e baixa o relatório em PDF
    const fluxoLinha = async (htmlLinha, nome, comCadastro = true) => {
      const s2 = http.createServer((q, r) => { if (q.url.split('?')[0] === '/' || /^\/Linha/.test(q.url)) { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(htmlLinha); } else { r.statusCode = 404; r.end(); } });
      await new Promise(r => s2.listen(0, '127.0.0.1', r));
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true, serviceWorkers: 'block' });
      await ctx.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); }); await ctx.addInitScript(MK);
      await ctx.addInitScript(() => { try { if (!localStorage.getItem('linha.backup')) localStorage.setItem('linha.backup', '{"url":"","token":"","ap":""}'); } catch (e) {} }); /* backup do Drive vem ligado de fábrica; aqui só o PDF local é testado (sem isso o envio da fila podia sair antes de fechar o contexto) */
      if (!comCadastro) await ctx.addInitScript(() => { if (!localStorage.getItem('mm.cfg')) localStorage.setItem('mm.cfg', JSON.stringify({ linha: 'Linha', maqs: [{ c: 'M1', n: 'Máquina 1' }], modos: [{ c: 'F1', n: 'Desgaste' }], pessoas: [], rev: 1 })); });   // a página publicada não traz cadastro: ele chega por QR ou arquivo
      const pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(nome + ': ' + e.message)); pg.on('dialog', d => d.accept());
      await pg.addInitScript(() => (window.VAC_TUDO = true)); // formulário numa tela só (os passos têm teste próprio: man-passos)
      await pg.goto('http://127.0.0.1:' + s2.address().port + '/'); await pg.click('[data-m="man"]'); await pg.locator('#novo').waitFor(); await pg.click('#novo'); await pg.waitForSelector('#eq');
      await pg.evaluate(async () => { await anexarFotos(AT[0], [await __mk(1600, 1000, '#a33')]); AT[0].acao = 'Troca do selo'; salvar(); abrirEnviar([AT[0].id], 'inicio'); Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); }); await pg.waitForSelector('#rPdf');
      assert.equal(await pg.evaluate(() => typeof window.jspdf), 'undefined', 'o jsPDF só carrega no primeiro relatório');
      const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#rPdf')]); const buf = fs.readFileSync(await dl.path());
      assert.ok(dl.suggestedFilename().endsWith('.pdf')); assert.equal(buf.subarray(0, 5).toString('latin1'), '%PDF-'); assert.ok(buf.length > 1000);
      assert.equal(await pg.evaluate(() => typeof window.jspdf), 'object', 'jsPDF carregado depois do primeiro relatório');
      await ctx.close(); s2.close(); return buf.length;
    };
    // Linha.html gerado pela Administração (Apps de celular)
    let linhaGerado = '';
    {
      const srvP = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'))); });
      await new Promise(r => srvP.listen(0, '127.0.0.1', r));
      const ctxP = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), pgP = await ctxP.newPage(); pgP.on('pageerror', e => erros.push('plataforma: ' + e.message));
      await pgP.clock.setFixedTime(new Date('2026-12-07T10:00:00')); await pgP.goto('http://127.0.0.1:' + srvP.address().port + '/?demo=1#/portal');
      const fa = await require('./quadro-pronto.cjs')(pgP, 'Módulo Administração');
      await fa.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 60000 });
      await fa.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await fa.waitForSelector('#linhaGerar');
      const [dlL] = await Promise.all([pgP.waitForEvent('download'), fa.click('#linhaGerar')]); linhaGerado = fs.readFileSync(await dlL.path(), 'utf8'); await ctxP.close(); srvP.close();
    }
    assert.ok(!linhaGerado.includes('/*JSPDF*/null/*JSPDF*/') && linhaGerado.includes('/*JSPDF*/"'), 'o Linha gerado leva o jsPDF');
    ok('Linha.html gerado pela Administração leva o jsPDF (' + Math.round(linhaGerado.length / 1024) + ' KB no arquivo)');
    let tam = await fluxoLinha(linhaGerado, 'linha gerado'); ok(`no Linha gerado: Manutenção › Relatório › Baixar PDF entrega um PDF real (${(tam / 1024).toFixed(0)} KB); o jsPDF só carrega no primeiro relatório`);
    // página publicada (GitHub Pages): só o código, mas o jsPDF vai junto
    const pastaSite = fs.mkdtempSync(path.join(os.tmpdir(), 'linha-site-')); const rs = spawnSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), pastaSite], { encoding: 'utf8' });
    assert.equal(rs.status, 0, rs.stderr); const htmlSite = fs.readFileSync(path.join(pastaSite, 'index.html'), 'utf8'); assert.ok(!htmlSite.includes('/*JSPDF*/null/*JSPDF*/') && htmlSite.includes('/*JSPDF*/"'), 'a página publicada leva o jsPDF');
    await fluxoLinha(htmlSite, 'página publicada', false); fs.rmSync(pastaSite, { recursive: true, force: true }); ok('página publicada: o mesmo fluxo gera o PDF real');

    // ---------- T6 · "Enviar o PDF também?" na tela de envio ----------
    const t6 = await novoCel({ jspdf: true }), m6 = t6.p;
    await m6.evaluate(async () => { const a = AT[0]; a.eq = 'EQ02'; a.mf = 'MF01'; a.tec = 'Carlos'; a.tipo = 'corretiva'; a.cond = 'linha'; a.fim = a.ini; a.acao = 'Troca do selo'; await anexarFotos(a, [await __mk(1600, 1000, '#a33')]); salvar(); navigator.canShare = () => true; navigator.share = async d => { window.__sh = { n: d.files[0].name, t: d.files[0].type }; }; location.hash = '#env/' + a.id; });
    await m6.waitForSelector('#qr svg'); await m6.waitForSelector('#pdfEnv');
    await m6.click('#pdfEnv'); await m6.waitForFunction(() => window.__sh); assert.equal(await m6.evaluate(() => window.__sh.t), 'application/pdf'); assert.match(await m6.evaluate(() => window.__sh.n), /^\d{4}-\d{2}-\d{2}_.+_CHAMADO-[A-Z0-9]{6}\.pdf$/);
    await m6.click('#ok'); await m6.waitForFunction(() => AT[0].enviado === true); ok('tela de envio: "Enviar o PDF também?" compartilha o mesmo PDF; Marcar como enviado continua igual');
    await m6.evaluate(() => { /* 2.10.0: só a ficha completa abre o QR; esta não tem texto nem foto */ const b = Object.assign(novo(), { eq: 'EQ02', mf: 'MF01', tec: 'Carlos', tipo: 'corretiva', cond: 'linha', sit: 'pendente', motivoPend: 'peca' }); AT.push(b); salvar(); location.hash = '#env/' + b.id; }); await m6.waitForSelector('#qr svg');
    assert.equal(await m6.locator('#pdfEnv').count(), 0, 'atendimento vazio não oferece o PDF'); ok('atendimento sem texto e sem foto não oferece o PDF');
    await t6.ctx.close();

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem internet');
    ok('sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
