'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='op-studio-v2';
const uid=()=>globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
const copy=x=>JSON.parse(JSON.stringify(x));
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const themes = {
  blue: {label: 'Royal blue', main: '#0966c7', tab: '#0754a5', dark: '#074b91', light: '#e5effc', pill: '#0754a5', onDark: '#ffffff'},
  teal: {label: 'Medical teal', main: '#087780', tab: '#075a61', dark: '#075a61', light: '#d4fafa', pill: '#07555e', onDark: '#ffffff'},
  green: {label: 'Elegant green', main: '#28735e', tab: '#205a4b', dark: '#205a4b', light: '#e5f4eb', pill: '#205a4b', onDark: '#ffffff'}
};
const templates={'department-tab':'OP cards',classic:'Classic',modern:'Modern',minimal:'Minimal'};
const backgrounds = Object.create(null);
const legacyBackgrounds = ['cross', 'gradient', 'plain', 'blue-wash', 'mint-wash', 'warm-wash', 'custom'];
const backgroundFilePattern = /^[^/\\]+\.(jpe?g|png|webp)$/i;
const galleryPrefix = 'file:';
function galleryFilename(key) {
  if (typeof key !== 'string' || !key.startsWith(galleryPrefix)) return null;
  const name = key.slice(galleryPrefix.length);
  return backgroundFilePattern.test(name) ? name : null;
}
function backgroundSource(key) {
  const file = backgrounds[key]?.file;
  if (!file) return null;
  const encoded = encodeURIComponent(file).replace(/[!'()*]/g, char => '%' + char.charCodeAt(0).toString(16));
  return 'assets/backgrounds/' + encoded;
}
function backgroundSwatch(key) {
  const source = backgroundSource(key);
  return source ? 'background-image:url(' + source + ')' : 'background:#fff';
}
function registerBackgrounds(names) {
  const known = new Set(Object.values(backgrounds).map(option => option.file));
  for (const file of names.filter(name => typeof name === 'string' && backgroundFilePattern.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, {numeric: true}))) {
    if (known.has(file)) continue;
    const label = file.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || file;
    backgrounds[galleryPrefix + file] = {label, file};
    known.add(file);
  }
}
async function discoverBackgrounds() {
  const status = $('#background-status');
  status.textContent = 'Checking for backgrounds…';
  try {
    let names;
    if (location.protocol === 'file:') {
      names = Object.keys(localPosterImages).map(path => decodeURIComponent(path.split('/').pop()));
    } else {
      const response = await fetch('assets/backgrounds/gallery.json', {cache: 'no-cache'});
      if (!response.ok) throw new Error('Background list unavailable');
      names = await response.json();
      if (!Array.isArray(names)) throw new Error('Invalid background list');
    }
    registerBackgrounds(names);
    renderBackgrounds();
    loadAssets();
    status.textContent = Object.keys(backgrounds).length ? '' : 'No background images found in assets/backgrounds.';
  } catch (error) {
    console.warn(error);
    status.textContent = 'Could not load the background list. Check the latest site deployment.';
  }
}
const LEGACY_KEY = 'op-studio-v1';
const SOURCE_URL = 'js/starter-data.js';
const str = x => typeof x === 'string';
const validTime = x => str(x) && (x === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(x));
const validDepartment = x => x && str(x.id) && !!x.id && str(x.name) && !!x.name.trim();
const validDoctor = x => x && str(x.id) && !!x.id && str(x.name) && !!x.name.trim() && str(x.qualification) && str(x.departmentId) && validTime(x.start) && validTime(x.end);
const validEntry = x => validDoctor(x) && str(x.doctorId) && str(x.departmentName);
const validPoster = x => x && str(x.date) && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && !isNaN(new Date(x.date)) && str(x.heading) && Object.hasOwn(templates,x.template) && Object.hasOwn(themes,x.theme) && (x.background===null || galleryFilename(x.background) || legacyBackgrounds.includes(x.background)) && Array.isArray(x.entries) && x.entries.every(validEntry);
const uniqueIds = list => new Set(list.map(x=>x.id)).size === list.length;
const validMaster = x => x && Array.isArray(x.doctors) && Array.isArray(x.departments) && x.doctors.every(validDoctor) && x.departments.every(validDepartment) && uniqueIds(x.doctors) && uniqueIds(x.departments);
const norm = x => x.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
const sameDoctor = (a,b) => a.id===b.id || (norm(a.name)===norm(b.name) && a.departmentId===b.departmentId);
// The initial script is loaded by index.html; refreshes load this same editable file.
let master = validMaster(window.starterData) ? copy(window.starterData) : {doctors:[],departments:[]};
function entry(d,deps){return {id:uid(),doctorId:d.id,name:d.name,qualification:d.qualification,departmentId:d.departmentId,departmentName:deps.find(x=>x.id===d.departmentId)?.name||'Other',start:d.start,end:d.end};}
function initial(){return {temporaryDoctors:[],temporaryDepartments:[],doctors:[],departments:[],draft:{date:today(),heading:'O.P സേവനങ്ങൾ',template:'department-tab',theme:'blue',background:null,entries:[]},history:[],assets:{background:null}};}
// Old browser-created IDs came from uid(). Never migrate obsolete GitHub IDs (e.g. d5).
const legacyLocalId = id => /^local-/.test(id) || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || /^[a-z0-9]{14,}$/.test(id) && /\d/.test(id) && /[a-z]/.test(id);
function readWorkspace(raw) {
  if (!raw || typeof raw !== 'object') throw Error('Invalid workspace');
  const fresh = initial();
  const legacy = !Array.isArray(raw.temporaryDoctors) && Array.isArray(raw.doctors) && Array.isArray(raw.departments);
  if (!legacy && (!Array.isArray(raw.temporaryDoctors) || !Array.isArray(raw.temporaryDepartments))) throw Error('Invalid workspace');
  // Import only identifiable local creations from the legacy full-library snapshot.
  fresh.temporaryDoctors = (legacy ? raw.doctors.filter(d=>d && str(d.id) && legacyLocalId(d.id)) : raw.temporaryDoctors).filter(validDoctor);
  fresh.temporaryDepartments = (legacy ? raw.departments.filter(d=>d && str(d.id) && legacyLocalId(d.id)) : raw.temporaryDepartments).filter(validDepartment);
  if (validPoster(raw.draft)) fresh.draft = copy(raw.draft);
  if (Array.isArray(raw.history)) fresh.history = copy(raw.history.filter(h=>h && str(h.id) && validPoster(h.poster)));
  for (const poster of [fresh.draft,...fresh.history.map(h=>h.poster)]) if (legacyBackgrounds.includes(poster.background)) poster.background=null;
  return fresh;
}
let state=initial();
let restoredLegacy=false;
try {
  const raw=localStorage.getItem(KEY);
  const legacy=raw===null ? localStorage.getItem(LEGACY_KEY) : null;
  if (raw!==null || legacy!==null) {
    state=readWorkspace(JSON.parse(raw??legacy));
    restoredLegacy=raw===null;
  }
} catch(e){console.warn('Could not load local workspace',e);}
function isPermanentDoctor(id){return master.doctors.some(d=>d.id===id);}
function isPermanentDepartment(id){return master.departments.some(d=>d.id===id);}
function mergeLibrary() {
  const deps=copy(master.departments);
  const depAliases=new Map();
  state.temporaryDepartments=state.temporaryDepartments.filter(d=>{
    const match=deps.find(x=>x.id===d.id || norm(x.name)===norm(d.name));
    if(match){depAliases.set(d.id,match.id);return false;}
    deps.push(copy(d));return true;
  });
  for(const d of state.temporaryDoctors) if(depAliases.has(d.departmentId)) d.departmentId=depAliases.get(d.departmentId);
  const combined=copy(master.doctors);
  const aliases=new Map();
  state.temporaryDoctors=state.temporaryDoctors.filter(d=>{
    const match=combined.find(x=>sameDoctor(x,d));
    if(match){aliases.set(d.id,match.id);return false;}
    combined.push(copy(d));return true;
  });
  state.departments=deps;
  state.doctors=combined;
  // Keep today's hand-entered times, but update the linked profiles. Saved history stays a snapshot.
  const seen=new Set();
  state.draft.entries=state.draft.entries.flatMap(e=>{
    const id=aliases.get(e.doctorId)||e.doctorId;
    if(seen.has(id))return [];
    seen.add(id);
    const d=combined.find(x=>x.id===id);
    if(!d)return [e]; // preserve a manually selected historical doctor in the current poster
    return [{...e,doctorId:id,name:d.name,qualification:d.qualification,departmentId:d.departmentId,departmentName:deps.find(x=>x.id===d.departmentId)?.name||'Other'}];
  });
}
const localBeforeMerge=JSON.stringify([state.temporaryDoctors,state.temporaryDepartments,state.draft]);
mergeLibrary();
const localChangedOnLoad=localBeforeMerge!==JSON.stringify([state.temporaryDoctors,state.temporaryDepartments,state.draft]);
let toastTimer;function toast(message){const t=$('#toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3300);}
function localSnapshot(){return {version:2,temporaryDoctors:state.temporaryDoctors,temporaryDepartments:state.temporaryDepartments,draft:state.draft,history:state.history,assets:state.assets};}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(localSnapshot()));return true;}catch(e){toast('Storage unavailable or full. Export a backup to retain your changes.');return false;}}
if(restoredLegacy||localChangedOnLoad)persist();
let syncPromise=null,lastSyncAttempt=0;
function syncMaster(force=false){
  if(location.protocol==='file:'){
    $('#library-status').textContent='Local files · reopen after editing starter-data.js.';
    return Promise.resolve();
  }
  if(syncPromise)return syncPromise;
  if(!force && Date.now()-lastSyncAttempt<5000)return Promise.resolve();
  lastSyncAttempt=Date.now();
  const status=$('#library-status');
  status.textContent='Checking GitHub data…';
  syncPromise=new Promise(resolve=>{
    const script=document.createElement('script');
    script.src=SOURCE_URL+'?sync='+Date.now();
    // A failed script must not look like a successful refresh of the old value.
    window.starterData=undefined;
    let timer,done=false;
    const finish=success=>{
      if(done)return;done=true;
      clearTimeout(timer);script.remove();
      if(success && validMaster(window.starterData)){
        const incoming=copy(window.starterData);
        const changed=JSON.stringify(incoming)!==JSON.stringify(master);
        master=incoming;
        if(changed){
          // Keep a draft’s custom timings and avoid overwriting local storage unless reconciliation changed it.
          const before=JSON.stringify(localSnapshot());
          mergeLibrary();
          if(before!==JSON.stringify(localSnapshot()))persist();
          if(doctorGesture)finishDoctorGesture({pointerId:doctorGesture.pointer},false);
          renderDoctors();renderDepartments();renderSchedule();draw();
        }
        status.textContent='GitHub data up to date · '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
      }else{
        status.textContent='Could not refresh GitHub data. Showing the last loaded list; retrying automatically.';
      }
      syncPromise=null;resolve();
    };
    script.onload=()=>finish(true);
    script.onerror=()=>finish(false);
    timer=setTimeout(()=>finish(false),15000);
    document.head.append(script);
  });
  return syncPromise;
}
function tab(id){$$('.page').forEach(e=>e.classList.toggle('active',e.id===id));$$('.topbar nav button').forEach(e=>e.classList.toggle('active',e.dataset.tab===id));if(id==='editor')renderEditor();if(id==='doctors')renderDoctors();if(id==='departments')renderDepartments();if(id==='history')renderHistory();window.scrollTo(0,0);}
function formatTime(t){if(t==='')return '—';const [h,m]=t.split(':').map(Number);return `${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}`;}
function formatDate(d){const a=d.split('-').map(Number);const date=new Date(Date.UTC(a[0],a[1]-1,a[2]));const months=['ജനുവരി','ഫെബ്രുവരി','മാർച്ച്','ഏപ്രിൽ','മേയ്','ജൂൺ','ജൂലൈ','ഓഗസ്റ്റ്','സെപ്റ്റംബർ','ഒക്ടോബർ','നവംബർ','ഡിസംബർ'];const days=['ഞായർ','തിങ്കൾ','ചൊവ്വ','ബുധൻ','വ്യാഴം','വെള്ളി','ശനി'];return `${a[0]} ${months[a[1]-1]} ${a[2]} ${days[date.getUTCDay()]}`;}
function groups(){const g=[];for(const e of state.draft.entries){let x=g.find(y=>y.id===e.departmentId);if(!x){x={id:e.departmentId,name:e.departmentName,entries:[]};g.push(x);}x.entries.push(e);}return g;}
function choice(container,values,current,style){$(container).innerHTML=Object.entries(values).map(([key,val])=>`<button class="choice ${key===current?'active':''}" data-choice="${esc(key)}" aria-pressed="${key===current}"><span class="swatch" style="${style(key,val)}"></span>${esc(val.label||val)}</button>`).join('');}
function renderBackgrounds() {
  choice('#backgrounds', backgrounds, state.draft.background, backgroundSwatch);
}
function renderTemplateChoices(template, theme) {
  const t = themes[theme];
  $('#templates').innerHTML = Object.entries(templates).map(([key,label])=>
    `<button class="choice ${key===template?'active':''}" data-choice="${esc(key)}" aria-pressed="${key===template}"><span class="swatch template-swatch template-${key}" style="--poster-main:${t.main};--poster-tab:${t.tab};--poster-light:${t.light}"><span class="sample-card"><span class="sample-tab"></span><span class="sample-name"></span><span class="sample-time"></span></span></span>${esc(label)}</button>`
  ).join('');
}
function renderEditor(){
  const d=state.draft;
  $('#date').value=d.date;
  $('#heading').value=d.heading;
  renderTemplateChoices(d.template,d.theme);
  choice('#themes',themes,d.theme,(k,v)=>`background:linear-gradient(90deg,${v.main} 0 55%,${v.tab} 55% 78%,${v.light} 78%);`);
  renderBackgrounds();renderSchedule();draw();loadAssets();
}
// Department-first doctor picker. Poster entries remain the only source of selected
// doctors and OP timings; browsing/filtering never changes the draft's order.
let scheduleView='all';
const browseOpen=new Map(), selectedOpen=new Map(), searchOpen=new Map();
const scheduleQuery=()=>norm($('#schedule-search').value);
const expansionMap=()=>scheduleQuery()?searchOpen:scheduleView==='selected'?selectedOpen:browseOpen;
function scheduleDepartments(){
  const byId=new Map(state.departments.map(d=>[d.id,{id:d.id,name:d.name,entries:[],available:[]}]));
  const selectedIds=new Set(state.draft.entries.map(e=>e.doctorId));
  const ensure=(id,name)=>{if(!byId.has(id))byId.set(id,{id,name,entries:[],available:[]});return byId.get(id);};
  for(const e of state.draft.entries)ensure(e.departmentId,e.departmentName).entries.push(e);
  for(const d of state.doctors)if(!selectedIds.has(d.id))ensure(d.departmentId,'Other').available.push(d);
  return [...byId.values()].filter(g=>g.entries.length||g.available.length);
}
function doctorSource(id){
  if(isPermanentDoctor(id))return '';
  return state.temporaryDoctors.some(d=>d.id===id)?'Temporary':'Not in current library';
}
function doctorMeta(d,id){
  const source=doctorSource(id);
  return [esc(d.qualification),source?'<span class="doctor-source">'+esc(source)+'</span>':''].filter(Boolean).join(' <span class="doctor-meta-dot">·</span> ');
}
function selectedDoctorRow(e,j,g,canReorder){
  const source=doctorMeta(e,e.doctorId);
  return `<div class="schedule-row selected-doctor" data-entry="${esc(e.id)}" tabindex="-1">
    <div class="schedule-name">
      <div class="doctor-ident"><strong>${esc(e.name)}</strong>${source?`<div class="qual">${source}</div>`:''}</div>
      <button type="button" class="doctor-check is-selected" data-remove aria-pressed="true" aria-label="Remove ${esc(e.name)} from today's doctors"><span aria-hidden="true">✓</span> Selected</button>
      ${canReorder&&g.entries.length>1?`<button type="button" class="icon-button doctor-drag" data-drag-doctor aria-label="Reorder ${esc(e.name)}" aria-expanded="false" aria-describedby="doctor-gesture-help">⠿</button>
      <span class="doctor-row-actions"><button type="button" class="icon-button" data-move="-1" title="Move doctor up" aria-label="Move ${esc(e.name)} up" ${j===0?'disabled':''}>↑</button><button type="button" class="icon-button" data-move="1" title="Move doctor down" aria-label="Move ${esc(e.name)} down" ${j===g.entries.length-1?'disabled':''}>↓</button></span>`:''}
    </div>
    <div class="times"><label>From<input type="time" data-time="start" value="${esc(e.start)}" aria-label="Start time for ${esc(e.name)}"></label><label>To<input type="time" data-time="end" value="${esc(e.end)}" aria-label="End time for ${esc(e.name)}"></label></div>
  </div>`;
}
function availableDoctorRow(d){
  const meta=doctorMeta(d,d.id);
  return `<button type="button" class="available-doctor" data-add-doctor="${esc(d.id)}" aria-pressed="false" aria-label="Select ${esc(d.name)}">
    <span class="doctor-ident"><strong>${esc(d.name)}</strong>${meta?`<span class="qual">${meta}</span>`:''}</span>
    <span class="doctor-check" aria-hidden="true"><span class="empty-check"></span> Select</span>
  </button>`;
}
function renderSchedule(){
  const count=state.draft.entries.length, q=scheduleQuery(), selectedOnly=scheduleView==='selected', open=expansionMap();
  const order=groups(), byId=scheduleDepartments();
  const matches=d=>norm(d.name+' '+d.qualification+' '+doctorSource(d.doctorId||d.id)).includes(q);
  const visible=(selectedOnly?order.map(g=>byId.find(d=>d.id===g.id)).filter(Boolean):byId).flatMap(g=>{
    const matchDepartment=!q||norm(g.name).includes(q);
    const entries=matchDepartment?g.entries:g.entries.filter(matches);
    const available=selectedOnly?[]:matchDepartment?g.available:g.available.filter(matches);
    return entries.length||available.length?[{...g,visibleEntries:entries,visibleAvailable:available}]:[];
  });
  $('#doctor-count').textContent=`${count} selected`;
  $('#mobile-doctor-count').textContent=String(count);
  $('#all-doctors-view').setAttribute('aria-pressed',String(!selectedOnly));
  $('#selected-doctors-view').setAttribute('aria-pressed',String(selectedOnly));
  $('#selected-doctors-view').textContent=`Selected (${count})`;
  $('#clear-schedule').disabled=!count;
  $('#doctor-gesture-help').hidden=!!q||!order.some(g=>g.entries.length>1);
  $('#schedule-order-help').hidden=!selectedOnly||!!q||count<2;
  $('#schedule').innerHTML=visible.map(g=>{
    const expanded=open.get(g.id)??(!!q||selectedOnly||g.entries.length>0);
    const i=order.findIndex(x=>x.id===g.id);
    const panelId='doctor-department-'+encodeURIComponent(g.id);
    const total=g.entries.length+g.available.length;
    const controls=selectedOnly&&!q&&order.length>1?`<span class="department-order"><button type="button" class="icon-button" data-group="${esc(g.id)}" data-dir="-1" title="Move department up" aria-label="Move ${esc(g.name)} up" ${i===0?'disabled':''}>↑</button><button type="button" class="icon-button" data-group="${esc(g.id)}" data-dir="1" title="Move department down" aria-label="Move ${esc(g.name)} down" ${i===order.length-1?'disabled':''}>↓</button></span>`:'';
    return `<section class="group department-picker${expanded?' is-open':''}">
       <div class="department-picker-head">
         <button type="button" class="department-toggle" data-toggle-department="${esc(g.id)}" aria-expanded="${expanded}" aria-controls="${esc(panelId)}"><span class="department-title">${esc(g.name)}</span><span class="department-total">${g.entries.length?`${g.entries.length} selected`:`${total} ${total===1?'doctor':'doctors'}`}</span><span class="department-chevron" aria-hidden="true">⌄</span></button>
         ${controls}
       </div>
       <div id="${esc(panelId)}" class="department-body" ${expanded?'':'hidden'}>
         ${expanded?`<div class="selected-entries">${g.visibleEntries.map(e=>selectedDoctorRow(e,g.entries.indexOf(e),g,!q)).join('')}</div><div class="available-entries">${g.visibleAvailable.map(availableDoctorRow).join('')}</div>`:''}
       </div>
    </section>`;
  }).join('')||`<div class="empty">${q?'No doctors or departments match your search.':selectedOnly?'No doctors selected. Browse departments to add doctors.':'No doctors available. Add a temporary doctor in the Doctors library.'}</div>`;
}
function refreshSchedule(){persist();renderSchedule();draw();}
function focusScheduleItem(attribute,value,scroll=false){
  const el=[...$('#schedule').querySelectorAll('['+attribute+']')].find(x=>x.getAttribute(attribute)===value);
  if(!el)return;
  el.focus({preventScroll:true});
  if(scroll)el.scrollIntoView({block:'nearest'});
}
function selectDoctor(id){
  const d=state.doctors.find(x=>x.id===id);
  if(!d||state.draft.entries.some(e=>e.doctorId===d.id))return false;
  const e=entry(d,state.departments), g=groups(), idx=g.findIndex(x=>x.id===e.departmentId);
  if(idx>=0)g[idx].entries.push(e);
  else{
    const order=state.departments.findIndex(x=>x.id===e.departmentId);
    const insert=g.findIndex(x=>state.departments.findIndex(y=>y.id===x.id)>order);
    g.splice(insert<0?g.length:insert,0,{id:e.departmentId,entries:[e]});
  }
  state.draft.entries=g.flatMap(x=>x.entries);
  expansionMap().set(e.departmentId,true);
  browseOpen.set(e.departmentId,true);
  refreshSchedule();
  focusScheduleItem('data-entry',e.id,true);
  return true;
}

