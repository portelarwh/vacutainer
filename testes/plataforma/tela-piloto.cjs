// TELA-PILOTO (aprovado pelo responsável em 26/12/2026) · cinco itens de tela, medidos na casca real, com clique real, no modo normal (não a demonstração):
// 1) OEE da Produção na primeira tela; 2) mês inteiro no gráfico da Visão da linha; 3) últimos 7 dias de OEE na Reunião; 4) Pendências abre em Linha sem nada em Minhas; 5) um sinal só no desvio.
// Pasta e pessoas fictícias; gabarito escrito à mão; sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert/strict');
const RAIZ = path.resolve(__dirname, '../..'), falhas = [];
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const conf = (nome, obtido, esperado) => { try { assert.deepEqual(obtido, esperado); console.log('ok ' + nome); } catch (e) { falhas.push(nome); console.error('FALHA ' + nome + ': obtido ' + JSON.stringify(obtido) + ' · esperado ' + JSON.stringify(esperado)); } };
const TAM = [['1366×768', 1366, 768], ['1366×768 em 125%', 1093, 614], ['1920×1080', 1920, 1080], ['360 px', 360, 740]];
const d2 = n => String(n).padStart(2, '0');
/* boas de 700 mil a 1,2 milhão: o rótulo mais largo tem cinco caracteres */
const linha = (dia, i, meta = 949000) => ({ dia, oee: 0.72, oeeMeta: 0.775, boa: 700000 + (i * 137000) % 500000, scrap: 8000, metaOp: meta, cap: 1224000, metaDec: meta, status: 'fechado', origem: 'lançado' });
const mes = (m, n, meta) => Array.from({ length: n }, (_, i) => linha(m + '-' + d2(i + 1), i, meta));
const PERIODOS = [['28 dias', '2026-02', 28, 28], ['30 dias', '2026-11', 30, 30], ['31 dias', '2026-10', 31, 31], ['um dia só', '2026-09', 30, 1], ['sem meta', '2026-08', 31, 31], ['sem dados', '2026-07', 31, 0]];
/* Reunião: 29/11 é ontem. 23 sem linha, 24 sem lançamento (com zeros publicados), 25 zero lançado, 26 sem meta, 27 e 28 em cada lado da meta */
const REUNIAO = { '2026-11-24': { semLancamento: true, oee: 0, boa: 0 }, '2026-11-25': { oee: 0 }, '2026-11-26': { oee: 0.7, oeeMeta: null }, '2026-11-27': { oee: 0.801, lancadoPorDia: true }, '2026-11-28': { oee: 0.5 } };

