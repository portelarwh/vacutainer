// Receptor do Drive v8 (24/12/2026): envio dos avisos por Web Push com VAPID, par de chaves e preparação. A rede é simulada (sim.fetch) e o crypto
// do Node faz o papel do serviço de push. Endereços e pessoas fictícios; chaves sorteadas na hora.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const { receptor, chavesAviso } = createRequire(import.meta.url)('../receptor-sim.cjs');

const MIN = 6e4, T0 = Date.parse('2026-12-24T17:00:00Z'), iso = ms => new Date(ms).toISOString(), AV = 'Checklist/avisos/', SITE = 'https://exemplo.invalid/linha/';
const FCM = 'https://fcm.googleapis.com/fcm/send/segredo-', APPLE = 'https://web.push.apple.com/segredo-', MOZ = 'https://updates.push.services.mozilla.com/wpush/v2/segredo-';
const certo = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
// alvos: [[pessoa, endereço], …]; todos do T1 e com um atendimento aberto
function novo(alvos = [['A1', FCM + 1]], props = {}) {
  const P = { TOKEN: 'grava', PASTA_ID: 'x', ...chavesAviso(), ...props }, R = receptor(P, { agora: T0 }), g = x => certo(R.post({ token: 'grava', enviadoEm: iso(R.sim.agora), aparelho: 'ap', porId: 'ADM', ...x })), gente = [...new Set(alvos.map(a => a[0]))];
  g({ acao: 'avisoConfig', av: { config: { rev: 1, geradoEm: iso(T0), fuso: 'America/Sao_Paulo', jornadas: [{ c: 'T1', i: '06:00', f: '14:30', de: '2026-01-01', ate: '', dias: [] }], ev: {} } } });
  g({ acao: 'chkCadastro', chk: { cadastro: { rev: 1, geradoEm: iso(T0), gente: gente.map(id => ({ id, t: 'T1', p: 'TEC', enviar: false })) } } });
  const insc = alvos.map(([porId, endpoint], i) => g({ acao: 'avisoInscrever', porId, aparelho: 'ap-' + i, av: { endpoint } }));
  for (const id of gente) g({ nome: 'item-mm-' + id + '.json', sub: 'Técnicos/' + id, conteudo: JSON.stringify({ mm: [{ id: 'mm' + id, tecId: id, ini: '2026-12-24T09:00', fim: '', sit: 'concluida' }], item: { completo: false } }), item: { k: 'mm', id: 'mm' + id, dia: '2026-12-24', editadoEm: iso(T0) } });
  return { ...R, P, g, insc, roda: (t = R.sim.agora) => { R.sim.agora = t; return R.ctx.avisosRodada(); }, itens: () => R.json(AV + 'envios-2026-12-24.json').itens, x: () => Object.values(R.json(AV + 'envios-2026-12-24.json').itens)[0], vivas: () => Object.values(R.json(AV + 'inscricoes.json').itens).map(i => i.endpoint).sort() };
}
const jwt = q => { const m = /^vapid t=(([\w-]+)\.([\w-]+))\.([\w-]{86}), k=([\w-]{87})$/.exec(q.headers.Authorization); assert.ok(m); const b = Buffer.from(m[5], 'base64url'), j = s => JSON.parse(Buffer.from(s, 'base64url'));
  const key = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b.subarray(1, 33).toString('base64url'), y: b.subarray(33).toString('base64url') } }); return { cab: j(m[2]), dados: j(m[3]), k: m[5], ok: crypto.verify('sha256', Buffer.from(m[1]), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(m[4], 'base64url')) }; };
