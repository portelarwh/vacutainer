// LOTES-CELULAR (pedido do responsável, 01/01/2027) · Indicadores › Lotes e trocas: início e fim dos lotes, tempo de troca (lote ou catálogo) e setup lançado, por dia.
// Gabarito escrito à mão, do CSV do servidor ao celular, pela pasta fictícia: a Produção importa e grava, a Administração monta o pacote e o Linha mostra. Os tempos são
// conferidos também na aba Setup e na aba Lotes da Produção. Casos: lote que cruza turno e dia, mesmo lote que volta, troca sem setup, setup sem troca, lote em andamento,
// dia sem importação ou importado em parte, pacote antigo, QR com os 2 últimos dias e arquivo com todos. Os casos do dia a dia (o que a importação cobre, setup ligado à
// troca, contagem e catálogo) são pequenos e escritos à mão; no fim, um sorteio compara o que vai ao celular com as abas Setup e Lotes. Só dados fictícios.
const quadro = require('./quadro-pronto.cjs'), celular = require('./celular-indicadores-aux.cjs'), fs = require('fs'), path = require('path');
const FOTOS = process.env.CAPTURAS || path.resolve(__dirname, '../saida'); fs.mkdirSync(FOTOS, { recursive: true });
/* o cadastro fictício só tem TRC: entram TRL (troca de lote) e 3HD (enchimento de 3 h, que soma com a TRC seguida) */
const caminho = require.resolve('./generate-fixtures.cjs'), gera = require(caminho);
require.cache[caminho].exports = async h => { const r = await gera(h), L = r.bases.cad.paradas, trc = L.find(x => x.codigo === 'TRC'); for (const [codigo, nome] of [['TRL', 'Troca de lote'], ['3HD', 'Enchimento de 3 h']]) if (!L.some(x => x.codigo === codigo)) L.push({ ...trc, codigo, nome }); Object.assign(r.bases.oee.server, { segments: [], gaps: [], mes: [], imports: [] }); return r; };   /* sem as caixas de exemplo: só as corridas abaixo */
require('./oee-hoje-aux.cjs')('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros, sessao }) => {
  await alvo('2026-11-20', 9, 40); await sessao(p);
  /* corridas do servidor: lote, catálogo, 1ª e última caixa, nº da 1ª caixa (uma caixa por minuto) */
  const CORRIDAS = [
    ['L100', '360060', '2026-11-18T06:10', '2026-11-18T12:50', 1],     // 6h40
    ['L101', '360060', '2026-11-18T13:04', '2026-11-18T21:30', 1],     // 14 min de troca de lote; cruza o 1º e o 2º turno: 8h26
    ['L200', '360056', '2026-11-18T22:32', '2026-11-19T07:40', 1],     // 62 min de troca de catálogo; cruza a meia-noite e o dia de produção: 9h08
    ['L100', '360060', '2026-11-19T12:40', '2026-11-19T14:00', 402],   // 300 min (longa); o mesmo lote volta: 1h20
    ['L201', '360060', '2026-11-19T14:20', '2026-11-20T09:30', 1]];    // 20 min de troca de lote; em andamento
  const linhas = ['Time,Catalogo_Atual,Lote_Atual,Caixa_Atual'], t = m => { const d = new Date(m * 60000).toISOString(); return `${d.slice(5, 7)}/${d.slice(8, 10)}/${d.slice(0, 4)} ${d.slice(11, 16)}:00`; }, min = s => Date.parse(s + ':00Z') / 60000;
  for (const [lote, cat, a, b, n] of CORRIDAS) { linhas.push(`${t(min(a) - 3)},${cat},${lote},0`); for (let m = min(a), c = n; m <= min(b); m++, c++) linhas.push(`${t(m)},,,${c}`); }
  await f.evaluate(async csv => {
    const D = db(), cod = c => D.downtimeCodes.find(x => x.code === c).id, cat = c => D.catalogs.find(x => x.code === c).id, T = [[6, 14, 700], [14, 23, 700]];
    por([dia('2026-11-18', T, [
      ['FME', 21.5, 22, { codeId: cod('TRC'), prevCatalogId: cat('360060'), nextCatalogId: cat('360056'), note: 'setup da troca de catálogo' }],   // TRC 30 min + 3HD 30 min seguidos = 60 min, ligados à troca das 21:30
      ['FME', 22, 22.5, { codeId: cod('3HD'), prevCatalogId: cat('360060'), nextCatalogId: cat('360056'), note: 'enchimento' }],
      ['FME', 16, 16 + 1 / 3, { codeId: cod('TRL'), prevCatalogId: cat('360060'), nextCatalogId: cat('360060'), note: 'setup sem troca no servidor' }]]),   // 20 min
    dia('2026-11-19', T)]);
    const an = ServerData.analyze(ServerData.parseCsv(csv)); window.corridas = an.segments.length;
    await Srv.importData(an, { file: 'mes-ficticio.csv', lines: 1, ignored: 0, lots: [] }, {}); await Store.flush();
  }, linhas.join('\n'));
  await f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 60000 });
  conf('o servidor leu as 5 corridas', await f.evaluate(() => corridas), 5);

  /* o número da lista é o da gravação em que ela sai: com o número da gravação anterior, o celular ficaria com a lista velha */
  const numero = () => f.evaluate(async () => { const b = JSON.parse(Store.serialize(Store.S.db)), h = await (await Store.S.backend.dir.getDirectoryHandle('00. Bases')).getFileHandle('oee-vacutainer-base.json'), a = JSON.parse(await (await h.getFile()).text()); return { base: a.databaseVersion, lista: a.exports.lotesDia.versao, tela: b.databaseVersion }; });
  const n0 = await numero(); conf('gravar: a lista sai com o número desta gravação', [n0.lista, n0.tela], [n0.base, n0.base]);
  const copia = await f.evaluate(async () => { const n = await Store.manualBackup('manual'); Store.mutate((d, audit) => { audit({ action: 'edição', entity: 'prova', entityId: 'x', field: 'x', before: '', after: '1' }); }); await Store.flush(); return n; });
  const n1 = await numero(); conf('gravar de novo: o número sobe e a lista vai com ele', [n1.base > n0.base, n1.lista], [true, n1.base]);
  await f.evaluate(n => Store.restoreBackup(n, 'teste fictício'), copia);
  const n2 = await numero(); conf('restaurar a cópia: o número não volta ao dela e a lista vai com ele', [n2.base > n1.base, n2.lista], [true, n2.base]);

  /* a tela da Produção, com os números escritos à mão */
  const tela = await f.evaluate(async () => { Object.assign(SetupV, { de: '2026-11-10', ate: '2026-11-20', fonte: 'servidor', tipo: 'todos' }); go('setup'); renderNow(); await assenta();
    const tx = e => e.textContent.trim(), L = [...document.querySelectorAll('#suSrv tbody tr')].map(r => [...r.cells].map(tx)).map(c => [c[1], c[2], c[3], c[4], c[5], /^lançada/.test(c[8])]);
    go('lots'); renderNow(); await assenta(); const P = [...document.querySelectorAll('.lots-t tbody tr')].map(r => [tx(r.cells[0]), r.cells[4].innerHTML.replace('<br>', ' a '), [...r.querySelectorAll('.lot-day')].map(d => tx(d).slice(0, 5)).join(' ')]);
    return { L: L.sort((a, b) => a[2] < b[2] ? -1 : 1), P: P.sort((a, b) => a[0] < b[0] ? -1 : 1) }; });
  conf('Produção › Setup: as 4 trocas medidas', tela.L, [
    ['Troca de lote', '360060 → 360060', 'L100 → L101', '12:50 → 13:04', '14 min', false], ['Troca de lote', '360060 → 360060', 'L100 → L201', '14:00 → 14:20', '20 min', false],
    ['Troca de catálogo', '360060 → 360056', 'L101 → L200', '21:30 → 22:32', '62 min', true], ['Troca de catálogo', '360056 → 360060', 'L200 → L100', '07:40 → 12:40', '300 min', false]]);
  conf('Produção › Lotes: período e dias', tela.P, [['L100', '18/11/2026 06:10 a 19/11/2026 14:00', '18/11 19/11'], ['L101', '18/11/2026 13:04 a 18/11/2026 21:30', '18/11'], ['L200', '18/11/2026 22:32 a 19/11/2026 07:40', '18/11 19/11'], ['L201', '19/11/2026 14:20 a 20/11/2026 09:30', '19/11 20/11']]);

  /* casos à mão: cada um parte da base limpa. corrida = [lote, catálogo, 1ª caixa, última caixa, nº da 1ª caixa]; arquivo = corridas e o período que ele cobre */
  await f.evaluate(() => {
    const t = s => Date.parse(s + ':00Z') / 60000, us = m => { const d = new Date(m * 60000).toISOString(); return `${d.slice(5, 7)}/${d.slice(8, 10)}/${d.slice(0, 4)} ${d.slice(11, 19)}`; };
    window.T2 = [[6, 14, 700], [14, 23, 700]]; window.guarda = db().productionDays; window.guardaS = db().server;
    window.csvDe = C => ['Time,Catalogo_Atual,Lote_Atual,Caixa_Atual', ...C.flatMap(([lote, cat, a, b, n]) => [`${us(t(a) - 3)},${cat},${lote},0`, ...Array.from({ length: t(b) - t(a) + 1 }, (_, i) => `${us(t(a) + i)},,,${n + i}`)])].join('\n');
    window.importa = (C, de, ate) => { const an = ServerData.analyze(ServerData.parseCsv(Array.isArray(C) ? csvDe(C) : C)); if (de) an.range = { from: de + ':00', to: ate + ':00' }; const s = ServerData.ensureStore(db()); ServerData.merge(s, an, 'line_vac'); s.imports.push({ id: 'i' + s.imports.length, at: U.nowIso(), from: an.range.from, to: an.range.to, boxes: an.boxes }); };
    window.parada = (c, a, b, de = '360060', para = de, x = {}) => ['FME', a, b, { codeId: db().downtimeCodes.find(x => x.code === c).id, prevCatalogId: db().catalogs.find(x => x.code === de).id, nextCatalogId: db().catalogs.find(x => x.code === para).id, note: 'fictícia', ...x }];
    window.limpa = (dias = []) => { db().server = ServerData.emptyStore(); db().productionDays = dias; Engine.bumpConfig(); };
    window.dia18 = (fn => d => fn().dias.find(x => x.dia === d))(() => { Engine.bumpConfig(); return Exports.build(db()).lotesDia; });
    window.setupAba = () => setupDados('2026-11-01', '2026-11-20').srv.map(r => [r.date, r.lancada]);
  });
  const D = '2026-11-18', caso = (nome, fn, esp) => f.evaluate(`(${fn})()`).catch(e => 'erro: ' + e.message.split('\n')[0]).then(o => conf(nome, o, esp));
  await caso('1 · arquivos das pontas, sem o do dia 18: ausência, não "nenhum lote"', () => { limpa(); importa([['A', '360060', '2026-11-17T06:10', '2026-11-17T12:00', 1]], '2026-11-17T06:00', '2026-11-18T06:00'); importa([['B', '360060', '2026-11-19T06:10', '2026-11-19T12:00', 1]], '2026-11-19T06:00', '2026-11-20T06:00'); return [dia18('2026-11-18').itens, dia18('2026-11-17').faltas || null, dia18('2026-11-19').faltas || null]; }, [null, null, null]);
  await caso('1 · dia 18 importado inteiro em dois arquivos que se encostam, sem caixa: nenhum lote', () => { limpa(); importa([['A', '360060', '2026-11-17T06:10', '2026-11-17T12:00', 1]], '2026-11-17T06:00', '2026-11-18T11:59'); importa([['B', '360060', '2026-11-19T06:10', '2026-11-19T12:00', 1]], '2026-11-18T12:00', '2026-11-20T06:00'); return dia18('2026-11-18').itens; }, []);
  await caso('2 · falta das 12:00 às 15:27 e depois das 20:00', () => { limpa(); importa([['A', '360060', '2026-11-18T06:10', '2026-11-18T12:00', 1]], '2026-11-18T06:00', '2026-11-18T12:00'); importa([['B', '360060', '2026-11-18T15:30', '2026-11-18T20:00', 1]]); const d = dia18('2026-11-18'); return [d.faltas, d.trocas[0].falta]; }, [[['2026-11-18T12:00', '2026-11-18T15:27'], ['2026-11-18T20:00', null]], true]);
  await caso('4 · trocas às 10:00 e 10:25 com um TRL às 10:25: as duas ligadas, como no Setup, e a 2ª diz que é o mesmo', () => { limpa([dia('2026-11-18', T2, [parada('TRL', 10 + 25 / 60, 10 + 45 / 60)])]); importa([['A', '360060', '2026-11-18T06:10', '2026-11-18T10:00', 1], ['B', '360060', '2026-11-18T10:10', '2026-11-18T10:25', 1], ['C', '360060', '2026-11-18T10:45', '2026-11-18T15:00', 1]]); const d = dia18('2026-11-18'); return [setupAba(), d.trocas.map(t => [t.min, t.setupMin, !!t.setupRep]), d.setups.length]; }, [[[D, true], [D, true]], [[10, 20, false], [20, 20, true]], 0]);
  await caso('4 · troca longa com TRL no fim: o Setup não liga, o celular também não, e o setup aparece à parte', () => { limpa([dia('2026-11-18', T2, [parada('TRL', 14.5, 15)])]); importa([['A', '360060', '2026-11-18T06:10', '2026-11-18T10:00', 1], ['B', '360060', '2026-11-18T15:00', '2026-11-18T18:00', 1]]); const d = dia18('2026-11-18'); return [setupAba(), d.trocas.map(t => [t.min, t.setupMin, t.longa]), d.setups.map(s => [s.ini, s.min])]; }, [[[D, false]], [[300, null, true]], [['2026-11-18T14:30', 30]]]);
  await caso('5 · A-B-A-C: 4 corridas, 3 lotes na aba Lotes', () => { limpa(); importa([['A', '360060', '2026-11-18T06:10', '2026-11-18T09:00', 1], ['B', '360060', '2026-11-18T09:20', '2026-11-18T11:00', 1], ['A', '360060', '2026-11-18T11:15', '2026-11-18T14:00', 172], ['C', '360060', '2026-11-18T14:10', '2026-11-18T15:00', 1]]); return [dia18('2026-11-18').itens.map(x => x.lote).join('-'), App.views.lots.rows().length]; }, ['A-B-A-C', 3]);
  await caso('6 · o lote muda de catálogo e o contador reinicia: o catálogo é o da aba Lotes', () => { limpa(); importa([['A', '360060', '2026-11-18T06:10', '2026-11-18T06:30', 1], ['A', '360056', '2026-11-18T07:30', '2026-11-18T14:00', 1], ['B', '360056', '2026-11-18T14:20', '2026-11-18T18:00', 1]]); return [dia18('2026-11-18').itens.map(x => [x.lote, x.catalogo]), App.views.lots.rows().map(r => [r.lot, r.cat]).reverse()]; }, [[['A', '360056'], ['B', '360056']], [['A', '360056'], ['B', '360056']]]);
  await caso('7 · lote que atravessa dia não importado avisa', () => { limpa(); importa([['A', '360060', '2026-11-17T06:10', '2026-11-17T20:00', 1]], '2026-11-17T06:00', '2026-11-18T06:00'); importa([['A', '360060', '2026-11-19T06:10', '2026-11-19T12:00', 1501], ['B', '360060', '2026-11-19T12:20', '2026-11-19T13:00', 1]], '2026-11-19T06:00', '2026-11-20T06:00'); return [dia18('2026-11-17').itens.map(x => !!x.falta), dia18('2026-11-18').itens, dia18('2026-11-19').itens.map(x => !!x.falta)]; }, [[true], null, [true, false]]);
  await caso('8 · troca das 05:30 às 06:20: no dia 17, como na aba Setup', () => { const T3 = [...T2, [23, 30, 700]]; limpa([dia('2026-11-17', T3), dia('2026-11-18', T3)]); importa([['A', '360060', '2026-11-17T20:10', '2026-11-18T05:30', 1], ['B', '360060', '2026-11-18T06:20', '2026-11-18T18:00', 1]]); return [setupAba()[0][0], dia18('2026-11-17').trocas.length, dia18('2026-11-18').trocas.length]; }, ['2026-11-17', 1, 0]);
  await caso('3 · importar hoje só muda os dias em que o lote continuou', () => { limpa(); importa([['A', '360060', '2026-11-16T06:10', '2026-11-16T12:00', 1], ['B', '360060', '2026-11-17T06:10', '2026-11-17T22:50', 1], ['C', '360060', '2026-11-18T06:10', '2026-11-18T22:50', 1]], '2026-11-16T06:00', '2026-11-19T06:00'); const a = Exports.build(db()).lotesDia.dias; importa([['E', '360060', '2026-11-20T06:10', '2026-11-20T09:00', 1]]); const b = Exports.build(db()).lotesDia.dias; return b.filter((x, i) => JSON.stringify(x) !== JSON.stringify(a[i])).map(x => x.dia); }, ['2026-11-18', '2026-11-20']);

  await caso('setup lançado sem a hora do fim: sem minutos, nunca zero, ligado à troca ou à parte', () => { limpa([dia('2026-11-18', T2, [parada('TRL', 10, null), parada('TRL', 16, null)])]); importa([['A', '360060', '2026-11-18T06:10', '2026-11-18T10:00', 1], ['B', '360060', '2026-11-18T10:20', '2026-11-18T18:00', 1]]); const d = dia18('2026-11-18'); return [d.trocas.map(t => [t.setupMin, !!t.setupAberto]), d.setups.map(s => [s.min, s.ini, s.fim])]; }, [[[null, true]], [[null, '2026-11-18T16:00', null]]]);
  await alvo('2026-11-20', 2, 10);
  await caso('às 02:10, com registro até 02:00: o dia 19 ainda corre, e o que vem depois não é falta', () => { limpa([dia('2026-11-19', [...T2, [23, 30, 700]])]); importa([['A', '360060', '2026-11-19T06:10', '2026-11-20T02:00', 1]], '2026-11-19T06:00', '2026-11-20T02:00'); const d = dia18('2026-11-19'); return [d.faltas || null, d.aberto, d.itens.length]; }, [null, '2026-11-20T02:00', 1]);
  await alvo('2026-11-20', 9, 40);
  await caso('às 09:40, o mesmo registro: o dia 19 acabou e avisa; o dia 20 não tem registro', () => { const d = dia18('2026-11-19'); return [d.aberto || null, dia18('2026-11-20').itens]; }, [null, null]);

  /* sorteio: lotes que voltam, trocas curtas e longas, paradas TRC, TRL e 3HD, 1 a 3 arquivos com buraco e reimportação. O que vai ao celular é o das abas Setup e Lotes */
  const S = await f.evaluate(N => {
    const erros = {}, reg = (k, i, x) => { (erros[k] = erros[k] || []).push([i, x]); }, n = { lotes: 0, trocas: 0, ligadas: 0, soltos: 0, vazios: 0, ausentes: 0, faltas: 0 }, iso = m => new Date(m * 60000).toISOString().slice(0, 16), J = JSON.stringify;
    for (let i = 0; i < N; i++) {
      let s0 = i * 7919 + 17; const rnd = () => (s0 = (s0 * 48271) % 2147483647) / 2147483647, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), cats = ['360060', '360056'], C = [], cx = {}, dias = [];
      let m = Date.parse('2026-11-' + ri(11, 15) + 'T06:00:00Z') / 60000 + ri(0, 600), ant = null; const fim = Date.parse('2026-11-20T09:30:00Z') / 60000;
      while (m < fim) { const lote = 'L' + ri(1, 4 + C.length), e = Math.min(m + ri(3, 900), fim); if (lote !== ant) { C.push([lote, cats[ri(0, 1)], iso(m), iso(e), rnd() < .8 ? (cx[lote] || 0) + 1 : 1]); cx[lote] = (cx[lote] || 0) + e - m + 1; ant = lote; } m = e + (rnd() < .1 ? ri(240, 2500) : ri(4, 90)); }
      for (let d = '2026-11-11'; d <= '2026-11-20'; d = U.addDays(d, 1)) if (rnd() < .85) { const E = []; for (let h = 6 + rnd() * 6; h < 28; h += 1.1 + rnd() * 6) { const x = ri(0, 1), t = ['TRC', 'TRL', '3HD'][ri(0, 2)]; E.push(parada(t, Math.round(h * 60) / 60, Math.round((h + rnd()) * 60 + 1) / 60, cats[x], cats[t === 'TRL' ? x : 1 - x], rnd() < .1 ? { deleted: true } : {})); } dias.push(dia(d, rnd() < .5 ? T2 : [...T2, [23, 30, 700]], E)); }
      limpa(dias); const [cab, ...L] = csvDe(C).split('\n');
      if (rnd() < .3) importa(C); else for (let j = 0; j < 3; j++) { const a = ri(0, L.length - 10), b = Math.min(L.length, a + ri(300, 3000)); try { importa([cab, ...L.slice(a, b)].join('\n')); } catch (e) { } }
      Engine.bumpConfig(); if (!db().server.segments.length) continue;
      const lot = Exports.build(db()).lotesDia, rows = App.views.lots.rows(), X = setupDados('2026-10-01', '2026-11-20'); SetupV.contarT3 = false; if (J(Exports.build(db()).lotesDia.dias) !== J(lot.dias)) reg('Contar trocas do 3º turno muda o celular', i); SetupV.contarT3 = true;
      const grupo = new Map(); for (const g of X.est.lancadas) for (const x of g.refs || [g.ref]) grupo.set(x.evId, g);
      const coberto = new Set(); for (const q of db().server.imports) for (let a = Math.floor(ServerData.tm(q.from)); a <= ServerData.tm(q.to); a++) coberto.add(a);
      for (const d of lot.dias) {
        const da = rows.filter(r => r.days.some(z => z.date === d.dia)), it = d.itens || []; n.lotes += it.length;
        if (J([...new Set(it.map(x => x.lote))].sort()) !== J(da.map(r => r.lot).sort())) reg('lotes do dia ≠ aba Lotes', i, d.dia);
        for (const x of it) { const r = da.find(r => r.lot === x.lote); if (r && ((r.cat === 'null' ? null : r.cat) !== x.catalogo || x.ini < r.t0.slice(0, 16) || (x.fim || x.ultima) > r.t1.slice(0, 16))) reg('catálogo ou período ≠ aba Lotes', i, [d.dia, x, r.cat]); }
        const esp = X.srv.filter(r => r.date === d.dia).map(r => [r.tipo === 'TRC' ? 'catalogo' : 'lote', Math.round(r.min), r.last.slice(0, 16), r.first.slice(0, 16), r.de, r.para, !!r.longa, r.lancada]), obt = d.trocas.map(t => [t.tipo, t.min, t.ini, t.fim, t.de, t.para, !!t.longa, t.setupMin != null]); n.trocas += obt.length; n.ligadas += obt.filter(x => x[7]).length;
        if (J(esp) !== J(obt)) reg('trocas do dia ≠ aba Setup', i, [d.dia, esp, obt]);
        const soltos = [...new Set(grupo.values())].filter(g => g.date === d.dia && !X.srv.some(r => r.lancada && (g.refs || [g.ref]).some(x => x.evId === X.lanc.find(l => l.dayId === (r.alvo && r.alvo.day.id) && (l.tipo === r.tipo || r.tipo === 'TRC' && l.tipo === '3HD') && l.ini != null && Math.abs(l.ini - r.alvo.s) <= 30).evId))); n.soltos += soltos.length;
        if (J(soltos.map(g => Math.round(g.min)).sort()) !== J(d.setups.map(s => s.min).sort())) reg('setups sem troca ≠ aba Setup', i, [d.dia, soltos.length, d.setups.length]);
        const a = ServerData.dayStartMin(d.dia) + 360; let pior = 0, k = 0; for (let q = a; q < a + 1440; q++) { k = coberto.has(q) ? 0 : k + 1; pior = Math.max(pior, k); }   /* minuto a minuto, sem usar a conta da Produção */
        if (!da.length) { if (Math.abs(pior - 30) > 2 && (d.itens === null) !== pior > 30) reg('dia vazio', i, [d.dia, pior, d.itens]); d.itens ? n.vazios++ : n.ausentes++; } else if (d.faltas) { n.faltas++; if (pior < 29) reg('aviso de falta sem falta', i, [d.dia, pior, d.faltas]); } } }
    limpa(guarda); db().server = guardaS; Engine.bumpConfig(); return { erros: Object.fromEntries(Object.entries(erros).map(([k, v]) => [k, [v.length, v[0]]])), n };
  }, +process.env.AMOSTRAS || 60);
  conf('sorteio: nenhuma diferença para as abas Setup e Lotes', S.erros, {}); console.log('      ' + JSON.stringify(S.n));
  conf('sorteio: todos os casos apareceram', Object.entries(S.n).filter(([, v]) => v < 3).map(x => x[0]), []);

  /* a Administração monta o pacote com o que a Produção gravou na pasta */
  await p.evaluate(() => { location.hash = '#/portal'; }); const a = await quadro(p, 'Módulo Administração');
  await a.waitForFunction(() => window.vacPagina?.pronto() && typeof MT_APP !== 'undefined' && MOD.data.oee && MOD.data.oee.ex && MOD.data.oee.ex.lotesDia, null, { timeout: 60000 });
  const R = await a.evaluate(async () => { const P = MT_APP.pacoteGestao(), Q = MT_APP.gestaoQR ? MT_APP.gestaoQR(P) : P, semHoje = structuredClone(P), sem = structuredClone(P); sem.dias.forEach(d => delete d.lotes); delete sem.estado.lotes; const bytes = o => JSON.stringify(o).length;
    /* linha de verdade: 5 lotes por dia, um depois do outro, com a troca entre eles; cheio: o limite de 30. Lotes, tempos e catálogos sorteados */
    const enche = k => { const o = structuredClone(P); let s = 7, lote = 6000000, cat = '360060'; const r = n => (s = (s * 48271) % 2147483647) % n, iso = m => new Date(m * 60000).toISOString().slice(0, 16);
      for (const L of [...o.dias.map(d => d.lotes), o.estado.lotes]) { let m = Date.parse(L.dia + 'T06:00:00Z') / 60000 + r(40); L.itens = []; L.trocas = []; L.setups = []; L.h = r(2147483647).toString(36);
        for (let i = 0; i < k; i++) { const min = Math.round(1000 / k) + r(60), t = 5 + r(40), muda = !r(3), novo = muda ? '3600' + (10 + r(80)) : cat; lote += 1 + r(300); L.itens.push({ lote: String(lote), catalogo: cat, ini: iso(m), fim: iso(m + min), min }); m += min; L.trocas.push({ tipo: muda ? 'catalogo' : 'lote', min: t, ini: iso(m), fim: iso(m + t), de: cat, para: novo, setupMin: r(3) ? 5 * r(12) : null }); m += t; cat = novo; } } return o; };
    const partes = async o => (await MT_APP.partes(MT_APP.gestaoQR ? MT_APP.gestaoQR(o) : o)).length;
    semHoje.estado.lotes.itens = null; const com = q => q.dias.filter(d => d.lotes && d.lotes.itens).map(d => d.dia), cheioQ = q => { const c = enche(1); c.estado.lotes = q.estado.lotes; return c; }, qSem = com(MT_APP.gestaoQR ? MT_APP.gestaoQR(cheioQ(semHoje)) : semHoje); real = enche(5), cheio = enche(30);
    /* pelo caminho do botão: o que enviarQR põe no QR e o que põe no arquivo baixado */
    const real0 = MT_APP.partes, blob0 = window.Blob, arq = []; let noQR = null; MT_APP.partes = function (o, ...r) { noQR = structuredClone(o); return real0.call(this, o, ...r); };
    await MT_APP.enviarQR(Cad.D, P, 'Enviar a gestão ao celular'); MT_APP.partes = real0; window.Blob = class extends blob0 { constructor(x, y) { super(x, y); if (/json/.test(y && y.type)) arq.push(JSON.parse(x[0])); } };
    document.querySelector('#cqArq').click(); window.Blob = blob0; const botao = [com(noQR), JSON.stringify(arq[0]) === JSON.stringify(P)];
    return { botao, P, Q, qSem, sem, qr: await partes(P), qrSem: await partes(sem), qrReal: await partes(real), qrCheio: await partes(cheio), bCheio: bytes(cheio), b: bytes(P), bSem: bytes(sem) }; });
  const de = d => R.P.dias.find(x => x.dia === d).lotes, curto = L => L && L.itens && L.itens.map(x => [x.lote, x.catalogo, x.ini.slice(5), x.fim && x.fim.slice(5), x.min, x.volta || false]), tro = L => L && L.trocas && L.trocas.map(t => [t.tipo, t.min, t.ini.slice(5), t.fim.slice(5), t.longa || false, t.setupMin]);
  conf('pacote 18/11: lotes', curto(de(D)), [['L100', '360060', '11-18T06:10', '11-18T12:50', 400, false], ['L101', '360060', '11-18T13:04', '11-18T21:30', 506, false], ['L200', '360056', '11-18T22:32', '11-19T07:40', 548, false]]);
  conf('pacote 18/11: trocas', tro(de(D)), [['lote', 14, '11-18T12:50', '11-18T13:04', false, null], ['catalogo', 62, '11-18T21:30', '11-18T22:32', false, 60]]);
  conf('pacote 18/11: setup sem troca', de(D).setups, [{ tipo: 'lote', min: 20, ini: '2026-11-18T16:00', fim: '2026-11-18T16:20', de: '360060', para: '360060' }]);
  conf('pacote 19/11: o lote da noite continua; o mesmo lote volta; o último não tem fim nem duração', curto(de('2026-11-19')), [['L200', '360056', '11-18T22:32', '11-19T07:40', 548, false], ['L100', '360060', '11-19T12:40', '11-19T14:00', 80, true], ['L201', '360060', '11-19T14:20', null, null, false]]);
  conf('pacote 19/11: trocas', tro(de('2026-11-19')), [['catalogo', 300, '11-19T07:40', '11-19T12:40', true, null], ['lote', 20, '11-19T14:00', '11-19T14:20', false, null]]);
  conf('pacote de hoje, no retrato do momento', [R.P.estado.lotes.dia, curto(R.P.estado.lotes), R.P.estado.lotes.itens[0].ultima], ['2026-11-20', [['L201', '360060', '11-19T14:20', null, null, false]], '2026-11-20T09:30']);
  conf('dia sem importação: ausência, não lista vazia', [de('2026-11-16').itens, de('2026-11-16').setups], [null, []]);
  conf('a importação do servidor só no retrato do momento', [new Date(R.P.estado.lotes.importadoEm).getTime() > 0, R.P.estado.lotes.dadosAte, R.P.dias.some(d => 'importadoEm' in d.lotes || 'dadosAte' in d.lotes)], [true, '2026-11-20T09:30', false]);
  conf('botão: o QR leva só ontem e hoje; o arquivo, o pacote inteiro', R.botao, [['2026-11-19'], true]);
  conf('cada lista leva a data em que a Produção a fez, fora da marca do conteúdo; dia sem registro vai no QR como está', [new Set(R.P.dias.map(d => d.lotes.em)).size, new Date(de(D).em).getTime() > 0, de(D).h === R.Q.dias.find(d => d.dia === D).lotes.h, R.Q.dias.find(d => d.dia === '2026-11-16').lotes.itens], [1, true, true, null]);
  conf('QR: lotes só de hoje e de ontem; sem dado de hoje, dos 2 dias anteriores; arquivo com todos', [R.Q.dias.filter(d => d.lotes.itens).map(d => d.dia), !!R.Q.estado.lotes.itens, R.qSem, R.P.dias.some(d => d.lotes.soArquivo)], [['2026-11-19'], true, [D, '2026-11-19'], false]);
  console.log(`      QR: sem lotes ${R.qrSem} · aqui ${R.qr} · 5 lotes por dia ${R.qrReal} · 30 por dia ${R.qrCheio} parte(s) · arquivo ${R.bSem} → ${R.b}, no limite ${R.bCheio} bytes`);
  conf('tamanho: 1 parte a mais no QR com 5 lotes por dia; arquivo no limite abaixo de 100 KB', [R.qrReal <= R.qrSem + 1, R.bCheio < 1e5], [true, true]);
  if (process.env.PACOTE) fs.writeFileSync(process.env.PACOTE, JSON.stringify(R.P));

  /* Produção gravada por versão anterior (sem o campo): o pacote sai sem lotes, como antes */
  conf('export anterior: pacote sem o campo', await a.evaluate(() => { const D0 = MOD.data, ex = { ...D0.oee.ex }; delete ex.lotesDia; try { MOD.data = { ...D0, oee: { ...D0.oee, ex } }; const P = MT_APP.pacoteGestao(); return [P.dias.some(d => 'lotes' in d), !!P.estado.lotes]; } finally { MOD.data = D0; } }), [false, false]);

  /* o celular, 360 × 640 */
  await celular(p.context().browser(), '2026-11-20T09:45:00-03:00', async (m, casa, errosCel) => {
    await m.setViewportSize({ width: 360, height: 640 }); let seg = 0;
    const abre = async P => { await m.evaluate(x => VAC_LINHA_QR.aplicar(x), { ...P, geradoEm: new Date(Date.parse('2026-11-20T12:40:00Z') + 1000 * ++seg).toISOString() }); await casa(); await m.click('[data-m="ges"]'); await m.locator('[data-card="oee"]').waitFor(); };
    const cartao = async () => (await m.locator('[data-card="lotes"]').innerText()).split('\n').map(s => s.trim()).filter(Boolean), txt = async q => (await m.locator(q).innerText()).split('\n').map(s => s.trim()).filter(Boolean);
    const foto = n => m.screenshot({ path: path.join(FOTOS, n + '.png') }), dia = async d => { for (let i = 0; i < 9 && !(await m.innerText('#gesDia')).includes(d); i++) await m.click('#gesAnt'); };
    await abre(R.P); conf('cartão de 19/11', await cartao(), ['LOTES E TROCAS', '3 lotes', 'trocas: 1 de lote · 1 de catálogo']);
    await m.locator('[data-card="lotes"]').scrollIntoViewIfNeeded(); await foto('cartao');
    await m.click('[data-card="lotes"]'); conf('folha de 19/11', await txt('#gesLotes'), [
      'Lote L200', '9h08', 'Catálogo 360056', 'Início 18/11 22:32 · Fim 07:40',
      'Troca de catálogo', '5h00', '360056 → 360060 · 07:40 às 12:40', 'Setup não lançado · longa: pode ter parada junto',
      'Lote L100', '1h20', 'Catálogo 360060 · voltou a rodar', 'Início 12:40 · Fim 14:00',
      'Troca de lote', '20 min', '14:00 às 14:20', 'Setup não lançado',
      'Lote L201', '—', 'Catálogo 360060', 'Início 14:20 · Fim —', 'Em andamento · última caixa 20/11 09:30']);
    conf('hoje, até a importação', await txt('#gesLotesHoje'), ['Lote L201', '—', 'Catálogo 360060', 'Início 19/11 14:20 · Fim —', 'Em andamento · última caixa 09:30']);
    conf('hora da importação do servidor', /^Última importação do servidor: 20\/11 \d\d:\d\d\s+dados até 20\/11 09:30$/.test((await m.innerText('#gesLotesImp')).trim()), true);
    conf('nada passa da largura da tela', await m.evaluate(() => { const s = document.querySelector('.sh'); return [s.scrollWidth <= s.clientWidth, document.documentElement.scrollWidth <= 360, document.querySelector('#gesDetFecha').offsetHeight >= 44]; }), [true, true, true]);
    await foto('folha-19'); await m.evaluate(() => { const s = document.querySelector('.sh'); s.scrollTop = s.scrollHeight; }); await foto('folha-19-fim'); await m.click('#gesDetFecha');
    await dia('18/11'); conf('cartão de 18/11', await cartao(), ['LOTES E TROCAS', '3 lotes', 'trocas: 1 de lote · 1 de catálogo']); await m.click('[data-card="lotes"]');
    conf('folha de 18/11: setup lançado na troca e setup sem troca', await txt('#gesLotes'), [
      'Lote L100', '6h40', 'Catálogo 360060', 'Início 06:10 · Fim 12:50',
      'Troca de lote', '14 min', '12:50 às 13:04', 'Setup não lançado',
      'Lote L101', '8h26', 'Catálogo 360060', 'Início 13:04 · Fim 21:30',
      'Setup de lote', '20 min', '16:00 às 16:20', 'Lançado no turno, não ligado a uma troca do servidor',
      'Troca de catálogo', '1h02', '360060 → 360056 · 21:30 às 22:32', 'Setup lançado: 1h00',
      'Lote L200', '9h08', 'Catálogo 360056', 'Início 22:32 · Fim 19/11 07:40']);
    conf('hoje só no último dia recebido', await m.locator('#gesLotesHoje').count(), 0); await foto('folha-18'); await m.click('#gesDetFecha');
    await dia('16/11'); conf('dia sem importação: traço, nunca zero', await cartao(), ['LOTES E TROCAS', '—', 'sem registro do servidor']); await m.click('[data-card="lotes"]'); conf('folha do dia sem importação', await txt('#gesLotes'), ['Sem registro do servidor neste dia: linha parada ou falta importar.']); await foto('sem-dado');
    await m.click('#gesDetFecha'); await m.evaluate(() => { document.documentElement.dataset.tema = 'escuro'; }); for (let i = 0; i < 9 && !(await m.innerText('#gesDia')).includes('18/11'); i++) await m.click('#gesProx'); await m.click('[data-card="lotes"]'); await foto('escuro'); await m.click('#gesDetFecha');
    /* dia importado em parte, contagem de lotes diferentes e o setup de duas trocas, na tela */
    const P2 = structuredClone(R.P), L2 = P2.dias.at(-1).lotes; L2.em = '2026-11-20T12:50:00Z'; L2.h = 'outra'; L2.aberto = '2026-11-20T02:00'; L2.faltas = [[null, '2026-11-19T09:00'], ['2026-11-19T15:00', '2026-11-19T18:00'], ['2026-11-19T20:00', null]]; L2.itens.splice(2, 0, { ...L2.itens[0], ini: '2026-11-19T14:05', fim: '2026-11-19T14:10', falta: true }); L2.trocas[1] = { ...L2.trocas[1], setupMin: 20, setupRep: true, falta: true }; L2.trocas[0] = { ...L2.trocas[0], setupMin: null, setupAberto: true }; L2.setups = [{ tipo: 'lote', min: null, ini: '2026-11-19T16:00', fim: null }];
    await abre(P2); conf('cartão: conta lotes diferentes e avisa da importação', await cartao(), ['LOTES E TROCAS', '3 lotes', 'trocas: 1 de lote · 1 de catálogo · registro incompleto']); await m.click('[data-card="lotes"]');
    conf('folha: até que hora tem dado', await m.innerText('#gesLotes [data-faltas]'), 'Sem registro do servidor antes das 09:00, das 15:00 às 18:00 e depois das 20:00: linha parada ou falta importar.');
    conf('folha: dia que ainda corria', await m.innerText('#gesLotes [data-aberto]'), 'Lista feita com o dia em andamento: registro até 20/11 02:00.');
    conf('folha: setup sem fim sai com traço', [(await m.innerText('#gesLotes')).includes('Setup lançado: —, sem a hora do fim'), await txt('#gesLotes [data-setup]'), /\b0 min/.test(await m.innerText('#gesLotes'))], [true, ['Setup de lote', '—', 'início 16:00, sem a hora do fim', 'Lançado no turno, não ligado a uma troca do servidor'], false]);
    conf('folha: avisos no lote e na troca', [await m.locator('#gesLotes .lt .av').count(), await m.locator('#gesLotes .tr .av').count(), (await m.innerText('#gesLotes')).includes('Setup lançado: 20 min, o mesmo da troca anterior')], [1, 1, true]); await foto('importacao-parcial'); await m.click('#gesDetFecha');
    /* QR: os dias anteriores dizem por onde chegam; a lista que já estava no celular não se perde, e a que faltava entra pelo arquivo com a mesma data */
    const so = async () => m.evaluate(async () => (await VAC_GESTAO.dias()).filter(d => d.plataforma && d.plataforma.lotes.soArquivo).map(d => d.dia).sort());
    await abre(R.Q); conf('QR depois do arquivo: nenhuma lista se perde', await so(), []);
    const zeraCel = () => m.evaluate(async () => { for (const d of await VAC_GESTAO.dias()) await new Promise((ok, no) => { const q = indexedDB.open('linha-gestao', 1); q.onsuccess = () => { const t = q.result.transaction('dias', 'readwrite'); t.objectStore('dias').delete(d.dia); t.oncomplete = () => { q.result.close(); ok(); }; t.onerror = no; }; }); });
    await zeraCel(); await abre(R.Q); const em = await m.evaluate(async () => (await VAC_GESTAO.dias())[0].plataformaEm); conf('só QR: o dia 18 espera o arquivo ou o Drive', await so(), [D]);
    conf('só QR: cada lista recebe a origem, que vai uma vez no QR', await m.evaluate(async () => [...new Set((await VAC_GESTAO.dias()).map(d => d.plataforma.lotes.em + ' ' + d.plataforma.lotes.v))]), [R.P.dias[0].lotes.em + ' ' + R.P.dias[0].lotes.v]);
    await dia('18/11'); conf('cartão do dia que não veio no QR', await cartao(), ['LOTES E TROCAS', '—', 'vem no arquivo ou pelo Drive']); await m.click('[data-card="lotes"]'); conf('folha do dia que não veio no QR', await txt('#gesLotes'), ['A lista deste dia vem no arquivo ou pelo Drive. O QR traz só os 2 últimos dias.']); await foto('so-qr'); await m.click('#gesDetFecha');
    await m.evaluate(async ([P, em]) => { for (const { dia, ...plataforma } of P.dias) await VAC_GESTAO._gravar({ dia, plataforma, plataformaEm: em }); }, [R.P, em]); conf('o Drive com a mesma data completa as listas', await so(), []);
    /* a história do dia 19 contada pela plataforma: sem importar (null) → em andamento → parcial → completa. Cada pacote leva a lista daquele momento */
    const V = (n, extra) => ({ dia: '2026-11-19', trocas: [], setups: [], itens: [{ lote: 'V' + n, catalogo: 'X', ini: '2026-11-19T07:00', fim: '2026-11-19T08:00', min: 60 }], ...extra }), hora = h => new Date(Date.parse('2026-11-19T12:00:00Z') + h * 36e5).toISOString(), nulo = { dia: '2026-11-19', itens: null, trocas: [], setups: [] };
    const pac = (L, emL, h, emP, qr) => { const P = structuredClone(R.P); P.geradoEm = hora(emP); for (const d of P.dias) { delete d.lotes; if (d.dia === '2026-11-19' && L) d.lotes = qr && L.itens ? { dia: d.dia, soArquivo: true, em: hora(emL), h } : { ...L, em: hora(emL), h }; } delete P.estado.lotes; return P; };
    const guardada = () => m.evaluate(async () => { const x = (await VAC_GESTAO.dias()).find(d => d.dia === '2026-11-19'); return x && x.plataforma.lotes; }), chega = P => m.evaluate(x => VAC_LINHA_QR.aplicar(x).then(() => true, e => e.message), P), quem = L => L && (L.soArquivo ? 'arquivo' : L.itens ? L.itens[0].lote + (L.nulo ? ' + desfeita' : L.arq ? ' + aviso' : '') : 'sem registro');
    const passo = async (nome, P, esp) => { await chega(P); conf('chegada: ' + nome, quem(await guardada()), esp); };
    await zeraCel(); await passo('QR antes de importar', pac(nulo, 1, 'n', 1), 'sem registro'); await passo('QR do dia seguinte, com a lista só no arquivo', pac(V(3), 20, 'c', 21, true), 'arquivo');
    await casa(); await m.click('[data-m="ges"]'); await m.click('[data-card="lotes"]'); conf('chegada: a tela não diz que falta importar', await txt('#gesLotes'), ['A lista deste dia vem no arquivo ou pelo Drive. O QR traz só os 2 últimos dias.']); await m.click('#gesDetFecha');
    await passo('arquivo do mesmo pacote', pac(V(3), 20, 'c', 21), 'V3'); await passo('pacote mais novo sem lotes', pac(null, 0, '', 30), 'V3'); await passo('ausência velha com data nova, pelo Drive', pac(nulo, 1, 'n', 40), 'V3');
    await zeraCel(); await passo('lista parcial', pac(V(2, { faltas: [['2026-11-19T20:00', null]] }), 5, 'p', 5), 'V2'); await passo('QR com a mesma lista no arquivo: sem aviso', pac(V(2), 6, 'p', 7, true), 'V2'); await passo('QR com outra lista no arquivo: aviso', pac(V(3), 20, 'c', 21, true), 'V2 + aviso');
    await casa(); await m.click('[data-m="ges"]'); await m.click('[data-card="lotes"]'); conf('chegada: a tela avisa da lista mais nova', await m.innerText('#gesLotes [data-arq]'), 'Há uma lista mais nova deste dia: vem no arquivo ou pelo Drive.'); await m.click('#gesDetFecha');
    await passo('parcial velha com data nova', pac(V(1, { aberto: '2026-11-19T10:00' }), 3, 'a', 50), 'V2 + aviso'); await passo('arquivo de um pacote mais antigo que o último', pac(V(3), 20, 'c', 22), 'V3');
    await passo('importação desfeita', pac(nulo, 22, 'n', 51), 'V3 + desfeita'); await casa(); await m.click('[data-m="ges"]'); await m.click('[data-card="lotes"]'); conf('chegada: a tela diz que a Produção não tem mais registro', await m.innerText('#gesLotes [data-nulo]'), 'A Produção não tem mais registro deste dia. Esta é a última lista recebida.'); await foto('desfeita'); await m.click('#gesDetFecha');
    await passo('importada de novo', pac(V(4), 23, 'd', 52), 'V4');
    /* relógios. O celular está em 20/11 09:45 (hora 24,75). Sem o número da gravação, vale a data limitada ao recebimento */
    const ver = (P, v) => { for (const d of P.dias) if (d.lotes) d.lotes.v = v; return P; }, relogio = h => m.clock.setFixedTime(new Date(hora(h)));
    await zeraCel(); await passo('Produção 3 dias adiantada', pac(V(5), 96, 'e', 24), 'V5'); await relogio(26); await passo('relógio acertado: a lista certa vence sem esperar a data passar', pac(V(6), 25.5, 'f', 25.6), 'V6'); await passo('a errada, lida de novo', pac(V(5), 96, 'e', 24), 'V5');
    await zeraCel(); await relogio(10); await passo('celular atrasado: lista nova', pac(V(8), 24, 'h', 24), 'V8'); await relogio(10.1); await passo('celular atrasado: a velha, lida depois, não vence', pac(V(7), 20, 'g', 24.1), 'V8'); await passo('celular atrasado: a mais nova vence', pac(V(9), 25, 'i', 25), 'V9');
    await zeraCel(); await relogio(10); await passo('com o número da gravação: lista nova no celular atrasado', ver(pac(V(8), 24, 'h', 24), 'b.8'), 'V8'); await relogio(26); await passo('celular acertado: a velha não vence', ver(pac(V(7), 20, 'g', 26), 'b.7'), 'V8');
    await passo('Produção adiantada', ver(pac(V(9), 96, 'i', 27), 'b.9'), 'V9'); await passo('Produção acertada', ver(pac(V(10), 25, 'j', 28), 'b.10'), 'V10'); await passo('a adiantada, lida de novo, não volta', ver(pac(V(9), 96, 'i', 29), 'b.9'), 'V10'); await passo('outra base: vale a data', ver(pac(V(11), 25.9, 'k', 30), 'c.1'), 'V11'); await m.clock.setFixedTime(new Date('2026-11-20T09:45:00-03:00'));
    /* sorteio: dois celulares e o Drive. Os pacotes de uma história são lidos por QR ou arquivo, fora de ordem e repetidos, com ou sem lotes, com importação desfeita, com e sem o número da gravação, e um terço com o relógio da Produção sem ordem; no meio, o que um celular tem vai para o outro pelo Drive.
       Juiz: a lista mais nova que aquele celular já viu (direto ou pelo outro); o aviso ou o "vem no arquivo" só quando ele soube de uma mais nova, de outro conteúdo */
    const E = await m.evaluate(async N => {
      const erros = [], n = { lista: 0, aviso: 0, arquivo: 0, ausente: 0, desfeita: 0, drive: 0 }, tipo = L => !L ? '' : L.soArquivo ? 'arquivo' : L.itens ? 'lista' : 'ausente', hora = h => new Date(Date.parse('2026-01-01T00:00:00Z') + h * 36e5).toISOString();
      for (let i = 0; i < N; i++) {
        let s0 = i * 7919 + 17; const rnd = () => (s0 = (s0 * 48271) % 2147483647) / 2147483647, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
        const torto = i % 3 === 2, H = []; let v = 0, q = rnd() < .7 ? 0 : 1; for (let k = 0; k < 7; k++) { if (k && rnd() < .6) { v++; q = rnd() < .2 ? 0 : Math.max(q, ri(0, 3)); } H.push({ em: hora(k + 1 + (torto ? ri(-90, 90) * 24 + 8760 * ri(0, 1) * 3 : 0)), v, L: q ? { dia: 'x', itens: [{ lote: 'v' + v }], trocas: [], setups: [], ...(q === 1 ? { aberto: 'a' } : q === 2 ? { faltas: [[null, 'b']] } : {}) } : { dia: 'x', itens: null, trocas: [], setups: [] } }); }
        const fone = ['2010-01-01', '2011-01-01'].map(dia => ({ dia, vi: -1, sei: -1, nulo: -1 }));   /* cada celular é um dia da mesma base: a regra é por dia */
        await new Promise((ok, no) => { const q = indexedDB.open('linha-gestao', 1); q.onsuccess = () => { const t = q.result.transaction('dias', 'readwrite'); for (const F of fone) t.objectStore('dias').delete(F.dia); t.oncomplete = () => { q.result.close(); ok(); }; t.onerror = no; }; });
        for (let p = 0; p < 9; p++) { const c = ri(0, 1), F = fone[c], O = fone[1 - c];
          if (rnd() < .25) { const x = (await VAC_GESTAO.dias()).find(d => d.dia === O.dia); if (!x || !x.plataforma) continue; n.drive++; await VAC_GESTAO._gravar({ dia: F.dia, plataforma: x.plataforma, plataformaEm: x.plataformaEm }); F.vi = Math.max(F.vi, O.vi); F.sei = Math.max(F.sei, O.sei); F.nulo = Math.max(F.nulo, O.nulo); }
          else { const k = ri(0, 6), h = H[k], sem = rnd() < .1, qr = rnd() < .5, pl = { oee: k }; if (!sem) pl.lotes = qr && h.L.itens ? { dia: 'x', soArquivo: true, em: h.em, h: 'h' + h.v } : { ...h.L, em: h.em, h: 'h' + h.v }; if (!sem && i % 3) pl.lotes.v = 'b' + '.' + (k + 1);
            await VAC_GESTAO._gravar({ dia: F.dia, plataforma: pl, plataformaEm: hora(k + 1 + rnd() * .5) }); if (!sem) { if (!h.L.itens) F.nulo = Math.max(F.nulo, k); else if (qr) F.sei = Math.max(F.sei, k); else F.vi = Math.max(F.vi, k); } }
          const L = ((await VAC_GESTAO.dias()).find(d => d.dia === F.dia) || { plataforma: {} }).plataforma.lotes, mesma = F.vi >= 0 && F.sei > F.vi && H[F.sei].v === H[F.vi].v, vale = mesma ? F.sei : F.vi, esp = F.vi >= 0 ? 'lista v' + H[F.vi].v + (F.nulo > vale && F.nulo > F.sei ? ' desfeita' : F.sei > vale ? ' aviso' : '') : F.sei > F.nulo ? 'arquivo' : F.nulo >= 0 ? 'ausente' : '', obt = tipo(L) + (L && L.itens ? ' ' + L.itens[0].lote + (L.nulo ? ' desfeita' : L.arq ? ' aviso' : '') : '');
          if (esp) n[esp.includes('aviso') ? 'aviso' : esp.includes('desfeita') ? 'desfeita' : tipo(L) || 'ausente']++; if (esp !== obt) erros.push([i, p, esp, obt]); } }
      return { erros: [erros.length, erros[0]], n }; }, +process.env.CHEGADAS || 180);
    conf('sorteio de chegadas: a lista mais nova sempre vence', E.erros, [0, null]); conf('sorteio de chegadas: todos os casos apareceram', Object.entries(E.n).filter(([, v]) => v < 20), []); console.log('      ' + JSON.stringify(E.n));
    await zeraCel(); await abre(R.P);
    /* o mesmo pacote visto dias depois não chama de hoje o dia que já passou */
    await m.clock.setFixedTime(new Date('2026-11-23T08:00:00-03:00')); await casa(); await m.click('[data-m="ges"]'); await m.click('[data-card="lotes"]');
    conf('visto 3 dias depois: a data, sem "Hoje"', [/Hoje/i.test(await m.innerText('#gesDet')), /20\/11 · até a importação/i.test(await m.innerText('#gesDet'))], [false, true]); await m.click('#gesDetFecha');
    /* pacote antigo neste app: com lista guardada, ela fica; sem nenhuma, diz o motivo */
    await abre(R.sem); conf('pacote antigo mais novo não apaga a lista', await cartao(), ['LOTES E TROCAS', '3 lotes', 'trocas: 1 de lote · 1 de catálogo']); await zeraCel(); await abre(R.sem); conf('pacote antigo: abre, com traço', await cartao(), ['LOTES E TROCAS', '—', 'sem registro do servidor']); await m.click('[data-card="lotes"]'); conf('pacote antigo: diz o motivo', await txt('#gesLotes'), ['Os dados recebidos não trazem os lotes deste dia.']);
    conf('sem NaN, undefined ou null na tela', /NaN|undefined|null/.test(await m.innerText('body')), false); conf('celular sem erro', errosCel, []);
  });
  conf('sem erro de página', erros, []);
});
