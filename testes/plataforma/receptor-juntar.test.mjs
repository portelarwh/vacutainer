// Receptor do Drive v9 (01/01/2027): juntar 30 dias em ADM/tudo.json e ler os registros de um dia. Contrato: CELULAR/RECEPTOR-V9.md, seções 5.6, 6 e 8. Dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { T0, MIN, DIA, HOJE, iso, diaDe, certo, nega, novo, item, parada, decisao, tempo, pedido, checklist } = createRequire(import.meta.url)('../receptor-adm-base.cjs');
const ids = L => L.map(x => x.id).sort(), EQ = n => `Gestao/equipe/${diaDe(n)}.json`, REG = n => `Registros/${diaDe(n)}.json`, CHK = id => `Checklist/turno/${id}.json`;
// um pouco de cada coisa em três dias
function cheio(R = novo()) {
  for (const x of [item('mt', 't1', 0, 'P1', iso(T0 - MIN)), item('mm', 'a1', 0, 'P2', iso(T0 - 2 * MIN)), item('rt', 'r1', 2, 'P2', iso(T0 - 2 * DIA)), item('mm', 'a2', 29, 'P2', iso(T0 - 29 * DIA))]) assert.equal(R.post(x).ok, true);
  certo(R.reg([parada(0, 1), parada(0, 2), decisao(0, 1), tempo(0, 1, 'chk-1'), pedido(0, 1, 'chk-1'), tempo(0, 2, 'chk-nada'), pedido(0, 2, 'chk-nada'), parada(2, 3, { apagado: true })])); R.poe(CHK('chk-1'), checklist('chk-1', 0)); return R;
}

test('junta tudo: um registro por id, tempos e pedidos dentro do checklist, apagados à parte e quem não enviou', () => {
  const R = cheio(), p3 = R.celular('P3'), p1 = R.celular('P1'); void p3; certo(R.post({ token: p1, acao: 'acessoSenha', aparelho: 'ap-1', ac: { senha: '7294' } })); R.passa(); const r = R.junta(), D = R.tudo(), t = R.arquivo('ADM/tudo.json');
  assert.deepEqual({ ...r, rodada: 0, geradoEm: 0, conferidoEm: 0, bytes: 0, agora: 0 }, { ok: true, sit: 'pronto', rodada: 0, geradoEm: 0, conferidoEm: 0, bytes: 0, faltou: 0, feitos: 3, total: 3, agora: 0, v: 9, pedidos: 1 }); assert.equal(r.bytes, Buffer.byteLength(t.c));
  assert.deepEqual(Object.keys(D), ['a', 'v', 'id', 'geradoEm', 'de', 'ate', 'receptor', 'mt', 'mm', 'rt', 'checklists', 'paradas', 'decisoes', 'tempos', 'pedidos', 'apagados', 'envios', 'faltou']); assert.deepEqual([D.a, D.v, D.receptor, D.de, D.ate, D.geradoEm], ['linha-tudo', 1, 9, diaDe(30), HOJE, r.geradoEm]); assert.match(D.id, /^tudo-20270131\d{6}$/);
  assert.deepEqual([ids(D.mt), ids(D.mm), ids(D.rt), ids(D.checklists)], [['t1'], ['a1', 'a2'], ['r1'], ['chk-1']]); assert.equal(D.mt[0]._em, iso(T0 - MIN)); assert.deepEqual([ids(D.paradas), ids(D.decisoes)], [ids([parada(0, 1), parada(0, 2)]), [decisao(0, 1).id]]); assert.deepEqual(D.apagados, [{ id: parada(2, 3).id, editadoEm: parada(2, 3).editadoEm }]);
  assert.deepEqual(ids(D.checklists[0].tempos), [tempo(0, 1).id]); assert.deepEqual(D.checklists[0].pedidos, [{ item: 'MET-01', tipo: 'os', porId: 'P1', em: pedido(0, 1).criadoEm, id: pedido(0, 1).id, equip: 'EQ01', texto: 'Vazamento' }]); assert.deepEqual([ids(D.tempos), ids(D.pedidos)], [[tempo(0, 2).id], [pedido(0, 2).id]], 'sem o checklist, não somem');
  assert.deepEqual(D.envios, [{ porId: 'A1', ultimoEm: '', ultimoUso: HOJE }, { porId: 'P1', ultimoEm: iso(T0), ultimoUso: HOJE }, { porId: 'P3', ultimoEm: '', ultimoUso: '' }]); assert.deepEqual(D.faltou, []); assert.deepEqual(R.nomes('ADM'), ['tudo.json']); assert.equal(R.post({ token: R.adm, acao: 'ler', sub: 'ADM', nome: 'tudo.json' }).conteudo, t.c);
  const e = certo(R.manda('admEstado')); assert.deepEqual([e.junto.geradoEm, e.junto.bytes, e.junto.faltou, e.andando, e.publicado, e.acionadores], [r.geradoEm, r.bytes, [], null, null, { juntar: true, publicar: true }]); assert.deepEqual(certo(novo().manda('admEstado')).junto, null, 'nunca juntou');
});

