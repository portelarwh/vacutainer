// Receptor do Drive v8 (24/12/2026): avisos do checklist (enviado, concluído, prazo) e do turno fechado. O checklist é respondido pelas ações de verdade;
// o serviço de push é simulado (avisoEnvia). Apps Script em memória, dados fictícios, planta em America/Sao_Paulo (UTC-3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { receptor, chavesAviso } = createRequire(import.meta.url)('../receptor-sim.cjs');

const MIN = 6e4, H = 60 * MIN, T0 = Date.parse('2026-12-24T02:00:00Z'), iso = ms => new Date(ms).toISOString(), ID = 'chk-1', PRAZO = Date.parse('2026-12-24T08:00:00Z'), AV = 'Checklist/avisos/';
const BASE = ['SEG-01', 'SEG-02', 'SEG-03', 'GMP-01', 'GMP-02', 'GMP-03', 'GMP-04', 'GMP-05', 'REG-01'], PERG = [...BASE.filter(i => i !== 'GMP-05'), 'MET-01', 'MET-02', 'av-1'], NOME = 'Metro do turno';
const GENTE = ['P1', 'P2', 'P3', 'P4', 'L1', 'L2', 'S1'].map(id => ({ id, t: '3', p: 'X', enviar: id[0] === 'L' })), LID = ['L1', 'L2', 'S1', 'DESATIVADA'];
const it = (id, x = {}) => ({ id, cat: id.slice(0, 3), o: 'Atividade ' + id, crit: 'Limpo', min: 5, nivel: 1, gmp: false, equip: 'METRO', pessoas: 1, ...x });
const documento = (x = {}) => ({ a: 'linha-checklist', v: 1, id: ID, nome: NOME, dia: '2026-12-23', turno: '3', prazo: '2026-12-24T05:00:00-03:00', modo: 'livre', criadoPorId: 'L1', criadoEm: iso(T0), pessoas: ['P1', 'P2', 'P3', 'L1'],
  lista: [...BASE.map(i => it(i, { equip: 'GERAL' })), it('MET-01'), it('MET-02', { gmp: true })], cl: [], avulsas: [{ id: 'av-1', texto: 'Porta fechada?', tipo: 'oknok' }], ...x });
const EV = { chkConcluido: { para: LID }, chkPrazo: { para: LID }, turnoFechado: { para: LID } }, certo = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
let n = 0;
const ev = (x = {}) => ({ id: 'ev-' + (++n), em: iso(T0), seq: n, ...x });
function novo({ avisos = true, ev: EVS = EV, enviado = true, doc = {}, gente = GENTE } = {}) {
  const P = { TOKEN: 'grava', PASTA_ID: 'x', ...(avisos ? chavesAviso() : {}) }, R = receptor(P, { agora: T0 }), insc = {};
  const pede = (acao, chk, porId = 'L1', x = {}) => R.post({ token: 'grava', acao, aparelho: 'ap-' + porId, porId, enviadoEm: iso(R.sim.agora), chk, ...x }), um = (acao, porId, x) => pede(acao, { id: ID, evento: ev(x) }, porId);
  certo(pede('chkCadastro', { cadastro: { rev: 1, geradoEm: iso(T0 - 1000), gente } }));
  if (avisos) { certo(pede('avisoConfig', undefined, 'L1', { av: { config: { rev: 1, geradoEm: iso(T0), fuso: 'America/Sao_Paulo', jornadas: [], ev: EVS } } })); for (const g of gente) insc[g.id] = certo(pede('avisoInscrever', undefined, g.id, { av: { endpoint: 'https://fcm.googleapis.com/fcm/send/ficticio-' + g.id } })); }
  R.sim.envia = msgs => Object.fromEntries(msgs.map(m => [m.k, { status: 201 }]));
  const T = { ...R, P, pede, um, insc, doc: () => R.json('Checklist/turno/' + ID + '.json'), env: () => R.sim.envios.flatMap(e => e.msgs), chaves: ev2 => R.sim.envios.flatMap(e => e.msgs).filter(m => !ev2 || m.ev === ev2).map(m => m.k).sort(), limpa: () => { R.sim.envios.length = 0; },
    resp: (porId, itens, v = 'ok', x = {}) => certo(pede('chkResponder', { id: ID, eventos: itens.map(item => ev({ item, v, ...(v === 'nok' ? { obs: 'vazando', semFoto: 'sem câmera' } : {}), ...x })) }, porId)),
    confere: porId => { const g = R.ctx.contratoTurno().podeConferir(T.doc(), porId).pessoas; return g.map(p => certo(um('chkConferir', porId, { deId: p.deId, itens: p.itens, vistos: p.vistos }))); },
    conclui: (porId, x = {}) => um('chkConcluir', porId, { linhaToda: true, ...x }), edita: (porId, x) => um('chkEditar', porId, { base: T.doc().rev, ...x }), roda: (t = R.sim.agora) => { R.sim.agora = t; return R.ctx.avisosRodada(); },
    novas: p => certo(R.post({ acao: 'avisoNovos', av: { id: insc[p].id, chave: insc[p].chave } })).mensagens, itens: d => (R.json(AV + 'envios-' + d + '.json') || { itens: {} }).itens };
  if (enviado) certo(pede('chkEnviar', { documento: documento(doc) }));
  return T;
}
const K = (ev2, L, extra = '') => L.map(p => 'chk|' + ID + '|' + ev2 + '|' + extra + p).sort(), PZ = iso(PRAZO) + '|';
// todas respondidas e conferidas, sem concluir
const cheio = R => { R.resp('P1', PERG); R.confere('P2'); };

test('enviado: cada pessoa do documento uma vez, menos o autor; o reenvio não repete; depois da trava', () => {
  const R = novo({ enviado: false }), d = documento({ pessoas: ['P1', 'P2', 'L1', 'P1'] }), r = certo(R.pede('chkEnviar', { documento: d }));
  assert.deepEqual(r, { ok: true, id: ID, rev: 1, status: 'aberto', agora: iso(T0), v: 9 }); assert.deepEqual(R.chaves(), K('enviado', ['P1', 'P2'])); assert.ok(R.sim.envios.every(e => !e.comTrava)); assert.equal(R.sim.presa(), false);
  assert.deepEqual(R.novas('P1').map(m => [m.ev, m.rota, m.dados]), [['chkEnviado', 'chk', { id: ID, nome: NOME, dia: '2026-12-23', turno: '3', prazo: '2026-12-24T05:00' }]]); assert.deepEqual(R.novas('L1'), []);
  assert.equal(certo(R.pede('chkEnviar', { documento: d })).repetido, true); R.roda(T0 + 10 * MIN); assert.equal(R.env().length, 2);
  R.sim.agora = T0 + 72 * H; certo(R.pede('chkEnviar', { documento: d })); assert.equal(R.env().length, 2, 'reenvio depois que a chave venceu');
});

