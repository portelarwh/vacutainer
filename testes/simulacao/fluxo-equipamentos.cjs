// Fluxo de equipamentos da simulação (ROTEIRO-AGENTES, modo D: D2 antes × D5 depois): as pessoas do gerador usam a
// Administração › Cadastros › Equipamentos pela tela (cliques e digitação reais), e o que ficou gravado é comparado com o gabarito.
// O gabarito sai da agenda (tarefasEquipamentos), nunca da tela. Demonstração, dados fictícios, relógio fixo, sem internet.
//   node testes/simulacao/fluxo-equipamentos.cjs [--pessoas 10] [--semente 20261221] [--saida arquivo.json]
//   PLATAFORMA_HTML=/tmp/antes.html node testes/simulacao/fluxo-equipamentos.cjs --antes   # versão sem árvore (ou SIM_ANTES=1)
// Depende de gerador.cjs e plataforma.cjs, que vêm do PR #350: sem ele, não roda neste ramo.
// Sai com 1 se houver diferença do gabarito, tarefa que falhou, "não existe" fora do modo antes, erro de JavaScript ou pedido à internet.
// Limite: só o ADM grava cadastro, então cada pessoa age com a sessão da demonstração (ADM), numa tela de computador.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const { gerar, sorteio, PERFIS } = require('./gerador.cjs'), { cadastroDe, comPessoas } = require('./plataforma.cjs');
const diz = t => process.stdout.write(t + '\n');
const opc = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };

const NOMES = { 1: 'cadastrar pai', 2: '+ filho', 3: '+ componente', 4: 'busca na árvore', 5: 'desativar pai com filhos', 6: 'substituir código do pai',
  7: 'ciclo', 8: 'pai de si mesmo', 9: 'pai inativo', 10: 'LINHA como pai', 11: 'código repetido', 12: 'sair sem salvar' };
const ERRO = new Set([7, 8, 9, 10, 11, 12]);   // de propósito: a tela deve recusar
// recusa certa = opção ausente no campo pai (7 a 10) ou a mensagem da regra certa; outra mensagem não conta
const RECUSA = { 7: 'opção ausente|forma um ciclo', 8: 'opção ausente|não pode ser pai de si mesmo', 9: 'opção ausente|está desativado', 10: 'opção ausente|a linha não pode ser pai',
  11: 'já existe em Equipamentos', 12: 'pediu para descartar' };

// Cada jeito do gerador vale um lugar de 0 a 9; o lugar dá as tarefas fixas (as 12 aparecem a cada 10 pessoas).
// Como a semente decide quem recebe qual jeito, ela decide quem faz qual tarefa; rnd sorteia uma tarefa a mais e os detalhes.
const LUGAR = Object.entries(PERFIS).flatMap(([perfil, js]) => js.map(j => perfil + ':' + j));
const eq = (codigo, nome, x = {}) => ({ codigo, nome, tipo: 'equipamento', pai: null, ativo: true, substitui: null, substituidoPor: null, ...x });

