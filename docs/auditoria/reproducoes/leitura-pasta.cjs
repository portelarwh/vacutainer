/* global App, vacPagina, window, document, location, Event, dispatchEvent */
const { performance } = require("node:perf_hooks");
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const assert=require('node:assert/strict');
const file=path.resolve('testes/plataforma/pasta-ficticia.cjs');
const mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));
const template=fs.readFileSync(file,'utf8');
const anchor='  p.on(\'pageerror\'';
assert.ok(template.includes(anchor));
mod._compile(template.replace(anchor,`  await ctx.addInitScript(() => {
    const original = Blob.prototype.text;
    Blob.prototype.text = function () {
      if (this instanceof File && /(?:base|cadastros)\\.json$/.test(this.name)) {
        (top.__auditReads ??= []).push({ file: this.name, bytes: this.size, frame: window === top ? 'casca' : window.frameElement?.title });
      }
      return original.call(this);
    };
  });
`+anchor),file);
mod.exports('oee','Módulo Produção',async (oee,p)=>{
  const waitFrame=async name=>{
    const f=await(await p.locator('iframe[title="Módulo '+name+'"]').elementHandle()).contentFrame();
    await f.waitForFunction(()=>vacPagina.pronto()&&vacPagina.conectado(),null,{timeout:30000});
    return f;
  };
  await waitFrame('Produção');
  const reset=()=>p.evaluate(()=>{window.__auditReads=[]});
  const stats=()=>p.evaluate(()=>({leituras:window.__auditReads??[], bytes:(window.__auditReads??[]).reduce((s,r)=>s+r.bytes,0)}));
  const act=async(name,fn)=>{
    await reset();const ini=performance.now();await fn();const ms=Math.round(performance.now()-ini);
    await p.waitForTimeout(550);
    console.log(name,ms,JSON.stringify(await stats()));
  };
  const route=hash=>p.evaluate(h=>{ location.hash=h },hash);
  await act('produção: lançar após conectar',async()=>{
    await route('#/oee?rota=%23aba%3Dlaunch');
    await oee.waitForFunction(()=>App.tab==='launch');
  });
  let equip;
  await act('equipamentos: primeira abertura',async()=>{
    await route('#/equip?rota=%23aba%3Dequip');
    equip=await waitFrame('Equipamentos');
    await equip.locator('[data-eq]').first().waitFor();
  });
  await act('equipamentos: ficha já conectado',async()=>{
    const item=equip.locator('[data-eq]:not(.on)').first();
    const id=await item.getAttribute('data-eq');
    await item.click();
    await equip.waitForFunction(id=>document.querySelector('.ficha h2')?.textContent.includes(id),id);
  });
  await act('equipamentos: segundo clique sem sair da ficha',async()=>{
    const item=equip.locator('[data-eq]:not(.on)').first();
    const id=await item.getAttribute('data-eq');
    await item.click();
    await equip.waitForFunction(id=>document.querySelector('.ficha h2')?.textContent.includes(id),id);
  });
  await act('equipamentos: disparo isolado de foco no iframe',async()=>{
    await equip.evaluate(()=>{ const before=Date.now; Date.now=()=>before()+3000; try{dispatchEvent(new Event('focus'))}finally{Date.now=before} });
  });
  await act('voltar a produção já aberta',async()=>{
    await route('#/oee?rota=%23aba%3Dlaunch');
    await p.locator('iframe[title="Módulo Produção"]').waitFor();
  });
  await act('foco da janela',async()=>{
    await p.evaluate(()=>dispatchEvent(new Event('focus')));
    await p.getByRole('button',{name:'Atualizar',exact:true}).waitFor();
  });
}).catch(e=>{console.error(e);process.exitCode=1});
