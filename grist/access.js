// Grist ne reçoit jamais le code. Seule une empreinte unique et active ouvre l’accès.
const code=$('Atelier').first().json.headers?.['x-pipe-code']
const hash=$('Empreinte').first().json.digest
const deny=()=>[{json:{allowed:false}}]
if(typeof code!=='string'||!/^[A-Za-z0-9_-]{24,128}$/.test(code)||!(/^[0-9a-f]{64}$/).test(hash))return deny()
const matches=$('Utilisateurs').first().json.records.filter(r=>r.fields.Empreinte===hash)
if(matches.length!==1)return deny()
const {Actif,Prenom,Partage}=matches[0].fields
if(![true,1,'TRUE','true'].includes(Actif)||typeof Prenom!=='string'||!Prenom.trim())return deny()
return [{json:{allowed:true,signature:[true,1,'TRUE','true'].includes(Partage)?'':Prenom.trim()}}]
