const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto');
// Simulated-browser regression test. Run from the repository root with Node.js.
const app=fs.readFileSync('js/app.js','utf8');
const source='window.starterData = '+JSON.stringify({
  departments:[{id:'op',name:'General OP'},{id:'gyn',name:'Gynecology'}],
  doctors:[
    {id:'d1',name:'Shared Doctor A',qualification:'MBBS',departmentId:'gyn',start:'09:00',end:'12:00'},
    {id:'d6',name:'Shared Doctor B',qualification:'MBBS',departmentId:'op',start:'',end:''},
    {id:'d20',name:'Shared Doctor C',qualification:'MBBS',departmentId:'op',start:'',end:''}
  ]
})+';';
const legacy={doctors:[{id:'d1',name:'OLD PERMANENT',qualification:'old',departmentId:'gyn',start:'',end:''},{id:'d5',name:'REMOVED PERMANENT',qualification:'',departmentId:'op',start:'',end:''},{id:'12345678-1234-4321-8abc-123456789012',name:'Legacy visiting doctor',qualification:'MBBS',departmentId:'op',start:'',end:''}],departments:[{id:'op',name:'Old OP'}],draft:{date:'2026-12-16',heading:'Test',template:'classic',theme:'teal',background:null,entries:[]},history:[],assets:{background:null}};
const delay=()=>new Promise(r=>setImmediate(r));
let served=source;
function instance(storage=new Map()){
 const els=new Map(), classList={add(){},remove(){},toggle(){},contains(){return false;}};
 const drawCalls=[];
 const canvasContext=new Proxy({
  measureText(t){return {width:String(t).length*4}},
  roundRect(...args){this.path=args},
  fill(){drawCalls.push({kind:'shape',color:this.fillStyle,path:this.path})},
  fillText(text,x,y){drawCalls.push({kind:'text',text,x,y,color:this.fillStyle})}
 },{get(t,p){return p in t?t[p]:(()=>{})}});
 function element(id=''){return {id,value:'',innerHTML:'',textContent:'',hidden:false,classList,dataset:{},style:{},addEventListener(){},setAttribute(){},querySelector(){return element()},querySelectorAll(){return []},getContext(){return canvasContext},showModal(){this.open=true},close(){this.open=false},remove(){},focus(){},click(){}}}
 function get(id){if(!els.has(id))els.set(id,element(id));return els.get(id);}
 const context={console,crypto,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},location:{protocol:'http:'},document:{querySelector:get,querySelectorAll:()=>[],getElementById:get,createElement:()=>element(),head:{append(el){queueMicrotask(()=>{try{vm.runInContext(served,ctx);el.onload?.()}catch(e){el.onerror?.()}})}},addEventListener(){},hidden:false},fetch:async()=>({ok:true,json:async()=>[]}),setTimeout:(fn,ms)=>ms===15000?setTimeout(fn,ms):0,clearTimeout, setInterval(){},addEventListener(){},scrollTo(){},confirm:()=>true,Intl,Date,Blob,URL,FormData:class{},Image:class{}};
 context.window=context;
 const ctx=vm.createContext(context);
 const run=s=>vm.runInContext(s,ctx);
 run(served);run(app);
 return {run,els,storage,drawCalls};
}
(async()=>{
 const a=instance(new Map([['op-studio-v1',JSON.stringify(legacy)]])), b=instance();
 await delay();
 assert.equal(a.run('master.doctors.length'),3);
 assert.equal(a.run('state.draft.entries.length'),0);
 assert.equal(a.run('state.temporaryDoctors.length'),1);
 assert.equal(b.run('state.temporaryDoctors.length'),0);
 assert.equal(a.run('state.draft.template'),'classic');
 assert.equal(b.run("state.draft.template"),'department-tab');
 assert.equal(b.run("state.draft.theme"),'blue');
 // Department chooser: clicks open sections, selecting adds exactly one draft
 // entry and reveals its prefilled times, search never changes selected entries.
 const markup=()=>b.els.get('#schedule').innerHTML;
 const click=(attribute,value,dataset,entryId)=>b.els.get('#schedule').onclick({target:{closest:()=>({
  dataset,disabled:false,hasAttribute:k=>k===attribute,getAttribute:k=>k==='aria-expanded'?'false':null,
  closest:()=>({dataset:{entry:entryId}})
 })}});
 assert(markup().includes('Gynecology'));
 assert(!markup().includes('data-time="start"'));
 click('data-toggle-department','gyn',{toggleDepartment:'gyn'});
 assert(markup().includes('data-add-doctor="d1"'));
 assert(!markup().includes('data-time="start"'));
 click('data-add-doctor','d1',{addDoctor:'d1'});
 assert.equal(b.run('state.draft.entries.length'),1);
 assert(markup().includes('data-time="start" value="09:00"'));
 assert(markup().includes('data-time="end" value="12:00"'));
 assert(!markup().includes('data-add-doctor="d1"'));
 assert.equal(b.run("selectDoctor('d1')"),false);
 assert.equal(b.els.get('#doctor-count').textContent,'1 selected');
 const entryId=b.run('state.draft.entries[0].id');
 const editTime=(value,time)=>{const input={value,dataset:{time},closest:()=>({dataset:{entry:entryId}})};b.els.get('#schedule').onchange({target:{closest:()=>input}});};
 editTime('15:00','start');
 assert.equal(b.run('state.draft.entries[0].start'),'15:00');
 editTime('','end');
 assert.equal(b.run('state.draft.entries[0].end'),'');
 b.els.get('#schedule-search').value='shared doctor c';
 b.els.get('#schedule-search').oninput();
 assert(markup().includes('Shared Doctor C'));
 assert(!markup().includes('Shared Doctor A'));
 assert.equal(b.run('state.draft.entries.length'),1);
 b.els.get('#schedule-search').value='';b.els.get('#schedule-search').oninput();
 assert.equal(b.run("selectDoctor('d6')"),true);
 b.els.get('#selected-doctors-view').onclick();
 assert(markup().includes('Shared Doctor A')&&markup().includes('Shared Doctor B'));
 assert(!markup().includes('Shared Doctor C'));
 assert(!markup().includes('data-add-doctor'));
 assert.equal(b.run('groups()[0].id'),'op');
 click('data-group','gyn',{group:'gyn',dir:'-1'});
 assert.equal(b.run('groups()[0].id'),'gyn');
 click('data-remove','',{},entryId);
 assert.equal(b.run('state.draft.entries.length'),1);
 assert(!markup().includes('Shared Doctor A'));
 b.els.get('#all-doctors-view').onclick();
 b.els.get('#schedule-search').value='Gynecology';b.els.get('#schedule-search').oninput();
 assert(markup().includes('data-add-doctor="d1"'));
 assert(!markup().includes('Shared Doctor B'));
 b.els.get('#schedule-search').value='';b.els.get('#schedule-search').oninput();
 b.run("state.draft=initial().draft;persist();renderSchedule()");
 console.log('PASS department selection, search, timing defaults/edit/clear, selected-only, deduplication and ordering');
 b.drawCalls.length=0;
 b.run("state.draft.entries=master.doctors.map(d=>entry(d,master.departments));draw()");
 const shapes=color=>b.drawCalls.filter(c=>c.kind==='shape'&&c.color===color);
 assert.equal(shapes(b.run('themes.blue.main')).length,2,'one card per department');
 assert.equal(shapes(b.run('themes.blue.tab')).length,2,'one tab per department');
 assert.equal(shapes('#ffffff').length,3,'one white timing pill per doctor');
 assert(b.drawCalls.some(c=>c.kind==='text'&&c.text==='9:00 AM – 12:00 PM'));
 assert(shapes(b.run('themes.blue.tab'))[0].path[1]<shapes(b.run('themes.blue.main'))[0].path[1],'tab overlaps the card');
 b.drawCalls.length=0;
 b.run("state.draft.theme='green';renderEditor()");
 assert.equal(shapes(b.run('themes.green.main')).length,2,'green theme recolours whole card');
 assert.equal(shapes(b.run('themes.green.tab')).length,2,'green theme recolours tabs');
 assert(b.els.get('#templates').innerHTML.includes('--poster-main:'+b.run('themes.green.main')));
 for(const template of ['classic','modern','minimal']) {
  b.drawCalls.length=0;
  b.run("state.draft.template="+JSON.stringify(template)+";draw()");
  assert(b.drawCalls.some(c=>c.kind==='text'&&c.text==='Shared Doctor A'));
  assert(shapes(b.run('themes.green.light')).length>0 || shapes(b.run('themes.green.main')).length>0);
 }
 b.run("state.draft=initial().draft;persist()");
 console.log('PASS OP cards default, grouped department layout, timing pills, colour themes and older templates');
 a.run('renderDoctors()');
 assert(!a.els.get('#doctor-list').innerHTML.includes('OLD PERMANENT'));
 assert(!a.els.get('#doctor-list').innerHTML.includes('REMOVED PERMANENT'));
 assert(a.els.get('#doctor-list').innerHTML.includes('Legacy visiting doctor'));
 console.log('PASS legacy migration and isolated browser libraries');
 a.run("doctorModal();modalAction(new Map([['name','Visiting test doctor'],['qualification','MBBS'],['departmentId','op'],['start',''],['end','']]))");
 assert.equal(a.run('state.temporaryDoctors.length'),2);
 assert.equal(b.run('state.temporaryDoctors.length'),0);
 a.els.get('#schedule-search').value='temporary';a.els.get('#schedule-search').oninput();
 assert(a.els.get('#schedule').innerHTML.includes('Visiting test doctor'));
 a.els.get('#schedule-search').value='';a.els.get('#schedule-search').oninput();
 a.run("selectDoctor(state.temporaryDoctors.at(-1).id);state.draft.entries[0].start='11:00';$('#save-poster').onclick()");
 assert.equal(a.run('state.draft.entries[0].name'),'Visiting test doctor');
 const saved=JSON.parse(a.storage.get('op-studio-v2'));
 assert(!('doctors' in saved)&&!('departments' in saved));
 assert.equal(saved.temporaryDoctors.length,2);
 assert.equal(saved.history.length,1);
 const reload=instance(a.storage);
 await delay();
 assert.equal(reload.run('state.draft.entries[0].start'),'11:00');
 assert.equal(reload.run('state.history.length'),1);
 console.log('PASS temporary doctor creation, picker, blank timings, draft/history persistence');
 served=source.replace('Shared Doctor A','UPDATED SHARED NAME').replace('"id":"d20"','"id":"d21"').replace('Shared Doctor C','NEW SHARED DOCTOR').replace('"id":"d6"','"id":"d22"').replace('Shared Doctor B','Visiting test doctor');
 await Promise.all([reload.run('syncMaster(true)'),b.run('syncMaster(true)')]);
 for(const x of [reload,b]){
  x.run('renderDoctors()');
  assert(x.els.get('#doctor-list').innerHTML.includes('UPDATED SHARED NAME'));
  assert(x.els.get('#doctor-list').innerHTML.includes('NEW SHARED DOCTOR'));
  assert(!x.els.get('#doctor-list').innerHTML.includes('Shared Doctor C'));
 }
 assert.equal(reload.run("state.doctors.filter(d=>d.name==='Visiting test doctor').length"),1);
 assert.equal(reload.run("state.temporaryDoctors.some(d=>d.name==='Visiting test doctor')"),false);
 assert.equal(reload.run('state.draft.entries[0].doctorId'),'d22');
 assert.equal(reload.run('state.draft.entries[0].start'),'11:00');
 assert.equal(reload.run('state.history[0].poster.entries[0].name'),'Visiting test doctor');
 console.log('PASS shared update/add/delete, two browsers, promotion, preserved custom time and history');
 const good=served;served='window.starterData=null;';
 await reload.run('syncMaster(true)');
 assert(reload.els.get('#library-status').textContent.includes('Could not refresh'));
 assert.equal(reload.run("master.doctors.some(d=>d.name==='UPDATED SHARED NAME')"),true);
 served=good;
 reload.run("departmentModal();modalAction(new Map([['name','Visiting clinic']]))");
 assert.equal(reload.run('state.temporaryDepartments.length'),1);
 assert.equal(reload.run("doctorModal();modalAction(new Map([['name','Visiting test doctor'],['qualification',''],['departmentId','op'],['start',''],['end','']]))"),false);
 assert.equal(reload.run('state.temporaryDoctors.length'),1);
 reload.run("doctorModal(state.temporaryDoctors[0].id);modalAction(new Map([['name','Edited visiting doctor'],['qualification',''],['departmentId','op'],['start',''],['end','']]))");
 assert.equal(reload.run('state.temporaryDoctors[0].name'),'Edited visiting doctor');
 console.log('PASS failed sync fallback, temporary department, duplicate prevention and temporary edit');
 reload.run("$('#clear-data').onclick()");
 assert.equal(reload.run('state.temporaryDoctors.length'),0);
 assert.equal(reload.run('state.history.length'),0);
 assert.equal(reload.run("state.doctors.some(d=>d.name==='UPDATED SHARED NAME')"),true);
 assert(!reload.storage.has('op-studio-v1'));
 console.log('PASS clear local data preserves master');
})().catch(e=>{console.error(e);process.exitCode=1});
