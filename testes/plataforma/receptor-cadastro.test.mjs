// Receptor do Drive v8 (24/12/2026): Cadastro de campo (ação cadEnviar) em Cadastro/<id>/, e a prova de que as ações da v7 não mudaram.
// Apps Script simulado em memória, dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import helpers from '../../scripts/html.cjs';
import { comRegras } from '../../scripts/receptor-regras.mjs';
const { receptor } = createRequire(import.meta.url)('../receptor-sim.cjs');

const P = { TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x' }, T0 = Date.parse('2026-12-24T12:00:00Z'), MB = 1024 * 1024;
const ID = '20261224-7001-1-ab12', DIR = 'Cadastro/' + ID, F1 = 'EQ01_Tampadora_20261224_01.jpg', F2 = 'N1_Bomba-nova_20261224_01.jpeg', PROP = 'proposta.json';
const sha = b => createHash('sha256').update(b).digest('hex');
const jpg = (tam = 64, x = 7) => { const b = Buffer.alloc(tam, x); b.set([0xff, 0xd8, 0xff, 0xe0]); return b; };
const foto = (nome = F1, b = jpg(), x = {}) => ({ token: 'grava', acao: 'cadEnviar', id: ID, nome, conteudo: b.toString('base64'), b64: true, tipo: 'image/jpeg', sha256: sha(b), ...x });
const texto = (fotos = [], x = {}) => JSON.stringify({ a: 'linha-cadastro-proposta', v: 1, id: ID, porId: '7001', mudancas: { posicoes: [], novos: [], fotos: fotos.map(([nome, bytes]) => ({ nome, bytes })) }, ...x });
const proposta = (conteudo = texto(), x = {}) => ({ token: 'grava', acao: 'cadEnviar', id: ID, nome: PROP, conteudo, tipo: 'application/json', ...x });
const novo = (props = P, op = {}) => receptor(props, { agora: T0, ...op });
const nomes = R => (R.pasta(DIR) ? R.pasta(DIR).arquivos.map(a => a.nome + (a.lixo ? ' (lixo)' : '')) : []);
const nega = (r, erro, m) => assert.deepEqual(r, { ok: false, erro, v: 8 }, m);
const OUTRO = 'cadastro: arquivo já existe com outro conteúdo';
// pasta com proposta.json cortado, como ficaria se o Drive parasse no meio
function comCortado(c, antes = [foto()]) { const R = novo(); for (const p of antes) assert.equal(R.post(p).ok, true); if (!R.pasta(DIR)) R.raiz.createFolder('Cadastro').createFolder(ID); R.pasta(DIR).createFile(PROP, c); return R; }

test('GET anuncia a versão 8 e o Cadastro; o simulador consegue esconder o indicador', () => {
  assert.equal(novo().get().v, 8); assert.equal(novo().get().cadastro, true); assert.equal('cadastro' in novo(P, { sem: ['cadastro'] }).get(), false);
});

test('fotos primeiro e proposta por último: grava, responde o combinado e o reenvio igual não regrava', () => {
  const R = novo();
  assert.deepEqual(R.post(foto()), { ok: true, nome: F1, v: 8 }); assert.deepEqual(R.post(foto(F2, jpg(90))), { ok: true, nome: F2, v: 8 });
  const p = proposta(texto([[F1, 64], [F2, 90]])); assert.deepEqual(R.post(p), { ok: true, nome: PROP, v: 8 });
  assert.deepEqual(nomes(R), [F1, F2, PROP]); assert.ok(Buffer.from(R.arquivo(DIR + '/' + F1).bytes).equals(jpg())); assert.equal(R.arquivo(DIR + '/' + PROP).c, p.conteudo);
  const n = R.sim.gravacoes.length;
  for (const x of [foto(), foto(F2, jpg(90)), p]) assert.deepEqual(R.post(x), { ok: true, nome: x.nome, ja: true, v: 8 });
  assert.equal(R.sim.gravacoes.length, n); assert.ok(R.sim.gravacoes.every(g => g.comTrava), 'toda gravação é com a trava');
});

test('token: leitura, errado ou ausente são recusados; sem PASTA_ID é config; nada é gravado', () => {
  const R = novo();
  for (const token of ['le', 'errado', '', undefined]) for (const p of [foto(), proposta()]) nega(R.post({ ...p, token }), 'token');
  assert.equal(R.raiz.pastas.length, 0); assert.equal(R.sim.uso.trava, 0);
  nega(novo({ TOKEN: 'grava' }).post(foto()), 'config');
  assert.equal(R.post(foto()).ok, true);
  for (const sub of ['Cadastro', DIR]) { assert.equal(R.post({ token: 'le', acao: 'listar', sub }).erro, 'token'); assert.equal(R.post({ token: 'le', acao: 'ler', sub, nome: F1, b64: true }).erro, 'token'); }
});

test('pasta e nome só pelas expressões fechadas, antes de tocar no Drive', () => {
  const R = novo();
  for (const id of ['', undefined, null, 5, [ID], '..', '../Gestao', ID + '/x', ID + '\n', ' ' + ID, ID.toUpperCase(), '2026122-7001-1-ab12', '20261224--1-ab12', '20261224-7001-12345-ab12', '20261224-7001-1-ab1', '20261224-' + 'a'.repeat(21) + '-1-ab12', '20261224-josé-1-ab12'])
    nega(R.post(foto(F1, jpg(), { id })), 'cadastro: pasta inválida', JSON.stringify(id));
  for (const nome of ['', undefined, 5, [F1], '../' + F1, 'a/' + F1, 'a\\' + F1, '.oculta_20261224_01.jpg', '_x_20261224_01.jpg', 'EQ 01_20261224_01.jpg', 'EQ..1_20261224_01.jpg', 'EQ1.._20261224_01.jpg', '..EQ1_20261224_01.jpg', 'EQ\u00001_20261224_01.jpg', 'EQ\t1_20261224_01.jpg', 'EQ\u200b1_20261224_01.jpg', '\u0301EQ_20261224_01.jpg', 'EQ01_2026122_01.jpg', 'EQ01_20261224_1.jpg', 'EQ01_20261224_01.JPG', 'EQ01_20261224_01.png', 'EQ01_20261224_01.jpg.html', F1 + '\n', 'a'.repeat(101) + '_20261224_01.jpg', 'Proposta.json', 'proposta.json ', 'proposta.cortado-20261224120000.json', 'outra.json'])
    nega(R.post(foto(F1, jpg(), { nome })), 'cadastro: nome inválido', JSON.stringify(nome));
  assert.equal(R.post(foto('é'.normalize('NFD').repeat(100) + '_20261224_01.jpg')).ok, true);
  assert.equal(R.sim.uso.trava, 1, 'só o pedido aceito usa a trava'); assert.equal(R.raiz.pastas.length, 1);
});

test('nome de ação parecido com cadEnviar é recusado sem gravar pela rota comum', () => {
  const R = novo();
  for (const acao of ['cadenviar', 'CADENVIAR', ' cadEnviar', 'cadApagar', 'cad']) nega(R.post({ ...foto(), acao, sub: 'Gestao' }), 'cadastro: ação inválida', acao);
  assert.equal(R.raiz.pastas.length, 0);
});

test('foto: só JPEG pelos bytes, até 8 MB decodificados', () => {
  const R = novo(), TIPO = 'cadastro: tipo de arquivo não aceito';
  for (const x of [{ b64: false }, { b64: undefined }, { b64: 'true' }, { tipo: 'image/webp' }, { tipo: undefined }, { tipo: 'IMAGE/JPEG' }, { conteudo: [1] }]) nega(R.post(foto(F1, jpg(), x)), TIPO, JSON.stringify(x));
  for (const b of [Buffer.from('%PDF-1.4'), Buffer.from('RIFF1234WEBPVP8 '), Buffer.from([0xff, 0xd8]), Buffer.from([0xff, 0xd8, 0xfe, 1])]) nega(R.post(foto(F1, b)), TIPO);
  for (const conteudo of ['', undefined, null]) nega(R.post(foto(F1, jpg(), { conteudo })), 'vazio');
  nega(R.post(foto(F1, jpg(8 * MB + 1))), 'cadastro: arquivo grande (máx. 8 MB)'); nega(R.post(foto(F1, jpg(8 * MB + 4000))), 'cadastro: arquivo grande (máx. 8 MB)');
  assert.equal(R.raiz.pastas.length, 0); assert.equal(R.sim.uso.trava, 0, 'nada disso usa a trava');
  assert.deepEqual(R.post(foto(F1, jpg(8 * MB))), { ok: true, nome: F1, v: 8 }); assert.equal(R.arquivo(DIR + '/' + F1).getSize(), 8 * MB);
});

test('sha256: diferente, ausente ou base64 estragado dá "foto não confere"; maiúsculas valem', () => {
  const R = novo(), c = jpg().toString('base64');
  for (const x of [{ sha256: sha(jpg(65)) }, { sha256: undefined }, { sha256: '' }, { sha256: 'zz' }, { conteudo: c.slice(0, -1) }, { conteudo: c.slice(0, 20) + '*' + c.slice(21) }, { conteudo: 'data:image/jpeg;base64,' + c }, { conteudo: c.slice(0, 40) }]) nega(R.post(foto(F1, jpg(), x)), 'cadastro: foto não confere', JSON.stringify(x).slice(0, 60));
  assert.equal(R.raiz.pastas.length, 0); assert.equal(R.post(foto(F1, jpg(), { sha256: sha(jpg()).toUpperCase() })).ok, true);
});

test('mesmo nome com outro conteúdo é recusado, até com o mesmo tamanho; o primeiro fica', () => {
  const R = novo(); R.post(foto());
  nega(R.post(foto(F1, jpg(64, 9))), OUTRO); nega(R.post(foto(F1, jpg(65, 9))), OUTRO); nega(R.post(foto(F1, jpg(63))), OUTRO, 'a gravada é maior que a nova');
  assert.deepEqual(nomes(R), [F1]); assert.ok(Buffer.from(R.arquivo(DIR + '/' + F1).bytes).equals(jpg()));
});

test('acento em NFC e em NFD é a mesma foto; acento e ponto do código ficam como estão', () => {
  const nfc = 'EQ.Ç-01_Tampão_20261224_01.jpg'.normalize('NFC'), nfd = nfc.normalize('NFD'); assert.notEqual(nfc, nfd);
  for (const [a, b] of [[nfc, nfd], [nfd, nfc]]) {
    const R = novo(); assert.deepEqual(R.post(foto(a)), { ok: true, nome: nfc, v: 8 }); assert.deepEqual(R.post(foto(b)), { ok: true, nome: nfc, ja: true, v: 8 }); nega(R.post(foto(b, jpg(64, 9))), OUTRO); assert.deepEqual(nomes(R), [nfc]);
    nega(R.post(proposta(texto([[a, 64], [b, 64]]))), 'cadastro: proposta inválida', 'a mesma foto duas vezes'); assert.equal(R.post(proposta(texto([[b, 64]]))).ok, true); assert.equal(R.post(foto(b)).ja, true);
  }
  const D = novo(); D.post(foto()); D.pasta(DIR).createFile({ nome: nfd, bytes: [...jpg()] });   // o que já está no Drive pode estar em NFD
  assert.deepEqual(D.post(foto(nfc)), { ok: true, nome: nfc, ja: true, v: 8 }); nega(D.post(foto(nfc, jpg(65, 9))), OUTRO); assert.equal(D.post(proposta(texto([[F1, 64], [nfc, 64]]))).ok, true); assert.deepEqual(nomes(D), [F1, nfd, PROP]);
});

test('proposta: só texto JSON do contrato, do mesmo id, até 1 MB', () => {
  const R = novo(), RUIM = 'cadastro: proposta inválida', cheia = n => { const s = texto([], { obs: '' }); return s.replace('"obs":""', '"obs":"' + 'é'.repeat((n - Buffer.byteLength(s)) / 2) + '"'); };
  for (const c of ['{quebrado', '[]', 'null', '5', texto([], { a: 'outra' }), texto([], { v: 2 }), texto([], { v: '1' }), texto([], { id: '20261224-7001-2-ab12' }), texto([], { mudancas: undefined }), texto([], { mudancas: {} }), [texto()], { a: 1 }]) nega(R.post(proposta(c)), RUIM, JSON.stringify(c).slice(0, 80));
  nega(R.post(proposta(undefined, { b64: true })), RUIM); nega(R.post(proposta(undefined, { b64: false })), RUIM); nega(R.post(proposta(undefined, { tipo: 'text/html' })), 'cadastro: tipo de arquivo não aceito'); nega(R.post(proposta('')), 'vazio');
  for (const f of [null, 5, {}, { nome: F1 }, { nome: F1, bytes: 0 }, { nome: F1, bytes: '64' }, { nome: '../x.jpg', bytes: 64 }, { nome: PROP, bytes: 64 }]) nega(R.post(proposta(texto([], { mudancas: { fotos: [f] } }))), RUIM, JSON.stringify(f));
  nega(R.post(proposta(texto([[F1, 64], [F1, 64]]))), RUIM); nega(R.post(proposta(texto(Array.from({ length: 61 }, (_, i) => ['A' + i + '_20261224_01.jpg', 64])))), RUIM);
  const base = Buffer.byteLength(texto([], { obs: '' })) % 2, limite = MB - base;   // o limite conta bytes, não letras
  nega(R.post(proposta(cheia(limite + 2))), RUIM); assert.equal(R.raiz.pastas.length, 0); assert.equal(R.sim.uso.trava, 0);
  assert.equal(R.post(proposta(cheia(limite))).ok, true); assert.equal(R.arquivo(DIR + '/' + PROP).getSize(), limite);
});

test('faltam fotos: ausente ou com outro tamanho não fecha a pasta; completando, fecha', () => {
  const R = novo(), p = proposta(texto([[F1, 64], [F2, 90]])), FALTA = 'cadastro: faltam fotos';
  nega(R.post(p), FALTA); assert.equal(R.raiz.pastas.length, 0, 'recusa não cria pasta');
  R.post(foto()); nega(R.post(p), FALTA); R.post(foto(F2, jpg(91))); nega(R.post(p), FALTA, 'tamanho diferente'); assert.equal(R.arquivo(DIR + '/' + PROP), null);
  assert.equal(R.post(proposta(texto([[F1, 64], [F2, 91]]))).ok, true);
});

test('pasta fechada: arquivo novo é recusado; outra proposta é outro conteúdo; outra pasta não é afetada', () => {
  const R = novo(); R.post(foto()); R.post(proposta(texto([[F1, 64]])));
  nega(R.post(foto(F2)), 'cadastro: pasta fechada'); nega(R.post(foto(F1, jpg(70))), OUTRO); nega(R.post(proposta(texto())), OUTRO);
  assert.deepEqual(nomes(R), [F1, PROP]); assert.equal(R.post(foto(F2, jpg(), { id: '20261224-7001-2-ab12' })).ok, true);
});

test('proposta cortada: a pasta continua aberta, o cortado ganha outro nome e nada é apagado', () => {
  for (const c of ['', texto([[F1, 64]]).slice(0, 50), '{}', texto([], { id: '20261224-7001-9-ab12' }), 'null']) {
    const R = comCortado(c); assert.equal(R.post(foto(F2, jpg(90))).ok, true, c); nega(R.post(proposta(texto([[F1, 64], [F2, 91]]))), 'cadastro: faltam fotos'); assert.deepEqual(nomes(R), [F1, PROP, F2], 'recusa não troca nome');
    const p = proposta(texto([[F1, 64], [F2, 90]])); assert.deepEqual(R.post(p), { ok: true, nome: PROP, v: 8 });
    assert.deepEqual(nomes(R), [F1, 'proposta.cortado-20261224120000.json', F2, PROP]); assert.equal(R.arquivo(DIR + '/proposta.cortado-20261224120000.json').c, c); assert.equal(R.arquivo(DIR + '/' + PROP).c, p.conteudo);
    assert.equal(R.post(p).ja, true); nega(R.post(foto('Z_20261224_01.jpg')), 'cadastro: pasta fechada');
  }
});

test('queda no meio: a foto e a proposta reenviadas terminam; erro do Drive não vira ausência', () => {
  const R = novo(), cai = quando => { let n = 0; R.sim.falha = op => { if (op === quando && ++n === 1) throw new Error('Drive fora'); }; };
  cai('createFile'); assert.deepEqual(R.post(foto()), { ok: false, erro: 'Error: Drive fora', v: 8 }); assert.equal(R.post(foto()).ok, true);
  const p = proposta(texto([[F1, 64]])); cai('createFile'); assert.equal(R.post(p).ok, false); assert.equal(R.post(p).ok, true);
  const C = comCortado('{'); let n = 0; C.sim.falha = op => { if (op === 'createFile' && ++n === 1) throw new Error('Drive fora'); };
  assert.equal(C.post(p).ok, false); assert.equal(C.post(p).ok, true); assert.equal(C.post(p).ja, true); assert.equal(nomes(C).filter(x => x === PROP).length, 1);
  const L = comCortado('{'); L.arquivo(DIR + '/' + PROP).getBlob = () => { throw new Error('leitura falhou'); };
  for (const x of [foto(F2), p]) assert.deepEqual(L.post(x), { ok: false, erro: 'Error: leitura falhou', v: 8 }); assert.deepEqual(nomes(L), [F1, PROP]);
});

test('gravação sem confirmação de tamanho é erro, sem apagar nada', () => {
  const R = novo(); R.post(foto()); const dir = R.pasta(DIR), cria = dir.createFile;
  dir.createFile = function (...a) { const f = cria.apply(this, a); f.getSize = () => 1; return f; };
  for (const x of [foto(F2), proposta()]) { const r = R.post(x); assert.equal(r.ok, false); assert.match(r.erro, /sem confirmação de tamanho/); assert.equal(r.v, 8); }
  assert.ok(dir.arquivos.every(a => !a.lixo));
});

// foto gravada só até o byte n, como se o Drive caísse no meio
const corta = (R, n, nome = F1, b = jpg(5000)) => { const p = R.pasta(DIR), cria = p.createFile; p.createFile = function (...a) { p.createFile = cria; const f = cria.apply(this, a); f.bytes = f.bytes.slice(0, n); f.getSize = () => n; return f; }; const r = R.post(foto(nome, b)); assert.match(r.erro, /sem confirmação de tamanho/); };
const CORT = F1 + '.cortada-20261224120000', abre = () => { const R = novo(); R.post(foto(F2)); return R; };

test('foto cortada: o reenvio troca o nome da velha e entra; o seguinte é "já recebido"', () => {
  for (const n of [0, 1, 4, 4999]) {
    const R = abre(), b = jpg(5000); corta(R, n); nega(R.post(proposta(texto([[F1, 5000], [F2, 64]]))), 'cadastro: faltam fotos');
    assert.deepEqual(R.post(foto(F1, b)), { ok: true, nome: F1, v: 8 }, n + ' bytes'); assert.deepEqual(R.post(foto(F1, b)), { ok: true, nome: F1, ja: true, v: 8 });
    assert.deepEqual(nomes(R), [F2, CORT, F1]); assert.equal(R.arquivo(DIR + '/' + CORT).bytes.length, n); assert.ok(Buffer.from(R.arquivo(DIR + '/' + F1).bytes).equals(b));
    assert.ok(R.sim.gravacoes.every(g => g.comTrava)); assert.equal(R.post(proposta(texto([[F1, 5000], [F2, 64]]))).ok, true); assert.equal(R.post(foto(F1, b)).ja, true);
  }
});

test('foto cortada: outro conteúdo, pasta fechada ou uma segunda cópia diferente continuam recusados', () => {
  const R = abre(); corta(R, 2000); nega(R.post(foto(F1, jpg(5000, 9))), OUTRO); const c = jpg(5000); c[1999] = 0; nega(R.post(foto(F1, c)), OUTRO, 'difere só no último byte gravado'); assert.deepEqual(nomes(R), [F2, F1]);
  R.pasta(DIR).createFile({ nome: F1, bytes: [...jpg(10, 9)] }); nega(R.post(foto(F1, jpg(5000))), OUTRO, 'uma das cópias é outro conteúdo');
  const P2 = abre(); corta(P2, 2000); assert.equal(P2.post(proposta(texto([[F2, 64]]))).ok, true); nega(P2.post(foto(F1, jpg(5000))), OUTRO, 'pasta fechada'); assert.deepEqual(nomes(P2), [F2, F1, PROP]);
});

test('foto cortada: nome já usado no mesmo segundo não colide, nem com duas cópias cortadas; queda depois da troca de nome se recupera', () => {
  const R = abre(); corta(R, 100); corta(R, 200); corta(R, 300); assert.equal(R.post(foto(F1, jpg(5000))).ok, true);
  assert.deepEqual(nomes(R), [F2, CORT, F1 + '.cortada-20261224120001', F1 + '.cortada-20261224120002', F1]);
  const D = abre(); corta(D, 100); D.pasta(DIR).createFile({ nome: F1, bytes: [...jpg(5000)].slice(0, 50) }); let n = 0; D.sim.falha = op => { if (op === 'createFile' && ++n === 1) throw new Error('Drive fora'); };
  assert.equal(D.post(foto(F1, jpg(5000))).ok, false); assert.equal(D.post(foto(F1, jpg(5000))).ok, true); assert.equal(D.post(foto(F1, jpg(5000))).ja, true); assert.equal(new Set(nomes(D)).size, 4);
  const V = comCortado('{'); V.pasta(DIR).createFile(PROP, ''); assert.equal(V.post(proposta(texto([[F1, 64]]))).ok, true); assert.equal(new Set(nomes(V)).size, 4, 'duas propostas cortadas também não colidem');
});

test('foto cortada: a comparação é fora da trava, e o que mudou nesse meio-tempo é conferido de novo', () => {
  const b = jpg(5000), espia = (R, faz) => { const a = R.arquivo(DIR + '/' + F1), blob = a.getBlob; a.getBlob = () => { assert.equal(R.sim.presa(), false, 'leitura com a trava presa'); a.getBlob = blob; faz(a); return blob(); }; };
  const A = abre(); corta(A, 100); espia(A, () => assert.equal(A.post(foto(F1, b)).ok, true)); assert.equal(A.post(foto(F1, b)).ja, true, 'outro pedido igual completou antes'); assert.deepEqual(nomes(A), [F2, CORT, F1]);
  const C = abre(); corta(C, 100); espia(C, a => { a.bytes = [...jpg(5000, 9)]; a.getSize = () => 5000; }); nega(C.post(foto(F1, b)), OUTRO, 'trocada por outro conteúdo'); assert.deepEqual(nomes(C), [F2, F1]);
  const F = abre(); corta(F, 100); espia(F, () => assert.equal(F.post(proposta(texto([[F2, 64]]))).ok, true)); nega(F.post(foto(F1, b)), OUTRO, 'a pasta fechou'); assert.deepEqual(nomes(F), [F2, F1, PROP]);
  const M = abre(); corta(M, 100); let v = 0; const a = M.arquivo(DIR + '/' + F1); a.getLastUpdated = () => new Date(T0 + ++v); const r = M.post(foto(F1, b)); assert.equal(r.ok, false); assert.match(r.erro, /mudou/); assert.deepEqual(nomes(M), [F2, F1], 'não fica em laço');
});

// duas pastas de mesmo nome, como as deixaria uma mão humana ou um atraso do Drive; [antiga, nova]
const dupla = (R, onde, n) => { const p = R.pasta(onde) || R.raiz, a = p.createFolder(n), b = p.createFolder(n); return [a, b]; };
const vale = (R, p) => { const r = R.post(p); assert.equal(r.ok, true, JSON.stringify(r)); return r; }, daPasta = p => p.arquivos.map(a => a.nome);

test('duas pastas com o mesmo id: usa sempre a mais antiga, em qualquer ordem da busca, e fechada em uma vale para todas', () => {
  for (const inverte of [false, true]) {
    const R = novo(); R.raiz.createFolder('Cadastro'); const [a, b] = dupla(R, 'Cadastro', ID), vira = () => { if (inverte) R.pasta('Cadastro').pastas.reverse(); };
    vira(); vale(R, foto(F1)); vira(); vale(R, foto(F2)); assert.deepEqual([daPasta(a), daPasta(b)], [[F1, F2], []]); b.createFile('EQ01_Tampadora_20261224_09.jpg', 'x');
    nega(R.post(proposta(texto([['EQ01_Tampadora_20261224_09.jpg', 1]]))), 'cadastro: faltam fotos', 'foto só na mais nova não conta'); vira(); const p = proposta(texto([[F1, 64], [F2, 64]])); vale(R, p); assert.equal(vale(R, p).ja, true); assert.deepEqual([daPasta(a).length, daPasta(b).length], [3, 1]);
  }
  const F = novo(); F.raiz.createFolder('Cadastro'); const [a, b] = dupla(F, 'Cadastro', ID), t = texto([[F1, 64]]); b.createFile({ nome: F1, bytes: [...jpg()] }); b.createFile(PROP, t);
  nega(F.post(foto(F2)), 'cadastro: pasta fechada'); assert.equal(vale(F, foto(F1)).ja, true, 'a foto que está na pasta fechada'); assert.equal(vale(F, proposta(t)).ja, true); nega(F.post(proposta(texto())), OUTRO); assert.deepEqual(daPasta(a), []);
  const E = novo(); E.raiz.createFolder('Cadastro'); const [e1, e2] = dupla(E, 'Cadastro', ID); e1.criada = e2.criada = 5; E.pasta('Cadastro').pastas.reverse(); vale(E, foto()); assert.deepEqual([daPasta(e1), daPasta(e2)], [[F1], []], 'no empate, o menor id');
});

test('duas pastas com o mesmo id: na aberta só a mais antiga conta; pasta trocada durante a conferência é erro, e o reenvio termina', () => {
  const abre = () => { const R = novo(); R.raiz.createFolder('Cadastro'); return [R, ...dupla(R, 'Cadastro', ID)]; }, [R, a, b] = abre();
  b.createFile({ nome: F1, bytes: [...jpg()] }); b.createFile(PROP, '{'); assert.equal('ja' in vale(R, foto(F1)), false, 'a foto da mais nova não conta como recebida'); a.createFile(PROP, '{'); vale(R, proposta(texto([[F1, 64]])));
  assert.deepEqual([daPasta(a), daPasta(b)], [[F1, 'proposta.cortado-20261224120000.json', PROP], [F1, PROP]], 'na outra pasta nada muda de nome');
  const [Q, c, d] = abre(); c.createFile({ nome: F1, bytes: [...jpg()] }); Q.sim.leitura = op => { if (op === 'getFiles') { Q.sim.leitura = null; Q.pasta('Cadastro').pastas.shift(); } };
  const r = Q.post(proposta(texto([[F1, 64]]))); assert.equal(r.ok, false); assert.match(r.erro, /mudou durante/); assert.deepEqual(daPasta(d), []); vale(Q, foto(F1)); vale(Q, proposta(texto([[F1, 64]])));
  const [T, e] = abre(); for (const n of [10, 20]) e.createFile({ nome: F1, bytes: [...jpg()].slice(0, n) }); const busca = e.getFilesByName; e.getFilesByName = function (n) { return n.includes('.cortada-') ? { hasNext: () => false } : busca.call(this, n); }; vale(T, foto(F1)); assert.equal(new Set(daPasta(e)).size, 3, 'busca atrasada do Drive não repete o nome');
});

test('duas pastas Cadastro: acha a do id em qualquer uma e cria só na mais antiga', () => {
  const R = novo(), [a, b] = dupla(R, '', 'Cadastro'); R.raiz.pastas.reverse(); vale(R, foto()); assert.deepEqual([a.pastas.length, b.pastas.length], [1, 0]);
  const B = novo(), [c, d] = dupla(B, '', 'Cadastro'); d.createFolder(ID); vale(B, foto()); assert.deepEqual([c.pastas.length, daPasta(d.pastas[0])], [0, [F1]], 'a única pasta do id está na Cadastro mais nova');
});

test('com a trava presa só procura e grava: montar o arquivo, listar a pasta e conferir tamanhos ficam fora', () => {
  const R = novo(), L = Array.from({ length: 60 }, (_, i) => 'EQ' + (100 + i) + '_Bomba_20261224_01.jpg'); for (const n of L) vale(R, foto(n)); const visto = []; R.sim.leitura = (op, nome) => { if (R.sim.presa()) visto.push(op + ' ' + nome); };
  vale(R, foto(F1)); assert.equal(visto.filter(v => v.startsWith('getFiles ')).length, 0); assert.ok(visto.length <= 8, visto.join()); visto.length = 0;
  vale(R, proposta(texto([...L, F1].slice(0, 60).map(n => [n, 64])))); assert.ok(visto.length <= 8, visto.join()); assert.ok(R.sim.blobs.length && R.sim.blobs.every(p => p === false), 'newBlob com a trava presa');
});

test('proposta com nome de foto em NFD é gravada em NFC, igual ao arquivo; o resto do texto não muda e o reenvio é "já recebido"', () => {
  const nfc = 'MÁQ-1_Calção_20261224_01.jpg', nfd = nfc.normalize('NFD'), R = novo(); assert.notEqual(nfc, nfd); assert.equal(vale(R, foto(nfd)).nome, nfc);
  const obs = 'observação'.normalize('NFD'), p = proposta(texto([[nfd, 64]], { obs })); vale(R, p); const g = JSON.parse(R.arquivo(DIR + '/' + PROP).c); assert.equal(g.mudancas.fotos[0].nome, nfc); assert.equal(g.obs, obs); assert.deepEqual(nomes(R), [nfc, PROP]);
  assert.equal(vale(R, p).ja, true); assert.equal(vale(R, proposta(texto([[nfc, 64]], { obs }))).ja, true); const Q = novo(), t = '{ ' + texto().slice(1); vale(Q, proposta(t)); assert.equal(Q.arquivo(DIR + '/' + PROP).c, t, 'sem nome a trocar, o texto fica como veio');
});

test('trava ocupada responde com a versão e não grava; a leitura do conteúdo repetido é fora da trava', () => {
  const R = novo(); R.sim.travaOcupada = true; const r = R.post(foto()); assert.match(r.erro, /Lock timeout/); assert.equal(r.v, 8); assert.equal(R.raiz.pastas.length, 0);
  R.sim.travaOcupada = false; R.post(foto()); const a = R.arquivo(DIR + '/' + F1), blob = a.getBlob; let presa = null; a.getBlob = () => { presa = R.sim.presa(); return blob(); };
  assert.equal(R.post(foto()).ja, true); assert.equal(presa, false);
});

test('rota comum: gravar e apagar em Cadastro são recusados em qualquer escrita do nome', () => {
  const R = novo(); R.post(foto()); const USE = 'cadastro: use cadEnviar';
  const subs = ['Cadastro', DIR, 'cadastro', 'CADASTRO/' + ID, ' Cadastro ', '/Cadastro', '//Cadastro//x', ['Cadastro'], ['', 'cadastro', ID], ['CaDaStRo ', 'a', 'b'], 'Cadastro\u0301', 'Cádastro', '\uff23\uff21\uff24astro', 'Cadaſtro', 'Cadastro.', 'Cadastro\u200b', 'Cadastro\u3164', 'Cadastro' + ' '.repeat(52) + 'x', 'Cadastro*', 'Cadastro\u0000'];
  for (const sub of subs) for (const x of [{ nome: 'a.json', conteudo: '{}' }, { nome: F1, conteudo: jpg().toString('base64'), b64: true, tipo: 'image/jpeg' }, { nome: F1, item: { k: 'mm', id: 'x', apagado: true } }, { nome: '', conteudo: '' }, { acao: 'gravar', nome: PROP, conteudo: '{}' }]) nega(R.post({ token: 'grava', sub, ...x }), USE, JSON.stringify([sub, x.nome]));
  assert.equal(R.post({ token: 'le', sub: 'Cadastro', nome: 'a.json', conteudo: '{}' }).erro, 'token');
  assert.deepEqual(R.raiz.pastas.map(p => p.nome), ['Cadastro']); assert.deepEqual(nomes(R), [F1]);
  for (const sub of ['Cadastros antigos', 'Gestao/Cadastro', 'Técnicos/Cadastro']) assert.equal(R.post({ token: 'grava', sub, nome: 'a.json', conteudo: '{}' }).ok, true, sub);
});

test('listar devolve bytes só para o token de gravação', () => {
  const R = novo(); R.post(foto()); R.post(proposta(texto([[F1, 64]], { obs: 'ação' }))); R.post({ token: 'grava', nome: 'i.json', sub: 'Gestao', conteudo: '{}' });
  const L = R.post({ token: 'grava', acao: 'listar', sub: DIR }); assert.equal(L.v, 8);
  assert.deepEqual(L.arquivos.map(a => [a.nome, a.bytes]), [[F1, 64], [PROP, Buffer.byteLength(texto([[F1, 64]], { obs: 'ação' }))]]);
  assert.deepEqual(Object.keys(R.post({ token: 'le', acao: 'listar', sub: 'Gestao' }).arquivos[0]), ['nome', 'em']);
});

test('ações da v7: mesma resposta e mesmo Drive; só muda v', () => {
  const regras = helpers.load().text('celular/turno-regras'), v7 = comRegras(readFileSync(new URL('../amostras/receptor-v7.gs', import.meta.url), 'utf8'), regras), iso = ms => new Date(ms).toISOString();
  const doc = { a: 'linha-checklist', v: 1, id: 'chk-1', nome: 'Metro do turno', dia: '2026-12-24', turno: '1', prazo: '2026-12-24T14:00:00-03:00', modo: 'livre', criadoPorId: 'L1', criadoEm: iso(T0), pessoas: ['P1'], cl: [], avulsas: [],
    lista: ['SEG-01', 'SEG-02', 'SEG-03', 'GMP-01', 'GMP-02', 'GMP-03', 'GMP-04', 'GMP-05', 'REG-01', 'MET-01'].map(id => ({ id, cat: id.slice(0, 3), o: 'Atividade', crit: 'Limpo', min: 5, nivel: 1, gmp: false, equip: 'METRO', pessoas: 1 })) };
  const ev = (id, x) => ({ id, em: iso(T0), seq: 1, ...x }), b64 = jpg().toString('base64'), pede = (acao, chk, porId = 'L1', x = {}) => ({ token: 'grava', acao, aparelho: 'ap-1', porId, enviadoEm: iso(T0), chk, ...x });
  const pedidos = [pede('chkCadastro', { cadastro: { rev: 1, geradoEm: iso(T0 - 1000), gente: [{ id: 'L1', t: '1', p: 'LID', enviar: true }, { id: 'P1', t: '1', p: 'OPER', enviar: false }] } }), pede('chkEnviar', { documento: doc }), pede('chkEnviar', { documento: doc }), pede('chkEnviar', { documento: { ...doc, id: 'chk-2' } }),
    pede('chkLista', { dias: 7 }), pede('chkLer', { id: 'chk-1' }), pede('chkLer', { id: 'chk-1', rev: 1 }), pede('chkResponder', { id: 'chk-1', eventos: [ev('ev-1', { item: 'MET-01', v: 'ok' }), ev('ev-2', { item: 'nada', v: 'ok' })] }, 'P1'), pede('chkGrupo', { id: 'chk-1', evento: ev('ev-3', { grupo: 'g1' }) }, 'P1'),
    pede('chkResolver', { id: 'chk-1', evento: ev('ev-4', {}) }), pede('chkConferir', { id: 'chk-1', evento: ev('ev-5', {}) }), pede('chkConcluir', { id: 'chk-1', evento: ev('ev-6', {}) }), pede('chkFoto', { id: 'chk-1', fotoId: 'f1', b64 }), pede('chkFoto', { id: 'chk-1', fotoId: 'f1', b64 }), pede('chkFoto', { id: 'chk-1', fotoId: 'f1', ler: true }),
    pede('chkModelos', { modelo: { id: 'mod-1', nome: 'Metro', modo: 'livre', celulas: [{ eq: 'METRO', nivel: 1 }], rev: 0 } }), pede('chkModelos', { ler: true }), pede('chkEditar', { id: 'chk-1', evento: ev('ev-7', { cancelar: true, motivo: 'teste' }) }), pede('chkNada', {}), pede('chkLista', null), pede('chkLista', {}, 'L1', { token: 'le' }), pede('chkLista', {}, 'L1', { token: 'x' }),
    { token: 'grava', nome: 'a.json', conteudo: '{}', sub: 'Checklist/turno' }, { token: 'grava', nome: 'Cadastro.json', conteudo: '{}', sub: 'checklist' }, { token: 'grava', nome: 'modelos-turno.json', sub: 'Checklist', item: { k: 'mm', id: 'x', apagado: true } }];
  const arvore = p => ({ arquivos: p.arquivos.map(a => [a.nome, a.bytes ? Buffer.from(a.bytes).toString('base64') : a.c, a.lixo]), pastas: p.pastas.map(x => [x.nome, arvore(x)]) });
  const roda = fonte => { const R = novo(P, { fonte }); return { r: pedidos.map(p => R.post(p)), drive: arvore(R.raiz) }; }, A = roda(v7), B = roda();
  assert.ok(A.r.filter(r => r.ok).length >= 10); A.r.forEach((r, i) => { assert.equal(r.v, 7); assert.equal(B.r[i].v, 8); assert.deepEqual({ ...B.r[i], v: 7 }, r, 'pedido ' + i + ' ' + pedidos[i].acao); }); assert.deepEqual(B.drive, A.drive);
});
