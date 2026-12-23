// Linha 2.40.8 · cor e estado. Dados fictícios, sem rede externa. Prova:
//  1. menu: o estado pendente do Operação aparece com ponto e cor âmbar (vermelho fica para atrasado ou de ontem);
//  2. Manutenção: botão principal azul (o âmbar é a cor de atenção), botões sem emoji, tela vazia diz o que fazer
//     e "Abrir Indicadores" leva aos Indicadores para ligar o Drive;
//  3. Indicadores e Checklist seguem o tema do Linha (escuro com o celular escuro, claro quando escolhido) e não têm mais
//     "Trocar de módulo" (o ⌂ da barra faz isso).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  let app = '';
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
    page.on('pageerror', e => erros.push('plataforma: ' + e.message));
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
    await page.goto(base + '/?demo=1#/portal');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 60000 });
    await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#linhaGerar');
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]); app = fs.readFileSync(await dl.path(), 'utf8');
    await ctx.close();
    const celular = async (opt = {}) => {
      const c = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', colorScheme: opt.escuro ? 'dark' : 'light' });
      await c.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
      await c.clock.setFixedTime(new Date('2026-12-18T10:20:00-03:00'));
      await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      if (opt.ls) await c.addInitScript(s => { try { if (!sessionStorage.getItem('semeado')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('semeado', '1'); } } catch (e) { /* quadro sem armazenamento */ } }, opt.ls);
      c.on('page', p => { p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); });
      const p = await c.newPage(); await p.goto(base + '/Linha.html'); await p.waitForSelector('[data-m]'); return { c, p };
    };
    const rgb = s => s.match(/\d+/g).slice(0, 3).map(Number), escuro = s => { const [r, g, b] = rgb(s); return (r + g + b) / 3 < 80; };
    const cor = (p, s, k = 'color') => p.$eval(s, (e, k) => getComputedStyle(e)[k], k);

    // 1) menu: estado pendente em âmbar, com ponto
    let { c, p } = await celular();
    assert.equal(await p.locator('[data-m="op"] span.px').count(), 0, 'sem pendência: descrição comum');
    await p.click('[data-m="op"]'); await p.click('#lancar'); await p.waitForSelector('[data-real="0"]');
    await p.focus('[data-real="0"]'); await p.keyboard.type('52'); await p.keyboard.press('Enter');
    await p.click('#vacHome'); await p.waitForSelector('[data-m="op"]');
    assert.match(await p.textContent('[data-m="op"] span.px'), /Turno aberto · 1 de \d+ horas/);
    assert.equal(await p.getAttribute('[data-m="op"] span.px', 'class'), 'px w', 'pendente = âmbar');
    { const [r, g, b] = rgb(await cor(p, '[data-m="op"] span.px')); assert.ok(r > b + 60 && g > b, 'texto âmbar: ' + [r, g, b]); }
    assert.equal(await p.$eval('[data-m="op"] span.px', e => getComputedStyle(e, '::before').content), '""', 'ponto antes do texto');
    console.log('ok menu: turno aberto aparece em âmbar, com ponto');

    // 2) Manutenção
    await p.click('[data-m="man"]'); await p.waitForSelector('#novo');
    { const [r, g, b] = rgb(await cor(p, '#novo', 'backgroundColor')); assert.ok(b > r + 80 && b > g, 'botão principal azul: ' + [r, g, b]); }
    assert.notEqual(await cor(p, '#novo', 'backgroundColor'), await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--man').trim()), 'não usa a cor de atenção');
    for (const id of ['novo', 'novoFora', 'eqBt', 'histBt']) assert.match(await p.textContent('#' + id), /^\p{L}/u, id + ' sem emoji');
    assert.match(await p.textContent('main'), /Nenhum atendimento ainda\. Começou um serviço\? Toque em Atendimento na máquina\./);
    assert.doesNotMatch(await p.textContent('#ttAnt'), /👥/);
    await p.click('#ptGes'); await p.waitForSelector('#gesCfg');
    assert.equal((await p.textContent('#vacBar>b')).trim(), 'Indicadores', 'Abrir Indicadores leva aos Indicadores');
    await p.click('#vacVoltar'); await p.waitForSelector('[data-m="man"]');
    console.log('ok Manutenção: botão principal azul, sem emoji, vazio orienta, Abrir Indicadores e Voltar ao menu');
    await c.close();

    // 3) Indicadores e Checklist no tema do Linha
    for (const [nome, opt, esp] of [['celular escuro', { escuro: true }, true], ['Escuro escolhido', { ls: { 'mt.tema': '"escuro"' } }, true],
      ['Claro escolhido com celular escuro', { escuro: true, ls: { 'mt.tema': '"claro"' } }, false], ['celular claro', {}, false]]) {
      ({ c, p } = await celular(opt));
      for (const [m, pronto, troca] of [['ges', '#gesCfg', '#gesTroca'], ['chk', '#ckQr', '#ckTroca']]) {
        await p.click(`[data-m="${m}"]`); await p.waitForSelector(pronto);
        const fundo = await cor(p, 'body', 'backgroundColor'), txt = await cor(p, 'main', 'color');
        assert.equal(escuro(fundo), esp, `${m} ${nome}: fundo ${fundo}`); assert.equal(escuro(txt), !esp, `${m} ${nome}: texto ${txt}`);
        assert.equal(await p.locator(troca).count(), 0, m + ': sem Trocar de módulo');
        await p.click('#vacHome'); await p.waitForSelector('[data-m]');
      }
      console.log('ok Indicadores e Checklist seguem o tema: ' + nome);
      await c.close();
    }
    assert.deepEqual(externos, [], 'nenhum pedido externo'); assert.deepEqual(erros, [], 'sem erro de página');
    console.log('linha-cor-estado: tudo certo');
  } catch (e) { console.error(e); process.exitCode = 1; } finally { if (browser) await browser.close(); srv.close(); }
})();
