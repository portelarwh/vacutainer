// Avisos do Linha · regras puras (celular/avisos-regras): turno da pessoa, o que ficou aberto, hora do lembrete e texto. Dados fictícios.
// O bloco é compilado aqui porque o build não confere celular/*. Relógio e sorteio dentro das regras reprovam.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import helpers from '../../scripts/html.cjs';

const app = helpers.load(), ctx = vm.createContext({});
vm.runInContext('Date.now=()=>{throw new Error("Date.now")};Math.random=()=>{throw new Error("Math.random")};{const D=Date;Date=class extends D{constructor(...a){if(!a.length)throw new Error("new Date()");super(...a)}};}', ctx);
vm.runInContext(app.text('celular/avisos-regras'), ctx, { filename: 'avisos-regras.js' });
const R0 = vm.runInContext('contratoAvisos()', ctx), puro = x => x === undefined ? x : JSON.parse(JSON.stringify(x));
const R = Object.fromEntries(Object.entries(R0).map(([k, v]) => [k, typeof v === 'function' ? (...a) => puro(v(...a)) : puro(v)]));   // objetos do vm têm outro protótipo

const SEG_SEX = [1, 2, 3, 4, 5], jor = (c, i, f, o) => ({ c, i, f, de: '2026-01-01', ate: '', dias: SEG_SEX, ...o });
const J = [jor('T1', '06:00', '14:30'), jor('T2', '14:30', '23:00'), jor('T3', '23:00', '06:00')];
const T3 = { jornadas: J, turno: 'T3' }, W = agora => R.janela({ ...T3, agora });
const vazio = { fechar: [], falta: [], rotina: [], continua: [], motivo: [], antes: [] }, um = { ...vazio, fechar: ['a1'] };
const D = (agora, o) => R.decide({ janela: W(agora), man: R.PADRAO.man, agora, abertos: vazio, contato: null, enviados: [], ...o });
const it = (id, o) => ({ k: 'mm', id, tecId: 'P1', ini: '2026-12-23T23:30', fim: '', sit: 'concluida', falta: false, d: '', fechada: false, criadaEm: '', motivoPend: '', continua: null, ...o });
const rt = (id, o) => it(id, { k: 'rt', ini: '', sit: '', d: '2026-12-23', criadaEm: '2026-12-23T23:10', ...o });
const A = (itens, janela = W('2026-12-24T05:30'), porId = 'P1') => R.abertos({ itens, porId, janela });

test('padrões e versão', () => {
  assert.equal(R.VERSAO, 1);
  assert.deepEqual(R.PADRAO, { man: { on: true, antes: true, depois: true, antesMin: 30, depoisMin: 60 }, chkEnviado: { on: true }, chkConcluido: { on: true }, chkPrazo: { on: true }, turnoFechado: { on: true }, aberto12h: { on: false }, versao: { on: false }, desafioNok: { on: false } });
});

test('desafio reprovado: diz o desafio e o checklist, nunca a pessoa; sem dado, não inventa', () => {
  const p = x => JSON.parse(JSON.stringify(R.texto('desafioNok', x)));
  assert.deepEqual(p({ nome: 'Metro do turno', desafio: 'Desafio de vácuo', porId: 'P1' }), { titulo: 'Desafio reprovado', corpo: 'Desafio de vácuo, no Metro do turno. Siga o procedimento oficial.' });
  assert.deepEqual(p({ desafio: 'Desafio de vácuo' }), { titulo: 'Desafio reprovado', corpo: 'Desafio de vácuo. Siga o procedimento oficial.' });
  assert.deepEqual(p(null), { titulo: 'Desafio reprovado', corpo: 'Siga o procedimento oficial.' });
});

test('janela: o turno da madrugada é do dia em que começou; folga de 2 h antes do início', () => {
  assert.deepEqual(W('2026-12-24T05:30'), { dia: '2026-12-23', turno: 'T3', ini: '2026-12-23T23:00', fim: '2026-12-24T06:00', prox: '2026-12-24T23:00' });
  assert.equal(R.janela({ jornadas: J, turno: '', agora: '2026-12-24T05:30' }), null);
  assert.equal(W('2026-12-24T20:59').dia, '2026-12-23');
  assert.equal(W('2026-12-24T21:00').dia, '2026-12-24');
  assert.equal(W('2026-12-24T21:30').dia, '2026-12-24');
});

