// Checklist por turno · regras puras (celular/turno-regras). Dados fictícios. O bloco é compilado aqui porque o build não confere celular/*.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import helpers from '../../scripts/html.cjs';

const fonte = helpers.load().text('celular/turno-regras');
// contexto sem DOM nem rede; relógio e sorteio reprovam
const ctx = vm.createContext({});
vm.runInContext('Date.now=()=>{throw new Error("Date.now")};Math.random=()=>{throw new Error("Math.random")};', ctx);
vm.runInContext(fonte, ctx, { filename: 'turno-regras.js' });
const R = vm.runInContext('contratoTurno()', ctx);
const puro = x => JSON.parse(JSON.stringify(x));

const BASE = ['SEG-01', 'SEG-02', 'SEG-03', 'GMP-01', 'GMP-02', 'GMP-03', 'GMP-04', 'GMP-05', 'REG-01'];
const it = (id, x = {}) => ({ id, cat: id.slice(0, 3), o: 'Atividade ' + id, crit: 'Critério ' + id, min: 5, nivel: 1, gmp: false, equip: 'GERAL', pessoas: 1, ...x });
const CAT = [...BASE.slice(0, 3).map(i => it(i)), it('MET-01', { equip: 'METRO', nivel: 2, min: 10 }), it('MET-02', { equip: 'METRO', min: 20 }), it('KAL-01', { equip: 'KALLFASS', gmp: true }),
  it('CL-01', { cat: 'CL', equip: 'PACKOUT' }), it('QUA-03', { cat: 'QUA', equip: 'EVACUATOR' }), ...BASE.slice(3, 8).map(i => it(i, { gmp: true })), it('REG-01'), it('OFF-01', { equip: 'METRO', ativo: false })];
const CLP = [{ id: 'CLP-01', nivel: 1, parametro: 'Pressão', unidade: 'bar', min: '5', max: '7' }, { id: 'CLP-02', nivel: 1, parametro: 'Velocidade' }, { id: 'CLP-03', nivel: 3, parametro: 'Outro' }];
const GENTE = [{ id: 'P1', t: '3', p: 'OPER', enviar: false }, { id: 'P2', t: '3', p: 'OPER', enviar: false }, { id: 'P3', t: '3', p: 'OPER', enviar: false }, { id: 'L1', t: '3', p: 'LID', enviar: true }];
const T0 = '2026-12-24T02:00:00.000Z';
const montado = (cel, x = {}) => R.montar({ itens: CAT, centerline: CLP, celulas: cel, ...x });
const novo = (x = {}, cel = [{ eq: 'METRO', nivel: 1 }]) => {
  const m = montado(cel, { avulsas: x.avulsas });
  const v = R.validarEnvio(puro({ a: 'linha-checklist', v: 1, id: 'chk-teste-1', nome: 'Metro do turno', dia: '2026-12-23', turno: '3', prazo: '2026-12-24T05:00:00-03:00', modo: 'livre', criadoPorId: 'L1', criadoEm: T0,
    pessoas: ['P1', 'P2'], lista: m.lista, cl: m.cl, grupos: R.dividir(m.lista, []), ...x, avulsas: m.avulsas }), { agora: T0, gente: GENTE });
  assert.equal(v.ok, true, JSON.stringify(v)); return v.doc;
};
let n = 0;
const ev = (acao, porId, x = {}) => ({ id: 'ev-' + (++n), acao, porId, em: T0, aparelho: 'ap-' + porId, seq: n, ...x });
const resp = (porId, item, v, x = {}) => ev('responder', porId, { item, v, ...(v === 'nok' ? { obs: 'vazando', semFoto: 'câmera quebrada' } : {}), ...x });
const passo = (doc, e, x = {}) => R.aplicar(doc, e, { agora: T0, gente: GENTE, ...x });
const certo = (doc, e, x) => { const r = passo(doc, e, x); assert.equal(r.resultado.ok, true, e.acao + ' ' + JSON.stringify(r.resultado)); return r.doc; };
const nega = (doc, e, erro, x) => { const antes = JSON.stringify(doc), r = passo(doc, e, x); assert.equal(r.resultado.ok, false, 'devia recusar'); assert.equal(r.resultado.erro, erro); assert.equal(r.mudou, false); assert.equal(JSON.stringify(r.doc), antes); return r.resultado; };
const sit = (doc, i) => R.situacao(doc).porItem[i];
const vistos = (doc, i) => puro(R.vigentes(doc)[i].vistos);
const conferir = (porId, doc, deId, itens) => ev('conferir', porId, { deId, itens, vistos: Object.fromEntries(itens.map(i => [i, vistos(doc, i)])) });
const todos = doc => [...doc.lista.map(i => i.id), ...doc.cl.map(c => 'cl|' + c.id), ...doc.avulsas.map(a => a.id)].filter(i => i !== 'GMP-05');
const responderTudo = (doc, quem = () => 'P1', fora = []) => { for (const i of todos(doc)) if (!fora.includes(i)) doc = certo(doc, resp(quem(i), i, 'ok', i.startsWith('cl|') ? { valor: '6' } : {})); return doc; };
const conferirTudo = (doc, porId) => { for (const g of R.podeConferir(doc, porId).pessoas) doc = certo(doc, ev('conferir', porId, { deId: g.deId, itens: puro(g.itens), vistos: puro(g.vistos) })); return doc; };
const concluir = (porId, x = {}) => ev('concluir', porId, { linhaToda: false, ...x });

test('bloco compila sem DOM e expõe só o contrato', () => {
  assert.deepEqual(Object.keys(R), ['VERSAO', 'num', 'montar', 'ordenar', 'minutos', 'dividir', 'centerline', 'validarEnvio', 'aplicar', 'vigentes', 'situacao', 'podeConferir', 'podeConcluir', 'mudancas', 'juntar', 'lerCrono', 'lerMedida', 'tempoAlto', 'conferido', 'partes', 'unir', 'somaTempo', 'tempos']);
  assert.equal(R.VERSAO, 1);
  assert.doesNotMatch(fonte, /structuredClone|\bimport\b|Date\.now|Math\.random|\bfetch\b|document\.|localStorage/);
});

test('montar: base fixa entra e sai sozinha, tirar, ordem, inativo, eqg e avulsas', () => {
  const ids = m => puro(m.lista.map(i => i.id));
  assert.deepEqual(ids(montado([])), []);
  assert.deepEqual(ids(montado([{ eq: 'METRO', nivel: 1 }, { eq: 'metro', nivel: 2 }])), [...BASE.slice(0, 3), 'MET-02', 'MET-01', ...BASE.slice(3)]);
  assert.deepEqual(ids(montado([{ eq: 'METRO', nivel: 1 }], { tirar: ['MET-02'] })), [], 'só a base fixa: vazia');
  assert.ok(ids(montado([{ eq: 'METRO', nivel: 1 }], { tirar: ['SEG-01'] })).includes('SEG-01'), 'base fixa não sai');
  assert.deepEqual(ids(montado([{ eq: 'METRO', nivel: 0 }], { ordem: ['MET-01', 'MET-02', 'NAO-EXISTE'] })), [...BASE.slice(0, 3), 'MET-01', 'MET-02', ...BASE.slice(3)], 'desconhecido é ignorado e o que falta entra no lugar certo');
  const total = ids(montado([{ eq: 'METRO', nivel: 0 }])), inversa = [...total].reverse();
  assert.deepEqual(ids(montado([{ eq: 'METRO', nivel: 0 }], { ordem: inversa })), inversa, 'ordem da pessoa é respeitada');
  const eqg = R.montar({ itens: CAT.map(i => i.id === 'KAL-01' ? { ...i, equip: 'EQ09', eqg: 'Kallfass' } : i), celulas: [{ eq: 'KALLFASS', nivel: 1 }] });
  assert.ok(ids(eqg).includes('KAL-01'), 'eqg resolve o grupo');
  const av = montado([], { avulsas: [{ id: 'av-1', texto: ' Porta fechada? ', tipo: 'oknok' }] });
  assert.deepEqual(ids(av), BASE, 'avulsa também traz a base fixa'); assert.deepEqual(puro(av.avulsas), [{ id: 'av-1', texto: 'Porta fechada?', tipo: 'oknok' }]);
});

