// Gera Plataforma-grande.html: cópia com o cenário multiplicado. Uso: node escala.cjs <fator>
const fs=require('fs'),h=require('../html.cjs');
// Uso: SAIDA=/tmp/grande.html node gerar-base-grande.cjs <fator> (NLP/NEV ajustam LPs e eventos); ou require(...).gerar(fator) devolve {html,resumo} (usado pelo teste desempenho-abas).
function gerar(F){F=F||1;
const app=h.load();const j=JSON.parse(app.text('dados/cenario'));const b=j.bases;
const addDays=(iso,d)=>{const t=new Date(iso.slice(0,10)+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+d);return t.toISOString().slice(0,10)+iso.slice(10)};
const ref=j.referencia;
const clone=o=>JSON.parse(JSON.stringify(o));
// GEL
const lp0=b.gel.lps;const lps=[];
for(let i=0;i<(+process.env.NLP||800)*F;i++){const x=clone(lp0[i%lp0.length]);x.lp=String(40178300000+i);x.batch=String(6100000+(i%400));x.refId=String(100000000+(i%900));
 const d=-(i%700);x.expiry=addDays(x.expiry,200-(i%500));x.createdOn=addDays(x.createdOn,d);x.firstSeen=addDays(x.firstSeen,d);x.lastSeen=addDays(x.lastSeen,d>-300?0:d);
 if(i%5) {x.state='baixado';} lps.push(x)}
b.gel.lps=lps;
const ev0=b.gel.events[0];b.gel.events=[];
for(let i=0;i<(+process.env.NEV||3000)*F;i++){const e=clone(ev0);e.id='E'+i;e.lp=lps[i%lps.length].lp;e.at=addDays(e.at,-(i%700));e.wo=String(100000000+(i%900));e.kg=50+(i%150);b.gel.events.push(e)}
const pl=b.gel.prodlog;const pk=Object.keys(pl)[0];const base=pl[pk];b.gel.prodlog={};
for(let i=0;i<365*F;i++){const d=addDays(pk,-i);const x=clone(base);x.date=d;b.gel.prodlog[d]=x}
// PERDAS
const r0=b.perdas.rows;b.perdas.rows=[];
for(let i=0;i<(+process.env.NEV||3000)*F;i++){const x=clone(r0[i%r0.length]);x.id='r'+i;x.ordem=String(100000000+i);x.lote=String(6000000+i);const m=i%36;const dt=new Date(Date.UTC(2026,10-m,1));x.per=dt.toISOString().slice(0,7);x.comp=String(1000000+(i%300));x.compDesc='Componente '+(i%300);x.prod=String(360000+(i%40));x.cat=x.prod;x.prodDesc='Produto '+(i%40);x.dSap=(i%97)*3.1-90;x.dEstr=(i%53)*1.7;x.dPreco=(i%31)*.9;x.dEmp=x.dEstr+x.dPreco;x.qT+=i;x.qR+=i*1.02;x.cT=x.qT*0.041;x.cR=x.qR*0.041;b.perdas.rows.push(x)}
const c0=b.perdas.comments[0],a0=b.perdas.actions[0];b.perdas.comments=[];b.perdas.actions=[];
for(let i=0;i<200*F;i++){const c=clone(c0);c.id='c'+i;if(c.ordem!==undefined)c.ordem=String(100000000+(i*13)%20000);b.perdas.comments.push(c)}
for(let i=0;i<60*F;i++){const c=clone(a0);c.id='a'+i;if(c.ordem!==undefined)c.ordem=String(100000000+(i*17)%20000);b.perdas.actions.push(c)}
// EQUIP
const eq0=b.cad.equipamentos;const eqs=[];
for(let i=0;i<40*F;i++){const x=clone(eq0[i%eq0.length]);x.codigo='EQ'+String(100+i);x.nome=(x.nome||'Equipamento')+' '+i;eqs.push(x)}
b.cad.equipamentos=eqs;
const os0=b.equip.os[0],ev1=b.equip.eventos[0];b.equip.os=[];b.equip.eventos=[];
for(let i=0;i<(+process.env.NLP||800)*F;i++){const o=clone(os0);o.id='OS-'+i;o.equipamento=eqs[i%eqs.length].codigo;o.status=['aberta','em andamento','concluída','concluída','concluída'][i%5];o.programadaPara=addDays(ref,-(i%600)+30);o.criadaEm=addDays(ref,-(i%600))+'T02:21:38.886Z';o.apontamentos=[{id:'ap'+i,em:o.criadaEm,por:'R. Nunes',texto:'Apontamento '+i,horas:1.5}];b.equip.os.push(o);
 for(let k=0;k<4;k++){const e=clone(ev1);e.id='e'+i+'_'+k;e.os=o.id;e.em=o.criadaEm;b.equip.eventos.push(e)}}
const t0=b.equip.tags[0];b.equip.tags=[];for(let i=0;i<60*F;i++){const t=clone(t0);t.codigo=eqs[i%eqs.length].codigo+'-T'+i;t.equipamento=eqs[i%eqs.length].codigo;b.equip.tags.push(t)}
const out=app.html.replace(/(<textarea data-vac-source="dados\/cenario" spellcheck="false">)[\s\S]*?(<\/textarea>)/,(_,a,z)=>a+h.encode(JSON.stringify(j))+z);
return {html:out,resumo:'ok '+(out.length/1e6).toFixed(1)+'MB lps '+lps.length+' events '+b.gel.events.length+' rows '+b.perdas.rows.length+' os '+b.equip.os.length};

}
module.exports={gerar};
if(require.main===module){const r=gerar(+process.argv[2]||1);fs.writeFileSync(process.env.SAIDA||'/tmp/Plataforma-grande.html',r.html);console.log(r.resumo)}
