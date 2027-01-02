// ACAO-EFICAZ (4.0.37) · 30 dias depois de concluída, a ação mostra o antes e o depois e pede: funcionou ou não. Duas estações na mesma pasta fictícia.
//  Paradas publica o antes e depois sozinho (a conta da aba Recorrência), sem regravar à toa; sem ler as ações, mantém o publicado.
//  Iniciativas pergunta só o que venceu, guarda a resposta com quem e quando, não troca a da outra estação e diz "sem dado" quando o Paradas falta, falha ou é antigo.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + String(e.message).replace(/\s+/g, ' ').slice(0, 700)); } };
const soma = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const acao = (id, concluida, origem, x = {}) => ({ id, titulo: 'Ação ' + id, descricao: '', status: 'concluída', prioridade: 'media', responsavel: 'Pessoa Fictícia A', responsavelId: '9099', apoios: [], prazo: concluida, prazoOriginal: concluida, criadaEm: '2026-09-01T12:00:00.000Z', concluidaEm: concluida + 'T12:00:00.000Z', origem, vinculos: [], checklist: [], comentarios: [], evidencias: [], ...x });
const parada = (id, dia, ocorrencias) => ({ id, origem: 'forms', dia, turno: 'T1', inicio: '08:00', minutos: 20, ocorrencias, equipamento: 'EQ03', codigo: 'FME', descricao: 'Parada fictícia', trocouPeca: false, por: 'Operador fictício' });
const bases = B => {
  B.inic.acoes.push(acao('AC-E1', '2026-10-10', { tipo: 'paradas', ref: 'recor|EQ03|FME' }), acao('AC-E2', '2026-10-09', { tipo: 'oee' }), acao('AC-E3', '2026-10-16', { tipo: 'paradas', ref: 'recor|EQ03|FME' }), acao('AC-E4', '2026-10-08', { tipo: 'paradas', ref: 'recor|EQ03|FME' }, { eficacia: 'eficaz' }),
    acao('AC-E5', '2026-10-07', { tipo: 'pessoal' }), acao('AC-E6', '2026-10-06', { tipo: 'paradas', ref: 'evento|F-1' }, { eficacia: 'acompanhamento' }), acao('AC-E7', '2026-10-05', { tipo: 'paradas', ref: 'evento|NAO-EXISTE' }));
  B.inic.exports.acoes.push(...B.inic.acoes.filter(a => /^AC-E/.test(a.id) && a.origem.tipo !== 'pessoal'));   /* o resumo que Iniciativas publica */
  B.paradas.eventos.push(parada('F-1', '2026-09-20', 30), parada('F-2', '2026-10-20', 6)); B.paradas.importacoes = [{ id: 'imp1', em: '2026-11-15T10:00:00.000Z', arquivo: 'forms.xlsx', de: '2026-09-01', ate: '2026-11-15', novas: 2, erros: 0 }];
};
const grava = (x, arq, fn) => x.p.evaluate(async ([arq, fn]) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'), dir = await root.getDirectoryHandle('00. Bases'); if (fn === null) return dir.removeEntry(arq);
  const h = await dir.getFileHandle(arq, { create: true }), t = await (await h.getFile()).text(), r = new Function('b', 't', fn)(t && t[0] === '{' ? JSON.parse(t) : null, t), w = await h.createWritable(); await w.write(typeof r === 'string' ? r : JSON.stringify(r)); await w.close(); }, [arq, fn]);
