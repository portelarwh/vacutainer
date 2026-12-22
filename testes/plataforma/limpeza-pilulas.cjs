// LIMP-PIL · pílulas ao lado do nome da atividade na Limpeza e organização (pedido do responsável, 22/12/2026).
// Demonstração, dados fictícios; sem internet. TESTE_PLATAFORMA aponta outra versão (é assim que se prova a reprovação na main).
//  1. OBRIGATÓRIA só no cadastrado como obrigatório (a cota "obrigatória hoje" fica em Por que); no máximo duas pílulas; um status por vez, na prioridade pedida; feita continua obrigatória;
//     prazo em dia útil para toda frequência; no mesmo dia vale a avaliação mais recente; formulário de outro dia sem prazo; nenhuma folha ganha página;
//  2. as mesmas pílulas na lista do dia (junto e por pessoa), nível, montagem, Agenda, execução, formulário e folhas A4;
//  3. editor e catálogo dizem "Obrigatória"; a folha em branco só traz a obrigatória fixa (não tem data);
//  4. plano, ordem, cota, divisão, CSV, JSON e exports iguais aos de antes (impressão digital calculada na 3.2.148);
//  5. contraste ≥ 4,5:1 nos dois temas e no papel; atrasada com borda no escuro; obrigatória × atrasada sem depender de cor na folha;
//  6. 390, 768 e 1440 px: sem estouro, nada cortado, botões no lugar; 7. celular › Checklist e formulários.
const { chromium, devices } = require('playwright'), { execFileSync } = require('child_process'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), crypto = require('crypto');
const ALVO = process.env.TESTE_PLATAFORMA || path.resolve(__dirname, '../../Plataforma.html'), html = fs.readFileSync(ALVO), DIA = '2026-12-20';
// Muda só quando o plano, a semente ou um export mudar de propósito: confira a mudança e recalcule.
const DIGITAL = { plano: 'a2e6c7ae46e9b295', semente: '19976dd0bd2a19cd', exports: 'e1ac0c7ec0e20123' };
const NOME = { obr: 'Obrigatória', nok: 'Não conforme', ok: 'Feita', na: 'Não se aplica', atr: 'Atrasada', ont: 'Ficou de ontem', hoje: 'Para hoje', dia: 'Em dia' };
const servir = corpo => new Promise(r => { const s = http.createServer((q, x) => { x.setHeader('Content-Type', 'text/html; charset=utf-8'); x.end(corpo); }); s.listen(0, '127.0.0.1', () => r(s)); });
const ok = m => console.log('ok ' + m);
// contraste e corte de cada pílula visível; roda na página
const medir = sel => { const cor = c => { const m = c.match(/[\d.]+/g).map(Number); return m.length > 3 && !m[3] ? null : m.slice(0, 3); }, lum = c => c.map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }).reduce((s, x, k) => s + x * [.2126, .7152, .0722][k], 0);
  return [...document.querySelectorAll(sel)].filter(e => e.getClientRects().length).map(e => { const s = getComputedStyle(e), a = lum(cor(s.color)), b = lum(cor(s.backgroundColor)), q = e.getBoundingClientRect(); return { t: e.textContent, c: (Math.max(a, b) + .05) / (Math.min(a, b) + .05), borda: s.borderTopColor, fundo: s.backgroundColor, corte: e.scrollWidth > e.clientWidth + 1 || e.getClientRects().length > 1, dir: q.right, px: parseFloat(s.fontSize) }; }); };