test('enviado: quem sai do cadastro não recebe; quem é incluído depois recebe só o dele', () => {
  const R = novo({ doc: { pessoas: ['P1', 'P2'] } }); R.limpa(); certo(R.pede('chkCadastro', { cadastro: { rev: 2, geradoEm: iso(T0), gente: GENTE.filter(g => g.id !== 'P2') } }));
  certo(R.edita('L2', { pessoas: ['P1', 'P2', 'P3', 'L2'] })); assert.deepEqual(R.chaves(), K('enviado', ['P3'])); R.limpa(); certo(R.edita('L2', { pessoas: ['P1'] })); certo(R.edita('L2', { nome: 'Outro nome' })); assert.deepEqual(R.chaves(), []);
  cheioSem(R); assert.deepEqual(R.chaves(), K('concluido', ['L1', 'L2', 'S1']), 'DESATIVADA está em para e fora do cadastro');
  function cheioSem(X) { X.resp('P1', PERG); X.confere('P3'); certo(X.conclui('P1')); }
});

test('concluído: a liderança do cadastro publicado recebe o resultado, sem o autor e sem zero', () => {
  const R = novo(); R.limpa(); R.resp('P1', PERG.slice(2)); R.resp('P2', [PERG[0]], 'nok'); R.resp('P2', [PERG[1]], 'na', { obs: 'não se aplica' }); R.confere('P3'); R.confere('L2'); assert.equal(R.env().length, 0, 'resposta e conferência não avisam');
  const r = certo(R.conclui('L2')); assert.equal(r.status, 'concluido'); assert.deepEqual(R.chaves(), K('concluido', ['L1', 'S1'])); assert.deepEqual(R.novas('L1')[0].dados, { id: ID, nome: NOME, sit: 'concluido', feitos: PERG.length - 2, nok: 1, na: 1 });
  assert.deepEqual(R.novas('P1').map(m => m.ev), ['chkEnviado']); assert.deepEqual(certo(R.resp('P3', ['MET-01'], 'nok')).resultados[0].atrasada, true); R.conclui('P1'); R.roda(PRAZO + 10 * MIN); assert.equal(R.env().length, 2, 'atrasada, segunda conclusão e prazo depois de fechado não avisam');
});

test('encerrado com falta: o mesmo aviso, com quantas faltaram', () => {
  const R = novo(); R.limpa(); R.resp('P1', PERG.filter(i => !['MET-01', 'av-1'].includes(i))); R.confere('P2'); assert.equal(certo(R.conclui('P1', { motivo: 'linha parada' })).status, 'encerrado-falta');
  assert.deepEqual(R.chaves(), K('concluido', ['L1', 'L2', 'S1'])); assert.deepEqual(R.novas('S1')[0].dados, { id: ID, nome: NOME, sit: 'encerrado-falta', feitos: PERG.length - 2, faltas: 2 });
});

test('aguardando conferência: um pedido à liderança a cada vez que volta a esperar depois de reaberto, sem repetir; a conclusão avisa uma vez', () => {
  const R = novo({ doc: { pessoas: ['P1'] } }); R.limpa(); R.resp('P1', PERG); assert.equal(certo(R.conclui('P1')).status, 'aguardando-conferencia');
  assert.deepEqual(R.chaves(), K('conferir', ['L1', 'L2', 'S1'])); assert.deepEqual(R.novas('L2')[0].dados, { id: ID, nome: NOME, sit: 'aguardando-conferencia', feitos: PERG.length }); assert.equal(R.novas('L2')[0].ev, 'chkConcluido'); R.limpa();
  R.resp('P1', ['MET-02'], 'nok'); R.confere('L2'); R.resp('P1', ['MET-02'], 'ok', { obs: 'refeito' }); assert.equal(R.doc().status, 'aguardando-conferencia'); assert.deepEqual(R.chaves(), [], 'conferência que deixou de valer não avisa');
  for (const [t, item, vez] of [[T0 + H, 'REG-02', '2|'], [T0 + 80 * H, 'REG-03', '3|']]) { R.sim.agora = t; certo(R.edita('L1', { incluir: { itens: [it(item)] }, prazo: iso(t + 5 * H) })); assert.equal(R.doc().status, 'aberto'); R.resp('P1', [item]); const c = { id: ID, evento: ev({ linhaToda: true }) }; assert.deepEqual(R.chaves(), [], 'reabrir não avisa'); assert.equal(certo(R.pede('chkConcluir', c, 'P1')).status, 'aguardando-conferencia'); assert.deepEqual(R.chaves(), K('conferir', ['L1', 'L2', 'S1'], vez));
    for (let i = 0; i < 6; i++) { R.sim.agora = t + i * 9 * H; certo(R.pede('chkConcluir', c, 'P1')); certo(R.conclui('P1')); R.conclui('P2'); R.roda(); } assert.deepEqual(R.chaves('chkConcluido'), K('conferir', ['L1', 'L2', 'S1'], vez), 'o reenvio do celular e outra pessoa concluindo não geram outro'); R.limpa(); }
  R.confere('L2'); certo(R.conclui('L2')); assert.deepEqual(R.chaves(), K('concluido', ['L1', 'S1'])); assert.equal(R.conclui('L1').erro, 'ja-concluido'); assert.equal(R.env().length, 2);
});

test('checklist inteiro com 3 pessoas ao mesmo tempo, reenvios e consultas: no máximo 1 aviso por pessoa e evento', () => {
  for (let s = 1; s <= 12; s++) {
    let g = s * 7919; const sorte = k => (g = (g * 48271) % 2147483647) % k, R = novo(), Q = ['P1', 'P2', 'P3'], fila = Q.map(() => PERG.slice()), manda = [];
    for (const L of fila) L.sort(() => sorte(3) - 1);
    while (fila.some(L => L.length)) { const i = sorte(3), item = fila[i].pop(); if (!item) continue; const c = { id: ID, eventos: [ev({ item, v: 'ok' })] }; manda.push([c, Q[i]]); certo(R.pede('chkResponder', c, Q[i])); if (sorte(3) === 0) { const m = manda[sorte(manda.length)]; certo(R.pede('chkResponder', ...m)); } certo(R.pede('chkLer', { id: ID, rev: sorte(R.doc().rev + 1) }, Q[sorte(3)])); if (sorte(9) === 0) R.roda(); }
    assert.deepEqual(R.chaves(), K('enviado', Q), 'nada durante o preenchimento');
    R.confere('L2'); const fim = Q.map(p => [{ id: ID, evento: ev({ linhaToda: true }) }, p]), r = fim.map(f => R.pede('chkConcluir', ...f)); assert.equal(r.filter(x => x.ok).length, 1); for (const f of fim) R.pede('chkConcluir', ...f); for (const m of manda.slice(0, 5)) R.pede('chkResponder', ...m);
    for (let t = T0; t < T0 + 30 * H; t += 30 * MIN) R.roda(t); const L = R.env().map(m => m.ev + m.porId); assert.equal(new Set(L).size, L.length, L.join()); assert.deepEqual(R.chaves(), [...K('enviado', Q), ...K('concluido', ['L1', 'L2', 'S1'])].sort()); assert.ok(R.sim.envios.every(e => !e.comTrava));
  }
});

