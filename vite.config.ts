import {defineConfig} from 'vite';
import {hostedHeart} from './tools/hosted-heart.mjs';
import {firstHeartAssets} from './tools/first-heart-assets.mjs';
import {firstSiteDocument} from './tools/first-site-document.mjs';
export default defineConfig({base:'./',plugins:[hostedHeart(),firstHeartAssets(),firstSiteDocument()],build:{target:'es2022',chunkSizeWarningLimit:850}});
