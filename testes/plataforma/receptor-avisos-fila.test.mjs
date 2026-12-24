// Receptor do Drive v8 (24/12/2026): fila de avisos sem repetição, rodada do acionador e limpeza. O envio de rede é simulado (avisoEnvia).
// Apps Script simulado em memória, dados fictícios. Planta em America/Sao_Paulo (UTC-3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { receptor, chavesAviso } = createRequire(import.meta.url)('../receptor-sim.cjs');

const MIN = 6e4, DIA = 1440 * MIN, iso = ms => new Date(ms).toISOString(), L = t => Date.parse(t + ':00-03:00'), local = ms => iso(ms - 180 * MIN).slice(0, 16);
const jor = (c, i, f, x) => ({ c, i, f, de: '2026-01-01', ate: '', dias: [], ...x }), J = [jor('T1', '06:00', '14:30'), jor('T2', '14:30', '23:00'), jor('T3', '23:00', '06:00')];
const TODOS = [['A1', 'T1'], ['A2', 'T1'], ['B1', 'T2'], ['B2', 'T2'], ['C1', 'T3'], ['C2', 'T3']], EQ = 'Gestao/equipe/', AV = 'Checklist/avisos/', ok = msgs => Object.fromEntries(msgs.map(m => [m.k, { status: 201 }]));
const certo = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r; };
// receptor com configuração, cadastro e inscrições publicados pelas ações de verdade
function novo(agora, { gente = TODOS, inscritos = gente.map(g => g[0]), config = {} } = {}) {
  const R = receptor({ TOKEN: 'grava', PASTA_ID: 'x', ...chavesAviso() }, { agora }), pede = (acao, x, porId = 'ADM', ap = 'ap-' + porId) => certo(R.post({ token: 'grava', acao, aparelho: ap, porId, enviadoEm: iso(R.sim.agora), ...x }));
  const insc = {}; if (config) pede('avisoConfig', { av: { config: { rev: 1, geradoEm: iso(agora), fuso: 'America/Sao_Paulo', jornadas: J, ev: {}, ...config } } });
  if (gente) pede('chkCadastro', { chk: { cadastro: { rev: 1, geradoEm: iso(agora), gente: gente.map(([id, t]) => ({ id, t, p: 'TEC', enviar: false })) } } });
  for (const p of inscritos) insc[p] = pede('avisoInscrever', { av: { endpoint: 'https://fcm.googleapis.com/fcm/send/ficticio-' + p } }, p);
  R.sim.envia = ok; let n = 0;
  const item = (k, porId, x, dia, completo) => { const id = x.id || k + (++n), ed = iso(R.sim.agora), d = dia || String(x.ini || x.d).slice(0, 10);
    certo(R.post({ token: 'grava', nome: 'item-' + k + '-' + id + '.json', sub: 'Técnicos/' + porId, conteudo: JSON.stringify({ [k]: [{ id, tecId: porId, tec: 'Pessoa Fictícia', ...x }], item: { completo } }), item: { k, id, dia: d, editadoEm: ed } })); return id; };
  return { ...R, insc, pede, roda: (t = R.sim.agora) => { R.sim.agora = t; return R.ctx.avisosRodada(); }, contato: (p, fila, ap) => pede('avisoContato', { av: { fila } }, p, ap),
    at: (p, ini, x = {}, dia) => item('mm', p, { ini, fim: '', sit: 'concluida', ...x }, dia, x.ok === true), rot: (p, d, x = {}) => item('rt', p, { d, fechada: false, l: [{ id: 'l1', min: 30 }], ...x }, d, false),
    enviados: () => R.sim.envios.flatMap(e => e.msgs), novas: p => certo(R.post({ acao: 'avisoNovos', av: { id: insc[p].id, chave: insc[p].chave } })).mensagens, envio: d => R.json(AV + 'envios-' + d + '.json') };
}
const chaves = R => R.enviados().map(m => m.k), T3 = { gente: [['C1', 'T3']] };