test('prazo: avisa uma vez o turno e a liderança de quem ainda está aberto; cancelado, fechado ou em dia não avisa', () => {
  const R = novo(); R.limpa(); R.resp('P1', PERG.slice(0, 4)); R.resp('P1', [PERG[4]], 'nok'); R.roda(PRAZO - MIN); assert.deepEqual(R.chaves(), []); R.roda(PRAZO + 5 * MIN); assert.deepEqual(R.chaves(), K('prazo', ['P1', 'P2', 'P3', 'L1', 'L2', 'S1'], PZ));
  assert.deepEqual(R.novas('P2').at(-1).dados, { id: ID, nome: NOME, sit: 'aberto', feitos: 4, nok: 1, faltas: PERG.length - 5, prazo: '2026-12-24T05:00' }); for (let t = PRAZO + 15 * MIN; t < PRAZO + 50 * H; t += 10 * MIN) R.roda(t); assert.equal(R.env().length, 6);
  for (const faz of [X => certo(X.edita('L1', { cancelar: true, motivo: 'linha parada' })), X => { cheio(X); certo(X.conclui('P1')); }]) { const X = novo(); faz(X); X.limpa(); X.roda(PRAZO + 5 * MIN); assert.deepEqual(X.chaves(), []); }
  const S = novo({ doc: { pessoas: ['P1'] } }); S.resp('P1', PERG); S.conclui('P1'); S.limpa(); S.roda(PRAZO + 5 * MIN); assert.deepEqual(S.chaves(), K('prazo', ['L1', 'L2', 'S1'], PZ), 'só falta conferir: o turno já fez a parte dele'); assert.equal(S.env()[0].dados.sit, 'aguardando-conferencia');
  const V = novo(); V.limpa(); V.roda(PRAZO + 61 * MIN); assert.deepEqual(V.chaves(), [], 'acionador parado: aviso de prazo com mais de 1 h não sai'); const A = novo({ doc: { prazo: iso(T0 - 5 * MIN) } }); A.limpa(); A.roda(T0 + 5 * MIN); assert.deepEqual(A.chaves(), [], 'enviado já com o prazo passado');
});

test('prazo mudado: para mais tarde avisa de novo quando vencer; para mais cedo, ou o mesmo escrito de outro jeito, não', () => {
  const R = novo(), muda = (t, em) => { R.sim.agora = em; certo(R.edita('L1', { prazo: t })); }; muda(iso(PRAZO + 2 * H), PRAZO - MIN); R.limpa(); R.roda(PRAZO + 5 * MIN); assert.deepEqual(R.chaves(), [], 'adiado antes de vencer');
  R.roda(PRAZO + 2 * H); assert.equal(R.env().length, 6); muda('2026-12-24T07:00:00-03:00', PRAZO + 2 * H + MIN); R.roda(PRAZO + 2 * H + 10 * MIN); assert.equal(R.env().length, 6, 'mesmo instante'); muda(iso(PRAZO + 1.5 * H), PRAZO + 2 * H + 11 * MIN); R.roda(PRAZO + 2 * H + 20 * MIN); assert.equal(R.env().length, 6, 'mais cedo');
  muda(iso(PRAZO + 4 * H), PRAZO + 2 * H + 30 * MIN); R.roda(PRAZO + 4 * H + MIN); assert.equal(R.env().length, 12); assert.equal(new Set(R.chaves()).size, 12);
});

test('cancelado não avisa; evento desligado não entra na fila; sem lista publicada ninguém é adivinhado', () => {
  const R = novo(); R.limpa(); certo(R.edita('L1', { cancelar: true, motivo: 'x' })); assert.deepEqual(R.chaves(), []);
  const off = Object.fromEntries(['chkEnviado', 'chkConcluido', 'chkPrazo', 'turnoFechado'].map(k => [k, { on: false, para: LID }])), D = novo({ ev: off }); D.roda(PRAZO + MIN); cheio(D); certo(D.conclui('P1')); D.post(turno('T1')); assert.deepEqual(D.chaves(), []); assert.equal(D.arquivo(AV + 'envios-2026-12-24.json'), null);
  const S = novo({ ev: {} }); assert.equal(S.env().length, 3, 'ligado por padrão'); S.limpa(); S.roda(PRAZO + MIN); assert.deepEqual(S.chaves(), K('prazo', ['P1', 'P2', 'P3', 'L1'], PZ), 'só as pessoas do checklist'); S.limpa(); cheio(S); certo(S.conclui('P1')); S.post(turno('T1')); assert.deepEqual(S.chaves(), []);
});

const turno = (id, x = {}, dia = '2026-12-23', em = 1, de = 'P1') => ({ token: 'grava', nome: 'item-mt-' + id + '.json', sub: 'Operação', conteudo: JSON.stringify({ origem: { id: de }, mt: [{ a: 'meu-turno', v: 1, id, d: dia, t: '3', opId: 'P1', op: 'Pessoa Fictícia', f: true, ...x }], item: { completo: x.f !== false } }), item: { k: 'mt', id, dia, editadoEm: iso(T0 + em) } });
test('turno fechado: só na passagem para fechado, sem o autor; gravação, reenvio, reaberto e fechado de novo não repetem', () => {
  const R = novo({ enviado: false, ev: { turnoFechado: { para: [...LID, 'P1', 'P2'] } } }), k = p => 'turno|2026-12-23|3|' + p; for (let i = 1; i < 5; i++) certo(R.post(turno('T1', { f: false }, undefined, i))); assert.deepEqual(R.chaves(), []); assert.equal(R.arquivo(AV + 'envios-2026-12-24.json'), null);
  assert.deepEqual(certo(R.post(turno('T1', {}, undefined, 10, 'P2'))), { ok: true, nome: 'item-mt-T1.json', v: 9 }); assert.deepEqual(R.chaves(), ['L1', 'L2', 'S1'].map(k), 'nem o operador nem quem enviou'); assert.deepEqual(R.novas('L1').map(m => [m.ev, m.rota, m.dados]), [['turnoFechado', 'ges', { dia: '2026-12-23', turno: '3' }]]);
  for (const [em, f] of [[10, true], [11, true], [12, false], [13, true], [5, true]]) certo(R.post(turno('T1', { f }, undefined, em, 'P2'))); certo(R.post(turno('T2', {}, undefined, 1, 'P2'))); assert.equal(R.env().length, 3, 'outro operador do mesmo turno também não repete');
  const V = novo({ enviado: false }); for (const d of ['2026-12-22', '2026-12-20', '2027-01-20']) certo(V.post(turno('V' + d, {}, d))); assert.deepEqual(V.chaves(), [], 'turno velho reenviado, ou com data errada'); V.sim.agora = T0 + 72 * H; certo(V.post(turno('T1', { f: false }))); certo(V.post(turno('T1', {}, undefined, 2))); assert.deepEqual(V.chaves(), []);
  for (const x of [{ t: '' }, { t: 'x'.repeat(21) }]) { const X = novo({ enviado: false }); certo(X.post(turno('T1', x))); assert.deepEqual(X.chaves(), []); }
});

