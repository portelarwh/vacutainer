// CONFERE-SEM-PRAZO (28/12/2026) · a pasta não responde na conferência que Segurança e qualidade, Concluir turno e o comentário do relatório fazem antes de
// salvar. Em 10 s a tela diz o que houve; o que a pessoa preencheu fica; a leitura que chega depois não grava nada; salvar de novo, com a pasta de volta, grava.
// Antes: espera sem fim, sem aviso, e a gravação saía quando a pasta voltasse. A leitura fica presa no teste e é solta depois do aviso: a ordem é sempre a
// mesma. Modo normal, pasta OPFS, dados fictícios; 1 navegador.
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, erros, arquivo }) => {
  const f = A.f, falhas = [], caso = async (n, fn) => { try { await fn(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 700)); await solta(); } };
  await A.bringToFront();
  const quieto = () => f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }), grava = async () => { await f.evaluate(() => Store.flush().catch(() => { })); await quieto(); };
  const limpa = () => f.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove())), avisos = () => f.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '));
  await f.evaluate(() => {
    const P = FileSystemFileHandle.prototype, gf = P.getFile, ce = Store.checkExternal; window.__voltas = [];
    P.getFile = async function () { if (window.__porta && this.name === 'oee-vacutainer-base.json') { window.__presa = true; await window.__porta; } return gf.call(this); };
    Store.checkExternal = (...a) => { const r = ce(...a); window.__voltas.push(r); return r; };   /* para esperar a leitura atrasada terminar */
  });
  const prende = () => f.evaluate(() => { window.__presa = false; window.__voltas = []; window.__porta = new Promise(r => { window.__abre = r; }); });
  /* a pasta volta: a leitura atrasada termina e tudo o que dependia dela roda até o fim */
  const solta = () => f.evaluate(async () => { const abre = window.__abre; window.__porta = null; if (abre) abre(); await Promise.allSettled(window.__voltas); for (let i = 0; i < 5; i++) await new Promise(r => setTimeout(r, 0)); });
  const avisou = re => f.waitForFunction(s => new RegExp(s).test([...document.querySelectorAll('.toast.err')].map(t => t.textContent).join(' | ')), re.source, { timeout: 25000 }).catch(async () => { throw new Error('sem aviso em 25 s; na tela: ' + await avisos()); });
  const D = await f.evaluate(() => curDay().date), t = await f.evaluate(d => { const p = db().productionDays.find(x => !x.deleted && x.date === d && x.lineId === 'line_vac').shifts.find(p => !p.summary); return { shiftId: p.shiftId, psId: p.id }; }, D);
  const noArq = async () => (await arquivo('oee-vacutainer-base.json')).productionDays.find(x => !x.deleted && x.date === D && x.lineId === 'line_vac').shifts.find(p => p.id === t.psId);
  const naTela = () => f.evaluate(([d, id]) => { const p = db().productionDays.find(x => !x.deleted && x.date === d && x.lineId === 'line_vac').shifts.find(p => p.id === id); return { sq: p.sqdcp || null, st: p.status, env: p.submitted || null }; }, [D, t.psId]);
  const abre = async () => { await f.evaluate(([d, s]) => { App.opSel = { date: d, shiftId: s }; App.route = 'shift'; renderNow(); }, [D, t.shiftId]); await f.locator('.sq-ocorrencias [data-sq-salvar]').waitFor(); };
  const preenche = async refs => { await f.selectOption('.sq-ocorrencias [data-sq-resp="acidente"]', 'sim'); await f.fill('.sq-ocorrencias [data-sq-qtd="acidente"]', '2'); await f.fill('.sq-ocorrencias [data-sq-refs="acidente"]', refs); await f.selectOption('.sq-ocorrencias [data-sq-resp="qn"]', 'nao'); };
  const refs = () => f.inputValue('.sq-ocorrencias [data-sq-refs="acidente"]');

  await caso('Segurança e qualidade: avisa, mantém o preenchido, a leitura atrasada não grava e salvar de novo grava', async () => {
    await abre(); await preenche('AC-FICT-1'); await f.click('.sq-ocorrencias [data-sq-salvar]'); await f.waitForFunction(() => /registradas/.test(document.body.innerText)); await grava();
    await preenche('AC-FICT-2'); await limpa(); const antes = await naTela(); await prende(); await f.click('.sq-ocorrencias [data-sq-salvar]'); await f.waitForFunction(() => window.__presa);
    await f.evaluate(() => renderNow()); assert.doesNotMatch(await f.locator('.sq-ocorrencias [data-sq-ult]').innerText(), /✓ Salvo/, 'diz "Salvo" enquanto ainda confere');
    await avisou(/não respondeu em 10 segundos.*As respostas não foram salvas/); assert.equal(await refs(), 'AC-FICT-2'); assert.deepEqual(await naTela(), antes);
    await limpa(); await solta(); await grava(); assert.deepEqual(await naTela(), antes, 'a leitura atrasada gravou'); assert.deepEqual((await noArq()).sqdcp.acidente.numeros, ['AC-FICT-1']); assert.equal(await refs(), 'AC-FICT-2'); assert.equal(await avisos(), '');
    await f.click('.sq-ocorrencias [data-sq-salvar]'); await f.waitForFunction(() => /registradas/.test(document.body.innerText)); await grava(); assert.deepEqual((await noArq()).sqdcp.acidente.numeros, ['AC-FICT-2']);
  });
  await caso('Concluir turno, com segurança e qualidade não salvas: avisa, não conclui, mantém o preenchido e concluir de novo grava os dois', async () => {
    await abre(); await preenche('AC-FICT-3'); await limpa(); const antes = await naTela(); await f.click('#opDone'); await f.locator('#sdOk:enabled').waitFor(); await prende(); await f.click('#sdOk'); await f.waitForFunction(() => window.__presa);
    await avisou(/não respondeu em 10 segundos.*O turno não foi concluído/); assert.equal(await refs(), 'AC-FICT-3'); assert.deepEqual(await naTela(), antes);
    await limpa(); await solta(); await grava(); assert.deepEqual(await naTela(), antes, 'a leitura atrasada concluiu'); assert.ok(!(await noArq()).submitted); assert.equal(await refs(), 'AC-FICT-3'); assert.equal(await avisos(), '');
    await f.click('#opDone'); await f.click('#sdOk'); await f.waitForFunction(() => /Turno concluído/.test(document.body.innerText)); await grava(); const p = await noArq(); assert.ok(p.submitted); assert.deepEqual(p.sqdcp.acidente.numeros, ['AC-FICT-3']);
  });
  await caso('Comentário do relatório: avisa, mantém o texto, a leitura atrasada não grava e salvar de novo grava', async () => {
    const notas = async () => ((await arquivo('oee-vacutainer-base.json')).reportNotes || []).filter(n => !n.deleted).map(n => n.text), txt = 'Comentário fictício da pasta lenta';
    await f.evaluate(() => { App.route = 'reports'; renderNow(); }); await f.fill('#rpNote', txt); await limpa(); await prende(); await f.click('#rpNoteSave'); await f.waitForFunction(() => window.__presa);
    await avisou(/não respondeu em 10 segundos.*O comentário não foi gravado/); assert.equal(await f.inputValue('#rpNote'), txt);
    await limpa(); await solta(); await grava(); assert.ok(!(await notas()).includes(txt), 'a leitura atrasada gravou'); assert.equal(await f.inputValue('#rpNote'), txt); assert.equal(await avisos(), '');
    await f.click('#rpNoteSave'); await f.waitForFunction(() => /Comentário salvo/.test(document.body.innerText)); await grava(); assert.ok((await notas()).includes(txt));
  });
  assert.deepEqual(erros.A, []);
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok prod-confere-prazo');
}).catch(e => { console.error(e); process.exit(1); });
