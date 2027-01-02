// O Linha busca os modelos oficiais do checklist (Gestao/modelos.json) sozinho, só leitura, mesmo em perfil sem Indicadores. Receptor v7 em Node, relógio controlado, dados fictícios.
//  1. configuração manual;  2. QR privado;  3. ao abrir, com chave de leitura ou de gravação, e no máximo 1 vez a cada 6 h;  4. falha: espera crescente, sem erro na tela;
//  5. ao entrar no Checklist;  6. mais velho não troca, inválido é recusado, versão nova troca;  7. celular ADM não perde pacote por publicar, rascunho nem proposta;  8. sem configuração, nada sai.
const assert = require('assert/strict'), { webcrypto } = require('crypto'), H = require('../../scripts/html.cjs');
const { comLinha, ok, GENTE } = require('./chk-fila-base.cjs');
const RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio', H6 = 6 * 36e5, MIN = 60e3;
const pac = (rev, x = {}) => ({ a: 'linha-modelos', v: 1, id: 'p' + rev, rev, geradoEm: '2026-12-' + String(10 + rev) + 'T10:00:00Z', semente: '1.4', aprovadas: [], cil: { categorias: [{ id: 'SEG', nome: 'Segurança', ordem: 1, ativo: true }],
  itens: [{ id: 'SEG-01', cat: 'SEG', o: 'Paramentação', como: 'Colocar EPI', crit: 'EPI completo', resp: 'Operador', min: 5, nivel: 1, gmp: false, ativo: true, vezes: 1, periodo: 'dia' }], centerline: [] }, form: { modelos: [] }, ...x });
