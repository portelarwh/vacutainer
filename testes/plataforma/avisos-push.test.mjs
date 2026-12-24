// Avisos com o app fechado · decisões puras (celular/linha, trecho AVISO_PUSH), as mesmas no app e no service worker. Dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import helpers from '../../scripts/html.cjs';
const app = helpers.load(), R = new Function(app.text('celular/avisos-regras') + '\nreturn contratoAvisos()')(), partes = app.text('celular/linha').split('/* AVISO_PUSH */');
assert.equal(partes.length, 3, 'um par de marcadores AVISO_PUSH');
const P = new Function(partes[1] + '\nreturn contratoPush')()(R);
const AGORA = Date.parse('2026-12-14T17:05:00Z'), HORA = '2026-12-14T14:05', KM = 'man|2026-12-14|T1|P1|antes';
const ins = { porId: 'P1', mods: ['man', 'chk'] }, local = { porId: 'P1', dia: '2026-12-14', turno: 'T1', ini: '2026-12-14T06:00', fim: '2026-12-14T14:30', fechar: 3, falta: 0, rotina: 1 };
const man = o => ({ k: KM, ev: 'man', rota: 'man', em: '2026-12-14T17:04:00Z', dados: { h: 'antes', fechar: 2 }, ...o });
const env = o => ({ k: 'chk|c1|enviado|P1', ev: 'chkEnviado', rota: 'chk', em: '2026-12-14T17:00:00Z', dados: { id: 'c1', nome: 'Seladora 2 · N1', turno: 'T1', prazo: '2026-12-14T14:00' }, ...o });
const E = o => P.escolhe({ mensagens: [], ins, eu: 'P1', local: null, vistos: {}, mostrados: {}, agora: AGORA, hora: HORA, ...o });

test('motivo: cada caso diz o que fazer, na ordem em que a pessoa resolve', () => {
  const ok = { site: true, ios: false, tela: false, suporta: true, drive: true, eu: 'P1', mods: ['man'], permissao: 'default', v: 8, pub: 'B' }, m = o => P.motivo({ ...ok, ...o }).cod;
  assert.deepEqual(P.motivo(ok), { cod: '', txt: '' }); assert.equal(m({ permissao: 'granted' }), '');
  assert.deepEqual([m({ site: false }), m({ ios: true, suporta: false }), m({ suporta: false }), m({ drive: false }), m({ eu: '' }), m({ mods: [] }), m({ permissao: 'denied' }), m({ permissao: 'denied', ios: true, tela: true }), m({ v: null, pub: '' }), m({ v: 7, pub: '' }), m({ v: 8, pub: '' })],
    ['site', 'iphone', 'navegador', 'drive', 'pessoa', 'perfil', 'negado-android', 'negado-iphone', 'rede', 'receptor', 'chave']);
  for (const t of Object.values(P.MOTIVO)) { assert.ok(t.length < 300); assert.doesNotMatch(t, /—/); }
});
test('rota do toque: só man, ges, chk e chk/<id>', () => {
  assert.deepEqual(['man', 'ges', 'chk', 'chk/c-1'].map(r => P.rota(r).r), ['man', 'ges', 'chk', 'chk/c-1']);
  for (const r of ['', 'x', 'op', 'man/1', 'chk/', 'chk/../x', 'chk/a/b', 'chk/<b>', 'chk/' + 'a'.repeat(61), null, {}, 'javascript:1']) assert.equal(P.rota(r), null, String(r));
  assert.equal(P.rotaDe(env()), 'chk/c1'); assert.equal(P.rotaDe(env({ dados: { id: '../x' } })), 'chk'); assert.equal(P.rotaDe({ rota: 'op' }), '');
});
test('chave do lembrete: a do receptor e a do app dizem o mesmo', () => { assert.equal(P.chaveApp(KM), 'P1|2026-12-14|T1|antes'); assert.equal(P.chaveMan(P.partesMan(KM)), KM); assert.equal(P.chaveApp('chk|c1|enviado|P1'), 'chk|c1|enviado|P1'); });

