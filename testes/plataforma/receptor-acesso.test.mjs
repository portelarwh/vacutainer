// Receptor do Drive v9 (01/01/2027): convite, chave por celular e senha. Contrato: CELULAR/RECEPTOR-V9.md. Apps Script em memória, dados fictícios; nenhuma chave fica em arquivo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), { receptor, codigo, chavesAviso, semV9 } = req('../receptor-sim.cjs'), { rodar } = req('./receptor-v6-pedidos.cjs');

const P = { TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x', ACESSO_ADM: 'A1' }, T0 = Date.parse('2027-01-04T12:00:00Z'), MIN = 6e4, H = 36e5, DIA = 864e5, iso = ms => new Date(ms).toISOString(), copia = x => JSON.parse(JSON.stringify(x));
const PED = n => 'pedido-do-celular-' + String(n).padStart(6, '0'), SENHA = '7294', OUTRO = c => (c === '000000' ? '000001' : '000000');
function certo(r, m) { assert.equal(r.ok, true, (m || '') + ' ' + JSON.stringify(r)); assert.equal(r.v, 9); assert.ok(r.agora); return r; }
function nega(r, erro, m) { assert.equal(r.ok, false, (m || '') + ' ' + JSON.stringify(r)); assert.equal(r.erro, erro, (m || '') + ' ' + JSON.stringify(r)); assert.equal(r.v, 9); return r; }
const invalido = (r, campo, m) => assert.equal(nega(r, 'invalido', m).campo, campo, m);
let seq = 0;
// receptor preparado; conviteAdm = o que prepararAcesso deixou na propriedade ACESSO_CONVITE
function novo({ props = {}, prepara = true } = {}) {
  const guarda = { ...P, ...props }, R = receptor(guarda, { agora: T0 }), pede = (acao, ac = {}, token, x = {}) => R.post({ token, acao, aparelho: 'ap-1', enviadoEm: iso(R.sim.agora), ac, ...x });
  const o = { ...R, props: guarda, pede, prepara() { R.sim.registros.length = 0; R.ctx.prepararAcesso(); const t = guarda.ACESSO_CONVITE; return { registro: R.sim.registros.join('\n'), texto: R.sim.registros.join('\n') + '\n' + t, id: (/(?:#convite=|Convite: )([0-9a-f]{32})/.exec(t) || [])[1], codigo: (/Código: (\d{6})/.exec(t) || [])[1] }; } };
  o.ativa = (c, x = {}) => pede('acessoAtivar', { convite: c.id, codigo: c.codigo, senha: SENHA, pedido: PED(++seq), rotulo: 'Android', ...x }, undefined, { aparelho: 'ap-' + seq });
  if (prepara) { o.conviteAdm = o.prepara(); o.adm = certo(o.ativa(o.conviteAdm)).chave; }
  o.convida = (porId = 'P1', papel) => certo(pede('acessoConvidar', { porId, papel }, o.adm)).convite;
  o.celular = (porId = 'P1', papel) => certo(o.ativa(o.convida(porId, papel)));
  o.lista = () => certo(pede('acessoListar', {}, o.adm)).aparelhos;
  return o;
}
const gavetas = R => JSON.stringify(Object.entries(R.props).filter(([k]) => /^ACESSO_[0-9a-fU]/.test(k)));
const drive = p => p.arquivos.map(a => a.nome + a.c).join() + p.pastas.map(x => x.nome + drive(x)).join();

test('ações da v8 com os tokens: mesma resposta e mesmo Drive; só muda v, também depois de preparar o acesso', () => {
  const semBytes = x => JSON.parse(JSON.stringify(x).replace(/("nome":"\d{4}-\d\d-\d\d\.json"[^}]*?),"bytes":\d+/g, '$1'));   // o resumo da equipe cresce com a hora do servidor
  const v8 = codigo('v8'), a = rodar(v8), b = rodar(), sem = x => JSON.parse(JSON.stringify(x).replaceAll('"v":9', '"v":8'));
  for (const c of Object.keys(a)) { const { acesso, acessoPronto, registros, juntar, publicar, ...get } = b[c].get; assert.deepEqual([acesso, acessoPronto, registros, juntar, publicar], [true, false, true, true, true]); assert.deepEqual(sem(get), a[c].get, c); assert.deepEqual(semV9(semBytes(sem(b[c].respostas))), semBytes(a[c].respostas), c); assert.deepEqual(semV9(b[c].drive), a[c].drive, c); }
  const PAR = chavesAviso(), q = (acao, k, v, porId = 'L1', x = {}) => ({ token: 'grava', acao, aparelho: 'ap-1', porId, enviadoEm: iso(T0), [k]: v, ...x }), ev = (id, x) => ({ id, em: iso(T0), seq: 1, ...x });
  const doc = { a: 'linha-checklist', v: 1, id: 'chk-1', nome: 'Metro do turno', dia: '2027-01-04', turno: '1', prazo: iso(T0 + 2 * H), modo: 'livre', criadoPorId: 'L1', criadoEm: iso(T0), pessoas: ['P1', 'P2'], cl: [], avulsas: [],
    lista: ['SEG-01', 'SEG-02', 'SEG-03', 'GMP-01', 'GMP-02', 'GMP-03', 'GMP-04', 'GMP-05', 'REG-01', 'MET-01'].map(id => ({ id, cat: id.slice(0, 3), o: 'Atividade', crit: 'Limpo', min: 5, nivel: 1, gmp: false, equip: 'METRO', pessoas: 1 })) };
  const pedidos = [q('chkCadastro', 'chk', { cadastro: { rev: 1, geradoEm: iso(T0 - 1000), gente: ['L1', 'P1', 'P2'].map(id => ({ id, t: '1', p: 'X', enviar: id === 'L1' })) } }), q('chkEnviar', 'chk', { documento: doc }), q('chkResponder', 'chk', { id: 'chk-1', eventos: [ev('ev-1', { item: 'MET-01', v: 'ok' }), ev('ev-2', { item: 'SEG-01', v: 'ok', porId: 'P2' })] }, 'P1'), q('chkLista', 'chk', { dias: 7 }), q('chkLer', 'chk', { id: 'chk-1' }),
    q('avisoConfig', 'av', { config: { rev: 1, geradoEm: iso(T0 - H), fuso: 'America/Sao_Paulo', jornadas: [{ c: '1', i: '06:00', f: '14:00', dias: [1] }], ev: { man: { on: true } } } }), q('avisoContato', 'av', { fila: 2 }, 'P1'), q('avisoSair', 'av', { id: 'a'.repeat(32) }), q('avisoNada', 'av', {}), q('avisoNovos', 'av', { id: 'a'.repeat(32), chave: 'b'.repeat(64) }),
    { token: 'grava', acao: 'cadEnviar', id: '20270104-A1-1-abcd', nome: 'proposta.json', conteudo: '{}' }, { token: 'grava', acao: 'listar', sub: 'Checklist' }, { token: 'le', acao: 'listar', sub: 'Checklist' }, { token: 'vk', acao: 'listar' }, { token: 'vk', nome: 'a.json', conteudo: '{}' }];
  const roda = (fonte, acesso) => { const R = receptor({ ...P, ...PAR }, { agora: T0, fonte }); if (acesso) R.ctx.prepararAcesso(); return { r: pedidos.map(p => R.post(p)), d: drive(R.raiz) }; }, A = roda(v8);
  assert.ok(A.r.filter(r => r.ok).length >= 9); for (const acesso of [false, true]) { const B = roda(undefined, acesso); assert.deepEqual(sem(B.r), A.r); assert.equal(B.d, A.d); }
});

test('sem prepararAcesso: a v9 segue com os tokens e as ações de acesso dizem "preparar", sem gravar', () => {
  const R = novo({ prepara: false }); assert.equal(R.get().acessoPronto, false); nega(R.ativa({ id: 'a'.repeat(32), codigo: '123456' }), 'preparar');
  const t = 'vk1.' + 'a'.repeat(32) + '.' + 'b'.repeat(64); for (const x of [{ acao: 'listar', sub: 'Gestao' }, { nome: 'backup-linha-a.json', conteudo: '{}' }, { acao: 'chkLista', chk: {} }, { acao: 'acessoSenha', ac: { senha: SENHA } }]) nega(R.post({ token: t, ...x }), 'preparar');
  assert.equal(R.post({ token: 'grava', nome: 'backup-linha-a.json', conteudo: '{}' }).ok, true); assert.deepEqual(R.sim.gravaProps, []);
});

test('prepararAcesso: pede ACESSO_ADM, cria o segredo uma vez e um convite de ADM por vez; sem o segredo, cancela todos', () => {
  const X = novo({ prepara: false, props: { ACESSO_ADM: ' ' } }); assert.throws(() => X.ctx.prepararAcesso(), /ACESSO_ADM/); assert.deepEqual(X.sim.gravaProps, []);
  const R = novo({ prepara: false, props: { AVISO_SITE: 'https://exemplo.invalid/linha/#x' } }), a = R.prepara(), seg = R.props.ACESSO_SEGREDO; assert.match(seg, /^[0-9a-f]{64}$/); assert.equal(R.get().acessoPronto, true); assert.ok(a.texto.includes('https://exemplo.invalid/linha/#convite=' + a.id)); assert.ok(!a.texto.includes(seg)); assert.ok(!JSON.stringify(R.get()).includes(seg));
  const b = R.prepara(); assert.equal(R.props.ACESSO_SEGREDO, seg); nega(R.ativa(a), 'convite-cancelado', 'o convite anterior não vale mais'); R.adm = certo(R.ativa(b)).chave; assert.equal(R.lista().filter(x => x.sit === 'ativo').length, 1);
  const c = R.celular('P1'), d = R.prepara(); assert.equal(R.lista().filter(x => x.sit === 'ativo').length, 2, 'convite novo não derruba celular ativo'); assert.match(R.props.ACESSO_SEGREDO, /./); void d;
  R.props.ACESSO_SEGREDO = 'mexido'; assert.throws(() => R.ctx.prepararAcesso(), /alterado à mão/); nega(R.pede('acessoSenha', { senha: SENHA }, c.chave), 'preparar');
  delete R.props.ACESSO_SEGREDO; const e = R.prepara(); assert.match(e.texto, /cancelados/); assert.notEqual(R.props.ACESSO_SEGREDO, seg); for (const k of [R.adm, c.chave]) nega(R.pede('acessoSenha', { senha: SENHA }, k), 'token'); R.adm = certo(R.ativa(e)).chave; assert.deepEqual(R.lista().filter(x => x.sit === 'ativo').map(x => x.porId), ['A1']);
  assert.ok(R.sim.gravaProps.every(g => g.comTrava)); assert.equal(R.raiz.pastas.length + R.raiz.arquivos.length, 0, 'nada no Drive');
});

test('o convite de ADM não vai para o registro de execução; a propriedade dele some quando é usado, trocado ou cancelado', () => {
  const R = novo({ prepara: false }), a = R.prepara(); assert.match(a.codigo, /^\d{6}$/); assert.ok(!a.registro.includes(a.codigo) && !a.registro.includes(a.id), a.registro); assert.match(a.registro, /ACESSO_CONVITE/);
  const k = certo(R.ativa(a)); assert.equal(R.props.ACESSO_CONVITE, undefined, 'usado'); R.adm = k.chave; R.convida('P1');
  const b = R.prepara(); R.convida('P2'); assert.ok(R.props.ACESSO_CONVITE.includes(b.id), 'convite de outra pessoa não mexe'); R.convida('A1', 'adm'); assert.equal(R.props.ACESSO_CONVITE, undefined, 'trocado');
  const c = R.prepara(); certo(R.pede('acessoCancelar', { id: c.id }, R.adm)); assert.equal(R.props.ACESSO_CONVITE, undefined, 'cancelado');
  const d = R.prepara(); R.ctx.PropertiesService.getScriptProperties().deleteProperty('ACESSO_CONVITE'); certo(R.ativa(d), 'sem a propriedade o convite vale igual');
});

test('pedido que não é JSON: a resposta não repete o que foi enviado', () => {
  const R = novo(), c = R.celular('P1'), cru = t => JSON.stringify(R.ctx.doPost({ postData: { contents: t } }));
  for (const t of ['{"token":"' + c.chave, c.chave, '482913', '{"ac":{"codigo":"482913"']) { const r = cru(t); assert.ok(!r.includes(c.chave.slice(0, 12)) && !r.includes('482913'), r); assert.match(r, /"ok":false/); }
});

test('convidar, listar e cancelar só com a chave do papel adm: nem o TOKEN, nem a pessoa, nem token inventado', () => {
  const R = novo(), p = R.celular('P1'), antes = gavetas(R), outra = 'vk1.' + p.id + '.' + 'b'.repeat(64);
  for (const [acao, ac] of [['acessoConvidar', { porId: 'P9', papel: 'adm' }], ['acessoListar', {}], ['acessoCancelar', { id: p.id }]]) {
    for (const t of ['grava', 'le', p.chave]) nega(R.pede(acao, ac, t), 'papel', acao); for (const t of [undefined, '', 'x', 'vk1.', outra, p.chave + 'a', p.chave.toUpperCase(), 'vk1.__proto__.x']) nega(R.pede(acao, ac, t), 'token', acao + ' ' + t);
    for (const x of [null, [], 'a']) invalido(R.pede(acao, x, R.adm), 'ac');
  }
  for (const acao of ['acessoNada', 'ACESSOLISTAR', 'acesso', ' acessoListar', 'admNada', 'admjuntar', 'regNada']) invalido(R.post({ token: R.adm, acao, ac: {}, nome: 'a.json', conteudo: '{}' }), 'acao', acao);
  for (const [x, campo] of [[{ porId: '' }, 'porId'], [{ porId: 'a@b' }, 'porId'], [{ porId: 'x'.repeat(41) }, 'porId'], [{ papel: 'adm' }, 'porId'], [{ porId: 'P2', papel: 'dono' }, 'papel'], [{ porId: 'P2', papel: true }, 'papel']]) invalido(R.pede('acessoConvidar', x, R.adm), campo);
  assert.equal(gavetas(R).replace(/\["ACESSO_USO".*?\]/, ''), antes.replace(/\["ACESSO_USO".*?\]/, '')); assert.equal(R.raiz.arquivos.length, 0);
  const S = novo(), c = S.convida('P1'); assert.match(c.id, /^[0-9a-f]{32}$/); assert.match(c.codigo, /^\d{6}$/); assert.equal(c.papel, 'pessoa'); assert.equal(c.venceEm, iso(T0 + 7 * DIA)); assert.deepEqual(Object.keys(c).sort(), ['codigo', 'id', 'papel', 'porId', 'venceEm']);
});

test('link, ID ou código sozinho não entrega a chave; cada campo obrigatório retirado, vazio ou errado é recusado sem gastar tentativa', () => {
  const R = novo(), c = R.convida('P1'), bom = { convite: c.id, codigo: c.codigo, senha: SENHA, pedido: PED(900) }, antes = R.props[`ACESSO_${c.id[0]}`], ruins = { convite: ['', 'x', c.id.toUpperCase(), 7, {}], codigo: [undefined, null, '', '12345', '1234567', 123456, 'abcdef'], senha: [undefined, null, '', '123', '12345', 7294, 'abcd'], pedido: [undefined, null, '', 'curto', 'x'.repeat(65), 'com espaco no meio dele', 9] };
  for (const [k, L] of Object.entries(ruins)) for (const v of L) { const x = { ...bom, [k]: v }; if (v === undefined) delete x[k]; invalido(R.pede('acessoAtivar', x), k, k + ' = ' + v); }
  const semC = { ...bom }; delete semC.convite; invalido(R.pede('acessoAtivar', semC), 'porId', 'só o código'); for (const porId of ['', ' ', null, 'a@b']) invalido(R.pede('acessoAtivar', { ...semC, porId }), 'porId');
  for (const aparelho of [undefined, '', 'a b', '/x']) invalido(R.pede('acessoAtivar', bom, undefined, { aparelho }), 'aparelho');
  for (const senha of ['0000', '7777', '1234', '0123', '6789', '4321', '9876', '3210']) nega(R.pede('acessoAtivar', { ...bom, senha }), 'senha-fraca', senha);
  assert.equal(R.props[`ACESSO_${c.id[0]}`], antes, 'nada gravado'); const travas = R.sim.uso.trava; assert.equal(travas, 4, 'só o preparo usou a trava: preparar, ativar o ADM, o primeiro uso dele e convidar');
  nega(R.pede('acessoAtivar', { ...bom, convite: 'f'.repeat(32) }), 'convite-invalido'); nega(R.pede('acessoAtivar', { ...semC, porId: 'P2' }), 'codigo', 'pessoa sem convite responde igual a código errado'); nega(R.pede('acessoAtivar', { ...bom, porId: 'P1', convite: 'f'.repeat(32) }), 'convite-invalido', 'com os dois, vale o link'); assert.equal(R.sim.uso.trava, travas);
  const r = certo(R.pede('acessoAtivar', bom)); assert.match(r.chave, /^vk1\.[0-9a-f]{32}\.[0-9a-f]{64}$/); assert.deepEqual([r.id, r.porId, r.papel, r.ativadoEm], [c.id, 'P1', 'pessoa', iso(T0)]); assert.equal('repetido' in r, false);
  const tudo = JSON.stringify(R.props) + drive(R.raiz) + R.sim.registros.join() + JSON.stringify([...R.sim.cache]); for (const s of [r.chave, r.chave.split('.')[2], bom.pedido, '"' + SENHA + '"', '"' + c.codigo + '"']) assert.ok(!tudo.includes(s), 'só o resumo é guardado');
  const S = novo(), d = S.convida('P1'); certo(S.pede('acessoAtivar', { porId: ' P1 ', codigo: d.codigo, senha: SENHA, pedido: PED(901) }), 'iPhone: ID e código');
});

test('uso único e 7 dias; convite novo cancela o pendente da pessoa e não mexe em celular ativo', () => {
  const R = novo(), c = R.convida('P1'); certo(R.ativa(c)); nega(R.ativa(c), 'convite-usado'); nega(R.pede('acessoAtivar', { porId: 'P1', codigo: c.codigo, senha: SENHA, pedido: PED(1000) }), 'convite-usado', 'pelo ID também');
  const a = R.convida('P2'), b = R.convida('P2'), k = R.pede('acessoConvidar', { porId: 'P2' }, R.adm); assert.equal(k.trocou, 1); nega(R.ativa(a), 'convite-cancelado'); nega(R.ativa(b), 'convite-cancelado'); nega(R.pede('acessoAtivar', { porId: 'P2', codigo: OUTRO(k.convite.codigo), senha: SENHA, pedido: PED(1001) }), 'codigo');
  R.sim.agora = T0 + 7 * DIA - 1; certo(R.ativa(k.convite), 'no último instante'); const V = R.convida('P3'); R.sim.agora += 7 * DIA; nega(R.ativa(V), 'convite-vencido'); assert.equal(R.lista().find(x => x.porId === 'P3').sit, 'vencido');
  assert.deepEqual(R.lista().filter(x => x.sit === 'ativo').map(x => x.porId).sort(), ['A1', 'P1', 'P2']); const s = certo(R.ativa(R.convida('P1'))); certo(R.pede('acessoSenha', { senha: SENHA }, s.chave)); assert.equal(R.lista().filter(x => x.porId === 'P1' && x.sit === 'ativo').length, 2, 'segundo celular da mesma pessoa');
});

test('código: 5 erros bloqueiam, também com o código certo depois; link e ID contam à parte', () => {
  const R = novo(), c = R.convida('P1'), erra = x => R.pede('acessoAtivar', { ...x, codigo: OUTRO(c.codigo), senha: SENHA, pedido: PED(++seq) }), id = { porId: 'P1' }, link = { convite: c.id };
  for (let i = 0; i < 4; i++) assert.equal('restam' in nega(erra(id), 'codigo'), false); nega(erra(id), 'codigo'); nega(R.pede('acessoAtivar', { ...id, codigo: c.codigo, senha: SENHA, pedido: PED(++seq) }), 'codigo', 'bloqueado pelo ID, nem o código certo passa, e a resposta não conta'); assert.equal(R.lista().find(x => x.porId === 'P1').sit, 'bloqueado');
  for (let i = 4; i > 2; i--) assert.equal(nega(erra(link), 'codigo').restam, i); const S = copia(R.props); certo(R.ativa(c), 'quem adivinha pelo ID não derruba o link');
  Object.assign(R.props, S); nega(erra(link), 'codigo'); nega(erra(link), 'codigo'); nega(erra(link), 'convite-bloqueado'); nega(R.ativa(c), 'convite-bloqueado'); R.sim.agora += 2 * DIA; nega(R.ativa(c), 'convite-bloqueado', 'não volta com o tempo'); certo(R.ativa(R.convida('P1')), 'convite novo resolve');
});

test('resposta perdida: o mesmo pedido devolve a mesma chave até o primeiro uso; outro pedido, não', () => {
  const R = novo(), c = R.convida('P1'), x = { pedido: PED(2000) }, a = certo(R.ativa(c, x)), b = certo(R.ativa(c, x)); assert.equal(b.chave, a.chave); assert.equal(b.repetido, true); assert.equal(b.ativadoEm, a.ativadoEm);
  assert.equal(certo(R.pede('acessoAtivar', { porId: 'P1', codigo: c.codigo, senha: SENHA, ...x })).chave, a.chave, 'pelo ID'); nega(R.ativa(c), 'convite-usado'); nega(R.ativa(c, { ...x, codigo: OUTRO(c.codigo) }), 'codigo');
  certo(R.ativa(c, { ...x, senha: '5836' }), 'digitou outra senha na repetição'); R.convida('P1'); assert.equal(certo(R.pede('acessoAtivar', { porId: 'P1', codigo: c.codigo, senha: '5836', ...x })).chave, a.chave, 'um convite mais novo não esconde a repetição');
  nega(R.pede('acessoSenha', { senha: SENHA }, a.chave), 'senha'); certo(R.pede('acessoSenha', { senha: '5836' }, a.chave)); nega(R.ativa(c, x), 'convite-usado', 'a chave já foi usada');
  const d = R.convida('P2'), y = { pedido: PED(2001) }; certo(R.ativa(d, y)); R.sim.agora += 7 * DIA + 1; nega(R.ativa(d, y), 'convite-usado', 'depois de 7 dias');
});

test('falha no meio: antes de gravar o convite continua valendo; depois de gravar, a repetição termina', () => {
  for (const depois of [false, true]) {
    const R = novo(), c = R.convida('P1'), x = { pedido: PED(3000) }; R.sim.falhaProp = (op, ch, d) => { if (d === depois) throw new Error('cota ' + c.codigo); };
    const r = nega(R.ativa(c, x), 'falha'); assert.equal(r.tentar, true); assert.ok(!JSON.stringify(r).includes(c.codigo), 'a resposta não leva o texto do erro'); assert.equal(R.sim.presa(), false); R.sim.falhaProp = null;
    assert.equal(R.lista().find(l => l.id === c.id).sit, depois ? 'ativo' : 'convidado'); const s = certo(R.ativa(c, x)); assert.equal(!!s.repetido, depois); certo(R.pede('acessoSenha', { senha: SENHA }, s.chave)); assert.equal(R.lista().filter(l => l.porId === 'P1').length, 1, 'sem celular em dobro');
  }
  const R = novo(), c = R.convida('P1'); R.sim.travaOcupada = true; assert.equal(nega(R.ativa(c), 'ocupado').tentar, true); R.sim.travaOcupada = false; certo(R.ativa(c));
});

test('dois celulares com o mesmo convite ao mesmo tempo: só um ativa; cancelado enquanto espera a trava não ativa', () => {
  const corre = (R, faz) => { const L = R.ctx.LockService; R.ctx.LockService = { getScriptLock: () => { const t = L.getScriptLock(); return { waitLock(ms) { R.ctx.LockService = L; faz(); t.waitLock(ms); }, releaseLock: () => t.releaseLock() }; } }; };
  const R = novo(), c = R.convida('P1'); let a; corre(R, () => { a = R.ativa(c); }); nega(R.ativa(c), 'convite-usado'); certo(a); assert.equal(R.lista().filter(x => x.sit === 'ativo' && x.porId === 'P1').length, 1);
  const d = R.convida('P2'); corre(R, () => certo(R.pede('acessoCancelar', { id: d.id }, R.adm))); nega(R.ativa(d), 'convite-cancelado');
  const e = R.celular('P3'); corre(R, () => certo(R.pede('acessoCancelar', { id: e.id }, R.adm))); assert.equal(nega(R.pede('acessoTrocarSenha', { atual: SENHA, nova: '5836' }, e.chave), 'token').motivo, 'cancelado'); assert.equal(R.lista().find(x => x.id === e.id).sit, 'cancelado', 'a troca de senha não desfaz o cancelamento');
  const f = R.convida('P4'); for (let i = 0; i < 3; i++) nega(R.ativa(f, { codigo: OUTRO(f.codigo) }), 'codigo'); corre(R, () => nega(R.ativa(f, { codigo: OUTRO(f.codigo) }), 'codigo')); nega(R.ativa(f, { codigo: OUTRO(f.codigo) }), 'convite-bloqueado', 'tentativas ao mesmo tempo contam todas');
});

test('chave da pessoa: envia o que é dela e lê a pasta Gestao; o resto é "papel"', () => {
  const R = novo(), k = R.celular('P1').chave, g = x => R.post({ token: k, ...x }), T = 'Técnicos/P1 Ana', item = (id, x) => ({ nome: `item-mm-${id}.json`, sub: T, conteudo: JSON.stringify({ mm: [{ id }], item: {} }), item: { k: 'mm', id, dia: '2027-01-04', editadoEm: 'a' }, ...x });
  for (const [sub, nome] of [['Gestao', 'indice.json'], ['Gestao', 'cadastro.json'], ['Checklist', 'proposta-1.json'], ['ADM', 'tudo.json'], ['', 'outro.json']]) { let p = R.raiz; if (sub) p = R.raiz.pastas.find(x => x.nome === sub) || R.raiz.createFolder(sub); p.createFile(nome, '{"n":1}'); }
  for (const x of [{ nome: 'backup-linha-x.json', conteudo: '{}' }, { nome: 'a.pdf', b64: true, conteudo: Buffer.from('%PDF').toString('base64'), sub: T }, { nome: 't.json', conteudo: '{}', sub: ['Operação', 'P1 Ana'] }, item('a1'), { nome: 'item-mm-a1.json', sub: T, item: { k: 'mm', id: 'a1', apagado: true } }, { acao: 'listar', sub: 'Gestao' }, { acao: 'ler', sub: 'Gestao', nome: 'indice.json' }, { acao: 'ler', sub: 'Gestao', nome: 'cadastro.json' }, { acao: 'listar', sub: 'Gestao/equipe' }, { acao: 'listar', sub: T }, { acao: 'ler', sub: T, nome: 'a.pdf', b64: true }]) assert.equal(g(x).ok, true, JSON.stringify(x));
  assert.deepEqual(Object.keys(g({ acao: 'listar', sub: 'Gestao' }).arquivos[0]), ['nome', 'em'], 'sem tamanho, como no token de leitura'); const antes = drive(R.raiz);
  const nao = [{ acao: 'listar' }, { acao: 'listar', sub: 'ADM' }, { acao: 'ler', sub: 'ADM', nome: 'tudo.json' }, { acao: 'ler', sub: ' adm ', nome: 'tudo.json' }, { acao: 'listar', sub: 'Registros' }, { acao: 'listar', sub: 'Checklist' }, { acao: 'listar', sub: 'Técnicos' }, { acao: 'ler', nome: 'outro.json' }, { acao: 'ler', sub: T, nome: 'item-mm-a1.json' },
    { nome: 'outro.json', conteudo: '{}' }, { nome: 'backup-linha-x.json', item: { k: 'mm', id: 'x', apagado: true } }, { nome: 'backup-linha-x.json', conteudo: 'eA==', b64: true }, { nome: 'indice.json', conteudo: '{}', sub: 'Gestao' }, { nome: 'a.json', conteudo: '{}', sub: 'Gestao/equipe' }, { nome: 'modelos.json', conteudo: '{}', sub: 'Gestao' }, { nome: 'a.json', conteudo: '{}', sub: 'ADM' }, { nome: 'a.json', conteudo: '{}', sub: 'Registros' }, { nome: 'a.json', conteudo: '{}', sub: 'Checklist' }, { nome: 'a.json', conteudo: '{}', sub: 'Técnicos' }, { nome: 'a.json', conteudo: '{}', sub: 'Outra/P1' }, { nome: 'a.pdf', sub: T, item: { k: 'mm', id: 'x', apagado: true } },
    { acao: 'chkCadastro', chk: { cadastro: {} } }, { acao: 'avisoConfig', av: { config: {} } }, { acao: 'cadEnviar', id: '20270104-P1-1-abcd', nome: 'proposta.json', conteudo: '{}' }, { acao: 'admJuntar', adm: {} }, { acao: 'outra', nome: 'x.json', conteudo: '{}' }];
  for (const x of nao) nega(g(x), 'papel', JSON.stringify(x)); assert.equal(drive(R.raiz), antes, 'nada gravado nem apagado');
  for (const x of [{ acao: 'chkLista', chk: {} }, { acao: 'avisoContato', aparelho: 'ap-1', av: { fila: 0 } }]) certo(g(x), x.acao);
});

test('pasta ADM só com a chave adm; nomes da equipe fora do token de leitura; ADM e Registros sem o POST comum', () => {
  const R = novo(); for (const [s, n] of [['ADM', 'tudo.json'], ['Gestao', 'cadastro.json'], ['Gestao', 'dia.json'], ['Gestao', 'indice.json']]) (R.raiz.pastas.find(x => x.nome === s) || R.raiz.createFolder(s)).createFile(n, '{"n":1}');
  const ler = (token, sub, nome) => R.post({ token, acao: nome ? 'ler' : 'listar', sub, nome }); assert.equal(ler(R.adm, 'ADM').arquivos[0].bytes, 7); assert.equal(ler(R.adm, 'ADM', 'tudo.json').conteudo, '{"n":1}');
  for (const s of ['ADM', 'adm', ' A.D.M ', 'ÁDM', ['ADM', 'partes'], 'ADM/partes']) { assert.equal(ler('grava', s).erro, 'reservado', String(s)); assert.equal(ler('le', s).erro, 'token'); assert.equal(R.post({ token: 'grava', sub: s, nome: 'atualizacao.json', conteudo: '{}' }).erro, 'reservado'); assert.equal(R.post({ token: R.adm, sub: s, nome: 'atualizacao.json', conteudo: '{}' }).erro, 'reservado'); }
  for (const n of ['cadastro.json', 'dia.json']) { assert.equal(ler('le', 'Gestao', n).erro, 'token'); assert.equal(ler('grava', 'Gestao', n).ok, true); } assert.equal(ler('le', 'Gestao', 'indice.json').ok, true); assert.equal(R.post({ token: 'grava', sub: 'registros', nome: '2027-01-04.json', conteudo: '{}' }).erro, 'reservado'); assert.equal(ler('grava', 'Registros').ok, true);
  for (const x of [{ nome: 'indice.json', conteudo: '{}', sub: 'Gestao' }, { acao: 'listar' }, { nome: 'proposta-r0-A1-1.json', conteudo: '{}', sub: 'Checklist' }]) assert.equal(R.post({ token: R.adm, ...x }).ok, true);
});

test('a chave só responde pelo dono: porId do pedido, evento do checklist e dono da marca no atendimento', () => {
  const R = novo(), k = R.celular('P1').chave, chk = (acao, c, token = k, x = {}) => R.post({ token, acao, aparelho: 'ap-9', enviadoEm: iso(T0), chk: c, ...x }), gente = ['A1', 'P1', 'P2'].map(id => ({ id, t: '1', p: 'X', enviar: id === 'A1' }));
  certo(chk('chkCadastro', { cadastro: { rev: 1, geradoEm: iso(T0 - 1), gente } }, R.adm)); const lista = ['SEG-01', 'SEG-02', 'SEG-03', 'GMP-01', 'GMP-02', 'GMP-03', 'GMP-04', 'GMP-05', 'REG-01', 'MET-01'].map(id => ({ id, cat: id.slice(0, 3), o: 'A', crit: 'L', min: 5, nivel: 1, equip: 'METRO', pessoas: 1 }));
  certo(chk('chkEnviar', { documento: { a: 'linha-checklist', v: 1, id: 'chk-1', nome: 'Metro', dia: '2027-01-04', turno: '1', prazo: iso(T0 + H), modo: 'livre', criadoPorId: 'A1', pessoas: ['P1', 'P2'], lista } }, R.adm));
  const ev = (id, x) => ({ id, em: iso(T0), seq: 1, item: 'MET-01', v: 'ok', ...x }), r = certo(chk('chkResponder', { id: 'chk-1', eventos: [ev('ev-1'), ev('ev-2', { porId: 'P2' }), ev('ev-3', { item: 'SEG-01', porId: 'P1' })] })).resultados;
  assert.deepEqual(r.map(x => x.erro || 'ok'), ['ok', 'outra-pessoa', 'ok']); assert.deepEqual(R.json('Checklist/turno/chk-1.json').respostas.map(x => x.porId), ['P1', 'P1']);
  for (const x of [{ acao: 'chkLista', chk: {} }, { acao: 'acessoSenha', ac: { senha: SENHA } }, { acao: 'listar', sub: 'Gestao' }, { nome: 'backup-linha-a.json', conteudo: '{}' }]) nega(R.post({ token: k, porId: 'P2', ...x }), 'outra-pessoa'); nega(R.post({ token: R.adm, porId: 'P2', acao: 'chkLista', chk: {} }), 'outra-pessoa'); certo(chk('chkLista', {}, k, { porId: 'P1' }));
  const marca = { dia: '2027-01-04', turno: '1', motivo: 'x', txt: '', em: iso(T0) }, manda = (token, x, ed) => R.post({ token, nome: 'item-mm-a1.json', sub: 'Técnicos/P2 Rui', conteudo: JSON.stringify({ mm: [{ id: 'a1', tecId: 'P2', ...x }], origem: { id: 'P2' }, item: {} }), item: { k: 'mm', id: 'a1', dia: '2027-01-04', editadoEm: ed } });
  manda(R.celular('P2').chave, { _continua: marca }, 'a'); manda(k, {}, 'b'); assert.deepEqual(R.json('Gestao/equipe/2027-01-04.json').mm[0]._continua, marca, 'P1 dizendo que é P2 não tira a marca');
});

test('cancelar: só aquele celular para, no pedido seguinte, e perde os avisos; o último ADM não se cancela', () => {
  const R = novo(), a = R.celular('P1'), b = R.celular('P1'), usa = k => R.pede('acessoSenha', { senha: SENHA }, k), FCM = 'https://fcm.googleapis.com/fcm/send/ficticio-'; certo(usa(a.chave)); certo(usa(b.chave));
  for (const [x, n] of [[a, 1], [b, 2]]) certo(R.post({ token: x.chave, acao: 'avisoInscrever', aparelho: 'av-' + n, av: { endpoint: FCM + n } })); certo(R.post({ token: 'grava', acao: 'avisoInscrever', aparelho: 'av-3', porId: 'P1', av: { endpoint: FCM + 3 } }));
  const c = certo(R.pede('acessoCancelar', { id: a.id }, R.adm)); assert.deepEqual([c.id, c.avisos, c.repetido], [a.id, true, undefined]); assert.equal(nega(usa(a.chave), 'token').motivo, 'cancelado'); assert.equal(nega(R.post({ token: a.chave, nome: 'backup-linha-a.json', conteudo: '{}' }), 'token').motivo, 'cancelado'); certo(usa(b.chave)); certo(R.pede('acessoListar', {}, R.adm));
  assert.deepEqual(Object.values(R.json('Checklist/avisos/inscricoes.json').itens).map(x => x.aparelho), ['av-2', 'av-3']); assert.equal(certo(R.pede('acessoCancelar', { id: a.id }, R.adm)).repetido, true); nega(R.pede('acessoCancelar', { id: 'f'.repeat(32) }, R.adm), 'ausente'); for (const id of [undefined, '', 'x', 5, '__proto__']) invalido(R.pede('acessoCancelar', { id }, R.adm), 'id');
  R.sim.falha = (op, n) => { if (n === 'inscricoes.json') throw new Error('Drive fora'); }; assert.equal(certo(R.pede('acessoCancelar', { id: b.id }, R.adm)).avisos, false); nega(usa(b.chave), 'token', 'o Drive fora não segura o cancelamento'); R.sim.falha = null; assert.equal(certo(R.pede('acessoCancelar', { id: b.id }, R.adm)).avisos, true); assert.equal(Object.keys(R.json('Checklist/avisos/inscricoes.json').itens).length, 1);
  const eu = R.lista().find(x => x.este); assert.equal(eu.porId, 'A1'); nega(R.pede('acessoCancelar', { id: eu.id }, R.adm), 'ultimo-adm'); const A2 = R.celular('A2', 'adm'); certo(R.pede('acessoCancelar', { id: eu.id }, A2.chave)); nega(R.pede('acessoListar', {}, R.adm), 'token');
  const p = certo(R.pede('acessoConvidar', { porId: 'P7' }, A2.chave)).convite; certo(R.pede('acessoCancelar', { id: p.id }, A2.chave)); nega(R.ativa(p), 'convite-cancelado');
});

test('acessoListar: situação, datas e último uso; nunca código, chave, senha nem resumo', () => {
  const R = novo(), a = R.celular('P1'); R.convida('P2'); R.sim.agora = T0 + DIA; certo(R.pede('acessoSenha', { senha: SENHA }, a.chave)); const L = R.lista(), x = L.find(y => y.id === a.id);
  assert.deepEqual({ ...x, aparelho: '' }, { id: a.id, porId: 'P1', papel: 'pessoa', sit: 'ativo', criadoEm: iso(T0), venceEm: iso(T0 + 7 * DIA), ativadoEm: iso(T0), canceladoEm: '', ultimoUso: '2027-01-05', aparelho: '', rotulo: 'Android', este: false }); assert.equal(L.find(y => y.porId === 'P2').ultimoUso, ''); assert.ok(L.every(y => Object.keys(y).length === 12));
  const n = R.sim.gravaProps.length; certo(R.pede('acessoSenha', { senha: SENHA }, a.chave)); assert.equal(R.sim.gravaProps.length, n, 'uso do mesmo dia e senha certa não gravam nada');
});

test('senha: 5 erros seguidos bloqueiam por 5 minutos, também para trocar; acerto zera; bloqueada não segura o envio', () => {
  const R = novo(), a = R.celular('P1'), b = R.celular('P2'), s = (senha, k = a.chave) => R.pede('acessoSenha', { senha }, k), t = (atual, nova) => R.pede('acessoTrocarSenha', { atual, nova }, a.chave); certo(s(SENHA)); for (const x of [undefined, '', '729', '72945', 7294, null]) invalido(s(x), 'senha');
  for (let i = 4; i; i--) assert.equal(nega(s('1357'), 'senha').restam, i); certo(s(SENHA)); for (let i = 4; i > 1; i--) assert.equal(nega(s('1357'), 'senha').restam, i, 'o acerto zerou'); assert.equal(nega(t('1357', '5836'), 'senha').restam, 1, 'a troca conta junto');
  const q = nega(s('1357'), 'senha-bloqueada'); assert.equal(q.ate, iso(T0 + 5 * MIN)); assert.equal(q.faltamS, 300); nega(s(SENHA), 'senha-bloqueada', 'nem a certa'); nega(t(SENHA, '5836'), 'senha-bloqueada'); nega(t('1111', SENHA), 'senha-bloqueada'); certo(s(SENHA, b.chave), 'o outro celular não para'); assert.equal(R.post({ token: a.chave, nome: 'backup-linha-a.json', conteudo: '{}' }).ok, true);
  R.sim.agora = T0 + 5 * MIN - 1; nega(s(SENHA), 'senha-bloqueada'); R.sim.agora = T0 + 5 * MIN; assert.equal(nega(s('1357'), 'senha').restam, 4, 'recomeça a contar'); certo(s(SENHA));
  for (const x of ['1234', '2222', '4321']) nega(t(SENHA, x), 'senha-fraca'); invalido(t(SENHA, '12'), 'nova'); invalido(t('', '5836'), 'atual'); assert.equal('repetido' in certo(t(SENHA, '5836')), false); assert.equal(certo(t(SENHA, '5836')).repetido, true, 'a resposta se perdeu'); nega(s(SENHA), 'senha'); certo(s('5836'));
  const C = novo(), c = C.celular('P1'); for (let i = 0; i < 4; i++) nega(C.pede('acessoTrocarSenha', { atual: '1357', nova: String(2460 + i) }, c.chave), 'senha'); nega(C.pede('acessoTrocarSenha', { atual: '1357', nova: '2468' }, c.chave), 'senha-bloqueada', 'a nova não serve para adivinhar sem contar');
});

test('240 registros cabem nas gavetas de 9 KB, também com os campos no tamanho máximo; cheio, sai quem foi cancelado há mais de 7 dias', () => {
  const R = novo(), nome = i => ('Ç' + i).padEnd(40, 'x'); let ult; for (let i = 1; i < 240; i++) ult = certo(R.pede('acessoAtivar', { ...(c => ({ convite: c.id, codigo: c.codigo }))(R.convida(nome(i))), senha: SENHA, pedido: PED(5000 + i), rotulo: 'r'.repeat(60) }, undefined, { aparelho: 'a'.repeat(60) }));
  assert.equal(nega(R.pede('acessoConvidar', { porId: 'P1' }, R.adm), 'grande').max, 240); assert.ok(Object.keys(R.props).length < 50, 'a tela do Apps Script ainda edita'); certo(R.pede('acessoSenha', { senha: SENHA }, ult.chave)); const L = R.lista(); assert.equal(L.length, 240); assert.ok(L.every(x => x.sit === 'ativo'));
  const fora = L.filter(x => !x.este).slice(0, 5); for (const x of fora) certo(R.pede('acessoCancelar', { id: x.id }, R.adm)); nega(R.pede('acessoConvidar', { porId: 'P1' }, R.adm), 'grande', 'cancelado hoje ainda aparece na lista'); R.sim.agora = T0 + 7 * DIA; nega(R.pede('acessoConvidar', { porId: 'P1' }, R.adm), 'grande'); R.sim.agora += MIN; R.convida('P1'); assert.equal(R.lista().length, 236); assert.ok(fora.every(x => !R.lista().some(y => y.id === x.id)));
});

test('gaveta ilegível não é gravada por cima e não derruba as outras', () => {
  const R = novo(), a = R.celular('P1'), b = R.celular('P2'); assert.notEqual(a.id[0], b.id[0]); R.props['ACESSO_' + a.id[0]] = '{quebrado'; assert.equal(nega(R.pede('acessoSenha', { senha: SENHA }, a.chave), 'falha', 'não diz que a chave é errada').tentar, true); certo(R.pede('acessoSenha', { senha: SENHA }, b.chave)); assert.deepEqual(certo(R.pede('acessoListar', {}, R.adm)).ilegiveis, ['ACESSO_' + a.id[0]]);
  for (let i = 0; i < 20; i++) certo(R.ativa(R.convida('X' + i))); assert.equal(R.props['ACESSO_' + a.id[0]], '{quebrado'); nega(R.pede('acessoCancelar', { id: a.id }, R.adm), 'falha');
});

test('o que decide acesso só vale como texto: lista, objeto, número e "constructor" não passam em nenhuma ação restrita', () => {
  const R = novo(), p = R.celular('P1'), id = R.adm.split('.')[1], corpo = { ac: { porId: 'P1', papel: 'adm', id }, chk: { cadastro: { rev: 9, geradoEm: iso(T0), gente: [{ id: 'P1', t: '1', p: 'X', enviar: true }] } }, av: { config: { rev: 1, geradoEm: iso(T0 - H), fuso: 'America/Sao_Paulo', jornadas: [{ c: '1', i: '06:00', f: '14:00', dias: [1] }], ev: {} } }, adm: {}, reg: { registros: [] } };
  certo(R.pede('acessoSenha', { senha: SENHA }, p.chave)); R.raiz.createFolder('ADM').createFile('tudo.json', '{"n":1}'); const antes = gavetas(R), arq = drive(R.raiz), manda = (acao, token, x) => R.post({ token, acao, aparelho: 'ap-1', sub: 'ADM', nome: 'tudo.json', ...corpo, ...x });
  for (const acao of ['acessoConvidar', 'acessoListar', 'acessoCancelar', 'chkCadastro', 'avisoConfig', 'cadEnviar', 'admJuntar', 'admPublicar', 'admAtualizacao', 'admEstado', 'regLer', 'regEnviar', 'ler', 'listar']) for (const t of [p.chave, 'grava', 'le', R.adm, undefined]) for (const v of [[acao], [[acao]], { [acao]: 1 }, 7, true]) invalido(manda(v, t), 'acao', acao + ' ' + JSON.stringify(v));
  for (const acao of ['constructor', '__proto__', 'toString', 'acessoconstructor', 'chkconstructor', 'avisotoString', 'admconstructor', 'regconstructor', 'cad__proto__']) for (const t of [p.chave, 'grava', 'le']) assert.equal(manda(acao, t, { conteudo: undefined }).ok, false, acao);
  for (const [k, L] of Object.entries({ token: [[p.chave], [R.adm], ['grava'], { a: 1 }, 7], porId: [['P1'], {}, 1], aparelho: [['ap-1'], 1], nome: [['tudo.json'], 5], sub: [{}, 5, [['ADM']], ['ADM', 1]], item: [{ k: ['mm'], id: 'a1', apagado: true }, { k: 'mm', id: ['a1'], apagado: true }, { k: 'mm', id: 'a1', apagado: 'true' }] })) for (const v of L) invalido(manda('acessoListar', R.adm, { [k]: v }), k, k + ' ' + JSON.stringify(v));
  for (const porId of [['P1'], 7, {}]) invalido(R.pede('acessoConvidar', { porId }, R.adm), 'porId'); for (const papel of [['adm'], { adm: 1 }, 'constructor', 1]) invalido(R.pede('acessoConvidar', { porId: 'P1', papel }, R.adm), 'papel'); for (const v of [[id], { id }, 7]) invalido(R.pede('acessoCancelar', { id: v }, R.adm), 'id');
  const c = { porId: 'P1', codigo: '123456', senha: SENHA, pedido: PED(1) }; for (const [k, v] of [['porId', ['P1']], ['codigo', ['123456']], ['senha', [SENHA]], ['pedido', [PED(1)]], ['convite', [id]], ['rotulo', ['x']]]) invalido(R.pede('acessoAtivar', { ...c, [k]: v }), k); for (const v of [[SENHA], 7294]) { invalido(R.pede('acessoSenha', { senha: v }, p.chave), 'senha'); invalido(R.pede('acessoTrocarSenha', { atual: SENHA, nova: v }, p.chave), 'nova'); }
  assert.equal(gavetas(R), antes); assert.equal(drive(R.raiz), arq); assert.deepEqual(R.get(), JSON.parse(JSON.stringify(R.ctx.doGet({ parameter: { token: 'x', acao: 'listar' }, parameters: { acao: ['ler'] } }))), 'o GET não usa nada do pedido');
});

test('chave da pessoa não apaga nem muda item de outra: nome, item e dono têm de bater', () => {
  const R = novo(), k = R.celular('P1').chave, DIAJ = 'Gestao/equipe/2027-01-04.json', T = 'Técnicos/P2 Bia', item = (k2, id, dono, ed = 'b', x = {}) => ({ nome: `item-${k2}-${id}.json`, sub: (k2 === 'mt' ? 'Operação/' : 'Técnicos/') + dono, conteudo: JSON.stringify({ [k2]: [{ id, [k2 === 'mt' ? 'opId' : 'tecId']: dono.split(' ')[0], ...x }], item: {} }), item: { k: k2, id, dia: '2027-01-04', editadoEm: ed } });
  const apaga = (k2, id, sub, nome) => ({ nome: nome || `item-${k2}-${id}.json`, sub, item: { k: k2, id, apagado: true } }), pede = (x, token = k) => R.post({ token, ...x }), ids = q => (R.json(DIAJ)[q] || []).map(x => x.id).join();
  for (const x of [item('mt', 't2', 'P2 Bia'), item('mm', 'z1', 'P2 Bia'), item('mm', 'a1', 'P1 Ana')]) assert.equal(pede(x, 'grava').ok, true);
  for (const x of [apaga('mt', 't2', 'Técnicos/P1 Ana', 'item-mm-nada.json'), apaga('mm', 'z1', 'Técnicos/P1 Ana', 'item-mm-a1.json'), apaga('mm', 'z1', T, 'item-mm-z1.jso'), { ...item('mm', 'a1', 'P1 Ana', 'c'), nome: 'item-mm-z1.json' }, { ...item('mm', 'a1', 'P1 Ana', 'c'), conteudo: JSON.stringify({ mm: [{ id: 'z1', tecId: 'P1' }] }) }, { nome: 'item-mm-z1.json', sub: T, conteudo: '{}' }]) assert.equal(pede(x).erro, 'item', JSON.stringify(x));
  for (const [q, id, s] of [['mt', 't2', 'Operação/P2 Bia'], ['mm', 'z1', T]]) { const r = pede(apaga(q, id, s)); assert.deepEqual([r.ok, r.mantido], [true, true], 'sai da fila do celular, fica no Drive'); assert.ok(R.arquivo(`${s}/item-${q}-${id}.json`)); } assert.deepEqual([ids('mt'), ids('mm')], ['t2', 'z1,a1']);
  assert.equal(pede(item('mm', 'z1', 'P2 Bia', 'c', { tecId: 'P1' })).erro, 'outra-pessoa', 'nem tomando o item para si'); assert.equal(pede({ ...item('mm', 'z1', 'P1 Ana', 'c') }).erro, 'outra-pessoa', 'nem por outra pasta'); assert.equal(pede(item('mm', 'z1', 'P2 Bia', 'b', { x: 1 })).antigo, true, 'a mesma edição, reenviada por um colega, sai da fila sem mudar nada'); assert.equal(R.json(DIAJ).mm[0].x, undefined);
  assert.equal(pede(item('mm', 'n1', 'P2 Bia')).ok, true, 'item novo na pasta do colega continua valendo'); assert.equal(pede(item('mm', 'a1', 'P1 Ana', 'd')).ok, true); assert.deepEqual(pede(apaga('mm', 'a1', 'Técnicos/P1 Ana')), { ok: true, nome: 'item-mm-a1.json', v: 9 }); assert.equal(ids('mm'), 'z1,n1'); assert.equal(pede(apaga('mm', 'z1', T), R.adm).mantido, undefined); assert.equal(ids('mm'), 'n1', 'o ADM apaga');
  R.pasta(T).createFile('item-mm-v1.json', JSON.stringify({ mm: [{ id: 'v1', tecId: 'P2' }] })); assert.equal(pede(apaga('mm', 'v1', T)).mantido, true, 'fora do resumo, vale o dono que está no arquivo'); assert.equal(pede(item('mm', 'v1', 'P2 Bia', 'z')).erro, 'outra-pessoa'); R.pasta(T).createFile('item-mm-q1.json', '{quebrado'); assert.equal(pede(apaga('mm', 'q1', T)).mantido, true);
  const pdf = c => ({ nome: 'r.pdf', b64: true, conteudo: Buffer.from(c).toString('base64') }); for (const s of [T, 'Técnicos/P1 Ana']) { pede({ ...pdf('%PDF-1'), sub: s }, 'grava'); assert.equal(pede({ ...pdf('%PDF-22'), sub: s }).ok, true); } assert.deepEqual([T, 'Técnicos/P1 Ana'].map(s => R.pasta(s).arquivos.filter(a => a.nome === 'r.pdf' && !a.lixo).length), [2, 1], 'o PDF do colega fica'); assert.equal(pede({ nome: 't.json', conteudo: '{}', sub: T }).erro, 'papel');
  for (const [id, nome] of [['lx3-Ção 9', 'item-mm-lx3-Cao-9.json'], ['a'.repeat(39) + '-b', 'item-mm-' + 'a'.repeat(39) + '.json'], ['***', 'item-mm-sem-id.json']]) assert.equal(pede({ ...item('mm', id, 'P1 Ana'), nome }).ok, true, 'o nome que o Linha dá: ' + nome);
});

test('senha e código sem atalho: um palpite por pedido de troca, e pelo ID a resposta não diz se há convite', () => {
  const R = novo(), a = R.celular('P1'), t = (atual, nova) => R.pede('acessoTrocarSenha', { atual, nova }, a.chave); assert.equal(nega(t('1357', SENHA), 'senha', 'a nova igual à atual não conta como acerto').restam, 4); certo(t(SENHA, '5836')); assert.equal(certo(t(SENHA, '5836')).repetido, true); nega(t('1357', '5836'), 'senha');
  R.convida('P2'); const tenta = porId => Array.from({ length: 7 }, (_, i) => { const r = R.pede('acessoAtivar', { porId, codigo: '00000' + i, senha: SENHA, pedido: PED(++seq) }); return JSON.stringify(r); }); assert.deepEqual(tenta('P2'), tenta('P3'));
});

test('último uso: gravado com a trava e relido nela; sem conseguir anotar o primeiro uso, o pedido espera', () => {
  const R = novo(), c = R.convida('P1'), x = { pedido: PED(7000) }, k = certo(R.ativa(c, x)).chave, b = R.celular('P2').chave, usa = t => R.pede('acessoSenha', { senha: SENHA }, t), L = R.ctx.LockService;
  R.ctx.LockService = { getScriptLock: () => { const t = L.getScriptLock(); return { waitLock(ms) { R.ctx.LockService = L; certo(usa(b)); t.waitLock(ms); }, releaseLock: () => t.releaseLock() }; } }; certo(usa(k)); assert.ok(R.lista().filter(l => ['P1', 'P2'].includes(l.porId)).every(l => l.ultimoUso), 'um não desfaz o outro'); nega(R.ativa(c, x), 'convite-usado');
  const d = R.celular('P3').chave; R.sim.travaOcupada = true; assert.equal(nega(R.post({ token: d, acao: 'listar', sub: 'Gestao' }), 'ocupado').tentar, true); R.sim.agora += DIA; assert.equal(R.post({ token: b, acao: 'listar', sub: 'Gestao' }).ok, true, 'nos outros dias não segura'); R.sim.travaOcupada = false; assert.equal(R.post({ token: d, acao: 'listar', sub: 'Gestao' }).ok, true);
});

test('textos no pior caso: o convite é recusado com "grande" antes de faltar espaço, nenhuma ativação falha e cancelar sempre vale', () => {
  for (const [nome, rotulo] of [[i => '漢'.repeat(36) + String(i).padStart(4, '0'), '\u0001漢'.repeat(20)], [i => '9' + '"'.repeat(35) + String(i).padStart(4, '0'), '"'.repeat(40)]]) {
    const R = novo(), F = []; let fim = ''; for (let i = 0; i < 260 && !fim; i++) { const q = R.pede('acessoConvidar', { porId: nome(i) }, R.adm); if (!q.ok) { fim = q.erro; break; } F.push(certo(R.pede('acessoAtivar', { convite: q.convite.id, codigo: q.convite.codigo, senha: SENHA, pedido: PED(8000 + i), rotulo }, undefined, { aparelho: 'a'.repeat(60) }), 'ativação ' + i)); }
    assert.equal(fim, 'grande'); assert.ok(F.length > 120, String(F.length)); for (const f of F) for (let i = 0; i < 5; i++) nega(R.pede('acessoSenha', { senha: '1357' }, f.chave), i < 4 ? 'senha' : 'senha-bloqueada'); for (const f of F.slice(0, 40)) { certo(R.pede('acessoCancelar', { id: f.id }, R.adm)); nega(R.post({ token: f.chave, acao: 'listar', sub: 'Gestao' }), 'token'); }
    R.sim.agora += 7 * DIA + MIN; certo(R.pede('acessoConvidar', { porId: 'P1' }, R.adm), 'os cancelados saem e abre vaga');
  }
});

test('criarToken: sorteia e grava só quando não há TOKEN, sem mostrar o valor nem mexer nas outras propriedades', () => {
  const P = { TOKEN: 'antigo', TOKEN_LEITURA: 'le', PASTA_ID: 'x' }, R = receptor(P, { agora: Date.parse('2027-01-04T12:00:00Z') }); assert.throws(() => R.ctx.criarToken(), /apague a propriedade TOKEN/); assert.equal(P.TOKEN, 'antigo');
  const vistos = new Set(); for (const vazio of [undefined, '', '  ']) { if (vazio === undefined) delete P.TOKEN; else P.TOKEN = vazio; R.ctx.criarToken(); assert.match(P.TOKEN, /^[0-9a-f]{40}$/); vistos.add(P.TOKEN); assert.ok(!R.sim.registros.join().includes(P.TOKEN)); } assert.equal(vistos.size, 3);
  assert.deepEqual([P.TOKEN_LEITURA, P.PASTA_ID, R.sim.presa()], ['le', 'x', false]); const listar = token => R.post({ token, acao: 'listar', sub: '' }); assert.equal(listar(P.TOKEN).ok, true); assert.equal(listar('antigo').ok, false);
});
