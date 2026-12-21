// Checklist de homologação (homologacao/): cada .json é válido e o HTML gerado está em dia, sem rede nem bases.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {versoes,doc,gerarHtml,validar} from '../../scripts/homologacao.mjs';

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
