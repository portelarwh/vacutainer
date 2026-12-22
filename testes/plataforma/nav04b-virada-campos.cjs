// NAV-04-B: digitando em editores e campos que ainda não tinham caso quando o dia vira: Linha 360° › Formulários A4 (Novo formulário,
// observação), Produção › Ordens › Lotes (MES) (observação do lote) e Produção › Plano (busca). Enquanto o foco está no campo, o texto e o
// foco ficam e a tela não muda de dia; quando o foco sai, o dia novo entra (a página é redesenhada) e o rascunho continua no editor.
// Demonstração, dados fictícios, America/Sao_Paulo; a virada vem do relógio e a casca é avisada pelo evento de foco da janela (CTRP-05).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html')), quadro = require('./quadro-pronto.cjs');
const espera = ms => new Promise(r => setTimeout(r, ms));
const clicaTexto = (f, sel, re) => f.evaluate(([sel, re]) => { const e = [...document.querySelectorAll(sel)].find(e => e.offsetParent && new RegExp(re).test(e.innerText.trim())); if (!e) return false; e.click(); return true; }, [sel, re]);
const CASOS = [
  { id: 'linha', titulo: 'Módulo Linha 360°', nome: 'Linha 360°, Formulários A4: Novo formulário, observação', campo: '#fmObs',
    abrir: async f => { await f.evaluate(() => document.querySelector('#nav [data-t="form"]').click()); await espera(800); assert.ok(await clicaTexto(f, 'button', 'Novo formulário'), 'botão Novo formulário'); } },
  { id: 'oee', titulo: 'Módulo Produção', nome: 'Produção, Ordens › Lotes (MES): observação do lote', campo: 'input[placeholder="observação"]',
    abrir: async f => { await f.evaluate(() => { App.route = 'ordens'; renderNow(); }); await espera(800); assert.ok(await clicaTexto(f, '#main button', '^Lotes \\(MES\\)$'), 'aba Lotes (MES)'); } },
  { id: 'oee', titulo: 'Módulo Produção', nome: 'Produção, Plano: busca', campo: '#ofQ',
    abrir: async f => { await f.evaluate(() => { App.route = 'plan'; renderNow(); }); await espera(800); } },
];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    for (const c of CASOS) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo' }), p = await ctx.newPage(), erros = [];
      p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.dismiss().catch(() => { }));
      await p.clock.setFixedTime(new Date('2026-12-22T23:58:00-03:00'));
      await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/' + c.id);
      const f = await quadro(p, c.titulo); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await espera(2000);
      await c.abrir(f); await espera(1000);
      const achou = await f.evaluate(sel => { const e = [...document.querySelectorAll(sel)].find(e => e.offsetParent && !e.disabled && !e.readOnly); if (!e) return false; e.setAttribute('data-campo-teste', ''); return true; }, c.campo);
      assert.ok(achou, c.nome + ': campo na tela');
      const antes = c.id === 'oee' ? await f.evaluate(() => ({ rota: App.route, ate: App.filters.to })) : null;
      await f.evaluate(() => { const o = vacPagina.periodo; vacPagina.periodo = (x, h) => { window.__per = x; return o(x, h); }; });
      await f.click('[data-campo-teste]'); await p.keyboard.type('Troca de form');
      await f.evaluate(() => document.querySelectorAll('body *').forEach(e => e.setAttribute('data-velho', '')));
      await p.clock.setFixedTime(new Date('2026-12-23T00:00:30-03:00'));
      await p.evaluate(() => window.dispatchEvent(new Event('focus')));   /* a casca relê em até 1,5 s, sem tirar o foco do campo */
      await f.waitForFunction(() => window.__per?.to === '2026-12-23', null, { timeout: 75000 });
      await espera(1500);
      const durante = await f.evaluate(() => { const a = document.activeElement; return { foco: !!a && a.hasAttribute('data-campo-teste'), valor: a && a.value, rota: typeof App !== 'undefined' ? App.route : '', ate: typeof App !== 'undefined' && App.filters ? App.filters.to : '' }; });
      assert.ok(durante.foco && durante.valor === 'Troca de form', c.nome + ': o campo fica com o foco e o texto durante a virada: ' + JSON.stringify(durante));
      if (antes) assert.deepEqual([durante.rota, durante.ate], [antes.rota, antes.ate], c.nome + ': a tela não muda de período com o campo em uso');
      await p.keyboard.type('ato');
      await f.evaluate(() => document.activeElement?.blur()); await espera(2000);
      const depois = await f.evaluate(() => ({ novos: [...document.querySelectorAll('body *')].filter(e => !e.hasAttribute('data-velho') && e.offsetParent).length, texto: [...document.querySelectorAll('input,textarea')].some(e => e.value === 'Troca de formato'), ate: typeof App !== 'undefined' && App.filters ? App.filters.to : '' }));
      assert.ok(depois.novos >= 5, c.nome + ': redesenhada quando o foco saiu (' + depois.novos + ' elementos novos)');
      assert.ok(depois.texto, c.nome + ': o rascunho continua depois do redesenho');
      if (antes) assert.equal(depois.ate, '2026-12-23', c.nome + ': o período do dia novo entrou');
      assert.deepEqual(erros, [], c.nome + ': sem erro de JavaScript');
      console.log(`ok ${c.nome}: o campo fica na virada; o dia novo entra quando o foco sai e o rascunho continua`);
      await ctx.close();
    }
  } catch (e) { console.error(e); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
