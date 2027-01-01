// ESPERA-PRODUCAO (01/01/2027) · a pasta da rede não responde a um botão da Produção. Em 10 s a tela diz o que está esperando (aviso e faixa #vacDemora); quando a pasta
// volta, a ação termina, a faixa sai e o resultado é dito. Leitura que só antecede uma decisão (Descartar e ler, lista e leitura de backup) desiste e não muda nada.
// Antes: espera sem fim e sem aviso. A pasta é presa e solta pelo teste: a ordem é sempre a mesma. O 1º caso usa o tempo real; nos outros, só o contador do
// aviso (passos de 1 s) anda mais depressa. Pasta fictícia (OPFS); 1 navegador.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
abrir('oee', 'Módulo Produção', async (f, p, erros) => {
  const falhas = [], ESPERA = /A pasta não respondeu em 10 segundos/;
  await f.waitForFunction(() => Store.S.mode === 'pasta' && Store.S.cadDoc && !Store.S.dirty && !Store.S.saving, null, { timeout: 60000 });
  await f.evaluate(() => {
    const P = FileSystemFileHandle.prototype, D = FileSystemDirectoryHandle.prototype, T = window.__E = { porta: null, alvo: null, presa: false }, trava = async h => { if (T.porta && T.alvo.test(h.name)) { T.presa = true; await T.porta; } };
    for (const k of ['getFile', 'createWritable']) { const o = P[k]; P[k] = async function (...a) { await trava(this); if (T.falha && k === 'createWritable' && T.falha.test(this.name)) throw new DOMException('falha fictícia', 'NoModificationAllowedError'); return o.apply(this, a); }; }
    const gd = D.getDirectoryHandle; D.getDirectoryHandle = async function (n, ...a) { if (T.porta && T.alvo.test(n)) { T.presa = true; await T.porta; } return gd.call(this, n, ...a); };
    const t0 = window.toast; window.__av = []; window.toast = toast = (...a) => { __av.push(String(a[0])); return t0(...a); };
    T.prende = re => { T.presa = false; T.alvo = re; T.porta = new Promise(r => { T.abre = r; }); }; T.solta = () => { const a = T.abre; T.porta = null; if (a) a(); };
    T.nota = m => Store.mutate((db, audit) => { const x = db.productionDays.find(y => !y.deleted && y.status !== 'fechado'), a = x.note; x.note = m; audit({ action: 'edição', entity: 'dia', entityId: x.id, field: 'note', before: a ?? null, after: m }); });
  });
  const faixa = () => f.evaluate(() => (document.getElementById('vacDemora') || {}).textContent || ''), avisos = () => f.evaluate(() => __av.join(' | ')), quieto = () => f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const base = nome => p.evaluate(async n => JSON.parse(await (await (await fixtureDir.getFileHandle(n)).getFile()).text()), nome);
  const limpa = () => f.evaluate(() => { __av.length = 0; document.querySelectorAll('.toast').forEach(t => t.remove()); });
  const caso = async (n, fn) => { try { await limpa(); await fn(); console.log('ok    ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 600)); }
    await f.evaluate(() => { __E.solta(); __E.falha = null; document.querySelectorAll('.overlay').forEach(o => o.remove()); }); await quieto().catch(() => { }); await p.waitForTimeout(300); };
  /* prende a pasta, age, confere o aviso, solta e espera a resposta final */
  const espera = async (re, age, rot, fim) => {
    await f.evaluate(s => __E.prende(new RegExp(s)), re.source); await age(); await f.waitForFunction(() => __E.presa, null, { timeout: 20000 });
    await f.waitForFunction(r => ((document.getElementById('vacDemora') || {}).textContent || '').includes(r), rot, { timeout: 20000 }).catch(() => { throw new Error('sem a faixa de espera'); });
    assert.match(await faixa(), ESPERA); assert.match(await avisos(), ESPERA); assert.doesNotMatch(await avisos(), fim, 'deu o resultado antes de a pasta responder');
    await f.evaluate(() => __E.solta()); await f.waitForFunction(s => new RegExp(s).test(__av.join(' | ')), fim.source, { timeout: 30000 }).catch(async () => { throw new Error('sem o resultado; avisos: ' + await avisos()); });
    await f.waitForFunction(() => !document.getElementById('vacDemora'), null, { timeout: 5000 });
  };
  const OEE = /^oee-vacutainer-base\.json$/;
  await caso('Sincronizar (tempo real de 10 s)', () => espera(OEE, () => f.evaluate(() => { document.querySelector('#btnSync').click(); }), 'Sincronizar', /já está atualizada/));
  await f.evaluate(() => { const si = window.setInterval; window.setInterval = setInterval = (fn, ms, ...a) => si(fn, ms === 1000 ? 60 : ms, ...a); });
  await caso('Backup', () => espera(/^00\. Backups$|^OEE$/, () => f.evaluate(() => { document.querySelector('#btnBackup').click(); }), 'Backup', /Backup criado/));
  await caso('Gravar de novo', async () => {
    await f.evaluate(async () => { __E.falha = /^oee-vacutainer-base\.json/; __E.nota('nota fictícia de espera'); await Store.flush().catch(() => { }); __E.falha = null; renderNow(); }); await f.locator('[data-act="retry"]').first().waitFor(); await limpa();
    await espera(OEE, () => f.evaluate(() => { document.querySelector('[data-act="retry"]').click(); }), 'Gravar de novo', /Base gravada/); await quieto();
    assert.ok((await base('oee-vacutainer-base.json')).productionDays.some(d => d.note === 'nota fictícia de espera'));
  });
  await caso('Ordens', async () => {
    await f.evaluate(async () => { App.route = 'ordens'; await Ord.carregar(true); renderNow(); });
    await espera(/^ordens-base\.json$/, () => f.evaluate(() => { Ord.B.competencias['2020-01'] = { planta: 'PF01', mb51: { arquivo: 'ficticio.xlsx', em: '2026-11-15T12:00:00.000Z', por: 'x' }, linhas: [{ ordem: '1000', qtd: 1 }] }; Ord.comp = '2020-01'; Ord.aud('MB51 importado', 'x'); Ord.gravar('2020-01', 'importação').then(() => __av.push('ORDENS OK'), e => __av.push('ERRO ' + e.message)); }), 'Gravar as Ordens', /ORDENS OK/);
    assert.ok((await base('ordens-base.json')).competencias['2020-01']);
  });
  await caso('Descartar e ler a base: desiste em 10 s, nada é trocado, e a leitura atrasada não muda a tela', async () => {
    const antes = await f.evaluate(() => Store.S.db.saveId); await f.evaluate(() => { __E.prende(/^oee-vacutainer-base\.json$/); conflictModal(); document.querySelector('#cfRel').click(); });
    await f.waitForFunction(() => /não respondeu em 10 segundos.*Nada foi descartado/.test(__av.join(' | ')), null, { timeout: 15000 }); await f.evaluate(() => __E.solta()); await p.waitForTimeout(500);
    assert.equal(await f.evaluate(() => Store.S.db.saveId), antes); assert.doesNotMatch(await avisos(), /Base recarregada/);
  });
  const config = () => f.evaluate(async () => { App.route = 'config'; App.cfg = 'base'; App.sel.cfg = 'base'; renderNow(); });
  await caso('Importar e Restaurar', async () => {
    await config(); await f.locator('#bImport').waitFor({ timeout: 8000 });
    const txt = await f.evaluate(() => Store.snapshotText()), esc = p.waitForEvent('filechooser'); await f.evaluate(() => { document.querySelector('#bImport').click(); });
    await (await esc).setFiles({ name: 'copia-ficticia.json', mimeType: 'application/json', buffer: Buffer.from(txt) }); await f.locator('#rsOk').waitFor();
    await espera(OEE, () => f.evaluate(() => { document.querySelector('#rsOk').click(); }), 'Importar', /Base importada/); await quieto(); await limpa();
    await p.waitForTimeout(500); await config(); await f.locator('#bList').waitFor({ timeout: 8000 }); await f.evaluate(() => document.querySelector('#bList').click()); await f.locator('[data-brs]').first().waitFor();
    await f.evaluate(() => { __E.prende(/^oee-vacutainer-base_/); document.querySelector('[data-brs]').click(); }); await f.waitForFunction(() => /não respondeu em 10 segundos.*Nada foi restaurado/.test(__av.join(' | ')), null, { timeout: 15000 }); await f.evaluate(() => __E.solta()); await limpa(); await f.locator('[data-brs]').first().waitFor({ timeout: 8000 });
    await f.evaluate(() => { document.querySelector('[data-brs]').click(); }); await f.locator('#rsOk').waitFor(); await espera(OEE, () => f.evaluate(() => { document.querySelector('#rsOk').click(); }), 'Restaurar', /Backup restaurado/);
  });
  try { assert.deepEqual(erros, []); } catch (e) { falhas.push('erros'); console.error('FALHA erros de JavaScript: ' + erros.join(' | ')); }
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok ESPERA-PRODUCAO');
}).catch(e => { console.error(e); process.exit(1); });