// tudo o que alguém pode ler: respostas, registros e os arquivos do Drive (as inscrições guardam o endereço de propósito)
const drive = p => p.arquivos.filter(a => a.nome !== 'inscricoes.json').map(a => a.nome + a.c).join() + p.pastas.map(drive).join();
const vaza = (R, extra = '') => { const s = drive(R.raiz) + R.sim.registros.join() + extra; for (const x of [R.P.AVISO_PRIV, 'segredo-', 'eyJ', 'vapid']) assert.ok(!s.includes(x), 'vazou ' + x.slice(0, 8)); };
const contaAssinaturas = R => { const n = { v: 0 }, faz = R.ctx.contratoES256; R.ctx.contratoES256 = () => { const E = faz(); return { ...E, vapid: (...a) => { n.v++; return E.vapid(...a); } }; }; return n; };

test('o serviço recebe um pedido válido: JWT aceito pelo Node, aud de cada origem, corpo vazio, TTL, urgência e tópico', () => {
  const R = novo([['A1', FCM + 1], ['A2', APPLE + 2], ['A3', MOZ + 3]]); assert.equal(R.roda().motivo, 'enviado'); assert.equal(R.sim.pedidos.length, 3); assert.equal(R.sim.fetchComTrava, 0);
  for (const q of R.sim.pedidos) {
    const j = jwt(q); assert.ok(j.ok); assert.deepEqual(j.cab, { typ: 'JWT', alg: 'ES256' }); assert.equal(j.k, R.P.AVISO_PUB); assert.deepEqual(j.dados, { aud: new URL(q.url).origin, exp: T0 / 1000 + 12 * 3600, sub: SITE });
    assert.equal(q.method, 'post'); assert.ok(!q.payload); assert.equal(q.followRedirects, false); assert.equal(q.muteHttpExceptions, true); assert.equal(q.validateHttpsCertificates, undefined); assert.equal(q.headers.TTL, '1800'); assert.equal(q.headers.Urgency, 'high'); assert.match(q.headers.Topic, /^[A-Za-z0-9_-]{32}$/);
  }
  assert.equal(new Set(R.sim.pedidos.map(q => q.headers.Topic)).size, 3); assert.deepEqual(Object.values(R.itens()).map(x => x.estado), ['enviado', 'enviado', 'enviado']); vaza(R);
});

test('200 aparelhos no mesmo serviço: uma assinatura; o JWT vale 5 h guardado e muda com a chave', () => {
  const R = novo(Array.from({ length: 200 }, (_, i) => ['A' + i, FCM + i])), n = contaAssinaturas(R); R.roda(); assert.equal(R.sim.pedidos.length, 200); assert.equal(n.v, 1); assert.equal(new Set(R.sim.pedidos.map(q => q.url)).size, 200);
  R.roda(T0 + 90 * MIN); assert.equal(R.sim.pedidos.length, 400); assert.equal(n.v, 1, 'o segundo horário usa o guardado');
  Object.assign(R.P, chavesAviso()); R.g({ acao: 'avisoInscrever', porId: 'A0', aparelho: 'novo', av: { endpoint: MOZ + 9 } }); const c = { agora: iso(R.sim.agora), raiz: R.raiz, trava: R.ctx.LockService.getScriptLock(), par: R.ctx.avPar(R.P) }; R.ctx.avisoDespacha(c, [{ k: 'teste|1', ev: 'man', porId: 'A0', dados: null, rota: 'man' }]);
  for (const q of R.sim.pedidos.slice(400)) { const j = jwt(q); assert.ok(j.ok); assert.equal(j.k, R.P.AVISO_PUB, 'nunca o JWT da chave antiga'); } assert.equal(R.sim.pedidos.length, 401, 'a inscrição da chave antiga saiu');
  R.sim.cache.forEach((_v, k) => { if (k.startsWith('av:jwt')) R.sim.cache.set(k, 'estragado'); }); R.ctx.avisoDespacha(c, [{ k: 'teste|2', ev: 'man', porId: 'A0', dados: null, rota: 'man' }]); assert.ok(jwt(R.sim.pedidos.at(-1)).ok, 'guardado estragado é refeito');
  R.sim.falhaCache = () => { throw new Error('fora'); }; R.ctx.avisoDespacha(c, [{ k: 'teste|3', ev: 'man', porId: 'A0', dados: null, rota: 'man' }]); assert.ok(jwt(R.sim.pedidos.at(-1)).ok, 'sem cache também envia'); assert.equal(R.sim.pedidos.length, 403);
});

