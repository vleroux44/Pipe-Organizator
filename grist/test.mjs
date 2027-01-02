import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const workflow=JSON.parse(read('Pipe-Organizator.json'))
const code=workflow.nodes.find(n=>n.name==='Décider').parameters.jsCode
assert.equal(code,read('actions.js'))
const run=new Function('$','$execution',code)
const plans=read('../variantes.csv').trim().split('\n').slice(1).map((line,i)=>{
 const [Reference,Nom,Description,Statut,Date,url]=line.split(';')
 return {id:i+1,fields:{Reference,Nom,Description,Statut,Date,Configuration:'#'+url.split('#')[1],Revision:1}}
})
const db={Configurations:plans,Commentaires:[],Historique:[]}
const ref='A000000000002'
function call(path,data={},role='editor',status=200){
 const body={path,data,role,ref:'Adeadbeef1111'}
 const [response]=run(name=>({first:()=>({json:name==='Atelier'?{body}:name==='Contrôle'?{allowed:true,signature:'Camille'}:{records:db[name]}})}),{id:'2'})
 assert.equal(response.json.status,status)
 for(const [op,t,id,fields] of response.json.actions){
   const rows=db[t]
   if(op==='AddRecord')rows.push({id:rows.length+1,fields})
   else if(op==='UpdateRecord')Object.assign(rows.find(r=>r.id===id).fields,fields)
   else if(op==='RemoveRecord')rows.splice(rows.findIndex(r=>r.id===id),1)
   else throw Error(op)
 }
 return response.json.payload
}
assert.equal(call('works').length,7)
const draft={author:'Essai',title:'Plan',fragment:plans[0].fields.Configuration}
const saved=call('save',draft)
assert.equal(call('save',{...draft,...saved}).revision,2)
call('save',{...draft,...saved},'editor',409)
call('note',{author:'Essai',body:'Test',id:ref})
assert.equal(call('journal/'+ref).length,3)
for(const path of ['delete-note','delete-work'])call(path,{id:ref,note:1},'editor',403)
for(const path of ['delete-note','delete-work'])call(path,{id:ref,note:1},'admin',403)
assert.equal(saved.id,ref)
assert.equal(call('journal/'+saved.id).length,3)
assert.equal(call('works').length,8)
assert.equal(db.Historique.length,2)
call('save',{...draft,id:'V01',revision:1},'admin',400)
assert.equal(db.Commentaires[0].fields.Auteur,'Camille')
assert.equal(db.Historique[0].fields.Auteur,'Camille')
const check=new Function('$',read('access.js'))
const token='a'.repeat(32),digest='b'.repeat(64)
const user={Prenom:'Camille',Empreinte:digest,Actif:true,Partage:false}
function access(users,code=token){
 const input={Atelier:{headers:{'x-pipe-code':code}},Empreinte:{digest},Utilisateurs:{records:users.map(fields=>({fields}))}}
 return check(name=>({first:()=>({json:input[name]})}))[0].json
}
assert.deepEqual(access([user]),{allowed:true,signature:'Camille'})
assert.equal(access([{...user,Partage:true}]).signature,'')
for(const users of [[],[user,user],[{...user,Actif:false}],[{...user,Empreinte:'wrong'}]])assert.equal(access(users).allowed,false)
assert.equal(access([user],'').allowed,false)
assert.equal(workflow.connections['Autorisé'].main[1][0].node,'Refus')
assert.equal(workflow.nodes.find(n=>n.name==='Contrôle').parameters.jsCode,read('access.js'))