test('center line só com atividade CL e até o nível dela; minutos pela equipe', () => {
  assert.equal(montado([{ eq: 'METRO', nivel: 1 }]).cl.length, 0);
  assert.deepEqual(puro(montado([{ eq: 'PACKOUT', nivel: 1 }]).cl.map(c => c.id)), ['CLP-01', 'CLP-02']);
  assert.deepEqual(puro(R.minutos([it('A', { min: 10, pessoas: 2 }), it('B', { min: 30 })], 2)), { soma: 40, esforco: 50, maior: 30, equipe: 30 });
});

test('dividir: toda atividade em um grupo por equipamento e conjunto de pessoas', () => {
  const L = [it('A1', { equip: 'METRO', pessoas: 2 }), it('A2', { equip: 'METRO' }), it('B1', { equip: 'SPRAYS' })];
  const livre = puro(R.dividir(L, []));
  assert.deepEqual(livre, [{ id: 'g1', eq: 'METRO', itens: ['A1', 'A2'], porIds: [] }, { id: 'g2', eq: 'SPRAYS', itens: ['B1'], porIds: [] }]);
  const dois = puro(R.dividir(L, ['P1', 'P2']));
  assert.deepEqual(dois.find(g => g.itens.includes('A1')).porIds, ['P1', 'P2'], 'atividade de duas pessoas');
  assert.deepEqual(dois.flatMap(g => g.itens).sort(), ['A1', 'A2', 'B1']);
});

test('validarEnvio: congela, carimba a revisão 1 e recusa o que não serve', () => {
  const d = novo(); assert.equal(d.rev, 1); assert.equal(d.regras, 1); assert.equal(d.status, 'aberto'); assert.ok(d.lista.every(i => i.r === 1 && i.crit)); assert.equal(d.linhaToda, null);
  const tenta = (x, op = {}) => R.validarEnvio({ ...puro(d), ...x }, { agora: T0, gente: GENTE, ...op }).erro;
  assert.equal(tenta({}), undefined); assert.equal(tenta({}, { gente: null }), 'sem-cadastro'); assert.equal(tenta({ criadoPorId: 'P1' }), 'sem-permissao');
  assert.equal(tenta({ id: 'a/b' }), 'invalido'); assert.equal(tenta({ nome: 'ab' }), 'invalido'); assert.equal(tenta({ prazo: '2026-12-24T05:00' }), 'invalido', 'prazo sem fuso');
  assert.equal(tenta({ dia: '2026-02-30' }), 'invalido'); assert.equal(tenta({ pessoas: [] }), 'invalido'); assert.equal(tenta({ pessoas: ['ZZ'] }), 'pessoa');
  assert.equal(tenta({ lista: d.lista.filter(i => i.id !== 'GMP-04') }), 'base-fixa'); assert.equal(tenta({ lista: d.lista.filter(i => i.id !== 'MET-02'), grupos: null }), 'vazio');
  assert.equal(tenta({ lista: [...d.lista, d.lista[0]] }), 'invalido', 'código repetido'); assert.equal(tenta({ grupos: [{ id: 'g1', eq: 'X', itens: ['SEG-01'], porIds: [] }] }), 'invalido', 'grupo que esquece item');
  assert.equal(tenta({ respostas: [{ id: 'x', item: 'SEG-01', v: 'ok', porId: 'P1' }] }), undefined);
  for (const id of ['...', '.ab', '-ab', '_ab', '__proto__', 'ab', 'x'.repeat(41)]) assert.equal(tenta({ id }), 'invalido', id); for (const id of ['chk-0123456789abcdef0123', 'mod-0123456789abcdef0123', 'chk-2', '3.a']) assert.equal(tenta({ id }), undefined, id);
  assert.equal(R.validarEnvio({ ...puro(d), respostas: [{ id: 'x' }], status: 'concluido' }, { agora: T0, gente: GENTE }).doc.respostas.length, 0, 'envio nasce sem resposta');
});

test('evento repetido não duplica nem soma rev, e o doc recebido fica intacto', () => {
  const d = novo(), foto = JSON.stringify(d), e = resp('P1', 'MET-02', 'ok');
  const a = passo(d, e); assert.equal(a.mudou, true); assert.equal(a.doc.rev, 2); assert.equal(a.doc.respostas[0].r, 2); assert.equal(JSON.stringify(d), foto);
  const b = passo(a.doc, e); assert.equal(b.mudou, false); assert.equal(b.doc.rev, 2); assert.equal(b.doc.respostas.length, 1); assert.equal(b.resultado.ok, true); assert.equal(b.resultado.repetido, true);
  nega(a.doc, { ...e, v: 'nok', obs: 'x', semFoto: 'y' }, 'conflito');
  let g = certo(d, ev('grupo', 'P1', { id: 'ev-grupo', grupo: 'g1' })); const r = passo(g, ev('grupo', 'P1', { id: 'ev-grupo', grupo: 'g1' })); assert.equal(r.mudou, false); assert.equal(r.doc.rev, g.rev);
});

test('ordem é a de chegada e, no mesmo aparelho, a de seq; nunca a de em', () => {
  let d = certo(novo(), resp('P1', 'MET-02', 'ok', { em: '2026-12-24T09:00:00Z', valor: '' }));
  d = certo(d, resp('P1', 'MET-02', 'na', { em: '2026-12-24T01:00:00Z' })); assert.equal(sit(d, 'MET-02'), 'na', 'em mais antigo não perde');
  let f = certo(novo(), resp('P1', 'MET-02', 'na', { seq: 9000 })); f = certo(f, resp('P1', 'MET-02', 'ok', { seq: 8000 })); assert.equal(sit(f, 'MET-02'), 'na', 'seq menor chegou atrasado'); assert.equal(f.respostas.length, 2, 'fica no histórico');
  f = certo(f, resp('P1', 'MET-02', 'ok', { seq: 1, aparelho: 'outro' })); assert.equal(sit(f, 'MET-02'), 'ok', 'outro aparelho: vale a chegada');
  // o NOK mais antigo que chega depois não some
  let g = certo(novo(), resp('P1', 'MET-02', 'ok', { seq: 9001 })); g = certo(g, resp('P1', 'MET-02', 'nok', { seq: 8001 })); assert.equal(sit(g, 'MET-02'), 'ok'); assert.deepEqual(puro(R.situacao(g).eraNok), ['MET-02']);
});

test('divergência conta como NOK até resolver; NA e OK também diverge; resposta nova reabre', () => {
  let d = certo(certo(novo(), resp('P1', 'MET-02', 'ok')), resp('P2', 'MET-02', 'nok'));
  assert.equal(sit(d, 'MET-02'), 'divergente'); let t = R.situacao(d).totais; assert.equal(t.divergente, 0, 'divergente com NOK conta só em nok'); assert.equal(t.nok, 1); assert.equal(t.ok, 0); assert.equal(t.abertas, 1);
  const vs = vistos(d, 'MET-02'); assert.equal(vs.length, 2);
  nega(d, ev('resolver', 'L1', { item: 'MET-02', v: 'ok', obs: 'refeito', vistos: vs.slice(0, 1) }), 'desatualizado');
  nega(d, ev('resolver', 'L1', { item: 'MET-02', v: 'ok', vistos: vs }), 'obs');
  nega(d, ev('resolver', 'L1', { item: 'SEG-01', v: 'ok', obs: 'x', vistos: [] }), 'sem-divergencia');
  d = certo(d, ev('resolver', 'L1', { item: 'MET-02', v: 'ok', obs: 'refeito', vistos: vs })); assert.equal(sit(d, 'MET-02'), 'ok'); t = R.situacao(d).totais; assert.equal(t.nok, 0); assert.equal(t.abertas, 0);
  assert.deepEqual(puro(R.situacao(d).eraNok), ['MET-02']); assert.equal(d.resolvidas[0].porId, 'L1');
  assert.equal(sit(certo(d, resp('P3', 'MET-02', 'ok')), 'MET-02'), 'ok', 'resposta igual à resolução não reabre');
  d = certo(d, resp('P3', 'MET-02', 'nok')); assert.equal(sit(d, 'MET-02'), 'divergente'); assert.equal(R.situacao(d).totais.nok, 1);
  let e = certo(certo(novo(), resp('P1', 'MET-02', 'ok')), resp('P2', 'MET-02', 'na')); assert.equal(sit(e, 'MET-02'), 'divergente'); assert.equal(R.situacao(e).totais.nok, 0); assert.equal(R.situacao(e).totais.divergente, 1); assert.equal(R.situacao(e).totais.abertas, 1);
});

