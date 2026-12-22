import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { pending, sourceFrom, productionView, readSources, searchOrders, csvCell, addDays, periodRange, definirFuso, executiveView } from "../../.test-cache/modulo/core/data.mjs";
test("exports desconhecidos e n\xFAmeros inv\xE1lidos n\xE3o viram zero", () => {
  assert.equal(sourceFrom("oee", { exports: { exportsVersion: 2, porDia: [], porMes: [] } }).state, "incompativel");
  assert.equal(sourceFrom("oee", { exports: { exportsVersion: 1, porDia: [{ dia: "2026-01-01", boa: "123abc" }], porMes: [] } }).state, "incompativel");
  assert.equal(sourceFrom("oee", { exports: { exportsVersion: 1, porDia: [{ dia: "2026-01-01", boa: 0 }], porMes: [] } }).state, "ok");
  assert.equal(productionView(void 0, "2026-01-01", "2026-01-02", "").good, null);
  assert.equal(productionView({ porDia: [{ dia: "2026-01-01", boa: null }] }, "2026-01-01", "2026-01-01", "").good, null);
});
test("listas malformadas n\xE3o chegam ao painel", () => {
  assert.equal(sourceFrom("inic", { exports: { exportsVersion: 1, acoes: [null] } }).state, "incompativel");
  assert.equal(sourceFrom("gel", { exports: { exportsVersion: 1, kpis: [null] } }).state, "incompativel");
  assert.equal(sourceFrom("gel", { exports: { exportsVersion: 1, pendencias: [{}] } }).state, "incompativel");
});
test("OEE n\xE3o usa m\xE9dia de taxas; apenas taxa publicada para o mesmo recorte", () => {
  const ex = { porDia: [{ dia: "2026-01-01", boa: 90, oee: 0.9 }, { dia: "2026-01-02", boa: 10, oee: 0.1 }] };
  assert.equal(productionView(ex, "2026-01-01", "2026-01-02", "").rate, null);
  assert.equal(productionView(ex, "2026-01-01", "2026-01-02", "").good, 100);
  assert.equal(productionView(ex, "2026-01-01", "2026-01-01", "").rate, 0.9);
});
test("filtro por turno n\xE3o retorna o total di\xE1rio", () => {
  const ex = { porDia: [{ dia: "2026-01-01", boa: 100 }], porDiaTurno: [{ dia: "2026-01-01", turno: "T1", boa: 30 }, { dia: "2026-01-01", turno: "T2", boa: 70 }] };
  assert.equal(productionView(ex, "2026-01-01", "2026-01-01", "T2").good, 70);
  assert.equal(productionView(ex, "2026-01-01", "2026-01-01", "T3").good, null);
});
test("ordem textual com zeros permanece identific\xE1vel em v\xE1rios m\xF3dulos", () => {
  const a = sourceFrom("oee", { exports: { exportsVersion: 1, porDia: [], porMes: [], porOrdem: [{ ordem: "000123", lote: "001" }] } }), b = sourceFrom("perdas", { exports: { exportsVersion: 1, porMes: [], porOrdem: [{ ordem: "000123", desvio: 12 }] } });
  const list = searchOrders([a, b], "000123");
  assert.equal(list.length, 1);
  assert.equal(list[0].code, "000123");
  assert.deepEqual(list[0].modules, ["oee", "perdas"]);
});
test("falha de leitura da pasta n\xE3o \xE9 aus\xEAncia de bases", async () => {
  const root = { name: "teste", getDirectoryHandle: async () => {
    throw new DOMException("Sem acesso", "NotAllowedError");
  } };
  await assert.rejects(readSources(root), { name: "NotAllowedError" });
});
test("pasta lida sem cria\xE7\xE3o; JSON inv\xE1lido fica explicitamente em erro", async () => {
  const calls = [];
  const root = { name: "teste", getDirectoryHandle: async (_name, options) => {
    assert.equal(options, void 0);
    return root;
  }, getFileHandle: async (name) => {
    calls.push(name);
    return { getFile: async () => new File([name === "oee-vacutainer-base.json" ? "{ quebrado" : JSON.stringify(name === "vacutainer-cadastros.json" ? { schema: "vac-cadastros", rev: 2 } : { exports: { exportsVersion: 1, porMes: [], porDia: [], acoes: [] } })], name) };
  } };
  const result = await readSources(root);
  assert.equal(result.sources.find((s) => s.id === "oee")?.state, "erro");
  assert.equal(result.cad?.rev, 2);
  assert.ok(calls.includes("fifo-base.json"));
});
test("CSV neutraliza f\xF3rmulas e escapa aspas; datas atravessam o m\xEAs", () => {
  assert.equal(csvCell("=1+1"), `"'=1+1"`);
  assert.equal(csvCell('Ordem "001"'), '"Ordem ""001"""');
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.deepEqual(periodRange("custom", "2026-10-01", "2026-10-10"), ["2026-10-01", "2026-10-10"]);
});
test("A15 (auditoria 28/11/2026): resumo sem vers\xE3o n\xE3o \xE9 usado e item nulo n\xE3o derruba a busca", () => {
  assert.equal(sourceFrom("perdas", { exports: { porMes: [], porOrdem: [{ ordem: "1" }] } }).state, "incompativel");
  const s = sourceFrom("perdas", { exports: { exportsVersion: 1, porMes: [], porOrdem: [null, { ordem: "000777" }] } });
  assert.equal(s.state, "ok");
  assert.deepEqual(s.exports.porOrdem, [{ ordem: "000777" }]);
  assert.equal(searchOrders([s, { id: "gel", state: "ok", exports: { ordens: [null, 5, { ordem: "000777" }] } }], "000777")[0].modules.length, 2);
});
test("A17 (auditoria 28/11/2026): hoje e ontem da casca no fuso da planta", () => {
  mock.timers.enable({ apis: ["Date"], now: new Date("2026-11-28T01:00:00Z") });
  try {
    definirFuso("America/Sao_Paulo");
    assert.deepEqual(periodRange("hoje"), ["2026-11-27", "2026-11-27"], "01h UTC ainda \xE9 27/11 na planta");
    assert.deepEqual(periodRange("ontem"), ["2026-11-26", "2026-11-26"]);
    definirFuso("Fuso/Inexistente");
    assert.match(periodRange("hoje")[0], /^\d{4}-\d{2}-\d{2}$/, "fuso inv\xE1lido: o do navegador");
  } finally { definirFuso(""); mock.timers.reset(); }
});
test("ORD-CHAVE (28/11/2026): a mesma ordem com e sem zeros à esquerda é uma ordem só na busca", () => {
  const a = sourceFrom("oee", { exports: { exportsVersion: 1, porDia: [], porMes: [], porOrdem: [{ ordem: "000100234567", lote: "6275187" }] } }), b = sourceFrom("perdas", { exports: { exportsVersion: 1, porMes: [], porOrdem: [{ ordem: "100234567" }] } });
  const r = searchOrders([a, b], "100234567");
  assert.equal(r.length, 1); assert.deepEqual(r[0].modules, ["oee", "perdas"]); assert.equal(r[0].code, "000100234567", "mostra o código como veio");
  assert.equal(searchOrders([a, b], "000100234567").length, 1, "buscar com os zeros também acha");
});
test("ST-PRIO: crítica vem antes de alta nas ações abertas; em validação e suspensa contam como abertas", () => {
  const acoes = [
    { id: "A1", status: "a fazer", prioridade: "alta", prazo: "2999-12-01" },
    { id: "A2", status: "em validação", prioridade: "critica", prazo: "2999-12-05" },
    { id: "A3", status: "suspensa", prioridade: "media", prazo: "2026-11-01", atrasada: false },
    { id: "A4", status: "concluída", prioridade: "critica" }
  ];
  const v = executiveView([{ id: "inic", state: "ok", exports: { exportsVersion: 1, acoes } }], "2026-11-28", "2026-11-28", "", null);
  assert.deepEqual(v.actions.map(a => a.id), ["A2", "A1", "A3"]);
  assert.equal(v.overdue, 0);
});

