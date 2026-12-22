// C15/B06 (análise comum 26/11/2026; contrato 9): quando o backup diário de ordens-base.json falha, a gravação segue (o diário é rotina),
// mas a falha vai para o registro de backup (vacBackupRegistro, módulo "ordens") em 00. Backups/Ordens, e não só para o console.
// Antes de substituir uma competência o backup é obrigatório: a falha impede a gravação. Pasta fictícia em OPFS.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
(async () => {
  await abrir('oee', 'Módulo Produção', async (f, p) => {
    await f.waitForFunction(() => Store.S && Store.S.mode === 'pasta' && Store.S.backend && Store.S.backend.backupSub, null, { timeout: 60000 });
    const r = await f.evaluate(async () => {
      await Ord.carregar(true);
      const comp = '2026-10';
      Ord.B.competencias[comp] = { planta: 'PF01', linhas: [], importadoEm: new Date().toISOString() }; Ord.aud('teste', 'C15'); await Ord.gravar(comp, 'importação');   /* cria o arquivo na pasta */
      const orig = Store.S.backend.backupSub; Store.S.backend.backupSub = async () => { throw new DOMException('cópia negada (teste)', 'NotAllowedError'); };
      try { localStorage.removeItem('ordens.bk'); } catch (e) { }
      const revAntes = Ord.B.rev; Ord.B.competencias[comp].planta = 'PF02'; Ord.aud('teste', 'C15 de novo');
      let erroDiario = null; try { await Ord.gravar(comp, 'importação'); } catch (e) { erroDiario = e.message; }
      const reg = await vacBackupRegistro.ler('ordens', await (await Store.S.backend.backupRoot()).getDirectoryHandle(ORD_BK, { create: true }));
      const revDepois = Ord.B.rev;
      Ord.B.competencias[comp].linhas = [{ ordem: '1' }];
      let erroSubst = null; try { await Ord.gravar(comp, 'substituição'); } catch (e) { erroSubst = e.message; }
      Store.S.backend.backupSub = orig;
      return { erroDiario, revAntes, revDepois, falha: reg.falha && { erro: reg.falha.erro, soLocal: reg.falha.soLocal, arq: reg.falha.registroArquivo }, erroSubst, abertaAntes: reg.aberta };
    });
    /* contrato 9 · o sucesso também vai para o registro e fecha a falha (Administração › Versões), nos dois caminhos do backup:
       1) 12:01, a substituição pendente grava com a cópia de antes de substituir; 2) 12:02, nova falha do diário; 3) 12:03, o diário dá certo */
    const passo = async (hora, falhar) => { await p.clock.setFixedTime(new Date('2026-11-15T' + hora + ':00Z')); return f.evaluate(async falhar => {
      const comp = '2026-10', orig = Store.S.backend.backupSub; if (falhar) Store.S.backend.backupSub = async () => { throw new DOMException('cópia negada (teste)', 'NotAllowedError'); };
      try { localStorage.removeItem('ordens.bk'); Ord.B.competencias[comp].planta = 'PF' + Date.now(); Ord.aud('teste', 'C15 ' + Date.now()); await Ord.gravar(comp, 'importação'); } finally { Store.S.backend.backupSub = orig; }
      const reg = await vacBackupRegistro.ler('ordens', await (await Store.S.backend.backupRoot()).getDirectoryHandle(ORD_BK, { create: true }));
      return { aberta: reg.aberta, pend: !!Ord.pend, ok: reg.ok && { soLocal: reg.ok.soLocal, arquivo: reg.ok.arquivo, limpeza: 'limpeza' in reg.ok } };
    }, falhar); };
    r.subst = await passo('12:01', false); r.falhaDia = await passo('12:02', true); r.dia = await passo('12:03', false);
    assert.equal(r.erroDiario, null, 'falha do backup diário não impede a gravação: ' + JSON.stringify(r));
    assert.ok(r.revDepois > r.revAntes, 'a base de ordens foi gravada: ' + JSON.stringify(r));
    assert.ok(r.falha && /Backup diário de ordens-base\.json/.test(r.falha.erro) && /cópia negada/.test(r.falha.erro), 'a falha está no registro de backup: ' + JSON.stringify(r));
    assert.equal(r.falha.soLocal, false, 'o registro foi gravado na pasta (00. Backups/Ordens), não só no navegador');
    console.log('ok backup diário das Ordens: a falha vai para o registro de backup da pasta (' + r.falha.arq + ') e a gravação segue');
    assert.match(r.erroSubst || '', /antes de substituir/, 'substituir competência sem backup é recusado: ' + JSON.stringify(r));
    console.log('ok antes de substituir competência, sem backup nada é gravado');
    assert.equal(r.abertaAntes, true, 'falha aberta antes da recuperação');
    assert.ok(r.subst.ok && r.subst.ok.soLocal === false && /_antes-substituir_/.test(r.subst.ok.arquivo) && !r.subst.pend, 'a cópia de antes de substituir que deu certo está no registro: ' + JSON.stringify(r.subst));
    assert.equal(r.subst.aberta, false, 'a substituição que deu certo fecha a falha');
    assert.equal(r.falhaDia.aberta, true, 'nova falha do diário depois do sucesso fica aberta: ' + JSON.stringify(r.falhaDia));
    assert.ok(r.dia.ok && r.dia.ok.soLocal === false && /^ordens-base_2026-11-15_\d\dh/.test(r.dia.ok.arquivo) && !/antes-substituir/.test(r.dia.ok.arquivo), 'o backup diário que deu certo está no registro: ' + JSON.stringify(r.dia));
    assert.equal(r.dia.aberta, false, 'o backup diário que deu certo fecha a falha');
    for (const x of [r.subst, r.dia]) assert.equal(x.ok.limpeza, false, 'sem retenção em 00. Backups/Ordens (guarda as cópias de antes de substituir)');
    console.log('ok o backup das Ordens que dá certo (antes de substituir e diário) vai para o registro e fecha a falha; falha nova volta a abrir; sem apagar cópias');
  });
})().catch(e => { console.error(e); process.exit(1); });
