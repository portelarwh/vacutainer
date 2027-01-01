// NOTA-TROCA (28/12/2026) · salvar o comentário de um relatório e abrir outro enquanto a pasta é conferida: o texto de cada relatório fica no dele. Antes, com a pasta de volta, o campo do segundo
// virava rascunho do primeiro, e salvar de novo gravava por cima. A leitura fica presa e é solta pelo teste. Modo normal, pasta OPFS, dados fictícios; 1 navegador.
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, erros, arquivo }) => {
  const f = A.f, falhas = []; await A.bringToFront();
  await f.evaluate(() => { const P = FileSystemFileHandle.prototype, gf = P.getFile; P.getFile = async function () { if (window.__porta && this.name === 'oee-vacutainer-base.json') { window.__presa = true; await window.__porta; } return gf.call(this); }; });
  const abre = t => f.evaluate(t => { App.route = 'reports'; renderNow(); document.querySelector('[data-rpt="' + t + '"]').click(); renderNow(); return App.rep.model.key; }, t), campo = () => f.inputValue('#rpNote');
  const nota = async k => ((await arquivo('oee-vacutainer-base.json')).reportNotes || []).filter(n => !n.deleted && n.key === k).map(n => n.text).join('|'), limpa = () => f.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  const salva = async () => { await limpa(); await f.evaluate(() => { window.__presa = false; window.__porta = new Promise(r => { window.__abre = r; }); }); await f.click('#rpNoteSave'); await f.waitForFunction(() => window.__presa); };
  const volta = async () => { await f.evaluate(() => { window.__porta = null; window.__abre(); }); await f.waitForFunction(() => [...document.querySelectorAll('.toast')].some(t => t.textContent === 'Comentário salvo.')); await f.waitForFunction(() => !Store.S.dirty && !Store.S.saving); };
  const caso = async (n, fn) => { try { await fn(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 500)); } };
  for (const [a, b, digita] of [['day', 'week', true], ['week', 'month', false]]) await caso(`salva ${a}, abre ${b}${digita ? ' e digita' : ''}: cada texto no seu relatório`, async () => {
    const ka = await abre(a); await f.fill('#rpNote', 'Nota de ' + a); await salva(); const kb = await abre(b), antes = await campo(); assert.notEqual(ka, kb); if (digita) await f.fill('#rpNote', 'Texto de ' + b);
    await volta(); assert.equal(await campo(), digita ? 'Texto de ' + b : antes); assert.equal(await nota(ka), 'Nota de ' + a); assert.equal(await nota(kb), '');
    await abre(a); assert.equal(await campo(), 'Nota de ' + a, 'o texto do outro relatório entrou neste'); assert.equal(await f.locator('#rpRasc').isVisible(), false); await limpa(); await f.click('#rpNoteSave'); await f.waitForFunction(() => /não mudou/.test(document.querySelector('#toasts').textContent)); assert.equal(await nota(ka), 'Nota de ' + a);
    await abre(b); assert.equal(await campo(), digita ? 'Texto de ' + b : antes); });
  await caso('continua a escrever no mesmo relatório durante a espera e abre outro: o que escreveu depois fica como rascunho dele', async () => {
    const k = await abre('day'); await f.fill('#rpNote', 'Um'); await salva(); await f.fill('#rpNote', 'Um e dois'); await abre('month'); await volta(); assert.equal(await nota(k), 'Um'); await abre('day'); assert.equal(await campo(), 'Um e dois'); assert.equal(await f.locator('#rpRasc').isVisible(), true); });
  for (const ini of ['', 'Já salvo']) await caso(`volta ao texto de partida (${ini || 'vazio'}) durante a espera e abre outro: a volta fica como rascunho`, async () => {
    const k = await abre('stops'); if (await campo() !== ini) { await f.fill('#rpNote', ini); await salva(); await volta(); } await f.fill('#rpNote', 'Novo'); await salva(); await f.fill('#rpNote', ini); await abre('week'); await volta(); assert.equal(await nota(k), 'Novo'); await abre('stops'); assert.equal(await campo(), ini); assert.equal(await f.locator('#rpRasc').isVisible(), true);
    await salva(); await volta(); assert.equal(await nota(k), ini);
    /* a marca sai no redesenho do quadro seguinte: com a máquina carregada, até uns 150 ms depois do aviso. Marca que fica presa reprova */
    await f.waitForFunction(() => document.querySelector('#rpRasc').hidden, null, { timeout: 5000 }); assert.equal(await f.locator('#rpRasc').isVisible(), false); });
  assert.deepEqual(erros.A, []);
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exit(1); } console.log('ok prod-nota-troca');
}).catch(e => { console.error(e); process.exit(1); });