test('rodada: 3 dias de 10 em 10 min, 3 turnos e 6 técnicos: no máximo 2 por pessoa e turno, na hora certa e só com item aberto', () => {
  const simula = () => {
    const ini = L('2026-12-30T00:00'), R = novo(ini), aberto = {}, quando = [];
    for (let t = ini; t < ini + 3 * DIA; t += 10 * MIN) {
      R.sim.agora = t; const h = local(t), n = R.enviados().length;
      for (const [p, ini0] of [['A1', '08:00'], ['B1', '16:00'], ['C1', '01:00'], ['A2', '09:00'], ['C2', '23:30']]) if (h.slice(11) === ini0) aberto[p] = R.at(p, h);
      if (h.slice(11) === '10:00') R.at('A2', h.slice(0, 10) + 'T09:00', { id: aberto.A2, fim: h, ok: true });   // A2 fecha sempre; B2 nunca abre nada
      for (const [p, fecha] of [['B1', '23:30'], ['C2', '05:40']]) if (h.slice(11) === fecha && aberto[p]) { R.at(p, R.json(EQ + local(t - 6 * 60 * MIN - 20 * MIN).slice(0, 10) + '.json')?.mm.find(x => x.id === aberto[p])?.ini || h, { id: aberto[p], fim: h, ok: true }); aberto[p] = null; }
      R.roda(t); for (const m of R.enviados().slice(n)) quando.push([h, m.k, m.dados]);
    }
    return { quando, comTrava: R.sim.envios.filter(e => e.comTrava).length, ilegais: R.sim.registros };
  };
  const antes = process.env.TZ, a = simula(); process.env.TZ = 'America/New_York'; let b; try { b = simula(); } finally { if (antes === undefined) delete process.env.TZ; else process.env.TZ = antes; }
  assert.deepEqual(b, a, 'o fuso do projeto não muda nada'); assert.equal(a.comTrava, 0); assert.deepEqual(a.ilegais, []);
  const K = a.quando.map(q => q[1]), por = {}; assert.equal(new Set(K).size, K.length, 'nenhuma chave repetida');
  for (const [h, k, dados] of a.quando) {
    const [ev, dia, turno, p, hr] = k.split('|'), fim = { T1: '14:30', T2: '23:00', T3: '06:00' }[turno], f = L((turno === 'T3' ? iso(Date.parse(dia) + DIA).slice(0, 10) : dia) + 'T' + fim), t = L(h);
    assert.equal(ev, 'man'); assert.ok(hr === 'antes' ? t >= f - 30 * MIN && t <= f : t >= f + 60 * MIN && t <= f + 90 * MIN, h + ' ' + k); assert.ok(!['A2', 'B2'].includes(p), 'sem item aberto'); assert.ok(dados && dados.fechar >= 1); assert.ok(!Object.values(dados).includes(0));
    por[dia + p] = (por[dia + p] || 0) + 1; assert.ok(por[dia + p] <= 2);
  }
  assert.equal(K.filter(k => k.includes('|A1|')).length, 6); assert.deepEqual(K.filter(k => k.startsWith('man|2026-12-31|T3|C1')), ['man|2026-12-31|T3|C1|antes', 'man|2026-12-31|T3|C1|depois'], 'virada do ano: dia do início');
  assert.deepEqual(K.filter(k => k.includes('|B1|') && k.endsWith('depois')), [], 'resolvido antes do segundo'); assert.deepEqual(K.filter(k => k.includes('|C2|') && k.endsWith('depois')), []);
});

test('3º turno: dia do início na virada do mês e do ano, com as duas rotinas da noite e jornada que muda de vigência', () => {
  for (const [d, seg] of [['2026-12-31', '2027-01-01'], ['2027-02-28', '2027-03-01'], ['2026-12-23', '2026-12-24']]) {
    const R = novo(L(seg + 'T05:00'), T3); R.rot('C1', d); R.rot('C1', seg, { _criadaEm: seg + 'T01:00' }); R.rot('C1', seg, { _criadaEm: seg + 'T06:10' }); R.at('C1', d + 'T23:40'); R.at('C1', d + 'T05:00');
    assert.equal(R.roda(L(seg + 'T05:20')).motivo, 'fora-de-hora'); R.roda(L(seg + 'T05:30')); R.roda(L(seg + 'T05:40'));
    assert.deepEqual(R.enviados().map(m => [m.k, m.dados]), [['man|' + d + '|T3|C1|antes', { h: 'antes', fechar: 1, rotina: 2 }]]); assert.equal(R.enviados()[0].rota, 'man');
  }
  const V = { ...T3, config: { jornadas: [jor('T3', '23:00', '06:00', { ate: '2026-12-31' }), jor('T3', '22:00', '05:00', { de: '2027-01-01' })] } }, R = novo(L('2027-01-01T00:00'), V); R.at('C1', '2026-12-31T23:30');
  R.roda(L('2027-01-01T04:40')); assert.deepEqual(chaves(R), [], 'a noite que começou em 31/12 segue a vigência antiga'); R.roda(L('2027-01-01T05:30')); assert.deepEqual(chaves(R), ['man|2026-12-31|T3|C1|antes']);
  R.at('C1', '2027-01-01T22:30'); R.roda(L('2027-01-02T04:30')); assert.equal(chaves(R)[1], 'man|2027-01-01|T3|C1|antes');
});

