// Lado da plataforma na simulação: cadastro com as pessoas simuladas, Linha.html, caixa da Importação via celular, gravação e leitura do que ficou.
const INICIO = '<textarea data-vac-source="dados/cenario" spellcheck="false">';
const trecho = html => { const i = html.indexOf(INICIO) + INICIO.length, f = html.indexOf('</textarea>', i); if (i < INICIO.length || f < 0) throw new Error('dados/cenario não encontrado'); return [i, f]; };
const cenario = html => { const [i, f] = trecho(html); return JSON.parse(html.slice(i, f).replace(/&lt;/g, '<').replace(/&amp;/g, '&')); };
// a demonstração não traz modos de falha; sem eles todo atendimento dependeria da validação do ADM
const MODOS = [['MF01', 'Desgaste'], ['MF02', 'Ruptura'], ['MF03', 'Folga']].map(([codigo, nome]) => ({ codigo, nome: nome + ' (SIMULADO)', ativo: true }));
const ativos = L => L.filter(x => x.ativo !== false);

/** Só o que o gerador precisa do cadastro da demonstração, na vigência do dia simulado. */
function cadastroDe(html) {
  const c = cenario(html).bases.cad, volta = h => { const [a, b] = h.split(':').map(Number); return String(a % 24).padStart(2, '0') + ':' + String(b).padStart(2, '0'); };
  return {
    turnos: ativos(c.turnos).map(t => { const v = t.vigencias.find(x => !x.ate) || t.vigencias.at(-1); return { c: t.codigo, i: volta(v.inicio), f: volta(v.fim) }; }),
    cats: ativos(c.catalogos).map(x => ({ c: x.codigo })), maqs: ativos(c.equipamentos).filter(x => x.tipo !== 'linha').map(x => ({ c: x.codigo, n: x.nome })),
    modos: ativos(c.modosFalha.length ? c.modosFalha : MODOS).map(x => ({ c: x.codigo, n: x.nome })), motivos: ativos(c.paradas).filter(x => !x.exigeCatalogoAnterior && !x.exigeCatalogoSeguinte).map(x => ({ c: x.codigo, n: x.nome, cat: x.categoria })),
  };
}

/** A demonstração servida ao teste, com as pessoas simuladas no cadastro (o arquivo do repositório não muda). */
function comPessoas(html, pessoas) {
  const [i, f] = trecho(html), d = cenario(html); if (!d.bases.cad.modosFalha.length) d.bases.cad.modosFalha.push(...MODOS);
  d.bases.cad.usuarios.push(...pessoas.map(p => ({ codigo: p.id, nome: p.nome, perfil: p.perfil === 'lider' ? 'LIDER' : 'OPER', area: p.perfil === 'operador' || p.perfil === 'lider' ? 'Produção' : 'Manutenção', turno: null, especialidade: null, email: null, paginaInicial: '(do perfil)', ativo: true })));
  return html.slice(0, i) + JSON.stringify(d).replace(/&/g, '&amp;').replace(/</g, '&lt;') + html.slice(f);
}

async function pagina(amb, quando) {
  const c = await amb.browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true });
  await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { amb.externos.push(r.request().url()); r.abort(); });
  const p = await c.newPage(); p.on('pageerror', e => amb.erros.push('plataforma: ' + e.message)); p.on('dialog', d => d.accept());
  await p.clock.setFixedTime(new Date(quando + ':00-03:00')); return p;
}
const quadro = async (p, nome) => (await p.locator(`iframe[title="Módulo ${nome}"]`).elementHandle({ timeout: 60000 })).contentFrame();

async function gerarLinha(amb, dia) {
  const p = await pagina(amb, dia + 'T05:00'); await p.goto(amb.base + '/?demo=1#/portal'); const f = await quadro(p, 'Administração');
  await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 60000 });
  await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#linhaGerar');
  const [d] = await Promise.all([p.waitForEvent('download'), f.click('#linhaGerar')]), app = require('fs').readFileSync(await d.path(), 'utf8');
  await p.context().close(); return app;
}

async function caixa(p) {
  await p.evaluate(() => { location.hash = '#/importacoes'; }); const card = p.locator('.import-row', { hasText: 'Importação via celular' });
  await card.waitFor(); await card.getByRole('button').click(); const adm = await quadro(p, 'Administração'); await adm.waitForSelector('#impCel', { timeout: 30000 }); return adm;
}

const lerProducao = f => f.evaluate(() => db().productionDays.filter(d => !d.deleted).flatMap(d => d.shifts.filter(s => !s.deleted && /\[Meu Turno /.test(s.note || '')).map(s => {
  const hm = m => String(Math.floor((((m % 1440) + 1440) % 1440) / 60)).padStart(2, '0') + ':' + String(((m % 60) + 60) % 60).padStart(2, '0'), cod = (L, id) => (L.find(x => x.id === id) || {}).code;
  const ivs = s.intervals.filter(i => !i.deleted).sort((a, b) => a.start - b.start), ids = new Set(ivs.map(i => i.id));
  return { ids: [...s.note.matchAll(/\[Meu Turno ([^\]]+)\]/g)].map(m => m[1]), pessoa: s.responsibleId, nome: s.responsible, dia: d.date, turno: s.snap.code, cat: cod(db().catalogs, s.initialCatalogId), horas: ivs.map(i => ({ de: hm(i.start), tubos: i.good ?? null })), scrap: s.scrap,
    paradas: (d.events || []).filter(e => !e.deleted && ids.has(e.intervalId)).map(e => ({ hora: hm(ivs.find(i => i.id === e.intervalId).start), min: +e.minutes, motivo: cod(db().downtimeCodes, e.codeId), maq: cod(db().machines, e.equipmentId), obs: e.note })) };
})));
const lerEquip = f => f.evaluate(() => ({
  os: Store.data.os.filter(o => o.origem && String(o.origem.ref).startsWith('celular:')).map(o => ({ id: o.origem.ref.slice(8), pessoa: o.responsavelId, nome: o.responsavel, eq: o.equipamento, ini: o.origem.dados.inicio, fim: o.origem.dados.fim, min: o.origem.dados.duracaoMin, parou: o.origem.dados.parouLinha, txt: JSON.stringify(o.apontamentos) })),
  rotinas: (Store.data.rotinas || []).map(r => ({ id: r.id, pessoa: r.tecId, nome: r.tec, dia: r.d, linhas: r.l.map(l => ({ txt: l.txt, min: l.min })), min: r.tot })),
}));

