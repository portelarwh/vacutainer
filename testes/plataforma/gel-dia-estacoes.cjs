// GEL-DIA-PRODUCAO (A10), devolução da revisão, em modo normal (pasta fictícia): sem permissão de lançar, nem a produção do dia nem "Sem scrap de gel" gravam;
// com outra estação pesando o gel no turno antes, a resposta não entra, a pessoa vê o motivo e as outras alterações dela seguem. Só dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), DIA = '2026-11-15', CAT = 'cat_360060_2025-01-07';
abrir('oee', 'Módulo Produção', async (f, p, erros) => {
  const falhas = [], caso = async (n, fn) => { try { await fn(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.log('FALHA ' + n + ': ' + String(e.message).split('\n').slice(0, 8).join(' ')); } };
  const arquivo = () => p.evaluate(async d => { const j = JSON.parse(await (await (await window.fixtureDir.getFileHandle('oee-vacutainer-base.json')).getFile()).text()), x = j.productionDays.find(x => x.date === d && !x.deleted); return { v: j.databaseVersion, modo: x.modoLanc || null, lanc: x.lancDia || null, obs: x.note || null, peso: x.shifts.some(s => s.gelScrap && s.gelScrap.eq && s.gelScrap.eq.length) }; }, DIA);
  const espera = async (fn, t) => { for (let i = 0; i < 80; i++) { const r = await arquivo().catch(() => null); if (r && fn(r)) return r; await new Promise(r => setTimeout(r, 250)); } throw new Error('não chegou ao arquivo: ' + t + ' ' + JSON.stringify(await arquivo())); };
  const acao = (n, ...a) => f.evaluate(([n, a, d]) => { try { Actions[n](db().productionDays.find(x => x.date === d).id, ...a); return 'ok'; } catch (e) { return e.message; } }, [n, a, DIA]);
  await f.evaluate(d => { document.querySelectorAll('.overlay').forEach(x => x.remove()); Store.S.user = Store.S.user || 'Pessoa Fictícia de Verificação'; const day = db().productionDays.find(x => x.date === d); App.sel.dayId = day.id; App.sel.date = d; go('launch'); }, DIA);
  assert.deepEqual([await acao('setModoLanc', 'dia'), await acao('setLancDia', 'catalogId', CAT), await acao('setLancDia', 'good', 200000)], ['ok', 'ok', 'ok']);
  await espera(r => r.modo === 'dia' && r.lanc && r.lanc.good === 200000, 'preparo'); await f.locator('[data-geldia]').waitFor();

  await f.evaluate(() => { window.__pode = window.vacPode; window.vacPode = (m, k) => k === 'ver' || k === 'exportar'; });
  await caso('sem permissão: a ação recusa o gel, a produção e o catálogo do dia', async () => {
    const g = await acao('setGelDia', true); await new Promise(r => setTimeout(r, 2500)); assert.deepEqual([g, (await arquivo()).lanc.gel || null], ['Seu perfil não permite lançar na Produção.', null]); const r = [await acao('setLancDia', 'good', 210000), await acao('setLancDia', 'catalogId', null)]; await new Promise(r => setTimeout(r, 2500));
    const a = await arquivo(); assert.deepEqual([a.lanc.good, a.lanc.catalogId, a.lanc.gel || null], [200000, CAT, null], 'o arquivo ficou como estava'); for (const m of r) assert.match(m, /não permite lançar/); });
  await caso('sem permissão: os campos do dia aparecem bloqueados', async () => { await f.evaluate(() => { vacTravas.aplicar(); }); assert.deepEqual(await f.evaluate(() => [...document.querySelectorAll('[data-lancdia],[data-geldia]')].map(x => x.disabled)), [true, true, true]); });
  await f.evaluate(() => { window.vacPode = window.__pode; vacTravas.aplicar(); render(); });
  await caso('com a permissão de volta, os campos liberam', async () => assert.deepEqual(await f.evaluate(() => [...document.querySelectorAll('[data-lancdia],[data-geldia]')].map(x => x.disabled)), [false, false, false]));
  if (await f.evaluate(() => (db().productionDays.find(x => x.date === '2026-11-15').lancDia || {}).gel)) { await acao('setGelDia', false); await acao('setLancDia', 'good', 200000); await acao('setLancDia', 'catalogId', CAT); await espera(r => r.lanc && !r.lanc.gel && r.lanc.good === 200000 && r.lanc.catalogId === CAT, 'volta ao preparo'); }

  // a outra estação muda o dia para Por turno e pesa 4,685 kg; aqui a pessoa, sem ter visto, responde "sem scrap" e escreve a observação do dia
  await p.evaluate(async d => { const h = await window.fixtureDir.getFileHandle('oee-vacutainer-base.json'), j = JSON.parse(await (await h.getFile()).text()), x = j.productionDays.find(x => x.date === d && !x.deleted);
    delete x.modoLanc; x.shifts[0].gelScrap = { none: false, eq: [{ e: 'EQ03', d: 'L-0009', cat: '360060', kg: 4.685, nb: 0, mots: [] }], em: '2026-11-15T10:00:00Z', por: 'Outra estação' };
    j.databaseVersion++; j.saveId = 'outra' + j.databaseVersion; j.lastModifiedBy = 'Outra estação'; x._rev = (x._rev || 0) + 1; const w = await h.createWritable(); await w.write(JSON.stringify(j)); await w.close(); }, DIA);
  const resp = [await acao('setGelDia', true), await acao('setDayField', 'note', 'Observação de teste')];
  await caso('outra estação pesou antes: a fila não trava, a observação entra e a resposta não', async () => {
    assert.deepEqual(resp, ['ok', 'ok']); const a = await espera(r => r.obs === 'Observação de teste', 'a observação da mesma fila'); assert.ok(a.peso, 'a pesagem da outra estação fica'); assert.ok(!(a.lanc || {}).gel, 'a resposta não entra');
    await f.waitForFunction(() => !Store.S.ops.length && !Store.S.conflict, null, { timeout: 15000 }); });
  await caso('a pessoa vê o que não entrou e por quê', async () => { const m = f.locator('.overlay, .modal.on, dialog[open]').filter({ hasText: 'não aceitou' }).last(); await m.waitFor({ timeout: 15000 }); const t = (await m.innerText()).replace(/\s+/g, ' '); console.log('   ' + t.slice(0, 420)); assert.match(t, /gel/i); assert.match(t, /pesado em um turno/); assert.match(t, /sem scrap/); });
  await caso('sem erro de página', async () => assert.deepEqual(erros, []));
  if (falhas.length) { console.log(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok gel-dia-estacoes');
}).catch(e => { console.error(e.stack || e); process.exit(1); });