test('texto: sem número quando o dado é incompleto, e nunca zero', () => {
  const em = L('2026-12-24T14:00'), caso = faz => { const R = novo(em - 60 * MIN, { gente: [['A1', 'T1']] }); faz(R); const r = R.roda(em); return R.enviados().length ? R.enviados()[0].dados : r.motivo; };
  assert.equal(caso(() => {}), 'nada', 'nenhum sinal do técnico: não envia'); assert.equal(caso(R => R.contato('A1', 0)), 'nada'); assert.equal(caso(R => R.contato('A1', 2)), null, 'genérico');
  assert.equal(caso(R => { R.contato('A1', 0); R.contato('A1', 1, 'ap-2'); }), null, 'soma os aparelhos'); assert.deepEqual(caso(R => R.at('A1', '2026-12-24T09:00')), { h: 'antes', fechar: 1 });
  assert.equal(caso(R => { R.at('A1', '2026-12-24T09:00'); R.contato('A1', 1); }), null, 'o celular ainda tem item por enviar: a conta do Drive não está completa');
  assert.equal(caso(R => R.at('A1', '', { sit: 'pendente' }, '2026-12-24')), null, 'item sem hora: não dá para dizer de que turno é');
  assert.deepEqual(caso(R => { R.at('A1', '2026-12-24T09:00', { fim: '2026-12-24T10:00' }); R.rot('A1', '2026-12-24'); }), { h: 'antes', falta: 1, rotina: 1 });
  assert.deepEqual(caso(R => R.at('A1', '2026-12-24T12:00:00.000Z', {}, '2026-12-24')), { h: 'antes', fechar: 1 }, 'hora com fuso vira a da planta');
  for (const x of [{ sit: 'pendente', motivoPend: 'peca' }, { _continua: { dia: '2026-12-24', turno: 'T1', motivo: 'peca' } }, { fim: '2026-12-24T10:00', ok: true }]) assert.equal(caso(R => R.at('A1', '2026-12-24T09:00', x)), 'nada', JSON.stringify(x));
  assert.equal(caso(R => R.rot('A1', '2026-12-24', { l: [] })), 'nada', 'rotina sem atividade'); assert.equal(caso(R => R.rot('A1', '2026-12-24', { fechada: true })), 'nada'); assert.equal(caso(R => R.at('A9', '2026-12-24T09:00')), 'nada', 'de outra pessoa'); assert.equal(caso(R => R.at('', '2026-12-24T09:00')), 'nada', 'sem ID');
  const V = novo(L('2026-12-24T03:00'), { gente: [['A1', 'T1']] }); V.contato('A1', 3); V.roda(em); assert.deepEqual(chaves(V), [], 'contato de antes do turno não vale');
  const W = novo(L('2026-12-24T03:00'), { gente: [['A1', 'T1']] }); W.contato('A1', 3, 'ap-velho'); W.sim.agora = em - 60 * MIN; W.contato('A1', 0); W.at('A1', '2026-12-24T09:00'); W.roda(em); assert.deepEqual(W.enviados().map(m => m.dados), [{ h: 'antes', fechar: 1 }], 'aparelho calado neste turno não entra na soma');
});

test('cada horário tem o próprio liga e desliga e os próprios minutos; sem inscrição ou sem turno ninguém recebe', () => {
  const dia = (config, x) => { const R = novo(L('2026-12-24T12:00'), { gente: [['A1', 'T1']], config, ...x }); R.at('A1', '2026-12-24T09:00'); const q = []; for (let t = L('2026-12-24T12:00'); t < L('2026-12-24T18:00'); t += 10 * MIN) { const n = R.enviados().length; R.roda(t); if (R.enviados().length > n) q.push(local(t).slice(11) + ' ' + R.enviados()[n].dados.h); } return q; };
  assert.deepEqual(dia({}), ['14:00 antes', '15:30 depois']); assert.deepEqual(dia({ ev: { man: { antes: false } } }), ['15:30 depois']); assert.deepEqual(dia({ ev: { man: { depois: false } } }), ['14:00 antes']); assert.deepEqual(dia({ ev: { man: { on: false } } }), []);
  assert.deepEqual(dia({ ev: { man: { antesMin: 120, depoisMin: 120 } } }), ['12:30 antes', '16:30 depois']); assert.deepEqual(dia({}, { inscritos: [] }), []); assert.deepEqual(dia({}, { inscritos: ['Z9'] }), []); assert.deepEqual(dia({}, { gente: [['A1', '']], inscritos: ['A1'] }), []); assert.deepEqual(dia({ jornadas: [] }), []);
});

