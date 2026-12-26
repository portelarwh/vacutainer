// Fluxo do mapa da Linha 360° na simulação (ROTEIRO-AGENTES, modo D: D2 antes × D5 depois): as pessoas do gerador acham,
// vinculam, separam e movem equipamentos pela tela (cliques, arrasto e digitação reais). O gabarito sai da agenda (tarefasMapa),
// nunca da tela, e é comparado com o linha360-base.json gravado na pasta fictícia. Relógio fixo, dados fictícios, sem internet.
//   node testes/simulacao/fluxo-mapa.cjs [--pessoas 10] [--semente 20261221] [--saida arquivo.json]
//   PLATAFORMA_HTML=/tmp/antes.html node testes/simulacao/fluxo-mapa.cjs --antes   # versão sem o mapa único (ou SIM_ANTES=1)
// Sai com 1 se houver diferença do gabarito (no fim ou após alguma tarefa), tarefa que falhou, "não existe" ou mais de 3 toques para
// achar fora do modo antes, erro de JavaScript ou pedido à internet.
// Perfis: quem grava usa PROC (configurar); o líder usa LIDER (sem configurar) e não pode gravar. Os dois recebem visao "completa",
// porque na visão V1 o perfil comum não vê o mapa.
// Toques: cada clique (também o botão direito e o arrasto), cada texto digitado num campo e cada tecla contam 1. Abrir a página não conta.
// Em toda tarefa a pessoa parte da Linha 360° recém-aberta (Visão da linha, 100%, painel fechado) com a base relida do arquivo.
// Antes, para achar um equipamento: aba Configuração, ler a tabela Ponto × Equipamentos, voltar à Visão da linha e clicar no pino (3).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const { gerar, sorteio, PERFIS } = require('./gerador.cjs'), { cadastroDe, comPessoas } = require('./plataforma.cjs');
const conectar = require('../plataforma/conectar-pasta.cjs'), quadro = require('../plataforma/quadro-pronto.cjs'); const diz = t => process.stdout.write(t + '\n');
const opc = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };

const NOMES = { 1: 'achar e ver onde está', 2: 'vincular sem local', 3: 'separar em ponto próprio', 4: 'mover ponto', 5: 'gravar vínculos sugeridos', 6: 'mover vínculo para outro ponto', 7: 'sem permissão' };
const FUNCAO = { 2: 'escolherEq', 3: 'separarEq', 5: 'gravarSugeridos', 6: 'vinculoAplicar' };   // o que a versão precisa ter para a tarefa existir
const LUGAR = Object.entries(PERFIS).flatMap(([perfil, js]) => js.map(j => perfil + ':' + j));
const PADRAO = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '14', '15', '16', '17', '18'];
// lugares livres da planta (em %): acima e abaixo dos pontos padrão
const LIVRES = [6, 12, 90, 96].flatMap(y => Array.from({ length: 12 }, (_, i) => [6 + 8 * i, y]));
const um = v => Math.round(v * 10) / 10;

/** Tarefas de uma pessoa. Cada uma traz o que precisa existir antes (equipamentos e pontos) e os passos. rnd = sorteio(semente). */
function tarefasMapa(pessoa, rnd) {
  const s = LUGAR.indexOf(pessoa.perfil + ':' + pessoa.jeito), lider = pessoa.perfil === 'lider';
  const ns = lider ? rnd.embaralha([7, 1]) : rnd.embaralha([(s % 6) + 1, rnd.int(1, 6)]);
  const base = String(pessoa.nome).replace(/ \(SIMULADO\)$/, ''), ordem = String(pessoa.id).replace(/\D/g, '');
  return ns.map((n, i) => {
    const pre = `E${ordem}-${i + 1}`, eq = (l, pai) => ({ codigo: pre + l, nome: `Aparelho ${base} ${i + 1}${l} (SIMULADO)`, ...(pai ? { pai } : {}) });
    const T = { n, nome: NOMES[n], pre, equipamentos: [], pontos: [] };
    const E = (l, pai) => { const e = eq(l, pai); T.equipamentos.push(e); return e.codigo; };
    const P = (l, eqs) => { const id = 'pt-' + pre.toLowerCase() + l; T.pontos.push({ id, nome: `Ponto ${base} ${i + 1}${l}`, equipamentos: eqs }); return id; };
    if (n === 1) {
      const variante = rnd.um(['direto', 'filho']), A = E('A'), pa = P('a', [A]);
      T.variante = variante; T.fim = rnd.um(['clique', 'enter']);
      if (variante === 'filho') { const B = E('B', A), pb = P('b', [B]); T.alvo = B; T.ponto = pb; } else { T.alvo = A; T.ponto = pa; }
    }
    if (n === 2) { T.variante = rnd.um(['pino', 'fundo']); T.alvo = E('A'); if (T.variante === 'pino') T.ponto = P('a', []); }
    if (n === 3) { const A = E('A'), B = E('B'); T.ponto = P('a', [A, B]); T.fica = A; T.alvo = B; }
    if (n === 4) { T.alvo = E('A'); T.ponto = P('a', [T.alvo]); }
    if (n === 5) { T.sugeridos = ['A', 'B'].map(l => { const c = E(l), p = P(l.toLowerCase(), null); T.equipamentos.at(-1).pontoLinha360 = p; return [c, p]; }); }
    if (n === 6) { T.alvo = E('A'); T.de = P('a', [T.alvo]); T.outro = rnd.um([null, E('W')]); T.para = P('b', T.outro ? [T.outro] : []); if (!T.outro) T.equipamentos.pop(); }
    if (n === 7) { T.alvo = E('A'); T.ponto = P('a', [E('L')]); }
    return T;
  });
}

