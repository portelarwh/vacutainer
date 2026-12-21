// Robô da simulação (docs/auditoria/ROTEIRO-AGENTES.md): cada pessoa do gerador usa o app Linha num celular próprio, envia, a plataforma
// recebe e grava, e o que ficou gravado é comparado com o gabarito. Tudo no navegador de teste: demonstração, dados fictícios, sem internet.
//   node testes/simulacao/robo.cjs [--pessoas 10] [--semente 20261221] [--dia 2026-12-07] [--saida arquivo.json]
// PLATAFORMA_HTML aponta para outra versão do Plataforma.html: rode antes e depois com a mesma semente e compare.
// Sai com código 1 se algo ficou diferente do gabarito. QR: as partes são juntadas pelo leitor da plataforma, sem câmera.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const { gerar } = require('./gerador.cjs'), celular = require('./celular.cjs'), plataforma = require('./plataforma.cjs');
const diz = t => process.stdout.write(t + '\n');
const opc = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };

/** Diferenças entre o gabarito e o que ficou gravado: perdido, duplicado, a mais ou valor diferente. */
function comparar(G, R) {
  const D = [], ver = (tipo, esperados, achados) => {
    for (const e of esperados) {
      const A = achados.filter(x => x.de === e.de);
      if (!A.length) { D.push({ tipo, de: e.de, erro: 'perdido' }); continue; }
      if (A.length > 1) D.push({ tipo, de: e.de, erro: 'duplicado', vezes: A.length });
      for (const k of Object.keys(e)) if (JSON.stringify(e[k]) !== JSON.stringify(A[0][k])) D.push({ tipo, de: e.de, erro: 'diferente', campo: k, gabarito: e[k], gravado: A[0][k] });
    }
    for (const a of achados) if (!esperados.some(e => e.de === a.de)) D.push({ tipo, de: a.de, erro: 'a mais' });
  };
  ver('turno', G.producao, R.producao); ver('OS', G.os, R.os); ver('rotina', G.rotinas, R.rotinas);
  ver('recusa', G.recusas, R.recusas); ver('não chega', G.naoChega.map(x => ({ de: x.de })), R.naoChega);
  return D;
}

async function simular({ pessoas = 10, semente = 20261221, dia = '2026-12-07' } = {}) {
  const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'), 'utf8'), serve = { '/': html, '/Linha.html': '' }, erros = [], externos = [];
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(serve[q.url.split('?')[0]] || ''); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); let browser;
  try {
    browser = await chromium.launch(require('../plataforma/chromium.cjs')());
    const amb = { browser, base: 'http://127.0.0.1:' + srv.address().port, erros, externos };
    // o cadastro só dá turnos e catálogos; as pessoas simuladas entram nele antes de gerar o Linha
    const cad = plataforma.cadastroDe(html), S = gerar({ semente, pessoas, dia, cad });
    serve['/'] = plataforma.comPessoas(html, S.pessoas); serve['/Linha.html'] = await plataforma.gerarLinha(amb, dia);
    const usos = [];
    for (let i = 0; i < S.pessoas.length; i += 5) usos.push(...await Promise.all(S.pessoas.slice(i, i + 5).map(p => celular.usar(amb, p, S.agenda.filter(a => a.pessoa === p.id)))));   // 5 celulares por vez
    const pacotes = usos.flatMap(u => u.pacotes);
    const R = await plataforma.receber(amb, S, pacotes, usos);
    const dif = comparar(S.gabarito, R);
    return { semente, dia, pessoas: S.pessoas, gabarito: S.gabarito, gravado: R, usos: usos.map(({ pacotes: _p, ...u }) => u), diferencas: dif, erros, externos };
  } finally { if (browser) await browser.close(); srv.close(); }
}

if (require.main === module) simular({ pessoas: +opc('pessoas', 10), semente: +opc('semente', 20261221), dia: opc('dia', '2026-12-07') }).then(r => {
  diz(`semente ${r.semente} · ${r.pessoas.length} pessoas · dia ${r.dia}`);
  for (const u of r.usos) { const p = r.pessoas.find(x => x.id === u.pessoa); diz(`${p.id} ${p.nome} · ${p.perfil} · ${p.jeito} · ${p.tela.nome} · ${u.toques} toques · ${u.recusas} recusa(s)${u.naoEnviou ? ' · NÃO CONSEGUIU ENVIAR' : ''}`); }
  diz('gabarito: ' + JSON.stringify(r.gabarito.totais));
  for (const d of r.diferencas) diz('DIFERENTE ' + JSON.stringify(d));
  for (const e of r.erros) diz('ERRO ' + e); for (const e of r.externos) diz('PEDIDO À INTERNET ' + e);
  if (opc('saida')) fs.writeFileSync(opc('saida'), JSON.stringify(r, null, 1));
  const n = r.diferencas.length + r.erros.length + r.externos.length; diz(n ? `${n} problema(s)` : 'ok: tudo o que foi gravado bate com o gabarito'); process.exitCode = n ? 1 : 0;
}).catch(e => { process.stderr.write((e.stack || e) + '\n'); process.exit(2); });

module.exports = { simular, comparar };