test('NOK resolvido como NOK não some quando o autor muda depois', () => {
  let d = certo(certo(novo(), resp('P1', 'MET-02', 'ok')), resp('P2', 'MET-02', 'nok'));
  d = certo(d, ev('resolver', 'L1', { item: 'MET-02', v: 'nok', obs: 'confirmado', vistos: vistos(d, 'MET-02') })); assert.equal(sit(d, 'MET-02'), 'nok');
  d = certo(d, resp('P2', 'MET-02', 'ok', { obs: 'limpei de novo' })); assert.equal(sit(d, 'MET-02'), 'divergente'); assert.equal(R.situacao(d).totais.nok, 1);
});

test('NOK exige observação e foto ou motivo; mudar NOK exige observação e fica marcado', () => {
  let d = novo(); nega(d, resp('P1', 'MET-02', 'nok', { obs: '  ' }), 'obs'); nega(d, resp('P1', 'MET-02', 'nok', { obs: 'x'.repeat(301) }), 'obs-longa'); nega(d, resp('P1', 'MET-02', 'nok', { semFoto: '' }), 'foto');
  d = certo(d, resp('P1', 'MET-02', 'nok', { semFoto: '', foto: ['ft-1'] })); assert.deepEqual(puro(d.respostas[0].foto), ['ft-1']);
  nega(d, resp('P1', 'MET-02', 'ok'), 'obs'); d = certo(d, resp('P1', 'MET-02', 'ok', { obs: 'refiz' })); assert.equal(d.respostas[1].eraNok, true); assert.equal(sit(d, 'MET-02'), 'ok');
  d = certo(d, resp('P1', 'MET-02', 'na')); assert.equal(d.respostas[2].eraNok, true, 'a marca não se perde'); assert.equal(d.respostas.length, 3);
});

test('valores: center line com e sem faixa, número, texto, foto e desafio da qualidade', () => {
  let d = novo({ avulsas: [{ id: 'av-n', texto: 'Quantos?', tipo: 'numero' }, { id: 'av-t', texto: 'Qual?', tipo: 'texto' }, { id: 'av-f', texto: 'Foto', tipo: 'foto' }] }, [{ eq: 'PACKOUT', nivel: 1 }, { eq: 'EVACUATOR', nivel: 1 }]);
  nega(d, resp('P1', 'cl|CLP-01', 'ok'), 'valor'); nega(d, resp('P1', 'cl|CLP-01', 'ok', { valor: 'muito' }), 'valor');
  d = certo(d, resp('P1', 'cl|CLP-01', 'ok', { valor: '7,5' })); assert.equal(d.respostas.at(-1).fora, true);
  d = certo(d, resp('P1', 'cl|CLP-01', 'ok', { valor: '6' })); assert.equal(d.respostas.at(-1).fora, false);
  d = certo(d, resp('P1', 'cl|CLP-02', 'ok', { valor: '900' })); assert.equal(d.respostas.at(-1).fora, null, 'faixa vazia: sem faixa');
  nega(d, resp('P1', 'av-n', 'ok', { valor: 'dois' }), 'valor'); d = certo(d, resp('P1', 'av-n', 'ok', { valor: '1.250,5' })); nega(d, resp('P1', 'av-t', 'ok'), 'valor'); d = certo(d, resp('P1', 'av-t', 'ok', { valor: 'azul' })); nega(d, resp('P1', 'av-f', 'ok'), 'foto'); d = certo(d, resp('P1', 'av-f', 'ok', { foto: ['ft-9'] }));
  assert.equal(R.situacao(d).totais.valor, 5); assert.equal(R.situacao(d).totais.ok, 0);
  nega(d, resp('P1', 'QUA-03', 'ok', { tempo: '601' }), 'tempo'); d = certo(d, resp('P1', 'QUA-03', 'ok', { valor: '80', peca: 'A1', tempo: '12' })); assert.equal(d.respostas.at(-1).peca, 'A1');
  d = certo(d, resp('P2', 'cl|CLP-01', 'ok', { valor: '6,0' })); assert.equal(sit(d, 'cl|CLP-01'), 'ok', 'mesmo número'); d = certo(d, resp('P2', 'cl|CLP-01', 'ok', { valor: '6,4' })); assert.equal(sit(d, 'cl|CLP-01'), 'divergente');
  nega(d, resp('P1', 'NADA-1', 'ok'), 'item'); nega(d, resp('P1', 'constructor', 'ok'), 'item'); nega(d, resp('P1', 'GMP-05', 'ok'), 'conferencia'); nega(d, resp('P1', 'SEG-01', 'talvez'), 'invalido');
});

test('conferência: não a própria, só o que foi visto, e correção depois a invalida', () => {
  let d = certo(certo(novo({}, [{ eq: 'KALLFASS', nivel: 1 }]), resp('P1', 'KAL-01', 'ok')), resp('P2', 'GMP-01', 'ok'));
  nega(d, conferir('P1', d, 'P1', ['KAL-01']), 'propria-resposta'); assert.deepEqual(puro(R.podeConferir(d, 'P1').pessoas.map(p => [p.deId, p.itens])), [['P2', ['GMP-01']]]);
  nega(d, ev('conferir', 'P2', { deId: 'P1', itens: ['KAL-01'] }), 'invalido'); nega(d, ev('conferir', 'P2', { deId: 'P1', itens: ['GMP-02'], vistos: { 'GMP-02': [] } }), 'sem-resposta');
  const antiga = conferir('P2', d, 'P1', ['KAL-01']), c = certo(d, antiga); assert.equal(R.podeConferir(c, 'P2').pessoas.length, 0);
  const m = certo(c, resp('P1', 'KAL-01', 'na')); assert.deepEqual(puro(R.podeConferir(m, 'P2').pessoas[0].itens), ['KAL-01'], 'a conferência deixou de valer');
  nega(certo(d, resp('P1', 'KAL-01', 'na')), antiga, 'desatualizado');
  const div = certo(d, resp('P3', 'KAL-01', 'nok')); nega(div, conferir('L1', div, 'P1', ['KAL-01']), 'divergente');
  // conferiu e depois respondeu o mesmo item: virou autor
  const autor = certo(c, resp('P2', 'KAL-01', 'ok')); assert.deepEqual(puro(R.podeConcluir(autor).conferir).sort(), ['GMP-01', 'KAL-01']);
});

test('uma pessoa em dois celulares: a conferência cai quando a resposta dela chega do outro', () => {
  // P1 respondeu no celular X, sem sinal; no Y, sem saber disso, conferiu o item que P2 fez
  const base = certo(novo({}, [{ eq: 'KALLFASS', nivel: 1 }]), resp('P2', 'KAL-01', 'ok')), presa = resp('P1', 'KAL-01', 'ok', { aparelho: 'ap-X' }), c = certo(base, { ...conferir('P1', base, 'P2', ['KAL-01']), aparelho: 'ap-Y' });
  assert.ok(R.situacao(c).conferidas['KAL-01']); const d = certo(c, presa), s = puro(R.situacao(d)); assert.equal(s.porItem['KAL-01'], 'ok'); assert.deepEqual([s.conferidas, s.verificadoPor], [{}, []]); assert.ok(R.podeConcluir(d).conferir.includes('KAL-01'), 'volta a pedir conferência'); assert.ok(!R.podeConferir(d, 'P1').pessoas.some(p => p.itens.includes('KAL-01'))); assert.ok(R.podeConferir(d, 'L1').pessoas.some(p => p.itens.includes('KAL-01')));
  // na ordem contrária a conferência é recusada
  nega(certo(base, presa), { ...conferir('P1', base, 'P2', ['KAL-01']), aparelho: 'ap-Y' }, 'propria-resposta');
});

