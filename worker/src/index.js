export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (request.method !== 'GET') return new Response(null, {status: 405});
    if (path === '/api/time') return Response.json({serverTime: Date.now()});
    if (path !== '/' && path !== '/api/health') return new Response(null, {status: 404});
    try {
      const row = await env.DB.prepare("SELECT value FROM myon_metadata WHERE key = 'schema_version'").first();
      const ok = row?.value === '1';
      return Response.json({service:'myon-api',ok}, {status:ok ? 200 : 503});
    } catch {
      return Response.json({service:'myon-api',ok:false}, {status:503});
    }
  }
};
