// Receptor do Drive (CELULAR/receptor-drive.gs) rodando em Node: Drive, propriedades, trava e saída do Apps Script simulados em memória.
// Usado pelos testes de unidade do receptor e pelos testes de navegador do Linha (ctx.route → post/get). Dados fictícios.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const fonte = fs.readFileSync(path.join(__dirname, '..', 'CELULAR', 'receptor-drive.gs'), 'utf8');

function drive() {
  let t = Date.parse('2026-12-14T10:00:00Z');
  const pasta = nome => ({ nome, pastas: [], arquivos: [],
    getFoldersByName(n) { const L = this.pastas.filter(p => p.nome === n); return { hasNext: () => L.length > 0, next: () => L.shift() }; },
    createFolder(n) { const p = pasta(n); this.pastas.push(p); return p; },
    getFilesByName(n) { const L = this.arquivos.filter(a => a.nome === n && !a.lixo); return { hasNext: () => L.length > 0, next: () => L.shift() }; },
    getFiles() { const L = this.arquivos.filter(a => !a.lixo); return { hasNext: () => L.length > 0, next: () => L.shift() }; },
    createFile(n, c) { if (n && typeof n === 'object') { const a = arquivo(n.nome, ''); a.bytes = n.bytes; a.getSize = () => n.bytes.length; this.arquivos.push(a); return a; } const a = arquivo(n, typeof c === 'string' ? c : ''); this.arquivos.push(a); return a; } });
  const arquivo = (nome, c) => { const a = { nome, c, em: new Date(t += 60000), lixo: false,
    getName: () => a.nome, setContent(x) { a.c = x; a.em = new Date(t += 60000); }, getLastUpdated: () => a.em,
    getBlob: () => ({ getDataAsString: () => a.c, getBytes: () => a.bytes || [...Buffer.from(a.c)] }), setTrashed(v) { a.lixo = v; }, getSize: () => a.c.length }; return a; };
  return pasta('raiz');
}

// pasta pelo caminho "A/B" (ou null); arquivo vivo pelo caminho "A/B/nome.json" (ou null)
function pastaEm(raiz, caminho) { let p = raiz; for (const n of String(caminho || '').split('/').filter(Boolean)) { p = p.pastas.find(x => x.nome === n); if (!p) return null; } return p; }
function arquivoEm(raiz, caminho) { const i = caminho.lastIndexOf('/'), p = pastaEm(raiz, i < 0 ? '' : caminho.slice(0, i)); return p && p.arquivos.find(a => a.nome === caminho.slice(i + 1) && !a.lixo) || null; }

function receptor(props) {
  const raiz = drive();
  const ctx = {
    DriveApp: { getFolderById: () => raiz },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ setMimeType: () => JSON.parse(s) }) },
    Utilities: { newBlob: (bytes, tipo, nome) => ({ bytes, tipo, nome, getBytes: () => bytes }), base64Decode: b => [...Buffer.from(String(b), 'base64')], base64Encode: bytes => Buffer.from(bytes).toString('base64'),
      // v6 · como no Apps Script: bytes com sinal (-128..127); o texto e a chave em UTF-8
      Charset: { UTF_8: 'UTF-8' }, computeHmacSha256Signature: (texto, chave) => [...crypto.createHmac('sha256', Buffer.from(String(chave), 'utf8')).update(Buffer.from(String(texto), 'utf8')).digest()].map(b => (b > 127 ? b - 256 : b)) },
  };
  vm.createContext(ctx); vm.runInContext(fonte, ctx);
  const post = o => JSON.parse(JSON.stringify(ctx.doPost({ postData: { contents: JSON.stringify(o) } })));
  const json = caminho => { const a = arquivoEm(raiz, caminho); return a ? JSON.parse(a.c) : null; };
  return { raiz, post, get: () => JSON.parse(JSON.stringify(ctx.doGet())), json, pasta: c => pastaEm(raiz, c), arquivo: c => arquivoEm(raiz, c) };
}

// assina como a plataforma (HMAC-SHA256 hex sobre o JSON canônico sem o campo assinatura); só para os testes
function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(x => (x === undefined ? 'null' : canon(x))).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
function assinar(pac, chave) { const { assinatura: _a, ...corpo } = pac; return { ...pac, assinatura: crypto.createHmac('sha256', chave).update(canon(JSON.parse(JSON.stringify(corpo)))).digest('hex') }; }

module.exports = { receptor, assinar, canon };
