// NAV-04-B (devolução do juiz da coordenação, 22/12/2026): na virada do dia, cada módulo fica na aba que abriu por dentro e é redesenhado,
// para o "hoje" dele virar. Antes da devolução, Gel, Equipamentos, Iniciativas e Linha 360° (e os outros) ficavam com o dia de ontem:
// o período só era aplicado na Produção e o redesenho vinha do reposicionamento da casca, retirado pelo NAV-04-B.
// Demonstração, dados fictícios, America/Sao_Paulo. A aba é aberta pela navegação interna do módulo; a casca vê o dia novo ao redesenhar
// (aqui, abrir e fechar o menu Mais).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html')), quadro = require('./quadro-pronto.cjs');
const MOD = [
  ['gel', 'Gestão de Gel', 'op'], ['equip', 'Equipamentos', 'os'], ['inic', 'Iniciativas / Ações', 'proj'], ['linha', 'Linha 360°', 'pessoas'],
  ['paradas', 'Paradas', 'eventos'], ['perdas', 'Waste', 'historico'], ['portal', 'Administração', 'config']];
/* dividido em dois arquivos para cair em fatias diferentes do CI: este roda os quatro primeiros; nav04b-virada-modulos2 roda os outros */
const SO = (process.env.NAV04B_MODULOS || 'gel,equip,inic,linha').split(',');
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    for (const [id, nome, aba] of MOD.filter(m => SO.includes(m[0]))) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo' }), p = await ctx.newPage(), erros = [];
      p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.dismiss().catch(() => { }));
      await p.clock.setFixedTime(new Date('2026-12-22T23:58:00-03:00'));
      await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/' + id);
      const f = await quadro(p, 'Módulo ' + nome); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await espera(2000);
      const atual = () => f.evaluate(id => id === 'gel' ? ui.tab : id === 'perdas' ? document.querySelector('#nav button.on')?.dataset.t : App.tab, id);
      // aba aberta por dentro do módulo
      await f.evaluate(([id, aba]) => { const el = document.querySelector(id === 'portal' ? `.cadside [data-sec="${aba}"]` : `#nav [data-t="${aba}"]`); el.click(); }, [id, aba]);
      await f.waitForFunction(([id, aba]) => (id === 'gel' ? ui.tab : id === 'perdas' ? document.querySelector('#nav button.on')?.dataset.t : App.tab) === aba, [id, aba], { timeout: 10000 });
      await espera(2500);
      const antes = await f.evaluate(() => { document.querySelectorAll('body *').forEach(e => e.setAttribute('data-velho', '')); const o = vacPagina.periodo; vacPagina.periodo = (c, h) => { window.__per = c; return o(c, h); }; return document.body.innerText.includes('22/12/2026'); });
      await p.clock.setFixedTime(new Date('2026-12-23T00:00:30-03:00'));
      const mais = p.locator('.engine-commands button[aria-haspopup="menu"]');
      await p.evaluate(() => window.dispatchEvent(new Event('focus')));   /* a casca relê em até 1,5 s (CTRP-05) */
      for (let i = 0; i < 40 && !(await f.evaluate(() => window.__per?.to === '2026-12-23')); i++) { if (i > 3 && await mais.count()) { await mais.first().click(); await espera(300); await p.keyboard.press('Escape'); } await espera(1500); }
      assert.equal(await f.evaluate(() => window.__per?.to), '2026-12-23', nome + ': a casca mandou o período do dia novo');
      await espera(1500);
      const depois = await f.evaluate(() => ({ novos: [...document.querySelectorAll('body *')].filter(e => !e.hasAttribute('data-velho') && e.offsetParent).length, hoje: document.body.innerText.includes('23/12/2026') }));
      assert.equal(await atual(), aba, nome + ': a aba aberta por dentro continua');
      assert.ok(depois.novos >= 5, nome + ': a aba foi redesenhada na virada do dia (' + depois.novos + ' elementos novos)');
      assert.deepEqual(erros, [], nome + ': sem erro de JavaScript');
      console.log(`ok ${nome}: aba ${aba} continua e é redesenhada na virada do dia${antes && depois.hoje ? ' (23/12/2026 na tela)' : ''}`);
      // digitando num campo do módulo (em Equipamentos, na janela de nova OS) quando o dia vira: o campo fica com o texto e o foco; o período
      // entra quando o foco sai do campo
      if (id === 'equip') { await f.evaluate(() => document.querySelector('#nav [data-t="os"]').click()); await espera(800); await f.evaluate(() => document.querySelector('#btNovaOS').click()); await espera(800);   /* o botão aparece nos comandos da casca, que o acionam assim */ }
      const achar = () => f.evaluate(() => {
        const ok = e => e.offsetParent && !e.disabled && !e.readOnly && !e.closest('#nav') && (e.tagName === 'TEXTAREA' || /^(text|search|number|)$/i.test(e.type));
        const lista = [...document.querySelectorAll('.modal.on input, .modal.on textarea, dialog[open] input, dialog[open] textarea, [role=dialog] input, [role=dialog] textarea')].filter(ok);
        const el = lista[0] || [...document.querySelectorAll('input, textarea')].filter(ok)[0];
        if (!el) return null; el.setAttribute('data-campo-teste', ''); return el.tagName + (el.name ? '[' + el.name + ']' : '') + (el.closest('.modal.on,dialog[open],[role=dialog]') ? ' (janela)' : '');
      });
      let campo = await achar();
      /* aba sem campo de texto (ex.: Projetos em Iniciativas): a próxima aba do módulo que tiver um */
      for (const t of await f.evaluate(id => [...document.querySelectorAll(id === 'portal' ? '.cadside [data-sec]' : '#nav [data-t]')].map(e => e.dataset.t || e.dataset.sec), id)) {
        if (campo) break;
        await f.evaluate(([id, t]) => document.querySelector(id === 'portal' ? `.cadside [data-sec="${t}"]` : `#nav [data-t="${t}"]`).click(), [id, t]); await espera(800); campo = await achar();
      }
      assert.ok(campo, nome + ': campo de texto na tela');
      await f.click('[data-campo-teste]'); await p.keyboard.type('47');
      const digitado = await f.evaluate(() => document.activeElement?.value);   /* campo com máscara (data) mostra o próprio formato */
      await f.evaluate(() => { window.__per = null; document.querySelectorAll('body *').forEach(e => e.setAttribute('data-velho', '')); });
      await p.clock.setFixedTime(new Date('2026-12-24T00:00:30-03:00'));
      /* sem clicar na casca (o clique tiraria o foco do campo): a casca relê ao receber o evento de foco da janela (CTRP-05) ou na releitura de 60 s */
      await p.evaluate(() => window.dispatchEvent(new Event('focus')));
      await f.waitForFunction(() => window.__per?.to === '2026-12-24', null, { timeout: 75000 }).catch(() => { });
      assert.equal(await f.evaluate(() => window.__per?.to), '2026-12-24', nome + ': período do dia novo chegou');
      await espera(1500);
      const durante = await f.evaluate(() => { const a = document.activeElement; return { foco: !!a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.isConnected, mesmo: !!a && a.hasAttribute('data-campo-teste'), valor: a && a.value }; });   /* o Gel redesenha sozinho e repõe o foco e o texto num campo novo */
      assert.ok(durante.foco && durante.valor === digitado, nome + ': ' + campo + ' continua com o foco e o texto durante a virada: ' + JSON.stringify(durante));
      /* o texto não volta todo marcado: a tecla seguinte se soma ao que foi digitado (com tudo marcado, ficaria só o 1) */
      await p.keyboard.type('1'); await espera(300);
      const tecla = await f.evaluate(() => document.activeElement?.value || '');
      assert.ok(tecla.length >= digitado.length && tecla !== '1', nome + ': a tecla depois da virada não apaga o texto: ' + JSON.stringify({ digitado, tecla }));
      await p.keyboard.press('Escape'); await f.click('body', { position: { x: 3, y: 3 } }).catch(() => { }); await f.evaluate(() => document.activeElement?.blur()); await espera(2500);
      assert.ok(await f.evaluate(() => [...document.querySelectorAll('body *')].filter(e => !e.hasAttribute('data-velho') && e.offsetParent).length) >= 5, nome + ': redesenhada quando o foco saiu');
      assert.deepEqual(erros, [], nome + ': sem erro de JavaScript');
      console.log(`ok ${nome}: digitando em ${campo} na virada, o campo fica; o período entra quando o foco sai`);
      await ctx.close();
    }
  } finally { await browser?.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