/** Tarefas de uma pessoa: passos pela tela e o gabarito (o que deve ficar gravado). rnd = sorteio(semente). */
function tarefasEquipamentos(pessoa, rnd) {
  let s = LUGAR.indexOf(pessoa.perfil + ':' + pessoa.jeito); if (s < 0) s = (parseInt(String(pessoa.id).replace(/\D/g, ''), 10) - 1) % 10;
  const ns = rnd.embaralha([s + 1, ...(s < 2 ? [s + 11] : []), rnd.int(1, 12)]), base = String(pessoa.nome).replace(/ \(SIMULADO\)$/, '');
  return ns.map((n, i) => {
    const j = i + 1, c = `${pessoa.id}-${j}`, nm = t => `${t} ${base} #${j} (SIMULADO)`, P = eq(c + 'P', nm('Área'));
    const filhos = k => Array.from({ length: k }, (_, x) => eq(`${c}F${x + 1}`, nm('Subitem ' + (x + 1)), { pai: P.codigo }));
    const T = { n, nome: NOMES[n], precisa: [1, 11, 12].includes(n) ? null : 'arvore', espera: ERRO.has(n) ? 'recusado' : 'ok', ...(RECUSA[n] ? { recusa: RECUSA[n] } : {}), passos: [], gabarito: { equipamentos: [], componentes: [] } };
    const novo = e => T.passos.push({ acao: 'novo', ...e }), G = T.gabarito.equipamentos;
    if (n <= 6) novo(P);
    if (n === 1) G.push(P);
    if (n === 2 || n === 4) { const [F] = filhos(1); T.passos.push({ acao: 'filho', de: P.codigo, ...F }); G.push(P, F);
      if (n === 4) T.passos.push({ acao: 'busca', termo: rnd.um([F.nome, F.codigo]), acha: F.codigo, ancestrais: [P.codigo] }); }
    if (n === 3) { const C = { codigo: P.codigo + '-C01', equipamento: P.codigo, nome: nm('Componente'), ativo: true };
      T.passos.push({ acao: 'componente', de: P.codigo, ...C }); G.push(P); T.gabarito.componentes.push(C); }
    if (n === 5 || n === 6) {
      const F = filhos(rnd.int(1, 2)); F.forEach(x => T.passos.push({ acao: 'filho', de: P.codigo, ...x }));
      if (n === 5) { T.passos.push({ acao: 'inativar', codigo: P.codigo, filhos: F.map(x => x.codigo) }); G.push({ ...P, ativo: false }, ...F); }
      else { const Q = c + 'Q'; T.passos.push({ acao: 'substituir', codigo: P.codigo, novo: Q, filhos: F.map(x => x.codigo) });
        G.push({ ...P, ativo: false, substituidoPor: Q }, eq(Q, P.nome, { substitui: P.codigo }), ...F); }   // nada é reapontado: os filhos seguem com o pai antigo
    }
    const A = eq(c + 'A', nm('Item')), N = { codigo: c + 'N', nome: nm('Novo') };
    if (n === 7) { const B = eq(c + 'B', nm('Item B'), { pai: A.codigo }); novo(A); novo(B); T.passos.push({ acao: 'tentaPai', codigo: A.codigo, pai: B.codigo }); G.push(A, B); }
    if (n === 8) { novo(A); T.passos.push({ acao: 'tentaPai', codigo: A.codigo, pai: A.codigo }); G.push(A); }
    if (n === 9) { novo(A); T.passos.push({ acao: 'inativar', codigo: A.codigo, filhos: [] }, { acao: 'tentaPai', novo: N, pai: A.codigo }); G.push({ ...A, ativo: false }); }
    if (n === 10) { const L = eq(c + 'L', nm('Linha'), { tipo: 'linha' }); novo(L); T.passos.push({ acao: 'tentaPai', novo: N, pai: L.codigo }); G.push(L); }
    if (n === 11) { novo(A); T.passos.push({ acao: 'repetir', codigo: A.codigo, nome: nm('Outro') }); G.push(A); }
    if (n === 12) { if (rnd.um(['novo', 'edição']) === 'novo') T.passos.push({ acao: 'sairSemSalvar', novo: N });
      else { novo(A); T.passos.push({ acao: 'sairSemSalvar', codigo: A.codigo, nome: nm('Mudado') }); G.push(A); } }
    return T;
  });
}

// ---------- a pessoa na tela ----------
function mao(f, u) {   // toda ação da pessoa passa por aqui: é o que conta os toques
  const L = s => typeof s === 'string' ? f.locator(s).first() : s;
  return {
    toca: async s => { u.toques++; await L(s).click(); },
    escreve: async (s, v) => { u.toques++; await L(s).fill(String(v)); },
    escolhe: async (s, v) => { u.toques++; await L(s).selectOption(v, { timeout: 1500 }); },   // opção que não existe: a tela não deixa
  };
}
const fichaAberta = f => f.evaluate(() => typeof Ficha !== 'undefined' && Ficha.aberta());
const erroFicha = async f => ((await f.locator('#fErr').textContent().catch(() => '')) || '').trim();

