// Linha 2.42.0 · pedidos do responsável para o chão de fábrica (21/12/2026): técnico e operador com luva e pressa, menos cliques e menos ruído.
// Celular simulado (Pixel 7), apps Manutenção e Operação, dados fictícios, sem internet. Prova:
//  U1. todo atendimento e todo turno abrem passo a passo, mesmo com a preferência antiga "Ver tudo" gravada no celular; "Ver tudo numa tela"
//      fica no fim da página e vale só para a tela aberta (some ao sair ou abrir outro; nada é gravado no celular);
//  U2. sem emoji decorativo nas telas (ficam 📷, 🎤, ✓, !, ‹ ›, ⏱ da grade hora a hora e os ícones das barras);
//  U3. seleção em destaque: num grupo de escolha com algo escolhido, os outros ficam apagados (sem cor, texto com 4,5:1) e o escolhido com ✓ e borda forte;
//      tocar num apagado troca a escolha; sem escolha, todos normais; passos e etapas (navegação) não apagam;
//  U4. fontes: escala 14 / 16 / 18 / 22+ px e pesos 400 / 600 / 700; rótulos de campo 16 px peso 600; nada abaixo de 14 px (a legenda da barra
//      de baixo pode ter 13 px); cabeçalho e acumulado da grade hora a hora com 14 px ou mais; sem rolagem lateral a 360 e 320 px; toques com 44 px;
//  U5. Rotina do dia só fora da máquina: sem o alternador; "Foi na máquina? Abrir atendimento na máquina" abre um atendimento novo;
//      linha "na máquina" gravada antes continua na lista, editável e apagável, e vai à plataforma no mesmo formato;
//  U6. passo 1: Porte primeiro, Equipamento antes de "É uma OSM?", explicação da OSM recolhida; o que falta e o que é salvo não mudam;
//  U7. passo 3: "Salvar e enviar" é o principal e "Só salvar" o secundário; Operação: a dica fala do Próx. do teclado, não do Enter;
//  U8. "OS-…" sem prefixo duplicado nas telas da Manutenção; título do módulo Indicadores; barra do Operação a 320 px e passos a 360 px sem corte.
const { chromium, devices } = require('playwright'), http = require('http'), assert = require('assert/strict');
const H = require('../../scripts/html.cjs').current();
const MAN = H.text('celular/manutencao'), OPE = H.text('celular/meu-turno'), GES = H.text('celular/gestao');
const ok = m => console.log('ok ' + m);
const CFG = { rev: 1, linha: 'Linha (TESTE)', maqs: [{ c: 'EQ01', n: 'Máquina A (TESTE)' }, { c: 'EQ02', n: 'Máquina B (TESTE)' }], modos: [{ c: 'MF01', n: 'Desgaste' }, { c: 'MF02', n: 'Ruptura' }], pessoas: [{ id: '101', n: 'Ana (TESTE)' }] };
const DECOR = /[🔴🟠🔵🟢⚪⚡🛠🔩🧹🎓📦🤝⏳✅📊🖼💾📤🧪⚗🛑⏸🆕🔧📋🏭☁📄🔄✏🧰📍◀▶]/u;
// texto da tela sem a barra de navegação de baixo e o cabeçalho (os ícones deles ficam, como pedido)
const TEXTO = () => { const c = document.body.cloneNode(true); c.querySelectorAll('nav.tabs,header.top,script,style').forEach(e => e.remove()); return c.textContent; };
const serve = html => new Promise(r => { const s = http.createServer((q, res) => { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(html); }); s.listen(0, '127.0.0.1', () => r(s)); });
// contraste aproximado do texto de um botão apagado: mistura texto e fundo pela opacidade sobre o fundo do cartão
const contraste = el => {
  const rgb = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] == null ? 1 : m[3] }; };
  const fundoDe = e => { for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c.a > 0.5) return c; } return { r: 255, g: 255, b: 255 }; };
  const mix = (a, b, t) => ({ r: a.r * t + b.r * (1 - t), g: a.g * t + b.g * (1 - t), b: a.b * t + b.b * (1 - t) });
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const op = parseFloat(getComputedStyle(el).opacity), card = fundoDe(el.parentElement), proprio = rgb(getComputedStyle(el).backgroundColor);
  const fundo = proprio.a > 0.05 ? mix(proprio, card, proprio.a) : card, txt = rgb(getComputedStyle(el).color);
  const tf = mix(txt, card, op), ff = mix(fundo, card, op), L1 = lum(tf), L2 = lum(ff);
  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
};
const medirFontes = p => p.evaluate(() => {
  const R = { tam: new Set(), peso: new Set(), peq: [] };
  for (const el of document.querySelectorAll('body *')) {
    if (!el.getClientRects().length) continue; const cs = getComputedStyle(el); if (cs.visibility === 'hidden') continue;
    if (el.closest('.rl,.rp,#mp,.mpp')) continue;
    const t = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => n.textContent.trim()).join(' '); if (!t) continue;
    const fs = parseFloat(cs.fontSize), fw = +cs.fontWeight, nav = !!el.closest('nav.tabs');
    R.tam.add(fs); R.peso.add(fw); if (fs < 14 && !(nav && fs >= 13)) R.peq.push(fs + 'px ' + t.slice(0, 30));
  }
  return { tam: [...R.tam].sort((a, b) => a - b), peso: [...R.peso].sort(), peq: R.peq };
});
const checaFontes = async (p, onde) => {
  const f = await medirFontes(p);
  assert.deepEqual(f.peq, [], onde + ': nada abaixo de 14 px');
  assert.ok(f.tam.every(t => [13, 14, 16, 18].includes(t) || t >= 22), onde + ': tamanhos fora da escala ' + f.tam);
  assert.ok(f.peso.every(w => [400, 600, 700].includes(w)), onde + ': pesos fora de 400/600/700 ' + f.peso);
  return f;
};
const largura = p => p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
const toques = (p, sel) => p.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]')).map(e => { const r = e.getBoundingClientRect(); return [(e.id || e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 16), Math.round(r.height)]; }).filter(x => x[1] < 44), sel);
const ALVOS = '#app button,#app select,#app input:not([type=checkbox]):not([type=radio]):not([type=file]),#app summary,.bar .btn';