test('só a chave do papel adm; campos fora do formato', () => {
  const R = novo(), k = R.celular('P1'); for (const acao of ['admJuntar', 'admEstado', 'admPublicar', 'admAtualizacao']) { for (const token of ['grava', 'le', k]) nega(R.manda(acao, {}, { token }), 'papel', acao); for (const token of ['x', undefined, '']) nega(R.manda(acao, {}, { token }), 'token'); for (const adm of [null, [], 'a', 7]) assert.equal(nega(R.manda(acao, {}, { adm }), 'invalido').campo, 'adm'); }
  for (const rodada of [7, 'ontem', {}, ['2027-01-31T12:00:00Z']]) assert.equal(nega(R.manda('admJuntar', { rodada }), 'invalido').campo, 'rodada'); for (const acao of ['admNada', 'admconstructor', 'adm']) assert.equal(nega(R.manda(acao), 'invalido').campo, 'acao'); assert.equal(R.raiz.pastas.length, 0); R.raiz.lixo = true; nega(R.manda('admJuntar'), 'config'); R.raiz.lixo = false; R.sim.travaOcupada = true; assert.equal(nega(R.manda('admJuntar'), 'ocupado').tentar, true);
});

test('regLer e adm*: lista, objeto, número e "constructor" no lugar do texto são recusados e nada muda', () => {
  const R = novo(), k = R.celular('P1'); certo(R.manda('admEstado')); certo(R.post({ token: k, acao: 'regLer', reg: { dia: HOJE } })); const foto = () => JSON.stringify([R.raiz.pastas.length, R.props, R.sim.gravacoes.length]), antes = foto();
  for (const acao of ['regLer', 'admJuntar', 'admEstado', 'admPublicar', 'admAtualizacao']) for (const token of ['grava', 'le', k, R.adm]) for (const x of [{ acao: [acao] }, { acao: { a: acao } }, { acao: 7 }, { acao: 'constructor' }, { token: [token] }, { token: { t: token } }, { token: 5 }, { porId: ['A1'] }, { porId: {} }, { aparelho: [1] }]) assert.equal(R.post({ token, acao, aparelho: 'ap-1', adm: {}, reg: { dia: HOJE }, ...x }).ok, false, acao + JSON.stringify(x)); assert.equal(foto(), antes);
});