test('404 e 410 tiram só aquela inscrição; 403 registra a causa sem apagar; 429, 5xx, redirecionamento e rede não repetem', () => {
  for (const [status, causa, tira] of [[404, 'inscricao', true], [410, 'inscricao', true], [403, 'chave', false], [401, 'chave', false], [429, 'limite', false], [500, 'servico', false], [503, 'servico', false], [301, 'servico', false], [400, 'pedido', false], [413, 'pedido', false]]) {
    const R = novo([['A1', FCM + 1], ['A2', FCM + 2]]); R.sim.fetch = q => ({ status: q.url === FCM + 1 ? status : 201, texto: 'erro em ' + q.url }); R.roda(); R.roda(T0 + 10 * MIN); assert.equal(R.sim.pedidos.length, 2, status + ' não repete');
    const I = R.itens(), x = I['man|2026-12-24|T1|A1|antes']; assert.equal(x.estado, 'falhou'); assert.equal(x.causa, causa); assert.equal(I['man|2026-12-24|T1|A2|antes'].estado, 'enviado'); assert.equal('causa' in I['man|2026-12-24|T1|A2|antes'], false);
    assert.deepEqual(R.vivas(), tira ? [FCM + 2] : [FCM + 1, FCM + 2], status); assert.ok(R.sim.registros.some(r => r.includes(causa + ' 1')), R.sim.registros.join()); vaza(R);
  }
});

test('exceção do UrlFetchApp com o endereço no texto: não vaza, não repete e só derruba aquele serviço', () => {
  const R = novo([['A1', FCM + 1], ['A2', MOZ + 2]]); R.sim.fetch = q => { if (q.url.includes('mozilla')) throw new Error('DNS error: ' + q.url + ' ' + q.headers.Authorization); return { status: 201 }; }; const r = R.roda(); vaza(R, JSON.stringify(r)); R.roda(T0 + 10 * MIN);
  assert.equal(R.itens()['man|2026-12-24|T1|A1|antes'].estado, 'enviado'); const x = R.itens()['man|2026-12-24|T1|A2|antes']; assert.deepEqual([x.estado, x.causa], ['falhou', 'rede']); assert.equal(R.sim.pedidos.length, 2); assert.equal(R.vivas().length, 2);
});

test('pessoa com 2 aparelhos recebe nos 2 com uma chave de fila; um que sai não derruba o outro', () => {
  const R = novo([['A1', FCM + 1], ['A1', APPLE + 2]]); R.sim.fetch = q => ({ status: q.url.includes('apple') ? 410 : 201 }); R.roda(); assert.equal(R.sim.pedidos.length, 2); assert.equal(Object.keys(R.itens()).length, 1); assert.equal(R.x().estado, 'enviado'); assert.deepEqual(R.vivas(), [FCM + 1]); assert.equal(R.sim.pedidos[0].headers.Topic, R.sim.pedidos[1].headers.Topic);
});

test('o endereço é conferido de novo no envio: o que foi trocado à mão no Drive não recebe pedido nem JWT', () => {
  for (const ruim of ['https://mau.invalid/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.mau.invalid/x', 'https://fcm.googleapis.com:444/x', 'https://a@fcm.googleapis.com/x', '', null, 7]) {
    const R = novo([['A1', FCM + 1], ['A2', FCM + 2]]), a = R.arquivo(AV + 'inscricoes.json'), o = JSON.parse(a.c); Object.values(o.itens)[0].endpoint = ruim; a.c = JSON.stringify(o); R.roda();
    assert.deepEqual(R.sim.pedidos.map(q => q.url), [FCM + 2], String(ruim)); assert.deepEqual([R.x().estado, R.x().causa], ['falhou', 'inscricao']); assert.equal(Object.keys(R.json(AV + 'inscricoes.json').itens).length, 2, 'não apaga');
  }
});