async function plataforma(browser) {
  const srv = await servir(html);
  try {
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage(), erros = []; page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date(DIA + 'T10:00:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Linha 360°'); await f.waitForSelector('#ficha'); await f.evaluate(() => { window.print = () => {}; ir('cil'); }); await f.waitForSelector('#cilNova');

    // cenário: histórico fictício que produz todos os casos neste domingo (dia de produção na demonstração e o último da semana: a cota que falta vira obrigatória)
    const C = await f.evaluate(DIA => {
      Store.data.cil = { feitos: [], execucoes: [] }; const P = { data: DIA, turno: 'T1', tempo: 480, pessoas: 3, troca: false }, fe = (item, dia) => ({ id: item + '|' + dia + '|T1', item, dia, turno: 'T1', feito: true });
      const cota = cilItens().filter(i => !i.essencial && !i.evento && i.diaSemana == null && i.periodo === 'semana'), atr = cota.slice(0, 2).map(i => i.id);
      for (const id of atr) Store.data.cil.feitos.push(fe(id, '2026-11-30'));
      const T = () => { const R = cilPlanejar({ ...P, tempo: 1e5, pessoas: 10, naoVenc: true }); return [...R.esc, ...R.fora]; }, livres = T().filter(c => !atr.includes(c.i.id));
      const forc = livres.filter(c => c.forca), ont = livres.filter(c => c.ficou), so = livres.filter(c => c.venc && !c.forca && !c.ficou && c.q == null), dia = livres.filter(c => !c.venc);
      const ess = cilItens().filter(i => i.essencial && +i.nivel === 1).map(i => i.id), [nok, na, fei, essFei] = [ess[0], ess[1], forc.find(c => !c.ficou).i.id, ess[2]];
      Store.data.cil.feitos.push(fe(fei, DIA), fe(essFei, DIA)); const e = { ...cilNova(1), id: 'CIL-T-1', dia: DIA, turno: 'T1', inicio: DIA + 'T06:10', itens: { [nok]: { v: 'nok', obs: 'Falha fictícia' }, [na]: { v: 'na' } } }; delete e.novo; Store.data.cil.execucoes.push(e);
      App.cil.plano = { ...P, naoVenc: true }; App.cil.sub = 'plano'; render();
      return { atr: atr[0], nok, na, fei, essFei, forc: (T().find(c => c.forca && !c.ficou && !c.feitoHoje && !c.atrasada) || { i: {} }).i.id, ont: (ont.find(c => c.i.id !== fei) || { i: {} }).i.id, hoje: (so[0] || { i: {} }).i.id, dia: (dia[0] || { i: {} }).i.id, essLivre: ess[3] };
    }, DIA);
    for (const [k, v] of Object.entries(C)) assert.ok(v, 'o cenário tem o caso ' + k);

    // 4) números e arquivos iguais aos de antes (roda primeiro: vale também para a versão anterior)
    const partes = await f.evaluate(DIA => { const P = { data: DIA, turno: 'T1', tempo: 180, pessoas: 3, troca: false }, R = cilPlanejar(P), L = cilPlanejar({ ...P, naoVenc: true, troca: true });
      const limpa = o => JSON.parse(JSON.stringify(o, (k, v) => /^(exportadoEm|origem|em|geradoEm|atualizadoEm)$/.test(k) ? undefined : v)), J = JSON.stringify;
      return { plano: J([limpa(R), limpa(L), limpa(cilDividir(R, 3, 'equip')), [...cilCota(DIA, cilItens(), cilHistAtiv(), cilDiaUtil)], cilVencemHoje(DIA, Store.data).map(i => i.id), limpa(cilAgenda(DIA, 'semana'))]), semente: J([CIL_SEMENTE, cilCatalogoCsv()]),
        exports: J([limpa(cilPlanoObj(R, { ...P, porPessoa: true, nomes: [] })), limpa(cilExports(Store.data, DIA)), cilPendencias(cilExports(Store.data, DIA))]) }; }, DIA);
    const dig = Object.fromEntries(Object.entries(partes).map(([k, v]) => [k, crypto.createHash('sha256').update(v).digest('hex').slice(0, 16)])); if (process.env.DIGITAL) return console.log(dig);
    for (const [k, nome] of [['semente', 'semente (catálogo e CSV)'], ['plano', 'plano, ordem, cota, divisão ou Agenda'], ['exports', 'JSON do plano, export ou pendências']]) assert.equal(dig[k], DIGITAL[k], 'mudou em relação à 3.2.148: ' + nome); ok('semente, plano e exports iguais aos de antes');

    // 1) lista do dia
    const ler = (sel, attr) => f.evaluate(([sel, attr]) => Object.fromEntries([...document.querySelectorAll(sel)].map(e => [attr === 'cod' ? e.querySelector('.cil-cod,.code').textContent.trim() : e.getAttribute(attr), [...e.querySelectorAll('.cil-pil')].map(p => p.textContent)])), [sel, attr]);
    const esp = { [C.atr]: ['atr'], [C.nok]: ['obr', 'nok'], [C.na]: ['obr', 'na'], [C.fei]: ['ok'], [C.essFei]: ['obr', 'ok'], [C.forc]: ['hoje'], [C.ont]: null, [C.hoje]: ['hoje'], [C.dia]: ['dia'], [C.essLivre]: ['obr', 'hoje'] };
    const plano = await ler('tr[data-cilpl]', 'data-cilpl'); for (const [id, k] of Object.entries(esp)) if (k) assert.deepEqual(plano[id], k.map(x => NOME[x]), id + ' na lista do dia');
    assert.deepEqual(plano[C.ont], [NOME.ont], 'ficou de ontem'); assert.match(await f.$eval(`tr[data-cilpl="${C.forc}"]`, e => e.innerText), /obrigatória hoje/, 'o motivo continua em Por que');
    const obr = await f.evaluate(() => { const E = new Set(cilItens().filter(i => i.essencial).map(i => i.id)); return [...document.querySelectorAll('tr[data-cilpl]')].filter(t => !!t.querySelector('.cil-pil.obr') !== E.has(t.dataset.cilpl)).length; }); assert.equal(obr, 0, 'vermelha só no cadastrado como obrigatório');
    assert.match(await f.$eval('#cilPlAtrDica', e => e.textContent), /só as de cota/, 'o total diz que conta só cota'); assert.ok(Object.values(plano).every(L => L.length >= 1 && L.length <= 2 && L.filter(t => t !== NOME.obr).length === 1), 'no máximo duas: obrigatória + um status');
    const prox = await f.evaluate(id => { const b = document.querySelector(`tr[data-cilpl="${id}"] td b`), p = b.nextElementSibling; return [p.className, getComputedStyle(p).textTransform]; }, C.atr); assert.deepEqual(prox, ['cil-pil atr', 'uppercase'], 'ao lado do nome, em maiúsculas');
    const prior = await f.evaluate(() => [{ v: 'nok', atrasada: 1, ontem: 1, hoje: 1 }, { v: 'ok', atrasada: 1 }, { v: 'na', atrasada: 1 }, { atrasada: 1, ontem: 1, hoje: 1 }, { ontem: 1, hoje: 1 }, { hoje: 1 }, { emDia: 1 }, {}, { fech: 1, atrasada: 1 }].map(s => { const d = document.createElement('div'); d.innerHTML = cilPilulas({}, s); return d.textContent.trim(); }));
    assert.deepEqual(prior, [NOME.nok, NOME.ok, NOME.na, NOME.atr, NOME.ont, NOME.hoje, NOME.dia, '', ''], 'prioridade'); ok('lista do dia: obrigatória do cadastro, sete status, prioridade, no máximo duas');
    // marcar Feito troca só o status
    for (const [id, o] of [[C.forc, []], [C.essLivre, [NOME.obr]]]) for (const st of [NOME.ok, NOME.hoje]) { await f.click(`[data-cilfeito="${id}"]`); assert.deepEqual((await ler('tr[data-cilpl]', 'data-cilpl'))[id], [...o, st], id + ' ' + st); } ok('marcar Feito mantém OBRIGATÓRIA');

    // 1b) prazo de toda frequência em dia útil (aqui, segunda a sexta) e avaliações do mesmo dia; 21/12/2026 é segunda
    const casos = await f.evaluate(() => { const guarda = Store.data.cil, util = window.cilDiaUtil, R = [], fe = (item, dia, em) => ({ id: item + '|' + dia + '|T1', item, dia, turno: 'T1', feito: true, em }); window.cilDiaUtil = d => ![0, 6].includes(cilDow(d)) && d !== '2026-12-14';
      const ex = (id, dia, v, x) => { const e = { ...cilNova(1), id, dia, turno: 'T1', inicio: '', fim: '', status: 'concluida', itens: { 'LIM-01': { v } }, ...x }; delete e.novo; return e; }, itens = [['D', { periodo: 'dia', freq: 1 }], ['I', { periodo: 'dias', freq: 3 }], ['F', { periodo: 'semana', freq: 7, diaSemana: 1 }], ['Q', { periodo: 'dia', freq: 1, essencial: true }]].map(([k, x]) => ({ ...cilItens().find(i => i.id === 'LIM-01'), id: 'TST-' + k, o: 'Fictícia ' + k, diaSemana: null, evento: null, ...x, criado: true }));
      const t = (nome, id, dia, F, esp, E) => { Store.data.cil = { feitos: F, execucoes: E || [], itens }; const d = document.createElement('div'); d.innerHTML = cilPilulas(null, cilEstados(dia)(id)); R.push([nome, [...d.children].map(x => x.textContent).join('+'), esp]); };
      const D = 'TST-D', I = 'TST-I', F = 'TST-F', at = 'Atrasada', on = 'Ficou de ontem', ho = 'Para hoje', dia = 'Em dia';
      t('diária nunca feita', D, '2026-12-16', [], ho); t('diária feita ontem', D, '2026-12-16', [fe(D, '2026-12-15')], ho); t('diária faltou o último dia útil', D, '2026-12-17', [fe(D, '2026-12-15')], on); t('diária faltou dois', D, '2026-12-18', [fe(D, '2026-12-15')], at);
      t('diária na segunda, feita na sexta', D, '2026-12-21', [fe(D, '2026-12-18')], ho); t('diária na segunda, faltou na sexta', D, '2026-12-21', [fe(D, '2026-12-17')], on); t('diária na segunda, faltou quinta e sexta', D, '2026-12-21', [fe(D, '2026-12-16')], at); t('obrigatória diária faltou dois', 'TST-Q', '2026-12-18', [fe('TST-Q', '2026-12-15')], 'Obrigatória+' + at);
      t('3 dias, vence hoje', I, '2026-12-18', [fe(I, '2026-12-15')], ho); t('3 dias, passou um', I, '2026-12-18', [fe(I, '2026-12-14')], at); t('3 dias, em dia', I, '2026-12-17', [fe(I, '2026-12-15')], dia); t('3 dias, venceu no sábado', I, '2026-12-21', [fe(I, '2026-12-16')], ho); t('3 dias, venceu no sábado e a segunda passou', I, '2026-12-22', [fe(I, '2026-12-16')], at); t('3 dias nunca feita', I, '2026-12-16', [], ho);
      t('segunda, hoje é o dia', F, '2026-12-21', [fe(F, '2026-12-16')], ho); t('segunda, a anterior também faltou', F, '2026-12-21', [fe(F, '2026-12-04')], at); t('segunda passou sem registro', F, '2026-12-22', [fe(F, '2026-12-18')], at); t('segunda feita', F, '2026-12-23', [fe(F, '2026-12-21')], dia); t('segunda 14 sem produção não conta', F, '2026-12-15', [fe(F, '2026-12-07')], ho); t('segunda nunca feita', F, '2026-12-16', [], dia);
      const L = 'LIM-01', H = '2026-12-16', z = h => new Date(H + 'T' + h).toISOString(), nc = 'Não conforme';
      t('NOK e depois Feito', L, H, [fe(L, H, z('10:00'))], 'Feita', [ex('A', H, 'nok', { inicio: H + 'T08:00', fim: H + 'T09:00' })]); t('Feito e depois NOK', L, H, [fe(L, H, z('07:00'))], nc, [ex('A', H, 'nok', { inicio: H + 'T06:00', fim: H + 'T09:00' })]);
      t('sem fim, vale o início', L, H, [fe(L, H, z('10:00'))], 'Feita', [ex('A', H, 'nok', { inicio: H + 'T08:00', status: 'aberta' })]); t('aberta e gravada depois do Feito', L, H, [fe(L, H, z('10:00'))], nc, [ex('A', H, 'nok', { inicio: H + 'T08:00', status: 'aberta', atualizadoEm: z('11:00') })]);
      t('Feito sem horário', L, H, [fe(L, H)], nc, [ex('A', H, 'nok', { fim: H + 'T09:00' })]); t('NOK sem horário', L, H, [fe(L, H, z('10:00'))], nc, [ex('A', H, 'nok')]); t('NOK e OK em outra execução', L, H, [], 'Feita', [ex('A', H, 'nok', { fim: H + 'T09:00' }), ex('B', H, 'ok', { fim: H + 'T15:00' })]); t('OK e NOK em outra execução', L, H, [], nc, [ex('A', H, 'ok', { fim: H + 'T09:00' }), ex('B', H, 'nok', { fim: H + 'T15:00' })]);
      Store.data.cil = guarda; window.cilDiaUtil = util; return R; });
    assert.deepEqual(casos.filter(c => c[1] !== c[2]), [], 'prazo e ordem do dia (caso, saiu, esperado)'); ok(casos.length + ' casos de prazo em dia útil e de NOK × Feito no mesmo dia');

    // 1c) nenhuma folha ganha página: a mesma folha com e sem as pílulas
    const pag = await f.evaluate(() => { const guarda = Store.data.cil, plano = App.cil.plano, orig = window.cilPilulas, R = [], n = h => { const x = document.createElement('div'); x.innerHTML = h; return x.querySelectorAll('.fm-pg').length; }, par = (nome, fn) => { const c = n(fn()); window.cilPilulas = () => ''; const s = n(fn()); window.cilPilulas = orig; R.push([nome, s, c]); };
      let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, A = cilItens();
      for (let c = 0; c < 2; c++) { const F = [], E = []; for (const i of A) for (let k = 0; k < 60; k++) if (rnd() < .08) { const d = cilSomaDia('2026-12-20', -k); F.push({ id: i.id + '|' + d + '|T1', item: i.id, dia: d, turno: 'T1', feito: rnd() > .1 }); }
        for (let k = 0; k < 8; k++) { const it = {}; for (const i of A) if (rnd() < .5) it[i.id] = { v: ['ok', 'nok', 'na'][Math.floor(rnd() * 3)] }; E.push({ id: 'E' + k, nivel: 1 + k % 3, dia: cilSomaDia('2026-12-18', -k * 3), turno: 'T1', itens: it, cl: {}, status: ['aberta', 'concluida', 'cancelada'][k % 3], inicio: '2026-12-10T06:00', equipe: 3 }); }
        Store.data.cil = { feitos: F, execucoes: E };
        for (const data of ['2026-12-14', '2026-12-16', '2026-12-19', '2026-12-20', '2026-12-31', '2027-01-01']) for (const nv of [false, true]) for (const org of ['pont', 'equip', 'cat', 'grupo']) { const P = { data, turno: 'T1', tempo: 180, pessoas: 3, troca: nv, naoVenc: nv, org, nomes: [] }, pl = cilPlanejar(P); for (const porPessoa of [false, true]) par([c, data, nv, org, porPessoa].join(), () => cilPlanoFolhas(pl, { ...P, porPessoa })); }
        E.forEach(e => par('execução ' + c + e.id, () => cilFolhas(e))); }
      for (const k of [5, 10, 15, 20, 25, 30, 40, 60]) for (const curto of [0, 1]) for (const av of [0, 1]) for (const m of ['det', 'res']) { const T = A.slice(0, k).map((i, j) => ({ id: 't' + j, cil: i.id, txt: curto ? i.id + ' · ' + i.o : (i.id + ' · ' + i.o + ' — ' + i.crit).slice(0, 200) })), d = { id: 'F', titulo: 'T', tipo: 'limpeza', emissao: hoje(), porPag: 2, status: 'aberto', fotos: [], pontos: [], tarefas: T, exec: av ? { aval: Object.fromEntries(T.map(t => [t.id, 'nc'])) } : {} };
        R.push(['formulário ' + [k, curto, av, m], n(fmPaginasHtml({ ...d, tarefas: T.map(({ cil, ...t }) => t) }, m)), n(fmPaginasHtml(d, m))]);
        const x = document.createElement('div'); x.innerHTML = fmPaginasHtml(d, m); document.body.append(x); if ([...x.querySelectorAll('.fm-corpo')].some(c => c.scrollHeight > c.clientHeight + 2)) R.push(['cortado: formulário ' + [k, curto, av, m], 0, 1]); x.remove(); }
      Store.data.cil = guarda; App.cil.plano = plano; return R; });
    assert.deepEqual(pag.filter(p => p[2] > p[1]), [], 'folhas que ganharam página (folha, antes, agora)'); assert.ok(pag.length >= 96 + 16 + 64); ok(pag.length + ' folhas sem página a mais');

    // 2) as mesmas em todas as telas
    const igual = (o, nome) => { const ids = Object.keys(o); assert.ok(ids.length > 3, nome + ': tem atividades'); for (const id of ids) assert.deepEqual(o[id], plano[id], nome + ': ' + id); };
    await f.check('#cilPlDiv'); igual(await ler('[data-cilpessoa] tr[data-cilpl]', 'data-cilpl'), 'por pessoa'); await f.uncheck('#cilPlDiv');
    await f.click('[data-cilsub="agenda"]'); await f.waitForSelector('.cil-ag'); const ag = await ler('.cil-ag tbody tr:has(td.code)', 'cod'); igual(ag, 'Agenda'); assert.deepEqual(ag[C.atr], [NOME.atr]);
    await f.click('[data-cilsub="exec"]'); await f.click('[data-cilniv="3"]'); await f.$eval('#cilNivLista', e => { e.open = true; }); igual(await ler('#cilNivLista li', 'cod'), 'lista do nível');
    await f.click('[data-cilsub="montar"]'); await f.click('[data-mtc="*|1"]'); igual(await ler('#cilMt [data-mtl]', 'data-mtl'), 'montagem, meu checklist'); await f.fill('#cilMtQ', 'limp'); await f.waitForSelector('[data-mtit]'); assert.deepEqual(await f.evaluate(() => [...document.querySelectorAll('[data-mtit]')].filter(x => !x.closest('label').querySelector('.cil-pil')).length), 0); 
    const mapa = await f.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-mtit]')].map(x => [x.dataset.mtit, [...x.closest('label').querySelectorAll('.cil-pil')].map(p => p.textContent)]))); igual(mapa, 'montagem, equipamentos'); await f.fill('#cilMtQ', '');
    // execução: a avaliação dela responde pelos próprios itens
    await f.click('[data-cilsub="exec"]'); await f.click('[data-cilab="CIL-T-1"]'); await f.waitForSelector('#cilItens'); let ex = await ler('[data-cili]', 'data-cili'); igual(ex, 'execução');
    await f.click(`[data-cilav="${C.essLivre}"][data-v="ok"]`); ex = await ler('[data-cili]', 'data-cili'); assert.deepEqual(ex[C.essLivre], [NOME.obr, NOME.ok]); await f.click(`[data-cilav="${C.essLivre}"][data-v="nok"]`); assert.deepEqual((await ler('[data-cili]', 'data-cili'))[C.essLivre], [NOME.obr, NOME.nok]);
    ok('mesmas pílulas: por pessoa, Agenda, nível, montagem e execução (que acompanha OK e NOK na hora)');

    // folhas A4
    const folha = (fn, arg) => f.evaluate(([fn, arg]) => { document.querySelector('#pilT')?.remove(); const b = document.createElement('div'); b.id = 'pilT'; b.innerHTML = new Function('a', 'return ' + fn)(arg); document.body.append(b);
      const r = { L: Object.fromEntries([...b.querySelectorAll('.cil-fl li')].map(l => [l.querySelector('.cil-cod').textContent, [...l.querySelectorAll('.cil-pil')].map(p => p.textContent)])), corte: [...b.querySelectorAll('.fm-corpo')].filter(c => c.scrollHeight > c.clientHeight + 2 || c.scrollWidth > c.clientWidth + 2).length, txt: b.textContent }; return r; }, [fn, arg]);
    let F = await folha('cilPlanoFolhas(cilPlanejar(App.cil.plano),App.cil.plano)'); igual(F.L, 'folha do plano'); assert.equal(F.corte, 0); assert.match(F.txt, /Obrigatórias do turno/); assert.doesNotMatch(F.txt, /essencia/i);
    const papel = await f.evaluate(medir, '#pilT .cil-pil'); assert.ok(papel.every(x => x.c >= 4.5 && !x.corte), 'contraste no papel'); const po = papel.find(x => x.t === NOME.obr), pa = papel.find(x => x.t === NOME.atr); assert.equal(po.fundo, 'rgb(255, 255, 255)', 'obrigatória no papel: só contorno'); assert.equal(pa.fundo, 'rgb(0, 0, 0)', 'atrasada no papel: cheia');
    F = await folha('cilPlanoFolhas(cilPlanejar(App.cil.plano),{...App.cil.plano,porPessoa:true})'); igual(F.L, 'folha por pessoa'); assert.equal(F.corte, 0);
    F = await folha('cilFolhas(cilExecs().find(e=>e.id==="CIL-T-1"))'); igual(F.L, 'folha da execução'); assert.equal(F.corte, 0);
    F = await folha('cilFolhas({nivel:3,itens:{},cl:{}})'); assert.equal(F.corte, 0); const ess = await f.evaluate(() => cilItens().filter(i => i.essencial).map(i => i.id)); for (const [id, L] of Object.entries(F.L)) assert.deepEqual(L, ess.includes(id) ? [NOME.obr] : [], 'em branco: ' + id);
    // execução fechada: a avaliação e a obrigação, sem prazo
    F = await folha('cilFolhas({...cilExecs().find(e=>e.id==="CIL-T-1"),status:"concluida"})'); assert.deepEqual([F.L[C.nok], F.L[C.essLivre]], [[NOME.obr, NOME.nok], [NOME.obr]]); await f.evaluate(() => document.querySelector('#pilT').remove());
    ok('folhas do plano, por pessoa, da execução, em branco e fechada; nada cortado; preto e branco distingue');

    // formulário com as atividades da limpeza
    await f.evaluate(() => { App.cil.e = null; ir('form'); }); await f.waitForSelector('#fmNovo'); await f.click('#fmNovo'); await f.fill('#fmTitulo', 'Limpeza do dia (teste)'); await f.fill('#fmEmissao', DIA); await f.click('#fmCilHoje');
    const doForm = () => f.evaluate(() => Object.fromEntries(App.fm.d.tarefas.map(t => [t.cil, [...document.querySelector(`[data-tar="${t.id}"]`).closest('li').querySelectorAll('.cil-pil')].map(p => p.textContent)]))); igual(await doForm(), 'formulário, tarefas');
    await f.evaluate(() => { const d = App.fm.d; d.ponto = pontos()[0].id; d.pontos = [d.ponto]; d.novo = false; render(); }); await f.waitForSelector('#fmExec'); const t0 = await f.evaluate(id => App.fm.d.tarefas.find(t => t.cil === id).id, C.atr); const li = () => f.evaluate(id => [...document.querySelector(`[data-av="${id}"]`).closest('li').querySelectorAll('.cil-pil')].map(p => p.textContent), t0);
    assert.deepEqual(await li(), [NOME.atr]); await f.click(`[data-av="${t0}"][data-v="ok"]`); assert.deepEqual(await li(), [NOME.ok]);
    // aberto em outro dia: sem prazo; a avaliação do próprio formulário e a obrigatória continuam
    const outro = await f.evaluate(ess => { const d = App.fm.d, g = d.emissao; d.emissao = '2026-12-19'; render(); const r = d.tarefas.map(t => [ess.includes(t.cil), !!fmAval(d, t.id), [...document.querySelector(`[data-av="${t.id}"]`).closest('li').querySelectorAll('.cil-pil')].map(p => p.textContent)]); d.emissao = g; render(); return r; }, await f.evaluate(() => cilItens().filter(i => i.essencial).map(i => i.id)));
    for (const [e, v, L] of outro) assert.deepEqual(L, [...(e ? [NOME.obr] : []), ...(v ? [NOME.ok] : [])], 'formulário de outro dia');
    for (const fn of ['fmPaginasHtml(App.fm.d,"det")', 'fmPaginasHtml(App.fm.d,"res")']) { const R = await f.evaluate(fn => { const b = document.createElement('div'); b.innerHTML = new Function('return ' + fn)(); document.body.append(b); const r = [b.querySelectorAll('.cil-pil').length, App.fm.d.tarefas.length, [...b.querySelectorAll('.fm-corpo')].filter(c => c.scrollHeight > c.clientHeight + 2).length]; b.remove(); return r; }, fn); assert.ok(R[0] >= R[1], fn); assert.equal(R[2], 0, fn + ': nada cortado'); }
    ok('formulário A4 com as atividades da limpeza: tarefas, execução e as duas versões da folha');

    // 3) editor e catálogo
    await f.evaluate(() => { App.fm.sujo = false; ir('cil'); App.cil.sub = 'exec'; App.cil.catAberto = true; App.cil.form = { id: cilItens().find(i => i.essencial).id }; render(); });
    assert.match(await f.$eval('#cilNfEss', e => e.closest('label').textContent), /Obrigatória/); assert.equal(await f.isChecked('#cilNfEss'), true); assert.deepEqual((await ler('tr[data-cilit]', 'data-cilit'))[ess[0]], [NOME.obr]); assert.doesNotMatch(await f.$eval('#main', e => e.innerText), /essencia/i); await f.evaluate(() => { App.cil.form = null; render(); }); ok('editor e catálogo dizem Obrigatória');

    // 5 e 6) temas e larguras
    for (const tema of ['light', 'dark']) {
      await page.evaluate(t => { localStorage.setItem('vac.platform.demo.theme', t); }, tema); await f.evaluate(t => { document.documentElement.dataset.theme = t; }, tema); const vistos = new Set();
      for (const w of [390, 768, 1440]) { await page.setViewportSize({ width: w, height: 1000 });
        for (const tela of ['plano', 'exec', 'agenda', 'montar', 'execucao', 'montada']) {
          await f.evaluate(([t, id]) => { const S = App.cil; S.e = null; S.sujo = false; if (t === 'execucao') S.e = clone(cilExecs().find(e => e.id === 'CIL-T-1')); else if (t === 'montada') { cilMtExecutar([id, ...cilItens().filter(i => i.essencial).slice(0, 5).map(i => i.id)], 'Montado fictício'); return; } else S.sub = t; if (t === 'montar') cilMt().lado = 'lista'; render(); }, [tela, C.atr]); await page.waitForTimeout(80);
          const m = await f.evaluate(medir, '#main .cil-pil'); assert.ok(m.length, tela + ': tem pílulas'); m.forEach(x => vistos.add(x.t)); assert.deepEqual(m.filter(x => x.c < 4.5 || x.corte || x.px < 12), [], `${tema} ${w} ${tela}: contraste, corte e 12 px`);
          if (tema === 'dark') assert.ok(m.filter(x => x.t === NOME.atr).every(x => x.borda === 'rgb(232, 237, 241)'), 'atrasada com borda clara no escuro');
          const g = await f.evaluate(() => ({ pag: document.documentElement.scrollWidth - document.documentElement.clientWidth, fora: [...document.querySelectorAll('#cilItens .cil-pil,#cilItens button,#cilMt .cil-pil,#cilMt button,#cilNivLista .cil-pil')].filter(e => e.getClientRects().length).map(e => { const q = e.getBoundingClientRect(), c = (e.closest('.cil-it,li,label,.cil-ml,.card') || document.body).getBoundingClientRect(); return q.right > c.right + 1 || q.left < c.left - 1 || q.right > innerWidth ? e.textContent : ''; }).filter(Boolean),
            sobre: [...document.querySelectorAll('#cilItens .cil-it,#cilMt [data-mtl]')].filter(l => { const B = [...l.querySelectorAll('button')].map(b => b.getBoundingClientRect()); return [...l.querySelectorAll('.cil-pil')].some(p => { const q = p.getBoundingClientRect(); return B.some(b => q.left < b.right && q.right > b.left && q.top < b.bottom && q.bottom > b.top); }); }).length }));
          assert.ok(g.pag <= 0, `${w} ${tela}: página não estoura`); assert.deepEqual(g.fora, [], `${w} ${tela}: nada fora do cartão`); assert.equal(g.sobre, 0, `${w} ${tela}: pílula não cobre botão`);
          if (w === 390 && tela === 'plano') assert.equal(await f.evaluate(() => [...document.querySelectorAll('.cil-plt .cil-pil')].filter(e => { const q = e.getBoundingClientRect(), c = e.closest('.tw').getBoundingClientRect(); return q.width && q.right > c.right; }).length), 0, 'lista do dia no celular: nenhuma pílula cortada na borda da tabela');
          if (w === 390 && tela === 'montada') assert.equal(await f.evaluate(() => [...document.querySelectorAll('#cilItens [data-cilav]')].map(b => b.getBoundingClientRect()).filter(r => r.height < 56 || r.width < 56).length), 0, 'botões do cartão com 56 px');
        } }
      assert.ok(vistos.size >= 7, tema + ': mediu ' + [...vistos]); await f.evaluate(() => { App.cil.e = null; App.cil.sujo = false; });
    }
    ok('contraste ≥ 4,5:1 nos dois temas; 390, 768 e 1440 px sem estouro, corte nem botão empurrado'); assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { srv.close(); }
}
async function celular(browser) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pilulas-')), arq = path.join(tmp, 'Linha.html'); execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' }); const srv = await servir(fs.readFileSync(arq)); fs.rmSync(tmp, { recursive: true, force: true });
  try {
    const it = (id, o, x) => ({ id, cat: 'SEG', o, como: 'Como', crit: 'Critério', resp: 'Operador', min: 5, nivel: 1, gmp: false, ativo: true, vezes: 1, periodo: 'dia', equip: 'GERAL', pessoas: 1, ...x });
    const PAC = { a: 'linha-modelos', v: 1, id: 'pk1', rev: 3, geradoEm: DIA + 'T10:00:00.000Z', semente: '1.4', aprovadas: [], cil: { categorias: [{ id: 'SEG', nome: 'Segurança', ordem: 1, ativo: true }], itens: [it('SEG-01', 'Paramentação e EPI', { essencial: true }), it('SEG-02', 'Atividade comum'), it('SEG-03', 'Nome comprido de atividade fictícia para quebrar a linha no celular', { essencial: true })], centerline: [] }, form: { modelos: [] } };
    for (const tema of ['claro', 'escuro']) { const ctx = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.addInitScript(([m, t]) => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.modelos', JSON.stringify(m)); localStorage.setItem('linha.tema', JSON.stringify(t)); }, [PAC, tema]);
      const p = await ctx.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); await p.goto('http://127.0.0.1:' + srv.address().port + '/Linha.html'); await p.click('[data-m="chk"]'); await p.waitForSelector('[data-ckit]');
      const q = await p.$$eval('[data-ckit]', L => L.map(b => [b.dataset.ckit, [...b.querySelectorAll('.pil')].map(x => x.textContent), b.scrollWidth <= b.clientWidth])); assert.deepEqual(q, [['SEG-01', ['Obrigatória'], true], ['SEG-02', [], true], ['SEG-03', ['Obrigatória'], true]], 'celular ' + tema);
      assert.deepEqual((await p.evaluate(medir, '.pil')).filter(x => x.c < 4.5 || x.corte), []); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await p.click('[data-ckit="SEG-01"]'); assert.match(await p.locator('#ckFicha').innerText(), /OBRIGATÓRIA[\s\S]*Obrigatória\s*Sim/); assert.deepEqual(erros, []); await ctx.close(); }
    ok('celular, Checklist e formulários: OBRIGATÓRIA na lista e na ficha, claro e escuro');
  } finally { srv.close(); }
}
(async () => { const browser = await chromium.launch(require('./chromium.cjs')()); try { await plataforma(browser); if (!process.env.DIGITAL) await celular(browser); if (!process.env.DIGITAL) console.log('OK limpeza-pilulas'); } finally { await browser.close(); } })().catch(e => { console.error(e); process.exit(1); });