test('janela de 30 dias; o mais novo vale, também com o arquivo do dia em dobro no Drive', () => {
  const R = novo(); for (const n of [0, 30, 31, -1]) R.poe(EQ(n), { a: 'linha-equipe-dia', v: 1, dia: diaDe(n), rev: 1, mt: [], mm: [{ id: 'n' + n, _em: iso(T0) }], rt: [] }); R.poe(CHK('longe'), checklist('longe', 31)); R.poe(CHK('perto'), checklist('perto', 30)); R.junta(); assert.deepEqual(ids(R.tudo().mm), ['n0', 'n30']); assert.deepEqual(ids(R.tudo().checklists), ['perto']);
  R.passa(DIA); R.junta(); assert.deepEqual(ids(R.tudo().mm), ['n-1', 'n0'], 'o dia que entrou e o que saiu'); assert.deepEqual(R.nomes('ADM/partes'), [diaDe(0), diaDe(-1)].map(d => d + '.json').concat('indice.json').sort());
  const D = { a: 'linha-equipe-dia', v: 1, dia: HOJE, rev: 1, mt: [], rt: [] }, em = h => `2027-01-31T${h}:00:00-03:00`; R.pasta('Gestao/equipe').createFile(HOJE + '.json', JSON.stringify({ ...D, mm: [{ id: 'n0', _em: '2027-01-31T11:30:00Z', x: 'velho' }, { id: 'so2', _em: em('08') }] })); R.passa(); R.junta(); assert.deepEqual(ids(R.tudo().mm), ['n-1', 'n0', 'so2']); assert.equal(R.tudo().mm.find(x => x.id === 'n0').x, undefined, 'compara o instante, não o texto');
});

test('Drive lento: anda em partes, retoma de onde parou, nunca passa de 40 s e não segura os celulares', () => {
  const R = novo(); for (let n = 0; n < 30; n++) { R.post(item('mt', 't' + n, n, 'P1', iso(T0 - n * DIA))); R.reg([parada(n, 1)]); R.poe(CHK('chk-' + n), checklist('chk-' + n, n)); }
  R.lento(); let presas = 0, junta = false; const lento = R.sim.leitura; R.sim.leitura = (op, x) => { if (junta && R.sim.presa()) presas++; lento(op, x); }; R.sim.gravacoes.length = 0; let r = null, feitos = 0, k = 0, maior = 0; const rodadas = new Set();
  do { const t = R.sim.agora; junta = true; const q = certo(R.manda('admJuntar', r ? { rodada: r.rodada } : {})); junta = false; maior = Math.max(maior, R.sim.agora - t); if (q.sit === 'andando') { assert.ok(q.feitos > feitos || (k === 0 && q.feitos === 0), `pedido ${k + 1} anda: ${q.feitos}`); feitos = q.feitos; } rodadas.add(q.rodada); r = q; assert.equal(R.sim.presa(), false); assert.equal(R.reg([parada(0, 50 + k)]).ok, true, 'o celular envia no meio'); } while (r.sit === 'andando' && ++k < 40);
  assert.equal(r.sit, 'pronto'); assert.equal(rodadas.size, 1); assert.ok(k >= 2 && k < 15, 'pedidos ' + k); assert.ok(maior < 40000, 'maior pedido ' + maior); assert.ok(presas <= 20, 'leituras da junção com a trava: ' + presas); assert.deepEqual([R.tudo().mt.length, R.tudo().checklists.length], [30, 30]);
  const daJuncao = R.sim.gravacoes.filter(g => !/^2027.*json$/.test(g.nome) || !g.comTrava); assert.deepEqual([...new Set(daJuncao.filter(g => g.comTrava).map(g => g.op + ' ' + g.nome))], ['setName tudo.json'], 'com a trava, só a troca do arquivo final'); void DIA;
});

test('Drive muito lento: só listar já toma o tempo do pedido, e mesmo assim cada pedido termina um dia', () => {
  const R = novo(); for (let n = 0; n < 4; n++) R.reg([parada(n, 1)]); R.sim.leitura = (op, nome) => { if (op === 'getFiles' && nome === 'Registros') R.passa(25000); }; let r = certo(R.manda('admJuntar')), k = 1; const passos = [r.feitos]; while (r.sit === 'andando' && k++ < 12) { r = certo(R.manda('admJuntar', { rodada: r.rodada })); passos.push(r.feitos); } assert.equal(r.sit, 'pronto', passos.join()); assert.deepEqual(passos, [1, 2, 3, 4, 4]); assert.equal(R.tudo().paradas.length, 4);
});

