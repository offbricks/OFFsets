// textos que ficaram em português depois de traduzir (runtime<LG>.json)
const fs=require('fs');const lg=process.argv[2]||'en';
const R=JSON.parse(fs.readFileSync('/tmp/offsets-textos-'+lg+'.json'));
const src=fs.readFileSync(__dirname+'/../idiomas-dic.js','utf8');const D=JSON.parse(src.slice(src.indexOf('OFF_DIC=')+8,src.lastIndexOf('}')+1));
const norm=s=>s.replace(/\s+/g,' ').trim().replace(/\d+(?:[.,]\d+)*/g,'{n}');
const PTW=/[ãõçáéíóúâêôà]|\b(de|do|da|dos|das|em|para|com|não|nao|uma?|os|as|ao|à|peças?|falta|faltam|tem|tens|tenho|sem|ou|que|gaveta|gavetas|minifiguras?|vendid[ao]s?|cor|todas?|todos|ver|nova?|novo|usad[ao]s?|ficha|toca|escolhe|guardar|procurar|exposição|coleção|valor|preço|pago|data|nº)\b/i;
const FIN=R.filter(x=>x.startsWith('F:')).map(x=>x.slice(2));const RAW=R.filter(x=>x.startsWith('R:')).map(x=>x.slice(2));
const out=new Set();for(const t of (process.argv[3]==='fin'?FIN:RAW)){if(t.length>400||/[;{]\s*[a-z-]+:/.test(t))continue;const k=norm(t);if(D[k])continue;if(PTW.test(t))out.add(k)}
const L=[...out].sort();fs.writeFileSync('/tmp/offsets-por-traduzir-'+lg+'.txt',L.join('\n'));console.log(L.length+' textos por traduzir');
