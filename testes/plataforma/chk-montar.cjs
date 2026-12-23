// Checklist por turno · a montagem do celular (celular/turno-regras) é a mesma da plataforma (motor/linha). As duas implementações ficam presas aqui.
// Plataforma aberta na demonstração, só leitura: toda célula equipamento × nível da semente e 40 combinações com semente fixa.
//  1. mesmas atividades, ordem e minutos que cilMtOpc + cilMtPor; 2. mesmo Center Line que cilMtExecutar; 3. mesma divisão que cilDividir, com 1 a 6 pessoas.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), fonte = require('../../scripts/html.cjs').load().text('celular/turno-regras');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = []; page.on('pageerror', e => erros.push(e.message));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Linha 360°'); await f.waitForFunction(() => typeof Store !== 'undefined' && !!Store.data);
    const r = await f.evaluate(fonte => {
      const R = new Function(fonte + '\nreturn contratoTurno()')(), difs = [], cat = cilMtCat();
      // pacote como a plataforma publica, com o grupo já resolvido
      const itens = cilItens(null, true).map(i => ({ ...i, eqg: cilEqGrupo(i.equip).n })), semEqg = cilItens(null, true), cl = cilCL(null, true);
      const eqs = [...new Set(cilItens().map(i => cilEqGrupo(i.equip).n))], celulas = ['*', ...eqs].flatMap(eq => [1, 2, 3, 0].map(nivel => ({ eq, nivel })));
      const daPlataforma = C => { const M = { L: [] }; for (const c of C) cilMtPor(M, cilMtOpc(c.eq, c.nivel).map(i => i.id)); if (M.L.some(id => !cilFixa(id))) cilMtPor(M, cilItens().map(i => i.id).filter(cilFixa)); else M.L = []; return M.L; };
      const igual = (a, b, onde) => { if (JSON.stringify(a) !== JSON.stringify(b)) difs.push(onde + ': ' + JSON.stringify(a).slice(0, 300) + ' x ' + JSON.stringify(b).slice(0, 300)); };
      let comItens = 0, divisoes = 0, partidas = 0;
      const confere = (C, nome) => {
        const ids = daPlataforma(C), L = ids.map(cat), m = R.montar({ itens, centerline: cl, celulas: C }); if (ids.length) comItens++;
        igual(m.lista.map(i => i.id), ids, nome + ' lista'); igual(R.montar({ itens: semEqg, celulas: C }).lista.map(i => i.id), ids, nome + ' sem eqg');
        for (const p of [1, 2, 3, 4]) igual([R.minutos(m.lista, p).soma, R.minutos(m.lista, p).esforco, R.minutos(m.lista, p).equipe], [L.reduce((s, i) => s + (+i.min || 0), 0), cilEsforco(L), cilTempoEq(L, p)], nome + ' minutos ' + p);
        igual(m.minutos.soma, L.reduce((s, i) => s + (+i.min || 0), 0), nome + ' soma');
        const foto = cilFotoL(L); igual(m.lista.map(i => Object.keys(foto[0] || {}).map(k => i[k])), foto.map(i => Object.keys(foto[0]).map(k => i[k])), nome + ' congelado');
        const n = Math.max(0, ...L.filter(i => i.cat === 'CL').map(i => +i.nivel || 1)), pega = L => L.map(c => ['id', 'parametro', 'unidade', 'nominal', 'min', 'max'].map(k => String(c[k] ?? ''))); igual(pega(m.cl), pega(cilDoNivel(cilCL(), n)), nome + ' center line');
        for (let p = 1; p <= 6; p++) { const P = cilDividir({ ess: L, esc: [] }, p, 'equip'), eu = Array.from({ length: p }, (_, k) => 'P' + k), G = R.dividir(m.lista, eu); divisoes++;
          igual(eu.map(q => G.filter(g => g.porIds.includes(q)).flatMap(g => g.itens).sort()), P.map(x => x.L.map(t => t.i.id).sort()), nome + ' divisão ' + p); igual(G.flatMap(g => g.itens).sort(), [...ids].sort(), nome + ' cobertura ' + p); if (G.some(g => g.porIds.length > 1)) partidas++; }
      };
      for (const c of celulas) confere([c], c.eq + '|' + c.nivel);
      let s = 1223; const al = k => { s = (s * 1103515245 + 12345) % 2147483648; return s % k; };
      for (let v = 0; v < 40; v++) confere(Array.from({ length: 2 + al(6) }, () => celulas[4 + al(celulas.length - 4)]), 'combinação ' + v);
      const antes = L => L.map(i => i.id), mist = cilItens().slice().reverse(), M = { L: [] }; cilMtPor(M, mist.map(i => i.id)); igual(antes(R.ordenar(mist)), M.L, 'ordenar');
      // base fixa e atividade comum desativadas no catálogo (só na memória): as duas montagens deixam fora
      const guarda = JSON.stringify(Store.data.cil ?? null); let inativas = 0;
      Store.data.cil = { ...(Store.data.cil || {}), itens: [...((Store.data.cil || {}).itens || []), { id: 'SEG-02', ativo: false }, { id: 'GMP-03', ativo: false }, { id: 'MET-02', ativo: false }] };
      for (const c of celulas) { const ids = daPlataforma([c]), m = R.montar({ itens: cilItens(null, true), celulas: [c] }); igual(m.lista.map(i => i.id), ids, c.eq + '|' + c.nivel + ' com base desativada'); igual(m.baseFora, ['SEG-02', 'GMP-03'], 'baseFora'); if (ids.length && !ids.includes('SEG-02') && !ids.includes('GMP-03') && !ids.includes('MET-02')) inativas++; }
      if (guarda === 'null') delete Store.data.cil; else Store.data.cil = JSON.parse(guarda);
      return { inativas, difs, celulas: celulas.length, comItens, divisoes, partidas };
    }, fonte);
    assert.deepEqual(r.difs.slice(0, 5), [], r.difs.length + ' diferenças'); assert.ok(r.celulas >= 48, 'todas as células'); assert.ok(r.inativas > 30, 'base desativada foi provada'); assert.ok(r.comItens > 60 && r.partidas > 0, 'a prova não é vazia'); assert.deepEqual(erros, []);
    console.log('chk-montar ok · ' + JSON.stringify(r));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
