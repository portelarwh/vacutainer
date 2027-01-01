// LOTES-CELULAR (pedido do responsável, 01/01/2027) · Indicadores › Lotes e trocas: início e fim dos lotes, tempo de troca (lote ou catálogo) e setup lançado, por dia.
// Gabarito escrito à mão, do CSV do servidor ao celular, pela pasta fictícia: a Produção importa e grava, a Administração monta o pacote e o Linha mostra. Os tempos são
// conferidos também na aba Setup e na aba Lotes da Produção. Casos: lote que cruza turno e dia, mesmo lote que volta, troca sem setup, setup sem troca, lote em andamento,
// dia sem importação, pacote antigo e tamanho do QR. Só dados fictícios.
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

  /* a tela da Produção, com os números escritos à mão */
  const tela = await f.evaluate(async () => { Object.assign(SetupV, { de: '2026-11-10', ate: '2026-11-20', fonte: 'servidor', tipo: 'todos' }); go('setup'); renderNow(); await assenta();
    const tx = e => e.textContent.trim(), L = [...document.querySelectorAll('#suSrv tbody tr')].map(r => [...r.cells].map(tx)).map(c => [c[1], c[2], c[3], c[4], c[5], /^lançada/.test(c[8])]);
    go('lots'); renderNow(); await assenta(); const P = [...document.querySelectorAll('.lots-t tbody tr')].map(r => [tx(r.cells[0]), r.cells[4].innerHTML.replace('<br>', ' a '), [...r.querySelectorAll('.lot-day')].map(d => tx(d).slice(0, 5)).join(' ')]);
    return { L: L.sort((a, b) => a[2] < b[2] ? -1 : 1), P: P.sort((a, b) => a[0] < b[0] ? -1 : 1) }; });
  conf('Produção › Setup: as 4 trocas medidas', tela.L, [
    ['Troca de lote', '360060 → 360060', 'L100 → L101', '12:50 → 13:04', '14 min', false], ['Troca de lote', '360060 → 360060', 'L100 → L201', '14:00 → 14:20', '20 min', false],
    ['Troca de catálogo', '360060 → 360056', 'L101 → L200', '21:30 → 22:32', '62 min', true], ['Troca de catálogo', '360056 → 360060', 'L200 → L100', '07:40 → 12:40', '300 min', false]]);
  conf('Produção › Lotes: período e dias', tela.P, [['L100', '18/11/2026 06:10 a 19/11/2026 14:00', '18/11 19/11'], ['L101', '18/11/2026 13:04 a 18/11/2026 21:30', '18/11'], ['L200', '18/11/2026 22:32 a 19/11/2026 07:40', '18/11 19/11'], ['L201', '19/11/2026 14:20 a 20/11/2026 09:30', '19/11 20/11']]);

  /* dia sem caixa: só é "nenhum lote" se a importação cobre o dia inteiro; um pedaço dele (da meia-noite às 06:00 de 17/11 é o fim do dia 16) continua ausência */
  const vazio = de => f.evaluate(de => { const D = structuredClone(db()); D.server.imports = [{ at: U.nowIso(), from: de, to: '2026-11-20T09:30:00' }]; return Exports.build(D).lotesDia.dias.filter(x => x.dia >= '2026-11-15' && x.dia <= '2026-11-17').map(x => x.itens && x.itens.length); }, de);
  conf('dia 16 só com a madrugada importada: ausência; dia 17 inteiro sem caixa: nenhum lote', await vazio('2026-11-17T00:10:00'), [null, null, 0]);
  conf('dias 16 e 17 inteiros importados', await vazio('2026-11-16T05:00:00'), [null, 0, 0]);

  /* a Administração monta o pacote com o que a Produção gravou na pasta */
  await p.evaluate(() => { location.hash = '#/portal'; }); const a = await quadro(p, 'Módulo Administração');
  await a.waitForFunction(() => window.vacPagina?.pronto() && typeof MT_APP !== 'undefined' && MOD.data.oee && MOD.data.oee.ex && MOD.data.oee.ex.lotesDia, null, { timeout: 60000 });
  const R = await a.evaluate(async () => { const P = MT_APP.pacoteGestao(), sem = structuredClone(P); sem.dias.forEach(d => delete d.lotes); delete sem.estado.lotes; const bytes = o => JSON.stringify(o).length;
    /* cheio: 7 dias e hoje com 30 lotes cada (o limite), todos com troca e setup, números sorteados */
    const cheio = structuredClone(P); let s = 7; const r = n => (s = (s * 48271) % 2147483647) % n, hm = () => String(r(24)).padStart(2, '0') + ':' + String(r(60)).padStart(2, '0');
    for (const L of [...cheio.dias.map(d => d.lotes), cheio.estado.lotes]) { const d = L.dia + 'T'; L.itens = Array.from({ length: 30 }, () => ({ lote: String(6000000 + r(999999)), catalogo: '3600' + (10 + r(80)), ini: d + hm(), fim: d + hm(), min: r(900), troca: { tipo: r(3) ? 'lote' : 'catalogo', min: r(200), desde: d + hm(), deLote: String(6000000 + r(999999)), deCatalogo: '3600' + (10 + r(80)), setupMin: r(200) } })); }
    return { P, sem, qr: (await MT_APP.partes(P)).length, qrSem: (await MT_APP.partes(sem)).length, qrCheio: (await MT_APP.partes(cheio)).length, b: bytes(P), bSem: bytes(sem), bCheio: bytes(cheio) }; });
  const de = d => R.P.dias.find(x => x.dia === d).lotes, curto = L => L && L.itens && L.itens.map(x => [x.lote, x.catalogo, x.ini.slice(5), x.fim && x.fim.slice(5), x.min, x.volta || false, x.troca ? [x.troca.tipo, x.troca.min, x.troca.longa || false, x.troca.setupMin] : null]);
  conf('pacote 18/11', curto(de('2026-11-18')), [['L100', '360060', '11-18T06:10', '11-18T12:50', 400, false, null], ['L101', '360060', '11-18T13:04', '11-18T21:30', 506, false, ['lote', 14, false, null]], ['L200', '360056', '11-18T22:32', '11-19T07:40', 548, false, ['catalogo', 62, false, 60]]]);
  conf('pacote 18/11: setup sem troca', de('2026-11-18').setups, [{ tipo: 'lote', min: 20, ini: '2026-11-18T16:00', fim: '2026-11-18T16:20', de: '360060', para: '360060' }]);
  conf('pacote 19/11: o lote da noite continua, sem repetir a troca; o mesmo lote volta; o último não tem fim nem duração', curto(de('2026-11-19')), [['L200', '360056', '11-18T22:32', '11-19T07:40', 548, false, null], ['L100', '360060', '11-19T12:40', '11-19T14:00', 80, true, ['catalogo', 300, true, null]], ['L201', '360060', '11-19T14:20', null, null, false, ['lote', 20, false, null]]]);
  conf('pacote de hoje, no retrato do momento', [R.P.estado.lotes.dia, curto(R.P.estado.lotes), R.P.estado.lotes.itens[0].ultima], ['2026-11-20', [['L201', '360060', '11-19T14:20', null, null, false, null]], '2026-11-20T09:30']);
  conf('dia sem importação: ausência, não lista vazia', [de('2026-11-16').itens, de('2026-11-16').setups], [null, []]);
  conf('a importação do servidor', [new Date(de('2026-11-18').importadoEm).getTime() > 0, de('2026-11-18').dadosAte], [true, '2026-11-20T09:30']);
  console.log(`      QR: ${R.qrSem} → ${R.qr} parte(s) · no limite (30 lotes por dia) ${R.qrCheio} · arquivo ${R.bSem} → ${R.b} · no limite ${R.bCheio} bytes`);
  conf('tamanho: até 2 partes a mais no QR e, no limite, menos de 30 partes e 100 KB', [R.qr <= R.qrSem + 2, R.qrCheio < 30, R.bCheio < 1e5], [true, true, true]);
  if (process.env.PACOTE) fs.writeFileSync(process.env.PACOTE, JSON.stringify(R.P));

  /* Produção gravada por versão anterior (sem o campo): o pacote sai sem lotes, como antes */
  conf('export anterior: pacote sem o campo', await a.evaluate(() => { const D0 = MOD.data, ex = { ...D0.oee.ex }; delete ex.lotesDia; try { MOD.data = { ...D0, oee: { ...D0.oee, ex } }; const P = MT_APP.pacoteGestao(); return [P.dias.some(d => 'lotes' in d), 'lotes' in P.estado]; } finally { MOD.data = D0; } }), [false, false]);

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
      'Troca de catálogo', '5h00', '360056 → 360060 · 07:40 às 12:40', 'Setup não lançado · longa: pode ter parada ou falta de importação junto',
      'Lote L100', '1h20', 'Catálogo 360060 · voltou a rodar', 'Início 12:40 · Fim 14:00',
      'Troca de lote', '20 min', '14:00 às 14:20', 'Setup não lançado',
      'Lote L201', '—', 'Catálogo 360060', 'Início 14:20 · Fim —', 'Em andamento · última caixa 20/11 09:30']);
    conf('hoje, até a importação', await txt('#gesLotesHoje'), ['Lote L201', '—', 'Catálogo 360060', 'Início 19/11 14:20 · Fim —', 'Em andamento · última caixa 09:30']);
    conf('hora da importação do servidor', /^Servidor importado em 20\/11 \d\d:\d\d\s+dados até 20\/11 09:30$/.test((await m.innerText('#gesLotesImp')).trim()), true);
    conf('nada passa da largura da tela', await m.evaluate(() => { const s = document.querySelector('.sh'); return [s.scrollWidth <= s.clientWidth, document.documentElement.scrollWidth <= 360, document.querySelector('#gesDetFecha').offsetHeight >= 44]; }), [true, true, true]);
    await foto('folha-19'); await m.evaluate(() => { const s = document.querySelector('.sh'); s.scrollTop = s.scrollHeight; }); await foto('folha-19-fim'); await m.click('#gesDetFecha');
    await dia('18/11'); conf('cartão de 18/11', await cartao(), ['LOTES E TROCAS', '3 lotes', 'trocas: 1 de lote · 1 de catálogo']); await m.click('[data-card="lotes"]');
    conf('folha de 18/11: setup lançado na troca e setup sem troca', await txt('#gesLotes'), [
      'Lote L100', '6h40', 'Catálogo 360060', 'Início 06:10 · Fim 12:50',
      'Troca de lote', '14 min', '12:50 às 13:04', 'Setup não lançado',
      'Lote L101', '8h26', 'Catálogo 360060', 'Início 13:04 · Fim 21:30',
      'Setup de lote', '20 min', '16:00 às 16:20', 'Lançado no turno, sem troca no servidor',
      'Troca de catálogo', '1h02', '360060 → 360056 · 21:30 às 22:32', 'Setup lançado: 1h00',
      'Lote L200', '9h08', 'Catálogo 360056', 'Início 22:32 · Fim 19/11 07:40']);
    conf('hoje só no último dia recebido', await m.locator('#gesLotesHoje').count(), 0); await foto('folha-18'); await m.click('#gesDetFecha');
    await dia('16/11'); conf('dia sem importação: traço, nunca zero', await cartao(), ['LOTES E TROCAS', '—', 'sem dado do servidor']); await m.click('[data-card="lotes"]'); conf('folha do dia sem importação', await txt('#gesLotes'), ['O servidor não foi importado neste dia.']); await foto('sem-dado');
    await m.click('#gesDetFecha'); await m.evaluate(() => { document.documentElement.dataset.tema = 'escuro'; }); for (let i = 0; i < 9 && !(await m.innerText('#gesDia')).includes('18/11'); i++) await m.click('#gesProx'); await m.click('[data-card="lotes"]'); await foto('escuro'); await m.click('#gesDetFecha');
    /* o mesmo pacote visto dias depois não chama de hoje o dia que já passou */
    await m.clock.setFixedTime(new Date('2026-11-23T08:00:00-03:00')); await casa(); await m.click('[data-m="ges"]'); await m.click('[data-card="lotes"]');
    conf('visto 3 dias depois: a data, sem "Hoje"', [/Hoje/i.test(await m.innerText('#gesDet')), /20\/11 · até a importação/i.test(await m.innerText('#gesDet'))], [false, true]); await m.click('#gesDetFecha');
    /* pacote antigo neste app */
    await abre(R.sem); conf('pacote antigo: abre, com traço', await cartao(), ['LOTES E TROCAS', '—', 'sem dado do servidor']); await m.click('[data-card="lotes"]'); conf('pacote antigo: diz o motivo', await txt('#gesLotes'), ['Os dados recebidos não trazem os lotes deste dia.']);
    conf('sem NaN, undefined ou null na tela', /NaN|undefined|null/.test(await m.innerText('body')), false); conf('celular sem erro', errosCel, []);
  });
  conf('sem erro de página', erros, []);
});