test('registro alterado durante a junção entra na próxima e nunca se perde', () => {
  const R = cheio(), le = R.sim.leitura; let ja = false; R.sim.leitura = (op, nome) => { if (op === 'getBlob' && nome === HOJE + '.json' && !ja && !R.sim.presa()) { ja = true; R.passa(1); R.reg([parada(0, 9)]); R.passa(1); R.post(item('mm', 'a9', 0, 'P2', iso(T0))); } }; R.passa(); R.junta(); R.sim.leitura = le; assert.ok(ja);
  R.passa(); R.junta(); const D = R.tudo(); assert.ok(ids(D.paradas).includes(parada(0, 9).id)); assert.ok(ids(D.mm).includes('a9')); R.passa(); R.reg([{ ...parada(0, 9), obs: 'corrigida', editadoEm: iso(T0) }]); R.passa(); R.junta(); assert.equal(R.tudo().paradas.find(x => x.id === parada(0, 9).id).obs, 'corrigida'); assert.equal(R.tudo().paradas.length, 3);
});

test('sem novidade não regrava o arquivo; só diz que conferiu', () => {
  const R = cheio(); const a = R.junta(), id = R.arquivo('ADM/tudo.json').id; R.passa(30 * MIN); R.sim.gravacoes.length = 0; const b = R.junta(); assert.deepEqual([b.geradoEm, b.bytes], [a.geradoEm, a.bytes]); assert.notEqual(b.conferidoEm, a.conferidoEm); assert.equal(R.arquivo('ADM/tudo.json').id, id); assert.deepEqual(R.sim.gravacoes.map(g => g.nome), ['indice.json']); assert.equal(certo(R.manda('admEstado')).junto.conferidoEm, b.conferidoEm);
  R.arquivo('ADM/tudo.json').lixo = true; R.passa(); R.junta(); assert.equal(R.tudo().mt.length, 1, 'apagado à mão, volta'); R.arquivo('ADM/tudo.json').c = '{'; R.passa(); R.junta(); assert.equal(R.tudo().mt.length, 1, 'estragado, volta'); R.arquivo('ADM/partes/indice.json').c = 'x'; R.passa(); R.junta(); R.arquivo(`ADM/partes/${HOJE}.json`).c = 'x'; R.arquivo('ADM/tudo.json').lixo = true; R.passa(); R.junta(); assert.deepEqual([R.tudo().mt.length, R.tudo().paradas.length], [1, 2], 'parte estragada é refeita');
});

test('falha em qualquer gravação: sempre há um tudo.json completo, e repetir termina certo', () => {
  const base = () => { const R = cheio(); R.passa(); R.junta(); R.passa(); R.post(item('mm', 'a7', 0, 'P2', iso(T0))); R.reg([parada(2, 7)]); R.passa(); return R; }, conta = base(); conta.sim.gravacoes.length = 0; conta.junta(); const n = conta.sim.gravacoes.length, final = D => JSON.stringify([ids(D.mm), ids(D.paradas), D.faltou]), bom = final(conta.tudo()); assert.ok(n >= 6, 'gravações ' + n);
  for (const depois of [false, true]) for (let k = 1; k <= n; k++) {
    const R = base(); let i = 0; R.sim.falha = () => { if (++i === k || (depois && i > k)) throw new Error('Drive fora'); }; const r = R.manda('admJuntar'), m = `gravação ${k} de ${n}`; if (r.ok === false) { assert.equal(r.tentar, true, m); assert.ok(!JSON.stringify(r).includes('Drive fora')); } assert.equal(R.sim.presa(), false);
    const vivos = R.pasta('ADM').arquivos.filter(a => a.nome === 'tudo.json' && !a.lixo); assert.ok(vivos.length >= 1, m); for (const a of vivos) assert.ok([2, 3].includes(JSON.parse(a.c).mm.length), m); R.sim.falha = null; R.passa(); R.junta(); assert.equal(final(R.tudo()), bom, m); assert.deepEqual(R.nomes('ADM'), ['tudo.json'], m); assert.equal(JSON.parse(R.props.ADM_JUNTA).vez, '');
  }
  const R = base(); R.sim.falhaProp = () => { throw new Error('cota'); }; nega(R.manda('admJuntar'), 'falha'); R.sim.falhaProp = null; R.junta(); assert.equal(final(R.tudo()), bom);
});

