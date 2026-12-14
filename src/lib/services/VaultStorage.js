const DB_NAME='sound_forge_db';
const STORE_NAMES=['projects','audio_assets','render_cache','edit_decisions','sync_queue'];
export class VaultStorage {
  constructor(){this.db=null;}
  async open(){
    if(this.db)return this.db;
    this.db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open(DB_NAME,1);
      request.onupgradeneeded=()=>{const db=request.result;for(const name of STORE_NAMES)if(!db.objectStoreNames.contains(name))db.createObjectStore(name,{keyPath:name==='projects'?'projectId':name==='audio_assets'?'assetId':name==='render_cache'?'renderId':name==='edit_decisions'?'decisionId':'queueId'});};
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    const actual=[...this.db.objectStoreNames].sort();
    if(actual.length!==5||STORE_NAMES.some(name=>!actual.includes(name)))throw new Error('Vault schema mismatch: expected exactly five object stores.');
    return this.db;
  }
  async put(store,value){const db=await this.open();return new Promise((resolve,reject)=>{const tx=db.transaction(store,'readwrite');tx.objectStore(store).put(value);tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);});}
  async get(store,key){const db=await this.open();return new Promise((resolve,reject)=>{const req=db.transaction(store).objectStore(store).get(key);req.onsuccess=()=>resolve(req.result??null);req.onerror=()=>reject(req.error);});}
  async all(store){const db=await this.open();return new Promise((resolve,reject)=>{const req=db.transaction(store).objectStore(store).getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
  async delete(store,key){const db=await this.open();return new Promise((resolve,reject)=>{const tx=db.transaction(store,'readwrite');tx.objectStore(store).delete(key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
  async stats(){const db=await this.open();return {stores:[...db.objectStoreNames],counts:await Promise.all(STORE_NAMES.map(async name=>(await this.all(name)).length))};}
}
export const vault=new VaultStorage();
