// Uma pessoa simulada usando o app Linha pela tela: abre, lança, erra como o gerador mandou, fecha e envia. Conta toques e recusas.
const novoCelular = async (amb, p) => {
  const c = await amb.browser.newContext({ viewport: { width: p.tela.largura, height: p.tela.altura }, isMobile: true, hasTouch: true, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true });
  c.setDefaultTimeout(8000);
  await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { amb.externos.push(r.request().url()); r.abort(); });
  await c.addInitScript(() => { try { delete Navigator.prototype.canShare; if (!localStorage.getItem('linha.backup')) localStorage.setItem('linha.backup', '{"url":"","token":"","ap":""}'); window.VAC_TUDO = true; } catch (e) {} });
  await c.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
  return c;
};
const ler = (pg, k) => pg.evaluate(x => JSON.parse(localStorage.getItem(x) || '[]'), k);

function mao(pg, u) {   // toda ação da pessoa passa por aqui: é o que conta os toques
  return {
    toca: async s => { u.toques++; await pg.locator(s).first().click(); },
    escreve: async (s, v) => { u.toques++; await pg.locator(s).first().fill(String(v)); await pg.locator(s).first().dispatchEvent('change'); },
    escolhe: async (s, v) => { u.toques++; await pg.locator(s).first().selectOption(v); },
  };
}

async function abrir(amb, c, u, modulo, quando, semInternet) {
  await c.setOffline(false);
  await c.clock.setFixedTime(new Date(quando + ':00-03:00'));
  const pg = await c.newPage(); pg.on('pageerror', e => amb.erros.push(`${u.pessoa}: ${(e.stack || e.message).split('\n').slice(0, 4).join(' ')}`)); pg.on('dialog', d => d.accept());
  await pg.goto(amb.base + '/Linha.html');
  if (semInternet) await c.setOffline(true);   // o sinal cai com o app aberto e só volta na hora de enviar
  const m = mao(pg, u); if (modulo) await m.toca(`[data-m="${modulo}"]`);
  return { pg, m };
}

async function turno(amb, c, u, p, a) {
  const { pg, m } = await abrir(amb, c, u, 'op', a.quando, a.semInternet); await m.toca('#lancar'); await pg.waitForSelector('[data-real]');
  await m.escolhe('#op', p.id); await m.escolhe('#cat', a.cat); await m.escreve('#lote', a.lote);
  const idx = async de => (await ler(pg, 'mt.turnos')).at(-1).slots.findIndex(s => s.de === de);
  let recusas = 0;
  for (const h of a.horas) {
    const i = await idx(h.de), campo = `[data-real="${i}"]`; if (i < 0) throw new Error(`${a.id}: o app não tem a hora ${h.de}`);
    for (const t of h.tentativas) { await m.escreve(campo, t); if (await pg.locator(campo).evaluate(e => !e.checkValidity()) && (await ler(pg, 'mt.turnos')).at(-1).slots[i].real == null) recusas++; }
    if (h.valor == null) continue;
    await m.escreve(campo, h.valor); await pg.waitForFunction(([k, v]) => JSON.parse(localStorage.getItem('mt.turnos')).at(-1).slots[k].real === v, [i, h.valor]);
  }
  await m.toca(`[data-addp="${await idx(a.parada.hora)}"]`); await m.escreve('#pmin', a.parada.min);
  if (await pg.locator('[data-pcat]').count()) await m.toca(`[data-pcat="${a.parada.categoria}"]`);
  await m.toca(`[data-mot="${a.parada.motivoNome}"]`); await m.escolhe('#pmaq', a.parada.maqNome); await m.escreve('#pobs', a.parada.obs); await m.toca('#pok');
  await m.escreve('#scT', a.scrap);
  if (a.fechar) { await m.toca('#fechar'); await m.toca('#fok'); }
  const T = (await ler(pg, 'mt.turnos')).at(-1); if (T.data !== a.dia || T.turno !== a.turno) throw new Error(`${a.id}: o app abriu ${T.data} ${T.turno}, esperado ${a.dia} ${a.turno}`);
  u.ids[a.id] = T.id; if (recusas) u.recusasDe.push({ de: a.id, n: recusas }); u.recusas += recusas; await pg.close();
}

