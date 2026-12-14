// Gera testes/dados-exemplo.json: uma cópia de segurança falsa, grande e variada, parecida com uma coleção real.
// Inclui formatos antigos e casos raros de propósito (minifiguras com ficha própria, vendidas, soltas, peças em falta, stock...).
// Uso: node testes/gerar-dados.js
const fs=require('fs'),path=require('path');
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
const pick=a=>a[Math.floor(rnd()*a.length)],int=(a,b)=>a+Math.floor(rnd()*(b-a+1)),chance=p=>rnd()<p;
const THEMES=[['Star Wars','Episode IV-VI'],['City','Police'],['Ninjago','Dragons Rising'],['Technic',''],['Creator','Creator 3-in-1'],['Harry Potter',''],['Friends',''],['Icons','Botanicals'],['Marvel','Avengers'],['Ideas','']];
const COLORS=[[0,'Black','05131D'],[4,'Red','C91A09'],[15,'White','FFFFFF'],[14,'Yellow','F2CD37'],[2,'Green','237841'],[1,'Blue','0055BF'],[71,'Light Bluish Gray','A0A5A9'],[297,'Pearl Gold','CC9C2B']];
const PARTS=[['3001','Brick 2 x 4'],['3004','Brick 1 x 2'],['3020','Plate 2 x 4'],['3023','Plate 1 x 2'],['3069b','Tile 1 x 2'],['3626c','Minifig Head'],['973c01','Torso'],['970c00','Legs'],['katana','Katana'],['4073','Plate Round 1 x 1']];
const part=(pq)=>{const [pn,nm]=pick(PARTS),[ci,cn,rgb]=pick(COLORS);return {k:pn+'|'+ci,part:pn,name:nm,img:'',colorId:ci,color:cn,rgb,pq:pq||1}};
const sets=[],figs={},now=Date.parse('2026-11-01');
const N=420;
for(let i=0;i<N;i++){
 const [theme,sub]=pick(THEMES),dest=pick(['col','col','col','ven','ven','vend']),num=String(10000+i*7)+(chance(.1)?'-2':'-1');
 const s={id:'s'+i,num,name:theme+' set '+i,theme,sub,year:int(1999,2026),parts:int(30,3000),dest,
  estado:dest==='col'?'expo':pick(['novo','usado',undefined]),completo:pick([1,1,0,undefined]),caixa:pick([1,0,undefined]),instr:pick([1,0,undefined]),
  paid:chance(.8)?int(5,400):null,rrp:chance(.6)?int(10,500):null,val:chance(.5)?int(10,600):null,int:chance(.7)?String(int(1,999)):'',loc:chance(.3)?'Estante '+int(1,9):'',
  img:'',updated:now-int(0,3e10)};
 if(dest==='vend'){s.sale=int(10,500);s.prevDest=pick(['col','ven']);s.dateSold='2026-0'+int(1,9)+'-1'+int(0,9)}
 if(chance(.15))s.compAuto=true;
 if(chance(.1))s.figs=int(1,6); // formato antigo: só o número de minifiguras
 else if(chance(.85)){
  s.minifigs=[];const nf=int(0,6);
  for(let j=0;j<nf;j++){
   const m={id:'fig-'+String(int(1,4000)).padStart(6,'0'),name:'Minifig '+i+'.'+j,qty:chance(.15)?pick([2,3,'2']):1,img:''};
   if(chance(.15))m.missing=chance(.8)?1:'1';
   if(chance(.1))m.mp=[part(),part(2)].map(p=>({...p,missing:int(1,p.pq)}));
   s.minifigs.push(m);
   const q=+m.qty||1;
   for(let k=1;k<=q;k++){const key=`${m.id}@${s.id}#${k}`;
    if(chance(.25))figs[key]={name:m.name+(chance(.3)?' (editada)':''),dest:chance(.4)?(dest==='vend'?'vend':dest):undefined,estado:chance(.4)?s.estado:undefined,theme:chance(.3)?theme:undefined,notes:chance(.2)?'nota':undefined};
   }
   // minifigura vendida à parte, que veio deste set
   if(chance(.05)){m.missing=(+m.missing||0)+1;figs[m.id+'~2']={loose:true,dest:'vend',ref:m.id,fromSet:s.id,fromNo:num.replace(/-1$/,''),name:m.name,img:'',int:'',sold:int(3,40)}}
  }
 }
 if(chance(.25)){s.missParts=[];for(let j=int(1,5);j>0;j--){const p=part();s.missParts.push({...p,missing:int(1,4)})}}
 // peças confirmadas no Gestor de peças (V7.9.4: "onde ir buscar" nos usados à venda); algumas faltas com quantidade (contadas só em parte)
 if(chance(.3)){s.partsChecked=[];for(let j=int(1,8);j>0;j--)s.partsChecked.push(part().k);s.partsCheckedDate='2026-10-0'+int(1,9)}
 if(s.missParts&&chance(.5))s.missParts.forEach(p=>{p.qty=(+p.missing)+int(0,3)});
 if(chance(.05))s.man={a:1};
 if(chance(.05))s.missParts=[];
 sets.push(s);
}
// minifiguras soltas (fora de sets)
for(let i=0;i<120;i++){const id=chance(.8)?'fig-'+String(int(1,4000)).padStart(6,'0')+(chance(.2)?'~'+int(2,4):''):'sw'+String(int(1,1300)).padStart(4,'0');
 if(figs[id])continue;
 figs[id]={loose:true,dest:pick(['col','ven','vend']),estado:pick(['novo','usado',undefined]),name:'Solta '+i,img:'',int:chance(.7)?'M'+(i+1):'',paid:chance(.5)?int(1,30):undefined,theme:pick(THEMES)[0]};
 if(figs[id].dest==='vend')figs[id].sold=int(2,50);
 if(chance(.15))figs[id].mp=[{...part(),missing:1}];
 if(chance(.05))figs[id].mp=[];
}
// formato antigo: ficha guardada só com o número da minifigura (a app converte no arranque)
const someSetFig=sets.find(s=>s.minifigs&&s.minifigs.length&&s.dest!=='vend');
if(someSetFig){const m=someSetFig.minifigs[0];figs[m.id]={name:'ficha antiga',int:'M900',notes:'antiga'}}
// stock de peças
const stock={g:{},n:{},p:{},size:120,k:[{t:'',n:100},{t:'Caixa',n:15},{t:'Prateleira',n:3},{t:'Saco',n:2}]}; // número de gavetas mudado (V7.8.5); tipos de arrumação (V8.5.4)
const CATS=JSON.parse(fs.readFileSync(path.join(__dirname,'..','pecas.json'))).c;
CATS.forEach((c,i)=>{if(chance(.6))stock.g[c[0]+'|'+c[1]]=Math.min(120,i%118+1)}); // categoria -> gaveta (as que faltam a app arruma)
for(let g=1;g<=10;g++)if(chance(.5))stock.n[g]='Gaveta '+g;
['3001','3004','3020','3023','3069b','4073','3005','3010'].forEach(id=>{stock.p[id]=chance(.5)?{c:[{cor:pick(COLORS)[1],q:pick([5,'',999])}]}:{}});
// V8.4.0: linhas com estado, preços por peça e nota (todos opcionais; às vezes só alguns, às vezes com texto nos preços antigos)
['3022','3666','3710','2780','6558','3623'].forEach(id=>{const c=[];const n=1+Math.floor(rnd()*3);
 for(let i=0;i<n;i++){const o={cor:pick(COLORS)[1],q:pick([1,12,'',999,40])};if(chance(.7))o.e=pick(['novo','usado','mau']);if(chance(.6))o.pc=pick([0.03,0.1,0.25]);if(chance(.5))o.pv=pick([0.05,0.2,0.5]);if(chance(.3))o.nota=pick(['lote da feira','do set 6020','limpas']);if(chance(.15)){o.m=true;if(chance(.5))o.q=''}c.push(o)}
 stock.p[id]={t:'2026-11-0'+(1+Math.floor(rnd()*9)),c}});