async function pessoaNaTela(f, u, ctx) {
  const m = mao(f, u), naArvore = async () => (await f.locator('[data-arv-no]').count()) > 0;
  const irEquip = async () => { if (!/equipamento$/.test((await f.locator('#cadNovo').textContent().catch(() => '')) || '')) await m.toca('button[data-sec="equipamentos"]'); await f.locator('#cadNovo').waitFor(); };
  const vista = async v => { const b = f.locator('#cadVista button', { hasText: v }); if (!/\bon\b/.test(await b.getAttribute('class') || '')) await m.toca(b); };
  const busca = async v => { if ((await f.locator('#cadQ').inputValue()) === v) return; await m.escreve('#cadQ', v); await f.waitForTimeout(400); };
  const fechar = async () => { await m.toca('#coreModal .x'); await f.waitForFunction(() => !Ficha.aberta()); };
  const ficha = async () => { await f.locator('#fBox input[data-p="codigo"]').waitFor(); };
  const salvar = async () => {   // Criar/Salvar e esperar: erro na ficha ou gravado
    await m.toca('#fSalvar');
    await f.waitForFunction(() => (document.querySelector('#fErr') || {}).textContent || !/^Nov[oa] /.test((document.querySelector('#fBox h2') || {}).textContent || ''), null, { timeout: 4000 }).catch(() => {});
    return erroFicha(f);
  };
  const abrir = async cod => {   // procura pelo código e abre a ficha (na árvore pelo nome, na lista pela linha)
    await busca(cod); const alvo = (await naArvore()) ? f.locator(`[data-arv-no="${cod}"] [data-arv-ficha]`) : f.locator(`tr[data-cod="${cod}"]`);
    await m.toca(alvo); await ficha();
  };
  const sair = async () => { await fechar(); await busca(''); };
  const preenche = async e => { await m.escreve('#fBox input[data-p="codigo"]', e.codigo); await m.escreve('#fBox input[data-p="nome"]', e.nome); };
  const ok = (cond, msg) => { if (!cond) throw new Error(msg); };

  return {
    irEquip, temArvore: async () => (await f.locator('#cadVista button', { hasText: 'Árvore' }).count()) > 0,
    async novo(p) { await m.toca('#cadNovo'); await ficha(); await preenche(p);
      if (p.tipo !== 'equipamento') await m.escolhe('#fBox select[data-p="tipo"]', p.tipo);
      if (p.pai) await m.escolhe('#fBox select[data-p="pai"]', p.pai);
      const e = await salvar(); ok(!e, `criar ${p.codigo}: ${e}`); await fechar(); },
    async filho(p) { await vista('Árvore'); await busca(''); await m.toca(`[data-arv-filho="${p.de}"]`); await ficha();
      ok(await f.locator('#fBox select[data-p="pai"]').inputValue() === p.de, '+ filho não preencheu o pai ' + p.de);
      await preenche(p); const e = await salvar(); ok(!e, `criar ${p.codigo}: ${e}`); await fechar(); },
    async componente(p) { await vista('Árvore'); await busca(''); await m.toca(`[data-arv-comp="${p.de}"]`); await ficha();
      ok(await f.locator('#fBox select[data-p="equipamento"]').inputValue() === p.de, '+ componente não preencheu o equipamento ' + p.de);
      await m.escreve('#fBox input[data-p="nome"]', p.nome); const e = await salvar(); ok(!e, `criar ${p.codigo}: ${e}`); await fechar(); await irEquip(); },
    async busca(p) { await vista('Árvore'); await busca(p.termo);
      const vis = async c => f.locator(`[data-arv-no="${c}"]`).isVisible();
      const achou = await vis(p.acha), pais = await Promise.all(p.ancestrais.map(vis)); await busca('');
      ok(achou && pais.every(Boolean), `busca "${p.termo}": achou ${achou}, ancestrais ${pais}`); },
    async inativar(p) { await abrir(p.codigo); await m.escreve('#fMot', 'simulação'); const d0 = ctx.dialogos.length; await m.toca('#fInat');
      await f.locator('#fBox .pill', { hasText: 'inativo' }).waitFor({ timeout: 4000 }).catch(() => {});
      const conf = ctx.dialogos.slice(d0).find(x => x.includes('é pai de')) || ''; await sair();
      ok(!p.filhos.length || p.filhos.every(c => conf.includes(c)), 'a confirmação não listou os filhos: ' + (conf || 'sem confirmação')); },
    async substituir(p) { await abrir(p.codigo); await m.escreve('#fMot', 'simulação'); const d0 = ctx.dialogos.length; ctx.prompt = p.novo; await m.toca('#fSubst');
      await f.waitForFunction(c => Ficha.cod === c, p.novo, { timeout: 4000 }).catch(() => {}); ctx.prompt = null;
      const conf = ctx.dialogos.slice(d0).find(x => x.startsWith('Criar ' + p.novo)) || ''; await sair();
      ok(p.filhos.every(c => conf.includes(c)) && conf.includes('é pai de'), 'a confirmação não listou os filhos: ' + (conf || 'sem confirmação')); },
    async tentaPai(p) {   // erro de propósito: recusado se a opção não aparece ou se a ficha mostra erro ao salvar
      if (p.novo) { await m.toca('#cadNovo'); await ficha(); await preenche(p.novo); } else await abrir(p.codigo);
      let recusa = ''; const sel = f.locator('#fBox select[data-p="pai"]'); ok(await sel.count(), 'a ficha não tem o campo Equipamento pai');
      try { await m.escolhe(sel, p.pai); } catch (e) {
        const [tem, outras] = await sel.evaluate((s, v) => [[...s.options].some(o => o.value === v), [...s.options].filter(o => o.value).length], p.pai);
        if (tem) throw e; ok(outras > 0, 'o campo Equipamento pai está sem opções'); recusa = `opção ausente (${outras} outras no campo)`; }
      if (!recusa) recusa = await salvar();
      if (p.novo && await f.locator('#fCanc').count() && /^Novo /.test(await f.locator('#fBox h2').textContent())) { await m.toca('#fCanc'); await f.waitForFunction(() => !Ficha.aberta()); }
      else await fechar();
      await busca(''); return recusa ? 'recusado: ' + recusa : 'aceito'; },
    async repetir(p) { await m.toca('#cadNovo'); await ficha(); await preenche(p); const e = await salvar();
      if (/^Novo /.test(await f.locator('#fBox h2').textContent())) { await m.toca('#fCanc'); await f.waitForFunction(() => !Ficha.aberta()); } else await fechar();
      return e ? 'recusado: ' + e : 'aceito'; },
    async sairSemSalvar(p) { const d0 = ctx.dialogos.length;
      if (p.novo) { await m.toca('#cadNovo'); await ficha(); await preenche(p.novo); } else { await abrir(p.codigo); await m.escreve('#fBox input[data-p="nome"]', p.nome); }
      await fechar(); await busca('');
      return ctx.dialogos.slice(d0).some(x => x.startsWith('Descartar')) ? 'recusado: pediu para descartar' : 'aceito sem perguntar'; },
  };
}

