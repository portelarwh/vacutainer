// Entrega 9 · a página pública do app não leva chave, token nem nome do cadastro. Monta a página como o GitHub monta (npm run celular:site), com os segredos no ambiente,
// e procura em todos os arquivos publicados. O próprio teste prova que pega: injeta cada vazamento e espera reprovar.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import H from '../../scripts/html.cjs';
const RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', SEG = { LINHA_DRIVE_TOKEN: 'gravacao-ficticia-7c1e', LINHA_DRIVE_TOKEN_LEITURA: 'leitura-ficticia-52ab' };
const nomes = []; (function anda(x) { if (!x || typeof x !== 'object') return; if (Array.isArray(x.usuarios)) for (const u of x.usuarios) if (u && u.nome) nomes.push(String(u.nome)); Object.values(x).forEach(anda); })(JSON.parse(H.load().text('dados/cenario')));
const NOMES = [...new Set(nomes)];
function vaza(t) {
  const L = [], m = /window\.VAC_LINHA_PADRAO=(\{[^<]*?\})<\/script>/.exec(t);
  for (const [k, v] of Object.entries(SEG)) if (t.includes(v)) L.push(k);
  if (/vk1\.[0-9a-f]{32}\.[0-9a-f]{64}/i.test(t)) L.push('chave de celular'); if (/#convite=[0-9a-f]{32}/i.test(t)) L.push('convite');
  if (m && Object.keys(JSON.parse(m[1])).join() !== 'url') L.push('campo além do endereço'); if (/script\.google\.com\/[^"'\s<]*[?&]token=/.test(t)) L.push('token no endereço');
  for (const n of NOMES) if (t.includes(n)) L.push('nome do cadastro: ' + n);
  return L;
}
test('a página publicada sai sem chave, token nem nome do cadastro', () => {
  assert.ok(NOMES.length >= 3, 'o cenário tem nomes para procurar'); const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pagina-'));
  try {
    const log = execFileSync('npm', ['run', '-s', 'celular:site', '--', dir], { encoding: 'utf8', shell: process.platform === 'win32', env: { ...process.env, LINHA_DRIVE_URL: RX, ...SEG } }), A = fs.readdirSync(dir, { recursive: true }).map(f => path.join(dir, String(f))).filter(f => fs.statSync(f).isFile());
    assert.ok(A.some(f => f.endsWith('index.html'))); for (const f of A) assert.deepEqual(vaza(fs.readFileSync(f, 'utf8')), [], path.basename(f)); assert.deepEqual(vaza(log), [], 'o log também');
    const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'); assert.ok(h.includes('window.VAC_LINHA_PADRAO={"url":"' + RX + '"}'), 'o endereço do receptor vai: sem ele o convite não funciona');
    for (const ruim of [SEG.LINHA_DRIVE_TOKEN, SEG.LINHA_DRIVE_TOKEN_LEITURA, 'vk1.' + 'a'.repeat(32) + '.' + 'b'.repeat(64), '#convite=' + 'c'.repeat(32), RX + '?token=x', NOMES[0]]) assert.equal(vaza(h + ruim).length, 1, 'reprova com: ' + ruim.slice(0, 20));
    assert.equal(vaza(h.replace('{"url":"' + RX + '"}', '{"url":"' + RX + '","leitura":"x"}')).length, 1);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
