import assert from 'node:assert/strict';import fs from 'node:fs';import {createPublicKey,verify,createHash} from 'node:crypto';
// Manager's authenticated channel supplies the key-file SHA, never the untrusted capture directory.
export function signedJSON(file,role='grant'){
 assert(['grant','witness'].includes(role));const prefix=role==='grant'?'CARDIAC_TRUSTED_PUBLIC_KEY_FILE':'CARDIAC_WITNESS_PUBLIC_KEY_FILE';
 const expected=process.env[prefix+'_SHA256'], pem=fs.readFileSync(process.env[prefix]||'');
 assert(/^[a-f0-9]{64}$/.test(expected)&&createHash('sha256').update(pem).digest('hex')===expected,'unauthenticated '+role+' public key');
 const key=createPublicKey(pem),bytes=fs.readFileSync(file),sig=fs.readFileSync(file+'.sig');
 assert(verify(['ed25519','ed448'].includes(key.asymmetricKeyType)?null:'sha256',bytes,key,sig),'invalid detached '+role+' signature');
 return JSON.parse(bytes);
}
