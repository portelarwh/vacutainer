// Receptor do Drive v8 (24/12/2026): atendimento aberto há mais de 12 h e versão nova do app. Apps Script em memória, dados fictícios, planta em America/Sao_Paulo (UTC-3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { receptor, chavesAviso } = createRequire(import.meta.url)('../receptor-sim.cjs');

const MIN = 6e4, H = 60 * MIN, iso = ms => new Date(ms).toISOString(), L = t => Date.parse(t + ':00-03:00'), local = ms => iso(ms - 3 * H).slice(0, 16), EQ = 'Gestao/equipe/', SITE = 'https://exemplo.invalid/linha/';
const certo = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r; }, D = '2026-12-24', PARA = ['LI', 'A1'], SO = { man: { on: false }, chkPrazo: { on: false } };
const A12 = { ...SO, aberto12h: { on: true, para: ['LI'] } }, VER = { ...SO, versao: { on: true, para: PARA } };
function novo(agora, ev, props = {}) {
  const P = { TOKEN: 'grava', PASTA_ID: 'x', ...chavesAviso(), AVISO_SITE: SITE, ...props }, R = receptor(P, { agora }), insc = {}, pede = (acao, x, porId = 'ADM', aparelho = 'ap-' + porId) => certo(R.post({ token: 'grava', acao, aparelho, porId, enviadoEm: iso(R.sim.agora), ...x }));
  let rev = 0; const config = e => pede('avisoConfig', { av: { config: { rev: ++rev, geradoEm: iso(R.sim.agora), fuso: 'America/Sao_Paulo', jornadas: [{ c: 'T1', i: '06:00', f: '14:30', de: '2026-01-01', ate: '', dias: [] }], ev: e } } }); config(ev);
  pede('chkCadastro', { chk: { cadastro: { rev: 1, geradoEm: iso(agora), gente: ['A1', 'A2', 'LI'].map(id => ({ id, t: 'T1', p: 'TEC', enviar: false })) } } });
  for (const p of ['A1', 'A2', 'LI']) insc[p] = pede('avisoInscrever', { av: { endpoint: 'https://fcm.googleapis.com/fcm/send/ficticio-' + p } }, p);
  R.sim.envia = msgs => Object.fromEntries(msgs.map(m => [m.k, { status: 201 }])); let n = 0;
  const item = (tecId, ini, x = {}, dia = ini.slice(0, 10)) => { const id = x.id || 'at' + (++n), { apagado, ...y } = x; certo(R.post({ token: 'grava', nome: 'item-mm-' + id + '.json', sub: 'Técnicos/' + (tecId || 'x'), conteudo: JSON.stringify({ origem: { id: tecId }, mm: [{ id, tecId, tec: 'Pessoa Fictícia', ini, fim: '', sit: 'concluida', ...y }], item: { completo: false } }), item: { k: 'mm', id, dia, editadoEm: iso(R.sim.agora), ...(apagado ? { apagado: true } : {}) } })); return id; };
  return { ...R, P, config, pede, item, roda: (t = R.sim.agora) => { R.sim.agora = t; return R.ctx.avisosRodada(); }, saiu: () => R.sim.envios.flatMap(e => e.msgs), novas: p => certo(R.post({ acao: 'avisoNovos', av: { id: insc[p].id, chave: insc[p].chave } })).mensagens,
    site: (versao, x) => { R.sim.site = () => ({ status: 200, texto: JSON.stringify({ versao, geradoEm: iso(R.sim.agora) }), ...x }); }, mede: t => { const a = R.sim.uso.drive, b = R.sim.uso.trava; R.sim.agora = t; R.ctx.avisosRodada(); return [R.sim.uso.drive - a, R.sim.uso.trava - b]; } };
}
const quem = R => R.saiu().map(m => [m.porId, m.dados, m.rota]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));

