// Idiomas: percorre a app e guarda os textos que aparecem no ecrã.
// Uso: LG=en node testes/idiomas-recolha.js  e depois  node testes/idiomas-falta.js en fin  (lista os textos que ficaram em português)
const {chromium,devices}=require('playwright');const fs=require('fs');
const dados=JSON.parse(fs.readFileSync(__dirname+'/dados-exemplo.json'));
const row=(pn,name,cid,cname,q,spare)=>({part:{part_num:pn,name,part_img_url:''},color:{id:cid,name:cname,rgb:'777777'},quantity:q,is_spare:!!spare});
const INV_SET=[row('3001','Brick 2 x 4',4,'Red',6),row('3020','Plate 2 x 4',0,'Black',4),row('3069b','Tile 1 x 2',15,'White',2,true)];
const INV_FIG=[row('3626c','Minifig Head',14,'Yellow',1),row('973c01','Torso',4,'Red',1),row('970c00','Legs',0,'Black',1)];
const REC=()=>{window.__TX=new Set();const add=s=>{if(s&&/[A-Za-zÀ-ÿ]/.test(s))window.__TX.add(s.replace(/\s+/g,' ').trim())};
 const A=['placeholder','title','aria-label','alt'];
 const scan=r=>{if(r.nodeType===3){add(r.nodeValue);return}if(r.nodeType!==1||r.nodeName==='SCRIPT'||r.nodeName==='STYLE')return;A.forEach(a=>add(r.getAttribute(a)));
  const w=document.createTreeWalker(r,5);let n;while((n=w.nextNode())){if(n.nodeType===3){if(n.parentNode&&!/SCRIPT|STYLE/.test(n.parentNode.nodeName))add(n.nodeValue)}else A.forEach(a=>add(n.getAttribute(a)))}};
 new MutationObserver(L=>L.forEach(r=>{if(r.type==='childList')r.addedNodes.forEach(scan);else if(r.type==='characterData')add(r.target.nodeValue);else scan(r.target)})).observe(document,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:A});
 document.addEventListener('DOMContentLoaded',()=>scan(document.documentElement));
 const C=window.confirm,Al=window.alert;window.confirm=m=>{add(String(m));return true};window.alert=m=>add(String(m));
 window.__dump=()=>{const keep=window.__TX;window.__TX=new Set();scan(document.documentElement);const fin=[...window.__TX];window.__TX=keep;fin.forEach(x=>keep.add(x));window.__FIN=(window.__FIN||[]).concat(fin);return [...keep].map(x=>'R:'+x).concat(fin.map(x=>'F:'+x))}};