test('janela: fim de semana, vigência, fim acima de 24 h, turno logo depois da meia-noite e dado ruim', () => {
  assert.deepEqual(W('2026-12-27T12:00'), { dia: '2026-12-25', turno: 'T3', ini: '2026-12-25T23:00', fim: '2026-12-26T06:00', prox: '2026-12-28T23:00' });   // domingo: vale a sexta
  const v = [jor('T1', '06:00', '14:30', { ate: '2026-12-23' }), jor('T1', '07:00', '15:00', { de: '2026-12-24' })];
  assert.deepEqual(R.janela({ jornadas: v, turno: 'T1', agora: '2026-12-23T14:05' }), { dia: '2026-12-23', turno: 'T1', ini: '2026-12-23T06:00', fim: '2026-12-23T14:30', prox: '2026-12-24T07:00' });
  assert.equal(R.janela({ jornadas: [jor('T1', '06:00', '14:30', { ate: '2026-12-01' })], turno: 'T1', agora: '2026-12-24T10:00' }), null);   // mais de 7 dias
  assert.equal(R.janela({ jornadas: [jor('T1', '06:00', '14:30', { ate: '2026-12-23' })], turno: 'T1', agora: '2026-12-24T10:00' }).prox, '');
  assert.equal(R.janela({ jornadas: [jor('T3', '23:00', '30:00')], turno: 'T3', agora: '2026-12-24T05:30' }).fim, '2026-12-24T06:00');
  assert.equal(R.janela({ jornadas: [jor('N', '00:30', '06:00', { dias: [] })], turno: 'N', agora: '2026-12-23T23:00' }).dia, '2026-12-24');
  assert.equal(R.janela({ jornadas: [jor('T1', '', '14:30'), jor('T1', '06:00', ''), null], turno: 'T1', agora: '2026-12-24T10:00' }), null);
  for (const jornadas of [null, undefined, {}, []]) assert.equal(R.janela({ jornadas, turno: 'T1', agora: '2026-12-24T10:00' }), null);
});

test('paridade com turnoAgora da Operação: 14 dias, 3 turnos, de 10 em 10 min', () => {
  const op = app.text('celular/meu-turno'), parte = n => { const i = op.indexOf('\nfunction ' + n + '('), f = op.indexOf('\n}', i); assert.ok(i >= 0 && f > i, n); return op.slice(i, f + 2); };
  const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const turnoAgora = new Function('CFG', 'hojeISO', 'addDias', 'hm2min', parte('jornada') + parte('turnoAgora') + '\nreturn turnoAgora')({ jornadas: J }, (d = new Date()) => iso(d),
    (t, n) => { const d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); }, h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; });
  let n = 0;
  for (let m = 0; m < 14 * 1440; m += 10) {
    const d = new Date(2026, 11, 14, 0, m), agora = iso(d) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()), x = turnoAgora(d), w = x.t && R.janela({ jornadas: J, turno: x.t, agora });
    if (!w || agora < w.ini || agora >= w.fim) continue;   // turnoAgora sem turno em curso devolve o primeiro do dia
    assert.equal(w.dia, x.data, agora + ' ' + x.t); n++;
  }
  assert.ok(n > 1400, 'conferiu ' + n + ' horários');
});

test('abertos: para fechar, dado faltando, outra pessoa e sem ID', () => {
  const r = A([it('pe', { sit: 'pendente', fim: '2026-12-24T01:00' }), it('an'), it('ok', { fim: '2026-12-24T01:00' }), it('fa', { fim: '2026-12-24T01:00', falta: true }),
    it('pf', { sit: 'pendente', falta: true }), it('ot', { tecId: 'P2' }), it('si', { tecId: '' })]);
  assert.deepEqual(r, { ...vazio, fechar: ['pe', 'an', 'pf'], falta: ['fa'] });
  assert.deepEqual(A([it('si', { tecId: '' }), it('an')], W('2026-12-24T05:30'), ''), vazio);
  assert.deepEqual(A([it('n', { tecId: 7 })], W('2026-12-24T05:30'), '7').fechar, ['n']);
});

