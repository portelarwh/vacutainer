// ES256 do Web Push em JavaScript puro (scripts/receptor-es256.js), conferido pelo crypto do Node. Chaves geradas na hora; nenhuma é gravada.
// A única chave fixa é a do exemplo público da RFC 6979 (A.2.5).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';

const fonte = fs.readFileSync(new URL('../../scripts/receptor-es256.js', import.meta.url), 'utf8');
// contexto só com a linguagem: sem crypto, Buffer, atob, TextEncoder nem require, como no Apps Script
const ctx = vm.createContext({});
assert.equal(vm.runInContext('[typeof crypto, typeof Buffer, typeof atob, typeof TextEncoder, typeof require].join()', ctx), Array(5).fill('undefined').join());
const E = vm.runInContext(fonte + ';contratoES256()', ctx);
const hex = b => Buffer.from(b).toString('hex'), b64 = h => Buffer.from(h, 'hex').toString('base64url');
const semente = () => vm.runInContext('(' + JSON.stringify([...crypto.randomBytes(48)]) + ')', ctx);
const doNode = publica => { const b = Buffer.from(publica, 'base64url'); assert.equal(b.length, 65); assert.equal(b[0], 4); return crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b.subarray(1, 33).toString('base64url'), y: b.subarray(33).toString('base64url') } }); };
const confere = (msg, sig, chave) => crypto.verify('sha256', Buffer.from(msg), { key: chave, dsaEncoding: 'ieee-p1363' }, Buffer.from(sig));

test('SHA-256, HMAC e base64url iguais aos do Node, em todos os tamanhos até 200 bytes', () => {
  for (let n = 0; n <= 200; n++) {
    const m = crypto.randomBytes(n), k = crypto.randomBytes(n);
    assert.equal(hex(E.sha256([...m])), crypto.createHash('sha256').update(m).digest('hex'), 'sha ' + n);
    assert.equal(hex(E.hmac([...k], [...m])), crypto.createHmac('sha256', k).update(m).digest('hex'), 'hmac ' + n);
    assert.equal(E.b64u([...m]), m.toString('base64url'));
    assert.equal(hex(E.deB64u(m.toString('base64url'))), m.toString('hex'));
  }
  for (const s of ['', 'Conclusão às 14h30', '€ 😀', '\ud800x']) assert.equal(hex(E.utf8(s)), Buffer.from(s).toString('hex'));
});

test('vetores públicos da RFC 6979, A.2.5 (P-256 com SHA-256): chave pública, r e s', () => {
  const d = b64('C9AFA9D845BA75166B5C215767B1D6934E50C3DB36E89B127B8A622B120F6721');
  assert.equal(E.publica(d), b64('0460FED4BA255A9D31C961EB74C6356D68C049B8923B61FA6CE669622E60F29FB67903FE1008B8BC99A41AE9E95628BC64F2F1B20C2D7E9F5177A3C294D4462299'));
  // r só depende de k: r igual ao da RFC prova o k determinístico
  assert.equal(hex(E.assina(E.utf8('sample'), d)).toUpperCase(), 'EFD48B2AACB6A8FD1140DD9CD45E81D69D2C877B56AAF991C34D0EA84EAF3716' + 'F7CB1C942D657C41D436C7A1B6E29F65F3E900DBB9AFF4064DC4AB2F843ACDA8');
  assert.equal(hex(E.assina(E.utf8('test'), d)).toUpperCase(), 'F1ABB023518351CD71D881567B1EA663ED3EFCF6C5132B354F28D3B0B7D38367' + '019F4113742A2B14BD25926B49C649155F267E60D3814B4C0CC84250E46F0083');
});

test('200 pares gerados na hora, 1.000 mensagens: o Node aceita todas e recusa mensagem trocada', t => {
  let ms = 0, n = 0;
  for (let i = 0; i < 200; i++) {
    const par = E.chaves(semente()), chave = doNode(par.publica), ecdh = crypto.createECDH('prime256v1');
    ecdh.setPrivateKey(Buffer.from(par.privada, 'base64url'));
    assert.equal(ecdh.getPublicKey('base64url'), par.publica, 'pública igual à do Node');
    for (let j = 0; j < 5; j++) {
      const m = crypto.randomBytes(1 + (i * 5 + j) % 300), t0 = performance.now(), sig = E.assina([...m], par.privada);
      ms += performance.now() - t0; n++;
      assert.equal(sig.length, 64); assert.ok(confere(m, sig, chave), 'assinatura ' + n);
      if (!j) { assert.deepEqual([...E.assina([...m], par.privada)], [...sig], 'determinística'); m[0] ^= 1; assert.ok(!confere(m, sig, chave), 'mensagem trocada'); }
    }
  }
  t.diagnostic((ms / n).toFixed(1) + ' ms por assinatura (Node ' + process.version + ', ' + n + ' assinaturas)');
});

test('chaves nos extremos do intervalo e entradas recusadas', () => {
  const N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n, chave = n => b64(n.toString(16).padStart(64, '0'));
  for (const d of [1n, 2n, 3n, N - 2n, N - 1n]) assert.ok(confere('x', E.assina(E.utf8('x'), chave(d)), doNode(E.publica(chave(d)))), 'd = ' + d);
  for (const d of [0n, N, N + 1n]) assert.throws(() => E.publica(chave(d)), /privada inválida/);
  assert.throws(() => E.publica('AQ'), /privada inválida/);
  assert.throws(() => E.publica('a+b/'), /base64url/);
  assert.throws(() => E.chaves(vm.runInContext('new Array(32).fill(7)', ctx)), /semente/);
});

test('JWT VAPID completo: cabeçalho, dados, assinatura e limites', () => {
  const par = E.chaves(semente()), agora = 1798012800, dados = { aud: 'https://fcm.googleapis.com', sub: 'https://exemplo.invalid/linha/', agora, exp: agora + 12 * 3600 };
  const m = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(E.vapid(dados, par));
  assert.ok(m);
  assert.deepEqual(JSON.parse(Buffer.from(m[1], 'base64url')), { typ: 'JWT', alg: 'ES256' });
  assert.deepEqual(JSON.parse(Buffer.from(m[2], 'base64url')), { aud: dados.aud, exp: dados.exp, sub: dados.sub });
  assert.equal(m[4], par.publica);
  assert.ok(confere(m[1] + '.' + m[2], Buffer.from(m[3], 'base64url'), doNode(m[4])));
  for (const ruim of [{ exp: agora + 86401 }, { exp: agora }, { aud: 'https://fcm.googleapis.com/fcm/send/x' }, { aud: 'http://a.b' }, { sub: 'linha' }]) assert.throws(() => E.vapid({ ...dados, ...ruim }, par));
});
