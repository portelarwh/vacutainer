// Cada passo de scripts/testar-plataforma.mjs tem limite: trava vira FALHOU, com o nome e o motivo, nunca espera sem fim nem sucesso (CI parado 36 min, 22/12/2026).
import test from "node:test";
import assert from "node:assert/strict";
import { LIMITE_MS, rodarPassos, node } from "../../scripts/testar-plataforma.mjs";
test("passo que trava é morto, conta como falha e não impede os seguintes", () => {
  assert.equal(LIMITE_MS, 1200000);
  const erros = [], feitos = [], antes = Date.now();
  const falhas = rodarPassos([
    { nome: "preso", exec: () => node(["-e", "process.on('SIGTERM',()=>{});setInterval(()=>{},1000)"], { limite: 1500, stdio: "ignore" }) },
    { nome: "com erro", exec: () => node(["-e", "process.exit(3)"], { stdio: "ignore" }) },
    { nome: "certo", exec: () => { node(["-e", ""], { stdio: "ignore" }); feitos.push("certo"); } },
  ], (t) => erros.push(t), () => {});
  assert.deepEqual(falhas, ["preso (passou de 20 min)", "com erro"]);
  assert.deepEqual(erros, ["FALHOU: preso (passou de 20 min)", "FALHOU: com erro"]);
  assert.deepEqual(feitos, ["certo"]);
  assert.ok(Date.now() - antes < 20000);
});