test('abertos: pendente com motivo registrado não avisa; sem motivo ou em andamento avisa', () => {
  const p = (id, motivoPend, o) => it(id, { sit: 'pendente', motivoPend, ...o });
  const r = A([p('m1', 'peca'), p('m2', ' outro '), p('m3', 'terceiro', { ini: '2026-12-20T08:00' }), p('m4', 'parada', { falta: true, fim: '2026-12-24T01:00' }),
    p('s1', ''), p('s2', '   '), p('s3', null), p('s4', undefined), p('s5', 'xyz'), it('an', { motivoPend: 'peca' })]);
  assert.deepEqual(r, { ...vazio, fechar: ['s1', 's2', 's3', 's4', 's5', 'an'], motivo: ['m1', 'm2', 'm3', 'm4'] });   // 'xyz': o app também diz que falta o motivo
  assert.deepEqual(A([p('m1', 'peca'), p('s1', '')], null), { ...vazio, fechar: ['s1'], motivo: ['m1'] });
  assert.equal(D('2026-12-24T05:30', { abertos: A([p('m1', 'peca')]), contato: { em: '2026-12-24T05:10', fila: 0 } }).motivo, 'nada-aberto');
  // os códigos aceitos são os mesmos que o atendimento exige (MM.faltas)
  const man = app.text('celular/manutencao'), cod = /sit==='pendente'&&!\[([^\]]+)\]\.includes\(a\.motivoPend\)/.exec(man)[1].split(',').map(x => x.replace(/'/g, ''));
  assert.deepEqual(R.MOTIVOS_PEND, cod);
});

test('abertos: de que turno é o item', () => {
  assert.deepEqual(A([it('a', { ini: '2026-12-23T22:10' }), it('b', { ini: '2026-12-23T21:00' }), it('c', { ini: '2026-12-23T20:59' }), it('d', { ini: '2026-12-23T05:00' })]), { ...vazio, fechar: ['a', 'b', 'c'], antes: ['d'] });   // c: mesmo dia, depois do fim da noite anterior (turno trocado no meio do dia); d: ainda é a noite anterior
  const T2 = R.janela({ jornadas: J, turno: 'T2', agora: '2026-12-23T22:35' }); assert.deepEqual(A([it('m', { ini: '2026-12-23T08:00' }), it('o', { ini: '2026-12-22T22:00' })], T2), { ...vazio, fechar: ['m'], antes: ['o'] });
  assert.deepEqual(A([it('e', { ini: '', sit: 'pendente', criadaEm: '2026-12-20T10:00' }), it('f', { ini: '', sit: 'pendente' })]), { ...vazio, fechar: ['f'], antes: ['e'] });   // sem data nenhuma não some
  const semTurno = A([it('a'), it('v', { ini: '2026-12-01T08:00' }), it('fa', { fim: '2026-12-24T01:00', falta: true }), rt('r', { d: '2026-12-20' })], null);
  assert.deepEqual(semTurno, { ...vazio, fechar: ['a', 'v'], falta: ['fa'], rotina: ['r'] });
});

test('abertos: continua vale só para o dia e o turno marcados', () => {
  const c = (dia, turno) => ({ dia, turno, motivo: 'peca', txt: '' });
  assert.deepEqual(A([it('a', { continua: c('2026-12-23', 'T3') }), it('b', { continua: c('2026-12-22', 'T3') }), it('c', { continua: c('2026-12-23', 'T1') }), it('d', { fim: '2026-12-24T01:00', falta: true, continua: c('2026-12-23', 'T3') }),
    it('v', { ini: '2026-12-20T10:00', continua: c('2026-12-23', 'T3') }), it('ok', { fim: '2026-12-24T01:00', continua: c('2026-12-23', 'T3') })]), { ...vazio, fechar: ['b', 'c'], continua: ['a', 'd', 'v'] });
  assert.deepEqual(A([it('a', { continua: c('2026-12-23', '') }), it('b')], null), { ...vazio, fechar: ['b'], continua: ['a'] });   // sem horário do turno no celular, a marca vale
});

test('abertos: rotina do dia do turno e a do dia seguinte criada antes do fim', () => {
  assert.deepEqual(A([rt('r23'), rt('r24', { d: '2026-12-24', criadaEm: '2026-12-24T01:00' }), rt('r24b', { d: '2026-12-24', criadaEm: '2026-12-24T06:10' }), rt('sem', { d: '2026-12-24', criadaEm: '' }),
    rt('fe', { fechada: true }), rt('r22', { d: '2026-12-22' })]), { ...vazio, rotina: ['r23', 'r24'], antes: ['r22'] });
  assert.deepEqual(A([rt('x', { d: '2026-12-15', criadaEm: '2026-12-14T10:00' })], R.janela({ jornadas: J, turno: 'T1', agora: '2026-12-14T14:05' })), vazio);   // turno que não cruza a meia-noite
  const { fechada, ...semFechada } = rt('s'); assert.deepEqual(A([semFechada]).rotina, ['s']);
});

test('horários e decisão do lembrete', () => {
  assert.deepEqual(R.horarios(W('2026-12-24T05:30'), R.PADRAO.man), [{ h: 'antes', de: '2026-12-24T05:30', ate: '2026-12-24T06:00' }, { h: 'depois', de: '2026-12-24T07:00', ate: '2026-12-24T07:30' }]);
  assert.deepEqual(R.horarios(null, R.PADRAO.man), []);
  assert.equal(D('2026-12-24T05:29', { abertos: um }).motivo, 'fora-de-hora');
  assert.deepEqual(D('2026-12-24T05:30', { abertos: um }), { h: 'antes', enviar: true, generico: false, motivo: 'aberto' });
  assert.equal(D('2026-12-24T05:40', { abertos: um, enviados: ['antes'] }).enviar, false);
  assert.equal(D('2026-12-24T05:40', { abertos: um, enviados: ['antes'] }).motivo, 'ja-enviado');
  assert.equal(D('2026-12-24T07:00', { abertos: um, enviados: ['antes'] }).h, 'depois');
  assert.equal(D('2026-12-24T07:00', { abertos: um, enviados: ['antes'] }).enviar, true);
  assert.equal(D('2026-12-24T07:31', { abertos: um }).enviar, false);
  assert.equal(D('2026-12-24T05:30', { abertos: um, man: { ...R.PADRAO.man, on: false } }).motivo, 'desligado');
  assert.equal(D('2026-12-24T05:30', { abertos: um, janela: null }).motivo, 'sem-turno');
  assert.equal(D('2026-12-24T05:30', { abertos: { ...vazio, antes: ['x'], continua: ['y'], motivo: ['z'] } }).enviar, false);
  for (const k of ['falta', 'rotina']) assert.equal(D('2026-12-24T05:30', { abertos: { ...vazio, [k]: ['x'] } }).motivo, 'aberto');
});

test('cada horário tem o próprio liga e desliga', () => {
  const semAntes = { ...R.PADRAO.man, antes: false }, semDepois = { ...R.PADRAO.man, depois: false }, w = W('2026-12-24T05:30');
  assert.deepEqual(R.horarios(w, semAntes).map(x => x.h), ['depois']);
  assert.deepEqual(R.horarios(w, semDepois).map(x => x.h), ['antes']);
  assert.deepEqual(R.horarios(w, { ...R.PADRAO.man, on: false }), []);
  assert.deepEqual(D('2026-12-24T05:30', { abertos: um, man: semAntes }), { h: 'antes', enviar: false, generico: false, motivo: 'desligado' });
  assert.equal(D('2026-12-24T07:00', { abertos: um, man: semAntes }).enviar, true);
  assert.equal(D('2026-12-24T05:30', { abertos: um, man: semDepois }).enviar, true);
  assert.equal(D('2026-12-24T07:00', { abertos: um, man: semDepois }).motivo, 'desligado');
  assert.equal(D('2026-12-24T05:00', { abertos: um, man: semAntes }).motivo, 'fora-de-hora');
  // regra recebida sem os campos novos: vale ligado, com 30 e 60 min
  assert.deepEqual(R.horarios(w, { on: true }), R.horarios(w, R.PADRAO.man));
});

test('decisão sem item aberto: depende do último contato neste turno', () => {
  const c = (em, fila) => ({ contato: { em, fila } });
  assert.equal(D('2026-12-24T05:30', c('2026-12-24T05:10', 0)).motivo, 'nada-aberto');
  assert.deepEqual(D('2026-12-24T05:30', c('2026-12-24T05:10', 2)), { h: 'antes', enviar: true, generico: true, motivo: 'fila' });
  assert.equal(D('2026-12-24T05:30', c('2026-12-23T14:00', 2)).motivo, 'sem-contato');
  assert.equal(D('2026-12-24T05:30').motivo, 'sem-contato');
  for (const fila of [null, undefined, '']) assert.equal(D('2026-12-24T05:30', c('2026-12-24T05:10', fila)).motivo, 'sem-contato', 'fila ausente não vira zero');
});

test('texto: singular, plural, grupo zerado fora e nunca "0"', () => {
  const t = d => R.texto('man', d).corpo, GEN = 'Confira os atendimentos do turno no Linha.';
  assert.equal(t({ h: 'antes', fechar: 2, falta: 1, rotina: 1 }), 'Turno terminando: 2 para fechar, 1 com dado faltando, rotina aberta.');
  assert.equal(t({ h: 'depois', fechar: 1, falta: 0, rotina: 2 }), 'Turno terminou: 1 para fechar, 2 rotinas abertas.');
  assert.equal(t({ fechar: 0, falta: 3, rotina: 0 }), 'Turno terminando: 3 com dado faltando.');
  assert.deepEqual(R.partes({ fechar: 2, falta: 1, rotina: 1 }), ['2 para fechar', '1 com dado faltando', 'rotina aberta']);
  for (const d of [null, undefined, {}, { fechar: 0, falta: 0, rotina: 0 }, { fechar: null, falta: '', rotina: 'x' }]) assert.equal(t(d), GEN);
  assert.equal(R.texto('outro', null).corpo, 'Há novidade no Linha.');
  for (const h of ['antes', 'depois']) for (const fechar of [0, 1, 2]) for (const falta of [0, 1, 2]) for (const rotina of [0, 1, 2]) { const x = R.texto('man', { h, fechar, falta, rotina }); assert.ok(x.titulo); assert.doesNotMatch(x.titulo + ' ' + x.corpo, /\b0\b/); }
});

test('o Linha recebe o mesmo bloco pela página publicada e pela Administração', () => {
  assert.equal(app.text('celular/linha').split('/*AVREGRAS*/null/*AVREGRAS*/').length, 2);
  assert.match(app.text('motor/portal'), /AR='\/\*AVREGRAS\*\/'[\s\S]{0,120}celular\('avisos-regras'\)/);
});

test('texto do checklist: nome, turno, prazo e resultado; o que não veio não aparece, nunca vira 0', () => {
  const T = (ev, d) => R.texto(ev, d), env = { id: 'c1', nome: 'Seladora 2 · N1', dia: '2026-12-23', turno: '3', prazo: '2026-12-24T05:30' };
  assert.deepEqual(T('chkEnviado', env), { titulo: 'Novo checklist', corpo: 'Seladora 2 · N1, turno 3, até 05:30 de 24/12.' });
  assert.equal(T('chkEnviado', { ...env, turno: 'T1' }).corpo, 'Seladora 2 · N1, turno T1, até 05:30 de 24/12.');
  assert.equal(T('chkEnviado', { ...env, turnoNome: '3º turno' }).corpo, 'Seladora 2 · N1, 3º turno, até 05:30 de 24/12.');
  assert.equal(T('chkEnviado', { nome: 'X' }).corpo, 'X.');
  const res = { id: 'c1', nome: 'Seladora 2 · N1', sit: 'concluido', feitos: 12, nok: 1, na: 2 };
  assert.deepEqual(T('chkConcluido', res), { titulo: 'Checklist concluído', corpo: 'Seladora 2 · N1: 12 feitos, 1 NOK, 2 N/A.' });
  assert.deepEqual(T('chkConcluido', { nome: 'X', sit: 'encerrado-falta', feitos: 1, faltas: 3 }), { titulo: 'Checklist encerrado com falta', corpo: 'X: 1 feito, 3 sem resposta.' });
  assert.equal(T('chkConcluido', { nome: 'X', sit: 'aguardando-conferencia', feitos: 9 }).titulo, 'Checklist aguardando conferência');
  assert.equal(T('chkConcluido', { nome: 'X', sit: 'nova-situacao' }).titulo, 'Checklist do turno');
  assert.deepEqual(T('chkPrazo', { ...res, sit: 'aberto', faltas: 4, prazo: '2026-12-24T05:30' }), { titulo: 'Checklist com prazo vencido', corpo: 'Seladora 2 · N1: 12 feitos, 1 NOK, 2 N/A, 4 sem resposta. Prazo era 05:30 de 24/12.' });
  assert.deepEqual(T('chkPrazo', { nome: 'X', sit: 'aguardando-conferencia' }), { titulo: 'Checklist com prazo vencido', corpo: 'X. Falta conferir.' });
  assert.deepEqual(T('turnoFechado', { dia: '2026-12-23', turno: '3' }), { titulo: 'Turno fechado', corpo: 'Operação: turno 3 de 23/12.' });
});

test('texto: ausente, zero, ilegível e evento desconhecido nunca mostram 0, undefined nem travessão', () => {
  const ruim = [null, undefined, {}, { nome: '' }, { nome: 'X', feitos: 0, nok: 0, na: null, faltas: undefined, prazo: 'x', turno: null, dia: '' }, { nome: {}, feitos: '7', nok: -1 }];
  for (const ev of ['man', 'chkEnviado', 'chkConcluido', 'chkPrazo', 'turnoFechado', 'aberto12h', 'outro', '']) for (const d of ruim) {
    const t = R.texto(ev, d); assert.ok(t.titulo && t.corpo, ev); assert.doesNotMatch(t.titulo + ' ' + t.corpo, /\b0\b|undefined|null|NaN|object|—|7|-1|: *\.|, *\.|  /, ev + ' ' + JSON.stringify([d, t]));
  }
  assert.deepEqual(R.texto('chkConcluido', null).corpo, 'Abra o Linha para ver.');
  assert.deepEqual(R.texto('outro', {}), { titulo: 'Linha', corpo: 'Há novidade no Linha.' });
});

test('texto do atendimento aberto há mais de 12 h e da versão nova; sem número, texto geral', () => {
  const C = (ev, d) => R.texto(ev, d).corpo, A = d => C('aberto12h', d);
  assert.equal(R.texto('aberto12h', {}).titulo, 'Atendimento aberto'); assert.equal(R.texto('versao', {}).titulo, 'Versão nova do Linha');
  assert.equal(A({ abertos: 1, seus: 1 }), 'Você tem 1 atendimento aberto há mais de 12 h.'); assert.equal(A({ abertos: 3, seus: 3 }), 'Você tem 3 atendimentos abertos há mais de 12 h.');
  assert.equal(A({ abertos: 3, seus: 1 }), '3 atendimentos abertos há mais de 12 h, 1 seu.'); assert.equal(A({ abertos: 5, seus: 2 }), '5 atendimentos abertos há mais de 12 h, 2 seus.');
  assert.equal(A({ abertos: 1 }), '1 atendimento aberto há mais de 12 h na equipe.'); assert.equal(A({ abertos: 4 }), '4 atendimentos abertos há mais de 12 h na equipe.');
  for (const d of [null, {}, { abertos: 0 }, { abertos: '3' }, { seus: 2 }]) assert.equal(A(d), 'Há atendimento aberto há mais de 12 h.', JSON.stringify(d));
  assert.equal(C('versao', { versao: '3.2.218' }), 'Versão 3.2.218 publicada. Abra o app e toque em Atualizar agora.'); assert.equal(C('versao', null), 'Abra o app e toque em Atualizar agora.');
});
