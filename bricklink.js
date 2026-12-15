/* OFFbricks – ligação à API do BrickLink (V8.8.4), usada pelo OFFbricks e pelo OFFparts.
   As 4 chaves ficam só no dispositivo (localStorage offsets.blkeys). Cada pedido é assinado aqui (OAuth 1.0, HMAC-SHA1)
   e vai pelo intermediário da Cloudflare (o mesmo do Brickset, offsets.bsurl), porque o BrickLink não aceita pedidos diretos do navegador. */
(()=>{
const ls=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const oEnc=v=>encodeURIComponent(v).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
async function sign(method,url,K,ts,nonce){ // devolve o cabeçalho Authorization
 const u=new URL(url),base=u.origin+u.pathname,o={oauth_consumer_key:K.ck,oauth_token:K.tv,oauth_signature_method:'HMAC-SHA1',oauth_timestamp:String(ts),oauth_nonce:nonce,oauth_version:'1.0'};
 const ps=[...u.searchParams.entries(),...Object.entries(o)].map(([k,v])=>[oEnc(k),oEnc(v)]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]<b[1]?-1:a[1]>b[1]?1:0);
 const bstr=method+'&'+oEnc(base)+'&'+oEnc(ps.map(p=>p[0]+'='+p[1]).join('&'));
 const ck=await crypto.subtle.importKey('raw',new TextEncoder().encode(oEnc(K.cs)+'&'+oEnc(K.ts)),{name:'HMAC',hash:'SHA-1'},false,['sign']);
 const sig=btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC',ck,new TextEncoder().encode(bstr)))));
 return 'OAuth realm="", '+Object.entries({...o,oauth_signature:sig}).map(([k,v])=>k+'="'+oEnc(v)+'"').join(', ')}
const keys=()=>ls('offsets.blkeys')||{};
const url=()=>String(ls('offsets.bsurl')||'');
const has=()=>{const K=keys();return !!(url()&&K.ck&&K.cs&&K.tv&&K.ts)};
// pedido de leitura; erros: nourl, nokeys, net, oldworker, origin, ip, keys, notfound, api, http (e.raw = texto do BrickLink)
async function api(path,K){K=K||keys();const bs=url();
 if(!bs)throw new Error('nourl');if(!(K.ck&&K.cs&&K.tv&&K.ts))throw new Error('nokeys');
 const nonce=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
 const auth=await sign('GET','https://api.bricklink.com/api/store/v1'+path,K,Math.floor(Date.now()/1000),nonce);
 let r;try{r=await fetch(`${bs.replace(/\/+$/,'')}/?method=bl&path=${encodeURIComponent(path)}`,{headers:{Authorization:auth}})}catch(e){throw new Error('net')}
 let d=null;try{d=await r.json()}catch(e){}
 if(d&&d.meta&&d.meta.code===200)return d.data;
 const m=d?String((d.meta&&((d.meta.description||'')+' '+(d.meta.message||'')))||d.message||''):'',code=d&&d.meta&&d.meta.code;
 const er=new Error(d&&d.status==='error'&&/método/i.test(m)?'oldworker':/origem/i.test(m)?'origin':/IP_MISMATCH|\bIP\b/.test(m)?'ip':code===404||/NOT_FOUND|RESOURCE_NOT/i.test(m)?'notfound':/CONSUMER|TOKEN|SIGNATURE|OAUTH/i.test(m)||code===401?'keys':r.ok?'api':'http');
 er.raw=m.trim();throw er}
// cores do BrickLink (id e nome), guardadas 30 dias
async function colors(){const c=ls('offsets.blcolors');if(c&&Array.isArray(c.v)&&c.v.length&&Date.now()-c.t<30*864e5)return c.v;
 const d=await api('/colors');const v=(d||[]).map(x=>[x.color_id,String(x.color_name||'')]);
 try{localStorage.setItem('offsets.blcolors',JSON.stringify({t:Date.now(),v}))}catch(e){}return v}
const cNorm=s=>String(s||'').toLowerCase().replace(/grey/g,'gray').replace(/[^a-z0-9]/g,'');
async function colorId(name){if(!name)return null;const n=cNorm(name),L=await colors();const x=L.find(c=>cNorm(c[1])===n);return x?x[0]:null}
// guia de preços: vendas dos últimos 6 meses (se não houver, o que está à venda agora), em euros
const memo=new Map();
async function price(type,no,o={}){ // type: PART, SET, MINIFIG; o: {color, nu:'N'|'U'}
 const nu=o.nu==='N'?'N':'U';let cid=null;
 if(o.color){cid=await colorId(o.color);if(cid==null){const e=new Error('color');throw e}}
 const k=[type,no,cid,nu].join('|');const hit=memo.get(k);if(hit&&Date.now()-hit.t<6*36e5)return hit.v;
 const q=g=>`/items/${type}/${encodeURIComponent(no)}/price?guide_type=${g}&new_or_used=${nu}&currency_code=EUR`+(cid!=null?`&color_id=${cid}`:'');
 let d=await api(q('sold')),guide='sold';
 if(!d||!(+d.total_quantity>0)){const s=await api(q('stock'));if(s&&+s.total_quantity>0){d=s;guide='stock'}}
 const n=v=>v==null||v===''?null:Math.round(parseFloat(v)*100)/100;
 const v={guide,nu,avg:n(d&&d.qty_avg_price)||n(d&&d.avg_price),min:n(d&&d.min_price),max:n(d&&d.max_price),qty:+(d&&d.total_quantity)||0,lots:+(d&&d.unit_quantity)||0,cur:(d&&d.currency_code)||'EUR'};
 memo.set(k,{t:Date.now(),v});return v}
// V8.8.4: resumo do que está à venda agora (novo e usado): quantidade, mínimo, máximo, as 2 médias e o preço sugerido
// sugerido = ( (média + média por quantidade) / 2 + máximo ) / 2
const r2=v=>v==null||v===''||isNaN(parseFloat(v))?null:Math.round(parseFloat(v)*100)/100;
const sug=v=>v&&v.avg!=null&&v.qavg!=null&&v.max!=null?r2(((v.avg+v.qavg)/2+v.max)/2):null;
async function summary(type,no,color){let cid=null;
 if(color){cid=await colorId(color);if(cid==null)throw new Error('color')}
 const k=['S',type,no,cid].join('|'),hit=memo.get(k);if(hit&&Date.now()-hit.t<10*6e4)return hit.v;
 // V8.8.4: 4 colunas: à venda agora (novo, usado) e vendidos nos últimos 6 meses (novo, usado)
 const one=async(g,nu)=>{const d=await api(`/items/${type}/${encodeURIComponent(no)}/price?guide_type=${g}&new_or_used=${nu}&currency_code=EUR`+(cid!=null?`&color_id=${cid}`:''));
  const q=+(d&&d.total_quantity)||0,v={qty:q,lots:+(d&&d.unit_quantity)||0,min:q?r2(d.min_price):null,max:q?r2(d.max_price):null,avg:q?r2(d.avg_price):null,qavg:q?r2(d.qty_avg_price):null};v.sug=sug(v);return v};
 const [N,U,SN,SU]=await Promise.all([one('stock','N'),one('stock','U'),one('sold','N'),one('sold','U')]);const v={N,U,SN,SU,t:Date.now()};memo.set(k,{t:Date.now(),v});return v}
// V8.8.4: cada valor da tabela tem uma letra (A a T, da esquerda para a direita e de cima para baixo)
// e o preço sugerido sai de uma fórmula que se pode mudar no fundo da tabela (fica guardada neste dispositivo)
const COLS=['N','U','SN','SU'],ROWS=['qty','min','max','avg','qavg'],LET='ABCDEFGHIJKLMNOPQRST';
const FDEF='((N+R)/2+J)/2'; // o sugerido de antes, para "à venda agora, usado"
const getF=()=>{const v=ls('offsets.blform');return typeof v==='string'&&v.trim()?v:FDEF};
const setF=v=>{try{localStorage.setItem('offsets.blform',JSON.stringify(String(v||'').trim()||FDEF))}catch(e){}};
const vals=s=>{const o={};ROWS.forEach((r,ri)=>COLS.forEach((c,ci)=>{o[LET[ri*4+ci]]=s&&s[c]?s[c][r]:null}));return o};
// lê a fórmula: letras A–T, números (vírgula ou ponto), + − x × * / ÷ : e parênteses ( ) [ ] { }; "2S" = 2 x S
function calc(f,v){let t=String(f||'').trim().replace(/^=/,'');
 t=t.replace(/[×xX*]/g,'*').replace(/[÷:]/g,'/').replace(/[\[{]/g,'(').replace(/[\]}]/g,')').replace(/[−–]/g,'-').replace(/,/g,'.');
 const tk=[];let i=0;
 while(i<t.length){const ch=t[i];if(/\s/.test(ch)){i++;continue}
  if(/[0-9.]/.test(ch)){let j=i;while(j<t.length&&/[0-9.]/.test(t[j]))j++;const n=t.slice(i,j);if(!/^(\d+\.?\d*|\.\d+)$/.test(n))return{err:'bad'};tk.push({n:+n});i=j;continue}
  if(/[a-tA-T]/.test(ch)){tk.push({l:ch.toUpperCase()});i++;continue}
  if('+-*/()'.includes(ch)){tk.push({o:ch});i++;continue}
  return{err:'sym',x:ch}}
 if(!tk.length)return{err:'bad'};
 let p=0,miss=null;const pk=()=>tk[p],isO=o=>pk()&&pk().o===o;
 const atom=()=>{const k=tk[p];if(!k)throw 0;
  if(k.o==='-'){p++;const a=atom();return a==null?null:-a}
  if(k.o==='+'){p++;return atom()}
  if(k.o==='('){p++;const a=expr();if(!isO(')'))throw 0;p++;return a}
  if(k.n!=null){p++;return k.n}
  if(k.l){p++;const x=v[k.l];if(x==null||isNaN(x)||+x===0){ // V8.8.4: zero conta como valor em falta
  if(!miss)miss=k.l;return null}return +x}
  throw 0};
 const term=()=>{let a=atom();for(;;){const k=pk();if(!k)return a;
  if(k.o==='*'||k.o==='/'){p++;const b=atom();a=a==null||b==null?null:k.o==='*'?a*b:(b===0?null:a/b);continue}
  if(k.n!=null||k.l||k.o==='('){const b=atom();a=a==null||b==null?null:a*b;continue} // 2S ou 2(A+B)
  return a}};
 const expr=()=>{let a=term();while(isO('+')||isO('-')){const o=tk[p++].o,b=term();a=a==null||b==null?null:o==='+'?a+b:a-b}return a};
 let r;try{r=expr();if(p!==tk.length)throw 0}catch(e){return{err:'bad'}}
 if(miss)return{err:'miss',x:miss};if(r==null||!isFinite(r))return{err:'bad'};return{v:Math.round(r*100)/100}}
// V8.8.4: colunas de que a fórmula precisa (para a atualização de todos gastar só os pedidos necessários)
const need=f=>{const L=String(f||'').replace(/^=/,'').toUpperCase().replace(/X/g,'').match(/[A-T]/g)||[];const c=new Set(L.map(l=>COLS[LET.indexOf(l)%4]));return COLS.filter(x=>c.has(x))};
const GU={N:['stock','N'],U:['stock','U'],SN:['sold','N'],SU:['sold','U']};
async function quick(type,no,color,f){f=f||getF();let cid=null;
 if(color){cid=await colorId(color);if(cid==null)throw new Error('color')}
 const s={t:Date.now()};
 for(const c of need(f)){const [g,nu]=GU[c];const d=await api(`/items/${type}/${encodeURIComponent(no)}/price?guide_type=${g}&new_or_used=${nu}&currency_code=EUR`+(cid!=null?`&color_id=${cid}`:''));
  const q=+(d&&d.total_quantity)||0;s[c]={qty:q,lots:+(d&&d.unit_quantity)||0,min:q?r2(d.min_price):null,max:q?r2(d.max_price):null,avg:q?r2(d.avg_price):null,qavg:q?r2(d.qty_avg_price):null}}
 const r=calc(f,vals(s));return{v:r.v??null,err:r.err||null,x:r.x||null,calls:need(f).length}}
// valor para "Usar": 'F' = o da fórmula; N/U/SN/SU = o sugerido antigo dessa coluna
const pick=(s,k)=>k==='F'?(calc(getF(),vals(s)).v??null):(s&&s[k]?s[k].sug:null);
const tabs=new Map();let tabN=0;
const eur=n=>n==null?'—':Number(n).toLocaleString('pt-PT',{style:'currency',currency:'EUR'});
const TT=x=>(window.T||(y=>y))(x),EE=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function fRes(s,f){const r=calc(f,vals(s));
 if(r.v!=null)return{ok:true,h:'<b translate="no">'+EE(eur(r.v))+'</b>'};
 if(r.err==='miss')return{ok:false,h:EE(TT('Falta o valor'))+' <b translate="no">'+EE(r.x)+'</b>.'};
 if(r.err==='sym')return{ok:false,h:EE(TT('Não percebo o sinal'))+' <b translate="no">'+EE(r.x)+'</b>.'};
 return{ok:false,h:EE(TT('A fórmula tem um erro.'))}}
function table(s,o={}){const T=TT,E=EE,id='blt'+(++tabN);tabs.set(id,s);if(tabs.size>30)tabs.delete(tabs.keys().next().value);
 const row=(lab,ri,f)=>`<tr><th>${E(T(lab))}</th>${COLS.map((c,ci)=>`<td translate="no"${ci===2?' class="bls"':''}><i class="bll">${LET[ri*4+ci]}</i>${f(s[c])}</td>`).join('')}</tr>`;
 const d=new Date(s.t),F=getF(),R=fRes(s,F);
 return `<div class="bltab" data-blt="${id}"><div class="blcap">${E(T('BrickLink, em'))} <span translate="no">${E(d.toLocaleDateString('pt-PT'))} ${E(d.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'}))}</span></div><div class="blscr"><table>
 <thead><tr><th></th><th colspan="2">${E(T('À venda agora'))}</th><th colspan="2" class="bls">${E(T('Vendidos (6 meses)'))}</th></tr>
 <tr><th></th><th>${E(T('Novo'))}</th><th>${E(T('Usado'))}</th><th class="bls">${E(T('Novo'))}</th><th>${E(T('Usado'))}</th></tr></thead><tbody>
 ${row('Quantidade',0,v=>String(v.qty)+(v.lots?`<small>${v.lots} ${E(T('lotes'))}</small>`:''))}
 ${row('Mínimo',1,v=>eur(v.min))}${row('Máximo',2,v=>eur(v.max))}${row('Média',3,v=>eur(v.avg))}${row('Média por quantidade',4,v=>eur(v.qavg))}
 </tbody></table></div>
 <div class="blf"><span class="blfl">${E(T('Preço sugerido'))} = <code translate="no">${E(F)}</code></span></div>
 <div class="blfr"><span class="blfv">${R.h}</span>${o.use?`<button type="button" class="btn" data-blu="F"${R.ok?'':' disabled'}>${E(T('Usar'))}</button>`:''}</div>
 <small class="blnote">${E(T('A fórmula muda-se nas Definições, em Preços do BrickLink.'))}</small></div>`}
// V8.8.4: preços do Brick Owl (pelo intermediário; a chave do Brick Owl está na Cloudflare). Só para consulta.
const boMemo=new Map();
async function boSummary(type,no,color,boid){const bs=url();if(!bs)throw new Error('nourl');
 const k=[type,no,color||'',boid||''].join('|'),hit=boMemo.get(k);if(hit&&Date.now()-hit.t<10*6e4)return hit.v;
 const q=new URLSearchParams({method:'boprice',type,no:String(no||'')});if(color)q.set('color',color);if(boid)q.set('boid',boid);
 let r,d=null;try{r=await fetch(`${bs.replace(/\/+$/,'')}/?${q}`);d=await r.json()}catch(e){throw new Error('net')}
 if(!d||d.status!=='success'){const m=String(d&&d.message||'');const e=new Error(m==='notfound'?'notfound':/método/i.test(m)?'oldworker':/BRICKOWL_KEY/.test(m)?'nokey':/Brick Owl: 40[13]/.test(m)?'keys':'api');e.raw=m;throw e}
 const v={...d,t:Date.now()};boMemo.set(k,{t:Date.now(),v});return v}
function boTable(s){const T=TT,E=EE,gbp=s.cur==='GBP';
 const money=n=>n==null?'—':Number(n).toLocaleString('pt-PT',{style:'currency',currency:gbp?'GBP':'EUR'});
 const row=(lab,f)=>`<tr><th>${E(T(lab))}</th>${COLS.map((c,i)=>`<td translate="no"${i===2?' class="bls"':''}>${f(s[c]||{})}</td>`).join('')}</tr>`;
 const d=new Date(s.t);
 return `<div class="bltab botab"><div class="blcap">${E(T('Brick Owl, em'))} <span translate="no">${E(d.toLocaleDateString('pt-PT'))} ${E(d.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'}))}</span></div><div class="blscr"><table>
 <thead><tr><th></th><th colspan="2">${E(T('À venda agora'))}</th><th colspan="2" class="bls">${E(T('Vendidos (6 meses)'))}</th></tr>
 <tr><th></th><th>${E(T('Novo'))}</th><th>${E(T('Usado'))}</th><th class="bls">${E(T('Novo'))}</th><th>${E(T('Usado'))}</th></tr></thead><tbody>
 ${row('Quantidade',v=>v.qty==null?'—':String(v.qty)+(v.lots?`<small>${v.lots} ${E(T('lotes'))}</small>`:''))}
 ${row('Mínimo',v=>money(v.min))}${row('Máximo',v=>money(v.max))}${row('Média',v=>money(v.avg))}${row('Média por quantidade',v=>money(v.qavg))}
 </tbody></table></div>
 <small class="blnote">${gbp?E(T('Preços do Brick Owl em libras (o câmbio não respondeu).')):E(T('Preços do Brick Owl convertidos de libras com o câmbio do Banco Central Europeu'))+` <span translate="no">(${E(s.fx&&s.fx.date||'')}: 1 € = ${E(String(s.fx&&s.fx.rate||''))} £)</span>.`}
 <a href="https://www.brickowl.com/boid/${encodeURIComponent(s.boid||'')}" target="_blank" rel="noopener">${E(T('Ver no Brick Owl'))}</a></small></div>`}
const BO_ERR={nourl:'Falta o endereço do intermediário (Cloudflare), em Preço oficial (Brickset).',net:'Sem ligação ao intermediário.',notfound:'O Brick Owl não tem este artigo.',oldworker:'Falta atualizar o código do intermediário na Cloudflare.',nokey:'Falta guardar a chave do Brick Owl na Cloudflare (segredo BRICKOWL_KEY).',keys:'O Brick Owl não aceitou a chave.',api:'O Brick Owl respondeu com um erro.'};
// junta a tabela do Brick Owl por baixo da do BrickLink, dentro de 'box'. onBoid(boid) recebe o BOID encontrado.
async function boInto(box,type,no,color,boid,onBoid){if(!box)return;let el=box.querySelector('.boarea');if(!el){el=document.createElement('div');el.className='boarea';box.appendChild(el)}
 el.innerHTML=`<p class="hint" style="margin:8px 0 0">${EE(TT('A perguntar ao Brick Owl…'))}</p>`;
 try{const s=await boSummary(type,no,color,boid);if(!el.isConnected)return;el.innerHTML=boTable(s);if(onBoid&&s.boid)onBoid(s.boid)}
 catch(e){if(!el.isConnected)return;el.innerHTML=`<p class="hint" style="margin:8px 0 0">${EE(TT(BO_ERR[e.message]||BO_ERR.api))}${e.raw&&e.message!=='notfound'?` <small translate="no" style="display:block;opacity:.8">Brick Owl: ${EE(e.raw)}</small>`:''}</p>`}}
const CSS='.botab{margin-top:10px;border-color:#2b6fa8}.botab .blcap{color:#2b6fa8}.blnote a{margin-left:4px;font-weight:700}.bltab .bll{font-style:normal;font-size:10px;font-weight:800;color:var(--b,#2563eb);opacity:.85;margin-right:4px;vertical-align:1px}.blf{display:flex;align-items:center;gap:8px;margin-top:10px;flex-wrap:wrap}.blfl{font-weight:800}.blfl code{font:700 14px ui-monospace,Menlo,monospace;background:var(--field,#fff);border:1px solid var(--line,#ddd);border-radius:8px;padding:2px 6px;white-space:nowrap}.blf label{font-weight:800;white-space:nowrap}.blf .blfi{flex:1 1 140px;min-width:0;min-height:44px;border:2px solid var(--line,#ddd);border-radius:10px;background:var(--field,#fff);color:var(--ink,#111);padding:6px 10px;font:700 16px ui-monospace,Menlo,monospace}.blfr{display:flex;align-items:center;gap:8px;margin:8px 0 4px;flex-wrap:wrap}.blfv{flex:1 1 auto;font-size:14px}.blfv b{font-size:16px}.blfr .btn{min-height:36px;padding:4px 12px;font-size:14px}.bltab{font-weight:400;margin-top:8px;padding:8px 8px;border:1px solid var(--line,#ddd);border-radius:12px;background:var(--bg,#fff);font-size:13px}.blscr{overflow-x:auto}.bltab table{width:100%;border-collapse:collapse}.bltab th,.bltab td{padding:4px 4px;text-align:right;border-bottom:1px solid var(--line,#eee);white-space:nowrap}.bltab td small{display:block;opacity:.7;font-size:11px}.bltab th:first-child{text-align:left;font-weight:600;white-space:normal;min-width:70px}.bltab thead th{font-weight:800;text-align:center}.bltab .bls{border-left:2px solid var(--line,#ddd)}.bltab .blsug th,.bltab .blsug td{font-size:14px;border-bottom:0}.bltab .bluse td,.bltab .bluse th{border-bottom:0;text-align:center}.bltab .bluse .btn{min-height:32px;padding:3px 8px;font-size:13px}.blcap{font-weight:700;margin-bottom:4px}.blnote{display:block;margin-top:4px;opacity:.75;font-size:12px}';
try{const st=document.createElement('style');st.textContent=CSS;(document.head||document.documentElement).appendChild(st)}catch(e){}
window.BL={sign,api,has,colors,colorId,price,summary,table,sug,calc,vals,pick,getF,setF,FDEF,need,quick,boSummary,boTable,boInto};
})();
