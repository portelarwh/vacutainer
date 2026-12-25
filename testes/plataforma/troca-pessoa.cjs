// TROCA-PESSOA (25/12/2026): Ana digita e não salva, Trocar usuário, Bia entra com a senha digitada. O texto da Ana não fica na tela, não é salvo pela Bia e sai com um aviso só, sem o
// conteúdo; antes, a troca pergunta. Vale igual em todos os módulos. A mesma pessoa que volta encontra o texto; gravação em curso ou na fila fica com quem salvou. Dados fictícios.
// Uso: node troca-pessoa.cjs [módulos separados por vírgula ou geral]; Linha 360°, Produção, Administração e o caso geral estão em troca-pessoa-2.cjs
process.env.FIXTURE_ADM_EDITA = '1';   // a pessoa fictícia edita os cadastros
const assert = require('assert/strict'), crypto = require('crypto'), duas = require('./duas-estacoes.cjs'), falhas = [], so = (process.argv[2] || 'gel,perdas,equip,inic,paradas').split(',');
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 420)); } };
const ANA = '9099', BIA = '9089', PIN = { [ANA]: '482913', [BIA]: '730516' }, T = 'segredo da Ana', TITULO = { gel: 'Gestão de Gel', perdas: 'Waste', equip: 'Equipamentos', inic: 'Iniciativas / Ações', paradas: 'Paradas', linha: 'Linha 360°', oee: 'Produção', portal: 'Administração' };
const senha = p => ({ alg: 'PBKDF2-SHA256', iter: 1000, sal: 'ab', hash: crypto.pbkdf2Sync(p, 'ab', 1000, 32, 'sha256').toString('hex'), em: '2026-11-01T08:00:00' });
const bases = B => { const a = B.cad.usuarios.find(u => u.codigo === ANA); if (!B.cad.usuarios.some(u => u.codigo === BIA)) B.cad.usuarios.push({ ...a, codigo: BIA, nome: 'Pessoa Fictícia B' }); for (const u of B.cad.usuarios) if (PIN[u.codigo]) u.senha = senha(PIN[u.codigo]); B.cad.perfis.find(p => p.codigo === a.perfil).semSenha = true; };
const quadro = async (p, m) => { for (let i = 0; ; i++) try { const f = await require('./quadro-pronto.cjs')(p, 'Módulo ' + TITULO[m]); await f.waitForFunction(() => window.vacPagina?.pronto() && vacPagina.conectado(), null, { timeout: 60000 }).catch(e => { if (f.isDetached()) throw e; }); return f; } catch (e) { if (i > 5) throw e; await p.waitForTimeout(300); } };   /* o quadro pode ser trocado por um novo no meio da espera */
const digita = async (E, s, t) => { await E.f.locator(s).first().click(); await E.p.keyboard.press('Control+A'); await E.p.keyboard.type(t); };
const conta = async p => { await p.locator('button.avatar').click(); const f = await quadro(p, 'portal'); await f.locator('#vlTroca').waitFor(); return f; };
/* a pessoa digita ID e senha; volta quando a janela do login fecha */
const digitaConta = async (p, f, id) => { await f.locator('#vlId').fill(id); await f.locator('#vlOk').click(); await f.locator('#vlP1 input').first().click(); await p.keyboard.type(PIN[id]); await f.locator('#vlP1').waitFor({ state: 'detached' }).catch(e => { if (!f.isDetached()) throw e; }); };
const pergunta = f => f.locator('#vlDescarta').waitFor({ timeout: 1500 }).then(() => true, () => false);
const troca = async (p, id) => { const f = await conta(p); await f.locator('#vlTroca').click(); if (await pergunta(f)) await f.locator('#vlDescarta').click(); await digitaConta(p, f, id); };
/* volta à página em que estava, na mesma aba, como o Voltar do navegador */
const vai = async (E, m) => { await E.p.evaluate(r => { location.hash = r; }, E.rota || '#/' + m); E.f = await quadro(E.p, m); };
/* o texto em qualquer lugar do quadro: campo, tela ou rascunho em memória */
const acha = (E, t) => E.f.evaluate(t => { const L = [...document.querySelectorAll('input,textarea')].filter(e => e.value.includes(t)).map(e => e.id || e.outerHTML.slice(0, 80)); if (document.body.innerText.includes(t)) L.push('tela'); try { if (JSON.stringify(ui.rgDraft || '').includes(t)) L.push('rgDraft'); } catch (e) { } try { if (JSON.stringify(App.fm || '').includes(t)) L.push('App.fm'); } catch (e) { } return L; }, t);
const AVISO = 'O texto que outra pessoa não salvou foi descartado', vigia = p => p.evaluate(() => { window.__av = []; let ult = ''; new MutationObserver(() => { const t = document.querySelector('.toast')?.innerText || ''; if (t && t !== ult) __av.push(t); ult = t; }).observe(document.body, { childList: true, subtree: true, characterData: true }); });
const avisos = p => p.evaluate(() => __av.splice(0)), conta1 = (L, t) => L.join('\n').split(t).length - 1;
const eu = E => E.f.evaluate(() => vacPessoa.eu().id), quieta = E => E.f.waitForFunction(() => !vacPagina.pendente(), null, { timeout: 30000 });