test('12 h: só depois de 12 h, uma vez por atendimento, ao técnico e a quem está em para, com a quantidade', () => {
  const R = novo(L(D + 'T06:00'), A12); R.item('A1', D + 'T06:00'); R.item('A1', D + 'T06:05'); R.item('A2', D + 'T06:10'); R.roda(L(D + 'T18:00')); assert.deepEqual(quem(R), [], '12 h em ponto ainda não');
  R.roda(L(D + 'T18:11')); assert.deepEqual(quem(R), [['A1', { abertos: 2, seus: 2 }, 'man'], ['A2', { abertos: 1, seus: 1 }, 'man'], ['LI', { abertos: 3 }, 'ges']]); assert.ok(R.sim.envios.every(e => !e.comTrava));
  assert.deepEqual(R.novas('LI').map(m => [m.ev, m.dados, m.rota]), [['aberto12h', { abertos: 3 }, 'ges']]); assert.ok(!/Fictícia|at1|A1/.test(JSON.stringify(R.novas('LI').map(m => m.dados))));
  for (let t = L(D + 'T18:21'); t < L('2026-12-27T00:00'); t += 10 * MIN) R.roda(t); assert.equal(R.saiu().length, 3, 'três dias depois, com tudo ainda aberto: nada de novo');
  const S = novo(L(D + 'T06:00'), A12); S.item('A1', D + 'T06:00'); S.roda(L(D + 'T18:05')); S.item('A1', D + 'T06:30'); S.roda(L(D + 'T18:35')); assert.deepEqual(quem(S), [['A1', { abertos: 1, seus: 1 }, 'man'], ['A1', { abertos: 1, seus: 1 }, 'man'], ['LI', { abertos: 1 }, 'ges'], ['LI', { abertos: 1 }, 'ges']], 'o segundo aviso só fala do que ainda não foi dito');
  const T = novo(L(D + 'T06:00'), { ...A12, aberto12h: { on: true, para: ['A1', 'NAO-EXISTE'] } }); T.item('A1', D + 'T06:00'); T.item('A2', D + 'T06:00'); T.item('SAIU', D + 'T06:00'); T.roda(L(D + 'T18:05')); assert.deepEqual(quem(T), [['A1', { abertos: 3, seus: 1 }, 'man'], ['A2', { abertos: 1, seus: 1 }, 'man']], 'técnico que também está em para recebe um só; quem saiu do cadastro não recebe');
  const U = novo(L(D + 'T06:00'), { ...A12, aberto12h: { on: true } }); U.item('A1', D + 'T06:00'); U.roda(L(D + 'T18:05')); assert.deepEqual(quem(U), [['A1', { abertos: 1, seus: 1 }, 'man']], 'sem lista: só o técnico');
});

test('12 h: não avisa fechado, cancelado, apagado, com Continua, com motivo de pendente, sem hora, sem ID, nem desligado', () => {
  const casos = { fechado: { fim: D + 'T07:00' }, fechadoComFalta: { fim: D + 'T07:00', _andamento: true }, cancelado: { sit: 'cancelada' }, continua: { _continua: { dia: D, turno: 'T1', motivo: 'peca', em: iso(L(D + 'T07:00')) } }, motivo: { sit: 'pendente', motivoPend: 'peca' }, semHora: { ini: '' }, soData: { ini: D }, estranha: { ini: 'ontem cedo' }, semId: { tecId: ' ' } };
  for (const [n, x] of Object.entries(casos)) { const R = novo(L(D + 'T06:00'), A12); R.item('A1', D + 'T06:00', x, D); R.roda(L(D + 'T18:05')); assert.deepEqual(quem(R), [], n); }
  const P = novo(L(D + 'T06:00'), A12), id = P.item('A1', D + 'T06:00'); P.item('A1', D + 'T06:00', { id, apagado: true }); P.roda(L(D + 'T18:05')); assert.deepEqual(quem(P), [], 'apagado');
  const Q = novo(L(D + 'T06:00'), A12); Q.item('A1', D + 'T06:00', { sit: 'pendente' }); Q.roda(L(D + 'T18:05')); assert.equal(quem(Q).length, 2, 'pendente sem motivo e sem hora de fim está aberto');
  const U = novo(L(D + 'T06:00'), A12); U.item('A1', iso(L(D + 'T06:00')), {}, D); U.roda(L(D + 'T18:05')); assert.equal(quem(U).length, 2, 'hora com fuso vira a da planta');
  const C = novo(L(D + 'T06:00'), A12), ic = C.item('A1', D + 'T06:00', { _continua: { dia: D, turno: 'T1', motivo: 'peca', em: iso(L(D + 'T07:00')) } }); C.roda(L(D + 'T18:05')); C.item('A1', D + 'T06:00', { id: ic, _continua: null }); C.roda(L(D + 'T18:15')); assert.equal(quem(C).length, 2, 'Continua desmarcado: avisa');
  for (const ev of [SO, { ...SO, aberto12h: { on: false, para: ['LI'] } }]) { const R = novo(L(D + 'T06:00'), ev); R.item('A1', D + 'T06:00'); R.roda(L(D + 'T18:05')); assert.deepEqual(quem(R), [], 'desligado'); }
  const S = novo(L(D + 'T06:00'), A12); S.item('A1', D + 'T06:00'); S.ctx.pararAvisos(); S.roda(L(D + 'T18:05')); assert.deepEqual(quem(S), []); assert.equal(S.arquivo('Checklist/avisos/envios-2026-12-24.json'), null, 'avisos parados');
});

