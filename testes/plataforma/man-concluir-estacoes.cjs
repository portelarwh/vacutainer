// MAN-TEMPO, devolução do caçador (01/01/2027) · duas estações concluem a mesma OS. Pasta fictícia, conferido no arquivo. Prova:
//  E1 as duas abriram a janela com a OS aberta: a primeira grava 30 min; a segunda (25 min) lê a base de novo, avisa, não grava e a janela fica com o texto (antes: 55 min);
//  E2 a outra cancelou: avisa e a OS continua cancelada;
//  E3 a segunda não consegue ler no Concluir e a alteração vai para a fila: ao gravar, não passa por cima da conclusão e o que foi digitado aparece numa janela;
//  E4 mudança que não fecha a OS (título) não impede; a própria conclusão seguida de reabrir e concluir continua somando.
const assert = require('assert/strict'), falhas = [], ID = 'OS-FICT-2', C = '.det [data-st="concluída"]', OK = '.mod-bg [data-ok]';
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 600)); } };
require('./duas-estacoes.cjs')('equip', 'Módulo Equipamentos', async (A, B) => {
  for (const x of [A, B]) await x.f.evaluate(() => { window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; });
  const quieto = x => x.f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 });
  const os = async () => { const b = await A.p.evaluate(() => __ler('equipamentos-base.json')), o = b.os.find(o => o.id === ID); return { st: o.status, min: (o.apontamentos || []).map(a => a.consertoMin), ev: b.eventos.filter(e => e.os === ID).map(e => e.para), titulo: o.titulo }; };
  const muda = src => A.p.evaluate(async src => { const j = await __ler('equipamentos-base.json'); new Function('b', src)(j); j.rev++; j.revId = 'z' + j.rev; const w = await (await fixtureDir.getFileHandle('equipamentos-base.json')).createWritable(); await w.write(JSON.stringify(j)); await w.close(); }, src);
  const eq = await A.f.evaluate(() => eqs()[0].codigo), nova = { id: ID, equipamento: eq, titulo: 'Mola', descricao: '', tipo: 'corretiva', prioridade: 'media', status: 'aberta', responsavel: '', responsavelId: null, programadaPara: null, sapNota: null, origem: { tipo: 'manual' }, criadaEm: '2026-11-14T10:00:00.000Z', apontamentos: [] };
  const zera = async () => { for (const x of [A, B]) { await quieto(x); await x.f.evaluate(() => document.querySelectorAll('.mod-bg').forEach(e => e.remove())); }
    await muda('b.os=b.os.filter(o=>o.id!=="' + ID + '").concat(' + JSON.stringify(nova) + ');b.eventos=b.eventos.filter(e=>e.os!=="' + ID + '");');
    for (const x of [A, B]) { await x.f.evaluate(async id => { await Store.reload(); __av.length = 0; App.f = { ...App.f, st: '', q2: '', eq: '' }; App.osSel = id; ir('os'); }, ID); await x.f.waitForSelector(C); } };
  const clica = (x, s) => x.f.evaluate(s => document.querySelector(s).click(), s), abre = async (x, min, txt) => { await clica(x, C); await x.f.fill('#ocMin', String(min)); if (txt) await x.f.fill('#ocFeito', txt); };
  const grava = async x => { await clica(x, OK); await x.p.waitForTimeout(1200); await quieto(x); }, avisos = x => x.f.evaluate(() => __av.join(' | '));
  await caso('E1 as duas concluem: vale a primeira, a segunda é avisada e guarda o texto', async () => { await zera(); await abre(A, 30); await abre(B, 25, 'Ajuste daqui'); await grava(A); await grava(B);
    assert.deepEqual(await os(), { st: 'concluída', min: [30], ev: ['concluída'], titulo: 'Mola' }); assert.match(await avisos(B), /mudou em outra estação: agora está Concluída/); assert.equal(await B.f.inputValue('#ocFeito'), 'Ajuste daqui'); assert.equal(await B.f.isEnabled(OK), true); });
  await caso('E2 a outra cancelou: continua cancelada', async () => { await zera(); await abre(B, 25); await clica(A, '.det [data-st="cancelada"]'); await A.p.waitForTimeout(1000); await quieto(A); await grava(B); assert.deepEqual(await os(), { st: 'cancelada', min: [], ev: ['cancelada'], titulo: 'Mola' }); assert.match(await avisos(B), /agora está Cancelada/); });
  await caso('E3 conclusão que esperou na fila não passa por cima e mostra o que foi digitado', async () => { await zera(); await abre(A, 30); await abre(B, 25, 'Troca da guia'); await B.f.evaluate(() => { window.__r = Store.reload; Store.reload = async () => {}; window.__s = Store.save; Store.save = async () => {}; });
    await clica(B, OK); await B.f.waitForFunction(() => Store.queue.length === 1); await grava(A); await B.f.evaluate(async () => { Store.reload = __r; Store.save = __s; await Store.save(); }); await quieto(B);
    assert.deepEqual(await os(), { st: 'concluída', min: [30], ev: ['concluída'], titulo: 'Mola' }); const j = await B.f.locator('.mod-bg').innerText(); assert.match(j, /não foi concluída daqui/); assert.match(j, /Troca da guia · conserto 25 min/); assert.match(await avisos(B), /já estava Concluída em outra estação/); });
  await caso('E4 título mudado por outra não impede; reabrir e concluir soma', async () => { await zera(); await abre(B, 10); await muda(`b.os.find(o=>o.id==='${ID}').titulo='Mola nova'`); await grava(B); assert.deepEqual(await os(), { st: 'concluída', min: [10], ev: ['concluída'], titulo: 'Mola nova' });
    await clica(B, '.det [data-st="aberta"]'); await B.p.waitForTimeout(1000); await quieto(B); await abre(B, 5); await grava(B); assert.deepEqual(await os(), { st: 'concluída', min: [10, 5], ev: ['concluída', 'aberta', 'concluída'], titulo: 'Mola nova' }); });
  await caso('sem erros na página', async () => assert.deepEqual([...A.erros, ...B.erros], []));
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok man-concluir-estacoes');
}).catch(e => { console.error('FALHA man-concluir-estacoes:', e.message); process.exit(1); });