// ---------- gabarito × gravado ----------
const INICIO = '<textarea data-vac-source="dados/cenario" spellcheck="false">';
function cenarioCad(html) { const i = html.indexOf(INICIO) + INICIO.length, f = html.indexOf('</textarea>', i); return JSON.parse(html.slice(i, f).replace(/&lt;/g, '<').replace(/&amp;/g, '&')).bases.cad; }
const pegaEq = e => ({ codigo: String(e.codigo), nome: e.nome, tipo: e.tipo || 'equipamento', pai: e.pai ?? null, ativo: e.ativo !== false, substitui: e.substitui ?? null, substituidoPor: e.substituidoPor ?? null });
const pegaComp = c => ({ codigo: String(c.codigo), equipamento: c.equipamento, nome: c.nome, ativo: c.ativo !== false });
const ler = async f => { await f.waitForFunction(() => !Cad.gravando && !Cad.fila.length, null, { timeout: 8000 }).catch(() => {});
  return f.evaluate(() => ({ equipamentos: Cad.D.equipamentos, componentes: Cad.D.componentes || [] })); };

/** perdido, duplicado, a mais e diferente (campo a campo, incluindo pai e ativo). */
function comparar(G, R) {
  const D = [];
  for (const [tipo, pega] of [['equipamentos', pegaEq], ['componentes', pegaComp]]) {
    const esp = new Map(G[tipo].map(x => [x.codigo, pega(x)])), gr = R[tipo].map(pega);
    for (const [c, e] of esp) {
      const A = gr.filter(x => x.codigo === c);
      if (!A.length) { D.push({ tipo, de: c, erro: 'perdido' }); continue; }
      if (A.length > 1) D.push({ tipo, de: c, erro: 'duplicado', vezes: A.length });
      for (const k of Object.keys(e)) if (JSON.stringify(e[k]) !== JSON.stringify(A[0][k])) D.push({ tipo, de: c, erro: 'diferente', campo: k, gabarito: e[k], gravado: A[0][k] });
    }
    for (const a of gr) if (!esp.has(a.codigo)) D.push({ tipo, de: a.codigo, erro: 'a mais' });
  }
  return D;
}
const conta = D => ({ perdido: D.filter(d => d.erro === 'perdido').length, duplicado: D.filter(d => d.erro === 'duplicado').length, aMais: D.filter(d => d.erro === 'a mais').length, diferente: D.filter(d => d.erro === 'diferente').length });

