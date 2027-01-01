// LEITURA-OUTROS (01/01/2027) · Produção: a pasta muda, ou a base desta página muda, no meio de uma leitura. A leitura fica presa no teste e é solta depois:
// a ordem é sempre a mesma. Antes: gravação em conferência + troca de pasta deixava a pasta nova em conflito falso; "Descartar e ler a base" trazia a base da
// pasta sobre o arquivo aberto; erro ao reler o cadastro não avisava; gravar antes de o cadastro carregar publicava o resumo sem OEE; a leitura que saiu antes
// de uma gravação acusava "a base voltou". Dados fictícios (OPFS e base em memória); 1 navegador.
const abrir = require('./pasta-ficticia.cjs');
abrir('oee', 'Módulo Produção', async (f, p, erros) => {
  const falhas = [], conf = (n, o, e) => { const ok = JSON.stringify(o) === JSON.stringify(e); console.log((ok ? 'ok    ' : 'FALHA ') + n + (ok ? '' : ' → ' + JSON.stringify(o) + ' · esperado ' + JSON.stringify(e))); if (!ok) falhas.push(n); };
  const caso = async (n, fn) => { try { await fn(); } catch (e) { conf(n, e.message.replace(/\s+/g, ' ').slice(0, 400), 'sem erro'); } };
  await f.waitForFunction(() => Store.S.mode === 'pasta' && Store.S.cadDoc && !Store.S.dirty && !Store.S.saving, null, { timeout: 60000 });
  await f.evaluate(() => {
    const T = window.__L = { texto: Store.serialize(Store.S.db), cad: JSON.stringify(Store.S.cadDoc) };
    T.dorme = ms => new Promise(r => setTimeout(r, ms));
    /* prende a n-ésima próxima leitura de `nome` em `be` */
    T.prende = (be, nome, n = 1) => { const o = be[nome]; let abre, chegou; const porta = new Promise(r => { abre = r; }), entrou = new Promise(r => { chegou = r; });
      be[nome] = async (...a) => { if (--n > 0) return o.apply(be, a); be[nome] = o; const r = await o.apply(be, a); chegou(); await porta; return r; }; return { entrou, abre }; };
    T.outra = (nome, soma = 7, cad = T.cad) => { const d = JSON.parse(T.texto); d.baseId = 'base-' + nome; d.databaseVersion += soma; d.saveId = 'sv-' + nome; const b = MemoryBackend(JSON.stringify(d)); b.pastaId = nome; b.files.siblings = { 'vacutainer-cadastros.json': cad }; return b; };
    T.abre = async b => { document.querySelectorAll('.overlay').forEach(o => o.remove()); await Store.connect(b, { ask: false }); await Store.readCadastro(); return b; };
    T.nota = m => { const d = Store.S.db.productionDays.find(x => !x.deleted && x.status !== 'fechado' && x.shifts.some(s => !s.deleted)); Store.mutate((db, audit) => { const x = db.productionDays.find(y => y.id === d.id), a = x.note; x.note = m; audit({ action: 'edição', entity: 'dia', entityId: x.id, field: 'note', before: a ?? null, after: m }); }); };
    T.ve = () => { const S = Store.S; return { modo: S.mode, base: S.db.baseId, conflito: !!S.conflict, status: S.status }; };
  });
  await caso('gravação em conferência + troca de pasta', async () => {
    const r = await f.evaluate(async () => { const T = __L, a = await T.abre(T.outra('antes')); T.nota('nota fictícia 1'); const g = T.prende(a, 'read'), fl = Store.flush().catch(() => { });
      await g.entrou; const d = JSON.parse(a.files.base); d.databaseVersion += 3; d.saveId = 'sv-outra-estacao'; const b = T.outra('nova'); const cx = Store.connect(b, { ask: false }); await T.dorme(100); g.abre(); await cx; await fl; await T.dorme(300); return { ...T.ve(), nova: JSON.parse(b.files.base).saveId }; });
    conf('gravação em conferência + troca de pasta: a pasta nova fica conectada, sem conflito e sem receber a gravação', r, { modo: 'pasta', base: 'base-nova', conflito: false, status: 'conectado', nova: 'sv-nova' });
  });
  await caso('conflito só da pasta de antes', async () => {
    /* a troca acontece enquanto a conferência da importação (confereInteira) ainda espera o navegador, com a base da pasta já mudada por outra estação */
    const r = await f.evaluate(async () => { const T = __L, a = await T.abre(T.outra('antes2')); T.nota('nota fictícia 2'); const S = Store.S; S.opsOk = false;
      const d = JSON.parse(a.files.base); d.databaseVersion += 3; d.saveId = 'sv-outra'; a.files.base = JSON.stringify(d);
      S.inteira = { ok: true, ids: ['id-ficticio-que-saiu'], pasta: 'x' }; const rv = Store.Duraveis.revisar; let abre, chegou; const porta = new Promise(r => { abre = r; }), entrou = new Promise(r => { chegou = r; });
      Store.Duraveis.revisar = async (...x) => { Store.Duraveis.revisar = rv; chegou(); await porta; return []; };
      const fl = Store.flush().catch(() => { }); await entrou; const cx = Store.connect(T.outra('nova2'), { ask: false }); await T.dorme(300); abre(); await cx; await fl; await T.dorme(300); return T.ve(); });
    conf('troca de pasta durante a conferência: nenhum conflito falso na pasta nova', r, { modo: 'pasta', base: 'base-nova2', conflito: false, status: 'conectado' });
  });
  await caso('Descartar e ler a base', async () => {
    const r = await f.evaluate(async () => { const T = __L, a = await T.abre(T.outra('antes3')), g = T.prende(a, 'read'), rr = Store.resolveReload().then(() => 'trocou', e => e.message); await g.entrou;
      await Store.openFileFallback(T.outra('arquivo').files.base, 'copia.json'); g.abre(); const fim = await rr; return { ...T.ve(), fim }; });
    conf('"Descartar e ler a base" com um arquivo aberto no meio: o arquivo continua na tela e a página diz', r, { modo: 'arquivo', base: 'base-arquivo', conflito: false, status: 'arquivo', fim: 'A pasta ou o arquivo aberto mudou durante a leitura. Nada foi trocado.' });
  });
  await caso('erro ao reler o cadastro', async () => {
    const r = await f.evaluate(async () => { const T = __L, a = await T.abre(T.outra('cad')), o = a.readSibling, faixa = () => (document.getElementById('vacLeituraAnterior') || {}).textContent || '', antes = faixa();
      a.readSibling = async n => { if (/cadastros/.test(n)) throw new DOMException('falha fictícia', 'NotReadableError'); return o(n); }; await Store.readCadastro(); const com = faixa(), turnos = Store.S.db.shifts.length; a.readSibling = o; await Store.readCadastro(); return { antes, com: /vacutainer-cadastros\.json/.test(com) && /Administração/.test(com), turnos: turnos > 0, depois: faixa() }; });
    conf('erro ao reler o cadastro: segue com o anterior, a faixa avisa e some quando a leitura volta', r, { antes: '', com: true, turnos: true, depois: '' });
  });
  await caso('gravar antes de o cadastro carregar', async () => {
    const r = await f.evaluate(async () => { const T = __L; await T.abre(T.outra('comcad')); 
      const b = T.outra('lenta'), o = b.readSibling; let abre; const porta = new Promise(r => { abre = r; }); b.readSibling = async n => { if (/cadastros/.test(n)) await porta; return o(n); };
      /* como na primeira abertura da página: nenhum cadastro lido ainda */ Object.assign(Store.S, { cadDoc: null, cadastro: null, _cadStamp: null }); await Store.connect(b, { ask: false }); T.nota('nota fictícia 3'); const fl = Store.flush(); await T.dorme(300); const cedo = JSON.parse(b.files.base).saveId; abre(); await fl; const d = JSON.parse(b.files.base);
      const n = x => JSON.stringify(x).match(/"oee":[0-9.]+/g); return { cedo, gravou: d.saveId !== 'sv-lenta', comOee: (n(d.exports) || []).length > 0 }; });
    conf('gravar antes de o cadastro carregar: espera o cadastro e o resumo sai com OEE', r, { cedo: 'sv-lenta', gravou: true, comOee: true });
  });
  /* cadastro preso além do prazo de 10 s: o resumo bom da base não pode virar "OEE nulo, meta 0" (contrato 1), e é refeito sozinho quando o cadastro chega */
  for (const bom of [true, false]) await caso('cadastro preso mais de 10 s' + (bom ? '' : ', base sem resumo'), async () => {
    const r = await f.evaluate(async bom => { const T = __L, b = T.outra('presa' + bom), d0 = JSON.parse(b.files.base); await T.abre(T.outra('meta' + bom)); d0.exports = bom ? Exports.build(Store.S.db) : undefined; b.files.base = JSON.stringify(d0);
      const o = b.readSibling; let abre; const porta = new Promise(r => { abre = r; }); b.readSibling = async n => { if (/cadastros/.test(n)) await porta; return o(n); };
      const ve = () => { const d = JSON.parse(b.files.base), x = d.exports || {}, n = L => (L || []).map(z => [z.oee, z.metaOp, z.cap]); return { v: d.databaseVersion, lotes: x.lotesDia ? x.lotesDia.versao : null, nota: d.productionDays.some(y => y.note === 'nota presa ' + bom), mes: n(x.porMes), dia: n(x.porDia), zero: [...(x.porMes || []), ...(x.porDia || []), ...(x.porDiaTurno || []), ...(x.porDiaCatalogo || [])].filter(z => z.boa > 0 && (z.metaOp === 0 || z.cap === 0 || z.metaDec === 0)).length, espera: !!x.esperaCadastro }; };
      const antes = ve(); Object.assign(Store.S, { cadDoc: null, cadastro: null, _cadStamp: null }); await Store.connect(b, { ask: false }); T.nota('nota presa ' + bom); await Store.flush(); const sem = ve(), t0 = performance.now(); abre();
      while (performance.now() - t0 < 15000 && !(Store.S.cadDoc && !Store.S.dirty && !Store.S.saving && !ve().espera)) await T.dorme(100); await T.dorme(300); return { antes, sem, com: ve(), conflito: !!Store.S.conflict }; }, bom);
    conf('cadastro preso' + (bom ? '' : ', base sem resumo') + ': a alteração é gravada', [r.sem.nota, r.sem.v > r.antes.v], [true, true]);
    conf('cadastro preso' + (bom ? '' : ', base sem resumo') + ': nenhuma meta ou capacidade zero', r.sem.zero, 0);
    if (bom) conf('cadastro preso: o resumo bom continua na base', [r.sem.mes, r.sem.dia], [r.antes.mes, r.antes.dia]);
    conf('cadastro preso' + (bom ? ': a lista de lotes antiga não ganha número novo' : ', base sem resumo: a lista de lotes leva o número da gravação'), r.sem.lotes, bom ? r.antes.lotes : r.sem.v);
    conf('o cadastro chegou' + (bom ? '' : ', base sem resumo') + ': a lista de lotes refeita leva o número da gravação', r.com.lotes, r.com.v);
    conf('o cadastro chegou' + (bom ? '' : ', base sem resumo') + ': o resumo é refeito sozinho, com OEE e meta', [r.com.mes.some(z => z[0] > 0 && z[1] > 0), r.com.espera, r.com.nota, r.conflito], [true, false, true, false]);
  });
  await caso('Sincronizar depois de outra estação gravar por cima', async () => {
    const r = await f.evaluate(async () => { const T = __L, a = await T.abre(T.outra('cima')), antes = JSON.parse(a.files.base); T.nota('nota fictícia por cima'); await Store.flush(); document.querySelectorAll('.toast').forEach(t => t.remove());
      antes.databaseVersion += 2; antes.saveId = 'sv-cima'; antes.auditLog.push({ id: 'aud-cima', ts: '2026-11-15T12:00:00.000Z', user: 'Pessoa Fictícia B', action: 'edição', entity: 'prova', entityId: 'x', dbVersion: antes.databaseVersion }); a.files.base = JSON.stringify(antes);
      const av = [], t0 = toast; window.toast = toast = (...x) => { av.push(String(x[0])); return t0(...x); }; document.querySelector('#btnSync').click(); for (let i = 0; i < 100 && !av.length; i++) await T.dorme(50); await T.dorme(300); window.toast = toast = t0; return { av: av.join(' | '), nota: JSON.parse(a.files.base).productionDays.some(d => d.note === 'nota fictícia por cima') }; });
    conf('Sincronizar depois de outra estação gravar por cima: a alteração volta', r.nota, true); conf('… e a tela diz isso, não "Não foi possível ler a base"', [/Não foi possível ler/.test(r.av), /gravadas de novo/.test(r.av)], [false, true]);
  });
  await caso('leitura que saiu antes da gravação', async () => {
    const r = await f.evaluate(async () => { const T = __L, a = await T.abre(T.outra('velha')); T.nota('nota fictícia 4'); await Store.flush(); await T.dorme(50); document.querySelectorAll('.toast').forEach(t => t.remove());
      const g = T.prende(a, 'read'), c = Store.checkExternal(); await g.entrou; T.nota('nota fictícia 5'); await Store.flush(); const v = Store.S.baseVersion; g.abre(); const fim = await c; await T.dorme(300);
      return { fim, versao: Store.S.baseVersion === v, nota: JSON.parse(a.files.base).productionDays.some(d => d.note === 'nota fictícia 5'), avisos: [...document.querySelectorAll('.toast,#prodVoltou,[role=alert]')].filter(t => /volt|anterior|por cima/i.test(t.textContent)).map(t => t.textContent.slice(0, 120)), ...T.ve() }; });
    conf('leitura que saiu antes da gravação e chega depois: sem "a base voltou" e com a base de agora', r, { fim: null, versao: true, nota: true, avisos: [], modo: 'pasta', base: 'base-velha', conflito: false, status: r.status });
    conf('… e sem erro na situação da base', ['salvo', 'conectado'].includes(r.status), true);
  });
  conf('sem erro de JavaScript', erros, []);
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok LEITURA-OUTROS (Produção)');
}).catch(e => { console.error(e); process.exit(1); });
