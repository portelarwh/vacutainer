import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import helpers from '../../scripts/html.cjs';

const html = helpers.current();
function api() {
  const m = html.text('comum/bases').match(/const vacCadProp = Object\.freeze\(\{[\s\S]*?\n}\);\n/);
  assert.ok(m, 'vacCadProp ausente de comum/bases');
  return vm.runInNewContext(m[0] + ';vacCadProp', {});
}
// Objetos do contexto vm têm outro protótipo: copiar antes de comparar.
const j = v => JSON.parse(JSON.stringify(v));
const ID = '20261223-7001-1-ab12';
const boa = () => ({
  a: 'linha-cadastro-proposta', v: 1, id: ID, baseMapa: 'mapa-1', geradoEm: '2026-12-23T10:00:00.000Z', porId: '7001',
  mudancas: {
    posicoes: [{ponto: 'pt1', de: {x: 0, y: 0}, para: {x: 100, y: 55.5}}, {eq: 'N1', para: {x: 10, y: 20}}],
    novos: [{prov: 'N1', nome: 'Esteira 2', pai: 'EQ10', em: '2026-12-23T10:01:00.000Z'}],
    fotos: [{nome: 'N1_Esteira-2_20261223_01.jpg', eq: 'N1', w: 1280, h: 960, bytes: 1000, sha256: 'a1'.repeat(32), marcas: [], em: '2026-12-23T10:02:00.000Z'}],
  },
});
const recusa = (muda, frase) => {
  const P = boa();
  muda(P, P.mudancas);
  assert.throws(() => api().valida(P), e => e.message === frase, frase + ' · ' + muda);
};
const varias = (n, f) => Array.from({length: n}, (_, i) => f(i + 1));

test('P1: proposta válida passa e volta a mesma', () => {
  const c = api(), P = boa();
  assert.equal(c.valida(P), P);
  P.mudancas = {posicoes: [], novos: [], fotos: []};
  assert.equal(c.valida(P), P);
});

test('P1: cabeçalho ausente ou com tipo errado recusa', () => {
  for (const x of [null, 'texto', []]) assert.throws(() => api().valida(x), e => e.message === 'O arquivo não é uma proposta de cadastro');
  recusa(P => { P.a = 'linha-modelos-proposta'; }, 'O arquivo não é uma proposta de cadastro');
  recusa(P => { P.v = 2; }, 'O arquivo não é uma proposta de cadastro');
  recusa(P => { P.v = '1'; }, 'O arquivo não é uma proposta de cadastro');
  recusa(P => { delete P.id; }, 'Proposta sem identificação');
  recusa(P => { delete P.baseMapa; }, 'Proposta sem o mapa de base');
  recusa(P => { P.baseMapa = 3; }, 'Proposta sem o mapa de base');
  recusa(P => { delete P.geradoEm; }, 'Proposta sem a data');
  recusa(P => { delete P.porId; }, 'Proposta sem o ID de quem enviou');
  recusa(P => { P.porId = 7001; }, 'Proposta sem o ID de quem enviou');
  recusa(P => { delete P.mudancas; }, 'Proposta sem a lista de mudanças');
  for (const k of ['posicoes', 'novos', 'fotos']) {
    recusa((P, m) => { delete m[k]; }, 'Proposta sem a lista de mudanças');
    recusa((P, m) => { m[k] = {}; }, 'Proposta sem a lista de mudanças');
  }
});

test('P1: id fora de ID_RX recusa', () => {
  const c = api();
  assert.ok(c.ID_RX.test(ID));
  for (const id of ['', '2026123-7001-1-ab12', '20261223-70_01-1-ab12', '20261223-7001-1-AB12', '20261223-7001-1-ab1', '20261223-7001-12345-ab12', '../' + ID, 20261223]) {
    recusa(P => { P.id = id; }, 'Proposta sem identificação');
  }
});

test('P1: posição incompleta ou fora de 0 a 100 recusa', () => {
  const F = 'Posição incompleta na proposta';
  recusa((P, m) => { m.posicoes[0] = null; }, F);
  recusa((P, m) => { delete m.posicoes[0].ponto; }, F);
  recusa((P, m) => { delete m.posicoes[0].de; }, F);
  recusa((P, m) => { delete m.posicoes[0].para; }, F);
  recusa((P, m) => { m.posicoes[0].eq = 'EQ10'; }, F);
  recusa((P, m) => { m.posicoes[1].eq = ''; }, F);
  recusa((P, m) => { m.posicoes[0].para.x = 101; }, F);
  recusa((P, m) => { m.posicoes[0].de.y = -0.1; }, F);
  recusa((P, m) => { m.posicoes[1].para.y = '20'; }, F);
  recusa((P, m) => { m.posicoes[1].para.x = NaN; }, F);
});

