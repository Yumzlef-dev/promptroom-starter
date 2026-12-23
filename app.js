const $ = id => document.getElementById(id);
let catalog={prompts:[],localModels:[]},session={},timer,toastTimer,requested,onlySaved=false,listView=false;
let favorites=new Set();
try{favorites=new Set(JSON.parse(localStorage.getItem('promptroom:favorites')||'[]'));document.documentElement.dataset.theme=localStorage.getItem('promptroom:theme')||'dark'}catch{}
const store=(key,value)=>{try{localStorage.setItem('promptroom:'+key,value)}catch{}};
const add=(parent,tag,text,klass)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(klass)n.className=klass;parent.append(n);return n};
function notify(message){clearTimeout(toastTimer);$('toast').textContent=message;$('toast').className='show';toastTimer=setTimeout(()=>$('toast').className='',2200)}
function button(parent,text,action,klass){const b=add(parent,'button',text,klass);b.type='button';b.onclick=action;return b}
function isUnlocked(){return Number(session.expiresAt)>Date.now()}
function setLink(id,href){const a=$(id);a.hidden=!href;if(href)a.href=href;else a.removeAttribute('href')}
function gate(item){requested=item;$('error').textContent='';if(!$('gate').open)$('gate').showModal()}
function download(filename,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/markdown'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function copy(text){try{await navigator.clipboard.writeText(text);notify('Copied')}catch{notify('Select the text and copy manually')}}
function render(){
  const target=$('cards');target.replaceChildren();const q=$('query').value.toLowerCase();const c=$('category').value;
  const rows=catalog.prompts.filter(p=>(c==='All'||p.category===c)&&(!onlySaved||favorites.has(p.id))&&[p.title,p.category,p.model,p.description].join(' ').toLowerCase().includes(q));
  if(!rows.length)add(target,'p','No prompts match this filter.','muted');
  for(const p of rows){
    const card=add(target,'article',null,'card');add(card,'span',p.category+' · '+p.model,'tag');add(card,'h3',p.title);add(card,'p',p.description);
    const tools=add(card,'div',null,'buttons');button(tools,isUnlocked()?'Open prompt':'Unlock prompt',()=>openPrompt(p.id));const star=button(tools,favorites.has(p.id)?'★':'☆',()=>{favorites.has(p.id)?favorites.delete(p.id):favorites.add(p.id);store('favorites',JSON.stringify([...favorites]));render()},'favorite');star.setAttribute('aria-label',(favorites.has(p.id)?'Remove':'Add')+' favorite '+p.title);star.setAttribute('aria-pressed',String(favorites.has(p.id)));
  }
  target.classList.toggle('list',listView);
}
function openPrompt(id){
  if(!isUnlocked())return gate({type:'prompt',id});const p=catalog.prompts.find(x=>x.id===id);if(!p?.prompt)return gate({type:'prompt',id});
  $('detail-title').textContent=p.title;const b=$('detail-body');b.replaceChildren();const inputs={};
  add(b,'p',p.description,'muted');
  for(const f of p.fields||[]){const l=add(b,'label',f.label),i=add(l,'input');i.placeholder=f.example||'';inputs[f.key]=i}
  const out=add(b,'pre');const update=()=>out.textContent=p.prompt.replace(/\{\{(\w+)\}\}/g,(_,k)=>inputs[k]?.value.trim()||'['+k+']');
  Object.values(inputs).forEach(i=>i.oninput=update);update();button(b,'Copy prompt',()=>copy(out.textContent),'primary');$('detail').showModal();
}
function renderModels(){
  const target=$('model-list');target.replaceChildren();const memory=Number($('memory').value);const budget=memory*1e9*({phone:.45,mac:.6,gpu:.75,cpu:.6}[$('device').value]||.6);
  for(const m of catalog.localModels){
    const card=add(target,'article',null,'card');add(card,'span',m.category+' · '+(m.bytes/1e9).toFixed(1)+' GB · '+(m.bytes<=budget?'Estimated fit':'Above estimate'),'tag');add(card,'h3',m.title);add(card,'p',m.description);const tools=add(card,'div',null,'buttons');button(tools,isUnlocked()?'Open guide':'Unlock guide',()=>openModel(m.id))}
}
function openModel(id){
  if(!isUnlocked())return gate({type:'model',id});const m=catalog.localModels.find(x=>x.id===id);if(!m?.guide)return gate({type:'model',id});
  $('detail-title').textContent=m.title;const b=$('detail-body');b.replaceChildren();add(b,'p',m.description);add(b,'p',m.guide);$('detail').showModal();
}
function stamp(){const remaining=Math.max(0,Number(session.expiresAt)-Date.now());if(remaining){const h=Math.floor(remaining/3600000),m=Math.ceil((remaining%3600000)/60000);$('status').textContent='Access active · '+h+'h '+m+'m remaining';$('access').textContent='Library unlocked';$('export').disabled=false}else{$('status').textContent='Preview mode · unlock for 24 hours';$('access').textContent='Get access';$('export').disabled=true}}
async function refresh(){
  clearTimeout(timer);
  const [s,c]=await Promise.all([fetch('/api/session',{cache:'no-store'}),fetch('/api/catalog',{cache:'no-store'})]);if(!s.ok||!c.ok)throw Error('Could not load catalog');
  session=await s.json();catalog=await c.json();session.expiresAt=catalog.expiresAt;
  setLink('release',session.releaseUrl);setLink('follow-dialog',session.followUrl);setLink('follow-footer',session.followUrl);
  const selected=$('category').value;$('category').replaceChildren(new Option('All'),...[...new Set(catalog.prompts.map(p=>p.category))].map(c=>new Option(c)));if([...$('category').options].some(o=>o.value===selected))$('category').value=selected;
  render();renderModels();stamp();
  if(isUnlocked())timer=setTimeout(expire,Math.max(1,session.expiresAt-Date.now()));
}
function expire(){session.expiresAt=null;catalog.prompts=catalog.prompts.map(({id,title,category,model,description})=>({id,title,category,model,description}));catalog.localModels=catalog.localModels.map(({id,title,category,bytes,description})=>({id,title,category,bytes,description}));if($('detail').open)$('detail').close();$('detail-body').replaceChildren();render();renderModels();stamp();refresh().catch(()=>notify('Reconnect to refresh access'))}
$('unlock').onsubmit=async e=>{e.preventDefault();$('error').textContent='';const submit=e.submitter;submit.disabled=true;
  try{const r=await fetch('/api/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:$('post-url').value})});const data=await r.json();if(!r.ok)throw Error(data.error||'Access denied');await refresh();if(!isUnlocked())throw Error('Allow session cookies and try again');$('gate').close();const item=requested;requested=null;if(item?.type==='prompt')openPrompt(item.id);if(item?.type==='model')openModel(item.id);notify('Access granted for 24 hours')}
  catch(err){$('error').textContent=err.message}finally{submit.disabled=false}};
$('access').onclick=()=>isUnlocked()?document.getElementById('prompts').scrollIntoView():gate();
$('query').oninput=render;$('category').onchange=render;$('device').onchange=renderModels;$('memory').oninput=renderModels;
$('saved').onclick=()=>{onlySaved=!onlySaved;$('saved').setAttribute('aria-pressed',String(onlySaved));render()};
$('layout').onclick=()=>{listView=!listView;$('layout').textContent=listView?'Grid view':'List view';$('layout').setAttribute('aria-pressed',String(listView));render()};
$('export').onclick=()=>{if(!isUnlocked())return gate();download('promptroom-example-prompts.md',catalog.prompts.map(p=>'## '+p.title+'\n\n'+p.prompt).join('\n\n---\n\n'))};
$('theme').onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';store('theme',document.documentElement.dataset.theme)};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
setInterval(()=>{if(session.expiresAt&&!isUnlocked())expire();else stamp()},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&session.expiresAt&&!isUnlocked())expire()});
refresh().catch(()=>{$('status').textContent='Could not load. Reload this page and try again.'});
