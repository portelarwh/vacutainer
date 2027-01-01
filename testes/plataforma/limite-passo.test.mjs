// Cada passo de scripts/testar-plataforma.mjs tem limite: trava vira FALHOU, com o nome e o motivo, nunca espera sem fim nem sucesso (CI parado 36 min, 22/12/2026).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LIMITE_MS, rodarPassos, node } from "../../scripts/testar-plataforma.mjs";
test("passo que trava é morto, conta como falha e não impede os seguintes", async () => {
  assert.equal(LIMITE_MS, 1200000);
  const erros = [], feitos = [], antes = Date.now();
  const falhas = await rodarPassos([
    { nome: "preso", exec: () => node(["-e", "process.on('SIGTERM',()=>{});setInterval(()=>{},1000)"], { limite: 1500, stdio: "ignore" }) },
    { nome: "com erro", exec: () => node(["-e", "process.exit(3)"], { stdio: "ignore" }) },
    { nome: "certo", exec: async () => { await node(["-e", ""], { stdio: "ignore" }); feitos.push("certo"); } },
  ], (t) => erros.push(t), () => {});
  assert.deepEqual(falhas, ["preso (passou de 20 min)", "com erro"]);
  assert.deepEqual(erros, ["FALHOU: preso (passou de 20 min)", "FALHOU: com erro"]);
  assert.deepEqual(feitos, ["certo"]);
  assert.ok(Date.now() - antes < 20000);
});
test("passos ao mesmo tempo: saída inteira de cada um, falhas na ordem da lista, e quem mede tempo roda sozinho", async () => {
  const ditos = [], erros = [], juntos = new Set(); let maior = 0; const vizinhos = {};
  const passo = (nome, ms, codigo = 0) => ({ nome, exec: async (grava) => {
    juntos.add(nome); maior = Math.max(maior, juntos.size); for (const n of juntos) vizinhos[n] = Math.max(vizinhos[n] || 0, juntos.size);
    try { await node(["-e", `console.log('${nome} começo');setTimeout(()=>{console.error('${nome} fim');process.exit(${codigo})},${ms})`], { grava }); } finally { juntos.delete(nome); } } });
  const falhas = await rodarPassos([passo("a", 900, 1), passo("medida", 50), passo("b", 300), passo("c", 300, 2), passo("d", 300)], (t) => erros.push(t), (t) => ditos.push(t), { paralelo: 3, sozinhos: new Set(["medida"]) });
  assert.deepEqual(falhas, ["a", "c"]);
  assert.deepEqual(erros.sort(), ["FALHOU: a", "FALHOU: c"]);
  assert.equal(maior, 3); assert.equal(vizinhos.medida, 1);
  for (const n of ["a", "b", "c", "d", "medida"]) { assert.ok(ditos.includes(n + " começo\n" + n + " fim"), n); assert.equal(ditos.filter((t) => t.startsWith("passo " + n + ": ")).length, 1); }
});
test("passo travado leva junto os processos que abriu (o Chromium não fica ocupando a máquina)", { skip: process.platform === "win32" }, async () => {
  let saida = "";
  await assert.rejects(node(["-e", "const f=require('child_process').spawn(process.execPath,['-e','setInterval(()=>{},1000)']);console.log(f.pid);setInterval(()=>{},1000)"], { limite: 1500, grava: (t) => { saida = t; } }), { code: "ETIMEDOUT" });
  const pid = +saida; assert.ok(pid > 0);
  const vivo = () => { try { return !/^State:\s+Z/m.test(readFileSync("/proc/" + pid + "/status", "utf8")); } catch { return false; } };
  for (let i = 0; i < 40 && vivo(); i++) await new Promise((r) => setTimeout(r, 50));
  assert.equal(vivo(), false);
});
test("não verificado reprova no CI e continua aviso no computador", async () => {
  const passo = { nome: "parcial", exec: (grava) => node(["-e", "console.log('NÃO VERIFICADO file:// bloqueado')"], { grava, stdio: "ignore" }) };
  for (const paralelo of [1, 3]) {
    assert.deepEqual(await rodarPassos([passo], () => {}, () => {}, { paralelo, reprova: true }), ["parcial (não verificado)"]);
    assert.deepEqual(await rodarPassos([passo], () => {}, () => {}, { paralelo, reprova: false }), []);
  }
});