/* campos de cada módulo: abre (dentro do quadro), seletor, valor quando o campo é numérico e por que não volta para a mesma pessoa */
const CAMPOS = {
  gel: [['Produção do dia, Observação', () => { let d = todayISO(); while (GelProd.resumo(d) || S.prodlog[d]) d = addDays(d, -1); ui.rgDate = d; ui.rgDraft = null; ui.tab = 'prod'; render(); }, '[data-rg="obs"]:enabled']],
  perdas: [['comentário da ordem', () => commentForm(B.rows[0].ordem), '#cmTxt'], ['Configuração, piso', () => showTab('config'), '#thPiso', '777']],
  equip: [['Nova OS', () => formOS(null), '#oD']],
  inic: [['Nova ação', () => formAcao(null), '#aT']],
  paradas: [['causa da parada', () => { App.tab = 'eventos'; App.render(); abrirEvento(eventosTodos().find(e => !(e.tecnico || {}).causa).id); }, '#tCausa']],
  linha: [['formulário A4 novo', () => { ir('form'); document.querySelector('#fmNovo').click(); }, '#fmObs'], ['posto, observação', () => { App.posto = postos().find(p => !p.nota).id; ir('pessoas'); }, '#fPosto [name="nota"]'], ['área, nome', () => { App.areaSel = areas()[0].id; ir('config'); render(); }, '#fArea [name="nome"]']],
  oee: [['Parâmetros', () => { window.__ov = [...document.querySelectorAll('.overlay')].map(e => { const t = e.innerText.slice(0, 90); e.remove(); return t; }); App.route = 'config'; App.cfgSec = 'parametros'; render(); }, '#ff_tvRotateSec', '77', 'a Produção descarta a tela já na saída, com aviso dela (regra anterior)']],
  portal: [['ficha de equipamento novo', () => { App.tab = 'cad'; Cad.ui.sec = 'equipamentos'; App.render(); Ficha.abrir('equipamentos', null, { novo: true }); }, '#fBox [data-p="nome"]:enabled']],
};
const abre = async (E, c) => { await E.f.evaluate(c[1]); await E.f.locator(c[2]).first().waitFor({ timeout: 8000 }); const [m, a] = await E.f.evaluate(() => [PAGE.id, vacPagina.aba()]); E.rota = '#/' + m + '?tab=' + a; await E.p.waitForFunction(r => location.hash.startsWith(r), E.rota, { timeout: 4000 }).catch(() => { }); };   /* na aba padrão o endereço pode ficar sem ela */
const forca = p => p.evaluate(() => { localStorage.setItem('vac.login.forcar', '1'); localStorage.setItem('vac.app.' + vacAppHost.scope + '.vac.login.forcar', '1'); });

