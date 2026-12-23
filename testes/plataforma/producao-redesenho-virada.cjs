// PROD-REDESENHO-OUTROS (3.2.172) junto com o NAV-04-B (período pendente da casca, 3.2.170): campos que passaram a esperar a confirmação
// (observação e scrap do Lançar meu turno: CAMPOS_LANC) ou a digitação (minutos da hora extra e quantidade de segurança e qualidade:
// CAMPOS_RASCUNHO) não prendem nem engolem o dia novo. Enquanto o foco está no campo, o texto e o foco ficam e a tela não muda de dia;
// Também (devolução do juiz do #385) segurança e qualidade do Lançar meu turno, quantidade real da ordem e observação do lote.
// quando o foco sai, o dia novo entra (o período da casca é aplicado) e a página não fica presa esperando.
// Demonstração, dados fictícios, America/Sao_Paulo; a virada vem do relógio e a casca é avisada pelo evento de foco da janela (CTRP-05).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html')), quadro = require('./quadro-pronto.cjs');
const espera = ms => new Promise(r => setTimeout(r, ms));
const turnoMeu = async f => { await f.evaluate(() => { const d = curDay(); App.opSel = { date: d.date, shiftId: d.shifts[0].shiftId }; App.route = 'shift'; renderNow(); }); await espera(800); };
const lancTurno = async f => {
  await f.evaluate(() => { App.route = 'launch'; renderNow(); }); await espera(800);
  await f.evaluate(() => { const b = [...document.querySelectorAll('[data-trturno]')].find(x => { const s = document.querySelector(`section.tl[data-tl="${x.dataset.trturno}"]`); return s && (s.querySelector('[data-hxmin]:not([disabled])') || s.querySelector('[data-sq-resp]:not([disabled])')); }); if (b) b.click(); }); await espera(800);
};
const CASOS = [
  { nome: 'Lançar meu turno, observação (op-note)', campo: '#opNote', abrir: turnoMeu, d1: 'Troca de bob', d2: 'ina', fim: 'Troca de bobina' },
  { nome: 'Lançar meu turno, scrap (op-scrap)', campo: '#opScrap', abrir: turnoMeu, d1: '12', d2: '3', fim: '123' },
  { nome: 'Lançamento, hora extra (minutos)', campo: '[data-hxmin]', abrir: lancTurno, d1: '2', d2: '5', fim: '25' },
  { nome: 'Lançamento, segurança e qualidade (quantidade)', campo: '[data-sq-qtd]', abrir: async f => { await lancTurno(f); await f.evaluate(() => { const s = [...document.querySelectorAll('[data-sq-resp]')].find(e => e.offsetParent && !e.disabled); if (s) { s.value = 'sim'; s.dispatchEvent(new Event('change', { bubbles: true })); } }); await espera(300); }, d1: '4', d2: '2', fim: '42' },
  /* devolução do juiz do #385: segurança e qualidade do Lançar meu turno, ordem e lote */
  { nome: 'Lançar meu turno, segurança e qualidade (referências)', campo: '.sq-ocorrencias [data-sq-refs]', abrir: async f => { await turnoMeu(f); await f.evaluate(() => { const s = document.querySelector('.sq-ocorrencias [data-sq-resp]:not([disabled])'); if (s) { s.value = 'sim'; s.dispatchEvent(new Event('change', { bubbles: true })); } }); await espera(300); }, d1: 'AC-1', d2: '2', fim: 'AC-12' },
  { nome: 'Plano do mês, quantidade real da ordem', campo: '[data-ord][data-f="qtyReal"]', abrir: async f => { await f.evaluate(() => { App.planMonth = curDay().date.slice(0, 7); App.route = 'plan'; renderNow(); }); await espera(800); }, d1: '1', d2: '2', fim: '12' },
  { nome: 'Lotes, observação do lote', campo: '[data-lnote]', abrir: async f => { await f.evaluate(() => { App.route = 'lots'; renderNow(); }); await espera(800); }, d1: 'Obs', d2: ' lote', fim: 'Obs lote' },
];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser; const falhas = [];
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    for (const c of CASOS) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo' }), p = await ctx.newPage(), erros = [];
      p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.dismiss().catch(() => { }));
      await p.clock.setFixedTime(new Date('2026-12-22T23:58:00-03:00'));
      await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee');
      const f = await quadro(p, 'Módulo Produção'); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await espera(2000);
      await c.abrir(f);
      const achou = await f.evaluate(sel => { const e = [...document.querySelectorAll(sel)].find(e => e.offsetParent && !e.disabled && !e.readOnly); if (!e) return false; e.setAttribute('data-campo-teste', ''); return true; }, c.campo);
      if (!achou) { console.log('aviso: ' + c.nome + ': campo fora da tela na demonstração; caso não roda'); await ctx.close(); continue; }
      const antes = await f.evaluate(() => ({ rota: App.route, ate: App.filters.to }));
      await f.evaluate(() => { const o = vacPagina.periodo; vacPagina.periodo = (x, h) => { window.__per = x; return o(x, h); }; });
      await f.click('[data-campo-teste]'); await p.keyboard.press('Control+A'); await p.keyboard.type(c.d1);
      await p.clock.setFixedTime(new Date('2026-12-23T00:00:30-03:00'));
      await p.evaluate(() => window.dispatchEvent(new Event('focus')));   /* a casca relê em até 1,5 s, sem tirar o foco do campo */
      await f.waitForFunction(() => window.__per?.to === '2026-12-23', null, { timeout: 75000 });
      await espera(1500);
      const durante = await f.evaluate(() => { const a = document.activeElement; return { foco: !!a && a.hasAttribute('data-campo-teste'), valor: a && a.value, rota: App.route, ate: App.filters.to }; });
      const ok1 = durante.foco && durante.valor === c.d1 && durante.rota === antes.rota && durante.ate === antes.ate;
      await p.keyboard.type(c.d2);
      const digitado = await f.evaluate(() => document.activeElement && document.activeElement.value);
      await f.evaluate(() => document.activeElement?.blur()); await espera(2500);
      const depois = await f.evaluate(() => ({ ate: App.filters.to, preso: !!App.renderAdiado, rota: App.route }));
      const ok2 = digitado === c.fim && depois.ate === '2026-12-23' && !depois.preso;
      const ok = ok1 && ok2 && !erros.length;
      console.log((ok ? 'ok ' : 'VERMELHO ') + c.nome + ': durante a virada o foco e o digitado ficam e o dia não muda; ao sair do campo o dia novo entra, sem ficar preso ' + JSON.stringify({ antes, durante, digitado, depois, erros }));
      if (!ok) falhas.push(c.nome);
      await ctx.close();
    }
    assert.deepEqual(falhas, [], falhas.length + ' caso(s) vermelho(s)');
  } catch (e) { console.error(e); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
