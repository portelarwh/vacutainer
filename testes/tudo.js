// C4 (08/11/2026): roda a suíte inteira, uma por vez, e diz o que passou, o que falhou e o que não foi verificado.
// node testes/tudo.js              → todas
// node testes/tudo.js tfila tequip → só essas
// Código de saída 1 se alguma falhar. "Não verificado" (falta biblioteca ou pacote) não conta como aprovado; no CI (variável CI) também reprova.
// node testes/tudo.js --listar     → só os nomes
const { spawnSync } = require('child_process'); const path = require('path'), fs = require('fs');
const AQUI = __dirname;
// Os processos filhos usam o mesmo transporte dos motores incorporados.
const preload=path.join(AQUI,'http-local.cjs');
if(!(process.env.NODE_OPTIONS||'').includes(preload))process.env.NODE_OPTIONS=((process.env.NODE_OPTIONS||'')+' --require '+JSON.stringify(preload)).trim();
const SUITE = ['tds', 'tid_backup', 'ttimeline', 'tdia', 'tlote_origem', 'tpermissoes', 'tprefs', 'tcalendario', 'tautor', 'trelcompilado', 't181', 'temail', 'tgrade', 'tfechar', 'tmes_dia', 'tlogin', 'thh24', 'thh_todos', 'tcomparar', 'twaste_grade', 'twaste_target', 'tsqdcp_layout', 'tvisaogeral', 'twaste_vg', 'tparadas_vg', 'tparadas_ux', 'tparadas_confiabilidade', 'tgel_vg', 'tportal_vg', 'tportalfonte', 'tturnos', 'timportacao', 'tgel', 'tperiodo', 'tiniciativas', 'tfase7', 'toeereal', 'tparada_tempo', 'tsqdcp', 'tnv', 'tpendencias', 'tcorrecoes', 'tfila', 'tequip', 'tplanner', 'tficha', 'tordens', 'tvigencias', 'tnumeros', 'tcontratos', 'tbases', 'tdiag', 'tintegra',
  'tpg', 'tseguranca', 'trelatorios', 'tconstrucao', 'tvisual', 't18', 't18d', 't18e', 'tc', 'tdin', 'tg', 'tk', 'tq', 'tr', 'tz', 'tmeta'];
// instáveis conhecidas (CLAUDE.md › Pendências): rodam de novo uma vez antes de contar como falha
const INSTAVEL = new Set([]);   /* 13/11/2026: o tz deixou de ser instável (esperava o redesenho do formulário) */
// precisam de algo que pode faltar no ambiente: sem isso, "não verificado"
const PRECISA = { tmeta: () => require('../scripts/html.cjs').current().sources.has('biblioteca/xlsx') ? '' : 'falta a SheetJS local' };
if (process.argv[2] === '--listar') { process.stdout.write(SUITE.join('\n') + '\n'); return; }
const pedidas = process.argv.slice(2).map(x => x.replace(/\.js$/, ''));
const shard = process.env.TEST_SHARD ? process.env.TEST_SHARD.split('/').map(Number) : null;
if(shard && !(shard.length===2 && shard.every(Number.isInteger) && shard[0]>=1 && shard[0]<=shard[1]))throw new Error('TEST_SHARD deve ser N/T, com 1 <= N <= T');
const lista = (pedidas.length ? pedidas : SUITE).filter((_,i)=>!shard||i%shard[1]===shard[0]-1);
const R = [];
// REP-02: sonda sem nenhuma asserção só prova que a página não quebrou; aparece como "sem asserção" e não como cobertura.
const SEM_ASSERCAO = /FALHA|assert|throw\b|process\.exit|exitCode|\bchk\(|\bok\(|expect/;
const semAssercao = t => { try { return !SEM_ASSERCAO.test(fs.readFileSync(path.join(AQUI, t + '.js'), 'utf8')); } catch (e) { return false; } };
const roda = t => { const ini = Date.now(); const r = spawnSync(process.execPath, [path.join(AQUI, t + '.js')], { cwd: path.join(AQUI, '..'), encoding: 'utf8', timeout: 15 * 60e3, maxBuffer: 64 << 20 });
  const out = (r.stdout || '') + (r.stderr || ''); const falhas = out.split('\n').filter(l => /^FALHA/.test(l)); const nv = out.split('\n').filter(l => /^NÃO VERIFICADO/.test(l));
  const okSaida = r.status === 0 && !falhas.length && !r.error; return { ok: okSaida, falhas, nv, s: ((Date.now() - ini) / 1000).toFixed(0), out, status: r.status, erro: r.error && r.error.message }; };
for (const t of lista) {
  if (!fs.existsSync(path.join(AQUI, t + '.js'))) { R.push({ t, st: 'falhou', det: 'arquivo não existe' }); console.log(`FALHOU   ${t}: arquivo não existe`); continue; }
  const falta = PRECISA[t] && PRECISA[t](); if (falta) { R.push({ t, st: 'não verificado', det: falta }); console.log(`NÃO VERIF ${t}: ${falta}`); continue; }
  let x = roda(t), nota = '';
  if (!x.ok && INSTAVEL.has(t)) { const y = roda(t); nota = y.ok ? ' (passou na 2ª vez; instável conhecido)' : ''; x = y.ok ? Object.assign(y, { nota }) : y; }
  const st = !x.ok ? 'falhou' : x.nv.length ? 'passou, com não verificado' : semAssercao(t) ? 'passou, sem asserção' : 'passou';
  const det = !x.ok ? (x.falhas.slice(0, 3).join(' | ') || x.erro || ('código ' + x.status + ': ' + x.out.trim().split('\n').slice(-3).join(' | '))) : st === 'passou, sem asserção' ? 'sonda sem asserção: só prova que não quebrou' : x.nv.map(l => l.replace(/^NÃO VERIFICADO /, '')).join(' | ');
  R.push({ t, st, det, s: x.s }); console.log(`${st === 'falhou' ? 'FALHOU  ' : st === 'passou' ? 'passou  ' : 'passou* '} ${t} (${x.s} s)${nota}${det ? ' · ' + det : ''}`);
  if (st === 'falhou') { const f = path.join(AQUI, 'saida', 'tudo-' + t + '.txt'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, x.out); }
}
const n = s => R.filter(r => r.st === s).length;
console.log(`\n${R.length} suíte(s): ${n('passou')} passou · ${n('passou, sem asserção')} passaram sem asserção (sondas) · ${n('passou, com não verificado')} passou com item não verificado · ${n('não verificado')} não verificada(s) · ${n('falhou')} falhou`);
for (const r of R.filter(r => r.st !== 'passou')) console.log(` - ${r.t}: ${r.st}${r.det ? ' (' + r.det + ')' : ''}`);
if (n('falhou')) console.log('saída completa das que falharam em testes/saida/tudo-<nome>.txt');
const semProva = n('não verificado') + n('passou, com não verificado');
if (semProva && process.env.CI) console.log(`FALHOU no CI: ${semProva} suíte(s) com item não verificado`);
process.exit(n('falhou') || semProva && process.env.CI ? 1 : 0);
