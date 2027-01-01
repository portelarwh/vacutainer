// Receptor do Drive (CELULAR/receptor-drive.gs) rodando em Node: Drive, propriedades, trava e saída do Apps Script simulados em memória.
// Usado pelos testes de unidade do receptor e pelos testes de navegador do Linha (ctx.route → post/get). Dados fictícios.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
/* o .gs real de cada versão: 'v6', 'v7' e 'v8' são os guardados em amostras (a v7 com as regras do turno de agora, como o build faz; a v8 inteira, como foi publicada); sem nome, o deste repositório.
   RECEPTOR=v7 no ambiente roda qualquer teste que use esta base contra a versão anterior (o app novo com o receptor que ainda não foi atualizado) */
function codigo(v) { if (!v) return fs.readFileSync(path.join(__dirname, '..', 'CELULAR', 'receptor-drive.gs'), 'utf8'); if (!/^v[678]$/.test(v)) throw new Error('receptor desconhecido: ' + v); return fs.readFileSync(path.join(__dirname, 'amostras', `receptor-${v}.gs`), 'utf8').replace(/(\/\* TURNO_REGRAS \*\/\n)(?=\/\* \/TURNO_REGRAS \*\/)/, (m, ini) => ini + require('../scripts/html.cjs').load().text('celular/turno-regras').trim() + '\n'); }
const fonte = codigo(process.env.RECEPTOR);

/* Pior caso da lixeira: o Google não garante que as buscas pulem o que foi apagado. Aqui elas devolvem também a lixeira, e ela vem primeiro (ctl.vivoAntes() = true inverte).
   Pasta dentro de pasta apagada não fica marcada. ctl.lixeira(nome) roda antes de isTrashed e pode lançar; ctl.conta(op) recebe cada chamada ao Drive. */
// ctl (opcional): { hora() → ms, antes(op, nome) } — hora do arquivo e gancho antes de cada gravação (pode lançar para simular falha do Drive)
// limites do Drive pelo Apps Script: setContent e createFile(nome, texto, tipo) aceitam 10 MB; createFile(blob), 50 MB
const cabe = (s, mb = 10) => { if (typeof s === 'string' && s.length * 3 > mb * 1048576 && Buffer.byteLength(s) > mb * 1048576) throw new Error('Exception: File exceeds the maximum file size of ' + mb + 'MB.'); };
function drive(ctl = {}) {
  let t = Date.parse('2026-12-14T10:00:00Z'), ids = 0;
  const hora = () => new Date(ctl.hora ? ctl.hora() : (t += 60000)), antes = (op, nome) => { if (ctl.antes) ctl.antes(op, nome); }, conta = op => { if (ctl.conta) ctl.conta(op); }, le = (op, nome) => { if (ctl.le) ctl.le(op, nome); };
  const busca = (op, onde, L) => { conta(op); le(op, onde); const ordem = [...L.filter(x => x.lixo), ...L.filter(x => !x.lixo)]; if (ctl.vivoAntes && ctl.vivoAntes()) ordem.reverse(); return { hasNext: () => { conta('hasNext'); return ordem.length > 0; }, next: () => { conta('next'); return ordem.shift(); } }; };
  const naLixeira = x => ({ lixo: false, setTrashed(v) { antes('setTrashed', this.nome); conta('setTrashed'); this.lixo = v; }, isTrashed() { conta('isTrashed'); le('isTrashed', x); if (ctl.lixeira) ctl.lixeira(x); return this.lixo; } });
  const pasta = nome => ({ nome, ...naLixeira(nome), pastas: [], arquivos: [], id: 'pasta-' + String(++ids).padStart(4, '0'), criada: ids, getId() { return this.id; }, getName() { return this.nome; }, getDateCreated() { return new Date(this.criada); },
    getFoldersByName(n) { return busca('getFoldersByName', n, this.pastas.filter(p => p.nome === n)); }, getFolders() { return busca('getFolders', this.nome, this.pastas); },
    createFolder(n) { const p = pasta(n); this.pastas.push(p); return p; },
    getFilesByName(n) { return busca('getFilesByName', n, this.arquivos.filter(a => a.nome === n)); },
    getFiles() { return busca('getFiles', this.nome, this.arquivos); },
    createFile(n, c) { antes('createFile', n && typeof n === 'object' ? n.nome : n); if (n && typeof n === 'object' && typeof n.texto === 'string' && n.tipo === 'application/json') { cabe(n.texto, 50); const a = arquivo(n.nome, n.texto); this.arquivos.push(a); return a; } if (n && typeof n === 'object') { const a = arquivo(n.nome, ''); a.bytes = n.bytes; a.getSize = () => { le('getSize', a.nome); return a.bytes.length; }; this.arquivos.push(a); return a; } cabe(c); const a = arquivo(n, typeof c === 'string' ? c : ''); this.arquivos.push(a); return a; } });
  const arquivo = (nome, c) => { const a = { nome, c, em: hora(), ...naLixeira(nome), id: 'arq-' + (++ids),
    getId: () => a.id, getName: () => { le('getName', a.nome); return a.nome; }, setContent(x) { antes('setContent', nome); cabe(x); a.c = x; a.em = hora(); }, getLastUpdated: () => a.em,
    setName(x) { antes('setName', x); a.nome = x; },
    getBlob: () => { le('getBlob', a.nome); return { getDataAsString: () => a.c, getBytes: () => a.bytes || [...Buffer.from(a.c)] }; }, getSize: () => { le('getSize', a.nome); return Buffer.byteLength(a.c); } }; return a; };
  return pasta('raiz');
}

