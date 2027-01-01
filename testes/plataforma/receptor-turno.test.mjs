// Receptor do Drive v7 (23/12/2026): checklist por turno em Checklist/turno (ações chk*). Apps Script simulado em memória, dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import helpers from '../../scripts/html.cjs';
import { copiaNoReceptor, comRegras } from '../../scripts/receptor-regras.mjs';
const req = createRequire(import.meta.url), { receptor, semV9 } = req('../receptor-sim.cjs'), { rodar, PEDIDOS } = req('./receptor-v6-pedidos.cjs');

const P = { TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x' }, T0 = Date.parse('2026-12-24T02:00:00Z'), iso = ms => new Date(ms).toISOString();
const BASE = ['SEG-01', 'SEG-02', 'SEG-03', 'GMP-01', 'GMP-02', 'GMP-03', 'GMP-04', 'GMP-05', 'REG-01'], TURNO = 'Checklist/turno/', ID = 'chk-1';
const GENTE = [...['P1', 'P2', 'P3', 'P4', 'P5', 'P6'].map(id => ({ id, t: '3', p: 'OPER', enviar: false })), { id: 'L1', t: '3', p: 'LID', enviar: true }, { id: 'L2', t: '3', p: 'LID', enviar: true }];
const it = (id, x = {}) => ({ id, cat: id.slice(0, 3), o: 'Atividade ' + id, crit: 'Limpo', min: 5, nivel: 1, gmp: false, equip: 'METRO', pessoas: 1, ...x });
const documento = (x = {}) => ({ a: 'linha-checklist', v: 1, id: ID, nome: 'Metro do turno', dia: '2026-12-23', turno: '3', prazo: '2026-12-24T05:00:00-03:00', modo: 'livre', criadoPorId: 'L1', criadoEm: iso(T0), pessoas: ['P1', 'P2'],
  lista: [...BASE.map(i => it(i, { equip: 'GERAL' })), it('MET-01'), it('MET-02', { gmp: true })], cl: [], avulsas: [{ id: 'av-1', texto: 'Porta fechada?', tipo: 'oknok' }], ...x });
let n = 0;
const ev = (x = {}) => ({ id: 'ev-' + (++n), em: iso(T0), seq: n, ...x });
// receptor com cadastro publicado; pede(acao, chk, porId, extra) manda como o celular
function novo({ cadastro = true, enviado = false, fonte } = {}) {
  const R = receptor(P, { agora: T0, fonte }), pede = (acao, chk, porId = 'L1', x = {}) => R.post({ token: 'grava', acao, aparelho: 'ap-' + porId, porId, enviadoEm: iso(R.sim.agora), chk, ...x });
  if (cadastro) certo(pede('chkCadastro', { cadastro: { rev: 3, geradoEm: iso(T0 - 1000), gente: GENTE } }));
  if (enviado) certo(pede('chkEnviar', { documento: documento() }));
  return { ...R, pede, doc: (id = ID) => R.json(TURNO + id + '.json'), indice: () => R.json(TURNO + 'indice.json') };
}
function certo(r, m) { assert.equal(r.ok, true, (m || '') + ' ' + JSON.stringify(r)); assert.equal(r.v, 9); assert.ok(r.agora); return r; }
function nega(r, erro, m) { assert.equal(r.ok, false, m); assert.equal(r.erro, erro, m || JSON.stringify(r)); return r; }
const responde = (R, porId, item, v = 'ok', x = {}) => R.pede('chkResponder', { id: ID, eventos: [ev({ item, v, ...(v === 'nok' ? { obs: 'vazando', semFoto: 'sem câmera' } : {}), ...x })] }, porId);
const PERG = [...BASE.filter(i => i !== 'GMP-05'), 'MET-01', 'MET-02', 'av-1'];
const ACOES = ['chkEnviar', 'chkLista', 'chkLer', 'chkResponder', 'chkGrupo', 'chkResolver', 'chkConferir', 'chkConcluir', 'chkEditar', 'chkFoto', 'chkModelos', 'chkCadastro'];
const jpg = (tam = 64) => { const b = Buffer.alloc(tam, 7); b.set([0xff, 0xd8, 0xff, 0xe0]); return b.toString('base64'); };

test('regras: a cópia no receptor é igual ao bloco celular/turno-regras; divergência é acusada', () => {
  const gs = readFileSync(new URL('../../CELULAR/receptor-drive.gs', import.meta.url), 'utf8'), bloco = helpers.load().text('celular/turno-regras');
  assert.equal(copiaNoReceptor(gs), bloco.trim(), 'rode node scripts/receptor-regras.mjs');
  assert.equal(comRegras(gs, bloco), gs); assert.notEqual(comRegras(gs, bloco + '\n// mudou $& $1'), gs); assert.ok(comRegras(gs, bloco + '\n// mudou $& $1').includes('// mudou $& $1'));
  assert.throws(() => copiaNoReceptor('sem marcador'), /TURNO_REGRAS/);
  assert.equal(spawnSync(process.execPath, ['scripts/receptor-regras.mjs', '--verificar'], { cwd: helpers.ROOT }).status, 0);
});

test('ações da v6: mesma resposta e mesmo Drive em 7 configurações; só muda v, listar ganha bytes com o TOKEN e o GET ganha chk, cadastro, aviso, acesso e registros', () => {
  const antes = req('../amostras/receptor-v6.json'), depois = rodar();
  for (const c of Object.keys(antes)) {
    const { chk, cadastro, aviso, avisoPub, acesso, acessoPronto, registros, juntar, publicar, ...get } = depois[c].get; assert.deepEqual([acesso, acessoPronto, registros, juntar, publicar], [true, false, true, true, true]); assert.equal(aviso, true); assert.equal(avisoPub, undefined); assert.equal(chk, true); assert.equal(cadastro, true); assert.deepEqual({ ...get, v: 6 }, antes[c].get, c);
    antes[c].respostas.forEach((r, i) => { const d = depois[c].respostas[i]; if (d.arquivos && PEDIDOS[i].token === 'grava') for (const a of d.arquivos) { assert.ok(Number.isInteger(a.bytes)); delete a.bytes; } assert.deepEqual(semV9('v' in d ? { ...d, v: d.v === 9 ? 6 : d.v } : d), r, c + ' pedido ' + i); });
    assert.deepEqual(semV9(depois[c].drive), antes[c].drive, c + ' Drive');
  }
});

test('token: leitura e token errado são recusados em todas as ações, sem gravar; uma leitura de propriedades por pedido', () => {
  const R = receptor(P, { agora: T0 });
  for (const acao of ACOES) {
    nega(R.post({ token: 'le', acao, porId: 'L1', chk: { documento: documento() } }), 'leitura-apenas', acao);
    for (const token of ['errado', '', undefined]) nega(R.post({ token, acao, porId: 'L1', chk: { documento: documento() } }), 'token', acao);
  }
  assert.equal(R.raiz.pastas.length, 0); assert.equal(R.sim.uso.trava, 0);
  const Q = novo({ enviado: true }); Object.assign(Q.sim.uso, { propriedade: 0, propriedades: 0 }); Q.pede('chkLer', { id: ID, rev: 1 }); assert.deepEqual([Q.sim.uso.propriedade, Q.sim.uso.propriedades], [0, 1]);
  nega(receptor({ TOKEN: 'grava' }).post({ token: 'grava', acao: 'chkLista', chk: {} }), 'config');
});

test('ação chk desconhecida ou sem chk não grava arquivo', () => {
  const R = novo(), total = R.sim.gravacoes.length;
  for (const acao of ['chkNova', 'chk', 'CHKENVIAR', 'chkenviar', ' chkEnviar', 'chk_x', 'chkConstructor']) nega(R.pede(acao, {}, 'L1', { nome: 'a.json', conteudo: '{}' }), 'invalido', acao);
  for (const chk of [undefined, null, 'x', []]) for (const acao of ACOES) nega(R.pede(acao, chk, 'L1', { nome: 'a.json', conteudo: '{}' }), 'invalido', acao);
  assert.equal(R.sim.gravacoes.length, total); assert.equal(R.arquivo('a.json'), null);
});

test('rota genérica não grava nem apaga o que é do checklist por turno', () => {
  const R = novo({ enviado: true }), foto = R.sim.gravacoes.length, item = { k: 'mm', id: 'x', apagado: true };
  for (const [sub, nome] of [['Checklist/turno', ID + '.json'], ['checklist/TURNO', 'x.json'], [' Checklist / turno ', 'x.json'], [['Checklist', 'turno', ID], 'f.jpg'], ['//Checklist//turno/a/b/c', 'x.json'], ['Checklist', 'cadastro.json'], ['CHECKLIST', 'Cadastro.JSON'], ['Checklist', ' modelos-turno.json '], ['Checklist/', 'MODELOS-TURNO.json']])
    for (const x of [{ conteudo: '{}' }, { conteudo: jpg(), b64: true }, { item }, { conteudo: '{"mm":[{}]}', item: { k: 'mm', id: 'x', dia: '2026-12-23' } }]) nega(R.post({ token: 'grava', sub, nome, ...x }), 'reservado', JSON.stringify([sub, nome]));
  assert.equal(R.sim.gravacoes.length, foto); assert.ok(R.arquivo(TURNO + ID + '.json'));
  assert.equal(R.post({ token: 'grava', sub: 'Checklist', nome: 'proposta-1.json', conteudo: '{}' }).ok, true, 'propostas seguem iguais');
  assert.equal(R.post({ token: 'le', acao: 'ler', sub: 'Checklist/turno', nome: ID + '.json' }).erro, 'token', 'token de leitura não lê checklist');
});

test('chkCadastro: guarda só ids, turno, perfil e enviar; recusa o mais antigo', () => {
  const R = novo({ cadastro: false }), cad = (geradoEm, gente, rev = 1) => R.pede('chkCadastro', { cadastro: { rev, geradoEm, gente, nome: 'x', extra: 1 } });
  certo(cad(iso(T0), [{ id: 'L1', t: '1', p: 'LID', enviar: true, n: 'Fulana Fictícia', nome: 'Fulana', email: 'fulana@exemplo.test' }, { id: 9002, t: 'a@b.c', p: 'OPER', enviar: 'sim' }]));
  assert.deepEqual(R.json('Checklist/cadastro.json'), { a: 'linha-checklist-cadastro', v: 1, rev: 1, geradoEm: iso(T0), recebidoEm: iso(T0), gente: [{ id: 'L1', t: '1', p: 'LID', enviar: true }, { id: '9002', t: '', p: 'OPER', enviar: false }] });
  assert.equal(nega(cad(iso(T0 - 1), GENTE), 'conflito').geradoEm, iso(T0));
  const g = R.sim.gravacoes.length; assert.equal(certo(R.pede('chkCadastro', { cadastro: { rev: 1, geradoEm: iso(T0), gente: R.json('Checklist/cadastro.json').gente } })).repetido, true); assert.equal(R.sim.gravacoes.length, g);
  for (const c of [{}, { rev: 1, geradoEm: 'ontem', gente: GENTE }, { rev: 1, geradoEm: iso(T0), gente: [] }, { rev: 'x', geradoEm: iso(T0), gente: GENTE }, { rev: 1, geradoEm: iso(T0), gente: [{ id: '' }] }, { rev: 1, geradoEm: iso(T0), gente: [{ id: 'a' }, { id: 'a' }] }, { rev: 1, geradoEm: iso(T0), gente: [{ id: 'a@b.c' }] }, { rev: 1, geradoEm: iso(T0 + 3 * 864e5), gente: GENTE }]) nega(R.pede('chkCadastro', { cadastro: c }), 'invalido', JSON.stringify(c));
  R.arquivo('Checklist/cadastro.json').c = '{quebrado'; nega(R.pede('chkEnviar', { documento: documento() }), 'ilegivel', 'cadastro ilegível não libera nem vira sem cadastro');
  certo(cad(iso(T0 - 5000), GENTE), 'o cadastro é derivado: publicar de novo conserta'); assert.equal(R.json('Checklist/cadastro.json').gente.length, GENTE.length); certo(R.pede('chkEnviar', { documento: documento() }));
});

test('chkEnviar: grava documento e índice; permissão, id, um por dia e turno', () => {
  nega(novo({ cadastro: false }).pede('chkEnviar', { documento: documento() }), 'sem-cadastro');
  const R = novo(); nega(R.pede('chkEnviar', { documento: documento({ criadoPorId: 'P1' }) }, 'P1'), 'sem-permissao'); nega(R.pede('chkEnviar', { documento: documento() }, 'L2'), 'invalido', 'autor diferente de quem envia');
  for (const id of ['a/b', 'ab', '', null, 'x'.repeat(41), 'indice', 'INDICE', '__proto__', '...', '.ab', '-ab', '_ab']) nega(R.pede('chkEnviar', { documento: documento({ id }) }), 'invalido', String(id));
  nega(R.pede('chkEnviar', { documento: documento({ lista: [] }) }), 'base-fixa'); nega(R.pede('chkEnviar', { documento: documento({ extra: 'x'.repeat(1100000) }) }), 'grande'); assert.equal(R.pasta('Checklist/turno'), null, 'recusado não cria pasta');
  const r = certo(R.pede('chkEnviar', { documento: documento() })); assert.deepEqual([r.id, r.rev, r.status], [ID, 1, 'aberto']); assert.equal(R.doc().lista.length, 11);
  assert.deepEqual(R.indice().itens[ID], { id: ID, nome: 'Metro do turno', dia: '2026-12-23', turno: '3', prazo: '2026-12-24T05:00:00-03:00', modo: 'livre', status: 'aberto', pessoas: ['P1', 'P2'], criadoPorId: 'L1', concluidaPorId: '', concluidaEm: '' });
  assert.equal(nega(R.pede('chkEnviar', { documento: documento({ id: 'chk-2', criadoPorId: 'L2' }) }, 'L2'), 'ja-existe').id, ID); assert.equal(R.doc('chk-2'), null);
  certo(R.pede('chkEnviar', { documento: documento({ id: 'chk-3', turno: '1' }) }));
  certo(R.pede('chkEditar', { id: ID, evento: ev({ base: 1, cancelar: true, motivo: 'errei' }) })); assert.equal(R.indice().itens[ID].status, 'cancelado');
  certo(R.pede('chkEnviar', { documento: documento({ id: 'chk-2', criadoPorId: 'L2' }) }, 'L2'), 'cancelado não conta');
});

test('chkEnviar repetido: compara com o que foi enviado, mesmo depois de respondido e editado', () => {
  const R = novo({ enviado: true }); certo(responde(R, 'P1', 'MET-01')); certo(R.pede('chkEditar', { id: ID, evento: ev({ base: 2, nome: 'Outro nome' }) }));
  const antes = R.arquivo(TURNO + ID + '.json').c, inverso = Object.fromEntries(Object.entries(documento()).reverse());
  for (const d of [documento(), inverso]) { const r = certo(R.pede('chkEnviar', { documento: d })); assert.equal(r.repetido, true); assert.equal(r.rev, 3); }
  nega(R.pede('chkEnviar', { documento: documento({ nome: 'Outro nome' }) }), 'conflito'); assert.equal(R.arquivo(TURNO + ID + '.json').c, antes);
  certo(R.pede('chkCadastro', { cadastro: { rev: 4, geradoEm: iso(T0), gente: GENTE.filter(g => g.id !== 'L1') } })); assert.equal(certo(R.pede('chkEnviar', { documento: documento() })).repetido, true, 'reenvio vale mesmo sem a permissão de agora');
});

test('chkResponder: resultado por evento, autor original, repetido não soma rev, limite de 50', () => {
  const R = novo({ enviado: true }), a = ev({ item: 'MET-01', v: 'ok' }), b = ev({ item: 'MET-02', v: 'nok' }), c = ev({ item: 'av-1', v: 'ok', porId: 'P2', aparelho: 'outro' });
  const r = certo(R.pede('chkResponder', { id: ID, eventos: [a, b, c] }, 'P1')); assert.deepEqual(r.resultados.map(x => [x.id, x.ok, x.erro]), [[a.id, true, undefined], [b.id, false, 'obs'], [c.id, true, undefined]]); assert.equal(r.rev, 3); assert.equal(r.status, 'aberto');
  assert.deepEqual(R.doc().respostas.map(x => [x.porId, x.aparelho, x.recebidoEm]), [['P1', 'ap-P1', iso(T0)], ['P2', 'outro', iso(T0)]]);
  const g = R.sim.gravacoes.length, q = certo(R.pede('chkResponder', { id: ID, eventos: [a, c] }, 'P1')); assert.deepEqual(q.resultados.map(x => x.repetido), [true, true]); assert.equal(q.rev, 3); assert.equal(R.sim.gravacoes.length, g);
  assert.equal(certo(R.pede('chkResponder', { id: ID, eventos: [{ ...a, v: 'na' }] }, 'P1')).resultados[0].erro, 'conflito'); assert.equal(certo(R.pede('chkResponder', { id: ID, eventos: [ev({ acao: 'concluir', linhaToda: true })] }, 'P1')).resultados[0].erro, 'invalido', 'ação trocada');
  assert.equal(certo(R.pede('chkResponder', { id: ID, eventos: [null] }, 'P1')).resultados[0].erro, 'invalido');
  for (const eventos of [undefined, [], 'x', Array.from({ length: 51 }, () => a)]) nega(R.pede('chkResponder', { id: ID, eventos }, 'P1'), 'invalido');
  nega(R.pede('chkResponder', { id: 'nao-tem', eventos: [a] }), 'ausente'); nega(R.pede('chkResponder', { id: '../x', eventos: [a] }), 'invalido');
  // a hora de envio é a do pedido: tempo parado na fila não vira relógio errado
  certo(R.pede('chkResponder', { id: ID, eventos: [ev({ item: 'MET-01', v: 'ok', enviadoEm: iso(T0 - 36e5) })] }, 'P2')); assert.equal(R.doc().respostas.at(-1).enviadoEm, iso(T0));
});

test('grupo, resolver, conferir, concluir e editar: caminho certo, recusa das regras e repetição', () => {
  const R = novo({ enviado: true }), ler = () => R.pede('chkLer', { id: ID, rev: 0 }).doc, um = (acao, e, porId) => R.pede(acao, { id: ID, evento: ev(e) }, porId);
  for (const acao of ['chkGrupo', 'chkResolver', 'chkConferir', 'chkConcluir', 'chkEditar']) { nega(R.pede(acao, { id: ID }), 'invalido'); nega(R.pede(acao, { id: 'nao-tem', evento: ev() }), 'ausente'); }
  certo(um('chkGrupo', { grupo: 'g2' }, 'P1')); assert.deepEqual(R.doc().grupos[1].porIds, ['P1']); nega(um('chkGrupo', { grupo: 'g9' }, 'P1'), 'item');
  for (const i of PERG) certo(responde(R, 'P1', i)); certo(responde(R, 'P2', 'MET-01', 'nok'));
  nega(um('chkResolver', { item: 'MET-01', v: 'ok', obs: 'ajustado' }, 'P2'), 'invalido', 'sem vistos'); nega(um('chkResolver', { item: 'MET-01', v: 'ok', obs: 'ajustado', vistos: ['x'] }, 'P2'), 'desatualizado');
  const vistos = i => ler().respostas.filter(x => x.item === i).map(x => x.id); certo(um('chkResolver', { item: 'MET-01', v: 'ok', obs: 'ajustado', vistos: vistos('MET-01') }, 'P2')); nega(um('chkResolver', { item: 'MET-02', v: 'ok', vistos: [] }, 'P2'), 'sem-divergencia');
  nega(um('chkConferir', { deId: 'P1', itens: ['MET-02'] }, 'P2'), 'invalido', 'sem vistos'); nega(um('chkConferir', { deId: 'P1', itens: ['MET-02'], vistos: { 'MET-02': vistos('MET-02') } }, 'P1'), 'propria-resposta');
  assert.deepEqual(nega(um('chkConcluir', { linhaToda: true }, 'P2'), 'falta-conferir').resultado.conferir, ['MET-02']);
  certo(um('chkConferir', { deId: 'P1', itens: ['MET-02'], vistos: { 'MET-02': vistos('MET-02') } }, 'P2'));
  nega(um('chkEditar', { nome: 'Sem base' }), 'invalido'); nega(um('chkEditar', { base: 1, nome: 'Sem poder' }, 'P1'), 'sem-permissao'); certo(um('chkEditar', { base: 1, nome: 'Nome novo' })); nega(um('chkEditar', { base: 1, nome: 'Outro' }), 'conflito'); assert.equal(R.indice().itens[ID].nome, 'Nome novo');
  const fim = ev({ linhaToda: true }), r = certo(R.pede('chkConcluir', { id: ID, evento: fim }, 'P2')); assert.equal(r.status, 'concluido'); assert.equal(R.indice().itens[ID].status, 'concluido'); assert.equal(R.indice().itens[ID].concluidaPorId, 'P2');
  const rep = certo(R.pede('chkConcluir', { id: ID, evento: fim }, 'P2')); assert.equal(rep.resultado.repetido, true); assert.equal(rep.rev, r.rev);
  const x = nega(um('chkConcluir', { linhaToda: true }, 'P1'), 'ja-concluido'); assert.equal(x.resultado.porId, 'P2'); assert.equal(x.resultado.em, iso(T0));
  assert.equal(certo(responde(R, 'P1', 'MET-01', 'nok')).resultados[0].atrasada, true);
});

test('chkLer: revisão igual responde semMudanca sem trava e sem abrir o documento; senão só o que mudou', () => {
  const R = novo({ enviado: true }); certo(responde(R, 'P1', 'MET-01')); R.sim.uso.trava = 0;
  const arq = R.arquivo(TURNO + ID + '.json'), blob = arq.getBlob; arq.getBlob = () => { throw new Error('abriu o documento'); };
  const s = certo(R.pede('chkLer', { id: ID, rev: 2 }, 'P2')); assert.equal(s.semMudanca, true); assert.equal(s.doc, undefined); arq.getBlob = blob;
  R.sim.cache.clear(); assert.equal(certo(R.pede('chkLer', { id: ID, rev: 2 }, 'P2')).semMudanca, true, 'sem cache lê o arquivo'); assert.equal(R.sim.cache.size, 0, 'quem lê não escreve no cache');
  const m = certo(R.pede('chkLer', { id: ID, rev: 1 }, 'P2')); assert.equal(m.completo, false); assert.equal(m.doc.lista.length, 0); assert.equal(m.doc.respostas.length, 1); assert.equal(m.rev, 2);
  for (const rev of [0, undefined, 99, 'x']) { const t = certo(R.pede('chkLer', { id: ID, rev }, 'P2')); assert.equal(t.completo, true); assert.equal(t.doc.lista.length, 11); }
  nega(R.pede('chkLer', { id: 'nao-tem', rev: 0 }), 'ausente'); nega(R.pede('chkLer', { id: 'a/b' }), 'invalido'); assert.equal(R.sim.uso.trava, 0);
});

test('falha do Drive ou da trava devolve erro e o reenvio com o mesmo id completa, sem revisão velha no cache', () => {
  const R = novo(), falha = f => { R.sim.falha = f && ((op, nome) => { if (f(nome)) throw new Error('Drive fora'); }); }, tenta = r => assert.equal(nega(r, 'falha').tentar, true);
  falha(x => x === ID + '.json'); tenta(R.pede('chkEnviar', { documento: documento() })); assert.equal(R.doc(), null);
  falha(x => x === 'indice.json'); tenta(R.pede('chkEnviar', { documento: documento() })); assert.ok(R.doc());
  falha(null); assert.equal(nega(R.pede('chkEnviar', { documento: documento({ id: 'chk-2' }) }), 'ja-existe').id, ID, 'documento fora do índice ainda conta');
  assert.equal(certo(R.pede('chkEnviar', { documento: documento() })).repetido, true); assert.ok(R.indice().itens[ID]);
  const e = ev({ item: 'MET-01', v: 'ok' }), manda = () => R.pede('chkResponder', { id: ID, eventos: [e] }, 'P1');
  falha(() => true); tenta(manda()); assert.equal(R.doc().respostas.length, 0); falha(null); assert.equal(certo(R.pede('chkLer', { id: ID, rev: 1 })).semMudanca, true); certo(manda()); assert.equal(certo(manda()).resultados[0].repetido, true); assert.equal(R.doc().respostas.length, 1); assert.equal(R.doc().rev, 2);
  // status mudou, índice falhou e o cache se perdeu: o reenvio acerta o índice
  const c = ev({ base: 2, cancelar: true }), cancela = () => R.pede('chkEditar', { id: ID, evento: c }); falha(x => x === 'indice.json'); tenta(cancela()); R.sim.cache.clear(); falha(null); assert.equal(R.indice().itens[ID].status, 'aberto'); certo(cancela()); assert.equal(R.indice().itens[ID].status, 'cancelado');
  R.sim.travaOcupada = true; const g = R.sim.gravacoes.length; assert.equal(nega(manda(), 'ocupado').tentar, true); assert.equal(R.sim.gravacoes.length, g);
  assert.ok(R.sim.gravacoes.every(x => x.comTrava), 'toda gravação do checklist é sob a trava');
});

test('documento ilegível, de outro formato ou vazio nunca é recriado', () => {
  for (const c of ['{quebrado', '', 'null', '[]', '{"a":"outro"}', JSON.stringify({ ...documento({ id: 'outro' }), rev: 1 })]) {
    const R = novo({ enviado: true }), arq = R.arquivo(TURNO + ID + '.json'); arq.c = c; R.sim.cache.clear();
    nega(R.pede('chkEnviar', { documento: documento() }), 'ilegivel'); nega(responde(R, 'P1', 'MET-01'), 'ilegivel'); nega(R.pede('chkConcluir', { id: ID, evento: ev() }), 'ilegivel'); nega(R.pede('chkLer', { id: ID, rev: 0 }), 'ilegivel');
    assert.equal(nega(R.pede('chkEnviar', { documento: documento({ id: 'chk-2' }) }), 'ja-existe').id, ID, 'ilegível ainda ocupa o turno'); assert.equal(arq.c, c); assert.equal(R.pasta('Checklist/turno').arquivos.filter(a => a.nome === ID + '.json').length, 1);
  }
});

test('chkLista: abertos sempre, dias pedidos, filtro por pessoa, 60 dias; índice ausente ou ilegível é refeito dos documentos', () => {
  const R = novo(); assert.deepEqual(certo(R.pede('chkLista', { dias: 7 })).itens, []); assert.equal(R.pasta('Checklist/turno'), null, 'listar não cria pasta');
  R.sim.agora = Date.parse('2026-12-02T12:00:00Z'); certo(R.pede('chkEnviar', { documento: documento({ id: 'velho', dia: '2026-12-01' }) })); certo(R.pede('chkEnviar', { documento: documento({ id: 'vencido', dia: '2026-12-02' }) })); certo(R.pede('chkEditar', { id: 'velho', evento: ev({ base: 1, cancelar: true }) })); R.sim.agora = T0; certo(R.pede('chkEnviar', { documento: documento({ pessoas: ['P3'] }) }));
  const ids = (x, porId) => certo(R.pede('chkLista', x, porId)).itens.map(i => i.id);
  R.sim.uso.trava = 0; assert.deepEqual(ids({ dias: 7 }), [ID, 'vencido'], 'cancelado antigo sai, aberto antigo fica'); assert.deepEqual(ids({ dias: 40 }), [ID, 'vencido', 'velho']); assert.deepEqual(ids({}), [ID, 'vencido']); assert.deepEqual(ids({ porId: 'P3' }), [ID]); assert.equal(R.sim.uso.trava, 0);
  const itens = R.indice().itens;
  for (const estraga of [a => a.setTrashed(true), a => { a.c = '{quebrado'; }, a => { a.c = '{"a":"outro"}'; }]) { estraga(R.arquivo(TURNO + 'indice.json')); assert.deepEqual(ids({ dias: 40 }), [ID, 'vencido', 'velho']); assert.deepEqual(R.indice().itens, itens); }
  R.arquivo(TURNO + 'vencido.json').c = '{quebrado'; R.arquivo(TURNO + 'indice.json').setTrashed(true); const r = certo(R.pede('chkLista', { dias: 40 })); assert.deepEqual(r.itens.map(i => i.id), [ID, 'velho']); assert.deepEqual(r.ilegiveis, ['vencido']);
  R.sim.agora += 61 * 864e5; certo(R.pede('chkEnviar', { documento: documento({ id: 'novo', dia: '2027-02-22', prazo: '2027-02-23T05:00:00-03:00' }) })); assert.deepEqual(Object.keys(R.indice().itens), ['novo']); assert.ok(R.doc(), 'o arquivo fica');
});

test('chkFoto: só imagem conferida pelos bytes, até 1,5 MB, com nome do receptor; repetida não duplica', () => {
  const R = novo({ enviado: true }), foto = x => R.pede('chkFoto', { id: ID, fotoId: 'f1', b64: jpg(), ...x }, 'P1');
  const r = certo(foto({ nome: '../../x.html', tipo: 'text/html' })); assert.equal(r.nome, 'f1.jpg'); assert.ok(R.arquivo(TURNO + ID + '/f1.jpg')); assert.equal(certo(foto()).repetido, true); nega(foto({ b64: jpg(90) }), 'conflito');
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]).toString('base64'), webp = Buffer.from('RIFF1234WEBPVP8 ').toString('base64'); assert.equal(certo(foto({ fotoId: 'f2', b64: png })).nome, 'f2.png'); assert.equal(certo(foto({ fotoId: 'f3', b64: webp })).nome, 'f3.webp');
  for (const b64 of [Buffer.from('<svg/>').toString('base64'), Buffer.from('%PDF-1.4').toString('base64'), Buffer.from('RIFF1234WAVE').toString('base64'), '', undefined, 'data:image/jpeg;base64,' + jpg(), '***', 5]) nega(foto({ fotoId: 'f4', b64 }), 'invalido', String(b64).slice(0, 20));
  for (const fotoId of ['../f', 'a/b', '', '.oculto', undefined, 'x'.repeat(61)]) nega(foto({ fotoId }), 'invalido'); nega(foto({ id: 'nao-tem' }), 'ausente'); nega(foto({ id: '../x' }), 'invalido');
  certo(foto({ fotoId: 'limite', b64: jpg(1.5 * 1024 * 1024) })); nega(foto({ fotoId: 'grande', b64: jpg(1.5 * 1024 * 1024 + 1) }), 'grande'); assert.equal(R.pasta(TURNO + ID).arquivos.length, 4); assert.equal(R.doc().rev, 1, 'foto não muda a revisão');
  const l = certo(R.pede('chkFoto', { id: ID, fotoId: 'f1', ler: true }, 'P2')); assert.equal(l.b64, jpg()); assert.equal(l.tipo, 'image/jpeg'); nega(R.pede('chkFoto', { id: ID, fotoId: 'nada', ler: true }), 'ausente');
  R.sim.falha = () => { throw new Error('Drive fora'); }; nega(foto({ fotoId: 'f9' }), 'falha'); R.sim.falha = null; certo(foto({ fotoId: 'f9' }));
});

