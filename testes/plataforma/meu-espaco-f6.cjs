// Plataforma 1.8.121 · Meu espaço, fase 6: evidência como arquivo na pasta (docs/PLANO-MEU-ESPACO.md). Pasta fictícia em OPFS, dados fictícios.
// Prova: o arquivo vai para Iniciativas/Anexos/<ação>/ e a base guarda só a referência; mesmo nome não sobrescreve (nome_2); PDF e texto
// abrem na prévia com o tipo fixado, HTML só é baixado; arquivo que sumiu da pasta avisa; acima de 20 MB recusa; sem pasta (demonstração) o
// botão fica desligado.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
(async () => {
  await abrir('inic', 'Módulo Iniciativas / Ações', async (f, p, erros) => {
    await f.waitForFunction(() => typeof Store !== 'undefined' && Store.dir && Store.perm && typeof AnexoAc !== 'undefined', null, { timeout: 60000 });
    await f.evaluate(() => { Store.commit({ k: 'nova', a: { id: 'AC-ANEXO-T', titulo: 'Ação com anexo (fictícia)', descricao: '', status: 'em andamento', prioridade: 'media', responsavel: '', responsavelId: '', apoios: [], apoiosIds: [], prazo: null, criadaEm: '2026-11-15T10:00:00Z', origem: { tipo: 'manual' }, vinculos: [], checklist: [], comentarios: [], evidencias: [] } }); App.sel = 'AC-ANEXO-T'; App.f.fechadas = true; ir('acoes'); });
    assert.equal(await f.locator('#evArqBt').isDisabled(), false, 'com a pasta conectada o botão fica ligado');
    const sobe = async (name, mimeType, txt) => { await f.setInputFiles('#evArq', { name, mimeType, buffer: Buffer.from(txt) }); };
    await sobe('relatorio.pdf', 'application/pdf', '%PDF-1.4 fictício');
    await f.waitForFunction(() => Store.data.acoes.find(a => a.id === 'AC-ANEXO-T').evidencias.length === 1);
    await sobe('relatorio.pdf', 'application/pdf', '%PDF-1.4 fictício 2');
    await sobe('pagina.html', 'text/html', '<script>localStorage.setItem("anexo.inic.rodou","1")</script>');
    await sobe('leitura.txt', 'text/plain', 'texto fictício');
    await f.waitForFunction(() => Store.data.acoes.find(a => a.id === 'AC-ANEXO-T').evidencias.length === 4);
    const r = await f.evaluate(async () => {
      const ev = Store.data.acoes.find(a => a.id === 'AC-ANEXO-T').evidencias.map(e => e.arquivo);
      const d = await Store.sub('Iniciativas/Anexos/AC-ANEXO-T'), nomes = []; for await (const [n] of d.entries()) nomes.push(n);
      return { ev, nomes: nomes.sort(), base: JSON.stringify(Store.data).includes('PDF-1.4') };
    });
    const nm = r.ev.map(c => c.replace('Iniciativas/Anexos/AC-ANEXO-T/', ''));
    assert.ok(nm.every(n => /^\d{8}-\d{6}_[0-9a-f]{8}_(relatorio\.pdf|pagina\.html|leitura\.txt)$/.test(n)), 'nome único: data-hora + código + nome original: ' + nm.join(', '));
    assert.equal(new Set(nm).size, 4, 'dois envios do mesmo nome viram dois arquivos (nada sobrescrito)');
    assert.deepEqual(r.nomes, nm.slice().sort(), 'a pasta tem exatamente os 4 arquivos referenciados');
    assert.equal(r.base, false, 'a base guarda só a referência, não o conteúdo');
    console.log('ok arquivo na pasta Iniciativas/Anexos/<ação>/ com nome único (nada sobrescrito), base só com a referência');

    // abrir: prévia com tipo fixado; HTML só baixa
    const abre = await f.evaluate(async () => {
      const out = {}, open = window.open, click = HTMLAnchorElement.prototype.click, criar = URL.createObjectURL, tipos = [];
      URL.createObjectURL = b => { tipos.push(b.type); return criar.call(URL, b); };
      window.open = u => { out.aberto = (out.aberto || 0) + 1; return {}; }; HTMLAnchorElement.prototype.click = function () { out.baixado = (out.baixado || 0) + 1; };
      const ev = Store.data.acoes.find(a => a.id === 'AC-ANEXO-T').evidencias, cam = s => ev.find(e => e.arquivo.endsWith('_' + s)).arquivo;
      try { for (const n of ['relatorio.pdf', 'leitura.txt', 'pagina.html']) await AnexoAc.abrir(cam(n)); }
      finally { window.open = open; HTMLAnchorElement.prototype.click = click; URL.createObjectURL = criar; }
      return { ...out, tipos, rodou: localStorage.getItem('anexo.inic.rodou') };
    });
    assert.deepEqual(abre, { aberto: 2, baixado: 1, tipos: ['application/pdf', 'text/plain;charset=utf-8', 'text/html'], rodou: null }, 'PDF e texto na prévia com o tipo fixado; HTML só baixa e não roda');
    console.log('ok PDF e texto abrem na prévia com o tipo fixado; HTML só é baixado');

    // arquivo que sumiu
    const sumiu = await f.evaluate(async () => { const c = Store.data.acoes.find(a => a.id === 'AC-ANEXO-T').evidencias.find(e => e.arquivo.endsWith('_leitura.txt')).arquivo, d = await Store.sub('Iniciativas/Anexos/AC-ANEXO-T'); await d.removeEntry(c.split('/').pop()); const msgs = [], t0 = window.toast; window.toast = (m, e) => msgs.push([m, !!e]); try { await AnexoAc.abrir(c); } finally { window.toast = t0; } return msgs; });
    assert.ok(sumiu.length === 1 && /Não encontrei .*_leitura\.txt/.test(sumiu[0][0]) && sumiu[0][1], 'arquivo que sumiu avisa: ' + JSON.stringify(sumiu));
    console.log('ok arquivo que sumiu da pasta avisa');

    // limite e sem pasta
    const lim = await f.evaluate(async () => { let m = ''; try { await AnexoAc.salvar('AC-ANEXO-T', { name: 'grande.pdf', size: 21 * 1024 * 1024 }); } catch (e) { m = e.message; } const t = Store.test; Store.test = true; const pronto = AnexoAc.pronto(); Store.test = t; return { m, pronto }; });
    assert.deepEqual(lim, { m: 'o arquivo passa de 20 MB', pronto: false }, 'acima de 20 MB recusa; sem pasta (demonstração) não anexa');
    const par = await f.evaluate(async () => { const [x, y] = await Promise.all([AnexoAc.salvar('AC-ANEXO-T', new File(['a'], 'mesmo.txt')), AnexoAc.salvar('AC-ANEXO-T', new File(['b'], 'mesmo.txt'))]); const ler = async c => (await (await AnexoAc.handle(c)).getFile()).text(); return [x !== y, await ler(x), await ler(y)]; });
    assert.deepEqual(par, [true, 'a', 'b'], 'dois envios do mesmo nome ao mesmo tempo: dois arquivos, cada um com o seu conteúdo');
    console.log('ok dois envios simultâneos do mesmo nome não se sobrescrevem');
    console.log('ok acima de 20 MB recusa; na demonstração o botão fica desligado');
    const semPerm = await f.evaluate(async () => { const v0 = window.vacPode; window.vacPode = (m, fn) => fn !== 'lancar'; render(); await new Promise(r => setTimeout(r, 50)); const d = document.querySelector('#evArqBt').disabled; window.vacPode = v0; render(); return d; });
    assert.equal(semPerm, true, 'perfil sem lançar: botão de anexar travado');
    await f.evaluate(() => { window.__vp0 = window.vacPode; window.vacPode = (m, fn) => fn !== 'lancar'; });
    await f.setInputFiles('#evArq', { name: 'proibido.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
    await new Promise(r => setTimeout(r, 300));
    assert.equal(await f.evaluate(() => { window.vacPode = window.__vp0; return Store.data.acoes.find(a => a.id === 'AC-ANEXO-T').evidencias.some(e => /proibido/.test(e.arquivo || '')); }), false, 'sem lançar: o arquivo não é anexado');
    console.log('ok perfil sem "lançar" não anexa arquivo');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  });
})().catch(e => { console.error(e); process.exit(1); });