// pasta pelo caminho "A/B" (ou null); arquivo vivo pelo caminho "A/B/nome.json" (ou null)
function pastaEm(raiz, caminho) { let p = raiz; for (const n of String(caminho || '').split('/').filter(Boolean)) { p = p.pastas.find(x => x.nome === n && !x.lixo); if (!p) return null; } return p; }
function arquivoEm(raiz, caminho) { const i = caminho.lastIndexOf('/'), p = pastaEm(raiz, i < 0 ? '' : caminho.slice(0, i)); return p && p.arquivos.find(a => a.nome === caminho.slice(i + 1) && !a.lixo) || null; }

/* op (tudo opcional): sem = indicadores que o GET não anuncia, para simular receptor antigo (ex.: ['cadastro']); agora = ms do relógio do Apps Script (muda por R.sim.agora; sem ele vale o relógio real); fonte = outro código .gs; semPermissao = ScriptApp e UrlFetchApp ainda não autorizados.
   R.sim: uso = contagem de trava e propriedades; cache = CacheService; falha(op, nome), falhaLixeira(nome) e falhaCache(op, chave) lançam para simular gravação, isTrashed ou cache fora; travaOcupada = waitLock estoura;
   gravacoes = [{ op, nome, comTrava }]; presa() = trava em uso agora; vivoAntes = a busca devolve o vivo antes do apagado; drive = chamadas ao Drive por método;
   uso.drive = chamadas de leitura ao Drive; leitura(op, nome) = gancho em cada uma; envia(msgs) → {[k]:{status}} troca o envio de rede (avisoEnvia); envios = [{ msgs, comTrava }]; blobs = trava presa em cada newBlob; fetch(pedido) → { status } ou lança, no lugar da rede; pedidos = o que foi ao UrlFetchApp; fetchComTrava = lotes enviados com a trava presa; acionadores e registros (console) do projeto.
   site(url) → { status, texto, cab } ou lança: a página publicada; visitas = o que foi pedido a ela. recusaEscopo = requireAllScopes barra; falhaProp(op, chaves, depois) lança para simular as Propriedades fora, antes ou depois de gravar; gravaProps = [{ chaves, comTrava }]. recusaUrl(url) = endereço que o UrlFetchApp recusa antes de enviar; o cache vence pelo relógio injetado.
   R.ctx = o projeto (funções do .gs) */
