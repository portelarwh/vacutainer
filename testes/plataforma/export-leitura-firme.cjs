// EXPORT-LEITURA-FIRME (coordenação, 23/12/2026; achado do chat do celular): as páginas leem o export das outras. Se a outra página troca o
// arquivo naquele instante (NotFoundError por um momento, no nome ou no conteúdo, ou NotReadableError), a leitura tenta de novo e não diz
// "não está na pasta". Uma falha que continua mantém o dado anterior, com o aviso de leitura, nunca vazio nem zero; uma leitura antiga que
// termina depois da nova não apaga o que esta leu; ausência de verdade segue como antes. Um teste para todas as páginas, com a recusa
// simulada só no quadro da página. Pasta fictícia (OPFS), dados fictícios. Uso: node export-leitura-firme.cjs [linha|equip|perdas|...]
// r2 (juiz, 24/12/2026): o aviso da leitura anterior é lido como a pessoa vê: a faixa comum visível na página (com o arquivo e a hora), o PDF e,
// na Administração, o relatório; o que sai do módulo (exports.resumo, pacotes do celular) não leva a leitura anterior. Arquivo com 0 byte é
// falha de leitura. No Waste, ações abertas por ordem sem Iniciativas lida agora saem null.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const ficha = id => [`['pasta','cache'].includes((vacFicha._S.dados.${id}||{}).estado)`, `(d=>d.estado==='pasta'?'':(d.motivo||d.estado||''))(vacFicha._S.dados.${id}||{})`];
const adm = id => [`!!(MOD.data.${id}&&!MOD.data.${id}.erro&&MOD.data.${id}.kpis)`, `(MOD.data.${id}||{}).erro||(MOD.data.${id}||{}).aviso||''`];
const M = {
  linha: { titulo: 'Módulo Linha 360°', pronto: 'Store.dir&&Store.perm&&Store.baseFound&&!Store.saving&&Ext.em', ler: 'lerExt()', ausente: /não está na pasta/,
    fontes: { 'paradas-base.json': ['!!Ext.par', 'Ext.erros.par'], 'oee-vacutainer-base.json': ['!!Ext.oee', 'Ext.erros.oee'], 'equipamentos-base.json': ['!!Ext.equip', 'Ext.erros.equip'], 'iniciativas-base.json': ['!!Ext.inic', 'Ext.erros.inic'] } },
  equip: { titulo: 'Módulo Equipamentos', pronto: 'Store.dir&&Store.perm&&!Store.saving&&Ext.par', ler: 'Promise.all([Store.lerParadas(),Store.lerInic(),Store.lerOee(),Store.lerLinha()])', ausente: /não está na pasta/,
    fontes: { 'paradas-base.json': ['!!Ext.par', 'Ext.parErr'], 'iniciativas-base.json': ['!!Ext.ini', 'Ext.iniErr'], 'oee-vacutainer-base.json': ['!!Ext.oee', 'Ext.oeeErr'], 'linha360-base.json': ['!!Ext.lin', 'Ext.linErr'] } },
  perdas: { titulo: 'Módulo Waste', pronto: "ST.mode==='pasta'&&OEE.src&&GEL.src", ler: '(OEE.mod=ORDX.mod=GEL.mod=0,Promise.all([loadOEE(true),loadOrdens(true),loadGel(true)]))', ausente: /Não encontrei|Ainda não há/,
    fontes: { 'oee-vacutainer-base.json': ['!!(OEE.src&&OEE.src.exports)', 'OEE.err'], 'ordens-base.json': ['!!ORDX.idx', 'ORDX.err'], 'fifo-base.json': ['!!GEL.src', 'GEL.err'] } },
  paradas: { titulo: 'Módulo Paradas', pronto: 'Store.dir&&Store.perm&&!Store.saving&&Ext.oeeOk&&Ext.equip&&Ext.inic', ler: 'Ext.load()', ausente: null,
    fontes: { 'oee-vacutainer-base.json': ['!!Ext.oee', 'Ext.oeeErr'], 'equipamentos-base.json': ['!!Ext.equip', 'Ext.equipErr'], 'iniciativas-base.json': ['!!Ext.inic', 'Ext.inicErr'] } },
  oee: { titulo: 'Módulo Produção', pronto: "Store.S.backend&&Store.S.backend.dir&&Store.S.mode==='pasta'", ler: 'Promise.all([Sqdcp.carregarFontes(true),Ord.lerWaste()])', ausente: /não encontrada|não está na pasta/,
    fontes: { 'perdas-base.json': ['!!(Sqdcp.fontes.perdas&&Sqdcp.fontes.perdas.ex)&&!!(Ord.waste&&Ord.waste.lanc)', '(Sqdcp.fontes.perdas||{}).erro||(Sqdcp.fontes.perdas||{}).aviso||(Ord.waste||{}).erro||(Ord.waste||{}).aviso||""'],
      'fifo-base.json': ['!!(Sqdcp.fontes.gel&&Sqdcp.fontes.gel.ex)', '(Sqdcp.fontes.gel||{}).erro||(Sqdcp.fontes.gel||{}).aviso||""'], 'iniciativas-base.json': ['!!(Sqdcp.fontes.inic&&Sqdcp.fontes.inic.ex)', '(Sqdcp.fontes.inic||{}).erro||(Sqdcp.fontes.inic||{}).aviso||""'] } },
  portal: { titulo: 'Módulo Administração', pronto: "Store.mode==='pasta'&&MOD.data.oee&&MOD.data.oee.kpis", ler: '(async()=>{while(MOD.busy)await new Promise(r=>setTimeout(r,20));await readModules(true)})()', ausente: /Não encontrei/, semVelha: true,
    fontes: { 'oee-vacutainer-base.json': adm('oee'), 'perdas-base.json': adm('perdas'), 'fifo-base.json': adm('gel'), 'paradas-base.json': adm('paradas'), 'equipamentos-base.json': adm('equip'), 'iniciativas-base.json': adm('inic'), 'linha360-base.json': adm('linha'), 'ordens-base.json': ['!!MOD.ordensEx', 'MOD.ordensErr||""'] } },
  gel: { titulo: 'Módulo Gestão de Gel', pronto: "S.mode==='file'&&FS.on&&!FS.busy", ler: 'vacFicha.carregar(true).then(()=>vacFicha.FONTES.forEach(x=>vacFicha.dados(x.id)))', ausente: null, semVelha: true,
    fontes: { 'oee-vacutainer-base.json': ficha('oee'), 'ordens-base.json': ficha('ordens'), 'perdas-base.json': ficha('perdas'), 'paradas-base.json': ficha('paradas'), 'iniciativas-base.json': ficha('inic'), 'portal-base.json': ficha('portal') } },
};
const so = process.argv[2], falhas = [];
(async () => {
  for (const [id, m] of Object.entries(M)) {
    if (so && so !== id) continue;
    await duas(id, m.titulo, async ({ p, f, erros }) => {
      // a pasta fictícia não traz as Ordens da Produção: um export mínimo, só para ler
      await p.evaluate(async () => { const w = await (await window.fixtureDir.getFileHandle('ordens-base.json', { create: true })).createWritable(); await w.write(JSON.stringify({ schema: 'vac-ordens', schemaVersion: 2, baseId: 'base-teste', rev: 1, competencias: {}, exports: { exportsVersion: 1, geradoEm: '2026-11-15T12:00:00.000Z', modulo: 'ordens', porOrdem: [{ ordem: '100234567', competencia: '2026-11', coois: { tipo: 'ZP02' }, saldos: [], materiais: [] }], pendencias: [], kpis: [], importacoes: [] } })); await w.close(); });
      await f.waitForFunction(m.pronto, null, { timeout: 60000 });
      // recusa simulada só no quadro da página: getFileHandle (nome) e File.text (conteúdo) do arquivo pedido, n vezes, na hora ou depois de ms
      await f.evaluate(() => { const D = FileSystemDirectoryHandle.prototype, gh = D.getFileHandle, tx = Blob.prototype.text; window.__R = {};
        // sem erro: leitura lenta que dá certo, com o conteúdo do momento em que começou
        const nega = (n, onde, real) => { const r = __R[n]; if (!r || r.onde !== onde || r.n <= 0) return null; r.n--; if (!r.erro) { const v = real(); return new Promise(ok => setTimeout(() => ok(v), r.ms || 0)); } const e = new DOMException('troca do arquivo (simulada)', r.erro); return r.ms ? new Promise((_, no) => setTimeout(() => no(e), r.ms)) : Promise.reject(e); };
        D.getFileHandle = function (n, o) { return (!(o && o.create) && nega(n, 'nome', () => gh.call(this, n, o))) || gh.call(this, n, o); }; Blob.prototype.text = function () { return (this instanceof File && nega(this.name, 'texto', () => tx.call(this))) || tx.call(this); }; });
      const F = Object.entries(m.fontes), estado = `({${F.map(([arq, [t, e]], i) => `'${arq}':{tem:!!(${t}),erro:String((${e})||'')}`).join(',')}})`;
      const le = R => f.evaluate(async ([R, ler, estado]) => { window.__R = R; try { await eval(ler); } finally { window.__R = {}; } return { e: eval(estado), sobrou: Object.values(R).reduce((s, r) => s + r.n, 0) }; }, [R, m.ler, estado]);
      // o que a pessoa vê: a faixa comum (visível, dentro da plataforma), o PDF, o relatório e o pacote da Administração
      const tela = () => f.evaluate(async () => { const el = document.getElementById('vacLeituraAnterior'); let pdf = '';
        try { if (!window.jspdf) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'jspdf.umd.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); vacPdf.instalar(); pdf = new window.jspdf.jsPDF().output(); } catch (e) { pdf = 'sem PDF: ' + e; }
        return { visivel: !!el && el.checkVisibility() && el.getBoundingClientRect().height > 0, texto: el ? el.innerText : '', pdf: ((/\((Leitura anterior(?:\\.|[^)\\])*)\)/.exec(pdf) || [null, pdf.startsWith('sem PDF') ? pdf : ''])[1]).replace(/\\(.)/g, '$1') }; });   // o PDF escapa ( ) dentro do texto
      const avisoVisivel = async (arq, msg) => { const t = await tela(); assert.ok(t.visivel, msg + ': faixa da leitura anterior não está visível: ' + JSON.stringify(t));
        assert.match(t.texto, /Leitura anterior/); assert.ok(t.texto.includes(arq), msg + ': a faixa não diz o arquivo: ' + t.texto); assert.match(t.texto, /leitura das \d\d:\d\d de \d\d\/\d\d/, msg + ': sem a hora: ' + t.texto);
        assert.equal(t.texto.split('(' + arq + ')').length - 1, 1, msg + ': o arquivo aparece mais de uma vez na faixa: ' + t.texto);
        assert.ok(t.pdf.includes('Leitura anterior') && t.pdf.includes(arq.slice(0, 12)), msg + ': o PDF não leva o aviso: ' + t.pdf.slice(0, 200)); };
      const semAviso = async msg => { const t = await tela(); assert.ok(!t.visivel && !t.texto, msg + ': a faixa ficou depois da leitura boa: ' + t.texto); assert.equal(t.pdf, '', msg + ': o PDF ainda leva o aviso'); };
      const KADM = { 'oee-vacutainer-base.json': 'oee', 'perdas-base.json': 'perdas', 'fifo-base.json': 'gel', 'paradas-base.json': 'paradas', 'equipamentos-base.json': 'equip', 'iniciativas-base.json': 'inic', 'linha360-base.json': 'linha' };
      const admSai = arq => f.evaluate(async ([arq, k]) => { await Report.open(relDoc()); const rel = (document.querySelector('#coreModal .rep') || {}).innerText || ''; Modal.close();
        const tira = o => JSON.stringify(o, (n, v) => n === 'id' || n === 'geradoEm' ? undefined : v), pac = () => { try { return tira([APP.pacoteGestao(), APP.pacoteDia()]); } catch (e) { return 'erro: ' + e.message; } };
        const agora = pac(); let semEle = agora; if (k) { const x = MOD.data[k]; MOD.data[k] = { sys: x.sys, erro: 'sem dado' }; semEle = pac(); MOD.data[k] = x; }
        return { rel, resumo: k ? PAGE.exports(Store.B).resumo[k] : null, agora, semEle }; }, [arq, KADM[arq] || '']);
      const cheio = (r, msg) => { for (const [arq] of F) assert.deepEqual(r.e[arq], { tem: true, erro: '' }, msg + ' · ' + arq); };
      const caso = async (nome, fn) => { try { await fn(); console.log('ok ' + id + ': ' + nome); } catch (e) { falhas.push(id + ': ' + nome + ': ' + e.message.slice(0, 400)); console.log('VERMELHO ' + id + ': ' + nome + ': ' + e.message.slice(0, 400)); } };
      cheio(await le({}), 'ponto de partida');
      for (const [arq] of F) {
        for (const [onde, erro, n] of [['texto', 'NotFoundError', 2], ['nome', 'NotFoundError', 1], ['texto', 'NotReadableError', 2]]) await caso(`${arq}: ${erro} passageiro no ${onde} é lido de novo`, async () => {
          const r = await le({ [arq]: { onde, erro, n } }); assert.equal(r.sobrou, 0, 'a recusa não aconteceu'); cheio(r, 'depois da troca'); });
        await caso(`${arq}: conteúdo que continua sem abrir mantém o dado anterior, com aviso de leitura`, async () => {
          const r = await le({ [arq]: { onde: 'texto', erro: 'NotReadableError', n: 1e6 } }); assert.equal(r.e[arq].tem, true, 'o dado anterior sumiu: ' + JSON.stringify(r.e[arq]));
          assert.match(r.e[arq].erro, /não consegui ler/i, 'sem aviso de leitura: ' + JSON.stringify(r.e[arq])); assert.doesNotMatch(r.e[arq].erro, /não está na pasta|Não encontrei|não encontrada|Ainda não há/i, 'erro de leitura dito como ausência');
          await avisoVisivel(arq, 'falha contínua');
          if (id === 'portal') { const a = await admSai(arq); assert.ok(a.rel.includes('Leitura anterior') && a.rel.includes(arq), 'o relatório da Administração não leva o aviso: ' + a.rel.slice(0, 300));
            assert.equal(a.resumo, null, 'exports.resumo leva a leitura anterior'); assert.equal(a.agora, a.semEle, 'o pacote do celular leva a leitura anterior'); }
          cheio(await le({}), 'a leitura seguinte não limpou o aviso'); await semAviso('leitura boa de novo'); });
        await caso(`${arq}: arquivo com 0 byte é falha de leitura (mantém o anterior, com o aviso), nunca ausência nem zero`, async () => {
          const orig = await p.evaluate(async n => { const h = await window.fixtureDir.getFileHandle(n), t = await (await h.getFile()).text(), w = await h.createWritable(); await w.write(''); await w.close(); return t; }, arq);
          try { const r = await le({}); assert.equal(r.e[arq].tem, true, '0 byte apagou o dado: ' + JSON.stringify(r.e[arq])); assert.match(r.e[arq].erro, /não consegui ler/i, '0 byte sem aviso: ' + JSON.stringify(r.e[arq]));
            await avisoVisivel(arq, '0 byte'); }
          finally { await p.evaluate(async ([n, t]) => { const w = await (await window.fixtureDir.getFileHandle(n)).createWritable(); await w.write(t); await w.close(); }, [arq, orig]); }
          cheio(await le({}), 'depois de voltar o conteúdo'); await semAviso('conteúdo de volta'); });
        if (!m.semVelha) await caso(`${arq}: leitura antiga que falha depois da nova não apaga o que foi lido`, async () => {
          const r = await f.evaluate(async ([arq, ler, estado]) => { window.__R = { [arq]: { onde: 'texto', erro: 'NotAllowedError', n: 1, ms: 500 } }; const velha = eval(ler); await new Promise(r => setTimeout(r, 60)); await eval(ler); await velha.catch(() => {}); window.__R = {}; return eval(estado)[arq]; }, [arq, m.ler, estado]);
          assert.deepEqual(r, { tem: true, erro: '' }); });
      }
      if (id === 'oee') await caso('perdas-base.json de versão incompatível depois da falha: a faixa não fica (não é leitura anterior)', async () => {
        await le({ 'perdas-base.json': { onde: 'texto', erro: 'NotReadableError', n: 1e6 } }); await avisoVisivel('perdas-base.json', 'falha');
        const orig = await p.evaluate(async () => { const h = await window.fixtureDir.getFileHandle('perdas-base.json'), t = await (await h.getFile()).text(), d = JSON.parse(t); d.exports.exportsVersion = 99; const w = await h.createWritable(); await w.write(JSON.stringify(d)); await w.close(); return t; });
        try { const r = await le({}); assert.equal(r.e['perdas-base.json'].tem, false); const t = await tela(); assert.ok(!t.texto.includes('perdas-base.json'), 'faixa falsa: ' + t.texto); }
        finally { await p.evaluate(async t => { const w = await (await window.fixtureDir.getFileHandle('perdas-base.json')).createWritable(); await w.write(t); await w.close(); }, orig); }
        cheio(await le({}), 'de volta'); await semAviso('de volta'); });
      if (id === 'perdas') {   // r3 (juiz): abrir e gravar, sem ler Iniciativas à mão; a ficha da ordem mostra o mesmo
        const grava = R => f.evaluate(async R => { vacFicha._S.dados = {}; WAc.lidoEm = 0; WAc.x = null; window.__R = R; try { await commit('Teste r3', () => {}); } finally { window.__R = {}; } }, R);   // como recém-aberto: nada lido
        const arquivo = async () => (await p.evaluate(() => __ler('perdas-base.json'))).exports.porOrdem;
        const ficha = o => f.evaluate(async o => { vacFicha.abrir('ordem', o, { hist: false }); await vacFicha.carregar(); await new Promise(r => setTimeout(r, 50)); const t = (document.getElementById('vacFicha') || {}).innerText || ''; vacFicha.fechar({ hist: false }); return (/Ações abertas\s*([^\n]*)/.exec(t) || [])[1]; }, o);
        await caso('abrir: Iniciativas é lida ao conectar', async () => { await f.waitForFunction(() => WAc.lidoEm > 0 && WAc.atual(), null, { timeout: 15000 }); });
        await caso('abrir e gravar: ações abertas com número no arquivo e na ficha; com Iniciativas sem abrir, null e "—"', async () => {
          await grava({}); let L = await arquivo(); assert.ok(L.length && L.every(o => typeof o.acoesAbertas === 'number'), 'gravar logo ao abrir: ' + JSON.stringify(L.map(o => o.acoesAbertas)));
          const o = (L.find(x => x.acoesAbertas > 0) || L[0]); assert.ok(o.acoesAbertas > 0, 'a pasta fictícia tem ação aberta numa ordem');
          assert.equal(await ficha(o.ordem), String(o.acoesAbertas), 'a ficha mostra o número do arquivo');
          await grava({ 'iniciativas-base.json': { onde: 'texto', erro: 'NotReadableError', n: 1e6 } }); L = await arquivo();
          assert.ok(L.every(o => o.acoesAbertas === null), 'Iniciativas sem abrir: ' + JSON.stringify(L.map(o => o.acoesAbertas)));
          assert.equal(await ficha(o.ordem), '—', 'a ficha não mostra 0');
          await grava({}); L = await arquivo(); assert.ok(L.every(o => typeof o.acoesAbertas === 'number'), 'de volta: ' + JSON.stringify(L.map(o => o.acoesAbertas))); });
      }
      if (id === 'perdas') {   // r4 (juiz): Iniciativas é lida de novo a cada gravação, não só a primeira vez
        const grava2 = R => f.evaluate(async R => { window.__R = R; try { await commit('Teste r4', () => {}); } finally { window.__R = {}; } }, R || {});   // sem zerar nada: como a página aberta há tempo
        const arquivo = async () => (await p.evaluate(() => __ler('perdas-base.json'))).exports.porOrdem;
        const conta = async () => Object.fromEntries((await arquivo()).map(o => [o.ordem, o.acoesAbertas]));
        const inicTxt = () => p.evaluate(async () => (await (await (await fixtureDir.getFileHandle('iniciativas-base.json')).getFile()).text()));
        const poeInic = t => p.evaluate(async t => { const w = await (await fixtureDir.getFileHandle('iniciativas-base.json', { create: true })).createWritable(); await w.write(t); await w.close(); }, t);
        const orig = await inicTxt();
        // uma ação aberta de Iniciativas ligada a uma ordem do Waste, e a ordem dela
        const alvo = await f.evaluate(async t => { const d = JSON.parse(t), ords = new Set(buildExports().porOrdem.map(o => o.ordem)); const a = d.exports.acoes.find(a => ords.has(WAc.ordemDe(a)) && !/conclu|cancel/i.test(a.status || '')); return a ? { id: a.id, ordem: WAc.ordemDe(a) } : null; }, orig);
        await caso('r4: ação criada em Iniciativas depois de abrir entra na 1ª gravação seguinte', async () => {
          assert.ok(alvo, 'a pasta fictícia tem ação aberta de Iniciativas ligada a ordem do Waste');
          await grava2(); const c0 = await conta(); assert.equal(typeof c0[alvo.ordem], 'number', JSON.stringify(c0));
          const d = JSON.parse(orig), a = d.exports.acoes.find(x => x.id === alvo.id); d.exports.acoes.push({ ...a, id: a.id + '-r4' }); await poeInic(JSON.stringify(d));
          try { await grava2(); const c1 = await conta(); assert.equal(c1[alvo.ordem], c0[alvo.ordem] + 1, 'número velho como se fosse atual: ' + c0[alvo.ordem] + ' → ' + c1[alvo.ordem]); }
          finally { await poeInic(orig); } await grava2(); assert.deepEqual(await conta(), c0, 'arquivo de volta'); });
        await caso('r4: falha de Iniciativas que se recupera volta ao número na gravação seguinte', async () => {
          await grava2(); const c0 = await conta();
          await grava2({ 'iniciativas-base.json': { onde: 'texto', erro: 'NotReadableError', n: 1e6 } }); assert.ok((await arquivo()).every(o => o.acoesAbertas === null), 'com falha, null');
          await grava2(); assert.deepEqual(await conta(), c0, 'recuperou: número de novo'); });
        await caso('r4: Iniciativas ausente conta só as do Waste; quando o arquivo aparece, conta as dela de novo', async () => {
          await grava2(); const c0 = await conta();
          await p.evaluate(() => fixtureDir.removeEntry('iniciativas-base.json'));
          try { await grava2(); const c1 = await conta(); assert.ok(Object.values(c1).every(v => typeof v === 'number'), JSON.stringify(c1)); assert.ok(c1[alvo.ordem] < c0[alvo.ordem], 'ausente: só as do Waste (' + c0[alvo.ordem] + ' → ' + c1[alvo.ordem] + ')'); }
          finally { await poeInic(orig); }
          await grava2(); assert.deepEqual(await conta(), c0, 'o arquivo apareceu: contagem com Iniciativas'); });
        await caso('r4: Produção lenta (antes na ordem das bases) não faz as ações abertas saírem null', async () => {
          await f.evaluate(async () => { vacFicha._S.dados = {}; WAc.lidoEm = 0; WAc.x = null; window.__R = { 'oee-vacutainer-base.json': { onde: 'texto', erro: 'NotReadableError', n: 1, ms: 4000 } }; try { await commit('Teste r4', () => {}); } finally { window.__R = {}; } });
          const L = await arquivo(); assert.ok(L.every(o => typeof o.acoesAbertas === 'number'), 'Produção lenta: ' + JSON.stringify(L.map(o => o.acoesAbertas))); });
        await caso('r4: troca de pasta sem recarregar: a 1ª gravação na pasta 2 usa as Iniciativas da pasta 2', async () => {
          await grava2(); const c0 = await conta();
          const r = await f.evaluate(async t => { const raiz = await navigator.storage.getDirectory(), um = await raiz.getDirectoryHandle('Somente-Ficticio'), b1 = await um.getDirectoryHandle('00. Bases'), dois = await raiz.getDirectoryHandle('Outra-Ficticia-r4', { create: true }), b2 = await dois.getDirectoryHandle('00. Bases', { create: true });
            for await (const [n, h] of b1.entries()) { if (h.kind !== 'file' || !n.endsWith('.json')) continue; let tx = await (await h.getFile()).text(); if (n === 'iniciativas-base.json') { const d = JSON.parse(tx); d.exports.acoes = []; tx = JSON.stringify(d); } const w = await (await b2.getFileHandle(n, { create: true })).createWritable(); await w.write(tx); await w.close(); }
            await connectDir(dois); await commit('Teste r4', () => {}); const d2 = JSON.parse(await (await (await b2.getFileHandle('perdas-base.json')).getFile()).text());
            await connectDir(um); return Object.fromEntries(d2.exports.porOrdem.map(o => [o.ordem, o.acoesAbertas])); });
          assert.ok(r[alvo.ordem] < c0[alvo.ordem], 'a pasta 2 publicou o número da pasta 1: ' + c0[alvo.ordem] + ' → ' + r[alvo.ordem]);
          await grava2(); assert.deepEqual(await conta(), c0, 'de volta à pasta 1'); });
        // r5 (juiz): leitura de Iniciativas já em curso (de antes da mudança, ou da outra pasta) não serve para a gravação; a sincronização também relê
        const mais1 = () => { const d = JSON.parse(orig), a = d.exports.acoes.find(x => x.id === alvo.id); d.exports.acoes.push({ ...a, id: a.id + '-r5' }); return JSON.stringify(d); };
        await caso('r5: leitura lenta em curso (WAc) e ação criada no meio: a gravação lê de novo; sem tempo no prazo, null', async () => {
          await grava2(); const c0 = await conta();
          try {
            await f.evaluate(async t => { window.__R = { 'iniciativas-base.json': { onde: 'texto', n: 1, ms: 1500 } }; WAc.ler(); await new Promise(r => setTimeout(r, 150));
              const bs = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'), w = await (await bs.getFileHandle('iniciativas-base.json')).createWritable(); await w.write(t); await w.close();
              try { await commit('Teste r5', () => {}); } finally { window.__R = {}; } }, mais1());
            const c1 = await conta(); assert.equal(c1[alvo.ordem], c0[alvo.ordem] + 1, 'a leitura de antes da mudança foi publicada: ' + c0[alvo.ordem] + ' → ' + c1[alvo.ordem]);
            await f.evaluate(async () => { window.__R = { 'iniciativas-base.json': { onde: 'texto', n: 1, ms: 4500 } }; WAc.ler(); await new Promise(r => setTimeout(r, 150)); try { await commit('Teste r5', () => {}); } finally { window.__R = {}; } });
            assert.ok((await arquivo()).every(o => o.acoesAbertas === null), 'sem leitura nova no prazo, null');
          } finally { await poeInic(orig); }
          await new Promise(r => setTimeout(r, 4600)); await grava2(); assert.deepEqual(await conta(), c0, 'de volta'); });
        await caso('r5: leitura da ficha em curso na pasta 1 e troca de pasta: a 1ª gravação na pasta 2 não publica o número da pasta 1', async () => {
          await grava2(); const c0 = await conta();
          const r = await f.evaluate(async () => { const raiz = await navigator.storage.getDirectory(), um = await raiz.getDirectoryHandle('Somente-Ficticio'), dois = await raiz.getDirectoryHandle('Outra-Ficticia-r4'), b2 = await dois.getDirectoryHandle('00. Bases');
            window.__R = { 'iniciativas-base.json': { onde: 'texto', n: 1, ms: 1500 } }; vacFicha.carregarUma('inic'); await new Promise(r => setTimeout(r, 150));
            try { await connectDir(dois); await commit('Teste r5', () => {}); } finally { window.__R = {}; }
            const d2 = JSON.parse(await (await (await b2.getFileHandle('perdas-base.json')).getFile()).text()); await new Promise(r => setTimeout(r, 1500)); await connectDir(um);
            return Object.fromEntries(d2.exports.porOrdem.map(o => [o.ordem, o.acoesAbertas])); });
          assert.ok(r[alvo.ordem] === null || r[alvo.ordem] < c0[alvo.ordem], 'a pasta 2 publicou o número da pasta 1: ' + c0[alvo.ordem] + ' → ' + r[alvo.ordem]);
          await grava2(); assert.deepEqual(await conta(), c0, 'de volta à pasta 1'); });
        await caso('r5: alteração pendente gravada pela sincronização relê Iniciativas', async () => {
          await grava2(); const c0 = await conta();
          try {
            await f.evaluate(async o => { const r0 = readRemote, w0 = writeRemote, s0 = syncBase; readRemote = async () => { throw new Error('pasta fora do ar'); }; writeRemote = async () => { throw new Error('pasta fora do ar'); }; syncBase = async () => {};
              try { await commit('Comentário', opMut('comentario', { ed: false, id: null, novoId: uid(), ordem: o, v: { tipo: 'comentário', texto: 'r5 pendente' } }), 'ordem ' + o); } finally { readRemote = r0; writeRemote = w0; syncBase = s0; }
              if (!ST.pending) throw new Error('a alteração não ficou pendente'); }, alvo.ordem);
            await poeInic(mais1()); await f.evaluate(() => syncNow(true));
            const d = await p.evaluate(() => __ler('perdas-base.json')); assert.ok(d.comments.some(c => c.texto === 'r5 pendente'), 'a sincronização não gravou a pendente');
            const c1 = Object.fromEntries(d.exports.porOrdem.map(o => [o.ordem, o.acoesAbertas])); assert.equal(c1[alvo.ordem], c0[alvo.ordem] + 1, 'a sincronização publicou o número velho: ' + c0[alvo.ordem] + ' → ' + c1[alvo.ordem]);
          } finally { await poeInic(orig); }
          await grava2(); assert.deepEqual(await conta(), c0, 'de volta'); });
      }
      if (id === 'perdas') await caso('ações abertas por ordem: sem Iniciativas lida agora, null; com ela, a contagem', async () => {
        const ac = R => f.evaluate(async R => { window.__R = R; try { await vacFicha.carregar(true); WAc.lidoEm = 0; await WAc.ler(); } finally { window.__R = {}; } const v = buildExports().porOrdem.map(o => o.acoesAbertas); return { n: v.length, nulos: v.filter(x => x === null).length, nums: v.filter(x => typeof x === 'number').length }; }, R);
        const bom = await ac({}); assert.ok(bom.n > 0 && bom.nums === bom.n, 'leitura boa: ' + JSON.stringify(bom));
        const ruim = await ac({ 'iniciativas-base.json': { onde: 'texto', erro: 'NotReadableError', n: 1e6 } }); assert.equal(ruim.nulos, ruim.n, 'Iniciativas sem leitura agora: ' + JSON.stringify(ruim));
        await avisoVisivel('iniciativas-base.json', 'Iniciativas pela ficha');
        const antes = await f.evaluate(() => { WAc.lidoEm = 0; return buildExports().porOrdem.filter(o => o.acoesAbertas !== null).length; }); assert.equal(antes, 0, 'antes de ler Iniciativas');
        const volta = await ac({}); assert.equal(volta.nums, volta.n, 'de volta: ' + JSON.stringify(volta)); await semAviso('Iniciativas de volta'); });
      await caso('ausência de verdade continua dita como ausência, sem dado', async () => {
        await p.evaluate(async L => { for (const n of L) await window.fixtureDir.removeEntry(n); }, F.map(x => x[0])); const r = await le({});
        for (const [arq] of F) { assert.equal(r.e[arq].tem, false, arq + ' ausente ainda mostra dado'); if (m.ausente) assert.match(r.e[arq].erro, m.ausente, arq); } });
      assert.deepEqual(erros, [], 'sem erro de JavaScript');
    }, ['A']);
  }
  if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
  console.log('ok export-leitura-firme');
})().catch(e => { console.error(String(e.stack || e).slice(0, 3000)); process.exit(1); });
