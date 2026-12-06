/** Look builds opt in once at build time. The ordinary build stays on actual arrivals. */
export const illustrativeBandEnabled=(import.meta as ImportMeta & {env?:Record<string,string>}).env?.VITE_FI4_ILLUSTRATIVE_BAND==='1';
