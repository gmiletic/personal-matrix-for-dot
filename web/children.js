'use strict';
(()=>{
 const get=id=>document.getElementById(id), form=get('children-form'), list=get('children-items'), info=get('children-status');
 const person=get('children-person'), title=get('children-title'), note=get('children-note');
 let busy=false, edit=null;
 const visible=()=>location.hash.slice(1).toUpperCase()==='FAMILY';
 const node=(tag,txt,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=txt;return el;};
 function button(label,fn){const el=node('button',label,'wb-action');el.type='button';el.addEventListener('click',fn);return el;}
 function open(item=null){if(busy)return;edit=item;person.value=item?.person??'Person A';title.value=item?.title??'';note.value=item?.note??'';form.hidden=false;title.focus();}
 function close(){form.hidden=true;edit=null;}
 function render({items}){
   list.replaceChildren();
   if(!items.length){info.textContent='No items yet.';return;}
   info.textContent='';
   for(const item of items){
     const card=node('article','','children-card');
     card.append(node('h2',item.person+' · '+item.title));
     if(item.note)card.append(node('p',item.note));
     const bar=node('div','','wb-toolbar'), state=node('span',item.status,'children-state children-'+item.status.toLowerCase());
     const mark=status=>void request({action:'status',id:item.id,rev:item.rev,status});
     bar.append(state,button('Edit',()=>open(item)),button(item.status==='DONE'?'Reopen':'Mark done',()=>mark(item.status==='DONE'?'OPEN':'DONE')));
     if(item.status!=='DONE')bar.append(button(item.status==='WAITING'?'Mark open':'Mark waiting',()=>mark(item.status==='WAITING'?'OPEN':'WAITING')));
     card.append(bar);list.append(card);
   }
 }
 async function request(data){
   if(busy)return;
   busy=true;info.textContent=data?'Saving…':'Loading…';list.setAttribute('aria-busy','true');
   try{
     const response=await fetch('/api/children',data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'});
     const result=await response.json();if(!response.ok)throw new Error(result.error||'Could not load.');
     if(data)close();
     render(result);
   }catch(e){info.textContent=e.message;}finally{busy=false;list.removeAttribute('aria-busy');}
 }
 get('children-add').addEventListener('click',()=>open());
 get('children-cancel').addEventListener('click',close);
 get('children-refresh').addEventListener('click',()=>void request());
 form.addEventListener('submit',e=>{e.preventDefault();void request({action:edit?'edit':'create',id:edit?.id??'pm-'+crypto.randomUUID(),rev:edit?.rev,person:person.value,title:title.value,note:note.value});});
 function route(){if(visible())void request();else close();}
 window.addEventListener('hashchange',route);route();
})();