test('uma junção por vez; execução interrompida pelo Google solta a vez sozinha e a seguinte continua', () => {
  const R = cheio(); let dentro = null, ja = false; R.sim.leitura = (op, nome) => { if (op === 'getBlob' && /^2027/.test(nome) && !ja) { ja = true; dentro = R.manda('admJuntar'); } }; R.passa(); R.junta(); assert.deepEqual([dentro.ok, dentro.sit], [true, 'andando']); assert.ok(dentro.rodada); R.sim.leitura = null; assert.equal(certo(R.manda('admJuntar', { rodada: dentro.rodada })).sit, 'pronto', 'quem esperava sabe que terminou'); assert.deepEqual(R.nomes('ADM'), ['tudo.json']);
  const S = cheio(); S.props.ADM_JUNTA = JSON.stringify({ rodada: iso(T0 - MIN), vez: 'morta', ate: iso(T0 + 5 * MIN), feitos: 1, total: 3 }); const q = certo(S.manda('admJuntar')); assert.deepEqual([q.sit, q.feitos, q.total], ['andando', 1, 3]); assert.equal(S.tudo(), null); S.passa(5 * MIN); S.junta(); assert.equal(S.tudo().mt.length, 1);
  // perdeu a vez antes de trocar: não troca
  const U = cheio(); U.passa(); U.sim.falha = (op, nome) => { if (nome === 'tudo.parcial.json') U.props.ADM_JUNTA = JSON.stringify({ rodada: iso(T0), vez: 'outra', ate: iso(T0 + DIA) }); }; nega(U.manda('admJuntar'), 'ocupado'); assert.equal(U.tudo(), null); assert.equal(JSON.parse(U.props.ADM_JUNTA).vez, 'outra');
});

test('arquivo inválido no meio não derruba o resto, aparece em faltou e mantém a última leitura boa', () => {
  for (const mau of ['{quebrado', '', '[]', 'null', '{"a":"outro"}', `{"a":"linha-equipe-dia","dia":"${diaDe(5)}","mm":[]}`]) {
    const R = cheio(); R.poe(EQ(0), mau); R.poe(REG(2), mau); R.poe(CHK('chk-2'), mau); R.passa(); const r = R.junta(), D = R.tudo(); assert.equal(r.faltou, 3, mau); assert.deepEqual(D.faltou.map(x => x.arquivo + ' ' + x.erro).sort(), [CHK('chk-2'), EQ(0), REG(2)].map(x => x + ' ilegivel').sort()); assert.deepEqual([D.mt.length, D.rt.length, D.paradas.length, D.checklists.length], [0, 1, 2, 1]); assert.equal(R.arquivo(EQ(0)).c, mau, 'a origem não é mexida'); assert.equal(certo(R.manda('admEstado')).junto.faltou.length, 3);
  }
  const R = cheio(); R.passa(); R.junta(); const bom = R.arquivo(EQ(0)).c; R.passa(); R.poe(EQ(0), bom.slice(0, 50)); R.passa(); R.junta(); assert.deepEqual([R.tudo().mt.length, R.tudo().faltou], [1, [{ arquivo: EQ(0), erro: 'ilegivel' }]], 'vale a última leitura boa'); R.passa(); R.junta(); assert.equal(R.tudo().mt.length, 1); R.poe(EQ(0), bom); R.passa(); R.junta(); assert.deepEqual(R.tudo().faltou, []);
  const S = cheio(), E = JSON.parse(S.arquivo(EQ(0)).c); E.mm.push(null, 'x', {}, { id: '' }); S.poe(EQ(0), E); const G = S.json(REG(0)); G.itens.x = { id: 'y' }; G.itens[parada(0, 1).id].editadoEm = 'ontem'; S.poe(REG(0), G); S.passa(); S.junta(); assert.deepEqual(S.tudo().faltou, [{ arquivo: EQ(0), erro: 'registro', quantos: 4 }, { arquivo: REG(0), erro: 'registro', quantos: 2 }]); assert.deepEqual([S.tudo().mm.length, S.tudo().paradas.length], [2, 1]);
});

