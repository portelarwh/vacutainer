// Base dos testes de juntar e publicar do receptor v9: receptor com celular ADM ativo, relógio que anda com o Drive e dados fictícios de cada tipo.
'use strict';
const assert = require('node:assert/strict'), { receptor } = require('./receptor-sim.cjs');
const T0 = Date.parse('2027-01-31T12:00:00Z'), MIN = 6e4, DIA = 864e5, iso = ms => new Date(ms).toISOString(), diaDe = n => iso(T0 - n * DIA).slice(0, 10), HOJE = diaDe(0);
function certo(r, m) { assert.equal(r.ok, true, (m || '') + ' ' + JSON.stringify(r).slice(0, 400)); assert.equal(r.v, 9); assert.ok(r.agora); return r; }
function nega(r, erro, m) { assert.equal(r.ok, false, (m || '') + ' ' + JSON.stringify(r).slice(0, 400)); assert.equal(r.erro, erro, (m || '') + ' ' + JSON.stringify(r).slice(0, 400)); assert.equal(r.v, 9); return r; }
/* tempo de cada chamada ao Drive, em ms. São suposições para medir o desenho; o tempo real só se mede no Google */
const CUSTO = { getFilesByName: 400, getFoldersByName: 400, getFiles: 600, getFolderById: 300, getBlob: 500, getSize: 2, getName: 2, isTrashed: 5 }, GRAVA = 1200;
function novo(props = {}) {
  const guarda = { TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x', ACESSO_ADM: 'A1', ...props }, R = receptor(guarda, { agora: T0 }); let n = 0;
  const ac = (acao, x, token) => R.post({ token, acao, aparelho: 'ap-1', ac: x }), ativa = c => certo(ac('acessoAtivar', { convite: c.id, codigo: c.codigo, senha: '7294', pedido: 'pedido-do-celular-' + String(++n).padStart(6, '0') })).chave;
  R.ctx.prepararAcesso(); R.ctx.prepararJuncao(); const t = R.sim.registros.join(); R.props = guarda; R.adm = ativa({ id: /Convite: ([0-9a-f]{32})/.exec(t)[1], codigo: /Código: (\d{6})/.exec(t)[1] });
  R.celular = (porId, papel) => ativa(certo(ac('acessoConvidar', { porId, papel }, R.adm)).convite);
  R.manda = (acao, adm = {}, x = {}) => R.post({ token: R.adm, acao, aparelho: 'ap-1', enviadoEm: iso(R.sim.agora), adm, ...x });
  R.reg = (registros, token = 'grava') => R.post({ token, acao: 'regEnviar', aparelho: 'ap-2', reg: { registros } });
  R.passa = ms => { R.sim.agora += ms == null ? MIN : ms; };
  // junta até o fim, como o app: repete com a rodada que recebeu
  R.junta = (max = 60) => { let r = certo(R.manda('admJuntar')), k = 1; while (r.sit === 'andando') { assert.ok(k++ < max, 'não termina'); r = certo(R.manda('admJuntar', { rodada: r.rodada })); } return { ...r, pedidos: k }; };
  R.tudo = () => R.json('ADM/tudo.json');
  R.poe = (caminho, texto) => { const i = caminho.lastIndexOf('/'); let p = R.raiz; for (const nome of i < 0 ? [] : caminho.slice(0, i).split('/')) p = p.pastas.find(x => x.nome === nome && !x.lixo) || p.createFolder(nome); const nome = caminho.slice(i + 1), a = p.arquivos.find(x => x.nome === nome && !x.lixo), s = typeof texto === 'string' ? texto : JSON.stringify(texto); if (a) { a.setContent(s); return a; } return p.createFile(nome, s); };
  R.nomes = c => (R.pasta(c) ? R.pasta(c).arquivos.filter(a => !a.lixo).map(a => a.nome).sort() : []);
  R.lento = (fator = 1) => { R.sim.leitura = op => { R.sim.agora += (CUSTO[op] || 0) * fator; }; R.sim.falha = () => { R.sim.agora += GRAVA * fator; }; };
  return R;
}
const item = (k, id, n, dono, em, x = {}) => { const dia = diaDe(n); return { token: 'grava', nome: `item-${k}-${id}.json`, sub: (k === 'mt' ? 'Operação/' : 'Técnicos/') + dono, conteudo: JSON.stringify({ [k]: [{ a: { mt: 'meu-turno', mm: 'manutencao', rt: 'rotina' }[k], v: 1, id, d: dia, [k === 'mt' ? 'opId' : 'tecId']: dono, editadoEm: em, ...x }], item: { completo: true } }), item: { k, id, dia, editadoEm: em } }; };
const regs = (tipo, pre, n, k, x) => ({ v: 1, tipo, id: `${pre}-${diaDe(n).replaceAll('-', '')}-${String(k).padStart(6, 'a')}`, dia: diaDe(n), turno: '1', porId: 'P1', aparelho: 'ap-2', criadoEm: iso(T0 - n * DIA - 30 * MIN), editadoEm: iso(T0 - n * DIA - 20 * MIN), ...x });
const parada = (n, k, x) => regs('parada', 'par', n, k, { maq: 'EQ01', botao: 'parada', cod: 'MEC', inicioEm: iso(T0 - n * DIA - 30 * MIN), fimEm: iso(T0 - n * DIA - 20 * MIN), ...x });
const decisao = (n, k, x) => regs('decisao', 'dec', n, k, { porId: 'L1', parada: parada(n, k).id, escolha: 'linha', causaMaq: 'EQ01', ...x });
const tempo = (n, k, chk, x) => regs('tempo', 'tmp', n, k, { chk, item: 'MET-01', previstoMin: 5, realS: 300, ...x }), pedido = (n, k, chk, x) => regs('pedido', 'ped', n, k, { chk, item: 'MET-01', pede: 'os', equip: 'EQ01', texto: 'Vazamento', ...x });
const checklist = (id, n, x = {}) => ({ a: 'linha-checklist', v: 1, id, rev: 2, nome: 'Metro do turno', dia: diaDe(n), turno: '1', modo: 'livre', status: 'concluido', criadoPorId: 'L1', criadoEm: iso(T0 - n * DIA - 90 * MIN), pessoas: ['P1'], lista: [{ id: 'MET-01', o: 'Medir', r: 1 }], cl: [], avulsas: [], tiradas: [], grupos: [], respostas: [{ id: 'ev-1', porId: 'P1', item: 'MET-01', v: 'ok', recebidoEm: iso(T0 - n * DIA - 60 * MIN), r: 2 }], atrasadas: [], resolvidas: [], conferencias: [], faltas: [], passos: [], ...x });
module.exports = { T0, MIN, DIA, HOJE, iso, diaDe, certo, nega, novo, item, parada, decisao, tempo, pedido, checklist };
