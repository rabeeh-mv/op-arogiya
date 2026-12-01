'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='op-studio-v1';
const uid=()=>globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
const copy=x=>JSON.parse(JSON.stringify(x));
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const themes = {
  teal: {label: 'Medical teal', dark: '#075a61', onDark: '#d6fffa'},
  blue: {label: 'Royal blue', dark: '#173d71', onDark: '#e1ebff'},
  green: {label: 'Elegant green', dark: '#205a4b', onDark: '#e6ffd7'}
};
const posterSurfaces = {main: '#09636c', light: '#d4fafa', pill: '#07555e'};
const templates={classic:'Classic',modern:'Modern',minimal:'Minimal'};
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
const {departments, doctors} = starterData;
function entry(d,deps){return {id:uid(),doctorId:d.id,name:d.name,qualification:d.qualification,departmentId:d.departmentId,departmentName:deps.find(x=>x.id===d.departmentId)?.name||'Other',start:d.start,end:d.end};}
function initial(){return {doctors:copy(doctors),departments:copy(departments),draft:{date:today(),heading:'O.P സേവനങ്ങൾ',template:'classic',theme:'teal',background:null,entries:doctors.map(d=>entry(d,departments))},history:[],assets:{background:null}};}
function valid(s){const str=x=>typeof x==='string';const time=x=>str(x)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);const dep=x=>x&&str(x.id)&&str(x.name);const doc=x=>x&&str(x.id)&&str(x.name)&&str(x.qualification)&&str(x.departmentId)&&time(x.start)&&time(x.end);const e=x=>doc(x)&&str(x.doctorId)&&str(x.departmentName);const p=x=>x&&str(x.date)&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&!isNaN(new Date(x.date))&&str(x.heading)&&Object.hasOwn(templates,x.template)&&Object.hasOwn(themes,x.theme)&&(x.background===null||galleryFilename(x.background)||legacyBackgrounds.includes(x.background))&&Array.isArray(x.entries)&&x.entries.every(e);const asset=x=>x===null||(str(x)&&/^data:image\/(png|jpeg|webp);base64,/.test(x));return !!(s&&Array.isArray(s.doctors)&&s.doctors.every(doc)&&Array.isArray(s.departments)&&s.departments.every(dep)&&p(s.draft)&&Array.isArray(s.history)&&s.history.every(h=>h&&str(h.id)&&p(h.poster))&&s.assets&&asset(s.assets.background));}
function migrateWorkspace(workspace) {
  for (const poster of [workspace.draft, ...workspace.history.map(item => item.poster)]) {
    if (legacyBackgrounds.includes(poster.background)) {
      poster.background = null;
    }
  }
  workspace.assets = {background: workspace.assets.background};
  return workspace;
}
let state=initial();try{const raw=localStorage.getItem(KEY);if(raw){const saved=JSON.parse(raw);if(valid(saved))state=migrateWorkspace(saved);}}catch(e){console.warn(e);}
let toastTimer;function toast(message){const t=$('#toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3300);}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));return true;}catch(e){toast('Storage unavailable or full. Export a backup to retain your changes.');return false;}}
function tab(id){$$('.page').forEach(e=>e.classList.toggle('active',e.id===id));$$('.topbar nav button').forEach(e=>e.classList.toggle('active',e.dataset.tab===id));if(id==='editor')renderEditor();if(id==='doctors')renderDoctors();if(id==='departments')renderDepartments();if(id==='history')renderHistory();window.scrollTo(0,0);}
function formatTime(t){const [h,m]=t.split(':').map(Number);return `${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}`;}
function formatDate(d){const a=d.split('-').map(Number);const date=new Date(Date.UTC(a[0],a[1]-1,a[2]));const months=['ജനുവരി','ഫെബ്രുവരി','മാർച്ച്','ഏപ്രിൽ','മേയ്','ജൂൺ','ജൂലൈ','ഓഗസ്റ്റ്','സെപ്റ്റംബർ','ഒക്ടോബർ','നവംബർ','ഡിസംബർ'];const days=['ഞായർ','തിങ്കൾ','ചൊവ്വ','ബുധൻ','വ്യാഴം','വെള്ളി','ശനി'];return `${a[0]} ${months[a[1]-1]} ${a[2]} ${days[date.getUTCDay()]}`;}
function groups(){const g=[];for(const e of state.draft.entries){let x=g.find(y=>y.id===e.departmentId);if(!x){x={id:e.departmentId,name:e.departmentName,entries:[]};g.push(x);}x.entries.push(e);}return g;}
function choice(container,values,current,style){$(container).innerHTML=Object.entries(values).map(([key,val])=>`<button class="choice ${key===current?'active':''}" data-choice="${esc(key)}" aria-pressed="${key===current}"><span class="swatch" style="${style(key,val)}"></span>${esc(val.label||val)}</button>`).join('');}
function renderBackgrounds() {
  choice('#backgrounds', backgrounds, state.draft.background, backgroundSwatch);
}
function renderEditor(){const d=state.draft;$('#date').value=d.date;$('#heading').value=d.heading;choice('#templates',templates,d.template,k=>k==='classic'?'background:linear-gradient(#cef6f6 30%,#00a8b3 30%);':k==='modern'?'background:linear-gradient(90deg,#00a8b3 7%,#e7f8f8 7%,#e7f8f8 32%,white 32%);':'background:linear-gradient(white 85%,#c9dddd 85%);');choice('#themes',themes,d.theme,(k,v)=>`background:linear-gradient(90deg,${v.dark} 50%,${v.onDark} 50%)`);renderBackgrounds();renderSchedule();draw();loadAssets();}
function renderSchedule(){const selected=state.draft.entries.map(e=>e.doctorId);const opts=state.doctors.filter(d=>!selected.includes(d.id));$('#doctor-picker').innerHTML='<option value="">Select a doctor…</option>'+opts.map(d=>`<option value="${esc(d.id)}">${esc(d.name)} — ${esc(state.departments.find(x=>x.id===d.departmentId)?.name||'')}</option>`).join('');$('#doctor-count').textContent=`${selected.length} doctors`;$('#schedule').innerHTML=groups().map((g,i,gs)=>`<div class="group"><div class="group-head"><span>${esc(g.name)}</span><span><button class="icon-button" data-group="${esc(g.id)}" data-dir="-1" title="Move department up" ${i===0?'disabled':''}>↑</button><button class="icon-button" data-group="${esc(g.id)}" data-dir="1" title="Move department down" ${i===gs.length-1?'disabled':''}>↓</button></span></div>${g.entries.map((e,j)=>`<div class="schedule-row" data-entry="${esc(e.id)}"><div class="schedule-name"><strong>${esc(e.name)}</strong><button type="button" class="icon-button doctor-drag" data-drag-doctor aria-label="Reorder or remove ${esc(e.name)}" aria-expanded="false" aria-describedby="doctor-gesture-help">⠿</button><span class="doctor-row-actions"><button class="icon-button" data-move="-1" title="Move doctor up" ${j===0?'disabled':''}>↑</button><button class="icon-button" data-move="1" title="Move doctor down" ${j===g.entries.length-1?'disabled':''}>↓</button><button class="icon-button" data-remove title="Remove doctor" aria-label="Remove doctor">×</button></span></div><div class="qual">${esc(e.qualification)}</div><div class="times"><label>From<input type="time" data-time="start" value="${esc(e.start)}" required></label><label>To<input type="time" data-time="end" value="${esc(e.end)}" required></label></div></div>`).join('')}</div>`).join('')||'<div class="empty">No doctors selected. Add one from the library.</div>';}
function update(){persist();renderEditor();}
function renderDoctors(){const q=$('#doctor-search').value.toLowerCase();$('#doctor-list').innerHTML=state.doctors.filter(d=>`${d.name} ${d.qualification} ${state.departments.find(x=>x.id===d.departmentId)?.name}`.toLowerCase().includes(q)).map(d=>`<div class="data-row"><div><strong>${esc(d.name)}</strong><small>${esc(d.qualification)} · ${esc(state.departments.find(x=>x.id===d.departmentId)?.name||'Unassigned')}</small><small>${formatTime(d.start)} – ${formatTime(d.end)}</small></div><div class="actions"><button class="secondary" data-edit="${esc(d.id)}">Edit</button><button class="secondary danger" data-delete="${esc(d.id)}">Delete</button></div></div>`).join('')||'<div class="empty">No doctors found.</div>';}
function renderDepartments(){$('#department-list').innerHTML=state.departments.map((d,i)=>`<div class="data-row"><div><strong>${esc(d.name)}</strong><small>${state.doctors.filter(x=>x.departmentId===d.id).length} doctors</small></div><div class="actions"><button class="secondary" data-dep-move="${esc(d.id)}" data-dir="-1" ${i===0?'disabled':''}>↑</button><button class="secondary" data-dep-move="${esc(d.id)}" data-dir="1" ${i===state.departments.length-1?'disabled':''}>↓</button><button class="secondary" data-edit="${esc(d.id)}">Edit</button><button class="secondary danger" data-delete="${esc(d.id)}">Delete</button></div></div>`).join('')||'<div class="empty">No departments yet.</div>';}
function renderHistory(){$('#history-list').innerHTML=state.history.map(h=>`<div class="data-row"><div><strong>${esc(formatDate(h.poster.date))}</strong><small>${h.poster.entries.length} doctors · ${esc(templates[h.poster.template])} · ${esc(themes[h.poster.theme].label)}</small></div><div class="actions"><button class="secondary" data-open="${esc(h.id)}">Open</button><button class="secondary" data-duplicate="${esc(h.id)}">Duplicate for today</button><button class="secondary danger" data-delete="${esc(h.id)}">Delete</button></div></div>`).join('')||'<div class="empty">No saved posters. Save a poster from the editor.</div>';}
let modalAction;function modal(title,fields,action){$('#modal-title').textContent=title;$('#modal-fields').innerHTML=fields;modalAction=action;$('#modal').showModal();}
function doctorModal(id){if(!state.departments.length){toast('Create a department first.');return;}const d=state.doctors.find(x=>x.id===id)||{name:'',qualification:'',departmentId:state.departments[0].id,start:'09:00',end:'13:00'};modal(id?'Edit doctor':'New doctor',`<label for="m-name">Doctor name</label><input class="ml" id="m-name" name="name" value="${esc(d.name)}" required maxlength="100"><label for="m-qual">Qualification</label><input id="m-qual" name="qualification" value="${esc(d.qualification)}" maxlength="150"><label for="m-dep">Department</label><select class="ml" id="m-dep" name="departmentId">${state.departments.map(x=>`<option value="${esc(x.id)}" ${x.id===d.departmentId?'selected':''}>${esc(x.name)}</option>`).join('')}</select><label for="m-start">Default start time</label><input type="time" id="m-start" name="start" value="${d.start}" required><label for="m-end">Default end time</label><input type="time" id="m-end" name="end" value="${d.end}" required>`,f=>{const obj={id:id||uid(),...Object.fromEntries(f)};obj.name=obj.name.trim();obj.qualification=obj.qualification.trim();if(!obj.name){toast('Enter a doctor name.');return false;}if(id){state.doctors=state.doctors.map(x=>x.id===id?obj:x);state.draft.entries=state.draft.entries.map(e=>e.doctorId===id?{...e,name:obj.name,qualification:obj.qualification,departmentId:obj.departmentId,departmentName:state.departments.find(x=>x.id===obj.departmentId).name}:e);}else state.doctors.push(obj);persist();renderDoctors();toast('Doctor saved');});}
function departmentModal(id){const d=state.departments.find(x=>x.id===id);modal(id?'Edit department':'New department',`<label for="m-department">Department name</label><input class="ml" id="m-department" name="name" value="${esc(d?.name||'')}" required maxlength="80">`,f=>{const name=f.get('name').trim();if(!name||state.departments.some(x=>x.name===name&&x.id!==id)){toast('Enter a unique department name.');return false;}if(d){d.name=name;state.draft.entries.forEach(e=>{if(e.departmentId===id)e.departmentName=name;});}else state.departments.push({id:uid(),name});persist();renderDepartments();toast('Department saved');});}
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
function draw() {
  overflow = false;
  const p = state.draft, t = themes[p.theme], surface = posterSurfaces, gs = groups();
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
 const top=250,bottom=1115,available=bottom-top,margin=135,cw=W-margin*2;const count=p.entries.length;const idealHead=57,idealRow=count<=3?120:count<=6?105:88,gap=10;const ideal=gs.length*idealHead+count*idealRow+Math.max(0,gs.length-1)*gap;const factor=Math.min(1,available/Math.max(1,ideal));const hh=idealHead*factor,rh=idealRow*factor,gapH=gap*factor;let y=top;if(factor<.57)overflow=true;
 if(!count)txt('OP schedule not added',W/2,500,800,44,500,t.dark,'center');
 for(const g of gs){const h=hh+g.entries.length*rh;if(p.template==='classic'){rect(margin,y,cw,h,24*factor,surface.main);ctx.save();ctx.beginPath();ctx.roundRect(margin,y,cw,h,24*factor);ctx.clip();ctx.fillStyle=surface.light;ctx.fillRect(margin,y,cw,hh);ctx.restore();}else{rect(margin,y,cw,h,p.template==='minimal'?5:20,'#ffffff',surface.light);if(p.template==='modern'){rect(margin,y,9,h,4,surface.main);rect(margin+9,y,cw-9,hh,[0,18,0,0],surface.light);}else{ctx.strokeStyle=surface.light;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(margin+22,y+hh);ctx.lineTo(margin+cw-22,y+hh);ctx.stroke();}}
 const hs=txt(g.name,margin+27,y+hh*.54,cw-54,Math.max(16,41*factor),700,t.dark,'left',16);if(hs<24)overflow=true;
 g.entries.forEach((e,i)=>{const ry=y+hh+i*rh;const x=margin+29,px=margin+cw-276,pw=247;const dark=p.template==='classic'?t.onDark:t.dark;const nameSize=txt(e.name,x,ry+rh*.36,px-x-15,Math.max(18,40*factor),700,dark,'left',17);if(nameSize<23)overflow=true;const qs=txt(e.qualification,x,ry+rh*.69,px-x-15,Math.max(13,20*factor),500,dark,'left',12);if(e.qualification&&qs<14)overflow=true;const ph=Math.max(18,38*factor);rect(px,ry+rh*.5-ph/2,pw,ph,ph/2,p.template==='minimal'?surface.light:surface.pill);const ts=txt(`${formatTime(e.start)} – ${formatTime(e.end)}`,px+pw/2,ry+rh*.5,pw-14,Math.max(13,25*factor),700,p.template==='minimal'?t.dark:t.onDark,'center',13);if(ts<17)overflow=true;});y+=h+gapH;}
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
$('#add-doctor').onclick=()=>{const d=state.doctors.find(x=>x.id===$('#doctor-picker').value);if(!d){toast('Select a doctor first.');return;}const e=entry(d,state.departments),g=groups(),idx=g.findIndex(x=>x.id===e.departmentId);if(idx>=0)g[idx].entries.push(e);else{const order=state.departments.findIndex(x=>x.id===e.departmentId);const insert=g.findIndex(x=>state.departments.findIndex(y=>y.id===x.id)>order);g.splice(insert<0?g.length:insert,0,{id:e.departmentId,entries:[e]});}state.draft.entries=g.flatMap(x=>x.entries);update();};
$('#schedule').onchange=e=>{const input=e.target.closest('[data-time]');if(!input)return;const item=state.draft.entries.find(x=>x.id===input.closest('[data-entry]').dataset.entry);if(input.value){item[input.dataset.time]=input.value;persist();draw();}else input.value=item[input.dataset.time];};
$('#schedule').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const g=groups();if(b.dataset.group){const i=g.findIndex(x=>x.id===b.dataset.group),j=i+Number(b.dataset.dir);[g[i],g[j]]=[g[j],g[i]];}else{const id=b.closest('[data-entry]')?.dataset.entry;const group=g.find(x=>x.entries.some(y=>y.id===id));if(!group)return;const i=group.entries.findIndex(x=>x.id===id);if(b.hasAttribute('data-remove'))group.entries.splice(i,1);else if(b.dataset.move){const j=i+Number(b.dataset.move);[group.entries[i],group.entries[j]]=[group.entries[j],group.entries[i]];}}state.draft.entries=g.flatMap(x=>x.entries);update();};
$('#clear-schedule').onclick=()=>{if(confirm('Remove all doctors from this poster?')){state.draft.entries=[];update();}};$('#save-poster').onclick=()=>{if(!state.draft.entries.length){toast('Add doctors before saving.');return;}state.history.unshift({id:uid(),poster:copy(state.draft)});if(persist())toast('Poster saved to history');};$('#download-png').onclick=()=>exportPoster('png');$('#download-jpg').onclick=()=>exportPoster('jpeg');
$('#new-doctor').onclick=()=>doctorModal();$('#doctor-search').oninput=renderDoctors;$('#doctor-list').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.edit)doctorModal(b.dataset.edit);if(b.dataset.delete&&confirm('Delete this doctor from the library? Existing poster entries remain.')){state.doctors=state.doctors.filter(x=>x.id!==b.dataset.delete);persist();renderDoctors();}};
$('#new-department').onclick=()=>departmentModal();$('#department-list').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.edit)departmentModal(b.dataset.edit);if(b.dataset.depMove){const i=state.departments.findIndex(x=>x.id===b.dataset.depMove),j=i+Number(b.dataset.dir);[state.departments[i],state.departments[j]]=[state.departments[j],state.departments[i]];persist();renderDepartments();}if(b.dataset.delete){if(state.doctors.some(x=>x.departmentId===b.dataset.delete)||state.draft.entries.some(x=>x.departmentId===b.dataset.delete)){toast('Move or remove doctors from this department first.');return;}if(confirm('Delete this department?')){state.departments=state.departments.filter(x=>x.id!==b.dataset.delete);persist();renderDepartments();}}};
$('#history-list').onclick=e=>{const b=e.target.closest('button');if(!b)return;const h=state.history.find(x=>x.id===(b.dataset.open||b.dataset.duplicate||b.dataset.delete));if(!h)return;if(b.dataset.delete){if(confirm('Delete this saved poster?')){state.history=state.history.filter(x=>x.id!==h.id);persist();renderHistory();}}else if(confirm('Replace the current editor draft with this saved poster?')){state.draft=copy(h.poster);if(b.dataset.duplicate)state.draft.date=today();persist();tab('editor');}};
$('#close-modal').onclick=$('#cancel-modal').onclick=()=>$('#modal').close();$('#modal-form').onsubmit=e=>{e.preventDefault();if(modalAction(new FormData(e.target))!==false)$('#modal').close();};
function resetWorkspace() {
  state = initial();
  tab('editor');
}