test('o número do celular vence o do Drive quando ele tem item por enviar', () => {
  assert.equal(E({ mensagens: [man()] })[0].corpo, 'Turno terminando: 2 para fechar.');                                     // sem número no celular, vale o do Drive
  assert.equal(E({ mensagens: [man()], local })[0].corpo, 'Turno terminando: 3 para fechar, rotina aberta.');              // um a mais que ainda não subiu
  assert.equal(E({ mensagens: [man({ dados: { h: 'antes' } })], local })[0].corpo, 'Turno terminando: 3 para fechar, rotina aberta.');   // o Drive só sabia que havia fila
  assert.equal(E({ mensagens: [man()], local: { ...local, fechar: 0, rotina: 0 } })[0].corpo, 'Confira os atendimentos do turno no Linha.');   // já fechou tudo: nunca "0"
});
test('resumo do celular de outra pessoa, outro dia, outro turno ou sem número não é usado', () => {
  for (const o of [{ porId: 'P2' }, { dia: '2026-12-13' }, { turno: 'T2' }, { fechar: null, falta: null, rotina: null }, { porId: '' }]) {
    assert.equal(E({ mensagens: [man()], local: { ...local, ...o } })[0].corpo, 'Turno terminando: 2 para fechar.', JSON.stringify(o));
    if (!o.turno) assert.equal(E({ mensagens: null, local: { ...local, ...o, ...(o.dia ? { ini: '2026-12-13T06:00', fim: '2026-12-13T14:30' } : {}) } })[0].corpo, 'Há novidade no Linha.', JSON.stringify(o)); }
});
test('sem resposta: números do celular só na hora do lembrete; fora dela, zerado ou só checklist, texto geral', () => {
  const x = E({ mensagens: null, local })[0]; assert.deepEqual([x.k, x.rota, x.corpo], [KM, 'man', 'Turno terminando: 3 para fechar, rotina aberta.']);
  assert.match(E({ mensagens: null, local, hora: '2026-12-14T15:35' })[0].corpo, /^Turno terminou: 3/);
  for (const o of [{ hora: '2026-12-14T10:00' }, { hora: '2026-12-14T14:45' }, { local: { ...local, fechar: 0, rotina: 0 } }, { ins: { porId: 'P1', mods: ['chk'] } }, { man: { on: false } }]) assert.equal(E({ mensagens: null, local, ...o })[0].corpo, 'Há novidade no Linha.', JSON.stringify(o));
  assert.equal(E({ mensagens: null, local, man: { antesMin: 5 }, hora: '2026-12-14T14:12' })[0].rota, 'man', 'o receptor alarga o "antes" para 20 min');
});
test('sempre ao menos uma notificação, com texto, em qualquer estado', () => {
  for (const mensagens of [null, undefined, [], [null], [{}], [{ k: 5 }], [man({ em: 'x' })], 'x', [env({ dados: null })], [{ k: 'n|1', ev: 'evento-novo', rota: 'man', em: '2026-12-14T17:00:00Z' }]]) for (const o of [{}, { ins: null }, { ins: {} }, { eu: '' }, { eu: 'P2' }, { local }, { ins: { porId: 'P1' } }]) {
    const L = E({ mensagens, ...o }); assert.ok(L.length >= 1); for (const n of L) { assert.ok(n.titulo && n.corpo && n.tag); assert.doesNotMatch(n.corpo, /\b0\b|undefined|null|NaN|object/); } }
});
test('outra pessoa no aparelho: nada é dito da anterior', () => {
  const L = E({ mensagens: [man(), env()], local, eu: 'P2' }); assert.equal(L.length, 1); assert.deepEqual([L[0].corpo, L[0].rota, L[0].calada, L[0].k], ['Há novidade no Linha.', '', true, '']);
});
test('perfil sem o módulo não recebe convite para ele', () => {
  const L = E({ mensagens: [env()], ins: { porId: 'P1', mods: ['man'] } }); assert.deepEqual([L.length, L[0].corpo, L[0].rota, L[0].calada], [1, 'Há novidade no Linha.', '', true], 'não há nada para ver: sai calada');
  assert.equal(E({ mensagens: [env(), man()], ins: { porId: 'P1', mods: ['man'] } })[0].calada, false); assert.equal(E({ mensagens: [] })[0].calada, false);
});
test('uma por evento; o já visto ou já mostrado não volta com som; lembrete velho fica de fora', () => {
  let L = E({ mensagens: [man(), env()] }); assert.deepEqual(L.map(n => [n.tag, n.rota, n.calada]), [['chk|c1|enviado|P1', 'chk/c1', true], [KM, 'man', false]], 'um som só, no mais novo'); assert.deepEqual(L.map(n => n.porId), ['P1', 'P1']);
  assert.deepEqual(E({ mensagens: Array.from({ length: 12 }, (_, i) => env({ k: 'chk|c' + i + '|enviado|P1', em: '2026-12-14T' + (10 + i % 6) + ':0' + (i % 10) + ':00Z', dados: { id: 'c' + i, nome: 'x' } })) }).map(n => n.calada), [...Array(11).fill(true), false]);
  L = E({ mensagens: [man(), env()], mostrados: { 'chk|c1|enviado|P1': 'x' } }); assert.deepEqual(L.map(n => n.tag), [KM]);
  L = E({ mensagens: [man(), env()], mostrados: { 'chk|c1|enviado|P1': 'x' }, vistos: { [KM]: 'x' } }); assert.deepEqual(L.map(n => [n.tag, n.calada]), [[KM, true]]);
  assert.equal(E({ mensagens: [man({ em: '2026-12-14T09:00:00Z' })] })[0].corpo, 'Há novidade no Linha.');
});
test('nome do turno do aparelho no texto', () => assert.match(E({ mensagens: [env()], turnos: { T1: '1º turno' } })[0].corpo, /, 1º turno, até 14:00 de 14\/12\.$/));

