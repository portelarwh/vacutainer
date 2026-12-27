// Plataforma 1.8.122/1.8.126 · BASE-VAZIA (pedido do responsável, 30/11/2026): numa pasta nova, a base de uma página com exatamente 0 bytes (gravação
// interrompida ao criar o arquivo) conta como ausente, como o cadastro (E02): a página não diz "não consegui ler" e a primeira gravação cria a
// base no lugar do arquivo vazio. Conteúdo inválido continua erro (não é apagado). Pasta fictícia em OPFS, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
(async () => {
  const cache = await generate(), html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')());
  const abrir = async (alvo, conteudo, semJanela) => {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept().catch(() => {}));   /* o diálogo de criar base de uma página pode chegar enquanto o contexto fecha (CI do PR 222): aceitar sem derrubar o processo */
    await p.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    /* diagnóstico (22/12/2026): guarda as leituras recusadas na janela da casca (nome do erro e arquivo), para a falha do chip trazer a causa */
    await p.addInitScript(() => { if (window.top !== window) return; window.__leiturasRecusadas = []; const t = File.prototype.text;
      File.prototype.text = function () { const nome = this.name; return t.call(this).catch(e => { window.__leiturasRecusadas.push(nome + ': ' + e.name + ' · ' + e.message); throw e; }); }; });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/');
    await p.evaluate(async ({ bases, files, alvo, conteudo }) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Nova-Ficticia', { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
      for (const [id, file] of Object.entries(files)) { if (!bases[id]) continue; const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(id === alvo ? conteudo : JSON.stringify(bases[id])); await w.close(); }
      window.showDirectoryPicker = async () => root; }, { bases: cache.bases, files, alvo, conteudo });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/#/oee');
    await require('./conectar-pasta.cjs')(p, 'Pasta-Nova-Ficticia');
    await p.evaluate(() => { const pr = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(pr + 'vac.userId', '9099'); localStorage.setItem(pr + 'vac.user', 'Pessoa Fictícia de Verificação'); localStorage.setItem(pr + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); });
    await p.evaluate(r => { location.hash = '#/' + r; }, alvo);
    const arquivo0 = () => p.evaluate(async n => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Nova-Ficticia')).getDirectoryHandle('00. Bases'); const fl = await (await d.getFileHandle(n)).getFile(); return { size: fl.size, txt: await fl.text() }; }, files[alvo]);
    if (semJanela) return { ctx, p, arquivo: arquivo0 };
    let f = null;   /* a janela da página pelo PAGE.id (o título muda quando a base tem erro) */
    for (let i = 0; i < 120 && !f; i++) { for (const fr of p.frames()) { try { if (await fr.evaluate(id => typeof PAGE !== 'undefined' && PAGE.id === id, alvo)) { f = fr; break; } } catch (e) { } } if (!f) await p.waitForTimeout(500); }
    if (!f) { await p.screenshot({ path: '/tmp/claude-0/bv-falha.png' }); throw new Error('janela da página ' + alvo + ' não apareceu: ' + p.frames().map(x => x.url().slice(0, 40)).join(' | ')); }
    await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    const arquivo = () => p.evaluate(async n => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Nova-Ficticia')).getDirectoryHandle('00. Bases'); const fl = await (await d.getFileHandle(n)).getFile(); return { size: fl.size, txt: await fl.text() }; }, files[alvo]);
    return { ctx, p, f, erros, arquivo };
  };
  try {
    // 1) Iniciativas, Equipamentos e Linha 360°: 0 bytes → base ausente; a primeira gravação cria a base
    for (const alvo of ['inic', 'equip', 'linha']) {
      const { ctx, f, erros, arquivo } = await abrir(alvo, '');
      await f.waitForFunction(() => typeof Store !== 'undefined' && Store.dir && Store.perm, null, { timeout: 60000 });
      const t0 = (await f.locator('body').innerText()).replace(/\s+/g, ' ');
      assert.doesNotMatch(t0, /Não consegui ler|JSON inválido/, alvo + ': arquivo vazio não é erro de leitura');
      const leu = await f.evaluate(async () => { try { const r = await Store.ler(); return r === null ? 'ausente' : (r && r.schemaVersion ? 'criada' : 'outro'); } catch (e) { return 'erro: ' + e.message; } });
      assert.ok(['ausente', 'criada'].includes(leu), alvo + ': 0 bytes conta como ausente (ou a página já criou a base ao conectar): ' + leu);
      console.log(`ok ${alvo}: base com 0 bytes conta como ausente (sem "não consegui ler")`);
      if (alvo === 'inic') {
        await f.evaluate(() => Store.commit({ k: 'nova', a: { id: 'AC-BV-1', titulo: 'Primeira ação na pasta nova (fictícia)', descricao: '', status: 'a fazer', prioridade: 'media', responsavel: '', responsavelId: '', apoios: [], apoiosIds: [], prazo: null, criadaEm: '2026-11-27T13:00:00Z', origem: { tipo: 'manual' }, vinculos: [], checklist: [], comentarios: [], evidencias: [] } }));
        let a = null; for (let i = 0; i < 40; i++) { await f.waitForTimeout(500); a = await arquivo(); if (a.txt.includes('AC-BV-1')) break; }
        const d = JSON.parse(a.txt);
        assert.ok(a.size > 0 && d.schema === 'vac-iniciativas' && d.schemaVersion === 2 && !!d.baseId && d.acoes.some(x => x.id === 'AC-BV-1'), 'a primeira gravação cria a base no lugar do arquivo vazio');
        console.log('ok inic: a primeira gravação cria a base (schema, schemaVersion e a ação) no lugar do arquivo vazio');
      }
      assert.deepEqual(erros, [], alvo + ': sem erro de JavaScript'); await ctx.close();
    }
    // 2) conteúdo inválido (não vazio) continua erro e não é apagado
    { const { ctx, p, arquivo } = await abrir('inic', '{"cortado":', true);
      await p.getByText('Unexpected end of JSON input').first().waitFor({ timeout: 60000 });   /* a plataforma não abre a página com a base ilegível e oferece tentar de novo */
      await p.getByRole('button', { name: 'Tentar conexão novamente' }).waitFor();
      assert.equal((await arquivo()).txt, '{"cortado":', 'arquivo com conteúdo inválido fica como está');
      console.log('ok conteúdo inválido (não vazio) continua erro de leitura e o arquivo não é tocado');
      await ctx.close(); }
    // 3) os leitores das outras páginas tratam 0 bytes como ausente
    const leitor = {
      oee: async () => { for (let i = 0; i < 120; i++) { if (/não tem o arquivo oee-vacutainer-base\.json/.test(document.body.innerText)) return 'ausente'; if (Store.S && Store.S.backend) { const r = await Store.S.backend.read(); return r === null ? 'ausente' : 'lido'; } await new Promise(r => setTimeout(r, 500)); } return 'sem resposta'; },   /* pasta sem a base: a Produção pergunta "Criar base nesta pasta?"; até 60 s (a CI do PR 220 passou dos 30 s) */
      paradas: async () => { const r = await Store.readJSON(PAGE.baseFile); return r === null ? 'ausente' : 'lido'; },
      perdas: async () => { try { await readRemote(); return 'lido'; } catch (e) { return vacNaoAchou(e) ? 'ausente' : 'erro:' + e.message; } },
      gel: async () => { const r = await fsReadBase(); return r === null ? 'ausente' : 'lido'; },
      portal: async () => { try { await Store.readRemote(); return 'lido'; } catch (e) { return vacNaoAchou(e) ? 'ausente' : 'erro:' + e.message; } }
    };
    for (const alvo of ['oee', 'paradas', 'perdas', 'gel', 'portal']) {
      const { ctx, p, f, arquivo } = await abrir(alvo, '');
      await f.waitForFunction(alvo === 'oee' ? () => typeof Store !== 'undefined' && Store.S && Store.S.backend : alvo === 'paradas' ? () => typeof Store !== 'undefined' && Store.readJSON && Store.dir : alvo === 'perdas' ? () => typeof ST !== 'undefined' && ST.dir : alvo === 'gel' ? () => typeof FS !== 'undefined' && FS.base : () => typeof Store !== 'undefined' && Store.dir, null, { timeout: 60000 }).catch(() => {});
      let r = await f.evaluate(leitor[alvo]).catch(e => 'falhou: ' + e.message);
      /* o teste lê fora da fila da página enquanto ela pode estar criando a base no lugar do arquivo vazio: o navegador recusa ler um arquivo que mudou
         entre pegar e ler (NotReadableError, "could not be read"; CI da main, 17/12/2026). Só esse caso lê de novo; outro erro segue reprovando */
      for (let i = 0; i < 4 && /could not be read/.test(String(r)); i++) { await f.waitForTimeout(300); r = await f.evaluate(leitor[alvo]).catch(e => 'falhou: ' + e.message); }
      if (r === 'lido') { const a = await arquivo(); try { if (a.size > 0 && JSON.parse(a.txt).schemaVersion) r = 'criada'; } catch (e) { } }   /* a página já criou a base no lugar do arquivo vazio */
      assert.ok(['ausente', 'criada'].includes(r), alvo + ': base com 0 bytes conta como ausente (ou já foi criada): ' + r);
      const t0 = (await f.locator('body').innerText()).replace(/\s+/g, ' ');
      assert.doesNotMatch(t0, /Unexpected end of JSON input|JSON inválido/, alvo + ': sem erro de JSON na tela');
      /* 1.8.126 · a casca também conta 0 bytes como ausente: o chip de situação não fica em "Erro a conferir" (relato do Gel e do Waste) */
      if (alvo === 'portal') {   /* BASE-VAZIA (22/12/2026): a base que a Administração cria no lugar do arquivo vazio já sai com o resumo (exports);
           sem ele a casca a lia como "não publica um resumo compatível" e ficava em "Erro a conferir" (falha intermitente deste teste) */
        let a = null; for (let i = 0; i < 60; i++) { a = await arquivo(); if (a.size > 0) break; await f.waitForTimeout(250); }
        const d = JSON.parse(a.txt);
        assert.ok(d.exports && d.exports.exportsVersion === 1, 'portal: a base criada já publica o resumo (rev ' + d.rev + ', chaves ' + Object.keys(d).join(',') + ')');
      }
      const casca = (await p.locator('body').innerText()).replace(/\s+/g, ' ');
      /* diagnóstico (22/12/2026): 1 falha em 22 execuções, causa desconhecida; ao falhar, mostra o Status da casca e as leituras recusadas. A exigência não muda */
      let diag = '';
      if (/Erro a conferir/.test(casca)) {
        const dica = await p.locator('.status-chip').getAttribute('title', { timeout: 5000 }).catch(() => '');
        await p.locator('.status-chip').click({ timeout: 5000 }).catch(() => {});
        const status = (await p.locator('dialog[open]').innerText({ timeout: 5000 }).catch(e => 'Status não abriu: ' + e.message.split('\n')[0])).replace(/\s+/g, ' ').slice(0, 2000);
        const recusas = await p.evaluate(() => (window.__leiturasRecusadas || []).join(' | ')).catch(e => 'indisponível: ' + e.message);
        diag = '\n  Chip: ' + dica + '\n  Status da casca: ' + status + '\n  Leituras recusadas na casca: ' + (recusas || 'nenhuma');
      }
      assert.doesNotMatch(casca, /Erro a conferir/, alvo + ': a casca não marca erro pela base vazia' + diag);
      console.log(`ok ${alvo}: base com 0 bytes conta como ausente (${r})`);
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
