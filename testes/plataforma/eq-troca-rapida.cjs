// Plataforma 3.1.3 · EQ-TROCA (relato do responsável, 01/12/2026): na aba Equipamentos, trocar de equipamento dava sensação de travamento e de
// clique perdido. Causa: a cada clique o menu recontava as OS atrasadas consultando "hoje" uma vez por OS, e cada "hoje" relia o cadastro inteiro
// para achar o fuso da planta. Prova: (1) "hoje" continua no fuso da planta e acompanha a mudança do cadastro (cache sem resultado velho);
// (2) com muitas OS abertas, a troca consulta "hoje" poucas vezes, não uma por OS; (3) o item clicado fica destacado na hora, antes da ficha
// trocar; (4) no celular, a lista mantém a posição de rolagem. Demonstração, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const abrir = async (w, h) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(), erros = [];
      p.on('pageerror', e => erros.push(e.message)); await p.clock.setFixedTime(new Date('2026-11-27T20:00:00Z'));   /* 17h em São Paulo, 28/11 05h em Tóquio */
      await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip?rota=%23aba%3Dequip');
      const fr = p.locator('iframe[title="Módulo Equipamentos"]'), f = await (await fr.elementHandle({ timeout: 60000 })).contentFrame();
      await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await f.waitForSelector('[data-eq]');
      return { ctx, p, f, erros };
    };
    // 1) "hoje" no fuso da planta, acompanhando o cadastro
    { const { ctx, f, erros } = await abrir(1440, 900);
      /* a demonstração não grava vac.cadastros: o cadastro lido (vacCad) é trocado entre uma tarefa e outra, como depois de o Portal mudar o fuso */
      const r = await f.evaluate(async () => { const old = window.vacCad, C = JSON.parse(JSON.stringify(old() || {})); window.vacCad = function () { return JSON.parse(JSON.stringify(C)); }; Object.assign(window.vacCad, old);
        const por = async tz => { await new Promise(r => setTimeout(r, 0)); C.parametros = { ...(C.parametros || {}), fusoHorario: tz }; return [vacHoje(), vacFuso(), vacAgora().getHours()]; };
        try { return { tokyo: await por('Asia/Tokyo'), sp: await por('America/Sao_Paulo'), tokyo2: await por('Asia/Tokyo'), invalido: await por('Fuso/Inexistente') }; } finally { window.vacCad = old; } });
      assert.deepEqual(r.tokyo, ['2026-11-28', 'Asia/Tokyo', 5], 'fuso de Tóquio: ' + JSON.stringify(r.tokyo));
      assert.deepEqual(r.sp, ['2026-11-27', 'America/Sao_Paulo', 17], 'fuso de São Paulo, depois de mudar o cadastro: ' + JSON.stringify(r.sp));
      assert.deepEqual(r.tokyo2, r.tokyo, 'voltar ao fuso anterior dá o mesmo resultado');
      assert.equal(r.invalido[1], '', 'fuso inválido: fuso do navegador, como antes');
      assert.deepEqual(erros, []);
      console.log('ok "hoje" segue o fuso da planta e acompanha a mudança do cadastro');
      await ctx.close(); }
    // 2) e 3) muitas OS abertas: poucas consultas a "hoje" por troca; destaque imediato
    { const { ctx, f, erros } = await abrir(1440, 900);
      await f.evaluate(() => { const E = [...document.querySelectorAll('[data-eq]')].map(x => x.dataset.eq), os = Store.data.os, base = os[0];
        for (let i = 0; i < 2000; i++) os.push({ ...base, id: 'OS-T' + i, equipamento: E[i % E.length], status: OS_ABERTA[0], programadaPara: '2026-10-0' + (1 + i % 9) });
        window.__n = 0; const o = window.vacHoje; window.vacHoje = function () { __n++; return o.apply(this, arguments); }; });
      const ids = await f.$$eval('[data-eq]', L => L.map(x => x.dataset.eq)), alvo = ids[Math.floor(ids.length / 2)];
      const r = await f.evaluate(a => { __n = 0; const el = document.querySelector(`[data-eq="${a}"]`); el.click(); const na = document.querySelector('.eqi.on')?.dataset.eq; return { na }; }, alvo);
      assert.equal(r.na, alvo, 'o item clicado fica destacado na hora, antes de a ficha trocar');
      await f.waitForFunction(a => document.querySelector('.ficha h2')?.textContent.includes(a) && document.querySelector('.eqi.on')?.dataset.eq === a, alvo, { timeout: 30000 });
      const n = await f.evaluate(() => __n);
      assert.ok(n <= 20, `troca com 2000 OS abertas consulta "hoje" ${n} vez(es); antes era uma por OS`);
      const at = await f.evaluate(() => +(document.querySelector('#nav [data-t="os"] .cnt')?.textContent || 0));
      const esperado = await f.evaluate(() => { const h = vacHoje(); return Store.data.os.filter(o => OS_ABERTA.includes(o.status) && o.programadaPara && o.programadaPara < h).length; });
      assert.equal(at, esperado, 'contador de OS atrasadas igual ao de antes');
      assert.deepEqual(erros, []);
      console.log(`ok 2000 OS abertas: troca destaca na hora e consulta "hoje" ${n} vez(es); contador de atrasadas ${at}`);
      await ctx.close(); }
    // 4) celular: a lista mantém a posição de rolagem
    { const { ctx, f, erros } = await abrir(390, 844);
      const alvo = await f.$$eval('[data-eq]', L => L[L.length - 1].dataset.eq);
      /* rola e confirma no mesmo elemento: se a primeira montagem redesenhar a lista logo depois do "pronto" (CI da main, 18/12/2026: leu 0), rola de novo;
         só segue quando a mesma lista continua rolada na leitura seguinte. Lista que não rola não passa daqui (30 s) */
      const rolou = await f.waitForFunction(() => { const l = document.querySelector('.card.lista'); if (!l) return false; if (l.scrollTop > 0 && l === window.__lst) return true; window.__lst = l; l.scrollTop = l.scrollHeight; return false; }, null, { timeout: 30000, polling: 300 }).then(() => true, () => false);
      const antes = await f.evaluate(() => document.querySelector('.card.lista').scrollTop);
      assert.ok(rolou && antes > 0, 'a lista rola no celular');
      await f.click(`[data-eq="${alvo}"]`);
      await f.waitForFunction(a => document.querySelector('.ficha h2')?.textContent.includes(a), alvo, { timeout: 30000 }); await f.waitForTimeout(300);
      const depois = await f.evaluate(() => document.querySelector('.card.lista').scrollTop);
      assert.ok(Math.abs(depois - antes) <= 2, `lista mantém a rolagem (${antes} → ${depois})`);
      assert.deepEqual(erros, []);
      console.log(`ok celular: lista mantém a rolagem (${antes} → ${depois})`);
      await ctx.close(); }
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
