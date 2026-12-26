// Árvore de equipamentos · Entrega 2 (22/12/2026): os dois achados da simulação do mapa. Pasta fictícia (OPFS), sessão real, relógio fixo.
//  B1. Quem não tem "configurar" não grava pela tabela nem pela planta: botão desabilitado com o motivo, o clique é recusado, nada entra na
//      fila, e o "Sincronizar" de quem pode não grava nada da outra pessoa.
//  B2. Voltar ao módulo depois de clicar numa aba da casca não fecha o menu do botão direito nem a linha aberta da tabela. Se outra estação
//      gravou nesse meio tempo, a tela se atualiza quando o menu é fechado, mantendo a linha aberta.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const conectar = require('./conectar-pasta.cjs'), quadro = require('./quadro-pronto.cjs');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'), 'utf8');
const ok = m => console.log('ok ' + m);
const ARQUIVOS = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const INICIO = '<textarea data-vac-source="dados/cenario" spellcheck="false">';
const i0 = html.indexOf(INICIO) + INICIO.length, { bases } = JSON.parse(html.slice(i0, html.indexOf('</textarea>', i0)).replace(/&lt;/g, '<').replace(/&amp;/g, '&'));
// PROC configura; LIDER não grava na Linha 360°; TEC grava (lança) mas não configura. Todos com a visão completa, para ver o mapa.
const quem = { PROC: { id: '9101', nome: 'Processo Fictício' }, LIDER: { id: '9102', nome: 'Líder Fictício' }, TEC: { id: '9103', nome: 'Técnico Fictício' }, PROC2: { id: '9104', nome: 'Outro Processo Fictício' } };
for (const [perfil, p] of Object.entries(quem)) {
  bases.cad.perfis.find(x => x.codigo === perfil.replace(/\d+$/, '')).visao = 'completa';
  bases.cad.usuarios.push({ codigo: p.id, nome: p.nome, perfil: perfil.replace(/\d+$/, ''), turno: 'T1', ativo: true, paginaInicial: '(do perfil)' });
}
bases.cad.equipamentos.push({ codigo: 'EQ90', nome: 'Aparelho fictício', tipo: 'equipamento', ativo: true });