(async () => {
  const cache = await require('./generate-fixtures.cjs')(), bases = structuredClone(cache.bases), html = fs.readFileSync(path.join(RAIZ, 'Plataforma.html'));
  const ex = bases.oee.exports; ex.geradoEm = '2026-11-30T14:00:00+00:00';
  ex.porDia = [...mes('2026-02', 28), ...mes('2026-08', 31, null), ...mes('2026-09', 1), ...mes('2026-10', 31), ...mes('2026-11', 30)].map(r => ({ ...r, ...REUNIAO[r.dia] }));
  ex.porDiaTurno = ex.porDia.filter(r => r.dia >= '2026-11-28').map(r => ({ ...r, turno: 'T1', oee: 0.61 }));
  const exReu = { ...ex, porDia: ex.porDia.filter(r => r.dia !== '2026-11-23') };
  /* Produção: hoje e ontem, com meta de 60%, para o desvio e a comparação saírem positivos */
  const dia0 = bases.oee.productionDays[0], hoje = structuredClone(dia0), ontem = structuredClone(dia0); hoje.date = '2026-11-30'; ontem.id = 'tp-ontem'; ontem.date = '2026-11-29';
  ontem.shifts.forEach((s, i) => { s.id = 'tp-s' + i; s.intervals.forEach((x, k) => { x.id = 'tp-i' + i + '-' + k; if (x.good != null) x.good = Math.round(x.good * 0.9); }); });
  bases.oee.productionDays = [hoje, ontem]; bases.cad.metasOee.forEach(m => m.vigencias.forEach(v => { v.oeeMetaPct = 60; }));
  bases.cad.usuarios.push({ codigo: 'M-COM', nome: 'Fictícia Com Ação', perfil: 'ADMIN', ativo: true }, { codigo: 'M-SEM', nome: 'Fictícia Sem Nada', perfil: 'ADMIN', ativo: true });
  const PIN = '4829'; for (const u of bases.cad.usuarios.slice(-2)) u.senha = { alg: 'PBKDF2-SHA256', tam: 4, iter: 1000, sal: 'ab', hash: crypto.pbkdf2Sync(PIN, 'ab', 1000, 32, 'sha256').toString('hex'), em: '2026-11-01T08:00:00' };
  Object.assign(bases.inic.exports.acoes[0], { responsavelId: 'M-COM', responsavel: 'Fictícia Com Ação' });

  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let b;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); b = await chromium.launch(require('./chromium.cjs')());
    const ctx = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1366, height: 768 } }), p = await ctx.newPage(), erros = [];
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort()); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.type() === 'beforeunload' ? d.accept() : d.dismiss());
    await p.clock.setFixedTime(new Date('2026-11-30T15:00:00Z')); await p.goto('http://127.0.0.1:' + srv.address().port + '/');
    const grava = (id, o) => p.evaluate(async ([f, t]) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true })).getDirectoryHandle('00. Bases', { create: true }); const w = await (await d.getFileHandle(f, { create: true })).createWritable(); await w.write(t); await w.close(); }, [files[id], JSON.stringify(o)]);
    for (const id of Object.keys(files)) if (bases[id]) await grava(id, bases[id]);
    await p.evaluate(() => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); });
    await require('./conectar-pasta.cjs')(p, 'Somente-Ficticio');
    const entra = async id => { await p.evaluate(i => { const k = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(k + 'vac.userId', i); localStorage.setItem(k + 'vac.user', 'Fictício'); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id: i, ate: Date.now() + 36e5 })); }, id); await p.waitForFunction(i => window.vacAppHost.usuario?.codigo === i, id, { timeout: 15000 }); await p.waitForTimeout(1300); };
    const tamanho = async (w, h) => { await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await p.waitForTimeout(500); };
    const aba = id => p.click('.page-tabs button[data-tab-id="' + id + '"]');
    await entra('M-SEM');

    /* ---------- 2 · mês inteiro na Visão da linha ---------- */
    await p.click('.period-presets button:has-text("Personalizado")');
    const datas = async (de, ate) => { for (const [n, v] of [['De', de], ['Até', ate]]) await p.locator('.filter-bar input[aria-label="' + n + '"]').first().evaluate((e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, v); await p.waitForTimeout(250); };
    for (const [nome, m, n, dias] of PERIODOS) { await datas(m + '-01', m + '-' + d2(n));
      for (const [tam, w, h] of TAM) { await tamanho(w, h);
        const r = await p.evaluate(() => { const v = document.querySelector('.production-panel .chart-viewport'); if (!v) return { dias: [], fora: [], sobre: [], pequeno: 0, vazio: /Sem produção publicada/.test(document.querySelector('.production-panel').textContent), nan: /NaN|undefined|Infinity/.test(document.querySelector('.production-panel').innerHTML) };
          const V = v.getBoundingClientRect(), tx = [...v.querySelectorAll('text')].map(e => ({ t: e.textContent, r: e.getBoundingClientRect(), f: parseFloat(getComputedStyle(e).fontSize) * e.getScreenCTM().a }));
          const dentro = r => r.left >= V.left - 1 && r.right <= V.right + 1 && r.top >= V.top - 1 && r.bottom <= V.bottom + 1, sobre = [];
          tx.forEach((a, i) => tx.slice(i + 1).forEach(b => { if (a.r.left < b.r.right - .5 && b.r.left < a.r.right - .5 && a.r.top < b.r.bottom - 3 && b.r.top < a.r.bottom - 3) sobre.push(a.t + ' × ' + b.t); }));
          const D = [...v.querySelectorAll('.bar-day')];
          return { dias: D.map(e => e.getAttribute('aria-label').slice(0, 10)), fora: [...D.filter(e => [...e.querySelectorAll('text')].some(t => !dentro(t.getBoundingClientRect()))).map(e => e.getAttribute('aria-label').slice(0, 10)), ...tx.filter(t => !dentro(t.r)).map(t => t.t)], sobre, pequeno: tx.filter(t => t.f < 11.9).length, vazio: false, nan: /NaN|undefined|Infinity/.test(v.innerHTML) }; });
        conf('Visão da linha · ' + nome + ' · ' + tam + ': todos os dias à vista, sem sobrepor e legíveis', r, { dias: Array.from({ length: dias }, (_, i) => d2(i + 1) + '/' + m.slice(5) + '/2026'), fora: [], sobre: [], pequeno: 0, vazio: !dias, nan: false }); } }
    await datas('2026-10-01', '2026-10-31'); await tamanho(1366, 768);
    conf('31 dias: valor e meta de cada barra são os publicados', await p.$$eval('.production-panel .bar-day', L => [L[0], L[30]].map(e => e.getAttribute('aria-label'))), ['01/10/2026: 700.000 peças; meta 949.000. Abrir o resumo do dia', '31/10/2026: 810.000 peças; meta 949.000. Abrir o resumo do dia']);

    /* ---------- 3 · últimos 7 dias na Reunião ---------- */
    await grava('oee', { ...bases.oee, exports: exReu }); let a; const adm = async (tab, sel) => { await aba(tab); a = await require('./quadro-pronto.cjs')(p, 'Módulo Administração'); await a.waitForSelector(sel); }, REU = () => adm('reuniao', '.reu-k'), PEND = () => adm('pendencias', '#flSeg');
    await REU(); await p.click('button:has-text("Sincronizar")');
    const sete = () => a.evaluate(() => { const s = document.querySelector('.reu-7'); return s ? [...s.querySelectorAll('li')].map(l => [...l.children].map(x => x.textContent).join('|') + (l.querySelector('b').className ? '|' + l.querySelector('b').className : '')) : 'sem o quadro'; });
    const ate = async (ler, quer, nome) => { const q = JSON.stringify(quer); let v; for (let i = 0; i < 40; i++) { v = await ler(); if (JSON.stringify(v) === q) break; await p.waitForTimeout(100); } conf(nome, v, quer); };
    await ate(sete, ['seg 23/11|—|sem dado publicado', 'ter 24/11|—|sem lançamento · meta 77,5%', 'qua 25/11|0,0%|meta 77,5%|bad', 'qui 26/11|70,0%|sem meta', 'sex 27/11|80,1%|meta 77,5%|good', 'sáb 28/11|50,0%|meta 77,5%|bad', 'dom 29/11|72,0%|meta 77,5%|warn'], 'Reunião: 7 dias até ontem; sem linha e sem lançamento ficam "—" com o motivo, zero lançado é zero, sem meta é dito');
    for (const [tam, w, h] of TAM) { await tamanho(w, h); conf('Reunião · ' + tam + ': os 7 dias cabem na largura, sem corte', await a.evaluate(() => { const L = [...document.querySelectorAll('.reu-7 li')]; return [L.length, L.filter(e => { const r = e.getBoundingClientRect(); return r.right > document.documentElement.clientWidth + 1 || [...e.children].some(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline'); }).length, document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1]; }), [7, 0, true]); }
    await tamanho(1366, 768); await a.click('#rAnt');
    await ate(async () => { const L = await sete(); return Array.isArray(L) ? [L[0], L[6]] : L; }, ['dom 22/11|72,0%|meta 77,5%|warn', 'sáb 28/11|50,0%|meta 77,5%|bad'], 'Reunião: o dia escolhido é o último dos 7'); await a.click('#rProx');
    await a.click('#rRec [data-rr="T1"]'); await ate(async () => { const L = await sete(); return Array.isArray(L) ? L.slice(3) : L; }, ['qui 26/11|—|sem dado publicado', 'sex 27/11|—|lançado pelo total do dia', 'sáb 28/11|61,0%|meta 77,5%|bad', 'dom 29/11|61,0%|meta 77,5%|bad'], 'Reunião por turno: o OEE do turno, não o do dia'); await a.click('#rRec [data-rr="dia"]');
    conf('Reunião sem resumo da Produção: diz que falta o dado', await a.evaluate(() => { const s = MOD.data.oee; try { MOD.data.oee = undefined; App.render(); const e = document.querySelector('.reu-7'); return e ? [e.querySelectorAll('li').length, /Sem dado da Produção/.test(e.textContent)] : 'sem o quadro'; } finally { MOD.data.oee = s; App.render(); } }), [0, true]);

    await a.click('#rProx'); await a.click('#rProx'); await ate(async () => { const L = await sete(); return Array.isArray(L) ? L[6] : L; }, 'ter 01/12|—|sem dado publicado', 'Reunião: dia futuro não é "sem lançamento"'); await a.click('#rAnt'); await a.click('#rAnt');

    /* ---------- 4 · Pendências ---------- */
    const vis = () => a.evaluate(() => (document.querySelector('#flSeg .on') || {}).textContent.replace(/ \(\d+\)/, '')), nMinhas = () => a.evaluate(() => document.querySelector('#flSeg [data-fs="minhas"]').textContent);
    await PEND(); await ate(vis, 'Linha', 'Pendências sem nada em Minhas: abre em Linha'); conf('a contagem de Minhas continua à vista', await nMinhas(), 'Minhas (0)');
    conf('a tela diz por que abriu em Linha', await a.evaluate(() => /não há nada em Minhas/.test(document.querySelector('.fl-nota').textContent)), true);
    for (const esc of ['sem', 'minhas']) { await a.click('#flSeg [data-fs="' + esc + '"]'); const nome = await vis(); await REU(); await PEND(); await ate(vis, nome, 'a escolha "' + nome + '" vale ao sair e voltar'); conf('escolhida, sem a frase da abertura automática', await a.evaluate(() => /não há nada em Minhas/.test(document.querySelector('#main').textContent)), false); }
    await entra('M-COM'); await REU(); await PEND(); await ate(vis, 'Minhas', 'outra pessoa, com ação sua: abre em Minhas'); conf('e a ação dela está lá', /Minhas \([1-9]/.test(await nMinhas()), true);
    await entra('9099'); await REU(); await PEND(); await ate(vis, 'Linha', 'pessoa sem nada: Linha');
    { const i = structuredClone(bases.inic); Object.assign(i.exports.acoes[1], { responsavelId: '9099', responsavel: 'Pessoa Fictícia de Verificação' }); await grava('inic', i); await p.click('button:has-text("Sincronizar")'); await ate(async () => /Minhas \([1-9]/.test(await nMinhas()), true, 'chegou uma ação para ela'); conf('a leitura nova não troca a visão de quem está lendo', await vis(), 'Linha');
      /* a casca reenvia a aba que já está na tela (entrada de pessoa, pasta que volta, volta ao módulo): não é outra abertura */
      await a.evaluate(() => vacPagina.ir('fila')); await p.waitForTimeout(1500); conf('a casca repete a aba: não é outra abertura', await vis(), 'Linha');
      await p.click('nav [title="Produção"]'); await require('./quadro-pronto.cjs')(p, 'Módulo Produção'); await p.waitForTimeout(800); await p.click('nav [title="Visão da linha"]'); await PEND(); await ate(vis, 'Minhas', 'volta de outro módulo é outra abertura: com item seu, Minhas');
      await REU(); await PEND(); await ate(vis, 'Minhas', 'na próxima abertura, com item seu: Minhas'); }

    /* não se sabe se Minhas está vazia: fonte ilegível, ainda não lida ou sem pessoa */
    const frase = () => a.evaluate(() => /não há nada em Minhas/.test(document.querySelector('#main').textContent)), reabre = async () => { await REU(); await PEND(); };
    await entra('M-SEM'); await PEND(); await ate(vis, 'Linha', 'com tudo lido e nada seu: Linha');
    for (const id of ['equip', 'perdas']) { await REU(); await p.evaluate(async f => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'), w = await (await d.getFileHandle(f)).createWritable(); await w.write('{ilegível'); await w.close(); }, files[id]);
      await p.click('button:has-text("Sincronizar")'); await a.waitForFunction(i => MOD.data[i] && (MOD.data[i].erro || MOD.data[i].aviso), id, { timeout: 15000 }); await PEND(); conf(id + ' ilegível: fica em Minhas, sem dizer que não há nada', [await vis(), await frase()], ['Minhas', false]);
      await grava(id, bases[id]); await p.click('button:has-text("Sincronizar")'); await a.waitForFunction(i => MOD.data[i] && !MOD.data[i].erro && !MOD.data[i].aviso, id, { timeout: 15000 }); await p.waitForTimeout(400); conf(id + ' volta com a tela aberta: não salta de aba', [await vis(), await frase()], ['Minhas', false]); await reabre(); await ate(vis, 'Linha', id + ' lido de novo: Linha'); }
    conf('página ainda não lida: fica em Minhas', await a.evaluate(() => { const g = MOD.data.gel; try { delete MOD.data.gel; App.show('fila'); return document.querySelector('#flSeg .on').dataset.fs; } finally { MOD.data.gel = g; App.show('fila'); } }), 'minhas');
    await p.evaluate(() => { const k = 'vac.app.' + vacAppHost.scope + '.'; for (const x of ['vac.sessao', 'vac.userId', 'vac.user']) localStorage.removeItem(k + x); }); await p.waitForFunction(() => !window.vacAppHost.usuario?.codigo, null, { timeout: 15000 }); await p.waitForTimeout(1300); await reabre(); await p.waitForTimeout(500);
    conf('sem sessão: Minhas, com o convite para entrar', [await vis(), await frase(), await a.evaluate(() => /Entre com o seu ID/.test(document.querySelector('#main').textContent))], ['Minhas', false, true]);
    await a.click('#flSeg [data-fs="linha"]'); await ate(vis, 'Linha', 'sem sessão, Linha continua a um clique'); await a.click('#flSeg [data-fs="minhas"]');
    /* entrar de verdade: avatar, ID, senha e o botão da janela */
    const convite = () => a.evaluate(() => /Entre com o seu ID/.test(document.querySelector('#main').textContent)), sai = async () => { await p.evaluate(() => { const k = 'vac.app.' + vacAppHost.scope + '.'; for (const x of ['vac.sessao', 'vac.userId', 'vac.user']) localStorage.removeItem(k + x); }); await p.waitForFunction(() => !window.vacAppHost.usuario?.codigo, null, { timeout: 15000 }); await p.waitForTimeout(1300); };
    const login = async (pg, id) => { await pg.click('button.avatar'); const q = await require('./quadro-pronto.cjs')(pg, 'Módulo Administração'); await q.locator('#vlId').fill(id); await q.locator('#vlOk').click(); await q.locator('#vlP1 input').first().click(); await pg.keyboard.type(PIN); await q.locator('#vlP1').waitFor({ state: 'detached' }).catch(e => { if (!q.isDetached()) throw e; }); await pg.waitForFunction(i => window.vacAppHost.usuario?.codigo === i, id, { timeout: 15000 }); };
    const volta = async () => { await p.click('nav [title="Visão da linha"]'); await PEND(); };
    await login(p, 'M-COM'); await volta(); await ate(async () => [await vis(), await convite(), /Minhas \([1-9]/.test(await nMinhas()), await a.locator('.fl-i').count() > 0], ['Minhas', false, true, true], 'entrou pelo botão Entrar: a lista da pessoa no lugar do convite');
    /* entrou em outra aba do navegador, com Pendências aberta nesta (nova, sem ninguém) */
    await sai(); { const p1 = p, p2 = await ctx.newPage(); await p2.clock.setFixedTime(new Date('2026-11-30T15:00:00Z')); await p2.goto(p.url().split('#')[0]); await p2.evaluate(() => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); }); await require('./conectar-pasta.cjs')(p2, 'Somente-Ficticio');
      await p2.click('.page-tabs button[data-tab-id="pendencias"]'); a = await require('./quadro-pronto.cjs')(p2, 'Módulo Administração'); await a.waitForSelector('#flSeg'); await a.waitForFunction(() => MOD.at && !MOD.busy, null, { timeout: 15000 }); await p2.waitForTimeout(500); conf('sem sessão, tela aberta: o convite', [await vis(), await convite()], ['Minhas', true]);
      await p1.bringToFront(); await login(p1, 'M-SEM'); await p2.bringToFront(); await ate(async () => [await vis(), await convite(), await frase()], ['Minhas', false, false], 'pessoa sem nada entra com a tela aberta: some o convite e não salta de aba');
      await p2.click('.page-tabs button[data-tab-id="reuniao"]'); await a.waitForSelector('.reu-k'); await p2.click('.page-tabs button[data-tab-id="pendencias"]'); await a.waitForSelector('#flSeg'); await ate(vis, 'Linha', 'na próxima abertura, sem nada seu: Linha'); await p2.close(); await p1.bringToFront(); }
    await p.click('nav [title="Visão da linha"]'); await entra('9099');

    /* ---------- 1 e 5 · Produção ---------- */
    await grava('oee', bases.oee); await p.click('nav [title="Produção"]'); const f = await require('./quadro-pronto.cjs')(p, 'Módulo Produção'); await f.waitForSelector('.vgl-qp [data-qp="d0"]'); await p.waitForTimeout(500); await f.click('.vgl-qp [data-qp="d0"]'); await f.waitForSelector('.vgl-oee'); await f.waitForFunction(() => App.filters.from === '2026-11-30' && App.filters.to === '2026-11-30' && /30\/11\/2026/.test(document.querySelector('.vgl-f3').textContent)); await p.waitForTimeout(500);
    const medir = () => p.evaluate(() => { const i = document.querySelector('iframe[title="Módulo Produção"]'), d = i.contentDocument, t0 = i.getBoundingClientRect().top + i.clientTop, y = s => { const e = d.querySelector(s); return e ? Math.round(t0 + e.getBoundingClientRect().bottom) : null; };
      const vis = s => [...d.querySelectorAll(s)].filter(e => e.getClientRects().length).length, C = [...d.querySelectorAll('#gFilters select,#gFilters input:not([type=date]),#gFilters button,#gFilters summary,.vk-todos button,.vk-todos + .vgl-sec h3,.vk-todos + .vgl-sec span,.vgl-acoes button')].filter(e => e.getClientRects().length && !e.closest('.vgl-pers-m')).map(e => [e, e.getBoundingClientRect()]), sobre = [];
      C.forEach(([a, r], k) => C.slice(k + 1).forEach(([b, q]) => { if (!a.contains(b) && !b.contains(a) && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) sobre.push((a.name || a.textContent).trim() + ' × ' + (b.name || b.textContent).trim()); }));
      return { rolagem: scrollY, janela: innerHeight, oee: y('.vgl-oee .big'), meta: y('.vgl-oee .mt'), situacao: y('.vgl-oee .vgl-st'), filtros: vis('#gFilters select'), limpar: vis('#vglLimpar'), resumo: vis('.vgl-f3'), todos: vis('.vk-todos button'), acoes: vis('.vgl-acoes button'), sobre, cortados: [...d.querySelectorAll('#gFilters select')].filter(e => e.getClientRects().length).filter(e => { const fonte = getComputedStyle(e).font, n = e.cloneNode(false); n.removeAttribute('id'); n.append(new Option(e.selectedOptions[0].textContent)); e.after(n); n.style.cssText = 'position:absolute;width:max-content;min-width:0;max-width:none'; n.style.setProperty('font', fonte, 'important'); const w = n.getBoundingClientRect().width; n.remove(); return w > e.getBoundingClientRect().width + .5; }).map(e => e.selectedOptions[0].textContent), lateral: d.documentElement.scrollWidth > d.documentElement.clientWidth + 1 }; });
    for (const [tam, w, h] of TAM) { await tamanho(w, h); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300); const m = await medir(); console.log('   medida ' + tam + ': ' + JSON.stringify(m));
      if (w > 700) conf('Produção · ' + tam + ': OEE, meta e desvio na primeira tela, sem rolar', [m.rolagem, m.oee <= m.janela, m.meta <= m.janela], [0, true, true]);
      if (w > 1100) conf('Produção · ' + tam + ': a situação do OEE também', m.situacao <= m.janela, true);
      conf('Produção · ' + tam + ': os mesmos campos e botões de antes, sem sobrepor nem com rolagem lateral', [m.filtros, m.limpar, m.resumo, m.todos, m.acoes, m.sobre, m.lateral], [w > 700 ? 6 : 1, 1, 1, 2, 4, [], false]); conf('Produção · ' + tam + ': o texto escolhido nos filtros aparece inteiro', m.cortados, []); }
    for (const w of [960, 1000, 1024, 1093]) for (const turno of ['', '1º Turno']) { await tamanho(w, 700); await f.selectOption('#gFilters [name="shiftId"]', turno ? { label: turno } : ''); await p.waitForTimeout(500); const m = await medir(); conf('Produção · ' + w + ' px, turno ' + (turno || 'Todos') + ': nenhum filtro cortado nem sobreposto', [m.cortados, m.sobre, m.lateral, m.filtros], [[], [], false, 6]); }
    await f.selectOption('#gFilters [name="shiftId"]', ''); await tamanho(1366, 768);
    conf('Desvio e comparação positivos: um sinal só', await f.evaluate(() => { const c = document.querySelector('.vgl-oee'), t = c.textContent; return [/^\+\d+,\d+ p\.p\.$/.test(c.querySelectorAll('.mt b')[1].textContent), (t.match(/[▲▼■] .*?p\.p\./) || [''])[0].replace(/[\d,]+/, 'N')]; }), [true, '▲ +N p.p.']);
    await f.click('.vk-todos [data-vk-todos="0"]'); await p.waitForTimeout(250); conf('Recolher tudo, na linha do título, recolhe', await f.evaluate(() => [...document.querySelectorAll('.vgl-oee')].filter(e => e.getClientRects().length).length), 0);
    await f.click('.vk-todos [data-vk-todos="1"]'); await p.waitForTimeout(250); conf('Expandir tudo abre de novo', await f.evaluate(() => [...document.querySelectorAll('.vgl-oee')].filter(e => e.getClientRects().length).length), 1);
    const titulo = {}; for (const id of ['plan', 'reports']) { await p.click('.module-tabs button[data-tab-id="' + id + '"]'); await p.waitForTimeout(700); titulo[id] = await f.evaluate(() => { const e = document.querySelector('#main > .vgl-hd'); return e && getComputedStyle(e).marginTop; }); }
    conf('o título compacto é só da Visão geral', titulo, { plan: '4px', reports: '4px' });
    const dobro = []; for (const id of await p.$$eval('.module-tabs button', L => L.filter(e => !e.textContent.includes('↗')).map(e => e.dataset.tabId))) { await p.click('.module-tabs button[data-tab-id="' + id + '"]'); await p.waitForTimeout(700); const t = await f.evaluate(() => (document.querySelector('#main').textContent.match(/.{0,30}(\+\s*\+|[−-]\s*[−-]\s*\d).{0,12}/g) || []).filter(x => !/C\+\+|\d-+\s*\d/.test(x)).slice(0, 3)).catch(() => []); if (t.length) dobro.push(id + ': ' + t.join(' ; ')); }
    conf('nenhuma aba da Produção mostra sinal duplo', dobro, []);
    conf('sem erro de JavaScript', erros, []);
    if (falhas.length) throw new Error(falhas.length + ' falha(s): ' + falhas.join(' · '));
    console.log('TELA-PILOTO: ok');
  } finally { if (b) await b.close(); srv.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
