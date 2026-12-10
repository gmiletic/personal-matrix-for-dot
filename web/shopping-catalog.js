'use strict';
(()=>{
 const get=id=>document.getElementById(id);
 const root=get('shop-catalog'),form=get('catalog-form'),newButton=get('catalog-new'),panel=get('catalog-items'),status=get('catalog-status'),search=get('catalog-search');
 const categories={produce:'Produce',bread:'Bread & bakery',fridge:'Fridge',pantry:'Pantry',frozen:'Frozen',drinks:'Drinks',home:'Home',other:'Other'};
 const endpoint='/api/shopping-catalog',visible=()=>location.hash.slice(1).toUpperCase()==='SHOPPING_OPEN';
 const key=x=>x.trim().normalize('NFC').replace(/\s+/gu,' ').toLowerCase();
 const normalized=x=>key(x).normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/đ/gu,'d');
 let products=[],open=null,busy=false,loaded=false;
 const el=(tag,txt,cls='')=>{const n=document.createElement(tag);n.textContent=txt;n.className=cls;return n;};
 function render(){
   const q=normalized(search.value),cards=[];
   for(const [category,label] of Object.entries(categories)){
     const items=products.filter(p=>p.category===category&&normalized(p.title).includes(q));if(!items.length)continue;
     items.sort((a,b)=>a.title.localeCompare(b.title));
     const group=el('section','','catalog-group'),grid=el('div','','catalog-grid');
     group.append(el('h3',label),grid);
     for(const p of items){
       const onList=open?open.has(p.key):p.on_list;
       const button=el('button','','catalog-item');button.type='button';button.disabled=busy||onList;
       button.setAttribute('aria-label',(onList?'On list: ':'Add to shopping: ')+p.title);
       button.append(el('span',p.title),el('small',onList?'✓ On list':'+ Add'));
       button.addEventListener('click',()=>void request({action:'add',key:p.key},p.title));
       grid.append(button);
     }
     cards.push(group);
   }
   if(!cards.length&&loaded)cards.push(el('p',q?'No products match.':'No products saved yet.','hint'));
   panel.replaceChildren(...cards);
 }
 function showForm(show){form.hidden=!show;newButton.setAttribute('aria-expanded',String(show));if(show)get('catalog-title').focus();}
 async function request(data,label){
   if(busy)return;
   busy=true;status.textContent=data?'Saving…':'Loading catalog…';render();
   try{
     const response=await fetch(endpoint,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'});
     const result=await response.json();if(!response.ok)throw Error(result.error||'Could not load catalog.');
     if(data?.action==='add'){
       if(!result.item)throw Error('Could not confirm the item.');
       if(open)open.add(data.key);else products=products.map(p=>p.key===data.key?{...p,on_list:true}:p);
       status.textContent=result.already_on_list?label+' is already on your list.':label+' added to your list.';
       if(visible())get('workspace-refresh').click();
     }else{
       products=result.items;loaded=true;
       status.textContent=data?(result.added?'Product saved to the catalog.':'That product is already in the catalog.'):'';
       if(data){form.reset();showForm(false);}
     }
   }catch(e){status.textContent=e.message;}finally{busy=false;render();}
 }
 newButton.addEventListener('click',()=>showForm(form.hidden));
 get('catalog-cancel').addEventListener('click',()=>showForm(false));
 search.addEventListener('input',render);
 form.addEventListener('submit',e=>{e.preventDefault();void request({action:'save',title:get('catalog-title').value,category:get('catalog-category').value});});
 window.addEventListener('matrix:shopping-items',e=>{open=new Set(e.detail.filter(x=>x.status==='OPEN').map(x=>key(x.title)));if(visible())render();});
 function route(){root.hidden=!visible();if(!root.hidden)void request();else showForm(false);}
 window.addEventListener('hashchange',route);route();
})();