function receptor(props, op = {}) {
  const sim = { agora: op.agora == null ? null : +op.agora, uso: { drive: 0, trava: 0, propriedade: 0, propriedades: 0 }, cache: new Map(), cacheAte: new Map(), recusaEscopo: false, recusaUrl: null, falha: null, falhaLixeira: null, falhaCache: null, falhaProp: null, gravaProps: [], travaOcupada: false, vivoAntes: false, drive: {}, gravacoes: [], leitura: null, envia: null, envios: [], fetch: null, pedidos: [], site: null, visitas: [], fetchComTrava: 0, blobs: [], acionadores: [], registros: [] };
  let presa = false;
  sim.presa = () => presa;
  const cacheAntes = (o, k) => { if (sim.falhaCache) sim.falhaCache(o, k); };
  const le = (o, nome) => { sim.uso.drive++; if (sim.leitura) sim.leitura(o, nome); }, raiz = drive({ le, hora: sim.agora == null ? null : () => sim.agora, vivoAntes: () => sim.vivoAntes, lixeira: nome => { if (sim.falhaLixeira) sim.falhaLixeira(nome); }, conta: o => { sim.drive[o] = (sim.drive[o] || 0) + 1; }, antes: (o, nome) => { if (sim.falha) sim.falha(o, nome); sim.gravacoes.push({ op: o, nome, comTrava: presa }); } });
  const ctx = {
    DriveApp: { getFolderById: () => { le('getFolderById', ''); sim.drive.getFolderById = (sim.drive.getFolderById || 0) + 1; return raiz; } },
    console: Object.fromEntries(['log', 'info', 'warn', 'error'].map(n => [n, (...a) => { sim.registros.push(a.join(' ')); }])),
    ScriptApp: { AuthMode: { FULL: 'FULL' }, requireAllScopes: m => { if (m !== 'FULL') throw new Error('modo'); if (sim.recusaEscopo) throw new Error('Authorization is required to perform that action.'); }, getProjectTriggers: () => sim.acionadores.slice(), deleteTrigger: t => { sim.acionadores.splice(sim.acionadores.indexOf(t), 1); },
      newTrigger: f => ({ timeBased: () => ({ everyMinutes: min => ({ create() { const t = { min, getHandlerFunction: () => f }; sim.acionadores.push(t); return t; } }), everyHours: h => ({ create() { const t = { min: h * 60, getHandlerFunction: () => f }; sim.acionadores.push(t); return t; } }) }) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => { sim.uso.propriedade++; return props[k] ?? null; }, getProperties: () => { sim.uso.propriedades++; return { ...props }; },
      setProperties: (o, apaga) => { const L = Object.keys(o); if (sim.falhaProp) sim.falhaProp('grava', L, false); for (const k of L) if (Buffer.byteLength(k + o[k]) > 9 * 1024) throw new Error('Argument too large: value'); if (apaga) for (const k of Object.keys(props)) delete props[k]; Object.assign(props, o); sim.gravaProps.push({ chaves: L, comTrava: presa }); if (sim.falhaProp) sim.falhaProp('grava', L, true); }, deleteProperty: k => { delete props[k]; } }) },
    UrlFetchApp: { fetch: (url, q) => { sim.visitas.push({ url, ...q, comTrava: presa }); const r = sim.site ? sim.site(url) : { status: 404 }; return { getResponseCode: () => r.status, getContentText: () => r.texto || '', getHeaders: () => r.cab || {} }; }, getRequest: url => { if (sim.recusaUrl && sim.recusaUrl(url)) throw new Error('Invalid argument: ' + url); return { url }; }, fetchAll: L => { const ruim = sim.recusaUrl && L.find(q => sim.recusaUrl(q.url)); if (ruim) throw new Error('Invalid argument: ' + ruim.url); const antes = sim.pedidos.length; if (presa) sim.fetchComTrava++; sim.pedidos.push(...L.map(q => ({ ...q, lote: antes }))); return L.map(q => { const r = sim.fetch ? sim.fetch(q) : { status: 201 }; return { getResponseCode: () => r.status, getContentText: () => r.texto || '' }; }); } },
    LockService: { getScriptLock: () => ({ waitLock() { sim.uso.trava++; if (sim.travaOcupada) throw new Error('Lock timeout: another process was holding the lock for too long.'); presa = true; }, releaseLock() { presa = false; } }) },
    CacheService: { getScriptCache: () => ({ get: k => { cacheAntes('get', k); if (sim.agora != null && sim.cacheAte.get(k) <= sim.agora) sim.cache.delete(k); return sim.cache.get(k) ?? null; }, put: (k, v, s) => { cacheAntes('put', k); sim.cache.set(k, String(v)); sim.cacheAte.set(k, (sim.agora || 0) + (s || 600) * 1000); }, remove: k => { cacheAntes('remove', k); sim.cache.delete(k); } }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ setMimeType: () => JSON.parse(s) }) },
    Utilities: { newBlob: (c, tipo, nome) => { sim.blobs.push(presa); let b = null; const bytes = () => b || (b = typeof c === 'string' ? [...Buffer.from(c, 'utf8')] : c); return { get bytes() { return bytes(); }, texto: c, tipo, nome, getBytes: bytes }; }, base64Decode: b => Array.from(new Int8Array(Buffer.from(String(b), 'base64'))), getUuid: () => crypto.randomUUID(),
      formatDate(d, fuso, formato) { if (formato !== "yyyy-MM-dd'T'HH:mm") throw new Error('formato não simulado: ' + formato); const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: fuso, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(+d).map(x => [x.type, x.value])); return p.year + '-' + p.month + '-' + p.day + 'T' + p.hour + ':' + p.minute; }, base64Encode: bytes => Buffer.from(bytes).toString('base64'),
      // v6 · como no Apps Script: bytes com sinal (-128..127); o texto e a chave em UTF-8
      DigestAlgorithm: { SHA_256: 'SHA_256' }, computeDigest: (_alg, v) => [...crypto.createHash('sha256').update(Array.isArray(v) ? Buffer.from(v) : Buffer.from(String(v), 'utf8')).digest()].map(b => (b > 127 ? b - 256 : b)),
      Charset: { UTF_8: 'UTF-8' }, computeHmacSha256Signature: (texto, chave) => [...crypto.createHmac('sha256', Buffer.from(String(chave), 'utf8')).update(Buffer.from(String(texto), 'utf8')).digest()].map(b => (b > 127 ? b - 256 : b)) },
  };
  if (op.semPermissao) for (const k of ['ScriptApp', 'UrlFetchApp']) ctx[k] = new Proxy({}, { get() { throw new Error('Sem permissão para ' + k); } });
  vm.createContext(ctx);
  // o contexto tem Date próprio: o relógio injetado vale para new Date() e Date.now() do .gs
  if (sim.agora != null) { ctx.horaDoTeste = () => sim.agora; vm.runInContext('(() => { const D = Date; globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(horaDoTeste()); } static now() { return horaDoTeste(); } }; })()', ctx); }
  vm.runInContext(op.fonte || fonte, ctx);
  if (ctx.avisoEnvia) { const doGs = ctx.avisoEnvia; ctx.avisoEnvia = (msgs, ...x) => { sim.envios.push({ msgs: JSON.parse(JSON.stringify(msgs)), comTrava: presa }); return (sim.envia || doGs)(msgs, ...x); }; }
  const post = o => JSON.parse(JSON.stringify(ctx.doPost({ postData: { contents: JSON.stringify(o) } })));
  const json = caminho => { const a = arquivoEm(raiz, caminho); return a ? JSON.parse(a.c) : null; };
  return { raiz, sim, ctx, post, get: () => { const g = JSON.parse(JSON.stringify(ctx.doGet())); for (const k of op.sem || []) delete g[k]; return g; }, json, pasta: c => pastaEm(raiz, c), arquivo: c => arquivoEm(raiz, c) };
}

