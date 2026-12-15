// OFFsets – intermediário para a API do Brickset e do BrickLink (Cloudflare Worker)
// BrickLink (V8.6.4): a app assina o pedido com as chaves do BrickLink guardadas no dispositivo;
// aqui só se passa o pedido ao BrickLink (só leitura do catálogo e dos preços) e a resposta de volta.
// A chave do Brickset fica guardada na Cloudflare, como segredo com o nome BRICKSET_KEY.
// Brick Owl (V8.7.5): referência BrickLink das minifiguras a partir da do Rebrickable (fig-…).
// A chave do Brick Owl fica na Cloudflare, como segredo com o nome BRICKOWL_KEY. As 2 listas do Brick Owl
// (Rebrickable e BrickLink) ficam guardadas 1 dia aqui, para gastar poucos pedidos (o Brick Owl dá 100 por dia).
// Preços do Brick Owl (V8.7.7): ?method=boprice&type=SET|MINIFIG|PART&no=…&color=…&boid=… → preços em euros
// (o Brick Owl dá-os em libras; o câmbio é o do Banco Central Europeu, guardado 1 dia).
// Só aceita pedidos da app no GitHub Pages (e testes abertos diretamente no navegador).

const ORIGENS = ['https://offbricks.github.io', 'https://offbricks-ai.github.io'];
const METODOS = ['getSets', 'checkKey'];
const CACHE_DIAS = 7; // as respostas de getSets ficam guardadas 7 dias para poupar pesquisas
const BO_UA = 'OFFsets-OFFbricks/1.0 (offbricks.github.io)'; // o Brick Owl pede um User-Agent próprio de cada programa

// lista do Brick Owl {BOID: [ids]} de um tipo de referência, guardada 1 dia na cache da Cloudflare
async function boLista(env, ctx, idType) {
  const cache = caches.default, chave = new Request('https://cache.offsets/bo-' + idType);
  const hit = await cache.match(chave);
  if (hit) return (await hit.json()).boids || {};
  const r = await fetch('https://api.brickowl.com/v1/catalog/id_list?type=Minifigure&id_type=' + idType,
    { headers: { 'Authorization': 'Bearer ' + env.BRICKOWL_KEY, 'User-Agent': BO_UA } });
  const texto = await r.text();
  if (!r.ok) { const e = new Error('Brick Owl: ' + r.status + ' ' + texto.slice(0, 200)); e.status = r.status; throw e; }
  const d = JSON.parse(texto);
  if (!d || typeof d.boids !== 'object') throw new Error('Brick Owl: resposta inesperada');
  ctx.waitUntil(cache.put(chave, new Response(texto, { headers: { 'Cache-Control': 'max-age=86400' } })));
  return d.boids;
}

// pedido ao Brick Owl (GET), com a chave da Cloudflare; guarda a resposta 'horas' horas na cache
async function boGet(env, ctx, caminho, horas) {
  const cache = caches.default, chave = new Request('https://cache.offsets/bo/' + caminho);
  if (horas) { const hit = await cache.match(chave); if (hit) return hit.json(); }
  const r = await fetch('https://api.brickowl.com/v1/' + caminho, { headers: { 'Authorization': 'Bearer ' + env.BRICKOWL_KEY, 'User-Agent': BO_UA } });
  const texto = await r.text();
  if (!r.ok) { const e = new Error('Brick Owl: ' + r.status + ' ' + texto.slice(0, 200)); e.status = r.status; throw e; }
  const d = JSON.parse(texto);
  if (horas) ctx.waitUntil(cache.put(chave, new Response(texto, { headers: { 'Cache-Control': 'max-age=' + horas * 3600 } })));
  return d;
}
// libras por euro (Banco Central Europeu), guardado 1 dia; null se não conseguir
async function gbpPorEuro(ctx) {
  const cache = caches.default, chave = new Request('https://cache.offsets/ecb-gbp');
  const hit = await cache.match(chave); if (hit) return hit.json();
  try {
    const r = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', { headers: { 'User-Agent': BO_UA } });
    const x = await r.text();
    const m = x.match(/currency=['"]GBP['"]\s+rate=['"]([\d.]+)['"]/), d = x.match(/time=['"](\d{4}-\d{2}-\d{2})['"]/);
    if (!m) return null;
    const v = { rate: +m[1], date: d ? d[1] : '' };
    ctx.waitUntil(cache.put(chave, new Response(JSON.stringify(v), { headers: { 'Cache-Control': 'max-age=86400' } })));
    return v;
  } catch (e) { return null; }
}
const boNorm = t => String(t || '').toLowerCase().replace(/grey/g, 'gray').replace(/[^a-z0-9]/g, '');
// BOID de um artigo a partir da referência BrickLink (peças: com a cor)
async function boBoid(env, ctx, type, no, color) {
  const tipo = { SET: 'Set', MINIFIG: 'Minifigure', PART: 'Part' }[type];
  const idType = type === 'SET' ? 'set_number' : 'bl_item_no';
  const d = await boGet(env, ctx, 'catalog/id_lookup?type=' + tipo + '&id_type=' + idType + '&id=' + encodeURIComponent(no), 24 * 7);
  let boid = (d.boids || [])[0];
  if (!boid) return null;
  if (type === 'PART' && color) {
    const cores = await boGet(env, ctx, 'catalog/color_list', 24 * 7), c = boNorm(color);
    const cor = Object.values(cores).find(x => (x.bl_names || []).some(n => boNorm(n) === c) || boNorm(x.name) === c);
    if (!cor) return null;
    boid = String(boid).replace(/-\d+$/, '') + '-' + cor.id;
  }
  return String(boid);
}

