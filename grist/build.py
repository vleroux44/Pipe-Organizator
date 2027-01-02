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
node('Atelier','webhook',2,dict(httpMethod='POST',path='pipe-organizator-equipe',authentication='none',responseMode='responseNode',options={'allowedOrigins':'https://vleroux44.github.io'}))
nodes[0]['webhookId']=nodes[0]['id']
def http(name,url,**kw):
    node(name,'httpRequest',4.2,dict(url=base+url,authentication='genericCredentialType',genericAuthType='httpHeaderAuth',options={},**kw))
node('Empreinte','crypto',1,dict(action='hash',type='SHA256',binaryData=False,value="={{ $json.headers['x-pipe-code'] || 'absent' }}",dataPropertyName='digest',encoding='hex'))
http('Utilisateurs','tables/Utilisateurs/records')
node('Contrôle','code',2,dict(jsCode=(root/'access.js').read_text()))
node('Autorisé','if',2.2,dict(conditions=dict(options=dict(caseSensitive=True,typeValidation='strict',version=2),conditions=[dict(leftValue='={{ $json.allowed }}',rightValue=True,operator=dict(type='boolean',operation='true',singleValue=True))],combinator='and'),options={}))
edge('Atelier','Empreinte')
edge('Empreinte','Utilisateurs')
edge('Utilisateurs','Contrôle')
edge('Contrôle','Autorisé')
for t in ['Configurations','Commentaires','Historique']:
    edge(nodes[-1]['name'],t)
    http(t,'tables/'+t+'/records')
edge('Historique','Décider')
node('Décider','code',2,dict(jsCode=(root/'actions.js').read_text()))
node('Écriture','if',2.2,dict(conditions=dict(options=dict(caseSensitive=True,typeValidation='strict',version=2),conditions=[dict(leftValue='={{ $json.actions.length }}',rightValue=0,operator=dict(type='number',operation='gt'))],combinator='and'),options={}))
edge('Décider','Écriture')
edge('Écriture','Enregistrer','Réponse')
http('Enregistrer','apply',method='POST',sendBody=True,contentType='raw',rawContentType='application/json',body='={{ JSON.stringify($json.actions) }}')
nodes[-1]['position'][1]=-110
edge('Enregistrer','Réponse')
node('Réponse','respondToWebhook',1.4,dict(respondWith='json',responseBody="""={{ {status: $('Décider').first().json.status, payload: $('Décider').first().json.payload} }}""",options={}))
edge('Autorisé','Configurations','Refus')
node('Refus','respondToWebhook',1.4,dict(respondWith='json',responseBody='{"message":"Code invalide ou désactivé"}',options=dict(responseCode=403)))
nodes[-1]['position']=[1100,240]
settings=dict(executionOrder='v1',saveDataSuccessExecution='none',saveDataErrorExecution='none',saveManualExecutions=False)
(root/'Pipe-Organizator.json').write_text(json.dumps(dict(name='Pipe-Organizator · Utilisateurs',nodes=nodes,connections=connections,settings=settings,active=False),ensure_ascii=False,indent=2)+'\n')

# L’export personnel reste hors du dépôt. Seules les références des identifiants Grist sont reprises.
if __name__=='__main__':
    import sys
    if len(sys.argv)==3:
        old=json.loads(Path(sys.argv[1]).read_text())
        new=json.loads((root/'Pipe-Organizator.json').read_text())
        byname={n['name']:n for n in old['nodes']}
        credential=byname['Configurations']['credentials']['httpHeaderAuth']
        for n in new['nodes']:
            if n['type']=='n8n-nodes-base.httpRequest':
                n['credentials']={'httpHeaderAuth':credential}
        Path(sys.argv[2]).write_text(json.dumps(new,ensure_ascii=False,indent=2))
