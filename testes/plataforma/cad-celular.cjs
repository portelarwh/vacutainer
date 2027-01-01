// Árvore de equipamentos · Entrega 5a · Task 3 (23/12/2026): 5º botão do Linha, Cadastro (só consulta), no módulo celular/cadastro.
// Prova:
//  B1 o 5º botão [data-m="cad"] vem depois do Checklist, com o subtítulo de cada situação: sem mapa, mapa sem árvore, árvore vazia e árvore
//     com N equipamentos (a linha, código LINHA, não conta);
//  B2 a tela inicial com 5 módulos, Dia e Dados e envio cabe sem rolagem em 360×640 com a DejaVu, sem rolagem lateral, alvos ≥ 48 px;
//  B3 perfis: um só módulo de trabalho abre direto nele (o Cadastro não conta) e o menu mostra os dois; cad:false esconde o botão; perfil
//     só com o Cadastro tem o aviso "Seu perfil só tem a consulta do Cadastro no celular" (devolução 1 do juiz, P3-3);
//  B4 tocar abre o módulo com o cabeçalho "Cadastro · só consulta" e a situação do mapa (ausência nunca vira zero); Home, Voltar do topo
//     e Voltar do Android voltam ao menu;
//  B5 os três montadores levam o módulo: Gerar Linha.html (Administração), celular-site --arquivo e a página publicada;
//  B6 Administração: caixa "Cadastro (consulta)" no quadro No celular; desmarcar e salvar grava perfis[].celular.cad=false pela fila do
//     cadastro (com auditoria) e o pacote do QR do cadastro leva cad:false nesse perfil;
//  B7 menu no extremo (5 botões, faixa de aviso da Manutenção, fila de PDFs, nome comprido, DejaVu): sem rolagem e com folga ≥ 8 px em 360×640, 390×664,
//     390×844 e 412×915; alvos ≥ 44 px.
// Exclusivamente dados fictícios; sem internet (pedido externo reprova).
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process'), { chromium, devices } = require('playwright'), abrirPasta = require('./pasta-ficticia.cjs');
const ok = m => console.log('ok ' + m), DIA = '2026-11-20', DEJAVU = ':root{--f:"DejaVu Sans",sans-serif!important}';
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const MAPA = x => ({ a: 'linha-mapa', v: 1, id: 'mk1', geradoEm: '2026-12-23T10:00:00.000Z', vb: [1000, 600], pontos: [{ id: '9', n: '1', nome: 'Ponto fictício 1', x: 20, y: 30, eqs: ['EQ01'], niv: 1 }], ...x });
const ARV = [{ c: 'EQ01', n: 'Esteira fictícia' }, { c: 'EQ02', n: 'Motor fictício', p: 'EQ01' }, { c: 'EQ03', n: 'Sensor fictício', p: 'EQ02' }];
const cel = (op, man, ges, chk, x = {}) => ({ op, man, ges, chk, enviar: false, ...x });
const PERFIS = [{ codigo: 'ZOP', nome: 'Só Operação', celular: cel(true, false, false, false), ativo: true }, { codigo: 'ZSEM', nome: 'Sem Cadastro', celular: cel(true, true, true, true, { cad: false }), ativo: true },
  { codigo: 'ZNADA', nome: 'Só consulta', celular: cel(false, false, false, false), ativo: true }];
