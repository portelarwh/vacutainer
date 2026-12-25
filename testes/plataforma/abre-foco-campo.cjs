// ABRE-FOCO-CAMPO (24/12/2026): em Paradas e em Iniciativas / Ações, a pasta conecta (ou a base é relida, ou a casca repõe a mesma aba) enquanto a pessoa
// digita: o foco, o texto e o cursor ficam no campo e as teclas seguintes entram nele. Quem está na casca não perde o foco. O mesmo no Equipamentos está
// em equip-foco-releitura. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\n+/g, ' ').slice(0, 500)); } };
const MODS = [['paradas', 'Módulo Paradas', 'paradas-base.json', 'eventos', '#fQ', () => { App.go('eventos'); }], ['inic', 'Módulo Iniciativas / Ações', 'iniciativas-base.json', 'acoes', '#fQ', () => { ir('acoes'); }]];
(async () => { for (const [rota, titulo, arq, aba, Q, vai] of MODS) await abrir(rota, titulo, async (f, p, erros) => {
  await f.waitForFunction(() => Store.dir && Store.perm && Store.baseFound && !Store.saving); await p.waitForTimeout(1200);
  await f.evaluate(() => { window.__quieto = async () => { do { await new Promise(r => setTimeout(r, 50)); } while (Store.saving || Store._lendoN); }; window.__marca = () => { window.__velho = document.querySelector('#main').firstElementChild; }; });
  const volta = () => f.evaluate(vai), marca = () => f.evaluate(() => __marca()), trocou = () => f.waitForFunction(() => !__velho.isConnected, null, { timeout: 15000 });
  const estado = () => f.evaluate(() => { const e = document.activeElement; return [e.id, e.value, e.selectionStart, e.selectionEnd]; });
  const MUDA = { arq }, FORMAS = {
    'a pasta conecta': () => f.evaluate(async r => { await vacPagina.conectar(await parent.vacAppHost.safeFolder(r)); }, rota),
    'a base é relida': () => f.evaluate(async ({ arq }) => { const h = await parent.fixtureDir.getFileHandle(arq), b = JSON.parse(await (await h.getFile()).text()); b.rev++; b.revId = 'outra-' + b.rev; const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); await vacAoVoltar(); await __quieto(); }, MUDA),
    'a casca repõe a mesma aba': () => f.evaluate(a => vacPagina.ir(a, '', null, { religou: true }), aba) };
  for (const [nome, fn] of Object.entries(FORMAS)) {
    await caso(titulo + ', ' + nome + ' com a busca em digitação: foco, texto e cursor ficam, e as teclas seguintes entram', async () => { await volta(); await f.locator(Q).click(); await p.keyboard.type('EQUIP'); await p.waitForTimeout(600); await f.evaluate(q => document.querySelector(q).setSelectionRange(2, 2), Q);
      await marca(); await fn(); await trocou(); await p.waitForTimeout(500); assert.deepEqual(await estado(), ['fQ', 'EQUIP', 2, 2]); await p.keyboard.type('xy'); await p.waitForTimeout(600); assert.equal(await f.locator(Q).inputValue(), 'EQxyUIP'); });
    await caso(titulo + ', ' + nome + ' logo depois de uma letra: a espera da busca não leva o cursor nem as letras seguintes', async () => { await volta(); await f.locator(Q).fill(''); await p.waitForTimeout(500); await f.locator(Q).click(); await p.keyboard.type('AB'); await marca(); await f.evaluate(() => { const q = document.querySelector('#fQ'); q.dispatchEvent(new Event('input', { bubbles: true })); }); await fn(); await trocou();
      await p.keyboard.type('CD'); await p.keyboard.press('Home'); await p.keyboard.type('z'); await p.waitForTimeout(900); assert.equal(await f.locator(Q).inputValue(), 'zABCD'); assert.equal((await estado())[0], 'fQ'); await f.locator(Q).fill(''); await p.waitForTimeout(500); });
    await caso(titulo + ', ' + nome + ': quem já foi para a casca não perde o foco', async () => { await volta(); await f.locator(Q).click(); const b = p.locator('nav[aria-label="Navegação principal"] button').first(); await b.focus(); await marca(); await fn(); await trocou(); await p.waitForTimeout(500); assert.equal(await b.evaluate(e => e === document.activeElement), true); }); }
  await caso(titulo + ', a pasta conecta com a página rolada: não rola', async () => { await volta(); await f.evaluate(q => document.querySelector(q).focus({ preventScroll: true }), Q); const y = () => p.evaluate(() => [scrollY, document.scrollingElement.scrollTop]).then(a => f.evaluate(() => scrollY).then(b => [...a, b])); await p.evaluate(() => scrollTo(0, 120)); await p.waitForTimeout(200); const y0 = await y(); await marca(); await FORMAS['a pasta conecta'](); await trocou(); await p.waitForTimeout(300); assert.deepEqual(await y(), y0); });
  if (rota === 'inic') for (const nome of ['a pasta conecta', 'a base é relida']) await caso(titulo + ', ' + nome + ' com uma anotação digitada e não salva: texto, foco e cursor ficam', async () => { await f.evaluate(() => { App.euVis = 'caixa'; ir('eu'); }); const c = f.locator('#cxTxt'); await c.click(); await c.fill(''); await p.keyboard.type('Ligar para a manutencao'); await f.evaluate(() => document.querySelector('#cxTxt').setSelectionRange(5, 5));
    await marca(); await FORMAS[nome](); await trocou(); await p.waitForTimeout(300); assert.deepEqual(await estado(), ['cxTxt', 'Ligar para a manutencao', 5, 5]); await p.keyboard.type('!'); assert.equal(await c.inputValue(), 'Ligar! para a manutencao'); await c.fill(''); });
  await caso(titulo + ': sem erro na página', async () => assert.deepEqual(erros, []));
});
  if (falhas.length) throw new Error(falhas.length + ' caso(s) vermelho(s)'); console.log('ok abre-foco-campo');
})().catch(e => { console.error(e.message); process.exit(1); });
