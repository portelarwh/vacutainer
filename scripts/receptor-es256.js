/* Assinatura ES256 (P-256 com SHA-256) para o Web Push do receptor do Drive.
   Só JavaScript com BigInt: o Apps Script não tem crypto.subtle nem Buffer. Sem tela, rede, relógio ou sorteio: tudo entra por parâmetro.
   k determinístico (RFC 6979): o mesmo texto e a mesma chave dão sempre a mesma assinatura.
   O tempo de cálculo varia com a chave. Serve ao receptor, que assina poucas vezes por dia; não usar onde alguém possa medir o tempo.
   Prova: testes/plataforma/es256.test.mjs. Copiado para CELULAR/receptor-drive.gs por node scripts/receptor-regras.mjs. */
// eslint-disable-next-line no-unused-vars
function contratoES256() {
  const P = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn;
  const N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
  const G = [0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n, 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n];
  const mod = (a, m) => { const r = a % m; return r < 0n ? r + m : r; };
  const inverso = (a, m) => { let x = mod(a, m), y = m, u = 1n, v = 0n; while (x > 1n) { const q = y / x; [x, y] = [y - q * x, x]; [u, v] = [v - q * u, u]; } return mod(u, m); };

  // ---- textos e bytes (0 a 255) ----
  const utf8 = s => { const o = []; for (const c of String(s)) { let n = c.codePointAt(0); if (n >= 0xd800 && n <= 0xdfff) n = 0xfffd; if (n < 128) o.push(n); else if (n < 2048) o.push(192 | n >> 6, 128 | n & 63); else if (n < 65536) o.push(224 | n >> 12, 128 | n >> 6 & 63, 128 | n & 63); else o.push(240 | n >> 18, 128 | n >> 12 & 63, 128 | n >> 6 & 63, 128 | n & 63); } return o; };
  const numero = b => b.reduce((n, x) => n << 8n | BigInt(x), 0n);
  const bytes32 = n => { const o = new Array(32); for (let i = 31; i >= 0; i--) { o[i] = Number(n & 255n); n >>= 8n; } return o; };
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const b64u = b => { let s = ''; for (let i = 0; i < b.length; i += 3) { const n = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0), q = Math.min(4, b.length - i + 1); for (let j = 0; j < q; j++) s += ABC[n >> 18 - 6 * j & 63]; } return s; };
  const deB64u = s => { const o = []; let n = 0, k = 0; for (const c of String(s)) { const v = ABC.indexOf(c); if (v < 0) throw new Error('base64url inválido'); n = (n << 6 | v) & 0xffff; k += 6; if (k >= 8) { k -= 8; o.push(n >> k & 255); } } return o; };

  // ---- SHA-256 e HMAC ----
  const primos = []; for (let i = 2; primos.length < 64; i++) if (primos.every(p => i % p)) primos.push(i);
  const raiz = (n, e) => { let a = 0n, b = 1n << 40n; while (b - a > 1n) { const m = (a + b) / 2n; if (m ** e <= n) a = m; else b = m; } return Number(a & 0xffffffffn) | 0; };
  const K = primos.map(p => raiz(BigInt(p) << 96n, 3n)), H0 = primos.slice(0, 8).map(p => raiz(BigInt(p) << 64n, 2n));
  function sha256(msg) {
    const m = msg.slice(), bits = msg.length * 8, H = H0.slice(), w = new Array(64), g = (x, n) => x >>> n | x << 32 - n;
    m.push(128); while (m.length % 64 !== 56) m.push(0);
    for (let i = 7; i >= 0; i--) m.push(Math.floor(bits / 2 ** (8 * i)) % 256);
    for (let p = 0; p < m.length; p += 64) {
      for (let i = 0; i < 64; i++) {
        if (i < 16) w[i] = m[p + 4 * i] << 24 | m[p + 4 * i + 1] << 16 | m[p + 4 * i + 2] << 8 | m[p + 4 * i + 3];
        else { const x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + (g(x, 7) ^ g(x, 18) ^ x >>> 3) + w[i - 7] + (g(y, 17) ^ g(y, 19) ^ y >>> 10) | 0; }
      }
      let [a, b, c, d, e, f, q, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = h + (g(e, 6) ^ g(e, 11) ^ g(e, 25)) + (e & f ^ ~e & q) + K[i] + w[i] | 0, t2 = (g(a, 2) ^ g(a, 13) ^ g(a, 22)) + (a & b ^ a & c ^ b & c) | 0;
        h = q; q = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
      }
      [a, b, c, d, e, f, q, h].forEach((x, i) => { H[i] = H[i] + x | 0; });
    }
    return H.flatMap(x => [x >>> 24, x >>> 16 & 255, x >>> 8 & 255, x & 255]);
  }
  function hmac(chave, msg) {
    const k = (chave.length > 64 ? sha256(chave) : chave).slice(); while (k.length < 64) k.push(0);
    return sha256(k.map(x => x ^ 92).concat(sha256(k.map(x => x ^ 54).concat(msg))));
  }

  // ---- curva, em coordenadas jacobianas [X, Y, Z]; Z = 0 é o ponto no infinito ----
  function dobra([x, y, z]) {
    if (!z || !y) return [1n, 1n, 0n];
    const zz = z * z % P, yy = y * y % P, s = 4n * x * yy % P, m = 3n * (x - zz) * (x + zz) % P, a = mod(m * m - 2n * s, P);
    return [a, mod(m * (s - a) - 8n * yy * yy, P), 2n * y * z % P];
  }
  function soma(p, q) {
    if (!p[2]) return q; if (!q[2]) return p;
    const z1 = p[2] * p[2] % P, z2 = q[2] * q[2] % P, u1 = p[0] * z2 % P, s1 = p[1] * z2 * q[2] % P, h = mod(q[0] * z1 - u1, P), r = mod(q[1] * z1 * p[2] - s1, P);
    if (!h) return r ? [1n, 1n, 0n] : dobra(p);
    const hh = h * h % P, hhh = h * hh % P, v = u1 * hh % P, x = mod(r * r - hhh - 2n * v, P);
    return [x, mod(r * (v - x) - s1 * hhh, P), h * p[2] * q[2] % P];
  }
  function vezes(k, ponto) {
    let r = [1n, 1n, 0n], q = [ponto[0], ponto[1], 1n];
    for (; k; k >>= 1n) { if (k & 1n) r = soma(r, q); q = dobra(q); }
    const i = inverso(r[2], P), ii = i * i % P;
    return [r[0] * ii % P, r[1] * ii * i % P];
  }

  // ---- chaves: privada = 32 bytes, pública = 0x04 + X + Y, as duas em base64url (formato do Web Push) ----
  function escalar(privada) {
    const b = deB64u(privada), d = numero(b);
    if (b.length !== 32 || d < 1n || d >= N) throw new Error('chave privada inválida');
    return d;
  }
  const publica = privada => { const [x, y] = vezes(escalar(privada), G); return b64u([4].concat(bytes32(x), bytes32(y))); };
  // semente = 48 bytes ou mais de sorteio forte; os 16 a mais tiram o desvio do resto da divisão (FIPS 186-4, B.4.1)
  function chaves(semente) {
    if (!Array.isArray(semente) || semente.length < 48 || semente.some(x => !Number.isInteger(x) || x < 0 || x > 255)) throw new Error('semente curta ou inválida');
    const privada = b64u(bytes32(numero(semente) % (N - 1n) + 1n));
    return { privada, publica: publica(privada) };
  }

  // k da RFC 6979, seção 3.2; chama usa(k) até dar certo
  function comK(d, h, usa) {
    const x = bytes32(d), z = bytes32(mod(numero(h), N));
    let V = new Array(32).fill(1), C = new Array(32).fill(0);
    for (const s of [0, 1]) { C = hmac(C, V.concat(s, x, z)); V = hmac(C, V); }
    for (;;) {
      V = hmac(C, V);
      const k = numero(V), r = k >= 1n && k < N ? usa(k) : null;
      if (r) return r;
      C = hmac(C, V.concat(0)); V = hmac(C, V);
    }
  }
  // 64 bytes: r e s, como o JWT pede (sem DER)
  function assina(msg, privada) {
    const d = escalar(privada), h = sha256(msg), z = numero(h);
    return comK(d, h, k => { const r = mod(vezes(k, G)[0], N), s = r ? inverso(k, N) * (z + r * d) % N : 0n; return s ? bytes32(r).concat(bytes32(s)) : null; });
  }
  // valor do cabeçalho Authorization (RFC 8292). exp em segundos, no máximo 24 h à frente de agora; sub = https: ou mailto:
  function vapid({ aud, sub, agora, exp }, par) {
    if (!/^https:\/\/[^/?#\s]+$/.test(aud)) throw new Error('aud deve ser a origem do serviço de aviso');
    if (!/^(https:\/\/|mailto:)\S+$/.test(sub)) throw new Error('sub deve ser https: ou mailto:');
    if (!Number.isInteger(agora) || !Number.isInteger(exp) || exp <= agora || exp - agora > 86400) throw new Error('exp fora de 24 h');
    const parte = o => b64u(utf8(JSON.stringify(o))), t = parte({ typ: 'JWT', alg: 'ES256' }) + '.' + parte({ aud, exp, sub });
    return 'vapid t=' + t + '.' + b64u(assina(utf8(t), par.privada)) + ', k=' + par.publica;
  }
  return { VERSAO: 1, utf8, b64u, deB64u, sha256, hmac, chaves, publica, assina, vapid };
}