test('chkModelos: guarda códigos, com revisão; um líder não muda nem apaga o modelo do outro', () => {
  const R = novo(), m = { id: 'mod-1', nome: 'Metro completo', modo: 'livre', celulas: [{ eq: 'METRO', nivel: 1, x: 1 }], tirar: ['MET-09'], ordem: ['MET-02', 'MET-01'], avulsas: [{ id: 'av-1', texto: 'Porta?', tipo: 'oknok' }], lista: [it('MET-01')], responsavel: 'Fulana' };
  const salva = (x = {}, porId = 'L1') => R.pede('chkModelos', { modelo: { ...m, ...x } }, porId), le = () => certo(R.pede('chkModelos', { ler: true }, 'P1'));
  assert.deepEqual(le().modelos, []); assert.equal(R.arquivo('Checklist/modelos-turno.json'), null); nega(salva({}, 'P1'), 'sem-permissao'); nega(novo({ cadastro: false }).pede('chkModelos', { modelo: m }), 'sem-cadastro');
  assert.equal(certo(salva()).modelo.rev, 1); assert.deepEqual(le().modelos, [{ id: 'mod-1', nome: 'Metro completo', modo: 'livre', celulas: [{ eq: 'METRO', nivel: 1 }], tirar: ['MET-09'], ordem: ['MET-02', 'MET-01'], avulsas: [{ id: 'av-1', texto: 'Porta?', tipo: 'oknok' }], porId: 'L1', rev: 1, em: iso(T0) }]);
  assert.equal(certo(salva()).repetido, true); nega(salva({ nome: 'Outro' }), 'conflito'); assert.equal(certo(salva({ nome: 'Outro', rev: 1 })).modelo.rev, 2); nega(salva({ nome: 'Terceiro', rev: 1 }), 'conflito');
  assert.equal(nega(salva({ nome: 'Do outro', rev: 2 }, 'L2'), 'sem-permissao').donoId, 'L1'); nega(R.pede('chkModelos', { apagar: 'mod-1', rev: 2 }, 'L2'), 'sem-permissao'); certo(salva({ id: 'mod-2' }, 'L2')); for (const id of ['...', '-ab']) nega(salva({ id }), 'invalido', id);
  for (const x of [{ id: 'a/b' }, { nome: 'ab' }, { modo: 'x' }, { celulas: [], avulsas: [] }, { celulas: [{ eq: '', nivel: 1 }] }, { celulas: [{ eq: 'A', nivel: 9 }] }, { avulsas: [{ id: 'a', texto: '', tipo: 'oknok' }] }, { tirar: 'x' }, { ordem: [{}] }]) nega(salva({ id: 'mod-3', ...x }), 'invalido', JSON.stringify(x));
  nega(R.pede('chkModelos', {}), 'invalido'); nega(R.pede('chkModelos', { apagar: 'mod-1', rev: 1 }), 'conflito'); certo(R.pede('chkModelos', { apagar: 'mod-1', rev: 2 })); assert.equal(certo(R.pede('chkModelos', { apagar: 'mod-1', rev: 2 })).repetido, true); assert.deepEqual(le().modelos.map(x => x.id), ['mod-2']);
  R.arquivo('Checklist/modelos-turno.json').c = '{x'; nega(salva(), 'ilegivel'); nega(R.pede('chkModelos', { ler: true }), 'ilegivel'); assert.equal(R.arquivo('Checklist/modelos-turno.json').c, '{x');
});