(async () => {
  for (const m of Object.keys(CAMPOS)) if (so.includes(m)) await duas(m, 'Módulo ' + TITULO[m], async A => {
    A.p.setDefaultTimeout(12000); await quieta(A); await A.p.waitForTimeout(2500); await forca(A.p); await vigia(A.p);
    for (const c of CAMPOS[m]) {
      const t = c[3] || T, nome = TITULO[m] + ', ' + c[0];
      await caso(nome + ': outra pessoa entra: nada do texto e um aviso só', async () => {
        assert.equal(await eu(A), ANA); await abre(A, c); await digita(A, c[2], t); await avisos(A.p); await troca(A.p, BIA); await vai(A, m); assert.equal(await eu(A), BIA);
        if (!c[3]) assert.deepEqual(await acha(A, T), []); await A.p.waitForTimeout(300); const antes = await A.f.locator('.overlay,.mod-bg,.modal.on').count(); assert.equal(antes, 0, 'janela aberta');
        await abre(A, c); assert.notEqual(await A.f.locator(c[2]).first().inputValue(), t); const L = await avisos(A.p); assert.equal(conta1(L, AVISO), 1, 'aviso: ' + JSON.stringify(L)); assert.ok(!L.join().includes(t)); });
      await caso(nome + ': antes da troca, pergunta; Voltar deixa tudo como estava', async () => {
        if (await eu(A) !== ANA) { await troca(A.p, ANA); await vai(A, m); } await abre(A, c); await digita(A, c[2], t); const f = await conta(A.p);
        for (const b of ['#vlTroca', '#vlSair']) { await f.locator(b).click(); assert.ok(await pergunta(f), 'não perguntou em ' + b); const h = await f.locator('.vlog').innerText(); assert.match(h, /Há texto não salvo/); assert.ok(h.includes(TITULO[m]) && !h.includes(t), h); assert.equal(await f.evaluate(() => document.activeElement.id), 'vlVolta'); await f.locator('#vlVolta').click(); assert.equal(await f.evaluate(() => vacLogin.aberto), false); if (b === '#vlTroca') await conta(A.p); }
        await vai(A, m); assert.equal(await eu(A), ANA); assert.equal(await A.f.locator(c[2]).first().inputValue(), t); });
      if (!c[4]) await caso(nome + ': a mesma pessoa sai e volta: o texto está lá', async () => {
        const f = await conta(A.p); await f.locator('#vlSair').click(); if (await pergunta(f)) await f.locator('#vlDescarta').click(); await digitaConta(A.p, f, ANA); await vai(A, m); assert.equal(await eu(A), ANA); assert.equal(await A.f.locator(c[2]).first().inputValue(), t);
        await troca(A.p, BIA); await troca(A.p, ANA); await vai(A, m); await avisos(A.p); });
    }
    assert.deepEqual(A.erros, []);
  }, ['A'], { bases });
  /* o que não dá para perguntar, as gravações e a casca. Equipamentos: as mesmas peças valem para todos (vacPagina e a casca) */
  const OS = { titulo: 'OS da Ana', descricao: '' }, grava = E => E.f.evaluate(o => { Store.commit({ k: 'os', it: { id: novoId('OS'), equipamento: eqs()[0].codigo, tipo: 'corretiva', prioridade: 'media', status: 'aberta', criadaEm: new Date().toISOString(), ...o } }); }, OS);
  const gravadas = p => p.evaluate(async () => { const b = await __ler('equipamentos-base.json'); return { n: b.os.filter(o => o.titulo === 'OS da Ana').length, por: b.auditoria.filter(a => a.k === 'os').map(a => a.por) }; });
  const some = async E => { const f = E.f; for (let i = 0; i < 150 && !f.isDetached(); i++) await E.p.waitForTimeout(100); assert.ok(f.isDetached(), 'o quadro não recomeçou'); };
  /* Waste confere a pessoa no meio da escrita e não grava se ela mudou: por isso a troca espera a gravação */
  if (so.includes('geral')) await duas('perdas', 'Módulo Waste', async A => {
    A.p.setDefaultTimeout(25000); await quieta(A); await forca(A.p); await A.p.waitForTimeout(2500);
    await caso('Waste: a Ana salva o comentário e pede a troca com a gravação em curso: a troca espera, e o comentário fica com o nome dela, uma vez só', async () => {
      const nome = await A.f.evaluate(() => vacPessoa.eu().nome); await abre(A, CAMPOS.perdas[0]); await digita(A, '#cmTxt', 'COM-ANA');
      await A.f.evaluate(() => { const o = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.createWritable = async function (...a) { await new Promise(r => setTimeout(r, 1500)); return o.apply(this, a); }; });
      await A.f.locator('#cmSave').click(); await A.f.waitForFunction(() => vacPagina.escrita() === 'gravando'); await troca(A.p, BIA); await vai(A, 'perdas'); assert.equal(await eu(A), BIA);
      const L = await A.p.evaluate(async () => (await __ler('perdas-base.json')).comments.filter(c => c.texto === 'COM-ANA').map(c => [c.user, c.userId])); assert.deepEqual(L, [[nome, ANA]]); });
    assert.deepEqual(A.erros, []);
  }, ['A'], { bases });
  if (so.includes('geral')) await duas('equip', 'Módulo Equipamentos', async (A, A2) => {
    for (const E of [A, A2]) { E.p.setDefaultTimeout(12000); await quieta(E); await forca(E.p); await vigia(E.p); } await A.p.waitForTimeout(2500); const c = CAMPOS.equip[0];
    await caso('outra aba: Bia entra nela e a tela da Ana nesta aba recomeça, na mesma página, com um aviso só', async () => {
      await abre(A, c); await digita(A, c[2], T); const rota = await A.p.evaluate(() => location.hash), aba = await A.f.evaluate(() => vacPagina.aba()); await avisos(A.p); await troca(A2.p, BIA); await some(A); A.f = await quadro(A.p, 'equip'); assert.equal(await eu(A), BIA); assert.deepEqual(await acha(A, T), []);
      assert.equal(await A.f.locator('.mod-bg').count(), 0); await A.p.waitForTimeout(1500); const L = await avisos(A.p); assert.equal(conta1(L, AVISO), 1, JSON.stringify(L)); assert.equal(await A.p.evaluate(() => location.hash), rota); assert.equal(await A.f.evaluate(() => vacPagina.aba()), aba);
      assert.equal(await A.p.locator('.nav-item.active').getAttribute('title'), TITULO.equip); assert.ok(await A.f.evaluate(() => vacPagina.conectado() && !vacPagina.pendente())); });
    await caso('sessão vencida: outra pessoa entra: recomeça e avisa; sem nada digitado, não avisa', async () => {
      for (const [id, texto] of [[ANA, true], [BIA, false]]) { await vai(A, 'equip'); if (texto) { await abre(A, c); await digita(A, c[2], T); } await avisos(A.p); const antes = A.f;
        await A.p.evaluate(() => { const k = 'vac.app.' + vacAppHost.scope + '.vac.sessao'; localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), ate: Date.now() - 1000 })); });
        await A.p.waitForFunction(() => location.hash.startsWith('#/portal'), null, { timeout: 15000 }); const f = await quadro(A.p, 'portal'); await f.locator('#vlId').waitFor(); await digitaConta(A.p, f, id); await vai(A, 'equip'); assert.ok(antes.isDetached()); assert.equal(await eu(A), id); assert.deepEqual(await acha(A, T), []); await A.p.waitForTimeout(500); assert.equal(conta1(await avisos(A.p), AVISO), texto ? 1 : 0); } });
    await caso('a Ana salva e outra pessoa entra em outra aba no meio da gravação: termina com o nome dela, uma vez só, e só então recomeça', async () => {
      if (await eu(A) !== ANA) { await troca(A.p, ANA); await vai(A, 'equip'); } const nome = await A.f.evaluate(() => vacPessoa.eu().nome), n0 = (await gravadas(A.p)).n;
      await A.f.evaluate(() => { const o = Store.escrever; Store.escrever = async function (...a) { await new Promise(r => setTimeout(r, 6000)); return o.apply(this, a); }; }); await grava(A); await A.f.waitForFunction(() => Store.saving); const velho = A.f; await troca(A2.p, BIA);
      assert.equal(await velho.evaluate(() => Store.saving), true, 'a gravação já tinha acabado'); await A.p.waitForFunction(() => { const i = document.querySelector('iframe[title="Módulo Equipamentos"]'); return i.inert && i.className === 'abrindo'; }, null, { timeout: 2000 }).catch(() => assert.fail('a tela da Ana continua em uso')); assert.equal(await velho.evaluate(() => Store.saving), true, 'recomeçou antes de a gravação acabar');
      await some(A); await vai(A, 'equip'); await A.p.waitForTimeout(1000); const g = await gravadas(A.p); assert.equal(g.n, n0 + 1); assert.equal(g.por.at(-1), nome); assert.equal(await A.f.evaluate(() => Store.queue.length), 0); });
    await caso('na fila (a pasta não grava): recomeça, a fila fica com o nome da Ana e vai uma vez só quando a pasta volta', async () => {
      await troca(A.p, ANA); await vai(A, 'equip'); const nome = await A.f.evaluate(() => vacPessoa.eu().nome), n0 = (await gravadas(A.p)).n;
      await A.f.evaluate(() => { Store.escrever = async () => { throw new Error('pasta fora do ar'); }; }); await grava(A); await A.f.waitForFunction(() => !Store.saving && Store.queue.length === 1); await troca(A.p, BIA); await vai(A, 'equip'); assert.equal(await eu(A), BIA);
      await A.f.waitForFunction(() => Store.perm && !Store.saving && !Store.queue.length, null, { timeout: 30000 }); await A.p.waitForTimeout(1500); const g = await gravadas(A.p); assert.equal(g.n, n0 + 1); assert.equal(g.por.at(-1), nome); });
    assert.deepEqual([A.erros, A2.erros], [[], []]);
  }, ['A', 'A'], { bases });
  assert.deepEqual(falhas, []); console.log('ok troca de pessoa');
})().catch(e => { console.error(e); process.exitCode = 1; });
