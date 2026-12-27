/* N-HOJE · todo chamador de Engine.computeDay/computeDayRaw da Produção está nesta lista, com o recorte que usa:
   "cortado" (padrão): o dia em andamento conta só até a última hora lançada; "inteiro": conta tudo (limite do scrap, fechamento, importação, export, projeção, linhas de total).
   Chamador novo, sumido ou que trocou de recorte: o teste falha. Antes de acrescentar, decida se a conta precisa do dia inteiro ({ inteiro: true }). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const helpers = createRequire(import.meta.url)('../../scripts/html.cjs');

const DECL = /^\s*(?:async\s+)?(?:(?:export\s+)?(?:async\s+)?function\*?\s+([\w$]+)|(?:const|let|var)\s+([\w$]+)\s*=|(App\.views\.[\w$]+|[\w$]+(?:\.[\w$]+)+)\s*=|([\w$]+)\s*(?:\([^)]*\)|\((?:[^()]|\([^()]*\))*\))\s*\{|([\w$]+)\s*:\s*(?:async\s*)?(?:function|\(|[\w$]+\s*=>|\{))/;
const PALAVRAS = new Set(['if', 'for', 'while', 'switch', 'catch', 'with', 'return', 'else']);
const nome = l => { const m = DECL.exec(l); const n = m && m.slice(1).find(Boolean); return n && !PALAVRAS.has(n) ? n : null; };
export function chamadores(texto) {
  const L = texto.split('\n'), out = {};
  L.forEach((l, i) => {
    const chamadas = [...l.matchAll(/(?<!function )\bcomputeDay(?:Raw)?\(((?:[^()]|\([^()]*\))*)\)/g)]; if (!chamadas.length || /^\s*(\/\*|\/\/)/.test(l)) return;
    const via = []; let rec = l.search(/\S/); const n0 = nome(l); if (n0 && !/^\s*(const|let|var)\s+(res|r|cur|f|sm|P)\b/.test(l)) via.unshift(n0);
    for (let k = i - 1; k >= 0 && rec > 0; k--) { const r = L[k].search(/\S/); if (r < 0 || r >= rec) continue; rec = r; const n = nome(L[k]); if (n) via.unshift(n); }
    for (const c of chamadas) { const k = via.join('.') + ' · ' + (/\binteiro\b|\bINT\b/.test(c[1]) ? 'inteiro' : 'cortado'); out[k] = (out[k] || 0) + 1; }
  });
  return out;
}
const CONHECIDOS = {
  'Engine.diasLancados · cortado': 1,
  'Engine.foraDoOee · cortado': 1,
  'Engine.recorteHoje.H · cortado': 1,
  'Engine.computeDay · inteiro': 1,
  'Engine.computeDayRaw · inteiro': 2,
  'Engine.aggregate · inteiro': 1,
  'Engine.eventsIn · cortado': 1,
  'Engine.monthPlanResult · cortado': 1,
  'Engine.orderProgress · cortado': 1,
  'Actions.prepararDia · cortado': 1,
  'Actions.conferirProducao.antes · inteiro': 1,
  'Actions.conferirScrapTurno.antes · inteiro': 1,
  'Actions.conferirScrapDia · inteiro': 1,
  'Actions.closingCheck · inteiro': 1,
  'Actions.closeShift · inteiro': 1,
  'Importers.reconcile · inteiro': 1,
  'ServerData.divergences · cortado': 1,
  'Exports.build · cortado': 1,
  'Exports.build.ds · inteiro': 1,
  'Exports.build · inteiro': 1,
  'ivMaxQ · cortado': 1,
  'App.views.launch.render · cortado': 1,
  'App.views.launch.mount · cortado': 1,
  'shiftBlock · cortado': 1,
  'App.views.hourly.render · cortado': 1,
  'App.views.hourly.render · inteiro': 1,
  'eventModal · cortado': 1,
  'A.dayRows · cortado': 1,
  'A.byCatalog.used · cortado': 1,
  'A.byCatalog.fams · cortado': 1,
  'A.mix · cortado': 1,
  'openDayDrawer.refresh · cortado': 1,
  'snapshotModal · inteiro': 1,
  'projection.lastCat · cortado': 1,
  'Exporter.tables · cortado': 1,
  'TV.dia · cortado': 1,
  'TV.hora · cortado': 1,
  'App.views.shift.render · cortado': 1,
  'App.views.shift.mount · cortado': 1,
  'metasRows.sim · inteiro': 1,
  'HoraExtra.bloco.sri · inteiro': 1,
  'Timeline.temRegistro · cortado': 1,
  'TLV.topo · cortado': 1,
  'Pend.compute · cortado': 2,
  'App.views.pend.render · cortado': 1,
  'reviewModal · cortado': 1,
  'relForaDoFiltro · cortado': 1,
  'oeeReliability · cortado': 1,
  'planDayModal.cd · cortado': 1,
  'Panel.ctx.rows · cortado': 1,
  'hourly · cortado': 1,
  'rpModel · cortado': 1,
  'rpShiftModel · cortado': 1,
  'Srv.setDayRework · cortado': 1,
  'SrvUI.preview.apontados · cortado': 1,
  'SrvUI.reworkModal.day · cortado': 1,
  'SrvUI.reviewModal · cortado': 1,
  'SrvUI.bindDay.c · cortado': 1,
  'App.views.lots.mount.plans · cortado': 1,
  'OeeReal.periodo · cortado': 1,
  'TurnoResumo.aplicar · cortado': 1,
  'TurnoResumo.ligar · cortado': 1,
  'FimAntes.caso · inteiro': 1,
  'FimAntes.confere.day · inteiro': 1,
  'Ajuste.ir · cortado': 1,
  'notaTurnoVazio · cortado': 1,
  'VGC.html · cortado': 1,
  'TurnoCard.abrir · cortado': 1,
  'SimPlano.catAnterior · cortado': 1,
  'RpTab.model · cortado': 3,
  'CaixasDia.lista · cortado': 1,
  'montar · cortado': 1,
  'EnviarRel.perdas.d · cortado': 1,
  'EnviarRel.abrir.shs · cortado': 1,
  'EmailDia.dados · cortado': 1,
};
test('todo chamador de computeDay é conhecido e tem o recorte decidido', () => { assert.deepEqual(chamadores(helpers.load().text('motor/oee')), CONHECIDOS); });