test('quem resolveu é autor do que vale: não confere o mesmo item', () => {
  let d = certo(certo(novo({}, [{ eq: 'KALLFASS', nivel: 1 }]), resp('P1', 'KAL-01', 'ok')), resp('P2', 'KAL-01', 'nok')); d = certo(d, ev('resolver', 'L1', { item: 'KAL-01', v: 'ok', obs: 'refeito', vistos: vistos(d, 'KAL-01') }));
  assert.ok(!R.podeConferir(d, 'L1').pessoas.length, 'não é oferecido'); nega(d, conferir('L1', d, 'P1', ['KAL-01']), 'propria-resposta');
  const c = certo(d, conferir('P3', d, 'P1', ['KAL-01'])); assert.equal(puro(R.situacao(c)).conferidas['KAL-01'].porId, 'P3');
  // registro gravado por versão anterior das regras também não conta
  const velho = puro(c); velho.conferencias[0].porId = 'L1'; assert.deepEqual(puro(R.situacao(velho)).conferidas, {});
});

test('GMP-05 sai da conferência completa', () => {
  let d = responderTudo(novo(), i => i === 'GMP-01' ? 'P2' : 'P1'); assert.equal(sit(d, 'GMP-05'), 'falta');
  const ver = () => { const s = puro(R.situacao(d)); return [s.verificado, s.verificadoPor]; }, soma = () => { const { abertas: _abertas, ...t } = R.situacao(d).totais; return Object.values(t).reduce((a, b) => a + b, 0); }, n = todos(d).length;
  assert.deepEqual([ver(), soma()], [[false, []], n]); d = conferirTudo(d, 'P2'); assert.equal(sit(d, 'GMP-05'), 'falta'); assert.deepEqual([ver(), soma()], [['parcial', ['P2']], n]); d = conferirTudo(d, 'P1'); assert.equal(sit(d, 'GMP-05'), 'ok'); assert.deepEqual([ver(), soma()], [[true, ['P1', 'P2']], n], 'a verificação fica fora dos totais');
});

test('concluir: falta exige motivo, divergência e conferência seguram, linha toda é perguntada', () => {
  let d = responderTudo(novo(), i => i === 'GMP-01' ? 'P2' : 'P1', ['REG-01']);
  assert.deepEqual(puro(nega(d, concluir('P1'), 'falta-motivo').faltam), ['REG-01']); assert.deepEqual(puro(nega(d, concluir('P1', { motivo: 'sem tempo' }), 'falta-conferir').conferir).length, 4);
  d = conferirTudo(conferirTudo(d, 'P2'), 'P1'); nega(d, ev('concluir', 'P1', { motivo: 'sem tempo' }), 'linha-toda');
  const f = certo(d, concluir('P1', { motivos: { 'REG-01': 'sem livro' }, linhaToda: true })); assert.equal(f.status, 'encerrado-falta'); assert.equal(f.faltas[0].motivo, 'sem livro'); assert.equal(f.linhaToda, true); assert.equal(f.concluidaPorId, 'P1'); assert.equal(f.concluidaEm, T0);
  d = certo(d, resp('P1', 'REG-01', 'ok')); const div = certo(d, resp('P2', 'REG-01', 'nok')); assert.deepEqual(puro(nega(div, concluir('P1'), 'divergente').divergentes), ['REG-01']);
  assert.equal(certo(d, concluir('P1')).status, 'concluido');
});

test('segunda conclusão diz quem e quando; atrasada não muda o resultado', () => {
  let d = conferirTudo(conferirTudo(responderTudo(novo(), i => i === 'GMP-01' ? 'P2' : 'P1'), 'P2'), 'P1'); const e = concluir('P1'); d = certo(d, e);
  assert.equal(passo(d, e).mudou, false); const de = passo(d, concluir('P1')); assert.equal(de.resultado.ok, true); assert.equal(de.mudou, false, 'mesma pessoa de novo');
  const r = nega(d, concluir('P2'), 'ja-concluido'); assert.equal(r.porId, 'P1'); assert.equal(r.em, T0);
  const antes = puro(R.situacao(d)), t = resp('P2', 'MET-02', 'nok'), a = passo(d, t); assert.equal(a.resultado.atrasada, true); assert.equal(a.doc.atrasadas.length, 1); assert.equal(a.doc.respostas.length, d.respostas.length);
  const s = puro(R.situacao(a.doc)); assert.deepEqual(s.porItem, antes.porItem); assert.deepEqual(s.totais, antes.totais); assert.equal(s.chegouDepois.length, 1); assert.equal(s.chegouDepois[0].difere, true); assert.equal(passo(a.doc, t).mudou, false, 'atrasada repetida');
  nega(d, ev('grupo', 'P2', { grupo: 'g1' }), 'ja-concluido'); nega(d, ev('editar', 'L1', { base: d.rev, prazo: '2026-12-24T06:00:00-03:00' }), 'ja-concluido');
});

test('turno de uma pessoa fica aguardando a conferência de outra', () => {
  let d = responderTudo(novo({ pessoas: ['P1'] })); d = certo(d, concluir('P1', { linhaToda: true })); assert.equal(d.status, 'aguardando-conferencia'); assert.equal(d.preenchidaPorId, 'P1'); assert.equal(d.concluidaPorId, '');
  assert.equal(passo(d, concluir('P1')).mudou, false); nega(d, ev('concluir', 'L1'), 'falta-conferir');
  d = conferirTudo(d, 'L1'); d = certo(d, ev('concluir', 'L1')); assert.equal(d.status, 'concluido'); assert.equal(d.concluidaPorId, 'L1'); assert.equal(d.linhaToda, true);
});

test('grupo: eu faço, passar e soltar', () => {
  let d = novo(); const g = () => puro(d.grupos.find(g => g.id === 'g1').porIds);
  d = certo(d, ev('grupo', 'P1', { grupo: 'g1' })); assert.deepEqual(g(), ['P1']); d = certo(d, ev('grupo', 'P2', { grupo: 'g1', porIds: ['P2', 'P3'] })); assert.deepEqual(g(), ['P2', 'P3']); d = certo(d, ev('grupo', 'P2', { grupo: 'g1', porIds: [] })); assert.deepEqual(g(), []);
  nega(d, ev('grupo', 'P2', { grupo: 'g99' }), 'item'); nega(d, ev('grupo', 'P2', { grupo: 'g1', porIds: ['ZZ'] }), 'pessoa');
  d = certo(d, ev('grupo', 'P1', { grupo: 'g1', seq: 9000 })); d = certo(d, ev('grupo', 'P1', { grupo: 'g1', porIds: [], seq: 8000 })); assert.deepEqual(g(), ['P1'], 'pedido velho do mesmo aparelho não volta atrás');
});

test('editar: só quem envia, não tira respondida nem base fixa, e retirada vira chegou depois', () => {
  let d = certo(novo({}, [{ eq: 'METRO', nivel: 0 }]), resp('P1', 'MET-02', 'ok')); const base = d.rev, ed = (x, q = 'L1') => ev('editar', q, { base, ...x });
  nega(d, ed({ tirar: ['MET-01'] }, 'P1'), 'sem-permissao'); nega(d, ed({ tirar: ['MET-01'] }), 'sem-cadastro', { gente: null });
  assert.deepEqual(puro(nega(d, ed({ tirar: ['MET-02', 'MET-01'] }), 'respondida').itens), ['MET-02']); nega(d, ed({ tirar: ['GMP-01'] }), 'base-fixa'); nega(d, ed({}), 'invalido');
  const e = certo(d, ed({ tirar: ['MET-01'], incluir: { itens: [CAT.find(i => i.id === 'KAL-01')], avulsas: [{ id: 'av-9', texto: 'Nova pergunta', tipo: 'oknok' }] }, prazo: '2026-12-24T06:00:00-03:00', pessoas: ['P2', 'P3'] }));
  assert.ok(!e.lista.some(i => i.id === 'MET-01')); assert.equal(e.tiradas[0].item, 'MET-01'); assert.ok(!e.grupos.some(g => g.itens.includes('MET-01'))); assert.ok(e.grupos.some(g => g.eq === 'KALLFASS' && g.itens.includes('KAL-01'))); assert.equal(sit(e, 'av-9'), 'falta'); assert.deepEqual(puro(e.pessoas), ['P2', 'P3']); assert.equal(sit(e, 'MET-02'), 'ok');
  const t = passo(e, resp('P1', 'MET-01', 'nok')); assert.equal(t.resultado.atrasada, true); assert.equal(R.situacao(t.doc).chegouDepois[0].porque, 'retirada');
  nega(e, ed({ prazo: '2026-12-24T07:00:00-03:00' }), 'conflito'); assert.equal(certo(certo(e, resp('P2', 'SEG-01', 'ok')), ev('editar', 'L1', { base: e.rev, prazo: '2026-12-24T07:00:00-03:00' })).prazo, '2026-12-24T07:00:00-03:00', 'resposta no meio não é conflito de edição');
  const c = certo(d, ed({ cancelar: true, motivo: 'linha parou' })); assert.equal(c.status, 'cancelado'); assert.equal(passo(c, resp('P1', 'SEG-01', 'ok')).resultado.atrasada, true); nega(c, concluir('P1'), 'cancelado');
});