test('queda depois de marcar "tentando" perde o aviso e não repete; queda ao gravar a fila não envia e tenta de novo', () => {
  const t = L('2026-12-24T14:00'), R = novo(t, { gente: [['A1', 'T1']] }); R.at('A1', '2026-12-24T09:00'); R.sim.envia = () => { throw new Error('queda em https://fcm.googleapis.com/fcm/send/ficticio'); };
  R.roda(); assert.equal(R.enviados().length, 1); assert.equal(Object.values(R.envio('2026-12-24').itens)[0].estado, 'tentando'); assert.ok(R.sim.registros.every(x => !x.includes('https')));
  R.sim.envia = ok; R.roda(t + 10 * MIN); R.roda(t + 20 * MIN); assert.equal(R.enviados().length, 1); assert.deepEqual(R.novas('A1').map(m => m.k), ['man|2026-12-24|T1|A1|antes'], 'o celular ainda vê a mensagem');
  const G = novo(t, { gente: [['A1', 'T1']] }); G.at('A1', '2026-12-24T09:00'); G.sim.falha = () => { throw new Error('Drive fora'); }; assert.equal(G.roda().motivo, 'falha'); assert.equal(G.enviados().length, 0, 'sem marca gravada, nada sai'); G.sim.falha = null; G.roda(t + 10 * MIN); assert.equal(G.enviados().length, 1);
  const F = novo(t, { gente: [['A1', 'T1']] }); F.at('A1', '2026-12-24T09:00'); F.sim.envia = m => { F.sim.falha = () => { throw new Error('Drive fora'); }; return ok(m); }; F.roda(); F.sim.falha = null; F.roda(t + 10 * MIN); assert.equal(F.enviados().length, 1, 'queda ao anotar o resultado');
});

test('resultado: 2xx fica enviado; o resto, ou resposta que falta, fica falhou sem nova tentativa', () => {
  for (const [res, estado, causa] of [[{ status: 201 }, 'enviado'], [{ status: 429 }, 'falhou', 'limite'], [{ status: 500 }, 'falhou', 'servico'], [undefined, 'falhou', 'rede'], [{}, 'falhou', 'rede']]) {
    const t = L('2026-12-24T14:00'), R = novo(t, { gente: [['A1', 'T1']] }); R.at('A1', '2026-12-24T09:00'); R.sim.envia = m => ({ [m[0].k]: res }); R.roda(); R.roda(t + 10 * MIN); assert.equal(R.enviados().length, 1);
    const x = Object.values(R.envio('2026-12-24').itens)[0]; assert.deepEqual(x, { ev: 'man', porId: 'A1', dados: { h: 'antes', fechar: 1 }, rota: 'man', estado, em: iso(t), ...(causa ? { causa } : {}) });
  }
});

test('duas rodadas intercaladas em qualquer ponto: uma chave, um envio, e a trava livre durante o envio', () => {
  const t = L('2026-12-24T14:00'); let pontos = 0;
  for (let n = 1; ; n++) {   // a segunda rodada entra inteira logo antes da n-ésima leitura da primeira, menos dentro da trava
    const R = novo(t, { gente: TODOS.slice(0, 2) }); R.at('A1', '2026-12-24T09:00'); R.at('A2', '2026-12-24T09:00'); let i = 0, entrou = false; R.sim.leitura = () => { if (++i === n && !R.sim.presa()) { R.sim.leitura = null; entrou = true; R.ctx.avisosRodada(); } };
    R.roda(); assert.deepEqual(chaves(R).sort(), ['man|2026-12-24|T1|A1|antes', 'man|2026-12-24|T1|A2|antes'], 'ponto ' + n); if (entrou) pontos++; if (i < n) break;
  }
  assert.ok(pontos > 8, pontos + ' pontos'); const R = novo(t, { gente: TODOS.slice(0, 2) }); R.at('A1', '2026-12-24T09:00'); let dentro = false; R.sim.envia = m => { if (!dentro) { dentro = true; R.ctx.avisosRodada(); } return ok(m); }; R.roda();
  assert.equal(R.enviados().length, 1); assert.ok(dentro); assert.ok(R.sim.envios.every(e => !e.comTrava)); assert.equal(R.sim.presa(), false);
});

test('trava ocupada: sai sem erro, sem registro e sem envio; a próxima envia', () => {
  const t = L('2026-12-24T14:00'), R = novo(t, { gente: [['A1', 'T1']] }); R.at('A1', '2026-12-24T09:00'); R.sim.travaOcupada = true; assert.equal(R.roda().motivo, 'ocupado'); assert.deepEqual(R.sim.registros, []); assert.equal(R.enviados().length, 0);
  R.sim.travaOcupada = false; R.roda(t + 10 * MIN); assert.equal(R.enviados().length, 1);
});