test('inscrição tirada no meio do envio: não apaga a refeita, e a saída de quem saiu antes do envio vale', () => {
  const R = novo(); let nova; R.sim.fetch = () => { nova = R.g({ acao: 'avisoInscrever', porId: 'A1', aparelho: 'ap-0', av: { endpoint: FCM + 1 } }); return { status: 410 }; }; R.roda(); assert.deepEqual(Object.keys(R.json(AV + 'inscricoes.json').itens), [nova.id]);
  const S = novo([['A1', FCM + 1], ['A2', FCM + 2]]); let i = 0; S.sim.leitura = (op, nome) => { if (op === 'getFilesByName' && nome === 'contatos.json' && !i++) S.g({ acao: 'avisoSair', porId: 'A1', av: { id: S.insc[0].id } }); }; S.roda(); assert.equal(i, 1); assert.deepEqual(S.sim.pedidos.map(q => q.url), [FCM + 2]);
  const L = novo(); L.sim.fetch = () => { L.arquivo(AV + 'inscricoes.json').c = '{'; return { status: 410 }; }; L.roda(); assert.equal(L.arquivo(AV + 'inscricoes.json').c, '{', 'ilegível não é recriado'); assert.equal(L.x().estado, 'falhou');
});

test('sem chave que sirva, a rodada para antes de marcar: nada se perde e nada sai', () => {
  const O = chavesAviso(); for (const x of [{ AVISO_PRIV: '' }, { AVISO_PUB: '' }, { AVISO_SITE: '' }, { AVISO_PRIV: 'texto' }, { AVISO_SITE: 'exemplo' }]) { const R = novo(undefined, x); assert.equal(R.roda().motivo, 'sem-chave'); assert.equal(R.sim.pedidos.length, 0); assert.equal(R.arquivo(AV + 'envios-2026-12-24.json'), null); assert.ok(R.sim.registros.join().includes('prepararAvisos')); }
  const R = novo(undefined, { AVISO_PRIV: '_'.repeat(43) }); R.roda(); assert.equal(R.sim.pedidos.length, 0); assert.deepEqual([R.x().estado, R.x().causa], ['falhou', 'chave']); vaza(R); assert.ok(O.AVISO_PRIV);
});

test('avisoDespacha sem chave ou com inscrições ilegíveis: o que está na fila continua na fila', () => {
  const R = novo(), c = par => ({ agora: iso(T0), raiz: R.raiz, trava: R.ctx.LockService.getScriptLock(), par }), par = R.ctx.avPar(R.P); R.ctx.avisoFila(c(par), [{ k: 'x|1', ev: 'man', porId: 'A1', dados: null, rota: 'man' }]);
  assert.equal(R.ctx.avisoDespacha(c(null), []).motivo, 'sem-chave'); assert.equal(R.x().estado, 'fila'); const a = R.arquivo(AV + 'inscricoes.json'), bom = a.c; a.c = '{'; assert.equal(R.ctx.avisoDespacha(c(par), []).motivo, 'ilegivel'); assert.equal(R.x().estado, 'fila'); assert.equal(R.sim.presa(), false); a.c = bom; R.ctx.avisoDespacha(c(par), []); assert.equal(R.x().estado, 'enviado');
});

