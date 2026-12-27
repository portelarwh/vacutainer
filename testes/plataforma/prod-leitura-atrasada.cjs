// LEITURA-ATRASADA (27/12/2026) · leitura automática da pasta (volta do foco, ciclo de 1 min, 2,5 s depois de gravar) que ainda corre quando a página
// deixa a pasta ou troca de pasta. A leitura fica presa no teste e é solta depois da troca: a ordem é sempre a mesma. Antes, a que chegava atrasada
// apagava o cadastro montado (abono recusado por "Cadastre um tipo de parada...", OEE sem meta) e punha a base da pasta por cima da que a pessoa abriu.
// Dados fictícios (OPFS e base em memória); 1 navegador.
const abrir = require('./pasta-ficticia.cjs');
abrir('oee', 'Módulo Produção', async (f, p, erros) => {
  const falhas = [], conf = (n, o, e) => { const ok = JSON.stringify(o) === JSON.stringify(e); console.log((ok ? 'ok    ' : 'FALHA ') + n + (ok ? '' : ' → ' + JSON.stringify(o) + ' · esperado ' + JSON.stringify(e))); if (!ok) falhas.push(n); };
  await f.waitForFunction(() => Store.S.mode === 'pasta' && Store.S.cadDoc && !Store.S.dirty && !Store.S.saving, null, { timeout: 60000 });
  await f.evaluate(() => {
    const T = window.__L = { be: Store.S.backend, texto: Store.serialize(Store.S.db), cad: JSON.stringify(Store.S.cadDoc) };
    /* prende a próxima leitura de `nome` em `be`; solta(): a leitura termina e tudo o que dependia dela roda até o fim */
    T.prende = (be, nome) => { const o = be[nome]; let abre, chegou; const porta = new Promise(r => { abre = r; }), entrou = new Promise(r => { chegou = r; });
      be[nome] = async (...a) => { be[nome] = o; const r = await o.apply(be, a); chegou(); await porta; return r; }; return { entrou, abre }; };
    T.pasta = async () => { document.querySelectorAll('.overlay').forEach(o => o.remove()); await Store.connect(T.be, { ask: false }); await Store.readCadastro(); };
    T.outra = (nome, muda, cad) => { const d = JSON.parse(T.texto); d.baseId = 'base-' + nome; d.databaseVersion += 7; d.saveId = 'sv-' + nome; d.auditLog = (d.auditLog || []).concat({ id: 'a-' + nome, ts: '2026-11-15T10:00:00Z', user: 'Pessoa Fictícia', action: 'edição', entity: 'prova', entityId: nome, field: 'x', before: '', after: '1' }); muda && muda(d);
      const b = MemoryBackend(JSON.stringify(d)); b.pastaId = nome; b.files.siblings = { 'vacutainer-cadastros.json': JSON.stringify(cad || JSON.parse(T.cad)) }; return b; };
    T.ve = () => { const S = Store.S, L = (S.db.productionDays || []).filter(d => !d.deleted), r = Engine.periodResult(S.db, L, {}); return { modo: S.mode, status: S.status, base: S.db.baseId, codigos: S.db.downtimeCodes.length, turnos: S.db.shifts.length, metas: S.db.targets.length, oee: r.oee, meta: r.target ?? r.meta ?? null }; };
    T.abono = () => { const d = curDay(); try { Actions.saveAbono(d.id, d.shifts[0].id, { minutes: 5, motivo: 'fictício' }); return 'ok'; } catch (e) { return e.message; } };
  });
  /* 1 · sem a pasta (modo local) com a releitura presa: o caso do T26 */
  let r = await f.evaluate(async () => { const T = __L, a = T.ve(), g = T.prende(T.be, 'read'), c = Store.checkExternal(); await g.entrou; await Store.startLocal(Store.S.db); g.abre(); await c; const v = T.ve(); return { a, v, abono: T.abono() }; });
  conf('modo local: o cadastro continua montado e a base é a mesma', r.v, { ...r.a, modo: 'local', status: 'cache' }); conf('modo local: o abono entra', r.abono, 'ok');
  /* 2 · a pessoa abre um arquivo: a janela fecha, o foco volta e dispara a releitura da pasta */
  r = await f.evaluate(async () => { const T = __L; await T.pasta(); const a = T.ve(), g = T.prende(T.be, 'read'); window.dispatchEvent(new Event('focus')); await g.entrou; const b = T.outra('arquivo'); await Store.openFileFallback(b.files.base, 'copia.json'); g.abre(); await new Promise(r => setTimeout(r, 0)); await Store.checkExternal(); for (let i = 0; i < 20; i++) await new Promise(r => setTimeout(r, 50)); return { a, v: T.ve(), abono: T.abono() }; });
  conf('arquivo aberto: continua o arquivo na tela, com o cadastro e o mesmo OEE', r.v, { ...r.a, modo: 'arquivo', status: 'arquivo', base: 'base-arquivo' }); conf('arquivo aberto: o abono entra', r.abono, 'ok');
  /* 3 · troca de pasta com a releitura da anterior presa */
  r = await f.evaluate(async () => { const T = __L; await T.pasta(); const a = T.ve(), g = T.prende(T.be, 'read'), c = Store.checkExternal(); await g.entrou; await Store.connect(T.outra('nova'), { ask: false }); await Store.readCadastro(); g.abre(); await c; return { a, v: T.ve() }; });
  conf('troca de pasta: fica a base da pasta nova', r.v, { ...r.a, base: 'base-nova' });
  /* 4 · troca de pasta com a leitura do cadastro da anterior presa: vale o cadastro da pasta nova */
  r = await f.evaluate(async () => { const T = __L; await T.pasta(); const cad = JSON.parse(T.cad); cad.rev = 999; const nome = T.be.readSiblingStrict ? 'readSiblingStrict' : 'readSibling', g = T.prende(T.be, nome), c = Store.readCadastro(); await g.entrou; await Store.connect(T.outra('nova2', null, cad), { ask: false }); await Store.readCadastro(); g.abre(); await c; return [Store.S.cadDoc && Store.S.cadDoc.rev, Store.S.cadastro && Store.S.cadastro.rev, Store.S.cadastroEstado]; });
  conf('troca de pasta: fica o cadastro da pasta nova', r, [999, 999, 'ok']);
  conf('sem erro de JavaScript', erros, []);
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok LEITURA-ATRASADA');
}).catch(e => { console.error(e); process.exit(1); });
