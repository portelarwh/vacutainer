// Plataforma 3.2.32 · MOEDA-BRL (auditoria dos motores, 07/12/2026): a KKBC_ORD do Waste só entra em BRL.
//  - outra moeda (ou valor de moeda não reconhecido) bloqueia o Importar, sem opção de confirmar, com a mensagem fixa;
//  - sem a coluna Moeda (ou moeda em branco): importação inválida, sem confirmação manual (decisão do responsável, 07/12/2026);
//  - a moeda faz parte da assinatura anti-duplicata (linha USD não some antes do aviso), assim como Origem e Desv. empregado;
//  - cabeçalho "Moeda da área de contabilidade de custo" não vira a moeda "DA";
//  - reimportar uma ordem com menos componentes exige confirmação e fica registrado;
//  - linha antiga em outra moeda e "moeda padrão" antiga aparecem em Qualidade dos dados.
// Dados fictícios (demonstração); nada é gravado na pasta.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const amostra = fs.readFileSync(path.resolve(__dirname, '../amostras/kkbc_lista_grupos.txt'), 'utf8');
const MSG = 'Moeda incorreta para importação de Waste. Exporte a KKBC_ORD em BRL e tente novamente.';
const ORD = '114562781';
// a amostra vem em USD; aqui cada variante troca a coluna Moeda (ou a remove) e o número da ordem
const variante = (moeda, ordem = ORD) => amostra.split('\n').map(l => {
  if (!l.startsWith('|')) return l.replace(ORD, ordem);
  const c = l.split('|'); const j = c.findIndex(x => /^(USD|BRL)$/.test(x.trim()));
  if (j > 0) c[j] = moeda == null ? '     ' : moeda.padEnd(5);
  return c.join('|');
}).join('\n');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept('Pessoa de teste'));
    await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await (await page.locator('iframe[title="Módulo Waste"]').elementHandle()).contentFrame();
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows);
    await f.waitForFunction(() => ORDX.idx && OEE.src, null, { timeout: 15000 });
    await f.evaluate(() => { const b = [...document.querySelectorAll('[data-tab],button')].find(x => /Importar/.test(x.textContent) && x.offsetParent); if (b) b.click(); });
    await page.waitForTimeout(300);

    const colar = async (txt, per = '2026-11') => {
      await f.evaluate(([t, p]) => { document.querySelector('#impPer').value = p; document.querySelector('#impTxt').value = t; interpretPaste(); }, [txt, per]);
      await page.waitForTimeout(450);
      return f.evaluate(() => { const b = document.querySelector('#btnDoImp'); const pv = document.querySelector('#impPrev').innerText;
        return { dis: !b || b.disabled, msg: pv.includes('Moeda incorreta para importação de Waste'), ok: /Moeda conferida: tudo em BRL/.test(pv), naoId: /Importação inválida: o arquivo não tem a coluna Moeda/.test(pv), ck: !!document.querySelector('#moedaOk'), sk: !!document.querySelector('#substOk'), n: IMP && IMP.R ? IMP.R.recs.length : null, dup: IMP && IMP.R ? IMP.R.dupI : null }; });
    };
    const importar = async () => { await f.evaluate(() => doImport()); await page.waitForTimeout(700); };
    const linhas = ord => f.evaluate(o => B.rows.filter(r => r.ordem === o && !r.sup).map(r => ({ comp: r.comp, moeda: r.moeda, cR: r.cR })), ord);

    // 1) BRL informado na coluna: libera sem confirmação, grava BRL
    const p1 = await colar(variante('BRL', '555000001'));
    assert.ok(p1.ok && !p1.dis && !p1.ck && !p1.msg && p1.n === 15, '1) BRL: ' + JSON.stringify(p1));
    await importar();
    let L1 = await linhas('555000001');
    assert.equal(L1.length, 15); assert.ok(L1.every(r => r.moeda === 'BRL'));
    const cRbrl = +L1.reduce((a, r) => a + (r.cR || 0), 0).toFixed(2);
    console.log('ok 1) BRL na coluna Moeda: importa sem confirmação; linhas gravadas com moeda BRL');

    // 2) mesma ordem em USD (arquivo separado): bloqueado, sem checkbox, nada muda; doImport() direto também recusa
    const p2 = await colar(variante('USD', '555000001'));
    assert.ok(p2.dis && p2.msg && !p2.ck && !p2.ok, '2) USD: ' + JSON.stringify(p2));
    await importar();
    const L2 = await linhas('555000001');
    assert.equal(L2.length, 15); assert.equal(+L2.reduce((a, r) => a + (r.cR || 0), 0).toFixed(2), cRbrl);
    assert.ok(L2.every(r => r.moeda === 'BRL'), 'a ordem em BRL continua como estava');
    const tx = await f.evaluate(() => document.querySelector('#impPrev').innerText);
    assert.ok(tx.includes(MSG), 'mensagem fixa: ' + tx.slice(0, 200));
    console.log('ok 2) mesma ordem em USD: bloqueada com a mensagem fixa, sem confirmação; a base não muda (inclusive chamando doImport direto)');

    // 3) BRL + USD no mesmo arquivo, valores iguais: a linha USD NÃO some antes do aviso
    const mix = variante('BRL', '555000002') + '\n' + variante('USD', '555000002');
    const p3 = await colar(mix);
    assert.ok(p3.dis && p3.msg && p3.dup === 0 && p3.n === 30, '3) BRL+USD: ' + JSON.stringify(p3));
    console.log('ok 3) BRL e USD no mesmo arquivo: nenhuma linha descartada como repetida (30 lidas), importação bloqueada');

    // 4) valor de moeda não reconhecido ("REAIS"): bloqueado; sem erro de página
    const p4 = await colar(variante('REAIS', '555000003'));
    assert.ok(p4.dis && p4.msg && !p4.ck, '4) REAIS: ' + JSON.stringify(p4));
    console.log('ok 4) moeda não reconhecida (REAIS): bloqueada');

    // 5) sem coluna Moeda (decisão do responsável, 07/12/2026): importação inválida, sem confirmação manual; o cabeçalho "Moeda da área…" não vira a moeda "DA"
    const semCol = variante(null, '555000004');
    assert.ok(/Moeda da área/.test(semCol), 'a amostra tem o cabeçalho "Moeda da área…"');
    const p5 = await colar(semCol);
    assert.ok(p5.naoId && !p5.ck && p5.dis && !p5.msg && p5.n === 15, '5) sem coluna: ' + JSON.stringify(p5));
    const dom = await f.evaluate(() => [...new Set(IMP.R.recs.map(r => r.moeda || ''))]);
    assert.deepEqual(dom, [''], 'nenhuma linha ficou com a moeda "DA"');
    await importar();   // o botão está desabilitado e o guarda do doImport também recusa
    assert.equal((await linhas('555000004')).length, 0, 'arquivo sem a coluna Moeda não grava nada');
    console.log('ok 5) sem a coluna Moeda: importação inválida (sem opção de confirmar), não vira "DA" e nada é gravado');

    // 6) cabeçalho "Moeda: USD" da ordem (sem coluna): bloqueia; "Moeda da área…" não é lido como moeda
    const cab = variante(null, '555000005').replace(/^( *Moeda da área de contabilidade de custo.*)$/m, 'Moeda USD\n$1');
    const p6 = await colar(cab);
    assert.ok(p6.dis && p6.msg && !p6.ck, '6) Moeda USD no cabeçalho: ' + JSON.stringify(p6));
    console.log('ok 6) "Moeda USD" no cabeçalho da ordem: bloqueada');

    // 7) integridade da substituição: reimportar a ordem 555000001 sem um componente exige confirmação e fica registrado
    const sem1 = variante('BRL', '555000001').split('\n').filter(l => !/17132AAB/.test(l)).join('\n');
    const p7 = await colar(sem1);
    assert.ok(p7.sk && p7.dis && !p7.msg && p7.n === 14, '7) arquivo parcial: ' + JSON.stringify(p7));
    await importar();   // sem a confirmação: recusa
    assert.equal((await linhas('555000001')).length, 15, 'sem confirmar, a ordem não é substituída');
    await f.evaluate(() => { const c = document.querySelector('#substOk'); c.checked = true; c.dispatchEvent(new Event('change')); });
    await importar();
    assert.equal((await linhas('555000001')).length, 14);
    const imp7 = await f.evaluate(() => B.imports[B.imports.length - 1]);
    assert.ok(imp7.substituicaoReduzida && imp7.substituicaoReduzida[0] && imp7.substituicaoReduzida[0].ordem === '555000001' && imp7.substituicaoReduzida[0].perdidos.includes('17132AAB'), 'registro: ' + JSON.stringify(imp7.substituicaoReduzida));
    console.log('ok 7) arquivo parcial: pede confirmação, não substitui sem ela e registra o componente que sumiu');

    // 8) reimportar completo (mesmos componentes): sem pedido extra
    const p8 = await colar(variante('BRL', '555000001'));
    assert.ok(!p8.sk && !p8.dis && p8.ok, '8) reimportação completa: ' + JSON.stringify(p8));
    console.log('ok 8) reimportar a ordem completa em BRL: sem confirmação extra');

    // 9) assinatura anti-duplicata (parser real): linha repetida em tudo menos Origem, ou menos Desv.qtd., continua; a idêntica some
    const base9 = variante('BRL', '555000006').split('\n');
    const iHdr = base9.findIndex(l => /\|\s*Origem\s*\|/.test(l) && /Desv\.qtd\./.test(l)), hdr = base9[iHdr].split('|').map(x => x.trim());
    const iO = hdr.indexOf('Origem'), iQ = hdr.indexOf('Desv.qtd.');
    const iL = base9.findIndex((l, i) => i > iHdr && l.includes('17132AAB')), cel = base9[iL].split('|');
    const copia = f2 => { const c = cel.slice(); f2(c); return c.join('|'); };
    const com = extra => { const b = base9.slice(); b.splice(iL + 1, 0, extra); return b.join('\n'); };   /* a cópia entra logo abaixo da original, dentro do mesmo grupo */
    const nOrig = (await colar(com(copia(c => { c[iO] = c[iO].replace('17132AAB', '17132AAC'); })))).n;
    const nDq = (await colar(com(copia(c => { c[iQ] = '     -9,99'; })))).n;
    const idem = await colar(com(copia(() => {})));
    assert.ok(nOrig === 16 && nDq === 16 && idem.n === 15 && idem.dup === 1, `9) assinatura: só Origem diferente=${nOrig}, só Desv.qtd. diferente=${nDq}, idêntica=${idem.n} (repetidas ${idem.dup})`);
    const dupla = await colar(variante('BRL', '555000006') + '\n' + variante('BRL', '555000006'));
    assert.ok(dupla.n === 15 && dupla.dup > 0 && dupla.ok, '9) colar duas vezes: ' + JSON.stringify(dupla));
    console.log('ok 9) assinatura: Origem, Moeda e Desv.qtd. distinguem a linha; a repetição idêntica e a colagem em dobro continuam deduplicadas');

    // 10) Qualidade dos dados: linha gravada em USD (antiga) e moeda padrão antiga
    const q = await f.evaluate(() => { const r = B.rows.find(x => x.ordem === '555000001' && !x.sup); r.moeda = 'USD'; B.config.moedaPadrao = 'USD'; const t = qualityIssues().map(x => x.tit); r.moeda = 'BRL'; delete B.config.moedaPadrao; return t; });
    assert.ok(q.includes('Linhas em moeda diferente de BRL'), 'qualidade: ' + q);
    const q2 = await f.evaluate(() => { B.config.moedaPadrao = 'USD'; B.rows.find(x => !x.sup && x.ordem === '555000001').moeda = undefined; const t = qualityIssues().map(x => x.tit); delete B.config.moedaPadrao; B.rows.find(x => !x.sup && x.ordem === '555000001').moeda = 'BRL'; return t; });
    assert.ok(q2.includes('Moeda padrão antiga ignorada'), 'qualidade (moeda padrão antiga): ' + q2);
    console.log('ok 10) Qualidade dos dados aponta linha antiga em outra moeda e a moeda padrão antiga');

    // Moeda BRL em cabeçalho não autoriza lista sem coluna nem preenche célula vazia.
    const semMoedaComCab = semCol.replace(/^( *Moeda da área de contabilidade de custo.*)$/m, 'Moeda BRL\n$1');
    assert.ok((await colar(semMoedaComCab)).naoId, 'cabeçalho BRL sem coluna de moeda fica bloqueado');
    const comBranco = variante('BRL', '555000007').split('\n').map(l => l.includes('17132AAB') ? l.replace('|BRL  |', '|     |') : l).join('\n')
      .replace(/^( *Moeda da área de contabilidade de custo.*)$/m, 'Moeda BRL\n$1');
    assert.ok((await colar(comBranco)).naoId, 'cabeçalho BRL não completa moeda de uma linha');

    const grade = ['Ordem','Origem','Material','Custos teór.totais','Total custos reais','Desvio de qtd.empregada','Unidade','Moeda','Grupo de elementos (Texto)'];
    const linha = ['555000008','4017/FICT','FICT',10,100,90,'UN','BRL','Materials'];
    const gradeCom = (...linhas) => [grade, ...linhas].map(l => l.join('\t')).join('\n');
    const testeGrupo = await colar(gradeCom(linha, ['555000008','4017/LABOR','',10,20,10,'HRS','USD','Labor Activity']));
    assert.ok(testeGrupo.dis && testeGrupo.msg && testeGrupo.n===1, 'USD rejeita o arquivo antes de gravar outros grupos');
    const testeRejeitada = await colar(gradeCom(linha, ['555000008','4017/FICT2','FICT2',10,'inválido',12,'UN','USD','Materials']));
    assert.ok(testeRejeitada.dis && testeRejeitada.msg && testeRejeitada.n===1, 'linha inválida em USD participa da validação de moeda');
    const semOrigem = await colar(gradeCom(linha, ['555000008','','FICT2',10,20,10,'UN','USD','Materials']));
    assert.ok(semOrigem.dis && semOrigem.msg && semOrigem.n===1, 'item em USD sem Origem também bloqueia');
    const subtotal = await colar(gradeCom(linha, grade, ['', '', '', '', '', '', '', '', '']));
    assert.ok(subtotal.ok && !subtotal.dis && subtotal.n===1, 'cabeçalho de outra página e linhas vazias não bloqueiam BRL');
    const workbook = await f.evaluate(async ([grade,linha]) => {
      const X = await loadXLSX(), livro = X.utils.book_new();
      const outros = [['4018/FICT','UN',90],['4017/FICT','L',90],['4017/FICT','UN',91]].map(([o,u,d])=>linha.map((v,i)=>({1:o,5:d,6:u}[i]??v)));
      X.utils.book_append_sheet(livro, X.utils.aoa_to_sheet([grade, linha, linha, ...outros]), 'Controladoria');
      return Array.from(new Uint8Array(X.write(livro, {bookType:'xlsx',type:'array'})));
    },[grade,linha]);
    await f.locator('#impFile').setInputFiles({name:'identidade-ficticia.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(workbook)});
    await f.waitForFunction(()=>IMP?.meta.arquivo==='identidade-ficticia.xlsx');
    assert.deepEqual(await f.evaluate(()=>[IMP.R.grade,IMP.R.recs.length,IMP.R.dupI]),[true,4,1], 'Controladoria conserva Origem, unidade e desvio empregado no XLSX');
    const gen = ['Ordem','Componente','Origem','Elemento de custo','Custos meta','Custos reais','Moeda','Mês'];
    const rec = ['555000009','FICT','4017/FICT','E1',0,100,'BRL','2030-02'];
    const genCom = (...linhas) => [gen, ...linhas].map(l => l.join('\t')).join('\n');
    const comMudanca = (linha,mudanca) => linha.map((v,i)=>mudanca[i]??v);
    let qg = await colar(genCom(rec, rec, comMudanca(rec,{2:'4018/FICT'})));
    assert.equal(qg.n,2,'grade genérica distingue duas origens para o mesmo componente');
    assert.equal(qg.dup,1,'grade genérica descarta uma repetição exata');

    await f.evaluate(()=>{B.config.ver='ordem+per'});
    await colar(genCom(rec, comMudanca(rec,{3:'E2',5:80})), '2030-02');
    await importar();
    qg = await colar(genCom(rec),'2030-02');
    assert.ok(qg.sk && qg.dis,'omitir elemento dentro do mesmo componente exige confirmação');
    await f.evaluate(()=>closeMonth('2030-02'));
    const mar = comMudanca(rec,{7:'2030-03'});
    qg = await colar(genCom(mar),'2030-03');
    assert.ok(!qg.dis && !qg.sk,'prévia inicial não afeta outra competência no modo ordem e mês');
    await f.evaluate(()=>showTab('config'));
    await f.locator('#cfgVer').selectOption('ordem');
    await f.locator('#btnSaveCfg').click();
    await f.waitForFunction(()=>B.config.ver==='ordem');
    await f.evaluate(()=>showTab('importar'));
    await importar();
    assert.equal((await linhas('555000009')).length,2,'prévia antiga não substitui competência fechada');
    assert.equal(await f.locator('#substOk').count(),1,'prévia atualizada aponta perda de elemento');
    assert.equal(await f.locator('#impMotivo').count(),1,'prévia atualizada exige motivo para afetar competência fechada');
    console.log('ok validação de todos os itens e grupos, deduplicação em XLSX e prévia desatualizada');

    // 11) a opção "moeda padrão" saiu da Configuração
    const cfg = await f.evaluate(() => !!document.getElementById('cfgMoedaPad'));
    assert.equal(cfg, false);
    assert.ok(!erros.length, 'sem erro de página: ' + erros.slice(0, 3).join(' | '));
    console.log('ok 11) Configuração sem "moeda padrão"; sem erro de página');
  } finally {
    if (browser) await browser.close();
    srv.close();
  }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
