// Confirms that the live service really runs this checkout: one good answer during a rollout is not proof.
// Usage: node scripts/check-live.mjs <base URL> [commit]   (behind a proxy: NODE_USE_ENV_PROXY=1)
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

export const FILES=['sw.js','mentor.js','designer.js','grades.js','colour-lab.js','aroma.js','own-data.js','samples.js'];
const hash=x=>createHash('sha256').update(x).digest('hex');

// Every reading must name the commit and serve the same files; a single old answer fails the run.
export function judge(readings,commit,expected){
 if(!readings.length)return 'Canlı uygulamadan yanıt alınamadı.';
 for(const r of readings){
  if(r.error)return 'Yanıt hatası: '+r.error;
  if(r.commit!==commit)return 'Canlı sürüm '+String(r.commit).slice(0,7)+', beklenen '+commit.slice(0,7)+'.';
  for(const f of FILES)if(r.files[f]!==expected[f])return f+' dosyası bu sürümle aynı değil.';
 }
 return null;
}

export async function read(base,get=fetch){
 try{
  const health=await (await get(new URL('/api/health',base),{cache:'no-store',signal:AbortSignal.timeout(20000)})).json(),files={};
  for(const f of FILES)files[f]=hash(Buffer.from(await (await get(new URL('/'+f,base),{cache:'no-store',signal:AbortSignal.timeout(20000)})).arrayBuffer()));
  return {commit:health.gitCommit,files};
 }catch(e){return {error:e.message}}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const base=process.argv[2];if(!base){console.error('Adres yazın: node scripts/check-live.mjs https://…');process.exit(2)}
 const commit=process.argv[3]||execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),expected=Object.fromEntries(FILES.map(f=>[f,hash(readFileSync(new URL('../public/'+f,import.meta.url)))])),seen=[];
 for(let i=0;i<8;i++){if(i)await new Promise(r=>setTimeout(r,7000));seen.push(await read(base))}
 const problem=judge(seen,commit,expected);console.log(problem||'Canlı sürüm doğrulandı: '+commit.slice(0,7)+', '+seen.length+' ayrı ölçüm.');process.exit(problem?1:0);
}
