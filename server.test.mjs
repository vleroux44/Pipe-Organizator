import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {createHash,randomUUID} from 'node:crypto'
import {api} from './server.mjs'

// Adaptateur D1 minimal pour exécuter les mêmes requêtes SQLite sans réseau.
function memoryDB(){
 const db=new DatabaseSync(':memory:')
 db.exec(readFileSync(new URL('./drizzle/0000_atelier.sql',import.meta.url),'utf8'))
 return {
   prepare(sql){
     const query=db.prepare(sql)
     return {
       bind(...args){return {first:()=>query.get(...args),run:()=>({meta:query.run(...args)}),all:()=>({results:query.all(...args)})}},
       all(){return this.bind().all()}
     }
   },
   batch(statements){
     db.exec('BEGIN')
     try{
       const result=statements.map(s=>s.run())
       db.exec('COMMIT')
       return result
     }catch(e){db.exec('ROLLBACK');throw e}
   }
 }
}
test('Sessions, droits, historique et écritures concurrentes',async()=>{
 const hash=v=>createHash('sha256').update(v).digest('hex')
 const admin=randomUUID(),editor=randomUUID()
 const env={DB:memoryDB(),EDITOR_HASH:hash(editor),ADMIN_HASH:hash(admin)}
 const origin='https://atelier.test'
 let cookie=''
 async function call(path,body,status=200,from=origin){
   const req=new Request(origin+'/api/'+path,{headers:{cookie,origin:from,'Content-Type':'application/json'},
     method:body?'POST':'GET',body:JSON.stringify(body)})
   const res=await api(req,env)
   assert.equal(res.status,status,path)
   if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
   return res.json()
 }
 await call('works',undefined,401)
 await call('login',{code:'invalide'},401)
 await call('login',{code:editor},403,'https://autre.test')
 await call('login',{code:editor})
 assert.equal((await call('session')).role,'editor')
 const author='Test',draft={title:'Plan',author,fragment:'#o2=W1tdXQ'}
 const saved=await call('save',draft),id=saved.id
 await call('save',{...draft,...saved,title:'Plan B'})
 await call('save',{...draft,...saved},409)
 await call('note',{author,id,body:'Texte'})
 await call('note',{author,id:'V07',body:'Original'})
 const notes=await call('journal/'+id)
 assert.deepEqual(notes.map(n=>n.body),['Texte','Plan B','Plan'])
 const note=notes[0].id
 await call('delete-note',{id,note},403)
 await call('delete-work',{id},403)
 await call('login',{code:admin})
 await call('delete-note',{id,note})
 assert.equal((await call('journal/'+id)).length,2)
 await call('delete-work',{id:'V07'},403)
 await call('delete-work',{id})
 assert.deepEqual(await call('works'),[])
 assert.deepEqual(await call('journal/'+id),[])
 assert.equal((await call('journal/V07')).length,1)
 const old=cookie
 await call('logout',{})
 cookie=old
 await call('works',undefined,401)
})