/** Recebe todos os envios (arquivo ou partes do QR), grava pela tela das páginas donas e devolve o que ficou, no formato do gabarito. */
async function receber(amb, S, pacotes, usos) {
  const de = new Map(usos.flatMap(u => Object.entries(u.ids).map(([a, id]) => [id, a]))), ag = new Map(S.agenda.map(a => [a.id, a]));
  const p = await pagina(amb, S.dia.slice(0, 10) + 'T23:59'); await p.clock.setFixedTime(new Date(Date.parse(S.dia + 'T12:00:00-03:00') + 864e5));
  await p.goto(amb.base + '/?demo=1'); await p.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
  let adm = await caixa(p); await adm.evaluate(() => localStorage.removeItem(vacCelCaixa.chave()));
  for (const x of pacotes) {
    if (x.partes) { await adm.evaluate(async L => { const e = {}; for (const t of L.slice().reverse()) vacQR.juntar(e, t); if (!vacQR.completo(e)) throw new Error('QR incompleto'); vacCelCaixa.receber(await vacQR.pacoteDe(e)); }, x.partes); continue; }
    await adm.evaluate(() => { ImpCel.msg = ''; const o = document.getElementById('icOk'); if (o) o.remove(); });
    await adm.setInputFiles('#icArq', { name: x.pessoa + '.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(x.arquivo)) }); await adm.waitForSelector('#icOk', { state: 'attached' });
  }
  await adm.evaluate(() => App.render());
  const naCaixa = await adm.evaluate(() => vacCelCaixa.lista().map(i => i.p.id));
  await adm.click('[data-impir="cel-oee"]'); const oee = await quadro(p, 'Produção'); await oee.waitForSelector('#cxTab', { timeout: 30000 });
  await oee.evaluate(() => db().downtimeCodes.forEach(c => { c.allowsManualDuration = true; }));   // o cadastro da demonstração não permite só a duração em todos os motivos; o celular lança assim (igual a imp-celular)
  await oee.click('#cxTodos'); await oee.waitForFunction(() => vacCelCaixa.lista('mt').every(i => i.st !== 'pendente'), null, { timeout: 8000 }).catch(() => {});
  const prod = await lerProducao(oee); await oee.click('[data-close]');
  adm = await caixa(p); await adm.click('[data-impir="cel-equip"]'); const eq = await quadro(p, 'Equipamentos'); await eq.waitForSelector('#cxCorpo', { timeout: 30000 });
  if (await eq.locator('#rtTodos').count()) { await eq.click('#rtTodos'); await eq.waitForFunction(() => vacCelCaixa.lista('rt').every(i => i.st !== 'pendente'), null, { timeout: 8000 }).catch(() => {}); }
  await eq.click('.mod-bg [data-ok]'); await eq.waitForFunction(() => vacCelCaixa.lista('mm').every(i => i.st !== 'pendente'), null, { timeout: 8000 }).catch(() => {});
  const E = await lerEquip(eq), pend = await eq.evaluate(() => vacCelCaixa.lista().filter(i => i.st !== 'gravado').map(i => ({ id: i.p.id, st: i.st, erros: i.erros }))); await p.context().close();
  const nome = id => de.get(id) || 'desconhecido:' + id;
  return {
    producao: prod.flatMap(t => t.ids.map(id => {
      const a = ag.get(de.get(id)) || { horas: [], parada: {} }, planejada = new Set(a.horas.map(h => h.de)), alvo = t.paradas.find(x => x.obs === a.parada.obs);
      return { de: nome(id), pessoa: t.pessoa, nome: t.nome, dia: t.dia, turno: t.turno, cat: t.cat, horas: t.horas.filter(h => planejada.has(h.de) || h.tubos != null), parada: t.paradas.length === 1 ? alvo : { quantidade: t.paradas.length, paradas: t.paradas }, scrap: t.scrap };
    })),
    os: E.os.map(({ id, txt, ...o }) => ({ de: nome(id), ...o, acao: (/ação SIM\d+-\d/.exec(txt) || [''])[0] })), rotinas: E.rotinas.map(({ id, ...r }) => ({ de: nome(id), ...r })),
    naoChega: [...de].filter(([id]) => !naCaixa.includes(id)).map(([, a]) => ({ de: a })), recusas: usos.flatMap(u => u.recusasDe), pendentes: pend.map(x => ({ ...x, id: nome(x.id) })),
  };
}
module.exports = { cadastroDe, comPessoas, gerarLinha, receber };
