// Linha no celular 2.46.0 (plataforma 3.2.178, LINHA-INICIO, pedido do responsável em 23/12/2026): "Faça a primeira página caber sem rolagem.
// Deixe a informação da versão dentro de uma pílula no canto superior. Ao clicar na versão pode mostrar mais detalhes."
// Prova: (1) a tela inicial cabe sem rolagem em 360×640, 390×664, 390×844 e 412×915, com cadastro, cartão do Dia, turno aberto, atendimento
// atrasado, 5 módulos (com o Cadastro, Entrega 5a), Dados e envio e "Abrir direto", e também sem cadastro (página publicada), com a letra do sistema e com a DejaVu do CI;
// alvos ≥ 48 px e texto ≥ 12 px; (2) a versão fica numa pílula no canto superior direito do cabeçalho (12 px semibold, números tabulares,
// contraste ≥ 4,5:1, toque de 44 px); (3) o toque abre "Sobre a versão" só com o que existe, e o Voltar do Android fecha; (4) na página publicada,
// Verificar agora diz se está em dia, marca a pílula quando há versão nova sem recarregar, e sem internet diz que não dá para verificar; só
// "Atualizar agora" recarrega; no Linha.html por arquivo, diz que a versão nova vem num arquivo novo; (5) com 320 px, letra a 130% ou tela
// deitada a página pode rolar, mas nada é cortado. Dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const VERSAO = String(html).match(/const VERSAO='(\d+\.\d+\.\d+)',K='linha\.modulo'/)[1];
const TAM = [[360, 640], [390, 664], [390, 844], [412, 915]];
const SEMENTE = {
  'mt.turnos': JSON.stringify([{ id: 't1', data: '2026-11-20', fechado: false, slots: Array.from({ length: 8 }, (_, i) => ({ de: String(6 + i).padStart(2, '0') + ':00', ate: String(7 + i).padStart(2, '0') + ':00', real: i < 3 ? 40 : null })) }]),
  'mm.atend': JSON.stringify([{ id: 'a1', sit: 'pendente', ini: '2026-11-19T08:00:00-03:00', criadoEm: '2026-11-19T08:00:00-03:00' }]),
  'linha.dia': JSON.stringify({ dia: '2026-11-20' }), 'linha.instalado': '1',
  'linha.eu.depois': '1' // "Quem usa este celular?" respondida com Agora não (com pessoa: linha-inicio-perfil)
};
const DEJAVU = ':root{--f:"DejaVu Sans",sans-serif!important}';
// tela inicial: altura, alvos, letra e nada cortado (overflow escondendo conteúdo, reticências, rolagem lateral)
const medir = () => {
  const vl = document.getElementById('vl'), q = s => [...vl.querySelectorAll(s)].filter(e => e.offsetParent), r = [];
  const corte = [...vl.querySelectorAll('*')].filter(e => { if (!e.offsetParent) return false; const c = getComputedStyle(e);
    return (c.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1) || (c.overflowY !== 'visible' && e.scrollHeight > e.clientHeight + 1) || (c.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) || (c.webkitLineClamp && c.webkitLineClamp !== 'none'); })
    .map(e => (e.id || e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 30));
  const alvos = q('button,.lembra').map(e => [e.id || e.dataset.m || e.className, Math.round(e.getBoundingClientRect().height)]).filter(([n, h]) => n !== 'ver' && h < 48);
  const letra = []; const tw = document.createTreeWalker(vl, NodeFilter.SHOW_TEXT); while (tw.nextNode()) { const n = tw.currentNode, p = n.parentElement; if (!n.textContent.trim() || !p.offsetParent) continue; const fs = parseFloat(getComputedStyle(p).fontSize); if (fs < 12) letra.push(n.textContent.trim().slice(0, 20) + ' ' + fs); }
  const esc = ['html', 'body'].map(s => getComputedStyle(document.querySelector(s))).concat([getComputedStyle(vl)]).some(c => c.overflowY === 'hidden' || c.overflowX === 'hidden');
  return { alt: document.documentElement.scrollHeight, tela: innerHeight, lat: document.documentElement.scrollWidth - innerWidth, corte, alvos, letra, esc, mods: vl.querySelectorAll('[data-m]').length, dia: !!document.getElementById('dia'), dados: !!document.getElementById('dados'), lem: !!document.getElementById('lem'), op: (vl.querySelector('[data-m="op"] span') || {}).textContent || '', man: (vl.querySelector('[data-m="man"] span') || {}).textContent || '', semcad: !!document.getElementById('semcad'), rod: !!vl.querySelector('.rod') };
};
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'linha-inicio-'));
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), dir], { stdio: 'pipe' });
  let app = '', versaoSite = JSON.parse(fs.readFileSync(path.join(dir, 'versao.json'), 'utf8'));
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u.startsWith('/Linha')) { r.setHeader('Content-Type', 'text/html; charset=utf-8'); return r.end(app); }
    if (u === '/site/versao.json') { r.setHeader('Content-Type', 'application/json'); return r.end(JSON.stringify(versaoSite)); }
    if (u.startsWith('/site/')) { const f = path.join(dir, u === '/site/' ? 'index.html' : u.slice(6)); if (f.startsWith(dir) && fs.existsSync(f)) { r.setHeader('Content-Type', f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream'); return r.end(fs.readFileSync(f)); } r.statusCode = 404; return r.end(); }
    r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html);
  });
  let browser; const erros = [], externos = [], falhas = [];
  const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message.slice(0, 900)); } };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port;
    // o Linha.html com cadastro, gerado pela Administração
    { const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
      page.on('pageerror', e => erros.push('plataforma: ' + e.message)); await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
      await page.goto(base + '/?demo=1#/portal'); const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
      await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 60000 });
      await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#linhaGerar');
      const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]); app = fs.readFileSync(await dl.path(), 'utf8'); await ctx.close(); }
    const meta = JSON.parse(app.match(/const VAC_MODS=\/\*MODS\*\/([\s\S]*?)\/\*MODS\*\//)[1]).meta;
    assert.match(String(meta.versao), /^\d+\.\d+\.\d+$/, 'o Linha.html leva a versão da plataforma');
    const celular = async (w, h, o = {}) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: o.dpr || 1, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', serviceWorkers: 'block' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.clock.install({ time: new Date('2026-11-20T10:20:00-03:00') });
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message));
      await p.addInitScript(([s, css]) => { if (!sessionStorage.getItem('sem')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('sem', '1'); }
        if (css) addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }); }, [o.semente || SEMENTE, o.css || '']);
      await p.goto(base + (o.url || '/Linha.html')); await p.waitForSelector('#vl .cab'); await p.waitForTimeout(300);
      if (o.zoom) { await p.evaluate(z => { document.documentElement.style.zoom = z; }, o.zoom); await p.waitForTimeout(100); }
      return { ctx, p };
    };

    for (const [rot, css] of [['letra do sistema', ''], ['DejaVu Sans (CI)', DEJAVU]]) {
      await caso(`cabe sem rolagem com cadastro, Dia, turno aberto, atendimento atrasado e 5 módulos (${rot})`, async () => {
        for (const [w, h, dpr] of [...TAM, [360, 640, 2]]) { const { ctx, p } = await celular(w, h, { css, dpr }); const m = await p.evaluate(medir);
          // o título fica em uma linha, com folga para a letra de outro aparelho (no CI a DejaVu quebrava em 2 linhas a 1 px do limite)
          const ti = await p.evaluate(() => { const h = document.querySelector('header.cab h1'), r = document.createRange(); r.selectNodeContents(h);
            return { linhas: Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)), folga: Math.floor(h.clientWidth - r.getBoundingClientRect().width) }; });
          await ctx.close();
          const t = `${w}×${h}${dpr ? ' DPR ' + dpr : ''}`;
          assert.equal(ti.linhas, 1, t + ' título em uma linha'); assert.ok(ti.folga >= 10, t + ' folga do título ' + ti.folga + ' px');
          assert.equal(m.mods, 5, t + ' 5 módulos'); assert.ok(m.dia && m.dados && m.lem, t + ' Dia, Dados e envio e Abrir direto');
          assert.match(m.op, /Turno aberto · 3 de 8 horas/, t + ' turno aberto'); assert.match(m.man, /1 para fechar · 1 atrasado/, t + ' atendimento atrasado');
          assert.ok(m.alt <= m.tela, `${t}: rola ${m.alt - m.tela} px`); assert.equal(m.lat, 0, t + ' sem rolagem lateral');
          assert.deepEqual(m.corte, [], t + ' nada cortado'); assert.deepEqual(m.alvos, [], t + ' alvos ≥ 48 px'); assert.deepEqual(m.letra, [], t + ' texto ≥ 12 px');
          assert.equal(m.esc, false, t + ' sem overflow hidden na página'); assert.equal(m.rod, false, t + ' a versão saiu do rodapé'); }
      });
      await caso(`cabe sem rolagem sem cadastro, na página publicada (${rot})`, async () => {
        for (const [w, h] of TAM) { const { ctx, p } = await celular(w, h, { css, url: '/site/', semente: { 'linha.instalado': '1' } }); const m = await p.evaluate(medir); await ctx.close();
          const t = `${w}×${h}`; assert.ok(m.semcad, t + ' aviso de sem cadastro'); assert.ok(m.alt <= m.tela, `${t}: rola ${m.alt - m.tela} px`);
          assert.equal(m.lat, 0, t + ' sem rolagem lateral'); assert.deepEqual(m.corte, [], t + ' nada cortado'); assert.deepEqual(m.alvos, [], t + ' alvos ≥ 48 px'); assert.deepEqual(m.letra, [], t + ' texto ≥ 12 px'); }
      });
    }

    await caso('um aviso só (Drive desligado ou fila de PDFs) não faz rolar em 360×640, com a letra do sistema e com DejaVu', async () => {
      for (const css of ['', DEJAVU]) for (const qual of ['drive', 'fila']) {
        const { ctx, p } = await celular(360, 640, { css, semente: qual === 'drive' ? { ...SEMENTE, 'linha.bk': JSON.stringify({ ok: '2026-11-19' }) } : SEMENTE });
        if (qual === 'fila') await p.evaluate(() => { const fa = document.getElementById('filaAlerta'); fa.textContent = '51 PDF(s) esperando envio ao Drive, 51 há mais de 30 dias. Veja em Dados e envio.'; fa.hidden = false; });   // o texto mais longo do filaAlerta
        else await p.locator('#bkAviso').waitFor();
        const m = await p.evaluate(medir);
        if (qual === 'drive' && !css) {   // no menu a forma curta; em Configurar backup, o texto completo (QR privado)
          assert.equal(await p.locator('#bkAviso').innerText(), 'Backup do Drive desligado. Receba o QR privado ou abra Dados e envio.');
          await p.click('#dados'); await p.click('#bkCfg'); await p.locator('#bkLocal').waitFor();
          assert.match(await p.locator('#bkLocal').innerText(), /^Backup do Drive desligado\. Este aparelho já enviou arquivos, mas não tem configuração salva\. Receba o QR privado/);
        }
        await ctx.close(); const t = (css ? 'DejaVu ' : 'sistema ') + qual;
        assert.ok(m.alt <= m.tela, `${t}: rola ${m.alt - m.tela} px`); assert.deepEqual(m.corte, [], t + ' nada cortado');
      }
    });
    await caso('pílula da versão no canto superior direito: 12 px semibold, números tabulares, contraste ≥ 4,5:1, toque de 44 px', async () => {
      const { ctx, p } = await celular(390, 844);
      const v = await p.evaluate(() => { const b = document.getElementById('ver'), cab = document.querySelector('.cab'), c = getComputedStyle(b), a = getComputedStyle(b, '::after'), r = b.getBoundingClientRect(), rc = cab.getBoundingClientRect();
        return { txt: b.textContent.trim(), dentro: cab.contains(b), dir: Math.round(rc.right - r.right), topo: Math.round(r.top - rc.top), alt: rc.height, fs: c.fontSize, fw: c.fontWeight, num: c.fontVariantNumeric, raio: parseFloat(c.borderTopLeftRadius), borda: c.borderTopWidth, cor: c.color, fundo: c.backgroundColor, toqueA: parseFloat(a.height), toqueL: r.width + parseFloat(a.left) * -1 + parseFloat(a.right) * -1, aria: b.getAttribute('aria-label'), nova: b.classList.contains('nova') }; });
      await ctx.close();
      assert.equal(v.txt, 'v' + VERSAO); assert.ok(v.dentro, 'no cabeçalho'); assert.ok(v.dir <= 20 && v.topo <= v.alt / 2, 'canto superior direito: ' + JSON.stringify(v));
      assert.equal(v.fs, '12px'); assert.equal(v.fw, '600'); assert.match(v.num, /tabular-nums/); assert.ok(v.raio >= 999); assert.equal(v.borda, '1px');
      assert.ok(v.toqueA >= 44 && v.toqueL >= 44, 'área de toque ' + v.toqueA + '×' + v.toqueL);
      // contraste: o texto sobre o fundo translúcido da pílula, no ponto mais claro do degradê do cabeçalho (#044ED7)
      const rgba = s => s.match(/[\d.]+/g).map(Number), [fr, fg, fb, fa = 1] = rgba(v.fundo), claro = [4, 78, 215], fundo = claro.map((x, i) => x * (1 - fa) + [fr, fg, fb][i] * fa);
      const L1 = lum(rgba(v.cor).slice(0, 3)), L2 = lum(fundo), ct = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      assert.ok(ct >= 4.5, 'contraste ' + ct.toFixed(2)); assert.match(v.aria, new RegExp('Versão ' + VERSAO.replace(/\./g, '\\.'))); assert.equal(v.nova, false);
    });

    await caso('"Sobre a versão" no Linha.html por arquivo: só o que existe, sem Verificar; Fechar e Voltar do Android fecham', async () => {
      const { ctx, p } = await celular(390, 844); await p.click('#ver'); await p.locator('#bkm #verT').waitFor();
      const L = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#bkm .vinfo > div')].map(d => [d.querySelector('dt').textContent, d.querySelector('dd').textContent])));
      assert.equal(L['Linha no celular'], VERSAO); assert.match(L['Plataforma'], new RegExp('^' + meta.versao.replace(/\./g, '\\.') + ' · arquivo gerado em \\d\\d/\\d\\d/\\d{4} \\d\\d:\\d\\d$'));
      assert.match(L['Cadastro'], /^\d\d\/\d\d\/\d{4} · rev \d+$/); assert.ok(!('Modelos do checklist' in L) && !('Última verificação' in L), 'o que não existe não aparece: ' + JSON.stringify(L));
      assert.ok(!Object.values(L).some(x => /^0$|rev 0$|NaN|undefined|null/.test(x)), 'ausência não vira zero');
      const t = await p.locator('#bkm').innerText(); assert.match(t, /Os dados ficam neste celular/); assert.match(t, /arquivo gerado pela plataforma: a versão nova vem num arquivo novo/);
      assert.equal(await p.locator('#verChk').count(), 0, 'sem Verificar no arquivo');
      await p.click('#verFecha'); assert.equal(await p.locator('#bkm').count(), 0, 'Fechar fecha');
      await p.click('#ver'); await p.locator('#bkm #verT').waitFor(); await p.waitForTimeout(200);
      await p.evaluate(() => history.back()); await p.waitForTimeout(500);
      assert.equal(await p.locator('#bkm').count(), 0, 'Voltar fecha a folha'); assert.equal(await p.locator('#vl .mods2').count(), 1, 'e fica no menu');
      await ctx.close();
    });

    await caso('página publicada: Verificar agora (em dia, versão nova sem recarregar, sem internet) e só Atualizar agora recarrega', async () => {
      const { ctx, p } = await celular(390, 844, { url: '/site/', semente: { 'linha.instalado': '1' } });
      await p.evaluate(() => { window.__fica = 1; });
      await p.click('#ver'); await p.locator('#bkm #verChk').waitFor(); await p.click('#verChk');
      await p.locator('#verMsg', { hasText: 'Você já está na versão mais nova.' }).waitFor();
      let L = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#bkm .vinfo > div')].map(d => [d.querySelector('dt').textContent, d.querySelector('dd').textContent])));
      assert.match(L['Plataforma'], / · publicada em \d\d\/\d\d\/\d{4}$/); assert.equal(L['Cadastro'], 'ainda não recebido'); assert.match(L['Última verificação'], / · em dia$/);
      const [a, b, c] = versaoSite.versao.split('.').map(Number); versaoSite = { versao: `${a}.${b}.${c + 1}`, geradoEm: '2026-11-21T09:00:00.000Z' };
      await p.click('#verChk'); await p.locator('#verMsg', { hasText: 'Há versão nova: ' + versaoSite.versao }).waitFor();
      assert.equal(await p.evaluate(() => window.__fica), 1, 'verificar não recarrega');
      const pv = await p.evaluate(() => { const b = document.getElementById('ver'); return { nova: b.classList.contains('nova'), aria: b.getAttribute('aria-label'), ponto: getComputedStyle(b, '::before').content }; });
      assert.ok(pv.nova && /há versão nova/.test(pv.aria) && pv.ponto !== 'none', 'pílula com ponto e texto acessível: ' + JSON.stringify(pv));
      assert.match(await p.locator('#bkm').innerText(), /Versão nova \d+\.\d+\.\d+, publicada em 21\/11\/2026\. Atualizar recarrega o app; os dados deste celular continuam\./);
      await ctx.setOffline(true); await p.click('#verChk'); await p.locator('#verMsg', { hasText: 'Sem internet agora: não dá para verificar.' }).waitFor();
      assert.equal(await p.evaluate(() => window.__fica), 1); await ctx.setOffline(false);
      await p.click('#verFecha'); await p.reload(); await p.waitForSelector('#ver');
      assert.ok(await p.evaluate(() => document.getElementById('ver').classList.contains('nova')), 'o ponto continua depois de reabrir');
      await p.evaluate(() => { window.__fica = 1; }); await p.click('#ver'); await p.locator('#verAtu').waitFor();
      await Promise.all([p.waitForEvent('load'), p.click('#verAtu')]); await p.waitForSelector('#ver');
      assert.equal(await p.evaluate(() => window.__fica), undefined, 'Atualizar agora recarrega');
      await ctx.close();
    });

    await caso('320 px, letra a 130% e tela deitada: pode rolar, nada cortado', async () => {
      for (const [w, h, o, rot] of [[320, 640, {}, '320 px'], [390, 844, { zoom: '1.3' }, 'letra a 130%'], [844, 390, {}, 'deitada'], [360, 640, { zoom: '1.3', css: DEJAVU }, 'letra a 130% com DejaVu']]) {
        const { ctx, p } = await celular(w, h, o); const m = await p.evaluate(medir); await ctx.close();
        assert.deepEqual(m.corte, [], rot + ' nada cortado'); assert.ok(m.lat <= 0, rot + ' sem rolagem lateral ' + m.lat); assert.equal(m.esc, false, rot + ' a página rola (sem overflow hidden)');
        assert.equal(m.mods, 5, rot + ' todos os módulos'); assert.ok(m.dia && m.dados && m.lem, rot + ' tudo aparece');
      }
    });

    assert.deepEqual(erros, [], 'erro de JavaScript'); assert.deepEqual(externos, [], 'pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  if (falhas.length) { console.error(falhas.length + ' falha(s):\n' + falhas.join('\n')); process.exit(1); } else console.log('ok linha-inicio');
})().catch(e => { console.error(e); process.exit(1); });
