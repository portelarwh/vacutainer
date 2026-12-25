// FOCO-SEM-ID · a pasta reconecta com o cursor num campo sem id nem data-*: o cursor volta ao mesmo campo, achado pelo rótulo e pela posição, e as teclas seguintes entram nele.
// Se a lista de campos iguais mudou de tamanho, o cursor não vai para outro campo. Varre todas as abas de Produção, Paradas, Equipamentos, Linha 360° e Iniciativas. Dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 400)); } };
const MODS = [['oee', 'Módulo Produção'], ['paradas', 'Módulo Paradas'], ['equip', 'Módulo Equipamentos'], ['linha', 'Módulo Linha 360°'], ['inic', 'Módulo Iniciativas / Ações']];
(async () => { for (const [rota, titulo] of MODS) await abrir(rota, titulo, async (f, p, erros) => {
  await p.waitForTimeout(2500);
  await f.evaluate(() => {
    window.__sem = () => [...document.querySelectorAll('#main input,#main select,#main textarea')].filter(e => e.offsetParent && !e.disabled && e.type !== 'hidden' && e.type !== 'file' && !e.id && ![...e.attributes].some(a => /^data-/.test(a.name) && !/^data-(vdf|mexeu|vac)/.test(a.name)));
    window.__troca = async r => { const v = document.activeElement, c = await parent.vacAppHost.safeFolder(r), t = document.querySelector('#main').firstElementChild; await vacPagina.conectar(c); for (let i = 0; i < 60 && t && t.isConnected; i++) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 250)); return !v.isConnected; };
  });
  const abas = await f.evaluate(() => vacPagina.abas().map(a => a.id)); let vistos = 0;
  const um = async (nome, i) => caso(rota + ', ' + nome + ', campo sem id ' + (i + 1), async () => {
    const n = await f.evaluate(i => { const L = __sem(); L[i].focus({ preventScroll: true }); try { if (L[i].value && L[i].setSelectionRange) L[i].setSelectionRange(1, 1); } catch (e) { } window.__c = (() => { try { return L[i].selectionStart; } catch (e) { return null; } })(); return document.activeElement === L[i] ? L.length : 0; }, i);
    if (!n) return; await f.evaluate(r => __troca(r), rota); const d = await f.evaluate(() => { const L = __sem(), a = document.activeElement; let c = null; try { c = a.selectionStart; } catch (e) { } return [L.length, L.indexOf(a), c, __c]; });
    if (d[0] === n) { vistos++; assert.equal(d[1], i, 'o cursor saiu do campo'); assert.equal(d[2], d[3], 'posição do cursor'); }
  });
  for (const aba of abas) { if (/import|config/.test(aba)) continue; await p.evaluate(h => { location.hash = h; }, '#/' + rota + '?tab=' + aba); await f.waitForFunction(a => vacPagina.aba() === a, aba, { timeout: 15000 }).catch(() => { }); await p.waitForTimeout(900); const n = Math.min(4, await f.evaluate(() => __sem().length)); for (let i = 0; i < n; i++) await um('aba ' + aba, i); }
  /* campos iguais postos na tela: cada um volta ao seu; e, se a lista mudou, nenhum outro recebe o cursor */
  await f.evaluate(r => { window.__campos = n => Array.from({ length: n }, (_, i) => '<label>Medida <input value="v' + i + '"></label>').join('') + '<label>Outro <input value="z"></label>'; window.__n = 3; const m = document.querySelector('#main'), pai = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    Object.defineProperty(m, 'innerHTML', { configurable: true, get() { return pai.get.call(this); }, set(v) { pai.set.call(this, v + '<div class="card" id="cxTeste">' + __campos(__n) + '</div>'); } }); }, rota);
  await f.evaluate(r => __troca(r), rota); const foca = () => f.evaluate(() => { const e = document.querySelectorAll('#cxTeste input')[1]; e.focus({ preventScroll: true }); e.setSelectionRange(1, 1); }), onde = () => f.evaluate(() => [...document.querySelectorAll('#cxTeste input')].indexOf(document.activeElement));
  await caso(rota + ': o segundo de três campos iguais: o cursor volta a ele e a tecla entra', async () => { await foca(); assert.equal(await f.evaluate(r => __troca(r), rota), true, 'a tela não foi redesenhada'); assert.equal(await onde(), 1); await p.keyboard.type('X'); assert.equal(await f.evaluate(() => document.querySelectorAll('#cxTeste input')[1].value), 'vX1'); });
  await caso(rota + ': a quantidade de campos iguais mudou: o cursor não vai para outro campo', async () => { await foca(); await f.evaluate(() => { __n = 2; }); await f.evaluate(r => __troca(r), rota); assert.equal(await onde(), -1); });
  await caso(rota + ': quem já foi para a casca não perde o foco', async () => { await foca(); const b = p.locator('nav[aria-label="Navegação principal"] button').first(); await b.focus(); await f.evaluate(r => __troca(r), rota); assert.equal(await b.evaluate(e => e === document.activeElement), true); });
  await caso(rota + ': sem erros na página (' + vistos + ' campos reais)', async () => assert.deepEqual(erros, []));
});
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok foco-sem-id');
})().catch(e => { console.error('FALHA foco-sem-id:', e.message); process.exit(1); });