async function atendimento(amb, c, u, p, a) {
  const { pg, m } = await abrir(amb, c, u, 'man', a.quando, a.semInternet); await m.toca('#novo'); await pg.waitForSelector('#eq');
  await m.escolhe('#tec', p.id); await m.escolhe('#eq', a.maq); if (a.modo) await m.escolhe('#mf', a.modo);
  await m.toca(`[data-tipo=${a.natureza}]`); await m.toca(`[data-cond=${a.parou ? 'linha' : 'equip'}]`);
  await m.escreve('#ini', a.ini); await m.escreve('#durMin', a.dur);
  for (const k of ['sint', 'causa', 'acao']) await m.escreve('#' + k, a[k]);
  await m.toca('#bSalvar');
  const A = (await ler(pg, 'mm.atend')).find(x => x.acao === a.acao); if (!A) throw new Error(a.id + ': atendimento não ficou no celular');
  u.ids[a.id] = A.id; await pg.close();
}

async function rotina(amb, c, u, p, a) {
  const { pg, m } = await abrir(amb, c, u, 'man', a.quando); await m.toca('#novoFora'); await pg.waitForSelector('#rcats');
  await m.escolhe('#rtec', p.id);
  const n = async () => ((await ler(pg, 'mm.rotinas')).at(-1) || { linhas: [] }).linhas.length;
  if (a.semHoraAntes) { await m.toca(`[data-rcat="${a.linhas[0].cat}"]`); await m.escreve('#rIni', ''); await m.toca('[data-rm="30"]'); if (!await n()) { u.recusas++; u.recusasDe.push({ de: a.id, n: 1 }); } await m.toca(`[data-rcat="${a.linhas[0].cat}"]`); await pg.waitForTimeout(350); /* TOQUE-DUPLO-TIPO: o segundo toque na mesma atividade em menos de 300 ms não conta */ }
  for (const [i, l] of a.linhas.entries()) { await m.toca(`[data-rcat="${l.cat}"]`); await m.escreve('#rTxt', l.txt); await m.escreve('#rIni', l.ini); await m.toca(`[data-rm="${l.min}"]`); if (await n() !== i + 1) throw new Error(`${a.id}: a linha ${l.cat} não entrou`); }
  await m.toca('#rFechar'); u.ids[a.id] = (await ler(pg, 'mm.rotinas')).at(-1).id; await pg.close();
}

async function enviar(amb, c, u, quando, meios, vezes) {
  const { pg, m } = await abrir(amb, c, u, null, quando); await m.toca('#dados'); await m.toca('#envp'); 
  const fora = await pg.locator('[data-env]:disabled').evaluateAll(L => L.map(e => e.dataset.env));
  if (!await pg.locator('#envQR').count()) { await pg.close(); return; }
  await m.toca('#envQR');
  if (!await pg.waitForFunction(() => /^Parte/.test((document.getElementById('qrk') || {}).textContent), null, { timeout: 4000 }).catch(() => null)) { u.naoEnviou = true; u.incompletos = fora; await pg.close(); return; }   // fica como perdido na comparação
  const [d] = await Promise.all([pg.waitForEvent('download'), m.toca('#txArq')]), P = JSON.parse(require('fs').readFileSync(await d.path(), 'utf8'));
  const partes = meios.has('qr') ? await pg.evaluate(p => window.VAC_LINHA_ENV.partesQR(p, 450), P) : null;
  for (let v = 0; v < vezes; v++) u.pacotes.push({ pessoa: u.pessoa, arquivo: P, partes });
  await m.toca('#envOk'); u.incompletos = fora; await pg.close();
}

/** A pessoa faz a agenda dela em ordem de horário e, no fim, envia tudo de uma vez. */
async function usar(amb, p, agenda) {
  const u = { pessoa: p.id, toques: 0, recusas: 0, recusasDe: [], ids: {}, incompletos: [], naoEnviou: false, pacotes: [] }; if (!agenda.length) return u;
  const c = await novoCelular(amb, p), faz = { turno, atendimento, rotina };
  try {
    const L = agenda.slice().sort((x, y) => x.quando.localeCompare(y.quando));
    for (const a of L) await faz[a.tipo](amb, c, u, p, a);
    await enviar(amb, c, u, L.at(-1).quando, new Set(L.map(a => a.meio)), Math.max(...L.map(a => a.vezes)));
  } catch (e) {
    const pg = c.pages().at(-1), tela = pg ? await pg.locator('body').innerText().catch(() => '') : '';
    throw new Error(`${p.id} (${p.jeito}): ${e.message}\nErros: ${amb.erros.join(" · ") || "nenhum"}\nTela: ${tela.slice(0, 600)}`);
  } finally { await c.close(); }
  return u;
}
module.exports = { usar };
