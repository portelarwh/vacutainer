#!/usr/bin/env node
// Auditoria mecânica da documentação (.md). Só lê; nunca edita.
// Uso: node scripts/auditar-docs.mjs [--json] [--saida arquivo.md] [--verbose] [--so categoria]
// Categorias: links ancoras orfaos tamanho caminhos codigo versoes contagens duplicados estado
// Sai com código 1 se houver achado "erro" (link quebrado); o resto é aviso/info.
import {readFileSync, writeFileSync, existsSync, readdirSync, statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dirname, join, relative, resolve, sep, posix} from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = n => args.includes('--' + n);
const valor = n => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : null; };
const SO = valor('so');

// Ponto de entrada: tudo que a documentação viva deve alcançar a partir daqui.
const RAIZES = ['README.md', 'CLAUDE.md', 'AGENTS.md', 'docs/COMECE-AQUI.md'];
// Histórico/relatórios: não entram nas checagens de caminho, versão e contagem.
const HISTORICO = [
  /^docs\/DECISOES-HISTORICAS\.md$/, /^docs\/CONSOLIDACAO\.md$/, /^docs\/BASE-LIMPA\.md$/,
  /^docs\/superpowers\//, /^Relatórios Atualizações\//, /^\.superpowers\//,
];
const LIMITE_AVISO = 400, LIMITE_ALTO = 1000;
// Nomes que parecem caminho mas são saída de comando ou arquivo externo ao repositório.
const IGNORAR_CAMINHOS = new Set(['antes.md', 'depois.md', 'my-workspace-especificacao.md']);

function listar() {
  try {
    const out = execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '*.md'], {cwd: RAIZ, encoding: 'utf8'});
    const arr = out.split('\n').filter(Boolean);
    if (arr.length) return arr;
  } catch { /* sem git: percorre a árvore */ }
  const acc = [];
  (function ler(d) {
    for (const nome of readdirSync(d)) {
      if (['node_modules', '.git', '.test-cache'].includes(nome)) continue;
      const p = join(d, nome);
      if (statSync(p).isDirectory()) ler(p);
      else if (nome.endsWith('.md')) acc.push(relative(RAIZ, p).split(sep).join('/'));
    }
  })(RAIZ);
  return acc;
}

