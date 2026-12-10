'use strict';
(()=>{
 const toolbar=document.getElementById('map-note-toolbar'), add=document.getElementById('map-note-add'), status=document.getElementById('map-note-status');
 const toolbarHome=toolbar.parentElement;
 const bodyControls=toolbarHome;
 const screens={BODY_MAP:'body',SPACE_MAP:'space',VEHICLE_MAP:'vehicle',PROJECT_MAP:'project',SYSTEM_MAP:'system',ARCHITECTURE_MAP:'architecture'};
 const maps=new Map([...document.querySelectorAll('[data-note-map]')].map(surface=>{
   const name=surface.dataset.noteMap, aside=surface.closest('.layout,.er-layout').querySelector('aside');
   const editor=document.createElement('form');editor.className='map-note-editor';editor.hidden=true;
   const label=document.createElement('label');label.textContent='Point note';
   const input=document.createElement('textarea');input.required=true;input.maxLength=2000;input.rows=4;input.placeholder='What does this point mean?';
   label.append(input);
   const row=document.createElement('div');row.className='map-note-toolbar';
   const save=document.createElement('button');save.className='wb-action';save.type='submit';save.textContent='Save note';
   const close=document.createElement('button');close.className='wb-action';close.type='button';close.textContent='Close';
   const relocate=document.createElement('button');relocate.className='wb-action';relocate.type='button';relocate.textContent='Move point';
   const remove=document.createElement('button');remove.className='wb-action map-note-delete';remove.type='button';remove.textContent='Delete';
   row.append(save,close,relocate,remove);editor.append(label,row);aside.prepend(editor);
   const state={name,surface,editor,input,save,relocate,remove,items:[],active:null,draft:null,pendingPosition:null,busy:false,loaded:false};
   remove.addEventListener('click',()=>{void deleteNote(state);});
   relocate.addEventListener('click',()=>arm(!armed||!moving,true));
   {
     const preview=document.createElement('section');preview.className='map-note-preview';preview.hidden=true;
     preview.setAttribute('aria-live','polite');preview.setAttribute('aria-label','Point note preview');
     const heading=document.createElement('h2');heading.className='kicker';heading.textContent='POINT NOTE';
     const previewText=document.createElement('p');preview.append(heading,previewText);aside.prepend(preview);
     state.preview=preview;state.previewText=previewText;state.previewId=null;
   }
   surface.setAttribute('tabindex','0');
   editor.addEventListener('submit',e=>{e.preventDefault();void saveNote(state);});
   input.addEventListener('input',()=>{if(state.draft)state.draft.note=input.value;});
   close.addEventListener('click',()=>{closeNote(state);add.focus();});
   surface.addEventListener('click',e=>{
     if(current!==state||!armed||state.busy)return;
     e.preventDefault();e.stopImmediatePropagation();
     const box=surface.getBoundingClientRect();
     if(box.width>0&&box.height>0)place(state,(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height);
   },true);
   surface.addEventListener('keydown',e=>{
     if(current!==state||!armed||e.target!==surface||state.busy)return;
     const shifts={ArrowLeft:[-.03,0],ArrowRight:[.03,0],ArrowUp:[0,-.03],ArrowDown:[0,.03]};
     if(shifts[e.key]){
       e.preventDefault();cursor=cursor.map((v,i)=>clamp(v+shifts[e.key][i]));render(state);
     }else if(e.key==='Enter'||e.key===' '){e.preventDefault();place(state,...cursor);}
   });
   return [name,state];
 }));
 let current=null,armed=false,moving=false,cursor=[.5,.5];
 const clamp=n=>Math.min(.995,Math.max(.005,n));
 const visibleItem=s=>s.draft??s.items.find(item=>item.id===s.active);
 function showPreview(s,item){
   if(!s.preview||current!==s||armed||s.draft||s.busy||!item.note||(s.active===item.id&&!s.editor.hidden))return;
   s.previewId=item.id;s.previewText.textContent=item.note;s.preview.hidden=false;
 }
 function hidePreview(s,id){
   if(!s.preview||(id&&s.previewId!==id))return;
   s.previewId=null;s.preview.hidden=true;s.previewText.textContent='';
 }
 function render(s){
   if(current!==s)return;
   hidePreview(s);
   for(const node of s.surface.querySelectorAll('.usspace-map-point,.map-key-cursor'))node.remove();
   s.surface.classList.toggle('map-placing',armed);
   add.setAttribute('aria-pressed',String(armed));
   add.disabled=s.busy;
   s.save.disabled=s.busy||armed;
   s.relocate.hidden=!!s.draft;
   s.relocate.disabled=s.busy;
   s.relocate.setAttribute('aria-pressed',String(armed&&moving));
   s.remove.hidden=!!s.draft;
   s.remove.disabled=s.busy||armed;
   s.input.readOnly=s.busy;
   const selected=visibleItem(s);
   s.editor.hidden=!selected;
   for(const item of [...s.items,...(s.draft?[s.draft]:[])]){
     const dot=document.createElement('button');dot.type='button';dot.className='usspace-map-point';
     const position=item.id===selected?.id&&s.pendingPosition?s.pendingPosition:item;
     dot.style.left=(position.x*100)+'%';dot.style.top=(position.y*100)+'%';
     dot.classList.toggle('point-draft',item===s.draft);
     dot.setAttribute('aria-label',item.note?.trim().slice(0,100)||'New point');
     dot.setAttribute('aria-pressed',String(item.id===selected?.id));
     if(s.preview&&item!==s.draft){
       dot.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')showPreview(s,item);});
       dot.addEventListener('pointerleave',()=>hidePreview(s,item.id));
       dot.addEventListener('focus',()=>{if(dot.matches(':focus-visible'))showPreview(s,item);});
       dot.addEventListener('blur',()=>hidePreview(s,item.id));
     }
     dot.addEventListener('click',()=>{
       if(s.busy||s.draft&&item!==s.draft||s.pendingPosition&&item.id!==s.active)return;
       open(s,item);
     });
     s.surface.append(dot);
   }
   if(armed){
     const marker=document.createElement('span');marker.className='map-key-cursor';marker.setAttribute('aria-hidden','true');
     marker.style.left=(cursor[0]*100)+'%';marker.style.top=(cursor[1]*100)+'%';s.surface.append(marker);
   }
 }
 function closeNote(s){
   if(s.busy)return;
   s.draft=null;s.active=null;s.pendingPosition=null;armed=false;moving=false;s.input.value='';status.textContent='';render(s);
 }
 function open(s,item){
   s.active=item.id;s.input.value=item.note||'';render(s);
   s.input.focus({preventScroll:true});
   if(window.matchMedia('(max-width: 850px)').matches)s.editor.scrollIntoView({block:'nearest'});
 }
 function place(s,x,y){
   const position={x:clamp(x),y:clamp(y)};
   armed=false;
   if(moving&&s.active&&!s.draft){
     moving=false;s.pendingPosition=position;status.textContent='New position selected. Save to apply it.';render(s);
     s.save.focus({preventScroll:true});if(window.matchMedia('(max-width: 850px)').matches)s.editor.scrollIntoView({block:'nearest'});
     return;
   }
   moving=false;
   s.draft={id:'pm-'+crypto.randomUUID(),...position,note:''};
   status.textContent='Enter a note, then save.';open(s,s.draft);
 }
 function arm(value,isMove=false){
   if(!current||current.busy)return;
   if(value&&(current.draft||current.pendingPosition&&!isMove)){status.textContent='Save or close the current edit first.';return;}
   const point=isMove?visibleItem(current):null;
   armed=value;moving=value&&isMove&&!!point;cursor=moving?[current.pendingPosition?.x??point.x,current.pendingPosition?.y??point.y]:[.5,.5];
   status.textContent=value?(moving?'Select the new position.':'Select a position on the map.')+' With a keyboard, use arrow keys and Enter.':'';
   render(current);if(value)current.surface.focus({preventScroll:true});
 }
 add.addEventListener('click',()=>arm(!armed));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&armed){arm(false);add.focus();}});
 function href(s){return '/api/map-notes?map='+encodeURIComponent(s.name);}
 async function load(s){
   try{
     const res=await fetch(href(s),{cache:'no-store'});const x=await res.json();
     if(!res.ok||!Array.isArray(x.items))throw Error(x.error||'Could not load notes.');
     if(!s.busy){s.items=x.items;s.loaded=true;render(s);}
   }catch(e){if(current===s&&!s.loaded&&!armed&&!s.draft)status.textContent=e.message||'Could not load notes.';}
 }
 async function deleteNote(s){
   const item=visibleItem(s);
   if(current!==s||!item||s.draft||s.busy||armed)return;
   if(!window.confirm('Delete this point and its note?'))return;
   s.busy=true;render(s);status.textContent='Deleting…';
   try{
     const res=await fetch(href(s),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'delete',id:item.id,rev:item.rev,confirmed:true})});
     const result=await res.json();
     if(!res.ok||result.deleted!==item.id)throw Error(result.error||'Could not confirm deletion. Reopen the map.');
     s.items=s.items.filter(point=>point.id!==item.id);
     s.active=null;s.pendingPosition=null;s.input.value='';
     if(current===s)status.textContent='Point deleted.';
   }catch(e){if(current===s)status.textContent=e.message||'Could not confirm deletion. Reopen the map.';}
   finally{s.busy=false;render(s);if(current===s&&!s.active)add.focus({preventScroll:true});}
 }
 async function saveNote(s){
   const item=visibleItem(s),note=s.input.value.trim();
   if(!item||s.busy||armed)return;
   if(!note){status.textContent='Enter a note first.';s.input.focus();return;}
   const newPoint=item===s.draft;
   const data=newPoint?{action:'create',id:item.id,x:item.x,y:item.y,note}:{action:'update',id:item.id,rev:item.rev,note,...s.pendingPosition};
   s.busy=true;render(s);status.textContent='Saving…';
   try{
     const res=await fetch(href(s),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const x=await res.json();
     if(!res.ok||x.item?.id!==item.id||x.item.map!==s.name)throw Error(x.error||'Could not confirm saving.');
     s.items=[...s.items.filter(point=>point.id!==item.id),x.item];
     s.draft=null;s.pendingPosition=null;s.active=item.id;
     if(current===s)status.textContent='Point saved.';
   }catch(e){if(current===s)status.textContent=e.message||'Could not confirm saving.';}
   finally{s.busy=false;render(s);}
 }
 function route(){
   const hash=location.hash.slice(1).toUpperCase();current=enabledOptionalCards.has(hash)?maps.get(screens[hash])??null:null;
   armed=false;moving=false;status.textContent='';toolbar.hidden=!current;
   const host=current?.name==='body'?bodyControls:toolbarHome;
   if(host&&toolbar.parentElement!==host)host.append(toolbar);
   if(current){render(current);void load(current);}
 }
 window.addEventListener('hashchange',route);route();
})();
