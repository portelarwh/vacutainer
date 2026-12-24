// Receptor do Drive (CELULAR/receptor-drive.gs) rodando em Node: Drive, propriedades, trava e saída do Apps Script simulados em memória.
// Usado pelos testes de unidade do receptor e pelos testes de navegador do Linha (ctx.route → post/get). Dados fictícios.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const fonte = fs.readFileSync(path.join(__dirname, '..', 'CELULAR', 'receptor-drive.gs'), 'utf8');

/* Pior caso da lixeira: o Google não garante que as buscas pulem o que foi apagado. Aqui elas devolvem também a lixeira, e ela vem primeiro (ctl.vivoAntes() = true inverte).
   Pasta dentro de pasta apagada não fica marcada. ctl.lixeira(nome) roda antes de isTrashed e pode lançar; ctl.conta(op) recebe cada chamada ao Drive. */
// ctl (opcional): { hora() → ms, antes(op, nome) } — hora do arquivo e gancho antes de cada gravação (pode lançar para simular falha do Drive)
function drive(ctl = {}) {
  let t = Date.parse('2026-12-14T10:00:00Z');
  const hora = () => new Date(ctl.hora ? ctl.hora() : (t += 60000)), antes = (op, nome) => { if (ctl.antes) ctl.antes(op, nome); }, conta = op => { if (ctl.conta) ctl.conta(op); };
  const busca = (op, L) => { conta(op); const ordem = [...L.filter(x => x.lixo), ...L.filter(x => !x.lixo)]; if (ctl.vivoAntes && ctl.vivoAntes()) ordem.reverse(); return { hasNext: () => { conta('hasNext'); return ordem.length > 0; }, next: () => { conta('next'); return ordem.shift(); } }; };
  const naLixeira = x => ({ lixo: false, setTrashed(v) { conta('setTrashed'); this.lixo = v; }, isTrashed() { conta('isTrashed'); if (ctl.lixeira) ctl.lixeira(x); return this.lixo; } });
  const pasta = nome => ({ nome, ...naLixeira(nome), pastas: [], arquivos: [],
    getFoldersByName(n) { return busca('getFoldersByName', this.pastas.filter(p => p.nome === n)); }, getFolders() { return busca('getFolders', this.pastas); },
    createFolder(n) { const p = pasta(n); this.pastas.push(p); return p; },
    getFilesByName(n) { return busca('getFilesByName', this.arquivos.filter(a => a.nome === n)); },
    getFiles() { return busca('getFiles', this.arquivos); },
    createFile(n, c) { antes('createFile', n && typeof n === 'object' ? n.nome : n); if (n && typeof n === 'object') { const a = arquivo(n.nome, ''); a.bytes = n.bytes; a.getSize = () => n.bytes.length; this.arquivos.push(a); return a; } const a = arquivo(n, typeof c === 'string' ? c : ''); this.arquivos.push(a); return a; } });
  const arquivo = (nome, c) => { const a = { nome, c, em: hora(), ...naLixeira(nome),
    getName: () => a.nome, setContent(x) { antes('setContent', nome); a.c = x; a.em = hora(); }, getLastUpdated: () => a.em,
    getBlob: () => ({ getDataAsString: () => a.c, getBytes: () => a.bytes || [...Buffer.from(a.c)] }), getSize: () => a.c.length }; return a; };
  return pasta('raiz');
}

// pasta pelo caminho "A/B" (ou null); arquivo vivo pelo caminho "A/B/nome.json" (ou null)
function pastaEm(raiz, caminho) { let p = raiz; for (const n of String(caminho || '').split('/').filter(Boolean)) { p = p.pastas.find(x => x.nome === n && !x.lixo); if (!p) return null; } return p; }
function arquivoEm(raiz, caminho) { const i = caminho.lastIndexOf('/'), p = pastaEm(raiz, i < 0 ? '' : caminho.slice(0, i)); return p && p.arquivos.find(a => a.nome === caminho.slice(i + 1) && !a.lixo) || null; }

/* op (tudo opcional): agora = ms do relógio do Apps Script (muda por R.sim.agora; sem ele vale o relógio real); fonte = outro código .gs.
   R.sim: uso = contagem de trava e propriedades; cache = CacheService; falha(op, nome), falhaLixeira(nome) e falhaCache(op, chave) lançam para simular gravação, isTrashed ou cache fora; travaOcupada = waitLock estoura;
   gravacoes = [{ op, nome, comTrava }]; vivoAntes = a busca devolve o vivo antes do apagado; drive = chamadas ao Drive por método */