function update(){persist();renderEditor();}
function renderDoctors(){
  const q=$('#doctor-search').value.toLowerCase();
  const matches=d=>`${d.name} ${d.qualification} ${state.departments.find(x=>x.id===d.departmentId)?.name||''}`.toLowerCase().includes(q);
  const row=(d,local)=>`<div class="data-row"><div><strong>${esc(d.name)}</strong><small>${esc(d.qualification)} · ${esc(state.departments.find(x=>x.id===d.departmentId)?.name||'Unassigned')}</small><small>${d.start||d.end?formatTime(d.start)+' – '+formatTime(d.end):'OP time not set'}</small></div>${local?`<div class="actions"><button class="secondary" data-edit="${esc(d.id)}">Edit</button><button class="secondary danger" data-delete="${esc(d.id)}">Delete</button></div>`:''}</div>`;
  const section=(title,description,list,local)=>`<div class="library-section"><div class="library-heading"><h2>${title}</h2><span class="count">${list.length}</span></div><p class="muted">${description}</p>${list.filter(matches).map(d=>row(d,local)).join('')||'<div class="empty">No matching doctors.</div>'}</div>`;
  $('#doctor-list').innerHTML=section('Permanent doctors','Shared GitHub data · edit starter-data.js to update everyone.',master.doctors,false)+section('Temporary doctors','Saved in this browser only · add, edit or delete here.',state.temporaryDoctors,true);
}
function renderDepartments(){
  const row=(d,local,i,list)=>`<div class="data-row"><div><strong>${esc(d.name)}</strong><small>${state.doctors.filter(x=>x.departmentId===d.id).length} doctors</small></div>${local?`<div class="actions"><button class="secondary" data-dep-move="${esc(d.id)}" data-dir="-1" ${i===0?'disabled':''}>↑</button><button class="secondary" data-dep-move="${esc(d.id)}" data-dir="1" ${i===list.length-1?'disabled':''}>↓</button><button class="secondary" data-edit="${esc(d.id)}">Edit</button><button class="secondary danger" data-delete="${esc(d.id)}">Delete</button></div>`:''}</div>`;
  const section=(title,description,list,local)=>`<div class="library-section"><div class="library-heading"><h2>${title}</h2><span class="count">${list.length}</span></div><p class="muted">${description}</p>${list.map((d,i)=>row(d,local,i,list)).join('')||'<div class="empty">No departments.</div>'}</div>`;
  $('#department-list').innerHTML=section('Permanent departments','Shared GitHub data.',master.departments,false)+section('Temporary departments','Saved in this browser only.',state.temporaryDepartments,true);
}
function renderHistory(){$('#history-list').innerHTML=state.history.map(h=>`<div class="data-row"><div><strong>${esc(formatDate(h.poster.date))}</strong><small>${h.poster.entries.length} doctors · ${esc(templates[h.poster.template])} · ${esc(themes[h.poster.theme].label)}</small></div><div class="actions"><button class="secondary" data-open="${esc(h.id)}">Open</button><button class="secondary" data-duplicate="${esc(h.id)}">Duplicate for today</button><button class="secondary danger" data-delete="${esc(h.id)}">Delete</button></div></div>`).join('')||'<div class="empty">No saved posters. Save a poster from the editor.</div>';}
let modalAction;function modal(title,fields,action){$('#modal-title').textContent=title;$('#modal-fields').innerHTML=fields;modalAction=action;$('#modal').showModal();}
function doctorModal(id){
  if(id && isPermanentDoctor(id))return;
  if(!state.departments.length){toast('Create a department first.');return;}
  const d=state.temporaryDoctors.find(x=>x.id===id)||{name:'',qualification:'',departmentId:state.departments[0].id,start:'',end:''};
  modal(id?'Edit temporary doctor':'New temporary doctor',`<label for="m-name">Doctor name</label><input class="ml" id="m-name" name="name" value="${esc(d.name)}" required maxlength="100"><label for="m-qual">Qualification</label><input id="m-qual" name="qualification" value="${esc(d.qualification)}" maxlength="150"><label for="m-dep">Department</label><select class="ml" id="m-dep" name="departmentId">${state.departments.map(x=>`<option value="${esc(x.id)}" ${x.id===d.departmentId?'selected':''}>${esc(x.name)}</option>`).join('')}</select><label for="m-start">Default start time (optional)</label><input type="time" id="m-start" name="start" value="${esc(d.start)}"><label for="m-end">Default end time (optional)</label><input type="time" id="m-end" name="end" value="${esc(d.end)}">`,f=>{
    const obj={id:id||'local-'+uid(),...Object.fromEntries(f)};
    obj.name=obj.name.trim();obj.qualification=obj.qualification.trim();
    if(!validDoctor(obj)||!state.departments.some(x=>x.id===obj.departmentId)){toast('Enter a doctor name and valid department.');return false;}
    if(state.doctors.some(x=>x.id!==obj.id && sameDoctor(x,obj))){toast('This doctor already exists in the library.');return false;}
    if(id){if(!state.temporaryDoctors.some(x=>x.id===id)){toast('This doctor is no longer temporary.');return false;}state.temporaryDoctors=state.temporaryDoctors.map(x=>x.id===id?obj:x);}
    else state.temporaryDoctors.push(obj);
    mergeLibrary();if(persist())toast('Temporary doctor saved on this browser');renderDoctors();renderSchedule();draw();
  });
}
function departmentModal(id){
  if(id && isPermanentDepartment(id))return;
  const d=state.temporaryDepartments.find(x=>x.id===id);
  modal(id?'Edit temporary department':'New temporary department',`<label for="m-department">Department name</label><input class="ml" id="m-department" name="name" value="${esc(d?.name||'')}" required maxlength="80">`,f=>{
    const name=f.get('name').trim();
    if(!name||state.departments.some(x=>norm(x.name)===norm(name)&&x.id!==id)){toast('Enter a unique department name.');return false;}
    if(id){if(!d||!state.temporaryDepartments.some(x=>x.id===id)){toast('This department is no longer temporary.');return false;}d.name=name;}
    else state.temporaryDepartments.push({id:'local-'+uid(),name});
    mergeLibrary();if(persist())toast('Temporary department saved on this browser');renderDepartments();renderDoctors();renderSchedule();draw();
  });
}
// Poster renderer: the same canvas is previewed and exported. No screenshot library required.
const canvas=$('#poster'),ctx=canvas.getContext('2d');const W=1080,H=1440;const font="'Anek Malayalam','Noto Sans Malayalam',sans-serif";let bgImage=null,loadedBackground=null,assetGeneration=0,fontsReady=false,overflow=false;
function imageLoad(src){return new Promise(resolve=>{if(!src){resolve(null);return;}const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src=location.protocol==='file:' ? (localPosterImages[src] || src) : src;});}
let requestedBackground, pendingAssets;
function loadAssets() {
  const background = backgroundSource(state.draft.background);
  if (background === requestedBackground) return pendingAssets;

  requestedBackground = background;
  const generation = ++assetGeneration;
  pendingAssets = imageLoad(background).then(image => {
    if (generation !== assetGeneration) return;
    bgImage = image;
    loadedBackground = background;
    draw();
  });
  return pendingAssets;
}
function rect(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}}
function txt(text,x,y,max,size,weight,color,align='left',min=12){ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;let s=size;ctx.font=`${weight} ${s}px ${font}`;while(ctx.measureText(text).width>max&&s>min){s--;ctx.font=`${weight} ${s}px ${font}`;}if(ctx.measureText(text).width>max){overflow=true;const chars=Array.from(text);while(chars.length&&ctx.measureText(chars.join('')+'…').width>max)chars.pop();text=chars.join('')+'…';}ctx.fillText(text,x,y);return s;}
// Layered department label and shared card for each department. All coordinates
// use the same logical canvas dimensions as the preview and high-resolution export.
function drawDepartmentTabs(gs,t,top,bottom,margin,cw) {
  const count = gs.reduce((sum,g)=>sum+g.entries.length,0);
  const tabH=50, overlap=25, padTop=28, padBottom=16, rowH=83, gap=16;
  const ideal=gs.length*(tabH-overlap+padTop+padBottom)+count*rowH+Math.max(0,gs.length-1)*gap;
  const f=Math.min(1,(bottom-top)/Math.max(1,ideal));
  if(f<.65)overflow=true;
  let y=top;
  for(const g of gs) {
    const bodyY=y+(tabH-overlap)*f;
    const bodyH=(padTop+g.entries.length*rowH+padBottom)*f;
    const labelX=margin+24, labelFont=36*f, labelPad=22*f;
    ctx.font=`700 ${labelFont}px ${font}`;
    const labelW=Math.min(cw-48,Math.max(145*f,ctx.measureText(g.name).width+2*labelPad));
    rect(margin,bodyY,cw,bodyH,27*f,t.main);
    rect(labelX,y,labelW,tabH*f,16*f,t.tab);
    const hs=txt(g.name,labelX+labelW/2,y+tabH*f/2,labelW-2*labelPad,labelFont,700,t.onDark,'center',Math.min(12,labelFont));
    if(hs<24)overflow=true;
    const x=margin+36, pw=Math.min(254,cw*.34), px=margin+cw-42-pw;
    g.entries.forEach((e,i)=>{
      const ry=bodyY+(padTop+i*rowH)*f, rh=rowH*f;
      const nameSize=txt(e.name,x,ry+rh*(e.qualification.trim() ? .29 : .5),px-x-18,36*f,700,t.onDark,'left',Math.min(12,36*f));
      if(nameSize<23)overflow=true;
      if(e.qualification){
        const qs=txt(e.qualification,x,ry+rh*.65,px-x-18,18*f,500,t.onDark,'left',Math.min(9,18*f));
        if(qs<14)overflow=true;
      }
      const ph=44*f, cy=ry+rh*.43;
      rect(px,cy-ph/2,pw,ph,Math.min(20*f,ph/2),'#ffffff');
      const ts=txt(`${formatTime(e.start)} – ${formatTime(e.end)}`,px+pw/2,cy,pw-18,24*f,700,t.dark,'center',Math.min(9,24*f));
      if(ts<17)overflow=true;
    });
    y=bodyY+bodyH+gap*f;
  }
}

