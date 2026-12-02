import {defineConfig} from 'vite';

// Explicit opt-in local ESM library, no page, automatic first frame or hosting.
export default defineConfig({publicDir:false,build:{target:'es2022',
  outDir:'out/work/private-film-module',emptyOutDir:false,
  lib:{entry:'src/film/private-entry.ts',formats:['es'],fileName:()=>'private-film.mjs'}}});
