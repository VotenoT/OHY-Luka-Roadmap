"use strict";
const $=id=>document.getElementById(id), el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const STATES=['não avaliado','em treinamento','em validação','validado no especialista','consolidado','regressão'];
const STORAGE='ohy-luka-roadmap-v1';let published,data,openIds=new Set(['portugues','matematica']);
const pct=r=>100*r.correct/r.total, percent=r=>pct(r).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%', ratio=r=>r.correct+'/'+r.total;
function validate(d){
 const check=(c,m)=>{if(!c)throw Error(m)}, str=(s,max=500)=>typeof s==='string'&&s.length>0&&s.length<=max;
 const score=r=>r===null||r&&Number.isSafeInteger(r.correct)&&Number.isSafeInteger(r.total)&&r.total>0&&r.correct>=0&&r.correct<=r.total;
 const skill=s=>s&&str(s.name,160)&&STATES.includes(s.state)&&score(s.result)&&(s.previous===undefined||score(s.previous))&&(s.control===undefined||score(s.control))&&(s.checkpoint===null||str(s.checkpoint,200))&&str(s.note,1000);
 check(d&&d.schemaVersion===1&&str(d.source,500)&&/^\d{4}-\d{2}-\d{2}$/.test(d.updated)&&!isNaN(Date.parse(d.updated)),'Versão, data ou fonte inválida.');
 check(Array.isArray(d.subjects)&&d.subjects.length>0&&d.subjects.length<=50,'Lista de matérias inválida.');
 const ids=new Set();for(const s of d.subjects){check(s&&str(s.id,60)&&/^[a-z0-9_-]+$/.test(s.id)&&!ids.has(s.id)&&str(s.name,100)&&str(s.icon,12)&&/^#[0-9a-fA-F]{6}$/.test(s.color)&&Array.isArray(s.skills)&&s.skills.length>0&&s.skills.length<=100&&s.skills.every(skill),'Matéria ou habilidade inválida.');ids.add(s.id)}
 check(Array.isArray(d.crossSkills)&&d.crossSkills.length<=100&&d.crossSkills.every(skill),'Habilidades transversais inválidas.');
 check(Array.isArray(d.history)&&d.history.length<=500&&d.history.every(h=>h&&str(h.time,40)&&str(h.title,200)&&str(h.checkpoint,200)&&str(h.detail,1000)&&['ganho','regressão','limitação'].includes(h.type)),'Histórico inválido.');
 check(Array.isArray(d.checkpoints)&&d.checkpoints.length<=500&&d.checkpoints.every(c=>c&&str(c.name,200)&&str(c.status,100)&&str(c.detail,1000)),'Checkpoints inválidos.');
 // Reconstruct allowed fields to avoid preserving unrelated private properties.
 const cleanScore=r=>r===null?null:{correct:r.correct,total:r.total};
 const cleanSkill=s=>({name:s.name,state:s.state,checkpoint:s.checkpoint,result:cleanScore(s.result),...(s.previous!=null?{previous:cleanScore(s.previous)}:{}),...(s.control!=null?{control:cleanScore(s.control)}:{}),note:s.note});
 return {schemaVersion:1,updated:d.updated,source:d.source,subjects:d.subjects.map(s=>({id:s.id,name:s.name,color:s.color,icon:s.icon,skills:s.skills.map(cleanSkill)})),crossSkills:d.crossSkills.map(cleanSkill),history:d.history.map(({time,title,checkpoint,detail,type})=>({time,title,checkpoint,detail,type})),checkpoints:d.checkpoints.map(({name,status,detail})=>({name,status,detail}))};
}
const styleState=s=>s==='regressão'?'bad':s==='consolidado'||s==='validado no especialista'?'gain':s==='em validação'?'validation':s==='em treinamento'?'warn':'';
function badge(s,cls){return el('span','badge '+(cls||styleState(s)),s.charAt(0).toUpperCase()+s.slice(1))}
function skill(s){const n=el('article','skill'),head=el('div','skill-top');head.append(el('h3','',s.name),badge(s.state));n.append(head);
 if(s.result){const lab=el('div','meter-label');lab.append(el('span','',ratio(s.result)+' acertos'),el('strong','',percent(s.result)));const meter=el('div','meter');meter.setAttribute('role','progressbar');meter.setAttribute('aria-label',s.name+' — taxa de acertos');meter.setAttribute('aria-valuenow',String(pct(s.result)));meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax','100');const fill=el('div');fill.style.width=pct(s.result)+'%';meter.append(fill);n.append(lab,meter);
 if(s.previous||s.control){const c=el('div','comparison');if(s.previous)c.append(el('span','','Antes: '+ratio(s.previous)));if(s.control)c.append(el('span','','Controle: '+ratio(s.control)));n.append(c);}
 }else n.append(el('div','unmeasured','Sem taxa específica reportada'));
 n.append(el('p','',s.note));if(s.checkpoint)n.append(el('div','checkpoint','Checkpoint: '+s.checkpoint));return n;
}
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function renderSubjects(){const q=norm($('search').value.trim()),state=$('filter').value,area=$('subjects');area.replaceChildren();
 for(const s of data.subjects){const skills=s.skills.filter(k=>(!state||k.state===state)&&(!q||norm(s.name+' '+k.name+' '+k.note+' '+(k.checkpoint||'')).includes(q)));if(!skills.length)continue;
 const d=el('details');d.style.setProperty('--subject',s.color);d.open=openIds.has(s.id)||!!q||!!state;d.addEventListener('toggle',()=>{if(!q&&!state){d.open?openIds.add(s.id):openIds.delete(s.id);updateExpand();}});
 const sum=el('summary'),symbol=el('span','symbol',s.icon),title=el('div','subject-title');symbol.setAttribute('aria-hidden','true');title.append(el('strong','',s.name),el('small','',skills.filter(k=>k.result!==null).length+' de '+skills.length+' habilidades com métrica'));sum.append(symbol,title,el('span','chevron'));const body=el('div','skills');skills.forEach(k=>body.append(skill(k)));d.append(sum,body);area.append(d);
 }if(!area.children.length)area.append(el('div','empty','Nenhuma matéria ou habilidade corresponde aos filtros.'));updateExpand();
 const cross=$('cross');cross.replaceChildren();data.crossSkills.filter(k=>(!state||k.state===state)&&(!q||norm(k.name+' '+k.note+' '+(k.checkpoint||'')).includes(q))).forEach(k=>cross.append(skill(k)));if(!cross.children.length)cross.append(el('div','empty','Nenhuma habilidade transversal corresponde aos filtros.'));
}
function updateExpand(){const ds=[...$('subjects').querySelectorAll('details')];$('expand').disabled=ds.length===0;$('expand').textContent=ds.length&&ds.every(d=>d.open)?'Recolher tudo':'Expandir tudo'}
function render(){const all=[...data.subjects.flatMap(s=>s.skills),...data.crossSkills];$('date').textContent=data.updated.split('-').reverse().join('/');$('date').dateTime=data.updated;
 const stats=$('stats');stats.replaceChildren();[['Matérias no currículo',data.subjects.length],['Habilidades com métrica',all.filter(s=>s.result!==null).length],['Validadas em especialistas',all.filter(s=>s.state==='validado no especialista').length],['Consolidadas no modelo',all.filter(s=>s.state==='consolidado').length]].forEach(([label,val])=>{const box=el('div','stat');box.append(el('small','',label),el('b','',String(val)));stats.append(box)});
 renderSubjects();$('timeline').replaceChildren();for(const h of data.history){const row=el('article','event'),body=el('div');body.append(el('h3','',h.title),el('p','',h.detail),el('div','checkpoint','Checkpoint: '+h.checkpoint));row.append(el('time','',h.time),body,badge(h.type,h.type==='ganho'?'gain':h.type==='regressão'?'bad':'warn'));$('timeline').append(row)}$('checkpointList').replaceChildren();for(const c of data.checkpoints){const card=el('article','checkpoint-card');card.append(el('h3','',c.name),badge(c.status,c.status==='especialista preservado'?'gain':'validation'),el('p','',c.detail));$('checkpointList').append(card)}
}
function showPage(page){document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==page);document.querySelectorAll('.nav').forEach(b=>{b.classList.toggle('active',b.dataset.page===page);if(b.dataset.page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})}
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
$('search').addEventListener('input',()=>data&&renderSubjects());$('filter').addEventListener('change',()=>data&&renderSubjects());
$('expand').addEventListener('click',()=>{const ds=[...$('subjects').querySelectorAll('details')],v=!ds.every(d=>d.open);ds.forEach(d=>d.open=v);updateExpand()});
$('dataButton').addEventListener('click',()=>$('dataDialog').showModal());$('closeDialog').addEventListener('click',()=>$('dataDialog').close());
$('file').addEventListener('change',async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>2*1024*1024)throw Error('Arquivo muito grande (máximo 2 MB).');const next=validate(JSON.parse(await f.text()));let persistent=true;try{localStorage.setItem(STORAGE,JSON.stringify(next))}catch{persistent=false}data=next;$('sourceMode').textContent='JSON local importado';render();$('message').textContent=persistent?'JSON válido e salvo neste navegador.':'JSON válido nesta sessão; armazenamento local indisponível.'}catch(err){$('message').textContent='Importação rejeitada: '+err.message}finally{e.target.value=''}});
$('download').addEventListener('click',()=>{if(!data)return;const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'})),a=el('a');a.href=url;a.download='roadmap.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
$('reset').addEventListener('click',()=>{if(!published){$('message').textContent='Dados publicados indisponíveis.';return}try{localStorage.removeItem(STORAGE)}catch{}data=published;$('sourceMode').textContent='Dados publicados';render();$('message').textContent='Dados publicados restaurados.'});
(async()=>{try{const response=await fetch('./roadmap.json',{cache:'no-store'});if(!response.ok)throw Error('HTTP '+response.status);published=validate(await response.json());data=published;try{const local=localStorage.getItem(STORAGE);if(local){data=validate(JSON.parse(local));$('sourceMode').textContent='JSON local importado'}}catch{}render();showPage('roadmap')}catch(e){$('error').hidden=false;$('error').textContent='Não foi possível carregar roadmap.json. Abra o projeto por um servidor HTTP: '+e.message}})();
