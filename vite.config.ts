import {defineConfig} from 'vite';
import {hostedHeart} from './tools/hosted-heart.mjs';
export default defineConfig({base:'./',plugins:[hostedHeart()],build:{target:'es2022',chunkSizeWarningLimit:850}});
