// TROCA-FORM-FUNDO: formulário digitado e não salvo num módulo que ficou em segundo plano. O Trocar pasta avisa antes de abrir o seletor e o texto continua lá;
// painel aberto sem nada digitado, formulário fechado ou salvo não dão aviso. Dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), quadro = require('./quadro-pronto.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 500)); } };
(async () => {
  await abrir('equip?tab=os', 'Módulo Equipamentos', async (f, p, erros) => {
    await p.evaluate(() => { window.__pick = 0; window.showDirectoryPicker = async () => { window.__pick++; throw new DOMException('cancelado', 'AbortError'); }; });
    const vai = async (rota, titulo) => { await p.evaluate(r => { location.hash = '#/' + r; }, rota); const q = await quadro(p, titulo); await q.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await p.waitForTimeout(1500); return q; };
    const troca = async () => { const n = await p.evaluate(() => window.__pick); await p.locator('.heading-actions [data-act="connect"]').click(); const d = p.locator('.pend-dialog').first(); let r; for (let i = 0; i < 60 && !r; i++) { if (await d.count()) r = await d.innerText(); else if (await p.evaluate(() => window.__pick) > n) r = 'seletor'; else await p.waitForTimeout(100); }
      if (r !== 'seletor' && r) await p.locator('.pend-dialog button', { hasText: 'Voltar' }).first().click(); return r; };
    const abre = () => f.evaluate(() => { document.querySelector('#btNovaOS').click(); }), campo = f.locator('.mod-bg textarea').first(), fecha = () => f.evaluate(() => { document.querySelectorAll('.mod-bg').forEach(e => e.remove()); });
    const vaiEq = async () => { await vai('equip?tab=os', 'Módulo Equipamentos'); };
    await p.waitForTimeout(1500);
    await caso('nada digitado: painel aberto no fundo não dá aviso', async () => { await abre(); await campo.waitFor(); await vai('inic', 'Módulo Iniciativas / Ações'); assert.equal(await troca(), 'seletor'); });
    await caso('digitado no fundo: avisa com o nome do módulo, não abre o seletor, e o texto continua', async () => { await vaiEq(); await campo.fill('Texto fictício não salvo'); await vai('inic', 'Módulo Iniciativas / Ações'); const r = await troca(); assert.notEqual(r, 'seletor', 'o seletor abriu sem aviso'); assert.match(r, /Equipamentos/); assert.match(r, /formulário aberto/); await vaiEq(); assert.equal(await campo.inputValue(), 'Texto fictício não salvo'); });
    await caso('digitado com o módulo na tela: continua avisando', async () => { assert.match(String(await troca()), /formulário aberto/); });
    await caso('formulário escondido pela própria página não conta', async () => { await f.evaluate(() => { document.querySelector('.mod-bg').style.display = 'none'; }); assert.equal(await troca(), 'seletor'); await vai('inic', 'Módulo Iniciativas / Ações'); assert.equal(await troca(), 'seletor'); });
    await caso('formulário fechado: sem aviso no fundo', async () => { await vaiEq(); await fecha(); await abre(); await campo.fill('outro'); await fecha(); await vai('inic', 'Módulo Iniciativas / Ações'); assert.equal(await troca(), 'seletor'); });
    await caso('formulário salvo de verdade: sem aviso no fundo', async () => { await vaiEq(); await abre(); await f.evaluate(() => { const g = i => document.querySelector('.mod-bg #' + i), e = g('oEq'); if (e.tagName === 'SELECT') e.value = [...e.options].find(o => o.value).value; else e.value = eqs()[0].id; for (const x of [e, g('oT')]) { if (x !== e) x.value = 'OS fictícia salva'; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); } });
      assert.equal(await f.evaluate(() => vacPagina.formularioAberto()), true); await f.locator('.mod-bg button.pri').last().click(); await f.waitForFunction(() => !document.querySelector('.mod-bg') && !Store.queue.length && !Store.saving && Store.data.os.some(o => JSON.stringify(o).includes('OS fictícia salva')), null, { timeout: 20000 }); await vai('inic', 'Módulo Iniciativas / Ações'); assert.equal(await troca(), 'seletor'); });
    await caso('sem erros na página', async () => { assert.deepEqual(erros, []); });
  });
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok troca-form-fundo');
})().catch(e => { console.error('FALHA troca-form-fundo:', e.message); process.exit(1); });