test('leitura que falha: um arquivo só vai para faltou e é tentado de novo; com o Drive fora, o anterior fica', () => {
  const R = cheio(); R.passa(); R.junta(); R.passa(); R.reg([parada(0, 8)]); R.passa(); R.sim.leitura = (op, nome) => { if (op === 'getBlob' && nome === HOJE + '.json' && !R.sim.presa()) throw new Error('x'); }; const antes = R.arquivo('ADM/tudo.json').c;
  let r = R.manda('admJuntar'); if (!r.ok) { assert.equal(r.erro, 'falha'); assert.equal(R.arquivo('ADM/tudo.json').c, antes); } R.sim.leitura = null; R.passa(); R.junta(); assert.equal(R.tudo().paradas.length, 3); assert.deepEqual(R.tudo().faltou, []);
  const U = cheio(); U.passa(); U.junta(); const c = U.arquivo('ADM/tudo.json').c; U.passa(); for (const n of [3, 4, 5, 6, 7]) U.reg([parada(n, 1)]); U.passa(); let n = 0; U.sim.leitura = (op, nome) => { if (op === 'getBlob' && /^2027/.test(nome)) { n++; throw new Error('x'); } }; nega(U.manda('admJuntar'), 'falha'); assert.ok(n <= 12); assert.equal(U.arquivo('ADM/tudo.json').c, c); U.sim.leitura = null; U.junta(); assert.equal(U.tudo().paradas.length, 7);
  const V = cheio(); let ja = 0; V.passa(); V.sim.leitura = (op, nome) => { if (op === 'getBlob' && nome === 'chk-1.json') { ja++; throw new Error('x'); } }; r = V.junta(); assert.ok(ja); assert.deepEqual(V.tudo().faltou, [{ arquivo: CHK('chk-1'), erro: 'leitura' }]); assert.equal(V.tudo().tempos.length, 2, 'sem o checklist, o tempo fica solto'); V.sim.leitura = null; V.passa(); V.junta(); assert.deepEqual([V.tudo().faltou, V.tudo().checklists.length, V.tudo().tempos.length], [[], 1, 1]);
});

