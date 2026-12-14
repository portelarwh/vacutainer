// Linha 2.10.1 · Uma atualização preserva o destino do aparelho. Só cadastro recebido pode propor a troca.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
// O Linha avulso é gerado na hora (não fica no Git).
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bk-migracao-')),avulso=path.join(tmp,'Linha.html');
execFileSync(process.execPath,[path.resolve(__dirname,'../../scripts/celular-site.mjs'),'--arquivo',avulso],{stdio:'pipe'});
const fonte=fs.readFileSync(avulso,'utf8');fs.rmSync(tmp,{recursive:true,force:true});
const padrao={url:'https://script.google.com/macros/s/FICTICIO/exec',token:'ficticio'};
const outro={url:'https://script.google.com/macros/s/OUTRO/exec',token:'outro'};
const meta={bk:outro,geradoEm:'2027-01-01T00:00:00Z'};
(async()=>{
 const browser=await chromium.launch(require('./chromium.cjs')());
 try{
  const ctx=await browser.newContext({viewport:{width:360,height:640},isMobile:true,serviceWorkers:'block'});
  const app=fonte;
  await ctx.route('**/*',r=>r.request().url()==='http://localhost/Linha.html'?r.fulfill({contentType:'text/html; charset=utf-8',body:app}):r.abort());
  const p=await ctx.newPage(),erros=[];
  p.on('pageerror',e=>erros.push(e.name));
  await p.goto('http://localhost/Linha.html');
  const ler=()=>p.evaluate(()=>localStorage.getItem('linha.backup'));
  const iniciar=async dados=>{
   await p.evaluate(d=>{localStorage.clear();for(const [k,v] of Object.entries(d))localStorage.setItem(k,v)},dados);
   await p.reload();
  };
  assert.equal(await ler(),null,'novo começa sem backup');
  const dados={'linha.aparelho':'teste-1','mt.turnos':'[{"id":"turno"}]','mm.atend':'[{"id":"os"}]','linha.bk':'{"ok":"2026-12-10"}'};
  await iniciar(dados);
  assert.equal(await ler(),null);assert.match(await p.innerText('#bkAviso'),/QR privado/);
  await iniciar({...dados,'linha.backup':JSON.stringify({url:'',token:''})});
  assert.equal(await p.locator('#bkAviso').count(),0,'desligamento explícito não exige migração');
  await iniciar({...dados,"linha.backup":JSON.stringify({...padrao,auto:true,arq:true})});
  const salvo=await ler();
  assert.deepEqual([JSON.parse(salvo).url,JSON.parse(salvo).token],[padrao.url,padrao.token]);
  assert.deepEqual(await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(dados)),dados);
  await p.reload();assert.equal(await ler(),salvo);
  await p.click('#dados');await p.click('#bkCfg');assert.equal(await p.inputValue('#bkU'),padrao.url);
  assert.match(await p.innerText('#bkLocal'),/salva neste aparelho/);
  console.log('ok novo e atualização sem chave, dados intactos, reabertura sem padrão');

  await iniciar({'linha.meta':JSON.stringify(meta)});
  assert.equal(JSON.parse(await ler()).token,outro.token);
  for(const c of [{...padrao,ap:'teste',auto:false,arq:false},{url:'',token:'',auto:false},{url:padrao.url}]){
   const anterior=JSON.stringify(c);
   await iniciar({'linha.backup':anterior,'linha.meta':JSON.stringify(meta)});
   assert.equal(await ler(),anterior);

   await p.evaluate(m=>VAC_LINHA_QR.aplicar({a:'linha-cadastro',op:{rev:1},meta:{...m,geradoEm:'2027-02-01T00:00:00Z'}}),meta);
   await p.reload();assert.equal(await ler(),anterior);
  }
  console.log('ok cadastro prioritário sem chave, personalizado, desligado, parcial e cadastro comum sem troca');
  await iniciar({'linha.backup':'{'});
  assert.equal(await ler(),'{');assert.ok(await p.isVisible('#bkAviso'));
  await p.addInitScript(()=>{
   const set=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(k==='linha.backup'&&localStorage.getItem('testeCheio'))throw new DOMException('cheio','QuotaExceededError');
    return set.call(this,k,v);
   };
  });
  await iniciar({testeCheio:'1','linha.meta':JSON.stringify(meta)});
  assert.equal(await ler(),null);assert.match(await p.innerText('#bkAviso'),/espaço/);
  await p.evaluate(()=>localStorage.removeItem('testeCheio'));await p.reload();
  assert.equal(JSON.parse(await ler()).token,outro.token);assert.equal(await p.locator('#bkAviso').count(),0);
  assert.deepEqual(erros,[]);console.log('ok configuração ilegível, armazenamento cheio e nova tentativa');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
