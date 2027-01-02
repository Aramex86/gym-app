/* Serves api/*.ts on the Vite dev server, so `pnpm dev` runs the server functions without Vercel.
   Dev only: it does nothing in `vite build`, `vite preview` and Vitest. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { loadEnv } from 'vite';

/** The only .env names passed to the functions. They stay on the server, never in the bundle. */
const SERVER_VARS = ['LLM_API_KEY', 'LLM_MODEL', 'LLM_MODE', 'APP_ACCESS_CODE'];

/** Builds a web Request from a Node request. */
function toWebRequest(req) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  }
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  return new Request(new URL(req.url, 'http://localhost'), {
    method: req.method,
    headers,
    ...(hasBody ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
  });
}

/** Adds the `status().json()` helpers that Vercel gives to `(request, response)` handlers. */
function withHelpers(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body) => {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(body));
  };
  return res;
}

/** Vite plugin: /api/<name> runs the default export of api/<name>.ts. */
export function devApiPlugin() {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server) {
      if (process.env.VITEST) return;
      const { root, mode } = server.config;
      const env = loadEnv(mode, root, SERVER_VARS);
      for (const name of SERVER_VARS) {
        if (env[name] !== undefined) process.env[name] ??= env[name];
      }

      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? '').split('?')[0];
        if (!path.startsWith('/api/')) return next();
        const name = path.slice('/api/'.length);
        // The pattern also keeps api/_lib and source files out of reach.
        if (!/^[a-z0-9-]+$/.test(name) || !existsSync(join(root, 'api', `${name}.ts`))) {
          return withHelpers(res).status(404).json({ error: 'not_found' });
        }
        try {
          const { default: handler } = await server.ssrLoadModule(`/api/${name}.ts`);
          if (typeof handler === 'function') return await handler(req, withHelpers(res));
          const answer = await handler.fetch(toWebRequest(req));
          res.statusCode = answer.status;
          answer.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(Buffer.from(await answer.arrayBuffer()));
        } catch (error) {
          next(error);
        }
      });
    },
  };
}