// ---- revisão de 23/12/2026 ----
const quebra = R => (alvo, op = null) => { R.sim.falha = alvo && ((o, nome) => { if (nome === alvo && (!op || o === op)) throw new Error('Drive fora'); }); };
test('revisão I1: índice que falhou e cache perdido não deixam abrir outro checklist no mesmo dia e turno', () => {
  const R = novo(), falha = quebra(R); certo(R.pede('chkEnviar', { documento: documento({ id: 'manha', turno: '1' }) }));
  falha('indice.json'); nega(R.pede('chkEnviar', { documento: documento() }), 'falha'); falha(null); R.sim.cache.clear(); assert.equal(R.indice().itens[ID], undefined);
  assert.equal(nega(R.pede('chkEnviar', { documento: documento({ id: 'chk-2', criadoPorId: 'L2' }) }, 'L2'), 'ja-existe').id, ID); assert.equal(R.doc('chk-2'), null);
  certo(R.pede('chkEnviar', { documento: documento({ id: 'chk-4', turno: '2' }) })); assert.deepEqual(Object.keys(R.indice().itens).sort(), [ID, 'chk-4', 'manha'].sort(), 'o esquecido volta ao índice');
});

test('revisão I2: evento que lança vira invalido só para ele; os bons entram', () => {
  const gs = readFileSync(new URL('../../CELULAR/receptor-drive.gs', import.meta.url), 'utf8'), alvo = 'function aplicar(doc, evento, op) {'; assert.equal(gs.split(alvo).length, 2);
  const R = novo({ enviado: true, fonte: gs.replace(alvo, alvo + " if (evento && evento.item === 'BOMBA') throw new TypeError('quebrou');") });
  const r = certo(R.pede('chkResponder', { id: ID, eventos: [ev({ item: 'MET-01', v: 'ok' }), ev({ item: 'BOMBA', v: 'ok' }), ev({ item: 'MET-02', v: 'ok', porId: { toString: 1, valueOf: 1 } }), ev({ item: 'av-1', v: 'ok' })] }, 'P1'));
  assert.deepEqual(r.resultados.map(x => x.erro || 'ok'), ['ok', 'invalido', 'invalido', 'ok']); assert.deepEqual(R.doc().respostas.map(x => x.item), ['MET-01', 'av-1']); assert.equal(r.rev, 3);
  nega(R.pede('chkGrupo', { id: ID, evento: ev({ item: 'BOMBA', grupo: 'g1' }) }, 'P1'), 'invalido');
});

