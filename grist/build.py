from pathlib import Path
import json,uuid
root=Path(__file__).parent
base='https://grist.numerique.gouv.fr/api/docs/nYyHtbUYmL8r/'
nodes=[]
connections={}
def node(name,kind,v,params,y=0):
    nodes.append(dict(name=name,id=str(uuid.uuid5(uuid.NAMESPACE_URL,base+name)),type='n8n-nodes-base.'+kind,typeVersion=v,parameters=params,position=[220*len(nodes),y]))
def edge(a,*targets):
    connections[a]={'main':[[dict(node=t,type='main',index=0)] for t in targets]}
node('Atelier','webhook',2,dict(httpMethod='POST',path='pipe-organizator-grist',authentication='headerAuth',responseMode='responseNode',options={}))
nodes[0]['webhookId']=nodes[0]['id']
def http(name,url,**kw):
    node(name,'httpRequest',4.2,dict(url=base+url,authentication='genericCredentialType',genericAuthType='httpHeaderAuth',options={},**kw))
for t in ['Configurations','Commentaires','Historique']:
    edge(nodes[-1]['name'],t)
    http(t,'tables/'+t+'/records')
edge('Historique','Décider')
node('Décider','code',2,dict(jsCode=(root/'actions.js').read_text()))
node('Écriture','if',2.2,dict(conditions=dict(options=dict(caseSensitive=True,typeValidation='strict',version=2),conditions=[dict(leftValue='={{ $json.actions.length }}',rightValue=0,operator=dict(type='number',operation='gt'))],combinator='and'),options={}))
edge('Décider','Écriture')
edge('Écriture','Enregistrer','Réponse')
http('Enregistrer','apply',method='POST',sendBody=True,contentType='raw',rawContentType='application/json',body='={{ JSON.stringify($json.actions) }}')
edge('Enregistrer','Réponse')
node('Réponse','respondToWebhook',1.4,dict(respondWith='json',responseBody="""={{ {status: $('Décider').first().json.status, payload: $('Décider').first().json.payload} }}""",options={}))
settings=dict(executionOrder='v1',saveDataSuccessExecution='none',saveDataErrorExecution='none',saveManualExecutions=False)
(root/'Pipe-Organizator.json').write_text(json.dumps(dict(name='Pipe-Organizator · Grist',nodes=nodes,connections=connections,settings=settings,active=False),ensure_ascii=False,indent=2)+'\n')
