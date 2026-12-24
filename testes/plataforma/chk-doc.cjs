// Ajuda dos testes chk-converter e chk-importar: documentos linha-checklist fictícios, gerados pelas próprias regras (celular/turno-regras).
const assert = require('assert/strict');
const R = new Function(require('../../scripts/html.cjs').load().text('celular/turno-regras') + '\nreturn contratoTurno()')();
const puro = x => JSON.parse(JSON.stringify(x)), BASE = ['SEG-01', 'SEG-02', 'SEG-03', 'GMP-01', 'GMP-02', 'GMP-03', 'GMP-04', 'GMP-05', 'REG-01'];
/* cat = {itens, cl} do catálogo da plataforma; gente = {A, B, C, L}: IDs; o relógio anda 1 min por evento a partir de t0 */
module.exports = function fabrica(cat, gente, t0 = '2026-12-02T03:10:00.000Z') {
  const G = Object.values(gente).map(id => ({ id, enviar: id === gente.L })), t = { n: 0, ev: 0 };
  const em = k => new Date(Date.parse(t0) + k * 60000).toISOString();
  const passo = (doc, acao, porId, x = {}, op = {}) => { const k = ++t.n, r = R.aplicar(doc, { id: 'ev-' + ++t.ev, acao, porId, em: em(k), aparelho: 'ap-' + porId, seq: t.ev, ...x }, { agora: em(k), gente: G, ...op }); assert.equal(r.resultado.ok, true, acao + ' ' + JSON.stringify([x, r.resultado])); return r.doc; };
  const novo = (id, { celulas = [{ eq: 'METRO', nivel: 1 }], avulsas = [], itens = cat.itens, cl = cat.cl, ...x } = {}) => {
    t.n = 0; const m = R.montar({ itens, centerline: cl, celulas, avulsas });
    const v = R.validarEnvio(puro({ a: 'linha-checklist', v: 1, id, nome: 'Metro do turno', dia: '2026-12-01', turno: '3', prazo: '2026-12-02T08:00:00Z', modo: 'livre', criadoPorId: gente.L, criadoEm: t0, pessoas: [gente.A, gente.B], lista: m.lista, cl: m.cl, avulsas, baseFora: m.baseFora, ...x }), { agora: t0, gente: G });
    assert.equal(v.ok, true, JSON.stringify(v)); return v.doc;
  };
  const responder = (doc, porId, item, v = 'ok', x = {}, op) => passo(doc, 'responder', porId, { item, v, ...(v === 'nok' ? { obs: 'Vazando óleo', semFoto: 'câmera quebrada' } : {}), ...x }, op);
  const chaves = doc => [...doc.lista.map(i => i.id), ...doc.cl.map(c => 'cl|' + c.id), ...doc.avulsas.map(a => a.id)].filter(i => i !== 'GMP-05');
  const valorDe = (doc, i) => { if (i.startsWith('cl|')) { const c = doc.cl.find(c => 'cl|' + c.id === i); return { valor: c.min || '6' }; } const a = doc.avulsas.find(a => a.id === i); return a ? { numero: { valor: '12,5' }, texto: { valor: 'Lote conferido' }, foto: { foto: ['ft-av'] } }[a.tipo] || {} : {}; };
  /* completa o que ninguém respondeu; quem(id) escolhe a pessoa; fora = fica sem resposta */
  const completar = (doc, quem = () => gente.A, fora = []) => { const V = R.vigentes(doc); for (const i of chaves(doc)) if (!fora.includes(i) && V[i].sit === 'falta') doc = responder(doc, quem(i), i, 'ok', valorDe(doc, i)); return doc; };
  const resolver = (doc, porId, item, v, x = {}) => passo(doc, 'resolver', porId, { item, v, obs: 'Conferido junto', vistos: puro(R.vigentes(doc)[item].vistos), ...x });
  const conferir = (doc, porId) => { for (const g of R.podeConferir(doc, porId).pessoas) doc = passo(doc, 'conferir', porId, { deId: g.deId, itens: puro(g.itens), vistos: puro(g.vistos) }); return doc; };
  const concluir = (doc, porId, x = {}) => passo(doc, 'concluir', porId, { linhaToda: false, ...x });
  /* caminho comum: A responde tudo, B confere e conclui */
  const pronto = (id, x) => concluir(conferir(completar(novo(id, x)), gente.B), gente.B);
  return { R, puro, BASE, em, passo, novo, responder, completar, resolver, conferir, concluir, pronto, chaves };
};