test('revisão M1: se a revisão antiga não sai do cache, nada é gravado; ler e gravar o cache podem falhar', () => {
  const R = novo({ enviado: true }), g = R.sim.gravacoes.length; R.sim.falhaCache = op => { if (op === 'remove') throw new Error('cache fora'); };
  assert.equal(nega(responde(R, 'P1', 'MET-01'), 'falha').tentar, true); assert.equal(R.sim.gravacoes.length, g); assert.equal(R.doc().rev, 1);
  R.sim.falhaCache = op => { if (op !== 'remove') throw new Error('cache fora'); }; certo(responde(R, 'P1', 'MET-01')); assert.equal(certo(R.pede('chkLer', { id: ID, rev: 1 }, 'P2')).rev, 2);
  assert.match(readFileSync(new URL('../../CELULAR/receptor-drive.gs', import.meta.url), 'utf8'), /const CHK_CACHE_S = 300;/);
});

test('revisão M2: documento sem uma das listas é ilegível e fica como está', () => {
  for (const k of ['lista', 'cl', 'avulsas', 'tiradas', 'grupos', 'respostas', 'resolvidas', 'conferencias', 'atrasadas', 'faltas', 'passos', 'pessoas']) {
    const R = novo({ enviado: true }), arq = R.arquivo(TURNO + ID + '.json'), d = JSON.parse(arq.c); delete d[k]; arq.c = JSON.stringify(d); const antes = arq.c; R.sim.cache.clear();
    nega(R.pede('chkLer', { id: ID, rev: 0 }), 'ilegivel', k); nega(responde(R, 'P1', 'MET-01'), 'ilegivel', k); assert.equal(arq.c, antes);
  }
});

