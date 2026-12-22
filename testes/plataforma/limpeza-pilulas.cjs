// LIMP-PIL · pílulas ao lado do nome da atividade na Limpeza e organização (pedido do responsável, 22/12/2026).
// Demonstração, dados fictícios; sem internet. TESTE_PLATAFORMA aponta outra versão (é assim que se prova a reprovação na main).
//  1. OBRIGATÓRIA fixa (essencial) e "obrigatória hoje" (cota forçada); no máximo duas pílulas; um status por vez, na prioridade pedida; feita continua obrigatória;
//  2. as mesmas pílulas na lista do dia (junto e por pessoa), nível, montagem, Agenda, execução, formulário e folhas A4;
//  3. editor e catálogo dizem "Obrigatória"; a folha em branco só traz a obrigatória fixa (não tem data);
//  4. plano, ordem, cota, divisão, CSV, JSON e exports iguais aos de antes (impressão digital calculada na 3.2.148);
//  5. contraste ≥ 4,5:1 nos dois temas e no papel; atrasada com borda no escuro; obrigatória × atrasada sem depender de cor na folha;
//  6. 390, 768 e 1440 px: sem estouro, nada cortado, botões no lugar; 7. celular › Checklist e formulários.
const { chromium, devices } = require('playwright'), { execFileSync } = require('child_process'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), crypto = require('crypto');
const ALVO = process.env.TESTE_PLATAFORMA || path.resolve(__dirname, '../../Plataforma.html'), html = fs.readFileSync(ALVO), DIA = '2026-12-20';
// Muda só quando o plano, a semente ou um export mudar de propósito: confira a mudança e recalcule.
const DIGITAL = 'f6bacb4a99edcdd3';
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
    const dig = crypto.createHash('sha256').update(await f.evaluate(DIA => { const P = { data: DIA, turno: 'T1', tempo: 180, pessoas: 3, troca: false }, R = cilPlanejar(P), L = cilPlanejar({ ...P, naoVenc: true, troca: true });
      const limpa = o => JSON.parse(JSON.stringify(o, (k, v) => /^(exportadoEm|origem|em|geradoEm|atualizadoEm)$/.test(k) ? undefined : v));
      return JSON.stringify([R, L].map(R => limpa(R)).concat([limpa(cilDividir(R, 3, 'equip')), [...cilCota(DIA, cilItens(), cilHistAtiv(), cilDiaUtil)], cilVencemHoje(DIA, Store.data).map(i => i.id), limpa(cilPlanoObj(R, { ...P, porPessoa: true, nomes: [] })), cilCatalogoCsv(), limpa(cilAgenda(DIA, 'semana')), limpa(cilExports(Store.data, DIA)), cilPendencias(cilExports(Store.data, DIA))])); }, DIA)).digest('hex').slice(0, 16);
    if (process.env.DIGITAL) return console.log(dig); assert.equal(dig, DIGITAL, 'plano, ordem, cota, divisão, JSON, CSV do catálogo, Agenda e exports iguais aos da 3.2.148'); ok('plano, ordem, cota e exports iguais aos de antes');

    // 1) lista do dia
    const ler = (sel, attr) => f.evaluate(([sel, attr]) => Object.fromEntries([...document.querySelectorAll(sel)].map(e => [attr === 'cod' ? e.querySelector('.cil-cod,.code').textContent.trim() : e.getAttribute(attr), [...e.querySelectorAll('.cil-pil')].map(p => p.textContent)])), [sel, attr]);
    const esp = { [C.atr]: ['obr', 'atr'], [C.nok]: ['obr', 'nok'], [C.na]: ['obr', 'na'], [C.fei]: ['obr', 'ok'], [C.essFei]: ['obr', 'ok'], [C.forc]: ['obr', 'hoje'], [C.ont]: null, [C.hoje]: ['hoje'], [C.dia]: ['dia'], [C.essLivre]: ['obr', 'hoje'] };
    const plano = await ler('tr[data-cilpl]', 'data-cilpl'); for (const [id, k] of Object.entries(esp)) if (k) assert.deepEqual(plano[id], k.map(x => NOME[x]), id + ' na lista do dia');
    assert.ok(plano[C.ont].includes(NOME.ont), 'ficou de ontem'); assert.ok(Object.values(plano).every(L => L.length >= 1 && L.length <= 2 && L.filter(t => t !== NOME.obr).length === 1), 'no máximo duas: obrigatória + um status');
    const prox = await f.evaluate(id => { const b = document.querySelector(`tr[data-cilpl="${id}"] td b`), p = b.nextElementSibling; return [p.className, getComputedStyle(p).textTransform]; }, C.atr); assert.deepEqual(prox, ['cil-pil obr', 'uppercase'], 'ao lado do nome, em maiúsculas');
    const prior = await f.evaluate(() => [{ v: 'nok', atrasada: 1, ontem: 1, hoje: 1 }, { v: 'ok', atrasada: 1 }, { v: 'na', atrasada: 1 }, { atrasada: 1, ontem: 1, hoje: 1 }, { ontem: 1, hoje: 1 }, { hoje: 1 }, { emDia: 1 }, {}, { fech: 1, atrasada: 1 }].map(s => { const d = document.createElement('div'); d.innerHTML = cilPilulas({}, s); return d.textContent.trim(); }));
    assert.deepEqual(prior, [NOME.nok, NOME.ok, NOME.na, NOME.atr, NOME.ont, NOME.hoje, NOME.dia, '', ''], 'prioridade'); ok('lista do dia: obrigatória fixa e de hoje, sete status, prioridade, no máximo duas');
    // marcar Feito troca só o status
    await f.click(`[data-cilfeito="${C.forc}"]`); assert.deepEqual((await ler('tr[data-cilpl]', 'data-cilpl'))[C.forc], [NOME.obr, NOME.ok], 'feita continua obrigatória'); await f.click(`[data-cilfeito="${C.forc}"]`); assert.deepEqual((await ler('tr[data-cilpl]', 'data-cilpl'))[C.forc], [NOME.obr, NOME.hoje]); ok('marcar Feito mantém OBRIGATÓRIA');

    // 2) as mesmas em todas as telas
    const igual = (o, nome) => { const ids = Object.keys(o); assert.ok(ids.length > 3, nome + ': tem atividades'); for (const id of ids) assert.deepEqual(o[id], plano[id], nome + ': ' + id); };
    await f.check('#cilPlDiv'); igual(await ler('[data-cilpessoa] tr[data-cilpl]', 'data-cilpl'), 'por pessoa'); await f.uncheck('#cilPlDiv');
    await f.click('[data-cilsub="agenda"]'); await f.waitForSelector('.cil-ag'); const ag = await ler('.cil-ag tbody tr:has(td.code)', 'cod'); igual(ag, 'Agenda'); assert.deepEqual(ag[C.atr], [NOME.obr, NOME.atr]);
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
    assert.deepEqual(await li(), [NOME.obr, NOME.atr]); await f.click(`[data-av="${t0}"][data-v="ok"]`); assert.deepEqual(await li(), [NOME.obr, NOME.ok]);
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
