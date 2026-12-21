// Linha 2.40.0 · Legibilidade e tema (etapa 4 da proposta aprovada em 18/12/2026). Celular simulado (Pixel 7), Operação e Manutenção, dados fictícios. Prova:
//  1. nenhum texto à vista abaixo de 12 px e os textos comuns (subtítulo, abas, avisos, selos) com 13 px ou mais, nos dois temas;
//  2. contraste de 4,5:1 ou mais (3:1 para texto grande) em todo texto das telas principais, nos temas claro e escuro;
//  3. tema Automático, Claro ou Escuro: sem escolha segue o aparelho (e acompanha a troca ao vivo), ◐ gira entre os três e a escolha fica lembrada;
//     o antigo "escuro" (valor vazio) continua escuro; Ajustes e Configuração mostram a escolha;
//  4. "É uma OSM?" ganha uma explicação curta; sem mapa o campo some do atendimento e o motivo fica em Ajustes (sem aviso de erro em cada atendimento);
//  5. a caixa de seleção da lista tem 28 px e área de toque de 48 px ou mais; nada passa da largura em 360×640; nenhum erro de JavaScript.
const { chromium, devices } = require('playwright'), http = require('http'), assert = require('assert/strict');
const H = require('../../scripts/html.cjs').current(), OP = H.text('celular/meu-turno'), MAN = H.text('celular/manutencao');
const CFG = { rev: 1, linha: 'Linha (TESTE)', maqs: [{ c: 'EQ01', n: 'Máquina A (TESTE)' }, { c: 'EQ02', n: 'Máquina B (TESTE)' }], modos: [{ c: 'MF01', n: 'Rolamento' }, { c: 'MF02', n: 'Sensor' }], pessoas: [{ id: '101', n: 'Ana (TESTE)' }] };
const AT = [{ id: 'a1', tec: 'Ana (TESTE)', tecId: '101', eq: 'EQ01', mf: 'MF01', mfTxt: '', parou: false, ini: '2026-11-20T06:10', fim: '2026-11-20T06:40', sint: 'Teste', causa: '', acao: 'Teste', pecas: '', sit: 'concluida', obs: '', fotos: [], osId: '', criadoEm: '2026-11-20T06:10:00Z', tipo: 'corretiva' }];
const ok = m => console.log('ok ' + m);
const medir = () => {
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]) };
  const pc = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1] };
  const mix = (f, b) => [f[0] * f[3] + b[0] * (1 - f[3]), f[1] * f[3] + b[1] * (1 - f[3]), f[2] * f[3] + b[2] * (1 - f[3]), 1];
  const fundo = el => { const pilha = []; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none' && !/^linear-gradient\(rgba/.test(cs.backgroundImage)) return null; const c = pc(cs.backgroundColor); if (c && c[3] > 0) { pilha.push(c); if (c[3] === 1) break } } let b = [255, 255, 255, 1]; const root = pc(getComputedStyle(document.body).backgroundColor); if (root && root[3] === 1) b = root; for (let i = pilha.length - 1; i >= 0; i--) b = mix(pilha[i], b); return b };
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
    const t = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').trim(); if (!t) continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const fg = pc(cs.color), bg = fundo(el), fs = parseFloat(cs.fontSize); let ratio = null;
    let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    if (fg && bg) { let f = fg[3] < 1 ? mix(fg, bg) : fg, b2 = bg; if (op < 1) { const atras = (el.parentElement && fundo(el.parentElement)) || [255, 255, 255, 1], m = (c, o) => [c[0] * o + atras[0] * (1 - o), c[1] * o + atras[1] * (1 - o), c[2] * o + atras[2] * (1 - o), 1]; f = m(f, op); b2 = m(bg, op) } const l1 = lum(f), l2 = lum(b2); ratio = (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05) }
    out.push({ id: el.id ? '#' + el.id : (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : el.tagName.toLowerCase()), tag: el.tagName.toLowerCase(), t: t.slice(0, 40), fs, ratio, bold: +cs.fontWeight >= 700 });
  }
  return out;
};
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/man') ? MAN : OP); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const novoCtx = async (esquema, tema, vp) => {
      const c = await browser.newContext({ ...(vp ? { viewport: vp, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : devices['Pixel 7']), colorScheme: esquema, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await c.clock.install({ time: new Date('2026-11-20T10:20:00-03:00') });
      await c.addInitScript(([x, t]) => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); localStorage.setItem('mm.cfg', JSON.stringify(x[0])); localStorage.setItem('mm.atend', JSON.stringify(x[1])); if (t !== null) { localStorage.setItem('mm.tema', JSON.stringify(t)); localStorage.setItem('mt.tema', JSON.stringify(t)) } } }, [[CFG, AT], tema]);
      return c;
    };
    const pagina = async c => { const p = await c.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); return p; };
    const attr = (p, a) => p.evaluate(a => document.documentElement.dataset[a], a);

    // 1 e 2) fonte e contraste nos dois temas
    const falhas = [], pequenas = [];
    for (const tema of ['claro', 'escuro']) {
      const c = await novoCtx('light', tema); const p = await pagina(c);
      const ver = async nome => { await p.waitForTimeout(200); for (const x of await p.evaluate(medir)) {
        const grande = x.fs >= 24 || (x.fs >= 18.66 && x.bold);
        if (x.ratio != null && x.ratio < (grande ? 3 : 4.5)) falhas.push(`${tema} · ${nome}: ${x.id} "${x.t}" ${x.ratio.toFixed(2)}`);
        if (x.fs < 12) pequenas.push(`${tema} · ${nome}: ${x.id} "${x.t}" ${x.fs}px`);
        if (x.fs >= 12 && x.fs < 13 && !/^(\.mch|\.ag|span)$/.test(x.id)) pequenas.push(`${tema} · ${nome}: ${x.id} "${x.t}" ${x.fs}px (texto comum abaixo de 13 px; só rótulos de gráfico podem ter 12 px)`);
      } };
      await p.goto(base + '/op#inicio'); await p.waitForSelector('#lancar'); await ver('Operação início');
      await p.goto(base + '/op#config'); await p.waitForSelector('#bkEnv'); await ver('Operação configuração');
      await p.click('nav.tabs a[href="#inicio"]'); await p.waitForSelector('#lancar'); await p.click('#lancar'); await p.waitForSelector('#otabs'); await ver('Operação horas');
      for (const et of ['turno', 'par', 'scrap', 'mais']) { await p.click('#otabs [data-et="' + et + '"]'); await ver('Operação ' + et) }
      await p.goto(base + '/man#inicio'); await p.waitForSelector('#novo'); await ver('Manutenção início');
      await p.goto(base + '/man#ajustes'); await p.waitForSelector('#bkEnv'); await ver('Manutenção ajustes');
      await p.goto(base + '/man#hist'); await p.waitForTimeout(300); await ver('Manutenção histórico');
      await p.goto(base + '/man#inicio'); await p.waitForSelector('#novo'); await p.click('#novo'); await p.waitForSelector('#steps'); await ver('Manutenção passo 1');
      await p.selectOption('#tec', '101'); await p.selectOption('#eq', 'EQ01'); await p.click('#mfChips [data-mfrec="MF01"]'); await p.click('#bProx'); await p.waitForSelector('#tipo'); await ver('Manutenção passo 2');
      await p.click('[data-tipo="emergencia"]'); await p.click('[data-cond="linha"]'); await p.click('[data-dur="30"]'); await p.click('#bProx'); await p.waitForSelector('#sint'); await ver('Manutenção passo 3');
      await c.close();
    }
    assert.deepEqual([...new Set(falhas)], [], 'contraste abaixo do mínimo');
    assert.deepEqual([...new Set(pequenas)], [], 'texto pequeno demais');
    ok('1-2) nenhum texto abaixo de 12 px, textos comuns com 13 px ou mais e contraste de 4,5:1 (3:1 no grande) nas telas principais dos dois temas');

    // 3) tema automático / claro / escuro
    for (const [nome, rota, aj] of [['Operação', '/op', '#config'], ['Manutenção', '/man', '#ajustes']]) {
      let c = await novoCtx('dark', null); let p = await pagina(c);
      await p.goto(base + rota + '#inicio'); await p.waitForSelector('#tema');
      assert.equal(await attr(p, 'temaModo'), 'auto', nome + ': sem escolha o tema é Automático'); assert.equal(await attr(p, 'tema'), '', nome + ': aparelho escuro → escuro');
      await p.emulateMedia({ colorScheme: 'light' }); await p.waitForFunction(() => document.documentElement.dataset.tema === 'claro'); ok(nome + ': Automático acompanha a troca do aparelho ao vivo');
      assert.match(await p.getAttribute('#tema', 'aria-label'), /Automático/);
      await p.click('#tema'); assert.equal(await attr(p, 'temaModo'), 'claro'); assert.equal(await attr(p, 'tema'), 'claro'); assert.match(await p.locator('.toast').first().innerText(), /Tema: Claro/);
      await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(150); assert.equal(await attr(p, 'tema'), 'claro', nome + ': Claro fixo ignora o aparelho');
      await p.click('#tema'); assert.equal(await attr(p, 'temaModo'), 'escuro'); assert.equal(await attr(p, 'tema'), '');
      await p.emulateMedia({ colorScheme: 'light' }); await p.waitForTimeout(150); assert.equal(await attr(p, 'tema'), '', nome + ': Escuro fixo ignora o aparelho');
      await p.reload(); await p.waitForSelector('#tema'); assert.equal(await attr(p, 'temaModo'), 'escuro', nome + ': a escolha fica lembrada ao reabrir');
      await p.goto(base + rota + aj); await p.waitForSelector('#temaSeg'); assert.equal(await p.locator('#temaSeg .on').getAttribute('data-tm'), 'escuro', nome + ': ' + aj + ' mostra a escolha');
      await p.click('#temaSeg [data-tm="claro"]'); assert.equal(await attr(p, 'tema'), 'claro'); assert.equal(await p.locator('#temaSeg .on').getAttribute('data-tm'), 'claro');
      await p.click('#temaSeg [data-tm="auto"]'); assert.equal(await attr(p, 'temaModo'), 'auto');
      await p.click('#tema'); assert.equal(await attr(p, 'temaModo'), 'claro'); await p.click('#tema'); assert.equal(await attr(p, 'temaModo'), 'escuro'); await p.click('#tema'); assert.equal(await attr(p, 'temaModo'), 'auto', nome + ': ◐ gira Automático → Claro → Escuro → Automático');
      await c.close();
      // valores antigos
      for (const [ant, esperado] of [['', 'escuro'], ['claro', 'claro']]) { c = await novoCtx('light', ant); p = await pagina(c); await p.goto(base + rota + '#inicio'); await p.waitForSelector('#tema'); assert.equal(await attr(p, 'temaModo'), esperado, nome + ': valor antigo "' + ant + '" vira ' + esperado); await c.close(); }
      ok(nome + ': tema Automático/Claro/Escuro, ao vivo, lembrado, ◐ gira e Ajustes/Configuração mostram a escolha; valores antigos preservados');
    }

    // 4) OSM explicada; sem mapa o campo some e o motivo fica em Ajustes
    {
      const c = await novoCtx('light', 'claro'); const p = await pagina(c);
      await p.goto(base + '/man#inicio'); await p.waitForSelector('#novo'); await p.click('#novo'); await p.waitForSelector('#steps');
      // 2.42.0 (pedido do responsável): a explicação fica recolhida num "O que é OSM?" que abre com um toque
      assert.ok(!(await p.locator('#osmAj').isVisible()), 'explicação recolhida'); await p.click('details.oq summary');
      assert.ok(await p.locator('#osmAj').isVisible(), '"O que é OSM?" abre a explicação'); assert.match(await p.locator('#osmAj').innerText(), /ordem de serviço de manutenção/);
      assert.equal(await p.locator('#mpBt').isVisible(), false, 'sem mapa o campo some do atendimento'); assert.doesNotMatch(await p.locator('body').innerText(), /Mapa indispon/);
      await p.goto(base + '/man#ajustes'); await p.waitForSelector('#mapaSt'); assert.match(await p.locator('#mapaSt').innerText(), /pontos do mapa ainda não chegaram/);
      await c.close(); ok('"É uma OSM?" explicada; sem mapa o campo some e o motivo fica em Ajustes › Mapa');
    }

    // 5) 360×640: caixa de seleção e largura
    for (const [nome, rota] of [['Operação', '/op'], ['Manutenção', '/man']]) {
      const c = await novoCtx('light', 'claro', { width: 360, height: 640 }); const p = await pagina(c);
      await p.goto(base + rota + '#inicio'); await p.waitForSelector('nav.tabs a');
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, nome + ': sem rolagem lateral');
      for (const r of rota === '/man' ? ['#ajustes', '#hist'] : ['#config', '#historico']) { await p.goto(base + rota + r); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, nome + ' ' + r + ': sem rolagem lateral'); }
      if (rota === '/man') {
        await p.goto(base + rota + '#inicio'); await p.waitForSelector('.chk input');
        const b = await p.evaluate(() => { const i = document.querySelector('.chk input').getBoundingClientRect(), l = document.querySelector('.chk').getBoundingClientRect(); return { i: Math.round(i.width), w: Math.round(l.width), h: Math.round(l.height) }; });
        assert.ok(b.i >= 28 && b.w >= 48 && b.h >= 48, 'caixa de seleção ' + JSON.stringify(b));
      }
      await c.close();
    }
    ok('5) caixa de seleção com 28 px e toque de 48 px; sem rolagem lateral em 360×640');
    assert.deepEqual(externos, [], 'nenhum pedido externo'); assert.deepEqual(erros, [], 'nenhum erro de JavaScript');
    console.log('cel-legibilidade: ok');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
