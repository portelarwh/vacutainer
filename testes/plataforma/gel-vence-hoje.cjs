// GEL-VENCE-HOJE · o vencimento do Gel vale na data da leitura, pela validade, em todo lugar que lê o export: Reunião diária, cartão e pendências da Administração,
// Resumo da linha (tela e CSV), pendências da casca e o detalhe do lote no Waste. Base do Gel gravada em 05/11, lida em 15/11: antes, todos repetiam a contagem de 05/11
// (barril já vencido somado em "vencem em 7 d"). Gabarito escrito à mão. Só dados fictícios.
const assert = require('assert/strict'), fs = require('fs');
const b = (lp, validade, dias) => ({ lp, lote: lp === '902' ? 'LF1' : 'LF9', validade, local: 'DINA101', dias, kg: 38 });
const ex = { geradoEm: '2026-11-05T16:00:00', vencendoAte: 60,
  /* em 15/11: 901 a 903 venceram; 904 vence hoje; 905 em 7 dias; 906 em 8; 907 em 35 */
  vencendo: [b('901', '2026-11-03', -2), b('902', '2026-11-10', 5), b('903', '2026-11-12', 7), b('904', '2026-11-15', 10), b('905', '2026-11-22', 17), b('906', '2026-11-23', 18), b('907', '2026-12-20', 45)],
  pendencias: [{ sev: 1, txt: '1 barril(is) vencido(s) no estoque', link: 'lp=901' }, { sev: 1, txt: '5 barril(is) vencendo em até 30 dias', link: '' }, { sev: 2, txt: '1 barril(is) vencendo em até 60 dias', link: 'lp=907' }, { sev: 2, txt: '4 LP(s) não localizados', link: '' }],
  kpis: [['Disponível', '247 kg', '7 barris liberados', ''], ['Na linha', '1', 'barris em uso', ''], ['Vencendo', '7', 'até 60 dias · 6 críticos', 'bad'], ['Pendências', '4', 'almoxarifado e SAP', 'bad']] };
