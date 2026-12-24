// Entrega 5b · Task 7 (24/12/2026): o receptor v8 real (CELULAR/receptor-drive.gs) cumpre o que o celular usa do contrato docs/receptor-v8-cadastro.md
// (seções 3, 5 e 6). Escrito antes, para um substituto da v8, e mantido igual: é a prova de que ela atende a 5b.
// Prova: GET com cadastro:true (e sem, simulando v6/v7); cadEnviar com as expressões fechadas, JPEG, 8 MB, sha256, só criar, ja:true, pasta fechada,
// faltam fotos, proposta cortada (renomeada, nunca apagada); listar com bytes; a rota genérica recusa Cadastro/; a rede cai pelo contador. Dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import vm from 'node:vm';
const { receptorCad } = createRequire(import.meta.url)('../receptor-cad-sim.cjs');
const P = { TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x' }, ID = '20261224-7001-1-ab12';
const [ID_RX, NOME_RX] = vm.runInContext('[CAD_ID, CAD_FOTO]', receptorCad(P).ctx);   // as expressões do .gs
const jpeg = (n = 64, semente = 1) => { const b = Buffer.alloc(n, semente); b[0] = 0xff; b[1] = 0xd8; b[2] = 0xff; return b; };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const foto = (nome, b = jpeg(), extra = {}) => ({ token: 'grava', acao: 'cadEnviar', id: ID, nome, conteudo: b.toString('base64'), b64: true, tipo: 'image/jpeg', sha256: sha(b), ...extra });
const prop = (fotos = [], extra = {}) => ({ a: 'linha-cadastro-proposta', v: 1, id: ID, baseMapa: 'mk1', geradoEm: '2026-12-24T10:00:00.000Z', porId: '7001', mudancas: { posicoes: [], novos: [], fotos }, ...extra });
const envProp = (P1, extra = {}) => ({ token: 'grava', acao: 'cadEnviar', id: ID, nome: 'proposta.json', conteudo: typeof P1 === 'string' ? P1 : JSON.stringify(P1), tipo: 'application/json', ...extra });
const F1 = 'EQ10_Area-Trayloader_20261224_01.jpg', F2 = 'EQ10_Area-Trayloader_20261224_02.jpg';
const nomes = R => (R.pasta('Cadastro/' + ID) || { arquivos: [] }).arquivos.filter(a => !a.lixo).map(a => a.nome);

test('GET anuncia cadastro:true (v8); com sem:[cadastro] fica como o v6/v7', () => {
  const g = receptorCad(P).get(); assert.equal(g.cadastro, true); assert.equal(g.v, 8); assert.equal(g.ok, true);
  const v6 = receptorCad(P, { sem: ['cadastro'] }).get(); assert.equal(v6.cadastro, undefined); assert.ok(v6.v >= 6 && v6.v < 8, 'GET do .gs como está (v6 ou v7), sem cadastro');
  const V6 = receptorCad(P, { sem: ['cadastro'] }); V6.post(foto(F1)); assert.equal(V6.pasta('Cadastro/' + ID), null, 'o v6 não conhece cadEnviar: não há pasta Cadastro');
});

test('expressões fechadas antes de tocar no Drive', () => {
  const R = receptorCad(P);
  for (const id of ['../x', '2026122-7001-1-ab12', '20261224-70 01-1-ab12', '20261224-7001-1-AB12', '20261224-7001-1-ab12/..', 'a20261224-7001-1-ab12'])
    assert.equal(R.post(foto(F1, jpeg(), { id })).erro, 'cadastro: pasta inválida', id);
  for (const nome of ['../EQ10_x_20261224_01.jpg', 'EQ10_x_20261224_1.jpg', 'EQ10 x_20261224_01.jpg', '_EQ10_x_20261224_01.jpg', 'EQ10_x_20261224_01.png', 'EQ10/x_20261224_01.jpg', 'Proposta.json', 'EQ10_' + 'x'.repeat(100) + '_20261224_01.jpg',
    '-X_Nome_20261224_01.jpg', '.EQ_Nome_20261224_01.jpg', 'EQ..01_Nome_20261224_01.jpg', 'EQ\\01_Nome_20261224_01.jpg', 'EQ\u00a001_Nome_20261224_01.jpg'])
    assert.equal(R.post(foto(nome)).erro, 'cadastro: nome inválido', nome);
  assert.equal(R.raiz.pastas.length, 0, 'nada criado no Drive');
  assert.ok(NOME_RX.test(F1) && NOME_RX.test('N1_Esteira-nova_20261224_02.jpeg') && ID_RX.test(ID));
});

test('nome da foto: o que o vacCadProp.nomeFoto gera (acento, ponto, código longo) passa; comparado em NFC', () => {
  const R = receptorCad(P), longo = 'E' + 'Q'.repeat(86);
  for (const nome of ['MÁQ1_Maquina_20261224_01.jpg', 'É10_x_20261224_01.jpg', 'EQ.01_Nome_20261224_01.jpg', 'EQ-01.A_Nome_20261224_01.jpg', longo + '_Nome_20261224_01.jpg'])
    { assert.ok(NOME_RX.test(nome), nome); assert.deepEqual(R.post(foto(nome)), { ok: true, nome, v: 8 }, nome); }
  /* o mesmo nome em NFD é o mesmo arquivo: a repetição igual responde ja:true e grava em NFC */
  const nfc = 'MÁQ1_Maquina_20261224_01.jpg', nfd = nfc.normalize('NFD');
  assert.notEqual(nfd, nfc); assert.deepEqual(R.post(foto(nfd)), { ok: true, nome: nfc, ja: true, v: 8 }, 'NFD = NFC');
  assert.equal(R.post(foto(nfd, jpeg(64, 9))).erro, 'cadastro: arquivo já existe com outro conteúdo');
  assert.equal(nomes(R).filter(n => n.normalize('NFC') === nfc).length, 1, 'sem arquivo em dobro'); assert.ok(nomes(R).includes(nfc), 'gravado em NFC');
  /* a proposta lista o nome em NFD: a foto em NFC conta */
  const R2 = receptorCad(P), b = jpeg(); R2.post(foto(nfc, b));
  assert.deepEqual(R2.post(envProp(prop([{ nome: nfd, eq: 'MÁQ1', w: 1, h: 1, bytes: b.length, sha256: sha(b), marcas: [], em: 'x' }]))), { ok: true, nome: 'proposta.json', v: 8 });
});

test('token, config e só gravação', () => {
  assert.deepEqual(receptorCad(P).post({ ...foto(F1), token: 'le' }), { ok: false, erro: 'token', v: 8 });
  assert.deepEqual(receptorCad(P).post({ ...foto(F1), token: 'outro' }), { ok: false, erro: 'token', v: 8 });
  assert.deepEqual(receptorCad({ TOKEN: 'grava' }).post(foto(F1)), { ok: false, erro: 'config', v: 8 });
  assert.equal(receptorCad(P).post(envProp(prop(), { tipo: 'text/plain' })).erro, 'cadastro: tipo de arquivo não aceito', 'proposta.json só com tipo application/json');
  assert.equal(receptorCad(P).post({ ...foto(F1), conteudo: '' }).erro, 'vazio');
});

test('foto: só JPEG, até 8 MB, sha256 conferido', () => {
  const R = receptorCad(P);
  assert.equal(R.post(foto(F1, jpeg(), { tipo: 'image/webp' })).erro, 'cadastro: tipo de arquivo não aceito');
  assert.equal(R.post(foto(F1, jpeg(), { b64: false })).erro, 'cadastro: tipo de arquivo não aceito');
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]); assert.equal(R.post(foto(F1, png)).erro, 'cadastro: tipo de arquivo não aceito');
  assert.equal(R.post(foto(F1, jpeg(), { sha256: 'a'.repeat(64) })).erro, 'cadastro: foto não confere');
  assert.equal(R.post(foto(F1, jpeg(), { sha256: undefined })).erro, 'cadastro: foto não confere');
  const oito = jpeg(8 * 1024 * 1024), mais = jpeg(8 * 1024 * 1024 + 1);
  assert.equal(R.post(foto(F2, mais)).erro, 'cadastro: arquivo grande (máx. 8 MB)');
  assert.deepEqual(R.post(foto(F2, oito)), { ok: true, nome: F2, v: 8 }, '8 MB passa');
  assert.deepEqual(nomes(R), [F2]);
});