/** Dá a cada ponto e clique de fundo um lugar livre; devolve os lugares usados. */
function posicionar(agenda) {
  let i = 0;
  const prox = () => { const l = LIVRES[i++]; if (!l) throw new Error('faltou lugar livre na planta'); return l; };
  for (const t of agenda.flatMap(a => a.tarefas)) { for (const p of t.pontos) [p.x, p.y] = prox(); if (t.n === 2 && t.variante === 'fundo') t.xy = prox(); }
}

// ---------- cenário e gabarito de partida ----------
const INICIO = '<textarea data-vac-source="dados/cenario" spellcheck="false">';
function cenario(html) { const i = html.indexOf(INICIO) + INICIO.length, f = html.indexOf('</textarea>', i); return JSON.parse(html.slice(i, f).replace(/&lt;/g, '<').replace(/&amp;/g, '&')); }
const ARQUIVOS = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
function preparar(pagina, agenda) {
  const d = cenario(pagina), cad = d.bases.cad, linha = d.bases.linha;
  for (const p of cad.perfis) if (p.codigo === 'PROC' || p.codigo === 'LIDER') p.visao = 'completa';
  for (const u of cad.usuarios) if (agenda.some(a => a.p.id === u.codigo)) u.perfil = u.perfil === 'LIDER' ? 'LIDER' : 'PROC';
  const originais = new Map(linha.pontos.map(p => [p.id, p]));
  linha.pontos = PADRAO.map(id => originais.get(id) || { id, equipamentos: [] });
  let numero = 30;
  for (const { tarefas } of agenda) for (const t of tarefas) {
    for (const e of t.equipamentos) cad.equipamentos.push({ tipo: 'equipamento', ativo: true, ...e });
    for (const p of t.pontos) linha.pontos.push({ id: p.id, numero: ++numero, nome: p.nome, x: p.x, y: p.y, fluxo: 'comum', tipo: 'equipamento', ...(p.equipamentos ? { equipamentos: p.equipamentos } : {}) });
  }
  // gabarito: chave do ponto -> { x, y, nome, fluxo, eqs }. Ponto padrão sem posição gravada não tem x, y conferidos.
  const G = { pontos: {}, sugeridos: [] };
  for (const p of linha.pontos) G.pontos[p.id] = { numero: p.numero ?? p.id, ...(p.x != null ? { x: p.x, y: p.y } : {}), nome: p.nome || '', fluxo: p.fluxo || 'comum', eqs: [...(p.equipamentos || [])] };
  for (const { tarefas } of agenda) for (const t of tarefas) if (t.sugeridos) G.sugeridos.push(...t.sugeridos);
  return { bases: d.bases, G };
}
/** O que a tarefa deve deixar gravado (só quando a versão tem a tarefa). */
function aplicar(G, t) {
  const tira = c => { for (const p of Object.values(G.pontos)) p.eqs = p.eqs.filter(x => x !== c); };
  const poe = (c, k) => { tira(c); G.pontos[k].eqs.push(c); };
  const novo = (k, x, y) => { G.pontos[k] = { numero: 1 + Math.max(...Object.values(G.pontos).map(p => +p.numero || 0)), x: um(x), y: um(y), nome: null, fluxo: 'comum', eqs: [], novo: true }; return k; };
  if (t.n === 2) poe(t.alvo, t.variante === 'pino' ? t.ponto : novo('novo:' + t.pre, ...t.xy));
  if (t.n === 3) poe(t.alvo, novo('novo:' + t.pre, G.pontos[t.ponto].x + 2, G.pontos[t.ponto].y + 2));
  if (t.n === 4) G.pontos[t.ponto].x = um(G.pontos[t.ponto].x + 4);
  if (t.n === 5) { for (const [c, p] of G.sugeridos) if (!Object.values(G.pontos).some(q => q.eqs.includes(c))) poe(c, p); G.sugeridos = []; }
  if (t.n === 6) poe(t.alvo, t.para);
}
/** perdido, duplicado, a mais e diferente: vínculos (um ponto por código), pontos, posições, nomes e fluxos. */
function comparar(G, R) {
  const D = [], chave = new Map(), tol = 1.5;
  for (const p of R.pontos) {
    let k = G.pontos[p.id] ? p.id : Object.keys(G.pontos).find(x => G.pontos[x].novo && Math.abs(G.pontos[x].x - p.x) <= tol && Math.abs(G.pontos[x].y - p.y) <= tol && ![...chave.values()].includes(x));
    if (!k) { D.push({ tipo: 'ponto', de: `ponto a mais em ${um(p.x)},${um(p.y)}`, erro: 'a mais', equipamentos: p.equipamentos || [] }); k = `?${um(p.x)},${um(p.y)}`; }
    chave.set(p, k);
  }
  const gravado = new Map(); for (const p of R.pontos) for (const c of p.equipamentos || []) gravado.set(c, [...(gravado.get(c) || []), chave.get(p)]); const esperado = new Map();
  for (const [k, p] of Object.entries(G.pontos)) {
    for (const c of p.eqs) esperado.set(c, k);
    const r = R.pontos.find(x => chave.get(x) === k);
    if (!r) { D.push({ tipo: 'ponto', de: k, erro: 'perdido' }); continue; }
    if (p.x != null && (Math.abs(p.x - r.x) > tol || Math.abs(p.y - r.y) > tol)) D.push({ tipo: 'ponto', de: k, erro: 'diferente', campo: 'posição', gabarito: [p.x, p.y], gravado: [um(r.x), um(r.y)] });
    for (const [campo, g] of [['nome', r.nome || ''], ['fluxo', r.fluxo || 'comum'], ['numero', String(r.numero ?? r.id)]]) { const e = campo === 'numero' ? String(p.numero) : p[campo] ?? `Equipamento ${p.numero}`; if (g !== e) D.push({ tipo: 'ponto', de: k, erro: 'diferente', campo, gabarito: e, gravado: g }); }   // ponto novo: o nome é o padrão do app
  }
  for (const [c, k] of esperado) {
    const L = gravado.get(c);
    if (!L) { D.push({ tipo: 'vinculo', de: c, erro: 'perdido' }); continue; }
    if (L.length > 1) D.push({ tipo: 'vinculo', de: c, erro: 'duplicado', pontos: L });
    else if (L[0] !== k) D.push({ tipo: 'vinculo', de: c, erro: 'diferente', gabarito: k, gravado: L[0] });
  }
  for (const [c, L] of gravado) if (!esperado.has(c)) D.push({ tipo: 'vinculo', de: c, erro: 'a mais', pontos: L });
  return D;
}
const conta = D => ({ perdido: D.filter(d => d.erro === 'perdido').length, duplicado: D.filter(d => d.erro === 'duplicado').length, aMais: D.filter(d => d.erro === 'a mais').length, diferente: D.filter(d => d.erro === 'diferente').length });
/** O export tem de listar exatamente os equipamentos ativos sem ponto próprio nem de um ancestral. */
function semLocalDiferente(G, equipamentos, lista) {
  if (!lista) return [{ tipo: 'export', de: 'semLocal', erro: 'perdido' }]; const cad = new Map(equipamentos.map(e => [String(e.codigo), e])), ligado = new Set(Object.values(G.pontos).flatMap(p => p.eqs)), tem = new Set(lista.map(String));
  const local = (c, vistos = new Set()) => !!c && !vistos.has(c) && (ligado.has(c) || local(cad.get(c)?.pai, vistos.add(c)));
  const devem = new Set([...cad].filter(([c, e]) => e.ativo !== false && e.tipo === 'equipamento' && !local(c)).map(([c]) => c));
  const d = (c, erro) => ({ tipo: 'export', de: c, erro, campo: 'semLocal' }); return [...[...devem].filter(c => !tem.has(c)).map(c => d(c, 'perdido')), ...[...tem].filter(c => !devem.has(c)).map(c => d(c, 'a mais'))];
}
// ---------- a pessoa na tela ----------
const arquivo = pg => pg.evaluate(async () => {
  const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
  return JSON.parse(await (await (await (await raiz.getDirectoryHandle('00. Bases')).getFileHandle('linha360-base.json')).getFile()).text());
});