$('#clear-data').onclick = () => {
  const confirmed = confirm('Delete this browser’s saved doctors, departments, current draft, and poster history? The editor will reopen with the starter data.');
  if (!confirmed) return;

  try {
    localStorage.removeItem(KEY);
  } catch (error) {
    console.warn(error);
    toast('Could not clear this browser’s saved data.');
    return;
  }

  resetWorkspace();
  toast('Saved workspace data cleared.');
};

window.addEventListener('storage', event => {
  if (event.storageArea === localStorage && event.key === KEY && event.newValue === null) {
    resetWorkspace();
    toast('Saved workspace data cleared in another tab.');
  }
});

$('#backup').onclick=()=>downloadBlob(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),`OP-studio-backup-${today()}.json`);$('#restore').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{const obj=JSON.parse(await file.text());if(!valid(obj))throw Error('Invalid backup format');if(confirm('Replace all workspace data with this backup?')){state=migrateWorkspace(obj);persist();tab('editor');toast('Backup restored');}}catch(err){toast('Could not restore: '+err.message);}};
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
  update();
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

// FIX: Start with no doctors selected.
const originalInitial = initial;

initial = function () {
    const workspace = originalInitial();
    workspace.draft.entries = [];
    return workspace;
};

state.draft.entries = [];
renderEditor();