test('12 h: vale para quem começou entre 12 h e 35 h atrás; o que chega tarde dentro disso avisa uma vez, e depois nunca', () => {
  for (const [ini, sai] of [['2026-12-23T07:10', true], ['2026-12-23T07:00', false], ['2026-12-20T08:00', false], [D + 'T07:00', false]]) { const R = novo(L(D + 'T18:00'), A12); R.item('A1', ini); R.roda(L(D + 'T18:05')); assert.equal(quem(R).length, sai ? 2 : 0, ini); }
  for (const ini of ['00:00', '01:30', '08:59', '11:59', '12:00', '20:59', '21:00', '23:59']) for (const atraso of [0, 13, 24, 34, 40]) { const t0 = L(D + 'T' + ini), R = novo(t0, A12); let posto = false; for (let t = t0 + 7 * MIN; t < t0 + 90 * H; t += 30 * MIN) { if (!posto && t >= t0 + atraso * H) { R.sim.agora = t; R.item('A1', local(t0)); posto = true; } R.roda(t); } assert.equal(quem(R).length, atraso < 35 ? 2 : 0, ini + ' +' + atraso + ' h'); }
});

test('12 h: duas rodadas com a mesma leitura não repetem; envio que falha não volta; dia ilegível fica no registro', () => {
  const R = novo(L(D + 'T06:00'), A12), um = R.item('A1', D + 'T06:00'); R.item('A1', D + 'T06:01'); R.sim.agora = L(D + 'T18:05'); let dentro = false; const G = R.ctx.LockService.getScriptLock; R.ctx.LockService = { getScriptLock: () => { const T = G(); return { waitLock(ms) { if (!dentro) { dentro = true; R.item('A2', D + 'T06:00'); R.item('A1', D + 'T06:00', { id: um, fim: D + 'T18:00' }); R.ctx.avisosRodada(); } T.waitLock(ms); }, releaseLock: () => T.releaseLock() }; } }; R.roda();
  const V = {}; for (const m of R.saiu()) V[m.porId] = (V[m.porId] || 0) + m.dados.abertos; assert.deepEqual(V, { A1: 1, A2: 1, LI: 2 }, 'cada atendimento contado uma vez para cada pessoa; o que fechou antes da trava não conta');
  const F = novo(L(D + 'T06:00'), A12); F.item('A1', D + 'T06:00'); F.sim.envia = () => ({}); F.roda(L(D + 'T18:05')); F.roda(L(D + 'T18:15')); assert.equal(F.saiu().length, 2);
  const X = novo(L(D + 'T06:00'), A12); X.item('A1', D + 'T06:00'); X.arquivo(EQ + D + '.json').c = '{'; X.roda(L(D + 'T18:05')); assert.deepEqual(quem(X), []); assert.ok(X.sim.registros.some(r => r.includes(D + '.json'))); assert.ok(!X.sim.registros.join().includes('A1'));
  const C = novo(L(D + 'T06:00'), A12); C.item('A1', D + 'T06:00'); const f = C.arquivo('Checklist/cadastro.json'), bom = f.c; f.c = '{'; C.roda(L(D + 'T18:05')); assert.ok(C.sim.registros.some(r => r.includes('cadastro.json'))); f.c = bom; C.roda(L(D + 'T18:15')); assert.equal(quem(C).length, 2, 'cadastro que voltou: avisa');
});