test('pessoa fora do cadastro é aceita e sinalizada; relógio errado não se confunde com fila', () => {
  let d = certo(novo(), resp('SAIU', 'SEG-01', 'ok')); assert.equal(d.respostas[0].foraCadastro, true);
  d = certo(d, resp('P1', 'SEG-02', 'ok', { em: '2026-12-23T20:00:00Z', enviadoEm: T0 })); assert.equal(R.situacao(d).relogio.length, 0, 'ficou na fila');
  d = certo(d, resp('P1', 'SEG-03', 'ok', { em: '2026-12-24T02:25:00Z', enviadoEm: '2026-12-24T02:25:00Z' })); assert.deepEqual(puro(R.situacao(d).relogio.map(x => [x.porId, x.min])), [['P1', -25]]);
  nega(d, resp('', 'SEG-01', 'ok'), 'pessoa'); nega(d, { ...resp('P1', 'SEG-01', 'ok'), id: 'a b' }, 'invalido'); nega(d, ev('apagar', 'P1'), 'invalido'); nega(d, null, 'invalido');
});

test('mudancas traz só o que entrou depois, e juntar por id refaz o documento', () => {
  let d = novo({}, [{ eq: 'METRO', nivel: 0 }]), local = puro(d); const v1 = d.rev;
  for (const e of [resp('P1', 'MET-02', 'ok'), ev('grupo', 'P2', { grupo: 'g1' }), resp('P2', 'SEG-01', 'ok')]) d = certo(d, e);
  const m = puro(R.mudancas(d, v1 + 1)); assert.equal(m.rev, d.rev); assert.equal(m.respostas.length, 1); assert.equal(m.grupos.length, 1); assert.equal(m.lista.length, 0); assert.equal(puro(R.mudancas(d, d.rev)).respostas.length, 0);
  d = certo(d, ev('editar', 'L1', { base: d.rev, tirar: ['MET-01'], incluir: { itens: [CAT.find(i => i.id === 'KAL-01')] } }));
  assert.deepEqual(puro(R.juntar(local, puro(R.mudancas(d, v1)))), puro(d));
});

test('300 ordens de chegada: nada se perde, e repetir tudo não muda nada', () => {
  let s = 20261223, recusas = 0, velhas = 0; const al = k => { s = (s * 1103515245 + 12345) % 2147483648; return s % k; };
  for (let v = 0; v < 300; v++) {
    const E = []; for (const p of ['P1', 'P2', 'P3']) for (let k = 1; k <= 3; k++) { const v = ['ok', 'nok', 'na'][al(3)]; E.push(resp(p, ['MET-02', 'SEG-01'][al(2)], v, { seq: k, obs: v === 'nok' || al(2) ? 'nota' : '' })); }
    for (let k = E.length - 1; k > 0; k--) { const j = al(k + 1);[E[k], E[j]] = [E[j], E[k]]; }
    let d = novo(); const A = [];
    for (const e of E) {
      const meus = A.filter(a => a.porId === e.porId && a.item === e.item), velha = meus.some(a => a.seq > e.seq), vale = [...meus].sort((a, b) => b.seq - a.seq)[0];
      if (vale && !velha && vale.v === 'nok' && e.v !== 'nok' && !e.obs) { nega(d, e, 'obs'); recusas++; continue; }
      if (velha) velhas++; d = certo(d, e); A.push(e);
    }
    assert.equal(d.respostas.length, A.length); assert.equal(new Set(d.respostas.map(r => r.r)).size, A.length);
    const S = R.situacao(d); for (const i of ['MET-02', 'SEG-01']) { const V = ['P1', 'P2', 'P3'].map(p => A.filter(e => e.porId === p && e.item === i).sort((a, b) => b.seq - a.seq)[0]).filter(Boolean).map(e => e.v);
      const quer = !V.length ? 'falta' : new Set(V).size > 1 ? 'divergente' : V[0]; assert.equal(S.porItem[i], quer); if (A.some(e => e.item === i && e.v === 'nok')) assert.ok(V.includes('nok') || S.eraNok.includes(i), 'NOK visível'); }
    const rev = d.rev; for (const e of A) { const r = passo(d, e); assert.equal(r.mudou, false); assert.equal(r.resultado.ok, true); d = r.doc; } assert.equal(d.rev, rev);
  }
  assert.ok(recusas > 20 && velhas > 50, 'a prova não é vazia');
});

test('editar: recolocar, center line órfã, reabrir o preenchimento e base inativa no catálogo', () => {
  let d = novo({}, [{ eq: 'METRO', nivel: 1 }, { eq: 'PACKOUT', nivel: 1 }]); const ed = x => ev('editar', 'L1', { base: d.rev, ...x }), inclui = id => ({ incluir: { itens: [CAT.find(i => i.id === id)] } });
  d = certo(d, ed({ tirar: ['CL-01'] })); assert.equal(d.cl.length, 0, 'parâmetros saem com a atividade'); assert.deepEqual(puro(d.tiradas.map(t => t.item)), ['CL-01', 'cl|CLP-01', 'cl|CLP-02']);
  d = certo(d, ed(inclui('CL-01'))); assert.equal(d.tiradas[0].voltou, true); assert.equal(sit(d, 'CL-01'), 'falta'); d = certo(d, resp('P1', 'CL-01', 'ok')); assert.equal(sit(d, 'CL-01'), 'ok', 'recolocada aceita resposta');
  nega(d, ed(inclui('MET-02')), 'invalido'); nega(d, ed({ tirar: ['MET-02', 'CL-01'] }), 'respondida');
  let u = novo({ pessoas: ['P1'] }); nega(u, ev('editar', 'L1', { base: u.rev, tirar: ['MET-02'] }), 'vazio'); u = certo(responderTudo(u), concluir('P1')); u = certo(u, ev('editar', 'L1', { base: u.rev, ...inclui('KAL-01') })); assert.equal(u.status, 'aberto'); assert.equal(u.linhaToda, null);
  const m = R.montar({ itens: CAT.map(i => i.id === 'SEG-02' ? { ...i, ativo: false } : i), celulas: [{ eq: 'METRO', nivel: 1 }] }); assert.ok(!m.lista.some(i => i.id === 'SEG-02'), 'desativada fica fora, como na plataforma'); assert.deepEqual(puro(m.baseFora), ['SEG-02']);
  const env = { ...puro(novo()), lista: m.lista, grupos: null }, vale = x => R.validarEnvio({ ...env, ...x }, { agora: T0, gente: GENTE });
  assert.deepEqual(puro(vale({}).itens), ['SEG-02'], 'falta sem aviso é recusada'); assert.equal(vale({ baseFora: ['SEG-02'] }).ok, true); assert.deepEqual(puro(vale({ baseFora: ['SEG-02', 'GMP-01'] }).doc.baseFora), ['SEG-02'], 'só fica o que falta mesmo');
});