// a casca reaplica a aba um pouco depois do clique, e a planta e as outras bases redesenham logo após abrir: a pessoa age quando a tela para
const parado = f => f.waitForFunction(() => new Promise(r => {
  let t; const o = new MutationObserver(() => arma()), arma = () => { clearTimeout(t); t = setTimeout(() => { o.disconnect(); r(true); }, 900); }; o.observe(document.querySelector('#main'), { childList: true, subtree: true }); arma();
}), null, { timeout: 30000 });
// Ao receber o foco, a página relê a base e redesenha (kit, vacAoVoltar), o que fecha menu e tabela abertos. Para o resultado não
// depender dessa corrida, a harness põe o foco no módulo (clique neutro no título, sem contar toque) e espera. O efeito é medido à parte.
const focar = async f => { await f.locator('#main h2').first().click(); await parado(f); };
/* o quadro continua: a casca não o refaz por troca de pessoa (o quadro novo é provado em troca-pessoa) */
const entrar = (pg, p) => pg.evaluate(([id, nome]) => { for (const q of document.querySelectorAll('iframe')) q._vacDono = id; const k = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(k + 'vac.userId', id); localStorage.setItem(k + 'vac.user', nome); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 36e5 }));
}, [p.id, p.nome]);
const quieto = f => f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 8000 }).catch(() => {});   // fila parada (sem permissão) estoura o prazo
// Cada tarefa é uma estação nova na pasta compartilhada: conecta, a pessoa entra e abre a Linha 360° (não conta toque).
async function abrirComo(browser, estacao, p) {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }); c.setDefaultTimeout(8000);
  await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { estacao.externos.push(r.request().url()); r.abort(); });
  const pg = await c.newPage(); await pg.clock.setFixedTime(new Date('2026-12-07T08:00:00-03:00'));
  pg.on('pageerror', e => estacao.erros.push(e.message));
  pg.on('dialog', d => { if (estacao.toques) estacao.toques.toques++; d.accept(); });
  await pg.goto(estacao.base);
  await pg.evaluate(async B => {
    const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), dir = await raiz.getDirectoryHandle('00. Bases', { create: true });
    for (const [nome, texto] of B) { const w = await (await dir.getFileHandle(nome, { create: true })).createWritable(); await w.write(texto); await w.close(); }
    window.showDirectoryPicker = async () => raiz;
  }, Object.entries(ARQUIVOS).filter(([id]) => estacao.bases[id]).map(([id, nome]) => [nome, JSON.stringify(estacao.bases[id])]));
  await pg.goto(estacao.base + '#/oee'); await conectar(pg, 'Somente-Ficticio');
  await entrar(pg, p); await pg.evaluate(() => { location.hash = '#/linha'; }); const f = await quadro(pg, 'Módulo Linha 360°');
  await f.waitForFunction(() => window.vacPagina?.pronto() && Store.perm && Store.dir && !Store.saving && Store.baseFound && App.tab === 'mapa', null, { timeout: 60000 });
  await f.locator('#cv [data-pin]').first().waitFor();
  const eu = await f.evaluate(() => [vacUsuario()?.codigo, !!vacLogin.sessao()]);
  if (eu[0] !== p.id || !eu[1]) throw new Error(`a tela não abriu como ${p.id}: ${eu}`); await parado(f); await focar(f); await quieto(f);
  return { c, pg, f };
}

