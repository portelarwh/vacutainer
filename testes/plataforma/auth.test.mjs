import { test } from "node:test";
import assert from "node:assert/strict";
import { sessionUser, conferirSessao, sessaoVale, fimDoTurno, virouTurno, mayWrite, soMudaLimpeza, limpezaArquivo, limpezaConfere } from "../../.test-cache/modulo/core/auth.mjs";
test("item 3: sem sess\xE3o, expirada, ID divergente e Consulta n\xE3o autorizam escrita", () => {
  const cad = { usuarios: [{ codigo: "01", perfil: "CONSULTA" }, { codigo: "02", perfil: "LIDER" }], perfis: [{ codigo: "CONSULTA", permissoes: { oee: { ver: true, lancar: false, fechar: false, importar: false, excluir: false, configurar: false } } }, { codigo: "LIDER", permissoes: { oee: { ver: true, lancar: true } } }] };
  const values = {};
  const storage = { getItem: (k) => values[k] || null };
  assert.equal(mayWrite(storage, cad, "oee"), false);
  values["vac.userId"] = "01";
  values["vac.sessao"] = JSON.stringify({ id: "01", ate: Date.now() + 6e4 });
  assert.equal(mayWrite(storage, cad, "oee"), false);
  values["vac.userId"] = "02";
  assert.equal(sessionUser(storage, cad), null);
  values["vac.sessao"] = JSON.stringify({ id: "02", ate: Date.now() + 6e4 });
  assert.equal(mayWrite(storage, cad, "oee"), true);
  values["vac.sessao"] = JSON.stringify({ id: "02", ate: 1 });
  assert.equal(mayWrite(storage, cad, "oee"), false);
});
test("CIL-08: o Líder não grava a Linha 360°; só a mudança de dia da limpeza passa pela conferência", () => {
  const p = (x) => ({ equip: { ver: true, lancar: false, fechar: false, importar: false, excluir: false, configurar: false, ...x } });
  const cad = { usuarios: [{ codigo: "1", nome: "Líder F", perfil: "LIDER" }, { codigo: "2", nome: "Técnico F", perfil: "TEC" }, { codigo: "3", nome: "Processo F", perfil: "PROC" }, { codigo: "4", nome: "Supervisor F", perfil: "SUP" }, { codigo: "5", perfil: "OPER" }], perfis: [{ codigo: "SUP", permissoes: p() }, { codigo: "OPER", permissoes: p() }, { codigo: "LIDER", permissoes: p() }, { codigo: "TEC", permissoes: p({ lancar: true }) }, { codigo: "PROC", permissoes: p({ configurar: true }) }] };
  const st = (id) => ({ getItem: (k) => ({ "vac.userId": id, "vac.sessao": JSON.stringify({ id, ate: Date.now() + 6e4 }) })[k] || null });
  assert.deepEqual(["1", "2", "3", "4", "5"].map((id) => [mayWrite(st(id), cad, "linha"), soMudaLimpeza(st(id), cad)]), [[false, true], [true, false], [true, false], [false, true], [false, false]]);
  const d = new Date(2026, 11, 9), B = "00. Backups/Linha360/";
  assert.deepEqual(["00. Bases/linha360-base.json", B + "linha360-base_2026-12-09.json", B + "registro-backup-abc.log", B + "historico-auditoria_2026-11.jsonl"].map((c) => limpezaArquivo(c, d)), ["base", "backup", "registro", "historico"]);
  for (const c of ["00. Bases/portal-base.json", "00. Bases/vacutainer-cadastros.json", B + "linha360-base_2026-12-08.json", "Formularios/F9/a.jpg", "linha360-base.json", "00. Backups/Cadastros/registro-backup-abc.log"]) assert.equal(limpezaArquivo(c, d), "", c);
  const id = "LIM-09|semana|2026-12-07|1", m = { id, item: "LIM-09", periodo: "semana", de: "2026-12-07", n: 1, dia: "2026-12-11", era: "2026-12-10", sig: "semana:1::", atrasada: false, ativo: true, porId: "1", por: "Líder F", em: "2026-12-09T17:00:00.000Z" };
  const A = { rev: 4, revId: "a", appVersion: "3.14.0", pontos: [{ id: "P1" }], cil: { feitos: [] }, auditoria: [{ id: "x", k: "ponto" }] }, o = { cad, usuario: cad.usuarios[0], versao: "3.14.0", nome: "r.log", agora: Date.parse("2026-12-09T17:00:05.000Z") };
  const exp = (D) => ({ exportsVersion: 1, geradoEm: "2026-12-09T17:00:02.000Z", modulo: "linha", appVersion: "3.14.0", pontos: D.pontos.map((x) => ({ id: x.id })), semLocal: [], areas: [], postos: [], checklists: { ativos: 0, feitosHoje: 0 }, formularios: {}, cil: {}, pendencias: [], kpis: [["Pontos na planta", String(D.pontos.length), "", ""], ["Postos", "0", "", ""], ["Checklists", "0", "", ""], ["Sem local", "0", "", ""]] });
  const linha = (x) => ({ em: "2026-12-09T17:00:00.000Z", por: "Líder F", k: "cil", id: "y", ref: id, ...x });
  const vai = (fn, op) => { const D = structuredClone(A); D.rev = 5; D.revId = "b"; D.revBy = "Líder F"; D.revAt = "2026-12-09T17:00:01.000Z"; D.cil.movidas = [{ ...m }]; D.auditoria.push(linha()); D.exports = exp(D); fn?.(D); return limpezaConfere("base", JSON.stringify(A), JSON.stringify(D), { ...o, ...op }); };
  assert.equal(vai(), ""); assert.equal(vai((D) => { D.rev = 6; }), "mudou"); assert.equal(vai((D) => { D.areas = []; D.cil.itens = []; }), "");
  for (const fn of [(D) => { D.pontos = []; }, (D) => { delete D.pontos; }, (D) => { D.cil.feitos.push({}); }, (D) => { D.cil.itens = [{ id: "LIM-09", ativo: false }]; }, (D) => { D.auditoria.shift(); }, (D) => { D.auditoria.pop(); }, (D) => { D.auditoria.push({ k: "ponto", ref: "P1" }); }, (D) => { D.cil.movidas[0].porId = "2"; }, (D) => { D.cil.movidas.push({ ...m }); }, (D) => { D.appVersion = "9.9.9"; }, (D) => { D.cil = null; }]) assert.notEqual(vai(fn), "", String(fn));
  // reforços (22/12/2026): campos e tamanho, período, hora futura, autor da fila, carimbo e exports
  const mv = (x) => (D) => { Object.assign(D.cil.movidas[0], x); };
  for (const fn of [mv({ lixo: "x" }), mv({ sig: "x".repeat(5000) }), mv({ sig: {} }), mv({ sig: "mes:1::" }), mv({ por: "<img src=x>" }), mv({ por: { a: 1 } }), mv({ em: {} }), mv({ em: "ontem" }), mv({ em: "2999-01-01T00:00:00.000Z" }), mv({ em: "2026-12-09T18:00:00.000Z" }), mv({ dia: "2026-12-14" }), mv({ dia: "2026-12-06" }), mv({ dia: "2026-99-99" }), mv({ era: "<b>" }), mv({ atrasada: "sim" }), mv({ n: 1.5 }), mv({ n: "1" }),
    (D) => { const k = "LIM-09|semana|2026-12-08|1"; Object.assign(D.cil.movidas[0], { id: k, de: "2026-12-08" }); D.auditoria.at(-1).ref = k; }, (D) => { D.exports = null; }, (D) => { delete D.exports; }, (D) => { D.exports = {}; }, (D) => { D.exports = [1]; }, (D) => { D.exports.falso = 1; }, (D) => { D.exports.pontos = []; }, (D) => { D.exports.pontos[0].id = "P2"; }, (D) => { D.exports.semLocal = ["E1"]; }, (D) => { D.exports.modulo = "oee"; }, (D) => { D.exports.geradoEm = "2999-01-01T00:00:00.000Z"; }, (D) => { D.exports.pendencias = [{ sev: 9 }]; }, (D) => { delete D.exports.cil; }, (D) => { D.exports.kpis[0][1] = "7"; },
    (D) => { D.revBy = "Processo F"; }, (D) => { D.revAt = "2999-01-01T00:00:00.000Z"; }, (D) => { D.auditoria.at(-1).por = "Processo F"; }, (D) => { D.auditoria.at(-1).lixo = "x"; }, (D) => { D.auditoria.at(-1).em = { a: 1 }; }, (D) => { D.auditoria.at(-1).id = "x".repeat(5000); }, (D) => { D.auditoria.push(linha({ id: "y2", por: "Outra" })); }]) assert.notEqual(vai(fn), "", String(fn));
  assert.equal(vai(mv({ em: "2026-12-09T17:04:00.000Z" })), "", "alguns minutos de diferença no relógio");
  // relógio adiantado de quem escolheu antes: a nova escolha pode ficar logo depois dela
  const A2 = structuredClone(A); A2.cil.movidas = [{ ...m, porId: "3", por: "Processo F", em: "2026-12-09T19:00:00.000Z", dia: "2026-12-10" }];
  const vai2 = (em) => { const D = structuredClone(A2); Object.assign(D, { rev: 5, revId: "b", revBy: "Líder F", revAt: "2026-12-09T17:00:01.000Z" }); D.cil.movidas[0] = { ...m, em }; D.auditoria.push(linha()); D.exports = exp(D); return limpezaConfere("base", JSON.stringify(A2), JSON.stringify(D), o); };
  assert.equal(vai2("2026-12-09T19:00:00.001Z"), ""); assert.notEqual(vai2("2026-12-09T21:00:00.000Z"), "");
  // outro autor: só com a mudança na fila dele, com o nome dele na auditoria; o carimbo é de quem grava
  const deOutro = (x) => (D) => { Object.assign(D.cil.movidas[0], { porId: "3", por: "Processo F" }); Object.assign(D.auditoria.at(-1), { por: "Processo F", id: "op3" }, x); }, it = { ...m, porId: "3", por: "Processo F" }, op = { k: "cil", t: "mover", id: "op3", em: "2026-12-09T17:00:00.000Z", por: "Processo F", it };
  assert.notEqual(vai(deOutro()), "", "sem fila"); assert.equal(vai(deOutro(), { fila: [op] }), "");
  for (const f of [[{ ...op, por: "Líder F" }], [{ ...op, t: "feito" }], [{ ...op, it: { ...it, dia: "2026-12-12" } }], [{ ...op, it: { ...it, porId: "1" } }], [{ ...op, id: "op4" }]]) assert.notEqual(vai(deOutro(), { fila: f }), "", JSON.stringify(f[0]));
  assert.notEqual(vai(deOutro({ por: "Líder F" }), { fila: [op] }), ""); assert.notEqual(vai((D) => { deOutro()(D); D.revBy = "Processo F"; }, { fila: [op] }), "");
  // contrato 8: quem foi renomeado com a mudança na fila é conferido pelo ID; o nome antigo sai como estava na fila
  const antigo = { ...m, por: "Líder Antigo" }, opA = { k: "cil", t: "mover", id: "op5", em: m.em, por: "Líder Antigo", it: antigo }, comNome = (D) => { D.cil.movidas[0].por = "Líder Antigo"; Object.assign(D.auditoria.at(-1), { por: "Líder Antigo", id: "op5" }); };
  assert.equal(vai(comNome, { fila: [opA] }), "", "o próprio, renomeado"); assert.notEqual(vai(comNome), "", "nome desconhecido, sem a fila");
  const outroA = { ...antigo, porId: "3", por: "Processo Antigo" }; assert.equal(vai((D) => { Object.assign(D.cil.movidas[0], { porId: "3", por: "Processo Antigo" }); Object.assign(D.auditoria.at(-1), { por: "Processo Antigo", id: "op6" }); }, { fila: [{ ...opA, id: "op6", por: "Processo Antigo", it: outroA }] }), "", "outro autor, renomeado");
  assert.equal(vai((D) => { D.cil.movidas[0].por = "Líder F"; Object.assign(D.auditoria.at(-1), { por: "Líder Antigo", id: "op7" }); }, { fila: [{ ...opA, id: "op7", it: { ...m } }] }), "", "nome trocado entre a sessão e o cadastro");
  assert.notEqual(vai((D) => { D.cil.movidas[0].por = "Processo F"; Object.assign(D.auditoria.at(-1), { por: "Processo F", id: "op8" }); }, { fila: [{ ...opA, id: "op8", por: "Processo F", it: { ...m, por: "Processo F" } }] }), "", "o nome de outra pessoa do cadastro com o meu ID");
  // recusada de quem não pode: só a linha da auditoria dela sai, com o nome dela
  const rec = (D) => { D.cil.movidas = []; Object.assign(D.auditoria.at(-1), { por: "Técnico F", id: "op9" }); };
  assert.notEqual(vai(rec), ""); assert.equal(vai(rec, { fila: [{ ...op, id: "op9", por: "Técnico F", it: { ...it, porId: "2", por: "Técnico F" } }] }), "");
  // a cada N dias, quinzena e mês
  const per = (periodo, de, dia, sig) => vai((D) => { const k = `LIM-09|${periodo}|${de}|1`; Object.assign(D.cil.movidas[0], { id: k, periodo, de, dia, sig }); D.auditoria.at(-1).ref = k; });
  assert.deepEqual([per("quinzena", "2026-12-01", "2026-12-15", "quinzena:1::"), per("mes", "2026-12-01", "2026-12-31", "mes:1::"), per("dias", "2026-12-07", "2026-12-12", "dias:1:3:"), per("dias", "nunca", "2026-12-12", "dias:1:3:")], ["", "", "", ""]);
  for (const a of [["quinzena", "2026-12-01", "2026-12-16", "quinzena:1::"], ["mes", "2026-12-01", "2027-01-01", "mes:1::"], ["dias", "2026-12-07", "2026-12-06", "dias:1:3:"], ["dias", "nunca", "2027-05-05", "dias:1:3:"], ["dias", "2026-12-07", "2026-12-12", "dias:1:99999:"]]) assert.notEqual(per(...a), "", a.join());
  // Supervisor (decisão de 22/12/2026): a mesma conferência, nem mais nem menos
  const sup = { usuario: cad.usuarios[3] }, comoSup = (fn) => (D) => { D.revBy = "Supervisor F"; Object.assign(D.cil.movidas[0], { porId: "4", por: "Supervisor F" }); D.auditoria.at(-1).por = "Supervisor F"; fn?.(D); };
  assert.equal(vai(comoSup(), sup), "");
  for (const fn of [mv({ lixo: "x" }), mv({ em: "2999-01-01T00:00:00.000Z" }), mv({ dia: "2026-12-14" }), mv({ porId: "1", por: "Líder F" }), (D) => { D.exports = null; }, (D) => { D.exports.falso = 1; }, (D) => { D.revBy = "Líder F"; }, (D) => { D.auditoria.at(-1).por = "Líder F"; }, (D) => { D.cil.respostas = [{ id: "2026-12-08" }]; }, (D) => { D.cil.feitos.push({}); }]) assert.notEqual(vai(comoSup(fn), sup), "", String(fn));
  assert.equal(limpezaConfere("backup", "", JSON.stringify(A), { ...o, base: JSON.stringify(A) }), ""); assert.notEqual(limpezaConfere("backup", "", "{}", { ...o, base: JSON.stringify(A) }), ""); assert.notEqual(limpezaConfere("backup", "{}", JSON.stringify(A), { ...o, base: JSON.stringify(A) }), "");
});
test("sessão sem prazo vale sempre; a gravada com prazo por versão anterior vale até ele e não revive", () => {
  const cad = { usuarios: [{ codigo: "02", perfil: "X" }] }, v = { "vac.userId": "02" }, st = { getItem: (k) => v[k] ?? null }, daqui10anos = Date.now() + 3650 * 864e5;
  v["vac.sessao"] = JSON.stringify({ id: "02", em: "2026-11-11T07:10:00" }); assert.equal(sessionUser(st, cad, daqui10anos).codigo, "02");
  v["vac.sessao"] = JSON.stringify({ id: "02", ate: 1000 }); assert.equal(sessionUser(st, cad, 999).codigo, "02"); assert.equal(sessionUser(st, cad, 1000), null);
  for (const s of [null, {}, { id: "" }, { id: "02", ate: "lixo" }, { id: "02", ate: 0 }]) assert.equal(sessaoVale(s), false, JSON.stringify(s));
});
test("virada do turno: a pergunta só vem quando o turno da entrada, ou do último Sim, acabou", () => {
  const T = (codigo, inicio, fim, x = {}) => ({ codigo, ativo: true, vigencias: [{ de: "2020-01-01", inicio, fim, ...x }] }), cad = { turnos: [T("T1", "06:00", "14:30"), T("T2", "14:30", "23:00"), T("T3", "23:00", "06:00")] };
  const d = (s) => +new Date("2026-11-" + s), h = (n) => { const x = new Date(n); return [x.getDate(), x.getHours(), x.getMinutes()].join(" "); }, f = (s, c = cad) => h(fimDoTurno(c, new Date(d(s))));
  assert.deepEqual([f("11T07:10:00"), f("11T22:00:00"), f("12T02:00:00"), f("11T23:30:00")], ["11 14 30", "11 23 0", "12 6 0", "12 6 0"]);
  assert.equal(f("11T07:10:00", { turnos: [] }), "11 19 10", "sem turno: 12 h"); assert.equal(f("11T07:10:00", null), "11 19 10");
  assert.equal(f("11T05:00:00", { turnos: [T("T1", "06:00", "14:30")] }), "11 14 30", "fora de turno: o fim do próximo"); assert.equal(f("11T15:00:00", { turnos: [T("T1", "06:00", "14:30")] }), "12 3 0", "próximo longe: no máximo 12 h");
  assert.equal(f("11T07:10:00", { turnos: [{ ...T("T1", "06:00", "14:30"), ativo: false }] }), "11 19 10"); assert.equal(f("11T07:10:00", { turnos: [T("T1", "06:00", "14:30", { naoProdutivo: true })] }), "11 19 10");
  const s = { id: "1", em: "2026-11-11T07:10:00" }; assert.equal(virouTurno(s, cad, 0, d("11T14:29:59")), false); assert.equal(virouTurno(s, cad, 0, d("11T14:30:00")), true);
  assert.equal(virouTurno(s, cad, d("11T14:40:00"), d("11T22:59:00")), false, "Sim vale até a virada seguinte"); assert.equal(virouTurno(s, cad, d("11T14:40:00"), d("11T23:00:00")), true);
  assert.equal(virouTurno({ id: "1" }, cad, 0, d("11T23:00:00")), false, "sem hora de entrada não pergunta"); assert.equal(virouTurno(null, cad, 0, d("11T23:00:00")), false); assert.equal(virouTurno({ ...s, ate: d("11T10:00:00") }, cad, 0, d("11T23:00:00")), false, "sessão antiga vencida");
});
test("SESSAO-CONFERIDA: só o cadastro lido encerra a sessão: inativo, ausente ou senha mudada em outro computador", () => {
  const v = {}, storage = { getItem: (k) => v[k] ?? null }, entra = (x) => { v["vac.userId"] = "01"; v["vac.sessao"] = JSON.stringify({ id: "01", em: "2026-11-11T07:10:00", ...x }); };
  const cad = (u) => ({ usuarios: [{ codigo: "01", nome: "Pessoa Fictícia", ativo: true, senha: { em: "a", hash: "resumo" }, ...u }] });
  assert.equal(conferirSessao(storage, cad()), null, "sem sessão");
  entra({ senhaEm: "a" }); assert.equal(conferirSessao(storage, cad()), null);
  for (const c of [null, undefined, {}, { usuarios: null }]) assert.equal(conferirSessao(storage, c), null, "cadastro não lido não encerra");
  assert.match(conferirSessao(storage, cad({ ativo: false })).motivo, /foi desativado/); assert.match(conferirSessao(storage, { usuarios: [] }).motivo, /não está mais/);
  assert.match(conferirSessao(storage, cad({ senha: { em: "b" } })).motivo, /mudou no cadastro. Entre de novo/); assert.match(conferirSessao(storage, cad({ senha: null })).motivo, /mudou no cadastro. Entre de novo/, "zerada");
  entra({ senhaEm: "a", senhaNova: "b" }); assert.equal(conferirSessao(storage, cad()), null, "a pasta ainda com a de antes"); assert.equal(conferirSessao(storage, cad({ senha: { em: "b" } })), null, "quem trocou aqui continua"); assert.ok(conferirSessao(storage, cad({ senha: { em: "c" } })).motivo);
  entra({}); const m = JSON.parse(conferirSessao(storage, cad()).marca); assert.deepEqual(m, { id: "01", em: "2026-11-11T07:10:00", senhaEm: "a" }, "sessão anterior recebe a marca, sem o resumo da senha");
  entra({}); assert.equal(JSON.parse(conferirSessao(storage, cad({ senha: null })).marca).senhaEm, ""); entra({ ate: 1 }); assert.equal(conferirSessao(storage, cad({ ativo: false })), null, "vencida já não vale");
});
