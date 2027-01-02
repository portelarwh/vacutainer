// Receptor do Drive v9 (01/01/2027): registros do celular (parada do operador, decisão do líder, tempo por atividade e pedido do NOK). Contrato: CELULAR/RECEPTOR-V9.md, seção 5. Dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { receptor } = createRequire(import.meta.url)('../receptor-sim.cjs');

const T0 = Date.parse('2027-01-04T12:00:00Z'), MIN = 6e4, DIA = 864e5, iso = ms => new Date(ms).toISOString(), ARQ = 'Registros/2027-01-04.json';
function certo(r, m) { assert.equal(r.ok, true, (m || '') + ' ' + JSON.stringify(r)); assert.equal(r.v, 9); assert.ok(r.agora); return r; }
function nega(r, erro, m) { assert.equal(r.ok, false, (m || '') + ' ' + JSON.stringify(r)); assert.equal(r.erro, erro, (m || '') + ' ' + JSON.stringify(r)); assert.equal(r.v, 9); return r; }
const novo = (props = {}) => { const R = receptor({ TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x', ACESSO_ADM: 'A1', ...props }, { agora: T0 }); return { ...R, manda: (registros, x = {}) => R.post({ token: 'grava', acao: 'regEnviar', aparelho: 'ap-1', enviadoEm: iso(T0), reg: { registros }, ...x }) }; };
const comum = (tipo, pre, n, x) => ({ v: 1, tipo, id: `${pre}-20270104-${String(n).padStart(6, 'a')}`, dia: '2027-01-04', turno: '1', porId: 'P1', aparelho: 'ap-1', criadoEm: iso(T0 - 30 * MIN), editadoEm: iso(T0 - 20 * MIN), ...x });
const parada = (n = 1, x) => comum('parada', 'par', n, { maq: 'EQ01', botao: 'parada', cod: 'MEC', inicioEm: iso(T0 - 30 * MIN), fimEm: iso(T0 - 20 * MIN), motivo: 'Ajuste', obs: '', ...x });
const decisao = (n = 1, x) => comum('decisao', 'dec', n, { porId: 'L1', parada: `par-20270104-${String(n).padStart(6, 'a')}`, escolha: 'linha', causaMaq: 'EQ01', juntarA: '', obs: '', ...x });
const tempo = (n = 1, x) => comum('tempo', 'tmp', n, { chk: 'chk-1', item: 'MET-01', previstoMin: 5, realS: 312, inicioEm: iso(T0 - 30 * MIN), fimEm: iso(T0 - 20 * MIN), pausas: [{ de: iso(T0 - 28 * MIN), ate: iso(T0 - 26 * MIN), motivo: 'chamado' }], ...x });
const pedido = (n = 1, x) => comum('pedido', 'ped', n, { chk: 'chk-1', item: 'cl|TEMP', pede: 'os', equip: 'EQ01', texto: 'Vazamento', ...x });
const FAZ = { parada, decisao, tempo, pedido }, sem = (o, k) => { const c = { ...o }; delete c[k]; return c; };
const um = (R, r, x) => certo(R.manda([r], x)).resultados[0], ruim = (R, r, campo, m) => { const q = um(R, r); assert.equal(q.ok, false, m + ' ' + JSON.stringify(q)); assert.deepEqual([q.erro, q.campo], ['invalido', campo], m + ' ' + JSON.stringify(q)); };

test('pacote válido: os quatro tipos entram num arquivo por dia, só com os campos do contrato', () => {
  const R = novo(), L = [parada(), decisao(), tempo(), pedido()], r = certo(R.manda(L.map(x => ({ ...x, extra: 1, nome: 'Ana' })))); assert.deepEqual(r.resultados, L.map(x => ({ id: x.id, ok: true })));
  const D = R.json(ARQ), fica = Object.fromEntries(L.map(x => [x.id, { ...x, recebidoEm: iso(T0), r: 1 }])); fica[L[1].id] = { ...fica[L[1].id], inicioEm: '', fimEm: '' }; assert.deepEqual(D, { a: 'linha-registros', v: 1, dia: '2027-01-04', rev: 1, em: iso(T0), itens: fica });
  assert.equal(R.sim.gravacoes.length, 1, 'uma gravação'); assert.ok(R.sim.gravacoes.every(g => g.comTrava)); assert.equal(R.sim.presa(), false);
  const aberta = parada(2, { fimEm: '', cod: undefined, motivo: undefined, obs: undefined }); assert.equal(um(R, aberta).ok, true); assert.deepEqual([R.json(ARQ).itens[aberta.id].fimEm, R.json(ARQ).itens[aberta.id].cod], ['', '']);
  const t = tempo(3, { previstoMin: undefined, realS: undefined, inicioEm: undefined, fimEm: undefined, pausas: undefined }); assert.equal(um(R, t).ok, true); const g = R.json(ARQ).itens[t.id]; assert.deepEqual([g.previstoMin, g.realS, g.inicioEm, g.pausas], [null, null, '', []], 'não medido é vazio, nunca zero');
});

test('pacote misto: cada campo obrigatório retirado ou vazio recusa só aquele registro; os bons entram', () => {
  const base = ['v', 'tipo', 'id', 'dia', 'turno', 'porId', 'aparelho', 'criadoEm', 'editadoEm'], obriga = { parada: ['maq', 'botao', 'inicioEm'], decisao: ['parada', 'escolha', 'causaMaq'], tempo: ['chk', 'item'], pedido: ['chk', 'item', 'pede'] };
  for (const [tipo, faz] of Object.entries(FAZ)) for (const k of [...base, ...obriga[tipo]]) for (const v of [undefined, '', null, {}, []]) {
    const R = novo(), q = { ...sem(faz(1), k), ...(v === undefined ? {} : { [k]: v }) }, r = certo(R.manda([parada(8), q, pedido(9)])).resultados, campo = r[1].campo; assert.deepEqual(r.map(x => x.ok), [true, false, true], tipo + ' ' + k + ' ' + JSON.stringify(v)); assert.equal(r[1].erro, 'invalido');
    assert.ok(campo === k || (k === 'tipo' && campo === 'tipo'), tipo + ' sem ' + k + ' acusou ' + campo); assert.deepEqual(Object.keys(R.json(ARQ).itens).sort(), [parada(8).id, pedido(9).id].sort());
  }
  const R = novo(); for (const x of [null, 'a', 7, []]) { const r = certo(R.manda([x, parada()])).resultados; assert.deepEqual([r[0].ok, r[0].campo, r[1].ok], [false, 'registro', true]); }
  const so = novo(), r = certo(so.manda([{}, null])); assert.deepEqual(r.resultados.map(x => x.ok), [false, false]); assert.equal(so.raiz.pastas.length, 0, 'sem registro bom, nem a pasta é criada'); assert.equal(so.sim.uso.trava, 0);
});

test('formatos: id, datas, limites e combinações de cada tipo', () => {
  const R = novo(), longo = n => 'x'.repeat(n), casos = [
    [parada(1, { v: 2 }), 'v'], [parada(1, { tipo: 'outro' }), 'tipo'], ...['par-20270104-curto', 'par-20270104-ABCDEF', 'dec-20270104-aaaaaa', 'par-20270230-aaaaaa', 'par-20270106-aaaaaa', 'par-2027-01-04-aaaaaa', '../par-20270104-aaaaaa', ' par-20270104-aaaaaa', '__proto__'].map(id => [parada(1, { id }), 'id']),
    [parada(1, { dia: '2027-02-30' }), 'dia'], [parada(1, { dia: '04/01/2027' }), 'dia'], [parada(1, { turno: longo(21) }), 'turno'], [parada(1, { turno: 1 }), 'turno'], [parada(1, { porId: 'a@b' }), 'porId'], [parada(1, { aparelho: longo(61) }), 'aparelho'], [parada(1, { editadoEm: '2027-01-04 10:00' }), 'editadoEm'], [parada(1, { editadoEm: iso(T0 + DIA + 1) }), 'editadoEm'], [parada(1, { apagado: 'sim' }), 'apagado'],
    [parada(1, { maq: longo(81) }), 'maq'], [parada(1, { botao: 'PARADA' }), 'botao'], [parada(1, { inicioEm: '10:00' }), 'inicioEm'], [parada(1, { fimEm: iso(T0 - 31 * MIN) }), 'fimEm'], [parada(1, { fimEm: 0 }), 'fimEm'], [parada(1, { motivo: longo(121) }), 'motivo'], [parada(1, { obs: longo(301) }), 'obs'], [parada(1, { cod: 9 }), 'cod'], [parada(1, { corrigida: 1 }), 'corrigida'],
    [decisao(1, { parada: 'par-20270104-bbbbbb' }), 'parada'], [decisao(1, { parada: 'dec-20270104-aaaaa1' }), 'parada'], [decisao(1, { escolha: 'nada' }), 'escolha'], [decisao(1, { escolha: 'juntar' }), 'juntarA'], [decisao(1, { inicioEm: iso(T0) }), 'fimEm'], [decisao(1, { fimEm: iso(T0) }), 'inicioEm'], [decisao(1, { inicioEm: iso(T0), fimEm: iso(T0 - 1) }), 'fimEm'],
    [tempo(1, { realS: 0 }), 'realS'], [tempo(1, { realS: -1 }), 'realS'], [tempo(1, { realS: 1.5 }), 'realS'], [tempo(1, { realS: '30' }), 'realS'], [tempo(1, { realS: 86401 }), 'realS'], [tempo(1, { previstoMin: -1 }), 'previstoMin'], [tempo(1, { previstoMin: '5' }), 'previstoMin'], [tempo(1, { fimEm: iso(T0 - 31 * MIN) }), 'fimEm'], [tempo(1, { pausas: {} }), 'pausas'], [tempo(1, { pausas: [{}] }), 'pausas'], [tempo(1, { pausas: [{ de: iso(T0), ate: iso(T0 - 1) }] }), 'pausas'], [tempo(1, { pausas: Array(21).fill({ de: iso(T0) }) }), 'pausas'], [tempo(1, { chk: '../x' }), 'chk'], [tempo(1, { item: longo(71) }), 'item'],
    [pedido(1, { pede: 'compra' }), 'pede'], [pedido(1, { texto: longo(301) }), 'texto'], [pedido(1, { equip: longo(81) }), 'equip']];
  for (const [x, campo] of casos) ruim(R, x, campo, JSON.stringify(x).slice(0, 90)); assert.equal(R.raiz.pastas.length, 0);
  for (const x of [parada(1, { inicioEm: '2027-01-04T08:30:00-03:00', fimEm: '2027-01-04T11:40:00Z' }), decisao(2, { escolha: 'maquina', causaMaq: '' }), decisao(3, { escolha: 'juntar', causaMaq: '', juntarA: 'P-77' }), decisao(4, { inicioEm: iso(T0 - MIN), fimEm: iso(T0) }), tempo(5, { previstoMin: 0, realS: 1 }), parada(6, { id: 'par-20270105-aaaaaa' }), parada(7, { apagado: true, corrigida: true })]) assert.equal(um(R, x).ok, true, JSON.stringify(x));
  assert.ok(R.json('Registros/2027-01-05.json')); assert.equal(R.json(ARQ).itens[parada(7).id].apagado, true);
});

test('reenvio, correção, versão antiga e conflito: um registro por id, vale o mais novo', () => {
  const R = novo(), a = parada(1, { fimEm: '', editadoEm: iso(T0 - 5 * MIN) }), b = { ...a, fimEm: iso(T0), editadoEm: iso(T0) }; assert.deepEqual(um(R, a), { id: a.id, ok: true }); const n = R.sim.gravacoes.length; assert.equal(um(R, a).repetido, true); assert.equal(R.sim.gravacoes.length, n, 'repetido não grava');
  R.sim.agora = T0 + MIN; assert.deepEqual(um(R, b), { id: a.id, ok: true }); assert.deepEqual([R.json(ARQ).rev, R.json(ARQ).itens[a.id].r, R.json(ARQ).itens[a.id].recebidoEm], [2, 2, iso(T0 + MIN)]); assert.equal(um(R, a).antigo, true); assert.equal(R.json(ARQ).itens[a.id].fimEm, iso(T0)); assert.equal(um(R, { ...b, obs: 'outra' }).erro, 'conflito');
  assert.equal(um(R, { ...b, editadoEm: '2027-01-04T09:30:00-03:00', obs: 'fuso' }).ok, true, 'compara o instante, não o texto'); assert.equal(R.json(ARQ).itens[a.id].obs, 'fuso'); assert.equal(Object.keys(R.json(ARQ).itens).length, 1);
  const S = novo(), r = certo(S.manda([a, b, a])).resultados; assert.deepEqual(r.map(x => [!!x.ok, !!x.antigo]), [[true, false], [true, false], [true, true]], 'duas edições no mesmo pacote'); assert.equal(S.json(ARQ).itens[a.id].fimEm, iso(T0));
  assert.equal(um(R, { ...b, editadoEm: iso(T0 + 50 * MIN), porId: 'P2' }).erro, 'outra-pessoa', 'só o dono muda a parada'); const d = decisao(); um(R, d); assert.equal(um(R, { ...d, porId: 'L2', escolha: 'maquina', editadoEm: iso(T0) }).ok, true); assert.equal(R.json(ARQ).itens[d.id].porId, 'L2', 'outro líder corrige a decisão');
});

test('falha no meio da escrita: avisa, e o reenvio termina sem duplicar', () => {
  const R = novo(), L = [parada(1), parada(2, { id: 'par-20270103-aaaaaa' }), tempo(3)]; R.sim.falha = (op, nome) => { if (nome === '2027-01-03.json') throw new Error('Drive fora'); };
  const r = nega(R.manda(L), 'falha'); assert.equal(r.tentar, true); assert.ok(!JSON.stringify(r).includes('Drive fora')); assert.equal(R.sim.presa(), false); R.sim.falha = null; assert.deepEqual(certo(R.manda(L)).resultados.map(x => !!x.repetido), [true, false, true]); assert.equal(Object.keys(R.json(ARQ).itens).length, 2); assert.equal(Object.keys(R.json('Registros/2027-01-03.json').itens).length, 1);
  R.sim.falha = op => { if (op === 'setContent') throw new Error('x'); }; nega(R.manda([parada(4)]), 'falha'); R.sim.falha = null; assert.equal(um(R, parada(4)).repetido, undefined); R.sim.leitura = (op) => { if (op === 'getBlob') throw new Error('x'); }; nega(R.manda([parada(5)]), 'falha', 'leitura que falha não vira arquivo novo'); R.sim.leitura = null; assert.equal(Object.keys(R.json(ARQ).itens).length, 4 - 1);
  R.sim.travaOcupada = true; nega(R.manda([parada(5)]), 'ocupado'); R.sim.travaOcupada = false; assert.equal(um(R, parada(5)).ok, true);
});

test('arquivo ilegível nunca é recriado e não segura os outros dias; o que está na lixeira não vale', () => {
  for (const mau of ['{quebrado', '', '[]', '{"a":"outro","itens":{}}', '{"a":"linha-registros","v":1,"dia":"2027-01-05","rev":1,"itens":{}}']) {
    const R = novo(); R.raiz.createFolder('Registros').createFile('2027-01-04.json', mau); const r = certo(R.manda([parada(1), parada(2, { id: 'par-20270103-aaaaaa' })])).resultados; assert.deepEqual([r[0].ok, r[0].erro, r[0].arquivo, r[1].ok], [false, 'ilegivel', ARQ, true], mau); assert.equal(R.arquivo(ARQ).c, mau);
  }
  const R = novo(); um(R, parada(1)); R.arquivo(ARQ).lixo = true; assert.equal(um(R, parada(2)).ok, true); assert.deepEqual(Object.keys(R.json(ARQ).itens), [parada(2).id]); R.raiz.lixo = true; nega(R.manda([parada(3)]), 'config');
});

test('decisão de dois líderes: vale a correção feita depois pelo relógio do servidor, e a que não valeu fica guardada', () => {
  const H = 36e5, B = createRequire(import.meta.url)('../receptor-adm-base.cjs'), novoR = () => { const R = B.novo(), L = {}; for (const p of ['L1', 'L2']) L[p] = R.celular(p); R.reg([B.parada(0, 1)]); return Object.assign(R, { decide(p, em, x = {}, rel = 0, ap) { const r = R.post({ token: L[p], acao: 'regEnviar', aparelho: 'ap', ...(rel == null ? {} : { enviadoEm: B.iso(R.sim.agora + rel) }), reg: { registros: [B.decisao(0, 1, { porId: p, aparelho: ap || 'ap-' + p, editadoEm: B.iso(em), ...x })] } }).resultados[0]; return r; }, dec: () => R.json('Registros/' + B.HOJE + '.json').itens[B.decisao(0, 1).id] }); }, T = B.T0;
  for (const rel of [20 * H, null]) { const R = novoR(); R.decide('L1', T + 20 * H, { obs: 'um' }, rel); R.passa(H); assert.deepEqual(R.decide('L2', T + H, { obs: 'dois' }), { id: B.decisao(0, 1).id, ok: true }, 'relógio 20 h adiantado não vence'); const d = R.dec(); assert.deepEqual([d.porId, d.obs, d.recebidoEm, d.relogioMin], ['L2', 'dois', B.iso(T + H), undefined]); assert.deepEqual(d.outras.map(x => [x.porId, x.obs, x.recebidoEm, x.relogioMin]), [['L1', 'um', B.iso(T), rel ? 1200 : undefined]]); R.passa(); R.junta(); assert.equal(R.tudo().decisoes[0].outras.length, 1); assert.ok(R.tudo().envios.find(e => e.porId === 'L1').ultimoEm); }
  // decidiu antes, com o relógio adiantado e sem sinal: chega depois, perde, mas não some
  const R = novoR(); R.passa(2 * H); R.decide('L2', T + H, { obs: 'dois' }); R.passa(H); const velha = () => R.decide('L1', T - H + 20 * H, { obs: 'um' }, 20 * H), r = velha(); assert.deepEqual(r, { id: r.id, ok: true, antigo: true, vale: { porId: 'L2', editadoEm: B.iso(T + H), recebidoEm: B.iso(T + 2 * H) } }); assert.deepEqual([R.dec().obs, R.dec().outras.map(x => x.obs)], ['dois', ['um']]); const rev = R.json('Registros/' + B.HOJE + '.json').rev; assert.equal(R.dec().r, rev, 'quem lê com regLer recebe'); assert.equal(velha().antigo, true); assert.equal(R.json('Registros/' + B.HOJE + '.json').rev, rev, 'reenvio não grava de novo');
  // mesmo celular: a versão dele de antes não conta como outra; relógio atrasado também é corrigido
  const S = novoR(); S.decide('L1', T, { obs: 'a' }); S.passa(H); S.decide('L1', T + H, { obs: 'b' }); assert.equal(S.dec().outras, undefined); S.decide('L1', T + 1, { obs: 'a2' }); assert.deepEqual([S.dec().obs, S.dec().outras], ['b', undefined]); S.passa(H); S.decide('L2', T + 2 * H - 48 * H, { obs: 'c' }, -48 * H); assert.deepEqual([S.dec().obs, S.dec().relogioMin], ['c', -2880]);
  for (let i = 0; i < 8; i++) { S.passa(H); S.decide(['L1', 'L2'][i % 2], S.sim.agora, { obs: 'x' + i }); } assert.deepEqual(S.dec().outras.map(x => x.obs), ['x2', 'x3', 'x4', 'x5', 'x6'], 'as 5 últimas'); S.decide('L1', S.sim.agora, { obs: 'forjada', outras: [{ porId: 'L9' }], recebidoEm: '2020-01-01T00:00:00Z' }); assert.ok(!JSON.stringify(S.dec()).includes('L9'));
});

test('quem envia: token, leitura, chave da pessoa e do ADM; ação e lista fora do formato', () => {
  const R = novo(); nega(R.manda([parada()], { token: 'le' }), 'leitura-apenas'); for (const token of ['x', '', undefined]) nega(R.manda([parada()], { token }), 'token'); for (const acao of ['regNada', 'REGENVIAR', 'registro']) assert.equal(nega(R.manda([parada()], { acao, nome: 'a.json', conteudo: '{}' }), 'invalido').campo, 'acao');
  for (const x of [undefined, null, {}, [], 'a']) assert.equal(nega(R.manda(x), 'invalido').campo, 'registros'); assert.equal(nega(R.manda(Array.from({ length: 51 }, (_, i) => parada(i)))  , 'invalido').max, 50); for (const reg of [undefined, null, [], 'a']) assert.equal(nega(R.manda([], { reg }), 'invalido').campo, 'registros'); assert.equal(R.raiz.pastas.length + R.raiz.arquivos.length, 0);
  nega(novo({ PASTA_ID: '' }).manda([parada()]), 'config'); assert.equal(certo(R.manda(Array.from({ length: 50 }, (_, i) => parada(i + 1)))).resultados.length, 50);
  R.ctx.prepararAcesso(); const t = R.ctx.PropertiesService.getScriptProperties().getProperty('ACESSO_CONVITE'), ac = (acao, x, token) => R.post({ token, acao, aparelho: 'ap-1', ac: x }), ativa = (c, n) => certo(ac('acessoAtivar', { convite: c.id, codigo: c.codigo, senha: '7294', pedido: 'pedido-do-celular-00000' + n })).chave;
  const adm = ativa({ id: /Convite: ([0-9a-f]{32})/.exec(t)[1], codigo: /Código: (\d{6})/.exec(t)[1] }, 1), k = ativa(certo(ac('acessoConvidar', { porId: 'P1' }, adm)).convite, 2);
  assert.deepEqual(certo(R.manda([parada(60), parada(61, { porId: 'P2' })], { token: k })).resultados.map(x => x.erro || 'ok'), ['ok', 'outra-pessoa']); assert.deepEqual(certo(R.manda([parada(62), parada(63, { porId: 'A1' })], { token: adm })).resultados.map(x => x.erro || 'ok'), ['outra-pessoa', 'ok']); nega(R.manda([parada(64)], { token: k, porId: 'P2' }), 'outra-pessoa');
});

test('nove operadores ao mesmo tempo, com falhas e respostas perdidas: cada parada entra uma vez, com o valor mais novo', () => {
  const R = novo(); let s = 11; const n = k => { s = s * 48271 % 2147483647; return s % k; }, filas = Array.from({ length: 9 }, () => []), certoFim = {};
  for (let i = 0; i < 300; i++) { const p = n(9), id = 1 + n(6), x = parada(1, { id: `par-20270104-p${p}aaa${id}`, porId: 'P' + p, editadoEm: iso(T0 - DIA + i * 1000), obs: 'v' + i }); filas[p].push(x); certoFim[x.id] = x.obs; }
  for (let v = 0; v < 5000 && filas.some(f => f.length); v++) { const f = filas[n(9)]; if (!f.length) continue; const q = f.slice(0, 1 + n(5)); R.sim.falha = n(5) ? null : () => { throw new Error('x'); }; const r = R.manda(q); if (!r.ok) { assert.equal(r.tentar, true); continue; } if (!n(4)) continue; r.resultados.forEach(x => assert.ok(x.ok)); f.splice(0, q.length); }
  assert.ok(filas.every(f => !f.length)); const T = R.json(ARQ).itens; assert.deepEqual(Object.fromEntries(Object.values(T).map(x => [x.id, x.obs])), certoFim);
});

test('o relógio se acerta entre dois envios do mesmo celular: o fim da parada não se perde', () => {
  for (const off of [-3, -5.5, -6, -10, -60, -1200, 6, 1200]) {   // minutos de erro no início
    const R = novo(), a = parada(1, { criadoEm: iso(T0 + off * MIN), inicioEm: iso(T0 + off * MIN), fimEm: '', editadoEm: iso(T0 + off * MIN) }); assert.equal(um(R, a, { enviadoEm: iso(T0 + off * MIN) }).ok, true);
    R.sim.agora = T0 + 5 * MIN; const em = iso(T0 + 2 * MIN + off * MIN), r = um(R, { ...a, fimEm: em, editadoEm: em }, { enviadoEm: iso(R.sim.agora) }); assert.deepEqual([r.ok, r.antigo, R.json(ARQ).itens[a.id].fimEm], [true, undefined, em], off + ' min');
    R.sim.agora += MIN; assert.equal(um(R, a, { enviadoEm: iso(R.sim.agora) }).antigo, true, 'o início reenviado não reabre a parada'); assert.equal(R.json(ARQ).itens[a.id].fimEm, em);
  }
});

test('sorteio: dois líderes, relógios errados que se acertam, sem rede e reenvio: a última versão de cada celular vale ou fica guardada', () => {
  let s = 7, casos = 0; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647, um1 = L => L[Math.floor(rnd() * L.length)];
  for (let c = 0; c < 600; c++) {
    const R = novo(), todas = [], ap = [0, 1].map(i => ({ aparelho: 'x' + i, porId: 'L' + i, off: um1([0, 0, 2, -2, -5.5, 5.5, -7, 1199, -1200]) * MIN, fila: null, ult: 0 }));
    for (let p = 0; p < 8; p++) {
      R.sim.agora += Math.floor(rnd() * um1([3, 20, 120]) * MIN) + 1000; const a = um1(ap), q = rnd();
      if (q < 0.25) a.off = um1([0, 0, 1]) * MIN; else if (q < 0.7) { a.ult = Math.max(R.sim.agora + a.off, a.ult + 1); a.fila = { a, x: decisao(1, { porId: a.porId, aparelho: a.aparelho, editadoEm: iso(a.ult), obs: 'n' + todas.length }) }; todas.push(a.fila); }
      if (a.fila && rnd() < 0.6) { const enviadoEm = iso(R.sim.agora + a.off); R.sim.agora += Math.floor(rnd() * 8000); const r = um(R, a.fila.x, { aparelho: a.aparelho, enviadoEm }); assert.equal(r.ok, true, JSON.stringify(r)); a.fila.foi = true; if (rnd() < 0.8) a.fila = null; }   // resposta perdida: manda de novo
    }
    const foi = todas.filter(t => t.foi); if (!foi.length) continue; casos++;
    const v = R.json(ARQ).itens[decisao(1).id], tem = [v, ...(v.outras || [])].map(z => z.obs); for (const a of ap) { const u = foi.filter(t => t.a === a).at(-1); if (u) assert.ok(tem.includes(u.x.obs), `caso ${c}: sumiu ${u.x.obs} de ${a.porId}; ficou ${tem}`); }
  }
  assert.ok(casos > 400, 'casos ' + casos);
});

test('decisão que já foi trocada e volta num reenvio (resposta perdida) não vale de novo', () => {
  for (const [off, off2] of [[0, 0], [4, 4], [4, 0], [20, 0], [1200, 1200], [1200, 0]]) {   // relógio do líder 1, em minutos, na decisão e no reenvio
    const R = novo(), de = (porId, aparelho, em, obs) => decisao(1, { porId, aparelho, editadoEm: iso(em), obs }), a = de('L1', 'x1', T0 + off * MIN, 'primeira'); R.sim.agora = T0;
    assert.equal(um(R, a, { aparelho: 'x1', enviadoEm: iso(T0 + off * MIN) }).ok, true);
    R.sim.agora += 2 * MIN; assert.equal(um(R, de('L2', 'x2', R.sim.agora, 'correção'), { aparelho: 'x2', enviadoEm: iso(R.sim.agora) }).ok, true);
    R.sim.agora += MIN; const r = um(R, a, { aparelho: 'x1', enviadoEm: iso(R.sim.agora + off2 * MIN) });
    assert.deepEqual([r.ok, r.antigo, R.json(ARQ).itens[a.id].obs], [true, true, 'correção'], off + '/' + off2);
  }
});