function draw() {
  overflow = false;
  const p = state.draft, t = themes[p.theme], surface = t, gs = groups();
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  const source = backgroundSource(p.background);
  if (source && source === loadedBackground && bgImage) {
    const scale = Math.min(W / bgImage.width, H / bgImage.height);
    const width = bgImage.width * scale;
    const height = bgImage.height * scale;
    ctx.drawImage(bgImage, (W - width) / 2, (H - height) / 2, width, height);
  }
 txt(p.heading||'O.P സേവനങ്ങൾ',W/2,137,900,77,750,t.dark,'center',43);txt(formatDate(p.date),W/2,201,900,42,550,t.dark,'center',27);
 const top=250,bottom=1115,available=bottom-top,margin=135,cw=W-margin*2;const count=p.entries.length;
 if(p.template==='department-tab') {
   if(count)drawDepartmentTabs(gs,t,top,bottom,margin,cw);
   else txt('OP schedule not added',W/2,500,800,44,500,t.dark,'center');
 } else {
 const idealHead=57,idealRow=count<=3?120:count<=6?105:88,gap=10;const ideal=gs.length*idealHead+count*idealRow+Math.max(0,gs.length-1)*gap;const factor=Math.min(1,available/Math.max(1,ideal));const hh=idealHead*factor,rh=idealRow*factor,gapH=gap*factor;let y=top;if(factor<.57)overflow=true;
 if(!count)txt('OP schedule not added',W/2,500,800,44,500,t.dark,'center');
 for(const g of gs){const h=hh+g.entries.length*rh;if(p.template==='classic'){rect(margin,y,cw,h,24*factor,surface.main);ctx.save();ctx.beginPath();ctx.roundRect(margin,y,cw,h,24*factor);ctx.clip();ctx.fillStyle=surface.light;ctx.fillRect(margin,y,cw,hh);ctx.restore();}else{rect(margin,y,cw,h,p.template==='minimal'?5:20,'#ffffff',surface.light);if(p.template==='modern'){rect(margin,y,9,h,4,surface.main);rect(margin+9,y,cw-9,hh,[0,18,0,0],surface.light);}else{ctx.strokeStyle=surface.light;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(margin+22,y+hh);ctx.lineTo(margin+cw-22,y+hh);ctx.stroke();}}
 const hs=txt(g.name,margin+27,y+hh*.54,cw-54,Math.max(16,41*factor),700,t.dark,'left',16);if(hs<24)overflow=true;
 g.entries.forEach((e,i)=>{const ry=y+hh+i*rh;const x=margin+29,px=margin+cw-276,pw=247;const dark=p.template==='classic'?t.onDark:t.dark;const nameSize=txt(e.name,x,ry+rh*.36,px-x-15,Math.max(18,40*factor),700,dark,'left',17);if(nameSize<23)overflow=true;const qs=txt(e.qualification,x,ry+rh*.69,px-x-15,Math.max(13,20*factor),500,dark,'left',12);if(e.qualification&&qs<14)overflow=true;const ph=Math.max(18,38*factor);rect(px,ry+rh*.5-ph/2,pw,ph,ph/2,p.template==='minimal'?surface.light:surface.pill);const ts=txt(`${formatTime(e.start)} – ${formatTime(e.end)}`,px+pw/2,ry+rh*.5,pw-14,Math.max(13,25*factor),700,p.template==='minimal'?t.dark:t.onDark,'center',13);if(ts<17)overflow=true;});y+=h+gapH;}
 }
 $('#warning').hidden=!overflow;$('#warning').textContent=overflow?'Some text is too small or truncated. Reduce the number of doctors or shorten long text before exporting.':'';$('#font-status').textContent=fontsReady?'Anek Malayalam loaded.':'Anek Malayalam not confirmed loaded. Preview uses a fallback until the font is available.';
}
async function loadFont(){try{if(document.fonts){const f=await Promise.all([400,500,600,700,800].map(w=>document.fonts.load(`${w} 40px "Anek Malayalam"`,'ഗൈനക്കോളജി ABC')));fontsReady=f.every(x=>x.length>0);await document.fonts.ready;}}catch(e){console.warn('Font load failed',e);}draw();}
function downloadBlob(blob,filename){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
async function withPrintDensity(blob, type) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (type === 'jpeg') {
    // JFIF APP0 stores density in dots per inch. Replace the browser's
    // JFIF segment when present, or insert one after the JPEG start marker.
    const jfif = new Uint8Array([255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 1, 1, 44, 1, 44, 0, 0]);
    const hasJfif = jfif.subarray(4, 9).every((byte, i) => bytes[6 + i] === byte)
      && bytes[2] === 255 && bytes[3] === 224;
    const imageStart = hasJfif ? 4 + (bytes[4] << 8 | bytes[5]) : 2;
    return new Blob([bytes.subarray(0, 2), jfif, bytes.subarray(imageStart)], {type: 'image/jpeg'});
  }

  // PNG pHYs chunk with 11,811 pixels per metre (300 DPI) and its CRC.
  const density = new Uint8Array([0, 0, 0, 9, 112, 72, 89, 115, 0, 0, 46, 35, 0, 0, 46, 35, 1, 120, 165, 63, 118]);
  const view = new DataView(bytes.buffer);
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset);
    const kind = view.getUint32(offset + 4);
    if (kind === 0x70485973) {
      return new Blob([bytes.subarray(0, offset), density, bytes.subarray(offset + length + 12)], {type: 'image/png'});
    }
    if (kind === 0x49444154) break;
    offset += length + 12;
  }
  return new Blob([bytes.subarray(0, offset), density, bytes.subarray(offset)], {type: 'image/png'});
}
async function exportPoster(type) {
  if (!state.draft.entries.length) {
    toast('Add at least one doctor before exporting.');
    return;
  }

  const buttons = $$('.export-row button');
  buttons.forEach(button => { button.disabled = true; });
  try {
    await loadAssets();
    await loadFont();
    while (loadedBackground !== backgroundSource(state.draft.background)) {
      await loadAssets();
    }
    if (!loadedBackground) {
      toast('Select a background from the Design screen before exporting.');
      return;
    }
    if (!bgImage) {
      toast('The background image could not be loaded. Choose another background before exporting.');
      return;
    }
    if (!fontsReady && !confirm('Anek Malayalam could not be loaded. Export using the available fallback font?')) return;
    if (overflow && !confirm('Some poster text may be too small or truncated. Export anyway?')) return;

    const filename = 'OP-' + state.draft.date + (type === 'jpeg' ? '.jpg' : '.png');
    let encoded;
    try {
      canvas.width = 3600;
      canvas.height = 4800;
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      draw();
      encoded = new Promise(resolve => canvas.toBlob(resolve, 'image/' + type, 0.96));
    } finally {
      canvas.width = W;
      canvas.height = H;
      draw();
    }
    const blob = await encoded;
    if (!blob) throw new Error('Image encoding failed.');
    downloadBlob(await withPrintDensity(blob, type), filename);
  } catch (error) {
    console.error(error);
    if (error.name === 'SecurityError' && location.protocol === 'file:') {
      toast('This image is blocked in local file mode. Open the published site to export it.');
    } else {
      toast('Export failed. Try again using PNG or JPG.');
    }
  } finally {
    buttons.forEach(button => { button.disabled = false; });
  }
}
$$('.topbar nav button').forEach(b=>b.onclick=()=>tab(b.dataset.tab));$('#date').onchange=e=>{if(e.target.value){state.draft.date=e.target.value;persist();draw();}};$('#heading').oninput=e=>{state.draft.heading=e.target.value;persist();draw();};[['#templates','template'],['#themes','theme'],['#backgrounds','background']].forEach(([s,k])=>$(s).onclick=e=>{const b=e.target.closest('[data-choice]');if(b&&!b.disabled){state.draft[k]=b.dataset.choice;update();}});
$('#schedule-search').oninput=()=>{searchOpen.clear();renderSchedule();};
$('#all-doctors-view').onclick=()=>{scheduleView='all';searchOpen.clear();renderSchedule();};
$('#selected-doctors-view').onclick=()=>{scheduleView='selected';selectedOpen.clear();searchOpen.clear();renderSchedule();};
$('#schedule').onchange=e=>{
  const input=e.target.closest('[data-time]');if(!input)return;
  const item=state.draft.entries.find(x=>x.id===input.closest('[data-entry]').dataset.entry);
  if(!item||!['start','end'].includes(input.dataset.time))return;
  if(validTime(input.value)){item[input.dataset.time]=input.value;persist();draw();}
  else input.value=item[input.dataset.time];
};
$('#schedule').onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.hasAttribute('data-toggle-department')){
    expansionMap().set(b.dataset.toggleDepartment,b.getAttribute('aria-expanded')!=='true');
    renderSchedule();focusScheduleItem('data-toggle-department',b.dataset.toggleDepartment);return;
  }
  if(b.hasAttribute('data-add-doctor')){selectDoctor(b.dataset.addDoctor);return;}
  if(b.hasAttribute('data-drag-doctor'))return; // handled by the touch gesture listener
  const g=groups();
  if(b.hasAttribute('data-group')){
    const i=g.findIndex(x=>x.id===b.dataset.group),j=i+Number(b.dataset.dir);
    if(i<0||j<0||j>=g.length)return;
    [g[i],g[j]]=[g[j],g[i]];
  }else{
    const id=b.closest('[data-entry]')?.dataset.entry;
    const group=g.find(x=>x.entries.some(y=>y.id===id));if(!group)return;
    const i=group.entries.findIndex(x=>x.id===id);
    if(b.hasAttribute('data-remove')){group.entries.splice(i,1);expansionMap().set(group.id,true);}
    else if(b.dataset.move){const j=i+Number(b.dataset.move);if(j<0||j>=group.entries.length)return;[group.entries[i],group.entries[j]]=[group.entries[j],group.entries[i]];}
    else return;
  }
  state.draft.entries=g.flatMap(x=>x.entries);refreshSchedule();
};
$('#clear-schedule').onclick=()=>{if(confirm('Remove all doctors from this poster?')){state.draft.entries=[];scheduleView='all';refreshSchedule();}};$('#save-poster').onclick=()=>{if(!state.draft.entries.length){toast('Add doctors before saving.');return;}state.history.unshift({id:uid(),poster:copy(state.draft)});if(persist())toast('Poster saved to history');};$('#download-png').onclick=()=>exportPoster('png');$('#download-jpg').onclick=()=>exportPoster('jpeg');
$('#new-doctor').onclick=()=>doctorModal();$('#doctor-search').oninput=renderDoctors;
$('#refresh-library').onclick=()=>syncMaster(true);
$('#doctor-list').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.edit)doctorModal(b.dataset.edit);
  if(b.dataset.delete && state.temporaryDoctors.some(x=>x.id===b.dataset.delete) && confirm('Delete this temporary doctor? Existing poster entries remain.')){
    state.temporaryDoctors=state.temporaryDoctors.filter(x=>x.id!==b.dataset.delete);
    mergeLibrary();persist();renderDoctors();renderSchedule();draw();
  }
};
$('#new-department').onclick=()=>departmentModal();
$('#department-list').onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.edit)departmentModal(b.dataset.edit);
  if(b.dataset.depMove){
    const list=state.temporaryDepartments,i=list.findIndex(x=>x.id===b.dataset.depMove),j=i+Number(b.dataset.dir);
    if(i<0||j<0||j>=list.length)return;
    [list[i],list[j]]=[list[j],list[i]];mergeLibrary();persist();renderDepartments();
  }
  if(b.dataset.delete && state.temporaryDepartments.some(x=>x.id===b.dataset.delete)){
    if(state.doctors.some(x=>x.departmentId===b.dataset.delete)||state.draft.entries.some(x=>x.departmentId===b.dataset.delete)){toast('Move or remove doctors from this department first.');return;}
    if(confirm('Delete this temporary department?')){state.temporaryDepartments=state.temporaryDepartments.filter(x=>x.id!==b.dataset.delete);mergeLibrary();persist();renderDepartments();}
  }
};
$('#history-list').onclick=e=>{const b=e.target.closest('button');if(!b)return;const h=state.history.find(x=>x.id===(b.dataset.open||b.dataset.duplicate||b.dataset.delete));if(!h)return;if(b.dataset.delete){if(confirm('Delete this saved poster?')){state.history=state.history.filter(x=>x.id!==h.id);persist();renderHistory();}}else if(confirm('Replace the current editor draft with this saved poster?')){state.draft=copy(h.poster);if(b.dataset.duplicate)state.draft.date=today();persist();tab('editor');}};
$('#close-modal').onclick=$('#cancel-modal').onclick=()=>$('#modal').close();$('#modal-form').onsubmit=e=>{e.preventDefault();if(modalAction(new FormData(e.target))!==false)$('#modal').close();};
function resetWorkspace() {
  state=initial();scheduleView='all';browseOpen.clear();selectedOpen.clear();searchOpen.clear();$('#schedule-search').value='';mergeLibrary();tab('editor');
}
$('#clear-data').onclick=()=>{
  if(!confirm('Delete this browser’s temporary doctors, temporary departments, current draft and poster history? Permanent GitHub doctors will remain.'))return;
  try{localStorage.removeItem(LEGACY_KEY);localStorage.removeItem(KEY);}catch(error){console.warn(error);toast('Could not clear this browser’s saved data.');return;}
  resetWorkspace();toast('Local workspace cleared. GitHub data retained.');
};
window.addEventListener('storage',event=>{
  if(event.storageArea!==localStorage||event.key!==KEY)return;
  try {
    if(event.newValue===null)resetWorkspace();
    else{state=readWorkspace(JSON.parse(event.newValue));mergeLibrary();renderEditor();renderDoctors();renderDepartments();renderHistory();}
  } catch(error){console.warn(error);}
});
$('#backup').onclick=()=>downloadBlob(new Blob([JSON.stringify(localSnapshot(),null,2)],{type:'application/json'}),`OP-studio-backup-${today()}.json`);
$('#restore').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{const obj=readWorkspace(JSON.parse(await file.text()));if(confirm('Replace this browser’s temporary data, draft and history? GitHub doctors will remain unchanged.')){state=obj;mergeLibrary();if(persist())toast('Local backup restored');tab('editor');}}
  catch(err){toast('Could not restore: '+err.message);}
};
const schedule = $('#schedule');
let doctorGesture = null;
let suppressHandleClick = false;