// o mesmo roteiro com avisos ligados, desligados e com falhas: a resposta do checklist é sempre a mesma
const roteiro = R => { n = 1000; const o = [R.pede('chkEnviar', { documento: documento() })]; o.push(R.resp('P1', PERG), ...R.confere('P2'), R.edita('L1', { pessoas: ['P1', 'P4'] }), R.conclui('P1'), R.conclui('P2'), R.post(turno('T1')), R.pede('chkLista', { dias: 7 }), R.pede('chkLer', { id: ID }));
  /* única diferença combinada: com a chave dos avisos, o passo da edição diz quem ela incluiu */ for (const p of o.at(-1).doc ? o.at(-1).doc.passos : []) delete p.novas; return o; };
test('o aviso nunca muda a resposta: push, Drive, propriedades, trava e arquivos com falha', () => {
  const certa = roteiro(novo({ avisos: false, enviado: false })); assert.ok(certa.filter(r => r.ok).length >= 8);
  const F = { nenhuma() {}, push(R) { R.sim.envia = () => { throw new Error('fora'); }; }, recusado(R) { R.sim.envia = m => Object.fromEntries(m.map(x => [x.k, { status: 500 }])); }, gravar(R) { R.sim.falha = (op, nome) => { if (/envios/.test(nome)) throw new Error('Drive fora'); }; },
    ler(R) { R.sim.leitura = (op, nome) => { if (/avisos|envios|inscricoes/.test(nome)) throw new Error('Drive fora'); }; }, propriedades(R) { const S = R.ctx.PropertiesService; R.ctx.PropertiesService = { getScriptProperties: () => ({ ...S.getScriptProperties(), setProperties() { throw new Error('cota'); }, deleteProperty() { throw new Error('cota'); } }) }; },
    travaDepois(R) { const W = R.ctx.LockService.getScriptLock; R.ctx.LockService = { getScriptLock: () => { const L = W(); let ja = 0; return { waitLock(ms) { if (ja++) throw new Error('Lock timeout'); L.waitLock(ms); }, releaseLock: () => L.releaseLock() }; } }; } };
  for (const [nome, faz] of Object.entries(F)) { const R = novo({ enviado: false }); faz(R); assert.deepEqual(roteiro(R), certa, nome); assert.equal(R.sim.presa(), false); assert.ok(!/P1|L1|ficticio-/.test(R.sim.registros.join()), nome); }
  for (const arq of ['avisos.json', 'avisos/inscricoes.json', 'avisos/envios-2026-12-24.json']) { const R = novo({ enviado: false }); if (/envios/.test(arq)) R.pasta('Checklist/avisos').createFile('envios-2026-12-24.json', '{'); const f = R.arquivo('Checklist/' + arq); f.c = '{'; assert.deepEqual(roteiro(R), certa, arq); assert.equal(f.c, '{'); assert.equal(R.env().length, 0); if (/envios/.test(arq)) assert.ok(R.sim.registros.some(x => /envios-2026-12-24/.test(x))); }
});

test('o que não saiu na hora sai na rodada seguinte, sem depender do cache; e 1 h depois se perde', () => {
  const trava = R => { const G = R.ctx.LockService.getScriptLock; let livre = false; R.ctx.LockService = { getScriptLock: () => { const L = G(); let ja = 0; return { waitLock(ms) { if (ja++ && !livre) throw new Error('Lock timeout'); L.waitLock(ms); }, releaseLock: () => L.releaseLock() }; } }; return () => { livre = true; }; };
  for (const [ms, sai] of [[10 * MIN, true], [61 * MIN, false]]) for (const caso of ['enviado', 'concluido', 'turno']) {
    const R = novo({ enviado: caso === 'concluido' }); if (caso === 'concluido') cheio(R); R.limpa(); const solta = trava(R); R.sim.falhaCache = null;
    if (caso === 'enviado') certo(R.pede('chkEnviar', { documento: documento() })); else if (caso === 'concluido') certo(R.conclui('P1')); else certo(R.post(turno('T1')));
    assert.equal(R.env().length, 0); assert.equal(R.P.AVISO_FILA, '1'); R.sim.cache.clear(); R.sim.falhaCache = () => { throw new Error('cache fora'); }; solta(); R.roda(T0 + ms); assert.equal(R.env().length, sai ? 3 : 0, caso + ' ' + ms); assert.equal(R.P.AVISO_FILA, undefined);
  }
  const R = novo({ enviado: false }), solta = trava(R); certo(R.pede('chkEnviar', { documento: documento() })); solta(); R.pasta('Checklist/avisos').createFile('contatos.json', '{'); R.roda(T0 + 10 * MIN); assert.equal(R.env().length, 3, 'arquivo só do lembrete não segura a fila do checklist');
});

test('gravação que caiu no meio: o reenvio põe na fila o aviso que não entrou', () => {
  const R = novo({ enviado: false }), cai = () => { R.sim.falha = (op, nome) => { if (nome === 'indice.json') throw new Error('Drive fora'); }; }, e = { documento: documento() }; cai(); assert.equal(R.pede('chkEnviar', e).erro, 'falha'); assert.equal(R.env().length, 0); R.sim.falha = null; assert.equal(certo(R.pede('chkEnviar', e)).repetido, true); assert.deepEqual(R.chaves(), K('enviado', ['P1', 'P2', 'P3']));
  cheio(R); R.limpa(); const c = { id: ID, evento: ev({ linhaToda: true }) }; cai(); assert.equal(R.pede('chkConcluir', c, 'P1').erro, 'falha'); R.sim.falha = null; assert.equal(certo(R.pede('chkConcluir', c, 'P1')).resultado.repetido, true); assert.deepEqual(R.chaves(), K('concluido', ['L1', 'L2', 'S1'])); R.pede('chkConcluir', c, 'P1'); assert.equal(R.env().length, 3); R.sim.agora = T0 + 72 * H; R.pede('chkConcluir', c, 'P1'); assert.equal(R.env().length, 3);
});

