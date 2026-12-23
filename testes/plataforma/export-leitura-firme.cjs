// EXPORT-LEITURA-FIRME (coordenação, 23/12/2026; achado do chat do celular): as páginas leem o export das outras. Se a outra página troca o
// arquivo naquele instante (NotFoundError por um momento, no nome ou no conteúdo, ou NotReadableError), a leitura tenta de novo e não diz
// "não está na pasta". Uma falha que continua mantém o dado anterior, com o aviso de leitura, nunca vazio nem zero; uma leitura antiga que
// termina depois da nova não apaga o que esta leu; ausência de verdade segue como antes. Um teste para todas as páginas, com a recusa
// simulada só no quadro da página. Pasta fictícia (OPFS), dados fictícios. Uso: node export-leitura-firme.cjs [linha|equip|perdas|...]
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
  gel: { titulo: 'Módulo Gestão de Gel', pronto: "S.mode==='file'&&FS.on&&!FS.busy", ler: 'vacFicha.carregar(true)', ausente: null, semVelha: true,
    fontes: { 'oee-vacutainer-base.json': ficha('oee'), 'ordens-base.json': ficha('ordens'), 'perdas-base.json': ficha('perdas'), 'paradas-base.json': ficha('paradas'), 'iniciativas-base.json': ficha('inic'), 'portal-base.json': ficha('portal') } },
};
const so = process.argv[2], falhas = [];
(async () => {
  for (const [id, m] of Object.entries(M)) {
    if (so && so !== id) continue;
    await duas(id, m.titulo, async ({ p, f, erros }) => {
      // a pasta fictícia não traz as Ordens da Produção: um export mínimo, só para ler
      await p.evaluate(async () => { const w = await (await window.fixtureDir.getFileHandle('ordens-base.json', { create: true })).createWritable(); await w.write(JSON.stringify({ schema: 'vac-ordens', schemaVersion: 1, rev: 1, competencias: {}, exports: { exportsVersion: 1, geradoEm: '2026-11-15T12:00:00.000Z', modulo: 'ordens', porOrdem: [{ ordem: '100234567', competencia: '2026-11', coois: { tipo: 'ZP02' }, saldos: [], materiais: [] }], pendencias: [], kpis: [], importacoes: [] } })); await w.close(); });
      await f.waitForFunction(m.pronto, null, { timeout: 60000 });
      // recusa simulada só no quadro da página: getFileHandle (nome) e File.text (conteúdo) do arquivo pedido, n vezes, na hora ou depois de ms
      await f.evaluate(() => { const D = FileSystemDirectoryHandle.prototype, gh = D.getFileHandle, tx = Blob.prototype.text; window.__R = {};
        const nega = (n, onde) => { const r = __R[n]; if (!r || r.onde !== onde || r.n <= 0) return null; r.n--; const e = new DOMException('troca do arquivo (simulada)', r.erro); return r.ms ? new Promise((_, no) => setTimeout(() => no(e), r.ms)) : Promise.reject(e); };
        D.getFileHandle = function (n, o) { return (!(o && o.create) && nega(n, 'nome')) || gh.call(this, n, o); }; Blob.prototype.text = function () { return (this instanceof File && nega(this.name, 'texto')) || tx.call(this); }; });
      const F = Object.entries(m.fontes), estado = `({${F.map(([arq, [t, e]], i) => `'${arq}':{tem:!!(${t}),erro:String((${e})||'')}`).join(',')}})`;
      const le = R => f.evaluate(async ([R, ler, estado]) => { window.__R = R; try { await eval(ler); } finally { window.__R = {}; } return { e: eval(estado), sobrou: Object.values(R).reduce((s, r) => s + r.n, 0) }; }, [R, m.ler, estado]);
      const cheio = (r, msg) => { for (const [arq] of F) assert.deepEqual(r.e[arq], { tem: true, erro: '' }, msg + ' · ' + arq); };
      const caso = async (nome, fn) => { try { await fn(); console.log('ok ' + id + ': ' + nome); } catch (e) { falhas.push(id + ': ' + nome + ': ' + e.message.slice(0, 400)); console.log('VERMELHO ' + id + ': ' + nome + ': ' + e.message.slice(0, 400)); } };
      cheio(await le({}), 'ponto de partida');
      for (const [arq] of F) {
        for (const [onde, erro, n] of [['texto', 'NotFoundError', 2], ['nome', 'NotFoundError', 1], ['texto', 'NotReadableError', 2]]) await caso(`${arq}: ${erro} passageiro no ${onde} é lido de novo`, async () => {
          const r = await le({ [arq]: { onde, erro, n } }); assert.equal(r.sobrou, 0, 'a recusa não aconteceu'); cheio(r, 'depois da troca'); });
        await caso(`${arq}: conteúdo que continua sem abrir mantém o dado anterior, com aviso de leitura`, async () => {
          const r = await le({ [arq]: { onde: 'texto', erro: 'NotReadableError', n: 1e6 } }); assert.equal(r.e[arq].tem, true, 'o dado anterior sumiu: ' + JSON.stringify(r.e[arq]));
          assert.match(r.e[arq].erro, /não consegui ler/i, 'sem aviso de leitura: ' + JSON.stringify(r.e[arq])); assert.doesNotMatch(r.e[arq].erro, /não está na pasta|Não encontrei|não encontrada|Ainda não há/i, 'erro de leitura dito como ausência');
          cheio(await le({}), 'a leitura seguinte não limpou o aviso'); });
        if (!m.semVelha) await caso(`${arq}: leitura antiga que falha depois da nova não apaga o que foi lido`, async () => {
          const r = await f.evaluate(async ([arq, ler, estado]) => { window.__R = { [arq]: { onde: 'texto', erro: 'NotAllowedError', n: 1, ms: 500 } }; const velha = eval(ler); await new Promise(r => setTimeout(r, 60)); await eval(ler); await velha.catch(() => {}); window.__R = {}; return eval(estado)[arq]; }, [arq, m.ler, estado]);
          assert.deepEqual(r, { tem: true, erro: '' }); });
      }
      await caso('ausência de verdade continua dita como ausência, sem dado', async () => {
        await p.evaluate(async L => { for (const n of L) await window.fixtureDir.removeEntry(n); }, F.map(x => x[0])); const r = await le({});
        for (const [arq] of F) { assert.equal(r.e[arq].tem, false, arq + ' ausente ainda mostra dado'); if (m.ausente) assert.match(r.e[arq].erro, m.ausente, arq); } });
      assert.deepEqual(erros, [], 'sem erro de JavaScript');
    }, ['A']);
  }
  if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
  console.log('ok export-leitura-firme');
})().catch(e => { console.error(String(e.stack || e).slice(0, 3000)); process.exit(1); });