async function pessoaNaTela(pg, f, u) {
  const toque = () => u.toques++, ok = (cond, msg) => { if (!cond) throw new Error(msg); };
  const L = s => typeof s === 'string' ? f.locator(s).first() : s;
  const toca = async (s, o) => { toque(); await L(s).click(o); };
  const escreve = async (s, v) => { toque(); await L(s).fill(v); };
  const aba = async nome => { toque(); await pg.locator('main').getByText(nome, { exact: true }).first().click(); await f.waitForFunction(t => App.tab === t, nome === 'Configuração' ? 'config' : 'mapa'); await parado(f); await focar(f); };
  const avisos = () => f.locator('#toasts .toast').allInnerTexts(); const limpar = () => f.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove()));
  const pino = id => f.locator(`#cv [data-pin="${id}"]`); const numero = id => f.evaluate(i => numeroPonto(P(i)), id);
  // o aviso "Gravado." só vale se o arquivo já tem o vínculo
  const gravado = async (cod, pontoDe) => {
    await f.waitForFunction(() => [...document.querySelectorAll('#toasts .toast')].some(t => /Gravado\./.test(t.textContent)), null, { timeout: 10000 })
      .catch(async () => { throw new Error('sem o aviso "Gravado.": ' + JSON.stringify([await avisos(), await f.evaluate(() => [Store.queue.length, Store.saving, Store.lastErr])])); });
    const b = await arquivo(pg), onde = b.pontos.filter(p => (p.equipamentos || []).includes(cod));
    ok(onde.length === 1 && (!pontoDe || onde[0].id === pontoDe), `aviso "Gravado." com o arquivo mostrando ${cod} em ${onde.map(p => p.id).join(', ') || 'nenhum ponto'}`);
  };
  const ponto = async (xy, opcoes) => {   // posição em % da planta -> posição em pixels dentro dela
    const cv = f.locator('#cv'); await cv.scrollIntoViewIfNeeded(); const r = await cv.boundingBox(); return { ...opcoes, position: { x: r.width * xy[0] / 100, y: r.height * xy[1] / 100 } };
  };
  const arrastar = async (id, xy) => { toque(); await pino(id).dragTo(f.locator('#cv'), { targetPosition: (await ponto(xy)).position, timeout: 3000 }); };
  const linha = id => f.locator(`tr[data-pt="${id}"]`);

  return {
    1: async (t, ctx) => {
      if (ctx.antes) {
        await aba('Configuração');
        const n = await f.evaluate(c => [...document.querySelectorAll('tr[data-pt]')].filter(r => [...r.querySelectorAll('summary .code')].some(x => x.textContent === c)).map(r => r.dataset.pt), t.alvo);
        ok(n.length === 1, `a tabela mostra ${t.alvo} em ${n.length} ponto(s)`);
        await aba('Visão da linha'); await toca(pino(n[0]));
      } else {
        const nome = t.equipamentos.find(e => e.codigo === t.alvo).nome;
        await toca('#eqPainelAbre'); await escreve('#eqBusca', nome);
        await f.locator(`#eqLista [data-eqfoco="${t.alvo}"]`).waitFor();
        if (t.fim === 'enter') { toque(); await f.locator('#eqBusca').press('Enter'); } else await toca(`#eqLista [data-eqfoco="${t.alvo}"]`);
      }
      const estado = await f.evaluate(() => App.sel);
      ok(estado === t.ponto, `selecionado o ponto ${estado}, esperado ${t.ponto}`);
      await pino(t.ponto).waitFor({ state: 'visible' });
      ok(/\bon\b/.test(await pino(t.ponto).getAttribute('class')), 'o pino não está marcado como selecionado');
      ok(await pino(t.ponto).evaluate(b => { const r = b.getBoundingClientRect(), v = b.closest('.l3-vp').getBoundingClientRect(); return r.right > v.left && r.left < v.right && r.bottom > v.top && r.top < v.bottom; }), 'o pino ficou fora da janela da planta');
      return `${t.variante}${ctx.antes ? '' : ', ' + t.fim}`;
    },
    2: async t => {
      await aba('Configuração');
      if (t.variante === 'pino') await toca(pino(t.ponto), { button: 'right' }); else { toque(); await f.locator('#cv').click(await ponto(t.xy, { button: 'right' })); }
      await toca(f.locator('#cfMenu').getByRole('button', { name: t.variante === 'pino' ? 'Adicionar equipamento a este ponto' : 'Adicionar equipamento', exact: true }));
      await escreve('#eqEscolha input[type=search]', t.alvo);
      await limpar(); await toca(`#eqEscolha [data-escod="${t.alvo}"]`);
      await gravado(t.alvo, t.variante === 'pino' ? t.ponto : null);
      return t.variante;
    },
    3: async t => {
      await aba('Configuração'); await toca(pino(t.ponto), { button: 'right' }); await limpar();
      await toca(f.locator('#cfMenu').getByRole('button', { name: `Separar ${t.alvo} num ponto próprio`, exact: true }));
      await gravado(t.alvo);
      await toca('#cfEdit');
      ok(!(await f.evaluate(() => App.edit)), 'o modo de mover continuou ligado');
    },
    4: async t => {
      await aba('Configuração'); await toca('#cfEdit');
      const q = await f.evaluate(id => [P(id).x, P(id).y], t.ponto);
      await arrastar(t.ponto, [q[0] + 4, q[1]]);
      await f.waitForFunction(([id, x]) => Math.abs(P(id).x - x) < 1.5, [t.ponto, q[0] + 4], { timeout: 4000 });
      await toca('#cfEdit');
    },
    5: async () => {
      await aba('Configuração');
      if (!(await f.locator('#cfGravarSug').count())) return 'nada a gravar';
      await limpar(); await toca('#cfGravarSug');
      await f.waitForFunction(() => [...document.querySelectorAll('#toasts .toast')].some(t => /Gravado\./.test(t.textContent)), null, { timeout: 10000 });
      ok(!(await f.locator('#cfGravarSug').count()), 'o botão de gravar sugeridos continuou na tela');
    },
    6: async t => {
      await aba('Configuração'); await toca(linha(t.para).locator('summary'));
      await limpar(); await toca(linha(t.para).locator(`[data-eq][value="${t.alvo}"]`));
      await toca('[data-ptgravar]');
      const esperado = `${t.alvo} saiu do Ponto ${await numero(t.de)} e foi para o Ponto ${await numero(t.para)}.`;
      await gravado(t.alvo, t.para);
      ok((await avisos()).some(x => x.includes(esperado)), `faltou o aviso "${esperado}": ${(await avisos()).join(' | ')}`);
    },
    7: async t => {   // tudo que a pessoa sem permissão consegue tentar pela tela; o gabarito não muda
      const tentou = []; await aba('Configuração');
      await toca(pino(t.ponto), { button: 'right' });
      tentou.push(await f.locator('#cfMenu button').count() ? 'menu do botão direito aberto' : 'sem menu no botão direito'); tentou.push(await f.locator('#cfGravarSug').count() ? 'botão de sugeridos visível' : 'sem botão de sugeridos');
      const q = await f.evaluate(id => [P(id).x, P(id).y], t.ponto);
      if (await f.locator('#cfEdit').isEnabled()) await toca('#cfEdit');
      await arrastar(t.ponto, [q[0] + 4, q[1]]).catch(() => {});
      tentou.push((await f.evaluate(id => P(id).x, t.ponto)) === q[0] ? 'arrasto não moveu' : 'arrasto moveu o ponto'); await toca(linha(t.ponto).locator('summary'));
      const caixa = linha(t.ponto).locator(`[data-eq][value="${t.alvo}"]`);   // caixa desabilitada também é recusa certa
      if (await caixa.isEnabled()) await toca(caixa); else tentou.push('caixas desabilitadas');
      if (await f.locator('[data-ptgravar]').first().isEnabled()) { await toca('[data-ptgravar]'); tentou.push('"Salvar alterações" habilitado'); }
      else tentou.push('"Salvar alterações" desabilitado');
      return tentou.join(', ');
    },
  };
}