test('12 h: leituras do Drive', () => {
  const dia = ev => { const R = novo(L(D + 'T00:00'), ev), q = []; for (const h of ['01', '08', '09']) R.item('A1', D + 'T' + h + ':00'); R.pede('avisoContato', { av: { fila: 0 } }, 'A1'); for (let t = L('2026-12-25T00:00'); t < L('2026-12-26T00:00'); t += 10 * MIN) q.push(R.mede(t)); return { q, soma: q.reduce((s, x) => s + x[0], 0), max: Math.max(...q.map(x => x[0])), trava: q.reduce((s, x) => s + x[1], 0) }; };
  const base = { man: { on: true }, chkPrazo: { on: true } }, nada = dia(base), desl = dia({ ...base, aberto12h: { on: false, para: ['LI'] }, versao: { on: false, para: ['LI'] } }), lig = dia({ ...base, aberto12h: { on: true, para: ['LI'] } }); assert.deepEqual(desl, nada, 'desligado: as mesmas leituras e travas, rodada a rodada');
  const vazio = ev => { const R = novo(L(D + 'T10:00'), ev); R.roda(); return R.mede(L(D + 'T10:10'))[0]; }, a = vazio(SO), b = vazio(A12);
  if (process.env.MEDE) console.log('12 h, dia inteiro: desligado ' + nada.soma + ' (máx. ' + nada.max + '), ligado ' + lig.soma + ' (máx. ' + lig.max + '); rodada sem atendimento: ' + a + ' e ' + b); assert.ok(lig.soma > nada.soma && lig.soma - nada.soma <= 144 * 16, 'a mais por rodada, em média: ' + (lig.soma - nada.soma) / 144); assert.ok(b - a <= 12);
});

test('versão: a primeira leitura só guarda; versão maior avisa uma vez, só a quem está em para', () => {
  const R = novo(L(D + 'T08:00'), VER); R.site('3.2.9'); R.roda(); assert.deepEqual(quem(R), []); R.site('3.2.10'); R.roda(L(D + 'T08:50')); assert.deepEqual(quem(R), [], 'antes de 1 h não consulta'); R.roda(L(D + 'T09:00'));
  assert.deepEqual(quem(R), [['A1', { versao: '3.2.10' }, ''], ['LI', { versao: '3.2.10' }, '']]); assert.deepEqual(R.novas('LI').map(m => [m.ev, m.dados, m.rota]), [['versao', { versao: '3.2.10' }, '']]); assert.ok(R.sim.envios.every(e => !e.comTrava));
  for (let t = L(D + 'T09:10'); t < L('2026-12-28T00:00'); t += 10 * MIN) R.roda(t); assert.equal(R.saiu().length, 2, 'uma vez por versão'); assert.ok(R.sim.visitas.every(v => v.url === SITE + 'versao.json' && v.followRedirects === false && v.muteHttpExceptions === true && !v.comTrava && !v.payload));
  R.site('3.2.9'); R.roda(L('2026-12-28T01:00')); R.site('3.2.10'); R.roda(L('2026-12-28T03:00')); assert.equal(R.saiu().length, 2, 'menor não avisa nem troca a guardada'); R.site('3.3.0'); R.roda(L('2026-12-28T05:00')); assert.equal(R.saiu().length, 4);
});

test('versão: no máximo uma consulta por hora, mesmo com erro, e nenhuma quando desligado, parado ou sem ninguém', () => {
  for (const faz of [R => R.site('3.2.1'), R => { R.sim.site = () => { throw new Error('DNS ' + SITE); }; }, R => R.site('3.2.1', { status: 500 })]) { const R = novo(L(D + 'T00:00'), VER), q = [], s = () => R.sim.visitas.length; faz(R); for (let t = L(D + 'T00:00'); t < L('2026-12-25T00:00'); t += 10 * MIN) { const n = s(); R.roda(t); if (s() > n) q.push(t); } assert.equal(q.length, 24); assert.ok(q.every((t, i) => !i || t - q[i - 1] >= H)); assert.ok(!R.sim.registros.join().includes('exemplo')); }
  for (const ev of [SO, { versao: { on: false, para: ['LI'] } }, { versao: { on: true, para: [] } }, { versao: { on: true } }]) { const R = novo(L(D + 'T08:00'), ev); R.site('3.2.1'); R.roda(); R.roda(L(D + 'T10:00')); assert.equal(R.sim.visitas.length, 0, JSON.stringify(ev)); }
  const X = novo(L(D + 'T08:00'), VER); X.site('3.2.1'); X.ctx.PropertiesService.getScriptProperties = (g => () => ({ ...g(), setProperties: () => { throw new Error('cota'); } }))(X.ctx.PropertiesService.getScriptProperties); X.roda(); assert.equal(X.sim.visitas.length, 0, 'sem conseguir anotar a hora, não consulta');
  const P = novo(L(D + 'T08:00'), VER); P.site('3.2.1'); P.P.AVISO_PARADO = '1'; P.roda(); assert.equal(P.sim.visitas.length, 0);
  const O = novo(L(D + 'T08:00'), VER); O.site('3.2.1'); O.sim.travaOcupada = true; O.roda(); assert.equal(O.sim.visitas.length, 0); O.sim.travaOcupada = false; O.roda(L(D + 'T08:10')); assert.equal(O.sim.visitas.length, 1);
  const W = novo(L(D + 'T08:00'), VER); let dentro = false; W.site('3.2.1'); const G = W.ctx.LockService.getScriptLock; W.roda(); W.ctx.LockService = { getScriptLock: () => { const T = G(); return { waitLock(ms) { if (!dentro) { dentro = true; W.ctx.avisosRodada(); } T.waitLock(ms); }, releaseLock: () => T.releaseLock() }; } }; W.sim.visitas.length = 0; W.roda(L(D + 'T09:10')); assert.ok(dentro); assert.equal(W.sim.visitas.length, 1, 'duas rodadas ao mesmo tempo: uma consulta');
});

