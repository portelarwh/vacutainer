// PERIODO-RECONEXAO (01/01/2027): o período da casca não se perde quando a pasta conecta logo depois de um campo em uso.
// Na primeira conexão, a janela inicial da Produção abre com o cursor no campo do nome: o período da casca fica à espera (NAV-04-B). Se a casca avisava a
// conexão (religou) depois de a janela fechar e antes de a espera acabar, a espera era descartada sem aplicar: a casca no mês e a Produção nos 30 dias dela.
//  1. campo em uso, a casca manda o período, a janela some e a casca religa: o período da casca entra;
//  2. o mesmo com a casca religando ainda com o campo em uso: nada muda na digitação e o período entra quando o campo sai;
//  3. sem período à espera, religar mantém o que a pessoa escolheu ("7 dias", PROD-ABRE).
// Demonstração, dados fictícios. PLATAFORMA_HTML=<arquivo> testa outra cópia.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
(async () => {
  const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')()), falhas = [];
  try {
    const p = await (await b.newContext({ timezoneId: 'America/Sao_Paulo', viewport: { width: 1440, height: 1000 } })).newPage(), erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=overview');
    const f = await (await p.locator('iframe[title="Módulo Produção"]:not(.abrindo)').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => window.vacPagina && vacPagina.pronto() && App.route === 'overview' && document.querySelector('#gFilters [data-qp="7"]'), null, { timeout: 60000 });
    const per = () => f.evaluate(() => [App.filters.from, App.filters.to]);
    /* a janela com o cursor no campo, como a da primeira conexão; a casca manda a aba com um período que a página ainda não tem */
    const abreEsperando = (ctx, fecha) => f.evaluate(([ctx, fecha]) => {
      App.filters.from = '2026-01-01'; App.filters.to = '2026-01-30';
      const o = document.createElement('div'); o.className = 'overlay'; o.id = 'janelaTeste'; o.innerHTML = '<input id="nomeTeste">'; document.body.appendChild(o); document.getElementById('nomeTeste').focus();
      vacPagina.ir('overview', '', ctx, { voltou: true });
      const r = { foco: document.hasFocus() && document.activeElement.id === 'nomeTeste', de: App.filters.from };
      /* na mesma tarefa: a religação (40 ms) sempre chega antes da conferência da espera (1 s) */
      if (fecha) { o.remove(); vacPagina.ir('overview', '', ctx, { religou: true }); }
      return r;
    }, [ctx, !!fecha]);
    const caso = async (n, fn) => { try { await fn(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.log('FALHA ' + n + ': ' + e.message.slice(0, 400)); } };

    await caso('1 a janela fecha e a casca religa: o período da casca entra', async () => {
      const ctx = { from: '2026-02-01', to: '2026-02-15', turno: '' };
      const r = await abreEsperando(ctx, true);
      assert.deepEqual(r, { foco: true, de: '2026-01-01' }, 'com o campo em uso, o período espera');
      await p.waitForTimeout(2500); assert.deepEqual(await per(), [ctx.from, ctx.to]);
    });
    await caso('2 a casca religa com o campo em uso: o período entra quando o campo sai', async () => {
      const ctx = { from: '2026-03-01', to: '2026-03-15', turno: '' }, r = await abreEsperando(ctx);
      assert.deepEqual(r, { foco: true, de: '2026-01-01' });
      await f.evaluate(ctx => vacPagina.ir('overview', '', ctx, { religou: true }), ctx); await p.waitForTimeout(1500);
      assert.deepEqual(await f.evaluate(() => [App.filters.from, document.activeElement.id]), ['2026-01-01', 'nomeTeste'], 'com o campo em uso nada muda');
      await f.evaluate(() => document.getElementById('janelaTeste').remove()); await p.waitForTimeout(2500); assert.deepEqual(await per(), [ctx.from, ctx.to]);
    });
    await caso('3 sem período à espera, religar mantém o escolhido na página', async () => {
      const ctx = { from: '2026-03-01', to: '2026-03-15', turno: '' };
      await f.locator('#gFilters [data-qp="7"]').first().click(); await p.waitForTimeout(600); const sete = await per(); assert.notEqual(sete[0], ctx.from);
      await f.evaluate(ctx => vacPagina.ir('overview', '', ctx, { religou: true }), ctx); await p.waitForTimeout(2500); assert.deepEqual(await per(), sete);
    });
/* o clique sai na hora, sem a espera do localizador. A posição é medida logo antes, com o botão por cima naquele ponto: medida antes de a tela se redesenhar, o clique caía num cartão */
    const prepara = async () => { await p.waitForTimeout(600); await f.locator('#gFilters [data-qp="7"]').first().scrollIntoViewIfNeeded(); };
    /* se a tela se redesenhou entre a medida e o aperto e o aperto caiu fora do botão, mede de novo; aperto no botão sem clique é clique perdido e reprova */
    const clica7 = async () => { for (let i = 0; i < 20; i++) {
      const q = await f.evaluate(() => { const b = document.querySelector('#gFilters [data-qp="7"]'), r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, q = window.frameElement.getBoundingClientRect(), no = document.elementFromPoint(x, y); window.__no7 = {};
        if (!window.__ouve7) { window.__ouve7 = 1; for (const t of ['pointerdown', 'click']) addEventListener(t, e => { if (e.target.closest('[data-qp="7"]')) { if (window.__no7) window.__no7[t] = 1; } else if (t === 'click' && window.__no7 && !window.__no7.pointerdown) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); }   /* o clique que caiu fora não age */ return b.contains(no) ? [q.x + x, q.y + y] : null; });
      if (!q) { await p.waitForTimeout(20); continue; }
      await p.mouse.click(...q); const no = await f.evaluate(() => window.__no7); if (!no.pointerdown) continue; assert.equal(no.click, 1, 'o aperto no botão virou clique'); await f.evaluate(() => { window.__no7 = null; }); return; }
      assert.fail('o botão "7 dias" não ficou à vista'); };
    /* PERIODO-CLIQUE: o último clique vence, mesmo antes de a espera acabar (1 s) */
    for (const religa of [true, false]) await caso('4 "7 dias" clicado logo depois de a janela fechar' + (religa ? ' e a casca religar' : '') + ': fica', async () => {
      const ctx = { from: '2026-02-0' + (religa ? 2 : 3), to: '2026-02-15', turno: '' }; await prepara(); await abreEsperando(ctx, religa); if (!religa) await f.evaluate(() => document.getElementById('janelaTeste').remove());
      await clica7(); const sete = await per(); assert.ok(![ctx.from, '2026-01-01'].includes(sete[0])); await p.waitForTimeout(2500); assert.deepEqual(await per(), sete);
    });
    await caso('5 depois do "7 dias", o período escolhido na casca vence', async () => {
      const ctx = { from: '2026-02-01', to: '2026-02-15', turno: '' }, novo = { from: '2026-04-01', to: '2026-04-10', turno: '' }; await prepara(); await abreEsperando(ctx, true); await clica7(); await f.evaluate(c => vacPagina.periodo(c), novo); await p.waitForTimeout(2500); assert.deepEqual(await per(), [novo.from, novo.to]);
    });
    await caso('6 clique que não mexe no período e troca feita pela própria página: o da casca entra', async () => {
      const ctx = { from: '2026-02-04', to: '2026-02-15', turno: '' }; await abreEsperando(ctx, true); await f.evaluate(() => { App.filters.from = '2026-01-05'; }); await p.mouse.click(700, 990); await p.waitForTimeout(2500); assert.deepEqual(await per(), [ctx.from, ctx.to]);
    });
    await caso('7 a mesma aba e o mesmo período pedidos de novo e a casca religa logo em seguida: o pedido não se perde', async () => {
      const ctx = { from: '2026-02-04', to: '2026-02-15', turno: '' }; await f.evaluate(ctx => { App.filters.from = '2026-01-05'; vacPagina.ir('overview', '', ctx, { voltou: true }); vacPagina.ir('overview', '', ctx, { religou: true }); }, ctx); await p.waitForTimeout(600); assert.deepEqual(await per(), [ctx.from, ctx.to]);
    });
    await caso('sem erro de JavaScript', async () => assert.deepEqual(erros, []));
  } finally { await b.close(); srv.close(); }
  if (falhas.length) { console.log(falhas.length + ' falha(s)'); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
