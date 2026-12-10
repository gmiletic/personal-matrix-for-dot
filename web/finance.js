'use strict';
(()=>{
 const get=id=>document.getElementById(id);
 const page=get('finance-page'), nav=get('nav-finance'), month=get('finance-month');
 const form=get('finance-form'), add=get('finance-add'), remove=get('finance-delete'), status=get('finance-status'), list=get('finance-items');
 const input=form.elements, save=form.querySelector('button[type="submit"]');
 const balanceForm=get('finance-account-form'), balanceStatus=get('finance-account-status');
 const localDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'UTC',year:'numeric',month:'2-digit',day:'2-digit'});
 const dayLabel=day=>day.split('-').reverse().join('.')+'.';
 balanceForm.elements.day.value=localDate.format(new Date());
 const money=new Intl.NumberFormat('hr-HR',{style:'currency',currency:'EUR'});
 const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'UTC',year:'numeric',month:'2-digit'});
 const categories={salary:'Salary',utilities:'Utilities',subscriptions:'Subscriptions',transport:'Transport',food:'Food',housing:'Housing',other:'Other'};
 month.value=date.format(new Date());
 let state=null, selected=null, draftId=null, seq=0, busy=false;
 const visible=()=>location.hash.slice(1).toUpperCase()==='FINANCE';
 const amount=n=>money.format(n/100);
 const endpoint=()=>'/api/finance?month='+encodeURIComponent(month.value);
 const node=(tag,text,cls)=>{const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x;};
 function editor(item){
   selected=item??null;draftId=item?.id??('pm-'+crypto.randomUUID());
   form.reset();remove.hidden=!item;
   if(item){input.label.value=item.label;input.amount.value=(item.cents/100).toFixed(2);
     input.direction.value=item.direction;input.category.value=item.category;input.frequency.value=item.frequency;}
   form.hidden=false;input.label.focus();
 }
 function close(){form.hidden=true;selected=null;draftId=null;}
 function controls(){
   add.disabled=busy||!state||state.month!==month.value;
   save.disabled=remove.disabled=month.disabled=busy;
 }
 function render(){
   const snapshot=state?.account_balance, history=state?.balance_history??[];
   get('finance-account-value').textContent=snapshot?amount(snapshot.cents):'–';
   get('finance-account-date').textContent=snapshot?'As of '+dayLabel(snapshot.day):'No balance recorded.';
   get('finance-account-history').hidden=!history.length;
   get('finance-account-days').replaceChildren(...history.map(x=>node('li',dayLabel(x.day)+' – '+amount(x.cents))));
   const t=state?.totals;
   get('finance-income').textContent=t?amount(t.income):'–';
   get('finance-expense').textContent=t?amount(t.expense):'–';
   get('finance-balance').textContent=t?amount(t.balance):'–';
   get('finance-regular').textContent=t&&state.items.length?'Regular income '+amount(t.regularIncome)+' · Regular expenses '+amount(t.regularExpense):'';
   list.replaceChildren();if(!state)return;
   for(const item of state.items){
     const row=node('div','','finance-row');
     const label=node('button',item.label,'wb-action');label.type='button';
     label.addEventListener('click',()=>{if(!busy)editor(item);});
     row.append(label,node('small',categories[item.category]+' · '+(item.frequency==='regular'?'Regular':'One-off')),
       node('strong',(item.direction==='expense'?'−':'+')+amount(item.cents),item.direction==='expense'?'finance-out':'finance-in'));
     list.append(row);
   }
 }
 async function load(message=''){
   const n=++seq;state=null;controls();render();if(!month.value)return;
   status.textContent='Loading…';
   try{
     const res=await fetch(endpoint(),{cache:'no-store'});const x=await res.json();
     if(!res.ok||!Array.isArray(x.items))throw Error(x.error||'Could not load entries.');
     if(n!==seq||!visible())return;
     state=x;render();status.textContent=message||(x.items.length?'':'No entries recorded for this month.');
   }catch(e){if(n===seq&&visible())status.textContent=e.message||'Could not load entries.';}
   finally{controls();}
 }
 async function write(body){
   if(busy||!state||state.month!==month.value)return;
   busy=true;controls();status.textContent='Saving…';
   try{
     const res=await fetch(endpoint(),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
     const x=await res.json();
     if(!res.ok||!(x.item?.id===body.id||x.deleted===body.id))throw Error(x.error||'Could not confirm the change.');
     close();if(visible())await load(x.deleted?'Entry deleted.':'Entry saved.');
   }catch(e){if(visible())status.textContent=e.message||'Could not confirm the change.';}
   finally{busy=false;controls();}
 }
 add.addEventListener('click',()=>{if(!add.disabled)editor(null);});
 get('finance-cancel').addEventListener('click',()=>{if(!busy)close();});
 get('finance-refresh').addEventListener('click',()=>{if(!busy){close();void load();}});
 month.addEventListener('change',()=>{close();void load();});
 balanceForm.addEventListener('submit',async e=>{
   e.preventDefault();if(busy)return;
   const raw=balanceForm.elements.amount.value.trim();
   if(!/^-?\d{1,7}([.,]\d{1,2})?$/.test(raw)){balanceStatus.textContent='Enter a balance with at most two decimals.';return;}
   const [whole,fraction='']=raw.replace(/^-/,'').split(/[.,]/);
   const cents=(raw.startsWith('-')?-1:1)*(Number(whole)*100+Number(fraction.padEnd(2,'0')));
   busy=true;controls();balanceStatus.textContent='Saving…';
   try{
     const res=await fetch(endpoint(),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'record-balance',day:balanceForm.elements.day.value,cents})});
     const result=await res.json();
     if(!res.ok||!result.snapshot)throw Error(result.error||'Could not confirm the balance.');
     balanceForm.elements.amount.value='';get('finance-account-edit').open=false;
     balanceStatus.textContent='Balance recorded.';if(visible())await load();
   }catch(e){if(visible())balanceStatus.textContent=e.message;}finally{busy=false;controls();}
 });
 form.addEventListener('submit',e=>{
   e.preventDefault();
   const raw=input.amount.value.trim();
   if(!/^\d{1,7}([.,]\d{1,2})?$/.test(raw)){status.textContent='Enter an amount with at most two decimals.';return;}
   const [whole,fraction='']=raw.split(/[.,]/);
   const cents=Number(whole)*100+Number(fraction.padEnd(2,'0'));
   void write({id:draftId,action:selected?'update':'create',...(selected?{rev:selected.rev}:{}),
     label:input.label.value,cents,direction:input.direction.value,category:input.category.value,frequency:input.frequency.value});
 });
 remove.addEventListener('click',()=>{
   if(!busy&&selected&&window.confirm('Delete this finance entry?'))void write({action:'delete',id:selected.id,rev:selected.rev,confirmed:true});
 });
 function route(){
   page.hidden=!visible();seq++;
   if(visible()){nav.setAttribute('aria-current','page');close();void load();}
   else nav.removeAttribute('aria-current');
 }
 window.addEventListener('hashchange',route);route();
})();