test('só v ou medida diferente diverge: observação, texto e foto não', () => {
  let d = novo({ avulsas: [{ id: 'av-n', texto: 'Quantos?', tipo: 'numero' }, { id: 'av-t', texto: 'Qual?', tipo: 'texto' }, { id: 'av-f', texto: 'Foto', tipo: 'foto' }] }, [{ eq: 'EVACUATOR', nivel: 1 }]);
  const dois = (i, a, b) => { d = certo(certo(d, resp('P1', i, 'ok', a)), resp('P2', i, 'ok', b)); return sit(d, i); };
  assert.equal(dois('SEG-01', { obs: 'limpo' }, { obs: 'tudo certo' }), 'ok'); assert.equal(dois('av-t', { valor: 'azul' }, { valor: 'verde' }), 'ok'); assert.equal(R.vigentes(d)['av-t'].respostas.length, 2, 'ficam as duas');
  assert.equal(dois('av-f', { foto: ['ft-1'] }, { foto: ['ft-2'] }), 'ok'); assert.equal(dois('av-n', { valor: '5' }, { valor: '6' }), 'divergente'); assert.equal(dois('QUA-03', { valor: '80' }, { valor: '81' }), 'divergente');
  assert.equal(sit(certo(d, resp('P3', 'av-t', 'nok')), 'av-t'), 'divergente', 'NOK nunca fica escondido');
});

test('totais exclusivos somam o número de perguntas em qualquer mistura', () => {
  let s = 77; const al = k => { s = (s * 1103515245 + 12345) % 2147483648; return s % k; };
  for (let v = 0; v < 60; v++) {
    let d = novo({ avulsas: [{ id: 'av-n', texto: 'Quantos?', tipo: 'numero' }, { id: 'av-t', texto: 'Qual?', tipo: 'texto' }] }, [{ eq: 'PACKOUT', nivel: 1 }]); const L = todos(d);
    for (let k = 0; k < 25; k++) { d = certo(d, resp('P' + (1 + al(3)), L[al(L.length)], ['ok', 'nok', 'na'][al(3)], { obs: 'nota', valor: String(5 + al(2)) })); if (al(4) === 0) { const V = R.vigentes(d), i = L.find(i => V[i].sit === 'divergente'); if (i) d = certo(d, ev('resolver', 'L1', { item: i, v: 'ok', obs: 'visto', valor: '6', vistos: puro(V[i].vistos) })); } }
    const S = R.situacao(d), t = S.totais; assert.equal(t.ok + t.nok + t.na + t.falta + t.divergente + t.valor, L.length); assert.equal(t.abertas, Object.values(S.porItem).filter(x => x === 'divergente').length); assert.ok(t.nok >= Object.values(S.porItem).filter(x => x === 'nok').length);
  }
});

test('I1: resposta velha do mesmo aparelho entra no histórico sem pedir observação; de outro aparelho, pede', () => {
  let d = certo(novo(), resp('P1', 'MET-02', 'nok', { seq: 9002 })); d = certo(d, resp('P1', 'MET-02', 'ok', { seq: 9001 }));
  assert.equal(sit(d, 'MET-02'), 'nok'); assert.equal(d.respostas.length, 2); assert.equal(d.respostas[1].eraNok, undefined, 'a velha não troca nada');
  nega(d, resp('P1', 'MET-02', 'ok', { aparelho: 'outro', seq: 1 }), 'obs'); nega(d, resp('P1', 'MET-02', 'ok', { seq: 9003 }), 'obs');
});

test('I2: entrada torta é recusada como invalido e aplicar nunca lança', () => {
  const d = novo(), e = resp('P1', 'MET-02', 'ok'), mal = { toString: 1, valueOf: 1 };
  for (const x of [{ id: 5 }, { id: ' ev-x ' }, { id: ['ev-x'] }, { acao: ' responder ' }, { acao: ['responder'] }, { porId: ' P1' }, { porId: 7 }, { porId: ['P1'] }, { id: mal }, { porId: mal }]) nega(d, { ...e, ...x }, 'invalido');
  const espaco = { ...e, id: 'ev-espaco', item: ' MET-02' }, a = passo(d, espaco); assert.equal(a.resultado.ok, true); assert.equal(passo(a.doc, espaco).resultado.repetido, true, 'item com espaço repetido');
  for (const ruim of [{}, { ...puro(d), respostas: undefined }, { ...puro(d), grupos: [null] }, { ...puro(d), pessoas: 'P1' }, { ...puro(d), rev: 'x' }, { ...puro(d), grupos: [{ id: 'g1' }] }, { ...puro(d), resolvidas: [{ id: 'z', item: 'MET-02' }] }, { ...puro(d), conferencias: [{ id: 'z' }] }]) assert.equal(passo(ruim, e).resultado.erro, 'invalido');
  assert.equal(passo(d, e, { gente: [null, 3, { id: null }, ...GENTE] }).resultado.ok, true);
  const lixo = [null, undefined, 0, -1, NaN, Infinity, 1e300, true, [], {}, '', ' ', '__proto__', 'constructor', [null], [mal], mal, { a: mal }, JSON.parse('{"__proto__":{"x":1}}')], cheio = certo(certo(d, resp('P1', 'GMP-01', 'ok')), resp('P2', 'GMP-01', 'nok'));
  const bases = [resp('P1', 'MET-02', 'ok'), ev('grupo', 'P1', { grupo: 'g1' }), ev('resolver', 'L1', { item: 'GMP-01', v: 'ok', obs: 'x', vistos: vistos(cheio, 'GMP-01') }), ev('conferir', 'L1', { deId: 'P1', itens: ['GMP-01'], vistos: { 'GMP-01': [] } }), concluir('P1', { motivo: 'x' }),
    ev('editar', 'L1', { base: cheio.rev, tirar: ['MET-02'], incluir: { itens: [CAT.find(i => i.id === 'KAL-01')], cl: CLP, avulsas: [{ id: 'av-1', texto: 'x', tipo: 'texto' }] }, nome: 'Nome novo', prazo: '2026-12-24T07:00:00-03:00', pessoas: ['P1'] })];
  const campos = ['id', 'porId', 'acao', 'em', 'enviadoEm', 'aparelho', 'seq', 'item', 'v', 'obs', 'valor', 'foto', 'semFoto', 'peca', 'tempo', 'grupo', 'porIds', 'vistos', 'itens', 'deId', 'motivo', 'motivos', 'linhaToda', 'base', 'tirar', 'incluir', 'nome', 'prazo', 'pessoas', 'cancelar'];
  for (const b of bases) for (const x of lixo) {
    for (const c of campos) { const r = passo(cheio, { ...b, [c]: x }); assert.notEqual(r.resultado.campo, 'interno', b.acao + '.' + c); assert.equal(typeof r.resultado.ok, 'boolean'); }
    for (const k of ['id', 'cat', 'o', 'como', 'crit', 'resp', 'min', 'nivel', 'equip', 'eqg', 'pessoas', 'req', 'chave']) { const r = passo(cheio, { ...bases[5], incluir: { itens: [{ ...CAT[5], [k]: x }], avulsas: x, cl: [x, { ...CLP[0], [k]: x }] } }); assert.notEqual(r.resultado.campo, 'interno', 'incluir.' + k); }
    passo(cheio, x); passo(x, b); passo(cheio, b, { gente: x }); passo(cheio, b, { agora: x }); R.aplicar(cheio, b, x);
  }
});