test('texto: só os campos combinados, nome com até 60 letras, nenhum zero', () => {
  const R = novo({ enviado: false }), dir = R.ctx.avPasta({ raiz: R.raiz }, true) || R.pasta('Checklist/avisos'), itens = {}; const x = (k, ev2, dados) => { itens[k] = { ev: ev2, porId: 'P1', dados, rota: 'chk', estado: 'enviado', em: iso(T0) }; };
  x('a', 'chkConcluido', { id: ID, nome: 'ç'.repeat(59) + '😀x', feitos: 3, nok: 0, na: null, faltas: '2', porId: 'P9', obs: 'texto' }); x('b', 'man', { fechar: 1, nome: NOME }); x('c', 'inventado', { id: ID }); x('d', 'turnoFechado', { dia: '2026-12-23', turno: '3', nome: 'Pessoa Fictícia' }); dir.createFile('envios-2026-12-24.json', JSON.stringify({ a: 'linha-avisos-envios', v: 1, dia: '2026-12-24', itens }));
  assert.deepEqual(Object.fromEntries(R.novas('P1').map(m => [m.k, m.dados])), { a: { id: ID, nome: 'ç'.repeat(59) + '😀', feitos: 3, faltas: '2' }, b: { fechar: 1 }, c: {}, d: { dia: '2026-12-23', turno: '3' } });
});

test('custo: responder e ler não ganham nenhuma chamada ao Drive; fechar ganha poucas', () => {
  const mede = (R, faz) => { const a = { ...R.sim.drive }, u = R.sim.uso.drive, t = R.sim.uso.trava; faz(); return { leituras: R.sim.uso.drive - u, trava: R.sim.uso.trava - t, ops: Object.fromEntries(Object.keys(R.sim.drive).map(k => [k, R.sim.drive[k] - (a[k] || 0)]).filter(x => x[1])) }; };
  const caso = avisos => { n = 5000; const R = novo({ avisos }), o = {}, repete = { id: ID, eventos: [ev({ item: 'MET-01', v: 'ok' })] }; o.responder = mede(R, () => R.pede('chkResponder', repete, 'P1')); o.reenvio = mede(R, () => R.pede('chkResponder', repete, 'P1')); o.ler = mede(R, () => R.pede('chkLer', { id: ID, rev: 1 }, 'P2')); o.semMudanca = mede(R, () => R.pede('chkLer', { id: ID, rev: R.doc().rev }, 'P2')); o.lista = mede(R, () => R.pede('chkLista', { dias: 7 }));
    R.resp('P2', PERG); o.conferir = mede(R, () => R.confere('P3')); o.gravarTurno = mede(R, () => R.post(turno('T1', { f: false }))); o.recusado = mede(R, () => R.conclui('P1', { linhaToda: null })); o.concluir = mede(R, () => certo(R.conclui('P1'))); o.atrasada = mede(R, () => R.resp('P1', ['MET-01'])); return o; };
  const sem = caso(false), com = caso(true); for (const k of Object.keys(sem)) if (k !== 'concluir') assert.deepEqual(com[k], sem[k], k); const mais = com.concluir.leituras - sem.concluir.leituras; if (process.env.MEDE) console.log('concluir: leituras', sem.concluir.leituras, com.concluir.leituras, 'travas', sem.concluir.trava, com.concluir.trava);
  assert.ok(mais > 0 && mais <= 40, 'concluir: ' + mais); assert.equal(com.concluir.trava - sem.concluir.trava, 2);
});

test('bordas: índice atrasado, reenvio de cancelado, medida conta como feita, quem preencheu não recebe o pedido, pasta na lixeira', () => {
  const R = novo(), velho = R.arquivo('Checklist/turno/indice.json').c; cheio(R); certo(R.conclui('P1')); R.limpa(); R.arquivo('Checklist/turno/indice.json').c = velho; R.roda(PRAZO + 5 * MIN); assert.deepEqual(R.chaves(), [], 'o índice diz aberto, o documento diz concluído');
  const C = novo({ enviado: false }), e = { documento: documento() }; C.sim.falha = (op, nome) => { if (nome === 'indice.json') throw new Error('Drive fora'); }; C.pede('chkEnviar', e); C.sim.falha = null; certo(C.edita('L2', { cancelar: true })); certo(C.pede('chkEnviar', e)); assert.deepEqual(C.chaves(), []);
  const V = novo({ doc: { avulsas: [{ id: 'av-1', texto: 'Temperatura', tipo: 'numero' }] } }); V.resp('P1', PERG.slice(0, -1)); V.resp('P1', ['av-1'], 'ok', { valor: '6,5' }); V.confere('P2'); certo(V.conclui('P1')); const d = V.env().at(-1).dados; assert.equal(d.feitos, PERG.length); assert.deepEqual(Object.keys(d).sort(), ['feitos', 'id', 'nome', 'sit'], 'zero nem entra na fila');
  const P = novo({ doc: { pessoas: ['P1'] }, ev: { chkConcluido: { para: [...LID, 'P1'] } } }); P.resp('P1', PERG); certo(P.conclui('P1')); assert.deepEqual(P.chaves('chkConcluido'), K('conferir', ['L1', 'L2', 'S1']));
  const X = novo({ enviado: false }); X.raiz.lixo = true; assert.equal(X.pede('chkEnviar', { documento: documento() }).erro, 'config'); assert.deepEqual(X.chaves(), []); assert.equal(X.arquivo(AV + 'envios-2026-12-24.json'), null);
});

test('pasta apagada no meio do pedido: a gravação vale e nenhum aviso entra na fila', () => {
  for (const lixo of [false, true]) {
    const R = novo({ enviado: false }); R.sim.falha = (op, nome) => { if (nome === ID + '.json') R.raiz.lixo = lixo; }; certo(R.pede('chkEnviar', { documento: documento() })); R.sim.falha = null; R.raiz.lixo = false;
    assert.equal(R.doc().status, 'aberto'); assert.equal(R.env().length, lixo ? 0 : 3); assert.equal(R.arquivo(AV + 'envios-2026-12-24.json') === null, lixo); }
});

test('envio na hora: espera curta pela trava, e pedido que já demorou deixa para a rodada', () => {
  const R = novo({ enviado: false }), esperas = [], G = R.ctx.LockService.getScriptLock; R.ctx.LockService = { getScriptLock: () => { const L = G(); return { waitLock(ms) { esperas.push(ms); L.waitLock(ms); }, releaseLock: () => L.releaseLock() }; } }; certo(R.pede('chkEnviar', { documento: documento() })); assert.deepEqual(esperas, [20000, 1000, 3000]);
  const D = novo({ enviado: false }); D.sim.leitura = (op, nome) => { if (op === 'getFilesByName' && nome === 'envios-2026-12-24.json' && D.sim.agora < T0 + 9000) D.sim.agora = T0 + 9000; }; certo(D.pede('chkEnviar', { documento: documento() })); D.sim.leitura = null; assert.equal(D.env().length, 0); D.roda(T0 + 10 * MIN); assert.equal(D.env().length, 3);
});