const base = (x = {}) => ({ TOKEN: 'grava-ficticio', PASTA_ID: 'pasta-ficticia', AVISO_SITE: SITE, ...x });
test('prepararAvisos: sorteia o par, guarda só nas propriedades, testa a assinatura e registra o tempo', () => {
  const pubs = new Set(); for (let i = 0; i < 20; i++) { const P = base(), R = receptor(P, { agora: T0 }); assert.equal(R.ctx.prepararAvisos(), undefined); const e = crypto.createECDH('prime256v1'); e.setPrivateKey(Buffer.from(P.AVISO_PRIV, 'base64url')); assert.equal(e.getPublicKey('base64url'), P.AVISO_PUB); pubs.add(P.AVISO_PUB); assert.equal(R.get().avisoPub, P.AVISO_PUB); assert.ok(!JSON.stringify(R.get()).includes(P.AVISO_PRIV)); const t = R.sim.registros.join('\n'); assert.match(t, /\d+ ms/); assert.match(t, /fuso/i); assert.ok(!t.includes(P.AVISO_PRIV) && !t.includes(P.AVISO_PUB) && !t.includes('ficticia')); assert.deepEqual(R.sim.gravacoes, [], 'nada no Drive'); }
  assert.equal(pubs.size, 20);
});

test('prepararAvisos de novo não troca a chave; pública apagada volta igual; par quebrado não é refeito sozinho', () => {
  const P = base(), R = receptor(P, { agora: T0 }); R.ctx.prepararAvisos(); const { AVISO_PRIV, AVISO_PUB } = P; R.ctx.prepararAvisos(); assert.deepEqual([P.AVISO_PRIV, P.AVISO_PUB], [AVISO_PRIV, AVISO_PUB]); P.AVISO_PUB = ''; R.ctx.prepararAvisos(); assert.equal(P.AVISO_PUB, AVISO_PUB); assert.equal(R.sim.acionadores.length, 1);
  for (const x of [{ AVISO_PRIV: '' }, { AVISO_PRIV: 'estragada' }, { AVISO_PUB: chavesAviso().AVISO_PUB }, { AVISO_PRIV: 'estragada', AVISO_PUB: '' }]) { const Q = base({ AVISO_PRIV, AVISO_PUB, ...x }), antes = { ...Q }, S = receptor(Q, { agora: T0 }); assert.throws(() => S.ctx.prepararAvisos(), e => /trocarChaveAvisos/.test(e.message) && !e.message.includes(AVISO_PRIV) && !e.message.includes('estragada')); assert.deepEqual(Q, antes); assert.equal(S.sim.acionadores.length, 0); }
  for (const AVISO_SITE of ['', 'exemplo', 'http://exemplo.invalid']) { const Q = base({ AVISO_SITE }), S = receptor(Q, { agora: T0 }); assert.throws(() => S.ctx.prepararAvisos(), /AVISO_SITE/); assert.equal(Q.AVISO_PRIV, undefined); }
});

test('sorteio: usa 8 códigos UUID v4 diferentes e recusa gerador repetido ou de outro tipo', () => {
  const P = base(), R = receptor(P, { agora: T0 }), U = R.ctx.Utilities, faz = U.getUuid; let n = 0; U.getUuid = () => { n++; return faz(); }; R.ctx.prepararAvisos(); assert.equal(n, 8);
  const fixo = crypto.randomUUID(); for (const f of [() => fixo, () => '', () => crypto.randomUUID().replace(/^(.{14})4/, '$11')]) { const Q = base(), S = receptor(Q, { agora: T0 }); S.ctx.Utilities.getUuid = f; assert.throws(() => S.ctx.prepararAvisos(), /sorteio/); assert.equal(Q.AVISO_PRIV, undefined); }
});

test('assinatura de teste errada ou trava ocupada: para antes de criar o acionador', () => {
  const P = base(), R = receptor(P, { agora: T0 }), faz = R.ctx.contratoES256; R.ctx.contratoES256 = () => { const E = faz(); return { ...E, assina: (...a) => { const s = [...E.assina(...a)]; s[63] ^= 1; return s; } }; }; assert.throws(() => R.ctx.prepararAvisos(), /assinatura/i); assert.equal(R.sim.acionadores.length, 0); assert.equal(P.AVISO_PRIV, undefined);
  const Q = base(), S = receptor(Q, { agora: T0 }); S.sim.travaOcupada = true; assert.throws(() => S.ctx.prepararAvisos(), /ocupado/); assert.equal(Q.AVISO_PRIV, undefined);
});

