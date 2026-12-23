// Linha 2.40.7 · barra única e grade compacta no Meu turno. Dados fictícios, sem rede externa. Prova:
//  1. dentro do Linha a Operação tem uma barra só: Voltar, ⌂, título e subtítulo da tela e ⚙ (leva à Configuração, onde fica o tema);
//  2. Manutenção não muda: barra do Linha com o nome do módulo e o cabeçalho dela;
//  3. a 320, 360 e 412 px cabem pelo menos 7 horas inteiras entre o cabeçalho fixo da grade e o rodapé (eram 5);
//  4. abaixo de 400 px o acumulado sai de cada hora e fica numa linha fixa no topo da grade, com o mesmo número e a mesma cor
//     do acumulado da última hora lançada, e acompanha a digitação.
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
    const celular = async (w, h) => {
      const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await c.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
      await c.clock.setFixedTime(new Date('2026-12-18T10:20:00-03:00'));
      await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      c.on('page', p => { p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); });
      const p = await c.newPage(); await p.goto(base + '/Linha.html'); await p.waitForSelector('[data-m]'); return { c, p };
    };
    const vis = async (p, s) => (await p.locator(s).count()) > 0 && await p.locator(s).first().isVisible();
    const txt = (p, s) => p.$eval(s, e => e.textContent.replace(/\s+/g, ' ').trim());
    // horas inteiras visíveis: encosta a 1ª hora no cabeçalho fixo da grade e conta as que cabem até o rodapé
    const horasVisiveis = p => p.evaluate(async () => {
      const hh = document.querySelector('.grade-horas .hh'), s0 = document.querySelector('.slot.hl');
      for (let k = 0; k < 3; k++) { scrollBy(0, s0.getBoundingClientRect().top - hh.getBoundingClientRect().bottom - 2); await new Promise(r => requestAnimationFrame(r)); }
      const topo = hh.getBoundingClientRect().bottom, pe = document.querySelector('.bar3').getBoundingClientRect().top;
      const L = [...document.querySelectorAll('.slot.hl')].map(e => e.getBoundingClientRect());
      return { n: L.filter(r => r.top >= topo - 1 && r.bottom <= pe + 1).length, alt: Math.round(L[L.length - 1].height), topo: Math.round(topo) };
    });

    for (const w of [320, 360, 412]) {
      const { c, p } = await celular(w, 740);
      await p.click('[data-m="op"]'); await p.waitForSelector('#lancar');
      // 1) barra única no Início
      assert.equal(await p.evaluate(() => document.getElementById('vacBar').classList.contains('unida')), true, w + ': barra unida');
      assert.equal(await vis(p, 'header.top'), false, w + ': cabeçalho do módulo escondido');
      assert.equal(await vis(p, '#vacBar>b'), false, w + ': sem o nome do módulo repetido');
      assert.ok((await txt(p, '#vacBar .tt small')).includes('18/12/2026'), w + ': subtítulo do Início na barra');
      await p.click('#lancar'); await p.waitForSelector('.slot.hl');
      assert.equal(await txt(p, '#vacBar .tt strong'), 'Meu turno', w + ': título da tela na barra');
      assert.match(await txt(p, '#vacBar .tt small'), /Turno · 18\/12\/2026/, w + ': turno e data na barra');
      assert.equal(await txt(p, '#vacVoltar'), '‹ Voltar', w + ': Voltar com texto');
      const bx = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return { home: r('#vacHome'), cfg: r('#vacBar .cfg'), bar: r('#vacBar'), sw: document.documentElement.scrollWidth, iw: innerWidth }; });
      assert.ok(bx.home.width >= 44 && bx.home.width <= 48 && bx.home.height >= 44, w + ': ⌂ só ícone, 44 px: ' + JSON.stringify(bx.home));
      assert.ok(bx.cfg.width >= 44 && bx.cfg.height >= 44 && bx.cfg.right <= bx.iw, w + ': ⚙ de 44 px dentro da tela');
      assert.ok(bx.bar.height <= 60, w + ': uma barra de até 60 px: ' + bx.bar.height);
      assert.ok(bx.sw <= bx.iw, w + ': sem rolagem lateral');
      assert.equal(await p.getAttribute('#vacHome', 'aria-label'), 'Home: voltar ao menu do Linha');

      // 3) horas visíveis
      // ao abrir o turno o app rola até a hora atual e põe o foco nela por timer (60 e 80 ms); medir antes disso deixa o
      // cabeçalho da grade ainda no fluxo da página e conta poucas horas (falha intermitente do CI sob carga)
      await p.waitForFunction(() => document.activeElement && document.activeElement.matches('.slot.agora [data-real]'));
      const hv = await horasVisiveis(p);
      assert.ok(hv.n >= 7, w + ': pelo menos 7 horas inteiras visíveis: ' + JSON.stringify(hv));
      if (w < 400) assert.ok(hv.alt <= 62, w + ': hora vazia com até 62 px: ' + hv.alt);

      // 4) acumulado numa linha só (abaixo de 400 px)
      for (const [i, v] of [[0, '52'], [1, '58'], [2, '49'], [3, '60']]) { await p.focus(`[data-real="${i}"]`); await p.keyboard.type(v); await p.keyboard.press('Enter'); }
      const acc3 = await txt(p, '[data-acc="3"]'), [aR, aP] = acc3.split('/');
      if (w < 400) {
        assert.equal(await vis(p, '[data-hac]'), true, w + ': linha do acumulado visível');
        assert.equal(await vis(p, '[data-acc="3"]'), false, w + ': acumulado de cada hora escondido');
        assert.match(await txt(p, '[data-hac]'), new RegExp('^Acumulado ' + aR + ' de ' + aP + '\\b'), w + ': mesmo número da última hora lançada (' + acc3 + ')');
        assert.equal(await p.getAttribute('[data-hac] b', 'class'), await p.getAttribute('[data-acc="3"] b', 'class'), w + ': mesma cor');
        await p.focus('[data-real="4"]'); await p.keyboard.type('5');
        await p.waitForFunction(a => !document.querySelector('[data-hac]').textContent.includes('Acumulado ' + a + ' '), aR);
        assert.equal(await txt(p, '[data-hac]').then(t => t.split(' de ')[0]), await txt(p, '[data-acc="4"]').then(t => 'Acumulado ' + t.split('/')[0]), w + ': acompanha a digitação');
        await p.keyboard.press('Backspace'); await p.keyboard.press('Tab');
      } else {
        assert.equal(await vis(p, '[data-hac]'), false, w + ': com a coluna ACUM. não repete a linha do acumulado');
        assert.equal(await vis(p, '[data-acc="3"]'), true, w + ': coluna ACUM. continua');
      }

      // 1) ⚙ da barra leva à Configuração, onde fica o tema
      await p.click('#vacBar .cfg'); await p.waitForSelector('#temaSeg');
      assert.equal(await txt(p, '#vacBar .tt strong'), 'Configuração', w + ': título acompanha a tela');
      assert.equal(await vis(p, '#temaSeg'), true, w + ': tema na Configuração');

      // 2) Manutenção sem mudança
      await p.click('#vacHome'); await p.click('[data-m="man"]'); await p.waitForSelector('header.top');
      assert.equal(await p.evaluate(() => document.getElementById('vacBar').classList.contains('unida')), false, w + ': Manutenção sem barra unida');
      assert.equal(await txt(p, '#vacBar>b'), 'Manutenção'); assert.equal(await vis(p, 'header.top'), true);
      assert.equal(await vis(p, '#vacBar .cfg'), false, w + ': Manutenção sem ⚙ na barra');
      console.log(`ok ${w} px: barra única (${Math.round(bx.bar.height)} px), ${hv.n} horas inteiras visíveis, hora com ${hv.alt} px${w < 400 ? ', acumulado no topo da grade' : ', coluna ACUM.'}`);
      await c.close();
    }
    assert.deepEqual(externos, [], 'nenhum pedido externo'); assert.deepEqual(erros, [], 'sem erro de página');
    console.log('linha-barra-unica: tudo certo');
  } catch (e) { console.error(e); process.exitCode = 1; } finally { if (browser) await browser.close(); srv.close(); }
})();