test('revisão M3: documento consertado sai de ilegiveis na edição e no reenvio', () => {
  for (const acerta of [R => R.pede('chkEditar', { id: ID, evento: ev({ base: 1, nome: 'Nome novo' }) }), R => R.pede('chkEnviar', { documento: documento() })]) {
    const R = novo({ enviado: true }), arq = R.arquivo(TURNO + ID + '.json'), bom = arq.c; arq.c = '{x'; R.arquivo(TURNO + 'indice.json').setTrashed(true);
    assert.deepEqual(certo(R.pede('chkLista', {})).ilegiveis, [ID]); arq.c = bom; certo(acerta(R)); const l = certo(R.pede('chkLista', {})); assert.deepEqual(l.ilegiveis, []); assert.deepEqual(l.itens.map(i => i.id), [ID]);
  }
});

test('revisão M5: edição que passa do limite é recusada; resposta e cancelamento nunca são barrados pelo tamanho', () => {
  const R = novo({ enviado: true }), g = R.sim.gravacoes.length, inclui = como => R.pede('chkEditar', { id: ID, evento: ev({ base: 1, incluir: { itens: [it('MET-09', { como })] } }) });
  nega(inclui('x'.repeat(1100000)), 'grande'); assert.equal(R.sim.gravacoes.length, g); assert.equal(R.doc().rev, 1);
  const arq = R.arquivo(TURNO + ID + '.json'), d = JSON.parse(arq.c); d.lista[0].como = 'x'.repeat(1100000); arq.c = JSON.stringify(d);
  nega(inclui('curto'), 'grande'); certo(responde(R, 'P1', 'MET-01')); assert.equal(R.doc().respostas.length, 1); certo(R.pede('chkEditar', { id: ID, evento: ev({ base: 1, cancelar: true }) }));
});