test('P1: equipamento novo incompleto ou repetido recusa', () => {
  const F = 'Equipamento novo incompleto na proposta';
  recusa((P, m) => { m.novos[0] = 'N1'; }, F);
  for (const k of ['prov', 'nome', 'pai', 'em']) recusa((P, m) => { delete m.novos[0][k]; }, F);
  recusa((P, m) => { m.novos[0].prov = 'EQ10'; }, F);
  recusa((P, m) => { m.novos[0].nome = '   '; }, F);
  recusa((P, m) => { m.novos[0].pai = 10; }, F);
  recusa((P, m) => { m.novos[0].nome = 'x'.repeat(61); }, 'Nome com mais de 60 letras');
  recusa((P, m) => { m.novos.push({...m.novos[0]}); }, 'Id provisório repetido: N1');
});

test('P1: foto incompleta, repetida ou com nome de caminho recusa', () => {
  const F = 'Foto incompleta na proposta';
  recusa((P, m) => { m.fotos[0] = null; }, F);
  for (const k of ['nome', 'eq', 'w', 'h', 'bytes', 'sha256', 'marcas', 'em']) recusa((P, m) => { delete m.fotos[0][k]; }, F);
  recusa((P, m) => { m.fotos[0].w = '1280'; }, F);
  recusa((P, m) => { m.fotos[0].bytes = 0; }, F);
  recusa((P, m) => { m.fotos[0].marcas = {}; }, F);
  // SHA-256 do arquivo: 64 hexadecimais minúsculos.
  for (const h of ['', 'A1'.repeat(32), 'a'.repeat(63), 'a'.repeat(65), 'g'.repeat(64), ' ' + 'a'.repeat(63), ['a'.repeat(64)], 5]) recusa((P, m) => { m.fotos[0].sha256 = h; }, F);
  for (const nome of ['../a.jpg', 'a/b.jpg', 'a\\b.jpg', 'a.png', 'x'.repeat(121) + '.jpg']) recusa((P, m) => { m.fotos[0].nome = nome; }, F);
  recusa((P, m) => { m.fotos.push({...m.fotos[0]}); }, 'Foto repetida: N1_Esteira-2_20261223_01.jpg');
});

test('P1: limites de 50 novos, 200 posições e 60 fotos', () => {
  const novo = i => ({prov: 'N' + i, nome: 'n' + i, pai: 'EQ10', em: 'x'});
  const pos = i => ({eq: 'EQ' + i, para: {x: 1, y: 1}});
  const foto = i => ({nome: 'EQ10_f' + i + '.jpg', eq: 'EQ10', w: 1, h: 1, bytes: 1, sha256: '0'.repeat(64), marcas: [], em: 'x'});
  const P = boa();
  P.mudancas = {novos: varias(50, novo), posicoes: varias(200, pos), fotos: varias(60, foto)};
  api().valida(P);
  recusa((P, m) => { m.novos = varias(51, novo); }, 'Mais de 50 equipamentos novos');
  recusa((P, m) => { m.posicoes = varias(201, pos); }, 'Mais de 200 posições');
  recusa((P, m) => { m.fotos = varias(61, foto); }, 'Mais de 60 fotos');
});

test('P2: nomeFoto limpa o nome e corta em 40', () => {
  const c = api();
  assert.equal(c.nomeFoto('EQ10', 'Área Trayloader', '2026-12-23', 1), 'EQ10_Area-Trayloader_20261223_01.jpg');
  assert.equal(c.nomeFoto('N1', 'Esteira 2', '20261223', 12), 'N1_Esteira-2_20261223_12.jpg');
  assert.equal(c.nomeFoto('EQ10', '../Bomba / vácuo \u{1F527} (2)..', '2026-12-23', 3), 'EQ10_Bomba-vacuo-2_20261223_03.jpg');
  assert.equal(c.nomeFoto('EQ10', 'a'.repeat(80), '2026-12-23', 1), `EQ10_${'a'.repeat(40)}_20261223_01.jpg`);
  assert.equal(c.nomeFoto('EQ10', 'a'.repeat(39) + ' bc', '2026-12-23', 1), `EQ10_${'a'.repeat(39)}_20261223_01.jpg`);
  assert.equal(c.nomeFoto('EQ10', '\u{1F527}', '2026-12-23', 1), 'EQ10_sem-nome_20261223_01.jpg');
  assert.equal(c.nomeFoto('EQ/1 A', 'x', '2026-12-23', 1), 'EQ-1-A_x_20261223_01.jpg');
  const P = boa();
  P.mudancas.fotos[0].eq = '..\\EQ';
  P.mudancas.fotos[0].nome = c.nomeFoto('..\\EQ', 'é/..', '2026-12-23', 1);
  c.valida(P);
});