test("MOT-13: na casca, a ação vencida substitui a \"a vencer\" da mesma ação", () => {
  const src = (pendencias) => [{ id: "inic", state: "ok", exports: { pendencias } }];
  const v = { tipo: "acaoVencida", id: "AC-1", sev: 1, txt: "v", aPartirDe: "2000-01-02" }, a = { tipo: "acaoAVencer", id: "AC-1", sev: 2, txt: "a", aPartirDe: "2000-01-01" }, s = { tipo: "semResponsavel", id: "AC-1", sev: 2, txt: "s" };
  assert.deepEqual(pending(src([a, v, s])).map((p) => p.tipo), ["acaoVencida", "semResponsavel"]);
  assert.deepEqual(pending(src([a, { ...v, aPartirDe: "2999-01-01" }])).map((p) => p.tipo), ["acaoAVencer"]);
  assert.deepEqual(pending(src([a, { ...v, id: "AC-2" }])).map((p) => p.tipo), ["acaoVencida", "acaoAVencer"], "ações diferentes não se anulam");
  assert.deepEqual(pending(src([{ ...a, prazo: "2026-12-10" }, { ...v, prazo: "2026-11-28" }])).map((p) => p.tipo), ["acaoVencida", "acaoAVencer"], "mesmo id com outro prazo: as duas aparecem");
});
