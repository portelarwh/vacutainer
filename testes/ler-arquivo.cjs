// LEITOR-ARQUIVO (24/12/2026): leitura de um arquivo da pasta de teste com o app gravando ao lado. O app troca o arquivo
// (createWritable + close): o File pego antes da troca dá NotReadableError no text() e, entre apagar e recriar, NotFoundError.
// Refaz getFileHandle + getFile + text só nesses dois erros (e, no __lerArquivo, no JSON cortado), até 10 vezes a cada 50 ms, e no fim diz qual arquivo e qual erro;
// qualquer outro erro sobe como está. Na página: __lerTexto(fonte, nome) e __lerArquivo(fonte, nome) (JSON), em que fonte é a
// pasta (FileSystemDirectoryHandle) ou uma função que devolve o handle do arquivo. Instalado como script de início das páginas.
const FONTE = `(() => {
  const ler = async (fonte, nome) => { let ultimo;
    for (let i = 0; i < 10; i++) {
      try { const h = typeof fonte === 'function' ? await fonte() : await fonte.getFileHandle(nome); return await (await h.getFile()).text(); }
      catch (e) { if (!e || (e.name !== 'NotReadableError' && e.name !== 'NotFoundError')) throw e; ultimo = e; await new Promise(r => setTimeout(r, 50)); }
    }
    throw Object.assign(new Error('não consegui ler ' + (nome || 'o arquivo') + ' em 10 tentativas: ' + ultimo.name + ' (' + ultimo.message + ')'), { name: ultimo.name });
  };
  /* arquivo cortado (JSON que não fecha, lido no meio de uma troca): relê, no mesmo limite de 10 vezes a cada 50 ms */
  const lerJson = async (fonte, nome) => { let ultimo;
    for (let i = 0; i < 10; i++) { const t = await ler(fonte, nome); try { return JSON.parse(t); } catch (e) { if (!(e instanceof SyntaxError)) throw e; ultimo = e; await new Promise(r => setTimeout(r, 50)); } }
    throw Object.assign(new Error('não consegui ler ' + (nome || 'o arquivo') + ' em 10 tentativas: arquivo cortado (' + ultimo.message + ')'), { name: 'SyntaxError' });
  };
  window.__lerTexto = ler; window.__lerArquivo = lerJson;
})();`;
module.exports = { FONTE, instalar: ctx => ctx.addInitScript({ content: FONTE }) };
