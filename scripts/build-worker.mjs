import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { builtinModules } from 'node:module';

const nodeExternals = Array.from(
  new Set([
    ...builtinModules,
    ...builtinModules.map((m) => (m.startsWith('node:') ? m : `node:${m}`)),
    'cloudflare:*',
    'cloudflare:node',
    'cloudflare:workers'
  ])
);

const outFile = path.resolve(process.cwd(), 'cloudflare', 'worker.js');
const resvgStubPath = path.resolve(process.cwd(), 'cloudflare', 'resvg-stub.js');

await esbuild.build({
  entryPoints: [path.resolve(process.cwd(), 'cloudflare', 'worker-entry.ts')],
  bundle: true,
  platform: 'node',
  target: 'es2022',
  format: 'esm',
  minify: true,
  treeShaking: true,
  outfile: outFile,
  external: nodeExternals,
  alias: {
    '@resvg/resvg-js': resvgStubPath
  },
  define: {
    'process.env.CLOUDFLARE_WORKERS': '"1"'
  },
  banner: {
    js: 'import { createRequire as __cfCreateRequire } from "node:module"; const require = __cfCreateRequire(import.meta.url);'
  },
  logLevel: 'info'
});

const rawBuf = fs.readFileSync(outFile);
const gzBuf = zlib.gzipSync(rawBuf, { level: 9 });
const rawMb = (rawBuf.length / (1024 * 1024)).toFixed(2);
const gzMb = (gzBuf.length / (1024 * 1024)).toFixed(2);
console.log(`[build:worker] Built cloudflare/worker.js -> ${rawMb} MB raw / ${gzMb} MB gzipped (CF Free limit: 3.00 MB gzipped)`);
