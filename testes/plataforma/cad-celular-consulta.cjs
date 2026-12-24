// Árvore de equipamentos · Entrega 5a · Task 4 (23/12/2026): Cadastro no celular, só consulta: árvore, busca e onde está (bloco celular/cadastro).
// Serve o módulo avulso, como o lançador o entrega, com o mapa já limpo em linha.mapa (fictício). Prova:
//  C1 a árvore mostra as raízes; abrir um nó mostra os filhos; cada nó diz "Ponto N", "dentro de <pai>" ou "sem local";
//  C2 a busca sem acento e sem caixa ("esteira", "eq03", "camera") acha; tocar abre #eq=EQ03 com o caminho "Área … › … › EQ03", onde está,
//     filhos e "Ver no mapa"; o Voltar fecha a ficha e a busca continua; cadBusca para em 50;
//  C3 o filtro Sem local lista só quem não tem ponto nem ancestral com ponto;
//  C4 arv com ciclo (A→B→A) e com pai ausente: os nós ficam na raiz (cadArv) e a tela abre em menos de 1 s;
//  C5 código em eqs de um ponto que não está na arv aparece como "fora do cadastro enviado"; nome com <img onerror> aparece como texto;
//  C6 mapa sem arv: "A árvore ainda não chegou… (plataforma <VERSION> ou mais nova)." e a lista por ponto com os códigos, sem nenhum "0";
//  C7 313 equipamentos em 4 níveis: abrir, buscar e abrir a ficha em menos de 1 s cada; 360×640 com a DejaVu sem rolagem lateral, alvos ≥ 44 px;
//  C8 sem linha.mapa: "Os pontos do mapa ainda não chegaram…"; nenhum botão de editar, arrastar ou enviar; o módulo não grava nada e não chama a rede;
//  C9 dentro do Linha (celular-site --arquivo): o Voltar do Android fecha a ficha, depois a lista, e volta ao menu;
//  C10 (Task 5) a linha (LINHA) num ponto não é equipamento: cadOnde('LINHA') é null, #eq=LINHA diz "não está no mapa" e a árvore vazia não mostra pontos sem nada;
//  C11 (devolução 1 do juiz, P2) filho de desativado: p é o ancestral ativo; x (pai fora do pacote) dá o aviso e, com 2, não herda;
//  C12 (P3-1) ponto só com sugestão (sug 1): o pai gravado vale mais; a sugestão aparece como "sugerido" e conta em Sem local;
//  C13 (P3-2) 35 equipamentos num ponto: nenhum fica sem local; a lista do ponto mostra 30 e "e mais 5".
// Exclusivamente dados fictícios; sem internet (pedido externo reprova).
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process'), { chromium, devices } = require('playwright');
const H = require('../../scripts/html.cjs').current(), MOD = H.text('celular/cadastro');
const ok = m => console.log('ok ' + m), DEJAVU = ':root{--f:"DejaVu Sans",sans-serif!important}';
const MAPA = x => ({ a: 'linha-mapa', v: 1, id: 'mk4', geradoEm: '2026-12-23T10:00:00.000Z', vb: [1000, 600], pontos: [
  { id: '9', n: '1', nome: 'Envase fictício', x: 20, y: 30, eqs: ['EQ01'], niv: 1 },
  { id: '7', n: '2', nome: 'Inspeção fictícia', x: 60, y: 40, eqs: ['EQ03', 'XX9'], niv: 3 },
  { id: '5', n: '3', nome: 'Ponto fictício vazio', x: 80, y: 70, eqs: [], niv: 1 }], ...x });
const ARV = [{ c: 'EQ01', n: 'Área fictícia de envase' }, { c: 'EQ02', n: 'Esteira fictícia', p: 'EQ01' }, { c: 'EQ03', n: 'Sensor fictício', p: 'EQ02' },
  { c: 'EQ04', n: 'Motor fictício', p: 'EQ02' }, { c: 'EQ10', n: 'Área fictícia de inspeção' }, { c: 'EQ11', n: 'Câmera fictícia', p: 'EQ10' },
  { c: 'EQ12', n: 'Painel fictício', p: 'LINHA' }, { c: 'LINHA', n: 'Linha fictícia' }, { c: 'EQ05', n: '<img src=x onerror="window.__xss=1">', p: 'EQ01' }];
