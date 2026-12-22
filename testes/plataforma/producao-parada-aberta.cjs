// PROD-CONF (22/12/2026): parada aberta na tela com dado antigo, duas estações na mesma pasta.
// (1) A abre a parada; B muda a observação e grava; A muda o fim e grava: ficam a observação de B e o fim de A (antes, o modal de A gravava a
//     parada inteira e apagava a observação de B em silêncio).
// (2) As duas mudam a observação: A vê o aviso com o que B gravou, o modal continua aberto com o digitado e o arquivo mantém o de B;
//     salvando de novo, fica o de A.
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
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exit(1); });
