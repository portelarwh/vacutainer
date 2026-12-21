// Gerador da simulação (docs/auditoria/ROTEIRO-AGENTES.md): cria pessoas fictícias, a agenda de cada uma e o gabarito.
// Função pura: não abre navegador, não lê nem grava base. Mesma semente e mesmo cadastro = mesmo resultado.
// O gabarito sai da agenda e das regras escritas aqui, nunca da tela nem do código do app.
//   gerar({ semente, pessoas, dia, cad }) -> { semente, dia, pessoas, agenda, gabarito }
//   cad = { turnos:[{c,i,f}], cats:[{c}], maqs:[{c,n}], modos:[{c,n}], motivos:[{c,n,cat}] }

const NOMES = ['Alfa', 'Beta', 'Gama', 'Delta', 'Épsilon', 'Zeta', 'Eta', 'Teta', 'Iota', 'Kapa'];

/** Sorteio com semente (mulberry32). */
function sorteio(semente) {
  let a = semente >>> 0;
  const n = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = (min, max) => min + Math.floor(n() * (max - min + 1));
  const um = L => L[int(0, L.length - 1)];
  const embaralha = L => { const r = L.slice(); for (let i = r.length - 1; i > 0; i--) { const j = int(0, i); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  return { int, um, embaralha };
}

// Cada jeito aparece ao menos uma vez a cada 10 pessoas; a semente decide quem recebe qual.
const PERFIS = {
  operador: ['envio em dobro e hora vazia', 'texto no lugar de número', 'esqueceu de fechar o turno'],
  tecnico: ['certo', 'mesma máquina e hora de outro técnico', 'esqueceu o modo de falha', 'atravessa a meia-noite', 'sem internet e envio em dobro'],
  rotina: ['tentou sem informar a hora'],
  lider: ['confere os totais'],
};
const TELAS = [{ nome: 'Pixel 7', largura: 412, altura: 839 }, { nome: 'celular estreito', largura: 320, altura: 568 }];

const mais = (dia, n) => new Date(Date.parse(dia + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const min = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
const hm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const instante = (dia, m) => mais(dia, Math.floor(m / 1440)) + 'T' + hm(m);

function criarPessoas(S, blocos) {
  const P = [];
  for (let b = 0; b < blocos; b++) for (const [perfil, jeitos] of Object.entries(PERFIS))
    for (const jeito of S.embaralha(jeitos)) {
      const i = P.length;
      P.push({ id: 'SIM' + String(i + 1).padStart(3, '0'), nome: `${NOMES[i % 10]} ${i + 1} (SIMULADO)`, perfil, jeito, tela: TELAS[i % 2] });
    }
  return P;
}

function turnoOperador(S, cad, p, dia, turno, k) {
  const ini = min(turno.i), dobro = p.jeito.startsWith('envio em dobro'), texto = p.jeito.startsWith('texto'), aberto = p.jeito.startsWith('esqueceu');
  const inicio = h => h === 0 ? ini : (Math.floor(ini / 60) + h) * 60;   // a grade vai de hora cheia em hora cheia (14:30, 15:00, 16:00...)
  const horas = Array.from({ length: 6 }, (_, h) => ({ de: hm(inicio(h)), tentativas: [], valor: Math.round(S.int(28, 52) * (inicio(h + 1) - inicio(h)) / 60) }));
  if (dobro) horas[S.int(1, 4)].valor = null;
  const errada = texto ? S.int(0, 5) : -1;
  if (texto) horas[errada].tentativas = ['1.000', '-5', 'quarenta'];
  const mot = S.um(cad.motivos), maq = S.um(cad.maqs), cheia = horas.findIndex(h => h.valor != null);
  const parada = { hora: horas[cheia].de, min: S.int(5, 25), motivo: mot.c, motivoNome: mot.n, categoria: mot.cat, maq: maq.c, maqNome: maq.n, obs: `parada ${p.id}` };
  let dur = min(turno.f) - ini; if (dur <= 0) dur += 1440;
  return { id: `${p.id}-T1`, tipo: 'turno', pessoa: p.id, dia, turno: turno.c, quando: instante(dia, ini + dur - 10), cat: S.um(cad.cats).c, lote: String(7000000 + k), horas, parada, scrap: S.int(0, 300),
    fechar: !aberto, enviar: true, meio: 'arquivo', vezes: dobro ? 2 : 1, semInternet: false };
}

function atendimentosTecnico(S, cad, p, dia, comum, k) {
  return [0, 1].map(n => {
    const noite = n === 1 && p.jeito.startsWith('atravessa'), junto = n === 0 && (p.jeito === 'certo' || p.jeito.startsWith('mesma'));
    const maq = junto ? comum.maq : S.um(cad.maqs), modo = S.um(cad.modos);
    const ini = noite ? 23 * 60 + 40 : junto ? comum.ini : 7 * 60 + n * 240 + S.int(0, 90), dur = noite ? 45 : S.int(8, 95);
    const semModo = n === 1 && p.jeito.startsWith('esqueceu');
    return { id: `${p.id}-A${n + 1}`, tipo: 'atendimento', pessoa: p.id, ini: instante(dia, ini), dur, fim: instante(dia, ini + dur), maq: maq.c, modo: semModo ? '' : modo.c, natureza: S.um(['corretiva', 'emergencia']), parou: S.int(0, 1) === 1,
      sint: `sintoma ${p.id}-${n + 1}`, causa: `causa ${p.id}-${n + 1}`, acao: `ação ${p.id}-${n + 1}`, ordem: k * 2 + n,
      quando: instante(dia, Math.max(20 * 60, ini + dur + 5)), enviar: true, meio: n === 0 ? 'arquivo' : 'qr', vezes: p.jeito.startsWith('sem internet') ? 2 : 1, semInternet: p.jeito.startsWith('sem internet') };
  });
}

function rotinaDoDia(S, p, dia) {
  const cats = S.embaralha(['limpeza', 'oficina', 'treino']); let m = 7 * 60;
  const linhas = cats.map(cat => { const min = S.um([15, 30, 45, 60]), l = { cat, ini: hm(m), min, txt: `${cat} ${p.id}` }; m += min + 30; return l; });
  return { id: `${p.id}-R1`, tipo: 'rotina', pessoa: p.id, dia, quando: instante(dia, 16 * 60), linhas, semHoraAntes: true, enviar: true, meio: 'arquivo', vezes: 1, semInternet: false };
}

/** O que a plataforma deve ter no fim: só o que foi fechado e está completo, uma vez, com os valores de quem lançou. */
function corrigir(pessoas, agenda) {
  const P = new Map(pessoas.map(p => [p.id, p])), quem = a => ({ pessoa: a.pessoa, nome: P.get(a.pessoa).nome });
  const turnos = agenda.filter(a => a.tipo === 'turno'), ats = agenda.filter(a => a.tipo === 'atendimento'), rots = agenda.filter(a => a.tipo === 'rotina');
  const g = {
    producao: turnos.filter(a => a.fechar).map(a => ({ de: a.id, ...quem(a), dia: a.dia, turno: a.turno, cat: a.cat, horas: a.horas.map(h => ({ de: h.de, tubos: h.valor == null ? null : h.valor * 1000 })),
      parada: { hora: a.parada.hora, min: a.parada.min, motivo: a.parada.motivo, maq: a.parada.maq, obs: a.parada.obs }, scrap: a.scrap })),
    os: ats.filter(a => a.modo).map(a => ({ de: a.id, ...quem(a), eq: a.maq, ini: a.ini, fim: a.fim, min: a.dur, parou: a.parou, acao: a.acao })),
    rotinas: rots.map(a => ({ de: a.id, ...quem(a), dia: a.dia, linhas: a.linhas.map(l => ({ txt: l.txt, min: l.min })), min: a.linhas.reduce((s, l) => s + l.min, 0) })),
    naoChega: [...turnos.filter(a => !a.fechar).map(a => ({ de: a.id, motivo: 'turno aberto' })), ...ats.filter(a => !a.modo).map(a => ({ de: a.id, motivo: 'atendimento sem modo de falha' }))],
    recusas: [...turnos.map(a => ({ de: a.id, n: a.horas.reduce((s, h) => s + h.tentativas.length, 0) })), ...rots.map(a => ({ de: a.id, n: a.semHoraAntes ? 1 : 0 }))].filter(x => x.n),
  };
  const soma = (L, f) => L.reduce((s, x) => s + f(x), 0);
  g.totais = { turnos: g.producao.length, tubos: soma(g.producao, t => soma(t.horas, h => h.tubos || 0)), horasVazias: soma(g.producao, t => t.horas.filter(h => h.tubos == null).length), paradaMin: soma(g.producao, t => t.parada.min),
    scrap: soma(g.producao, t => t.scrap), os: g.os.length, osMin: soma(g.os, o => o.min), rotinas: g.rotinas.length, rotinaMin: soma(g.rotinas, r => r.min) };
  return g;
}

function gerar({ semente = 20261221, pessoas = 10, dia = '2026-12-07', cad }) {
  if (!Number.isInteger(pessoas) || pessoas < 10 || pessoas % 10) throw new Error('pessoas: use 10, 20, 30...');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) throw new Error('dia: use AAAA-MM-DD');
  for (const k of ['turnos', 'cats', 'maqs', 'modos', 'motivos']) if (!cad || !Array.isArray(cad[k]) || !cad[k].length) throw new Error('cadastro sem ' + k);
  if (cad.turnos.length < 3) throw new Error('cadastro com menos de 3 turnos');
  const S = sorteio(semente), P = criarPessoas(S, pessoas / 10), agenda = [], ops = P.filter(p => p.perfil === 'operador'), tecs = P.filter(p => p.perfil === 'tecnico');
  ops.forEach((p, k) => agenda.push(turnoOperador(S, cad, p, mais(dia, -Math.floor(k / 3)), cad.turnos[k % 3], k)));   // um operador por turno e dia: sem disputa pelo mesmo turno
  for (let b = 0; b < tecs.length; b += 5) { const comum = { maq: S.um(cad.maqs), ini: 13 * 60 + S.int(0, 60) }; tecs.slice(b, b + 5).forEach((p, k) => agenda.push(...atendimentosTecnico(S, cad, p, dia, comum, b + k))); }
  P.filter(p => p.perfil === 'rotina').forEach(p => agenda.push(rotinaDoDia(S, p, dia)));
  return { semente, dia, pessoas: P, agenda, gabarito: corrigir(P, agenda) };
}

module.exports = { gerar, sorteio, PERFIS };
