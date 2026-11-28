import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from '../node_modules/esbuild/lib/main.js';

const testFile = process.argv[2];
if (!testFile) {
  console.error('Usage: node tests/run-ts.mjs <test-file>');
  process.exit(1);
}

const outFile = path.resolve(
  path.dirname(testFile),
  `.tmp-${path.basename(testFile, '.ts')}.mjs`
);

const rawPlugin = {
  name: 'vite-raw-loader',
  setup(b) {
    b.onResolve({ filter: /\?raw$/ }, (args) => {
      const cleanPath = args.path.replace(/\?raw$/, '');
      return {
        path: path.resolve(args.resolveDir, cleanPath),
        namespace: 'raw-text'
      };
    });
    b.onLoad({ filter: /.*/, namespace: 'raw-text' }, (args) => ({
      contents: `export default ${JSON.stringify(readFileSync(args.path, 'utf8'))};`,
      loader: 'js'
    }));
  }
};

await build({
  entryPoints: [path.resolve(testFile)],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: outFile,
  plugins: [rawPlugin],
  logLevel: 'silent'
});

try {
  const { run } = await import('node:test');
  const { spec } = await import('node:test/reporters');
  const stream = run({ files: [outFile] });
  let failed = false;
  stream.on('test:fail', () => {
    failed = true;
  });
  stream.compose(spec).pipe(process.stdout);
  await new Promise((resolve) => stream.on('end', resolve));
  if (failed) process.exitCode = 1;
} finally {
  rmSync(outFile, { force: true });
}
