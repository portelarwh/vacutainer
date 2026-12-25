import { test } from "node:test";
import assert from "node:assert/strict";
import { scopeFor, queuePending, queueDetail, queueMarks, confirmaFila } from "../../.test-cache/modulo/core/scopes.mjs";
test("item 6: A \u2192 B \u2192 A recupera o mesmo escopo, mesmo cache e mesma fila", async () => {
  const make = (name) => ({ name, isSameEntry: async (h) => h.name === name });
  const records = [];
  const a = await scopeFor(make("A"), records);
  const b = await scopeFor(make("B"), records);
  const again = await scopeFor(make("A"), records);
  assert.equal(again, a);
  assert.notEqual(a, b);
  assert.equal(records.length, 2);
});
test("item 6: fila dur\xE1vel bloqueia troca sem nenhum quadro aberto; erro tamb\xE9m bloqueia", async () => {
  assert.equal(await queuePending("A", { getItem: () => null, length: 0, key: () => null }, async () => [{ db: {}, p: false }]), true);
  assert.equal(await queuePending("A", { getItem: () => null, length: 0, key: () => null }, async () => {
    throw new Error("IDB inacess\xEDvel");
  }), true);
  assert.equal(await queuePending("A", { getItem: () => null, length: 0, key: () => null }, async () => []), false);
});
test("troca de pasta: o diagn\xF3stico diz o que est\xE1 guardado e onde; erro na consulta aparece e n\xE3o libera", async () => {
  const store = (o) => ({ get length() {
    return Object.keys(o).length;
  }, key: (i) => Object.keys(o)[i] ?? null, getItem: (k) => o[k] ?? null });
  const d = await queueDetail("A", store({ "vac.app.A.vac.reserva.paradas.1": "x", "vac.app.A.iniciativas.fila.reserva": "[1,2]", "vac.app.B.vac.reserva.x": "y" }), async () => [{ origem: "vac-fila", quantidade: 3 }]);
  assert.deepEqual(d.itens, [{ origem: "reservas de grava\xE7\xE3o", quantidade: 1 }, { origem: "opera\xE7\xF5es reservadas", quantidade: 2 }, { origem: "vac-fila", quantidade: 3 }]);
  assert.equal(d.erro, void 0);
  const e = await queueDetail("A", store({}), async () => {
    throw new Error("IDB inacess\xEDvel");
  });
  assert.equal(e.erro, "IDB inacess\xEDvel");
  assert.equal(await queuePending("A", store({}), async () => {
    throw new Error("IDB inacess\xEDvel");
  }), true);
});
test("FILA-FALSA: a marca é do módulo e da alteração; só a que continua na segunda leitura vira aviso", async () => {
  const store = (o) => ({ get length() { return Object.keys(o).length; }, key: (i) => Object.keys(o)[i] ?? null, getItem: (k) => o[k] ?? null });
  const marcas = (o, L) => queueMarks("A", store(o), async () => L), port = (from, p = true) => ({ banco: "vac-portal", chave: "pending", v: { p, from, ult: "l" + from, prova: "x" + from, aba: "a1" } });
  assert.deepEqual(await marcas({}, [port(3, false)]), [], "marca gravada não conta");
  assert.notDeepEqual(await marcas({}, [port(3)]), await marcas({}, [port(4)]), "duas gravações seguidas são duas marcas");
  assert.deepEqual(await marcas({ "vac.app.A.vac.reserva.oee|q1": "{}" }, []), await marcas({}, [{ banco: "vac-fila", chave: "ops", v: { k: "oee|q1", pagina: "oee", qid: "q1", op: {} } }]), "da reserva para a fila durável é a mesma");
  assert.deepEqual(await marcas({ "vac.app.B.vac.reserva.oee|q1": "{}" }, []), [], "outra pasta não conta");
  assert.deepEqual(await queueMarks("A", store({}), async () => { throw new Error("IDB inacessível"); }), ["falha"]);
  const zero = { vistas: new Map(), mostra: false }, a = confirmaFila(zero, ["m1"], 0);
  assert.equal(a.mostra, false); assert.equal(confirmaFila(a, ["m2"], 1750).mostra, false, "outra pendência recomeça a conta");
  assert.equal(confirmaFila(a, ["m1"], 400).mostra, false, "releitura cedo demais não confirma"); const b = confirmaFila(a, ["m1", "m2"], 1750);
  assert.equal(b.mostra, true); assert.equal(confirmaFila(b, ["m3"], 1800).mostra, true, "já na tela não pisca"); assert.equal(confirmaFila(b, [], 1800).mostra, false);
});
