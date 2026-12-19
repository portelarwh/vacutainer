#!/usr/bin/env node
// Verificador estático de um app HTML de arquivo único. Sem dependências.
// Uso: node verificar-app.mjs <arquivo.html> [--industrial] [--json]
// Segue também CSS e JS locais ligados por <link rel=stylesheet href> e <script src> (relativos, sem http).
// Saída: lista de achados (erro | aviso). Código de saída 1 se houver erro.
// Não substitui olhar a tela renderizada em 360/390 px e no tamanho de uso real.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { existsSync } from 'node:fs';

const args = process.argv.slice(2);
const arquivo = args.find(a => !a.startsWith('--'));
const industrial = args.includes('--industrial');
const saidaJson = args.includes('--json');
if (!arquivo) { console.error('Uso: verificar-app.mjs <arquivo.html> [--industrial] [--json]'); process.exit(2); }

const html = readFileSync(arquivo, 'utf8');
const achados = [];
const add = (nivel, regra, msg) => achados.push({ nivel, regra, msg });

// ---- partes do documento ----
const raiz = dirname(resolve(arquivo));
const local = ref => {
  if (!ref || /^(https?:)?\/\//i.test(ref) || ref.startsWith('data:')) return null;
  const f = resolve(raiz, ref.split(/[?#]/)[0]);
  return existsSync(f) ? f : null;
};
const lidos = [], ausentes = [];
const ler = ref => { const f = local(ref); if (!f) { if (ref && !/^(https?:)?\/\//i.test(ref) && !ref.startsWith('data:')) ausentes.push(ref); return ''; } lidos.push(ref); return readFileSync(f, 'utf8'); };
const estilosLigados = [...html.matchAll(/<link\b[^>]*rel\s*=\s*["']?stylesheet[^>]*>/gi)].map(m => (m[0].match(/href\s*=\s*["']([^"']+)["']/i) || [])[1]).map(ler);
const estilos = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).concat(estilosLigados).join('\n');
const ehBiblioteca = ref => /(\.min\.js|\/lib\/|vendor|node_modules)/i.test(ref || '');
const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(m => !/type\s*=\s*["']?(application\/json|importmap|text\/template)/i.test(m[1]))
  .map(m => {
    const src = (m[1].match(/\bsrc\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (src && ehBiblioteca(src)) return null; // biblioteca de terceiros: não auditar
    return { modulo: /type\s*=\s*["']?module/i.test(m[1]), codigo: src ? ler(src) : m[2], origem: src || 'inline' };
  }).filter(x => x && x.codigo);
const js = scripts.map(s => s.codigo).join('\n');
const semComentarioCss = estilos.replace(/\/\*[\s\S]*?\*\//g, '');

// ---- 1. estrutura ----
if (!/<html[^>]*\blang=/i.test(html)) add('erro', 'lang', 'Falta lang no <html>.');
if (!/<meta[^>]*name=["']viewport["']/i.test(html)) add('erro', 'viewport', 'Falta meta viewport.');
if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(html)) add('erro', 'zoom', 'Viewport bloqueia o zoom (user-scalable/maximum-scale). Remova.');
if (!/<title>[^<]+<\/title>/i.test(html)) add('aviso', 'titulo', 'Falta <title>.');

// ---- 2. sintaxe do JavaScript ----
if (scripts.length) {
  const dir = mkdtempSync(join(tmpdir(), 'verapp-'));
  scripts.forEach((s, i) => {
    const f = join(dir, `s${i}.${s.modulo ? 'mjs' : 'js'}`);
    writeFileSync(f, s.codigo);
    const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
    if (r.status !== 0) add('erro', 'sintaxe', `JavaScript de ${s.origem} não compila: ${(r.stderr || '').split('\n').find(l => /Error/.test(l)) || 'erro de sintaxe'}`);
  });
  rmSync(dir, { recursive: true, force: true });
}

if (ausentes.length) add('aviso', 'arquivo-ausente', `Arquivo local citado e não encontrado: ${ausentes.slice(0, 4).join(', ')}.`);
if (lidos.length && !saidaJson) console.log(`(seguiu ${lidos.length} arquivo(s) local(is): ${lidos.slice(0, 6).join(', ')}${lidos.length > 6 ? '…' : ''})`);

// ---- 3. segredos e dependências externas ----
const segredos = [
  [/service_role/i, 'service_role no arquivo do cliente'],
  [/sb_secret_[A-Za-z0-9_-]+/, 'chave secreta do Supabase'],
  [/sk_live_[A-Za-z0-9]+/, 'chave secreta de pagamento'],
  [/AKIA[0-9A-Z]{16}/, 'chave de acesso AWS'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'chave privada'],
  [/(api[_-]?key|secret|senha|password|token)\s*[:=]\s*["'][A-Za-z0-9_\-./+=]{16,}["']/i, 'possível segredo literal'],
];
for (const [re, nome] of segredos) if (re.test(html)) add('erro', 'segredo', `Possível segredo no código: ${nome}. Só chave pública (anon/publishable) pode ir ao navegador.`);
// Dependência = o que o navegador baixa para funcionar (script, CSS, imagem, fonte...). Link de navegação <a href> não conta.
const externos = [...html.matchAll(/<(script|img|iframe|video|audio|source|link|embed|object)\b[^>]*>/gi)]
  .filter(m => m[1].toLowerCase() !== 'link' || /\brel\s*=\s*["']?(stylesheet|preload|modulepreload|icon|shortcut icon|apple-touch-icon|manifest)/i.test(m[0]))
  .map(m => (m[0].match(/\b(?:src|href|data)\s*=\s*["'](https?:\/\/[^"']+)["']/i) || [])[1])
  .filter(u => u && !/^https?:\/\/(www\.)?w3\.org/.test(u));
if (externos.length) add(industrial ? 'erro' : 'aviso', 'externo', `Dependência externa (${externos.slice(0, 3).join(', ')}${externos.length > 3 ? '…' : ''}). Chão de fábrica pode estar sem internet: embuta ou use fallback local.`);
if (/\bimport\s*\(?\s*["']https?:/.test(js)) add(industrial ? 'erro' : 'aviso', 'externo', 'import de URL externa no JavaScript.');

// ---- 4. escala de espaço e tamanho de fonte ----
const ESCALA = new Set([0, 1, 2, 3, 4, 8, 12, 16, 24, 32]);
const foraDaEscala = new Set();
for (const m of semComentarioCss.matchAll(/(?:^|[;{\s])(padding|margin|gap|row-gap|column-gap)(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?\s*:\s*([^;}]+)/g)) {
  const valor = m[2];
  if (/calc\(|clamp\(/.test(valor)) continue;
  for (const p of valor.matchAll(/(-?\d*\.?\d+)px/g)) {
    const n = Math.abs(parseFloat(p[1]));
    if (n > 32) continue; // medidas estruturais
    if (!ESCALA.has(n)) foraDaEscala.add(`${m[1]}:${n}px`);
  }
}
if (foraDaEscala.size) add('aviso', 'escala-espaco', `Espaço fora da escala 4/8/12/16/24/32: ${[...foraDaEscala].slice(0, 8).join(', ')}. Use var(--sp-N).`);

const pequenas = new Set();
for (const m of semComentarioCss.matchAll(/font-size\s*:\s*([\d.]+)(px|rem|em)/g)) {
  const px = m[2] === 'px' ? parseFloat(m[1]) : parseFloat(m[1]) * 16;
  if (px < 12) pequenas.add(`${m[1]}${m[2]}`);
}
for (const m of semComentarioCss.matchAll(/font\s*:\s*[^;}]*?([\d.]+)(px|rem)\s*\//g)) {
  const px = m[2] === 'px' ? parseFloat(m[1]) : parseFloat(m[1]) * 16;
  if (px < 12) pequenas.add(`${m[1]}${m[2]}`);
}
if (pequenas.size) add('erro', 'fonte-pequena', `Texto abaixo de 12 px: ${[...pequenas].join(', ')}.`);

// ---- 5. alvo de toque (heurística: altura fixa em controles) ----
const minAlvo = industrial ? 56 : 44;
const baixos = [];
for (const m of semComentarioCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const seletor = m[1].trim();
  if (!/(^|[\s,.#])(button|\.btn|\.aba|\.chip|select|input|\.seg\s+button|\[role=button\])\b/.test(seletor)) continue;
  const h = m[2].match(/(?:^|;)\s*(?:min-)?height\s*:\s*(\d+(?:\.\d+)?)px/);
  if (h && parseFloat(h[1]) < minAlvo) baixos.push(`${seletor.split(',')[0].trim()} (${h[1]}px)`);
}
if (baixos.length) add('aviso', 'alvo-toque', `Controle com altura fixa abaixo de ${minAlvo}px: ${baixos.slice(0, 5).join('; ')}. Use var(--alvo).`);
if (industrial && !/--alvo/.test(estilos)) add('aviso', 'alvo-token', 'Perfil industrial sem token --alvo: defina alvo de toque (≥ 56 px) em variável.');

// ---- 6. acessibilidade básica ----
if (!/:focus-visible/.test(estilos)) add('erro', 'foco', 'Sem estilo :focus-visible. Foco por teclado precisa ser visível.');
if (/outline\s*:\s*(none|0)\b/.test(semComentarioCss) && !/:focus-visible/.test(estilos)) add('erro', 'foco', 'outline removido sem substituto.');
if (/animation|transition/.test(estilos) && !/prefers-reduced-motion/.test(estilos)) add('aviso', 'movimento', 'Animação sem tratamento de prefers-reduced-motion.');
for (const m of html.matchAll(/<button\b([^>]*)>\s*(<svg[\s\S]*?<\/svg>)\s*<\/button>/gi)) {
  if (!/aria-label|aria-labelledby|title=/.test(m[1])) add('erro', 'botao-sem-nome', 'Botão só com ícone e sem aria-label.');
}
for (const m of html.matchAll(/<img\b([^>]*)>/gi)) if (!/\balt=/.test(m[1])) add('erro', 'img-alt', 'Imagem sem alt.');
if (/<input\b/i.test(html) && !/<label\b|aria-label/.test(html + js)) add('erro', 'label', 'Campo sem <label> ou aria-label.');
if (/placeholder\s*=/.test(html + js) && !/<label\b/.test(html + js)) add('aviso', 'placeholder', 'Placeholder usado no lugar de rótulo.');
if (/(^|[^-\w])(color|fill|stroke)\s*:\s*(red|green|#0f0|#f00)\b/i.test(semComentarioCss)) add('aviso', 'cor-crua', 'Cor crua (red/green). Use tokens do semáforo e acompanhe de texto ou ícone.');

// ---- 7. robustez do JavaScript ----
if (/\b(alert|confirm|prompt)\s*\(/.test(js)) add('aviso', 'dialogo-nativo', 'alert/confirm/prompt: use mensagem na tela e desfazer em vez de diálogo nativo.');
if (/\binnerHTML\b/.test(js) && !/\besc\s*=|function\s+esc\s*\(/.test(js)) add('erro', 'xss', 'innerHTML sem função de escape (esc) definida.');
if (/\.innerHTML\s*=\s*[^;]*\$\{[^}]*\}/.test(js)) {
  const sem = [...js.matchAll(/\.innerHTML\s*=\s*`([^`]*)`/g)].some(m => [...m[1].matchAll(/\$\{([^}]*)\}/g)].some(x => /\.(texto|nome|obs|desc|title|titulo|msg)\b/.test(x[1]) && !/esc\(/.test(x[1])));
  if (sem) add('aviso', 'xss', 'Interpolação de campo de texto em innerHTML sem esc(). Confira cada ${…}.');
}
if (/localStorage|sessionStorage/.test(js) && !/try\s*\{/.test(js)) add('erro', 'storage', 'localStorage sem try/catch: modo privado e cota cheia derrubam o app.');
if (/catch\s*\([^)]*\)\s*\{\s*\}/.test(js)) add('aviso', 'erro-engolido', 'catch vazio engole erro. Mostre ou registre.');
if (/Math\.random\(\)/.test(js) && !/randomUUID/.test(js)) add('aviso', 'id', 'ID com Math.random: prefira crypto.randomUUID().');
if (/100vh/.test(semComentarioCss) && !/100dvh/.test(semComentarioCss)) add('aviso', 'vh', '100vh quebra com a barra do navegador no celular: use 100dvh.');
if (!/schemaVersion|versaoSchema|schema_version/.test(js) && /localStorage|indexedDB/.test(js)) add('aviso', 'versao-dados', 'Dados locais sem schemaVersion: não dá para evoluir nem bloquear base incompatível.');
if (/Number\(|parseFloat\(|parseInt\(/.test(js) && !/isNaN|Number\.isFinite|Number\.isInteger|isFinite/.test(js)) add('aviso', 'numero', 'Conversão de número sem checar NaN/limites.');

// ---- 8. tamanho ----
const kb = Buffer.byteLength(html) / 1024;
if (kb > 500) add('aviso', 'tamanho', `Arquivo com ${kb.toFixed(0)} KB. Acima de 500 KB, considere dividir ou lazy-load.`);

// ---- saída ----
const erros = achados.filter(a => a.nivel === 'erro').length;
if (saidaJson) { console.log(JSON.stringify({ arquivo, kb: +kb.toFixed(1), erros, avisos: achados.length - erros, achados }, null, 2)); }
else {
  console.log(`${arquivo} · ${kb.toFixed(1)} KB · perfil ${industrial ? 'industrial' : 'pessoal'}`);
  if (!achados.length) console.log('Sem achados estáticos. Ainda falta olhar a tela renderizada em 360/390 px.');
  for (const a of achados) console.log(`${a.nivel === 'erro' ? 'ERRO ' : 'aviso'} [${a.regra}] ${a.msg}`);
  console.log(`\n${erros} erro(s), ${achados.length - erros} aviso(s).`);
}
process.exit(erros ? 1 : 0);
