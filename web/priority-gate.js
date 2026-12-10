'use strict';
(()=>{
 const view=document.getElementById('priority-gate'), nav=document.getElementById('nav-priority-gate');
 const body=document.getElementById('gate-items'), meta=document.getElementById('gate-meta');
 const tag={first:'Start here',waiting:'Waiting',fixed:'Scheduled',next:'Next',after:'After priorities'};
 const links={workbench:'#WORKBENCH',standby:'#STANDBY',project:'#PROJECT_MAP',architecture:'#ARCHITECTURE_MAP',space:'#SPACE_MAP',vehicle:'#VEHICLE_MAP',system:'#SYSTEM_MAP',body:'#BODY_MAP'};
 const dateFmt=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',dateStyle:'long'});
 const stampFmt=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',dateStyle:'medium',timeStyle:'short'});
 let requestNo=0;
 function el(t,value,cls){
   const n=document.createElement(t);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n;
 }
 async function refresh(){
   const no=++requestNo;
   try{
     const res=await fetch('/api/priority-gate',{cache:'no-store'});const x=await res.json();
     if(no!==requestNo||view.hidden)return;
     if(!res.ok||!x.gate||!Array.isArray(x.gate.entries))throw Error('Priority Gate could not be loaded.');
     const day=dateFmt.format(new Date(x.gate.day+'T00:00:00Z'));
     const stale=x.gate.day<x.today;
     meta.textContent=(stale?'Last plan: ':x.gate.day>x.today?'Plan for ': 'Today · ')+day+'. '+(stale?'Awaiting review. ': '')+(x.gate.updated_at?'Reviewed '+stampFmt.format(new Date(x.gate.updated_at))+'. ':'')+'Curated by Diana.';
     meta.classList.toggle('gate-stale',stale);
     body.replaceChildren(...x.gate.entries.map((item,i)=>{
       const tr=el('tr'),front=el('th');
       front.scope='row';
       const caption=el('span',String(i+1).padStart(2,'0'),'gate-rank');
       caption.setAttribute('aria-hidden','true');
       const name=item.page&&links[item.page]?el('a',item.front):el('span',item.front);
       if(item.page&&links[item.page])name.href=links[item.page];
       front.append(caption,name,el('small',tag[item.tag]??'Next','gate-tag '+item.tag));
       tr.append(front,el('td',item.next,'gate-next'),el('td',item.reason,'gate-reason'));
       return tr;
     }));
   }catch(e){if(no===requestNo&&!view.hidden)meta.textContent=e.message||'Priority Gate could not be loaded.';}
 }
 function route(){
   const hash=location.hash.slice(1).toUpperCase(), active=!hash||hash==='PRIORITY_GATE';
   view.hidden=!active;
   if(active){nav.setAttribute('aria-current','page');void refresh();}
   else nav.removeAttribute('aria-current');
 }
 window.addEventListener('hashchange',route);route();
})();
