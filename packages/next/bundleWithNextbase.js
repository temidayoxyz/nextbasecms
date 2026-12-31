/**
 * This file creates a cjs-compatible bundle of the withNextbase function.
 */

import * as esbuild from 'esbuild'
import path from 'path'

await esbuild.build({
  entryPoints: ['dist/withNextbase/withNextbase.js'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: `dist/cjs/withNextbase.cjs`,
  splitting: false,
  minify: true,
  metafile: true,
  tsconfig: path.resolve(import.meta.dirname, 'tsconfig.json'),
  sourcemap: true,
  minify: false,
  // 24.22.3 is the lowest version of node supported by Nextbase
  target: 'node24.22.3',
})
console.log('withNextbase cjs bundle created successfully')