test('versão: resposta estranha não avisa e não troca a guardada', () => {
  const ruins = { redireciona: { status: 302 }, falta: { status: 404 }, parcial: { status: 206 }, naoJson: { texto: '<html>' }, lista: { texto: '["3.2.9"]' }, nulo: { texto: 'null' }, numero: { texto: '{"versao":4}' }, dev: { texto: '{"versao":"dev"}' }, sufixo: { texto: '{"versao":"3.3.0-beta"}' }, marca: { texto: '{"versao":"9.9.9<b>"}' }, enorme: { texto: JSON.stringify({ versao: '9.9.9', x: 'x'.repeat(3000) }) }, cabecalho: { texto: '{"versao":"9.9.9"}', cab: { 'Content-Length': '50000000' } }, comprida: { texto: '{"versao":"99999.1.1"}' } };
  for (const [n, x] of Object.entries(ruins)) { const R = novo(L(D + 'T08:00'), VER); R.site('3.2.1'); R.roda(); R.site('3.2.2', x); R.roda(L(D + 'T09:10')); assert.equal(R.sim.visitas.length, 2); assert.deepEqual(quem(R), [], n); assert.equal(JSON.parse(R.P.AVISO_VERSAO).v, '3.2.1', n); R.site('3.2.2'); R.roda(L(D + 'T10:20')); assert.equal(R.saiu().length, 2, n + ': depois avisa'); }
  for (const g of ['{', '[]', '{"v":"x"}', '{"v":"3.2.0","em":"2099-01-01T00:00:00.000Z"}']) { const R = novo(L(D + 'T08:00'), VER, { AVISO_VERSAO: g }); R.site('3.2.1'); R.roda(); assert.equal(JSON.parse(R.P.AVISO_VERSAO).v, '3.2.1', g); assert.equal(R.saiu().length, g.includes('3.2.0') ? 2 : 0, g); }
});

test('versão: endereço da página, desligar e religar, fila que não grava, e a página fora do ar não segura os outros avisos', () => {
  for (const [s, u] of [['https://exemplo.invalid/linha', SITE], ['https://exemplo.invalid/linha/index.html', SITE], ['https://exemplo.invalid/linha/?a=1#b', SITE], ['https://exemplo.invalid', 'https://exemplo.invalid/']]) { const R = novo(L(D + 'T08:00'), VER, { AVISO_SITE: s }); R.site('3.2.1'); R.roda(); assert.equal(R.sim.visitas[0].url, u + 'versao.json', s); }
  const R = novo(L(D + 'T08:00'), VER); R.site('3.2.1'); R.roda(); R.config({ ...SO, versao: { on: false, para: PARA } }); R.roda(L(D + 'T08:10')); assert.ok(!('AVISO_VERSAO' in R.P)); R.site('3.2.5'); R.sim.agora = L('2026-12-26T08:00'); R.config(VER); R.roda(); assert.deepEqual(quem(R), [], 'religar começa de novo'); assert.equal(JSON.parse(R.P.AVISO_VERSAO).v, '3.2.5');
  const F = novo(L(D + 'T08:00'), VER); F.site('3.2.1'); F.roda(); F.site('3.2.2'); F.sim.falha = (op, nome) => { if (/envios/.test(nome)) throw new Error('Drive fora'); }; F.roda(L(D + 'T09:10')); assert.equal(JSON.parse(F.P.AVISO_VERSAO).v, '3.2.1', 'não entrou na fila: tenta na hora seguinte'); F.sim.falha = null; F.roda(L(D + 'T10:20')); assert.equal(F.saiu().length, 2); F.roda(L(D + 'T11:30')); assert.equal(F.saiu().length, 2);
  const C = novo(L(D + 'T08:00'), VER), f = C.arquivo('Checklist/cadastro.json'), bom = f.c; C.site('3.2.1'); C.roda(); C.site('3.2.2'); f.c = '{'; C.roda(L(D + 'T09:10')); assert.equal(JSON.parse(C.P.AVISO_VERSAO).v, '3.2.1'); f.c = bom; C.roda(L(D + 'T10:20')); assert.equal(C.saiu().length, 2, 'cadastro ilegível não perde o aviso');
  const O = novo(L(D + 'T06:00'), { ...A12, versao: { on: true, para: PARA } }); O.item('A1', D + 'T06:00'); let antes = -1; O.sim.site = () => { antes = O.saiu().length; throw new Error('fora'); }; O.sim.agora = L(D + 'T18:05'); assert.equal(O.roda().motivo, 'enviado'); assert.equal(antes, 2, 'os outros saem antes da consulta');
  const E = novo(L(D + 'T08:00'), VER); E.site('3.2.1'); E.roda(); E.site('3.2.2'); E.pasta('Checklist/avisos').createFile('envios-2026-12-24.json', '{'); E.roda(L(D + 'T09:10')); assert.equal(JSON.parse(E.P.AVISO_VERSAO).v, '3.2.1', 'fila ilegível'); assert.deepEqual(quem(E), []);
});