(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.split('?')[0] === '/' ? html : ''); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch(require('./chromium.cjs')()), erros = [];
  const entrar = (pg, p) => pg.evaluate(([id, nome]) => {
    /* o quadro continua (_vacDono): aqui se confere a guarda de dentro do módulo; a casca refaz o quadro quando entra outra pessoa (teste troca-pessoa) */
    for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = id; const k = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(k + 'vac.userId', id); localStorage.setItem(k + 'vac.user', nome); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 36e5 }));
  }, [p.id, p.nome]);
  const quieto = f => f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 });
  async function abrir(p) {
    const c = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    const pg = await c.newPage(); await pg.clock.setFixedTime(new Date('2026-12-07T08:00:00-03:00'));
    pg.on('pageerror', e => erros.push(e.message)); pg.on('dialog', d => d.accept());
    await pg.goto(base);
    await pg.evaluate(async B => {
      const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), dir = await raiz.getDirectoryHandle('00. Bases', { create: true });
      for (const [nome, texto] of B) { const w = await (await dir.getFileHandle(nome, { create: true })).createWritable(); await w.write(texto); await w.close(); }
      window.showDirectoryPicker = async () => raiz;
    }, Object.entries(ARQUIVOS).filter(([id]) => bases[id]).map(([id, nome]) => [nome, JSON.stringify(bases[id])]));
    await pg.goto(base + '#/oee'); await conectar(pg, 'Somente-Ficticio');
    await entrar(pg, p); await pg.evaluate(() => { location.hash = '#/linha'; });
    const f = await quadro(pg, 'Módulo Linha 360°');
    await f.waitForFunction(() => window.vacPagina?.pronto() && Store.perm && Store.dir && !Store.saving && Store.baseFound && App.tab === 'mapa', null, { timeout: 60000 });
    await f.locator('#cv [data-pin]').first().waitFor();
    return { c, pg, f };
  }
  const arquivo = pg => pg.evaluate(async () => {
    const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
    return JSON.parse(await (await (await (await raiz.getDirectoryHandle('00. Bases')).getFileHandle('linha360-base.json')).getFile()).text());
  });
  // a aba pela casca, como a pessoa faz (a casca reaplica a aba dela quando o quadro é trocado só por dentro)
  const config = async (pg, f) => { await pg.locator('main').getByText('Configuração', { exact: true }).first().click(); await f.waitForFunction(() => App.tab === 'config'); await f.waitForTimeout(1500); await quieto(f); };
  const planta = b => JSON.stringify({ pontos: b.pontos, areas: b.areas });
  try {
    for (const perfil of ['LIDER', 'TEC']) {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f);
      await entrar(pg, quem[perfil]); await f.evaluate(() => vacAoTrocarUsuario());
      await f.waitForFunction(() => !fmPode('configurar'));
      const antes = planta(await arquivo(pg));
      await f.locator('#main h2').first().click(); await f.waitForTimeout(1500);   // foco no módulo antes de mexer na tabela
      const botoes = f.locator('[data-ptgravar]');
      const travas = await f.evaluate(() => [...document.querySelectorAll('tr[data-pt] input, tr[data-pt] select')].map(x => x.disabled && /não permite/.test(x.title)));
      assert.ok(travas.length > 20 && travas.every(Boolean), perfil + ': nome, fluxo e caixas desabilitados, com o motivo');
      for (let i = 0; i < 2; i++) {
        assert.equal(await botoes.nth(i).isDisabled(), true, perfil + ': "Salvar alterações" desabilitado');
        assert.match(await botoes.nth(i).getAttribute('title') || '', /não permite/, perfil + ': o botão diz por quê');
      }
      // o clique também é recusado (chamado direto, como se o botão tivesse ficado habilitado depois de a sessão trocar)
      await entrar(pg, quem.PROC); await f.evaluate(() => vacAoTrocarUsuario());
      await f.fill('tr[data-pt="1"] [data-c=nome]', 'Nome sem permissão'); await entrar(pg, quem[perfil]);
      await f.waitForFunction(id => App.quem === id, quem[perfil].id);   // a troca chega sozinha, pelo "storage"
      // há rascunho de quem não pode (campo reabilitado à força): o clique tem o que recusar
      await f.evaluate(() => { document.querySelector('tr[data-pt="2"] [data-c=nome]').disabled = false; });
      await f.fill('tr[data-pt="2"] [data-c=nome]', 'Forçado');
      assert.equal(await f.evaluate(() => Object.keys(App.ptRasc).length), 1);
      await f.evaluate(async () => { document.querySelectorAll('#toasts .toast').forEach(t => t.remove()); await document.querySelector('[data-ptgravar]').onclick(); });   /* espera a recusa terminar antes de conferir a fila (juiz da rodada 3, m2) */
      assert.ok((await f.locator('#toasts .toast').allInnerTexts()).some(t => /não permite/.test(t)), perfil + ': aviso de recusa');
      assert.equal(await f.evaluate(() => Store.queue.length), 0, perfil + ': nada na fila pela tabela');
      await f.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach(t => t.remove()); return gravarSugeridos(); });
      assert.equal(await f.evaluate(() => Store.queue.length), 0, perfil + ': "Gravar vínculos sugeridos" chamado direto não grava');
      assert.ok((await f.locator('#toasts .toast').allInnerTexts()).some(t => /não permite/.test(t)), perfil + ': aviso de recusa nos sugeridos');
      // planta: arrastar com o modo de edição já ligado, salvar e desativar a área
      await f.evaluate(() => { App.edit = true; render(); });
      const pino = f.locator('#cv [data-pin="1"]'); await pino.scrollIntoViewIfNeeded(); const r = await pino.boundingBox();
      await pg.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await pg.mouse.down(); await pg.mouse.move(r.x + 80, r.y + 40, { steps: 4 }); await pg.mouse.up();
      await f.evaluate(() => { document.querySelector('#fArea').onsubmit(new Event('submit')); document.querySelector('#cfAreaDes').onclick(); });
      assert.equal(await f.evaluate(() => Store.queue.length), 0, perfil + ': nada na fila pela planta');
      await f.waitForTimeout(1200);
      assert.equal(planta(await arquivo(pg)), antes, perfil + ': base sem mudança');
      // quem pode sincroniza a mesma estação: nada da outra pessoa entra
      await entrar(pg, quem.PROC); await f.evaluate(() => vacAoTrocarUsuario());
      await pg.getByRole('button', { name: 'Sincronizar' }).first().click(); await f.waitForTimeout(1000); await quieto(f);
      const depois = await arquivo(pg);
      assert.equal(planta(depois), antes, perfil + ': o Sincronizar de quem pode não grava nada da outra pessoa');
      assert.ok(!depois.auditoria.some(a => a.por === quem[perfil].nome || a.por === quem[perfil].id), perfil + ': sem autoria na auditoria');
      // e quem pode continua gravando pelo mesmo botão
      await f.fill('tr[data-pt="1"] [data-c=nome]', 'Nome com permissão'); await f.locator('[data-ptgravar]').first().click(); await quieto(f);
      await f.waitForTimeout(500);
      assert.equal((await arquivo(pg)).pontos.find(p => p.id === '1').nome, 'Nome com permissão');
      ok(`B1 ${perfil} sem "configurar": botão desabilitado com o motivo, clique recusado, fila vazia e base intacta`);
      await c.close();
    }

    // o rascunho da tabela não passa de uma pessoa para outra
    {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f);
      const nome = f.locator('tr[data-pt="1"] [data-c=nome]'), original = await nome.inputValue();
      const trocar = async p => { await f.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove())); await entrar(pg, p); await f.evaluate(() => vacAoTrocarUsuario()); };
      const avisou = async () => (await f.locator('#toasts .toast').allInnerTexts()).some(t => /guardad/i.test(t));
      await nome.fill('Rascunho do processo'); await trocar(quem.PROC);
      assert.equal(await nome.inputValue(), 'Rascunho do processo', 'a mesma pessoa mantém o que digitou');
      for (const outra of [quem.PROC2, quem.LIDER]) {
        await trocar(quem.PROC); await nome.fill('Rascunho do processo'); await trocar(outra);
        assert.equal(await nome.inputValue(), original, outra.nome + ': não vê o rascunho do outro');
        assert.equal(await f.evaluate(() => Object.keys(App.ptRasc || {}).length), 0);
        assert.equal(await f.locator('[data-ptgravar]').first().isDisabled(), true);
        assert.ok(await avisou(), outra.nome + ': aviso de rascunho guardado');
      }
      await trocar(quem.PROC);
      assert.equal(await nome.inputValue(), 'Rascunho do processo', 'quem digitou recebe o rascunho de volta');
      ok('o rascunho da tabela fica guardado, com aviso, para quem digitou quando outra pessoa entra');
      await c.close();
    }

    // login de verdade: as chaves são gravadas no quadro do Portal e o Linha só recebe o evento "storage"
    {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f);
      const nome = f.locator('tr[data-pt="1"] [data-c=nome]'), original = await nome.inputValue();
      await pg.evaluate(() => { location.hash = '#/portal'; });
      const adm = await quadro(pg, 'Módulo Administração');
      const pelaAdm = p => adm.evaluate(([id, n]) => { for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = id; localStorage.setItem('vac.userId', id); localStorage.setItem('vac.user', n); localStorage.setItem('vac.sessao', JSON.stringify({ id, ate: Date.now() + 36e5 })); }, [p.id, p.nome]);
      const voltar = async () => { await pg.evaluate(() => { location.hash = '#/linha?tab=config'; }); await f.waitForFunction(() => App.tab === 'config'); await f.waitForTimeout(1000); };
      for (const [outra, pode] of [[quem.PROC2, true], [quem.LIDER, false]]) {
        await pelaAdm(quem.PROC); await voltar();
        await nome.fill('Rascunho do processo');
        await f.evaluate(() => { App.edit = true; render(); });
        await pg.evaluate(() => { location.hash = '#/portal'; }); await pelaAdm(outra); await voltar();
        assert.equal(await nome.inputValue(), original, outra.nome + ': não vê o rascunho do outro (login pelo Portal)');
        assert.equal(await f.evaluate(() => App.edit), false, outra.nome + ': o modo de edição fecha na troca');
        assert.equal(await f.locator('[data-ptgravar]').first().isDisabled(), true);
        assert.equal(await nome.isDisabled(), !pode, outra.nome + ': a tabela segue a permissão de quem entrou');
        if (pode) { await nome.fill('Do outro'); assert.equal(await f.locator('[data-ptgravar]').first().isDisabled(), false); await nome.fill(original); }
      }
      // desenho de contorno aberto também é fechado
      await pg.evaluate(() => { location.hash = '#/portal'; }); await pelaAdm(quem.PROC); await voltar();
      await f.evaluate(() => iniciarContorno(P('1'), false, 'ponto'));
      // o aviso sai com o quadro escondido (a pessoa está na Administração): registra o que foi avisado
      await f.evaluate(() => { window.__avisos = []; const t = window.toast; window.toast = (m, e) => { window.__avisos.push(m); return t(m, e); }; });
      await pg.evaluate(() => { location.hash = '#/portal'; }); await pelaAdm(quem.PROC2); await voltar();
      assert.equal(await f.evaluate(() => App.desenho), null, 'o desenho fecha na troca de pessoa');
      assert.ok((await f.evaluate(() => window.__avisos)).includes('Contorno em desenho cancelado: outra pessoa entrou.'), 'aviso de contorno cancelado');
      ok('login pelo quadro do Portal: rascunho não passa para o outro, edição fecha e Salvar segue a permissão de quem entrou');
      await c.close();
    }

    // o rascunho que volta não passa por cima do que outra pessoa gravou: a pessoa escolhe, ponto a ponto
    {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f);
      const campo = n => f.locator('tr[data-pt="' + n + '"] [data-c=nome]'), gravado = async n => (await arquivo(pg)).pontos.find(p => p.id === n)?.nome;
      const salvar = async () => { await f.locator('[data-ptgravar]').first().click(); await f.waitForTimeout(700); await quieto(f); };
      const trocar = async p => { await f.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove())); await entrar(pg, p); await f.evaluate(() => vacAoTrocarUsuario()); await f.waitForFunction(id => App.quem === id, p.id); };
      const toasts = async () => (await f.locator('#toasts .toast').allInnerTexts()).join(' | ');
      const originais = [await campo('1').inputValue(), await campo('2').inputValue()];
      await campo('1').fill('Meu 1'); await campo('2').fill('Meu 2'); await campo('3').fill('Meu 3');
      await trocar(quem.PROC2);
      await campo('1').fill('Do outro 1'); await campo('2').fill('Do outro 2'); await salvar();
      assert.equal(await gravado('1'), 'Do outro 1');
      await trocar(quem.PROC);
      // duas chamadas para a mesma pessoa (dois ouvintes) não apagam nem guardam de novo o rascunho
      const antesDupla = await toasts(); await f.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove()));
      await f.evaluate(() => { vacAoTrocarUsuario(); vacAoTrocarUsuario(); });
      assert.doesNotMatch(await toasts(), /ficam guardadas|cancelad|encerrad/, 'a segunda chamada não guarda nem fecha nada (juiz da rodada 3, m3)');
      assert.deepEqual(await f.evaluate(() => [App.quem, Object.keys(App.ptRasc).sort(), Object.keys(App.ptGuardado)]), [quem.PROC.id, ['1', '2', '3'], []]);
      assert.match(antesDupla, /Seu rascunho voltou: 3 ponto\(s\).*se a página for fechada/);
      assert.equal(await f.locator('[data-ptconf]').count(), 2);
      const texto = await f.locator('[data-ptconf="1"]').innerText();
      assert.match(texto, /Ponto .*mudou depois do seu rascunho/); assert.match(texto, /Na base agora: nome “Do outro 1”/); assert.match(texto, /Você tinha alterado: nome “Meu 1”/);
      assert.equal(await campo('1').inputValue(), 'Do outro 1', 'até escolher, vale a base');
      assert.equal(await campo('1').isDisabled(), true);
      assert.equal(await campo('3').inputValue(), 'Meu 3', 'o ponto que não mudou volta como estava');
      assert.match(await f.locator('[data-ptgravar]').first().innerText(), /\(1\)/);
      await salvar();
      assert.deepEqual([await gravado('1'), await gravado('2'), await gravado('3')], ['Do outro 1', 'Do outro 2', 'Meu 3'], 'Salvar não envia o que está sem escolha');
      assert.equal(await f.locator('[data-ptconf]').count(), 2);
      await f.locator('[data-ptconf="1"] [data-ptbase]').click();
      await f.locator('[data-ptconf="2"] [data-ptmeu]').click();
      assert.equal(await f.locator('[data-ptconf]').count(), 0);
      assert.equal(await campo('1').inputValue(), 'Do outro 1'); assert.equal(await campo('2').inputValue(), 'Meu 2');
      // entre a escolha e o Salvar, outra estação grava de novo o mesmo ponto: o conflito volta e nada é gravado por cima
      await pg.evaluate(async () => {
        const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'), fh = await (await raiz.getDirectoryHandle('00. Bases')).getFileHandle('linha360-base.json');
        const b = JSON.parse(await (await fh.getFile()).text()); b.rev++; b.revId = 'r-depois'; b.pontos.find(p => p.id === '2').nome = 'Terceira estação';
        const w = await fh.createWritable(); await w.write(JSON.stringify(b)); await w.close();
      });
      await salvar();
      assert.equal(await gravado('2'), 'Terceira estação', 'Salvar relê antes de gravar');
      assert.match(await f.locator('[data-ptconf="2"]').innerText(), /Na base agora: nome “Terceira estação”[\s\S]*Você tinha alterado: nome “Meu 2”/);
      await f.locator('[data-ptconf="2"] [data-ptmeu]').click(); await salvar();
      assert.equal(await gravado('2'), 'Meu 2');
      assert.equal(await gravado('1'), 'Do outro 1');
      assert.notEqual(originais[0], 'Do outro 1');
      ok('rascunho devolvido com ponto mudado: a base vale até a escolha, Salvar não envia, relê antes de gravar e a escolha é respeitada');
      await c.close();
    }

    // ponto desativado com rascunho: a alteração dele é deixada, com aviso que a nomeia, e as outras linhas são gravadas (revisão final)
    {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f);
      const antesErros = erros.length, gravado = async id => (await arquivo(pg)).pontos.find(p => p.id === id);
      await f.evaluate(() => { Store.commit({ k: 'vinculo', cod: 'EQ90', ponto: '1', base: [] }); render(); }); await quieto(f);
      await f.locator('tr[data-pt="2"] summary').click(); await f.locator('tr[data-pt="2"] [data-eq][value="EQ90"]').check();
      await f.fill('tr[data-pt="3"] [data-c=nome]', 'Linha que fica');
      await f.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach(t => t.remove()); Store.commit({ k: 'ponto', it: { id: '2', ativo: false } }); }); await quieto(f);
      await f.locator('[data-ptgravar]').first().click(); await f.waitForTimeout(1200);
      assert.deepEqual(erros.slice(antesErros), [], 'sem erro de página ao salvar');
      await quieto(f);
      assert.equal((await gravado('3'))?.nome, 'Linha que fica', 'as outras linhas são gravadas');
      assert.ok((await gravado('1')).equipamentos.includes('EQ90'), 'o equipamento não sai do ponto onde está');
      assert.ok((await f.locator('#toasts .toast').allInnerTexts()).some(t => /Ponto 2 desativado: sua alteração nele não foi gravada \(vincular EQ90\)/.test(t)), 'o aviso diz o ponto e o que ficou de fora');
      assert.equal(await f.evaluate(() => Object.keys(App.ptRasc).length), 0);
      // o que vai na operação do ponto é só o campo que mudou
      await f.evaluate(() => { window.__ops = []; const c = Store.commit.bind(Store); Store.commit = (op, o) => { window.__ops.push(JSON.parse(JSON.stringify(op))); return c(op, o); }; });
      const outroFluxo = await f.locator('tr[data-pt="3"] [data-c=fluxo]').evaluate(x => [...x.options].map(o => o.value).find(v => v !== x.value));
      await f.selectOption('tr[data-pt="3"] [data-c=fluxo]', outroFluxo); await f.locator('[data-ptgravar]').first().click(); await f.waitForTimeout(700); await quieto(f);
      assert.deepEqual(await f.evaluate(() => Object.keys(window.__ops.find(o => o.k === 'ponto').it).sort()), ['fluxo', 'id'], 'a operação leva só o campo mudado');
      ok('ponto desativado com rascunho não trava o Salvar; a operação leva só o campo mudado');
      await c.close();
    }

    // alteração recusada que ficou na fila da estação (como a versão anterior deixava): aparece com quem fez e por quê
    {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f);
      await entrar(pg, quem.LIDER); await f.evaluate(() => vacAoTrocarUsuario());
      await f.evaluate(() => Store.commit({ k: 'ponto', it: { id: '1', nome: 'Deixado na fila' } }));
      await f.waitForFunction(() => Store.lastErr && !Store.saving && Store.queue.length === 1, null, { timeout: 20000 });
      const aviso = f.locator('#l3Fila [data-fila]');
      await aviso.waitFor({ state: 'visible' });
      const erro = await f.evaluate(() => Store.lastErr);
      assert.equal((await aviso.innerText()).trim(), 'Alteração de Líder Fictício aguardando (não gravou: ' + erro + ')');
      // o motivo é o erro que houve, mesmo para quem vê sem poder configurar
      await f.evaluate(() => { Store.lastErr = 'não consegui ler a base antes de gravar (disco fictício); nada foi gravado'; topo(); });
      assert.equal((await aviso.innerText()).trim(), 'Alteração de Líder Fictício aguardando (não gravou: não consegui ler a base antes de gravar (disco fictício); nada foi gravado)');
      console.log('   erro da recusa: ' + erro);
      assert.equal(await f.locator('#l3Fila [data-vac-recuperacao]').isVisible(), true, 'a cópia de recuperação continua oferecida');
      ok('alteração que ficou na fila aparece na tela com quem fez, o motivo e a cópia de recuperação');
      await c.close();
    }

    const { c, pg, f } = await abrir(quem.PROC);
    let minutos = 0;
    // aba clicada na casca (o foco sai do módulo); o relógio anda porque o kit ignora foco repetido em menos de 1,5 s
    const sair = async () => {
      await config(pg, f);
      await pg.clock.setFixedTime(new Date(Date.parse('2026-12-07T08:00:00-03:00') + ++minutos * 60000));
    };
    await sair();
    await f.locator('#cv [data-pin="1"]').click({ button: 'right' }); await f.waitForTimeout(2000);
    assert.equal(await f.locator('#cfMenu').count(), 1, 'o menu do botão direito continua aberto');
    await f.press('#cfMenu button >> nth=0', 'Escape');
    ok('B2 depois de clicar numa aba da casca, o menu do botão direito continua aberto');
    await sair();
    await f.locator('tr[data-pt="2"] summary').click(); await f.waitForTimeout(2000);
    assert.equal(await f.locator('tr[data-pt="2"] details').getAttribute('open'), '', 'a linha da tabela continua aberta');
    ok('B2 a lista de equipamentos aberta na tabela continua aberta');

    // outra estação gravou: o menu fica, e a tela se atualiza depois de fechado, sem fechar a linha aberta
    await sair();
    await pg.evaluate(async () => {
      const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'), fh = await (await raiz.getDirectoryHandle('00. Bases')).getFileHandle('linha360-base.json');
      const b = JSON.parse(await (await fh.getFile()).text()); b.rev++; b.revId = 'r-outra'; const p3 = b.pontos.find(p => p.id === '3'); if (p3) p3.nome = 'Outra estação'; else b.pontos.push({ id: '3', nome: 'Outra estação' });
      const w = await fh.createWritable(); await w.write(JSON.stringify(b)); await w.close();
    });
    await f.locator('#cv [data-pin="1"]').click({ button: 'right' }); await f.waitForTimeout(2000);
    assert.equal(await f.locator('#cfMenu').count(), 1, 'com base nova o menu também continua aberto');
    assert.equal(await f.evaluate(() => P('3').nome), 'Outra estação', 'a base nova foi lida');
    await f.press('#cfMenu button >> nth=0', 'Escape');
    await f.waitForFunction(() => document.querySelector('tr[data-pt="3"] [data-c=nome]').value === 'Outra estação', null, { timeout: 5000 });
    assert.equal(await f.locator('tr[data-pt="2"] details').getAttribute('open'), '', 'o redesenho mantém a linha aberta');
    ok('B2 com gravação de outra estação, a tela se atualiza depois que o menu fecha e a linha continua aberta');

    // o redesenho adiado não tira o foco do que a ação do menu acabou de focar
    const gravarOutra = nome => pg.evaluate(async nome => {
      const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'), fh = await (await raiz.getDirectoryHandle('00. Bases')).getFileHandle('linha360-base.json');
      const b = JSON.parse(await (await fh.getFile()).text()); b.rev++; b.revId = 'r-' + nome; b.pontos.find(p => p.id === '3').nome = nome;
      const w = await fh.createWritable(); await w.write(JSON.stringify(b)); await w.close();
    }, nome);
    const focado = () => f.evaluate(() => { const a = document.activeElement; return [a.closest('tr[data-pt]')?.dataset.pt, a.dataset.c || (a.matches('[data-eq]') ? 'eq' : a.tagName)]; });
    for (const [acao, esperado] of [['Detalhes do ponto 1', ['1', 'nome']], ['Vincular equipamentos do cadastro', ['1', 'eq']]]) {
      await sair(); await gravarOutra(acao);
      await f.locator('#cv [data-pin="1"]').click({ button: 'right' }); await f.waitForTimeout(2000);
      await f.locator('#cfMenu').getByRole('button', { name: acao, exact: true }).click(); await f.waitForTimeout(1500);
      assert.equal(await f.evaluate(() => document.querySelector('tr[data-pt="3"] [data-c=nome]').value), acao, 'o redesenho adiado aconteceu');
      assert.deepEqual(await focado(), esperado, acao + ': o foco continua');
    }
    ok('o redesenho adiado mantém o foco que a ação do menu deu');
    await c.close();
    assert.deepEqual(erros, []);
  } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
