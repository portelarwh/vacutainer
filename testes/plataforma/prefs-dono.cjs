// PREFS-DONO (01/01/2027) · o layout de cada pessoa (vacPrefs, 00. Bases/Preferencias/<ID>.json) não vai para o arquivo de outra: outra pessoa entra, por outra aba, enquanto a pasta responde.
//  controle: a mudança e o Restaurar meu layout da Ana vão para o arquivo dela
//  leitura: a pasta demora para ler o arquivo da Ana; gravação: demora para gravar o arquivo da Ana; restaurar: demora para ler depois do clique em Restaurar meu layout; restaurar-saida: demora para gravar, a Ana sai e volta
// Em todos, o arquivo da Bia fica com o layout dela, também depois da mudança seguinte dela. A troca é a de verdade, pela casca. Pessoas e dados fictícios.
// Uso: node prefs-dono.cjs [caso,caso…]
const assert = require('assert/strict'), crypto = require('crypto'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs'), falhas = [], so = (process.argv[2] || '').split(',').filter(Boolean);
const ANA = '9099', BIA = '9089', PIN = { [ANA]: '4829', [BIA]: '7305' }, K = 'vac.grupos.paradas', NOVA = 'vac.grade.paradas', ONTEM = '2026-11-14T10:00:00.000Z', ANTES = '2026-11-13T10:00:00.000Z';   /* a escolha da Ana é mais nova: é o caso em que ela ganharia da escolha da Bia */
const senha = p => ({ alg: 'PBKDF2-SHA256', tam: 4, iter: 1000, sal: 'ab', hash: crypto.pbkdf2Sync(p, 'ab', 1000, 32, 'sha256').toString('hex'), em: '2026-11-01T08:00:00' });
const bases = B => { const a = B.cad.usuarios.find(u => u.codigo === ANA); B.cad.usuarios.push({ ...a, codigo: BIA, nome: 'Pessoa Fictícia B' }); for (const u of B.cad.usuarios) if (PIN[u.codigo]) u.senha = senha(PIN[u.codigo]); };
const arqDe = (id, v, em) => ({ schema: 'vac-preferencias', schemaVersion: 1, usuario: id, atualizadoEm: em, por: 'paradas', chaves: { [K]: { v, em } } });
const caso = (m, abas, fn) => so.length && !so.includes(m) ? null : duas('paradas', 'Módulo Paradas', async (A, B) => {
  const p = A.p, ler = id => p.evaluate(async id => { const d = await fixtureDir.getDirectoryHandle('Preferencias'); try { return JSON.parse(await (await (await d.getFileHandle(id + '.json')).getFile()).text()); } catch (e) { return null; } }, id);
  /* só as chaves do teste: a Produção, aberta antes no mesmo navegador, grava as dela ('pagina:oee') */
  const val = F => F && Object.fromEntries(Object.entries(F.chaves).filter(([k]) => k === K || k === NOVA).map(([k, x]) => [k, x.herda ? 'herda' : x.v]));
  const sessao = (x, id) => x.p.waitForFunction(id => (JSON.parse(localStorage.getItem('vac.app.' + vacAppHost.scope + '.vac.sessao') || '{}').id || '') === id, id);
  const conta = async x => { await x.p.locator('button.avatar').click(); const f = await quadro(x.p, 'Módulo Administração'); await f.locator('#vlTroca').waitFor(); await f.evaluate(() => { window.__vacPrazoTrocaMs = 1000; window.confirm = () => true; }); return f; };
  /* a tela da conta lê sozinha o arquivo da pessoa até 2 s depois de ligar a pasta: espera essa leitura acabar, senão ela é que fica presa, e o Restaurar termina antes da troca */
  const contaLida = async x => { const f = await conta(x); await f.waitForFunction(() => vacPrefs.ultimo); return f; };
  const entraBia = async antes => { const f = await conta(B); if (antes) await antes(); await f.locator('#vlTroca').click(); await f.locator('#vlId').fill(BIA); await f.locator('#vlOk').click(); await f.locator('#vlP1 input').first().click(); await B.p.keyboard.type(PIN[BIA]); await sessao(A, BIA); };
  for (const x of [A, B]) if (x) x.p.setDefaultTimeout(20000);
  await p.evaluate(async ([a, b]) => { const d = await fixtureDir.getDirectoryHandle('Preferencias', { create: true }); for (const o of [a, b]) { const w = await (await d.getFileHandle(o.usuario + '.json', { create: true })).createWritable(); await w.write(JSON.stringify(o)); await w.close(); }
    const x = 'vac.app.' + vacAppHost.scope + '.'; for (const k of ['vac.login.forcar', x + 'vac.login.forcar', x + 'vac.prefs.forcar']) localStorage.setItem(k, '1'); }, [arqDe(ANA, '{"DA_ANA":1}', ONTEM), arqDe(BIA, '{"DA_BIA":1}', ANTES)]);
  /* a 1ª sincronização da Ana, antes da espera */
  const sinc = f => f.evaluate(() => vacPrefs.sincronizar({ semRecarregar: true })); await A.f.waitForFunction(() => vacPrefs && vacPastaAtual()); await p.waitForTimeout(2500); assert.equal((await sinc(A.f)).feito, true);
  /* prende o primeiro acesso ao arquivo (getFile: leitura; close: fim da escrita) no quadro f, até solta() */
  const prende = (f, nome, modo) => f.evaluate(([nome, modo]) => { parent.__av = []; const t = toast; toast = (...a) => { parent.__av.push(String(a[0])); return t(...a); }; const P = FileSystemFileHandle.prototype, k = modo === 'close' ? 'createWritable' : 'getFile', g = P[k]; parent.__presa = false; const porta = new Promise(r => { parent.__solta = r; }); let uma = false;
    P[k] = async function (...a) { const meu = this.name === nome && !uma; if (meu) uma = true; const esp = () => { parent.__presa = true; return porta; }; if (meu && modo !== 'close') await esp(); const r = await g.apply(this, a); if (meu && modo === 'close') { const c = r.close.bind(r); r.close = async () => { await esp(); return c(); }; } return r; }; }, [nome, modo]);
  const presa = () => p.waitForFunction(() => window.__presa), solta = async () => { await p.evaluate(() => __solta()); await p.waitForTimeout(4000); };
  /* a Bia muda outra coisa no quadro dela: o arquivo dela fica com o que era dela e essa mudança */
  const daBia = async () => { const F0 = val(await ler(BIA)); assert.deepEqual(F0, { [K]: '{"DA_BIA":1}' }, 'o arquivo da Bia logo depois da espera');
    const f = await quadro(p, 'Módulo Paradas'); await f.waitForFunction(id => localStorage.getItem('vac.userId') === id && vacPastaAtual(), BIA); await sinc(f); await f.evaluate(k => localStorage.setItem(k, '{"nova":1}'), NOVA); await sinc(f); await p.waitForTimeout(500);
    const F = await ler(BIA); assert.equal(F.usuario, BIA); assert.deepEqual(val(F), { [K]: '{"DA_BIA":1}', [NOVA]: '{"nova":1}' }, 'o arquivo da Bia depois da mudança dela'); assert.equal((await ler(ANA)).usuario, ANA); };
  await fn({ A, B, p, ler, val, sinc, conta, contaLida, entraBia, prende, presa, solta, daBia, muda: () => A.f.evaluate(k => localStorage.setItem(k, '{"MAIS_ANA":1}'), NOVA) });
  assert.deepEqual([...A.erros, ...(B ? B.erros : [])], [], 'erros na página');
}, abas, { bases }).then(() => console.log('ok ' + m), e => { falhas.push(m); console.error('FALHA ' + m + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 700)); });
(async () => {
  await caso('controle', ['A'], async ({ A, ler, val, sinc, muda, prende, presa, solta, contaLida }) => {
    await prende(A.f, ANA + '.json.tmp', 'close'); await muda(); const r = sinc(A.f); await presa(); await solta(); assert.equal((await r).feito, true);
    assert.deepEqual(val(await ler(ANA)), { [K]: '{"DA_ANA":1}', [NOVA]: '{"MAIS_ANA":1}' }, 'a mudança vai para o arquivo da Ana');
    const f = await contaLida(A); await prende(f, ANA + '.json', 'getFile'); await f.click('#vlLay'); await presa(); await solta(); assert.deepEqual(val(await ler(ANA)), { [K]: 'herda', [NOVA]: 'herda' }, 'Restaurar meu layout vale no arquivo da Ana'); });
  await caso('leitura', ['A', 'A'], async ({ A, sinc, entraBia, prende, presa, solta, daBia }) => { await prende(A.f, ANA + '.json', 'getFile'); sinc(A.f).catch(() => { }); await presa(); await entraBia(); await solta(); await daBia(); });
  await caso('gravacao', ['A', 'A'], async ({ A, p, sinc, muda, entraBia, prende, presa, solta, daBia, ler, val }) => { await prende(A.f, ANA + '.json.tmp', 'close'); await muda(); sinc(A.f).catch(() => { }); await presa();
    /* a conta aberta na outra aba, ainda com a Ana na sessão, faz uma das páginas abertas gravar a mudança dela: essa vale; a presa é a que termina depois da troca */
    const DELA = { [K]: '{"DA_ANA":1}', [NOVA]: '{"MAIS_ANA":1}' }; await entraBia(async () => { for (let i = 0; i < 150 && !(NOVA in val(await ler(ANA))); i++) await p.waitForTimeout(100); assert.deepEqual(val(await ler(ANA)), DELA, 'a mudança da Ana, gravada antes da troca'); }); await solta(); await daBia();
    assert.deepEqual(val(await ler(ANA)), DELA, 'o arquivo da Ana fica como estava'); assert.deepEqual(await p.evaluate(async () => { const L = []; for await (const n of (await fixtureDir.getDirectoryHandle('Preferencias')).keys()) L.push(n); return L.sort(); }), [BIA + '.json', ANA + '.json'], 'nenhum arquivo provisório fica na pasta'); });
  await caso('restaurar', ['A', 'A'], async ({ A, p, contaLida, entraBia, prende, presa, solta, daBia, ler, val }) => { const f = await contaLida(A); await prende(f, ANA + '.json', 'getFile'); await f.click('#vlLay'); await presa(); await entraBia(); await solta(); const av = await p.evaluate(() => __av); await daBia();
    assert.deepEqual(val(await ler(ANA)), { [K]: '{"DA_ANA":1}' }, 'o arquivo da Ana fica como estava'); assert.ok(av.some(t => /A pessoa mudou.*layout não foi restaurado/.test(t)), 'sem aviso: ' + JSON.stringify(av)); });
  /* a Ana sai (ninguém entra) enquanto o arquivo dela é gravado e depois volta: o aviso diz que não foi restaurado, e não foi mesmo, nem neste navegador nem no arquivo */
  await caso('restaurar-saida', ['A', 'A'], async ({ A, B, p, conta, contaLida, sinc, prende, presa, solta, ler, val }) => { const f = await contaLida(A), nav = () => A.f.evaluate(k => localStorage.getItem(k), K); await prende(f, ANA + '.json.tmp', 'close'); await f.click('#vlLay'); await presa();
    const g = await conta(B); await g.locator('#vlSair').click(); await p.waitForFunction(() => !localStorage.getItem('vac.app.' + vacAppHost.scope + '.vac.userId')); await solta(); const av = await p.evaluate(() => __av); assert.ok(av.some(t => /A pessoa mudou.*layout não foi restaurado/.test(t)), 'sem aviso: ' + JSON.stringify(av)); assert.equal(await nav(), '{"DA_ANA":1}', 'o layout deste navegador fica como estava');
    await g.locator('#vlId').fill(ANA); await g.locator('#vlOk').click(); await g.locator('#vlP1 input').first().click(); await B.p.keyboard.type(PIN[ANA]); await p.waitForFunction(id => (JSON.parse(localStorage.getItem('vac.app.' + vacAppHost.scope + '.vac.sessao') || '{}').id || '') === id, ANA);
    const h = await quadro(p, 'Módulo Paradas'); await h.waitForFunction(id => localStorage.getItem('vac.userId') === id && vacPastaAtual(), ANA); await sinc(h); await p.waitForTimeout(500); assert.deepEqual(val(await ler(ANA)), { [K]: '{"DA_ANA":1}' }, 'o arquivo da Ana depois de ela voltar'); });
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exit(1); } console.log('ok prefs-dono');
})();