test('M1: juntar refaz o documento igual, com a ordem, em qualquer trecho', () => {
  let d = novo({ avulsas: [{ id: 'av-1', texto: 'x', tipo: 'texto' }] }, [{ eq: 'METRO', nivel: 0 }, { eq: 'PACKOUT', nivel: 1 }]); const H = [puro(d)], anda = e => { d = certo(d, e); H.push(puro(d)); }, ed = x => anda(ev('editar', 'L1', { base: d.rev, ...x })), item = id => CAT.find(i => i.id === id);
  anda(resp('P1', 'SEG-01', 'nok')); ed({ tirar: ['MET-01', 'av-1'] }); anda(ev('grupo', 'P2', { grupo: 'g1' })); ed({ incluir: { itens: [item('KAL-01'), item('MET-01')], avulsas: [{ id: 'av-1', texto: 'x', tipo: 'texto' }] } }); ed({ tirar: ['CL-01'], incluir: { itens: [item('CL-01')], cl: CLP.slice(0, 2) } }); ed({ tirar: ['MET-01'], pessoas: ['P1'] }); anda(resp('P2', 'SEG-01', 'ok')); ed({ incluir: { itens: [item('MET-01')] } });
  for (let a = 0; a < H.length; a++) for (let b = a; b < H.length; b++) { const antes = JSON.stringify(H[a]), j = puro(R.juntar(H[a], puro(R.mudancas(H[b], H[a].rev)))); assert.equal(JSON.stringify(j), JSON.stringify(H[b]), a + ' a ' + b); assert.equal(JSON.stringify(H[a]), antes); }
  assert.deepEqual(puro(R.juntar(null, R.mudancas(d, 0))), puro(d), 'sem cópia'); assert.deepEqual(puro(R.juntar(d, R.mudancas(H[2], 1))), puro(d), 'mudança velha não volta atrás');
});

test('M2: falta respondida antes de fechar fica marcada', () => {
  let d = novo({ pessoas: ['P1'] }); d = certo(responderTudo(d, () => 'P1', ['REG-01', 'SEG-01']), concluir('P1', { motivo: 'sem tempo' })); assert.equal(d.status, 'aguardando-conferencia'); assert.equal(d.faltas.length, 2);
  d = conferirTudo(certo(d, resp('P1', 'REG-01', 'ok')), 'L1'); d = certo(d, ev('concluir', 'L1')); assert.equal(d.status, 'encerrado-falta');
  assert.deepEqual(puro(d.faltas.map(f => [f.item, f.respondida === true, f.r === d.rev])), [['SEG-01', false, false], ['REG-01', true, true]]);
});

test('M3: seq só inteiro seguro a partir de zero', () => {
  const d = novo(); for (const seq of [undefined, null, -1, 1.5, '3', NaN, Infinity, 1e300]) nega(d, resp('P1', 'MET-02', 'ok', { seq }), 'invalido'); certo(d, resp('P1', 'MET-02', 'ok', { seq: 0 }));
});

test('M4: quem não está no cadastro nem no turno não confere', () => {
  const d = certo(novo(), resp('P1', 'GMP-01', 'ok')), e = conferir('FANTASMA', d, 'P1', ['GMP-01']); nega(d, e, 'sem-permissao'); nega(d, { ...e, porId: 'p1' }, 'sem-permissao'); certo(d, e, { gente: null });
  certo(d, conferir('P2', d, 'P1', ['GMP-01']), { gente: GENTE.filter(g => g.id !== 'P2') });
});

test('M5: item que divergiu depois de visto não derruba o lote', () => {
  let d = novo(); for (const i of ['GMP-01', 'GMP-02']) d = certo(d, resp('P1', i, 'ok')); const lote = conferir('P2', d, 'P1', ['GMP-01', 'GMP-02']); d = certo(d, resp('L1', 'GMP-02', 'nok'));
  const r = passo(d, lote); assert.equal(r.resultado.ok, true); assert.deepEqual(puro(r.resultado.desatualizados), ['GMP-02']); assert.deepEqual(puro(r.doc.conferencias[0].itens), ['GMP-01']); nega(d, conferir('P2', d, 'P1', ['GMP-01', 'GMP-02']), 'divergente');
});

test('M6: mesmo id com outro conteúdo é conflito; regras mais novas devolvem versao', () => {
  const e = resp('P1', 'MET-02', 'nok', { foto: ['ft-1'] }), d = certo(novo(), e); for (const x of [{ obs: 'outra' }, { foto: ['ft-2'] }, { foto: [] }, { semFoto: 'outro' }]) nega(d, { ...e, ...x }, 'conflito'); assert.equal(passo(d, e).resultado.repetido, true);
  nega({ ...puro(d), regras: 2 }, e, 'versao'); assert.equal(R.validarEnvio({ ...puro(novo()), regras: 2 }, { agora: T0, gente: GENTE }).erro, 'versao');
});

test('N2: quem respondeu fora do cadastro não conta como conferente nem segura a conclusão', () => {
  const extra = GENTE.concat({ id: 'SAIU', t: '3', p: 'OPER', enviar: false });
  let d = responderTudo(novo({ pessoas: ['P1'] }, [{ eq: 'KALLFASS', nivel: 1 }])); assert.equal(R.podeConferir(d, 'SAIU').pode, true, 'sem resposta fora do cadastro nada muda');
  const comum = certo(d, resp('SAIU', 'SEG-01', 'ok'), { gente: extra }); assert.equal(R.podeConferir(comum, 'SAIU').pode, true); assert.equal(R.podeConcluir(comum, { linhaToda: true }).erro, 'falta-conferir', 'no cadastro ela pode conferir');
  d = certo(d, resp('SAIU', 'SEG-01', 'ok')); assert.equal(d.respostas.at(-1).foraCadastro, true);
  const q = R.podeConferir(d, 'SAIU'); assert.equal(q.pode, false); assert.deepEqual(puro(q.pessoas), []); assert.ok(q.pendentes.length, 'o que falta conferir continua à vista'); assert.equal(R.podeConferir(d, 'P2').pode, true);
  const p = R.podeConcluir(d, { linhaToda: true }); assert.equal(p.ok, true, p.erro); assert.equal(p.status, 'aguardando-conferencia');
});

/* Entrega 13 · cronômetro: só campos novos e opcionais (crono no documento, med na resposta). Sem eles nada muda */
const MED = { s: 120, de: '2026-12-24T01:55:00.000Z', ate: '2026-12-24T01:58:00.000Z', pausas: [{ de: '2026-12-24T01:56:00.000Z', ate: '2026-12-24T01:57:00.000Z', motivo: 'Refeição' }] };
const comCrono = (x = {}) => novo({ crono: { por: 'atividade', ordem: 'seq' }, ...x });

test('cronômetro: documento sem ele fica idêntico; escolha conhecida é guardada e a desconhecida, descartada', () => {
  assert.equal('crono' in novo(), false); assert.equal('crono' in novo({ crono: { por: 'semana' } }), false); assert.equal(R.tempos(novo()), null, 'sem cronômetro não há tempo a mostrar');
  assert.deepEqual(puro(comCrono().crono), { por: 'atividade', ordem: 'seq' });
  assert.deepEqual(puro(novo({ crono: { por: 'total', ordem: 'livre', outro: 1 } }).crono), { por: 'total', ordem: 'livre' });
  const d = comCrono(), c = puro(d); delete c.crono; assert.deepEqual(c, puro(novo()), 'só o campo novo muda');
});

test('cronômetro: a medida entra na resposta; a inválida sai e a resposta vale; nunca zero', () => {
  let d = certo(comCrono(), resp('P1', 'MET-02', 'ok', { med: { ...MED, extra: 1 } })); assert.deepEqual(puro(d.respostas[0].med), MED);
  for (const med of [{ ...MED, s: 0 }, { ...MED, s: -3 }, { ...MED, s: 1.5 }, { ...MED, s: '120' }, { ...MED, s: 86401 }, { ...MED, s: 900 }, { ...MED, de: '' }, { ...MED, ate: MED.de }, null, 5, []]) {
    const x = certo(comCrono(), resp('P1', 'MET-02', 'ok', { med })); assert.equal('med' in x.respostas[0], false, JSON.stringify(med)); assert.equal(x.respostas[0].v, 'ok');
    assert.deepEqual(puro(R.tempos(x).porItem), {}); assert.equal(R.tempos(x).s, null, 'sem medida é ausência'); }
  const muitas = certo(comCrono(), resp('P1', 'MET-02', 'ok', { med: { ...MED, pausas: Array.from({ length: 65 }, () => MED.pausas[0]).concat({ de: 'ontem', ate: 'hoje' }) } })); assert.equal(muitas.respostas[0].med.pausas.length, 60);
});