test('revisão M6: dia só de 7 dias atrás até 31 à frente pelo relógio do receptor; o reenvio antigo continua valendo', () => {
  const R = novo(), envia = (dia, id) => R.pede('chkEnviar', { documento: documento({ id, dia }) });   // T0 = 24/12
  for (const dia of ['2026-12-16', '2027-01-25', '2099-01-01']) assert.equal(nega(envia(dia, 'fora'), 'invalido', dia).campo, 'dia'); assert.equal(R.doc('fora'), null);
  certo(envia('2026-12-17', 'antes')); certo(envia('2027-01-24', 'depois')); R.sim.agora += 20 * 864e5; assert.equal(certo(envia('2026-12-17', 'antes')).repetido, true);
});

test('revisão M7: a lista sai mesmo se o índice refeito não puder ser gravado', () => {
  const R = novo({ enviado: true }); R.arquivo(TURNO + 'indice.json').setTrashed(true); quebra(R)('indice.json');
  assert.deepEqual(certo(R.pede('chkLista', {})).itens.map(i => i.id), [ID]); assert.equal(R.indice(), null); R.sim.falha = null; certo(R.pede('chkLista', {})); assert.ok(R.indice().itens[ID]);
});

test('revisão N1: documento que as regras não aceitam ou de regras mais novas é erro do pedido inteiro, sem resultado por evento', () => {
  for (const [estraga, erro] of [[d => { d.respostas = [null]; }, 'ilegivel'], [d => { d.regras = 99; }, 'versao']]) {
    const R = novo({ enviado: true }), arq = R.arquivo(TURNO + ID + '.json'), d = JSON.parse(arq.c); estraga(d); arq.c = JSON.stringify(d); const antes = arq.c, g = R.sim.gravacoes.length;
    const r = nega(R.pede('chkResponder', { id: ID, eventos: [ev({ item: 'MET-01', v: 'ok' }), ev({ item: 'MET-02', v: 'ok' })] }, 'P1'), erro); assert.equal(r.resultados, undefined); assert.equal(r.id, ID);
    const u = nega(R.pede('chkGrupo', { id: ID, evento: ev({ grupo: 'g1' }) }, 'P1'), erro); assert.equal(u.resultado, undefined); assert.equal(arq.c, antes); assert.equal(R.sim.gravacoes.length, g);
  }
});

