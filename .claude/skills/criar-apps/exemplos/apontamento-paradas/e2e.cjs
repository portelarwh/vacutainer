// Teste de ponta a ponta no navegador (Playwright). Sem internet: o servidor é simulado.
// Rodar: node .claude/skills/criar-apps/exemplos/apontamento-paradas/e2e.cjs [pasta-dos-prints]
const { chromium } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');

const URL = 'file://' + path.join(__dirname, 'index.html');
const OUT = process.argv[2] || path.join(require('node:os').tmpdir(), 'paradas-e2e');
fs.mkdirSync(OUT, { recursive: true });
const K = 'app:paradas-linha';
const ENDPOINT = 'http://servidor.teste/api/eventos';

let falhas = 0;
const ok = (c, msg) => { console.log((c ? 'ok    ' : 'FALHA ') + msg); if (!c) falhas++; };

async function nova(browser, { w = 1280, h = 800, init, tema } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, acceptDownloads: true });
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  if (init) await page.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [K, JSON.stringify(init)]);
  await page.goto(URL);
  return { ctx, page, erros };
}
const base = (cfg = {}, eventos = []) => ({ schemaVersion: 1, eventos, config: { tema: 'claro', perfil: 'industrial', linha: 'Linha 3', por: '1234', endpoint: '', ...cfg } });
const lerDb = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), K);

