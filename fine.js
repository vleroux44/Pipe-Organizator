// Les réglages absents héritent des règles générales, y compris les anciens projets.
let selectedRow=1
function rowOptions(){
 selectedRow=Math.min(selectedRow,c.count.length)
 return c.count.map((n,i)=>`<button role="tab" id="tab-${i+1}" aria-controls="fineControls" aria-selected="${i+1===selectedRow}" tabindex="${i+1===selectedRow?0:-1}" aria-label="Rang ${i+1}, ${n} places" onclick="selectRow(${i+1})">R${i+1}</button>`).join('')
}
function selectRow(r){
 selectedRow=r
 $('fineRow').innerHTML=rowOptions()
 $('tab-'+r).focus({preventScroll:true})
 fineControls()
 render()
}
function rowKey(event){
 const n=c.count.length
 const r={ArrowRight:selectedRow%n+1,ArrowLeft:(selectedRow+n-2)%n+1,Home:1,End:n}[event.key]
 if(r){event.preventDefault();selectRow(r)}
}
function preset(i){
 c.space=i===1?spaces[4]:spaces[0]
 c.stagger=i===2
 c.alignEnds=false
 refresh()
 $('feedback').className='success'
 $('feedback').textContent='Effectifs conservés. Les ajustements individuels restent prioritaires.'
}
function fineControls(){
 const r=selectedRow,entry=c.fine[r]||{}
 const mode=(key,label)=>`<label>${label}<select onchange="fineValue('${key}',+this.value)">
 ${['Selon la répartition','Actif','Inactif'].map((text,i)=>`<option value="${i}" ${(entry[key]||0)===i?'selected':''}>${text}</option>`).join('')}</select></label>`
 const slider=(key,title,value,min,max,step)=>`<label>${title}<div class="slider"><input aria-label="${title}" id="range-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" oninput="slide(this,'${key}')" onchange="finishSlide()" onpointercancel="finishSlide()"><input id="number-${key}" type="number" min="${min}" max="${max}" step="any" value="${value}" oninput="slide(this,'${key}')" onchange="finishSlide()" onblur="finishSlide();if(!this.value||!this.validity.valid)this.value=$('range-${key}').value"></div></label>`
 const ref=c.links.find(a=>a[0]===r)
 const pos=c.positions.filter(a=>a[0]===r)
 $('fineControls').setAttribute('aria-labelledby','tab-'+r)
 $('fineControls').innerHTML=`
 <div id="previewRow"></div><div id="rowReadout"></div>
 ${slider('dy','Décalage Y (mm)',entry.dy||0,-c.D,c.D,1)}
 ${slider('scale','Largeur du rang (%)',entry.scale||100,25,175,1)}
 ${mode('align','Aligner les axes aux extrémités')}
 <label>Quinconce sur<select id="fineReference" onchange="fineReference(+this.value)">
 <option value="0">Répartition générale</option>
 <option value="-1" ${entry.noStagger&&!ref?'selected':''}>Sans quinconce</option>
 ${c.count.map((_,j)=>j+1===r?'':`<option value="${j+1}" ${ref?.[1]===j+1&&ref[2]?'selected':''}>Rang ${j+1}</option>`).join('')}
 ${ref&&!ref[2]?'<option selected disabled>Axes de R'+ref[1]+'</option>':''}</select></label>
 ${c.mode===modes[2]?mode('smooth','Lisser le rang incomplet côté ut♯'):''}
 <small>Une liaison prime sur les extrémités. Le réglage de largeur agit ensuite autour du centre. Les tuyaux fixés ne bougent pas.</small>
 ${pos.length?'<small class="warn">Position manuelle existante. Y s’ajoute à cette position.</small>':''}
 <button onclick="clearFine()">Réinitialiser R${r}</button>`
 $('globalWidth').innerHTML=`
 ${slider('stretch','Largeur globale (%)',c.stretch,25,175,1)}
 <button onclick="fineValue('stretch',100);fineControls();rowSummary()">Largeur à 100 %</button>`
 rowSummary()
}
function rowSummary(){
 if(!model||!$('rowReadout'))return
 if(matchMedia('(max-width:850px)').matches)$('previewRow').innerHTML=miniature({c,m:model},c.W*model.per+40*(model.per-1),c.D,selectedRow)
 const values=model.points.filter(p=>p.r===selectedRow)
 const axis=[...new Set(values.map(p=>fmt(p.rowY??p.y)))]
 $('rowReadout').textContent=axis.length?'Y depuis l’avant · '+axis.join(' / ')+' mm':'Rang vide'
 $('totalSlots').textContent=c.count.reduce((a,b)=>a+b,0)+' places pour '+slots()+(model.per===2?' axes côté ut':' tuyaux')
}
function fineValue(k,v){
 if(k==='stretch')c.stretch=v
 else{
   const a=c.fine[selectedRow]??={}
   if(v===(k==='scale'?100:0))delete a[k]
   else a[k]=v
   if(!Object.keys(a).length)delete c.fine[selectedRow]
 }
 render()
}
let sliding=false
function slide(input,k){
 if(!input.value||!input.validity.valid)return
 sliding=true
 $((input.type==='range'?'number-':'range-')+k).value=input.value
 fineValue(k,+input.value)
}
function finishSlide(){
 if(sliding){sliding=false;recordChange();markVariant()}
}
function fineReference(ref){
 const links=c.links.filter(a=>a[0]!==selectedRow)
 if(ref>0)links.push([selectedRow,ref,1,0,0])
 const issue=layout(pipes,{...c,links}).errors.find(t=>/circulaires|absent|trop court|doit avoir/.test(t))
 if(issue)alert(issue)
 else{
   c.links=links
   fineValue('noStagger',ref===-1?1:0)
 }
 fineControls()
}
function clearFine(){
 delete c.fine[selectedRow]
 c.positions=c.positions.filter(a=>a[0]!==selectedRow)
 c.links=c.links.filter(a=>a[0]!==selectedRow)
 refresh()
}