// antes = true só para a versão sem o mapa único (D2): libera "não existe"; no depois, "não existe" reprova
async function rodar({ pessoas = 10, semente = 20261221, arquivoHtml, antes: modoAntes = false } = {}) {
  const alvo = arquivoHtml || process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html');
  const html = fs.readFileSync(alvo, 'utf8');
  const S = gerar({ semente, pessoas, cad: cadastroDe(html) }), R = sorteio(S.semente), pagina = comPessoas(html, S.pessoas);
  const agenda = S.pessoas.map(p => ({ p, tarefas: tarefasMapa(p, R) })); posicionar(agenda);
  const { bases, G } = preparar(pagina, agenda);
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.split('?')[0] === '/' ? html : ''); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); let browser; const erros = [], externos = [], porPessoa = [];
  try {
    browser = await chromium.launch(require('../plataforma/chromium.cjs')()); const estacao = { base: `http://127.0.0.1:${srv.address().port}/`, bases, erros, externos, toques: null };
    let gravado = bases.linha;   // o linha360-base.json da pasta compartilhada: passa de uma estação para a outra
    const guardar = async pg => { gravado = await arquivo(pg); estacao.bases = { ...bases, linha: gravado }; }; const conferir = () => comparar(G, { pontos: gravado.pontos });
    const escritor = agenda.find(a => a.p.perfil !== 'lider').p;
    let ant = conferir(); if (ant.length) porPessoa.push({ id: 'partida', perfil: '-', tarefas: [], ...conta(ant), diferencas: ant });
    let ctrlK = null, menuFica = null;
    {   // medidas à parte (não reprovam)
      const { c, pg, f } = await abrirComo(browser, estacao, escritor);
      // aba clicada na casca e, em seguida, botão direito no pino: o menu continua aberto?
      await f.waitForTimeout(2000);   // o kit ignora foco repetido em menos de 1,5 s
      await pg.locator('main').getByText('Configuração', { exact: true }).first().click(); await f.waitForFunction(() => App.tab === 'config'); await parado(f);
      await pg.clock.setFixedTime(new Date('2026-12-07T08:01:00-03:00'));   // com o relógio parado o kit nunca repetiria o aviso de foco
      await f.locator('#cv [data-pin="1"]').click({ button: 'right' }); await f.waitForTimeout(2500);
      menuFica = (await f.locator('#cfMenu').count()) === 1;
      // o Ctrl K da plataforma leva a um equipamento?
      const e = agenda.flatMap(a => a.tarefas).find(t => t.n === 1), nome = e.equipamentos.find(x => x.codigo === e.alvo).nome;
      await pg.keyboard.press('Control+k');
      await pg.getByRole('dialog').locator('input').first().fill(nome); await pg.waitForTimeout(600);
      ctrlK = (await pg.getByRole('dialog').innerText()).includes(e.alvo) || (await f.locator('.vbusca').count()) > 0;
      await c.close();
    }
    for (const { p, tarefas } of agenda) { const linhas = [];
      for (const t of tarefas) {
        const { c, pg, f } = await abrirComo(browser, estacao, p), u = { toques: 0 }; let resultado, obs = '';
        try {
          const semFuncao = FUNCAO[t.n] && !(await f.evaluate(n => eval('typeof ' + n) === 'function', FUNCAO[t.n]));
          if (semFuncao) resultado = 'não existe';
          else {
            estacao.toques = u; const tela = await pessoaNaTela(pg, f, u);
            aplicar(G, t);   // o esperado não muda se a tela falhar
            const r = await tela[t.n](t, { antes: modoAntes }); if (r) obs = r;
            resultado = t.n === 7 ? 'recusado' : 'ok';
          }
        } catch (e) { resultado = 'falhou'; obs = String(e.message || e).split('\n')[0]; }
        estacao.toques = null;
        await quieto(f);
        if (t.n === 7) {   // o que a tentativa deixou na fila não pode entrar na base quando quem tem permissão sincroniza a mesma estação
          const fila = await f.evaluate(() => Store.queue.length);
          await entrar(pg, escritor); await pg.getByRole('button', { name: 'Sincronizar' }).first().click(); await f.waitForTimeout(1500); await quieto(f);
          const sobra = await f.evaluate(() => Store.queue.length);
          obs += `, na fila depois da tentativa: ${fila}, depois de Sincronizar: ${sobra}`; if (sobra) resultado = 'falhou';
        }
        await guardar(pg); await c.close();
        const D = conferir(), novas = D.filter(d => !ant.some(a => JSON.stringify(a) === JSON.stringify(d))); ant = D;
        if (t.n === 7 && novas.length) { resultado = 'falhou'; obs += `, gravado com autor ${[...new Set(gravado.auditoria.filter(x => x.ref === t.ponto).map(x => x.por))].join(' e ')}`; }
        linhas.push({ n: t.n, tarefa: t.nome, resultado, toques: u.toques, ...(obs ? { obs } : {}), ...(novas.length ? { diferencas: novas } : {}) });
      }
      porPessoa.push({ id: p.id, perfil: p.perfil, jeito: p.jeito, tarefas: linhas, ...conta(linhas.flatMap(l => l.diferencas || [])), diferencas: linhas.flatMap(l => l.diferencas || []) });
    }
    // conferência final: o arquivo, como uma estação nova o leria, e o export da Linha 360° nele
    const diferencas = conferir(), ex = gravado.exports;
    for (const p of gravado.pontos.filter(x => Array.isArray(x.equipamentos))) {
      const e = ex && ex.pontos.find(x => x.id === p.id);
      if (!e || JSON.stringify([...e.equipamentos].sort()) !== JSON.stringify([...p.equipamentos].sort())) diferencas.push({ tipo: 'export', de: p.id, erro: 'diferente', gabarito: p.equipamentos, gravado: e ? e.equipamentos : null });
    }
    if (!modoAntes || ex?.semLocal) diferencas.push(...semLocalDiferente(G, bases.cad.equipamentos, ex?.semLocal));   // a main não exporta semLocal
    const T = porPessoa.flatMap(x => x.tarefas), feitas = T.filter(t => t.resultado !== 'não existe'), achar = feitas.filter(t => t.n === 1 && t.resultado === 'ok');
    const media = L => L.length ? +(L.reduce((s, t) => s + t.toques, 0) / L.length).toFixed(1) : 0;
    const resumo = { modo: modoAntes ? 'antes' : 'depois', versao: path.basename(alvo), semente, pessoas: S.pessoas.length, tarefas: T.length, feitas: feitas.length,
      naoExiste: T.length - feitas.length, ok: feitas.filter(t => t.resultado === 'ok').length, falhou: feitas.filter(t => t.resultado === 'falhou').length,
      recusasCertas: `${feitas.filter(t => t.n === 7 && t.resultado === 'recusado').length}/${feitas.filter(t => t.n === 7).length}`,
      toquesAchar: { media: media(achar), maximo: achar.length ? Math.max(...achar.map(t => t.toques)) : 0 }, toquesMedios: media(feitas), ctrlKAchaEquipamento: ctrlK, menuSobreviveAoPrimeiroBotaoDireito: menuFica,
      porTarefa: Object.fromEntries(Object.keys(NOMES).map(n => [n + ' ' + NOMES[n], T.filter(t => t.n === +n).map(t => t.resultado + ' (' + t.toques + ')').join(', ')])),
      ...conta(diferencas), erros, externos };
    return { porPessoa, resumo, diferencas, agenda: agenda.map(a => ({ id: a.p.id, tarefas: a.tarefas })) };
  } finally { if (browser) await browser.close(); srv.close(); }
}

