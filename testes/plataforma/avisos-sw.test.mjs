// Avisos com o app fechado · o sw.js da página publicada rodando em Node, com o receptor v8 simulado. Navegador, IndexedDB e notificações simulados. Dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module';
import helpers from '../../scripts/html.cjs';
const { receptor, chavesAviso } = createRequire(import.meta.url)('../receptor-sim.cjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avisos-sw-')); execFileSync(process.execPath, [path.join(helpers.ROOT, 'scripts/celular-site.mjs'), dir], { stdio: 'pipe' });
const SW = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8'), HTML = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), VERSAO = JSON.parse(fs.readFileSync(path.join(dir, 'versao.json'), 'utf8')); fs.rmSync(dir, { recursive: true, force: true });
const URL_RX = 'https://receptor.exemplo.invalid/exec', AGORA = Date.parse('2026-12-14T17:05:00Z'), KM = 'man|2026-12-14|T1|P1|antes', KC = 'chk|c1|enviado|P1';

// IndexedDB com uma coleção; modo: '' normal, 'cai' = não abre, 'preso' = nunca responde
function idb(dados, est) {
  return { open() { const q = {}; if (est.idb === 'preso') return q; setTimeout(() => { if (est.idb === 'cai') { q.error = new Error('idb'); return q.onerror(); } q.result = { createObjectStore() { est.criou = true; }, close() {}, transaction() {
    const t = {}; let n = 0; const fim = () => setTimeout(() => { if (!n) t.oncomplete(); }, 0), pede = v => { const r = {}; n++; setTimeout(() => { n--; r.result = v; if (r.onsuccess) r.onsuccess(); fim(); }, 0); return r; };
    t.objectStore = () => ({ get: k => pede(structuredClone(dados[k])), put: (v, k) => { dados[k] = structuredClone(v); return pede(); } }); fim(); return t; } }; if (!est.criou) q.onupgradeneeded(); q.onsuccess(); }, 0); return q; } };
}
/* o: dados (IndexedDB), fetch, idb, janelas ([{ visibilityState, url, responde }]), nega (showNotification recusa as n primeiras) */
function sobe(o = {}) {
  const est = { idb: o.idb || '' }, dados = o.dados || {}, notas = [], hist = [], ouve = {}, abertas = [], pedidos = []; let nega = o.nega || 0;
  const janelas = (o.janelas || []).map(j => ({ url: 'https://pagina.exemplo.invalid/linha/', recebeu: [], async focus() { if (j.semFoco) throw new Error('foco'); this.focou = true; return this; }, postMessage(m, p) { this.recebeu.push(structuredClone(m)); if (p && j.responde) p[0].postMessage(j.responde === true); }, ...j }));
  const reg = { scope: 'https://pagina.exemplo.invalid/linha/', async showNotification(titulo, x) { if (nega-- > 0) throw new TypeError('não'); const n = { titulo, ...x, title: titulo, close() { const i = notas.indexOf(n); if (i >= 0) notas.splice(i, 1); } }; const i = notas.findIndex(y => y.tag === x.tag); if (i >= 0) notas.splice(i, 1); notas.push(n); hist.push(n); }, async getNotifications(f) { return notas.filter(n => !f || !f.tag || n.tag === f.tag); } };
  class Hora extends Date { constructor(...a) { if (a.length) super(...a); else super(AGORA); } static now() { return AGORA; } getHours() { return 14; } }
  const ctx = { self: null, console, setTimeout, clearTimeout, AbortSignal: { timeout: ms => { pedidos.limite = ms; return AbortSignal.timeout(Math.min(ms, 80)); } }, MessageChannel: class { constructor() { const a = {}, b = { postMessage: v => setTimeout(() => a.onmessage && a.onmessage({ data: v }), 0) }; this.port1 = a; this.port2 = b; } },
    URL, Response, structuredClone, Date: Hora, indexedDB: idb(dados, est), location: { origin: 'https://pagina.exemplo.invalid' }, caches: o.caches || {}, fetch: (u, x) => { pedidos.push({ u: String(u.url || u), ...x }); return (o.fetch || (async () => { throw new TypeError('rede'); }))(u, x); },
    registration: reg, clients: { claim() {}, async matchAll() { if (o.semClientes) throw new Error('clientes'); return janelas; }, async openWindow(u) { abertas.push(u); } }, skipWaiting() {}, addEventListener: (n, f) => { ouve[n] = f; } };
  ctx.self = ctx; vm.createContext(ctx); vm.runInContext(SW, ctx, { filename: 'sw.js' });
  const dispara = async (n, e) => { const P = []; let resp; ouve[n]({ ...e, waitUntil: p => P.push(p), respondWith: p => { resp = p; } }); await Promise.all(P); return resp; };
  return { notas, hist, dados, janelas, abertas, pedidos, est, push: () => dispara('push', {}), toque: n => dispara('notificationclick', { notification: n }), pede: r => dispara('fetch', { request: r }) };
}
const INS = { id: 'a'.repeat(32), chave: 'b'.repeat(64), url: URL_RX, porId: 'P1', mods: ['man', 'chk', 'ges'], aparelho: 'av-ficticio' }, LOCAL = { porId: 'P1', dia: '2026-12-14', turno: 'T1', ini: '2026-12-14T06:00', fim: '2026-12-14T14:30', fechar: 3, falta: 0, rotina: 0 };
const base = o => ({ inscricao: INS, eu: 'P1', ...o }), resp = (j, status = 200) => async () => new Response(typeof j === 'string' ? j : JSON.stringify(j), { status });
const MAN = { k: KM, ev: 'man', rota: 'man', em: '2026-12-14T17:04:00Z', dados: { h: 'antes', fechar: 2 } }, CHK = { k: KC, ev: 'chkEnviado', rota: 'chk', em: '2026-12-14T17:00:00Z', dados: { id: 'c1', nome: 'Seladora 2 · N1', turno: 'T1', prazo: '2026-12-14T14:30' } };
const com = (...m) => resp({ ok: true, v: 8, mensagens: m }), trava = () => new Promise((_, no) => setTimeout(() => no(new Error('abort')), 90));