test('só cria: repetição igual é ja:true; outro conteúdo é recusado', () => {
  const R = receptorCad(P);
  assert.deepEqual(R.post(foto(F1)), { ok: true, nome: F1, v: 8 });
  assert.deepEqual(R.post(foto(F1)), { ok: true, nome: F1, ja: true, v: 8 });
  assert.equal(R.post(foto(F1, jpeg(64, 2))).erro, 'cadastro: arquivo já existe com outro conteúdo');
  assert.deepEqual(nomes(R), [F1], 'sem arquivo em dobro');
  assert.equal(R.arquivo('Cadastro/' + ID + '/' + F1).bytes.length, 64);
});

test('listar devolve bytes; o token de leitura não lista Cadastro/', () => {
  const R = receptorCad(P), b = jpeg(100); R.post(foto(F1, b));
  const L = R.post({ token: 'grava', acao: 'listar', sub: 'Cadastro/' + ID });
  assert.equal(L.ok, true); assert.deepEqual(L.arquivos.map(a => [a.nome, a.bytes]), [[F1, 100]]); assert.match(L.arquivos[0].em, /^2026-12-14T/);
  assert.deepEqual(R.post({ token: 'grava', acao: 'listar', sub: 'Cadastro/20261224-7001-9-zzzz' }).arquivos, [], 'pasta que não existe = vazia');
  assert.equal(R.post({ token: 'le', acao: 'listar', sub: 'Cadastro/' + ID }).erro, 'token');
});