function receptor(props, op = {}) {
  const sim = { agora: op.agora == null ? null : +op.agora, uso: { trava: 0, propriedade: 0, propriedades: 0 }, cache: new Map(), falha: null, falhaLixeira: null, falhaCache: null, travaOcupada: false, vivoAntes: false, drive: {}, gravacoes: [] };
  let presa = false;
  const cacheAntes = (o, k) => { if (sim.falhaCache) sim.falhaCache(o, k); };
  const raiz = drive({ hora: sim.agora == null ? null : () => sim.agora, vivoAntes: () => sim.vivoAntes, lixeira: nome => { if (sim.falhaLixeira) sim.falhaLixeira(nome); }, conta: o => { sim.drive[o] = (sim.drive[o] || 0) + 1; }, antes: (o, nome) => { if (sim.falha) sim.falha(o, nome); sim.gravacoes.push({ op: o, nome, comTrava: presa }); } });
  const ctx = {
    DriveApp: { getFolderById: () => { sim.drive.getFolderById = (sim.drive.getFolderById || 0) + 1; return raiz; } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => { sim.uso.propriedade++; return props[k] ?? null; }, getProperties: () => { sim.uso.propriedades++; return { ...props }; } }) },
    LockService: { getScriptLock: () => ({ waitLock() { sim.uso.trava++; if (sim.travaOcupada) throw new Error('Lock timeout: another process was holding the lock for too long.'); presa = true; }, releaseLock() { presa = false; } }) },
    CacheService: { getScriptCache: () => ({ get: k => { cacheAntes('get', k); return sim.cache.get(k) ?? null; }, put: (k, v) => { cacheAntes('put', k); sim.cache.set(k, String(v)); }, remove: k => { cacheAntes('remove', k); sim.cache.delete(k); } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ setMimeType: () => JSON.parse(s) }) },
    Utilities: { newBlob: (bytes, tipo, nome) => ({ bytes, tipo, nome, getBytes: () => bytes }), base64Decode: b => [...Buffer.from(String(b), 'base64')], base64Encode: bytes => Buffer.from(bytes).toString('base64'),
      // v6 · como no Apps Script: bytes com sinal (-128..127); o texto e a chave em UTF-8
      DigestAlgorithm: { SHA_256: 'SHA_256' }, computeDigest: (_alg, texto) => [...crypto.createHash('sha256').update(Buffer.from(String(texto), 'utf8')).digest()].map(b => (b > 127 ? b - 256 : b)),
      Charset: { UTF_8: 'UTF-8' }, computeHmacSha256Signature: (texto, chave) => [...crypto.createHmac('sha256', Buffer.from(String(chave), 'utf8')).update(Buffer.from(String(texto), 'utf8')).digest()].map(b => (b > 127 ? b - 256 : b)) },
  };
  vm.createContext(ctx);
  // o contexto tem Date próprio: o relógio injetado vale para new Date() e Date.now() do .gs
  if (sim.agora != null) { ctx.horaDoTeste = () => sim.agora; vm.runInContext('(() => { const D = Date; globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(horaDoTeste()); } static now() { return horaDoTeste(); } }; })()', ctx); }
  vm.runInContext(op.fonte || fonte, ctx);
  const post = o => JSON.parse(JSON.stringify(ctx.doPost({ postData: { contents: JSON.stringify(o) } })));
  const json = caminho => { const a = arquivoEm(raiz, caminho); return a ? JSON.parse(a.c) : null; };
  return { raiz, sim, post, get: () => JSON.parse(JSON.stringify(ctx.doGet())), json, pasta: c => pastaEm(raiz, c), arquivo: c => arquivoEm(raiz, c) };
}

// assina como a plataforma (HMAC-SHA256 hex sobre o JSON canônico sem o campo assinatura); só para os testes
function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(x => (x === undefined ? 'null' : canon(x))).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
function assinar(pac, chave) { const { assinatura: _a, ...corpo } = pac; return { ...pac, assinatura: crypto.createHmac('sha256', chave).update(canon(JSON.parse(JSON.stringify(corpo)))).digest('hex') }; }

module.exports = { receptor, assinar, canon };
