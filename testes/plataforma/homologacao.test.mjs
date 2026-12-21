// Checklist de homologação (homologacao/): cada .json é válido e o HTML gerado está em dia, sem rede nem bases.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {versoes,doc,gerarHtml,validar,validarImplantacao,gerarImplantacaoHtml} from '../../scripts/homologacao.mjs';

test('há ao menos um checklist de homologação',()=>{assert.ok(versoes().length>=1);});
for(const v of versoes()){
  test('homologação '+v+': dados válidos e HTML em dia',()=>{
    const d=doc(v);
    assert.equal(d.versao,v);
    assert.deepEqual(validar(d),[]);
    const html=readFileSync('homologacao/Homologacao-'+v+'.html','utf8');
    assert.equal(html,gerarHtml(d),'rode node scripts/homologacao.mjs '+v);
    const codigo=html.replace(/const DOC=.*;\n/,'');
    assert.doesNotMatch(codigo,/https?:\/\/|fetch\(|XMLHttpRequest|WebSocket|sendBeacon/,'a página não acessa a rede');
    assert.doesNotMatch(codigo,/showDirectoryPicker|showOpenFilePicker|FileSystem|indexedDB/,'a página não lê nem grava bases');
  });
}
test('validação recusa decisão sem opções e item repetido',()=>{
  const e=validar({versao:'1.0.0',titulo:'x',grupos:[{id:'g',nome:'G',itens:[{id:'A',t:'decisao',tit:'a'},{id:'A',t:'teste',tit:'b'}]}]});
  assert.ok(e.some(x=>/decisão sem opções/.test(x)));
  assert.ok(e.some(x=>/item repetido/.test(x)));
});
// Roteiro de implantação (bloco opcional "implantacao" no .json da versão): HTML em dia, sem rede nem bases, ligado ao checklist.
for(const v of versoes().filter(v=>doc(v).implantacao)){
  test('roteiro '+v+': HTML em dia',()=>{
    const d=doc(v);
    assert.deepEqual(validarImplantacao(d.implantacao),[]);
    const html=readFileSync('homologacao/Implantacao-'+v+'.html','utf8');
    assert.equal(html,gerarImplantacaoHtml(d),'rode node scripts/homologacao.mjs '+v);
    const codigo=html.replace(/const DOC=.*;\n/,'');
    assert.doesNotMatch(codigo,/https?:\/\/|fetch\(|XMLHttpRequest|WebSocket|sendBeacon/,'o roteiro não acessa a rede');
    assert.doesNotMatch(codigo,/showDirectoryPicker|showOpenFilePicker|FileSystem|indexedDB/,'o roteiro não lê nem grava bases');
  });
  test('checklist e roteiro '+v+' se ligam',()=>{
    assert.match(readFileSync('homologacao/Homologacao-'+v+'.html','utf8'),new RegExp('href="Implantacao-'+v.replace(/\./g,'\\.')+'\\.html"'));
    assert.match(readFileSync('homologacao/Implantacao-'+v+'.html','utf8'),new RegExp('href="Homologacao-'+v.replace(/\./g,'\\.')+'\\.html"'));
  });
}
test('há roteiro de implantação na 3.2.129',()=>{assert.ok(doc('3.2.129').implantacao,'bloco implantacao no 3.2.129.json');});
test('validarImplantacao recusa passo sem título e id repetido',()=>{
  const e=validarImplantacao({passos:[{id:'A',tit:'a'},{id:'A',tit:'b'}],porAparelho:[{id:'B'}]});
  assert.ok(e.some(x=>/passo sem título/.test(x)));
  assert.ok(e.some(x=>/passo repetido/.test(x)));
  assert.ok(validar({versao:'1.0.0',titulo:'x',grupos:[{id:'g',nome:'G',itens:[{id:'A',t:'teste',tit:'a'}]}],implantacao:{passos:[{id:'A'}]}}).some(x=>/passo sem título/.test(x)),'validar() também confere o roteiro');
});