const PEND = ['1|3 barril(is) vencido(s) no estoque|', '1|3 barril(is) vencendo em até 30 dias|', '2|1 barril(is) vencendo em até 50 dias|lp=907', '2|4 LP(s) não localizados|'];
const falhas = [], ok = (nome, v, e) => { try { assert.deepEqual(v, e); console.log('ok ' + nome); } catch (x) { falhas.push(nome); console.error('FALHOU ' + nome + '\n' + x.message); } };
(async () => {
  await require('./pasta-ficticia.cjs')('portal', 'Módulo Administração', async (f, p, erros) => {
    const poe = x => p.evaluate(async x => { const h = await fixtureDir.getFileHandle('fifo-base.json'), b = JSON.parse(await (await h.getFile()).text()); b.exports = { ...b.exports, ...x, estoque: { ...b.exports.estoque, kg: 266, barris: 7, disponivelKg: 247, coberturaDias: 12 }, ordens: [{ ordem: '100999001', lote: 'LF1', consumoKg: 10, scrapKg: 1, lps: [] }] }; b.rev = (b.rev || 0) + 1; const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); }, x);
    const adm = dia => f.evaluate(async dia => { await readModules(true); Reu.dia = dia; Reu.rec = 'dia'; App.show('reuniao');
      const k = [...document.querySelectorAll('.reu-k .kpi')].find(x => /Gel disponível/.test(x.textContent)), g = MOD.data.gel;
      return { rot: k.querySelector('.reu-gr').textContent, v: k.querySelector('.v').textContent, s: k.querySelector('.s').textContent, cor: k.className.replace('kpi', '').trim(), cartao: g.kpis.find(x => x[0] === 'Vencendo'), pend: g.pend.map(x => [x.sev, x.txt, x.link].join('|')), fila: allPend().filter(x => x.mod === 'gel').map(x => x.txt), foto: [...document.querySelectorAll('#main p')].map(x => x.textContent).find(t => /^Fotografia de/.test(t)) || '' }; }, dia);
    await poe(ex); const A = await adm('2026-11-14');
    ok('Reunião diária: conta pela validade de hoje e o vencido aparece à parte', [A.rot, A.v, A.s, A.cor], ['agora', '247 kg', '12 dia(s) de cobertura · 2 barril(is) vencem em 7 d · 3 vencido(s)', 'bad']);
    ok('Administração: cartão Vencendo', A.cartao.slice(0, 3), ['Vencendo', '7', 'até 50 dias · inclui 3 vencido(s)']);
    ok('Administração: pendências do Gel', A.pend, PEND); ok('Pendências da linha: a mesma lista', A.fila.slice().sort(), PEND.map(x => x.split('|')[1]).sort());
    /* dia passado: a linha do Gel é "agora" em qualquer dia; o que foi fotografado naquele dia não muda */
    await f.evaluate(() => { (Store.B.reunioes = Store.B.reunioes || {})['2026-11-05|dia'] = { itens: [], foto: { em: '2026-11-06T09:00:00Z', por: 'Pessoa Fictícia', k: [['Gel disponível (agora)', '999 kg']] } }; });
    const V = await adm('2026-11-05'); ok('dia passado: posição de agora, e a fotografia do dia intacta', [V.rot, V.s, /Gel disponível \(agora\) 999 kg/.test(V.foto)], ['agora', A.s, true]);
    /* só vencidos depois da gravação; lista que já não chega até hoje; nenhum vencido; gravado hoje = como o Gel publicou */
    await poe({ ...ex, vencendoAte: 9, vencendo: ex.vencendo.slice(0, 3) }); const O = await adm('2026-11-14'); ok('lista que só chega até ontem: vencem sem dado, vencidos contados, sem "pelo menos"', [O.s, O.pend[0]], ['12 dia(s) de cobertura · vencem em 7 d: sem dado de hoje · 3 vencido(s)', '1|3 barril(is) vencido(s) no estoque|']);
    await poe({ ...ex, vencendoAte: 5, vencendo: ex.vencendo.slice(0, 2) }); const L = await adm('2026-11-14'); ok('lista que não chega a hoje: ausência, nunca zero; os vencidos conhecidos aparecem como "pelo menos"', [L.s, L.cartao.slice(0, 3), L.pend[0]], ['12 dia(s) de cobertura · vencem em 7 d: sem dado de hoje · vencidos: sem dado de hoje', ['Vencendo', '—', 'a lista do Gel é de 05/11'], '1|pelo menos 2 barril(is) vencido(s) no estoque|']);
    await poe({ ...ex, vencendo: ex.vencendo.slice(4) }); const N = await adm('2026-11-14'); ok('sem vencido: aviso em atenção, sem falar de vencido', [N.s, N.cor, N.cartao[2]], ['12 dia(s) de cobertura · 1 barril(is) vencem em 7 d', 'warn', 'até 50 dias · nenhum vencido']);
    const hoje = { ...ex, geradoEm: '2026-11-15T08:00:00' }; await poe(hoje); const H = await adm('2026-11-14'); ok('gravado hoje: cartão e pendências como o Gel publicou', [H.cartao, H.pend.map(x => x.split('|')[1])], [ex.kpis[2], ex.pendencias.map(x => x.txt)]);

    await poe(ex); await p.evaluate(() => { location.hash = '#/inicio'; }); await p.getByRole('button', { name: 'Atualizar', exact: true }).first().click();
    await p.waitForFunction(() => [...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Atualizar' && !b.disabled), null, { timeout: 30000 }); await p.waitForTimeout(300);
    const ini = await p.evaluate(() => document.querySelector('main').textContent); /* a casca mostra as três primeiras, por urgência */ ok('casca: pendências publicadas', PEND.slice(0, 2).map(x => ini.includes(x.split('|')[1])).concat(/5 barril\(is\) vencendo|1 barril\(is\) vencido/.test(ini)), [true, true, false]);
    await p.evaluate(() => { location.hash = '#/relatorios'; }); const tr = p.locator('table tr', { hasText: 'Gestão de Gel' }).filter({ hasText: 'Vencendo' }).first(); await tr.waitFor({ timeout: 30000 }); const tela = (await tr.locator('td').allInnerTexts()).slice(1).join('|');
    const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'CSV', exact: true }).click()]), csv = fs.readFileSync(await d.path(), 'utf8').split('\r\n').find(l => /Gel/.test(l) && /Vencendo/.test(l)).split(';').map(c => c.replace(/^"|"$/g, '')).slice(1).join('|');
    ok('Resumo da linha: tela e CSV', [tela, csv], Array(2).fill('Vencendo|7|Posição publicada · até 50 dias · inclui 3 vencido(s)'));

    await p.evaluate(() => { location.hash = '#/perdas'; }); const w = await require('./quadro-pronto.cjs')(p, 'Módulo Waste'); await w.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    const W = await w.evaluate(async () => { await loadGel(true); const g = gelFind('100999001'), x = g.lotHits.map(h => h.obj).filter(o => o.validade); return { dias: x.map(o => [o.lp, o.dias]), consumo: g.consumo, mesmo: gelFind('100999001').lotHits[0].obj === g.lotHits[0].obj }; });
    ok('Waste: detalhe do lote com os dias de hoje e o consumo igual', W, { dias: [['902', -5]], consumo: 10, mesmo: true });
    assert.deepEqual(erros, []); assert.deepEqual(falhas, []);
  });
})().catch(e => { console.error(e); process.exit(1); });