test('seis celulares, 100 rodadas intercaladas com falhas e confirmações perdidas: cada resposta entra uma única vez', () => {
  const R = novo({ enviado: true }); let s = 7; const sorte = k => { s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 | 0; return ((s ^ (s >>> 13)) >>> 0) % k; };   // sorteio repetível
  const cel = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'].map(p => ({ p, fila: [], rev: 0, vi: new Map() })), feitas = [];
  const envia = c => {
    if (!c.fila.length) return; const lote = c.fila.slice(0, 1 + sorte(4)); if (sorte(3) === 0) lote.reverse();
    const pane = sorte(5); R.sim.falha = pane === 0 ? () => { throw new Error('Drive fora'); } : null; R.sim.travaOcupada = pane === 1; const r = R.pede('chkResponder', { id: ID, eventos: lote }, c.p); R.sim.falha = null; R.sim.travaOcupada = false;
    if (!r.ok) return void assert.equal(r.tentar, true); assert.ok(r.resultados.every(x => x.ok), JSON.stringify(r)); if (pane !== 2) c.fila = c.fila.filter(e => !r.resultados.some(x => x.id === e.id));   // pane 2: a confirmação não chegou
  };
  const le = c => { const r = certo(R.pede('chkLer', { id: ID, rev: c.rev }, c.p)); if (!r.semMudanca) { c.rev = r.rev; for (const x of r.doc.respostas) c.vi.set(x.id, x); } };
  for (let i = 0; i < 100; i++) for (let k = 0; k < 6; k++) { const c = cel[(i + k * 5) % 6]; R.sim.agora += 1000; if (sorte(2)) { const e = ev({ item: PERG[sorte(PERG.length)], v: ['ok', 'nok', 'na'][sorte(3)], obs: 'nota', semFoto: 'sem câmera' }); c.fila.push(e); feitas.push([e.id, c.p]); } envia(c); if (sorte(2)) le(c); }
  for (let v = 0; v < 2000 && cel.some(c => c.fila.length); v++) cel.forEach(envia); cel.forEach(le);
  const D = R.doc(); assert.ok(feitas.length > 200); assert.equal(D.respostas.length, feitas.length); assert.deepEqual(D.respostas.map(x => [x.id, x.porId]).sort(), feitas.slice().sort()); assert.equal(D.rev, 1 + feitas.length);
  for (const c of cel) { assert.equal(c.rev, D.rev); assert.equal(c.vi.size, feitas.length, 'quem lê só o que mudou termina com tudo'); }
});