test('proposta.json: texto até 1 MB, a/v/id conferidos, faltam fotos, por último fecha a pasta', () => {
  const R = receptorCad(P), b1 = jpeg(70), b2 = jpeg(80, 3);
  const f = (nome, b) => ({ nome, eq: 'EQ10', w: 10, h: 10, bytes: b.length, sha256: sha(b), marcas: [], em: '2026-12-24T10:00:00.000Z' });
  const P1 = prop([f(F1, b1), f(F2, b2)]);
  assert.equal(R.post(envProp(P1, { b64: true })).erro, 'cadastro: proposta inválida');
  assert.equal(R.post(envProp('{ruim')).erro, 'cadastro: proposta inválida');
  assert.equal(R.post(envProp({ ...P1, id: '20261224-7001-2-ab12' })).erro, 'cadastro: proposta inválida', 'id diferente da pasta');
  assert.equal(R.post(envProp({ ...P1, v: 2 })).erro, 'cadastro: proposta inválida');
  assert.equal(R.post(envProp(JSON.stringify(P1) + ' '.repeat(1024 * 1024))).erro, 'cadastro: proposta inválida', 'mais de 1 MB');
  assert.equal(R.post(envProp(P1)).erro, 'cadastro: faltam fotos', 'sem nenhuma foto');
  R.post(foto(F1, b1)); assert.equal(R.post(envProp(P1)).erro, 'cadastro: faltam fotos', 'falta a 2ª');
  R.post(foto(F2, jpeg(81, 3)));   /* a 2ª chegou com 81 bytes, não os 80 da proposta */
  assert.equal(R.post(envProp(P1)).erro, 'cadastro: faltam fotos', 'foto com outro tamanho conta como faltando');
  const R2 = receptorCad(P); R2.post(foto(F1, b1)); R2.post(foto(F2, b2));
  assert.deepEqual(R2.post(envProp(P1)), { ok: true, nome: 'proposta.json', v: 8 });
  assert.deepEqual(R2.post(envProp(P1)), { ok: true, nome: 'proposta.json', ja: true, v: 8 }, 'reenvio igual');
  assert.equal(R2.post(envProp({ ...P1, geradoEm: '2026-12-24T11:00:00.000Z' })).erro, 'cadastro: arquivo já existe com outro conteúdo');
  assert.equal(R2.post(foto('EQ10_Area-Trayloader_20261224_03.jpg')).erro, 'cadastro: pasta fechada', 'arquivo novo na pasta fechada');
  assert.deepEqual(R2.post(foto(F1, b1)), { ok: true, nome: F1, ja: true, v: 8 }, 'repetição igual na pasta fechada');
  assert.deepEqual(nomes(R2), [F1, F2, 'proposta.json']); assert.deepEqual(R2.json('Cadastro/' + ID + '/proposta.json'), P1);
});

test('proposta cortada: a pasta fica aberta, aceita foto que falta e a proposta completa; a cortada é renomeada, nunca apagada', () => {
  for (const cortada of ['', '{"a":"linha-cadastro-proposta","v":1,"id":"' + ID, JSON.stringify({ a: 'linha-cadastro-proposta', v: 1, id: '20261224-7001-2-ab12' })]) {
    const R = receptorCad(P); R.criar('Cadastro/' + ID + '/proposta.json', cortada);
    assert.deepEqual(R.post(foto(F1)), { ok: true, nome: F1, v: 8 }, 'pasta aberta aceita foto nova');
    const b = jpeg(); const P1 = prop([{ nome: F1, eq: 'EQ10', w: 1, h: 1, bytes: b.length, sha256: sha(b), marcas: [], em: 'x' }]);
    assert.deepEqual(R.post(envProp(P1)), { ok: true, nome: 'proposta.json', v: 8 });
    const N = nomes(R); assert.equal(N.length, 3, JSON.stringify(N)); assert.ok(N.some(n => /^proposta\.cortado-\d{14}\.json$/.test(n)), 'a cortada ganha outro nome: ' + N);
    assert.equal(R.arquivo('Cadastro/' + ID + '/' + N.find(n => n.startsWith('proposta.cortado-'))).c, cortada, 'o conteúdo cortado fica');
    assert.deepEqual(R.json('Cadastro/' + ID + '/proposta.json'), P1);
    assert.equal(R.post(foto(F2)).erro, 'cadastro: pasta fechada');
  }
});