// antes = true só para a versão sem árvore (D2): libera "não existe"; no depois, "não existe" reprova
async function rodar({ pessoas = 10, semente = 20261221, arquivoHtml, antes: modoAntes = false } = {}) {
  const html = fs.readFileSync(arquivoHtml || process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'), 'utf8');
  const S = gerar({ semente, pessoas, cad: cadastroDe(html) }), R = sorteio(S.semente), pagina = comPessoas(html, S.pessoas);
  const agenda = S.pessoas.map(p => ({ p, tarefas: tarefasEquipamentos(p, R) }));
  const cad = cenarioCad(html), G = { equipamentos: cad.equipamentos.slice(), componentes: (cad.componentes || []).slice() };   // ponto de partida: o cenário, não a tela
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.split('?')[0] === '/' ? pagina : ''); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); let browser; const erros = [], externos = [], porPessoa = [];
  try {
    browser = await chromium.launch(require('../plataforma/chromium.cjs')());
    const c = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }); c.setDefaultTimeout(8000);
    await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    const pg = await c.newPage(), ctx = { dialogos: [], prompt: null, u: null }; await pg.clock.setFixedTime(new Date('2026-12-07T08:00:00-03:00'));
    pg.on('pageerror', e => erros.push(e.message));
    pg.on('dialog', d => { if (ctx.u) ctx.u.toques++; ctx.dialogos.push(d.message()); d.accept(d.type() === 'prompt' ? ctx.prompt || '' : undefined); });   // a pessoa responde sim a tudo
    await pg.goto(`http://127.0.0.1:${srv.address().port}/?demo=1#/portal`);
    const f = await (await pg.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof Ficha !== 'undefined', null, { timeout: 60000 });
    let antes = comparar(G, await ler(f)); if (antes.length) porPessoa.push({ id: 'partida', perfil: '-', tarefas: [], ...conta(antes), diferencas: antes });
    for (const { p, tarefas } of agenda) {
      const linhas = [];
      for (const t of tarefas) {
        const u = { toques: 0 }; ctx.u = u; const tela = await pessoaNaTela(f, u, ctx); let resultado, obs = '';
        try {
          await tela.irEquip();
          if (t.precisa === 'arvore' && !(await tela.temArvore())) { resultado = 'não existe'; u.toques = 0; }
          else {
            for (const ps of t.passos) { const r = await tela[ps.acao](ps); if (typeof r === 'string') obs = r; }
            resultado = t.espera === 'recusado' ? (obs.startsWith('recusado') && new RegExp(t.recusa).test(obs) ? 'recusado' : 'falhou') : 'ok';
            G.equipamentos.push(...t.gabarito.equipamentos); G.componentes.push(...t.gabarito.componentes);
          }
        } catch (e) {
          resultado = 'falhou'; obs = String(e.message || e).split('\n')[0];
          G.equipamentos.push(...t.gabarito.equipamentos); G.componentes.push(...t.gabarito.componentes);   // o esperado não muda porque a tela falhou
          if (await fichaAberta(f)) await f.locator('#coreModal .x').click().catch(() => {});
        }
        ctx.u = null; linhas.push({ n: t.n, tarefa: t.nome, resultado, toques: u.toques, ...(obs ? { obs } : {}) });
      }
      const D = comparar(G, await ler(f)), novas = D.filter(d => !antes.some(a => JSON.stringify(a) === JSON.stringify(d))); antes = D;
      porPessoa.push({ id: p.id, perfil: p.perfil, jeito: p.jeito, tarefas: linhas, ...conta(novas), diferencas: novas });
    }
    const fim = comparar(G, await ler(f)), T = porPessoa.flatMap(x => x.tarefas), feitas = T.filter(t => t.resultado !== 'não existe'), erroP = feitas.filter(t => ERRO.has(t.n));
    const resumo = { modo: modoAntes ? 'antes' : 'depois', versao: path.basename(arquivoHtml || process.env.PLATAFORMA_HTML || 'Plataforma.html'), semente, pessoas: S.pessoas.length, tarefas: T.length, feitas: feitas.length,
      naoExiste: T.length - feitas.length, ok: feitas.filter(t => t.resultado === 'ok').length, falhou: feitas.filter(t => t.resultado === 'falhou').length,
      toquesMedios: feitas.length ? +(feitas.reduce((s, t) => s + t.toques, 0) / feitas.length).toFixed(1) : 0, recusasCertas: `${erroP.filter(t => t.resultado === 'recusado').length}/${erroP.length}`,
      porTarefa: Object.fromEntries(Object.keys(NOMES).map(n => [n + ' ' + NOMES[n], T.filter(t => t.n === +n).map(t => t.resultado + ' (' + t.toques + ')').join(', ')])),
      ...conta(fim), erros, externos };
    return { porPessoa, resumo, diferencas: fim, agenda: agenda.map(a => ({ id: a.p.id, tarefas: a.tarefas })) };
  } finally { if (browser) await browser.close(); srv.close(); }
}

