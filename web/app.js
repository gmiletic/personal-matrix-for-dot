'use strict';
// A deployment's optional modules are selected from the owner's approved context.
// Edit in the PRIVATE deployment only. Keep only the default Body map in the distributed kit.
const enabledOptionalCards=new Set(['BODY_MAP']);
const get=id=>document.getElementById(id);
const menu=[...document.querySelectorAll('nav a[data-page]')];
const knownCore=['PRIORITY_GATE','WORKBENCH','STANDBY','ARCHIVE','SHOPPING_OPEN','TELEMETRY'];
function route(){
  const target=location.hash.slice(1).toUpperCase();
  if(target&&!knownCore.includes(target)&&!enabledOptionalCards.has(target)){location.replace('#WORKBENCH');return;}
  const active=menu.find(a=>!a.hidden&&a.dataset.page===target);
  get('tab-page').hidden=!active;
  document.querySelectorAll('[data-panel]').forEach(p=>{p.hidden=!active||p.dataset.panel!==target;});
  for(const a of menu){if(a===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  if(active)get('tab-title').textContent=active.textContent;
}
for(const a of document.querySelectorAll('[data-optional]')) a.hidden=!enabledOptionalCards.has(a.dataset.optional);
window.addEventListener('hashchange',route);
route();
