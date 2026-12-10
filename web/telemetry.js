'use strict';
(()=>{
 const get=id=>document.getElementById(id);
 const page=get('telemetry-page'),nav=get('nav-telemetry'),status=get('telemetry-status'),rows=get('telemetry-items');
 const range=get('telemetry-range'),unknown=get('telemetry-unknown');
 const p=get('telemetry-today-priority'),a=get('telemetry-today-aapm');
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
 let request=0;
 const isVisible=()=>location.hash.slice(1).toUpperCase()==='TELEMETRY';
 const cell=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
 async function load(){
   const current=++request;
   status.textContent='Loading…';p.textContent=a.textContent='–';rows.replaceChildren();unknown.hidden=true;
   try{
     const res=await fetch('/api/telemetry?days='+encodeURIComponent(range.value),{cache:'no-store'});
     const data=await res.json();
     if(!res.ok||!Array.isArray(data.rows)||!data.rows.length)throw Error('Could not load daily totals.');
     if(current!==request||!isVisible())return;
     const today=data.rows.find(row=>row.day===data.today);
     p.textContent=today?.priority??0;a.textContent=today?.aapm??0;
     for(const row of data.rows){
       const tr=document.createElement('tr');
       const date=cell('th',fmt.format(new Date(row.day+'T12:00:00Z'))+(row.day===data.today?' · Today':''));
       date.scope='row';
       tr.append(date,cell('td',row.priority),cell('td',row.aapm),cell('td',row.priority+row.aapm));rows.append(tr);
     }
     const missing=data.unknown;
     if(missing&&(missing.priority||missing.aapm)){
       unknown.textContent='Not included above: '+missing.priority+' Priority and '+missing.aapm+' Tasks imported without a completion date.';
       unknown.hidden=false;
     }
     status.textContent='Counts reflect recorded completion dates. Reopened tasks are not counted.';
   }catch{if(current===request&&isVisible())status.textContent='Could not load daily totals. Use Refresh to try again.';}
 }
 function route(){
   page.hidden=!isVisible();request++;
   if(!page.hidden){nav.setAttribute('aria-current','page');void load();}
   else nav.removeAttribute('aria-current');
 }
 get('telemetry-refresh').addEventListener('click',load);
 range.addEventListener('change',load);
 window.addEventListener('hashchange',route);route();
})();