if (require.main === module) rodar({ pessoas: +opc('pessoas', 10), semente: +opc('semente', 20261221), antes: process.argv.includes('--antes') || process.env.SIM_ANTES === '1' }).then(r => {
  const z = r.resumo; diz(`${z.versao} · modo ${z.modo} · semente ${z.semente} · ${z.pessoas} pessoas`);
  for (const p of r.porPessoa) diz(`${p.id} ${p.perfil}: ${p.tarefas.map(t => `${t.n} ${t.resultado} (${t.toques})${t.obs && t.resultado === 'falhou' ? ' [' + t.obs + ']' : ''}`).join(' · ')}` +
    ` | perdido ${p.perdido} duplicado ${p.duplicado} a mais ${p.aMais} diferente ${p.diferente}`);
  diz(`tarefas ${z.tarefas} · feitas ${z.feitas} · não existe ${z.naoExiste} · ok ${z.ok} · falhou ${z.falhou} · toques médios ${z.toquesMedios} · recusas certas ${z.recusasCertas}`);
  diz(`dados: perdido ${z.perdido} · duplicado ${z.duplicado} · a mais ${z.aMais} · diferente ${z.diferente}`);
  for (const d of r.diferencas) diz('DIFERENTE ' + JSON.stringify(d));
  for (const e of z.erros) diz('ERRO ' + e); for (const e of z.externos) diz('PEDIDO À INTERNET ' + e);
  if (opc('saida')) fs.writeFileSync(opc('saida'), JSON.stringify(r, null, 1));
  const P = [[r.diferencas.length, 'diferença(s) do gabarito'], [z.falhou, 'tarefa(s) que falharam'], [z.modo === 'antes' ? 0 : z.naoExiste, 'tarefa(s) "não existe" fora do modo antes (use --antes)'],
    [z.erros.length, 'erro(s) de JavaScript'], [z.externos.length, 'pedido(s) à internet']].filter(([k]) => k);
  diz(P.length ? 'REPROVADO: ' + P.map(([k, t]) => k + ' ' + t).join(' · ') : 'ok: nenhuma tarefa falhou e o que foi gravado bate com o gabarito'); process.exitCode = P.length ? 1 : 0;
}).catch(e => { process.stderr.write((e.stack || e) + '\n'); process.exit(2); });

module.exports = { tarefasEquipamentos, rodar, comparar };