test('arquivo ilegível: não envia e não recria', () => {
  const t = L('2026-12-24T14:00');
  for (const arq of ['Checklist/avisos.json', 'Checklist/cadastro.json', AV + 'inscricoes.json', AV + 'contatos.json', AV + 'envios-2026-12-24.json', AV + 'envios-2026-12-23.json', EQ + '2026-12-24.json']) for (const c of ['', '{', '{"a":"outro"}']) {
    const R = novo(t, { gente: [['A1', 'T1']] }); R.contato('A1', 0); R.at('A1', '2026-12-24T09:00'); if (/envios/.test(arq)) R.pasta('Checklist/avisos').createFile(arq.split('/').pop(), c); const f = R.arquivo(arq); f.c = c; const n = R.sim.gravacoes.length;
    assert.equal(R.roda().motivo, 'ilegivel', arq + ' ' + c); assert.equal(R.enviados().length, 0); assert.equal(f.c, c); assert.equal(R.sim.gravacoes.length, n);
  }
  const R = novo(t, { config: null }); R.at('A1', '2026-12-24T09:00'); assert.equal(R.roda().motivo, 'sem-config'); assert.equal(R.enviados().length, 0); assert.deepEqual(R.sim.registros, [], 'ainda não publicado: em silêncio'); assert.equal(R.ctx.PropertiesService.getScriptProperties().getProperty('AVISO_ESTADO'), null);
});

test('perto da meia-noite (UTC e da planta) o envio e o avisoNovos usam o mesmo dia, e a chave não repete no arquivo seguinte', () => {
  const x = (fim, jorn) => ({ gente: [['A1', 'T1']], config: { jornadas: [jor('T1', '12:00', fim)], ...jorn } });
  // 23:50 UTC = 20:50 na planta; a rodada seguinte já é do outro dia UTC
  const R = novo(L('2026-12-24T20:00'), x('21:10')); R.at('A1', '2026-12-24T13:00'); R.roda(L('2026-12-24T20:50')); const k = 'man|2026-12-24|T1|A1|antes'; assert.deepEqual(Object.keys(R.envio('2026-12-24').itens), [k]); assert.deepEqual(R.novas('A1').map(m => m.k), [k]);
  R.roda(L('2026-12-24T21:00')); R.roda(L('2026-12-24T21:10')); assert.equal(R.enviados().length, 1); assert.equal(R.envio('2026-12-25'), null); assert.deepEqual(R.novas('A1').map(m => m.k), [k]); R.sim.agora = L('2026-12-25T20:50'); assert.equal(R.novas('A1').length, 1); R.sim.agora += 1; assert.equal(R.novas('A1').length, 0, '24 h');
  // o envio atravessa a meia-noite UTC: a marca e o resultado ficam no arquivo do dia em que entrou na fila
  const M = novo(L('2026-12-24T20:00'), x('21:10')); M.at('A1', '2026-12-24T13:00'); M.sim.envia = m => { M.sim.agora = L('2026-12-24T21:00') + 5; return ok(m); }; M.roda(L('2026-12-24T21:00') - 1000); assert.equal(M.envio('2026-12-24').itens[k].estado, 'enviado'); assert.equal(M.envio('2026-12-25'), null); assert.equal(M.novas('A1').length, 1); M.roda(L('2026-12-24T21:10')); assert.equal(M.enviados().length, 1);
  // meia-noite da planta = 03:00 UTC
  const N = novo(L('2026-12-24T22:00'), x('00:10')); N.at('A1', '2026-12-24T13:00'); N.roda(L('2026-12-24T23:50')); N.roda(L('2026-12-25T00:00')); N.roda(L('2026-12-25T00:10')); assert.deepEqual(chaves(N), [k]); assert.deepEqual(N.novas('A1').map(m => m.k), [k]); assert.ok(N.envio('2026-12-25')); N.roda(L('2026-12-25T01:10')); assert.equal(chaves(N)[1], 'man|2026-12-24|T1|A1|depois');
});