const le = (x, arq) => x.p.evaluate(a => __ler(a), arq), abre = async (x, rota, titulo) => { await x.p.evaluate(r => { location.hash = '#/' + r; }, rota); const f = await require('./quadro-pronto.cjs')(x.p, titulo); await f.waitForFunction(() => window.vacPagina?.pronto() && vacPagina.conectado() && !Store.saving && !Store.queue.length, null, { timeout: 60000 }); return f; };
const quadro = f => f.evaluate(() => Object.fromEntries([...document.querySelectorAll('.ef30-i')].map(e => [e.querySelector('[data-ir-acao]').dataset.irAcao, e.innerText.replace(/\s+/g, ' ')])));
const avisos = f => f.evaluate(() => { window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; });
duas('oee', 'Módulo Produção', async (A, B) => {
  for (const x of [A, B]) x.p.setDefaultTimeout(15000);
  // turnos fechados publicados pela Produção em todo o período das duas janelas
  const D = Array.from({ length: 90 }, (_, i) => soma('2026-08-17', i)), T = D.flatMap(dia => ['T1', 'T2', 'T3'].map(turno => ({ dia, turno, minutosProgramados: 480, semProducao: null, fechado: true })));
  await grava(A, 'oee-vacutainer-base.json', `b.exports.tempoProgramadoTurnos=${JSON.stringify(T)};b.exports.calendario=[];return b`);
  const igual = b => b.exports.acoesEficacia, pA = await abre(A, 'paradas', 'Módulo Paradas');
  await caso('o Paradas publica o antes e depois sem ninguém gravar nada, com a conta da Recorrência', async () => {
    await pA.waitForFunction(() => (Store.data.exports?.acoesEficacia?.itens || []).length > 0 && !Store.saving, null, { timeout: 15000 });
    const P = igual(await le(A, 'paradas-base.json')), i = id => P.itens.find(x => x.acao === id);
    assert.deepEqual(P.itens.map(x => x.acao).sort(), ['AC-E1', 'AC-E3', 'AC-E4', 'AC-E6'], 'só as concluídas que nasceram de parada conhecida');
    assert.deepEqual([i('AC-E1').antes.n, i('AC-E1').depois.n], [30, 6]); assert.equal(i('AC-E1').antes.taxa, 30 * 6000 / (30 * 3 * 480 - 20)); assert.equal(i('AC-E1').depois.taxa, 6 * 6000 / (30 * 3 * 480 - 20)); assert.match(i('AC-E1').antes.texto, /90\/90 turnos fechados/);
    assert.equal(i('AC-E3').pendente, '2026-11-15', 'a janela ainda aberta não tem número'); assert.equal(i('AC-E3').antes, undefined);
    const igualTela = await pA.evaluate(() => { const all = eventosTodos(), a = Ext.inic.acoes.find(a => a.id === 'AC-E1'), C = comparacaoEficacia({ k: 'EQ03|FME', eq: 'EQ03' }, [a], all, all.reduce((m, e) => e.dia > m ? e.dia : m, '')); return [C.antes.taxa, C.depois.taxa]; });
    assert.deepEqual(igualTela, [i('AC-E1').antes.taxa, i('AC-E1').depois.taxa]);
  });
  await caso('nada mudou: não grava de novo; ações ou Produção sem ler: o publicado fica', async () => {
    const r0 = (await le(A, 'paradas-base.json')).rev; await pA.evaluate(() => vacAoVoltar()); await pA.evaluate(() => vacAoVoltar()); assert.equal((await le(A, 'paradas-base.json')).rev, r0);
    const r = await pA.evaluate(() => { const ids = () => calcExports(Store.data).acoesEficacia.itens.map(i => i.acao).length, o = { ...Ext }, L = []; Ext.inic = null; L.push(ids()); Ext.inic = o.inic; Ext.inicErr = 'x'; L.push(ids()); Ext.inicErr = ''; Ext.oeeErr = 'x'; L.push(ids()); Ext.oeeErr = ''; const v = vacPode; vacPode = m => m !== 'inic'; L.push(ids()); vacPode = v; L.push(ids()); return L; });
    assert.deepEqual(r, [4, 4, 4, 4, 4]);
  });
  let a = await abre(A, 'inic', 'Módulo Iniciativas / Ações'), b = await abre(B, 'inic', 'Módulo Iniciativas / Ações');
  for (const f of [a, b]) { await avisos(f); await f.waitForFunction(() => /4,2/.test(document.querySelector('.ef30')?.innerText || ''), null, { timeout: 15000 }).catch(() => { }); }
  await caso('pergunta só o que passou de 30 dias e está sem resposta, com antes e depois ou "sem dado"', async () => {
    await a.evaluate(() => { App.ef30Todas = true; render(); }); const q = await quadro(a); assert.deepEqual(Object.keys(q), ['AC-E1', 'AC-E2', 'AC-E6', 'AC-E7'], 'sem a de 30 dias exatos, a respondida e a pessoal');
    assert.match(q['AC-E1'], /Antes 4,2 → depois 0,8 ocorrências por 100 h/); assert.match(q['AC-E2'], /sem dado\. Motivo: a ação não nasceu de uma parada/); assert.match(q['AC-E7'], /sem dado\. Motivo: o Paradas ainda não fez a conta/); assert.doesNotMatch(q['AC-E2'] + q['AC-E7'], /\b0,0\b/);
  });
  await caso('Funcionou: guarda a resposta no campo que já existia, com quem, quando e os números vistos', async () => {
    await a.click('[data-efac="AC-E1"][data-ef30="eficaz"]'); await a.waitForFunction(() => !Store.queue.length && !Store.saving && !document.querySelector('[data-efac="AC-E1"]'));
    const d = await le(A, 'iniciativas-base.json'), x = d.acoes.find(x => x.id === 'AC-E1'), ev = d.eventos.filter(e => e.acao === 'AC-E1'); assert.equal(x.eficacia, 'eficaz'); assert.equal(ev.length, 1);
    assert.deepEqual([ev[0].tipo, ev[0].para, ev[0].porId], ['eficácia', 'eficaz', '9099']); assert.ok(ev[0].em); assert.match(ev[0].motivo, /Antes 4,2 → depois 0,8/); assert.equal(d.exports.acoes.find(x => x.id === 'AC-E1').eficacia, 'eficaz');
  });
  await caso('a outra estação, com a tela antiga, responde depois: nada é trocado e a tela diz quem respondeu', async () => {
    assert.equal(await b.locator('[data-efac="AC-E1"]').count(), 2); await b.click('[data-efac="AC-E1"][data-ef30="sem"]'); await b.waitForFunction(() => __av.some(t => /Já respondida: funcionou \(Pessoa Fictícia A/.test(t)));
    await B.p.waitForTimeout(1200); const d = await le(A, 'iniciativas-base.json'); assert.equal(d.acoes.find(x => x.id === 'AC-E1').eficacia, 'eficaz'); assert.equal(d.eventos.filter(e => e.acao === 'AC-E1').length, 1); assert.equal(await b.locator('[data-efac="AC-E1"]').count(), 0);
  });
  await caso('a base não pôde ser lida: a resposta não é guardada e a pergunta continua', async () => {
    await b.evaluate(() => { __av.length = 0; window.__ler0 = Store.ler; Store.ler = async () => { throw new DOMException('fictício', 'NotReadableError'); }; }); await b.click('[data-efac="AC-E2"][data-ef30="sem"]'); await b.waitForFunction(() => __av.some(t => /resposta não foi guardada/.test(t)));
    assert.equal(await b.evaluate(() => Store.queue.length), 0); await b.evaluate(async () => { Store.ler = __ler0; await Store.reload(); render(); }); assert.equal(await b.locator('[data-efac="AC-E2"]').count(), 2);
  });
  await caso('sem permissão de lançar: vê a pergunta, sem os botões', async () => {
    const n = await b.evaluate(() => { const v = vacPodeAqui; vacPodeAqui = f => f !== 'lancar' && v(f); render(); const r = [document.querySelectorAll('.ef30-i').length, document.querySelectorAll('[data-ef30]').length]; vacPodeAqui = v; render(); return r; }); assert.ok(n[0] > 0); assert.equal(n[1], 0);
  });
  await caso('reaberta e concluída de novo: a resposta anterior sai, e fica no histórico', async () => {
    const r = await b.evaluate(() => { const D = clone(Store.data), c = Store.commit, t = []; Store.commit = op => { t.push(op); applyOp(Store.data, op); }; const a = Store.data.acoes.find(x => x.id === 'AC-E4'); mudaStatus(a, 'em andamento'); const meio = a.eficacia; mudaStatus(a, 'concluída'); const r = [meio, a.eficacia]; Store.commit = c; Store.data = D; return r; }); assert.deepEqual(r, ['eficaz', null]);
  });
  const PB = 'paradas-base.json', motivo = async () => { await a.evaluate(async () => { App.ef30Todas = true; App.sel = null; await Efic30.ler(); render(); }); return (await quadro(a))['AC-E6']; };
  // AC-E6 respondeu "em acompanhamento": continua pedindo. O Paradas muda por baixo
  await caso('leitura do Paradas que falha: fica a anterior, com o aviso; volta quando lê', async () => {
    assert.match(await motivo(), /Antes \d+,\d → depois \d+,\d/); await A.p.evaluate(async () => { window.__bom = await __ler('paradas-base.json'); }); await grava(A, PB, "return '{\"meio'"); assert.match(await motivo(), /Antes \d+,\d → depois/); assert.match(await a.locator('#vacLeituraAnterior').innerText(), /Paradas \(paradas-base\.json\): não consegui ler agora/);
    await A.p.evaluate(async () => { const w = await (await fixtureDir.getFileHandle('paradas-base.json')).createWritable(); await w.write(JSON.stringify(__bom)); await w.close(); }); assert.match(await motivo(), /Antes/); assert.equal(await a.locator('#vacLeituraAnterior').count(), 0);
  });
  await caso('antes e depois com paradas de fontes diferentes: avisa', async () => {
    assert.doesNotMatch(await motivo(), /Atenção/); await grava(A, PB, "for(const i of b.exports.acoesEficacia.itens)if(i.depois){i.antes.fontes=['Forms'];i.depois.fontes=['Produção']}return b"); assert.match(await motivo(), /Atenção: antes, paradas de Forms; depois, de Produção/);
  });
  for (const [n, fn, re] of [['export sem o bloco novo', 'delete b.exports.acoesEficacia;return b', /o Paradas ainda não publicou o antes e o depois/], ['export em versão anterior', 'b.exports.exportsVersion=0;return b', /Dados de Paradas em versão anterior/], ['base do Paradas ausente', null, /não há base do Paradas nesta pasta/]])
    await caso(n + ': "sem dado" com o motivo, e ainda dá para responder', async () => { await grava(A, PB, fn); const t = await motivo(); assert.match(t, /sem dado/); assert.match(t, re); assert.doesNotMatch(t, /→/); assert.equal(await a.locator('[data-efac="AC-E6"]').count(), 2); });
  await caso('primeira leitura já com falha: "sem dado", sem inventar número', async () => { await grava(A, PB, "return '{\"meio'"); await a.evaluate(() => { Efic30.ex = null; Efic30.f = null; }); assert.match(await motivo(), /sem dado\. Motivo: não consegui ler o Paradas agora/); });
  assert.deepEqual([...A.erros, ...B.erros], []); if (falhas.length) throw new Error(falhas.length + ' falha(s)'); console.log('ok acao-eficaz');
}, ['A', 'B'], { bases }).catch(e => { console.error(e); process.exit(1); });
