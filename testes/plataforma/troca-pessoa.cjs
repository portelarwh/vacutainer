// TROCA-PESSOA (25/12/2026): Ana digita e não salva, Trocar usuário, Bia entra com a senha digitada. O texto da Ana não fica na tela, não é salvo pela Bia e sai com um aviso só, sem o
// conteúdo; antes, a troca pergunta. Vale igual em todos os módulos. A mesma pessoa que volta encontra o texto; gravação em curso ou na fila fica com quem salvou. Dados fictícios.
// Uso: node troca-pessoa.cjs [módulos separados por vírgula ou geral]; Linha 360°, Produção, Administração e o caso geral estão em troca-pessoa-2.cjs; Waste com outra aba, prazo, ficha salva e pendência da Produção em troca-pessoa-3.cjs
process.env.FIXTURE_ADM_EDITA = '1';   // a pessoa fictícia edita os cadastros
const assert = require('assert/strict'), crypto = require('crypto'), duas = require('./duas-estacoes.cjs'), falhas = [], so = (process.argv[2] || 'gel,perdas,equip,inic,paradas').split(',');
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 900)); } };
const ANA = '9099', BIA = '9089', PIN = { [ANA]: '4829', [BIA]: '7305' }, T = 'segredo da Ana', TITULO = { gel: 'Gestão de Gel', perdas: 'Waste', equip: 'Equipamentos', inic: 'Iniciativas / Ações', paradas: 'Paradas', linha: 'Linha 360°', oee: 'Produção', portal: 'Administração' };
const senha = p => ({ alg: 'PBKDF2-SHA256', tam: 4, iter: 1000, sal: 'ab', hash: crypto.pbkdf2Sync(p, 'ab', 1000, 32, 'sha256').toString('hex'), em: '2026-11-01T08:00:00' });
const bases = B => { const a = B.cad.usuarios.find(u => u.codigo === ANA); if (!B.cad.usuarios.some(u => u.codigo === BIA)) B.cad.usuarios.push({ ...a, codigo: BIA, nome: 'Pessoa Fictícia B' }); for (const u of B.cad.usuarios) if (PIN[u.codigo]) u.senha = senha(PIN[u.codigo]); B.cad.perfis.find(p => p.codigo === a.perfil).semSenha = true; };
const quadro = async (p, m) => { for (let i = 0; ; i++) try { const f = await require('./quadro-pronto.cjs')(p, 'Módulo ' + TITULO[m]); await f.waitForFunction(() => window.vacPagina?.pronto() && vacPagina.conectado(), null, { timeout: 60000 }).catch(e => { if (f.isDetached()) throw e; }); return f; } catch (e) { if (i > 5) throw e; await p.waitForTimeout(300); } };   /* o quadro pode ser trocado por um novo no meio da espera */
const quadro0 = async (p, m) => (await p.locator('iframe[title="Módulo ' + TITULO[m] + '"]').elementHandle()).contentFrame();   /* sem esperar a conexão */
const digita = async (E, s, t) => { await E.f.locator(s).first().click(); await E.p.keyboard.press('Control+A'); await E.p.keyboard.type(t); };
/* se o avatar ou a janela da conta não aparece, o erro diz como a casca estava (o CI só guarda o texto) */
const estado = p => p.evaluate(() => JSON.stringify({ corpo: document.body.className, rota: location.hash, sessao: vacAppHost.usuario?.codigo || '', quadros: [...document.querySelectorAll('iframe')].map(f => { let l = ''; try { l = f.contentDocument.querySelector('.vlog .vl-b')?.innerText.slice(0, 40) || ''; } catch (e) { } return [f.title.slice(7, 20), !!f.closest('[hidden]') ? 'oculto' : '', f.className, f.dataset.vacTroca || '', f._vacSai ? 'sai' : '', f._vacDono, l].join(); }) })).catch(e => e.message);
const conta = async p => { try { await p.locator('button.avatar').click(); const f = await quadro(p, 'portal'); await f.locator('#vlTroca').waitFor(); return f; } catch (e) { throw new Error('avatar ou conta: ' + await estado(p) + ' ' + e.message); } };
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
/* PREFS-PAGINAS: logo depois da troca a página recarrega com o layout de quem entrou. Na que já recebeu a ordem de recarregar, ou ainda está carregando, ninguém abre ficha: espera a nova. Se a ficha abriu antes da ordem, ela tem de ficar: aí a falha vale */
const abreViva = async (E, m, c) => { await E.p.evaluate(() => { window.__abriu = false; }); for (let i = 0; i < 40; i++) { await vai(E, m); const ok = await E.f.evaluate(f => { if (typeof App === 'undefined' || window.__vacRecarrega) return false; top.__abriu = true; (0, eval)('(' + f + ')')(); return true; }, String(c[1])).catch(async e => { if (/context|navigat|detached/i.test(e.message) && !await E.p.evaluate(() => window.__abriu)) return false; throw e; }); if (ok) return void await E.f.locator(c[2]).first().waitFor({ timeout: 8000 }); await E.p.waitForTimeout(250); } throw new Error('a página não parou de recarregar'); };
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
  /* outra aba no meio da escrita do Waste: termina com quem clicou; o que a base recusa é avisado pela casca, com o nome da ação, também depois da recarga */
  const lenta = (E, ms) => E.f.evaluate(ms => { const o = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.createWritable = async function (...a) { await new Promise(r => setTimeout(r, ms)); return o.apply(this, a); }; }, ms);
  /* WASTE-CORRIDA com troca de pessoa: outra estação leu antes da Ana e fechou o arquivo depois; quando a base dela aparece, quem está na página é a Bia */
  const coberto = async (E, E2, txt) => {
    const base = () => E.p.evaluate(() => __ler('perdas-base.json')), velha = await base(); await abre(E, CAMPOS.perdas[0]); await digita(E, '#cmTxt', txt); await E.f.locator('#cmSave').click(); await quieta(E);
    assert.equal((await base()).comments.filter(c => c.texto === txt).length, 1, 'a Ana não gravou'); await troca(E2.p, BIA); await some(E); E.f = await quadro(E.p, 'perdas'); assert.equal(await eu(E), BIA);
    await E.f.evaluate(() => { const t = toast; window.__tt = []; toast = (...a) => { __tt.push(String(a[0])); return t(...a); }; });   /* antes de a base mudar: a sincronização de fundo pode ver primeiro */
    await E.p.evaluate(async d => { d.rev += 1; d.updatedAt = 'x' + d.rev; d.audit.push({ t: '2026-11-15T12:00:00.000Z', u: 'Outra', uid: '1', a: 'Causas', d: '' }); const w = await (await fixtureDir.getFileHandle('perdas-base.json')).createWritable(); await w.write(JSON.stringify(d)); await w.close(); }, velha);
    return E.f.evaluate(async () => { for (let i = 0; i < 40 && !__tt.some(x => /gravou por cima/.test(x)); i++) { await syncNow(true); await new Promise(r => setTimeout(r, 250)); } return __tt.join('\n'); }); };
  const naFila = E => E.f.evaluate(() => WF.Q.map(o => [o.uid, o.a.v && o.a.v.texto]));
  if (so.includes('waste')) await duas('perdas', 'Módulo Waste', async (A, A2) => {
    for (const E of [A, A2]) { E.p.setDefaultTimeout(25000); E.p.on('dialog', d => d.accept().catch(() => { })); await quieta(E); await forca(E.p); await vigia(E.p); } await A.p.waitForTimeout(2500);
    const nome = await A.f.evaluate(() => vacPessoa.eu().nome), base = () => A.p.evaluate(() => __ler('perdas-base.json'));
    const comTroca = async (clica, meio) => {
      if (await eu(A) !== ANA) { await troca(A2.p, ANA); await some(A); A.f = await quadro(A.p, 'perdas'); await quieta(A); } await avisos(A.p);
      await A.f.evaluate(() => { copiaDia = async () => false; const o = readRemote; const eu = vacPessoa.eu().id; readRemote = async (...a) => { readRemote = o; for (let i = 0; i < 250 && vacPessoa.eu().id === eu; i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 1000)); return o(...a); };   /* a leitura só volta depois que a outra pessoa entrou, em máquina lenta também */ }); await lenta(A, 1000); await clica(); await A.f.waitForFunction(() => vacPagina.escrita() === 'gravando'); if (meio) await meio();
      await troca(A2.p, BIA); await some(A); A.f = await quadro(A.p, 'perdas'); assert.equal(await eu(A), BIA); await A.p.waitForTimeout(2000); return avisos(A.p); };
    await caso('Waste, Salvar comentário e a Bia entra por outra aba: grava com o nome da Ana, uma vez, e nada diz "descartado"', async () => {
      const av = await comTroca(async () => { await abre(A, CAMPOS.perdas[0]); await digita(A, '#cmTxt', 'COM-OUTRA-ABA'); await A.f.locator('#cmSave').click(); });
      const b = await base(); assert.deepEqual(b.comments.filter(c => c.texto === 'COM-OUTRA-ABA').map(c => [c.user, c.userId]), [[nome, ANA]]); assert.equal(b.audit.at(-1).uid, ANA); assert.equal(conta1(av, AVISO), 0, JSON.stringify(av)); });
    await caso('Waste, Excluir comentário e a Bia entra por outra aba: exclui com o nome da Ana', async () => {
      const id = (await base()).comments.find(c => c.texto === 'COM-OUTRA-ABA')?.id; assert.ok(id, 'faltou o comentário do caso anterior'); await comTroca(() => A.f.evaluate(id => { delComment(id); }, id));
      const c = (await base()).comments.find(c => c.id === id); assert.deepEqual([c.ativo, c.excluidoPor, c.excluidoPorId], [false, nome, ANA]); });
    await caso('Waste, a gravação da Ana é coberta por outra estação e quem está na página é a Bia: volta sozinha, uma vez, com o nome da Ana', async () => {
      if (await eu(A) !== ANA) { await troca(A2.p, ANA); await some(A); A.f = await quadro(A.p, 'perdas'); await quieta(A); } const av = await coberto(A, A2, 'COM-CORRIDA'); await quieta(A);
      const b = await base(); assert.deepEqual(b.comments.filter(c => c.texto === 'COM-CORRIDA').map(c => [c.user, c.userId]), [[nome, ANA]]); assert.deepEqual(b.audit.slice(-2).map(a => a.uid), ['1', ANA]); assert.deepEqual(await naFila(A), []); assert.ok(av.includes('Uma alteração de ' + nome + ' que outra estação gravou por cima'), av); });
    await caso('Waste, Fechar mês e a Bia entra por outra aba: fecha com o nome da Ana, uma vez', async () => {
      await comTroca(async () => { const p = await A.f.evaluate(() => { showTab('fech'); renderFechamento(); return buildExports().porMes.map(x => x.per).find(p => { const c = B.closings.filter(x => x.per === p).pop(); return !c || c.status !== 'fechado'; }); }); assert.ok(p); comTroca.p = p; await A.f.evaluate(p => { closeMonth(p); }, p); });
      const b = await base(); assert.deepEqual(b.closings.filter(c => c.per === comTroca.p && c.status === 'fechado').map(c => [c.user, c.userId]), [[nome, ANA]]); assert.equal(b.audit.filter(a => a.a === 'Mês fechado').at(-1).uid, ANA); });
    await caso('Waste, a base recusa (o item saiu) depois que a Bia entrou: o aviso sobrevive à recarga e diz a ação e de quem', async () => {
      const av = await comTroca(async () => { await A.f.evaluate(() => { const m = opMut('comentarioExcluir', { id: 'nao-existe' }), o = readRemote; readRemote = async (...a) => { await new Promise(r => setTimeout(r, 6000)); return o(...a); }; commit('Comentário excluído', m, 'teste'); }); });
      const t = av.join('\n'); assert.match(t, /Comentário excluído/); assert.ok(t.includes(nome) && /não foi gravada/.test(t), t); });
    await caso('Waste, a pasta para: vencido o prazo, a alteração segue na fila com o nome da Ana e a troca continua; a pasta volta e grava uma vez', async () => {
      if (await eu(A) !== ANA) { await troca(A2.p, ANA); await some(A); A.f = await quadro(A.p, 'perdas'); await quieta(A); }
      await A.p.evaluate(() => { window.__vacPrazoTrocaMs = 3000; }); await lenta(A, 1e9); await A.f.evaluate(() => { copiaDia = async () => false; }); await abre(A, CAMPOS.perdas[0]); await digita(A, '#cmTxt', 'COM-PRAZO'); await A.f.locator('#cmSave').click(); await A.f.waitForFunction(() => vacPagina.escrita() === 'gravando');
      await troca(A2.p, BIA); await some(A); A.f = await quadro(A.p, 'perdas'); assert.equal(await eu(A), BIA); await A.f.waitForFunction(() => !vacPagina.pendente(), null, { timeout: 30000 }); await A.p.waitForTimeout(1000);
      assert.deepEqual((await base()).comments.filter(c => c.texto === 'COM-PRAZO').map(c => [c.user, c.userId]), [[nome, ANA]]); });
    await caso('Waste, a pasta para e o navegador está cheio: a página só segue depois de baixar a alteração', async () => {
      await troca(A2.p, ANA); await some(A); A.f = await quadro(A.p, 'perdas'); await quieta(A); await lenta(A, 1e9);
      await A.f.evaluate(() => { copiaDia = async () => false; WF.fila().espelhar = async () => false; const f = WF.fila; WF.fila = function () { const x = f.apply(this, arguments); x.espelhar = async () => false; return x; }; });
      await abre(A, CAMPOS.perdas[0]); await digita(A, '#cmTxt', 'COM-CHEIO'); await A.f.locator('#cmSave').click(); await A.f.waitForFunction(() => vacPagina.escrita() === 'gravando'); const velho = A.f; await troca(A2.p, BIA);
      const bt = A.p.getByRole('button', { name: 'Baixar a alteração e seguir' }); await bt.waitFor({ timeout: 20000 }); assert.equal(velho.isDetached(), false);
      const [dl] = await Promise.all([A.p.waitForEvent('download'), bt.click()]); const j = JSON.parse(require('fs').readFileSync(await dl.path(), 'utf8')); assert.match(JSON.stringify(j), /COM-CHEIO/); assert.ok(JSON.stringify(j).includes(nome)); await some(A); A.f = await quadro(A.p, 'perdas'); assert.equal(await eu(A), BIA); });
  }, ['A', 'A'], { bases });
  /* quem entrou não grava no Waste: a alteração da Ana fica na fila durável deste navegador, com o nome dela, e entra uma vez quando a Ana volta */
  if (so.includes('semperm')) await duas('perdas', 'Módulo Waste', async (A, A2) => {
    for (const E of [A, A2]) { E.p.setDefaultTimeout(25000); await quieta(E); await forca(E.p); await vigia(E.p); } await A.p.waitForTimeout(2500);
    const nome = await A.f.evaluate(() => vacPessoa.eu().nome), base = () => A.p.evaluate(() => __ler('perdas-base.json')), dela = async t => (await base()).comments.filter(c => c.texto === t).map(c => [c.user, c.userId]);
    const fica = async t => { await A.f.waitForFunction(() => WF.Q.length === 1 && vacPagina.escrita() !== 'gravando'); for (let i = 0; i < 2; i++) await A.f.evaluate(() => syncNow(true)); assert.deepEqual(await naFila(A), [[ANA, t]]); assert.deepEqual(await dela(t), []);
      await troca(A2.p, ANA); await some(A); A.f = await quadro(A.p, 'perdas'); await quieta(A); assert.deepEqual(await dela(t), [[nome, ANA]]); assert.equal((await base()).audit.at(-1).uid, ANA); assert.deepEqual(await naFila(A), []); };
    await caso('Waste, a Ana salva e entra a Bia, que não grava no Waste: fica na fila com a Ana e grava uma vez quando ela volta', async () => {
      await A.f.evaluate(() => { copiaDia = async () => false; const o = readRemote; const eu = vacPessoa.eu().id; readRemote = async (...a) => { readRemote = o; for (let i = 0; i < 250 && vacPessoa.eu().id === eu; i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 1000)); return o(...a); };   /* a leitura só volta depois que a outra pessoa entrou, em máquina lenta também */ }); await abre(A, CAMPOS.perdas[0]); await digita(A, '#cmTxt', 'SEM-PERM'); await A.f.locator('#cmSave').click(); await A.f.waitForFunction(() => vacPagina.escrita() === 'gravando');
      await troca(A2.p, BIA); await some(A); A.f = await quadro(A.p, 'perdas'); assert.equal(await eu(A), BIA); assert.equal(await A.p.evaluate(() => vacAppHost.canWrite('perdas')), false); await fica('SEM-PERM'); });
    await caso('Waste, coberta por outra estação com a Bia sem permissão na página: volta para a fila com a Ana e grava uma vez quando ela volta', async () => { await coberto(A, A2, 'SEM-PERM-CORRIDA'); await fica('SEM-PERM-CORRIDA'); });
  }, ['A', 'A'], { bases: B => { bases(B); const a = B.cad.usuarios.find(u => u.codigo === ANA), p = structuredClone(B.cad.perfis.find(p => p.codigo === a.perfil)); p.codigo = 'SO_VE'; p.nome = 'Só vê o Waste'; p.permissoes.perdas = { ver: true, lancar: false, fechar: false, importar: false, excluir: false, configurar: false }; B.cad.perfis.push(p); B.cad.usuarios.find(u => u.codigo === BIA).perfil = 'SO_VE'; } });
  /* o mesmo prazo nos outros motores: a pasta para no meio da gravação */
  const PARA = {
    equip: ['equipamentos-base.json', () => { Store.commit({ k: 'os', it: { id: novoId('OS'), equipamento: eqs()[0].codigo, tipo: 'corretiva', prioridade: 'media', status: 'aberta', criadaEm: new Date().toISOString(), titulo: 'MARCA-PRAZO', descricao: '' } }); }],
    portal: ['portal-base.json', () => { Store.commit('Observação de teste', b => { b.config = b.config || {}; b.config.marcaPrazo = 'MARCA-PRAZO'; }, 'MARCA-PRAZO'); }],
    oee: ['oee-vacutainer-base.json', () => { Store.S.db.settings = Store.S.db.settings || {}; Actions.setSettings({ tvRotateSec: 77 }); }] };
  for (const [m, [arq, faz]] of Object.entries(PARA)) if (so.includes('prazo')) await duas(m, 'Módulo ' + TITULO[m], async (A, A2) => {
    for (const E of [A, A2]) { E.p.setDefaultTimeout(25000); await quieta(E); await forca(E.p); } await A.p.waitForTimeout(3000);
    await caso(TITULO[m] + ', a pasta para no meio da gravação: vencido o prazo, a troca continua e a alteração grava uma vez com o nome da Ana', async () => {
      const nome = await A.f.evaluate(() => vacPessoa.eu().nome); await A.p.evaluate(() => { window.__vacPrazoTrocaMs = 3000; }); await lenta(A, 1e9); await A.f.evaluate(faz); await A.f.waitForFunction(() => vacPagina.escrita() === 'gravando');
      await troca(A2.p, BIA); await some(A); A.f = await quadro(A.p, m); assert.equal(await eu(A), BIA);
      /* a Produção guarda e oferece, dizendo de quem é */
      if (m === 'oee') { assert.match(await A.f.locator('[data-vac-pend-de]').innerText(), new RegExp(nome)); await A.f.locator('#pApply').click(); }
      const ve = () => A.p.evaluate(async ([arq, m]) => { const b = await __ler(arq), L = b.auditoria || b.auditLog || b.audit || []; return L.filter(a => m === 'oee' ? a.field === 'tvRotateSec' : JSON.stringify(a).includes(m === 'equip' ? '"os"' : 'MARCA-PRAZO')).map(a => m === 'oee' ? a.userId : a.por || a.user || a.u); }, [arq, m]);   /* a cópia de teste não dá nome à Produção: vale o ID */
      let L = []; for (let i = 0; i < 40; i++) { L = await ve(); const ok = m === 'equip' ? await A.p.evaluate(async a => (await __ler(a)).os.filter(o => o.titulo === 'MARCA-PRAZO').length, arq) : L.length; if (ok) { assert.equal(ok, 1); break; } await A.p.waitForTimeout(500); }
      assert.equal(L.at(-1), m === 'oee' ? ANA : nome, JSON.stringify(L)); });
  }, ['A', 'A'], { bases });
  /* quem entra pela 1ª vez no navegador recebe o layout dela, e o quadro recarrega uns 2 s depois de conectar (vacPrefs). Num computador lento a pessoa já abriu a janela da conta ou já está
     digitando: a recarga espera. O aviso de 1 s da casca também pode atrasar: o avatar nunca fica tapado */
  /* base gravada por versão mais nova: a página só consulta e a casca não fica religando a pasta (só o aviso de recarga da própria página religa) */
  if (so.includes('lento')) await duas('inic', 'Módulo Iniciativas / Ações', async A => {
    await caso('Waste com a base de versão mais nova: a casca confere a pasta e para', async () => {
      await A.p.evaluate(() => { window.__lp = 0; const g = vacAppHost.safeFolder; vacAppHost.safeFolder = function (id) { if (id === 'perdas') window.__lp++; return g.apply(this, arguments); }; location.hash = '#/perdas'; });
      await A.p.waitForFunction(() => window.__lp > 0, null, { timeout: 30000 }); await A.p.waitForTimeout(4000); const n = await A.p.evaluate(() => window.__lp); await A.p.waitForTimeout(10000);
      const d = await A.p.evaluate(() => window.__lp) - n; console.log('conferências da pasta pelo Waste até abrir: ' + n + '; nos 10 s seguintes: ' + d); assert.ok(d <= 2, 'a casca não para de conferir: ' + d + ' conferências em 10 s'); });
  }, ['A'], { bases: B => { bases(B); Object.assign(B.perdas, { appVersion: '99.0.0', schemaVersion: 99 }); } });
  if (so.includes('lento')) await duas('portal', 'Módulo Administração', async A => {
    A.p.setDefaultTimeout(12000); await quieta(A); await A.p.evaluate(() => localStorage.setItem('vac.app.' + vacAppHost.scope + '.vac.prefs.forcar', '1')); await forca(A.p); await vigia(A.p); await A.f.waitForFunction(() => localStorage.getItem('vac.prefs.dono'), null, { timeout: 20000 }); const c = CAMPOS.portal[0];
    const recarrega = f => f.evaluate(() => { window.__antes = 1; });
    await caso('computador lento: a janela da conta aberta logo depois de outra pessoa entrar não some na recarga do layout', async () => {
      await troca(A.p, BIA); const f = await conta(A.p); await recarrega(f); await A.p.waitForTimeout(8000); assert.equal(await f.locator('#vlTroca').isVisible(), true, 'a janela sumiu'); await f.locator('#vlX').click();
      await f.waitForFunction(() => !window.__antes, null, { timeout: 15000 }); });   /* com a janela fechada, a recarga acontece */
    /* a recarga cria outra página no mesmo quadro: a casca precisa ligar a pasta de novo (antes a Administração ficava em cópia local e o Gel sem pasta até o F5) */
    const religa = f => f.waitForFunction(() => !window.__antes && window.vacPagina?.pronto() && vacPagina.conectado(), null, { timeout: 20000 });
    await caso('depois da recarga do layout de quem entrou, a Administração volta a ligar a pasta', async () => { await religa(await quadro0(A.p, 'portal')); });
    for (const m of ['portal', 'gel', 'perdas', 'oee']) await caso('Restaurar meu layout: ' + TITULO[m] + ' volta a ligar a pasta', async () => {
      await vai(A, m); await quieta(A); await recarrega(A.f); await A.f.evaluate(() => { document.activeElement?.blur(); vacPrefs.restaurar(); }); await religa(await quadro0(A.p, m)); });
    /* RECARGA-CALA (27/12/2026): num computador lento, o relato periódico da página ("pronta e conectada") sai entre o aviso da recarga e a saída dela; apagava o aviso, e a casca nunca mais ligava a pasta.
       Aqui o relato da própria página (o de 1,8 s) é chamado logo depois do aviso, sem depender do relógio */
    await A.p.addInitScript(() => { const si = window.setInterval; window.setInterval = function (f, ms) { if (ms === 1800) window.__relata = f; return si.apply(this, arguments); }; });
    await (await quadro0(A.p, 'portal')).evaluate(() => { document.activeElement?.blur(); vacPrefs.restaurar(); }); await A.p.waitForTimeout(1500);   /* a Administração já estava aberta: recarrega para ter o gancho */
    A.rota = ''; for (const m of ['perdas', 'gel', 'oee']) { await vai(A, m); await A.f.evaluate(() => vacPrefs.restaurar()); await A.p.waitForTimeout(1500); await quadro(A.p, m); }
    for (const m of ['perdas', 'gel', 'oee', 'portal']) await caso('Restaurar meu layout com o relato atrasado da página que sai: ' + TITULO[m] + ' volta a ligar a pasta', async () => {
      await vai(A, m); await quieta(A); await recarrega(A.f); await A.p.evaluate(() => { const h = vacAppHost, r = h.status; window.__rel = 0; h.status = function (id, s, w) { const x = r.apply(h, arguments); if (s.recarga) { h.status = r; w.__relata(); window.__rel++; } return x; }; });
      await A.f.evaluate(() => { document.activeElement?.blur(); vacPrefs.restaurar(); }); await religa(await quadro0(A.p, m)); assert.equal(await A.p.evaluate(() => window.__rel), 1, 'o relato atrasado não foi chamado'); });
    A.rota = ''; await vai(A, 'portal');
    await caso('computador lento: o texto digitado logo depois de outra pessoa entrar não some na recarga do layout', async () => {
      await troca(A.p, ANA); await abreViva(A, 'portal', c); await digita(A, c[2], 'TEXTO-LENTO'); await A.p.waitForTimeout(8000); assert.equal(await A.f.locator(c[2]).first().inputValue(), 'TEXTO-LENTO'); });
    await caso('computador lento: o quadro que vai sair ainda relata que está pronto: o clique no avatar abre a conta no quadro novo, uma vez', async () => {
      const f0 = await conta(A.p); await f0.locator('#vlTroca').click(); if (await pergunta(f0)) await f0.locator('#vlDescarta').click();
      await A.p.evaluate(() => { const quadro = () => [...document.querySelectorAll('iframe')].find(f => f.title === 'Módulo Administração'); window.__tardio = 0;
        const envolve = h => { if (!h || h.__env) return h; h.__env = 1; const o = h.status; h.status = (id, s, w) => { o(id, s, w); if (id === 'portal' && !w && !s.ready) { __tardio++; o(id, { ready: true, pending: false, connected: true }, quadro().contentWindow); } }; return h; };
        let H = envolve(vacAppHost); Object.defineProperty(window, 'vacAppHost', { configurable: true, get: () => H, set: h => { H = envolve(h); } }); });
      await digitaConta(A.p, f0, BIA); await A.p.locator('button.avatar').click(); await A.p.waitForFunction(() => __tardio >= 2);   /* antes e na hora da troca do quadro */
      const f = await quadro(A.p, 'portal'); await f.locator('#vlTroca').waitFor().catch(async e => { throw new Error('o clique se perdeu: ' + await estado(A.p)); }); await f.locator('#vlX').click(); await A.p.waitForTimeout(3000); assert.equal(await f.locator('.vlog').count(), 0, 'reabriu sozinha'); await troca(A.p, ANA); await vai(A, 'portal'); });
    await caso('computador lento: um redesenho sem novidade logo depois de entrar não prende a tela de entrada por cima da barra', async () => {
      const f = await conta(A.p); await f.locator('#vlSair').click(); await A.p.waitForFunction(() => document.body.classList.contains('vac-porta')); await A.p.waitForTimeout(1500);
      /* a sessão aparece e, antes do aviso à casca, os módulos repetem o mesmo estado: a casca redesenha sem mudar nada */
      await A.p.evaluate(async id => { const espera = ms => new Promise(r => setTimeout(r, ms)), k = 'vac.app.' + vacAppHost.scope + '.', s = { ready: true, pending: false, connected: true }; vacAppHost.status('zz', { ...s, n: 1 }); await espera(60);
        localStorage.setItem(k + 'vac.userId', id); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 36e5 })); for (let i = 0; i < 5; i++) { vacAppHost.status('zz', { ...s, n: 1 }); await espera(30); } }, ANA);
      await A.p.waitForFunction(() => !document.body.classList.contains('vac-porta'), null, { timeout: 6000 }); const g = await conta(A.p); await g.locator('#vlX').click(); });
    await caso('computador lento: com o relógio da casca parado, sai e volta, troca duas vezes seguidas, e o avatar funciona', async () => {
      await A.p.evaluate(() => { const o = window.setInterval; for (let k = 0, i = o(() => { }, 1e9); k < 4000; k++) try { clearInterval(i - k); } catch (e) { if (!/requestAnimationFrame/.test(e.message)) throw e; } /* o número pode ser de uma animação pendente: o relógio simulado recusa, o navegador ignora */ window.setInterval = (f, ms, ...a) => o(f, ms === 1000 ? 1e9 : ms, ...a); });
      const f = await conta(A.p); await f.locator('#vlSair').click(); if (await pergunta(f)) await f.locator('#vlDescarta').click(); await A.p.waitForFunction(() => document.body.classList.contains('vac-porta')); await digitaConta(A.p, f, ANA); await A.p.waitForFunction(() => !document.body.classList.contains('vac-porta'), null, { timeout: 5000 });
      for (const id of [BIA, ANA]) { await troca(A.p, id); await A.p.waitForFunction(id => vacAppHost.usuario?.codigo === id, id); } await vai(A, 'portal'); assert.equal(await eu(A), ANA); });
  }, ['A'], { bases });
  /* prazo vencido na mesma aba: o que está na fila não é texto não salvo; a pessoa não lança de novo */
  if (so.includes('fila')) await duas('gel', 'Módulo ' + TITULO.gel, async A => {
    A.p.setDefaultTimeout(25000); await quieta(A); await forca(A.p); await vigia(A.p); await A.p.waitForTimeout(2500); const nome = await A.f.evaluate(() => vacPessoa.eu().nome);
    const obs = async t => JSON.stringify((await A.p.evaluate(() => __ler('fifo-base.json'))).prodlog).split('"' + t + '"').length - 1;
    await caso('Gel, a pasta para e o prazo vence em Trocar usuário: não pergunta de texto não salvo, não diz "descartado" e grava uma vez com a Ana', async () => {
      await A.p.evaluate(() => { window.__vacPrazoTrocaMs = 3000; }); await lenta(A, 1e9); await abre(A, CAMPOS.gel[0]); await A.f.evaluate(() => { ui.rgDraft.orders = [{ cat: '', t: 1000 }]; ui.rgDraft.resp = ui.rgDraft.resp || 'Ana'; render(); }); await digita(A, CAMPOS.gel[0][2], 'NA-FILA'); await avisos(A.p);
      await A.f.locator('[data-act="rgSave"]').click(); await A.f.waitForFunction(() => vacPagina.escrita() === 'gravando'); const f = await conta(A.p); await f.evaluate(() => { window.__vacPrazoTrocaMs = 3000; }); await f.locator('#vlTroca').click();
      await Promise.race([f.locator('#vlId').waitFor(), f.locator('#vlDescarta').waitFor()]); assert.equal(await f.locator('#vlDescarta').count(), 0, 'perguntou do que está na fila'); await digitaConta(A.p, f, BIA); await vai(A, 'gel'); assert.equal(await eu(A), BIA); await quieta(A); await A.p.waitForTimeout(500);
      assert.equal(conta1(await avisos(A.p), AVISO), 0, 'disse que descartou'); assert.equal(await obs('NA-FILA'), 1); });
  }, ['A'], { bases });
  if (so.includes('ficha')) await duas('portal', 'Módulo Administração', async A => {
    A.p.setDefaultTimeout(15000); await quieta(A); await forca(A.p); await A.p.waitForTimeout(2500); await A.f.evaluate(() => { try { Lock.on(Cad.D.seguranca?.senhaHash || 'x'); } catch (e) { } });
    await caso('Administração: ficha salva e ainda aberta não é texto por salvar', async () => {
      await A.f.evaluate(() => { App.tab = 'cad'; Cad.ui.sec = 'equipamentos'; App.render(); Ficha.abrir('equipamentos', Cad.D.equipamentos.find(e => e.ativo !== false).codigo); }); const c = A.f.locator('#fBox [data-p="nome"]:enabled').first(); await c.click(); await A.p.keyboard.press('End'); await A.p.keyboard.type(' X9');
      assert.equal(await A.f.evaluate(() => vacPagina.temDigitado()), true); await A.f.locator('#fSalvar').click(); await A.f.waitForFunction(() => !vacPagina.escrita(), null, { timeout: 20000 }); assert.equal(await A.f.evaluate(() => Ficha.aberta()), true); assert.equal(await A.f.evaluate(() => Cad.D.equipamentos.some(e => / X9$/.test(e.nome))), true);
      assert.equal(await A.f.evaluate(() => vacPagina.temDigitado()), false, 'a ficha salva conta como não salva'); });
  }, ['A'], { bases });
  if (so.includes('pend')) await duas('oee', 'Módulo Produção', async A => {
    A.p.setDefaultTimeout(15000); await quieta(A);
    await caso('Produção: a janela Gravar agora / Descartar diz de quem é a pendência', async () => {
      await A.f.evaluate(() => { const db = JSON.parse(JSON.stringify(Store.S.db)); db.auditLog.push({ id: 'au-x', ts: new Date().toISOString(), user: 'Nome Antigo', userId: '9099', action: 'edição', entity: 'x', field: 'y' }); offerPending({ id: 'px', at: new Date().toISOString(), mode: 'pasta', db, ids: ['au-x'], n: 1, baseVersion: Store.S.baseVersion, baseId: Store.S.db.baseId }); });
      const t = await A.f.locator('[data-vac-pend-de]').innerText({ timeout: 4000 }); assert.match(t, /Pessoa Fictícia A/); });
  }, ['A'], { bases });
  assert.deepEqual(falhas, []); console.log('ok troca de pessoa');
})().catch(e => { console.error(e); process.exitCode = 1; });
