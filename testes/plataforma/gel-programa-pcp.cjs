// SIM-PLANO-F3 · Gestão de Gel recebendo a programação da simulação da Produção, duas estações na mesma pasta fictícia (OPFS). Dados fictícios.
//  1 linha sem ordem nunca vem marcada e a lista mostra o que o Gel já tem · 2 compara ordem + lote + catálogo · 3 o que não entra aparece com o motivo
//  4 duas estações com a lista aberta não somam os mesmos lotes · 5 repetida entra uma vez
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [];
const conf = (n, o, e) => { try { assert.deepEqual(o, e); console.log('ok ' + n); } catch (x) { falhas.push(n); console.error('FALHA ' + n + ': obtido ' + JSON.stringify(o) + ' · esperado ' + JSON.stringify(e)); } };
duas('gel', 'Módulo Gestão de Gel', async (A, B) => {
  for (const x of [A, B]) { await x.f.waitForFunction(() => S.mode === 'file' && FS.on && !FS.busy); await x.f.evaluate(() => { window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; }); }
  const outro = await A.f.evaluate(() => S.catalogs.find(c => c.num !== '360060' && c.active !== false).num); assert.ok(outro, 'há outro catálogo no Gel');
  const abre = (x, L, F, m = '2026-12') => x.f.evaluate(([L, F, m]) => { if (document.querySelector('#ov')) closeModal(); openProgPcp({ id: 'x' + Math.random(), m, i: m + '-01', L, F }); return [...document.querySelectorAll('#pgT tbody tr')].map(t => [t.querySelector('input').checked, t.querySelector('input').disabled, t.lastElementChild.textContent]); }, [L, F, m]);
  const base = async () => (await A.p.evaluate(() => __ler('fifo-base.json'))).config.pcp?.lots || [], n0 = (await base()).length, meus = async () => (await base()).slice(n0).map(l => [l.ord, l.lot, l.size]);
  const grava = async x => { await x.f.evaluate(() => document.querySelector('#pgGo').click()); await x.p.waitForTimeout(2500); };
  const P = [['360060', 10000, '900', 'L1', '2026-12-01'], ['360060', 5000, '903', 'L4']], novo = [true, false, 'novo'];

  conf('4 as duas estações abrem a mesma lista', [await abre(A, P), await abre(B, P)], [[novo, novo], [novo, novo]]);
  await grava(A); conf('4 a primeira grava', await meus(), [['900', 'L1', 10000], ['903', 'L4', 5000]]);
  await grava(B); conf('4 a segunda não soma de novo', await meus(), [['900', 'L1', 10000], ['903', 'L4', 5000]]);
  conf('4 a segunda vê o que mudou e não diz que adicionou', await B.f.evaluate(() => [/O Gel mudou/.test((document.querySelector('#pgAviso') || {}).textContent || ''), __av.some(a => /adicionado/.test(a)), [...document.querySelectorAll('#pgT tbody tr')].map(t => t.lastElementChild.textContent)]), [true, false, ['já está no Gel', 'já está no Gel']]);
  const Q = [['360060', 7000, '910', 'M1', '2026-12-10']]; await abre(A, Q); await abre(B, Q);
  await B.f.evaluate(() => { fsRefresh = async () => {}; }); await grava(A); await grava(B);
  conf('4 mesmo sem a releitura, o id fixo não deixa duplicar', (await meus()).filter(l => l[0] === '910'), [['910', 'M1', 7000]]);

  conf('1 linha sem ordem nunca vem marcada, mas pode ser escolhida', (await abre(A, [['360060', 26000, '', ''], ['360060', 4000, '', 'K9'], [outro, 3000, '', '']])).map(x => x.slice(0, 2).concat(/sem ordem: confira/.test(x[2]))), [[false, false, true], [false, false, true], [false, false, true]]);
  const ja = await A.f.evaluate(() => (document.querySelector('#pgJa') || {}).innerText || '');
  conf('1 a lista mostra o que já está programado no período: 10.000 + 5.000 + 7.000', [/12\/2026/.test(ja), /360060\s*22\.000 tubos em 3 lote\(s\): ordem 900 · lote L1; ordem 903 · lote L4; ordem 910 · lote M1/.test(ja), /nada programado/.test(ja)], [true, true, true]);
  await abre(A, [['360060', 26000, '', '']], [], '2027-06'); conf('1 outro período: nada programado', await A.f.evaluate(() => /nada programado/.test((document.querySelector('#pgJa') || {}).innerText || '')), true);

  conf('2 lote L5 da ordem 903 entra; L4 em outra ordem e em outro catálogo também', await abre(A, [['360060', 6000, '903', 'L5'], ['360060', 4000, '904', 'L4'], [outro, 4000, '903', 'L4'], ['360060', 5000, '903', 'L4'], ['360060', 5500, '903', 'L4']]), [novo, novo, novo, [false, true, 'já está no Gel'], [false, true, 'não entra: repetida na lista']]);
  conf('2 mesma ordem sem o lote: só avisa', (await abre(A, [['360060', 6000, '903', '']])), [[false, false, 'confira: no Gel há ordem 903 · lote L4']]);
  /* devolução do juiz: ORD-CHAVE, ordem e lote com zeros à esquerda, espaços ou minúsculas são os mesmos; o lote é texto, L1 e L01 não */
  const ja1 = [false, true, 'já está no Gel'], n1 = (await meus()).length, c7 = await abre(A, [['360060', 10000, '000900', 'L1'], ['360060', 10000, ' 900 ', ' l1 '], [' 360060 ', 5000, '00903', 'l4'], ['360060', 7000, '000903', ''], ['360060', 7000, '000940', '0077'], ['360060', 7000, '940', '77'], ['360060', 7000, '900', 'L01']]);
  conf('2 a grafia da ordem e do lote não duplica', c7, [ja1, [false, true, 'não entra: repetida na lista'], ja1, [false, false, 'confira: no Gel há ordem 903 · lote L4'], novo, [false, true, 'não entra: repetida na lista'], novo]);
  await grava(A); conf('2 o texto original fica na tela e na base', (await meus()).slice(n1), [['000940', '0077', 7000], ['900', 'L01', 7000]]);
  conf('5 repetida na lista entra uma vez', await abre(A, [['360060', 8000, '920', 'R1'], ['360060', 8000, '920', 'R1']]), [novo, [false, true, 'não entra: repetida na lista']]);
  conf('3 o que não entra aparece com o motivo', await abre(A, [['360060', 8000, '921', 'R2'], ['999999', 10, '922', 'R3'], ['360060', 0, '923', 'R4']], [['360056', 0, '901', 'L2', 'sem quantidade'], ['999998', 7000, '902', 'L3', 'catálogo não está ativo no cadastro']]), [novo, [false, true, 'não entra: fora do cadastro do Gel'], [false, true, 'não entra: sem quantidade'], [false, true, 'não entra: sem quantidade'], [false, true, 'não entra: catálogo não está ativo no cadastro']]);
  await A.f.evaluate(() => { closeModal(); pcpSave({ lots: pcpCfg().lots.concat({ id: 'pl-livre', cat: S.catalogs.find(c => c.num === '360060').id, size: 9000, lot: '', ord: '', start: '2026-12-20', startFixed: true, done: false, createdAt: '2026-12-20' }) }); }); await A.p.waitForTimeout(1500);
  conf('1 com lote sem número no período, a ordem nova não vem marcada', await abre(A, [['360060', 8000, '930', 'S1']]), [[false, false, 'confira: já há lote deste catálogo sem número']]);
  conf('sem erro de JavaScript', [A.erros, B.erros], [[], []]);
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok gel-programa-pcp');
}).catch(e => { console.error(e); process.exit(1); });
