// LEITURA-PASTA-NOVA e EQ-ARQ-NOME (01/01/2027) · Administração.
//   1 a pasta troca com uma leitura da anterior presa: a tela fica com os dados da pasta nova, também depois que a leitura antiga responde. Antes ela segurava
//     a leitura da nova (os dados eram os da pasta de antes até a conferência seguinte). 2 o mesmo para o cadastro.
//   3 arquivo do equipamento: nome livre é só o que não está na pasta. Erro de leitura para e avisa, sem gravar. Antes gravava por cima do arquivo que já
//     estava lá. 4 o segundo arquivo com o mesmo nome continua ganhando _2; 100 nomes ocupados: recusa.
//   5 Sincronizar e Backup com a pasta parada: avisam em 10 s. As esperas são presas e soltas pelo teste. Dados fictícios (OPFS); 1 navegador.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
abrir('portal', 'Módulo Administração', async (f, p, erros) => {
  const falhas = [], caso = async (n, fn) => { try { await fn(); console.log('ok    ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 600)); } };
  await f.waitForFunction(() => typeof Store !== 'undefined' && Store.mode === 'pasta' && Store.dir && Cad.D && MOD.at && !MOD.busy, null, { timeout: 60000 });
  await f.evaluate(async () => {
    const T = window.__P = { dorme: ms => new Promise(r => setTimeout(r, ms)) }, raiz = await navigator.storage.getDirectory(), um = T.um = await raiz.getDirectoryHandle('Somente-Ficticio'), dois = T.dois = await raiz.getDirectoryHandle('Pasta-Nova', { create: true });
    const a = await um.getDirectoryHandle('00. Bases'), b = await dois.getDirectoryHandle('00. Bases', { create: true });
    for await (const [n, h] of a.entries()) { if (h.kind !== 'file' || n === 'fifo-base.json') continue; let d; for (let i = 0; ; i++) try { d = JSON.parse(await (await h.getFile()).text()); break; } catch (e) { if (i > 50 || !/^Not(Found|Readable)Error$/.test(e.name)) throw e; await T.dorme(50); }   /* a página pode estar gravando agora */ if (n === 'perdas-base.json') d.updatedBy = d.savedBy = 'Pessoa da Pasta Nova'; if (n === 'vacutainer-cadastros.json') { d.rev += 40; d.revId = 'rNova'; } if (n === 'portal-base.json') d.baseId = 'base-nova';
      const w = await (await b.getFileHandle(n, { create: true })).createWritable(); await w.write(JSON.stringify(d)); await w.close(); }
    /* prende a próxima leitura de um arquivo; só dessa vez */
    const P = FileSystemFileHandle.prototype, gf = P.getFile; P.getFile = async function () { const k = T.k; if (k && k.re.test(this.name) && !k.foi) { k.foi = true; const r = await gf.call(this); k.chegou(); await k.porta; return r; } return gf.call(this); };
    T.prende = re => { const k = { re }; k.porta = new Promise(r => { k.solta = r; }); k.entrou = new Promise(r => { k.chegou = r; }); T.k = k; return k; };
    T.vai = async d => { if (!await Store.connect(d)) throw new Error('não conectou: ' + Store.motivo); }; T.por = () => MOD.data.perdas && MOD.data.perdas.updatedBy;
    window.__av = []; const t0 = toast; window.toast = toast = (...a) => { __av.push(String(a[0])); return t0(...a); };
  });
  await caso('troca de pasta com a leitura da anterior presa: os dados são os da pasta nova', async () => {
    const r = await f.evaluate(async () => { const T = __P, k = T.prende(/^perdas-base\.json$/), velha = readModules(true); await k.entrou; const gelAntes = !!(MOD.data.gel && !MOD.data.gel.erro); await T.vai(T.dois); const nova = App.onConnect(); await Promise.race([nova, T.dorme(4000)]); const antes = T.por(); k.solta(); await velha; await nova; await T.dorme(300);
      return { gelAntes, antes, depois: T.por(), gel: !!(MOD.data.gel && !MOD.data.gel.erro), ocupado: MOD.busy }; });
    assert.deepEqual(r, { gelAntes: true, antes: 'Pessoa da Pasta Nova', depois: 'Pessoa da Pasta Nova', gel: false, ocupado: false });
  });
  await caso('troca de pasta com a leitura do cadastro da anterior presa: o cadastro é o da pasta nova', async () => {
    const r = await f.evaluate(async () => { const T = __P; await T.vai(T.um); await App.onConnect(); const k = T.prende(/^vacutainer-cadastros\.json$/), velha = Cad.ler(); await k.entrou; await T.vai(T.dois); const nova = App.onConnect(); await Promise.race([nova, T.dorme(4000)]); k.solta(); await velha; await nova; await T.dorme(300); return { rev: Cad.base.revId, err: Cad.err || '' }; });
    assert.deepEqual(r, { rev: 'rNova', err: '' });
  });
  const ler = n => f.evaluate(async n => { const d = await Store.sub('Equipamentos/EQ-FICT'); try { return await (await (await d.getFileHandle(n)).getFile()).text(); } catch (e) { return e.name; } }, n), envia = (nome, txt) => f.evaluate(([n, t]) => EqFiles.salvar('EQ-FICT', new File([t], n)).then(x => x, e => 'erro: ' + e.message), [nome, txt]);
  await caso('arquivo do equipamento: mesmo nome ganha _2', async () => { assert.equal(await envia('manual.pdf', 'primeiro'), 'Equipamentos/EQ-FICT/manual.pdf'); assert.equal(await envia('manual.pdf', 'segundo'), 'Equipamentos/EQ-FICT/manual_2.pdf'); assert.deepEqual([await ler('manual.pdf'), await ler('manual_2.pdf')], ['primeiro', 'segundo']); });
  for (const erro of ['NotReadableError', 'NotAllowedError', 'InvalidStateError']) await caso('arquivo do equipamento: ' + erro + ' ao conferir o nome para e avisa, sem gravar por cima', async () => {
    await f.evaluate(erro => { const D = FileSystemDirectoryHandle.prototype; window.__gf = window.__gf || D.getFileHandle; D.getFileHandle = function (n, o) { if (n === 'manual.pdf' && !(o && o.create)) return Promise.reject(new DOMException('falha fictícia', erro)); return __gf.call(this, n, o); }; }, erro);
    const r = await envia('manual.pdf', 'POR CIMA'); await f.evaluate(() => { FileSystemDirectoryHandle.prototype.getFileHandle = __gf; }); assert.equal(await ler('manual.pdf'), 'primeiro', 'o arquivo de antes foi trocado; resposta: ' + r); assert.match(r, /^erro: não deu para conferir se manual\.pdf já existe.*Nada foi gravado/); assert.equal(await ler('manual_3.pdf'), 'NotFoundError');
  });
  await caso('arquivo do equipamento: 100 nomes ocupados recusa, sem gravar por cima', async () => {
    await f.evaluate(async () => { const d = await Store.sub('Equipamentos/EQ-FICT', true); for (let i = 1; i < 101; i++) await Store.writeFile(d, i === 1 ? 'cheio.txt' : 'cheio_' + i + '.txt', 'n' + i); }); const r = await envia('cheio.txt', 'POR CIMA'); assert.match(r, /^erro: já há muitos arquivos/); assert.deepEqual([await ler('cheio_99.txt'), await ler('cheio_100.txt')], ['n99', 'n100']);
  });
  /* EQ-ARQ-JUNTOS: antes, dois envios juntos viam o mesmo nome livre e um apagava o outro */
  await caso('dois arquivos de mesmo nome enviados juntos: os dois ficam', async () => {
    const r = await f.evaluate(() => Promise.all(['AAA', 'BBB'].map(t => EqFiles.salvar('EQ-FICT', new File([t], 'junto.pdf')).catch(e => 'erro: ' + e.message)))); assert.deepEqual(r.slice().sort(), ['Equipamentos/EQ-FICT/junto.pdf', 'Equipamentos/EQ-FICT/junto_2.pdf']);
    assert.deepEqual([await ler('junto.pdf'), await ler('junto_2.pdf')].sort(), ['AAA', 'BBB']); });
  await caso('outra estação põe o mesmo nome durante a escrita: nenhum dos dois some', async () => {
    const r = await f.evaluate(async () => { const P = FileSystemFileHandle.prototype, cw = P.createWritable; let solta, chegou, uma = true; const porta = new Promise(r => { solta = r; }), entrou = new Promise(r => { chegou = r; });
      P.createWritable = async function (...a) { if (uma && this.name === 'estacoes.pdf') { uma = false; chegou(); await porta; } return cw.apply(this, a); };
      const a = EqFiles.salvar('EQ-FICT', new File(['DA ESTACAO A'], 'estacoes.pdf')); await entrou; const d = await Store.sub('Equipamentos/EQ-FICT', true), w = await cw.call(await d.getFileHandle('estacoes.pdf', { create: true })); await w.write('DA ESTACAO B'); await w.close(); solta(); const o = await a; P.createWritable = cw; return o; });
    assert.equal(r, 'Equipamentos/EQ-FICT/estacoes_2.pdf'); assert.deepEqual([await ler('estacoes.pdf'), await ler('estacoes_2.pdf')], ['DA ESTACAO B', 'DA ESTACAO A']); });
  await caso('a escrita cai no meio: nenhum arquivo vazio fica ocupando o nome', async () => {
    const r = await f.evaluate(async () => { const W = FileSystemWritableFileStream.prototype, w = W.write; W.write = async () => { throw new DOMException('queda fictícia', 'NetworkError'); }; try { return await EqFiles.salvar('EQ-FICT', new File(['X'], 'queda.pdf')).catch(e => 'erro: ' + e.message); } finally { W.write = w; } });
    assert.match(r, /^erro: /); assert.equal(await ler('queda.pdf'), 'NotFoundError'); assert.equal(await envia('queda.pdf', 'Y'), 'Equipamentos/EQ-FICT/queda.pdf'); });
  await f.evaluate(() => { const si = window.setInterval; window.setInterval = setInterval = (fn, ms, ...a) => si(fn, ms === 1000 ? 60 : ms, ...a); });
  for (const [bt, rot, re, fim] of [['#btnSync', 'Sincronizar', /^portal-base\.json$/, ''], ['#btnBackup', 'Backup', /^portal-base/, 'Backup']]) await caso(rot + ' com a pasta parada: avisa em 10 s e a faixa sai quando ela volta', async () => {
    if (!await f.evaluate(b => !!document.querySelector(b), bt)) throw new Error('sem o botão ' + bt);
    await f.evaluate(([b, s, bk]) => { __av.length = 0; if (bk) { const o = Store.sub; let solta; const g = new Promise(r => { solta = r; }); __P.k2 = { solta: () => { Store.sub = o; solta(); } }; Store.sub = async function (...a) { await g; return o.apply(Store, a); }; } else { const k = __P.prende(new RegExp(s)); __P.k2 = k; } document.querySelector(b).click(); }, [bt, re.source, rot === 'Backup']);
    await f.waitForFunction(r => (document.getElementById('vacDemora') || {}).textContent?.includes(r), rot, { timeout: 15000 }); await f.evaluate(() => __P.k2.solta()); await f.waitForFunction(() => !document.getElementById('vacDemora'), null, { timeout: 15000 });
    if (fim) await f.waitForFunction(() => /Backup (criado|gravado|salvo)|Backups?\//.test(__av.join(' | ')), null, { timeout: 8000 });
  });
  try { assert.deepEqual(erros, []); } catch (e) { falhas.push('erros'); console.error('FALHA erros: ' + erros.join(' | ')); }
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok adm-pasta-leitura');
}).catch(e => { console.error(e); process.exit(1); });