test('12 h: o atendimento é relido com a trava: fechado, com Continua ou apagado nesse instante não avisa', () => {
  const corre = faz => { const R = novo(L(D + 'T06:00'), A12), id = R.item('A1', D + 'T06:00'), G = R.ctx.LockService.getScriptLock; let ja = false; R.sim.agora = L(D + 'T18:05'); R.ctx.LockService = { getScriptLock: () => { const T = G(); return { waitLock(ms) { if (!ja) { ja = true; faz(R, id); } T.waitLock(ms); }, releaseLock: () => T.releaseLock() }; } }; R.roda(); assert.ok(ja); return R; };
  for (const x of [{ fim: D + 'T18:04' }, { _continua: { dia: D, turno: 'T1', motivo: 'peca', em: iso(L(D + 'T18:04')) } }, { apagado: true }, { sit: 'cancelada' }]) assert.deepEqual(quem(corre((R, id) => R.item('A1', D + 'T06:00', { id, ...x }))), [], JSON.stringify(x));
  assert.equal(quem(corre(() => {})).length, 2); const troca = corre((R, id) => R.item('A2', D + 'T06:00', { id })); assert.deepEqual(quem(troca).map(q => q[0]), ['A2', 'LI'], 'mudou o técnico: avisa o de agora');
  const F = corre(R => { R.sim.leitura = (op, nome) => { if (op === 'getBlob' && nome === D + '.json') throw new Error('Drive fora'); }; }); assert.deepEqual(quem(F), []); F.sim.leitura = null; F.roda(L(D + 'T18:15')); assert.equal(quem(F).length, 2, 'não deu para reler: tenta na rodada seguinte');
});

test('12 h: corrigir o início não avisa de novo o mesmo atendimento', () => {
  for (const dias of [1, 2, 3, 6]) { const R = novo(L(D + 'T06:00'), A12), id = R.item('A1', D + 'T06:00'), t = L(D + 'T18:05') + dias * 24 * H; R.roda(L(D + 'T18:05')); assert.equal(quem(R).length, 2); R.sim.agora = t - H; R.item('A1', D + 'T06:00', { id, apagado: true }); R.item('A1', local(t - 12 * H - 5 * MIN), { id }); R.roda(t); assert.equal(quem(R).length, 2, dias + ' dia(s) depois');
    R.item('A1', local(t - 12 * H - 5 * MIN)); R.roda(t + 10 * MIN); assert.deepEqual(quem(R).slice(2).length, 2); assert.ok(R.saiu().slice(2).every(m => m.dados.abertos === 1), 'só o outro é novo'); }
  const X = novo(L(D + 'T06:00'), A12), id = X.item('A1', D + 'T06:00'); X.roda(L(D + 'T18:05')); X.arquivo('Checklist/avisos/envios-' + D + '.json').c = '{'; const t = L('2026-12-27T18:05'); X.sim.agora = t; X.item('A1', D + 'T06:00', { id, apagado: true }); X.item('A1', '2026-12-27T06:00', { id }); X.roda(t); assert.equal(quem(X).length, 2, 'sem saber o que já foi dito, não avisa'); assert.ok(X.sim.registros.some(r => r.includes('envios-' + D + '.json')));
});
