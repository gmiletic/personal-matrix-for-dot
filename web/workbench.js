'use strict';
(()=>{
 const byId=id=>document.getElementById(id);
 const lists=byId('workspace-lists'),box=byId('workspace-page'),notice=byId('workspace-message'),meta=byId('workspace-meta');
 const title=byId('workspace-title'), refresh=byId('workspace-refresh');
 const score=byId('workspace-score'),scoreOpen=byId('score-open'),scoreDone=byId('score-done');
 const navW=byId('nav-workbench'),navS=byId('nav-standby'),navA=byId('nav-archive'),navShopping=byId('nav-shopping');
 const form=byId('workspace-create'), add=byId('workspace-add'), target=byId('workspace-target');
 const submit=form.querySelector('button'), trash=byId('workspace-delete'), confirm=byId('workspace-confirm');
 let selected=null,deleteTarget=null;
 const updateToolbar=()=>{trash.disabled=busy||!selected;};
 const showForm=show=>{form.hidden=!show;add.setAttribute('aria-expanded',String(show));};
 add.addEventListener('click',()=>{showForm(form.hidden);if(!form.hidden)form.elements.title.focus();});
 let data=null,dataCollection=null,archive=null,busy=false,view=null,pending=null,loadNumber=0;
 const collection=()=>view==='SHOPPING_OPEN'?'shopping':'workbench';
 const itemApi=scope=>scope==='shopping'?'/api/tasks?collection=shopping':'/api/tasks';
 const el=(tag,cls,label)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(label!==undefined)x.textContent=label;return x;};
 const completedFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',dateStyle:'medium',timeStyle:'medium'});
 const archiveTimeFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',timeStyle:'medium'});
 const completion=(item,timeOnly=false)=>{
   const at=item.completed_at?new Date(item.completed_at):null;
   if(!at||Number.isNaN(at.getTime()))return el('small','wb-completed','Completion time not recorded');
   const time=el('time','wb-completed','Completed '+(timeOnly?archiveTimeFormat:completedFormat).format(at));
   time.dateTime=item.completed_at;return time;
 };
 const saveOrder=async(kind,status,tasks)=>{
   if(busy||view!=='WORKBENCH')return;
   busy=true;updateToolbar();notice.textContent='Saving order…';
   try{
     const res=await fetch(itemApi('workbench'),{method:'POST',headers:{'Content-Type':'application/json'},
       body:JSON.stringify({action:'reorder',kind,status,order:tasks.map(({id,rev})=>({id,rev}))})});
     const x=await res.json();
     if(!res.ok||!Array.isArray(x.items))throw Error(x.error||'Could not confirm the new order.');
     if(dataCollection==='workbench')data=x;
     if(view==='WORKBENCH')notice.textContent='Order saved.';
   }catch(e){if(view==='WORKBENCH'){notice.textContent=e.message;void load();}}
   finally{busy=false;updateToolbar();render();}
 };
 const reordered=(tasks,from,to)=>{
   const next=tasks.slice();next.splice(to,0,next.splice(from,1)[0]);return next;
 };
 const section=(kind,label,onlyStatus)=>{
   const node=el('section','wb-list'),header=el(onlyStatus?'h3':'h2','',label);
   const tasks=data.items.filter(x=>x.kind===kind&&(!onlyStatus||x.status===onlyStatus));
   header.append(el('small','',String(tasks.length)));
   node.append(header);
   if(!tasks.length)node.append(el('p','hint','No items.'));
   const list=el('ul');
   for(const [idx,item] of tasks.entries()){
     const li=el('li','wb-row'),label=el('label','wb-task');
     const pick=el('input','wb-select');pick.type='checkbox';pick.dataset.taskId=item.id;
     pick.checked=selected===item.id;
     pick.setAttribute('aria-label','Select '+item.title.slice(0,120));
     pick.addEventListener('change',()=>{
       selected=pick.checked?item.id:null;
       for(const other of lists.querySelectorAll('.wb-select'))other.checked=other.dataset.taskId===selected;
       updateToolbar();
     });
     const taskText=el('span','wb-text');
     taskText.append(el('span','',item.title));
     if(item.owner)taskText.append(el('small','',item.owner));
     if(item.status==='DONE')taskText.append(completion(item));
     label.append(pick,taskText);
     if(view==='WORKBENCH'&&tasks.length>1){
       li.dataset.orderIndex=String(idx);
       const handle=el('button','wb-drag','⠿');handle.type='button';handle.disabled=busy;handle.dataset.taskId=item.id;
       handle.setAttribute('aria-label','Reorder '+item.title.slice(0,100)+'; use Up or Down arrow');
       handle.title='Drag to reorder';
       handle.addEventListener('keydown',async e=>{
         if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
         e.preventDefault();const to=idx+(e.key==='ArrowUp'?-1:1);
         if(to<0||to>=tasks.length||busy)return;
         await saveOrder(kind,onlyStatus,reordered(tasks,idx,to));
         lists.querySelectorAll('.wb-drag').forEach(button=>{if(button.dataset.taskId===item.id)button.focus();});
       });
       let drag=null,marked=null,frame=0;
       const clear=()=>{if(frame)cancelAnimationFrame(frame);frame=0;marked?.classList.remove('wb-drop-before','wb-drop-after');marked=null;li.classList.remove('wb-dragging');drag=null;};
       const identify=(x,y)=>{
         const hit=document.elementFromPoint(x,y)?.closest('[data-order-index]');
         const row=hit?.parentElement===list?hit:null;
         if(row!==marked){marked?.classList.remove('wb-drop-before','wb-drop-after');marked=row;}
         const to=row?Number(row.dataset.orderIndex):idx;
         if(to!==idx)row.classList.add(to<idx?'wb-drop-before':'wb-drop-after');
         return to;
       };
       const scroll=()=>{
         if(!drag)return;
         const edge=44;
         const delta=drag.y<edge?-8:drag.y>window.innerHeight-edge?8:0;
         if(delta){window.scrollBy(0,delta);identify(drag.x,drag.y);}
         frame=requestAnimationFrame(scroll);
       };
       handle.addEventListener('pointerdown',e=>{
         if(busy||e.button!==0||drag)return;e.preventDefault();
         handle.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};
         li.classList.add('wb-dragging');frame=requestAnimationFrame(scroll);
       });
       handle.addEventListener('pointermove',e=>{
         if(drag?.id!==e.pointerId)return;drag.x=e.clientX;drag.y=e.clientY;identify(drag.x,drag.y);
       });
       handle.addEventListener('pointerup',e=>{
         if(drag?.id!==e.pointerId)return;const to=identify(e.clientX,e.clientY);clear();
         if(to!==idx)void saveOrder(kind,onlyStatus,reordered(tasks,idx,to));
       });
       handle.addEventListener('pointercancel',clear);handle.addEventListener('lostpointercapture',clear);
       li.append(handle);
     }
     li.append(label);
     const controls=el('div','wb-controls');
     if(kind==='standby'){
       const select=el('select','wb-action');
       select.setAttribute('aria-label','Destination for '+item.title.slice(0,90));
       for(const [k,n] of [['priority','Priority'],['aapm','Tasks']]){
         const o=el('option','',n);o.value=k;select.append(o);
       }
       const btn=el('button','wb-action','Move');
       btn.disabled=busy;btn.addEventListener('click',()=>mutate(item,{action:'move',kind:select.value},'Moved to '+select.selectedOptions[0].textContent+'.'));
       controls.append(select,btn);
     }else{
       const btn=el('button','wb-action wb-status '+item.status.toLowerCase(),item.status);
       btn.setAttribute('aria-label',item.status==='OPEN'?'Mark as done':'Reopen');
       btn.disabled=busy;btn.addEventListener('click',()=>mutate(item,{action:'status',status:item.status==='OPEN'?'DONE':'OPEN'},'Status saved.'));
       controls.append(btn);
     }
     li.append(controls);list.append(li);
   }
   node.append(list);return node;
 };
 const statusGroup=groupStatus=>{
   const node=el('section','wb-status-group '+groupStatus.toLowerCase()), heading=el('h2','',groupStatus);
   const items=data.items.filter(x=>x.kind!=='standby'&&x.status===groupStatus);
   heading.id='wb-group-'+groupStatus.toLowerCase();
   heading.append(el('small','',String(items.length)));
   node.setAttribute('aria-labelledby',heading.id);
   node.append(heading);
   const sections=view==='SHOPPING_OPEN'?[['shopping',groupStatus==='OPEN'?'To buy':'Bought']]:[['priority','Priority'],['aapm','Tasks']];
   for(const [kind,label] of sections){
     if(items.some(x=>x.kind===kind))node.append(section(kind,label,groupStatus));
   }
   if(!items.length)node.append(el('p','hint',view==='SHOPPING_OPEN'?(groupStatus==='OPEN'?'Nothing to buy yet.':'Nothing bought yet.'):(groupStatus==='OPEN'?'No open tasks.':'Nothing completed today.')));
   return node;
 };
 const archiveDate=new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'UTC'});
 const renderArchive=()=>{
   if(!archive)return;
   meta.textContent='Tasks completed before today, grouped by date in UTC.';
   const blocks=archive.groups.map((group,i)=>{
     const block=el('details','wb-list wb-archive');
     block.open=i===0;
     const caption=el('summary','',group.day?archiveDate.format(new Date(group.day+'T00:00:00Z')):'Completion date unknown');
     caption.append(el('small','',group.count+' '+(group.count===1?'task':'tasks')));
     block.append(caption);
     if(!group.day)block.append(el('p','hint','These tasks were already marked DONE before completion dates were tracked.'));
     const ul=el('ul');
     for(const item of group.items){
       const row=el('li','wb-row');
       const label=el('div','wb-text',item.title);
       if(item.owner)label.append(el('small','',item.owner));
       label.append(completion(item,true));
       row.append(label,el('small','wb-archive-kind',item.kind==='priority'?'Priority':'Tasks'));
       ul.append(row);
     }
     block.append(ul);return block;
   });
   if(!blocks.length)blocks.push(el('p','hint','No tasks from earlier days yet.'));
   if(archive.next_offset!==null){
     const more=el('button','wb-action','Show older days');
     more.type='button';more.addEventListener('click',()=>{more.disabled=true;void load(archive.next_offset);});
     blocks.push(more);
   }
   lists.replaceChildren(...blocks);
 };
 const render=()=>{
   if(!view)return;
   if(view==='ARCHIVE'){renderArchive();return;}
   if(!data||dataCollection!==collection())return;
   if(selected&&!data.items.some(x=>x.id===selected&&(view==='STANDBY'?x.kind==='standby':x.kind!=='standby')))selected=null;
   updateToolbar();
   if(view==='WORKBENCH'){
     const items=data.items.filter(x=>x.kind==='priority'||x.kind==='aapm');
     scoreOpen.textContent=String(items.filter(x=>x.status==='OPEN').length);
     scoreDone.textContent=String(items.filter(x=>x.status==='DONE'&&x.completed_day===data.today).length);
   }
   meta.textContent=view==='WORKBENCH'?'':view==='SHOPPING_OPEN'?'Your private shopping list.':'Tasks waiting for a later day.';
   lists.replaceChildren(...(view==='STANDBY'?[section('standby','Standby')]:[statusGroup('OPEN'),statusGroup('DONE')]));
   if(view==='SHOPPING_OPEN'&&typeof window.dispatchEvent==='function')window.dispatchEvent(new CustomEvent('matrix:shopping-items',{detail:data.items}));
 };
 const load=async(offset=0)=>{
   const number=++loadNumber,isArchive=view==='ARCHIVE',scope=collection();
   try{
     const res=await fetch(isArchive?'/api/archive?offset='+offset:itemApi(scope),{cache:'no-store'});const x=await res.json();
     if(number!==loadNumber)return;
     if(!res.ok||!Array.isArray(isArchive?x.groups:x.items))throw Error(x.error||'Database unavailable.');
     if(isArchive)archive=offset&&archive?{...x,groups:[...archive.groups,...x.groups]}:x;
     else {data=x;dataCollection=scope;}
     render();
   }catch(e){if(number!==loadNumber)return;notice.textContent=e.message||'Database unavailable.';if(!data)meta.textContent='No data could be loaded.';render();}
 };
 const mutate=async(item,patch,success)=>{
   if(busy)return;const scope=collection();busy=true;submit.disabled=true;updateToolbar();render();notice.textContent='Saving…';
   try{const res=await fetch(itemApi(scope),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,rev:item.rev,...patch})});const x=await res.json();if(!res.ok||!x.item)throw Error(x.error||'Could not confirm the changes were saved.');
     if(data&&dataCollection===scope)data.items=data.items.map(row=>row.id===x.item.id?x.item:row).sort((a,b)=>a.position-b.position||a.id.localeCompare(b.id));notice.textContent=success;
   }catch(e){notice.textContent=e.message||'Could not confirm the changes were saved.';}
   finally{busy=false;submit.disabled=false;updateToolbar();render();}
 };
 form.addEventListener('submit',async e=>{
   e.preventDefault();if(busy||!view||view==='ARCHIVE')return;
   const scope=collection();
   const title=form.elements.title.value.trim(),owner=scope==='shopping'?'':form.elements.owner.value.trim();
   const kind=scope==='shopping'?'shopping':view==='STANDBY'?'standby':(form.elements.kind.value==='aapm'?'aapm':'priority');
   if(!title){notice.textContent=scope==='shopping'?'Enter an item.':'Enter a task title.';form.elements.title.focus();return;}
   const key=JSON.stringify([title,owner,kind]);
   if(pending?.key!==key)pending={key,id:'pm-'+crypto.randomUUID()};
   busy=true;submit.disabled=true;updateToolbar();render();notice.textContent='Saving…';
   try{
     const res=await fetch(itemApi(scope),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'create',id:pending.id,title,owner,kind})});
     const x=await res.json();if(!res.ok||!x.item)throw Error(x.error||'Could not confirm the changes were saved.');
     if(data&&dataCollection===scope)data.items=[...data.items.filter(row=>row.id!==x.item.id),x.item].sort((a,b)=>a.position-b.position||a.id.localeCompare(b.id));
     pending=null;
     if(collection()===scope&&form.elements.title.value.trim()===title&&(scope==='shopping'||form.elements.owner.value.trim()===owner)){form.reset();showForm(false);}
     if(collection()===scope)notice.textContent=scope==='shopping'?'Item added.':'Task added to '+({priority:'Priority',aapm:'Tasks',standby:'Standby'})[kind]+'.';
     void load();
   }catch(e){notice.textContent=e.message||'Could not confirm the changes were saved.';}
   finally{busy=false;submit.disabled=false;updateToolbar();render();}
 });
 trash.addEventListener('click',()=>{
   if(busy||!view||!data||!selected)return;
   const item=data.items.find(x=>x.id===selected);
   if(!item||collection()!==dataCollection)return;
   deleteTarget={item,scope:collection()};
   confirm.returnValue='cancel';
   byId('workspace-delete-name').textContent=item.title;
   confirm.showModal();
 });
 confirm.addEventListener('close',async()=>{
   const action=deleteTarget; deleteTarget=null;
   if(confirm.returnValue!=='delete'||!action||busy)return;
   const {item,scope}=action;
   busy=true;submit.disabled=true;updateToolbar();render();notice.textContent='Deleting…';
   try{
     const res=await fetch(itemApi(scope),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'delete',id:item.id,rev:item.rev})});
     const x=await res.json();if(!res.ok||x.deleted!==item.id)throw Error(x.error||'Could not confirm deletion.');
     if(data&&dataCollection===scope)data.items=data.items.filter(row=>row.id!==item.id);
     if(selected===item.id)selected=null;
     if(collection()===scope)notice.textContent=scope==='shopping'?'Item deleted.':'Task deleted.';
     void load();
   }catch(e){notice.textContent=e.message||'Could not confirm deletion.';}
   finally{busy=false;submit.disabled=false;updateToolbar();render();}
 });
 const route=()=>{
   const hash=location.hash.slice(1).toUpperCase();view=['WORKBENCH','STANDBY','ARCHIVE','SHOPPING_OPEN'].includes(hash)?hash:null;
   selected=null;updateToolbar();box.hidden=!view;
   score.hidden=view!=='WORKBENCH';if(!score.hidden){scoreOpen.textContent='–';scoreDone.textContent='–';}
   for(const [link,id] of [[navW,'WORKBENCH'],[navS,'STANDBY'],[navA,'ARCHIVE'],[navShopping,'SHOPPING_OPEN']]){if(view===id)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}
   if(!view)return;
   const isArchive=view==='ARCHIVE',isShopping=view==='SHOPPING_OPEN';
   add.parentElement.hidden=isArchive;
   if(isArchive)showForm(false);
   target.hidden=view==='STANDBY'||isShopping;
   byId('workspace-owner').hidden=isShopping;
   byId('workspace-item-label').textContent=isShopping?'Item':'Task';
   form.elements.title.placeholder=isShopping?'What do you need to buy?':'What needs doing?';
   add.textContent=isShopping?'+ Add item':'+ Add task';
   submit.textContent=isShopping?'Save item':'Save task';
   byId('workspace-confirm-title').textContent=isShopping?'Delete item?':'Delete task?';
   title.textContent=({WORKBENCH:'Workbench',STANDBY:'Standby',ARCHIVE:'Archive',SHOPPING_OPEN:'Shopping'})[view];
   notice.textContent='';meta.textContent='Loading…';lists.replaceChildren();render();void load();
 };
 refresh.addEventListener('click',()=>{notice.textContent='';void load();});
 window.addEventListener('hashchange',route);route();
})();
