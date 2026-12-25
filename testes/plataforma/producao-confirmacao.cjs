// PROD-CONF (22/12/2026): a Produção só dá a gravação por confirmada com a prova da própria gravação e revê por 24 h as confirmadas.
// Casos determinísticos com a base em memória (MemoryBackend) e uma "estação B" que grava direto no arquivo:
//  A  outra estação lê antes e grava depois da nossa conferência (mesma versão, gravação dela): a nossa volta para a fila e é gravada de novo;
//  B  na conferência, versão maior que a nossa sem as nossas alterações: não é "salvo", reaplica;
//  C  conferência falhou e, antes da gravação seguinte, outra linhagem gravou por cima: não sai da fila;
//  D  mesmo campo mudado pelas duas: nunca em silêncio; conflito com o que a outra pessoa gravou e o digitado preservado;
//  E  campos diferentes: junta sem conflito;
//  F  backup recolocado (versão menor), outra base e restauração/importação: nada é reaplicado, aviso;
//  G  reaplicar não soma duas vezes; H troca de pasta esvazia a lista; I auditoria grande (60 mil registros) não corta nem atrasa;
//  J  importação sem fila de alterações sobrescrita antes da conferência não é "salvo"; K a outra estação leu duas versões atrás: as duas
//     nossas voltam (não é "base anterior"); L restauração cuja gravação falhou não vira conflito falso na releitura; M pendência reaberta sem auditoria própria, sobrescrita
//     antes da conferência, não é "salvo"; P peso com 60 mil auditorias.
// Juiz da coordenação (22/12/2026): Q correção da mesma célula durante a gravação; R sem conflito falso consigo mesma; S importação de
//     metas não é restauração; T três estações; U criado e editado voltam com o mesmo ID; V volta no nome de quem fez; W "Gravar agora"
//     com outra gravação da mesma versão; X sem auditoria sem mudança; Y aviso com a hora da parada.
// Dados fictícios.
const { chromium } = require('playwright'), path = require('path'), assert = require('assert/strict');
const ROOT = path.resolve(__dirname, '../..');
process.chdir(ROOT);
(async () => {
  const srv = require(ROOT + '/scripts/servidor-testes.cjs').server(); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')());
  try {
    const p = await (await b.newContext()).newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto('http://127.0.0.1:' + srv.address().port + '/__modulos__/OEE-Vacutainer.html');
    await p.waitForFunction(() => typeof Store !== 'undefined' && Store.S && Store.S.db && typeof MemoryBackend === 'function', null, { timeout: 60000 });
    const so = process.argv.slice(2);
    const casos = await p.evaluate(async so => {
      const espera = ms => new Promise(r => setTimeout(r, ms));
      const ate = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await espera(50); } return false; };
      const eventos = []; Store.on(w => eventos.push(w));
      let nB = 0;
      /* estação B: grava direto no arquivo a partir de um texto anterior (outra linhagem), com a própria auditoria */
      const gravaB = (be, deTexto, versao, mut, campo) => { const d = JSON.parse(deTexto); mut(d.settings); nB++;
        d.auditLog.push({ id: 'au_B' + nB, ts: U.nowIso(), user: 'Estação B', action: 'edição', entity: 'config', entityId: campo || 'b', field: campo || 'b', before: null, after: JSON.stringify(d.settings[campo || 'b'] ?? null), dbVersion: versao });
        d.databaseVersion = versao; d.saveId = 'svB' + nB; d.lastModifiedBy = 'Estação B'; be.files.base = JSON.stringify(d); };
      const muda = (campo, valor) => Store.mutate((db, audit) => { const antes = db.settings[campo] ?? null; db.settings[campo] = valor; audit({ action: 'edição', entity: 'config', entityId: campo, field: campo, before: antes, after: valor }); });
      const nova = async (v = 40, aud = 0, ajuste) => { const b0 = Model.emptyBase('teste'); b0.databaseVersion = v; if (ajuste) ajuste(b0);
        for (let i = 0; i < aud; i++) b0.auditLog.push({ id: 'au_old' + i, ts: '2026-11-01T00:00:00Z', user: 'Antiga', action: 'edição', entity: 'config', entityId: 'z', field: 'z', before: i, after: i + 1, dbVersion: 1 });
        const be = MemoryBackend(JSON.stringify(b0)); Object.assign(Store.S, { conflict: null, dirty: false, ops: [], opsOk: true, ultimaEscrita: null }); await Store.IDB.troca([], (await Store.IDB.chaves('pend:')).concat(['pending'])); await Store.connect(be); Store.S.lastDailyBackup = Store.S.db.baseId + '|' + U.today(); eventos.length = 0; return be; };
      const arq = be => JSON.parse(be.files.base);
      const mudaC = (campo, valor) => Store.mutate((db, audit) => { const antes = db.settings[campo] ?? null; db.settings[campo] = valor; audit({ action: 'edição', entity: 'config', entityId: campo, field: campo, before: antes, after: valor, coalesce: true }); });
      const quieto = () => ate(() => !Store.S.dirty && !Store.S.saving);
      const out = {}, quer = n => !so.length || so.some(s => n.startsWith(s));

      if (quer('A')) { const be = await nova(); const t40 = be.files.base;
        muda('x', 'A1'); await Store.flush();
        const st1 = Store.S.status;
        gravaB(be, t40, 41, s => { s.y = 'B1'; }, 'y');
        await Store.checkExternal(); await quieto(); await espera(1500); await quieto();
        const f = arq(be); out.A = { st1, x: f.settings.x ?? null, y: f.settings.y ?? null, v: f.databaseVersion, status: Store.S.status, tela: Store.S.db.settings.y ?? null, aviso: eventos.includes('voltaram') }; }

      if (quer('B')) { const be = await nova(); const t40 = be.files.base, wr = be.write.bind(be); let armar = true;
        be.write = async t => { await wr(t); if (armar) { armar = false; gravaB(be, t40, 41, s => { s.y = 'B1'; }, 'y'); gravaB(be, be.files.base, 42, s => { s.w = 'B2'; }, 'w'); } };
        muda('x', 'A1'); try { await Store.flush(); } catch (e) { }
        const st1 = Store.S.status, dirty1 = Store.S.dirty;
        await espera(1600); await quieto();
        const f = arq(be); out.B = { st1, dirty1, x: f.settings.x ?? null, y: f.settings.y ?? null, w: f.settings.w ?? null, v: f.databaseVersion, status: Store.S.status }; }

      if (quer('C')) { const be = await nova(); const t40 = be.files.base, wr = be.write.bind(be), rd = be.read.bind(be); let armar = true;
        be.write = async t => { await wr(t); if (armar) { armar = false; be.read = async () => { be.read = rd; throw new DOMException('rede instável (simulada)', 'NetworkError'); }; } };
        muda('x', 'A1'); try { await Store.flush(); } catch (e) { }
        gravaB(be, t40, 41, s => { s.y = 'B1'; }, 'y'); gravaB(be, be.files.base, 42, s => { s.w = 'B2'; }, 'w');
        muda('z', 'A2'); try { await Store.flush(); } catch (e) { } await espera(1600); await quieto();
        const f = arq(be); out.C = { x: f.settings.x ?? null, z: f.settings.z ?? null, y: f.settings.y ?? null, w: f.settings.w ?? null, status: Store.S.status }; }

      if (quer('D')) { const be = await nova(40, 0, b0 => { b0.settings.x = 'orig'; }); const t40 = be.files.base;
        muda('x', 'A');
        gravaB(be, t40, 41, s => { s.x = 'B'; }, 'x');
        try { await Store.flush(); } catch (e) { }
        const f = arq(be), c = Store.S.conflict || {};
        out.D = { x: f.settings.x, status: Store.S.status, tela: Store.S.db.settings.x, dirty: Store.S.dirty, texto: JSON.stringify(c.choques || null) }; }

      if (quer('E')) { const be = await nova(); const t40 = be.files.base;
        muda('x', 'A'); gravaB(be, t40, 41, s => { s.y = 'B'; }, 'y');
        try { await Store.flush(); } catch (e) { }
        const f = arq(be); out.E = { x: f.settings.x, y: f.settings.y, status: Store.S.status }; }

      if (quer('F')) { out.F = {};
        { const be = await nova(); const t40 = be.files.base; muda('x', 'A1'); await Store.flush();
          be.files.base = t40;   /* backup da versão 40 recolocado na pasta */
          await Store.checkExternal(); await espera(1600); await quieto();
          const f = arq(be); out.F.menor = { x: f.settings.x ?? null, v: f.databaseVersion, dirty: Store.S.dirty, aviso: eventos.includes('base-anterior'), lista: Store.S.confirmadas ? Store.S.confirmadas.length : null }; }
        { const be = await nova(); muda('x', 'A1'); await Store.flush();
          const o = Model.emptyBase('outra'); o.databaseVersion = 45; o.saveId = 'svOutra'; be.files.base = JSON.stringify(o);
          await Store.checkExternal(); await espera(1600); await quieto();
          const f = arq(be); out.F.outra = { x: f.settings.x ?? null, v: f.databaseVersion, aviso: eventos.includes('base-anterior') }; }
        { const be = await nova(); const t40 = be.files.base; muda('x', 'A1'); await Store.flush();
          const d = JSON.parse(t40); d.auditLog.push({ id: 'au_rest', ts: U.nowIso(), user: 'Estação B', action: 'restauração de backup', entity: 'base', entityId: d.baseId, before: 'versão 41', after: 'backup', dbVersion: 42 }); d.databaseVersion = 42; d.saveId = 'svRest';
          be.files.base = JSON.stringify(d);
          await Store.checkExternal(); await espera(1600); await quieto();
          const f = arq(be); out.F.restauracao = { x: f.settings.x ?? null, v: f.databaseVersion, aviso: eventos.includes('base-anterior') }; } }

      if (quer('G')) { const be = await nova(); const t40 = be.files.base;
        Store.mutate((db, audit) => { db.settings.n = (db.settings.n || 0) + 1; audit({ action: 'contagem', entity: 'config', entityId: 'n', field: 'n', before: db.settings.n - 1, after: db.settings.n }); }); await Store.flush();
        gravaB(be, t40, 41, s => { s.y = 'B'; }, 'y');
        for (let i = 0; i < 3; i++) { await Store.checkExternal(); await espera(1500); await quieto(); }
        const f = arq(be); out.G = { n: f.settings.n ?? null, y: f.settings.y ?? null, contagens: f.auditLog.filter(a => a.action === 'contagem').length, status: Store.S.status }; }

      if (quer('H')) { await nova(); muda('x', 'A1'); await Store.flush(); const antes = Store.S.confirmadas ? Store.S.confirmadas.length : null;
        await nova(); out.H = { antes, depois: Store.S.confirmadas ? Store.S.confirmadas.length : null }; }

      if (quer('I')) { const be = await nova(40, 60000); const t40 = be.files.base;
        muda('x', 'A1'); await Store.flush();
        gravaB(be, t40, 41, s => { s.y = 'B1'; }, 'y');
        const t0 = performance.now(); await Store.checkExternal(); const ms = performance.now() - t0; await espera(1500); await quieto();
        const f = arq(be); out.I = { x: f.settings.x ?? null, y: f.settings.y ?? null, aud: f.auditLog.length, ms: Math.round(ms) }; }
      if (quer('P')) { const be = await nova(40, 60000);   /* peso: maior tarefa da página com base de 60 mil auditorias, da digitação até depois da reconferência */
        const longas = []; const ob = new PerformanceObserver(l => { for (const e of l.getEntries()) longas.push(Math.round(e.duration)); }); ob.observe({ type: 'longtask' });
        const t0 = performance.now(); muda('x', 'P1'); const mut = performance.now() - t0;
        await Store.flush(); await espera(3500); await quieto();
        const t1 = performance.now(); await Store.checkExternal(); const rel = performance.now() - t1;
        await espera(200); ob.disconnect();
        out.P = { maior: Math.max(0, ...longas), longas: longas.length, mutate: Math.round(mut), releitura: Math.round(rel), x: arq(be).settings.x }; }
      if (quer('J')) { const be = await nova(); const t40 = be.files.base, wr = be.write.bind(be); let armar = false;
        be.write = async t => { await wr(t); if (armar) { armar = false; gravaB(be, t40, 41, s => { s.y = 'B1'; }, 'y'); gravaB(be, be.files.base, 42, s => { s.w = 'B2'; }, 'w'); } };
        const imp = JSON.parse(t40); imp.settings.imp = 'IMPORTADA'; armar = true;   /* importação (sem fila de alterações) e B grava por cima antes da conferência */
        try { await Store.replaceWithImported(JSON.stringify(imp), 'teste'); } catch (e) { }
        const f = arq(be); out.J = { st: Store.S.status, dirty: Store.S.dirty, imp: f.settings.imp ?? null, tela: Store.S.db.settings.imp ?? null, copiaB: [...be.files.backups.values()].some(t => { const s = JSON.parse(t).settings; return s.y === 'B1' && s.w === 'B2'; }) }; }

      if (quer('M')) { const be = await nova(40, 3); const t40 = be.files.base, wr = be.write.bind(be); let armar = false;   /* pendência reaberta sem registro de auditoria próprio */
        be.write = async t => { await wr(t); if (armar) { armar = false; gravaB(be, t40, 41, s => { s.y = 'B1'; }, 'y'); gravaB(be, be.files.base, 42, s => { s.w = 'B2'; }, 'w'); } };
        const pd = JSON.parse(t40); pd.settings.p = 'PENDENTE'; armar = true;
        try { await Store.applyPending({ db: pd, baseVersion: 40, at: U.nowIso() }); } catch (e) { }
        out.M = { st: Store.S.status, dirty: Store.S.dirty, p: arq(be).settings.p ?? null }; }
      /* juiz da coordenação, 22/12/2026 (itens 1, 2, 3, 4, 5, 7, 10 e 11) */
      if (quer('Q')) { const be = await nova(); const wr = be.write.bind(be); let durante = null;   /* 1: corrigir a mesma célula durante a gravação; B grava por cima */
        be.write = async t => { if (durante) { const f = durante; durante = null; f(); } await wr(t); };
        mudaC('x', '20'); durante = () => mudaC('x', '30'); await Store.flush(); const tA1 = be.files.base; await Store.flush();
        gravaB(be, tA1, 42, s => { s.y = 'B'; }, 'y');
        await Store.checkExternal(); await espera(1600); await quieto();
        const f = arq(be); out.Q = { x: f.settings.x ?? null, y: f.settings.y ?? null, conflito: !!Store.S.conflict }; }
      if (quer('R')) { const be = await nova(); const wr = be.write.bind(be); let durante = null;   /* 2: idem, B muda outra célula antes da 2ª gravação */
        be.write = async t => { if (durante) { const f = durante; durante = null; f(); } await wr(t); };
        mudaC('x', '20'); durante = () => mudaC('x', '30'); await Store.flush();
        gravaB(be, be.files.base, 42, s => { s.y = 'B'; }, 'y');
        try { await Store.flush(); } catch (e) { } await quieto();
        const f = arq(be); out.R = { x: f.settings.x ?? null, y: f.settings.y ?? null, conflito: !!Store.S.conflict }; }
      if (quer('S')) { const be = await nova(); const t40 = be.files.base; muda('x', 'A1'); await Store.flush();   /* 3: "importação" de metas não é restauração */
        const d = JSON.parse(t40); d.settings.y = 'B'; d.auditLog.push({ id: 'au_imp', ts: U.nowIso(), user: 'Estação B', action: 'importação', entity: 'metas', entityId: 'm1', after: 'metas importadas', dbVersion: 41 }); d.databaseVersion = 41; d.saveId = 'svImp';
        be.files.base = JSON.stringify(d);
        await Store.checkExternal(); await espera(1600); await quieto();
        const f = arq(be); out.S = { x: f.settings.x ?? null, y: f.settings.y ?? null, avisoErrado: eventos.includes('base-anterior') }; }
      if (quer('T')) { const be = await nova(40, 3); const t40 = be.files.base;   /* 4: três estações: B lê; C grava; A lê C e grava; B grava por cima */
        gravaB(be, t40, 41, s => { s.z = 'C'; }, 'z'); await Store.checkExternal();
        muda('x', 'A1'); await Store.flush(); await espera(3000); await quieto();
        gravaB(be, t40, 41, s => { s.y = 'B'; }, 'y');
        await Store.checkExternal(); await espera(1600); await quieto();
        const f = arq(be); out.T = { x: f.settings.x ?? null, y: f.settings.y ?? null, avisoErrado: eventos.includes('base-anterior') }; }
      if (quer('U')) { const be = await nova(); const t40 = be.files.base;   /* 5: registro criado e depois editado na mesma gravação; B grava por cima */
        Store.mutate((db, audit) => { const id = U.uid('ev'); db.settings.lista = (db.settings.lista || []).concat([{ id, v: 1 }]); audit({ action: 'criação', entity: 'registro', entityId: id, after: '1' }); });
        const id = Store.S.db.settings.lista[0].id;
        Store.mutate((db, audit) => { const it = (db.settings.lista || []).find(i => i.id === id); if (!it) throw new Error('Registro não encontrado.'); it.v = 2; audit({ action: 'edição', entity: 'registro', entityId: id, field: 'v', before: 1, after: 2 }); });
        await Store.flush(); await espera(3000); await quieto();
        gravaB(be, t40, 41, s => { s.y = 'B'; }, 'y');
        await Store.checkExternal(); await espera(1600); await quieto();
        const f = arq(be); out.U = { lista: f.settings.lista || null, mesmoId: !!(f.settings.lista || []).find(i => i.id === id), conflito: !!Store.S.conflict }; }
      if (quer('V')) { const be = await nova(); const t40 = be.files.base;   /* 7: o lançamento volta no nome de quem fez */
        const u0 = Store.S.user; Store.S.user = 'Ana'; muda('x', 'A1'); await Store.flush(); await espera(3000); await quieto(); Store.S.user = 'Bia';
        gravaB(be, t40, 41, s => { s.y = 'B'; }, 'y');
        await Store.checkExternal(); await espera(1600); await quieto(); Store.S.user = u0;
        const f = arq(be), a = f.auditLog.filter(e => e.field === 'x').pop(); out.V = { x: f.settings.x ?? null, user: a && a.user }; }
      if (quer('W')) { const be = await nova(40, 0, b => { b.saveId = 'sv0'; }); const t40 = be.files.base;   /* 10: "Gravar agora" com a outra na mesma versão */
        const pd = JSON.parse(t40); pd.settings.p = 'PENDENTE';
        const o = JSON.parse(t40); o.settings.y = 'B'; o.saveId = 'svOutra'; o.auditLog.push({ id: 'au_o', ts: U.nowIso(), user: 'Estação B', action: 'edição', entity: 'config', entityId: 'y', field: 'y', before: null, after: 'B', dbVersion: 40 }); be.files.base = JSON.stringify(o);
        await Store.checkExternal();
        const compat = Store.pendenteCompativel ? Store.pendenteCompativel({ db: pd, baseVersion: 40 }) : 'sem função';
        let r; try { r = await Store.applyPending({ db: pd, baseVersion: 40, at: U.nowIso() }); } catch (e) { r = 'erro ' + e.message; }
        await espera(500); const f = arq(be); out.W = { r, compat, y: f.settings.y ?? null, p: f.settings.p ?? null }; }
      if (quer('X')) { const be = await nova(); muda('x', 'A1'); await Store.flush(); const n0 = arq(be).auditLog.length;   /* 11: alteração que não muda nada não cria auditoria */
        Store.mutate(() => { }); try { await Store.flush(); } catch (e) { } await quieto();
        out.X = { novas: arq(be).auditLog.length - n0, dirty: Store.S.dirty }; }
      if (quer('Y')) { const be = await nova(40, 0, b => { b.productionDays = [{ id: 'dY', date: '2026-11-15', lineId: 'l1', shifts: [], events: [{ id: 'evY', codeId: null, start: 420, end: 450 }] }]; }); const t40 = be.files.base;   /* 5: aviso com a hora da parada */
        Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'parada', entityId: 'evY', before: 'a', after: 'b' }); }); await Store.flush(); await espera(3000); await quieto();
        gravaB(be, t40, 41, s => { s.y = 'B'; }, 'y'); await Store.checkExternal(); await espera(800);
        out.Y = [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent).filter(t => /gravou por cima/.test(t)).pop() || ''; }
      if (quer('Z')) { const be = await nova(40, 0, b => { b.productionDays = [{ id: 'dZ', date: '2026-11-15', lineId: 'l1', shifts: [], events: [] }]; }); const t40 = be.files.base;   /* G: parada criada que voltou: o aviso diz a hora */
        Store.mutate((db, audit) => { db.productionDays[0].events.push({ id: 'evZ', codeId: null, start: 420, end: 450 }); audit({ action: 'criação', entity: 'parada', entityId: 'evZ', after: 'x' }); });
        await Store.flush(); await espera(3000); await quieto();
        gravaB(be, t40, 41, s => { s.y = 'B'; }, 'y'); await Store.checkExternal(); await espera(800);
        out.Z = [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent).filter(t => /gravou por cima/.test(t)).pop() || ''; await quieto(); }
      if (quer('ZD')) { const be = await nova(); const t40 = be.files.base;   /* D: comentário da linha do tempo volta com o nome e o ID de quem fez */
        const u0 = Store.S.user, eu0 = vacPessoa.eu; Store.S.user = 'Ana'; vacPessoa.eu = () => ({ id: 'U_ANA', nome: 'Ana' });
        try { TLV.comentar({ id: 'tlZ', src: 'parada', note: '' }, 'comentário de Ana'); await Store.flush(); await espera(3000); await quieto();
          Store.S.user = 'Bia'; vacPessoa.eu = () => ({ id: 'U_BIA', nome: 'Bia' });
          gravaB(be, t40, 41, s => { s.y = 'B'; }, 'y'); await Store.checkExternal(); await espera(1600); await quieto(); }
        finally { Store.S.user = u0; vacPessoa.eu = eu0; }
        const f = arq(be), c = f.timeline && f.timeline.comments && f.timeline.comments.tlZ; out.ZD = c ? { by: c.by, byId: c.byId } : null; }
      if (quer('K')) { const be = await nova(); const t40 = be.files.base;
        muda('x', 'A1'); await Store.flush(); muda('z', 'A2'); await Store.flush();
        gravaB(be, t40, 41, s => { s.y = 'B1'; }, 'y');   /* B leu a 40 antes das nossas 41 e 42 e gravou depois */
        await Store.checkExternal(); await espera(1600); await quieto(); await espera(3000); await quieto();
        const f = arq(be); out.K = { x: f.settings.x ?? null, z: f.settings.z ?? null, y: f.settings.y ?? null, status: Store.S.status, avisoErrado: eventos.includes('base-anterior') };
        out.Kaviso = [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent).filter(t => /gravou por cima/.test(t)).pop() || ''; }

      if (quer('L')) { const be = await nova(); muda('x', 'A1'); await Store.flush(); await Store.S.backend.backup('teste-bk.json', be.files.base);
        muda('z', 'A2'); await Store.flush(); await espera(3000);   /* o arquivo fica com outro saveId que o do backup */
        const lista = await Store.listBackups(); const nome = (lista.find(b => b.name.includes('teste-bk')) || lista[0]).name;
        be.files.failNext = true; try { await Store.restoreBackup(nome, 'teste'); } catch (e) { }
        const r = await Store.checkExternal();
        out.L = { r, conflito: !!Store.S.conflict, status: Store.S.status }; }
      return out;
    }, so);
    const r = casos, falhas = [];
    const ver = (n, f) => { if (!(n in r)) return; try { f(r[n]); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message); console.log('FALHOU ' + n + ': ' + e.message); } };
    ver('A', a => { assert.equal(a.st1, 'salvo'); assert.deepEqual({ x: a.x, y: a.y }, { x: 'A1', y: 'B1' }, 'a gravação de A sobrescrita por B volta e fica junto da de B · ' + JSON.stringify(a));
      assert.equal(a.status, 'salvo'); assert.equal(a.tela, 'B1', 'a tela de A mostra a gravação de B'); assert.ok(a.aviso, 'aviso de que voltou para a fila'); });
    ver('B', a => { assert.notEqual(a.st1, 'salvo', 'versão maior sem as nossas alterações não é "salvo" · ' + JSON.stringify(a)); assert.ok(a.dirty1, 'continua na fila');
      assert.deepEqual({ x: a.x, y: a.y, w: a.w }, { x: 'A1', y: 'B1', w: 'B2' }, 'reaplica sobre a versão mais nova · ' + JSON.stringify(a)); assert.equal(a.status, 'salvo'); });
    ver('C', a => assert.deepEqual(a, { x: 'A1', z: 'A2', y: 'B1', w: 'B2', status: 'salvo' }, 'conferência falhou e outra linhagem gravou: nada sai da fila · ' + JSON.stringify(a)));
    ver('D', a => { assert.equal(a.x, 'B', 'a gravação de B no mesmo campo não é sobrescrita em silêncio · ' + JSON.stringify(a)); assert.equal(a.status, 'conflito');
      assert.equal(a.tela, 'A', 'o digitado fica na tela'); assert.ok(a.dirty); assert.match(a.texto, /Estação B/); assert.match(a.texto, /"B"|B\b/); });
    ver('E', a => assert.deepEqual(a, { x: 'A', y: 'B', status: 'salvo' }));
    ver('F', a => { assert.deepEqual({ x: a.menor.x, v: a.menor.v }, { x: null, v: 40 }, 'backup recolocado não é desfeito · ' + JSON.stringify(a.menor)); assert.ok(a.menor.aviso, 'aviso de base anterior'); assert.equal(a.menor.lista, 0);
      assert.deepEqual({ x: a.outra.x, v: a.outra.v }, { x: null, v: 45 }, 'outra base não recebe as nossas alterações'); assert.ok(a.outra.aviso);
      assert.deepEqual({ x: a.restauracao.x, v: a.restauracao.v }, { x: null, v: 42 }, 'restauração de outra estação não é desfeita'); assert.ok(a.restauracao.aviso); });
    ver('G', a => assert.deepEqual(a, { n: 1, y: 'B', contagens: 1, status: 'salvo' }, 'reaplicar não soma duas vezes · ' + JSON.stringify(a)));
    ver('H', a => { assert.equal(a.antes, 1); assert.equal(a.depois, 0); });
    ver('I', a => { assert.deepEqual({ x: a.x, y: a.y }, { x: 'A1', y: 'B1' }); assert.ok(a.aud > 60000, 'auditoria não é cortada'); assert.ok(a.ms < 3000, 'revisão em ' + a.ms + ' ms'); });
    ver('J', a => { /* PROD-IMPORTA-DIRETO: a importação coberta antes da conferência recomeça com cópia nova; só é "salvo" com ela mesma no arquivo, e o que B gravou fica na cópia */ assert.equal(a.imp, 'IMPORTADA', 'só é "salvo" com a importação no arquivo · ' + JSON.stringify(a)); assert.equal(a.st, 'salvo'); assert.ok(!a.dirty); assert.equal(a.tela, 'IMPORTADA', 'o importado fica na tela'); assert.ok(a.copiaB, 'o que B gravou está numa cópia'); });
    ver('Kaviso', a => { assert.match(a, /já estão sendo gravadas de novo/, 'o aviso diz que já está gravando de novo: ' + a); assert.match(a, /· x/, 'o aviso diz o campo: ' + a); assert.match(a, /· z/); });
    ver('P', a => { console.log('peso 60 mil auditorias: ' + JSON.stringify(a)); assert.equal(a.x, 'P1'); assert.ok(a.mutate < 200, 'digitar não espera a auditoria grande'); });
    ver('M', a => { assert.notEqual(a.st, 'salvo', 'pendência sem auditoria própria sobrescrita antes da conferência não é "salvo" · ' + JSON.stringify(a)); assert.ok(a.dirty, 'continua pendente'); });
    ver('Q', a => assert.deepEqual(a, { x: '30', y: 'B', conflito: false }, 'a correção durante a gravação não some · ' + JSON.stringify(a)));
    ver('R', a => assert.deepEqual(a, { x: '30', y: 'B', conflito: false }, 'sem conflito falso consigo mesma · ' + JSON.stringify(a)));
    ver('S', a => assert.deepEqual(a, { x: 'A1', y: 'B', avisoErrado: false }, 'importação de metas não é restauração · ' + JSON.stringify(a)));
    ver('T', a => assert.deepEqual(a, { x: 'A1', y: 'B', avisoErrado: false }, 'três estações: a de A volta · ' + JSON.stringify(a)));
    ver('U', a => { assert.ok(a.mesmoId && a.lista.length === 1 && a.lista[0].v === 2 && !a.conflito, 'criado e editado voltam com o mesmo ID · ' + JSON.stringify(a)); });
    ver('V', a => assert.deepEqual(a, { x: 'A1', user: 'Ana' }, 'volta no nome de quem fez · ' + JSON.stringify(a)));
    ver('W', a => { assert.equal(a.compat, false, 'pendência de outra gravação da mesma versão não é compatível'); assert.equal(a.r, 'conflict'); assert.deepEqual([a.y, a.p], ['B', null], 'nada por cima · ' + JSON.stringify(a)); });
    ver('X', a => assert.equal(a.novas, 0, 'sem auditoria sem mudança · ' + JSON.stringify(a)));
    ver('Y', a => assert.match(a, /07:00–07:30|07:00-07:30/, 'aviso com a hora da parada: ' + a));
    ver('Z', a => assert.match(a, /Parada 07:00–07:30|Parada 07:00-07:30/, 'parada criada que voltou: aviso com a hora: ' + a));
    ver('ZD', a => assert.deepEqual(a, { by: 'Ana', byId: 'U_ANA' }, 'comentário reaplicado no nome e com o ID de quem fez'));
    ver('K', a => assert.deepEqual(a, { x: 'A1', z: 'A2', y: 'B1', status: 'salvo', avisoErrado: false }, 'B leu duas versões atrás e gravou por cima: as duas voltam, sem aviso de base anterior · ' + JSON.stringify(a)));
    ver('L', a => { assert.equal(a.conflito, false, 'restauração com gravação falhada não vira conflito falso na releitura · ' + JSON.stringify(a)); });
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n' + falhas.join('\n'));
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
