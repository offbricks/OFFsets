// OFFsets – intermediário para a API do Brickset (Cloudflare Worker)
// A chave do Brickset fica guardada na Cloudflare, como segredo com o nome BRICKSET_KEY.
// Só aceita pedidos da app no GitHub Pages (e testes abertos diretamente no navegador).

const ORIGENS = ['https://offbricks.github.io', 'https://offbricks-ai.github.io'];
const METODOS = ['getSets', 'checkKey'];
const CACHE_DIAS = 7; // as respostas de getSets ficam guardadas 7 dias para poupar pesquisas

export default {
  async fetch(request, env, ctx) {
    const origem = request.headers.get('Origin') || '';
    const cors = {
      // devolve a própria origem para a app conseguir ler até as respostas de recusa
      'Access-Control-Allow-Origin': origem || ORIGENS[0],
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': '*',
      'Vary': 'Origin',
    };
    const json = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });

    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'GET') return json({ status: 'error', message: 'Só GET' }, 405);

    const url = new URL(request.url);
    const metodo = url.searchParams.get('method') || '';
    if (!METODOS.includes(metodo)) return json({ status: 'error', message: 'Método não permitido' }, 400);

    // Sem Origin = aberto à mão no navegador: só deixa testar a chave (não gasta pesquisas)
    if (origem ? !ORIGENS.includes(origem) : metodo !== 'checkKey')
      return json({ status: 'error', message: 'Origem não autorizada' }, 403);

    if (!env.BRICKSET_KEY) return json({ status: 'error', message: 'Falta o segredo BRICKSET_KEY na Cloudflare' }, 500);

    const destino = new URL('https://brickset.com/api/v3.asmx/' + metodo);
    destino.searchParams.set('apiKey', env.BRICKSET_KEY);
    if (metodo === 'getSets') {
      destino.searchParams.set('userHash', '');
      destino.searchParams.set('params', url.searchParams.get('params') || '{}');
    }

    // Cache só para getSets (a chave não entra na chave da cache)
    const cache = caches.default;
    const chaveCache = new Request('https://cache.offsets/' + metodo + '?' + (url.searchParams.get('params') || ''));
    // fresh=1 (Procurar na NET dentro da ficha): vai sempre ao Brickset, sem usar a cópia guardada
    if (metodo === 'getSets' && url.searchParams.get('fresh') !== '1') {
      const hit = await cache.match(chaveCache);
      if (hit) return new Response(hit.body, { status: 200, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });
    }

    let r;
    try { r = await fetch(destino.toString(), { headers: { 'User-Agent': 'OFFsets' } }); }
    catch (e) { return json({ status: 'error', message: 'Brickset inacessível' }, 502); }
    const texto = await r.text();

    if (metodo === 'getSets' && r.ok && /"status"\s*:\s*"success"/.test(texto) && /"matches"\s*:\s*[1-9]/.test(texto)) {
      ctx.waitUntil(cache.put(chaveCache, new Response(texto, { headers: { 'Cache-Control': 'max-age=' + CACHE_DIAS * 86400 } })));
    }
    return new Response(texto, { status: r.status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });
  },
};