if (require.main === module) rodar({ pessoas: +opc('pessoas', 10), semente: +opc('semente', 20261221), antes: process.argv.includes('--antes') || process.env.SIM_ANTES === '1' }).then(r => {
  const z = r.resumo; diz(`${z.versao} · modo ${z.modo} · semente ${z.semente} · ${z.pessoas} pessoas`);
  for (const p of r.porPessoa) diz(`${p.id} ${p.perfil}: ${p.tarefas.map(t => `${t.n} ${t.resultado} (${t.toques})${t.obs && t.resultado === 'falhou' ? ' [' + t.obs + ']' : ''}`).join(' · ')}` +
    ` | perdido ${p.perdido} duplicado ${p.duplicado} a mais ${p.aMais} diferente ${p.diferente}`);
  diz(`tarefas ${z.tarefas} · feitas ${z.feitas} · não existe ${z.naoExiste} · ok ${z.ok} · falhou ${z.falhou} · recusas certas ${z.recusasCertas} · toques para achar ${z.toquesAchar.media} (máx. ${z.toquesAchar.maximo})`);
  diz(`dados: perdido ${z.perdido} · duplicado ${z.duplicado} · a mais ${z.aMais} · diferente ${z.diferente}`);
  for (const d of r.diferencas) diz('DIFERENTE ' + JSON.stringify(d)); for (const e of z.erros) diz('ERRO ' + e); for (const e of z.externos) diz('PEDIDO À INTERNET ' + e);
  if (opc('saida')) fs.writeFileSync(opc('saida'), JSON.stringify(r, null, 1));
  const meio = r.porPessoa.reduce((s, p) => s + p.diferencas.length, 0), muitos = z.modo === 'depois' && z.toquesAchar.maximo > 3;   // 3 = toques para achar no antes
  const P = [[r.diferencas.length, 'diferença(s) do gabarito no fim'], [meio, 'diferença(s) após alguma tarefa'], [muitos ? z.toquesAchar.maximo : 0, 'toques para achar (máximo 3)'], [z.falhou, 'tarefa(s) que falharam'], [z.modo === 'antes' ? 0 : z.naoExiste, 'tarefa(s) "não existe" fora do modo antes (use --antes)'],
    [z.erros.length, 'erro(s) de JavaScript'], [z.externos.length, 'pedido(s) à internet']].filter(([k]) => k);
  diz(P.length ? 'REPROVADO: ' + P.map(([k, t]) => k + ' ' + t).join(' · ') : 'ok: nenhuma tarefa falhou e o que foi gravado bate com o gabarito'); process.exitCode = P.length ? 1 : 0;
}).catch(e => { process.stderr.write((e.stack || e) + '\n'); process.exit(2); });

module.exports = { tarefasMapa, rodar, comparar };