test('P3: renomear troca só o prefixo', () => {
  const c = api();
  assert.equal(c.renomear('N1_Esteira-2_20261223_01.jpg', 'N1', 'EQ45'), 'EQ45_Esteira-2_20261223_01.jpg');
  assert.equal(c.renomear('EQ10_Peca-N1_20261223_01.jpg', 'N1', 'EQ45'), 'EQ10_Peca-N1_20261223_01.jpg');
  assert.equal(c.renomear('N12_x_20261223_01.jpg', 'N1', 'EQ45'), 'N12_x_20261223_01.jpg');
});

test('P4: prov acha o código pela chave (id, prov)', () => {
  const c = api();
  const cad = {equipamentos: [{codigo: 'EQ10'}, {codigo: 'EQ45', ativo: false, propostaCel: {id: ID, prov: 'N1'}}]};
  assert.equal(c.prov(cad, ID, 'N1'), 'EQ45');
  assert.equal(c.prov(cad, '20261223-7002-1-cd34', 'N1'), null);
  assert.equal(c.prov(cad, ID, 'N2'), null);
  assert.equal(c.prov(null, ID, 'N1'), null);
});

test('P5: ordemNovos põe o pai antes e marca ciclo e pai ausente', () => {
  const c = api(), n = (prov, pai) => ({prov, pai, nome: prov, em: 'x'});
  const entrada = [n('N3', 'N2'), n('N2', 'EQ10'), n('N4', 'N5'), n('N5', 'N4'), n('N6', 'N9'), n('N7', 'N6'), n('N8', 'N4'), n('N10', 'N10')];
  const antes = j(entrada), R = j(c.ordemNovos(entrada)), ordem = R.map(x => x.prov);
  const erro = Object.fromEntries(R.map(x => [x.prov, x.erro ?? null]));
  assert.deepEqual(j(entrada), antes, 'não altera a proposta');
  assert.equal(R.length, entrada.length);
  assert.ok(ordem.indexOf('N2') < ordem.indexOf('N3'));
  assert.ok(ordem.indexOf('N6') < ordem.indexOf('N7'));
  assert.deepEqual(erro, {
    N2: null, N3: null, N4: 'pai em ciclo', N5: 'pai em ciclo', N6: 'pai N9 não está na proposta',
    N7: 'pai N6 ficou de fora', N8: 'pai N4 ficou de fora', N10: 'pai em ciclo',
  });
});

test('P6: N<k> citado em posição, foto ou pai precisa estar em novos', () => {
  const F = 'Id provisório N7 não está na proposta';
  recusa((P, m) => { m.posicoes[1].eq = 'N7'; }, F);
  recusa((P, m) => { m.fotos[0].eq = 'N7'; m.fotos[0].nome = 'N7_x_20261223_01.jpg'; }, F);
  recusa((P, m) => { m.novos[0].pai = 'N7'; }, F);
  const P = boa();
  P.mudancas.novos.unshift({prov: 'N2', nome: 'Motor', pai: 'N1', em: 'x'});
  api().valida(P);
});

test('P7: o prefixo do nome da foto é o do eq (código ou provisório)', () => {
  const F = nome => 'Nome da foto não bate com o equipamento: ' + nome;
  for (const nome of ['EQ10_x_20261223_01.jpg', 'N12_x_20261223_01.jpg', 'N1.jpg', 'x_N1_20261223_01.jpg']) recusa((P, m) => { m.fotos[0].nome = nome; }, F(nome));
  recusa((P, m) => { m.fotos[0].eq = 'EQ10'; }, F('N1_Esteira-2_20261223_01.jpg'));
  const c = api(), P = boa();
  P.mudancas.fotos[0] = {...P.mudancas.fotos[0], eq: 'EQ/1 A', nome: c.nomeFoto('EQ/1 A', 'x', '20261223', 1)};
  c.valida(P);
});

test('P8: o IDadm do id é o de porId limpo (sem _, até 20)', () => {
  const c = api(), F = 'Identificação da proposta não é de quem enviou';
  assert.equal(c.idAdm('7001'), '7001');
  assert.equal(c.idAdm('ana_b.silva-7 ç'), 'anabsilva7');
  assert.equal(c.idAdm('a'.repeat(30)), 'a'.repeat(20));
  recusa(P => { P.porId = '7002'; }, F);
  recusa(P => { P.porId = '___'; }, F);
  for (const porId of ['ana_b.silva', 'x_' + 'a'.repeat(30)]) {
    const P = boa();
    P.porId = porId;
    P.id = `20261223-${c.idAdm(porId)}-1-ab12`;
    assert.ok(c.ID_RX.test(P.id));
    c.valida(P);
  }
});