test('volume de verdade: 30 dias, 3 turnos e 20 pessoas cabem no Drive e no tempo do Google', () => {
  const R = novo(), txt = n => 'Observação de teste com tamanho comum '.repeat(n), pessoas = Array.from({ length: 60 }, (_, i) => 'P' + (100 + i)); let esperado = { mt: 0, mm: 0, rt: 0, reg: 0, chk: 0 };
  for (let n = 0; n < 30; n++) {
    const E = { a: 'linha-equipe-dia', v: 1, dia: diaDe(n), rev: 1, mt: [], mm: [], rt: [] }, G = { a: 'linha-registros', v: 1, dia: diaDe(n), rev: 1, em: '', itens: {} }; let k = 0;
    for (let t = 0; t < 3; t++) {
      const id = `chk-${n}-${t}`, resp = []; for (let i = 0; i < 20; i++) { const p = pessoas[t * 20 + i], em = iso(T0 - n * DIA);
        if (i < 9) { E.mt.push({ a: 'meu-turno', id: `t-${n}-${p}`, opId: p, _em: em, horas: Array.from({ length: 8 }, (_, h) => ({ h, prod: 1000, scrap: 3, paradas: [{ cod: 'MEC', min: 7, obs: txt(1) }] })), obs: txt(3) }); for (let q = 0; q < 12; q++) { const x = { ...parada(n, 1, { porId: p, obs: txt(1) }), id: `par-${diaDe(n).replaceAll('-', '')}-${String(++k).padStart(8, '0')}`, recebidoEm: em, r: 1 }; G.itens[x.id] = x; } }
        else { for (let q = 0; q < 4; q++) E.mm.push({ a: 'manutencao', id: `a-${n}-${p}-${q}`, tecId: p, _em: em, acao: txt(6), passos: Array.from({ length: 6 }, () => txt(1)) }); E.rt.push({ a: 'rotina', id: `r-${n}-${p}`, tecId: p, _em: em, linhas: Array.from({ length: 8 }, () => ({ t: txt(1), min: 5 })) }); }
        for (let q = 0; q < 10; q++) { resp.push({ id: `ev-${i}-${q}`, porId: p, item: 'GMP-' + q, v: 'ok', obs: txt(1), recebidoEm: em, r: 2 }); const x = { ...tempo(n, 1, id, { porId: p }), id: `tmp-${diaDe(n).replaceAll('-', '')}-${String(++k).padStart(8, '0')}`, recebidoEm: em, r: 1 }; G.itens[x.id] = x; } }
      R.poe(CHK(id), checklist(id, n, { respostas: resp, lista: Array.from({ length: 60 }, (_, i) => ({ id: 'GMP-' + i, o: txt(2), crit: txt(2), r: 1 })) })); esperado.chk++;
    }
    R.poe(EQ(n), E); R.poe(REG(n), G); esperado.mt += E.mt.length; esperado.mm += E.mm.length; esperado.rt += E.rt.length; esperado.reg += Object.keys(G.itens).length;
  }
  R.passa(); R.lento(); const ini = R.sim.agora; let maior = 0, k = 0, r = null; do { const t = R.sim.agora; r = certo(R.manda('admJuntar', r ? { rodada: r.rodada } : {})); maior = Math.max(maior, R.sim.agora - t); } while (r.sit === 'andando' && ++k < 60); const D = R.tudo(), MB = r.bytes / 1048576;
  assert.deepEqual({ mt: D.mt.length, mm: D.mm.length, rt: D.rt.length, chk: D.checklists.length, reg: D.paradas.length + D.checklists.reduce((s, c) => s + c.tempos.length, 0) }, esperado); assert.ok(MB > 10 && MB < 45, MB + ' MB'); assert.ok(maior < 40000, 'maior pedido ' + maior); assert.ok(R.pasta('ADM/partes').arquivos.every(a => a.c.length < 5e6));
  console.log(`volume: ${MB.toFixed(1)} MB; primeira junção em ${k + 1} pedidos, ${Math.round((R.sim.agora - ini) / 1000)} s simulados; maior pedido ${Math.round(maior / 1000)} s`);
  R.passa(6 * 60 * MIN); R.reg([parada(0, 1)]); const t = R.sim.agora, q = R.ctx.admRodadaJuntar(); assert.equal(q.sit, 'pronto'); assert.ok(R.sim.agora - t < 120000, 'rodada seguinte ' + (R.sim.agora - t)); console.log(`volume: rodada de 6 h com um dia mudado em ${Math.round((R.sim.agora - t) / 1000)} s simulados`);
  const S = novo(); S.raiz.pastas.push(...R.raiz.pastas.filter(p => p.nome !== 'ADM')); S.lento(); const u = S.sim.agora = R.sim.agora, z = S.ctx.admRodadaJuntar(), gasto = S.sim.agora - u; assert.equal(z.sit, 'pronto', 'o acionador faz a primeira junção inteira'); assert.ok(gasto < 300000, 'acionador ' + gasto);
});

