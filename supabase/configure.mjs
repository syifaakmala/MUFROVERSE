import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here=path.dirname(fileURLToPath(import.meta.url));
const base=path.join(here,'..');
const target=await fs.access(path.join(base,'dist','index.html')).then(()=>path.join(base,'dist','assets','account')).catch(()=>path.join(base,'assets','account'));
const url=new URL(process.env.SUPABASE_URL || '');
const key=(process.env.SUPABASE_PUBLISHABLE_KEY || '').trim();
if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/') throw Error('Gunakan origin HTTPS project Supabase.');
function isPublicKey(value){
  if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(value)) return true;
  try { return JSON.parse(Buffer.from(value.split('.')[1], 'base64url').toString()).role==='anon'; } catch { return false; }
}
if(!isPublicKey(key)) throw Error('Gunakan publishable key, atau JWT lama dengan role anon.');
await fs.access(path.join(target,'account.js'));
await build({stdin:{contents:"export { createClient } from '@supabase/supabase-js';",resolveDir:here},bundle:true,minify:true,legalComments:'eof',format:'iife',platform:'browser',globalName:'MufroSupabaseSDK',outfile:path.join(target,'supabase-client.js')});
await fs.writeFile(path.join(target,'config.js'),'window.MUFRO_ACCOUNT_CONFIG=Object.freeze('+JSON.stringify({url:url.origin,publishableKey:key})+');\n');
console.log('SDK lokal dan konfigurasi browser telah disiapkan.');