test('cota de propriedades esgotada: a ação chk* responde com a versão; as antigas respondem como na v6', () => {
  const props = { TOKEN: 'grava', PASTA_ID: 'x', get COTA() { throw new Error('cota do dia'); } }, novo = receptor(props), v6 = receptor(props, { fonte: readFileSync(new URL('../amostras/receptor-v6.gs', import.meta.url), 'utf8') });
  assert.deepEqual(novo.post({ token: 'grava', acao: 'chkLista', chk: {} }), { ok: false, erro: 'Error: cota do dia', v: 9 });
  for (const p of [{ token: 'grava', acao: 'listar' }, { token: 'grava', nome: 'a.json', conteudo: '{}' }]) assert.deepEqual(novo.post(p), { ok: false, erro: 'Error: cota do dia' });
  assert.equal(v6.get().v, 6);
});

test('incluir pergunta com chave repetida é recusado, e o reenvio da inclusão aceita continua repetido', () => {
  const c = (id, chave) => it(id, chave == null ? {} : { chave }), R = novo({ enviado: true }), edita = x => R.pede('chkEditar', { id: ID, evento: ev({ base: R.doc().rev, ...x }) }), inclui = (...itens) => edita({ incluir: { itens } });
  const recusa = r => { assert.deepEqual([r.ok, r.erro, r.resultado.erro, r.resultado.campo], [false, 'invalido', 'invalido', 'incluir'], JSON.stringify(r)); };
  const e = { id: ID, evento: ev({ base: 1, incluir: { itens: [c('MET-31', 'cel-a')] } }) }; certo(R.pede('chkEditar', e)); const rev = R.doc().rev, g = R.sim.gravacoes.length;
  recusa(inclui(c('MET-32', 'cel-a'))); assert.equal(inclui(c('MET-32', 'cel-a')).resultado.causa, 'chave-repetida'); assert.equal('causa' in inclui(c('MET-01')).resultado, false); recusa(inclui(c('MET-32', 'cel-b'), c('MET-33', 'cel-b'))); recusa(inclui(c('MET-32', 'x'.repeat(60) + '1'), c('MET-33', 'x'.repeat(60) + '2'))); assert.equal(R.doc().rev, rev); assert.equal(R.sim.gravacoes.length, g, 'recusado não grava');
  recusa(inclui(c('MET-01'))); const criado = documento({ id: 'chk-9', dia: '2026-12-22' }); criado.lista.push(criado.lista.at(-1)); const n = R.pede('chkEnviar', { documento: criado }); assert.deepEqual([n.erro, n.campo], ['invalido', 'lista'], 'código repetido: o mesmo erro na inclusão e na criação');
  certo(inclui(c('MET-34'), c('MET-35'), c('MET-36', ''), c('MET-37', ''))); certo(edita({ tirar: ['MET-31'], incluir: { itens: [c('MET-38', 'cel-a')] } }));
  assert.equal(certo(R.pede('chkEditar', e)).resultado.repetido, true, 'reenvio, mesmo com a chave já em outra pergunta');
  // checklist já gravado com chave repetida: não é conferido; responder, editar outra coisa e incluir outra pergunta seguem
  const f = R.arquivo(TURNO + ID + '.json'), d = JSON.parse(f.c); d.lista.at(-1).chave = d.lista.at(-2).chave = 'cel-velha'; f.c = JSON.stringify(d); certo(R.pede('chkResponder', { id: ID, eventos: [ev({ item: 'MET-02', v: 'ok' })] }, 'P1')); certo(edita({ nome: 'Outro nome' })); certo(inclui(c('MET-39', 'cel-n'))); recusa(inclui(c('MET-40', 'cel-velha')));
});

test('criar checklist com chave repetida é recusado como o código repetido; sem chave não conta e o reenvio do que já existe continua repetido', () => {
  const com = (x, ...chaves) => { const d = documento(x); chaves.forEach((chave, i) => d.lista.push(it('MET-5' + i, chave == null ? {} : { chave }))); return d; }, R = novo(), envia = d => R.pede('chkEnviar', { documento: d });
  const codigo = documento(); codigo.lista.push(it('MET-01')); const igual = nega(envia(codigo), 'invalido'), g = R.sim.gravacoes.length;
  for (const d of [com({}, 'cel-a', 'cel-a'), com({}, 'x'.repeat(60) + '1', 'x'.repeat(60) + '2')]) assert.deepEqual(envia(d), { ...igual, causa: 'chave-repetida' }, 'mesmo formato da recusa por código, com a causa');
  assert.equal(igual.campo, 'lista'); assert.equal(R.sim.gravacoes.length, g, 'recusado não grava'); assert.ok(!R.arquivo(TURNO + ID + '.json'));
  certo(envia(com({}, null, null, '', '', 'cel-a', 'cel-b')));
  // checklist criado por versão anterior com chave repetida: o reenvio do mesmo documento não é conferido
  const gs = readFileSync(new URL('../../CELULAR/receptor-drive.gs', import.meta.url), 'utf8'), antes = gs.replace(/.*chkChaveRepetida\(r\.doc\)\) return chkNao.*\n/, ''); assert.notEqual(antes, gs);
  const velho = novo({ fonte: antes }), d = com({}, 'cel-a', 'cel-a'); certo(velho.pede('chkEnviar', { documento: d })); R.arquivo(TURNO + ID + '.json').c = velho.arquivo(TURNO + ID + '.json').c;
  const r = certo(envia(d)); assert.deepEqual([r.repetido, r.rev, r.status], [true, 1, 'aberto']); nega(envia(com({}, 'cel-a', 'cel-a', 'cel-c')), 'conflito');
});
