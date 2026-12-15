// Linha 2.27.0 · Drive automático (pedido do responsável, 15/12/2026; design docs/superpowers/specs/2026-12-15-linha-drive-automatico-design.md).
// A página publicada traz o Drive padrão vindo dos segredos do GitHub (LINHA_DRIVE_URL/TOKEN/TOKEN_LEITURA), só pelo ambiente do build. Valores fictícios.
//  P1. sem as variáveis, a página sai igual à de hoje (sem VAC_LINHA_PADRAO);
//  P2. com as três, o index.html traz window.VAC_LINHA_PADRAO com os três valores;
//  P3. variável faltando ou link fora do Google: o build falha com mensagem clara, sem publicar pela metade; o log nunca mostra o token;
//  P4. --arquivo (HTML avulso) nunca recebe o padrão.
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { spawnSync } = require('child_process');
const SITE = path.resolve(__dirname, '../../scripts/celular-site.mjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', TOK = 'tok-ficticio-123', LEIT = 'leit-ficticio-456';
const ok = m => console.log('ok ' + m);
const limpo = { ...process.env }; delete limpo.LINHA_DRIVE_URL; delete limpo.LINHA_DRIVE_TOKEN; delete limpo.LINHA_DRIVE_TOKEN_LEITURA;
const montar = (env, ...args) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cel-padrao-')), alvo = args.includes('--arquivo') ? path.join(d, 'Linha.html') : d;
  const r = spawnSync(process.execPath, [SITE, ...args, alvo], { env: { ...limpo, ...env }, encoding: 'utf8' });
  return { r, html: r.status === 0 ? fs.readFileSync(args.includes('--arquivo') ? alvo : path.join(d, 'index.html'), 'utf8') : '', dir: d }; };
const TRES = { LINHA_DRIVE_URL: URL_RX, LINHA_DRIVE_TOKEN: TOK, LINHA_DRIVE_TOKEN_LEITURA: LEIT };

const a = montar({}); assert.equal(a.r.status, 0, a.r.stderr); assert.ok(!a.html.includes('VAC_LINHA_PADRAO'), 'sem variáveis: sem padrão');
ok('P1 sem as variáveis, a página sai sem Drive padrão');

const b = montar(TRES); assert.equal(b.r.status, 0, b.r.stderr);
const m = b.html.match(/window\.VAC_LINHA_PADRAO=(\{[^<]*?\})<\/script>/); assert.ok(m, 'padrão injetado');
assert.deepEqual(JSON.parse(m[1]), { url: URL_RX, token: TOK, leitura: LEIT });
assert.ok(b.html.indexOf('VAC_LINHA_PADRAO') < b.html.indexOf('LINHA_DRIVE_PRIVADO'), 'o padrão vem antes do código do lançador');
assert.ok(!(b.r.stdout + b.r.stderr).includes(TOK) && !(b.r.stdout + b.r.stderr).includes(LEIT), 'o log não mostra o token');
assert.match(b.r.stdout, /com Drive padrão/);
ok('P2 com as três variáveis, index.html traz VAC_LINHA_PADRAO {url, token, leitura}; o log não mostra os valores');

for (const [nome, env, rx] of [['só o link', { LINHA_DRIVE_URL: URL_RX }, /LINHA_DRIVE_TOKEN/], ['sem leitura', { LINHA_DRIVE_URL: URL_RX, LINHA_DRIVE_TOKEN: TOK }, /LINHA_DRIVE_TOKEN_LEITURA/],
  ['link fora do Google', { ...TRES, LINHA_DRIVE_URL: 'https://exemplo.com/exec' }, /script\.google\.com/]]) {
  const c = montar(env); assert.notEqual(c.r.status, 0, nome + ': deveria falhar'); assert.match(c.r.stderr, rx, nome); assert.ok(!c.r.stderr.includes(TOK), nome + ': erro sem o token');
  assert.ok(!fs.existsSync(path.join(c.dir, 'index.html')), nome + ': nada publicado');
}
ok('P3 variável faltando ou link fora do Google: o build falha com mensagem clara e nada é publicado');

const d = montar(TRES, '--arquivo'); assert.equal(d.r.status, 0, d.r.stderr); assert.ok(!d.html.includes('VAC_LINHA_PADRAO'), '--arquivo sem padrão');
ok('P4 o HTML avulso (--arquivo) nunca recebe o padrão');
