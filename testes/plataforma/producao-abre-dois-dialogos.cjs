// PROD-ABRE-DOIS-DIALOGOS (juiz da coordenação, 22/12/2026, #377): com a pasta sem oee-vacutainer-base.json, a Produção fica aguardando e
// mostra o aviso "Criar base nova nesta pasta…". Clicar no aviso enquanto a reconexão automática da casca (vacPagina.conectar, o mesmo
// caminho de Conectar pasta) pergunta a mesma coisa abria dois diálogos de criar, um sobre o outro. Agora há um pedido de criar só por
// pasta: quem chega com a pergunta aberta recebe a mesma resposta.
//   1 aviso e depois a casca: um diálogo só; "Criar" cria a base uma vez só e as duas chamadas terminam
//   2 casca e depois o aviso: idem
//   3 clique duplo no aviso: idem
//   4 Cancelar no diálogo compartilhado: nada é criado e as duas chamadas terminam
// Exclusivamente dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, erros }) => {
  const fail = [], caso = (ok, m) => { console.log((ok ? 'ok ' : 'VERMELHO ') + m); if (!ok) fail.push(m); };
  await A.bringToFront();
  const f = A.f;
  /* conta os diálogos de criar que aparecem (distintos e ao mesmo tempo) e as gravações do arquivo da base */
  await f.evaluate(() => {
    window.__dlg = { total: 0, max: 0 };
    const abertos = () => [...document.querySelectorAll('.overlay')].filter(o => /Criar base/.test(o.innerText));
    const vistos = new WeakSet();
    new MutationObserver(() => { const L = abertos(); for (const o of L) if (!vistos.has(o)) { vistos.add(o); __dlg.total++; } __dlg.max = Math.max(__dlg.max, L.length); }).observe(document.body, { childList: true, subtree: true });
    const F = FileSystemFileHandle.prototype, cw = F.createWritable; window.__escritas = 0;
    F.createWritable = function () { if (this.name === 'oee-vacutainer-base.json') window.__escritas++; return cw.apply(this, arguments); };
  });
  /* pasta sem a base: a Produção aguardando com o aviso de arquivo ausente (como na abertura sem o arquivo) */
  const semBase = () => f.evaluate(async () => {
    await Store.flush().catch(() => { });
    const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases');
    await bd.removeEntry('oee-vacutainer-base.json').catch(() => { });
    await Store.startAwaiting(Store.S.db, dir);
    Religa.n = 0; Religa.falhou(Object.assign(new Error('O arquivo não está na pasta (teste).'), { ausente: true }), dir); clearTimeout(Religa.t); renderNow();
    document.querySelectorAll('.overlay').forEach(o => o.remove());
    for (let i = 0; i < 50 && !document.querySelector('[data-act="criarbase"]'); i++) await new Promise(r => setTimeout(r, 100));
    __dlg.total = 0; __dlg.max = 0; __escritas = 0; window.__cr0 = (Store.S.db.auditLog || []).filter(a => a.action === 'criação' && a.entity === 'base').length;
    return !!document.querySelector('[data-act="criarbase"]') || ('sem aviso: ' + Store.S.mode + ' ' + Store.S.erroTipo + ' ' + (document.querySelector('[data-vac-leitura]') || {}).outerHTML);
  });
  const aviso = () => f.evaluate(() => { document.querySelector('[data-act="criarbase"]').click(); });
  const casca = () => f.evaluate(async () => { window.__casca = vacPagina.conectar(await IDB.get('dirHandle')).then(() => 'terminou', e => 'erro: ' + e.message); });
  const espera = ms => f.waitForTimeout(ms);
  /* responde a todos os diálogos de criar que aparecerem (o de cima primeiro), até 6 s sem nenhum */
  const responde = async botao => { let n = 0; for (let parado = 0; parado < 12; ) { const ok = await f.evaluate(b => { const o = [...document.querySelectorAll('.overlay')].filter(x => /Criar base/.test(x.innerText)).pop(); if (!o) return false; (b === 'ok' ? o.querySelector('#cOk') : o.querySelector('[data-close]')).click(); return true; }, botao); if (ok) { n++; parado = 0; } else parado++; await espera(500); } return n; };
  const fim = () => f.evaluate(async () => {
    const casca = await Promise.race([window.__casca || Promise.resolve('sem casca'), new Promise(r => setTimeout(() => r('presa'), 10000))]);
    for (let i = 0; i < 100 && Religa.rodando; i++) await new Promise(r => setTimeout(r, 100));
    const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases');
    let arq = null; try { const j = JSON.parse(await (await (await bd.getFileHandle('oee-vacutainer-base.json')).getFile()).text()); arq = { versao: j.databaseVersion, criacoes: (j.auditLog || []).filter(a => a.action === 'criação' && a.entity === 'base').length - window.__cr0 }; } catch (e) { }
    return { dialogos: __dlg.total, aoMesmoTempo: __dlg.max, escritas: __escritas, casca, religa: Religa.rodando ? 'rodando' : 'livre', modo: Store.S.mode, arq };
  });
  /* dispara, espera as perguntas abrirem, responde a todas e confere */
  const rodar = async (n, disparo, botao) => {
    const sb = await semBase(); assert.equal(sb, true, n + ': o aviso "Criar base nova nesta pasta…" não apareceu');
    await f.evaluate(() => { window.__casca = null; });
    await disparo(); await espera(2500);
    const respostas = await responde(botao), r = await fim();
    const ok = botao === 'ok'
      ? r.escritas === 1 && r.arq && r.arq.versao === 1 && r.arq.criacoes === 1 && r.modo === 'pasta'
      : r.escritas === 0 && !r.arq && r.modo === 'aguardando';
    caso(r.dialogos === 1 && r.aoMesmoTempo === 1 && respostas === 1 && ok && r.casca !== 'presa' && !/^erro/.test(r.casca) && r.religa === 'livre',
      n + ': um diálogo de criar só; ' + (botao === 'ok' ? '"Criar" cria a base uma vez' : 'Cancelar não cria nada') + ' e as chamadas terminam (' + JSON.stringify({ ...r, respostas }) + ')');
  };
  await rodar('1 aviso e, com a pergunta aberta, a reconexão da casca', async () => { await aviso(); await espera(300); await casca(); }, 'ok');
  await rodar('2 reconexão da casca e, com a pergunta aberta, o aviso', async () => { await casca(); await espera(1800); await aviso(); }, 'ok');
  await rodar('3 clique duplo no aviso', async () => { await aviso(); await espera(150); await aviso(); }, 'ok');
  await rodar('4 aviso e casca, Cancelar', async () => { await aviso(); await espera(300); await casca(); }, 'cancelar');

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.deepEqual(fail, [], fail.length + ' caso(s) vermelho(s)');
  console.log('ok producao-abre-dois-dialogos');
}).catch(e => { console.error(e); process.exit(1); });