const arquivos = listar().sort();
const texto = new Map(arquivos.map(f => [f, readFileSync(join(RAIZ, f), 'utf8')]));
const ehHistorico = f => HISTORICO.some(r => r.test(f));
const semCodigo = t => t.replace(/```[\s\S]*?```/g, m => m.replace(/[^\n]/g, ' ')); // mantém numeração de linhas
const linhaDe = (t, idx) => t.slice(0, idx).split('\n').length;
const slug = h => h.trim().toLowerCase().replace(/[`*_~]/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
const ancoras = new Map();
for (const [f, t] of texto) {
  const set = new Set(), cont = {};
  for (const m of semCodigo(t).matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)) {
    let s = slug(m[1]); const n = cont[s] = (cont[s] ?? -1) + 1;
    set.add(n ? s + '-' + n : s);
  }
  ancoras.set(f, set);
}

const achados = []; // {cat, nivel, arq, linha, msg}
const add = (cat, nivel, arq, linha, msg) => achados.push({cat, nivel, arq, linha, msg});

// 1 e 2: links relativos e âncoras
const grafo = new Map(arquivos.map(f => [f, new Set()]));
for (const [f, t] of texto) {
  const limpo = semCodigo(t);
  for (const m of limpo.matchAll(/(?<!!)\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
    const alvo = m[1];
    if (/^(https?:|mailto:|tel:|data:)/i.test(alvo)) continue;
    const [caminho, ancora] = alvo.split('#');
    let dest = f;
    if (caminho) {
      let dec = caminho; try { dec = decodeURIComponent(caminho); } catch { /* mantém */ }
      dest = posix.normalize(posix.join(posix.dirname(f), dec));
      if (!existsSync(join(RAIZ, dest))) { add('links', 'erro', f, linhaDe(t, m.index), `link quebrado → ${alvo}`); continue; }
      if (texto.has(dest)) grafo.get(f).add(dest);
    }
    if (ancora && texto.has(dest) && !ancoras.get(dest).has(ancora.toLowerCase()) && !/^L\d+/.test(ancora))
      add('ancoras', 'aviso', f, linhaDe(t, m.index), `âncora inexistente → ${alvo}`);
  }
}

// Menção sem link (`docs/<nome>.md` ou nome único de arquivo em texto/crase) também liga um doc ao outro.
const nomeBase = f => f.split('/').pop();
const baseUnica = f => arquivos.filter(g => nomeBase(g) === nomeBase(f)).length === 1 && nomeBase(f).length >= 8;
for (const [f, t] of texto) for (const g of arquivos) {
  if (g === f || grafo.get(f).has(g)) continue;
  if (t.includes(g) || (baseUnica(g) && t.includes(nomeBase(g)))) grafo.get(f).add(g);
}

// 3: órfãos (não alcançáveis a partir das entradas)
const vistos = new Set(RAIZES.filter(r => texto.has(r)));
const fila = [...vistos];
while (fila.length) for (const d of grafo.get(fila.pop()) ?? []) if (!vistos.has(d)) { vistos.add(d); fila.push(d); }
for (const f of arquivos) if (!vistos.has(f) && !f.startsWith('.claude/'))
  add('orfaos', ehHistorico(f) ? 'info' : 'aviso', f, 1, 'não é alcançado por README/CLAUDE/AGENTS/COMECE-AQUI: ligar, arquivar ou apagar');

// 4: tamanho
for (const [f, t] of texto) {
  const n = t.split('\n').length;
  if (n > LIMITE_ALTO) add('tamanho', 'aviso', f, 1, `${n} linhas: dividir por assunto ou arquivar o que é histórico`);
  else if (n > LIMITE_AVISO) add('tamanho', 'info', f, 1, `${n} linhas: avaliar divisão/enxugamento`);
}

// 5: caminhos citados em `crase` que não existem (só docs vigentes)
const EXT = '(?:md|mjs|cjs|js|json|html|svg|css)';
const existeEmQualquerLugar = new Set(listarTudo());
function listarTudo() {
  try { return execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files'], {cwd: RAIZ, encoding: 'utf8'}).split('\n').filter(Boolean); }
  catch { return []; }
}
for (const [f, t] of texto) {
  if (ehHistorico(f)) continue;
  for (const m of semCodigo(t).matchAll(new RegExp('`([\\w./-]+\\.' + EXT + ')`', 'g'))) {
    const c = m[1];
    if (/^\.|^\//.test(c) && !c.startsWith('./')) continue;
    if (/[*<>{}]/.test(c) || IGNORAR_CAMINHOS.has(c)) continue;
    // Só confere o que é do repositório: .md, ou caminho que começa em pasta existente na raiz.
    // Bases (*-base.json), Marca/ e HTMLs de runtime são externos ou históricos: ficam fora.
    const topo = c.replace(/^\.\//, '').split('/')[0];
    if (!c.endsWith('.md') && !(c.includes('/') && topo !== 'Marca' && existsSync(join(RAIZ, topo)))) continue;
    const cand = [c, posix.normalize(posix.join(posix.dirname(f), c)), 'docs/' + c, 'scripts/' + c];
    if (!cand.some(p => existsSync(join(RAIZ, p)))) {
      const base = c.split('/').pop();
      const comoBase = !c.includes('/') && existeEmQualquerLugar.size && [...existeEmQualquerLugar].some(p => p.endsWith('/' + base));
      if (!comoBase) add('caminhos', 'info', f, linhaDe(t, m.index), `caminho citado não existe → ${c}`);
    }
  }
}

// 6 e 7: versões e contagens que mudam a cada entrega (conferir com a fonte real)
// Versão real = primeira entrada de NOVIDADES em Plataforma.html (o teste `novidades` a exige).
const pkg = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8'));
let real = null;
try { real = readFileSync(join(RAIZ, 'Plataforma.html'), 'utf8').match(/const NOVIDADES=\[\s*\{v:'([\d.]+)'/)?.[1] ?? null; } catch { /* sem HTML */ }
if (real && pkg.version !== real) add('versoes', 'aviso', 'package.json', 0, `version ${pkg.version} ≠ plataforma real ${real} (NOVIDADES): alinhar ou parar de citar`);
const contagens = new Map();
for (const [f, t] of texto) {
  if (ehHistorico(f)) continue;
  // Versão citada como "atual/vigente/modelo" que não é a real. Versões em registros datados (PENDENCIAS, CONTRATO-MOTORES) são histórico e ficam de fora.
  for (const [i, l] of t.split('\n').entries())
    for (const m of l.matchAll(/plataforma\s+(\d+\.\d+\.\d+)/gi))
      if (real && m[1] !== real && /\b(atual|vigente|modelo|hoje)\b/i.test(l) && !/^(PENDENCIAS|docs\/CONTRATO-MOTORES)/.test(f))
        add('versoes', 'info', f, i + 1, `cita plataforma ${m[1]} como referência; real = ${real}`);
  for (const m of t.matchAll(/\b(\d{2,3})\s+su[ií]tes?\b/gi)) {
    const k = m[1]; (contagens.get(k) ?? contagens.set(k, []).get(k)).push(`${f}:${linhaDe(t, m.index)}`);
  }
}
if (contagens.size > 1) {
  const lista = [...contagens].map(([n, w]) => `${n} (${w.slice(0, 3).join(', ')}${w.length > 3 ? '…' : ''})`).join(' · ');
  add('contagens', 'aviso', '(vários)', 0, `números diferentes de "suítes": ${lista}. Conferir com testes/tudo.js e deixar UM lugar com o número`);
}

// 8: parágrafos longos repetidos em arquivos diferentes (duas fontes para o mesmo fato)
const paragrafos = new Map();
for (const [f, t] of texto) {
  for (const p of semCodigo(t).split(/\n\s*\n/)) {
    const norm = p.replace(/\s+/g, ' ').replace(/^[-*>|#\s]+/, '').trim().toLowerCase();
    if (norm.length < 140 || /^\|?\s*[-:| ]+$/.test(norm)) continue;
    const o = paragrafos.get(norm) ?? new Set(); o.add(f); paragrafos.set(norm, o);
  }
}
for (const [p, fs] of paragrafos) if (fs.size > 1) {
  const [a, ...resto] = [...fs];
  add('duplicados', [...fs].every(ehHistorico) ? 'info' : 'aviso', a, 0, `trecho igual em ${resto.join(', ')}: «${p.slice(0, 90)}…»`);
}

// 8b: código, testes e HTML que apontam para docs/*.md inexistente (referência órfã)
for (const f of existeEmQualquerLugar) {
  if (f.endsWith('.md') || !/\.(?:mjs|cjs|js|html|json)$/.test(f) || /^(?:package-lock\.json|testes\/bases\/)/.test(f)) continue;
  let t; try { t = readFileSync(join(RAIZ, f), 'utf8'); } catch { continue; }
  const vistos = new Set();
  for (const m of t.matchAll(/\bdocs\/([\w./-]+\.md)\b/g)) {
    if (vistos.has(m[1]) || existsSync(join(RAIZ, 'docs', m[1]))) continue;
    vistos.add(m[1]);
    add('codigo', 'aviso', f, linhaDe(t, m.index), `aponta para docs/${m[1]}, que não existe`);
  }
}

// 9: cabeçalho de estado (convenção: "Estado: vigente|proposta|histórico · atualizado AAAA-MM-DD")
let semEstado = 0; const listaSemEstado = [];
for (const [f, t] of texto) {
  if (f.startsWith('.claude/') || ['README.md', 'CLAUDE.md', 'AGENTS.md', 'docs/BD_Dashboard_Brand_Guidelines.md'].includes(f)) continue;
  if (!/^\s*(?:>\s*)?(?:\*\*)?Estado(?:\*\*)?\s*:/im.test(t.split('\n').slice(0, 12).join('\n'))) { semEstado++; listaSemEstado.push(f); }
}
if (semEstado) add('estado', 'info', '(vários)', 0, `${semEstado} arquivo(s) sem linha "Estado:" nas 12 primeiras linhas${flag('verbose') ? ': ' + listaSemEstado.join(', ') : ' (use --verbose para listar)'}`);

// saída
const filtrados = achados.filter(a => !SO || a.cat === SO);
const ordem = {erro: 0, aviso: 1, info: 2};
filtrados.sort((a, b) => ordem[a.nivel] - ordem[b.nivel] || a.cat.localeCompare(b.cat) || a.arq.localeCompare(b.arq) || a.linha - b.linha);
const conta = n => filtrados.filter(a => a.nivel === n).length;

if (flag('json')) {
  const j = JSON.stringify({arquivos: arquivos.length, erros: conta('erro'), avisos: conta('aviso'), infos: conta('info'), achados: filtrados}, null, 2);
  if (valor('saida')) writeFileSync(valor('saida'), j); else console.log(j);
} else {
  const linhas = [`# Auditoria da documentação`, '', `${arquivos.length} arquivos .md · **${conta('erro')} erro(s)** · ${conta('aviso')} aviso(s) · ${conta('info')} info`, ''];
  for (const nivel of ['erro', 'aviso', 'info']) {
    const grupo = filtrados.filter(a => a.nivel === nivel);
    if (!grupo.length) continue;
    linhas.push(`## ${nivel === 'erro' ? 'Erros (corrigir)' : nivel === 'aviso' ? 'Avisos (decidir)' : 'Info (conferir)'} · ${grupo.length}`, '');
    let cat = '';
    for (const a of grupo) {
      if (a.cat !== cat) { cat = a.cat; linhas.push(`**${cat}**`); }
      linhas.push(`- ${a.arq}${a.linha ? ':' + a.linha : ''} — ${a.msg}`);
    }
    linhas.push('');
  }
  const out = linhas.join('\n');
  if (valor('saida')) writeFileSync(valor('saida'), out); else console.log(out);
}
process.exit(conta('erro') ? 1 : 0);
