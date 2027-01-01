// Ajuda dos testes do passo 2 da proposta de cadastro (cad-aprovar-linha e cad-retomar). Dados fictícios; as fotos são desenhadas em canvas.
process.env.FIXTURE_ADM_EDITA = '1';   // CAD-FILA-PERM: a gravação confere o perfil de quem fez; a pessoa do teste edita de verdade os assuntos da Administração
const crypto = require('crypto');
const quadro = require('./quadro-pronto.cjs');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const EM = '2026-11-15T09:00:00.000Z';
const K = id => 'linha-cadastro-proposta:' + id;
// proposta linha-cadastro-proposta v1
const prop = (id, porId, { posicoes = [], novos = [], fotos = [] } = {}) => ({ a: 'linha-cadastro-proposta', v: 1, id, baseMapa: 'mapa-1', geradoEm: '2026-11-15T09:30:00.000Z', porId,
  mudancas: { posicoes, novos: novos.map(([prov, nome, pai]) => ({ prov, nome, pai, em: EM })), fotos } });
const foto = (nome, eq, buf) => ({ nome, eq, w: 320, h: 240, bytes: buf.length, sha256: sha(buf), marcas: [{ t: 'seta', cor: '#C23B3A', x: 10, y: 20 }], em: EM });
// JPEG fictício: um retângulo da cor pedida, desenhado em canvas no próprio quadro
async function jpg(f, cor) {
  return Buffer.from(await f.evaluate(c => { const v = document.createElement('canvas'); v.width = 320; v.height = 240; const g = v.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 320, 240); g.fillStyle = '#fff'; g.fillRect(20, 20, 60, 40); return v.toDataURL('image/jpeg', 0.7).split(',')[1]; }, cor), 'base64');
}
// a proposta e as fotos na caixa deste navegador (como a Importação via celular)
async function receber(f, P, arqs = {}) {
  await f.evaluate(async ([P, A]) => {
    await vacCelCaixa.receber(P).gravou;
    for (const [nome, b64] of Object.entries(A)) await vacCelCaixa.foto(P.id, nome, new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/jpeg' }));
  }, [P, Object.fromEntries(Object.entries(arqs).map(([n, b]) => [n, b.toString('base64')]))]);
}
// arquivos de IMAGENS/Linha na pasta fictícia: caminho → SHA-256
async function arquivos(p) {
  return p.evaluate(async () => {
    const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(v => v.toString(16).padStart(2, '0')).join('');
    const R = {}; let d;
    try { d = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('IMAGENS')).getDirectoryHandle('Linha'); } catch (e) { return R; }
    const anda = async (h, pref) => { for await (const [n, x] of h.entries()) { if (x.kind === 'directory') await anda(x, pref + n + '/'); else R[pref + n] = await hex(await x.getFile()); } };
    await anda(d, ''); return R;
  });
}
// cria IMAGENS/Linha/<pasta>/<nome> com os bytes dados (arquivo que já estava na pasta)
async function poe(p, pasta, nome, buf) {
  await p.evaluate(async ([pasta, nome, b64]) => {
    let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
    for (const x of ['IMAGENS', 'Linha', ...pasta.split('/')]) d = await d.getDirectoryHandle(x, { create: true });
    const w = await (await d.getFileHandle(nome, { create: true })).createWritable(); await w.write(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); await w.close();
  }, [pasta, nome, buf.toString('base64')]);
}
const baseLinha = p => p.evaluate(async () => JSON.parse(await (await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases')).getFileHandle('linha360-base.json')).getFile()).text()));
const cadastro = p => p.evaluate(async () => JSON.parse(await (await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases')).getFileHandle('vacutainer-cadastros.json')).getFile()).text()));
// quadro da Administração com o cadastro da pasta lido; permissão do assunto como em cad-aprovar-adm (a permissão real do passo 1 é da Task 3)
async function portal(p) {
  await p.evaluate(() => { location.hash = '#/portal'; });
  const f = await quadro(p, 'Módulo Administração'); await f.waitForFunction(() => window.vacPagina?.pronto() && Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 60000 });
  await f.evaluate(() => { Cad.podeEditarAssunto = s => Cad.podeEditar(typeof s === 'boolean' ? s : true); Cad.nivelAssunto = () => 'editar'; Lock.ok = () => true; });
  return f;
}
// quadro da Linha 360° com a base da pasta lida e nada gravando
async function linha(p) {
  await p.evaluate(() => { location.hash = '#/linha'; });
  const f = await quadro(p, 'Módulo Linha 360°'); await f.waitForFunction(() => window.vacPagina?.pronto() && Store.perm && Store.baseFound && !Store.saving, null, { timeout: 60000 });
  return f;
}
// passo 1 na Administração, até gravar
async function passo1(p, P, escolhas = {}) {
  const f = await portal(p);
  const r = await f.evaluate(async ([P, e]) => { if (!vacCelCaixa.lista('cd').some(i => i.p.id === P.id)) vacCelCaixa.receber(P); const r = await CadPasso1.aplicar(P, e); return { estado: r.estado, prov: r.prov }; }, [P, escolhas]);
  return r;
}
// o cadastro confirmado chegou à cópia que a Linha 360° lê (vacCad)
const cadNaLinha = (f, id, n) => f.waitForFunction(([id, n]) => ((vacCad() || {}).equipamentos || []).filter(e => e.propostaCel && e.propostaCel.id === id).length === n, [id, n], { timeout: 30000 });
/* Configuração › Propostas de cadastro pelo caminho de quem usa: a aba da casca. Pôr App.tab direto no módulo não avisa a casca, e a rota que ela
   entrega depois de o módulo ficar pronto (quadro com a aba e o período, ou a pasta que reconecta) volta para a aba dela (#aba=mapa), levando o
   botão #cadProp. Depois da aba, o botão é procurado de novo a cada tentativa até a caixa abrir. */
async function propostas(p, f, espera) {
  await p.locator('main').getByText('Configuração', { exact: true }).first().click();
  await f.waitForFunction(() => App.tab === 'config' && location.hash === '#aba=config' && !!document.getElementById('cadProp'), null, { timeout: 30000 });
  await f.waitForFunction(() => { if (document.getElementById('cdCaixa')) return true; const b = document.getElementById('cadProp'); if (b && !b.disabled) b.click(); return !!document.getElementById('cdCaixa'); }, null, { timeout: 30000 });
  if (espera) await f.waitForSelector(espera);
}
module.exports = { sha, EM, K, prop, foto, jpg, receber, arquivos, poe, baseLinha, cadastro, portal, linha, passo1, cadNaLinha, propostas };
