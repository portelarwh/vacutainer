// Juiz do #396 (23/12/2026): "criar ação" e "abrir OS" vindos de outra página, com a pasta já lembrada e a leitura da base do destino lenta.
// O formulário abre logo (antes da leitura terminar), um só, e o que foi digitado nele continua quando a leitura termina. Na 3.2.185 sem a
// correção, a entrada só lia o endereço depois de ler a base e a casca não entregava: 6 s de leitura = formulário em 6,3 s. Pasta fictícia (OPFS).
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const LENTO = 6000;
(async () => {
  await duas('perdas', 'Módulo Waste', async (A) => {
    const { p } = A, falhas = [], caso = async (n, fn) => { try { await fn(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message.slice(0, 600)); } };
    // a leitura da base do destino (no quadro do módulo) demora LENTO ms
    await p.addInitScript(() => { const g = FileSystemFileHandle.prototype.getFile; FileSystemFileHandle.prototype.getFile = async function (...a) { try { const n = top.__lento && top.__lento[this.name]; if (n && self !== top) await new Promise(r => setTimeout(r, n)); } catch (e) { } return g.apply(this, a); }; });
    const quadro = async tit => { const h = await p.locator('iframe[title="' + tit + '"]').elementHandle({ timeout: 60000 }); return h.contentFrame(); };
    const espera = async (fr, sel, ms) => { const t0 = Date.now(); await fr.waitForFunction(s => !!document.querySelector(s), sel, { timeout: ms }); return Date.now() - t0; };
    for (const [nome, arq, tit, sel, campo, href, volta] of [
      ['criar ação vinda do Waste', 'iniciativas-base.json', 'Módulo Iniciativas / Ações', '.mod-bg #aT', '.mod-bg #aD', q => q.evaluate(() => vacNovaAcaoHref({ titulo: 'Pasta lenta', origem: { tipo: 'waste', ref: 'ordem|1', resumo: 'waste · ordem 1' } })), '#/perdas'],
      ['abrir OS vinda do Waste', 'equipamentos-base.json', 'Módulo Equipamentos', '.mod-bg textarea', '.mod-bg textarea', q => q.evaluate(() => vacSysHref(systems().find(x => x.id === 'equip'), 'novaOS=' + encodeURIComponent(JSON.stringify({ titulo: 'OS pasta lenta' })))), '#/perdas']]) {
      await caso(nome + ': com a pasta lenta o formulário abre logo, um só, e o digitado continua', async () => {
        // "pasta já lembrada": o módulo de destino já foi aberto com a pasta; a casca recomeça e o quadro dele nasce de novo
        await p.evaluate(t => { location.hash = t; }, tit.includes('Inic') ? '#/inic' : '#/equip'); const fd = await require('./quadro-pronto.cjs')(p, tit); await fd.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await p.waitForTimeout(1500);
        await p.evaluate(() => { location.hash = '#/perdas'; }); await p.reload(); const fw0 = await require('./quadro-pronto.cjs')(p, 'Módulo Waste'); await fw0.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
        await p.evaluate(([a, ms]) => { window.__lento = { [a]: ms }; }, [arq, LENTO]);
        const fw = await quadro('Módulo Waste'), h = await href(fw); await fw.evaluate(h => window.open(h, '_blank', 'noopener'), h);
        const t0 = Date.now(); let fr = null; while (!fr && Date.now() - t0 < 20000) { try { fr = await quadro(tit); } catch (e) { } }
        const ms = await espera(fr, sel, 20000).catch(() => -1); const total = Date.now() - t0;
        assert.ok(ms >= 0, 'o formulário não abriu em 20 s'); assert.ok(total < LENTO - 1500, `o formulário esperou a leitura da pasta: ${total} ms`);
        await fr.evaluate(c => { document.querySelector(c).value = 'digitado com a pasta lenta'; }, campo);
        await p.waitForTimeout(LENTO + 2500);   // a leitura termina
        assert.equal(await fr.evaluate(() => document.querySelectorAll('.mod-bg').length), 1, 'formulários abertos depois da leitura');
        assert.equal(await fr.evaluate(c => document.querySelector(c)?.value, campo), 'digitado com a pasta lenta', 'o digitado sumiu quando a leitura terminou');
        await p.evaluate(() => { window.__lento = null; }); await fr.evaluate(() => document.querySelectorAll('.mod-bg [data-x]').forEach(b => b.click()));
        await p.evaluate(v => { location.hash = v; }, volta); await require('./quadro-pronto.cjs')(p, 'Módulo Waste');
      });
    }
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok nova-pasta-lenta');
  }, ['A']);
})().catch(e => { console.error(e); process.exit(1); });
