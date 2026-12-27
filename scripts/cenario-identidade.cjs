// Formato (schemaVersion) e identidade (baseId) fixos e fictícios das bases do cenário de demonstração (TROCA-BASE-ID). Não sorteia: o cenário tem de sair igual a cada vez.
// Usado por scripts/cenario-demo.cjs. Sozinho, acerta só isso no bloco dados/cenario, sem refazer o cenário:
//   node scripts/cenario-identidade.cjs [módulo …]
const FORMATO = { cad: 3, oee: 3, portal: 2, perdas: 2, gel: 2, paradas: 2, equip: 2, inic: 2, linha: 2 };   /* ordens: a demonstração não tem a base, só o resumo */
function identidade(bases, so) { for (const [k, v] of Object.entries(FORMATO)) if (bases[k] && (!so || !so.length || so.includes(k))) { bases[k].schemaVersion = v; bases[k].baseId = 'demo-' + k; } return bases; }
module.exports = { FORMATO, identidade };
if (require.main === module) {
  const fs = require('node:fs'), path = require('node:path'), H = require('./html.cjs'), c = JSON.parse(H.current().text('dados/cenario')), tmp = path.join(require('node:os').tmpdir(), 'cenario-id-' + process.pid + '.json');
  identidade(c.bases, process.argv.slice(2)); fs.writeFileSync(tmp, JSON.stringify(c));
  try { require('node:child_process').execFileSync(process.execPath, [path.join(__dirname, 'bloco.mjs'), 'dados/cenario', tmp], { stdio: 'inherit' }); } finally { fs.rmSync(tmp, { force: true }); }
}