(async()=>{const b=await chromium.launch();const all=new Set();
 for(const dev of ['iPhone 13']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'});const p=await c.newPage();await p.addInitScript(REC);
 p.on('dialog',d=>d.type()==='beforeunload'?d.accept():d.dismiss());
 await p.route(/rebrickable\.com\/api/,r=>{const u=r.request().url();
  if(/\/sets\/[^/]+\/parts/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({next:null,results:INV_SET})});
  if(/\/minifigs\/[^/]+\/parts/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({next:null,results:INV_FIG})});
  return r.fulfill({status:404,contentType:'application/json',body:'{}'})});
 await p.route(/bricklink|brickset|workers\.dev|cdn\.rebrickable/,r=>r.fulfill({status:404,body:''}));
 const dump=async()=>{try{(await p.evaluate(()=>window.__dump())).forEach(x=>all.add(x))}catch(e){}fs.writeFileSync('/tmp/offsets-textos-'+(process.env.LG||'')+'.json',JSON.stringify([...all]))};
 await p.goto('http://127.0.0.1:8765/index.html');
 await p.evaluate(d=>{localStorage.clear();localStorage.setItem('offsets.sets',JSON.stringify(d.sets));localStorage.setItem('offsets.figs',JSON.stringify(d.figs));
  localStorage.setItem('offsets.stock',JSON.stringify(d.stock));localStorage.setItem('offsets.key',JSON.stringify(d.cfg.rbKey));if(d.lang)localStorage.setItem('offsets.lang',JSON.stringify(d.lang))},{...dados,lang:process.env.LG||''});
 await p.reload();await p.waitForTimeout(1200);
 const fechar=()=>p.evaluate(()=>document.querySelectorAll('.ov.on').forEach(o=>o.classList.remove('on')));
 const tap=async s=>{try{await p.click(s,{timeout:500});await p.waitForTimeout(250);return true}catch(e){return false}};
 const tabs=await p.$$eval('.tab',a=>a.map(x=>x.dataset.t));
 for(const t of tabs){await tap(`.tab[data-t="${t}"]`);await p.waitForTimeout(500);
  for(const sel of ['#sort','#figSort','#figDest','#missSort','#missStock','#skSort','#skView']){const opts=await p.$$eval(sel+' option',a=>a.map(o=>o.value)).catch(()=>[]);
   for(const o of opts){await p.selectOption(sel,o,{timeout:400}).catch(()=>{});await p.waitForTimeout(150)}}
  await dump()}
 // fichas de sets
 await tap('.tab[data-t="all"]');const ids=await p.$$eval('.card[data-id]',a=>a.map(x=>x.dataset.id));
 for(const id of ids.filter((_,i)=>i%20===0).slice(0,22)){await tap(`.card[data-id="${id}"]`);await dump();
  for(const s of ['#togFig','#togPart','[id^=tog]']){await tap(s)}
  if(await tap('#btnParts')){await p.waitForTimeout(400);await dump();if(await tap('#partsEdit')){await p.waitForTimeout(300);await tap('.prow [data-d="1"]');await tap('.prow [data-chk]');await tap('#pOnlyMiss');await dump();await tap('#pValReset');await dump()}}
  await fechar()}
 // novo set
 await tap('#fab');await dump();await p.fill('#iNum','99999',{timeout:500}).catch(()=>{});await tap('#btnSave');await dump();await fechar();
 // minifiguras
 await tap('.tab[data-t="figs"]');await p.waitForTimeout(500);const fids=await p.$$eval('[data-fc]',a=>a.map(x=>x.dataset.fc));
 for(const id of fids.filter((_,i)=>i%25===0).slice(0,25)){await tap(`[data-fc="${id}"]`);await dump();if(await tap('#fcParts')){await p.waitForTimeout(400);await dump()}await fechar();await tap('#fcSets');await dump();await fechar()}
 await tap('#fab');await dump();await fechar();
 // peças em falta
 await tap('.tab[data-t="miss"]');await p.waitForTimeout(500);const mks=await p.$$eval('#grid .mpc',a=>a.length);
 for(let i=0;i<Math.min(mks,15);i++){await p.click(`#grid .mpc:nth-of-type(${i+1}) .meta`).catch(()=>{});await p.waitForTimeout(100)}await dump();
 await tap('#grid .mpc.open .ok');await dump();await fechar();
 // armazém
 await tap('.tab[data-t="stock"]');await p.waitForTimeout(800);await dump();
 const gs=await p.$$eval('[data-drawer]',a=>a.map(x=>x.dataset.drawer));for(const g of gs.slice(0,6)){await tap(`[data-drawer="${g}"]`);await dump();await fechar()}
 await tap('#skFreeBtn');await dump();await fechar();
 const q=await p.$('#qs');if(q){await q.fill('brick',{timeout:500}).catch(()=>{});await p.waitForTimeout(600);await dump();const h=await p.$('.ghit,.skc');if(h){await h.click().catch(()=>{});await dump();await fechar()}}
 // definições e outros
 for(const s of ['#btnCfg','#btnCat','#btnImport','#btnMont','[data-act]']){if(await tap(s)){await dump();await fechar()}}
 const btns=await p.$$eval('header button,.top button,button[id^=btn]',a=>a.map(x=>x.id).filter(Boolean));
 for(const id of btns){if(['btnSave','btnDel'].includes(id))continue;if(await tap('#'+id)){await dump();await fechar()}}
 await dump();
 // outras páginas
 for(const pg of ['spares.html','parts.html','cores.html','catalogo.html','lista-pecas-app.html']){await p.goto('http://127.0.0.1:8765/'+pg,{timeout:8000}).catch(()=>{});await p.waitForTimeout(1200);
  const bs=await p.$$('button');for(const x of bs.slice(0,15)){await x.click({timeout:300}).catch(()=>{});await p.waitForTimeout(80)}await dump()}
 await c.close()}
 fs.writeFileSync('/tmp/offsets-textos-'+(process.env.LG||'')+'.json',JSON.stringify([...all]));console.log('textos recolhidos:',all.size);await b.close()})();