(async () => {
  const sM = await serve(MAN), sO = await serve(OPE); let browser;
  try {
    browser = await chromium.launch(require('./chromium.cjs')());
    const novo = async (srv, hora, init) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), erros = [];
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort());
      await ctx.clock.install({ time: new Date(hora) }); if (init) await ctx.addInitScript(init.f, init.a);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      return { ctx, p, erros, url: 'http://127.0.0.1:' + srv.address().port + '/' };
    };
    const vis = async (p, s) => (await p.locator(s).count()) > 0 && await p.locator(s).first().isVisible();

    // ===================== Manutenção =====================
    const M = await novo(sM, '2026-12-21T10:00:00-03:00', { f: c => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); localStorage.setItem('mm.cfg', JSON.stringify(c)); localStorage.setItem('mm.passos', 'false'); } }, a: CFG });
    const p = M.p; await p.goto(M.url + '#inicio'); await p.click('#novo'); await p.waitForSelector('#tec');

    // U1
    assert.ok(await vis(p, '#steps'), 'a preferência antiga "Ver tudo" gravada no celular não vale mais: abre passo a passo');
    assert.equal(await p.evaluate(() => document.querySelector('main').lastElementChild.id), 'passosTog', '"Ver tudo numa tela" no fim da página');
    assert.ok(await p.evaluate(() => { const s = document.querySelector('#steps').getBoundingClientRect(), t = document.querySelector('#passosTog').getBoundingClientRect(); return t.top > s.bottom + 200; }), 'o link saiu do topo');
    await p.click('#passosTog'); await p.waitForSelector('#sint'); assert.ok(!(await vis(p, '#steps')), 'Ver tudo numa tela');
    const id1 = await p.evaluate(() => location.hash.split('/')[1]);
    await p.evaluate(() => { location.hash = 'inicio'; }); await p.waitForSelector('#novo'); await p.evaluate(id => { location.hash = 'at/' + id; }, id1); await p.waitForSelector('#tec');
    assert.ok(await vis(p, '#steps') && !(await vis(p, '#sint')), 'ao sair e voltar, abre passo a passo de novo');
    await p.click('#passosTog'); await p.waitForSelector('#sint'); await p.goto(M.url + '#inicio'); await p.click('#novo'); await p.waitForSelector('#tec');
    assert.ok(await vis(p, '#steps'), 'outro atendimento abre passo a passo');
    assert.equal(await p.evaluate(() => localStorage.getItem('mm.passos')), 'false', 'a escolha não é gravada (o valor antigo fica como estava, sem efeito)');
    ok('U1 Manutenção: sempre abre passo a passo; "Ver tudo numa tela" no fim, só para a tela aberta');

    // U6 · passo 1
    const ordem = await p.evaluate(() => { const y = s => { const e = document.querySelector(s); return e && e.getClientRects().length ? e.getBoundingClientRect().top : null; }; return { porte: y('#porte'), tec: y('#tec'), eq: y('#eq'), osm: y('#osmSel'), os: y('#osId'), steps: y('#steps') }; });
    assert.ok(ordem.porte > ordem.steps && ordem.porte < ordem.tec, 'Porte do atendimento é o primeiro bloco do passo 1 ' + JSON.stringify(ordem));
    assert.ok(ordem.eq < ordem.osm, 'Equipamento antes de "É uma OSM?" ' + JSON.stringify(ordem));
    assert.ok(!(await vis(p, '#osmAj')), 'explicação da OSM recolhida'); await p.click('details.oq summary'); assert.ok(await vis(p, '#osmAj'), '"O que é OSM?" abre');
    assert.match(await p.textContent('#falta'), /equipamento, técnico, modo de falha/, 'o que falta não mudou');
    ok('U6 passo 1: Porte primeiro, Equipamento antes da OSM, explicação recolhida; obrigatórios iguais');

    // U2 + U4 no passo 1
    const semDecor = async onde => { const t = await p.evaluate(TEXTO); const m = t.match(DECOR); assert.ok(!m, onde + ': emoji decorativo ' + (m && m[0])); };
    await semDecor('passo 1'); await checaFontes(p, 'passo 1');
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('label.f,.fl')].filter(e => e.getClientRects().length).map(e => getComputedStyle(e).fontSize + ' ' + getComputedStyle(e).fontWeight).filter(x => x !== '16px 600')), [], 'rótulos de campo 16 px peso 600');

    // U3 · porte e OSM já têm escolha: o outro fica apagado, o escolhido com borda forte
    const grupo = sel => p.evaluate(s => [...document.querySelectorAll(s + ' > button')].map(b => ({ on: b.classList.contains('on'), op: getComputedStyle(b).getPropertyValue('--apagado').trim() === '1' ? 0.5 : +getComputedStyle(b).opacity, ol: parseFloat(getComputedStyle(b).outlineWidth) || 0, ck: getComputedStyle(b, '::before').content })), sel);
    let g = await grupo('#osmSel'); assert.ok(g.some(x => x.on) && g.every(x => x.on ? x.op === 1 && x.ol >= 2 && /✓/.test(x.ck) : x.op <= 0.6), 'OSM: escolhido com ✓ e borda; o outro apagado ' + JSON.stringify(g));

    // passo 2
    await p.selectOption('#tec', '101'); await p.selectOption('#eq', 'EQ01'); await p.click('#mfChips [data-mfrec="MF01"]');
    g = await grupo('#mfChips'); assert.ok(g.filter(x => !x.on).every(x => x.op <= 0.6) && g.find(x => x.on).op === 1, 'modo de falha em destaque');
    await p.click('#bProx'); await p.waitForSelector('#tipo');
    g = await grupo('#tipo'); assert.ok(g.every(x => !x.on && x.op === 1), 'sem escolha, todos normais ' + JSON.stringify(g));
    await semDecor('passo 2 sem escolha');
    await p.click('[data-tipo="corretiva"]'); g = await grupo('#tipo');
    assert.ok(g.every(x => x.on ? x.op === 1 && x.ol >= 2 : x.op <= 0.6), 'tipo: os outros apagados ' + JSON.stringify(g));
    assert.equal((await p.textContent('[data-tipo="corretiva"] i')).trim(), '✓', 'escolhido com ✓');
    const cts = await p.evaluate(c => [...document.querySelectorAll('[data-esc] > button:not(.on)')].filter(b => b.getClientRects().length && getComputedStyle(b).getPropertyValue('--apagado').trim() === '1').map(b => [b.textContent.trim().slice(0, 14), Math.round(eval(c)(b) * 10) / 10]), contraste.toString());
    assert.ok(cts.length >= 3 && cts.every(x => x[1] >= 4.5), 'apagados ainda legíveis (contraste ≥ 4,5:1) ' + JSON.stringify(cts));
    await p.click('[data-tipo="emergencia"]'); assert.equal(await p.evaluate(() => AT[AT.length - 1].tipo), 'emergencia', 'tocar num apagado troca a escolha');
    assert.equal(await p.evaluate(() => document.querySelector('#steps').hasAttribute('data-esc')), false, 'passos não são grupo de escolha');
    assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('#steps [data-passoir="1"]')).opacity), '1', 'passos não apagam');
    await p.click('[data-cond="linha"]'); await p.click('[data-dur="30"]');
    g = await grupo('#cond'); assert.ok(g.filter(x => !x.on).every(x => x.op <= 0.6), 'durante o serviço em destaque');
    g = await grupo('#dch'); assert.ok(g.filter(x => !x.on).every(x => x.op <= 0.6) && g.some(x => x.on && /✓/.test(x.ck)), 'tempos em destaque');
    await semDecor('passo 2'); await checaFontes(p, 'passo 2');
    ok('U3 seleção em destaque (OSM, modo de falha, tipo, durante o serviço, tempos): apagados legíveis, ✓ e borda no escolhido; tocar troca; passos não apagam');

    // passo 3 · U7
    await p.click('#bProx'); await p.waitForSelector('#sit3');
    assert.equal((await p.textContent('#bEnviar')).trim(), 'Salvar e enviar'); assert.equal((await p.textContent('#bSalvar')).trim(), 'Só salvar');
    const bt = await p.evaluate(() => { const c = s => getComputedStyle(document.querySelector(s)); return { env: c('#bEnviar').backgroundColor, sv: c('#bSalvar').backgroundColor, wEnv: document.querySelector('#bEnviar').getBoundingClientRect().width, wSv: document.querySelector('#bSalvar').getBoundingClientRect().width }; });
    assert.ok(/rgba\(0, 0, 0, 0\)|transparent/.test(bt.sv) && !/rgba\(0, 0, 0, 0\)/.test(bt.env) && bt.wEnv > bt.wSv, '"Salvar e enviar" principal (cheio e maior); "Só salvar" secundário ' + JSON.stringify(bt));
    g = await grupo('#sit3'); assert.ok(g.filter(x => !x.on).every(x => x.op <= 0.6) && /^✓/.test((await p.textContent('#sit3 .on')).trim()), 'situação ao salvar em destaque, com ✓');
    await p.click('[data-s3="pend"]'); await p.waitForSelector('#motivo'); await p.click('[data-mot]');
    g = await grupo('#motivo'); assert.ok(g.filter(x => !x.on).every(x => x.op <= 0.6), 'motivo da pendência em destaque');
    await semDecor('passo 3'); await checaFontes(p, 'passo 3');
    ok('U7 passo 3: "Salvar e enviar" principal, "Só salvar" secundário; situação e motivo em destaque');

    // U4 · 360 e 320 px, toques
    for (const w of [360, 320]) {
      await p.setViewportSize({ width: w, height: 640 });
      for (const k of ['1', '2', '3']) { await p.click(`[data-passoir="${k}"]`); await p.waitForTimeout(120); const l = await largura(p); assert.ok(l.sw <= l.iw, `sem rolagem lateral a ${w} px no passo ${k}`); assert.deepEqual(await toques(p, ALVOS), [], `toques ≥ 44 px a ${w} px no passo ${k}`); }
    }
    await p.setViewportSize({ width: 360, height: 640 });
    const passos = await p.evaluate(() => [...document.querySelectorAll('#steps [data-passoir]')].map(b => { const t = [...b.childNodes].find(x => x.nodeType === 3 && x.textContent.trim()), r = document.createRange(); r.selectNodeContents(t); const lin = new Set([...r.getClientRects()].filter(x => x.width > 2).map(x => Math.round(x.top))); return [t.textContent.trim(), lin.size, b.querySelector('.sb em') && b.querySelector('.sb em').textContent]; }));
    assert.ok(passos.every((x, i) => x[1] === 1 && x[2] === String(i + 1)), 'nomes dos passos numa linha só a 360 px, com o número na barra ' + JSON.stringify(passos));
    await p.setViewportSize({ width: 412, height: 915 });
    ok('U4 Manutenção: escala 14/16/18/22+, pesos 400/600/700, rótulos 16/600; sem rolagem lateral a 360 e 320 px; toques ≥ 44 px; passos numa linha a 360 px');

    // U8 · OS sem prefixo duplicado (vínculo e pendências)
    await p.evaluate(() => { const a = AT[AT.length - 1]; a.osId = 'OS-123'; a.sit = 'pendente'; a.motivoPend = a.motivoPend || 'peca'; salvar(); });
    await p.click('[data-passoir="1"]'); await p.evaluate(() => render()); await p.waitForSelector('#vinculo');
    assert.match(await p.textContent('#vinculo'), /Vinculado à OS-123/); assert.doesNotMatch(await p.textContent('#vinculo'), /OS OS/);
    await p.goto(M.url + '#inicio'); await p.waitForSelector('#novo'); assert.match(await p.textContent('#pendsTg'), /^! \d+ pendências? para retomar/, 'pendências com o "!" no lugar do ⏳');
    await p.click('#pendsTg'); await p.waitForSelector('#pends'); const ini = await p.evaluate(() => document.body.innerText);
    assert.doesNotMatch(ini, /OS OS-/, 'sem "OS OS-" no início/pendências'); assert.match(ini, /OS-123/);
    await semDecor('início'); await checaFontes(p, 'início');
    ok('U8 "OS-123" sem prefixo duplicado no vínculo e nas pendências');

    // U5 · Rotina
    await p.evaluate(() => { localStorage.setItem('mm.tec', JSON.stringify('Ana (TESTE)')); const r = rotGarantir(hojeIso()); rotMut(r, x => x.linhas.push({ id: 'velha', eq: 'EQ02', eqn: '', tipo: 'corretiva', min: 30, ini: '07:00' })); });
    await p.click('#novoFora'); await p.waitForSelector('#rcats');
    for (const s of ['#rModo', '#rModoMaq', '#rModoFora', '#rtipos', '#reSel']) assert.equal(await p.locator(s).count(), 0, s + ' saiu');
    assert.match(await p.textContent('#rNaMaq'), /^Foi na máquina\? Abrir atendimento na máquina/);
    assert.match(await p.textContent('.rlin'), /Máquina B \(TESTE\)[\s\S]*Corretiva/, 'linha "na máquina" antiga continua na lista');
    await p.click('[data-rmp="velha"]'); assert.equal(await p.evaluate(() => rotAchar(hojeIso()).linhas.find(l => l.id === 'velha').min), 45, 'continua editável');
    const pk = await p.evaluate(() => MM.pacoteRotina(rotAchar(hojeIso()), CFG).l.find(l => l.id === 'velha'));
    assert.deepEqual(pk, { id: 'velha', eq: 'EQ02', eqn: 'Máquina B (TESTE)', tipo: 'corretiva', min: 45, atId: '' }, 'vai à plataforma no mesmo formato');
    g = await grupo('#rcats'); assert.ok(g.every(x => !x.on && x.op === 1), 'categorias sem escolha: todas normais');
    await p.click('[data-rcat="limpeza"]'); g = await grupo('#rcats'); assert.ok(g.filter(x => !x.on).every(x => x.op <= 0.6), 'categoria em destaque'); assert.match((await p.textContent('[data-rcat="limpeza"]')).trim(), /^✓ Limpeza/);
    await semDecor('rotina'); await checaFontes(p, 'rotina');
    for (const w of [360, 320]) { await p.setViewportSize({ width: w, height: 640 }); const l = await largura(p); assert.ok(l.sw <= l.iw, 'rotina sem rolagem lateral a ' + w); assert.deepEqual(await toques(p, ALVOS), [], 'rotina: toques ≥ 44 px a ' + w); }
    await p.setViewportSize({ width: 412, height: 915 });
    await p.click('[data-rx="velha"]'); assert.equal(await p.evaluate(() => rotAchar(hojeIso()).linhas.some(l => l.id === 'velha')), false, 'continua apagável');
    const nAt = await p.evaluate(() => AT.length); await p.click('#rNaMaq'); await p.waitForFunction(() => location.hash.startsWith('#at/')); await p.waitForSelector('#steps');
    assert.equal(await p.evaluate(() => AT.length), nAt + 1, '"Foi na máquina?" abre um atendimento novo (passo a passo)');
    ok('U5 Rotina só fora da máquina; atalho abre atendimento novo; linha antiga "na máquina" aparece, edita, apaga e vai igual à plataforma');
    assert.deepEqual(M.erros, [], 'Manutenção sem erro de JavaScript'); await M.ctx.close();

    // ===================== Operação =====================
    const O = await novo(sO, '2026-12-21T17:20:00-03:00', { f: () => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); localStorage.setItem('mt.etapas', 'false'); } } });
    const q = O.p; await q.goto(O.url + '#inicio'); await q.click('#lancar'); await q.waitForSelector('[data-real]');
    const visO = s => vis(q, s);
    assert.ok(await visO('#otabs'), 'a preferência antiga "Ver tudo" gravada no celular não vale mais: abre por etapas');
    assert.equal(await q.getAttribute('main', 'data-etapa'), 'horas');
    assert.ok(await q.evaluate(() => { const t = document.querySelector('#etTog'), o = document.querySelector('#otabs'); return !!t && t.getBoundingClientRect().top > o.getBoundingClientRect().bottom + 300; }), '"Ver tudo numa tela" no fim da página');
    await q.click('#etTog'); await q.waitForSelector('#barTot'); await q.evaluate(() => { location.hash = 'inicio'; }); await q.waitForSelector('#lancar'); await q.click('#lancar'); await q.waitForSelector('#otabs');
    assert.ok(await visO('#otabs') && !(await visO('#barTot')), 'ao sair e voltar, abre por etapas de novo');
    ok('U1 Operação: sempre abre por etapas; "Ver tudo numa tela" no fim, só para a tela aberta');

    // U7 · dica do Próx.
    const dica = (await q.textContent('.hdica')).replace(/\s+/g, ' ');
    assert.match(dica, /Próx\. no teclado vai para a próxima hora/); assert.doesNotMatch(dica, /Enter/);
    // U4 · grade hora a hora
    const hh = await q.evaluate(() => [...document.querySelectorAll('.hh span,.hh b,.acc,.acc b')].filter(e => e.getClientRects().length).map(e => parseFloat(getComputedStyle(e).fontSize)));
    assert.ok(hh.length && hh.every(x => x >= 14), 'cabeçalho e acumulado da grade com 14 px ou mais ' + hh);
    const semDecorO = async onde => { const t = await q.evaluate(TEXTO); const m = t.match(DECOR); assert.ok(!m, onde + ': emoji decorativo ' + (m && m[0])); };
    await semDecorO('horas'); await checaFontes(q, 'Operação horas');
    // U3 · turno, scrap, parada
    await q.click('#otabs [data-et="turno"]'); let go = await q.evaluate(() => [...document.querySelectorAll('[aria-label="Turno"][data-esc] > button')].map(b => [b.classList.contains('on'), getComputedStyle(b).getPropertyValue('--apagado').trim() === '1' ? 0.5 : 1]));
    assert.ok(go.some(x => x[0]) && go.every(x => x[0] ? x[1] === 1 : x[1] <= 0.6), 'turno em destaque ' + JSON.stringify(go));
    await q.click('#otabs [data-et="scrap"]'); go = await q.evaluate(() => [...document.querySelectorAll('#cScrap .seg[data-esc] > button')].map(b => [b.classList.contains('on'), getComputedStyle(b).getPropertyValue('--apagado').trim() === '1' ? 0.5 : 1]));
    assert.ok(go.every(x => x[0] ? x[1] === 1 : x[1] <= 0.6), 'scrap total/por máquina em destaque');
    await q.click('#otabs [data-et="horas"]'); await q.click('[data-addp="0"]'); await q.waitForSelector('#pmin'); await q.click('[data-mn="10"]');
    go = await q.evaluate(() => [...document.querySelectorAll('[data-mn]')].map(b => [b.classList.contains('on'), getComputedStyle(b).getPropertyValue('--apagado').trim() === '1' ? 0.5 : 1]));
    assert.ok(go.filter(x => !x[0]).every(x => x[1] <= 0.6), 'minutos da parada em destaque');
    const mot = q.locator('[data-mot], [data-pcat]').first(); await mot.click();
    if (await q.locator('[data-mot]').count()) { await q.locator('[data-mot]').first().click(); go = await q.evaluate(() => [...document.querySelectorAll('[data-mot]')].map(b => [b.classList.contains('on'), getComputedStyle(b).getPropertyValue('--apagado').trim() === '1' ? 0.5 : 1])); assert.ok(go.filter(x => !x[0]).every(x => x[1] <= 0.6), 'motivo da parada em destaque'); }
    await semDecorO('parada'); await q.goto(O.url + '#inicio'); await q.reload(); await q.click('#lancar'); await q.waitForSelector('#otabs');
    assert.equal(await q.evaluate(() => document.querySelector('#otabs').hasAttribute('data-esc')), false, 'etapas não são grupo de escolha');
    ok('U3 Operação: turno, scrap e parada (minutos e motivo) em destaque; etapas não apagam; U7 dica do Próx. sem Enter');
    // U8 · barra do topo a 320 px; U4 a 360/320
    for (const w of [360, 320]) {
      await q.setViewportSize({ width: w, height: 640 }); await q.waitForTimeout(100);
      const l = await largura(q); assert.ok(l.sw <= l.iw, 'Operação sem rolagem lateral a ' + w);
      const top = await q.evaluate(() => { const h = document.querySelector('.top h1'), s = h.querySelector('.sub'); const corte = e => e.scrollWidth > e.clientWidth + 1; return { h1: corte(h), sub: s ? corte(s) : false, txt: h.textContent }; });
      assert.ok(!top.h1 && !top.sub, 'título da barra do Operação sem corte a ' + w + ' px ' + JSON.stringify(top));
      assert.deepEqual(await toques(q, ALVOS), [], 'Operação: toques ≥ 44 px a ' + w);
    }
    await q.setViewportSize({ width: 412, height: 915 }); await q.click('#etTog'); await q.waitForSelector('#barTot'); await semDecorO('ver tudo'); await checaFontes(q, 'Operação ver tudo');
    await q.goto(O.url + '#inicio'); await q.waitForSelector('#lancar'); await semDecorO('início'); await checaFontes(q, 'Operação início');
    ok('U4/U8 Operação: escala de fontes, sem corte no título a 320 px, sem rolagem lateral e toques ≥ 44 px a 360/320');
    assert.deepEqual(O.erros, [], 'Operação sem erro de JavaScript'); await O.ctx.close();

    // U8 · Indicadores: o título fala a mesma língua do menu
    assert.match(GES, /<h1>INDICADORES\$\{linha/); assert.doesNotMatch(GES, /<h1>GESTÃO/);
    ok('U8 módulo Indicadores com o título INDICADORES (gestao-tela confere na tela)');
  } finally { if (browser) await browser.close(); sM.close(); sO.close(); }
})().catch(e => { console.error(e); process.exit(1); });