test('a rota genérica recusa Cadastro/ (gravar e apagar); com sem:[cadastro], o v6 grava como antes', () => {
  const R = receptorCad(P);
  assert.deepEqual(R.post({ token: 'grava', nome: 'proposta.json', conteudo: '{}', sub: 'Cadastro/' + ID }), { ok: false, erro: 'cadastro: use cadEnviar', v: 8 });
  assert.equal(R.post({ token: 'grava', nome: 'x.json', conteudo: '{}', sub: ['Cadastro'] }).erro, 'cadastro: use cadEnviar');
  assert.equal(R.post({ token: 'grava', nome: 'x.jpg', conteudo: 'AA==', b64: true, sub: 'Cadastro/' + ID, item: { k: 'mm', id: 'a', apagado: true } }).erro, 'cadastro: use cadEnviar');
  assert.equal(R.raiz.pastas.length, 0);
  assert.equal(R.post({ token: 'grava', nome: 'indice.json', conteudo: '{}', sub: 'Gestao' }).ok, true, 'o resto não muda');
  const V6 = receptorCad(P, { sem: ['cadastro'] }); assert.equal(V6.post({ token: 'grava', nome: 'x.json', conteudo: '{}', sub: 'Cadastro/' + ID }).ok, true);
});

test('a rede cai pelo contador: antes (não chega) ou depois (gravou e a resposta se perdeu)', () => {
  const R = receptorCad(P);
  R.cair({ apos: 1 }); assert.equal(R.post(foto(F1)).ok, true);
  assert.throws(() => R.post(foto(F2)), /rede/); assert.throws(() => R.get(), /rede/, 'continua caída'); assert.deepEqual(nomes(R), [F1], 'antes: não chegou');
  R.voltar(); assert.equal(R.post(foto(F2)).ok, true);
  const R2 = receptorCad(P); R2.cair({ apos: 0, depois: true });
  assert.throws(() => R2.post(foto(F1)), /rede/); assert.deepEqual(nomes(R2), [F1], 'depois: gravou');
  R2.voltar(); assert.equal(R2.post(foto(F1)).ja, true, 'o reenvio responde ja:true');
  assert.deepEqual(R2.pedidos.map(o => o.nome), [F1, F1], 'os pedidos que chegaram ficam registrados');
});

test('foto cortada: prefixo exato na pasta aberta é renomeado e a nova grava; outro conteúdo e pasta fechada não', () => {
  const R = receptorCad(P), b = jpeg(200, 3), meio = b.subarray(0, 120);
  R.criar('Cadastro/' + ID + '/' + F1, meio);
  assert.deepEqual(R.post(foto(F1, b)), { ok: true, nome: F1, v: 8 }, 'a foto nova grava');
  const N = nomes(R), cort = N.find(n => n.startsWith(F1 + '.cortada-'));
  assert.ok(cort && /^.+\.jpg\.cortada-\d{14}$/.test(cort), 'a velha vira <foto>.cortada-<AAAAMMDDhhmmss>: ' + N.join(','));
  assert.deepEqual(R.bytes('Cadastro/' + ID + '/' + cort), Buffer.from(meio), 'o conteúdo cortado fica'); assert.deepEqual(R.bytes('Cadastro/' + ID + '/' + F1), b);
  assert.deepEqual(R.post(foto(F1, b)), { ok: true, nome: F1, ja: true, v: 8 }, 'depois, a repetição igual é ja:true');
  /* 0 bytes também é prefixo */
  R.criar('Cadastro/' + ID + '/' + F2, Buffer.alloc(0)); assert.deepEqual(R.post(foto(F2, b)), { ok: true, nome: F2, v: 8 });
  /* não é prefixo (ou é maior): continua outro conteúdo */
  const R2 = receptorCad(P), x = Buffer.from(b); x[150] ^= 1; R2.criar('Cadastro/' + ID + '/' + F1, x.subarray(0, 160));
  assert.equal(R2.post(foto(F1, b)).erro, 'cadastro: arquivo já existe com outro conteúdo');
  const R3 = receptorCad(P); R3.criar('Cadastro/' + ID + '/' + F1, Buffer.concat([b, Buffer.from([1])]));
  assert.equal(R3.post(foto(F1, b)).erro, 'cadastro: arquivo já existe com outro conteúdo', 'o velho maior que o novo não é prefixo');
  /* pasta fechada: nada muda de nome */
  const R4 = receptorCad(P); R4.criar('Cadastro/' + ID + '/' + F1, meio); R4.criar('Cadastro/' + ID + '/proposta.json', JSON.stringify(prop()));
  assert.equal(R4.post(foto(F1, b)).erro, 'cadastro: arquivo já existe com outro conteúdo'); assert.ok(!nomes(R4).some(n => n.includes('.cortada-')));
});