test('P9: campo de texto com vetor ou número recusa', () => {
  const N = 'Equipamento novo incompleto na proposta', S = 'Posição incompleta na proposta';
  for (const k of ['prov', 'nome', 'pai', 'em']) for (const v of [['N1'], 1]) recusa((P, m) => { m.novos[0][k] = v; }, N);
  for (const v of [5, ['pt1'], null, '']) {
    recusa((P, m) => { m.posicoes[0].ponto = v; }, S);
    recusa((P, m) => { m.posicoes[1].eq = v; }, S);
    recusa((P, m) => { m.posicoes[1].ponto = v; }, S);
    recusa((P, m) => { m.posicoes[0].eq = v; }, S);
  }
  for (const k of ['nome', 'eq', 'em']) recusa((P, m) => { m.fotos[0][k] = ['N1']; }, 'Foto incompleta na proposta');
  for (const k of ['id', 'baseMapa', 'geradoEm', 'porId']) assert.throws(() => { const P = boa(); P[k] = [P[k]]; api().valida(P); });
});

test('P1: os limites exatos passam e a data com outro tipo recusa', () => {
  const P = boa();
  P.mudancas.novos[0].nome = 'x'.repeat(60);
  api().valida(P);
  recusa(Q => { Q.geradoEm = 20261223; }, 'Proposta sem a data');
});

test('P2: nomeFoto recusa dia ou número inválido', () => {
  const c = api();
  for (const dia of ['', '2026-1-2', '23/12/2026', '202612230', 20261223, new Date(), undefined]) {
    assert.throws(() => c.nomeFoto('EQ1', 'a', dia, 1), e => e.message === 'Data da foto inválida', String(dia));
  }
  for (const nn of [0, -1, 1.5, '1', NaN, undefined]) {
    assert.throws(() => c.nomeFoto('EQ1', 'a', '20261223', nn), e => e.message === 'Número da foto inválido', String(nn));
  }
  assert.equal(c.nomeFoto('EQ1', 'a', '20261223', 100), 'EQ1_a_20261223_100.jpg');
});

test('P5: ordemNovos acusa prov repetido sem perder o item', () => {
  const R = j(api().ordemNovos([{prov: 'N1', pai: 'EQ10', nome: 'a'}, {prov: 'N1', pai: 'EQ11', nome: 'b'}, {prov: 'N2', pai: 'N1', nome: 'c'}]));
  assert.deepEqual(R.map(x => [x.prov, x.nome, x.erro ?? null]), [['N1', 'a', null], ['N2', 'c', null], ['N1', 'b', 'id provisório N1 repetido']]);
});

test('P-NFC (Task 7, rodada 1): eq em NFD ou NFC com o nome da foto na outra forma passa; nada é reescrito', () => {
  const c = api(), f = (nome, eq) => ({nome, eq, w: 1, h: 1, bytes: 1, sha256: 'a1'.repeat(32), marcas: [], em: '2026-12-23T10:02:00.000Z'});
  const nfd = 'E\u0301Q2', nfc = '\u00c9Q2', P = boa();
  P.mudancas.fotos = [f(nfc + '_Bomba_20261223_01.jpg', nfd), f('MA\u0301Q1'.normalize('NFC') + '_X_20261223_01.jpg', 'M\u00c1Q1'), f(nfc + '_Bomba_20261223_02.jpg', nfc)];
  const antes = JSON.stringify(P); assert.equal(c.valida(P), P); assert.equal(JSON.stringify(P), antes, 'a proposta não muda');
  recusa((_, M) => { M.fotos = [f('EQ3_Bomba_20261223_01.jpg', nfd)]; }, 'Nome da foto não bate com o equipamento: EQ3_Bomba_20261223_01.jpg');
});

test('P-NFC2 (rodada 2): nome já gerado com o código em NFD (MA-Q1_, limpaCod da marca vira -) continua aceito, eq em NFD', () => {
  const c = api(), nfd = 'MA\u0301Q1', P = boa();
  P.mudancas.fotos = [{nome: c.nomeFoto(nfd, 'Máquina', '20261223', 1), eq: nfd, w: 1, h: 1, bytes: 1, sha256: 'a1'.repeat(32), marcas: [], em: '2026-12-23T10:02:00.000Z'},
    {nome: c.nomeFoto(nfd.normalize('NFC'), 'Máquina', '20261223', 2), eq: nfd, w: 1, h: 1, bytes: 1, sha256: 'a1'.repeat(32), marcas: [], em: '2026-12-23T10:02:00.000Z'}];
  assert.equal(P.mudancas.fotos[0].nome, 'MA-Q1_Maquina_20261223_01.jpg'); assert.equal(P.mudancas.fotos[1].nome, 'M\u00c1Q1_Maquina_20261223_02.jpg');
  assert.equal(c.valida(P), P, 'as duas formas do prefixo passam');
});
