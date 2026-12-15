/* OFFbricks – idiomas (V8.8.3)
   A app está escrita em português. Em inglês ou dinamarquês, este ficheiro troca os textos que aparecem no ecrã
   pelos do dicionário (idiomas-dic.js), à medida que vão aparecendo. Os números ficam como estão ({n} no dicionário).
   Textos que não estão no dicionário (nomes de sets, peças, cores…) ficam iguais. */
(function(){
 const KEY='offsets.lang',LANGS=['pt','en','da'];
 let lang='pt';try{lang=JSON.parse(localStorage.getItem(KEY))||'pt'}catch(e){try{lang=localStorage.getItem(KEY)||'pt'}catch(e2){}}
 // o catálogo é aberto por clientes: sem idioma escolhido, usa o do telefone deles
 try{if(!localStorage.getItem(KEY)&&/catalogo\.html$/.test(location.pathname)){const n=(navigator.language||'pt').slice(0,2).toLowerCase();lang=n==='pt'?'pt':n==='da'?'da':'en'}}catch(e){}
 if(!LANGS.includes(lang))lang='pt';
 window.OFF_LANG=lang;
 window.OFF_setLang=l=>{if(!LANGS.includes(l))return;try{localStorage.setItem(KEY,JSON.stringify(l))}catch(e){}location.reload()};
 window.T=s=>s; // traduz uma frase (em português fica igual)
 document.documentElement.lang=lang==='pt'?'pt-PT':lang;
 if(lang==='pt')return;
 // dicionário: carregado já, antes do resto da página
 document.write('<script src="idiomas-dic.js?v=8.4.7"><\/script>');
 const IX=lang==='en'?0:1,NUM=/\d+(?:[.,]\d+)*/g,SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,NOSCRIPT:1,svg:1};
 const done=new WeakMap(); // texto já traduzido em cada nó (para não voltar a mexer)
 function tr(s){if(!s||!window.OFF_DIC)return s;const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s),core=m[2];if(!core||!/[A-Za-zÀ-ÿ]/.test(core))return s;
  const nums=[],k=core.replace(/\s+/g,' ').replace(NUM,x=>{nums.push(x);return '{n}'});
  const v=OFF_DIC[k];if(v&&v[IX]!=null){let i=0;return m[1]+v[IX].replace(/\{n\}/g,()=>nums[i++]??'')+m[3]}
  // não está no dicionário: tenta por partes separadas por " · " e depois pelo princípio da frase ("Gaveta 12", "Veio com o set 10007-1")
  if(core.includes(' · ')){const P=core.split(' · '),T=P.map(x=>tr(x));if(T.some((x,i)=>x!==P[i]))return m[1]+T.join(' · ')+m[3]}
  const S=core.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú])/);if(S.length>1){const T=S.map(x=>tr(x));if(T.some((x,i)=>x!==S[i]))return m[1]+T.join(' ')+m[3]}
  const W=core.split(' ');for(let n=Math.min(W.length-1,8);n>=1;n--){const h=W.slice(0,n).join(' '),th=trExact(h);if(th!==h)return m[1]+th+' '+tr(W.slice(n).join(' '))+m[3]}
  return s}
 function trExact(core){const nums=[],k=core.replace(NUM,x=>{nums.push(x);return '{n}'}),v=OFF_DIC[k];if(!v||v[IX]==null)return core;let i=0;return v[IX].replace(/\{n\}/g,()=>nums[i++]??'')}
 window.T=tr;
 const ATTR=['placeholder','title','aria-label','alt'];
 const noTr=el=>el.closest&&el.closest('[translate="no"],.notranslate');
 function doText(n){const p=n.parentNode;if(!p||SKIP[p.nodeName]||(p.nodeType===1&&noTr(p)))return;if(done.get(n)===n.nodeValue)return;
  const t=tr(n.nodeValue);if(t!==n.nodeValue)n.nodeValue=t;done.set(n,n.nodeValue)}
 function doAttrs(el){if(SKIP[el.nodeName]||noTr(el))return;for(const a of ATTR){const v=el.getAttribute(a);if(v){const t=tr(v);if(t!==v)el.setAttribute(a,t)}}}
 function walk(root){if(root.nodeType===3){doText(root);return}if(root.nodeType!==1||SKIP[root.nodeName])return;doAttrs(root);
  const w=document.createTreeWalker(root,5,null);let n;while((n=w.nextNode())){if(n.nodeType===3)doText(n);else if(SKIP[n.nodeName]){/* salta */}else doAttrs(n)}}
 const mo=new MutationObserver(L=>{for(const r of L){if(r.type==='childList')r.addedNodes.forEach(walk);else if(r.type==='characterData')doText(r.target);else if(r.type==='attributes'&&ATTR.includes(r.attributeName))doAttrs(r.target)}
  const tt=tr(document.title);if(tt!==document.title)document.title=tt});
 mo.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR});
 document.addEventListener('DOMContentLoaded',()=>{walk(document.documentElement);document.title=tr(document.title)});
 // avisos do próprio navegador
 const A=window.alert,C=window.confirm,P=window.prompt;
 window.alert=m=>A.call(window,tr(String(m)));window.confirm=m=>C.call(window,tr(String(m)));window.prompt=(m,d)=>P.call(window,tr(String(m)),d);
})();