// perfil sem Indicadores: Operação e Checklist
const SEMGES = { ...GENTE, perfis: GENTE.perfis.map(p => ({ ...p, celular: { op: true, man: false, ges: false, chk: true, enviar: p.celular.enviar } })) };
comLinha(async ({ drive, celular, ate }) => {
  const poe = (D, nome, o) => assert.equal(D.R.post({ token: GRAVA, sub: 'Gestao', nome, tipo: 'application/json', conteudo: typeof o === 'string' ? o : JSON.stringify(o) }).ok, true);
  const publica = (D, m, h) => { poe(D, 'modelos.json', m); poe(D, 'indice.json', { a: 'linha-gestao-indice', v: 1, geradoEm: '2026-12-23T10:00:00Z', por: { id: 'L1' }, md: { h: h || 'h' + m.rev }, dias: [] }); };
  const novo = m => { const D = drive(); D.props.TOKEN_LEITURA = LE; if (m) publica(D, m); return D; };
  const conta = D => ({ indice: D.pedidos.filter(o => o.nome === 'indice.json' && o.sub === 'Gestao').length, modelos: D.pedidos.filter(o => o.nome === 'modelos.json').length });
  const soLeu = D => assert.deepEqual(D.pedidos.filter(o => o.sub === 'Gestao' && o.acao !== 'ler'), [], 'nada foi gravado em Gestao/');
  const rev = m => m.evaluate(() => { const o = VAC_LINHA_MODELOS.oficial(); return o ? o.rev : null; });
  const cel = (D, o = {}) => celular(D, { ...o, ls: { 'linha.gente': SEMGES, ...o.ls } });
  const parado = m => m.evaluate(() => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }));
  // anda no relógio e espera a rodada de rede terminar; salto longo dispara cada intervalo uma vez, no fim (senão o prazo de 30 s do pedido vence no meio do salto)
  const anda = async (m, ms) => { await m.clock[ms > 1e4 ? 'fastForward' : 'runFor'](ms); for (let i = 0; i < 4; i++) { await parado(m); await m.evaluate(() => fetch(location.href).then(r => r.text()).then(() => 0)); } };
  // com pessoa no celular a entrada do módulo é a lista do turno; as perguntas oficiais ficam na aba Perguntas
  const perguntas = async m => { await m.click('[data-m="chk"]'); await m.locator('[data-a="aba"][data-k="perg"]').click(); };
  const LEITURA = { 'linha.backup': {}, 'linha.gestao.cfg': { url: RX, leitura: LE, origem: 'pagina' } }, SEM = { 'linha.backup': {} };

  { const D = novo(pac(1)), m = await cel(D, { ls: SEM }); await anda(m, 5000); assert.deepEqual(D.pedidos, [], 'sem configuração nada sai');
    await m.click('#dados'); await m.click('#bkCfg'); await m.fill('#bkU', RX); await m.fill('#bkT', GRAVA); await m.click('#bkSalva'); await m.clock.runFor(100); await ate(async () => await rev(m) === 1, 'modelos depois da configuração manual');
    assert.deepEqual(conta(D), { indice: 1, modelos: 1 }); assert.match(await m.locator('[data-m="chk"]').innerText(), /Checklist/); soLeu(D);
    await anda(m, 20 * MIN); assert.deepEqual(conta(D), { indice: 1, modelos: 1 }, 'não repete'); ok('configuração manual gravada: busca na hora, sem Indicadores; sem configuração nada sai'); await m.context().close(); }

  { const D = novo(pac(1)), m = await cel(D, { ls: SEM }), src = H.current().text('celular/linha').split('/* LINHA_DRIVE_PRIVADO */')[1];
    const api = new Function('crypto', src + ';return drivePrivado()')(webcrypto), P = await api.proteger({ a: 'linha-cadastro', v: 1, op: {}, gente: SEMGES.gente, perfis: SEMGES.perfis, meta: { linha: 'Linha Fictícia', geradoEm: '2026-12-23T13:00:00.000Z', cadRev: 8 } }, { url: RX, token: GRAVA, leitura: LE });
    m.removeAllListeners('dialog'); m.on('dialog', d => d.type() === 'prompt' ? d.accept(P.codigo) : d.accept());
    await m.click('#dados'); await m.click('#atu'); await m.setInputFiles('#arq', { name: 'c.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(P.pacote)) });
    await m.locator('text=Configuração do Drive salva neste aparelho.').waitFor(); await m.clock.runFor(100); await ate(async () => await rev(m) === 1, 'modelos depois do QR privado'); assert.deepEqual(conta(D), { indice: 1, modelos: 1 }); soLeu(D);
    ok('QR privado: os modelos chegam na hora'); await m.context().close(); }

  for (const [rot, ls, tok] of [['leitura', LEITURA, LE], ['gravação', {}, GRAVA]]) {
    const D = novo(pac(1)), m = await cel(D, { ls }); assert.equal(conta(D).indice, 0, 'a tela abre antes do primeiro pedido'); await m.clock.runFor(3000); await ate(async () => await rev(m) === 1, 'modelos ao abrir'); await anda(m, 100);
    assert.deepEqual(conta(D), { indice: 1, modelos: 1 }); assert.ok(D.pedidos.filter(o => o.sub === 'Gestao').every(o => o.token === tok)); soLeu(D);
    publica(D, pac(2)); for (let i = 0; i < 3; i++) { await m.abre(); await anda(m, 3000); } assert.deepEqual(conta(D), { indice: 1, modelos: 1 }, 'reabrir antes de 6 h não consulta'); assert.equal(await rev(m), 1);
    await anda(m, H6); await ate(async () => await rev(m) === 2, 'versão nova depois de 6 h'); assert.deepEqual(conta(D), { indice: 2, modelos: 2 });
    await anda(m, H6 + 2 * MIN); assert.deepEqual(conta(D), { indice: 3, modelos: 2 }, 'mesmo hash: só o índice'); ok('chave de ' + rot + ': busca ao abrir e no máximo 1 vez a cada 6 h'); await m.context().close(); }

  { const D = novo(pac(1)), hora = []; let agora = 0; D.antes = async (o, r) => { if (o.nome !== 'indice.json') return false; hora.push(agora); await r.abort(); return true; };
    const m = await cel(D); await anda(m, 3000); for (agora = 2; agora <= 60; agora += 2) await anda(m, 2 * MIN);
    assert.ok(hora.length >= 4 && hora.length <= 7, 'poucas tentativas em 1 h: ' + hora); const dif = hora.slice(1).map((h, i) => h - hora[i]); assert.ok(dif.every((d, i) => !i || d >= dif[i - 1]) && dif.at(-1) >= 8, 'a espera cresce: ' + hora);
    assert.equal(await m.locator('#bkToast, .toast').count(), 0); await perguntas(m); await m.locator('#ckVazio').waitFor(); await anda(m, 100); assert.equal(await m.locator('#ckErro').count(), 0, 'sem erro à toa');
    const n = hora.length; await m.abre(); await anda(m, 3000); assert.equal(hora.length, n, 'reabrir não fura a espera'); D.antes = null;
    const esc = v => m.evaluate(v => Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }), v), n0 = D.pedidos.length; await esc(true); await anda(m, 61 * MIN); assert.equal(D.pedidos.filter((o, i) => i >= n0 && o.nome === 'indice.json').length, 0, 'tela escondida não consulta'); await esc(false); await anda(m, MIN); await ate(async () => await rev(m) === 1, 'recupera sozinho');
    ok('falha: espera crescente, sem erro na tela, recupera sozinho'); await m.context().close(); }

  { const D = novo(), m = await cel(D); await anda(m, 3000); assert.deepEqual(conta(D), { indice: 1, modelos: 0 }, 'nada publicado: só o índice'); for (let i = 0; i < 20; i++) await anda(m, 3 * MIN); const n = conta(D).indice; assert.ok(n >= 3 && n <= 7, 'nada publicado também espera: ' + n);
    await m.evaluate(() => localStorage.removeItem('linha.modelos.auto')); publica(D, pac(1)); let solta; const segura = new Promise(r => { solta = r; }); D.antes = async () => { await segura; return false; }; await perguntas(m); await m.locator('#ckVazio').waitFor(); solta(); D.antes = null; await m.clock.runFor(100); await ate(async () => await rev(m) === 1, 'modelos ao entrar no Checklist'); assert.equal(conta(D).indice, n + 1);
    await anda(m, 6000); assert.equal(await m.locator('#ckVazio').count(), 0, 'a tela aberta se atualiza'); await m.locator('#ckCab').waitFor();
    // o hash já visto não impede de buscar de novo quando o aparelho perdeu os modelos
    await m.evaluate(() => { localStorage.setItem('linha.gestao.mdh', 'h1'); localStorage.removeItem('linha.modelos'); }); await m.abre(); await anda(m, 3000); await ate(async () => await rev(m) === 1, 'perdidos e buscados de novo');
    ok('ao entrar no Checklist sem modelos, busca na hora e a tela se atualiza'); await m.context().close(); }

  { const D = novo(pac(3)), g = m => m.evaluate(() => localStorage.getItem('linha.modelos')), m = await cel(D, { ls: { 'linha.modelos': pac(5) } }); const antes = await g(m); await anda(m, 3000); assert.deepEqual(conta(D), { indice: 1, modelos: 1 }); assert.equal(await g(m), antes, 'mais velho não troca');
    publica(D, pac(9, { cil: { categorias: [], itens: [], centerline: [] } })); await anda(m, H6); assert.equal(await g(m), antes, 'inválido não troca'); assert.match(await m.evaluate(() => VAC_LINHA_MODELOS.erro()), /inválidos/, 'a recusa é a mesma dos Indicadores'); soLeu(D);
    ok('mais velho ou inválido nunca troca o guardado'); await m.context().close(); }

  { const D = novo(pac(3)), rasc = JSON.stringify({ base: 5, mudancas: [{ k: 'x' }], enviada: { id: 'prop-1' } });
    const m = await cel(D, { eu: 'L1', adm: true, ls: { 'linha.modelos': pac(5), 'linha.gestao.mdPend': '1', 'linha.modelos.rascunho': rasc } }); D.antes = async (o, r) => { if (o.sub !== 'Gestao/equipe') return false; await r.abort(); return true; };   // a rodada dos Indicadores para antes dos modelos
    await anda(m, 3000); await anda(m, 2 * MIN); assert.equal(conta(D).modelos, 1, JSON.stringify(D.pedidos.map(o => [o.acao, o.sub, o.nome]))); assert.deepEqual(await m.evaluate(() => [JSON.parse(localStorage.getItem('linha.modelos')).rev, localStorage.getItem('linha.gestao.mdPend'), localStorage.getItem('linha.modelos.rascunho')]), [5, '1', rasc]); soLeu(D);
    D.antes = null; await m.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(D.R.json('Gestao/modelos.json').rev, 5, 'o pendente continua sendo publicado pelo caminho de sempre');
    ok('celular ADM: pacote por publicar, rascunho e proposta ficam'); await m.context().close(); }

  // com modelos no aparelho, a primeira busca que falha tenta de novo em minutos, não em 6 h; respondeu, volta às 6 h
  { const D = novo(pac(2)), m = await cel(D, { ls: { 'linha.modelos': pac(1) } }); let n = 0; D.antes = async (o, r) => { if (o.nome !== 'indice.json') return false; n++; await r.abort(); return true; }; await anda(m, 3000); assert.equal(n, 1); await anda(m, 2 * MIN); assert.equal(n, 2, 'tenta de novo em minutos'); for (let i = 0; i < 30; i++) await anda(m, 2 * MIN); assert.ok(n >= 4 && n <= 8, 'a espera cresce: ' + n);
    D.antes = null; for (let i = 0; i < 32; i++) await anda(m, 2 * MIN); await ate(async () => await rev(m) === 2, 'versão nova assim que o Drive volta'); const k = conta(D).indice; for (let i = 0; i < 10; i++) await anda(m, 20 * MIN); assert.equal(conta(D).indice, k, 'depois de responder, 6 h'); ok('com modelos no aparelho, falha também tenta de novo em minutos'); await m.context().close(); }
}).catch(e => { console.error(e); process.exit(1); });