// assina como a plataforma (HMAC-SHA256 hex sobre o JSON canônico sem o campo assinatura); só para os testes
function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(x => (x === undefined ? 'null' : canon(x))).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
function assinar(pac, chave) { const { assinatura: _a, ...corpo } = pac; return { ...pac, assinatura: crypto.createHmac('sha256', chave).update(canon(JSON.parse(JSON.stringify(corpo)))).digest('hex') }; }

// propriedades dos avisos com um par sorteado na hora pelo Node; nenhuma chave fica em arquivo
function chavesAviso() { const e = crypto.createECDH('prime256v1'); e.generateKeys(); return { AVISO_PRIV: Buffer.from(e.getPrivateKey('hex').padStart(64, '0'), 'hex').toString('base64url'), AVISO_PUB: e.getPublicKey('base64url'), AVISO_SITE: 'https://exemplo.invalid/linha/' }; }

// o resumo da equipe sem o que a v9 acrescenta (hora do servidor em cada item e lista de apagados): é o que se compara com as versões anteriores
function semV9(x) {
  if (Array.isArray(x)) return x.map(semV9);
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, semV9(v)]));
  if (typeof x !== 'string' || !x.startsWith('{"a":"linha-equipe-dia"')) return x;
  const D = JSON.parse(x); delete D.apagados; for (const k of ['mt', 'mm', 'rt']) for (const y of D[k]) { if (!y._recebidoEm) throw new Error('item sem _recebidoEm'); delete y._recebidoEm; delete y._antes; } return JSON.stringify(D);
}
module.exports = { semV9, receptor, codigo, assinar, canon, chavesAviso };