test('custo: sem a chave dos avisos nada é lido a mais; turno já fechado reenviado também não', () => {
  const conta = (R, faz) => { const u = R.sim.uso.drive; faz(); return R.sim.uso.drive - u; }, fecha = R => { cheio(R); return conta(R, () => certo(R.conclui('P1'))); }, A = novo({ avisos: false }), B = novo(); delete B.P.AVISO_PRIV; assert.equal(fecha(B), fecha(A)); assert.equal(B.P.AVISO_FILA, undefined);
  const T = novo({ enviado: false }), U = novo({ enviado: false, avisos: false }); for (const R of [T, U]) certo(R.post(turno('T1'))); assert.equal(conta(T, () => certo(T.post(turno('T1', {}, undefined, 2)))), conta(U, () => certo(U.post(turno('T1', {}, undefined, 2)))));
});

/* ---- parecer da parte 4 ---- */
test('outra pessoa do turno concluindo enquanto espera conferência: não grava passo nem muda a chave do reenvio', () => {
  const R = novo({ doc: { pessoas: ['P1', 'P2'] } }), c = { id: ID, evento: ev({ linhaToda: true }) }; R.limpa(); R.resp('P1', PERG); R.resp('P2', PERG); assert.equal(certo(R.pede('chkConcluir', c, 'P1')).status, 'aguardando-conferencia'); assert.equal(R.conclui('P2').erro, 'falta-conferir'); assert.equal(R.doc().passos.length, 1); certo(R.pede('chkConcluir', c, 'P1')); assert.deepEqual(R.chaves(), K('conferir', ['L1', 'L2', 'S1']));
});
// a gravação acontece e a fila não: o Drive recusa só o arquivo de envios, e o celular não recebe a resposta
const semFila = (R, faz) => { R.sim.falha = (op, nome) => { if (/^envios-/.test(nome)) throw new Error('Drive fora'); }; const r = faz(); R.sim.falha = null; return r; };
test('pararAvisos: nada entra na fila e nada sai, nem do que já estava nela; checklist, turno e inscrição seguem; prepararAvisos religa', () => {
  const R = novo({ enviado: false }), G = R.ctx.LockService.getScriptLock; R.ctx.avisoFila({ agora: iso(T0), raiz: R.raiz }, [{ k: 'antes', ev: 'chkEnviado', porId: 'P1', dados: null, rota: 'chk' }]); R.P.AVISO_SITE ||= 'https://exemplo.invalid/linha/'; R.ctx.prepararAvisos(); R.ctx.pararAvisos(); assert.equal(R.sim.registros.at(-1), 'Avisos parados.'); assert.equal(R.sim.acionadores.length, 0);
  const antes = JSON.stringify(R.itens('2026-12-24')), certa = roteiro(novo({ avisos: false, enviado: false })); assert.deepEqual(roteiro(R), certa); assert.equal(R.roda().motivo, 'parado'); R.roda(PRAZO + 5 * MIN); assert.deepEqual(R.chaves(), []); assert.equal(JSON.stringify(R.itens('2026-12-24')), antes); assert.ok(G);
  certo(R.pede('avisoInscrever', undefined, 'P9', { av: { endpoint: 'https://fcm.googleapis.com/fcm/send/ficticio-P9' } })); certo(R.pede('avisoContato', undefined, 'P9', { av: { fila: 0 } })); certo(R.pede('avisoSair', undefined, 'P2', { av: { id: R.insc.P2.id } })); assert.deepEqual(R.novas('P1'), []); assert.ok(R.get().avisoPub);
  R.ctx.prepararAvisos(); assert.equal('AVISO_PARADO' in R.P, false); certo(R.post(turno('T9', { t: '1' }))); assert.equal(R.chaves('turnoFechado').length, 3);
});
test('pararAvisos: vale mesmo sem permissão para o acionador ou com o receptor ocupado, e pega o pedido que já estava em andamento', () => {
  const R = novo(); R.limpa(); R.sim.travaOcupada = true; R.ctx.ScriptApp.getProjectTriggers = () => { throw new Error('sem permissão'); }; R.ctx.pararAvisos(); R.sim.travaOcupada = false; assert.ok(R.P.AVISO_PARADO); assert.ok(R.sim.registros.some(x => /acionador/.test(x))); cheio(R); certo(R.conclui('P1')); assert.deepEqual(R.chaves(), []);
  const X = novo(); X.limpa(); cheio(X); X.sim.leitura = (op, nome) => { if (nome === 'cadastro.json') X.P.AVISO_PARADO = '1'; }; certo(X.conclui('P1')); X.sim.leitura = null; assert.deepEqual(X.chaves(), [], 'parou no meio do pedido'); assert.ok(!Object.keys(X.itens('2026-12-24')).some(k => /concluido/.test(k)), 'nem entrou na fila');
  const M = novo(), G = M.ctx.LockService.getScriptLock; M.limpa(); M.sim.agora = PRAZO + 5 * MIN; M.ctx.LockService = { getScriptLock: () => { const L = G(); return { waitLock(ms) { M.P.AVISO_PARADO = '1'; L.waitLock(ms); }, releaseLock: () => L.releaseLock() }; } }; assert.equal(M.roda().motivo, 'parado', 'parou no meio da rodada'); assert.deepEqual(M.chaves(), []);
  const leitura = x => { const Y = novo({ enviado: false }); if (x) Y.ctx.pararAvisos(); else delete Y.P.AVISO_PRIV; const u = Y.sim.uso.drive; certo(Y.pede('chkEnviar', { documento: documento() })); return Y.sim.uso.drive - u; }; assert.equal(leitura(true), leitura(false), 'parado não lê nada a mais');
  const Q = novo({ enviado: false }); Q.ctx.PropertiesService.getScriptProperties = (g => () => ({ ...g(), setProperties() { throw new Error('cota'); } }))(Q.ctx.PropertiesService.getScriptProperties); assert.throws(() => Q.ctx.pararAvisos(), /não pararam/); assert.ok(!Q.sim.registros.includes('Avisos parados.'));
  const N = novo({ enviado: false }); N.ctx.pararAvisos(); N.sim.recusaEscopo = true; assert.throws(() => N.ctx.prepararAvisos()); assert.ok(N.P.AVISO_PARADO, 'preparar que não termina não religa');
});
test('reenvio repõe quem foi incluído e não chegou à fila, sem repetir quem já recebeu, nem dias depois', () => {
  const R = novo({ doc: { pessoas: ['P1', 'P2'] } }), inclui = (L, porId = 'L2') => [{ id: ID, evento: ev({ base: R.doc().rev, pessoas: L }) }, porId]; R.limpa(); R.sim.agora = T0 + 50 * H; const e = inclui(['P1', 'P2', 'P3', 'P4', 'L2']); semFila(R, () => certo(R.pede('chkEditar', ...e))); assert.deepEqual(R.chaves(), []);
  assert.equal(certo(R.pede('chkEditar', ...e)).resultado.repetido, true); assert.deepEqual(R.chaves(), K('enviado', ['P3', 'P4']), 'P1 e P2 receberam há 50 h: a chave deles já não é conferida, e o autor não recebe'); R.pede('chkEditar', ...e); R.sim.agora += 20 * H; R.pede('chkEditar', ...e); R.sim.agora += 60 * H; R.pede('chkEditar', ...e); R.roda(); assert.equal(R.env().length, 2);
  const S = novo({ doc: { pessoas: ['P1'] } }); S.limpa(); const i = [{ id: ID, evento: ev({ base: 1, pessoas: ['P1', 'P3', 'P4'] }) }, 'L1']; semFila(S, () => certo(S.pede('chkEditar', ...i))); certo(S.edita('L1', { pessoas: ['P1', 'P4'] })); S.pede('chkEditar', ...i); assert.deepEqual(S.chaves(), K('enviado', ['P4']), 'quem já saiu não recebe'); certo(S.edita('L1', { cancelar: true })); S.limpa(); S.pede('chkEditar', ...i); assert.deepEqual(S.chaves(), []);
});
test('conclusão que não chegou à fila: outro que tenta concluir também a repõe, uma vez', () => {
  for (const quem of ['P1', 'P2', 'L2']) { const R = novo(); cheio(R); R.limpa(); semFila(R, () => certo(R.conclui('P1'))); assert.deepEqual(R.chaves(), []); const r = R.conclui(quem); assert.equal(quem === 'P1' ? r.ok : r.erro, quem === 'P1' ? true : 'ja-concluido'); assert.deepEqual(R.chaves(), K('concluido', ['L1', 'L2', 'S1'])); R.conclui('L2'); R.conclui('P2'); R.sim.agora += 70 * H; R.conclui('L2'); R.roda(); assert.equal(R.env().length, 3); }
  const C = novo(); certo(C.edita('L1', { cancelar: true })); C.limpa(); assert.equal(C.conclui('P1').erro, 'cancelado'); assert.deepEqual(C.chaves(), []);
});
test('turno fechado que não chegou à fila: o reenvio do mesmo pedido repõe; edição do que já estava fechado e reenvio velho, não', () => {
  const R = novo({ enviado: false }), p = turno('T1'); semFila(R, () => certo(R.post(p))); assert.deepEqual(R.chaves(), []); certo(R.post(turno('T1', {}, undefined, 2))); assert.deepEqual(R.chaves(), [], 'edição'); certo(R.post(turno('T1', {}, undefined, 2))); assert.equal(R.env().length, 3); for (const h of [1, 20, 30, 70]) { R.sim.agora = T0 + h * H; certo(R.post(turno('T1', {}, undefined, 2))); R.roda(); } assert.equal(R.env().length, 3);
  const V = novo({ enviado: false }), f = turno('T1', {}, '2026-12-25'); certo(V.post(f)); V.sim.agora = T0 + 49 * H; certo(V.post(f)); assert.equal(V.env().length, 3, 'dia de amanhã fechado hoje e reenviado depois que a chave venceu');
});
test('cadastro ilegível ao concluir, fechar turno ou vencer o prazo: fica no registro, sem dado pessoal, e prepararAvisos mostra até voltar', () => {
  const casos = { concluir: R => { cheio(R); return R.conclui('P1'); }, turno: R => R.post(turno('T1')), prazo: R => ({ ok: !R.roda(PRAZO + 5 * MIN).enviados }) };
  for (const [nome, faz] of Object.entries(casos)) { const R = novo(), f = R.arquivo('Checklist/cadastro.json'), bom = f.c; R.P.AVISO_SITE ||= 'https://exemplo.invalid/linha/'; R.limpa(); if (nome === 'concluir') cheio(R); f.c = '{'; certo(nome === 'concluir' ? R.conclui('P1') : faz(R)); assert.deepEqual(R.chaves(), []);
    assert.ok(R.sim.registros.some(x => /não entrou na fila.*ilegível.*cadastro[.]json/i.test(x)), nome + ': ' + R.sim.registros.join('|')); assert.ok(!/P1|L1|Pessoa|Metro/.test(R.sim.registros.join())); const mostra = () => { const n = R.sim.registros.length; R.ctx.prepararAvisos(); return R.sim.registros.slice(n).join('\n'); }; assert.match(mostra(), /Atenção.*cadastro[.]json/); assert.equal(mostra().match(/cadastro[.]json/g).length, 1); f.c = bom; assert.doesNotMatch(mostra(), /Atenção/); }
});
test('prazo e conclusão no mesmo instante: o documento é relido com a trava; concluído nunca é seguido de "venceu aberto"', () => {
  const corre = (faz, x) => { const R = novo(x), G = R.ctx.LockService.getScriptLock; let ja = false; if (!x) cheio(R); R.limpa(); R.sim.agora = PRAZO + 5 * MIN; R.ctx.LockService = { getScriptLock: () => { const L = G(); return { waitLock(ms) { if (!ja) { ja = true; faz(R); } L.waitLock(ms); }, releaseLock: () => L.releaseLock() }; } }; R.roda(); return R; };
  const A = corre(R => certo(R.conclui('P1'))); assert.equal(A.chaves('chkPrazo').length, 0); assert.deepEqual(A.chaves(), K('concluido', ['L1', 'L2', 'S1'])); assert.deepEqual(corre(R => certo(R.edita('L1', { cancelar: true }))).chaves(), []); assert.deepEqual(corre(R => certo(R.edita('L1', { prazo: iso(PRAZO + 5 * H) }))).chaves(), [], 'adiado');
  const E = corre(R => { R.resp('P1', PERG); certo(R.conclui('P1')); }, { doc: { pessoas: ['P1'] } }); assert.deepEqual(E.chaves('chkPrazo'), K('prazo', ['L1', 'L2', 'S1'], PZ), 'só falta conferir: o turno não recebe'); assert.equal(corre(() => {}).chaves('chkPrazo').length, 6);
  const F = corre(R => { R.sim.leitura = (op, nome) => { if (op === 'getBlob' && nome === ID + '.json') throw new Error('Drive fora'); }; }); assert.deepEqual(F.chaves(), []); F.sim.leitura = null; F.roda(PRAZO + 15 * MIN); assert.equal(F.chaves('chkPrazo').length, 6, 'não deu para reler: tenta na rodada seguinte');
});
test('sem a chave dos avisos, a edição grava o mesmo passo da v7: nada de "novas"', () => {
  for (const avisos of [false, true]) { const R = novo({ avisos, doc: { pessoas: ['P1'] } }); certo(R.edita('L1', { pessoas: ['P1', 'P3'] })); assert.deepEqual(R.doc().passos.at(-1).novas, avisos ? ['P3'] : undefined); assert.equal('novas' in certo(R.pede('chkLer', { id: ID })).doc.passos.at(-1), avisos); }
});
test('concluído ou pedido de conferência com mais de 1 h não é avisado por quem tenta concluir de novo, nem depois de religar ou ampliar a lista', () => {
  for (const [min, sai] of [[59, 3], [61, 0], [20 * 60, 0]]) { const R = novo(); cheio(R); R.limpa(); R.ctx.pararAvisos(); certo(R.conclui('P1')); R.P.AVISO_SITE ||= 'https://exemplo.invalid/linha/'; R.ctx.prepararAvisos(); R.sim.agora += min * MIN; assert.equal(R.conclui('L2').erro, 'ja-concluido'); R.roda(); assert.equal(R.env().length, sai, 'religado depois de ' + min + ' min'); }
  const A = novo({ ev: { ...EV, chkConcluido: { para: ['L1'] } } }); cheio(A); A.limpa(); certo(A.conclui('P1')); assert.equal(A.env().length, 1); A.sim.agora += 2 * H; certo(A.pede('avisoConfig', undefined, 'L1', { av: { config: { rev: 2, geradoEm: iso(A.sim.agora), fuso: 'America/Sao_Paulo', jornadas: [], ev: EV } } })); A.conclui('L2'); A.roda(); assert.equal(A.env().length, 1, 'lista ampliada depois');
  const E = novo({ doc: { pessoas: ['P1'] } }); E.resp('P1', PERG); E.limpa(); semFila(E, () => certo(E.conclui('P1'))); assert.equal(E.doc().status, 'aguardando-conferencia'); E.sim.agora += 61 * MIN; certo(E.conclui('P1')); assert.deepEqual(E.chaves(), []);
  const B = novo({ doc: { pessoas: ['P1'] } }); B.resp('P1', PERG); B.limpa(); semFila(B, () => certo(B.conclui('P1'))); B.sim.agora += 50 * MIN; certo(B.conclui('P1')); assert.deepEqual(B.chaves(), K('conferir', ['L1', 'L2', 'S1']));
});