const u = (codigo, nome, perfil) => ({ codigo, nome, perfil, turno: 'T1', email: codigo + '@ficticio.teste', ativo: true });
const PESSOAS = [u('0901', 'Ana Fictícia', 'ZOP'), u('0902', 'Beto Fictício', 'ZSEM'), u('0903', 'Caio Fictício', 'ZNADA')];
const modulos = h => { const M = '/*MODS*/', i = h.indexOf(M) + M.length; return JSON.parse(h.slice(i, h.indexOf(M, i))); };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-celular-')), arq = path.join(tmp, 'Linha.html'), site = path.join(tmp, 'site');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe' });
  const ARQ = fs.readFileSync(arq, 'utf8'), PUB = fs.readFileSync(path.join(site, 'index.html'), 'utf8'); fs.rmSync(tmp, { recursive: true, force: true });
  let app = ARQ; const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser; const erros = [], externos = [];
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port;

    // B5 · montadores (e o Linha.html com pessoas e perfis do teste, para B2 e B3)
    let ADM;
    { const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage(); page.on('pageerror', e => erros.push('plataforma: ' + e.message));
      await page.clock.setFixedTime(new Date(DIA + 'T09:00:00Z')); await page.goto(base + '/?demo=1#/portal');
      const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração'); await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof MT_APP !== 'undefined', null, { timeout: 60000 });
      const g = await f.evaluate(([U, P]) => { const D = JSON.parse(JSON.stringify(Cad.D)); D.usuarios = U; D.perfis = P; D.rev = 50;
        return { h: MT_APP.gerarLinha(D), demo: MT_APP.gerarLinha(Cad.D), cod: !!vacCodigo.celular('cadastro'), pf: [MT_APP.celPerfil({ codigo: 'X' }), MT_APP.celPerfil({ codigo: 'X', celular: { cad: false } })].map(c => c.cad) }; }, [PESSOAS, PERFIS]);
      ADM = g.h; await page.context().close();
      assert.ok(g.cod, 'vacCodigo.celular("cadastro") acha o bloco celular/cadastro');
      for (const [n, h] of [['Gerar Linha.html', g.demo], ['celular-site --arquivo', ARQ], ['página publicada', PUB]]) {
        const M = modulos(h); assert.equal(typeof M.cad, 'string', n + ' leva o módulo cad'); assert.match(M.cad, /^<!doctype html>/, n); assert.match(M.cad, /Cadastro · só consulta/, n); }
      assert.deepEqual(g.pf, [true, false], 'celPerfil: sem o campo, o Cadastro aparece; cad:false esconde');
      ok('B5 Gerar Linha.html, celular-site --arquivo e a página publicada levam o módulo Cadastro'); }

    const celular = async ({ ls = {}, w, h, dev = true, linha = ARQ } = {}) => {
      app = linha; const ctx = await browser.newContext({ ...(dev ? devices['Pixel 7'] : { viewport: { width: w, height: h }, isMobile: true, hasTouch: true }), serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); return r.abort(); });
      await ctx.clock.install({ time: new Date(DIA + 'T10:20:00-03:00') });
      await ctx.addInitScript(s => { if (localStorage.getItem('teste.semente')) return; localStorage.setItem('teste.semente', '1'); localStorage.setItem('linha.instalado', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, ls);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); p.on('dialog', d => d.accept()); await p.goto(base + '/Linha.html'); return p; };
    const menu = async p => { await p.locator('.mods2').waitFor({ state: 'attached', timeout: 8000 }); if (await p.locator('#bkDepois').count()) await p.click('#bkDepois'); };
    const mods = p => p.locator('#vl [data-m]').evaluateAll(L => L.map(b => b.dataset.m));
    const subCad = p => p.locator('[data-m="cad"] span').innerText();

    // B1 · 5º botão e subtítulo
    { const p = await celular(); await menu(p);
      assert.deepEqual(await mods(p), ['op', 'man', 'ges', 'chk', 'cad'], '5º botão depois do Checklist');
      assert.match(await p.locator('[data-m="cad"] b').innerText(), /^Cadastro$/); assert.equal(await subCad(p), 'Receba o mapa da plataforma');
      const caso = async (m, t) => { await p.evaluate(m => localStorage.setItem('linha.mapa', JSON.stringify(m)), m); await p.reload(); await menu(p); assert.equal(await subCad(p), t); };
      await caso(MAPA({}), 'Árvore ainda não chegou');
      await caso(MAPA({ arv: [] }), 'Árvore e mapa · nenhum equipamento cadastrado');
      await caso(MAPA({ arv: ARV.slice(0, 1) }), 'Árvore e mapa · 1 equipamento');
      await caso(MAPA({ arv: [...ARV, { c: 'LINHA', n: 'Linha fictícia' }] }), 'Árvore e mapa · 3 equipamentos');
      const b = await p.evaluate(() => { const c = document.querySelector('[data-m="cad"]'); return { h: c.getBoundingClientRect().height, dis: c.disabled, i: getComputedStyle(c.querySelector('i')).backgroundColor }; });
      assert.ok(b.h >= 48, 'alvo ≥ 48 px: ' + b.h); assert.equal(b.dis, false, 'abre sem cadastro da linha'); assert.notEqual(b.i, 'rgba(0, 0, 0, 0)', 'ícone com cor');
      await p.context().close(); ok('B1 5º botão Cadastro depois do Checklist; subtítulo sem mapa, sem árvore, árvore vazia e com N equipamentos (sem a linha)'); }

    // B2 · cabe sem rolagem em 360×640 com a DejaVu
    for (const [nome, linha, ls] of [['com cadastro', ADM, { 'linha.eu.depois': '1' }], ['sem cadastro', ARQ, {}]]) {
      const p = await celular({ dev: false, w: 360, h: 640, linha, ls: { 'linha.dia': { dia: DIA }, 'linha.mapa': MAPA({ arv: ARV }), ...ls } }); await menu(p);
      await p.addStyleTag({ content: DEJAVU }); await p.waitForTimeout(150);
      const m = await p.evaluate(() => { const vl = document.getElementById('vl'), vis = e => !!e.offsetParent;
        return { rola: document.documentElement.scrollHeight - innerHeight, lat: document.documentElement.scrollWidth - innerWidth, mods: [...vl.querySelectorAll('[data-m]')].map(b => b.dataset.m),
          alvos: [...vl.querySelectorAll('button,.lembra')].filter(e => vis(e) && e.id !== 'ver' && e.getBoundingClientRect().height < 48).map(e => (e.id || e.dataset.m) + ':' + Math.round(e.getBoundingClientRect().height)),
          tem: ['dia', 'dados'].filter(i => !document.getElementById(i)) }; });
      assert.deepEqual(m.mods, ['op', 'man', 'ges', 'chk', 'cad'], nome); assert.deepEqual(m.tem, [], 'Dia e Dados e envio no menu: ' + nome);
      assert.ok(m.rola <= 0, `${nome}: a tela rola ${m.rola} px`); assert.ok(m.lat <= 0, nome + ': rolagem lateral'); assert.deepEqual(m.alvos, [], nome + ': alvos < 48 px');
      await p.context().close(); }
    ok('B2 360×640 com a DejaVu: 5 módulos, Dia e Dados e envio sem rolagem, sem rolagem lateral, alvos ≥ 48 px');

    // B3 · perfis
    { let p = await celular({ linha: ADM, ls: { 'linha.eu': '0901' } }); await p.locator('#vacHome').waitFor({ timeout: 8000 });
      assert.equal(await p.evaluate(() => VAC_LINHA.modulo), 'op', 'um só módulo de trabalho abre direto nele');
      await p.click('#vacHome'); await menu(p); assert.deepEqual(await mods(p), ['op', 'cad'], 'o menu mostra a Operação e o Cadastro'); await p.context().close();
      p = await celular({ linha: ADM, ls: { 'linha.eu': '0902' } }); await menu(p); assert.deepEqual(await mods(p), ['op', 'man', 'ges', 'chk'], 'cad:false esconde o botão'); await p.context().close();
      p = await celular({ linha: ADM, ls: { 'linha.eu': '0903' } }); await menu(p); await p.waitForTimeout(300);
      assert.equal(await p.evaluate(() => !!window.VAC_LINHA), false, 'o Cadastro sozinho não abre direto'); assert.deepEqual(await mods(p), ['cad']);
      const av = await p.locator('#pfAviso').innerText();   /* devolução 1 do juiz, P3-3: o aviso diz que o perfil só tem a consulta */
      assert.match(av, /Seu perfil só tem a consulta do Cadastro no celular\. Para lançar ou atender, peça à Administração\./); assert.doesNotMatch(av, /não tem módulo/); await p.context().close();
      ok('B3 perfis: o Cadastro não conta para abrir direto; só com ele, o aviso diz que o perfil só tem a consulta; cad:false esconde o botão'); }

    // B4 · abrir, situações do mapa, Home e Voltar
    { const p = await celular(); await menu(p);
      const abre = async () => { await p.click('[data-m="cad"]'); await p.locator('#cadCab').waitFor({ timeout: 8000 }); };
      const corpo = () => p.locator('#k').innerText();
      await abre(); assert.equal(await p.locator('#cadCab h1').innerText(), 'Cadastro · só consulta'); assert.equal(await p.evaluate(() => VAC_LINHA.modulo), 'cad');
      assert.match(await p.locator('#vacBar b').innerText(), /^Cadastro$/); assert.match(await p.locator('#cadVazio').innerText(), /Os pontos do mapa ainda não chegaram neste celular/);
      await p.click('#vacHome'); await menu(p); assert.equal(await p.evaluate(() => !!window.VAC_LINHA), false, 'Home volta ao menu');
      await p.evaluate(m => localStorage.setItem('linha.mapa', JSON.stringify(m)), MAPA({})); await abre();
      assert.match(await p.locator('#cadSemArv').innerText(), /A árvore ainda não chegou\. O ADM envia o mapa de novo pela Linha 360°/); assert.doesNotMatch(await corpo(), /\b0 equipamento|sem local/i, 'sem árvore nunca vira zero');
      await p.click('#vacVoltar'); await menu(p); assert.equal(await p.evaluate(() => !!window.VAC_LINHA), false, 'Voltar do topo volta ao menu');
      await p.evaluate(m => localStorage.setItem('linha.mapa', JSON.stringify(m)), MAPA({ arv: [] })); await abre();
      assert.match(await p.locator('#cadNenhum').innerText(), /Nenhum equipamento cadastrado/);
      await p.evaluate(() => history.back()); await menu(p); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => !!window.VAC_LINHA), false, 'Voltar do Android no topo do módulo fica no menu');
      assert.deepEqual(await mods(p), ['op', 'man', 'ges', 'chk', 'cad']);
      await p.evaluate(m => localStorage.setItem('linha.mapa', JSON.stringify(m)), MAPA({ arv: [...ARV, { c: 'LINHA', n: 'Linha fictícia' }] })); await abre();
      assert.match(await p.locator('#cadCab').innerText(), /Mapa de 23\/12\/2026 · 3 equipamentos/); assert.equal(await p.locator('#cadVazio, #cadSemArv, #cadNenhum').count(), 0);
      await p.context().close(); ok('B4 abre em "Cadastro · só consulta" com a situação do mapa; Home, Voltar do topo e Voltar do Android voltam ao menu'); }

    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }

  // B6 · Administração: caixa no perfil, gravação pela fila do cadastro e pacote do QR
  await abrirPasta('portal', 'Módulo Administração', async (f, p, err) => {
    p.on('dialog', d => d.accept().catch(() => {}));
    await f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 }); await p.waitForTimeout(1500);
    await f.evaluate(async () => {
      window.__ler = async () => __lerArquivo(parent.fixtureDir, 'vacutainer-cadastros.json');
      /* o quadro continua (_vacDono): aqui se confere a guarda de dentro do módulo; a casca refaz o quadro quando entra outra pessoa (teste troca-pessoa) */
      window.__quem = id => { for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = id; localStorage.setItem('vac.userId', id); localStorage.setItem('vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000 })); App.render(); };
      const as = o => Object.fromEntries(ADM_ASSUNTOS.map(a => [a.id, o[a.id] || 'ver'])), g = [Cad.podeEditar, Cad.podeEditarAssunto, Cad.nivelAssunto];
      Cad.podeEditar = Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar';
      const pf = (codigo, assuntos) => ({ acao: 'criação', tipo: 'perfis', codigo, item: { codigo, nome: 'Perfil ' + codigo, paginaInicial: 'Portal', semSenha: true, permissoes: permDe(['ver', 'lancar', 'configurar']), assuntos, ativo: true }, motivo: 'teste' });
      await Cad.confirmar(Cad.ops([pf('ZEDITA', as({ pessoas: 'editar' })), pf('ZCAD', as({})), { acao: 'criação', tipo: 'usuarios', codigo: '8801', item: { codigo: '8801', nome: 'Pessoa 8801 (fictícia)', perfil: 'ZEDITA', paginaInicial: '(do perfil)', ativo: true }, motivo: 'teste' }]), 'criados');
      [Cad.podeEditar, Cad.podeEditarAssunto, Cad.nivelAssunto] = g; __quem('8801');
    });
    const arquivo = async c => (await f.evaluate(() => __ler())).perfis.find(x => x.codigo === c);
    await f.evaluate(() => { Modal.close(true); Ficha.abrir('perfis', 'ZCAD'); });
    const caixas = await f.evaluate(() => [...document.querySelectorAll('#fBox [data-p^="celular."]')].map(x => [x.dataset.p.slice(8), x.checked, x.disabled, x.closest('label').innerText.trim()]));
    assert.deepEqual(caixas.map(x => x[0]), ['par', 'op', 'man', 'ges', 'chk', 'cad', 'enviar', 'conf'], 'Cadastro antes de Envia checklist');
    assert.deepEqual(caixas[5], ['cad', true, false, 'Cadastro (consulta)'], 'caixa marcada no perfil sem o campo');
    assert.ok(await f.evaluate(() => document.querySelector('#fBox [data-p="celular.cad"]').closest('label').getBoundingClientRect().height >= 44), 'alvo de 44 px');
    await f.click('#fBox [data-p="celular.cad"]'); await f.fill('#fMot', 'Perfil fictício sem Cadastro no celular'); await f.click('#fSalvar');
    for (let i = 0; i < 75 && !(await arquivo('ZCAD')).celular; i++) await p.waitForTimeout(200);
    assert.deepEqual((await arquivo('ZCAD')).celular, { par: false, conf: false, op: true, man: true, ges: true, chk: true, cad: false, enviar: false }, 'perfis[].celular.cad=false gravado no arquivo');
    assert.ok((await f.evaluate(() => __ler())).auditoria.some(a => a.tipo === 'perfis' && a.codigo === 'ZCAD' && a.campo === 'celular' && a.motivo === 'Perfil fictício sem Cadastro no celular'), 'pela fila do cadastro, com auditoria');
    const pac = await f.evaluate(() => MT_APP.pacoteCad(Cad.D).perfis.find(x => x.c === 'ZCAD'));
    assert.equal(pac.celular.cad, false, 'o pacote do QR do cadastro leva cad:false');
    assert.deepEqual(err, [], 'sem erro de JavaScript na Administração');
    ok('B6 Administração: caixa Cadastro (consulta), gravação de cad:false pela fila do cadastro e pacote do QR com cad:false');
  });
  // B7 · menu no extremo com o 5º botão (depois do merge com a AVISO-MAN, Linha 2.49.0): 5 botões, faixa de aviso da Manutenção, fila de PDFs e nome
  //      comprido, com a DejaVu. O menu não rola em 360×640, 390×664, 390×844 e 412×915, sobra pelo menos 8 px e todo botão tem pelo menos 44 px
  { const { montar, at, rot, PESSOAS } = require('./avisos-base.cjs'), T = await montar();
    try {
      const nome = 'Maria Aparecida das Dores Fictícia de Albuquerque Cavalcanti e Vasconcelos', eu = { tecId: '9030', tec: nome };
      const G = { geradoEm: '2026-12-14T00:00:00Z', gente: [...PESSOAS, { id: '9030', n: nome, t: 'T1' }].map(x => ({ ...x, p: 'P1' })), perfis: [{ c: 'P1', n: 'Técnico fictício', celular: { op: true, man: true, ges: true, chk: true, enviar: false } }] };
      const p = await T.abrir({ hora: '2026-12-14T14:02', w: 360, h: 640, ls: { 'linha.eu': '9030', 'linha.gente': G, 'linha.dia': { dia: '2026-12-14' }, 'mm.atend': [at('a', { ...eu, ini: '2026-12-14T10:00', fim: '' }), at('b', { ...eu, ini: '2026-12-14T11:00', fim: '' }), at('c', { ...eu, causa: '', sint: '', acao: '' })], 'mm.rotinas': [rot('r', eu)] } });
      await p.locator('#avFaixa').waitFor(); assert.equal(await p.locator('.mods2 [data-m]').count(), 5, '5 botões');
      await p.evaluate(() => { const f = document.getElementById('filaAlerta'); f.textContent = '51 PDFs esperando envio ao Drive, 51 há mais de 30 dias. Veja em Dados e envio.'; f.hidden = false; });
      await p.addStyleTag({ content: DEJAVU + '#avFaixa,#avFaixa *{font-family:"DejaVu Sans",sans-serif!important}' });
      const ruim = [], folgas = [];
      for (const [w, h] of [[360, 640], [390, 664], [390, 844], [412, 915]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(100);
        const m = await p.evaluate(() => { const d = document.documentElement, v = document.getElementById('vl'), o = v.style.paddingBottom, pb = parseFloat(getComputedStyle(v).paddingBottom), rola = d.scrollHeight - innerHeight;
          v.style.paddingBottom = (pb + 8) + 'px'; const com8 = d.scrollHeight - innerHeight; v.style.paddingBottom = o;   /* 8 px a mais embaixo ainda cabem: folga ≥ 8 */
          return { rola, com8, alvo: Math.min(...[...document.querySelectorAll('.mods2 .mod, #dia, #dados, #avFaixa button')].filter(e => e.getClientRects().length).map(e => Math.min(e.getBoundingClientRect().height, e.getBoundingClientRect().width))) }; });
        folgas.push(w + '×' + h); if (m.rola > 0 || m.com8 > 0 || m.alvo < 44) ruim.push([w, h, m]); }
      assert.deepEqual(ruim, [], 'menu no extremo: sem rolagem, folga ≥ 8 px, alvos ≥ 44 px');
      assert.deepEqual(T.erros, [], 'sem erro de JavaScript no Linha'); await p.context().close();
      ok('B7 menu no extremo (5 botões, faixa de aviso, fila de PDFs, nome comprido, DejaVu): sem rolagem e com folga ≥ 8 px em ' + folgas.join(', ') + '; alvos ≥ 44 px');
    } finally { await T.fim(); } }
  assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  console.log('ok cad-celular');
})().catch(e => { console.error(e.message ? e.message.slice(0, 5000) : e); process.exit(1); });