test('limpeza: só envios-<dia>.json com mais de 7 dias, uma vez por dia mesmo sem aviso novo, e em pararAvisos; falha nela não segura nada', () => {
  const t = L('2026-12-24T14:00'), dir = 'Checklist/avisos', suja = R => { const p = R.pasta(dir); for (const n of ['envios-2026-12-16.json', 'envios-2026-12-17.json', 'envios-2020-01-01.json', 'envios-2020-01-01 (1).json', 'envios-2020-01-01.json.bak', 'xenvios-2020-01-01.json', 'envios-antigo.json', 'envios-2020.json']) p.createFile(n, '{}'); p.createFolder('envios-2020-01-01.json'); return R; };
  const prepara = () => { const R = novo(t, { gente: [['A1', 'T1']] }); R.at('A1', '2026-12-24T09:00'); return suja(R); }, lixo = R => R.pasta(dir).arquivos.filter(a => a.lixo).map(a => a.nome).sort(), velhos = ['envios-2020-01-01.json', 'envios-2026-12-16.json'];
  const R = prepara(); R.roda(); assert.deepEqual(lixo(R), velhos); assert.equal(R.enviados().length, 1); assert.ok(R.sim.gravacoes.filter(g => g.op === 'setTrashed').every(g => g.comTrava)); assert.ok(R.arquivo(AV + 'inscricoes.json'));
  R.pasta(dir).createFile('envios-2020-01-02.json', '{}'); R.roda(L('2026-12-24T15:30')); assert.equal(R.enviados().length, 2); assert.equal(lixo(R).length, 2, 'uma vez por dia'); R.roda(L('2026-12-25T03:00')); assert.equal(R.enviados().length, 2); assert.deepEqual(lixo(R), ['envios-2020-01-01.json', 'envios-2020-01-02.json', 'envios-2026-12-16.json', 'envios-2026-12-17.json'], 'no dia seguinte, sem aviso nenhum');
  for (const x of [{ config: null }, { inscritos: [] }, {}]) { const V = novo(L('2026-12-24T03:00'), { gente: [['A1', 'T1']], ...x }); V.contato('A1', 0); suja(V); V.roda(); assert.deepEqual(lixo(V), velhos); }
  const F = prepara(); F.sim.falha = op => { if (op === 'setTrashed') throw new Error('sem permissão'); }; F.roda(); assert.equal(F.enviados().length, 1);
  const O = prepara(); O.sim.travaOcupada = true; O.roda(L('2026-12-24T03:00')); assert.equal(lixo(O).length, 0); O.sim.travaOcupada = false; O.roda(L('2026-12-24T03:10')); assert.deepEqual(lixo(O), velhos, 'ocupada não gasta a vez do dia');
  const S = prepara(); S.ctx.ScriptApp.newTrigger('avisosRodada').timeBased().everyMinutes(10).create(); S.ctx.pararAvisos(); assert.deepEqual(lixo(S), velhos); assert.equal(S.sim.acionadores.length, 0); const E = prepara(); E.ctx.ScriptApp.newTrigger('avisosRodada').timeBased().everyMinutes(10).create(); E.sim.falhaLixeira = () => { throw new Error('Drive fora'); }; E.ctx.pararAvisos(); assert.equal(E.sim.acionadores.length, 0, 'para mesmo com o Drive fora');
});

test('"antes" com poucos minutos: a janela externa abre no mínimo 20 min antes do fim, em qualquer minuto do acionador', () => {
  for (const antesMin of [5, 8, 10, 19, 20, 30]) for (let m = 0; m < 10; m++) {
    const R = novo(L('2026-12-24T13:00'), { gente: [['A1', 'T1']], config: { ev: { man: { antesMin, depois: false } } } }), q = []; R.at('A1', '2026-12-24T09:00'); for (let t = L('2026-12-24T13:00') + m * MIN; t < L('2026-12-24T16:00'); t += 10 * MIN) { const n = R.enviados().length; R.roda(t); if (R.enviados().length > n) q.push(t); }
    assert.equal(q.length, 1, antesMin + ' min, defasagem ' + m); const f = (L('2026-12-24T14:30') - q[0]) / MIN; assert.ok(f <= Math.max(20, antesMin) && f > Math.max(20, antesMin) - 10, f + ' min antes');
  }
  const R = novo(L('2026-12-24T14:05'), { gente: [['A1', 'T1']], config: { ev: { man: { antesMin: 5 } } } }); assert.equal(R.ctx.contratoAvisos().horarios({ ini: '2026-12-24T06:00', fim: '2026-12-24T14:30' }, { antesMin: 5 })[0].de, '2026-12-24T14:25', 'a regra comum, que o app usa, não muda');
});

test('atendimento repetido em dois dias do resumo: vale o de maior _em, em qualquer ordem', () => {
  const t = L('2026-12-25T05:30'), velho = '2026-12-25T01:00:00.000Z', novoEm = '2026-12-25T06:00:00.000Z';
  for (const [d1, d2] of [['2026-12-24', '2026-12-25'], ['2026-12-25', '2026-12-24']]) for (const fechou of [true, false]) {
    const R = novo(t, T3), p = R.raiz.createFolder('Gestao').createFolder('equipe'), x = (fim, _em) => ({ id: 'a1', tecId: 'C1', ini: '2026-12-24T23:30', fim, sit: 'concluida', _em }), dia = (d, y) => p.createFile(d + '.json', JSON.stringify({ a: 'linha-equipe-dia', v: 1, dia: d, rev: 1, mt: [], mm: [y], rt: [] }));
    dia(d1, x(fechou ? '' : '2026-12-25T02:00', velho)); dia(d2, x(fechou ? '2026-12-25T02:00' : '', novoEm)); R.roda(); assert.equal(R.enviados().length, fechou ? 0 : 1); if (!fechou) assert.equal(R.enviados()[0].dados.fechar, 1);
  }
});

