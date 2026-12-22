// LIMP-PIL · digitar no formulário com atividades da limpeza não pagina nem mede a cada tecla (conta as chamadas, não o tempo). Demonstração, dados fictícios.
//  1. na tecla: nenhuma paginação, medição ou plano da limpeza; o texto já fica guardado; a prévia sai uma vez, depois da pausa, e só mede a tarefa que mudou;
//  2. sair do campo, trocar a versão, salvar, imprimir, Ctrl+P e esconder a página redesenham na hora; nada sai com texto atrasado;
//  3. a prévia não mexe no cursor, na seleção nem na rolagem; fechar o formulário ou salvar não deixa redesenho para trás;
//  4. as medidas guardadas dão a mesma folha de quem mede tudo, e são refeitas ao trocar tema ou fonte.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.TESTE_PLATAFORMA || path.resolve(__dirname, '../../Plataforma.html')), ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), erros = []; page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-16T10:00:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Linha 360°'); await f.waitForSelector('#ficha');
    await f.evaluate(() => { window.print = () => { window.__impresso = document.querySelector('#fmPrint').textContent; }; ir('form'); }); await f.click('#fmNovo');
    await f.evaluate(() => { const d = App.fm.d; d.titulo = 'Teste'; d.ponto = pontos()[0].id; d.pontos = [d.ponto]; d.tarefas = cilItens().slice(0, 50).map((i, k) => ({ id: 't' + k, cil: i.id, txt: (i.id + ' · ' + i.o + ' — ' + i.crit).slice(0, 150) })); render();
      window.__n = { pag: 0, med: 0, est: 0, alt: 0 }; const conta = (nome, k) => { const o = window[nome]; if (typeof o === 'function') window[nome] = function (...a) { __n[k]++; return o.apply(this, a); }; };
      conta('fmPagsPil', 'pag'); conta('fmMedirTarefas', 'med'); conta('cilEstados', 'est'); const o = window.cilPilMedeTodas; if (o) window.cilPilMedeTodas = L => { __n.alt += L.length; return o(L); }; });
    const zera = () => f.evaluate(() => { __n.pag = __n.med = __n.est = __n.alt = 0; }), n = () => f.evaluate(() => ({ ...__n })), previa = () => f.evaluate(() => document.querySelector('#fmPrev').textContent), espera = t => f.waitForFunction(t => document.querySelector('#fmPrev').textContent.includes(t), t);
    // digita dentro da página, tecla a tecla, sem dar tempo ao relógio: o teste não depende da velocidade da máquina
    const digita = (sel, t) => f.evaluate(([sel, t]) => { const e = document.querySelector(sel); if (document.activeElement !== e) e.focus(); for (const c of t) { e.setRangeText(c, e.selectionStart, e.selectionEnd, 'end'); e.dispatchEvent(new InputEvent('input', { bubbles: true, data: c, inputType: 'insertText' })); } return { ...__n }; }, [sel, t]);

    // 1)
    for (const [sel, campo, t] of [['#fmObs', () => App.fm.d.obs, 'zq obs'], ['[data-tar="t3"]', () => App.fm.d.tarefas[3].txt, 'zq tarefa'], ['#fmTitulo', () => App.fm.d.titulo, 'zq titulo']]) { await zera();
      assert.deepEqual(await digita(sel, t), { pag: 0, med: 0, est: 0, alt: 0 }, sel + ': nada pagina nem mede na tecla'); assert.ok((await f.evaluate(campo)).includes(t), 'o texto já está guardado');
      await espera(t); const r = await n(); assert.equal(r.pag, 1, sel + ': uma paginação por redesenho'); assert.equal(r.est, 1, sel + ': um plano por redesenho'); assert.ok(r.alt <= (sel.includes('tar') ? 1 : 0), sel + ': mede só o que mudou, mediu ' + r.alt); await f.evaluate(s => document.querySelector(s).blur(), sel); assert.equal((await n()).pag, 1, 'sair sem nada pendente não redesenha'); }
    await zera(); await f.evaluate(() => { App.fm.sujo = true; render(); }); assert.equal((await n()).pag, 1, 'abrir a tela pagina uma vez'); ok('50 tarefas: 0 paginação e 0 medição por tecla; 1 paginação por redesenho, medindo só a tarefa alterada');

    // 2) na hora, sem esperar a pausa
    const jato = async (t, acao, le) => { const r = await f.evaluate(([t, acao, le]) => { const e = document.querySelector('#fmObs'); e.focus(); e.value = t; e.dispatchEvent(new Event('input', { bubbles: true })); const antes = document.querySelector('#fmPrev').textContent.includes(t); new Function(acao)(); return [antes, new Function('return ' + le)().includes(t)]; }, [t, acao, le]); assert.deepEqual(r, [false, true], acao); }, P = "document.querySelector('#fmPrev').textContent";
    await jato('sai do campo', "document.querySelector('#fmObs').blur()", P); await jato('troca a versao', "document.querySelector('[data-fmver=\"res\"]').click()", P); await jato('volta a versao', "document.querySelector('[data-fmver=\"det\"]').click()", P);
    await jato('ctrl mais p', "dispatchEvent(new Event('beforeprint'))", P); await jato('esconde a pagina', "document.dispatchEvent(new Event('visibilitychange'))", P);
    await jato('imprime agora', "document.querySelector('#fmImp').click()", "document.querySelector('#fmPrint').textContent"); await f.waitForFunction(() => (window.__impresso || '').includes('imprime agora'));
    await jato('salva agora', "document.querySelector('#fmSalvar').click()", "JSON.stringify(Store.data.formularios)+document.querySelector('#fmPrev').textContent");
    assert.equal(await f.evaluate(() => App.fm.sujo), false); await page.waitForTimeout(450); assert.equal(await f.evaluate(() => App.fm.sujo), false, 'nenhum redesenho atrasado marca o salvo como alterado');
    await jato('troca de aba', "ir('cil');ir('form')", P); ok('sair do campo, versão, Ctrl+P, esconder, imprimir, salvar e trocar de aba: texto em dia');

    // 3)
    await f.evaluate(() => { const v = document.querySelector('#fmPrev'); v.style.maxHeight = '500px'; v.scrollTop = 900; const e = document.querySelector('[data-tar="t3"]'); e.focus(); e.setSelectionRange(5, 5); }); await page.evaluate(() => scrollTo(0, 400)); const pos = async () => [...await f.evaluate(() => { const e = document.activeElement; return [e.dataset.tar, e.selectionStart, e.selectionEnd, document.querySelector('#fmPrev').scrollTop, scrollY]; }), await page.evaluate(() => scrollY)];
    const a = await pos(); await digita('[data-tar="t3"]', 'kw'); await f.evaluate(() => document.querySelector('[data-tar="t3"]').setSelectionRange(2, 7)); await espera('kw'); assert.deepEqual(await pos(), ['t3', 2, 7, a[3], a[4], a[5]], 'cursor, seleção e rolagem ficam'); assert.ok(a[3] > 0 && a[4] + a[5] > 0);
    await digita('#fmObs', 'fechar'); await f.click('#fmVolta'); await page.waitForTimeout(450); assert.deepEqual(await f.evaluate(() => [App.fm.d, App.fm.sujo]), [null, false], 'formulário fechado não volta a ficar alterado'); ok('cursor, seleção e rolagem não se mexem; fechar não deixa redesenho pendente');

    // 4)
    const r4 = await f.evaluate(() => { const A = cilItens(), R = []; let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, d = { id: 'F', titulo: 'T', tipo: 'limpeza', emissao: hoje(), porPag: 2, status: 'aberto', fotos: [], pontos: [], obs: '', exec: { aval: {} }, tarefas: A.slice(0, 40).map((i, k) => ({ id: 't' + k, cil: i.id, txt: i.id + ' · ' + i.o })) };
      for (let k = 0; k < 40; k++) { const t = d.tarefas[Math.floor(rnd() * d.tarefas.length)]; if (k % 4 === 0) d.tarefas.splice(Math.floor(rnd() * d.tarefas.length), 1); else if (k % 4 === 1) d.exec.aval[t.id] = 'nc'; else t.txt = (t.txt + ' palavra'.repeat(1 + Math.floor(rnd() * 9))).slice(0, 200); for (const m of ['det', 'res']) { const g = fmPaginasHtml(d, m); FmMed.as = ''; if (g !== fmPaginasHtml(d, m)) R.push(k + m); } }
      const mede = fn => { fmPaginasHtml(d, 'det'); __n.alt = 0; fn(); fmPaginasHtml(d, 'det'); return __n.alt > 0; }, st = document.createElement('style'), th = document.documentElement.getAttribute('data-theme');
      return [R, mede(() => {}), mede(() => document.documentElement.setAttribute('data-theme', th === 'dark' ? 'light' : 'dark')), mede(() => { st.textContent = '.fm-pg{font-family:monospace!important}'; document.head.append(st); }), mede(() => st.remove()), mede(() => document.fonts.dispatchEvent(new Event('loadingdone')))]; });
    assert.deepEqual(r4, [[], false, true, true, true, true], 'guardado = medido de novo; tema e fonte limpam'); ok('80 folhas iguais com e sem o guardado; tema e fonte refazem as medidas');
    assert.deepEqual(erros, []); console.log('OK form-digitar');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
