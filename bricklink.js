/* OFFsets – ligação à API do BrickLink (V8.6.9), usada pelo OFFsets e pelo OFFparts.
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
// V8.6.9: resumo do que está à venda agora (novo e usado): quantidade, mínimo, máximo, as 2 médias e o preço sugerido
// sugerido = ( (média + média por quantidade) / 2 + máximo ) / 2
const r2=v=>v==null||v===''||isNaN(parseFloat(v))?null:Math.round(parseFloat(v)*100)/100;
const sug=v=>v&&v.avg!=null&&v.qavg!=null&&v.max!=null?r2(((v.avg+v.qavg)/2+v.max)/2):null;
async function summary(type,no,color){let cid=null;
 if(color){cid=await colorId(color);if(cid==null)throw new Error('color')}
 const k=['S',type,no,cid].join('|'),hit=memo.get(k);if(hit&&Date.now()-hit.t<10*6e4)return hit.v;
 // V8.6.9: 4 colunas: à venda agora (novo, usado) e vendidos nos últimos 6 meses (novo, usado)
 const one=async(g,nu)=>{const d=await api(`/items/${type}/${encodeURIComponent(no)}/price?guide_type=${g}&new_or_used=${nu}&currency_code=EUR`+(cid!=null?`&color_id=${cid}`:''));
  const q=+(d&&d.total_quantity)||0,v={qty:q,lots:+(d&&d.unit_quantity)||0,min:q?r2(d.min_price):null,max:q?r2(d.max_price):null,avg:q?r2(d.avg_price):null,qavg:q?r2(d.qty_avg_price):null};v.sug=sug(v);return v};
 const [N,U,SN,SU]=await Promise.all([one('stock','N'),one('stock','U'),one('sold','N'),one('sold','U')]);const v={N,U,SN,SU,t:Date.now()};memo.set(k,{t:Date.now(),v});return v}
// tabela (HTML). o: {use:true} põe botões "Usar" (data-blu="N"/"U"/"SN"/"SU") por baixo do sugerido
const COLS=['N','U','SN','SU'];
function table(s,o={}){const T=window.T||(x=>x),E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const eur=n=>n==null?'—':Number(n).toLocaleString('pt-PT',{style:'currency',currency:'EUR'});
 const row=(lab,f,cl)=>`<tr${cl?` class="${cl}"`:''}><th>${E(T(lab))}</th>${COLS.map((c,i)=>`<td translate="no"${i===2?' class="bls"':''}>${f(s[c])}</td>`).join('')}</tr>`;
 const d=new Date(s.t);
 return `<div class="bltab"><div class="blcap">${E(T('BrickLink, em'))} <span translate="no">${E(d.toLocaleDateString('pt-PT'))} ${E(d.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'}))}</span></div><div class="blscr"><table>
 <thead><tr><th></th><th colspan="2">${E(T('À venda agora'))}</th><th colspan="2" class="bls">${E(T('Vendidos (6 meses)'))}</th></tr>
 <tr><th></th><th>${E(T('Novo'))}</th><th>${E(T('Usado'))}</th><th class="bls">${E(T('Novo'))}</th><th>${E(T('Usado'))}</th></tr></thead><tbody>
 ${row('Quantidade',v=>String(v.qty)+(v.lots?`<small>${v.lots} ${E(T('lotes'))}</small>`:''))}
 ${row('Mínimo',v=>eur(v.min))}${row('Máximo',v=>eur(v.max))}${row('Média',v=>eur(v.avg))}${row('Média por quantidade',v=>eur(v.qavg))}
 ${row('Preço sugerido',v=>'<b>'+eur(v.sug)+'</b>','blsug')}
 ${o.use?`<tr class="bluse"><th></th>${COLS.map((c,i)=>`<td${i===2?' class="bls"':''}>${s[c].sug!=null?`<button type="button" class="btn" data-blu="${c}">${E(T('Usar'))}</button>`:''}</td>`).join('')}</tr>`:''}
 </tbody></table></div><small class="blnote">${E(T('Sugerido = média das 2 médias, e depois a média entre esse valor e o máximo.'))}</small></div>`}
const CSS='.bltab{font-weight:400;margin-top:8px;padding:8px 8px;border:1px solid var(--line,#ddd);border-radius:12px;background:var(--bg,#fff);font-size:13px}.blscr{overflow-x:auto}.bltab table{width:100%;border-collapse:collapse}.bltab th,.bltab td{padding:4px 4px;text-align:right;border-bottom:1px solid var(--line,#eee);white-space:nowrap}.bltab td small{display:block;opacity:.7;font-size:11px}.bltab th:first-child{text-align:left;font-weight:600;white-space:normal;min-width:70px}.bltab thead th{font-weight:800;text-align:center}.bltab .bls{border-left:2px solid var(--line,#ddd)}.bltab .blsug th,.bltab .blsug td{font-size:14px;border-bottom:0}.bltab .bluse td,.bltab .bluse th{border-bottom:0;text-align:center}.bltab .bluse .btn{min-height:32px;padding:3px 8px;font-size:13px}.blcap{font-weight:700;margin-bottom:4px}.blnote{display:block;margin-top:4px;opacity:.75;font-size:12px}';
try{const st=document.createElement('style');st.textContent=CSS;(document.head||document.documentElement).appendChild(st)}catch(e){}
window.BL={sign,api,has,colors,colorId,price,summary,table,sug};
})();
