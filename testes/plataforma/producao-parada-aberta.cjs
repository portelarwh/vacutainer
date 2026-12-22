// PROD-CONF (22/12/2026): parada aberta na tela com dado antigo, duas estações na mesma pasta.
// (1) A abre a parada; B muda a observação e grava; A muda o fim e grava: ficam a observação de B e o fim de A (antes, o modal de A gravava a
//     parada inteira e apagava a observação de B em silêncio).
// (2) As duas mudam a observação: A vê o aviso com o que B gravou, o modal continua aberto com o digitado e o arquivo mantém o de B;
//     salvando de novo, fica o de A.
// (5) Releitura com o modal aberto: texto e foco ficam.
// (4) B exclui a parada com o modal de A aberto: aviso, nada gravado nela.
// (3) B muda a observação e o fim, A só a observação: depois do choque, a segunda gravação de A não desfaz o fim de B.
// Dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  const EV = 'DEMO-EV-1';
  const noArquivo = async () => { const f = await arquivo('oee-vacutainer-base.json'); for (const d of f.productionDays) { const e = (d.events || []).find(x => x.id === EV); if (e) return { note: e.note, start: e.start, end: e.end }; } return null; };
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving && Store.S.status === 'salvo', null, { timeout: 20000 });
  const abrir = p => p.f.evaluate(id => eventModal(curDay(), id), EV).then(() => p.f.locator('#eOk').waitFor());
  const ok = p => p.f.click('#eOk');
  const reler = p => p.f.evaluate(() => Store.checkExternal());
  const ini = await noArquivo(); assert.ok(ini && ini.end != null, 'parada da demonstração com início e fim: ' + JSON.stringify(ini));

  // (1) campos diferentes
  await abrir(A);
  await abrir(B); await B.f.fill('#eNote', 'Observação de B'); await ok(B); await quieto(B);
  await reler(A);   /* a tela de A relê a base (foco ou intervalo); o modal continua aberto com o que mostrou */
  const fimA = ini.end + 10, hh = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  await A.f.fill('#eE', hh(fimA)); await ok(A); await quieto(A);
  let f = await noArquivo();
  assert.equal(f.note, 'Observação de B', 'a observação de B não é apagada pelo modal antigo de A · ' + JSON.stringify(f));
  assert.equal(f.end, fimA, 'o fim que A mudou fica');
  console.log('ok campos diferentes: fica a observação de B e o fim de A');

  // (2) mesmo campo
  await reler(B); await abrir(A);
  await abrir(B); await B.f.fill('#eNote', 'B de novo'); await ok(B); await quieto(B);
  await reler(A);
  await A.f.fill('#eNote', 'A digitou'); await ok(A); await A.f.waitForTimeout(500);
  const aviso = await A.f.evaluate(() => (document.querySelector('#eErr') || {}).innerText || '');
  assert.match(aviso, /Outra pessoa mudou esta parada/, 'aviso no modal: ' + aviso); assert.match(aviso, /B de novo/, 'o aviso mostra o que B gravou');
  assert.equal(await A.f.inputValue('#eNote'), 'A digitou', 'o digitado fica no modal');
  f = await noArquivo(); assert.equal(f.note, 'B de novo', 'nada de A por cima em silêncio');
  await ok(A); await quieto(A);
  f = await noArquivo(); assert.equal(f.note, 'A digitou', 'salvando de novo, fica o que A digitou');
  console.log('ok mesmo campo: aviso com o que B gravou, digitado preservado; a segunda gravação mantém o de A');

  // (3) B muda a observação E o fim; A muda só a observação: choque na observação; a segunda gravação de A mantém o fim de B
  await reler(B); await abrir(A);
  const fimB = f.end + 15;
  await abrir(B); await B.f.fill('#eNote', 'B terceira'); await B.f.fill('#eE', hh(fimB)); await ok(B); await quieto(B);
  await reler(A);
  await A.f.fill('#eNote', 'A terceira'); await ok(A); await A.f.waitForTimeout(500);
  assert.match(await A.f.evaluate(() => (document.querySelector('#eErr') || {}).innerText || ''), /Outra pessoa mudou esta parada/, 'choque na observação');
  await ok(A); await quieto(A);
  f = await noArquivo();
  assert.deepEqual({ note: f.note, end: f.end }, { note: 'A terceira', end: fimB }, 'a segunda gravação de A não desfaz o fim que B mudou · ' + JSON.stringify(f));
  console.log('ok depois do choque: a segunda gravação mantém o que a outra pessoa mudou em outro campo');

  // (5) releitura com o modal aberto (a reconferência de 2,5 s e a releitura periódica fazem o mesmo): o texto e o foco ficam
  await reler(A); await abrir(A); await A.f.click('#eNote'); await A.f.fill('#eNote', 'digitando'); await A.f.type('#eNote', ' sem parar');
  await B.f.evaluate(() => Store.mutate((db, audit) => { db.settings.marcaB = 'B'; audit({ action: 'edição', entity: 'config', entityId: 'marcaB', field: 'marcaB', before: null, after: 'B' }); })); await B.f.evaluate(() => Store.flush()); await quieto(B);
  await reler(A); await A.f.waitForTimeout(3000);
  assert.equal(await A.f.inputValue('#eNote'), 'digitando sem parar', 'o texto do modal fica depois da releitura');
  assert.equal(await A.f.evaluate(() => document.activeElement && document.activeElement.id), 'eNote', 'o foco fica no campo');
  await A.f.click('.overlay [data-close]');
  console.log('ok modal aberto durante a releitura: texto e foco ficam');

  // (5) Releitura com o modal aberto: texto e foco ficam.
// (4) B exclui a parada com o modal de A aberto: A recebe o aviso e nada é gravado na parada excluída
  await reler(B); await abrir(A);
  await B.f.evaluate(id => Actions.deleteEvent(curDay().id, id, 'teste'), EV); await B.f.evaluate(() => Store.flush()); await quieto(B);
  await reler(A);
  await A.f.fill('#eNote', 'A na excluída'); await ok(A); await A.f.waitForTimeout(500);
  assert.match(await A.f.evaluate(() => (document.querySelector('#eErr') || {}).innerText || ''), /excluída noutra estação/, 'aviso de parada excluída');
  const fx = await arquivo('oee-vacutainer-base.json'); const ex = fx.productionDays.flatMap(d => d.events || []).find(x => x.id === EV);
  assert.ok(ex.deleted && ex.note !== 'A na excluída', 'nada gravado na parada excluída · ' + JSON.stringify({ deleted: ex.deleted, note: ex.note }));
  console.log('ok parada excluída noutra estação: aviso, nada gravado nela');
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exit(1); });