test('trocarChaveAvisos só com AVISO_TROCAR = SIM; avisa que todos precisam ligar de novo e vale uma vez', () => {
  const P = base(), R = receptor(P, { agora: T0 }); R.ctx.prepararAvisos(); const antes = P.AVISO_PRIV; for (const v of [undefined, '', 'sim talvez']) { if (v != null) P.AVISO_TROCAR = v; assert.throws(() => R.ctx.trocarChaveAvisos(), /AVISO_TROCAR.*todos os celulares/s); assert.equal(P.AVISO_PRIV, antes); }
  P.AVISO_TROCAR = 'SIM'; R.ctx.trocarChaveAvisos(); assert.notEqual(P.AVISO_PRIV, antes); assert.equal('AVISO_TROCAR' in P, false); assert.ok(R.sim.registros.at(-1).includes('todos os celulares')); assert.ok(!R.sim.registros.join().includes(P.AVISO_PRIV)); assert.throws(() => R.ctx.trocarChaveAvisos()); R.ctx.prepararAvisos();
});

test('publicada sem prepararAvisos e sem as permissões novas: tudo responde como antes e o GET não traz avisoPub', () => {
  const faz = semPermissao => { const R = receptor({ TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x' }, { agora: T0, semPermissao }), q = x => R.post({ token: 'grava', aparelho: 'ap', porId: 'L1', enviadoEm: iso(T0), ...x }); const r = [R.get(), q({ nome: 'x.json', sub: 'Gestao', conteudo: '{}' }), q({ acao: 'listar', sub: 'Gestao' }), q({ token: 'le', acao: 'ler', sub: 'Gestao', nome: 'x.json' }), q({ nome: 'a.pdf', sub: 'Técnicos/1', b64: true, conteudo: 'JVBERg==' }), q({ acao: 'chkCadastro', chk: { cadastro: { rev: 1, geradoEm: iso(T0), gente: [{ id: 'L1', t: 'T1', p: 'LID', enviar: true }] } } }), q({ acao: 'chkLista', chk: {} }), q({ acao: 'avisoContato', av: { fila: 0 } })]; return { r, d: drive(R.raiz) }; };
  const a = faz(true); assert.deepEqual(a, faz(false)); assert.equal('avisoPub' in a.r[0], false); assert.ok(a.r.every(x => x.ok === true), JSON.stringify(a.r));
});

test('prepararAvisos sem todas as permissões: para antes de tudo e nunca diz "Avisos prontos"', () => {
  for (const faz of [R => { R.sim.recusaEscopo = true; }, R => { delete R.ctx.ScriptApp.requireAllScopes; }]) { const P = base(), R = receptor(P, { agora: T0 }); faz(R); assert.throws(() => R.ctx.prepararAvisos(), /Authorization|permiss/i); assert.deepEqual(P, base()); assert.equal(R.sim.acionadores.length, 0); assert.ok(!R.sim.registros.join().includes('prontos')); assert.equal(R.sim.uso.drive, 0); }
});

test('endereço que o UrlFetchApp recusa não derruba os outros do lote, não repete e não vaza', () => {
  const R = novo(Array.from({ length: 60 }, (_, i) => ['A' + i, FCM + i])); R.sim.recusaUrl = u => u === FCM + 7; R.roda(); R.roda(T0 + 10 * MIN); assert.equal(R.sim.pedidos.length, 59); assert.equal(new Set(R.sim.pedidos.map(q => q.url)).size, 59);
  const I = Object.values(R.itens()); assert.equal(I.filter(x => x.estado === 'enviado').length, 59); assert.deepEqual(I.filter(x => x.estado === 'falhou').map(x => [x.porId, x.causa]), [['A7', 'pedido']]); vaza(R);
  const S = novo(Array.from({ length: 60 }, (_, i) => ['A' + i, FCM + i])); S.sim.fetch = q => { if (q.url === FCM + 7) throw new Error('fora ' + q.url); return { status: 201 }; }; S.roda(); S.roda(T0 + 10 * MIN); assert.equal(S.sim.pedidos.length, 60, 'queda no meio: não se sabe quem saiu, ninguém repete'); assert.equal(Object.values(S.itens()).filter(x => x.causa === 'rede').length, 50); vaza(S);
  const V = novo(); delete V.ctx.UrlFetchApp.getRequest; V.roda(); assert.equal(V.x().estado, 'enviado');
});

test('inscrição feita com a chave antiga sai da lista depois da troca; a nova fica', () => {
  const R = novo([['A1', FCM + 1], ['A2', FCM + 2]]); R.P.AVISO_TROCAR = 'SIM'; R.ctx.trocarChaveAvisos(); R.g({ acao: 'avisoInscrever', porId: 'A2', aparelho: 'ap-1', av: { endpoint: FCM + 3 } }); R.roda(); assert.deepEqual(R.sim.pedidos.map(q => q.url), [FCM + 3]); assert.deepEqual(R.vivas(), [FCM + 3]); assert.equal(R.itens()['man|2026-12-24|T1|A1|antes'].causa, 'sem-inscricao');
  const S = novo([['A1', FCM + 1], ['A2', FCM + 2]]); S.P.AVISO_TROCAR = 'SIM'; S.ctx.trocarChaveAvisos(); S.g({ acao: 'avisoInscrever', porId: 'A2', aparelho: 'ap-1', av: { endpoint: FCM + 3 } }); S.sim.falha = (op, nome) => { if (nome === 'inscricoes.json') throw new Error('Drive fora'); }; S.roda(); assert.deepEqual(S.sim.pedidos.map(q => q.url), [FCM + 3], 'não gravou a lista, mas o aviso sai');
});

test('trocarChaveAvisos que falha no meio não troca duas vezes', () => {
  for (const onde of ['setProperties', 'deleteProperty']) { const P = base(), R = receptor(P, { agora: T0 }); R.ctx.prepararAvisos(); const antes = P.AVISO_PRIV, S = R.ctx.PropertiesService; P.AVISO_TROCAR = 'SIM'; let cai = true; R.ctx.PropertiesService = { getScriptProperties: () => { const o = S.getScriptProperties(), f = o[onde]; return { ...o, [onde]: (...a) => { if (cai) { cai = false; throw new Error('cota'); } return f(...a); } }; } };
    assert.throws(() => R.ctx.trocarChaveAvisos()); assert.equal(P.AVISO_PRIV, antes, onde + ': a chave não mudou'); if (onde === 'setProperties') assert.throws(() => R.ctx.trocarChaveAvisos(), /AVISO_TROCAR/); }
});

test('JWT guardado por 5 h: dentro delas serve, depois é refeito e nunca passa das 12 h', () => {
  const R = novo(), n = contaAssinaturas(R), c = () => ({ agora: iso(R.sim.agora), raiz: R.raiz, trava: R.ctx.LockService.getScriptLock(), par: R.ctx.avPar(R.P) }), em = (h, k) => { R.sim.agora = T0 + h * 60 * MIN; R.ctx.avisoDespacha(c(), [{ k, ev: 'man', porId: 'A1', dados: null, rota: 'man' }]); return jwt(R.sim.pedidos.at(-1)).dados.exp - R.sim.agora / 1000; };
  em(0, 'j|1'); assert.ok(em(4.98, 'j|2') > 7 * 3600); assert.equal(n.v, 1); assert.equal(em(5.02, 'j|3'), 12 * 3600); assert.equal(n.v, 2);
});