test('turno que começa entre 00:00 e 02:00: conta o que abriu nas 2 h antes, ainda no dia anterior; item sem hora segue no texto genérico', () => {
  const C = { gente: [['C1', 'T3']], config: { jornadas: [jor('T3', '00:30', '08:30')] } }, roda = faz => { const R = novo(L('2026-12-31T22:00'), C); faz(R); R.roda(L('2027-01-01T08:00')); return R.enviados().map(m => [m.k, m.dados]); }, k = 'man|2027-01-01|T3|C1|antes';
  assert.deepEqual(roda(R => R.at('C1', '2026-12-31T22:45')), [[k, { h: 'antes', fechar: 1 }]]); assert.deepEqual(roda(R => { R.at('C1', '2026-12-31T22:45'); R.at('C1', '2027-01-01T01:00'); }), [[k, { h: 'antes', fechar: 2 }]]); assert.deepEqual(roda(R => R.at('C1', '2026-12-31T22:15')), [], 'antes da folga é do turno anterior');
  assert.deepEqual(roda(R => R.at('C1', '', { sit: 'pendente' }, '2027-01-01')), [[k, null]]);
});

test('arquivo ilegível ou que falta deixa rastro sem dado pessoal, e prepararAvisos mostra até ele voltar', () => {
  const t = L('2026-12-24T14:00');
  for (const [arq, texto] of [['Checklist/avisos.json', '{'], ['Checklist/cadastro.json', '{'], [AV + 'inscricoes.json', '{'], [AV + 'contatos.json', '{'], [AV + 'envios-2026-12-24.json', '{'], [EQ + '2026-12-24.json', '{'], ['Checklist/cadastro.json', null]]) {
    const R = novo(t, { gente: [['A1', 'T1']] }), nome = arq.split('/').pop(), mostra = () => { const n = R.sim.registros.length; R.ctx.prepararAvisos(); return R.sim.registros.slice(n).join('\n'); }; R.contato('A1', 0); R.at('A1', '2026-12-24T09:00'); if (/envios/.test(arq)) R.pasta('Checklist/avisos').createFile(nome, ''); const f = R.arquivo(arq), bom = /envios/.test(arq) ? '{"a":"linha-avisos-envios","itens":{}}' : f.c;
    if (texto == null) f.lixo = true; else f.c = texto; const r = R.roda(); assert.equal(R.enviados().length, 0); assert.ok(R.sim.registros.some(x => x.includes(nome)), arq); assert.ok(!R.sim.registros.join().includes('A1')); assert.ok(!['nada', 'fora-de-hora'].includes(r.motivo)); assert.match(mostra(), new RegExp('Atenção.*' + nome.replace(/[.]/g, '[.]')));
    if (!/avisos.json/.test(arq)) { R.roda(L('2026-12-24T17:00')); assert.match(mostra(), /Atenção/, 'fora de hora ninguém conferiu o arquivo'); }
    f.lixo = false; f.c = bom; R.roda(L('2026-12-24T14:10')); assert.equal(R.enviados().length, 1, arq); assert.doesNotMatch(mostra(), /Atenção/, arq);
  }
});

test('avisoFila e avisoDespacha: chave repetida não entra; o que sobrou na fila sai na rodada seguinte ou se perde depois de 1 h', () => {
  const t = L('2026-12-24T09:00'), m = (k, x) => ({ k, ev: 'chkEnviado', porId: 'A1', dados: { id: 'chk-1' }, rota: 'chk', ...x }), R = novo(t), c = () => ({ agora: iso(R.sim.agora), raiz: R.raiz, trava: R.ctx.LockService.getScriptLock(), par: R.ctx.avPar(R.ctx.PropertiesService.getScriptProperties().getProperties()) });
  assert.equal(R.ctx.avisoFila(c(), [m('k1'), m('k2'), m('k1')]).novos, 2); assert.equal(R.ctx.avisoFila(c(), [m('k1')]).novos, 0); assert.deepEqual(R.novas('A1'), [], 'na fila ainda não aparece'); assert.equal(R.enviados().length, 0);
  R.roda(t + 10 * MIN); assert.deepEqual(chaves(R), ['k1', 'k2'], 'fora da hora dos turnos também'); R.roda(t + 20 * MIN); assert.equal(R.enviados().length, 2);
  R.ctx.avisoFila(c(), [m('k3')]); R.roda(t + 90 * MIN); assert.equal(R.enviados().length, 2); R.ctx.avisoDespacha(c(), []); assert.equal(R.enviados().length, 2); assert.equal(R.envio('2026-12-24').itens.k3.estado, 'falhou'); for (const k of ['__proto__', 'constructor']) assert.equal(R.ctx.avisoFila(c(), [m(k)]).novos, k === 'constructor' ? 1 : 0);
  R.sim.cache.clear(); R.ctx.avisoDespacha(c(), [m('k4')]); assert.deepEqual(chaves(R).slice(2).sort(), ['constructor', 'k4']);
  R.ctx.avisoFila(c(), [m('k5')]); R.sim.cache.clear(); R.roda(); assert.equal(chaves(R).at(-1), 'k5', 'a marca da fila não depende do cache'); const n = R.sim.uso.trava; R.roda(); assert.equal(R.sim.uso.trava, n, 'fila vazia: a marca saiu');
});