test('o push mostra sempre ao menos uma notificação', async () => {
  const casos = { 'consulta certa': { fetch: com(MAN) }, 'sem mensagem': { fetch: com() }, 500: { fetch: resp('erro', 500) }, 'JSON inválido': { fetch: resp('<html>') }, 'JSON de outra coisa': { fetch: resp('null') }, 'token recusado': { fetch: resp({ ok: false, erro: 'token' }) }, 'sem resposta': { fetch: trava }, 'sem rede': {},
    'sem inscrição': { dados: {} }, 'inscrição incompleta': { dados: { inscricao: {}, eu: 'P1' } }, 'IndexedDB não abre': { idb: 'cai' }, 'IndexedDB preso': { idb: 'preso' }, 'primeira notificação recusada': { fetch: com(MAN), nega: 1 }, 'lista de janelas falha': { fetch: com(MAN), semClientes: true }, 'mensagens ruins': { fetch: com(null, 5, { k: 1 }) }, 'evento novo': { fetch: com({ k: 'x|1', ev: 'novidade', rota: 'xx', em: '2026-12-14T17:00:00Z', dados: {} }) } };
  for (const [n, o] of Object.entries(casos)) { const s = sobe({ dados: base(), ...o }); await s.push(); assert.ok(s.notas.length >= 1, n); assert.ok(s.notas.every(x => x.titulo && x.body && x.tag), n); }
});
test('a consulta leva só id e chave, sem token nem pessoa, com limite de 3 s', async () => {
  const s = sobe({ dados: base(), fetch: com(MAN) }); await s.push(); assert.deepEqual(JSON.parse(s.pedidos[0].body), { acao: 'avisoNovos', av: { id: INS.id, chave: INS.chave } }); assert.equal(s.pedidos[0].u, URL_RX); assert.equal(s.pedidos.limite, 3000); assert.equal(s.pedidos.length, 1);
});
test('com o receptor v8 de verdade: inscreve, põe na fila, o push busca e mostra', async () => {
  const R = receptor({ TOKEN: 'grava-ficticio', PASTA_ID: 'x', ...chavesAviso() }, { agora: AGORA });
  const i = R.post({ token: 'grava-ficticio', acao: 'avisoInscrever', aparelho: 'av-ficticio', porId: 'P1', enviadoEm: '', av: { endpoint: 'https://fcm.googleapis.com/fcm/send/ficticio' } }); assert.equal(i.ok, true);
  R.pasta('Checklist/avisos').createFile('envios-2026-12-14.json', JSON.stringify({ a: 'linha-avisos-envios', v: 1, dia: '2026-12-14', itens: { [KC]: { ...CHK, porId: 'P1', estado: 'enviado', em: '2026-12-14T17:04:00.000Z' }, 'chk|c1|enviado|P2': { ...CHK, porId: 'P2', estado: 'enviado', em: '2026-12-14T17:04:00.000Z' } } }));
  const s = sobe({ dados: base({ inscricao: { ...INS, id: i.id, chave: i.chave } }), fetch: async (u, x) => new Response(JSON.stringify(R.post(JSON.parse(x.body)))) }); await s.push();
  assert.deepEqual(s.notas.map(n => [n.titulo, n.body, n.tag, n.data.rota]), [['Novo checklist', 'Seladora 2 · N1, turno T1, até 14:30 de 14/12.', KC, 'chk/c1']]);
});
test('número do celular vence o do Drive; zerado no celular não mostra 0', async () => {
  let s = sobe({ dados: base({ man: LOCAL }), fetch: com(MAN) }); await s.push(); assert.equal(s.notas[0].body, 'Turno terminando: 3 para fechar.');
  s = sobe({ dados: base({ man: { ...LOCAL, fechar: 0 } }), fetch: com(MAN) }); await s.push(); assert.equal(s.notas[0].body, 'Confira os atendimentos do turno no Linha.');
  s = sobe({ dados: base({ man: { ...LOCAL, porId: 'P2' } }), fetch: com(MAN) }); await s.push(); assert.equal(s.notas[0].body, 'Turno terminando: 2 para fechar.');
  s = sobe({ dados: base({ man: LOCAL }) }); await s.push(); assert.deepEqual([s.notas[0].body, s.notas[0].tag], ['Turno terminando: 3 para fechar.', KM], 'sem rede');
});
test('o mesmo aviso duas vezes ocupa um lugar só, e a segunda sai calada', async () => {
  const s = sobe({ dados: base(), fetch: com(MAN, CHK) }); await s.push(); assert.deepEqual(s.notas.map(n => n.silent), [true, false], 'dois avisos no mesmo push: um som só'); await s.push(); assert.equal(s.notas.length, 2); assert.deepEqual(s.hist.map(n => n.silent), [true, false, true]);
});
test('trocou a pessoa do aparelho: não consulta nem mostra o que é da anterior', async () => {
  const s = sobe({ dados: base({ eu: 'P2', man: LOCAL }), fetch: com(MAN, CHK) }); await s.push(); assert.equal(s.pedidos.length, 0); assert.deepEqual(s.notas.map(n => [n.body, n.silent]), [['Há novidade no Linha.', true]]);
});
test('trocou a pessoa durante a consulta: o texto da anterior não sai', async () => {
  const s = sobe({ dados: base({ man: LOCAL }), fetch: async () => { s.dados.eu = 'P2'; return new Response(JSON.stringify({ ok: true, mensagens: [CHK] })); } }); await s.push(); assert.deepEqual(s.hist.map(n => [n.body, n.silent]), [['Há novidade no Linha.', true]]);
});
test('toque na notificação da pessoa anterior: só abre o Linha, sem o texto, o destino nem o visto', async () => {
  for (const eu of ['P2', '', undefined]) for (const janelas of [[], [{ visibilityState: 'hidden' }]]) {
    const s = sobe({ dados: base(), fetch: com(CHK), janelas }); await s.push(); assert.equal(s.notas[0].data.porId, 'P1'); s.dados.eu = eu; await s.toque(s.notas[0]); assert.equal(s.notas.length, 0); assert.equal(s.dados.vistos, undefined);
    if (janelas.length) { assert.equal(s.janelas[0].focou, true); assert.deepEqual(s.janelas[0].recebeu, []); } else assert.deepEqual(s.abertas, ['./']); }
  const s = sobe({ dados: base(), fetch: com(CHK) }); await s.push(); s.est.idb = 'cai'; await s.toque(s.notas[0]); assert.deepEqual(s.abertas, ['./'], 'sem saber quem usa');
});
test('o aviso geral sai da bandeja quando chega o certo', async () => {
  let vez = 0; const s = sobe({ dados: base(), fetch: async () => { if (!vez++) throw new Error('demorou'); return new Response(JSON.stringify({ ok: true, mensagens: [CHK] })); } }); await s.push(); assert.deepEqual(s.notas.map(n => n.tag), ['linha']); await s.push(); assert.deepEqual(s.notas.map(n => n.tag), [KC]);
});
test('app à vista e respondendo: só a faixa; a notificação sai calada e é tirada', async () => {
  const s = sobe({ dados: base(), fetch: com(MAN), janelas: [{ visibilityState: 'visible', responde: true }] }); await s.push();
  assert.equal(s.notas.length, 0); assert.deepEqual(s.hist.map(n => n.silent), [true], 'o Safari exige que tenha sido mostrada'); assert.equal(s.janelas[0].recebeu[0].avisos[0].k, KM); assert.equal(s.dados.mostrados, undefined);
});
test('app oculto, sem responder, que recusa ou de outro site da mesma origem: só a notificação', async () => {
  for (const [n, j] of Object.entries({ oculto: { visibilityState: 'hidden', responde: true }, mudo: { visibilityState: 'visible' }, recusa: { visibilityState: 'visible', responde: 'nao' }, 'outro site': { visibilityState: 'visible', responde: true, url: 'https://pagina.exemplo.invalid/outro/' } })) {
    const s = sobe({ dados: base(), fetch: com(MAN), janelas: [j] }); await s.push(); assert.deepEqual(s.notas.map(x => x.silent), [false], n); assert.ok(s.dados.mostrados[KM], n); }
});
test('app à vista mas sem saber o que chegou: a notificação geral aparece', async () => { const s = sobe({ dados: base(), fetch: resp('x', 500), janelas: [{ visibilityState: 'visible', responde: true }] }); await s.push(); assert.equal(s.notas.length, 1); assert.equal(s.notas[0].silent, false); });
test('visto no app com o app fechado depois: o navegador exige notificação, que sai calada', async () => { const s = sobe({ dados: base({ vistos: { [KM]: '2026-12-14T17:00:00.000Z' } }), fetch: com(MAN) }); await s.push(); assert.deepEqual(s.notas.map(n => [n.tag, n.silent]), [[KM, true]]); });
test('toque: com janela, vem para a frente e avisa a página; sem janela, abre no lugar certo; conta como visto', async () => {
  let s = sobe({ dados: base(), fetch: com(CHK), janelas: [{ visibilityState: 'hidden' }] }); await s.push(); await s.toque(s.notas[0]); assert.equal(s.notas.length, 0); assert.equal(s.janelas[0].focou, true); assert.deepEqual([s.janelas[0].recebeu[0].av, s.janelas[0].recebeu[0].k], ['chk/c1', KC]); assert.deepEqual(s.abertas, []); assert.ok((s.dados.vistos || {})[KC], 'visto gravado antes de o toque terminar');
  s = sobe({ dados: base(), fetch: com(MAN) }); await s.push(); await s.toque(s.notas[0]); assert.deepEqual(s.abertas, ['./?av=man']);
  s = sobe({ dados: base(), fetch: com(CHK), janelas: [{ semFoco: true }] }); await s.push(); await s.toque(s.notas[0]); assert.deepEqual(s.abertas, ['./?av=chk/c1']);
  s = sobe({ dados: {} }); await s.push(); await s.toque(s.notas[0]); assert.deepEqual(s.abertas, ['./']);
  s = sobe(); await s.toque({ close() {}, data: { rota: 'https://x.invalid' } }); await s.toque({ close() {} }); assert.deepEqual(s.abertas, ['./', './']);
});
test('cache: versao.json e POST passam direto; ?av= não guarda outra cópia e abre sem rede pela guardada', async () => {
  const guardado = [], caches = { open: async () => ({ put: (r) => { guardado.push(r.url); } }), match: async r => 'copia ' + (r.url || r) }, bom = () => { const r = new Response('ok'); Object.defineProperty(r, 'type', { value: 'basic' }); return r; };
  const O = 'https://pagina.exemplo.invalid/linha/', q = (u, x) => ({ url: O + u, method: 'GET', mode: 'navigate', ...x });
  let s = sobe({ caches, fetch: async () => bom() }); assert.equal(await s.pede(q('versao.json')), undefined); assert.equal(await s.pede(q('', { method: 'POST' })), undefined); await s.pede(q('')); await s.pede(q('?av=man')); await new Promise(r => setTimeout(r, 5)); assert.deepEqual(guardado, [O]);
  s = sobe({ caches }); assert.equal(await s.pede(q('?av=man')), 'copia ' + O + '?av=man');
});
test('página pública e sw.js sem dado de pessoa, chave, token ou endereço do receptor; versão no lugar', () => {
  for (const [n, t] of [['sw.js', SW], ['index.html', HTML]]) { assert.doesNotMatch(t, /AVISO_PRIV|BEGIN [A-Z ]*PRIVATE|script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,}|VAC_LINHA_PADRAO\s*=\s*\{/, n); }
  assert.doesNotMatch(SW, /token/i); assert.ok(SW.includes("'linha-" + VERSAO.versao + "'")); assert.deepEqual(Object.keys(VERSAO), ['versao', 'geradoEm']);
});