export default {
  async fetch(request, env, ctx) {
    const origem = request.headers.get('Origin') || '';
    const cors = {
      // devolve a própria origem para a app conseguir ler até as respostas de recusa
      'Access-Control-Allow-Origin': origem || ORIGENS[0],
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type, *',
      'Vary': 'Origin',
    };
    const json = (obj, status = 200) =>
      new Response(JSON.stringify(obj), { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });

    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'GET') return json({ status: 'error', message: 'Só GET' }, 405);

    const url = new URL(request.url);
    const metodo = url.searchParams.get('method') || '';

    // BrickLink: ?method=bl&path=/items/PART/3001/price?... (o cabeçalho Authorization vem assinado pela app)
    if (metodo === 'bl') {
      if (!ORIGENS.includes(origem)) return json({ meta: { code: 403, message: 'Origem não autorizada' } }, 403);
      const caminho = url.searchParams.get('path') || '';
      if (!/^\/(items|colors|categories)(\/[A-Za-z0-9._\-\/%]*)?(\?[A-Za-z0-9_=&.\-%]*)?$/.test(caminho))
        return json({ meta: { code: 400, message: 'Caminho não permitido' } }, 400);
      const auth = request.headers.get('Authorization') || '';
      if (!auth.startsWith('OAuth ')) return json({ meta: { code: 401, message: 'Faltam as chaves do BrickLink' } }, 401);
      let r;
      try { r = await fetch('https://api.bricklink.com/api/store/v1' + caminho, { headers: { 'Authorization': auth, 'User-Agent': 'OFFsets' } }); }
      catch (e) { return json({ meta: { code: 502, message: 'BrickLink inacessível' } }, 502); }
      return new Response(await r.text(), { status: r.status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });
    }
    // Brick Owl: ?method=bofig&ids=fig-000001,fig-000002 → {status:'success', figs:{'fig-000001':['twn381']}, boids:{'fig-000001':['260137']}}
    // Sem ids (pode abrir-se à mão no navegador): só diz se a chave funciona e quantas minifiguras conhece.
    if (metodo === 'bofig') {
      const ids = (url.searchParams.get('ids') || '').toLowerCase().split(',').map(x => x.trim()).filter(x => /^fig-[0-9a-z]{1,12}$/.test(x)).slice(0, 1000);
      if (ids.length && !ORIGENS.includes(origem)) return json({ status: 'error', message: 'Origem não autorizada' }, 403);
      if (!env.BRICKOWL_KEY) return json({ status: 'error', message: 'Falta o segredo BRICKOWL_KEY na Cloudflare' }, 500);
      let rb, bl;
      try { [rb, bl] = await Promise.all([boLista(env, ctx, 'rebrickable_id'), boLista(env, ctx, 'bl_item_no')]); }
      catch (e) { return json({ status: 'error', message: String(e.message || e) }, e.status === 401 || e.status === 403 ? 401 : 502); }
      if (!ids.length) return json({ status: 'success', message: 'Brick Owl OK', known: Object.keys(rb).length });
      const quero = new Set(ids), figs = {}, boids = {};
      for (const [boid, refs] of Object.entries(rb)) {
        for (const ref of refs || []) {
          const k = String(ref).toLowerCase();
          if (!quero.has(k)) continue;
          boids[k] = [...new Set([...(boids[k] || []), String(boid)])];
          if (!bl[boid]) continue;
          figs[k] = [...new Set([...(figs[k] || []), ...bl[boid].map(x => String(x).toLowerCase())])];
        }
      }
      return json({ status: 'success', figs, boids });
    }
    if (metodo === 'boprice') {
      if (!ORIGENS.includes(origem)) return json({ status: 'error', message: 'Origem não autorizada' }, 403);
      if (!env.BRICKOWL_KEY) return json({ status: 'error', message: 'Falta o segredo BRICKOWL_KEY na Cloudflare' }, 500);
      const type = url.searchParams.get('type') || '', no = (url.searchParams.get('no') || '').trim(), color = url.searchParams.get('color') || '';
      let boid = (url.searchParams.get('boid') || '').trim();
      if (!['SET', 'MINIFIG', 'PART'].includes(type) || !/^[A-Za-z0-9._\-]{1,40}$/.test(no) || (boid && !/^\d{1,9}(-\d{1,4})?$/.test(boid)))
        return json({ status: 'error', message: 'Pedido inválido' }, 400);
      try {
        if (!boid) boid = await boBoid(env, ctx, type, no, color);
        if (!boid) return json({ status: 'error', message: 'notfound' }, 404);
        const [p, fx] = await Promise.all([boGet(env, ctx, 'catalog/price_history?boid=' + encodeURIComponent(boid), 12), gbpPorEuro(ctx)]);
        const conv = v => { const n = parseFloat(v); if (!(n > 0)) return null; return Math.round((fx ? n / fx.rate : n) * 100) / 100; };
        const col = (quando, nu, comQtd) => {
          const q = comQtd ? (parseInt(p[quando + '_total_amount_' + nu]) || 0) : null;
          const v = { qty: q, lots: comQtd ? (parseInt(p[quando + '_total_lots_' + nu]) || 0) : 0,
            min: conv(p[quando + '_min_' + nu]), max: conv(p[quando + '_max_' + nu]), avg: conv(p[quando + '_average_' + nu]), qavg: conv(p[quando + '_qty_average_' + nu]) };
          if (comQtd && !q) v.min = v.max = v.avg = v.qavg = null;
          return v;
        };
        return json({ status: 'success', boid, cur: fx ? 'EUR' : 'GBP', fx,
          N: col('current', 'new', true), U: col('current', 'used', true), SN: col('6months', 'new', false), SU: col('6months', 'used', false) });
      } catch (e) { return json({ status: 'error', message: String(e.message || e) }, e.status === 401 || e.status === 403 ? 401 : 502); }
    }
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