schedule.addEventListener('contextmenu', event => {
  if (event.target.closest('[data-drag-doctor]')) event.preventDefault();
});

schedule.addEventListener('pointerdown', event => {
  const handle = event.target.closest('[data-drag-doctor]');
  if (!handle || !event.isPrimary || event.button !== 0) return;
  suppressHandleClick = false;
  const row = handle.closest('[data-entry]');
  const bounds = row.getBoundingClientRect();
  const gesture = {
    handle, row, pointer: event.pointerId, x: event.clientX, y: event.clientY,
    centerOffset: bounds.top + bounds.height / 2 - event.clientY,
    axis: null, active: false, target: null, position: null, dx: 0
  };
  doctorGesture = gesture;
  handle.setPointerCapture(event.pointerId);
  gesture.timer = setTimeout(() => {
    gesture.active = true;
    suppressHandleClick = true;
    row.classList.add('doctor-held');
  }, 300);
});

schedule.addEventListener('pointermove', event => {
  const gesture = doctorGesture;
  if (!gesture || gesture.pointer !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  if (!gesture.active) {
    if (Math.hypot(dx, dy) > 10) {
      suppressHandleClick = true;
      finishDoctorGesture(event, false);
    }
    return;
  }

  if (!gesture.axis && Math.hypot(dx, dy) >= 12) {
    gesture.axis = Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
  }
  if (gesture.axis === 'horizontal') {
    gesture.dx = dx;
    gesture.row.style.setProperty('--swipe-x', Math.max(-120, Math.min(120, dx)) + 'px');
    gesture.row.classList.toggle('doctor-remove-ready', Math.abs(dx) >= 76);
  } else if (gesture.axis === 'vertical') {
    gesture.target?.classList.remove('doctor-drop-before', 'doctor-drop-after');
    const rows = [...gesture.row.parentElement.querySelectorAll('[data-entry]')];
    const center = event.clientY + gesture.centerOffset;
    const others = rows.filter(row => row !== gesture.row);
    const position = others.findIndex(row => {
      const bounds = row.getBoundingClientRect();
      return center < bounds.top + bounds.height / 2;
    });
    gesture.position = position < 0 ? others.length : position;
    gesture.target = position < 0 ? others.at(-1) : others[position];
    if (gesture.position !== rows.indexOf(gesture.row)) {
      gesture.target?.classList.add(position < 0 ? 'doctor-drop-after' : 'doctor-drop-before');
    }
  }
});

function finishDoctorGesture(event, commit) {
  const gesture = doctorGesture;
  if (!gesture || gesture.pointer !== event.pointerId) return;
  doctorGesture = null;
  clearTimeout(gesture.timer);
  gesture.row.classList.remove('doctor-held', 'doctor-remove-ready');
  gesture.row.style.removeProperty('--swipe-x');
  gesture.target?.classList.remove('doctor-drop-before', 'doctor-drop-after');
  if (!commit || !gesture.active) return;

  const remove = gesture.axis === 'horizontal' && Math.abs(gesture.dx) >= 76;
  if (!remove && gesture.position === null) return;
  const groupsInOrder = groups();
  const id = gesture.row.dataset.entry;
  const group = groupsInOrder.find(group => group.entries.some(entry => entry.id === id));
  if (!group) return;

  const index = group.entries.findIndex(entry => entry.id === id);
  if (!remove && index === gesture.position) return;
  const [doctor] = group.entries.splice(index, 1);
  if (!remove) group.entries.splice(gesture.position, 0, doctor);
  state.draft.entries = groupsInOrder.flatMap(group => group.entries);
  refreshSchedule();
  if (remove) toast(doctor.name + ' removed from poster.');
}
schedule.addEventListener('pointerup', event => finishDoctorGesture(event, true));
schedule.addEventListener('pointercancel', event => finishDoctorGesture(event, false));
schedule.addEventListener('lostpointercapture', event => finishDoctorGesture(event, false));
schedule.addEventListener('click', event => {
  const handle = event.target.closest('[data-drag-doctor]');
  if (!handle || (event.detail && suppressHandleClick)) return;
  const open = handle.getAttribute('aria-expanded') === 'true';
  handle.setAttribute('aria-expanded', String(!open));
  handle.closest('[data-entry]').classList.toggle('doctor-actions-open', !open);
});

const editorSteps = $$('.editor-shortcuts button');
for (const button of editorSteps) {
  button.addEventListener('click', () => {
    const editor = $('#editor');
    if (editor.dataset.step === button.dataset.step) return;
    editor.dataset.step = button.dataset.step;
    for (const step of editorSteps) step.setAttribute('aria-pressed', String(step === button));
    window.scrollTo(0, 0);
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    panel.focus({preventScroll: true});
  });
}
renderEditor();
discoverBackgrounds();
loadFont();

// The current draft is preserved on reload; new workspaces start empty.
syncMaster(true);
setInterval(()=>{if(!document.hidden)syncMaster();},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncMaster();});
window.addEventListener('focus',()=>syncMaster());