/* 313 equipamentos fictícios em 4 níveis: 5 áreas, 30 máquinas, 120 conjuntos e 158 peças; 40 pontos */
const GRANDE = (() => { const A = [], pad = n => String(n).padStart(3, '0'); let i = 0; const novo = (n, p) => { const c = 'G' + pad(++i); A.push({ c, n: n + ' fictício ' + i, ...(p ? { p } : {}) }); return c; };
  const areas = [...Array(5)].map(() => novo('Área')), maqs = areas.flatMap(a => [...Array(6)].map(() => novo('Máquina', a))), conj = maqs.flatMap(m => [...Array(4)].map(() => novo('Conjunto', m)));
  for (let k = 0; i < 313; k++) novo('Peça', conj[k % conj.length]);
  const pontos = [...Array(40)].map((_, j) => ({ id: 'p' + j, n: String(j + 1), nome: 'Ponto fictício ' + (j + 1), x: 2 + j * 2.4, y: 10 + (j % 8) * 10, eqs: [maqs[j % 30], ...(j < 10 ? [conj[j * 3]] : [])], niv: 2 }));
  return MAPA({ arv: A, pontos }); })();
(async () => {
  let app = MOD; const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  let browser; const erros = [], externos = [];
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port;
    /* abre o módulo avulso com o mapa guardado; espião: qualquer gravação do módulo em localStorage/sessionStorage fica em window.__grav */
    const celular = async ({ mapa, w, h } = {}) => {
      const ctx = await browser.newContext({ ...(w ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : devices['Pixel 7']), serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); return r.abort(); });
      await ctx.addInitScript(m => { if (m && !localStorage.getItem('linha.mapa')) localStorage.setItem('linha.mapa', JSON.stringify(m));
        window.__grav = []; for (const f of ['setItem', 'removeItem', 'clear']) { const o = Storage.prototype[f]; Storage.prototype[f] = function (...a) { window.__grav.push(f + ' ' + (a[0] ?? '')); return o.apply(this, a); }; } }, mapa || null);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); await p.goto(base + '/'); await p.locator('#cadCab').waitFor({ timeout: 8000 }); return p; };
    const linha = (p, c) => p.locator(`#cadLista li[data-cod="${c}"]`);
    const onde = async (p, c) => (await linha(p, c).locator(':scope>.lin .onde').innerText()).trim();
    const raizes = p => p.locator('#cadLista #cadArvore>li').evaluateAll(L => L.map(e => e.dataset.cod));
    const abre = async (p, c) => { await linha(p, c).locator(':scope>.lin .tg').click(); await linha(p, c).locator(':scope>ul>li').first().waitFor(); };
    const sem = ['setItem', 'removeItem', 'clear'];
    const semGravar = async (p, n) => assert.deepEqual((await p.evaluate(() => window.__grav)).filter(x => sem.some(s => x.startsWith(s))), [], n + ': o módulo não grava nada');
    /* nenhum controle de edição: nada de editar, arrastar, enviar, salvar, apagar; o único campo é a busca */
    const soLeitura = async (p, n) => { const r = await p.evaluate(() => ({ bt: [...document.querySelectorAll('button,a,[role=button]')].map(b => (b.innerText || b.getAttribute('aria-label') || '').trim()).filter(t => /editar|arrastar|enviar|salvar|gravar|apagar|excluir|propor|mover/i.test(t)),
      campos: [...document.querySelectorAll('input,textarea,select,[contenteditable]')].filter(e => e.id !== 'cadQ').map(e => e.outerHTML.slice(0, 80)), drag: document.querySelectorAll('[draggable="true"]').length }));
      assert.deepEqual(r, { bt: [], campos: [], drag: 0 }, n + ': só leitura'); };

    // C1 · árvore
    { const p = await celular({ mapa: MAPA({ arv: ARV }) });
      assert.match(await p.locator('#cadCab').innerText(), /Mapa de 23\/12\/2026 · 8 equipamentos/, 'a linha (LINHA) não conta');
      assert.deepEqual(await raizes(p), ['EQ01', 'EQ10', 'EQ12'], 'raízes na ordem da árvore; pai LINHA vira raiz; a linha não aparece');
      assert.equal(await linha(p, 'EQ02').count(), 0, 'filhos ficam fechados');
      assert.equal(await onde(p, 'EQ01'), 'Ponto 1'); assert.equal(await onde(p, 'EQ10'), 'sem local'); assert.equal(await onde(p, 'EQ12'), 'sem local');
      const tg = linha(p, 'EQ01').locator(':scope>.lin .tg'); assert.equal(await tg.getAttribute('aria-expanded'), 'false');
      await abre(p, 'EQ01'); assert.equal(await tg.getAttribute('aria-expanded'), 'true');
      assert.deepEqual(await linha(p, 'EQ01').locator(':scope>ul>li').evaluateAll(L => L.map(e => e.dataset.cod)), ['EQ02', 'EQ05']);
      assert.equal(await onde(p, 'EQ02'), 'dentro de Área fictícia de envase');
      await abre(p, 'EQ02'); assert.equal(await onde(p, 'EQ03'), 'Ponto 2'); assert.equal(await onde(p, 'EQ04'), 'dentro de Área fictícia de envase');
      assert.equal(await linha(p, 'EQ03').locator(':scope>.lin .tg').count(), 0, 'folha sem botão de abrir');
      await abre(p, 'EQ10'); assert.equal(await onde(p, 'EQ11'), 'sem local');
      await linha(p, 'EQ01').locator(':scope>.lin .tg').click(); assert.equal(await linha(p, 'EQ02').count(), 0, 'fechar esconde os filhos');
      assert.equal(await p.evaluate(() => location.hash), '', 'abrir e fechar nó não muda a tela (nem o Voltar)');
      await semGravar(p, 'C1'); await soLeitura(p, 'C1 árvore'); await p.context().close();
      ok('C1 árvore: raízes, abrir mostra os filhos, cada nó com Ponto N, dentro de <pai> ou sem local'); }

    // C2 · busca, ficha e Voltar
    { const p = await celular({ mapa: MAPA({ arv: ARV }) });
      const res = () => p.locator('#cadRes a.it').evaluateAll(L => L.map(a => a.dataset.cod));
      await p.fill('#cadQ', 'esteira'); assert.deepEqual(await res(), ['EQ02']);
      await p.fill('#cadQ', 'camera'); assert.deepEqual(await res(), ['EQ11'], 'sem acento acha Câmera');
      await p.fill('#cadQ', 'FICTÍCIA DE'); assert.deepEqual(await res(), ['EQ01', 'EQ10'], 'caixa e acento não importam');
      await p.fill('#cadQ', 'zz-nada'); assert.match(await p.locator('#cadMsg').innerText(), /Nada encontrado/); assert.doesNotMatch(await p.locator('#cadLista').innerText(), /\b0\b/);
      await p.fill('#cadQ', 'eq03'); assert.deepEqual(await res(), ['EQ03']);
      assert.match(await p.locator('#cadRes a.it').innerText(), /Ponto 2/);
      await p.click('#cadRes a.it'); await p.locator('#cadFicha').waitFor();
      assert.equal(await p.evaluate(() => location.hash), '#eq=EQ03');
      assert.equal(await p.locator('#cadCod').innerText(), 'EQ03'); assert.equal(await p.locator('#cadNome').innerText(), 'Sensor fictício');
      assert.equal(await p.locator('#cadCaminho').innerText(), 'Área fictícia de envase › Esteira fictícia › EQ03');
      assert.equal(await p.locator('#cadOnde').innerText(), 'Ponto 2 · Inspeção fictícia');
      assert.match(await p.locator('#cadFilhos').innerText(), /Sem equipamentos abaixo/);
      assert.equal((await p.locator('#cadVerMapa').innerText()).trim(), 'Ver no mapa');
      await p.evaluate(() => { location.hash = '#eq=EQ02'; }); await p.locator('#cadCod:text-is("EQ02")').waitFor();
      assert.equal(await p.locator('#cadOnde').innerText(), 'dentro de Área fictícia de envase (Ponto 1)');
      assert.deepEqual(await p.locator('#cadFilhos a.it').evaluateAll(L => L.map(a => a.dataset.cod)), ['EQ03', 'EQ04']);
      await p.evaluate(() => { location.hash = '#eq=EQ11'; }); await p.locator('#cadCod:text-is("EQ11")').waitFor();
      assert.equal(await p.locator('#cadOnde').innerText(), 'sem local no mapa');
      await soLeitura(p, 'C2 ficha');
      await p.goBack(); await p.locator('#cadCod:text-is("EQ02")').waitFor(); await p.goBack(); await p.locator('#cadCod:text-is("EQ03")').waitFor();
      await p.goBack(); await p.locator('#cadQ').waitFor(); assert.equal(await p.inputValue('#cadQ'), 'eq03', 'o Voltar fecha a ficha e a busca continua'); assert.deepEqual(await res(), ['EQ03']);
      const f = await p.evaluate(() => ({ o: [cadOnde('EQ03'), cadOnde('EQ04'), cadOnde('EQ11'), cadOnde('XX9'), cadOnde('NADA')].map(r => r && { n: r.ponto.n, h: r.herdado || null }),
        b: cadBusca('fictic').length, b2: cadBusca('').length, c: cadBusca('EQ0').map(r => r.c) }));
      assert.deepEqual(f.o, [{ n: '2', h: null }, { n: '1', h: 'EQ01' }, null, { n: '2', h: null }, null], 'cadOnde: próprio, herdado do ancestral, nenhum');
      assert.equal(f.b, 7); assert.equal(f.b2, 0, 'busca vazia não lista'); assert.deepEqual(f.c, ['EQ01', 'EQ02', 'EQ03', 'EQ04', 'EQ05'], 'ordem da árvore');
      await semGravar(p, 'C2'); await p.context().close();
      ok('C2 busca sem acento e sem caixa acha; tocar abre #eq=EQ03 com caminho, onde está e filhos; o Voltar fecha a ficha e a busca continua'); }

    // C3 · Sem local
    { const p = await celular({ mapa: MAPA({ arv: ARV }) });
      assert.match(await p.locator('#cadFiltro [data-vista="sem"]').innerText(), /Sem local \(3\)/);
      await p.click('#cadFiltro [data-vista="sem"]');
      assert.equal(await p.locator('#cadFiltro [data-vista="sem"]').getAttribute('aria-pressed'), 'true');
      assert.deepEqual(await p.locator('#cadRes a.it').evaluateAll(L => L.map(a => a.dataset.cod)), ['EQ10', 'EQ11', 'EQ12'], 'só quem não tem ponto nem ancestral com ponto');
      await p.fill('#cadQ', 'camera'); assert.deepEqual(await p.locator('#cadRes a.it').evaluateAll(L => L.map(a => a.dataset.cod)), ['EQ11'], 'busca dentro do Sem local');
      await p.fill('#cadQ', 'esteira'); assert.match(await p.locator('#cadMsg').innerText(), /Nada encontrado/, 'a esteira tem local (dentro da área)');
      await p.fill('#cadQ', ''); await p.click('#cadFiltro [data-vista="arv"]'); assert.deepEqual(await raizes(p), ['EQ01', 'EQ10', 'EQ12']);
      await semGravar(p, 'C3'); await p.context().close();
      ok('C3 filtro Sem local: só quem não tem ponto nem ancestral com ponto'); }

    // C4 · árvore suja
    { const p = await celular({ mapa: MAPA({ arv: [{ c: 'A', n: 'Nó A', p: 'B' }, { c: 'B', n: 'Nó B', p: 'A' }, { c: 'C', n: 'Nó C', p: 'ZZ' }, { c: 'D', n: 'Nó D', p: 'A' }, { c: 'E', n: 'Nó E', p: 'E' }], pontos: [{ id: '1', n: '1', nome: 'P1', x: 1, y: 1, eqs: ['A'], niv: 1 }] }) });
      await p.locator('#cadArvore').waitFor(); const ms = Math.round(await p.evaluate(() => performance.now()));
      assert.ok(ms < 1000, 'abre em menos de 1 s: ' + ms + ' ms');
      assert.deepEqual(await raizes(p), ['A', 'B', 'C', 'E'], 'ciclo e pai ausente ficam na raiz');
      const a = await p.evaluate(() => { const T = cadArv(JSON.parse(localStorage.getItem('linha.mapa'))); return { r: T.raizes(), fA: T.filhos('A'), pD: T.pai('D'), pA: T.pai('A'), cD: T.caminho('D'), nD: T.nivel('D'), cA: T.caminho('A'), nX: T.nivel('X') }; });
      assert.deepEqual(a, { r: ['A', 'B', 'C', 'E'], fA: ['D'], pD: 'A', pA: null, cD: ['A', 'D'], nD: 2, cA: ['A'], nX: 0 });
      assert.equal(await onde(p, 'B'), 'sem local', 'ciclo cortado: B não herda de A'); await abre(p, 'A'); assert.equal(await onde(p, 'D'), 'dentro de Nó A');
      await p.evaluate(() => { location.hash = '#eq=C'; }); await p.locator('#cadFicha').waitFor();
      assert.match(await p.locator('#cadFicha').innerText(), /O pai ZZ não está no cadastro enviado/);
      await p.context().close(); ok('C4 ciclo (A→B→A, E→E) e pai ausente: os nós ficam na raiz, sem laço; abre em ' + ms + ' ms'); }

    // C5 · fora do cadastro enviado e nome escapado
    { const p = await celular({ mapa: MAPA({ arv: ARV }) });
      await p.click('#cadFiltro [data-vista="ponto"]');
      const s2 = p.locator('#cadPontos [data-ponto="7"]'); assert.match(await s2.innerText(), /Ponto 2 · Inspeção fictícia/);
      assert.match(await s2.locator('[data-cod="XX9"]').innerText(), /XX9[\s\S]*fora do cadastro enviado/);
      assert.match(await s2.locator('[data-cod="EQ03"]').innerText(), /EQ03[\s\S]*Sensor fictício/);
      assert.match(await p.locator('#cadPontos [data-ponto="5"]').innerText(), /Nenhum equipamento neste ponto/);
      await p.click('#cadFiltro [data-vista="arv"]'); await abre(p, 'EQ01');
      assert.equal(await linha(p, 'EQ05').locator(':scope>.lin .nm').innerText(), '<img src=x onerror="window.__xss=1">', 'nome como texto');
      await p.evaluate(() => { location.hash = '#eq=XX9'; }); await p.locator('#cadFicha').waitFor();
      assert.match(await p.locator('#cadFicha').innerText(), /Fora do cadastro enviado/); assert.equal(await p.locator('#cadOnde').innerText(), 'Ponto 2 · Inspeção fictícia');
      await p.evaluate(() => { location.hash = '#eq=' + encodeURIComponent('<b>x'); }); await p.locator('#cadFicha').waitFor();
      assert.match(await p.locator('#cadFicha').innerText(), /<b>x[\s\S]*não está no mapa enviado/); assert.equal(await p.locator('#cadFicha b:text-is("x")').count(), 0);
      assert.equal(await p.evaluate(() => window.__xss), undefined, 'nenhum código do nome rodou');
      await semGravar(p, 'C5'); await soLeitura(p, 'C5'); await p.context().close();
      ok('C5 código em eqs fora da arv: "fora do cadastro enviado"; nome com <img onerror> aparece como texto'); }

    // C6 · mapa sem arv
    { const p = await celular({ mapa: MAPA({}) });
      /* Task 6: o aviso diz a partir de qual plataforma o mapa leva a árvore: a versão da Novidade que trouxe o módulo Cadastro (scripts/renumerar-versao.mjs troca as duas juntas) */
      const VER = (H.text('motor/portal').match(/\{v:'([^']+)',d:'[^']+',itens:\[\s*\['novo','Linha [\d.]+, celular: novo módulo Cadastro/) || [])[1];
      assert.ok(VER, 'Novidade do módulo Cadastro'); const aviso = await p.locator('#cadSemArv').innerText();
      assert.ok(aviso.includes('A árvore ainda não chegou. O ADM envia o mapa de novo pela Linha 360° (plataforma ' + VER + ' ou mais nova).'), 'aviso com a plataforma ' + VER + ': ' + aviso);
      const L = p.locator('#cadPontos'); assert.match(await L.innerText(), /Ponto 1 · Envase fictício[\s\S]*EQ01[\s\S]*Ponto 2 · Inspeção fictícia[\s\S]*EQ03[\s\S]*XX9/);
      assert.doesNotMatch(await p.locator('#k').innerText(), /\b0 equipamento|sem local|nenhum equipamento cadastrado/i, 'sem árvore nunca vira zero nem sem local');
      assert.doesNotMatch(await L.innerText(), /fora do cadastro/, 'sem árvore não há cadastro para comparar');
      assert.equal(await p.locator('#cadArvore, #cadFiltro').count(), 0);
      await p.click('#cadPontos [data-cod="EQ03"]'); await p.locator('#cadFicha').waitFor(); assert.equal(await p.locator('#cadOnde').innerText(), 'Ponto 2 · Inspeção fictícia');
      assert.match(await p.locator('#cadFicha').innerText(), /A árvore ainda não chegou/); assert.doesNotMatch(await p.locator('#cadFicha').innerText(), /sem local|fora do cadastro/i);
      await semGravar(p, 'C6'); await soLeitura(p, 'C6'); await p.context().close();
      ok('C6 mapa sem arv: aviso "A árvore ainda não chegou", lista por ponto com os códigos, sem nenhum zero'); }

    // C7 · tamanho real e 360×640
    { const p = await celular({ mapa: GRANDE }); await p.locator('#cadArvore').waitFor(); const tA = Math.round(await p.evaluate(() => performance.now()));   /* desde o começo da página */
      assert.match(await p.locator('#cadCab').innerText(), /313 equipamentos/);
      let t = Date.now(); await p.fill('#cadQ', 'peca ficticio 31'); await p.locator('#cadRes a.it').first().waitFor(); const tB = Date.now() - t;
      assert.deepEqual(await p.locator('#cadRes a.it').evaluateAll(L => L.map(a => a.dataset.cod)), ['G310', 'G311', 'G312', 'G313']);
      await p.fill('#cadQ', 'ficticio'); assert.equal(await p.locator('#cadRes a.it').count(), 50, 'até 50 resultados'); assert.equal(await p.evaluate(() => cadBusca('ficticio').length), 50, 'cadBusca para em 50'); assert.match(await p.locator('#cadMsg').innerText(), /50 de 313/);
      t = Date.now(); await p.click('#cadRes a.it >> nth=49'); await p.locator('#cadFicha').waitFor(); const tC = Date.now() - t;
      for (const [n, v] of [['abrir', tA], ['buscar', tB], ['ficha', tC]]) assert.ok(v < 1000, n + ' em menos de 1 s: ' + v + ' ms');
      await p.context().close();
      const q = await celular({ mapa: GRANDE, w: 360, h: 640 }); await q.addStyleTag({ content: DEJAVU }); await q.waitForTimeout(100);
      const mede = n => q.evaluate(n => { const vis = e => e.getClientRects().length > 0;
        return { n, lat: document.documentElement.scrollWidth - innerWidth, alvos: [...document.querySelectorAll('button,a,input')].filter(vis).filter(e => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(e => (e.dataset.cod || e.id || e.textContent).slice(0, 20) + ':' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)) }; }, n);
      const R = []; R.push(await mede('árvore'));
      for (const c of ['G001', 'G006', 'G036']) await abre(q, c); R.push(await mede('árvore aberta até o nível 4'));
      await q.fill('#cadQ', 'conjunto'); R.push(await mede('busca'));
      await q.fill('#cadQ', ''); await q.click('#cadFiltro [data-vista="ponto"]'); R.push(await mede('por ponto'));
      await q.click('#cadFiltro [data-vista="sem"]'); R.push(await mede('sem local'));
      await q.evaluate(() => { location.hash = '#eq=G200'; }); await q.locator('#cadFicha').waitFor(); R.push(await mede('ficha'));
      await q.evaluate(() => { location.hash = '#eq=G006'; }); await q.locator('#cadCod:text-is("G006")').waitFor(); R.push(await mede('ficha com filhos'));
      for (const r of R) { assert.ok(r.lat <= 0, r.n + ': rolagem lateral ' + r.lat); assert.deepEqual(r.alvos, [], r.n + ': alvos < 44 px'); }
      await semGravar(q, 'C7'); await q.context().close();
      ok(`C7 313 equipamentos: abrir ${tA} ms, buscar ${tB} ms, ficha ${tC} ms; 360×640 com a DejaVu sem rolagem lateral, alvos ≥ 44 px`); }

    // C8 · sem mapa; só leitura
    { const p = await celular();
      assert.match(await p.locator('#cadVazio').innerText(), /Os pontos do mapa ainda não chegaram neste celular/);
      assert.equal(await p.locator('#cadQ, #cadArvore').count(), 0); await soLeitura(p, 'C8 sem mapa');
      await p.evaluate(() => { location.hash = '#eq=EQ01'; }); await p.waitForTimeout(100); assert.match(await p.locator('#k').innerText(), /Os pontos do mapa ainda não chegaram/);
      await semGravar(p, 'C8'); await p.context().close();
      ok('C8 sem linha.mapa: "Os pontos do mapa ainda não chegaram…"; nenhum botão de editar, arrastar ou enviar; nada gravado'); }
    // C10 · a linha (LINHA) num ponto não é equipamento
    { const p = await celular({ mapa: MAPA({ arv: [], pontos: [{ id: '1', n: '1', nome: 'Linha fictícia toda', x: 1, y: 1, eqs: ['LINHA'], niv: 1 }] }) });
      await p.locator('#cadNenhum').waitFor(); assert.doesNotMatch(await p.locator('#k').innerText(), /Códigos nos pontos do mapa|Nenhum equipamento neste ponto/, 'árvore vazia: nenhum título sobre pontos só com a linha');
      assert.equal(await p.evaluate(() => cadOnde('LINHA')), null);
      await p.evaluate(() => { location.hash = '#eq=LINHA'; }); await p.locator('#cadFicha').waitFor();
      assert.match(await p.locator('#cadFicha').innerText(), /O código LINHA não está no mapa enviado/); assert.doesNotMatch(await p.locator('#cadFicha').innerText(), /Fora do cadastro|Ponto 1/);
      await semGravar(p, 'C10 vazia'); await p.context().close();
      const q = await celular({ mapa: MAPA({ arv: ARV, pontos: [{ id: '9', n: '1', nome: 'Envase fictício', x: 20, y: 30, eqs: ['LINHA', 'EQ01'], niv: 1 }] }) });
      assert.deepEqual(await q.evaluate(() => [cadOnde('LINHA'), cadOnde('EQ01') && cadOnde('EQ01').ponto.n]), [null, '1']);
      await q.evaluate(() => { location.hash = '#eq=LINHA'; }); await q.locator('#cadFicha').waitFor(); assert.match(await q.locator('#cadFicha').innerText(), /não está no mapa enviado/);
      await q.context().close(); ok('C10 LINHA num ponto: cadOnde null, #eq=LINHA "não está no mapa", árvore vazia sem título de pontos'); }
    // C11 · devolução 1 do juiz, P2: filho de desativado. p já é o ancestral ativo (ZI2 dentro do Tray Loader); x 2 = o lugar vem do pai que não veio
    //      (ZJ2 e o neto ZJ3 sem local, com o aviso, sem herdar o TB); x 1 = sem ancestral ativo (ZK2 na raiz, com o aviso)
    { const P2 = MAPA({ arv: [{ c: 'TL', n: 'Tray Loader fictício' }, { c: 'ZI2', n: 'Filho fictício', p: 'TL' }, { c: 'TB', n: 'Base fictícia' }, { c: 'ZJ2', n: 'Neto fictício', p: 'TB', x: 2 },
      { c: 'ZJ3', n: 'Bisneto fictício', p: 'ZJ2' }, { c: 'ZK2', n: 'Órfão fictício', x: 1 }], pontos: [{ id: '1', n: '1', nome: 'Carga fictícia', x: 20, y: 30, eqs: ['TL'], niv: 1 }, { id: '2', n: '2', nome: 'Desativado fictício', x: 60, y: 30, eqs: ['ZJ1'], niv: 1 }] });
      const p = await celular({ mapa: P2 });
      assert.deepEqual(await raizes(p), ['TL', 'TB', 'ZK2']);
      await abre(p, 'TL'); assert.equal(await onde(p, 'ZI2'), 'dentro de Tray Loader fictício');
      await abre(p, 'TB'); assert.equal(await onde(p, 'ZJ2'), 'sem local · pai fora do cadastro enviado'); await abre(p, 'ZJ2'); assert.equal(await onde(p, 'ZJ3'), 'sem local · pai fora do cadastro enviado');
      assert.equal(await onde(p, 'ZK2'), 'sem local · pai fora do cadastro enviado');
      await p.evaluate(() => { location.hash = '#eq=ZJ2'; }); await p.locator('#cadCod:text-is("ZJ2")').waitFor();
      assert.match(await p.locator('#cadFicha').innerText(), /O pai não está no cadastro enviado\./); assert.equal(await p.locator('#cadOnde').innerText(), 'sem local no mapa: o pai não está no cadastro enviado');
      await p.evaluate(() => { location.hash = '#eq=ZK2'; }); await p.locator('#cadCod:text-is("ZK2")').waitFor();
      assert.match(await p.locator('#cadFicha').innerText(), /O pai não está no cadastro enviado\. Aparece na raiz\./);
      await p.evaluate(() => { location.hash = '#eq=ZI2'; }); await p.locator('#cadCod:text-is("ZI2")').waitFor();
      assert.doesNotMatch(await p.locator('#cadFicha').innerText(), /não está no cadastro enviado/, 'ZI2: sem aviso'); assert.equal(await p.locator('#cadOnde').innerText(), 'dentro de Tray Loader fictício (Ponto 1)');
      await semGravar(p, 'C11'); await p.context().close();
      ok('C11 P2 filho de desativado: dentro do Tray Loader pelo avô ativo; pai que não veio dá o aviso "O pai não está no cadastro enviado" e não herda'); }
    // C12 · devolução 1 do juiz, P3-1: vínculo sugerido (ponto com sug 1). SG2 fica dentro do pai gravado (ponto 1); SG3 é "Ponto 3 · sugerido" e conta em Sem local
    { const S = MAPA({ arv: [{ c: 'SG1', n: 'Seladora fictícia' }, { c: 'SG2', n: 'Rolo fictício', p: 'SG1' }, { c: 'SG3', n: 'Sensor fictício' }],
      pontos: [{ id: '1', n: '1', nome: 'Selagem fictícia', x: 20, y: 30, eqs: ['SG1'], niv: 1 }, { id: '3', n: '3', nome: 'Saída fictícia', x: 60, y: 40, eqs: ['SG2', 'SG3'], niv: 1, sug: 1 }] });
      const p = await celular({ mapa: S });
      await abre(p, 'SG1'); assert.equal(await onde(p, 'SG2'), 'dentro de Seladora fictícia', 'o pai gravado vale mais que a sugestão');
      assert.equal(await onde(p, 'SG3'), 'Ponto 3 · sugerido');
      assert.match(await p.locator('[data-vista="sem"]').innerText(), /Sem local \(1\)/, 'só o vínculo gravado conta, como na Linha 360°');
      await p.click('[data-vista="ponto"]'); const s3 = await p.locator('#cadPontos [data-ponto="3"]').innerText();
      assert.match(s3, /Ponto 3 · Saída fictícia · sugerido/); assert.match(s3, /Vínculo sugerido: ainda não gravado na Linha 360°\./);
      assert.doesNotMatch(await p.locator('#cadPontos [data-ponto="1"]').innerText(), /sugerido/);
      await p.evaluate(() => { location.hash = '#eq=SG3'; }); await p.locator('#cadCod:text-is("SG3")').waitFor();
      assert.equal(await p.locator('#cadOnde').innerText(), 'Ponto 3 · Saída fictícia · sugerido');
      await semGravar(p, 'C12'); await p.context().close();
      ok('C12 P3-1 vínculo sugerido: dentro do pai gravado; a sugestão aparece como "sugerido" na árvore, na ficha e no ponto, e conta em Sem local'); }
    // C13 · devolução 1 do juiz, P3-2: 35 equipamentos num ponto. Todos ficam no ponto (o 35º e o filho dele); a lista do ponto mostra 30 e "e mais 5"
    { const Q = Array.from({ length: 35 }, (_, i) => 'Q' + String(i + 1).padStart(2, '0'));
      const p = await celular({ mapa: MAPA({ arv: [...Q.map(c => ({ c, n: 'Fictício ' + c })), { c: 'Q99', n: 'Filho fictício', p: 'Q35' }], pontos: [{ id: '4', n: '4', nome: 'Ponto cheio fictício', x: 40, y: 40, eqs: Q, niv: 1 }] }) });
      assert.equal(await onde(p, 'Q35'), 'Ponto 4'); await abre(p, 'Q35'); assert.equal(await onde(p, 'Q99'), 'dentro de Fictício Q35');
      assert.match(await p.locator('[data-vista="sem"]').innerText(), /Sem local \(0\)/);
      await p.click('[data-vista="ponto"]'); const s4 = p.locator('#cadPontos [data-ponto="4"]');
      assert.equal(await s4.locator('li').count(), 30, 'a tela mostra 30'); assert.equal((await s4.locator('[data-mais]').innerText()).trim(), 'e mais 5');
      await semGravar(p, 'C13'); await p.context().close();
      ok('C13 P3-2 35 equipamentos num ponto: o 31º em diante continua no ponto; a lista do ponto mostra 30 e "e mais 5"'); }
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | '));

    // C9 · dentro do Linha: Voltar do Android fecha uma camada por vez
    { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-consulta-')), arq = path.join(tmp, 'Linha.html');
      execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
      app = fs.readFileSync(arq, 'utf8'); fs.rmSync(tmp, { recursive: true, force: true });
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); return r.abort(); });
      await ctx.addInitScript(m => { if (localStorage.getItem('teste.semente')) return; localStorage.setItem('teste.semente', '1'); localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.mapa', JSON.stringify(m)); }, MAPA({ arv: ARV }));
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('Linha: ' + e.message)); await p.goto(base + '/Linha.html');
      const menu = async () => { await p.locator('.mods2').waitFor({ state: 'attached', timeout: 8000 }); if (await p.locator('#bkDepois').count()) await p.click('#bkDepois'); };
      await menu(); await p.click('[data-m="cad"]'); await p.locator('#cadArvore').waitFor({ timeout: 8000 });
      await p.fill('#cadQ', 'eq03'); await p.click('#cadRes a.it'); await p.locator('#cadFicha').waitFor();
      await p.evaluate(() => { location.hash = '#eq=EQ02'; }); await p.locator('#cadCod:text-is("EQ02")').waitFor();
      await p.click('#cadFilhos a.it[data-cod="EQ04"]'); await p.locator('#cadCod:text-is("EQ04")').waitFor();
      await p.evaluate(() => history.back()); await p.locator('#cadCod:text-is("EQ02")').waitFor();
      await p.click('#vacVoltar'); await p.locator('#cadCod:text-is("EQ03")').waitFor();
      await p.evaluate(() => history.back()); await p.locator('#cadQ').waitFor(); assert.equal(await p.inputValue('#cadQ'), 'eq03');
      await p.evaluate(() => history.back()); await menu(); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => !!window.VAC_LINHA), false, 'da lista, o Voltar volta ao menu');
      await ctx.close(); ok('C9 dentro do Linha: o Voltar (Android e do topo) fecha a ficha, depois a lista, e volta ao menu'); }

    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
  assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  console.log('ok cad-celular-consulta');
})().catch(e => { console.error(e.message ? e.message.slice(0, 5000) : e); process.exit(1); });