test('custo: leituras do Drive por rodada', () => {
  const t = L('2026-12-24T10:00'), R = novo(t, { gente: [['A1', 'T1'], ['A2', 'T1']] }); R.contato('A2', 0); R.at('A1', '2026-12-24T09:00'); const mede = q => { const n = R.sim.uso.drive, p = R.sim.uso.trava, vi = []; R.sim.leitura = (o, nome) => vi.push(nome); R.roda(q); R.sim.leitura = null; return { n: R.sim.uso.drive - n, trava: R.sim.uso.trava - p, vi }; };
  const primeira = mede(t); assert.ok(primeira.n <= 21 && primeira.trava === 1, 'a primeira do dia limpa: ' + primeira.n);
  const parada = mede(t); assert.deepEqual(parada, { n: 10, trava: 0, vi: ['', 'raiz', 'Checklist', 'Checklist', 'avisos.json', 'avisos.json', 'avisos.json', 'Checklist', 'Checklist', 'turno'] }); assert.equal(mede(L('2026-12-24T14:00')).vi.includes('2026-12-24.json'), true);
  const feito = mede(L('2026-12-24T14:10')); assert.ok(feito.n <= 36, 'uma pessoa já avisada e outra sem nada aberto: ' + feito.n); assert.equal(feito.trava, 0);
  const D = []; for (let q = L('2026-12-25T00:00'); q < L('2026-12-26T00:00'); q += 10 * MIN) D.push(mede(q).n); assert.equal(D.length, 144); assert.ok(D.filter(n => n === 10).length >= 119 && Math.max(...D) <= 36 && D.reduce((a, b) => a + b) <= 1882, 'um dia sem nada para enviar: ' + D.join());
  const S = novo(t, { inscritos: [] }); S.at('A1', '2026-12-24T09:00'); S.roda(L('2026-12-24T09:30')); const n = S.sim.uso.drive; assert.equal(S.roda(L('2026-12-24T14:00')).motivo, 'sem-inscricao'); assert.ok(S.sim.uso.drive - n <= 15);
});

test('prepararAvisos cria um acionador só, de 10 min; pararAvisos tira só o dele; nada sensível no registro', () => {
  const R = receptor({ TOKEN: 'grava-ficticio', PASTA_ID: 'pasta-ficticia', AVISO_SITE: 'https://exemplo.invalid/ficticio/' }, { agora: L('2026-12-24T10:00') }), nomes = () => R.sim.acionadores.map(a => a.getHandlerFunction() + ' ' + a.min); R.ctx.ScriptApp.newTrigger('outra').timeBased().everyMinutes(5).create();
  R.ctx.prepararAvisos(); R.ctx.prepararAvisos(); assert.deepEqual(nomes(), ['outra 5', 'avisosRodada 10']); R.ctx.ScriptApp.newTrigger('avisosRodada').timeBased().everyMinutes(10).create(); R.ctx.prepararAvisos(); assert.equal(nomes().length, 2, 'acionador em dobro é tirado');
  assert.ok(R.sim.registros.length); assert.ok(R.sim.registros.every(x => !/ficticia|ficticio/.test(x)), R.sim.registros.join('\n')); R.ctx.pararAvisos(); R.ctx.pararAvisos(); assert.deepEqual(nomes(), ['outra 5']);
  const S = receptor({ TOKEN: 'grava' }, { agora: 0 }); assert.throws(() => S.ctx.prepararAvisos(), /PASTA_ID/); assert.equal(S.sim.acionadores.length, 0); assert.equal(S.ctx.avisosRodada().motivo, 'config');
  assert.deepEqual(['avisosRodada', 'prepararAvisos', 'pararAvisos'].map(acao => R.post({ token: 'grava-ficticio', acao }).ok), [false, false, false]);
});