// V8.6.2: peças de minifiguras com gaveta própria (cabeças, troncos, pernas, chapéus, escudos, Body Wear) e variantes que não estão na lista
['3626bpb0001','973pb0012c01','970c00','3624','3846','2524','973pr9999c01','970c00pr9999'].forEach(id=>{stock.p[id]=chance(.5)?{t:'2026-12-01',c:[{cor:pick(COLORS)[1],q:pick([1,3,''])}]}:{}});
// V8.7.1: lista de preços a rever do BrickLink (algumas linhas de itens que já não existem, e uma estragada) e fórmula do preço sugerido
const fk=Object.keys(figs),pk=Object.keys(stock.p||{});
const blRev=[{k:'s|'+sets[3].id,t:'s',id:sets[3].id,lab:String(sets[3].num)+' · '+sets[3].name,w:'miss',x:'R',v:sets[3].val??null,d:'2026-12-01'},
 {k:'s|naoexiste',t:'s',id:'naoexiste',lab:'99999 · já não existe',w:'notfound',v:null,d:'2026-12-01'},
 ...(fk.length?[{k:'f|'+fk[0],t:'f',id:fk[0],lab:fk[0],w:'nobl',v:figs[fk[0]].val??null,d:'2026-12-02'}]:[]),
 ...(pk.length&&stock.p[pk[0]].c&&stock.p[pk[0]].c[0]?[{k:'p|'+pk[0]+'|'+(stock.p[pk[0]].c[0].cor||'')+'|'+(stock.p[pk[0]].c[0].e||''),t:'p',id:pk[0],cor:stock.p[pk[0]].c[0].cor||'',e:stock.p[pk[0]].c[0].e||'',lab:pk[0],w:'color',v:stock.p[pk[0]].c[0].pv??null,d:'2026-12-03'}]:[]),
 null,{k:'x'}];
const backup={app:'OFFsets',version:'teste',exported:new Date(now).toISOString(),cfg:{rbKey:'chave-falsa',bsUrl:'',blForm:'((N+R)/2+J)/2'},blRev,sets,figs,stock};
fs.writeFileSync(path.join(__dirname,'dados-exemplo.json'),JSON.stringify(backup));
console.log('sets',sets.length,'fichas de minifiguras',Object.keys(figs).length,'tamanho',Math.round(JSON.stringify(backup).length/1024)+' KB');
