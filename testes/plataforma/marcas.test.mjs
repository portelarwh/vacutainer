import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import helpers from '../../scripts/html.cjs';

// Bloco comum/marcas: paleta e desenho únicos das marcas na foto (plataforma e app do celular).
const texto = helpers.load().text('comum/marcas');
const carregar = () => { const janela = {}; const ctx = vm.createContext({ window: janela, console }); vm.runInContext(texto, ctx); return { V: janela.VAC_MARCAS, janela }; };
const plano = x => JSON.parse(JSON.stringify(x));   // objetos do vm têm outro protótipo: compara só a forma
const COR = { emergencia: '#c93c3c', corretiva: '#d9822b', preventiva: '#2f6fd6', melhoria: '#2f9e6e', 'info-preto': '#111111', 'info-branco': '#ffffff' };

test('a paleta tem as 6 cores, só as 4 primeiras contam', () => {
  const { V } = carregar();
  assert.deepEqual(plano(V.PALETA.map(p => p.cor)), Object.values(COR));
  assert.deepEqual(plano(V.PALETA.map(p => p.tp)), Object.keys(COR));
  assert.deepEqual(plano(V.PALETA.map(p => p.conta)), [true, true, true, true, false, false]);
  assert.deepEqual(plano(V.PALETA.map(p => p.nome)), ['Emergência', 'Corretiva', 'Preventiva', 'Melhoria', 'Informativa (preto)', 'Informativa (branco)']);
  assert.deepEqual(plano(V.FERRAMENTAS.map(f => f[0])), ['seta', 'circulo', 'retangulo', 'numero']);
});

test('cor e tpDe: tipo → hex e hex → tipo; hex antigo não vira tipo', () => {
  const { V } = carregar();
  assert.equal(V.cor('melhoria'), '#2f9e6e');
  assert.equal(V.cor('xx'), '#111111');
  assert.equal(V.tpDe('#2F9E6E'), 'melhoria');
  assert.equal(V.tpDe('#F2B705'), '');
  assert.equal(V.tpDe(''), '');
});

test('contar conta só tp das 4 cores de tipo; informativa, hex antigo e sem tp ficam de fora', () => {
  const { V } = carregar();
  assert.deepEqual(plano(V.contar([{ tp: 'melhoria' }, { tp: 'melhoria' }, { tp: 'corretiva' }, { tp: 'info-preto' }, { tp: 'info-branco' }, { c: '#2f9e6e' }, null])),
    { emergencia: 0, corretiva: 1, preventiva: 0, melhoria: 2 });
  assert.deepEqual(plano(V.contar(undefined)), { emergencia: 0, corretiva: 0, preventiva: 0, melhoria: 0 });
});

test('svg desenha as 4 ferramentas, numera e usa a cor da marca', () => {
  const { V } = carregar();
  const f = { w: 800, h: 600, marcas: [
    { id: 'a', t: 'seta', tp: 'melhoria', c: '#2f9e6e', x1: 10, y1: 10, x2: 40, y2: 40 },
    { id: 'b', t: 'circulo', tp: 'corretiva', c: '#d9822b', x1: 50, y1: 50, x2: 70, y2: 70 },
    { id: 'c', t: 'retangulo', c: '#F2B705', x1: 5, y1: 60, x2: 30, y2: 90, rot: 15 },
    { id: 'd', t: 'numero', c: '#111111', x1: 80, y1: 20 }] };
  const r = V.svg(f, 1);
  assert.equal(r.W, 1000); assert.equal(r.H, 750);
  assert.equal((r.svg.match(/data-mk="/g) || []).length, 4 * 1 + 4, 'cada marca tem o traço (ou grupo vazio) e a bolinha numerada');
  for (const id of ['a', 'b', 'c', 'd']) assert.ok(r.svg.includes('data-mk="' + id + '"'));
  assert.ok(r.svg.includes('stroke="#2f9e6e"') && r.svg.includes('stroke="#d9822b"'));
  assert.ok(r.svg.includes('#F2B705'), 'marca antiga continua com a cor que tinha');
  for (const n of [1, 2, 3, 4]) assert.ok(new RegExp('>' + n + '</text>').test(r.svg), 'número ' + n);
  assert.equal(V.svg(f, 5).svg.includes('>5</text>'), true, 'n0 desloca a numeração');
  assert.ok(V.svg(f, 1, 'b').svg.includes('fm-mk sel'), 'marca selecionada ganha a classe sel');
});

test('svg não quebra: foto sem w/h, coordenadas fora de 0–100, marca sem cor, sem marcas', () => {
  const { V } = carregar();
  assert.deepEqual(plano([V.svg({ marcas: [] }, 1).W, V.svg({ marcas: [] }, 1).H]), [1000, 750]);
  assert.equal(V.svg({}, 1).svg, '');
  assert.doesNotThrow(() => V.svg({ marcas: [{ id: 'x', t: 'seta', x1: -50, y1: 300, x2: 900, y2: -10 }, { id: 'y', t: 'numero', x1: 500, y1: 500 }, { id: 'z', t: 'desconhecida', x1: 1, y1: 1 }] }, 1));
  assert.ok(V.svg({ marcas: [{ id: 'x', t: 'numero', x1: 10, y1: 10 }] }, 1).svg.includes('#c93c3c'), 'sem cor, a primeira da paleta');
});

test('compor sem marcas devolve o próprio blob e window.VAC_MARCAS fica definido', async () => {
  const { V, janela } = carregar();
  assert.equal(janela.VAC_MARCAS, V);
  const blob = { size: 3 };
  assert.equal(await V.compor(blob, { marcas: [] }), blob);
  assert.equal(await V.compor(blob, {}), blob);
});