test('acionadores: juntam, retomam o que parou e nunca lançam erro', () => {
  const R = cheio(); R.ctx.prepararAcesso(); R.ctx.prepararAcesso(); assert.deepEqual(R.sim.acionadores.map(t => [t.getHandlerFunction(), t.min]), [['admRodadaJuntar', 360], ['admRodadaPublicar', 15]]); R.sim.acionadores.push({ min: 360, getHandlerFunction: () => 'admRodadaJuntar' }, { min: 10, getHandlerFunction: () => 'avisosRodada' }); R.ctx.prepararAcesso(); assert.equal(R.sim.acionadores.length, 3); R.ctx.pararJuncao(); assert.deepEqual(R.sim.acionadores.map(t => t.getHandlerFunction()), ['avisosRodada']); assert.deepEqual(certo(R.manda('admEstado')).acionadores, { juntar: false, publicar: false });
  R.passa(); assert.equal(R.ctx.admRodadaJuntar().sit, 'pronto'); assert.equal(R.tudo().mt.length, 1); R.sim.falha = () => { throw new Error('segredo'); }; R.reg([]); R.passa(DIA); assert.deepEqual({ ...R.ctx.admRodadaJuntar() }, { motivo: 'falha' }); assert.ok(!R.sim.registros.join().includes('segredo')); R.sim.falha = null; assert.equal(R.ctx.admRodadaPublicar().junta, 'pronto', 'a rodada de 15 min termina a que parou'); assert.equal(R.ctx.admRodadaPublicar().junta, undefined);
  R.raiz.lixo = true; assert.equal(R.ctx.admRodadaJuntar().motivo, 'config'); const S = novo(); S.sim.recusaEscopo = true; assert.throws(() => S.ctx.prepararAcesso(), /Authorization/); S.sim.recusaEscopo = false; delete S.props.PASTA_ID; assert.equal(S.ctx.admRodadaPublicar().motivo, 'config');
});

test('regLer: só o que mudou desde a revisão do celular; sem arquivo é vazio, estragado é avisado', () => {
  const R = novo(), k = R.celular('P1'), ler = (reg, token = k) => R.post({ token, acao: 'regLer', aparelho: 'ap-1', reg }); assert.deepEqual([certo(ler({ dia: HOJE, rev: 0 })).rev, ler({ dia: HOJE }).itens], [0, []]); assert.equal(R.raiz.pastas.length, 0); R.reg([parada(0, 1)]); R.reg([parada(0, 2), decisao(0, 1)]); const travas = R.sim.uso.trava;
  for (const t of [k, R.adm, 'grava']) { const r = certo(ler({ dia: HOJE, rev: 0 }, t)); assert.deepEqual([r.dia, r.rev, ids(r.itens)], [HOJE, 2, ids([parada(0, 1), parada(0, 2), decisao(0, 1)])]); } assert.deepEqual(ids(ler({ dia: HOJE, rev: 1 }).itens), ids([parada(0, 2), decisao(0, 1)])); const s = certo(ler({ dia: HOJE, rev: 2 })); assert.deepEqual([s.semMudanca, 'itens' in s], [true, false]); assert.equal(ler({ dia: HOJE, rev: 9 }).itens.length, 3, 'arquivo recriado: manda tudo'); assert.equal(R.sim.uso.trava, travas, 'sem trava'); R.arquivo(REG(0)).c = '{'; assert.equal(nega(ler({ dia: HOJE, rev: 0 }), 'ilegivel').arquivo, REG(0)); for (const [reg, campo] of [[null, 'reg'], [[], 'reg'], [{}, 'dia'], [{ dia: ['2027-01-31'] }, 'dia'], [{ dia: '../x' }, 'dia'], [{ dia: HOJE, rev: -1 }, 'rev'], [{ dia: HOJE, rev: '1' }, 'rev']]) assert.equal(nega(ler(reg), 'invalido').campo, campo); nega(ler({ dia: HOJE }, 'le'), 'leitura-apenas'); nega(ler({ dia: HOJE }, 'x'), 'token'); R.sim.leitura = () => { throw new Error('x'); }; assert.equal(nega(ler({ dia: HOJE }), 'falha').tentar, true);
});
