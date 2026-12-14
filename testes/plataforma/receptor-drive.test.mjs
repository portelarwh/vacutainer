// Receptor do Drive v3 (Gestão, 14/12/2026): listar e ler arquivos, com token de gravação (raiz e Gestao) e token de leitura (só Gestao).
// Drive, propriedades e saída do Apps Script são simulados em memória. Dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const fonte = fs.readFileSync(new URL('../../CELULAR/receptor-drive.gs', import.meta.url), 'utf8');

function drive() {
  let t = Date.parse('2026-12-14T10:00:00Z');
  const pasta = nome => ({ nome, pastas: [], arquivos: [],
    getFoldersByName(n) { const L = this.pastas.filter(p => p.nome === n); return { hasNext: () => L.length > 0, next: () => L.shift() }; },
    createFolder(n) { const p = pasta(n); this.pastas.push(p); return p; },
    getFilesByName(n) { const L = this.arquivos.filter(a => a.nome === n && !a.lixo); return { hasNext: () => L.length > 0, next: () => L.shift() }; },
    getFiles() { const L = this.arquivos.filter(a => !a.lixo); return { hasNext: () => L.length > 0, next: () => L.shift() }; },
    createFile(n, c) { const a = arquivo(n, typeof c === 'string' ? c : ''); this.arquivos.push(a); return a; } });
  const arquivo = (nome, c) => { const a = { nome, c, em: new Date(t += 60000), lixo: false,
    getName: () => a.nome, setContent(x) { a.c = x; a.em = new Date(t += 60000); }, getLastUpdated: () => a.em,
    getBlob: () => ({ getDataAsString: () => a.c }), setTrashed(v) { a.lixo = v; }, getSize: () => a.c.length }; return a; };
  return pasta('raiz');
}

function receptor(props) {
  const raiz = drive();
  const ctx = {
    DriveApp: { getFolderById: () => raiz },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ setMimeType: () => JSON.parse(s) }) },
    Utilities: { newBlob: () => ({}), base64Decode: () => [] },
  };
  vm.createContext(ctx); vm.runInContext(fonte, ctx);
  const post = o => ctx.doPost({ postData: { contents: JSON.stringify(o) } });
  return { raiz, post, get: () => ctx.doGet() };
}

const P = { TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x' };

test('GET anuncia a versão 3 com leitura', () => {
  const r = receptor(P).get();
  assert.equal(r.v, 3); assert.equal(r.ler, true); assert.equal(r.sub, true);
});

test('token de gravação lista e lê a raiz e a pasta Gestao', () => {
  const { post } = receptor(P);
  assert.equal(post({ token: 'grava', nome: 'backup-linha-a.json', conteudo: '{"a":1}' }).ok, true);
  assert.equal(post({ token: 'grava', nome: 'indice.json', conteudo: '{"d":2}', sub: 'Gestao' }).ok, true);
  const L = post({ token: 'grava', acao: 'listar' });
  assert.equal(L.ok, true); assert.deepEqual(L.arquivos.map(a => a.nome), ['backup-linha-a.json']);
  assert.match(L.arquivos[0].em, /^2026-12-14T/);
  assert.deepEqual(post({ token: 'grava', acao: 'ler', nome: 'backup-linha-a.json' }), { ok: true, nome: 'backup-linha-a.json', conteudo: '{"a":1}', v: 3 });
  assert.equal(post({ token: 'grava', acao: 'ler', nome: 'indice.json', sub: 'Gestao' }).conteudo, '{"d":2}');
});

test('token de leitura só lista e lê a pasta Gestao', () => {
  const { post } = receptor(P);
  post({ token: 'grava', nome: 'backup-linha-a.json', conteudo: '{}' });
  post({ token: 'grava', nome: '2026-12-13.json', conteudo: '{"dia":1}', sub: 'Gestao' });
  assert.deepEqual(post({ token: 'le', acao: 'listar', sub: 'Gestao' }).arquivos.map(a => a.nome), ['2026-12-13.json']);
  assert.equal(post({ token: 'le', acao: 'ler', nome: '2026-12-13.json', sub: 'Gestao' }).conteudo, '{"dia":1}');
  assert.equal(post({ token: 'le', acao: 'listar' }).erro, 'token');
  assert.equal(post({ token: 'le', acao: 'ler', nome: 'backup-linha-a.json' }).erro, 'token');
  assert.equal(post({ token: 'le', nome: 'x.json', conteudo: '{}', sub: 'Gestao' }).erro, 'token');
});

test('ler recusa arquivo ausente e nome que sobe de pasta; listar não cria pasta', () => {
  const { post, raiz } = receptor(P);
  assert.equal(post({ token: 'grava', acao: 'ler', nome: 'nada.json' }).erro, 'ausente');
  assert.equal(post({ token: 'grava', acao: 'ler', nome: '../x.json' }).erro, 'nome');
  assert.equal(post({ token: 'grava', acao: 'ler', nome: 'a/b.json' }).erro, 'nome');
  assert.deepEqual(post({ token: 'le', acao: 'listar', sub: 'Gestao' }).arquivos, []);
  assert.equal(raiz.pastas.length, 0, 'listar uma pasta que não existe não a cria');
});

test('sem TOKEN_LEITURA configurado, nenhum outro token lê', () => {
  const { post } = receptor({ TOKEN: 'grava', PASTA_ID: 'x' });
  assert.equal(post({ token: '', acao: 'listar', sub: 'Gestao' }).erro, 'token');
  assert.equal(post({ token: 'null', acao: 'listar', sub: 'Gestao' }).erro, 'token');
});
