// Contrato 9 (CLAUDE.md): o Portal lê os registro-backup-<id>.log de todos os módulos (auditoria A2, 22/12/2026).
// Pasta fictícia em OPFS (pasta-ficticia.cjs), dados fictícios, relógio fixo, sem internet. O que este teste prova:
//  1. Administração › Versões procura o backup e o registro de cada módulo na pasta que o próprio motor grava
//     (Linha 360° grava em 00. Backups/Linha360, não em "Linha 360°");
//  2. a falha aberta do backup diário de cada módulo vira aviso crítico, inclusive a do ordens-base.json
//     (00. Backups/Ordens, gravado pela Produção), que aparece na linha da Produção;
//  3. falha antiga seguida de um backup que deu certo não vira aviso (o da própria Administração, feito ao abrir, e os gravados depois);
//  4. nenhum erro de JavaScript.
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), abrir = require('./pasta-ficticia.cjs');
// pasta e id de registro que cada motor usa de fato ao gravar (PAGE.backupDir / vacBackupRegistro.registrar)
const PASTAS = { portal: 'Portal', oee: 'OEE', perdas: 'Perdas', gel: 'Gel', paradas: 'Paradas', equip: 'Equipamentos', inic: 'Iniciativas', linha: 'Linha360' };
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'), 'utf8');
// a lista acima tem de bater com o código: cada pasta aparece como backupDir ou como pasta de backup no HTML
for (const p of [...Object.values(PASTAS), 'Ordens']) assert.ok(html.includes('00. Backups/' + p) || html.includes("'/" + p + "'") || html.includes("ORD_BK = '" + p + "'"), 'pasta de backup não encontrada no código: ' + p);
abrir('portal', 'Módulo Administração', async (f, p, erros) => {
  await p.evaluate(async PASTAS => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
    const bk = await root.getDirectoryHandle('00. Backups', { create: true });
    const put = async (d, nome, txt) => { const w = await (await d.getFileHandle(nome, { create: true })).createWritable(); await w.write(txt); await w.close(); };
    const linha = (pagina, em, ok) => JSON.stringify({ id: pagina + em, em, pagina, ok, erro: ok ? '' : 'falha fictícia de ' + pagina, arquivo: '', estacao: 'teste-versoes' });
    for (const [id, pasta] of Object.entries(PASTAS)) {
      const d = await bk.getDirectoryHandle(pasta, { create: true });
      await put(d, id + '_2026-11-14_diario.json', '{}');
      await put(d, 'registro-backup-teste-versoes.log', linha(id, '2026-11-15T11:00:00.000Z', false) + '\n');
    }
    const o = await bk.getDirectoryHandle('Ordens', { create: true });
    await put(o, 'registro-backup-teste-versoes.log', linha('ordens', '2026-11-15T10:00:00.000Z', false) + '\n');
  }, PASTAS);
  await f.waitForFunction(() => typeof Vers !== 'undefined' && Store.dir, null, { timeout: 30000 });
  const ler = () => f.evaluate(async () => {
    Vers._p = null; const d = await Vers.scan(); const out = {};
    for (const r of d.L) out[r.id] = { pasta: r.bkpPasta, bkp: r.bkp && r.bkp.arq, aberta: !!(r.reg && r.reg.aberta), falha: r.reg && r.reg.falha && r.reg.falha.erro, regs: r.reg && (r.reg.registros || []).map(x => x.em + (x.ok ? ' ok ' : ' falha ') + (x.erro || x.arquivo || '')), avisos: Vers.avisos(r).filter(a => /backup diário/.test(a[1])).map(a => a[0] + ': ' + a[1]) };
    return out;
  });
  // a Administração faz o próprio backup diário ao abrir (12:00), no registro da estação dela; espera ele chegar à pasta antes de ler
  for (let fim = Date.now() + 60000; ; await p.waitForTimeout(250)) {
    if (await f.evaluate(async () => { try { return (await vacBackupRegistro.ler('portal', await (await Store.dir.getDirectoryHandle('00. Backups')).getDirectoryHandle('Portal'))).registros.some(x => x.ok && !x.local); } catch (e) { return false; } })) break;
    assert.ok(Date.now() < fim, 'a Administração não registrou o backup dela na pasta em 60 s');
  }
  const r = await ler();
  for (const [id, pasta] of Object.entries(PASTAS)) {
    assert.ok(r[id], 'módulo fora de Versões: ' + id);
    assert.equal(r[id].pasta, '00. Backups/' + pasta, id + ': pasta procurada');
    assert.ok(r[id].bkp, id + ': último backup achado');
    if (id === 'portal') {   // a Administração, aberta agora, já fez o backup dela às 12:00, depois da falha das 11:00: a falha fica recuperada
      assert.equal(r[id].aberta, false, 'portal: falha recuperada pelo backup de agora: ' + JSON.stringify(r[id])); assert.deepEqual(r[id].avisos, [], 'portal sem aviso');
      assert.equal(r[id].falha, 'falha fictícia de portal', 'portal: o registro da pasta foi lido (a falha está lá, só que recuperada)'); continue;
    }
    assert.equal(r[id].bkp, id + '_2026-11-14_diario.json', id + ': último backup achado');
    assert.equal(r[id].aberta, true, id + ': falha aberta lida do registro');
    assert.ok(r[id].avisos.some(a => a.startsWith('crit: backup diário falhou') && a.includes('falha fictícia de ' + id)), id + ': aviso crítico: ' + JSON.stringify(r[id].avisos));
  }
  assert.ok(r.oee.avisos.some(a => a.startsWith('crit:') && a.includes('ordens-base.json') && a.includes('falha fictícia de ordens') && a.includes('MB51/COOIS gravada')), 'ordens na linha da Produção: ' + JSON.stringify(r.oee.avisos));
  console.log('ok Versões acha o backup e a falha aberta de ' + Object.keys(PASTAS).join(', ') + ' na pasta que o motor grava (Linha 360° em 00. Backups/Linha360)');
  const pend = await f.evaluate(() => Vers.pend().filter(x => /backup diário/.test(x.txt)).map(x => x.sev + ' ' + x.txt));
  assert.ok(pend.some(x => x.startsWith('1 Versões · Linha 360°: backup diário falhou')), 'pendência urgente da Linha 360°: ' + JSON.stringify(pend));
  assert.ok(pend.some(x => x.startsWith('1 Versões · Produção: backup diário de ordens-base.json falhou')), 'pendência urgente das ordens: ' + JSON.stringify(pend));
  console.log('ok a falha do backup diário de ordens-base.json (00. Backups/Ordens) aparece como crítica na linha da Produção; as duas viram pendência urgente (sev 1)');

  // um backup que deu certo depois da falha fecha o aviso (Linha 360° e Ordens; a gravação real das ordens está em ordens-backup-registro)
  await p.evaluate(async () => {
    const bk = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Backups');
    for (const [pasta, pagina] of [['Linha360', 'linha'], ['Ordens', 'ordens']]) {
      const fh = await (await bk.getDirectoryHandle(pasta)).getFileHandle('registro-backup-teste-versoes.log'), antes = await (await fh.getFile()).text(), w = await fh.createWritable();
      await w.write(antes + JSON.stringify({ id: pagina + 'ok', em: '2026-11-15T11:30:00.000Z', pagina, ok: true, erro: '', arquivo: pagina + '.json', estacao: 'teste-versoes' }) + '\n'); await w.close();
    }
  });
  const r2 = await ler();
  assert.equal(r2.linha.aberta, false, 'Linha 360°: falha recuperada'); assert.deepEqual(r2.linha.avisos, [], 'Linha 360° sem aviso de backup depois da recuperação');
  assert.ok(!r2.oee.avisos.some(a => a.includes('ordens-base.json')), 'ordens recuperada sem aviso: ' + JSON.stringify(r2.oee.avisos));
  assert.ok(r2.oee.avisos.some(a => a.includes('falha fictícia de oee')), 'a falha da própria Produção continua');
  console.log('ok falha antiga seguida de backup que deu certo não vira aviso (Linha 360° e ordens)');
  assert.deepEqual(erros, []);
  console.log('ok sem erro de JavaScript');
}).catch(e => { console.error(e); process.exit(1); });