(async () => {
  const browser = await chromium.launch();

  // ---- 1. Abrir, estado inicial: sem dado não é zero ----
  {
    const { ctx, page, erros } = await nova(browser, { init: base() });
    await page.screenshot({ path: path.join(OUT, '1-tablet-rodando.png') });
    ok(/EM PRODUÇÃO/.test(await page.textContent('.estado')), 'abre em "EM PRODUÇÃO"');
    const kpi = await page.textContent('.kpis');
    ok(/Tempo parado no turno\s*—/.test(kpi.replace(/\s+/g, ' ')) && !/0\s*min/.test(kpi), 'sem registro mostra "—", nunca "0 min"');
    ok(/Sem paradas registradas/.test(await page.textContent('#p-linha')), 'diz "Sem paradas registradas"');

    // ---- 2. Alvos de toque (industrial >= 56) ----
    const baixos = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 56).map(b => b.id || b.textContent.trim().slice(0, 20) + ':' + Math.round(b.getBoundingClientRect().height)));
    ok(baixos.length === 0, 'todos os botões visíveis >= 56 px' + (baixos.length ? ' ' + JSON.stringify(baixos) : ''));
    const acaoH = await page.evaluate(() => document.querySelector('#acao').getBoundingClientRect().height);
    ok(acaoH >= 72, `botão principal >= 72 px (tem ${acaoH})`);

    // ---- 3. Registrar parada em 2 toques ----
    await page.click('#acao');                              // toque 1
    await page.click('[data-m="Falta de material"]');       // toque 2
    ok(/PARADA/.test(await page.textContent('.estado')), 'registrar parada em 2 toques (matrícula já salva)');
    ok(/Falta de material/.test(await page.textContent('.estado')), 'mostra o motivo na tela de estado');
    await page.waitForTimeout(1800);
    const cron = await page.textContent('#cron');
    ok(/^\d+:\d{2}$/.test(cron.trim()) && cron.trim() !== '0:00', `cronômetro corre (${cron.trim()})`);
    ok(await page.$$eval('.kpi', ks => ks.every(k => k.scrollWidth <= k.clientWidth + 1)), 'parada aberta: nenhum KPI estoura');
    await page.screenshot({ path: path.join(OUT, '2-tablet-parada.png') });
    ok((await page.textContent('#acao')).includes('Retomar produção'), 'botão vira "Retomar produção"');

    // ---- 4. Retomar em 1 toque ----
    await page.click('#acao');
    ok(/EM PRODUÇÃO/.test(await page.textContent('.estado')), 'retomar em 1 toque');
    const estouro = await page.$$eval('.kpi', ks => ks.filter(k => k.scrollWidth > k.clientWidth + 1).length);
    ok(estouro === 0, 'nenhum texto estoura o cartão de KPI');
    const db = await lerDb(page);
    ok(db.eventos.length === 2 && db.eventos[0].tipo === 'inicio' && db.eventos[1].tipo === 'fim', 'gravou 2 eventos (inicio, fim), sem editar nada');
    ok(db.eventos.every(e => e.por === '1234' && e.origem === 'manual' && e.turno && e.diaTurno), 'cada evento leva matrícula (texto), origem, turno e dia de turno');
    ok(!/Sem dado/.test(await page.textContent('.kpis')), 'agora há registro (KPI mostra valor, não "Sem dado")');
    ok(erros.length === 0, 'sem erro de JavaScript' + (erros.length ? ' ' + erros : ''));
    await ctx.close();
  }

  // ---- 5. Desfazer ----
  {
    const { ctx, page } = await nova(browser, { init: base() });
    await page.click('#acao'); await page.click('[data-m="Troca de produto"]');
    await page.click('#desf');
    ok(/EM PRODUÇÃO/.test(await page.textContent('.estado')), 'Desfazer cancela a parada recém-registrada');
    const db = await lerDb(page);
    ok(db.eventos.length === 2 && db.eventos[1].tipo === 'anula', 'Desfazer não apaga: acrescenta evento "anula"');
    await ctx.close();
  }

  // ---- 6. "Outros" exige descrição; identificação na primeira vez ----
  {
    const { ctx, page } = await nova(browser, { init: base({ por: '' }) });
    await page.click('#acao');
    await page.fill('#mat', 'ab'); await page.click('button[type=submit]');
    ok(/de 3 a 10 números/.test(await page.textContent('#mm')), 'matrícula inválida: erro ao lado do campo');
    await page.fill('#mat', '00123'); await page.click('button[type=submit]');
    ok((await lerDb(page)).config.por === '00123', 'matrícula guardada como TEXTO (zeros à esquerda preservados)');
    await page.click('[data-m="Outros"]');
    await page.click('#ok-outros');
    ok(/mínimo 3 letras/.test(await page.textContent('#om')), '"Outros" sem descrição é recusado');
    await page.fill('#obs', '<img src=x onerror="window.__xss=1">');
    await page.click('#ok-outros');
    await page.waitForTimeout(100);
    ok(await page.evaluate(() => window.__xss === undefined), 'XSS: HTML digitado não executa');
    ok((await page.textContent('.estado')).includes('PARADA'), 'parada "Outros" registrada');
    await page.click('[data-aba=hist]');
    ok((await page.textContent('#p-hist')).includes('<img src=x'), 'XSS: aparece como texto literal no histórico');
    await ctx.close();
  }

  // ---- 7. Ordem dos motivos: mais usados primeiro, "Outros" por último ----
  {
    const { ctx, page } = await nova(browser, { init: base() });
    for (const m of ['Troca de produto', 'Troca de produto', 'Aguardando qualidade']) {
      await page.click('#acao'); await page.click(`[data-m="${m}"]`); await page.click('#acao');
    }
    await page.click('#acao');
    const ordem = await page.$$eval('[data-m]', b => b.map(x => x.dataset.m));
    ok(ordem[0] === 'Troca de produto' && ordem[1] === 'Aguardando qualidade' && ordem[ordem.length - 1] === 'Outros', `motivos ordenados por uso, "Outros" por último (${ordem.slice(0, 3).join(' > ')} ... ${ordem[ordem.length - 1]})`);
    const cobertos = await page.$$eval('[data-m]', bs => bs.filter(b => { const r = b.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(el && b.contains(el)); }).map(b => b.dataset.m));
    ok(cobertos.length === 0, 'nenhum motivo fica coberto por aviso ou outra camada' + (cobertos.length ? ' ' + JSON.stringify(cobertos) : ''));
    await page.screenshot({ path: path.join(OUT, '3-tablet-motivos.png') });
    await ctx.close();
  }

  // ---- 8. Corrigir e anular (append-only) ----
  {
    const { ctx, page } = await nova(browser, { init: base() });
    await page.click('#acao'); await page.click('[data-m="Falta de material"]'); await page.click('#acao');
    await page.click('[data-aba=hist]');
    await page.click('[data-cor]'); await page.click('[data-m="Troca de produto"]');
    ok(/Troca de produto/.test(await page.textContent('#p-hist')) && /corrigida/.test(await page.textContent('#p-hist')), 'corrigir muda o motivo e marca "corrigida"');
    await page.click('[data-cor]'); await page.click('#anula1');
    ok(await page.isVisible('#anula-ok'), 'anular exige segundo passo (zona de risco)');
    await page.click('#anula-ok');
    ok(/anulada/.test(await page.textContent('#p-hist')), 'anulada continua visível no histórico, riscada');
    const db = await lerDb(page);
    ok(db.eventos.map(e => e.tipo).join() === 'inicio,fim,corrige,anula', `histórico completo guardado (${db.eventos.map(e => e.tipo).join()})`);
    ok((await page.textContent('.kpis')).includes('Sem paradas registradas'), 'anulada deixa de contar nos números');
    await ctx.close();
  }

  // ---- 9. Offline: grava, mostra pendente, sobe ao voltar a rede, sem duplicar ----
  {
    const servidor = new Map(); let chamadas = 0, falharResposta = false;
    const { ctx, page } = await nova(browser, { init: base({ endpoint: ENDPOINT }) });
    let rede = true; // o Playwright responde rotas mesmo com o contexto offline: a queda é simulada aqui
    await page.route(ENDPOINT, async route => {
      if (!rede) return route.abort('internetdisconnected');
      chamadas++;
      const corpo = JSON.parse(route.request().postData());
      corpo.eventos.forEach(e => servidor.set(e.id, e)); // servidor deduplica por id
      if (falharResposta) { falharResposta = false; return route.fulfill({ status: 500, body: 'erro' }); }
      route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await page.reload();
    await page.waitForTimeout(300);
    rede = false;
    await page.click('#acao'); await page.click('[data-m="Falha de equipamento"]');
    await page.waitForTimeout(300);
    let tag = (await page.textContent('#sync')).trim();
    ok(/1 a enviar/.test(tag), `offline: registro fica pendente (${tag})`);
    ok(/PARADA/.test(await page.textContent('.estado')), 'offline: o app continua funcionando');
    await page.screenshot({ path: path.join(OUT, '4-tablet-offline-pendente.png') });
    await page.click('#acao'); // retomar, ainda offline
    await page.waitForTimeout(200);
    ok(/2 a enviar/.test((await page.textContent('#sync')).trim()), 'offline: 2 pendentes');
    rede = true;
    falharResposta = true; // servidor recebe mas a resposta falha: o cliente vai reenviar os MESMOS ids
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await page.waitForTimeout(600);
    ok(chamadas >= 1 && /2 a enviar/.test((await page.textContent('#sync')).trim()), 'resposta com erro: continua pendente');
    await page.click('[data-aba=ajus]'); await page.click('#env-agora');
    await page.waitForTimeout(600);
    tag = (await page.textContent('#sync')).trim();
    ok(/Tudo enviado/.test(tag), `rede voltou: sobe sozinho (${tag})`);
    ok(servidor.size === 2, `servidor tem exatamente 2 eventos únicos, sem duplicar (tem ${servidor.size}; chamadas: ${chamadas})`);
    const db = await lerDb(page);
    ok(db.eventos.every(e => e.sync === 'enviado'), 'todos marcados como enviados');
    await ctx.close();
  }

  // ---- 10. Backup e restauração sem duplicar ----
  {
    const { ctx, page } = await nova(browser, { init: base() });
    await page.click('#acao'); await page.click('[data-m="Falta de material"]'); await page.click('#acao');
    await page.click('[data-aba=ajus]');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#exp-json')]);
    const arq = path.join(OUT, 'backup.json'); await dl.saveAs(arq);
    const [dl2] = await Promise.all([page.waitForEvent('download'), page.click('#exp-csv')]);
    const csv = fs.readFileSync(await dl2.path(), 'utf8');
    ok(csv.charCodeAt(0) === 0xFEFF && csv.split('\n')[0].includes(';') && /Falta de material/.test(csv), 'CSV com BOM e ";" (abre no Excel BR)');
    await page.evaluate(k => localStorage.clear(), K); await page.reload();
    await page.click('[data-aba=ajus]');
    await page.setInputFiles('#arq', arq);
    await page.waitForTimeout(200);
    ok(/Restaurado: 2 registro\(s\) novo\(s\), 0 já existiam/.test(await page.textContent('#aviso')), 'restaurar devolve os 2 eventos');
    await page.setInputFiles('#arq', arq);
    await page.waitForTimeout(200);
    ok(/0 registro\(s\) novo\(s\), 2 já existiam/.test(await page.textContent('#aviso')), 'restaurar de novo não duplica');
    ok((await lerDb(page)).eventos.length === 2, 'continuam 2 eventos');
    fs.writeFileSync(path.join(OUT, 'ruim.json'), '{"schemaVersion":99,"eventos":[]}');
    await page.setInputFiles('#arq', path.join(OUT, 'ruim.json'));
    await page.waitForTimeout(200);
    ok(/outra versão/.test(await page.textContent('#aviso')) && (await lerDb(page)).eventos.length === 2, 'backup de outra versão é recusado sem alterar nada');
    await ctx.close();
  }

  // ---- 11. Versão diferente e base corrompida ----
  {
    const { ctx, page } = await nova(browser, { init: { ...base(), schemaVersion: 99 } });
    ok(/versão diferente/.test(await page.textContent('#p-linha')) && await page.isDisabled('#acao'), 'versão diferente: só consulta, botão desabilitado, mensagem na tela');
    await page.screenshot({ path: path.join(OUT, '5-versao-diferente.png') });
    await ctx.close();
    const c2 = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const p2 = await c2.newPage();
    await p2.addInitScript(k => { if (!localStorage.getItem(k)) localStorage.setItem(k, '{corrompido'); }, K);
    await p2.goto(URL);
    ok(/Base ilegível/.test(await p2.textContent('#p-linha')) && await p2.isDisabled('#acao'), 'base corrompida: tela de ERRO (não "vazio") e gravação bloqueada');
    ok(await p2.evaluate(k => localStorage.getItem(k), K) === '{corrompido', 'base corrompida NÃO foi sobrescrita');
    // recuperação: o backup volta por aqui, e o conteúdo ilegível fica guardado
    const enviar = async (nome, conteudo) => { const a = path.join(OUT, nome); fs.writeFileSync(a, conteudo); await p2.setInputFiles('#arq', a); await p2.waitForTimeout(200); };
    ok(await p2.isVisible('#imp') && await p2.isVisible('#exp-ilegivel'), 'base corrompida: "Restaurar backup" e "Baixar cópia" ficam à mão');
    await p2.click('[data-aba="ajus"]');
    ok(await p2.isVisible('#imp'), 'base corrompida: trocar de aba não esconde a recuperação');
    await enviar('ruim.json', 'não é json');
    ok(await p2.evaluate(k => localStorage.getItem(k), K) === '{corrompido' && await p2.isDisabled('#acao'), 'arquivo inválido na recuperação não altera nada');
    await enviar('so-incompletos.json', JSON.stringify(base({}, [{ id: 'x' }])));
    ok(await p2.evaluate(k => localStorage.getItem(k), K) === '{corrompido', 'backup só com registros incompletos é recusado na recuperação');
    await enviar('bom.json', JSON.stringify(base({ linha: 'Linha 2' }, [{ id: 'e1', tipo: 'inicio', parada_id: 'p1', em: new Date().toISOString(), linha: 'Linha 2', motivo: 'Falta de material', por: '1234', sync: 'enviado' }])));
    const dep = await lerDb(p2);
    ok(dep.eventos.length === 1 && dep.config.linha === 'Linha 2' && !(await p2.isDisabled('#acao')), 'recuperação: backup válido reabre o app com registros e linha');
    ok(await p2.evaluate(k => Object.keys(localStorage).filter(x => x.startsWith(k + ':ilegivel:')).map(x => localStorage.getItem(x)).join(), K) === '{corrompido', 'recuperação: conteúdo ilegível continua guardado');
    await c2.close();
  }

  // ---- 11b. Recuperação com backup estranho, sem espaço e com outra aba ----
  {
    const ilegivel = async conteudo => {
      const c = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const p = await c.newPage(); const erros = [];
      p.on('pageerror', e => erros.push(e.message));
      await p.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [K, conteudo]);
      await p.goto(URL);
      const enviar = async j => { const a = path.join(OUT, 'estranho.json'); fs.writeFileSync(a, JSON.stringify(j)); await p.setInputFiles('#arq', a); await p.waitForTimeout(300); };
      return { c, p, erros, enviar };
    };
    const ev = (id, extra = {}) => ({ id, tipo: 'inicio', parada_id: 'p-' + id, em: new Date().toISOString(), linha: 'Linha 3', motivo: 'Falta de material', por: '1234', sync: 'enviado', ...extra });
    {
      const { c, p, erros, enviar } = await ilegivel('{corrompido');
      await enviar(base({ endpoint: 123, por: { a: 1 }, linha: 'Linha inexistente', tema: 'x' }, [ev('e1')]));
      ok(/Restaurado/.test(await p.textContent('#aviso')), 'config com tipo errado no backup: o aviso diz que restaurou');
      await p.waitForTimeout(1000);   // em file:// o navegador grava o localStorage com atraso; recarregar antes lê o valor antigo
      await p.reload(); await p.waitForTimeout(300);
      const cfg = (await lerDb(p)).config;
      ok(erros.length === 0 && !(await p.isDisabled('#acao')) && cfg.endpoint === '' && cfg.por === '' && cfg.tema === 'claro', 'config com tipo errado no backup vira padrão e o app reabre');
      await c.close();
    }
    {
      const antiga = 'Linha 3 (antiga)'; const { ctx, page } = await nova(browser, { init: base({ linha: antiga }, [ev('r', { linha: antiga })]) });
      ok((await page.textContent('#h1')).includes(antiga) && /Retomar/.test(await page.textContent('#acao')), 'linha renomeada na lista: o tablet continua nela, com a parada aberta');
      await page.click('#acao'); await page.waitForTimeout(200);
      ok((await lerDb(page)).eventos.at(-1).linha === antiga, 'linha renomeada: o próximo registro não muda de linha');
      await ctx.close();
    }
    for (const [nome, conteudo] of [['evento nulo', { schemaVersion: 1, eventos: [null] }], ['endereço numérico', { schemaVersion: 1, eventos: [], config: { endpoint: 1 } }]]) {
      const { c, p, erros } = await ilegivel(JSON.stringify(conteudo));
      ok(erros.length === 0 && (await p.isVisible('#imp') || !(await p.isDisabled('#acao'))), `base gravada com ${nome}: abre ou oferece recuperação, nunca tela vazia`);
      await c.close();
    }
    {
      const { c, p, enviar } = await ilegivel('{corrompido');
      await p.evaluate(k => { const s = Storage.prototype.setItem; window.__volta = () => { Storage.prototype.setItem = s; }; Storage.prototype.setItem = function (n, v) { if (n === k) throw new DOMException('cheio', 'QuotaExceededError'); return s.call(this, n, v); }; }, K);
      for (let i = 0; i < 3; i++) await enviar(base({}, [ev('e1')]));
      const copias = () => p.evaluate(k => Object.keys(localStorage).filter(x => x.startsWith(k + ':ilegivel:')).length, K);
      ok(await copias() === 1 && await p.evaluate(k => localStorage.getItem(k), K) === '{corrompido', 'sem espaço: 3 tentativas guardam 1 cópia só e o original fica');
      await p.evaluate(() => window.__volta()); await enviar(base({}, [ev('e1')]));
      ok((await lerDb(p)).eventos.length === 1 && await copias() === 1, 'com espaço de novo, a recuperação termina');
      await c.close();
    }
    {
      const { c, p, enviar } = await ilegivel('{corrompido');
      const outra = JSON.stringify(base({}, [ev('a'), ev('b')])); await p.evaluate(([k, v]) => localStorage.setItem(k, v), [K, outra]);
      await enviar(base({}, [ev('a')]));
      ok(await p.evaluate(k => localStorage.getItem(k), K) === outra, 'base já recuperada em outra aba não é sobrescrita');
      await c.close();
    }
    {
      const { ctx, page } = await nova(browser, { init: base() });
      const a = path.join(OUT, 'xss.json'); fs.writeFileSync(a, JSON.stringify(base({}, [ev('x', { diaTurno: '"><img src=x onerror="window.__x=1">' })])));
      await page.setInputFiles('#arq', a); await page.waitForTimeout(200); await page.click('[data-aba="hist"]'); await page.waitForTimeout(300);
      ok(!(await page.evaluate(() => window.__x)), 'data do turno vinda de backup não executa código');
      await ctx.close();
    }
  }

  // ---- 12. Falha ao gravar (cota cheia) nunca é silenciosa ----
  {
    const { ctx, page } = await nova(browser, { init: base() });
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('cheio', 'QuotaExceededError'); }; });
    await page.click('#acao'); await page.click('[data-m="Falta de material"]');
    ok(/Não gravou/.test(await page.textContent('#aviso')) && await page.getAttribute('#aviso .toast', 'role') === 'alert', 'cota cheia: aviso visível com role=alert');
    ok(/Não gravou/.test(await page.textContent('#sync')), 'selo de status mostra "Não gravou"');
    ok(/EM PRODUÇÃO/.test(await page.textContent('.estado')), 'estado NÃO finge que a parada foi registrada');
    await ctx.close();
  }

  // ---- 13. Responsivo, tema escuro, perfil pessoal ----
  for (const [nome, w, h, tema, perfil] of [['390-claro', 390, 844, 'claro', 'industrial'], ['360-claro', 360, 740, 'claro', 'industrial'], ['390-escuro', 390, 844, 'escuro', 'industrial'], ['1280-escuro', 1280, 800, 'escuro', 'industrial'], ['390-pessoal', 390, 844, 'claro', 'pessoal']]) {
    const { ctx, page, erros } = await nova(browser, { w, h, init: base({ tema, perfil }) });
    await page.click('#acao'); await page.click('[data-m="Falta de material"]');
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    ok(!sobra && erros.length === 0, `${nome}: sem rolagem lateral e sem erro de JS`);
    await page.screenshot({ path: path.join(OUT, `6-${nome}.png`) });
    await ctx.close();
  }

  await browser.close();
  console.log(`\nPrints em ${OUT}`);
  console.log(falhas ? `${falhas} FALHA(S)` : 'Tudo certo.');
  process.exit(falhas ? 1 : 0);
})();
