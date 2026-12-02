import type {InputPaths,Options,Progress,Result} from './index.mjs';
export function runInWorker(request:{caseId:string;paths?:InputPaths;options?:Options;
  signal?:AbortSignal;onProgress?:(p:Progress)=>void}):Promise<Result>;