const it = o => ({ id: 'c1', nome: 'Seladora 2 · N1', dia: '2026-12-14', turno: 'T1', prazo: '2026-12-14T17:30:00.000Z', status: 'aberto', pessoas: ['P1', 'P2'], criadoPorId: 'L1', concluidaPorId: '', concluidaEm: '', ...o });
const D = (itens, eu = 'P1', ev = { chkConcluido: { on: true, para: ['L1', 'L2'] }, chkPrazo: { para: ['L1'] } }) => P.daLista({ itens, eu, ev, agora: AGORA, local: () => '2026-12-14T14:30' }).map(m => m.k);
test('lista do Drive: os mesmos eventos e as mesmas chaves do receptor', () => {
  assert.deepEqual(D([it()]), ['chk|c1|enviado|P1']); assert.deepEqual(D([it()], 'L1'), [], 'o autor não recebe'); assert.deepEqual(D([it()], 'P9'), []);
  assert.deepEqual(D([it()], 'P1', { chkEnviado: { on: false } }), []);
  assert.deepEqual(D([it({ prazo: '2026-12-14T17:00:00.000Z' })]), ['chk|c1|prazo|2026-12-14T17:00:00.000Z|P1']);
  assert.deepEqual(D([it({ prazo: '2026-12-14T17:00:00.000Z' })], 'L1'), ['chk|c1|prazo|2026-12-14T17:00:00.000Z|L1']);
  const f = { status: 'concluido', concluidaPorId: 'L1', concluidaEm: '2026-12-14T16:00:00.000Z' };
  assert.deepEqual([D([it(f)], 'L1'), D([it(f)], 'L2'), D([it(f)], 'P1')], [[], ['chk|c1|concluido|L2'], []]);
  assert.deepEqual(D([it({ ...f, concluidaEm: '2026-12-12T16:00:00.000Z' })], 'L2'), [], 'só das últimas 24 h');
  assert.deepEqual(D([it({ status: 'aguardando-conferencia' })], 'L2'), ['chk|c1|conferir|L2']); assert.deepEqual(D([it({ status: 'cancelado' })], 'L2'), []);
  assert.deepEqual(D([null, {}, it({ id: '../x' }), it({ prazo: 'x' })]), []); assert.deepEqual(D([it()], ''), []);
});
test('dentro do app: só o não visto, de módulo do perfil, uma vez; o lembrete tem a conta própria', () => {
  const f = o => P.dentro({ mensagens: [man(), env(), env(), env({ k: 't', rota: 'ges' })], vistos: {}, mods: ['chk', 'man'], ...o }).map(m => m.k);
  assert.deepEqual(f(), ['chk|c1|enviado|P1']); assert.deepEqual(f({ vistos: { 'chk|c1|enviado|P1': 'x' } }), []); assert.deepEqual(f({ mods: ['ges'] }), ['t']);
});
test('configuração do ADM: cadastro antigo, sem fuso, espera o novo; com ele, o formato do receptor', () => {
  const c = { v: 1, geradoEm: '2026-12-14T10:00:00.000Z', cadRev: 7, ev: { man: { on: true } }, jornadas: [], fuso: 'America/Sao_Paulo' };
  assert.deepEqual(P.config(c), { config: { rev: 7, geradoEm: c.geradoEm, fuso: c.fuso, jornadas: [], ev: c.ev } });
  for (const k of ['fuso', 'jornadas', 'geradoEm']) assert.deepEqual(P.config({ ...c, [k]: undefined }), { falta: 'antigo' }, k);
  assert.deepEqual(P.config(null), { falta: 'sem-avisos' });
});
test('pedido de conferência depois de reabrir: outra chave, a mesma do receptor', () => {
  const c = n => Array(n).fill({ acao: 'concluir', status: 'aguardando-conferencia' }), k = 'chk|c1|conferir|L2';
  assert.deepEqual([P.chaveConferir(k, []), P.chaveConferir(k, null), P.chaveConferir(k, c(1)), P.chaveConferir(k, [...c(1), { acao: 'editar' }, ...c(1)]), P.chaveConferir(k, c(3))], [k, k, k, 'chk|c1|conferir|2|L2', 'chk|c1|conferir|3|L2']);
  assert.equal(P.chaveConferir('chk|c1|concluido|L2', c(2)), 'chk|c1|concluido|L2');
});
test('pergunta com chave repetida: o celular diz qual é o problema, no envio, na mudança e na fila', () => {
  const L = app.text('celular/linha'), corta = (t, de, ate) => { const i = t.indexOf(de), j = t.indexOf(ate, i); assert.ok(i >= 0 && j > i, de); return t.slice(i, j); }, TXT = 'Há duas perguntas iguais no checklist. Tire uma.';
  const T = new Function('return {' + corta(L, "  MOT:{", "  motivo(e,tipo") + corta(L, '  motivo(e,tipo', '  /* ').replace(/,\s*$/, '') + '}')(), rep = { erro: 'invalido', campo: 'lista', causa: 'chave-repetida' };
  assert.equal(T.nao('invalido', rep).motivo, TXT); assert.equal(T.nao('invalido', { erro: 'invalido', campo: 'lista' }).motivo, T.motivo('invalido')); assert.notEqual(T.motivo('invalido'), TXT);
  const C = app.text('celular/checklist-turno'), diz = new Function('CAMPO', 'nomes', corta(C, 'const dizErro=', '\n') + ';return dizErro')({ lista: 'Lista ruim.', incluir: 'Inclusão ruim.' }, String);
  assert.equal(diz(T.nao('invalido', rep)), TXT); assert.equal(diz({ motivo: T.motivo('invalido', '', { ...rep, campo: 'incluir' }), ...rep, campo: 'incluir' }), TXT); assert.equal(diz({ erro: 'invalido', campo: 'lista' }), 'Lista ruim.');
  assert.match(L, /motivo:x\.erro\?this\.motivo\(x\.erro,tipo,x\.resultado\)/);
});