test('cronômetro: a medida não muda o resultado, o reenvio nem as contas', () => {
  const sem = { ...resp('P1', 'MET-02', 'ok'), id: 'ev-fixo', seq: 1 }, com = { ...sem, med: MED }, a = certo(comCrono(), sem), b = certo(comCrono(), com);
  assert.deepEqual(puro(R.situacao(b)), puro(R.situacao(a))); const r = passo(b, com); assert.equal(r.resultado.repetido, true); assert.equal(r.mudou, false);
  assert.deepEqual(puro(R.juntar(comCrono(), R.mudancas(b, 1))), puro(b), 'a cópia local recebe a medida');
});

test('cronômetro: duas pessoas, N/A, correção sem cronômetro e volta ao item', () => {
  let d = comCrono(); const m = s => ({ s, de: MED.de, ate: MED.ate, pausas: [] });
  d = certo(d, resp('P1', 'MET-02', 'ok', { med: m(100) })); d = certo(d, resp('P2', 'MET-02', 'ok', { med: m(40) })); d = certo(d, resp('P2', 'SEG-01', 'na', { med: m(10) })); d = certo(d, resp('P1', 'SEG-02', 'ok'));
  let t = puro(R.tempos(d)); assert.deepEqual(Object.fromEntries(Object.entries(t.porItem).map(([k, L]) => [k, L.map(({ porId, s, v }) => ({ porId, s, v }))])), { 'SEG-01': [{ porId: 'P2', s: 10, v: 'na' }], 'MET-02': [{ porId: 'P1', s: 100, v: 'ok' }, { porId: 'P2', s: 40, v: 'ok' }] });
  assert.deepEqual(t.pessoas.sort((a, b) => a.porId < b.porId ? -1 : 1), [{ porId: 'P1', s: 100, n: 1, previstoMin: 20 }, { porId: 'P2', s: 50, n: 2, previstoMin: 20 }]); assert.equal(t.s, 150); assert.equal(t.n, 2); assert.equal(t.de, todos(d).length);
  d = certo(d, resp('P1', 'MET-02', 'nok')); assert.equal(puro(R.tempos(d)).porItem['MET-02'].find(x => x.porId === 'P1').s, 100, 'corrigida sem cronômetro: fica a medida anterior');
  d = certo(d, resp('P1', 'MET-02', 'ok', { obs: 'refeito', med: m(150) })); assert.equal(puro(R.tempos(d)).porItem['MET-02'].find(x => x.porId === 'P1').s, 150);
});

test('cronômetro: confirmar o tempo vale também no concluído, repete sem erro e nunca muda resposta nem conferência', () => {
  const alta = { s: 7200, de: '2026-12-24T00:00:00.000Z', ate: '2026-12-24T02:00:00.000Z', pausas: [] }, r = resp('P1', 'MET-02', 'ok', { med: { ...alta, conferir: 'qualquer' } }); let d = certo(comCrono(), r); assert.equal(d.respostas[0].med.conferir, 'alto');
  assert.equal(certo(comCrono(), resp('P1', 'MET-02', 'ok', { med: { ...MED, conferir: 'alto' } })).respostas[0].med.conferir, undefined, 'quem decide é a regra'); assert.equal(certo(comCrono(), resp('P1', 'MET-02', 'ok', { med: { ...MED, conferir: 'relogio' } })).respostas[0].med.conferir, 'relogio');
  const e = { id: 'ev-conf', acao: 'responder', porId: 'P2', aparelho: 'ap-P2', seq: 9001, item: 'MET-02', confirma: r.id }; assert.equal(passo(d, { ...e, item: 'SEG-01' }).resultado.erro, 'item'); assert.equal(passo(d, { ...e, confirma: 'ev-nao' }).resultado.erro, 'item');
  const fechado = { ...puro(d), status: 'concluido' }; for (const x of [d, fechado]) { const q = passo(x, e); assert.equal(q.resultado.ok, true); assert.equal(R.tempos(q.doc).s, 7200); assert.deepEqual(puro(q.doc.respostas), puro(x.respostas)); assert.deepEqual(puro(R.situacao(q.doc)), puro(R.situacao(x))); assert.equal(passo(q.doc, e).resultado.repetido, true); const z = passo(q.doc, { ...e, id: 'ev-conf-2', seq: 9002 }); assert.equal(z.resultado.semEfeito, true); assert.equal(z.mudou, false); assert.deepEqual(puro(R.juntar(x, R.mudancas(q.doc, x.rev))), puro(q.doc), 'a cópia local recebe'); }
  assert.equal(passo({ ...puro(d), status: 'cancelado' }, e).resultado.erro, 'cancelado');
});

/* CHK-PEDIDOS: só no documento com pedir */
test('pedidos: sem a chave, o documento e a resposta ficam como sempre', () => {
  for (const x of [{}, { pedir: false }, { pedir: 'true' }, { pedir: 1 }]) { let d = novo(x); assert.equal('pedir' in d, false); d = certo(d, resp('P1', 'MET-02', 'nok', { pede: 'os' })); assert.equal('pedidos' in d, false); assert.equal('pede' in d.respostas[0], false); }
});
test('pedidos: um por pergunta e tipo; corrigir, resolver ou tirar o pedido tira; ação e OS convivem', () => {
  const P = d => puro(d.pedidos || []).map(p => [p.item, p.tipo, p.porId]); let d = novo({ pedir: true }); assert.equal(d.pedir, true); assert.equal('pedidos' in d, false);
  const e1 = resp('P1', 'MET-02', 'nok', { pede: 'os' }); d = certo(d, e1); assert.deepEqual(puro(d.pedidos), [{ item: 'MET-02', tipo: 'os', porId: 'P1', em: T0 }]);
  const re = passo(d, e1); assert.equal(re.mudou, false); assert.equal(re.resultado.repetido, true); nega(d, { ...e1, pede: 'acao' }, 'conflito');
  d = certo(d, resp('P2', 'MET-02', 'nok', { pede: 'os' })); assert.deepEqual(P(d), [['MET-02', 'os', 'P1']]);
  d = certo(d, resp('P2', 'MET-02', 'nok', { pede: 'acao' })); assert.deepEqual(P(d), [['MET-02', 'os', 'P1'], ['MET-02', 'acao', 'P2']]);
  d = certo(d, resp('P1', 'MET-02', 'nok')); assert.deepEqual(P(d), [['MET-02', 'acao', 'P2']]);
  d = certo(d, resp('P1', 'MET-02', 'ok', { obs: 'apertei' })); assert.deepEqual(P(d), [['MET-02', 'acao', 'P2']], 'divergente: o pedido espera a decisão');
  const res = (v, x) => certo(d, ev('resolver', 'P1', { item: 'MET-02', v, obs: 'visto', vistos: vistos(d, 'MET-02'), ...x })); assert.deepEqual(P(res('nok')), [['MET-02', 'acao', 'P2']]); assert.deepEqual(puro(res('ok').pedidos), []);
  d = certo(d, resp('P2', 'MET-02', 'ok', { obs: 'certo', pede: 'os' })); assert.deepEqual(puro(d.pedidos), []); assert.equal('pede' in d.respostas.at(-1), false); d = certo(d, resp('P1', 'SEG-01', 'nok', { pede: 'outra' })); assert.deepEqual(puro(d.pedidos), []);
  const antes = puro(d); d = certo(d, resp('P2', 'SEG-01', 'nok', { pede: 'os' })); assert.deepEqual(P(R.juntar(antes, puro(R.mudancas(d, antes.rev)))), P(d), 'o celular recebe a lista de hoje');
});
test('pedidos: o NOK que chega depois da conclusão ainda pede; o de checklist cancelado não', () => {
  let d = conferirTudo(responderTudo(novo({ pedir: true })), 'P2'); d = certo(d, ev('concluir', 'P1', { linhaToda: true })); d = certo(d, resp('P2', 'MET-02', 'nok', { pede: 'os' })); assert.deepEqual(puro(d.pedidos).map(p => [p.item, p.tipo]), [['MET-02', 'os']]);
  let c = certo(novo({ pedir: true }), ev('editar', 'L1', { base: 1, cancelar: true, motivo: 'engano' })); c = certo(c, resp('P2', 'MET-02', 'nok', { pede: 'os' })); assert.deepEqual(puro(c.pedidos || []), []);
});
