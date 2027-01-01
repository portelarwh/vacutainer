// Ajustes de usabilidade (17/11/2026; plataforma 1.5.0, Produção 2.4.82, Administração 1.9.44 · atualizado em 1.6.0). Demonstração, dados fictícios.
// Confere: Recolher tudo / Expandir tudo e a seta de cada seção (01, 02…) em seis telas; seta do Cabeçalho do dia da Produção;
// aba Equipamentos da Produção abre a página Equipamentos (Voltar volta); "?" abre o guia da aba do módulo; faixa "Onde lançar"
// com atalho para o turno; "Lançar meu turno" em destaque laranja (padrão); previsão do catálogo no "Agora na linha";
// filtros das Ordens numa faixa; dados da base nas Configurações da Produção em texto normal.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const b = await chromium.launch(require('./chromium.cjs')()); const erros = [];
  const U = 'http://127.0.0.1:' + srv.address().port + '/?demo=1';
  const abre = async (hash, w = 1440) => { const p = await b.newPage({ viewport: { width: w, height: 1000 } }); await p.clock.setFixedTime(new Date('2026-11-27T10:00:00-03:00'));   /* dia útil fixo: no domingo o cenário não tem turno (29/11/2026) */ p.on('pageerror', e => erros.push(hash + ': ' + e.message)); p.on('dialog', d => d.dismiss());
    await p.goto(U + hash); const fr = async () => { await p.waitForFunction(() => [...document.querySelectorAll('iframe')].some(f => f.offsetParent && f.contentWindow.vacPagina?.pronto?.()), null, { timeout: 30000 });
      for (const f of p.frames()) if (f.parentFrame() && await f.evaluate(() => !!(window.frameElement && window.frameElement.offsetParent)).catch(() => false)) return f; };
    const f = await fr(); await p.waitForTimeout(700); return { p, f }; };
  try {
    // 1. Recolher tudo / seção a seção
    for (const [hash, todos] of [['#/gel', '[data-colall="0"]'], ['#/paradas', '[data-vk-todos="0"]'], ['#/inicio?tab=situacao', '[data-vk-todos="0"]'], ['#/linha', '[data-vk-todos="0"]'], ['#/perdas', '[data-vk-todos="0"]'], ['#/oee?tab=overview', '[data-vk-todos="0"]']]) {
      const { p, f } = await abre(hash);
      await f.locator(todos).waitFor({ state: 'visible', timeout: 30000 });
      await f.waitForFunction(() => document.querySelectorAll('.vk-sec-tg').length >= 3);
      const r = await f.evaluate(async sel => { const S = '.vk-sec,.vgl-sec', vis = () => [...document.querySelectorAll(S)].filter(x => x.offsetParent).map(s => { let n = 0; for (let x = s.nextElementSibling; x && !x.matches(S); x = x.nextElementSibling) if (x.offsetParent && !x.classList.contains('vk-todos')) n++; return n; });
        const nasce = [...document.querySelectorAll('.vk-sec.fechada')].filter(x => x.offsetParent).map(x => x.querySelector('h3').textContent.trim()); if (nasce.length) { document.querySelector(sel.replace('"0"', '"1"')).click(); await new Promise(r => setTimeout(r, 300)); }   /* seção que nasce recolhida: a conta parte de tudo aberto */
        const antes = vis(), tg = document.querySelectorAll('.vk-sec-tg').length; document.querySelector(sel).click(); await new Promise(r => setTimeout(r, 300)); const depois = vis();
        document.querySelector(sel.replace('"0"', '"1"')).click(); await new Promise(r => setTimeout(r, 300)); const volta = vis();
        const s1 = document.querySelector('.vk-sec-tg'); s1.click(); await new Promise(r => setTimeout(r, 200)); const uma = vis(); s1.click(); return { antes, depois, volta, uma, tg, nasce }; }, todos);
      assert.deepEqual(r.nasce, hash === '#/perdas' ? ['De onde vem o desvio'] : [], hash + ': o que nasce recolhido');
      assert.ok(r.tg >= 3 && r.antes.reduce((a, x) => a + x, 0) > 0, hash + ': seções com seta');
      assert.equal(r.depois.reduce((a, x) => a + x, 0), 0, hash + ': Recolher tudo recolhe todas as seções ' + JSON.stringify(r));
      assert.deepEqual(r.volta, r.antes, hash + ': Expandir tudo volta como estava');
      assert.ok(r.uma[0] === 0 && r.uma.slice(1).join() === r.antes.slice(1).join(), hash + ': a seta recolhe só a própria seção');
      console.log('ok recolher ' + hash + ': ' + r.tg + ' seções'); await p.close();
    }
    // 2. Produção: cabeçalho, onde lançar, guia, destaque, Ordens, Configurações, aba Equipamentos
    { const { p, f } = await abre('#/oee?tab=launch');   /* LANC-03: a Produção abre em Visão geral; o Cabeçalho do dia fica no Lançamento */
      const cab = await f.evaluate(async () => { document.querySelector('#cabTg').click(); await new Promise(r => setTimeout(r, 500)); const c = document.querySelector('#cabDia'); return [...c.children].filter(e => e.tagName !== 'HEADER').every(e => getComputedStyle(e).display === 'none'); });
      assert.ok(cab, 'seta do Cabeçalho do dia recolhe o conteúdo'); await f.evaluate(() => document.querySelector('#cabTg').click());
      /* 2.6.9 · LANC-02: no lugar da faixa "Onde lançar", o cartão de cada turno abre o detalhe com o hora a hora dentro */
      const onde = await f.evaluate(() => ({ onde: !!document.querySelector('.onde-lancar'), turnos: document.querySelectorAll('[data-trturno]').length, hh: document.querySelectorAll('section.tl .tl-dir table.hh').length }));
      assert.ok(!onde.onde && onde.turnos >= 2 && onde.hh >= 2, 'cartão e hora a hora de cada turno no Lançamento ' + JSON.stringify(onde));
      await p.evaluate(() => scrollTo(0, 0)); await p.locator('button[aria-label="Guia desta aba"]').click(); await p.waitForTimeout(600);
      assert.ok(await f.evaluate(() => /Lançamento do dia/i.test(document.body.innerText)), '"?" abre o guia da aba Lançamento');
      const dest = await p.evaluate(() => { const b = [...document.querySelectorAll('.engine-command')].find(x => /Lançar meu turno/.test(x.textContent)); return b && b.className; });
      assert.match(dest || '', /dest-laranja/, '"Lançar meu turno" em destaque laranja (padrão)');
      console.log('ok Produção: cabeçalho recolhe, onde lançar, guia da aba e destaque');
      await p.locator('.module-tabs button[data-tab-id="ordens"]').click(); await p.waitForTimeout(1500);
      const ord = await f.evaluate(() => { const g = document.querySelector('.ord-filtros'); if (!g) return null; const el = [...g.querySelectorAll('select,.ord-q-b .btn,.ord-limpar')].map(e => Math.round(e.getBoundingClientRect().height)); const tops = new Set([...g.querySelectorAll('select,.ord-q-b .btn,.ord-limpar')].map(e => Math.round(e.getBoundingClientRect().top))); return { alturas: [...new Set(el)], linhas: tops.size }; });
      assert.ok(ord && ord.alturas.every(h => h >= 38 && h <= 44) && ord.linhas === 1, 'filtros das Ordens numa faixa, mesma altura ' + JSON.stringify(ord));
      await p.locator('.module-tabs button[data-tab-id="config"]').click(); await p.waitForTimeout(1500);
      const fs = await f.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.kv .v')).fontSize)); assert.ok(fs <= 18, 'dados da base em texto normal (' + fs + ' px)');
      await p.locator('.module-tabs button[data-tab-id="equip"]').click(); await p.waitForTimeout(2000);
      assert.match(await p.evaluate(() => location.hash), /^#\/equip(\?|$)/, 'aba Equipamentos da Produção abre a página Equipamentos');
      await p.goBack(); await p.waitForTimeout(800); assert.match(await p.evaluate(() => location.hash), /^#\/oee/, 'Voltar retorna à Produção');
      console.log('ok Produção: Ordens em uma faixa, Configurações em texto normal, Equipamentos'); await p.close(); }
    // 2b. Produção: trocar de subaba, de seção das Configurações ou de parte das Ordens abre do começo; redesenhar a mesma tela mantém a posição
    for (const [hash, alvo] of [['#/oee?tab=history', '[data-grpsub="history|weekly"]'], ['#/oee?tab=stops', '[data-grpsub="stops|timeline"]'], ['#/oee?tab=config', '.cfg [data-sec="tags"]'], ['#/oee?tab=ordens', '[data-osub2="lista"]']]) {
      const { p, f } = await abre(hash); await p.setViewportSize({ width: 1440, height: 500 }); await f.locator(alvo).first().waitFor({ state: 'attached' });
      const y = () => p.evaluate(() => Math.round(scrollY)), para = async () => { let v = await y(), n = 0; for (let i = 0; i < 40 && n < 5; i++) { await p.waitForTimeout(60); const w = await y(); n = w === v ? n + 1 : 0; v = w; } return v; };
      await p.evaluate(() => scrollTo(0, 0)); await para(); const abas = await p.evaluate(() => Math.round(document.querySelector('.module-tabs').getBoundingClientRect().top + scrollY));
      await p.evaluate(() => scrollTo(0, 450)); const desce = await para(); assert.ok(desce > abas, hash + ': a página rolou além das abas ' + [desce, abas]);
      await f.evaluate(() => renderNow()); assert.equal(await para(), desce, hash + ': redesenhar a mesma tela mantém a posição');
      await f.evaluate(s => document.querySelector(s).click(), alvo); const fim = await para(); assert.ok(fim <= abas, hash + ': a outra parte abre do começo ' + [fim, abas, desce]); await p.close(); }
    console.log('ok Produção: subaba, seção das Configurações e parte das Ordens abrem do começo; a mesma tela mantém a posição');
    // 3. Agora na linha: previsão do catálogo
    { const { p, f } = await abre('#/inicio?tab=situacao'); const t = await f.evaluate(() => (document.querySelector('[data-agora]') || {}).innerText || '');
      assert.match(t, /Catálogo \d+ no plano do mês: .* falta .* término no ritmo atual/, 'Agora na linha mostra a previsão do catálogo');
      console.log('ok Agora na linha com a previsão do catálogo'); await p.close(); }
    assert.deepEqual(erros, [], 'erro de página');
    console.log('ok ajustes de usabilidade');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e.message || e); process.exitCode = 1; });
