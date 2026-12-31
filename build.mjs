import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
await build({entryPoints:['main.tsx'],bundle:true,jsx:'automatic',platform:'browser',target:['es2020'],outfile:'island.js',minify:true,charset:'utf8',legalComments:'inline',define:{'process.env.NODE_ENV':'"production"'}});
writeFileSync('island.css',readFileSync('app/globals.css','utf8').replaceAll('url(/','url(./'));