/* DESAFIO-AVISO */
const QUA = { avulsas: [], lista: [...documento().lista, it('QUA-01', { o: 'Desafio de vácuo', equip: 'EVACUATOR' })] }, LIGA = { ...EV, desafioNok: { on: true, para: LID } };
test('desafio reprovado: desligado ou sem lista nada sai; ligado, cada pessoa da lista uma vez, menos o autor', () => {
  for (const EVS of [EV, { ...EV, desafioNok: { on: false, para: LID } }, { ...EV, desafioNok: { on: true, para: [] } }, { ...EV, desafioNok: { para: LID } }]) { const R = novo({ doc: QUA, ev: EVS }); R.limpa(); R.resp('P1', ['QUA-01'], 'nok'); R.roda(T0 + 5 * MIN); assert.deepEqual(R.chaves(), []); }
  const R = novo({ doc: QUA, ev: LIGA }); R.limpa(); R.resp('P1', ['QUA-01', 'MET-01'], 'ok'); R.resp('P1', ['MET-01'], 'nok'); assert.deepEqual(R.chaves(), [], 'desafio aprovado e NOK de limpeza não avisam');
  const c = { id: ID, eventos: [ev({ item: 'QUA-01', v: 'nok', obs: 'reprovou', semFoto: 'sem câmera' })] }; certo(R.pede('chkResponder', c, 'L2')); assert.deepEqual(R.chaves(), K('desafio', ['L1', 'S1'], 'QUA-01|L2|')); assert.ok(R.sim.envios.every(e => !e.comTrava));
  assert.deepEqual(R.novas('S1').map(m => [m.ev, m.rota, m.dados]), [['desafioNok', 'chk', { id: ID, nome: NOME, desafio: 'Desafio de vácuo' }]]);
  certo(R.pede('chkResponder', c, 'L2')); R.resp('L2', ['QUA-01'], 'nok'); R.roda(T0 + 20 * MIN); assert.equal(R.env().length, 2, 'reenvio e correção do texto não repetem');
});
test('desafio reprovado: corrigido antes de enviar não avisa; o que chega depois de concluído avisa; o reenvio repõe a fila que falhou, só na primeira hora', () => {
  const nok = (x = {}) => ev({ item: 'QUA-01', v: 'nok', obs: 'reprovou', semFoto: 'sem câmera', ...x }); let R = novo({ doc: QUA, ev: LIGA }); R.limpa(); certo(R.pede('chkResponder', { id: ID, eventos: [nok(), ev({ item: 'QUA-01', v: 'ok', obs: 'peça errada' })] }, 'P1')); assert.deepEqual(R.chaves(), []);
  R.resp('P1', PERG.filter(i => i !== 'av-1')); R.confere('P2'); certo(R.conclui('P1')); R.limpa(); assert.equal(R.resp('P2', ['QUA-01'], 'nok').resultados[0].atrasada, true); assert.deepEqual(R.chaves(), K('desafio', ['L1', 'L2', 'S1'], 'QUA-01|P2|'));
  for (const [dt, k] of [[10 * MIN, 3], [2 * H, 0]]) { R = novo({ doc: QUA, ev: LIGA }); R.limpa(); const c = { id: ID, eventos: [nok()] }, f = R.ctx.avisoFila; R.ctx.avisoFila = () => { throw new Error('caiu'); }; certo(R.pede('chkResponder', c, 'P1')); R.ctx.avisoFila = f; assert.deepEqual(R.chaves(), []); R.sim.agora = T0 + dt; certo(R.pede('chkResponder', c, 'P1')); assert.equal(R.chaves('desafioNok').length, k, 'depois de ' + dt / MIN + ' min'); }
});
test('desafio divergente decidido como NOK avisa; o pedido de OS passa pelo receptor', () => {
  const R = novo({ doc: { ...QUA, pedir: true }, ev: LIGA }); R.limpa(); assert.equal(R.doc().pedir, true); R.resp('P1', ['QUA-01'], 'ok', { valor: '5' }); R.resp('P2', ['QUA-01'], 'ok', { valor: '9' }); assert.deepEqual(R.chaves(), []);
  certo(R.um('chkResolver', 'P3', { item: 'QUA-01', v: 'nok', obs: 'refiz e reprovou', vistos: [...R.ctx.contratoTurno().vigentes(R.doc())['QUA-01'].vistos] })); assert.deepEqual(R.chaves(), K('desafio', ['L1', 'L2', 'S1'], 'QUA-01|P3|'));
  R.resp('P1', ['MET-01'], 'nok', { pede: 'os' }); assert.deepEqual(R.doc().pedidos.map(p => [p.item, p.tipo, p.porId]), [['MET-01', 'os', 'P1']]);
});
