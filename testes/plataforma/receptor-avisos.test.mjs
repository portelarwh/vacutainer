// Receptor do Drive v8 (24/12/2026): avisos do Linha, só o lado do receptor: configuração, inscrição, contato e mensagens.
// Apps Script simulado em memória, dados, endereços e chaves fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import helpers from '../../scripts/html.cjs';
import { COPIAS, atualizar, comRegras, copiaNoReceptor } from '../../scripts/receptor-regras.mjs';
const { receptor, chavesAviso } = createRequire(import.meta.url)('../receptor-sim.cjs');

const P = { TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x' }, T0 = Date.parse('2026-12-24T12:00:00Z'), H = 36e5, iso = ms => new Date(ms).toISOString();
const INS = 'Checklist/avisos/inscricoes.json', CON = 'Checklist/avisos/contatos.json', CFG = 'Checklist/avisos.json', FCM = 'https://fcm.googleapis.com/fcm/send/ficticio-';
const COM_TOKEN = ['avisoConfig', 'avisoInscrever', 'avisoSair', 'avisoContato'];
const config = (x = {}) => ({ rev: 3, geradoEm: iso(T0 - H), fuso: 'America/Sao_Paulo', jornadas: [{ c: 'T1', i: '06:00', f: '14:30', de: '2026-01-01', ate: '', dias: [1, 2, 3, 4, 5] }], ev: { man: { on: true, antes: true, depois: false, antesMin: 30, depoisMin: 60 }, chkEnviado: { on: true, para: ['P1', 'P2'] } }, ...x });
function novo(props = P) {
  const R = receptor(props, { agora: T0 }), pede = (acao, av, porId = 'P1', x = {}) => R.post({ token: 'grava', acao, aparelho: 'ap-' + porId, porId, enviadoEm: iso(R.sim.agora), av, ...x });
  return { ...R, pede, inscreve: (n = 1, porId = 'P1', x) => certo(pede('avisoInscrever', { endpoint: FCM + n }, porId, x)) };
}
function certo(r, m) { assert.equal(r.ok, true, (m || '') + ' ' + JSON.stringify(r)); assert.equal(r.v, 8); assert.ok(r.agora); return r; }
function nega(r, erro, m) { assert.equal(r.ok, false, m); assert.equal(r.erro, erro, (m || '') + ' ' + JSON.stringify(r)); assert.equal(r.v, 8); return r; }
const invalido = (r, campo, m) => assert.equal(nega(r, 'invalido', m).campo, campo, m);
const novos = (R, i, x = {}) => R.post({ acao: 'avisoNovos', av: { id: i.id, chave: i.chave }, ...x });

test('regras e assinatura: as três cópias do receptor são iguais às fontes; divergência em qualquer uma é acusada', () => {
  const gs = readFileSync(new URL('../../CELULAR/receptor-drive.gs', import.meta.url), 'utf8'), texto = b => helpers.load().text(b);
  assert.deepEqual(COPIAS.map(c => c.marca), ['TURNO_REGRAS', 'AVISOS_REGRAS', 'AVISOS_ES256']); assert.deepEqual(atualizar(gs, texto).difere, [], 'rode node scripts/receptor-regras.mjs');
  for (const { marca, bloco, arquivo } of COPIAS) {
    const f = arquivo ? readFileSync(new URL('../../' + arquivo, import.meta.url), 'utf8') : texto(bloco); assert.equal(copiaNoReceptor(gs, marca), f.trim()); const mudado = comRegras(gs, f + '\n// mudou $&', marca); assert.ok(mudado.includes('// mudou $&'));
    const r = atualizar(mudado, texto); assert.deepEqual(r.difere, [bloco || arquivo]); assert.equal(r.novo, gs); assert.throws(() => copiaNoReceptor('sem marcador', marca), new RegExp(marca)); assert.throws(() => comRegras(gs, '/* ' + marca + ' */'), /marcador/);
  }
});

test('GET anuncia os avisos e a chave pública, só se tiver o formato dela', () => {
  const C = chavesAviso(), pub = C.AVISO_PUB, tem = x => 'avisoPub' in novo({ ...P, ...C, ...x }).get(); assert.equal(novo().get().aviso, true); assert.equal('avisoPub' in novo().get(), false, 'sem prepararAvisos, nem o campo'); assert.equal(novo({ ...P, ...C, AVISO_PUB: ' ' + pub + ' ' }).get().avisoPub, pub);
  for (const AVISO_PUB of ['a'.repeat(43), pub + 'a', 'texto', ' ', C.AVISO_PRIV]) assert.equal(tem({ AVISO_PUB }), false); for (const x of [{ AVISO_PRIV: '' }, { AVISO_PRIV: 'curta' }, { AVISO_SITE: '' }, { AVISO_SITE: 'http://exemplo.invalid' }]) assert.equal(tem(x), false, 'quem não pode enviar não chama ninguém para se inscrever');
  assert.ok(!JSON.stringify(novo({ ...P, AVISO_PRIV: 'privada-ficticia' }).get()).includes('privada'));
});

test('token: leitura e errado são recusados em todas; ação desconhecida não grava', () => {
  const R = novo(), av = { config: config(), endpoint: FCM + 1, id: 'x', fila: 0 };
  for (const acao of COM_TOKEN) {
    nega(R.pede(acao, av, 'P1', { token: 'le' }), 'leitura-apenas', acao); for (const token of ['errado', '', undefined]) nega(R.pede(acao, av, 'P1', { token }), 'token', acao);
    for (const x of [null, [], 'a']) invalido(R.pede(acao, x), 'av');
  }
  for (const acao of ['avisoNada', 'AVISOCONFIG', ' avisoSair', 'avisos']) invalido(R.post({ token: 'grava', acao, av, nome: 'a.json', conteudo: '{}' }), 'acao', acao);
  assert.equal(R.raiz.pastas.length, 0); assert.equal(R.raiz.arquivos.length, 0); assert.equal(R.sim.uso.trava, 0);
  const s = novo({ TOKEN: 'grava' }).pede('avisoContato', { fila: 0 }); assert.equal(s.erro, 'config'); assert.equal(s.v, 8);
});

test('avisoConfig: grava só o combinado; repetida, mais nova e mais antiga', () => {
  const R = novo(), pub = x => R.pede('avisoConfig', { config: config(x) });
  const c = config(); c.nome = 'fora'; c.ev.man.extra = 1; c.ev.eventoNovo = { on: true }; c.jornadas[0].n = 'Turno'; certo(R.pede('avisoConfig', { config: c }));
  const { fuso, jornadas, ev } = config(); assert.deepEqual(R.json(CFG), { a: 'linha-avisos', v: 1, rev: 3, geradoEm: iso(T0 - H), recebidoEm: iso(T0), fuso, jornadas, ev });
  const n = R.sim.gravacoes.length; assert.equal(certo(pub()).repetido, true); assert.equal(R.sim.gravacoes.length, n);
  assert.equal(nega(pub({ geradoEm: iso(T0 - 2 * H), rev: 9 }), 'conflito').rev, 3); nega(pub({ rev: 2 }), 'conflito'); assert.equal(R.json(CFG).rev, 3);
  certo(pub({ rev: 1, geradoEm: iso(T0) })); assert.equal(R.json(CFG).rev, 1); assert.ok(R.sim.gravacoes.every(g => g.comTrava));
});

test('avisoConfig: campo inválido é recusado sem gravar', () => {
  const R = novo(), j = x => ({ jornadas: [{ ...config().jornadas[0], ...x }] }), e = ev => ({ ev });
  const casos = { rev: [{ rev: '3' }, { rev: -1 }], geradoEm: [{ geradoEm: 'ontem' }, { geradoEm: iso(T0 + 25 * H) }], fuso: [{ fuso: '' }, { fuso: undefined }, { fuso: 'Marte/Cratera' }],
    jornadas: [{ jornadas: undefined }, { jornadas: [null] }, j({ i: '25:00' }), j({ f: '' }), j({ c: '' }), j({ de: '01/01/2026' }), j({ dias: [7] }), j({ dias: 'seg' })],
    ev: [e(undefined), e({ man: true }), e({ man: { on: 'sim' } }), e({ man: { antesMin: 4 } }), e({ man: { depoisMin: 121 } }), e({ man: { antesMin: '30' } }), e({ chkPrazo: { on: true, para: { turnos: ['T1'] } } }), e({ chkPrazo: { para: ['a@b.invalid'] } })] };
  for (const campo of Object.keys(casos)) for (const x of casos[campo]) invalido(R.pede('avisoConfig', { config: config(x) }), campo, JSON.stringify(x));
  invalido(R.pede('avisoConfig', {}), 'config'); assert.equal(R.raiz.pastas.length, 0);
  certo(R.pede('avisoConfig', { config: config({ jornadas: [], ev: { man: { depois: false } } }) }));
});

test('avisoInscrever: devolve id e chave, guarda só o resumo da chave e o mesmo aparelho troca a anterior', () => {
  const R = novo(), itens = () => R.json(INS).itens, a = R.inscreve(1);
  assert.deepEqual(Object.keys(a).sort(), ['agora', 'chave', 'id', 'ok', 'v']); assert.match(a.chave, /^[0-9a-f]{64}$/); assert.ok(!R.arquivo(INS).c.includes(a.chave));
  assert.deepEqual(Object.keys(itens()[a.id]).sort(), ['aparelho', 'chaveHash', 'em', 'endpoint', 'porId']); assert.equal(itens()[a.id].em, iso(T0));
  const b = R.inscreve(2); assert.notEqual(a.id, b.id); assert.notEqual(a.chave, b.chave); assert.deepEqual(Object.keys(itens()), [b.id]); nega(novos(R, a), 'token'); certo(novos(R, b));
  const c = R.inscreve(3, 'P1', { aparelho: 'ap-outro' }); assert.equal(Object.keys(itens()).length, 2, 'dois aparelhos da mesma pessoa');
  const d = R.inscreve(3, 'P2'); assert.deepEqual(Object.keys(itens()).sort(), [b.id, d.id].sort(), 'o mesmo endereço não fica em duas inscrições'); nega(novos(R, c), 'token');
  R.inscreve(4, 'P3', { aparelho: 'ap-P2' }); assert.deepEqual(Object.values(itens()).map(x => x.porId).sort(), ['P1', 'P3'], 'trocar a pessoa refaz a inscrição do aparelho');
  assert.equal(R.pasta('Gestao'), null); assert.ok(R.sim.gravacoes.every(g => g.comTrava));
});

test('avisoInscrever: só https dos quatro serviços, sem porta nem usuário; o endereço não volta na resposta', () => {
  const R = novo(), ins = endpoint => R.pede('avisoInscrever', { endpoint });
  const RUINS = [FCM + '%zz', FCM + '%4', FCM + '1%', 'http://fcm.googleapis.com/a', 'https://fcm.googleapis.com.exemplo.invalid/a', 'https://x@fcm.googleapis.com/a', 'https://x:y@fcm.googleapis.com/a', 'https://fcm.googleapis.com:443/a', 'https://fcm.googleapis.com', 'https://fcm.googleapis.com/', 'https://fcm.googleapis.com?a', 'https://a.fcm.googleapis.com/a',
    'https://push.apple.com/a', 'https://xpush.apple.com/a', 'https://outropush.apple.com/a', 'https://outronotify.windows.com/a', 'https://.push.apple.com/a', 'https://a..push.apple.com/a', 'https://notify.windows.com/a', 'https://a.notify.windows.com.exemplo.invalid/a', 'https://exemplo.invalid/fcm.googleapis.com/a', 'https://exemplo.invalid\\@fcm.googleapis.com/a', 'https://fcm.googleapis.com\\.exemplo.invalid/a',
    'https://exemplo.invalid#.push.apple.com/a', ' https://fcm.googleapis.com/a', 'https://fcm.googleapis.com/a b', 'https://fcm.googleapis.com/a\n', 'https://fcm.googleapis.com/a#b', 'https://fcm.googleapis.com./a', 'https://fcm.googleapis.com/' + 'a'.repeat(2000), '', undefined, 5, [FCM]];
  for (const e of RUINS) { const r = ins(e); invalido(r, 'endpoint', String(e).slice(0, 60)); assert.ok(!/https?:/.test(JSON.stringify(r))); }
  assert.equal(R.raiz.pastas.length, 0);
  for (const e of [FCM + 9, 'https://web.push.apple.com/abc', 'https://updates.push.services.mozilla.com/wpush/v2/abc', 'https://wns2-by3p.notify.windows.com/w/?token=a%2fb']) { const r = certo(ins(e)); assert.ok(!JSON.stringify(r).includes('https')); }
  for (const porId of ['', undefined, 'a@b.invalid', '__proto__', 'x'.repeat(41)]) invalido(R.post({ token: 'grava', acao: 'avisoInscrever', aparelho: 'ap-1', porId, av: { endpoint: FCM } }), 'porId', String(porId));
  for (const aparelho of ['', undefined, '../a', '__proto__', 'x'.repeat(61)]) invalido(R.pede('avisoInscrever', { endpoint: FCM }, 'P1', { aparelho }), 'aparelho', String(aparelho));
});

test('avisoSair apaga só aquela inscrição; repetido não é erro', () => {
  const R = novo(), a = R.inscreve(1), b = R.inscreve(2, 'P2'); certo(R.pede('avisoSair', { id: a.id })); assert.deepEqual(Object.keys(R.json(INS).itens), [b.id]); nega(novos(R, a), 'token');
  assert.equal(certo(R.pede('avisoSair', { id: a.id })).repetido, true); assert.equal(certo(novo().pede('avisoSair', { id: a.id })).repetido, true);
  for (const id of ['', undefined, '__proto__', 'constructor', '../x']) invalido(R.pede('avisoSair', { id }), 'id', String(id));
});

test('avisoContato: guarda a fila por pessoa e aparelho; fila ausente não é zero; contato velho sai', () => {
  const R = novo(), dia = 24 * H; for (const fila of [undefined, null, '', '2', -1, 1.5, true]) invalido(R.pede('avisoContato', { fila }), 'fila', String(fila)); assert.equal(R.raiz.pastas.length, 0);
  certo(R.pede('avisoContato', { fila: 2 })); certo(R.pede('avisoContato', { fila: 0 }, 'P1', { aparelho: 'ap-2' })); certo(R.pede('avisoContato', { fila: 1 }, 'constructor', { aparelho: 'ap-3' }));
  assert.deepEqual(R.json(CON).itens, { P1: { 'ap-P1': { em: iso(T0), fila: 2 }, 'ap-2': { em: iso(T0), fila: 0 } }, constructor: { 'ap-3': { em: iso(T0), fila: 1 } } });
  R.sim.agora += 20 * dia; certo(R.pede('avisoContato', { fila: 5 }, 'P1', { aparelho: 'ap-2', enviadoEm: '2020-01-01T00:00:00Z' })); R.sim.agora += 15 * dia; certo(R.pede('avisoContato', { fila: 0 }, 'P2'));
  assert.deepEqual(R.json(CON).itens, { P1: { 'ap-2': { em: iso(T0 + 20 * dia), fila: 5 } }, P2: { 'ap-P2': { em: iso(T0 + 35 * dia), fila: 0 } } });
});

test('avisoNovos: sem token, só com a chave da inscrição; a recusa é a mesma para id que existe ou não', () => {
  const R = novo(), a = R.inscreve(1), b = R.inscreve(2, 'P2');
  const recusas = [novos(R, { id: a.id, chave: b.chave }), novos(R, { id: 'f'.repeat(32), chave: a.chave }), novos(R, { id: a.id, chave: '' }), novos(R, { id: a.id }), novos(R, { id: 'constructor', chave: a.chave }), novos(R, { id: a.id, chave: 'g'.repeat(64) }), novos(novo(), a), R.post({ acao: 'avisoNovos' }), R.post({ token: 'grava', acao: 'avisoNovos', av: { id: a.id } })];
  for (const r of recusas) assert.deepEqual(r, { ok: false, erro: 'token', agora: iso(T0), v: 8 });
  const t = R.sim.uso.trava; for (const x of [{}, { token: 'le' }, { token: 'errado' }]) assert.deepEqual(certo(novos(R, a, x)).mensagens, []); assert.equal(R.sim.uso.trava, t, 'sem trava');
});

test('avisoNovos: mensagens das últimas 24 h só da pessoa, em ordem, só com os campos combinados', () => {
  const R = novo(), a = R.inscreve(1), dir = R.pasta('Checklist/avisos'), m = (porId, em, x = {}) => ({ ev: 'man', porId, dados: { fechar: 2, h: 'antes', nome: 'Pessoa Fictícia' }, rota: 'man', estado: 'enviado', em: iso(em), ...x });
  const poe = (dia, itens) => dir.createFile('envios-' + dia + '.json', JSON.stringify({ a: 'linha-avisos-envios', v: 1, dia, itens }));
  poe('2026-12-24', { k3: m('P1', T0 - H, { estado: 'tentando' }), k2: m('P1', T0 - 2 * H), kf: m('P1', T0, { estado: 'fila' }), kx: m('P2', T0), kr: m('P1', T0, { rota: 'https://exemplo.invalid' }), kn: null });
  poe('2026-12-23', { k1: m('P1', T0 - 23 * H, { dados: null }), k0: m('P1', T0 - 25 * H) });
  const L = certo(novos(R, a)).mensagens; assert.deepEqual(L.map(x => x.k), ['k1', 'k2', 'k3', 'kr']); assert.equal(L[0].dados, null); assert.equal(L[3].rota, '');
  assert.deepEqual(L[1], { k: 'k2', ev: 'man', dados: { fechar: 2, h: 'antes' }, rota: 'man', em: iso(T0 - 2 * H) });
  R.arquivo('Checklist/avisos/envios-2026-12-23.json').c = '{'; nega(novos(R, a), 'ilegivel');
});

test('arquivo ilegível nunca é recriado por cima, e erro do Drive não vira ausência', () => {
  const casos = [[CFG, R => R.pede('avisoConfig', { config: config({ geradoEm: iso(T0) }) })], [INS, R => R.pede('avisoInscrever', { endpoint: FCM + 2 })], [INS, R => R.pede('avisoSair', { id: 'f'.repeat(32) })], [CON, R => R.pede('avisoContato', { fila: 1 })]];
  const cheio = () => { const R = novo(); certo(R.pede('avisoConfig', { config: config() })); const i = R.inscreve(1); certo(R.pede('avisoContato', { fila: 0 })); return { R, i }; };
  for (const [arq, faz] of casos) for (const c of ['', '{', '[]', 'null', '{"itens":[]}', '{"a":"outro","itens":{}}']) {
    const { R, i } = cheio(), f = R.arquivo(arq); f.c = c; const n = R.sim.gravacoes.length;
    nega(faz(R), 'ilegivel', arq + ' ' + c); assert.equal(f.c, c); assert.equal(R.sim.gravacoes.length, n); if (arq === INS) nega(novos(R, i), 'ilegivel');
  }
  for (const [arq, faz] of casos) {
    const { R } = cheio(); R.arquivo(arq).getBlob = () => { throw new Error('leitura falhou em ' + FCM); }; const n = R.sim.gravacoes.length, r = nega(faz(R), 'falha');
    assert.equal(r.tentar, true); assert.ok(!JSON.stringify(r).includes('https')); assert.equal(R.sim.gravacoes.length, n);
  }
  const R = novo(); R.sim.travaOcupada = true; assert.equal(nega(R.pede('avisoContato', { fila: 1 }), 'ocupado').tentar, true);
});

test('Checklist/avisos* não é listado, lido, gravado nem apagado pela rota comum, nem com o token de gravação', () => {
  const R = novo(); certo(R.pede('avisoConfig', { config: config() })); const i = R.inscreve(1), n = R.sim.gravacoes.length, nada = x => assert.deepEqual(R.post({ token: 'grava', ...x }), { ok: false, erro: 'reservado', v: 8 }, JSON.stringify(x));
  const apaga = { item: { k: 'mm', id: 'x', apagado: true } }, nome = 'inscricoes.json';
  for (const sub of ['Checklist/avisos', 'checklist/AVISOS', ' Checklist / avisos ', ['Checklist', 'Avisos'], 'Checklist//avisos/x', 'Checklist/avisos-velhos', 'Chécklist/avísos', 'Checklist/avisos.']) {
    for (const x of [{ acao: 'listar' }, { acao: 'ler', nome }, { acao: 'ler', nome, b64: true }, { nome, conteudo: '{}' }, { nome, ...apaga }]) nada({ sub, ...x });
    for (const acao of ['listar', 'ler']) assert.equal(R.post({ token: 'le', acao, sub, nome }).erro, 'token');
  }
  for (const x of ['avisos.json', 'AVISOS.JSON', ' avisos.json', 'avisos-copia.json']) for (const y of [{ acao: 'ler' }, { conteudo: '{}' }, { conteudo: 'e30=', b64: true }, apaga]) nada({ sub: 'checklist', nome: x, ...y });
  assert.equal(R.sim.gravacoes.length, n); certo(novos(R, i)); assert.equal(R.json(CFG).rev, 3);
  assert.equal(R.post({ token: 'grava', acao: 'listar', sub: 'Checklist', nome: 'avisos.json' }).ok, true, 'a pasta Checklist continua listada');
  for (const [sub, x] of [['Checklist', 'proposta-r0-7001-1.json'], ['Checklist/outra', 'avisos.json'], ['', 'avisos.json'], ['Gestao', 'avisos.json']]) assert.equal(R.post({ token: 'grava', sub, nome: x, conteudo: '{}' }).ok, true, sub);
});
