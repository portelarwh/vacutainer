// PREFS-PAGINAS (02/01/2027, contrato 8) · a marca de quem é o layout é uma só para todas as páginas da casca. Cada página confere de quem é o layout que ELA carregou e nunca grava no arquivo de outra pessoa.
//  volta: Ana usa a Produção e sai; a Bia entra e a Administração sincroniza primeiro; depois a Produção abre. O arquivo e a tela da Bia ficam com o layout dela. A Ana volta, e o dela também
//  abas: o mesmo com a Produção aberta na outra aba, que fica aberta durante a troca
//  lenta: a Produção está lendo o arquivo da Bia quando outra página já sincronizou a troca
//  guarda: o navegador demora a guardar o layout da Produção (IndexedDB): a página só recarrega, e a pessoa só é marcada, depois de guardado
//  velha: página que ainda mostra o layout da Ana, e muda algo, com a Bia já na sessão: não grava, volta ao layout da Bia e recarrega uma vez; o que outra página já anotou como escolha da Bia não se perde
//  mesma: a Ana sai e volta: nada muda, e nenhuma página recarrega sozinha
//  sem: sem ninguém na sessão, nada é lido nem gravado, e o que mudou na tela nesse tempo não vai para quem entrar
// Uso: node prefs-paginas.cjs [caso,caso…]. Pessoas e dados fictícios.
const assert = require('assert/strict'), crypto = require('crypto'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs'), falhas = [], so = (process.argv[2] || '').split(',').filter(Boolean);
const ANA = '9099', BIA = '9089', PIN = { [ANA]: '4829', [BIA]: '7305' }, P = 'pagina:oee', CH = 'kcOff', K = 'vac.grupos.paradas', NOVA = 'vac.grade.paradas', ONTEM = '2026-11-14T10:00:00.000Z', ANTES = '2026-11-13T10:00:00.000Z';
const senha = p => ({ alg: 'PBKDF2-SHA256', tam: 4, iter: 1000, sal: 'ab', hash: crypto.pbkdf2Sync(p, 'ab', 1000, 32, 'sha256').toString('hex'), em: '2026-11-01T08:00:00' });
const bases = B => { const a = B.cad.usuarios.find(u => u.codigo === ANA); B.cad.usuarios.push({ ...a, codigo: BIA, nome: 'Pessoa Fictícia B' }); for (const u of B.cad.usuarios) if (PIN[u.codigo]) u.senha = senha(PIN[u.codigo]); };
const arq = (id, nome, em) => ({ schema: 'vac-preferencias', schemaVersion: 1, usuario: id, atualizadoEm: em, por: 'oee', chaves: { [K]: { v: '{"' + nome + '":1}', em }, [P]: { v: JSON.stringify({ [CH]: [nome] }), em } } });
/* com top.__lenta, cada gravação do layout da Produção no navegador leva 1,5 s, na mesma transação: sair da página antes a desfaz, como num computador lento */
const lentidao = () => { const g = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v, k) { let l = false; try { l = k === 'prefs' && top.__lenta; } catch (e) { } if (!l) return g.apply(this, arguments); const t0 = performance.now(), um = this.get('x'), vai = q => { q.onsuccess = () => performance.now() - t0 < 1500 ? vai(this.get('x')) : g.call(this, v, k); }; vai(um); return um; }; };
const caso = (nome, abas, fn) => so.length && !so.includes(nome) ? null : duas('portal', 'Módulo Administração', async (A, B) => {
  const p = A.p; for (const x of [A, B]) if (x) x.p.setDefaultTimeout(30000);
  await p.evaluate(async L => { const d = await fixtureDir.getDirectoryHandle('Preferencias', { create: true }); for (const o of L) { const w = await (await d.getFileHandle(o.usuario + '.json', { create: true })).createWritable(); await w.write(JSON.stringify(o)); await w.close(); }
    const x = 'vac.app.' + vacAppHost.scope + '.'; for (const k of ['vac.login.forcar', x + 'vac.login.forcar', x + 'vac.prefs.forcar']) localStorage.setItem(k, '1'); }, [arq(ANA, 'DA_ANA', ONTEM), arq(BIA, 'DA_BIA', ANTES)]);
  const ler = async id => p.evaluate(async id => { for (let i = 0; ; i++) try { return JSON.parse(await (await (await (await fixtureDir.getDirectoryHandle('Preferencias')).getFileHandle(id + '.json')).getFile()).text()); } catch (e) { if (i > 20) throw e; await new Promise(r => setTimeout(r, 100)); } }, id);
  const dela = (F, n, q) => { assert.deepEqual(JSON.parse(F.chaves[P].v)[CH], [n], q + ': o layout da Produção no arquivo'); assert.equal(F.chaves[K].v, '{"' + n + '":1}', q + ': o resto do layout no arquivo'); };
  /* o quadro do módulo, já com a pessoa e a pasta; a recarga do layout pode trocar a página no meio da espera */
  const mod = async (x, t, id, fn = () => null) => { for (let i = 0; ; i++) try { const f = await quadro(x.p, 'Módulo ' + t); await f.waitForFunction(id => localStorage.getItem('vac.userId') === id && typeof vacPrefs !== 'undefined' && vacPastaAtual(), id); return [f, await f.evaluate(fn)]; } catch (e) { if (i > 5) throw e; await x.p.waitForTimeout(400); } };
  const sinc = async (x, t, id) => { for (let i = 0; ; i++) { const [f, r] = await mod(x, t, id, () => vacPrefs.sincronizar({ semRecarregar: true })); if (r.feito) return f; if (i > 9) throw new Error('não sincronizou: ' + JSON.stringify(r)); await x.p.waitForTimeout(500); } };
  const vai = (x, r) => x.p.evaluate(r => { location.hash = r; }, r);
  const prod = async (x, id) => { await vai(x, '#/oee'); await mod(x, 'Produção', id); await x.p.waitForTimeout(5000); await sinc(x, 'Produção', id); await x.p.waitForTimeout(2500); return (await mod(x, 'Produção', id))[0]; };
  const tela = async (f, n, q) => assert.deepEqual(await f.evaluate(k => App.prefs[k], CH), [n], q + ': a tela da Produção');
  const conta = async x => { await x.p.locator('button.avatar').click(); const f = await quadro(x.p, 'Módulo Administração'); await f.locator('#vlTroca').waitFor(); return f; };
  const digita = async (x, f, id) => { await f.locator('#vlId').fill(id); await f.locator('#vlOk').click(); await f.locator('#vlP1 input').first().click(); await x.p.keyboard.type(PIN[id]); await x.p.waitForFunction(id => vacAppHost.usuario?.codigo === id, id); };
  const troca = async (x, id) => { const f = await conta(x); await f.locator('#vlTroca').click(); await digita(x, f, id); };
  const sai = async x => { const f = await conta(x); await f.locator('#vlSair').click(); await x.p.waitForFunction(() => !vacAppHost.usuario?.codigo); return f; };
  /* Ana usa a Produção com o layout dela, escolhido na tela */
  const anaUsa = async x => { const f = await prod(x, ANA); await f.evaluate(k => { App.prefs[k] = ['DA_ANA']; savePrefs(); }, CH); await sinc(x, 'Produção', ANA); await vai(A, '#/portal'); await sinc(A, 'Administração', ANA); dela(await ler(ANA), 'DA_ANA', 'Ana, antes'); dela(await ler(BIA), 'DA_BIA', 'Bia, antes'); };
  await fn({ A, B, p, ler, dela, mod, sinc, vai, prod, tela, conta, digita, troca, sai, anaUsa });
  assert.deepEqual([...A.erros, ...(B ? B.erros : [])], [], 'erros na página');
}, abas, { bases, init: lentidao }).then(() => console.log('ok ' + nome), e => { falhas.push(nome); console.error('FALHA ' + nome + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 600)); });
(async () => {
  await caso('volta', ['A'], async ({ A, ler, dela, sinc, vai, prod, tela, troca, anaUsa }) => {
    await anaUsa(A); await troca(A, BIA); await sinc(A, 'Administração', BIA); await tela(await prod(A, BIA), 'DA_BIA', 'Bia'); dela(await ler(BIA), 'DA_BIA', 'Bia'); dela(await ler(ANA), 'DA_ANA', 'Ana, com a Bia na sessão');
    await vai(A, '#/portal'); await troca(A, ANA); await sinc(A, 'Administração', ANA); await tela(await prod(A, ANA), 'DA_ANA', 'Ana, de volta'); dela(await ler(ANA), 'DA_ANA', 'Ana, de volta'); dela(await ler(BIA), 'DA_BIA', 'Bia, depois'); });
  await caso('abas', ['A', 'A'], async ({ A, B, ler, dela, sinc, vai, prod, tela, troca }) => {
    /* as duas abas começam com a mesma tela. O relógio anda entre uma escolha e outra: na mesma hora, a segunda não conta como mais nova */
    let m = 0; for (const x of [A, B, A, B]) { m++; for (const y of [A, B]) await y.p.clock.setFixedTime(new Date(Date.parse('2026-11-15T12:00:00Z') + m * 60000)); const f = await prod(x, ANA); await f.evaluate(k => { App.prefs[k] = ['DA_ANA']; savePrefs(); }, 'kcOff'); } await sinc(B, 'Produção', ANA); await vai(A, '#/portal'); dela(await ler(ANA), 'DA_ANA', 'Ana, antes'); await troca(A, BIA); await sinc(A, 'Administração', BIA); await B.p.waitForFunction(id => vacAppHost.usuario?.codigo === id, BIA); await tela(await prod(B, BIA), 'DA_BIA', 'Bia, na outra aba'); dela(await ler(BIA), 'DA_BIA', 'Bia'); dela(await ler(ANA), 'DA_ANA', 'Ana'); });
  await caso('lenta', ['A'], async ({ A, p, ler, dela, mod, sinc, vai, prod, tela, troca, anaUsa }) => { await anaUsa(A); await troca(A, BIA);
    /* a Produção já leu a pessoa e espera o arquivo; a Administração termina a troca nesse meio tempo */
    await vai(A, '#/oee'); await mod(A, 'Produção', BIA, () => { const g = File.prototype.text, porta = new Promise(r => { parent.__solta = r; }); parent.__presa = false; File.prototype.text = Blob.prototype.text = async function () { if (/^9089\.json$/.test(this.name || '')) { parent.__presa = true; await porta; } return g.call(this); }; vacPrefs.sincronizar({ semRecarregar: true }); });
    await p.waitForFunction(() => window.__presa); await vai(A, '#/portal'); await sinc(A, 'Administração', BIA); await p.evaluate(() => __solta()); await p.waitForTimeout(2500);
    dela(await ler(BIA), 'DA_BIA', 'Bia, depois da leitura lenta'); await tela(await prod(A, BIA), 'DA_BIA', 'Bia'); dela(await ler(BIA), 'DA_BIA', 'Bia'); dela(await ler(ANA), 'DA_ANA', 'Ana'); });
  await caso('guarda', ['A'], async ({ A, p, ler, dela, sinc, prod, tela, troca, anaUsa }) => { await anaUsa(A); await p.evaluate(() => { window.__lenta = true; }); await troca(A, BIA); await sinc(A, 'Administração', BIA); await tela(await prod(A, BIA), 'DA_BIA', 'Bia'); dela(await ler(BIA), 'DA_BIA', 'Bia'); dela(await ler(ANA), 'DA_ANA', 'Ana'); });
  /* a casca troca o quadro de quem saiu; aqui a página da Ana é mantida, e a troca feita por outra página é posta direto no navegador: é o instante entre uma coisa e outra */
  await caso('velha', ['A'], async ({ A, p, ler, dela, sinc, anaUsa }) => { await anaUsa(A); const f = await sinc(A, 'Administração', ANA); await p.waitForTimeout(3000); const antes = await ler(BIA);
    await f.evaluate(([BIA, K, NOVA]) => { window.__velha = 1; vacLogin.abrir = () => { };   /* a pessoa trocada à mão abriria a janela de entrada, e com ela aberta a recarga espera (certo) */
      localStorage.setItem('vac.userId', BIA); localStorage.setItem('vac.prefs.dono', BIA); const t = new Date().toISOString(), b = '{"DA_BIA":1}', n = '{"ESCOLHA_BIA":1}';
      localStorage.setItem('vac.prefs.meta.' + BIA, JSON.stringify({ [NOVA]: t, __snap: { [K]: b, [NOVA]: n } })); localStorage.setItem(NOVA, n); localStorage.setItem(K, '{"TARDE_ANA":1}'); vacPrefs.sincronizar({ semRecarregar: true }); }, [BIA, K, NOVA]).catch(e => { if (!/context|navigat/i.test(e.message)) throw e; });
    await p.waitForTimeout(1500); const q = await (await p.locator('iframe[title="Módulo Administração"]').elementHandle()).contentFrame(); await q.waitForFunction(() => !window.__velha && typeof vacPrefs !== 'undefined', null, { timeout: 15000 });
    assert.equal(await q.evaluate(k => localStorage.getItem(k), K), '{"DA_BIA":1}', 'o que a página da Ana mudou volta ao layout da Bia'); assert.equal(await q.evaluate(k => localStorage.getItem(k), NOVA), '{"ESCOLHA_BIA":1}', 'a escolha da Bia, anotada por outra página, fica');
    dela(await ler(BIA), 'DA_BIA', 'Bia'); assert.ok([undefined, '{"ESCOLHA_BIA":1}'].includes((await ler(BIA)).chaves[NOVA]?.v)); assert.equal(antes.usuario, BIA); dela(await ler(ANA), 'DA_ANA', 'Ana'); });
  await caso('mesma', ['A'], async ({ A, p, ler, dela, mod, sinc, prod, tela, sai, digita, anaUsa }) => { await anaUsa(A); const f = await sai(A); await p.waitForTimeout(1500); await digita(A, f, ANA); await sinc(A, 'Administração', ANA); await tela(await prod(A, ANA), 'DA_ANA', 'Ana, de volta');
    await mod(A, 'Produção', ANA, () => { window.__fica = 1; }); await p.waitForTimeout(8000); assert.equal((await mod(A, 'Produção', ANA, () => window.__fica))[1], 1, 'a página não recarrega sozinha de novo'); dela(await ler(ANA), 'DA_ANA', 'Ana'); dela(await ler(BIA), 'DA_BIA', 'Bia'); });
  await caso('sem', ['A'], async ({ A, p, ler, dela, sinc, prod, tela, sai, digita, anaUsa }) => { await anaUsa(A); const f = await sai(A), a0 = await ler(ANA), b0 = await ler(BIA); await f.waitForFunction(() => typeof vacPrefs !== 'undefined');
    assert.deepEqual(await f.evaluate(async K => { localStorage.setItem(K, '{"NINGUEM":1}'); return vacPrefs.sincronizar({ semRecarregar: true }); }, K), { feito: false }); await p.waitForTimeout(4000); assert.deepEqual([await ler(ANA), await ler(BIA)], [a0, b0], 'sem sessão, nenhum arquivo muda');
    await digita(A, f, BIA); await sinc(A, 'Administração', BIA); await tela(await prod(A, BIA), 'DA_BIA', 'Bia'); dela(await ler(BIA), 'DA_BIA', 'Bia'); dela(await ler(ANA), 'DA_ANA', 'Ana'); });
  if (falhas.length) { console.error(falhas.length + ' falha(s): ' + falhas.join(', ')); process.exit(1); } console.log('ok prefs-paginas');
})();
