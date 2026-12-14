const encoder=new TextEncoder();
function toBase64Url(bytes){let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function fromBase64Url(value){const base=value.replace(/-/g,'+').replace(/_/g,'/');const binary=atob(base+'='.repeat((4-base.length%4)%4));return Uint8Array.from(binary,c=>c.charCodeAt(0));}
export async function createSharePack(project,decisions=[]){
 const payload={format:'sound-forge-share-v1',createdAt:new Date().toISOString(),project,decisions};
 const raw=encoder.encode(JSON.stringify(payload));
 if(raw.byteLength>2_000_000)throw new Error('Share pack metadata exceeds 2 MB. Export a project archive instead.');
 if(typeof CompressionStream==='undefined')throw new Error('This browser does not support gzip share packs.');
 const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'));
 const compressed=new Uint8Array(await new Response(stream).arrayBuffer());
 return 'SOUND-FORGE://v1:'+toBase64Url(compressed);
}
export async function readSharePack(uri){
 if(!uri.startsWith('SOUND-FORGE://v1:'))throw new Error('Unsupported share pack version.');
 const bytes=fromBase64Url(uri.slice('SOUND-FORGE://v1:'.length));
 if(bytes.byteLength>2_000_000)throw new Error('Share pack is too large.');
 if(typeof DecompressionStream==='undefined')throw new Error('Gzip decompression is unavailable.');
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 const payload=JSON.parse(await new Response(stream).text());
 if(payload.format!=='sound-forge-share-v1'||!payload.project)throw new Error('Invalid share pack schema.');
 return payload;
}
