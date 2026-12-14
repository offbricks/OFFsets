// Teste geral da app com a coleção de exemplo grande (testes/dados-exemplo.json).
// Abre a app com esses dados, passa por todos os separadores, abre fichas de sets e de minifiguras,
// o Gestor de peças, a pesquisa, o stock e as definições, e mostra qualquer erro.
// Uso: (na pasta do projecto) python3 -m http.server 8765 --bind 127.0.0.1  e depois  node testes/teste-app.js [pasta-para-fotos]
// Noutro idioma: APP_LANG=en node testes/teste-app.js  (ou APP_LANG=da)
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const URL=process.env.APP_URL||'http://127.0.0.1:8765/index.html',FOTOS=process.argv[2];
const dados=JSON.parse(fs.readFileSync(path.join(__dirname,'dados-exemplo.json')));
// respostas falsas do Rebrickable (inventário pequeno para qualquer set ou minifigura)
const row=(pn,name,cid,cname,q,spare)=>({part:{part_num:pn,name,part_img_url:''},color:{id:cid,name:cname,rgb:'777777'},quantity:q,is_spare:!!spare});
const INV_SET=[row('3001','Brick 2 x 4',4,'Red',6),row('3020','Plate 2 x 4',0,'Black',4),row('3069b','Tile 1 x 2',15,'White',2,true)];
const INV_FIG=[row('3626c','Minifig Head',14,'Yellow',1),row('973c01','Torso',4,'Red',1),row('970c00','Legs',0,'Black',1),row('katana','Katana',297,'Pearl Gold',2)];
(async()=>{
 const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});const p=await c.newPage();
 const erros=[];let passo='arranque';
 p.on('pageerror',e=>erros.push(`[${passo}] ${e.message} @ ${(e.stack||'').split('\n')[1]||''}`.trim()));
 p.on('dialog',d=>d.dismiss());
 await p.route(/rebrickable\.com\/api/,r=>{const u=r.request().url();
  if(/\/sets\/[^/]+\/parts/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({next:null,results:INV_SET})});
  if(/\/minifigs\/[^/]+\/parts/.test(u))return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({next:null,results:INV_FIG})});
  return r.fulfill({status:404,contentType:'application/json',body:'{}'})});
 await p.route(/bricklink\.com|brickset|workers\.dev|cdn\.rebrickable/,r=>r.fulfill({status:404,body:''}));
 await p.goto(URL);
 await p.evaluate(d=>{localStorage.clear();localStorage.setItem('offsets.sets',JSON.stringify(d.sets));localStorage.setItem('offsets.figs',JSON.stringify(d.figs));
  localStorage.setItem('offsets.stock',JSON.stringify(d.stock));localStorage.setItem('offsets.key',JSON.stringify(d.cfg.rbKey));if(d.blRev)localStorage.setItem('offsets.blrev',JSON.stringify(d.blRev));if(d.cfg.blForm)localStorage.setItem('offsets.blform',JSON.stringify(d.cfg.blForm));if(d.lg)localStorage.setItem('offsets.lang',JSON.stringify(d.lg))},{...dados,lg:process.env.APP_LANG||''}); // APP_LANG=en ou da para testar noutro idioma
 const t0=Date.now();await p.reload();await p.waitForTimeout(1000);
 const fechar=()=>p.evaluate(()=>document.querySelectorAll('.ov.on').forEach(o=>o.classList.remove('on')));
 const txt=async s=>(await p.$eval(s,e=>e.innerText.replace(/\s+/g,' ')).catch(()=>'(não aparece)'));
 console.log('Versão:',await p.evaluate(()=>(document.querySelector('#ver')||{}).textContent||'?'),'· arranque',Date.now()-t0,'ms');
 const topo=await txt('#statsC');console.log('Resumo do topo:',topo.slice(0,200));
 if(topo.length<20)erros.push('[arranque] o resumo do topo não aparece (a app parou ao abrir)'); if(FOTOS)await p.screenshot({path:FOTOS+'/teste-topo.png'});
 const tabs=await p.$$eval('.tab',a=>a.map(x=>x.dataset.t));
 for(const t of tabs){passo='separador '+t;
  if(!(await p.$(`.tab[data-t="${t}"].on`)))await p.click(`.tab[data-t="${t}"]`).catch(e=>erros.push(`[${passo}] não deu para tocar`));
  await p.waitForTimeout(500);
  console.log(`Separador ${t}:`,(await p.$$('.card')).length,'cartões de sets,',(await p.$$('[data-fid]')).length,'minifiguras,',(await p.$$('.mpc')).length,'peças em falta');
  if(t==='all'&&!(await p.$$('.card')).length)erros.push('[separador all] não aparece nenhum set');
  if(FOTOS)await p.screenshot({path:`${FOTOS}/teste-${t}.png`});
 }
 // fichas de sets
 passo='fichas de sets';
 if(!(await p.$('.tab[data-t="all"].on')))await p.click('.tab[data-t="all"]');await p.waitForTimeout(300);
 const ids=await p.$$eval('.card[data-id]',a=>a.map(x=>x.dataset.id));
 const amostra=ids.filter((_,i)=>i%Math.max(1,Math.floor(ids.length/12))===0).slice(0,12);
 for(const id of amostra){passo='ficha do set '+id;
  await p.click(`.card[data-id="${id}"]`).catch(()=>erros.push(`[${passo}] não abriu`));await p.waitForTimeout(250);
  if(await p.$('#btnParts:visible')){passo='gestor de peças do set '+id;await p.click('#btnParts');await p.waitForTimeout(600);await fechar();}
  await fechar();await p.waitForTimeout(100);
 }
 // fichas de minifiguras
 passo='minifiguras';await p.click('.tab[data-t="figs"]');await p.waitForTimeout(400);
 const fids=await p.$$eval('[data-fc]',a=>a.map(x=>x.dataset.fc));
 for(const id of fids.filter((_,i)=>i%Math.max(1,Math.floor(fids.length/10))===0).slice(0,10)){passo='ficha da minifigura '+id;
  await p.click(`[data-fc="${id}"]`).catch(()=>erros.push(`[${passo}] não abriu`));await p.waitForTimeout(250);
  if(await p.$('#fcParts:visible')){passo='peças da minifigura '+id;await p.click('#fcParts');await p.waitForTimeout(500)}
  await fechar();await p.waitForTimeout(100);
 }
 // peças em falta: marcar uma como encontrada
 passo='peças em falta';await p.click('.tab[data-t="miss"]');await p.waitForTimeout(500);
 if(await p.$('.mpc .ok')){await p.click('#grid .mpc .meta');await p.waitForTimeout(150); // abrir a peça mostra os sets e o ✓
  await p.click('#grid .mpc.open .ok');await p.waitForTimeout(200);if(await p.$('#askYes:visible'))await p.click('#askYes');await p.waitForTimeout(300)}
 // stock: pesquisa
 passo='stock';await p.click('.tab[data-t="stock"]');await p.waitForTimeout(800);
 const q=await p.$('#qs');if(q){await q.fill('brick 1 x 2');await p.waitForTimeout(500)}
 // V8.4.0: ficha de uma peça com estado e preços (+ e −) e "Set desmontado"
 passo='stock: ficha da peça';await p.fill('#qs','3710');await p.waitForTimeout(500);
 const pc=await p.$('#grid [data-part="3710"] .gt');if(pc){await pc.click();await p.waitForTimeout(300);
  const plus=await p.$('#spCols [data-q="1"]:not([disabled])');if(plus){await plus.click();await p.waitForTimeout(150)}
  console.log('Ficha da peça 3710:',await txt('#spCols .sktl .meta').catch(()=>''),'| total:',await txt('#spTot').catch(()=>''));await fechar()}
 else erros.push('['+passo+'] a peça 3710 não aparece na procura');
 await p.fill('#qs','');passo='stock: set desmontado';
 if(await p.$('#skLotBtn')){await p.click('#skLotBtn');await p.waitForTimeout(300);
  // escreve o número de um set que tenha várias cópias (tem de mostrar a lista para escolher)
  const num=await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('offsets.sets')).filter(s=>s.dest!=='vend'),c={};S.forEach(s=>{const n=String(s.num).replace(/-\d+$/,'');c[n]=(c[n]||0)+1});return Object.keys(c).find(n=>c[n]>1)||String(S[0].num)});
  await p.fill('#lotNum',num);await p.waitForTimeout(300);const opts=await p.$$('#lotPick button[data-id]');
  console.log('Set desmontado: número',num,'→',opts.length,'set(s) para escolher');if(!opts.length)erros.push('['+passo+'] o número '+num+' não mostrou nenhum set');
  if(opts.length){await opts[opts.length-1].click();await p.waitForTimeout(1500)}
  console.log('Set desmontado:',await txt('#lotMsg'));
  // juntar: o set sai da lista e as minifiguras ficam soltas; Desfazer põe tudo como estava
  const conta=()=>p.evaluate(()=>[JSON.parse(localStorage.getItem('offsets.sets')).length,localStorage.getItem('offsets.figs').length,JSON.stringify(JSON.parse(localStorage.getItem('offsets.stock')).p).length].join('/'));
  const c0=await conta();
  if(!(await p.$eval('#lotGo',e=>e.disabled))){await p.click('#lotGo');await p.waitForTimeout(400);const c1=await conta();console.log('Set desmontado, juntar:',await txt('#lotMsg'));
   if(c1===c0)erros.push('['+passo+'] juntar não mudou nada');
   await p.click('#lotUndo');await p.waitForTimeout(400);const c2=await conta();if(c2!==c0)erros.push('['+passo+'] Desfazer não pôs tudo como estava ('+c0+' → '+c2+')')}
  await fechar()}else erros.push('['+passo+'] falta o botão');
 // definições
 passo='definições';const cfg=await p.$('#btnCfg,#btnSettings,[aria-label*="Defini"]');if(cfg){await cfg.click().catch(()=>{});await p.waitForTimeout(300);await fechar()}
 // voltar a abrir a app (os dados gravados continuam a abrir?)
 passo='reabrir';await p.reload();await p.waitForTimeout(800);
 console.log('Depois de reabrir:',(await p.$$('.card')).length+(await p.$$('[data-fid]')).length>0||(await txt('#statsC')).length>20?'ok':'NADA APARECE');
 console.log(erros.length?'ERROS:\n - '+erros.join('\n - '):'Sem erros.');
 await b.close();process.exit(erros.length?1:0)})();
