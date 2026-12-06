// Folder names the private preview address was measured not to serve (the lead's measure of December 6, 2026:
// 404 for every file under a folder named "build"), each with the name the preview build serves it under.
// One table for build.mjs, the shim it writes into every page, serve-copy.mjs and the passes.
export const servedNames={build:'b-u-i-l-d'};
const has=(table,name)=>Object.prototype.hasOwnProperty.call(table,name);
// A path with every folder of a refused name given its served name. The last part is a file name (or empty) and is left.
export const servedPath=path=>path.split('/').map((part,i,all)=>i<all.length-1&&has(servedNames,part)?servedNames[part]:part).join('/');
// True if a path holds a folder the address does not serve.
export const refused=path=>path.split('/').some((part,i,all)=>i<all.length-1&&has(servedNames,part));
