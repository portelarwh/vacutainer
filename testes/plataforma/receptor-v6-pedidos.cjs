// Pedidos das ações da versão 6 do receptor, para provar que a versão 7 responde e grava igual. Dados fictícios.
// O esperado (testes/amostras/receptor-v6.json) saiu do receptor v6 de 21/12/2026. Para refazer com outro .gs:
//   node testes/plataforma/receptor-v6-pedidos.cjs caminho/do/receptor-v6.gs > testes/amostras/receptor-v6.json
'use strict';
const fs = require('fs');
const { receptor, assinar } = require('../receptor-sim.cjs');
const AGORA = Date.parse('2026-12-20T12:00:00Z'), CHAVE = 'chave-ficticia-dos-modelos-123', DIA = '2026-12-15', SUB = 'Técnicos/9002 João';
const PDF = Buffer.from('%PDF-1.4 fictício\n%%EOF').toString('base64');
const BASE = { TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x' };

const g = x => ({ token: 'grava', ...x }), le = x => ({ token: 'le', ...x });
const modelo = (rev, em = '2026-12-19T10:00:00.000Z') => ({ a: 'linha-modelos', v: 1, id: 'm' + rev, rev, geradoEm: em, cil: { itens: [{ id: 'SEG-01', o: 'Paramentação — ação' }] } });
const gravaModelo = (o, x) => g({ nome: 'modelos.json', sub: 'Gestao', conteudo: typeof o === 'string' ? o : JSON.stringify(o), ...x });
const item = (k, id, dia, em, x = {}, completo = true) => g({ nome: `item-${k}-${id}.json`, sub: SUB, conteudo: JSON.stringify({ [k]: [{ id, editadoEm: em, ...x }], item: { completo } }), item: { k, id, dia, editadoEm: em } });

const GRAVAR = [
  g({ nome: 'backup-linha-a.json', conteudo: '{"a":1}' }), g({ nome: 'backup-linha-a.json', conteudo: '{"a":2}', tipo: 'application/json' }),
  g({ nome: 'indice.json', conteudo: '{"d":2}', sub: 'Gestao' }), g({ nome: 'planta_baixa.svg', conteudo: '<svg/>', sub: ['Gestao'], tipo: 'image/svg+xml' }),
  g({ nome: 'ordem-x.json', conteudo: '{}', sub: 'A/B/C/D/E' }), g({ nome: 'ordem-y.json', conteudo: '{}', sub: '../..//Té*cnicos/ x ' }), g({ nome: '../sobe.json', conteudo: '{}' }),
  g({ nome: 'proposta-r0-7001-1.json', conteudo: '{"a":"linha-modelos-proposta"}', sub: 'Checklist' }), g({ nome: 'modelos.json', conteudo: '{"x":1}', sub: 'Checklist' }),
  g({ nome: 'cadastro.json', conteudo: '{"x":1}', sub: 'Gestao' }), g({ nome: 'cadastro.json', conteudo: '{"x":1}' }), g({ nome: 'a.json', conteudo: '{}', sub: 'turno' }), g({ nome: 'b.json', conteudo: '{}', sub: 'Checklist/outra' }),
  g({ nome: '', conteudo: '{}' }), g({ nome: 'vazio.json' }), g({ nome: 'vazio.json', conteudo: '' }), g({}), g({ acao: 'outra' }), g({ acao: 'outra', nome: 'acao-outra.json', conteudo: '{}' }), g({ acao: 'gravar', nome: 'acao.json', conteudo: '{}' }),
  g({ nome: 'a.pdf', conteudo: PDF, b64: true, tipo: 'application/pdf', sub: SUB }), g({ nome: 'a.pdf', conteudo: PDF, b64: true, sub: SUB }), g({ nome: 'x.pdf', conteudo: PDF, b64: true, sub: 'Operação/7 Ana' }),
];
const ITENS = [
  item('mm', 'a1', DIA, '2026-12-15T10:00:00Z', {}, false), item('mm', 'a1', DIA, '2026-12-15T10:05:00Z', { acao: 'nova' }), item('mm', 'a1', DIA, '2026-12-15T09:00:00Z', { acao: 'velha' }), item('mm', 'a1', '2026-12-14', '2026-12-15T10:10:00Z'),
  item('mt', 't1', DIA, '2026-12-15T10:00:00Z'), item('rt', 'r1', DIA, '2026-12-15T10:00:00Z'), item('mm', 'velho', '2020-01-01', '2020-01-01T10:00:00Z'),
  g({ nome: 'item-mt-t1.json', sub: SUB, item: { k: 'mt', id: 't1', apagado: true } }), g({ nome: 'item-mt-nada.json', sub: SUB, item: { k: 'mt', id: 'nada', apagado: true } }), g({ item: { k: 'mt', id: 'nada', apagado: true } }),
  g({ nome: 'i.json', sub: SUB, conteudo: '{}', item: { k: 'xx', id: 'a', dia: DIA } }), g({ nome: 'i.json', sub: SUB, conteudo: '{}', item: { k: 'mm', id: '', dia: DIA } }), g({ nome: 'i.json', sub: SUB, conteudo: '{}', item: { k: 'mm', id: 'a', dia: '15/12/2026' } }),
  g({ nome: 'i.json', sub: SUB, conteudo: '{}', item: { k: 'mm', id: 'a', dia: DIA } }), g({ nome: 'i.json', sub: SUB, conteudo: '{quebrado', item: { k: 'mm', id: 'a', dia: DIA } }), g({ nome: 'i.json', sub: SUB, conteudo: '{}', item: 'texto' }),
];
const LER = [g, le, x => ({ token: 'errado', ...x }), x => x].flatMap(t => [
  t({ acao: 'listar' }), t({ acao: 'listar', sub: 'Gestao' }), t({ acao: 'listar', sub: 'gestao' }), t({ acao: 'listar', sub: 'Gestao/equipe' }), t({ acao: 'listar', sub: SUB }), t({ acao: 'listar', sub: 'Técnicos' }), t({ acao: 'listar', sub: 'Não existe' }), t({ acao: 'listar', sub: 'Checklist' }),
  t({ acao: 'ler', nome: 'backup-linha-a.json' }), t({ acao: 'ler', nome: 'indice.json', sub: 'Gestao' }), t({ acao: 'ler', nome: 'indice.json', sub: 'Gestao/equipe' }), t({ acao: 'ler', nome: 'proposta-r0-7001-1.json', sub: 'Checklist' }),
  t({ acao: 'ler', nome: 'a.pdf', sub: SUB, b64: true }), t({ acao: 'ler', nome: 'item-mm-a1.json', sub: SUB }), t({ acao: 'ler', nome: 'x.pdf', sub: 'Operação/7 Ana', b64: true }),
  t({ acao: 'ler', nome: 'nada.json' }), t({ acao: 'ler', nome: '../x.json' }), t({ acao: 'ler', nome: 'a/b.json' }), t({ acao: 'ler' }), t({ acao: 'ler', nome: 'x.json', sub: 'Não existe' }), t({ nome: 'sem-acao.json', conteudo: '{}', sub: 'Gestao' }),
]);
const MODELOS = [
  gravaModelo(modelo(1)), gravaModelo(assinar(modelo(5), CHAVE)), gravaModelo(assinar(modelo(4), CHAVE)), gravaModelo(assinar(modelo(5, '2026-12-18T10:00:00.000Z'), CHAVE)), gravaModelo({ ...modelo(6), assinatura: 'ab'.repeat(32) }),
  gravaModelo('{quebrado'), gravaModelo('[]'), gravaModelo(PDF, { b64: true }), g({ nome: 'modelos.json', sub: 'Gestao', item: { k: 'mm', id: 'x', apagado: true } }), g({ nome: 'Modelos.JSON', sub: ' gestao ', conteudo: '{}' }), g({ acao: 'ler', nome: 'modelos.json', sub: 'Gestao' }),
];
const CONFIGS = { normal: BASE, comChave: { ...BASE, MODELOS_CHAVE: CHAVE }, chaveCurta: { ...BASE, MODELOS_CHAVE: 'curta' }, semLeitura: { TOKEN: 'grava', PASTA_ID: 'x' }, semPasta: { TOKEN: 'grava', TOKEN_LEITURA: 'le' }, semToken: { PASTA_ID: 'x', TOKEN: ' ' }, vazio: {} };
const PEDIDOS = [...GRAVAR, ...ITENS, ...MODELOS, ...LER];

const arvore = p => ({ arquivos: p.arquivos.map(a => [a.nome, a.bytes ? Buffer.from(a.bytes).toString('base64') : a.c, a.lixo]), pastas: Object.fromEntries(p.pastas.map(x => [x.nome, arvore(x)])) });
// roda todos os pedidos em cada configuração; volta { config: { get, respostas, drive } }
function rodar(fonte) {
  return Object.fromEntries(Object.entries(CONFIGS).map(([nome, props]) => { const R = receptor(props, { agora: AGORA, fonte }), respostas = PEDIDOS.map(p => R.post(p)); return [nome, { get: R.get(), respostas, drive: arvore(R.raiz) }]; }));
}
module.exports = { rodar, PEDIDOS };
if (require.main === module) process.stdout.write(JSON.stringify(rodar(fs.readFileSync(process.argv[2], 'utf8'))) + '\n');
