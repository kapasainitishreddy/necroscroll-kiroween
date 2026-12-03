import {undoable,transition} from '../shared/product-ui/interactions.js';
import {scenes,initial,choose,available,validateSaved,endingFor,rewind,sceneText,replayChoices,memoryEcho,kitchenStatus,KITCHEN,memoryLedger,journeyRecap,memoryCardFor,chapterIndex,addBookmark,removeBookmark,bookmarkView,returnToBookmark,validBookmarks,endingShelfView,unwrittenRoads,takeRoad,earnedClues,ghostInkFor,testimonyFor,INTERPRETATIONS,deductionFor,deductionResponse,runRecord,journalView,compareRuns,JOURNAL_VERSION,CLUES,runId} from './story.js';
import {load,save,escapeHtml,download,toast} from '../shared/common.js';
import {registerCues,playCue,installAudioToggle} from '../shared/audio-cues.js';
import {createBackup,parseBackup,restoreBackup,backupSize,MAX_BACKUP_BYTES,BACKUP_KEYS} from './backup.js';
import {letterForRun} from './letters.js';
import {keepsakeForRun,keepsakeHtml} from './keepsake.js';
import {routeTranscript} from './route-transcript.js';
import {compareEarnedRoutes,comparisonText,describePlace} from './route-compare.js';
import {sampleComparison} from './sample-comparison.js';
import {MAX_NOTE_CHARS,loadReaderNotes,saveReaderNotes,earnedNoteEntries,upsertNote,removeNote,notesExportText,normalizeNoteText} from './reader-notes.js';
registerCues({pageTurn:'assets/audio/page-turn.ogg',chapterOpen:'assets/audio/chapter-open.ogg',memoryGone:'assets/audio/memory-gone.ogg',lightLow:'assets/audio/light-low.ogg',memoryReturn:'assets/audio/memory-return.ogg'});
installAudioToggle();
const key='kiroween.necroscroll.chapter1.v1';let state=validateSaved(load(key,initial()));
const story=document.getElementById('story'),buttons=document.getElementById('currentChoice');
let shelf=load('necroscroll.endings.v1',[]);if(!Array.isArray(shelf))shelf=[];shelf=shelf.filter(x=>typeof x==='string');
const prefs=load('necroscroll.prefs.v1',{})||{};document.getElementById('tapCasting').checked=prefs.tap===true;document.getElementById('readingMode').checked=prefs.reading===true;document.body.classList.toggle('reading-mode',prefs.reading===true);let readerScale=Number.isFinite(Number(prefs.scale))?Math.max(0.9,Math.min(1.5,Number(prefs.scale))):1;document.body.style.setProperty('--reader-scale',String(readerScale));
let bookmarks=load('necroscroll.bookmarks.v1',[]);if(!Array.isArray(bookmarks))bookmarks=[];
const readerNotesLoad=loadReaderNotes();let readerNotes=readerNotesLoad.notes,readerNotesNotice=readerNotesLoad.notice,readerNotesMessage='',noteEditing=null;
const testimonySeen={registrar:false,bellkeeper:false};
const DEDUCTION_KEY='necroscroll.deduction.v1',JOURNAL_KEY='necroscroll.journal.v1';
const emptyDeduction=()=>({version:1,pins:[],interpretation:null});
function normalizeDeduction(raw){
 if(raw==null)return {data:emptyDeduction(),notice:''};
 if(typeof raw!=='object'||raw.version!==1||!Array.isArray(raw.pins))return {data:emptyDeduction(),notice:'The saved board was unreadable and has been reset.'};
 const earned=new Set(earnedClues(state).map(c=>c.id));
 const rawPins=raw.pins.slice(0,32),pins=[...new Set(rawPins.filter(id=>typeof id==='string'&&earned.has(id)))];
 const interpretation=INTERPRETATIONS.some(i=>i.id===raw.interpretation)?raw.interpretation:null;
 return {data:{version:1,pins,interpretation},notice:pins.length!==raw.pins.length?'Pins from another journey were set aside.':''};
}
function loadDeduction(){
 let raw;try{const text=localStorage.getItem(DEDUCTION_KEY);raw=text?JSON.parse(text):null;}catch{return {data:emptyDeduction(),notice:'Saved board notes were unavailable.'};}
 return normalizeDeduction(raw);
}
const deductionLoad=loadDeduction();let deduction=deductionLoad.data,deductionNotice=deductionLoad.notice,deductionMessage='',deductionScene=state.current;
function saveDeduction(){return save(DEDUCTION_KEY,deduction);}
function readJournal(){
 let raw;try{const text=localStorage.getItem(JOURNAL_KEY);raw=text?JSON.parse(text):null;}catch{return {view:journalView(null),notice:'The journal could not be read and was reset.'};}
 const view=journalView(raw);
 return {view,notice:view.truncated?'Only the 50 most recent verified runs are kept.':view.recovered?'Some journal entries could not be verified and were removed.':''};
}
const journalLoad=readJournal();let journal=journalLoad.view,journalNotice=journalLoad.notice,journalSelection={a:null,b:null},suppressJournalRecord=false;
function saveJournal(){return save(JOURNAL_KEY,{version:JOURNAL_VERSION,runs:journal.runs});}
function recordCurrentRun(){
 if(suppressJournalRecord)return;
 const record=runRecord(state,Date.now());if(!record||journal.runs.some(run=>run.id===record.id))return;
 const next=journalView({version:JOURNAL_VERSION,runs:[...journal.runs,record]});journal=next;
 if(!saveJournal())journalNotice='Journal storage is unavailable; this run will not survive a reload.';
 else if(next.truncated)journalNotice='Only the 50 most recent verified runs are kept.';
 else if(next.recovered)journalNotice='Some journal entries could not be verified and were removed.';
}
function renderBookmarks(){const ul=document.getElementById('bookmarkList');if(!ul)return;ul.replaceChildren(...bookmarkView(bookmarks,state).map(b=>{const li=document.createElement('li');const label=document.createElement('span');label.textContent=b.faded?(b.number+' ▒▒▒▒▒▒▒▒ (title forgotten)'):(b.number+' '+b.title);const go=document.createElement('button');go.type='button';go.className='btn ghost';go.textContent='Return';go.addEventListener('click',()=>{const previous=structuredClone(state);const next=returnToBookmark(state,b);if(next===state)return;state=next;undoable('Returned to a bookmark',()=>{state=previous;render(true);});render(true);});const rm=document.createElement('button');rm.type='button';rm.className='btn ghost';rm.textContent='Remove';rm.addEventListener('click',()=>{bookmarks=removeBookmark(bookmarks,b.step);save('necroscroll.bookmarks.v1',bookmarks);renderBookmarks();});li.append(label,go,rm);return li;}));}
function renderRoads(roads=unwrittenRoads(state)){
 const host=document.getElementById('unwrittenRoadsList');if(!host)return;
 const count=document.getElementById('unwrittenRoadsCount');if(count)count.textContent=roads.length+' crossroads';
 const empty=document.getElementById('unwrittenRoadsEmpty');
 if(empty){empty.hidden=roads.length>0;empty.textContent=state.choices.length?'No other road was open at the choices you have made.':'The other roads will be recorded here as you choose. Only options you could actually take are shown.';}
 host.replaceChildren(...roads.map(road=>{
  const li=document.createElement('li');li.className='road';
  const head=document.createElement('div');head.className='road-head';
  const title=document.createElement('strong');title.textContent=road.number+' · '+road.title;
  const chosen=document.createElement('span');chosen.className='road-chosen';chosen.textContent='You chose: '+road.chosen;
  head.append(title,chosen);
  const alternatives=document.createElement('div');alternatives.className='road-alternatives';
  for(const alt of road.alternatives){
   const button=document.createElement('button');button.type='button';button.className='btn ghost road-take';
   button.dataset.roadStep=String(road.step);button.dataset.roadChoice=alt.id;
   button.textContent='Take the road: '+alt.label;
   button.addEventListener('click',()=>takeAnotherRoad(road.step,alt.id));
   alternatives.append(button);
  }
  li.append(head,alternatives);return li;
 }));
}
function takeAnotherRoad(step,id){
 const next=takeRoad(state,step,id);
 if(next===state)return toast('That road is not open from here.');
 const previous=structuredClone(state);state=next;
 undoable('Another road taken',()=>{state=previous;render(true);});
 playCue('pageTurn');render(true);
 const heading=story.querySelector('article:last-child h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
}
function persistReaderPrefs(){prefs.tap=document.getElementById('tapCasting').checked;prefs.reading=document.getElementById('readingMode').checked;prefs.scale=readerScale;save('necroscroll.prefs.v1',prefs);document.body.style.setProperty('--reader-scale',String(readerScale));document.getElementById('fontSizeValue').textContent=Math.round(readerScale*100)+'%';}
function sceneHtml(id,index){const sc=scenes[id],last=index===state.visited.length-1;return `<article id="scene-${index}" class="scene ${sc.ending?'outcome':''}"><img loading="${index===0?'eager':'lazy'}" class="scene-image" alt="Original illustrated scene: ${escapeHtml(sc.title)}" src="assets/chapter${sc.chapter===1?1:2}-${sc.image}.png"><div class="scene-content"><span class="scene-number">${escapeHtml(sc.eyebrow)} · ${index+1}</span><h2>${escapeHtml(sc.title)}</h2><p>${escapeHtml(sceneText(id,state))}</p>${memoryEcho(id,state)?`<p class="echo">${escapeHtml(memoryEcho(id,state))}</p>`:''}<blockquote>${escapeHtml(sc.quote)}</blockquote>${memoryCardHtml(id)}${ghostInkHtml(id,index)}</div></article>`;}
function priceText({cost,remaining}){return `Cost: ${cost} ${cost===1?'memory':'memories'} · ${remaining} ${remaining===1?'memory remains':'memories remain'}`;}
function memoryCardHtml(id){const mc=memoryCardFor(id,state);if(!mc)return '';
 if(mc.role==='absence')return `<div class="memory-card absence" role="note"><span class="mc-icon" aria-hidden="true">◇</span><span>${escapeHtml(mc.name)}: given to the guardian. The story remembers the absence.</span></div>`;
 if(mc.price)return `<div class="memory-card ${mc.status} price-paid" role="note"><div class="mc-label">THE PRICE PAID</div><div class="mc-name">${escapeHtml(mc.name)}</div><div class="mc-status">${escapeHtml(priceText(mc.price))}</div></div>`;
 return `<div class="memory-card ${mc.status}" role="note"><div class="mc-label">${mc.role==='sacrifice'?'THE PRICE':'RETURNED'}</div><div class="mc-name">${escapeHtml(mc.name)}</div><div class="mc-status">${mc.status==='given'?'This memory is gone. Later scenes will echo what is missing; the story does not silently refund it.':'The memory has returned, and later scenes reflect the change.'}</div></div>`;}
function ghostInkHtml(id,index){
 const ghost=ghostInkFor(id,state);if(!ghost)return '';
 const panelId=`ghost-panel-${id}-${index}`;
 const action=ghost.used?'<p class="ghost-ink-note">This road is already part of your journey.</p>':ghost.available?`<button type="button" class="btn ghost ghost-route" data-ghost-scene="${id}" data-ghost-choice="${ghost.choice}">Follow the hidden line</button>`:'<p class="ghost-ink-note">The line fades for now.</p>';
 return `<div class="ghost-ink"><button type="button" class="ghost-ink-toggle" aria-expanded="false" aria-controls="${panelId}">Ghost ink · ${escapeHtml(ghost.title)}</button><div class="ghost-ink-panel" id="${panelId}" hidden><p>${escapeHtml(ghost.text)}</p>${action}${testimonyHtml(id,index)}</div></div>`;
}
function testimonyHtml(id,index){
 const view=testimonyFor(id,state);if(!view)return '';
 const currentVisit=id===state.current&&index===state.visited.length-1;
 if(!currentVisit)return view.used?`<div class="testimony"><p class="testimony-outcome">${view.outcome==='note'?'A witness note rests in the last space.':'The last space remains unanswered.'}</p></div>`:'';
 const parts=[`<div class="testimony" data-testimony="${id}"><h3 class="testimony-title">Two Testimonies</h3>`];
 if(view.used)parts.push(`<p class="testimony-outcome">${view.outcome==='note'?'A witness note rests in the last space.':'The last space remains unanswered.'}</p>`);
 for(const key of ['registrar','bellkeeper']){
  const item=view[key];if(!item)continue;
  const seen=testimonySeen[key]===true,panelId=`testimony-${key}-${index}`;
  parts.push(`<button type="button" class="testimony-toggle" data-testimony-view="${key}" aria-expanded="${seen}" aria-controls="${panelId}">${escapeHtml(item.label)}</button><div class="testimony-view" id="${panelId}" ${seen?'':'hidden'}><p>${escapeHtml(item.text)}</p></div>`);
 }
 if(!view.bellkeeper)parts.push('<p class="testimony-note">Another account is not yet earned.</p>');
 const both=!!(view.registrar&&view.bellkeeper&&testimonySeen.registrar&&testimonySeen.bellkeeper);
 const signal=both?'What changes: the name is the same; the ending is not.':testimonySeen.registrar?'The Registrar’s account ends in a debt.':testimonySeen.bellkeeper?'The bellkeeper’s account ends in an unanswered space.':'Two witnesses, one line. Open each account.';
 parts.push(`<p class="testimony-signal" role="status" aria-live="polite">${signal}</p>`);
 if(view.ready)parts.push(`<button type="button" class="btn secondary testimony-action" ${both?'':'hidden'}>Leave the line unanswered</button>`);
 parts.push('</div>');
 return parts.join('');
}
function setupGhostInk(){
 for(const btn of story.querySelectorAll('.ghost-ink-toggle')){btn.addEventListener('click',()=>{const panel=document.getElementById(btn.getAttribute('aria-controls'));if(!panel)return;const open=btn.getAttribute('aria-expanded')==='true';btn.setAttribute('aria-expanded',String(!open));panel.hidden=open;});}
 for(const btn of story.querySelectorAll('.ghost-route'))btn.addEventListener('click',()=>takeGhostRoute(btn.dataset.ghostScene,btn.dataset.ghostChoice));
}
function setupTestimonies(){
 for(const btn of story.querySelectorAll('.testimony-toggle')){btn.addEventListener('click',()=>{
  const key=btn.dataset.testimonyView;testimonySeen[key]=!testimonySeen[key];
  const panel=document.getElementById(btn.getAttribute('aria-controls'));if(panel)panel.hidden=!testimonySeen[key];
  btn.setAttribute('aria-expanded',String(testimonySeen[key]));
  const container=btn.closest('.testimony');if(!container)return;
  const view=testimonyFor(container.dataset.testimony,state);if(!view)return;
  const both=!!(view.registrar&&view.bellkeeper&&testimonySeen.registrar&&testimonySeen.bellkeeper);
  const signal=both?'What changes: the name is the same; the ending is not.':testimonySeen.registrar?'The Registrar’s account ends in a debt.':testimonySeen.bellkeeper?'The bellkeeper’s account ends in an unanswered space.':'Two witnesses, one line. Open each account.';
  const signalEl=container.querySelector('.testimony-signal');if(signalEl)signalEl.textContent=signal;
  const action=container.querySelector('.testimony-action');if(action)action.hidden=!both;
 });}
 for(const btn of story.querySelectorAll('.testimony-action'))btn.addEventListener('click',()=>makeChoice('testimony'));
}
function takeGhostRoute(sceneId,id){
 if(state.current===sceneId){makeChoice(id);return;}
 const step=state.choices.map(c=>c.from).lastIndexOf(sceneId);
 if(step<0)return toast('The hidden line is not open from here.');
 takeAnotherRoad(step,id);
}
function renderDeduction(){
 const host=document.getElementById('deductionEvidence');if(!host)return;
 if(deductionScene!==state.current){deductionMessage='';deductionScene=state.current;}
 const earned=earnedClues(state),earnedIds=new Set(earned.map(c=>c.id));
 const validPins=deduction.pins.filter(id=>earnedIds.has(id));
 if(validPins.length!==deduction.pins.length){deduction={...deduction,pins:validPins};saveDeduction();if(!deductionNotice)deductionNotice='Pins from another journey were set aside.';}
 const count=document.getElementById('deductionCount');if(count)count.textContent=validPins.length+' pinned';
 const notice=document.getElementById('deductionNotice');if(notice){notice.textContent=deductionNotice;notice.hidden=!deductionNotice;}
 host.replaceChildren();
 if(!earned.length){const p=document.createElement('p');p.className='deduction-empty';p.textContent='No evidence yet. Read the pages and follow what they remember.';host.append(p);}
 for(const clue of earned){
  const row=document.createElement('div');row.className='evidence-item';
  const text=document.createElement('div');text.className='evidence-text';
  const title=document.createElement('strong');title.textContent=clue.title;
  const detail=document.createElement('span');detail.textContent=clue.detail;
  text.append(title,detail);
  const pinned=validPins.includes(clue.id),pin=document.createElement('button');pin.type='button';pin.className='btn ghost evidence-pin';pin.dataset.clue=clue.id;pin.setAttribute('aria-pressed',String(pinned));pin.textContent=pinned?'Pinned':'Pin';
  pin.addEventListener('click',()=>{const set=new Set(deduction.pins);if(set.has(clue.id))set.delete(clue.id);else set.add(clue.id);deduction={...deduction,pins:[...set]};saveDeduction();renderDeduction();});
  row.append(text,pin);host.append(row);
 }
 const interpretations=document.getElementById('deductionInterpretations');
 if(interpretations)interpretations.replaceChildren(...INTERPRETATIONS.map(item=>{const label=document.createElement('label');label.className='interpretation';const input=document.createElement('input');input.type='radio';input.name='deductionInterpretation';input.value=item.id;input.checked=deduction.interpretation===item.id;input.addEventListener('change',()=>{if(input.checked){deduction={...deduction,interpretation:item.id};saveDeduction();}});label.append(input,document.createTextNode(item.title));return label;}));
 const response=document.getElementById('deductionResponse');if(response){response.textContent=deductionMessage;response.hidden=!deductionMessage;}
 const testButton=document.getElementById('testDeduction');if(testButton){testButton.disabled=state.current!=='c3_underside'||state.registrarFreed===true;testButton.textContent=state.registrarFreed===true?'Deduction verified':'Test the deduction';}
}
const sceneTitle=id=>scenes[id]?.title||id;
const clueTitle=id=>CLUES[id]?.title||id;
function jumpToScene(id){
 const index=state.visited.indexOf(id);if(index<0)return toast('That scene is not part of your current journey.');
 const el=document.getElementById('scene-'+index);if(!el)return;
 el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 const heading=el.querySelector('h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
}
function comparisonLine(label,value){const p=document.createElement('p');const strong=document.createElement('strong');strong.textContent=label+': ';p.append(strong,document.createTextNode(value||'None'));return p;}
function fillRunSelect(el,runs,selected){el.replaceChildren(...runs.map((run,index)=>{const option=document.createElement('option');option.value=run.id;option.textContent=`${index+1}. ${run.ending} · ${run.steps} choices`;option.selected=run.id===selected;return option;}));}
function renderKeepsake(host,model){
 host.replaceChildren();
 const title=document.createElement('h3');title.className='keepsake-title';title.textContent=model.title;
 const ending=document.createElement('p');ending.className='keepsake-ending';ending.textContent=model.ending;
 const meta=document.createElement('p');meta.className='keepsake-meta';meta.textContent=`${model.choiceCount} choices · ${model.sceneCount} scenes · one verified crossing`;
 const sceneHeading=document.createElement('h4');sceneHeading.textContent='Scenes along the crossing';
 const sceneList=document.createElement('ol');sceneList.className='keepsake-scenes';
 for(const scene of model.scenes){const li=document.createElement('li');const strong=document.createElement('strong');strong.textContent=`${scene.number} · ${scene.title}`;li.append(strong);if(scene.excerpt){const p=document.createElement('p');p.textContent=scene.excerpt;li.append(p);}sceneList.append(li);}
 const choiceHeading=document.createElement('h4');choiceHeading.textContent='The road taken';
 const choiceList=document.createElement('ol');choiceList.className='keepsake-choices';
 for(const step of model.steps){const li=document.createElement('li');const from=document.createElement('strong');from.textContent=`${step.step}. ${step.from}`;const choice=document.createElement('p');choice.textContent=step.choice;const to=document.createElement('span');to.textContent='→ '+step.to;li.append(from,choice,to);choiceList.append(li);}
 host.append(title,ending,meta,sceneHeading,sceneList,choiceHeading,choiceList);
 if(model.letter){const letterHeading=document.createElement('h4');letterHeading.textContent='Letter from Orris';const sender=document.createElement('p');sender.className='keepsake-sender';sender.textContent=model.letter.sender;const text=document.createElement('p');text.textContent=model.letter.text;host.append(letterHeading,sender,text);}
 const downloadButton=document.createElement('button');downloadButton.type='button';downloadButton.className='btn secondary keepsake-download';downloadButton.textContent='Download keepsake (HTML)';downloadButton.addEventListener('click',()=>download('ferrymans-keepsake.html',keepsakeHtml(model),'text/html'));host.append(downloadButton);
}
function renderJournal(){
 const count=document.getElementById('journalCount');if(count)count.textContent=journal.runs.length+' run'+(journal.runs.length===1?'':'s');
 const notice=document.getElementById('journalNotice');if(notice){notice.textContent=journalNotice;notice.hidden=!journalNotice;}
 const empty=document.getElementById('journalEmpty');if(empty){empty.hidden=journal.runs.length>0;empty.textContent=journal.runs.length?'Complete one more journey to compare two runs.':'No completed runs yet. Finish a journey to begin comparing.';}
 const compareHost=document.getElementById('journalCompare');if(compareHost)compareHost.hidden=journal.runs.length<2;
 const host=document.getElementById('journalRuns');if(!host)return;
 host.replaceChildren(...journal.runs.map((run,index)=>{
  const li=document.createElement('li');li.className='journal-run';li.dataset.runId=run.id;
  const title=document.createElement('strong');title.textContent=`${index+1}. ${run.ending}`;
  const meta=document.createElement('span');meta.className='journal-meta';meta.textContent=`Chapter ${run.chapter} · ${run.steps} choices · ${run.endedAt?new Date(run.endedAt).toLocaleString():'date unknown'}`;
  const scenesWrap=document.createElement('div');scenesWrap.className='journal-scenes';scenesWrap.append(document.createTextNode('Visited scenes: '));
  for(const id of run.visited){const link=document.createElement('button');link.type='button';link.className='journal-scene-link';link.dataset.scene=id;link.textContent=sceneTitle(id);link.addEventListener('click',()=>jumpToScene(id));scenesWrap.append(link);}
  const clues=document.createElement('p');clues.className='journal-clues';clues.textContent=run.clues.length?'Earned clues: '+run.clues.map(clueTitle).join('; '):'No clues earned.';
  const keepsakeButton=document.createElement('button');keepsakeButton.type='button';keepsakeButton.className='btn ghost keepsake-open';keepsakeButton.setAttribute('aria-expanded','false');keepsakeButton.setAttribute('aria-controls','keepsake-'+index);keepsakeButton.textContent='Ferryman’s Keepsake';
  const preview=document.createElement('div');preview.className='keepsake-preview';preview.id='keepsake-'+index;preview.hidden=true;
  keepsakeButton.addEventListener('click',()=>{
   const open=keepsakeButton.getAttribute('aria-expanded')==='true';
   if(open){keepsakeButton.setAttribute('aria-expanded','false');preview.hidden=true;return;}
   if(!preview.dataset.loaded){const model=keepsakeForRun(run);if(model)renderKeepsake(preview,model);else preview.textContent='This run could not be verified.';preview.dataset.loaded='true';}
   keepsakeButton.setAttribute('aria-expanded','true');preview.hidden=false;
  });
  li.append(title,meta,scenesWrap,clues,keepsakeButton,preview);return li;
 }));
 const comparison=document.getElementById('journalComparison');if(!comparison)return;
 const routeHost=document.getElementById('routeComparison');if(routeHost)routeHost.replaceChildren();
 if(journal.runs.length<2){comparison.replaceChildren();return;}
 renderSameEndingPair();
 if(!journal.runs.some(run=>run.id===journalSelection.a))journalSelection.a=journal.runs[0].id;
 if(!journal.runs.some(run=>run.id===journalSelection.b)||journalSelection.b===journalSelection.a)journalSelection.b=journal.runs.find(run=>run.id!==journalSelection.a)?.id||null;
 fillRunSelect(document.getElementById('journalRunA'),journal.runs,journalSelection.a);
 fillRunSelect(document.getElementById('journalRunB'),journal.runs,journalSelection.b);
 const a=journal.runs.find(run=>run.id===journalSelection.a),b=journal.runs.find(run=>run.id===journalSelection.b);
 if(!a||!b||a.id===b.id){comparison.replaceChildren(comparisonLine('Compare','Choose two different runs.'));return;}
 const result=compareRuns(a,b);
 comparison.replaceChildren(
  comparisonLine('Endings',a.ending+' / '+b.ending),
  comparisonLine('Shared scenes',result.sharedScenes.map(sceneTitle).join('; ')),
  comparisonLine('Only in A',result.onlyA.map(sceneTitle).join('; ')),
  comparisonLine('Only in B',result.onlyB.map(sceneTitle).join('; ')),
  comparisonLine('Shared clues',result.sharedClues.map(clueTitle).join('; ')),
  comparisonLine('Clues only in A',result.cluesOnlyA.map(clueTitle).join('; ')),
  comparisonLine('Clues only in B',result.cluesOnlyB.map(clueTitle).join('; '))
 );
 if(routeHost)renderRouteComparison(routeHost,a,b);
}
/** Offer the first pair of saved runs that reached the same ending; both come from the verified journal. */
function sameEndingPair(){
 for(let i=0;i<journal.runs.length;i++)for(let j=i+1;j<journal.runs.length;j++)if(journal.runs[i].ending===journal.runs[j].ending&&compareEarnedRoutes(journal.runs[i],journal.runs[j]))return [journal.runs[i],journal.runs[j]];
 return null;
}
function renderSameEndingPair(){
 const button=document.getElementById('sameEndingPair');if(!button)return;
 const pair=sameEndingPair();button.hidden=!pair;if(!pair)return;
 const label=run=>journal.runs.indexOf(run)+1;
 button.textContent=`Compare runs ${label(pair[0])} and ${label(pair[1])}: both reached ${pair[0].ending}`;
 button.onclick=()=>{journalSelection.a=pair[0].id;journalSelection.b=pair[1].id;renderJournal();const heading=document.getElementById('routeComparisonTitle');if(heading){heading.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'});heading.focus({preventScroll:true});}};
}
/** Read-only explanation of where two earned runs part, where they meet again and what differs. DOM text only. */
function renderRouteComparison(host,runA,runB,options={}){
 const model=compareEarnedRoutes(runA,runB);
 const labels=options.labels||{a:'Run '+(journal.runs.indexOf(runA)+1),b:'Run '+(journal.runs.indexOf(runB)+1)};
 const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
 const heading=el('h3','How these two runs differ','route-compare-title');heading.id=options.headingId||'routeComparisonTitle';heading.tabIndex=-1;
 if(!model){host.replaceChildren(heading,el('p','These runs could not both be verified, so no route comparison is shown.'));return;}
 const summary=el('p',model.sameEnding?`${labels.a} and ${labels.b} both reached ${model.a.ending}, by ${model.a.choices} and ${model.b.choices} choices.`:`${labels.a} reached ${model.a.ending}; ${labels.b} reached ${model.b.ending}.`,'route-summary');
 const opening=el('p',model.sharedSteps?`The first ${model.sharedSteps} ${model.sharedSteps===1?'choice is':'choices are'} identical. They part at step ${model.divergence.step}, at ${describePlace(model.divergence)}.`:`They part at the first choice, at ${describePlace(model.divergence)}.`);
 const branches=el('div',undefined,'route-branches');
 for(const [label,steps] of [[labels.a,model.branchA],[labels.b,model.branchB]]){
  const col=el('section',undefined,'route-branch');col.append(el('h4',`${label} after parting`));
  const ol=el('ol');for(const step of steps){const li=el('li');li.append(el('strong',`Step ${step.step} · ${step.from}`),el('span',`${step.choice}${step.note} → ${step.to}`,'route-choice'));ol.append(li);}
  if(!steps.length)ol.append(el('li','No further choices.'));
  col.append(ol);branches.append(col);
 }
 const rejoin=model.rejoin?el('p',`They meet again: ${labels.a} at ${describePlace(model.rejoin.a)} after ${model.rejoin.stepsA} ${model.rejoin.stepsA===1?'step':'steps'}, ${labels.b} at ${describePlace(model.rejoin.b)} after ${model.rejoin.stepsB} ${model.rejoin.stepsB===1?'step':'steps'}.`+(model.rejoin.sharedAfter.length?` Both then chose: ${model.rejoin.sharedAfter.map(s=>s.choice).join('; ')}.`:'')+(model.rejoin.partsAgain?` They part again at ${labels.a} step ${model.rejoin.partsAgain.stepA} and ${labels.b} step ${model.rejoin.partsAgain.stepB}.`:''),'route-rejoin'):el('p','They do not reach a common scene after parting.','route-rejoin');
 const consequences=el('ul',undefined,'route-diffs');
 for(const o of model.outcomes){const li=el('li',undefined,'route-diff');li.append(el('strong',o.label+': '),document.createTextNode(`${labels.a} ${o.a} / ${labels.b} ${o.b}`));consequences.append(li);}
 if(!model.outcomes.length)consequences.append(el('li','No recorded consequence differs.'));
 const memories=el('ul',undefined,'route-memories');
 for(const m of model.memories){const li=el('li',undefined,m.differs?'route-diff':'');li.append(el('strong',m.name+': '),document.createTextNode(m.differs?`differs, ${labels.a} ${m.a} / ${labels.b} ${m.b}`:`${m.a} in both`));memories.append(li);}
 const parts=[heading,summary,opening,branches,rejoin,el('h4','Consequences that differ'),consequences,el('h4','Memories'),memories];
 if(model.closing){const closing=el('div',undefined,'route-closing route-diff');closing.append(el('h4','How the final scene closes'),el('p',`${labels.a}: ${model.closing.a}`),el('p',`${labels.b}: ${model.closing.b}`));parts.push(closing);}
 const letters=el('div',undefined,'route-letters'+(model.letter.same?'':' route-diff'));
 letters.append(el('h4',model.letter.same?'Letter from Orris: the same in both runs':'Letter from Orris: the letters differ'));
 for(const [label,side] of [[labels.a,model.a],[labels.b,model.b]]){const q=el('blockquote');q.append(el('strong',`${label} · ${side.letter.sender}`),el('p',side.letter.text));letters.append(q);}
 parts.push(letters);
 const dl=el('button','Download comparison (.txt)','btn ghost route-download');dl.type='button';
 dl.addEventListener('click',()=>download(options.file||`necroscroll-comparison-${labels.a.slice(4)}-${labels.b.slice(4)}.txt`,comparisonText(model,labels),'text/plain'));
 parts.push(dl);host.replaceChildren(...parts);
}
function noteFormReset(){
 const select=document.getElementById('noteScene'),text=document.getElementById('noteText'),count=document.getElementById('noteCount'),saveButton=document.getElementById('saveNote'),cancel=document.getElementById('cancelNoteEdit');
 noteEditing=null;
 if(select)select.value='';
 if(text){text.value='';text.removeAttribute('aria-invalid');}
 if(count)count.textContent='0 / '+MAX_NOTE_CHARS;
 if(saveButton)saveButton.textContent='Save note';
 if(cancel)cancel.hidden=true;
}
function renderReaderNotes(){
 const host=document.getElementById('readerNotesList');if(!host)return;
 const select=document.getElementById('noteScene'),empty=document.getElementById('notesEmpty'),exportButton=document.getElementById('exportNotes'),status=document.getElementById('readerNotesStatus');
 const entries=earnedNoteEntries(readerNotes,state),index=chapterIndex(state);
 if(select){
  const previous=select.value;
  select.replaceChildren();
  const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Choose a visited scene';select.append(placeholder);
  for(const entry of index){const option=document.createElement('option');option.value=entry.id;option.textContent=entry.number+' '+(entry.faded?'Title forgotten':entry.title);select.append(option);}
  const stillEarned=previous&&index.some(entry=>entry.id===previous);
  if(previous&&!stillEarned)noteFormReset();
  else if(noteEditing&&!index.some(entry=>entry.id===noteEditing))noteFormReset();
  else if(stillEarned)select.value=previous;
 }
 if(status)status.textContent=readerNotesMessage||readerNotesNotice;
 if(empty){empty.hidden=entries.length>0;empty.textContent=entries.length?'':'No notes for this journey yet. Choose a visited scene and write a short note.';}
 if(exportButton)exportButton.disabled=entries.length===0;
 host.replaceChildren(...entries.map(entry=>{
  const li=document.createElement('li');li.className='reader-note';li.dataset.scene=entry.scene;
  const heading=document.createElement('strong');heading.className='reader-note-scene';heading.textContent=entry.number+' · '+entry.title;
  const text=document.createElement('p');text.className='reader-note-text';text.textContent=entry.text;
  const actions=document.createElement('div');actions.className='reader-note-actions';
  const jump=document.createElement('button');jump.type='button';jump.className='btn ghost';jump.textContent='Jump to scene';jump.setAttribute('aria-label',`Jump to scene ${entry.number} ${entry.title}`);jump.addEventListener('click',()=>jumpToScene(entry.scene));
  const edit=document.createElement('button');edit.type='button';edit.className='btn ghost';edit.textContent='Edit';edit.setAttribute('aria-label',`Edit note for scene ${entry.number} ${entry.title}`);edit.addEventListener('click',()=>editReaderNote(entry.scene));
  const del=document.createElement('button');del.type='button';del.className='btn ghost';del.textContent='Delete';del.setAttribute('aria-label',`Delete note for scene ${entry.number} ${entry.title}`);del.addEventListener('click',()=>deleteReaderNote(entry.scene));
  actions.append(jump,edit,del);li.append(heading,text,actions);return li;
 }));
}
function editReaderNote(scene){
 const entry=earnedNoteEntries(readerNotes,state).find(item=>item.scene===scene);if(!entry)return;
 const select=document.getElementById('noteScene'),text=document.getElementById('noteText'),count=document.getElementById('noteCount'),saveButton=document.getElementById('saveNote'),cancel=document.getElementById('cancelNoteEdit');
 noteEditing=scene;
 if(select)select.value=scene;
 if(text){text.value=entry.text;text.removeAttribute('aria-invalid');text.focus({preventScroll:true});text.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'nearest'});}
 if(count)count.textContent=entry.text.length+' / '+MAX_NOTE_CHARS;
 if(saveButton)saveButton.textContent='Save changes';
 if(cancel)cancel.hidden=false;
}
function deleteReaderNote(scene){
 if(!readerNotes.some(note=>note.scene===scene))return;
 readerNotes=removeNote(readerNotes,scene);
 const persisted=saveReaderNotes(readerNotes);
 if(noteEditing===scene)noteFormReset();
 readerNotesMessage=persisted?'Note deleted.':'Note deleted on this page, but browser storage is unavailable; the change may not survive a reload.';
 renderReaderNotes();
 document.getElementById('noteScene')?.focus({preventScroll:true});
}
function saveReaderNote(){
 const select=document.getElementById('noteScene'),text=document.getElementById('noteText');
 const scene=select?.value||'';
 if(!scene){readerNotesMessage='Choose a visited scene before saving.';renderReaderNotes();select?.focus({preventScroll:true});return;}
 if(!normalizeNoteText(text?.value)){readerNotesMessage='Write a short note before saving.';renderReaderNotes();if(text){text.setAttribute('aria-invalid','true');text.focus({preventScroll:true});}return;}
 const existed=readerNotes.some(note=>note.scene===scene);
 const result=upsertNote(readerNotes,state,scene,text.value);
 if(!result.ok){
  readerNotesMessage=result.reason==='unvisited'?'That scene is not part of your current journey.':result.reason==='limit'?'The notebook is full. Delete a note before adding another.':'The note could not be saved.';
  renderReaderNotes();return;
 }
 readerNotes=result.notes;
 const persisted=saveReaderNotes(readerNotes);
 noteEditing=scene;
 readerNotesMessage=persisted?(existed?'Note updated.':'Note saved.'):'Note kept on this page only; browser storage is unavailable, so it will not survive a reload.';
 renderReaderNotes();
 const saveButton=document.getElementById('saveNote'),cancel=document.getElementById('cancelNoteEdit');
 if(saveButton)saveButton.textContent='Save changes';
 if(cancel)cancel.hidden=false;
}
function exportReaderNotes(){
 const text=notesExportText(readerNotes,state);
 if(!text){readerNotesMessage='There are no notes to export for this journey.';renderReaderNotes();return;}
 try{download('necroscroll-reader-notes.txt',text,'text/plain');readerNotesMessage='Notes exported as plain text.';}
 catch{readerNotesMessage='The notes could not be exported.';}
 renderReaderNotes();
}
function renderSceneIndex(){
 const ol=document.getElementById('sceneIndexBody');if(!ol)return;
 ol.replaceChildren(...chapterIndex(state).map(e=>{
  const li=document.createElement('li');
  if(e.faded){
   li.className='faded';
   const hidden=document.createElement('span');hidden.className='faded-title';hidden.setAttribute('aria-hidden','true');hidden.textContent=e.number+' ▒▒▒▒▒▒▒▒';
   const sr=document.createElement('span');sr.className='sr-only';sr.textContent=e.number+' Title forgotten';
   const small=document.createElement('small');small.textContent='faded: '+(e.memory==='kitchen'?'the kitchen smell is gone':'her voice is gone');
   li.append(hidden,sr,document.createTextNode(' '),small);
  }else{
   const button=document.createElement('button');button.type='button';button.className='index-jump';button.dataset.scene=e.id;button.textContent=e.number+' '+e.title;
   button.addEventListener('click',()=>jumpToScene(e.id));
   li.append(button);
  }
  return li;
 }));
}
function renderLetters(){
 const host=document.getElementById('lettersList');if(!host)return;
 const count=document.getElementById('letterCount');if(count)count.textContent=journal.runs.length+' letter'+(journal.runs.length===1?'':'s');
 const empty=document.getElementById('lettersEmpty');if(empty){empty.hidden=journal.runs.length>0;empty.textContent=journal.runs.length?'Choose a completed run to read its letter.':'Finish a terminal journey to receive a letter.';}
 host.replaceChildren(...journal.runs.map((run,index)=>{
  const item=document.createElement('div');item.className='letter-item';
  const button=document.createElement('button');button.type='button';button.className='btn ghost letter-read';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','letter-card-'+index);button.textContent='Read letter · '+run.ending;
  const card=document.createElement('div');card.className='letter-card';card.id='letter-card-'+index;card.hidden=true;
  button.addEventListener('click',()=>{
   const open=button.getAttribute('aria-expanded')==='true';
   if(open){button.setAttribute('aria-expanded','false');card.hidden=true;return;}
   if(!card.dataset.loaded){
    const letter=letterForRun(run);
    if(!letter){card.textContent='This run could not be verified.';}
    else{
     card.replaceChildren();
     const sender=document.createElement('strong');sender.className='letter-sender';sender.textContent=letter.sender;
     const text=document.createElement('p');text.textContent=letter.text;
     const dl=document.createElement('button');dl.type='button';dl.className='btn ghost letter-download';dl.textContent='Download letter';
     dl.addEventListener('click',()=>download(`orris-letter-${index+1}.txt`,`${letter.sender}\n\n${letter.text}\n\n— ${letter.ending}\n`,'text/plain'));
     card.append(sender,text,dl);
    }
    card.dataset.loaded='true';
   }
   button.setAttribute('aria-expanded','true');card.hidden=false;
  });
  item.append(button,card);return item;
 }));
}
function render(scroll=false){story.innerHTML=state.visited.map(sceneHtml).join('');document.body.dataset.haunt=kitchenStatus(state);document.body.dataset.light=state.energy<=1?'low':'ok';document.getElementById('energy').textContent=`✦ Soul-light ${state.energy}`;document.getElementById('memories').textContent=`◇ Memories ${state.memories}`;{const k=kitchenStatus(state),el=document.getElementById('ledger');el.className='ledger '+k;el.textContent=k==='kept'?`${KITCHEN}: still yours.`:k==='given'?`${KITCHEN}: given to the guardian.`:`${KITCHEN}: reclaimed.`;const ledgerBody=document.getElementById('memoryLedgerBody');if(ledgerBody)ledgerBody.innerHTML=memoryLedger(state).map(item=>`<dl><dt>Memory</dt><dd>${escapeHtml(item.name)}</dd><dt>Status</dt><dd>${escapeHtml(item.label)}</dd><dt>Consequence</dt><dd>${escapeHtml(item.consequence)}</dd></dl><ol class="memory-history">${item.history.map(event=>`<li><strong>${escapeHtml(event.label)}</strong><span>${escapeHtml(event.scene)} · ${escapeHtml(event.detail)}</span></li>`).join('')}</ol>`).join('');}renderSceneIndex();renderBookmarks();renderReaderNotes();document.getElementById('chapterProgress').textContent=state.completed?(scenes[state.current].continues?('Chapter '+(scenes[state.current].chapter===2?'2':'1')+' complete'):'Story complete'):`${scenes[state.current].chapter===2?'Ch. 2 · ':''}Scene ${state.visited.length}`;const recap=journeyRecap(state),recapList=document.getElementById('journeyRecapList');if(recapList)recapList.innerHTML=recap.length?recap.map(item=>`<li><strong>${item.step}. ${escapeHtml(item.scene)}</strong><span>${escapeHtml(item.choice)} → ${escapeHtml(item.destination)}</span></li>`).join(''):'<li>Your choices will appear here as the story unfolds.</li>';document.getElementById('journeyRecapCount').textContent=recap.length+' choice'+(recap.length===1?'':'s');const roads=unwrittenRoads(state);renderRoads(roads);document.getElementById('fontSizeValue').textContent=Math.round(readerScale*100)+'%';{const start=document.getElementById('startReading');if(start){const fresh=state.choices.length===0;start.textContent=fresh?'Start reading':'Resume reading';start.setAttribute('aria-label',fresh?'Start reading at the first scene':`Resume reading at ${scenes[state.current].title}`);}}
 const current=scenes[state.current];const ending=endingFor(state);const availableChoices=(current.choices||[]).filter(c=>available(state,c)&&!c.ghost&&!c.deduction&&!c.testimony&&!c.waitingName);const waiting=current.choices?.find(c=>c.waitingName);const showWaiting=waiting&&available(state,waiting);const tapMode=document.getElementById('tapCasting').checked;buttons.innerHTML=state.completed?`<div class="endcard"><span class="choice-eyebrow">ENDING UNLOCKED</span><h2>${escapeHtml(ending.title)}</h2><p>${escapeHtml(ending.detail)} Your path is saved in this browser. Begin a different life to find other endings, download this route as a readable transcript, or export a backup to restore it exactly.</p>${current.continues?`<button class="btn" data-choice="continue" data-hold="false">Continue to Chapter ${scenes[state.current].chapter===2?'Three':'Two'} →</button> `:'<button class="btn secondary" id="openKeepsake" type="button" hidden>Read your letter and keepsake</button>'}<button class="btn" id="playAgain">Begin a different life ↶</button><button class="btn ghost" id="downloadRoute" type="button">Download this route (.txt)</button>${roads.length?'<button class="btn ghost" id="exploreRoads" type="button">Explore the roads not taken</button>':''}</div>`:`<div class="choice-eyebrow">YOUR STORY · CHOOSE THE NEXT TURN</div><h2>What will Silas do?</h2><div class="choice-list">${availableChoices.map(c=>`<button type="button" class="choice" data-choice="${escapeHtml(c.id)}" data-hold="${!!c.hold}">${escapeHtml(tapMode&&c.hold?c.label.replace(/^Hold to /,'Tap to '):c.label)} ${c.hold&&!tapMode?'<span class="hold-tip">HOLD 0.7s</span>':''}<span class="progress"></span></button>`).join('')}</div>${showWaiting?'<button class="btn secondary" id="waitingName" type="button">Read the waiting name</button>':''}${state.current==='c3_underside'?'<button class="btn secondary" id="openDeduction" type="button">Open the deduction board</button>':''}<div class="choice-notice">${availableChoices.some(c=>c.hold)?(tapMode?'Tap to cast, or use Enter or Space when the choice is focused.':'Hold to cast, or use Enter or Space when the choice is focused. You can also enable tap-to-cast.'):'Every choice changes your journey; try replaying to find another ending.'}</div>`;
 if(state.completed){buttons.querySelector('#playAgain').addEventListener('click',reset);buttons.querySelector('#downloadRoute').addEventListener('click',downloadRoute);const keepsakeAction=buttons.querySelector('#openKeepsake');if(keepsakeAction)keepsakeAction.addEventListener('click',openEarnedKeepsake);const cont=buttons.querySelector('[data-choice=continue]');if(cont)cont.addEventListener('click',()=>makeChoice('continue'));const explore=buttons.querySelector('#exploreRoads');if(explore)explore.addEventListener('click',()=>{const el=document.getElementById('unwrittenRoads');if(!el)return;el.open=true;el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});el.querySelector('summary')?.focus({preventScroll:true});});}else{setupChoices();const waitingButton=buttons.querySelector('#waitingName');if(waitingButton)waitingButton.addEventListener('click',()=>makeChoice('waitingName'));const open=buttons.querySelector('#openDeduction');if(open)open.addEventListener('click',()=>{const el=document.getElementById('deductionBoard');if(!el)return;el.open=true;el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});el.querySelector('summary')?.focus({preventScroll:true});});}if(!save(key,state))toast('Storage unavailable. Export your journey to keep it.');
 document.getElementById('rewind').disabled=state.choices.length===0;
 if(ending&&!shelf.includes(ending.title)){shelf.push(ending.title);save('necroscroll.endings.v1',shelf);}
 {const view=endingShelfView(shelf),host=document.getElementById('endingShelf');const head=document.createElement('span');head.className='shelf-count';head.textContent=view.found?('Endings found: '+view.found+' of '+view.total):'Your ending collection begins with your first completed journey.';const ul=document.createElement('ul');ul.className='shelf-slots';ul.setAttribute('aria-label','Ending shelf');for(const slot of view.slots){const li=document.createElement('li');li.className=slot.found?'found':'hidden';li.textContent=slot.found?slot.title:('▒▒▒▒▒▒ Chapter '+slot.chapter+' ending');ul.append(li);}host.replaceChildren(head,ul);}
 recordCurrentRun();renderJournal();renderLetters();renderDeduction();setupGhostInk();setupTestimonies();
 {const action=buttons.querySelector('#openKeepsake');if(action)action.hidden=earnedRunIndex()<0;}
 renderPlayHelp(availableChoices,showWaiting,tapMode);
 preloadUpcoming();
 if(scroll){requestAnimationFrame(()=>{const target=story.lastElementChild;target?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});});}
}
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Spoiler-free help that describes the controls actually on screen: no choice labels, endings or rewards. */
function renderPlayHelp(choices,showWaiting,tapMode){
 const text=document.getElementById('playHelpText'),jump=document.getElementById('jumpToChoice');if(!text)return;
 const current=scenes[state.current];let message;
 if(state.completed&&!current.continues)message='This journey has reached an ending. The actions below the last scene let you look back on it, download the route, or begin a different life.';
 else if(state.completed)message='This chapter has ended. Continue below the last scene to carry your choices into the next chapter.';
 else{
  const count=choices.length+(showWaiting?1:0);
  message=`${count} ${count===1?'choice waits':'choices wait'} below the latest scene. Use Tab to reach one and Enter or Space to take it; on touch, tap it.`;
  if(choices.some(c=>c.hold))message+=tapMode?' Spell choices take one tap while tap-to-cast is on.':' Spell choices are held for 0.7 seconds on touch or mouse; Enter or Space also works, and tap-to-cast is in the reader row.';
  if(state.choices.length===0)message+=' Undo last choice can take back a step at any time.';
 }
 text.textContent=message;if(jump)jump.textContent=state.completed?'Go to the ending actions':'Go to the current choice';
}
/* Opt-in spoiler preview: two sample runs replayed in memory. Nothing is rendered until the reader asks, and nothing is saved. */
function openSamplePreview(){
 const toggle=document.getElementById('samplePreviewToggle'),panel=document.getElementById('samplePreviewPanel');if(!toggle||!panel)return;
 toggle.setAttribute('aria-expanded','true');panel.hidden=false;document.getElementById('samplePreviewTitle')?.focus({preventScroll:true});
}
function closeSamplePreview(){
 const toggle=document.getElementById('samplePreviewToggle'),panel=document.getElementById('samplePreviewPanel');if(!toggle||!panel)return;
 document.getElementById('sampleComparison')?.replaceChildren();
 const show=document.getElementById('sampleShow');if(show)show.hidden=false;
 panel.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.focus({preventScroll:true});
}
function showSampleSpoilers(){
 const host=document.getElementById('sampleComparison');if(!host)return;
 const sample=sampleComparison();
 if(!sample){host.textContent='The sample could not be replayed, so nothing is shown.';return;}
 renderRouteComparison(host,sample.runs[0],sample.runs[1],{labels:{a:'Sample A',b:'Sample B'},headingId:'sampleComparisonTitle',file:'necroscroll-sample-comparison.txt'});
 const show=document.getElementById('sampleShow');if(show)show.hidden=true;
 const heading=document.getElementById('sampleComparisonTitle');if(heading){heading.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'});heading.focus({preventScroll:true});}
}
function focusCurrentChoice(){
 const target=buttons.querySelector('button:not([hidden])');if(!target)return;
 target.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'center'});target.focus({preventScroll:true});
}
function earnedRunIndex(){const record=runRecord(state);return record?journal.runs.findIndex(run=>run.id===runId(state)):-1;}
/** Reveal the already-earned letter and keepsake for this exact ending, then move focus to them. Read-only. */
function openEarnedKeepsake(){
 const index=earnedRunIndex();if(index<0)return toast('This ending is not in the journal on this device.');
 const details=document.getElementById('endingJournal');if(details)details.open=true;
 const letter=document.querySelector(`#lettersList .letter-read[aria-controls="letter-card-${index}"]`);
 const keep=document.querySelector(`#journalRuns .keepsake-open[aria-controls="keepsake-${index}"]`);
 if(letter&&letter.getAttribute('aria-expanded')!=='true')letter.click();
 if(keep&&keep.getAttribute('aria-expanded')!=='true')keep.click();
 const target=keep||letter;if(!target)return;
 target.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'});target.focus({preventScroll:true});
}
function downloadRoute(){
 try{download(`necroscroll-route-${state.choices.length}-choices.txt`,routeTranscript(state),'text/plain');}
 catch{toast('The route could not be verified, so no transcript was made.');}
}
function preloadUpcoming(){const current=scenes[state.current];for(const c of (current.choices||[])){const sc=scenes[c.next];if(sc&&sc.image!==undefined){const img=new Image();img.src=`assets/chapter${sc.chapter===1?1:2}-${sc.image}.png`;}}}
function makeChoice(id){const next=choose(state,id);if(next===state)return toast('This path is not available.');state=next;playCue(id==='continue'?'chapterOpen':'pageTurn');render(true);const heading=story.querySelector('article:last-child h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
function goToLatestScene(){const target=story.lastElementChild;if(!target)return;target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});const heading=target.querySelector('h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
function setupChoices(){for(const btn of buttons.querySelectorAll('[data-choice]')){
  const id=btn.dataset.choice,hold=btn.dataset.hold==='true';if(!hold){btn.addEventListener('click',()=>makeChoice(id));continue;}
  let timer=null,triggered=false;const clear=()=>{if(timer!==null)clearTimeout(timer);timer=null;btn.classList.remove('holding');};
  btn.addEventListener('pointerdown',e=>{if(e.button!==0||e.isPrimary===false)return;if(document.querySelector('#tapCasting').checked)return;triggered=false;btn.classList.add('holding');timer=setTimeout(()=>{timer=null;triggered=true;makeChoice(id);},700);});
  for(const event of ['pointerup','pointercancel','pointerleave'])btn.addEventListener(event,clear);
  btn.addEventListener('click',e=>{if(triggered){triggered=false;return;}if(document.querySelector('#tapCasting').checked||e.detail===0){clear();makeChoice(id);}else toast('Press and hold the spell, or enable tap-to-cast.');});
 }
}
function reset(){
 const hasChoices=state.choices.length>0;
 if(hasChoices&&!confirm('Replace this journey with a fresh start? Your current journey will be replaced. Export a backup first if you want to keep it.'))return;
 if(hasChoices&&!save(key,initial())){toast('Storage unavailable. Export a backup to keep this journey before restarting.');return;}
 const previous=structuredClone(state);
 undoable('New journey started',()=>{state=previous;render(true);});
 state=initial();testimonySeen.registrar=false;testimonySeen.bellkeeper=false;transition(()=>render());window.scrollTo({top:0,behavior:'auto'});
}
document.getElementById('bookmarkHere').addEventListener('click',()=>{const before=validBookmarks(bookmarks,state).length;bookmarks=addBookmark(bookmarks,state);save('necroscroll.bookmarks.v1',bookmarks);renderBookmarks();toast(bookmarks.length>before?'Bookmarked.':'Already bookmarked, or the limit of 8 is reached.');});
document.getElementById('saveNote').addEventListener('click',saveReaderNote);
document.getElementById('cancelNoteEdit').addEventListener('click',()=>{noteFormReset();document.getElementById('noteScene')?.focus({preventScroll:true});});
document.getElementById('exportNotes').addEventListener('click',exportReaderNotes);
document.getElementById('noteScene').addEventListener('change',event=>{
 const scene=event.target.value,existing=readerNotes.find(note=>note.scene===scene),text=document.getElementById('noteText'),count=document.getElementById('noteCount'),saveButton=document.getElementById('saveNote'),cancel=document.getElementById('cancelNoteEdit');
 noteEditing=existing?scene:null;
 if(text){text.value=existing?existing.text:'';text.removeAttribute('aria-invalid');}
 if(count)count.textContent=(existing?existing.text.length:0)+' / '+MAX_NOTE_CHARS;
 if(saveButton)saveButton.textContent=existing?'Save changes':'Save note';
 if(cancel)cancel.hidden=!existing;
});
document.getElementById('noteText').addEventListener('input',event=>{event.target.removeAttribute('aria-invalid');const count=document.getElementById('noteCount');if(count)count.textContent=event.target.value.length+' / '+MAX_NOTE_CHARS;});
document.getElementById('startReading').addEventListener('click',goToLatestScene);
document.getElementById('jumpToChoice').addEventListener('click',focusCurrentChoice);
document.getElementById('samplePreviewToggle').addEventListener('click',()=>document.getElementById('samplePreviewToggle').getAttribute('aria-expanded')==='true'?closeSamplePreview():openSamplePreview());
document.getElementById('sampleShow').addEventListener('click',showSampleSpoilers);
document.getElementById('sampleClose').addEventListener('click',closeSamplePreview);
document.getElementById('samplePreviewPanel').addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();closeSamplePreview();}});
document.getElementById('routeTranscript').addEventListener('click',downloadRoute);
document.getElementById('restart').addEventListener('click',reset);
const hasSavedProgress=()=>{
 if(state.choices.length>0||bookmarks.length>0||journal.runs.length>0)return true;
 try{
  const savedJourney=JSON.parse(localStorage.getItem(BACKUP_KEYS.journey)||'null');
  if(Array.isArray(savedJourney?.choices)&&savedJourney.choices.length>0)return true;
  const savedBookmarks=JSON.parse(localStorage.getItem(BACKUP_KEYS.bookmarks)||'null');
  if(Array.isArray(savedBookmarks)&&savedBookmarks.length>0)return true;
  const savedJournal=JSON.parse(localStorage.getItem(BACKUP_KEYS.journal)||'null');
  if(Array.isArray(savedJournal?.runs)&&savedJournal.runs.length>0)return true;
 }catch{return true;}
 return false;
};
document.getElementById('export').addEventListener('click',()=>{try{const backup=createBackup({state,bookmarks,journal});if(backupSize(backup)>MAX_BACKUP_BYTES)return toast('Backup is too large to export safely.');download('necroscroll-reader-backup.json',backup);}catch{toast('Backup could not be created.');}});
document.getElementById('verifyJourney').addEventListener('click',()=>{try{const replayed=replayChoices(state.choices);const verified=JSON.stringify(replayed)===JSON.stringify(state);toast(verified?'Journey replay verified: '+state.choices.length+' choices reproduce this exact story state.':'Replay mismatch: the visible journey differs from the recorded choices.');}catch(error){toast('Journey verification failed: '+error.message);}});
render();

document.getElementById('rewind').addEventListener('click',()=>{state=rewind(state);render(true);});
for(const id of ['tapCasting','readingMode'])document.getElementById(id).addEventListener('change',()=>{
  const reading=document.getElementById('readingMode').checked;
  document.body.classList.toggle('reading-mode',reading);
  persistReaderPrefs();
  if(id==='tapCasting')render();
});
document.getElementById('fontDown').addEventListener('click',()=>{readerScale=Math.max(0.9,Math.round((readerScale-0.1)*10)/10);persistReaderPrefs();});
document.getElementById('fontUp').addEventListener('click',()=>{readerScale=Math.min(1.5,Math.round((readerScale+0.1)*10)/10);persistReaderPrefs();});
document.getElementById('importJourney').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>MAX_BACKUP_BYTES)throw new Error('Backup is larger than 1 MB.');
  let raw;try{raw=JSON.parse(await file.text());}catch{throw new Error('The file is not valid JSON.');}
  const parsed=parseBackup(raw);if(!parsed.ok)throw new Error(parsed.error);
  if(hasSavedProgress()){
   const message=parsed.kind==='backup'?'Replace this journey, its bookmarks and ending journal with the backup? Export your current data first if you need it.':'Replace this journey with the legacy journey? Your bookmarks and ending journal will stay as they are.';
   if(!confirm(message)){toast('Restore cancelled. Your current journey is unchanged.');return;}
  }
  const restored=restoreBackup(localStorage,parsed);if(!restored.ok)throw new Error(restored.error);
  state=restored.journey;
  if(restored.kind==='backup'){bookmarks=restored.bookmarks;journal=restored.journal;journalNotice='';}
  suppressJournalRecord=true;try{render(true);}finally{suppressJournalRecord=false;}
  toast(restored.kind==='backup'?'Backup restored: journey, bookmarks and journal.':'Legacy journey restored. Bookmarks and journal were left unchanged.');
 }catch(error){toast('Restore rejected: '+error.message);}
 finally{e.target.value='';}
});
document.getElementById('testDeduction').addEventListener('click',()=>{
 const result=deductionFor(state,deduction.interpretation,deduction.pins);deductionMessage=deductionResponse(result);
 if(result.ok&&state.current==='c3_underside'&&state.registrarFreed!==true){const next=choose(state,'releaseRegistrar');if(next!==state){const previous=structuredClone(state);state=next;undoable('The Registrar’s name was entered',()=>{state=previous;render(true);});playCue('chapterOpen');render(true);const heading=story.querySelector('article:last-child h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}return;}}
 renderDeduction();
});
for(const [id,key] of [['journalRunA','a'],['journalRunB','b']]){const el=document.getElementById(id);if(el)el.addEventListener('change',event=>{journalSelection[key]=event.target.value;renderJournal();});}

/* Candlelight: a vignette follows the pointer; its radius shrinks as soul-light falls (see polish.css). */
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){addEventListener('pointermove',e=>{document.body.style.setProperty('--mx',e.clientX+'px');document.body.style.setProperty('--my',e.clientY+'px');},{passive:true});}

/* The interface forgets: once the memory is given, its name is struck from the story text and the ledger.
   The price card that names it is kept, because it is the moment of sacrifice. Reclaiming restores the text on the next render. */
{const RX=/the smell of his childhood kitchen/ig;
 const forget=()=>{if(document.body.dataset.haunt!=='given')return;
  for(const root of document.querySelectorAll('#story,#ledger,#memoryLedgerBody')){
   const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),hits=[];
   while(w.nextNode()){const n=w.currentNode;if(n.parentElement.closest('.memory-card,.forgotten'))continue;RX.lastIndex=0;if(RX.test(n.nodeValue))hits.push(n);}
   for(const n of hits){const f=document.createDocumentFragment();let last=0;RX.lastIndex=0;let m;
    while((m=RX.exec(n.nodeValue))){f.append(n.nodeValue.slice(last,m.index));const s=document.createElement('span');s.className='forgotten';s.setAttribute('role','img');s.setAttribute('aria-label','a memory that was given away');s.textContent='\u2592\u2592\u2592\u2592\u2592\u2592\u2592\u2592';f.append(s);last=m.index+m[0].length;}
    f.append(n.nodeValue.slice(last));n.replaceWith(f);}}};
 const obs=new MutationObserver(forget);for(const id of ['story','ledger','memoryLedgerBody']){const el=document.getElementById(id);if(el)obs.observe(el,{childList:true,subtree:true,characterData:true});}
 new MutationObserver(forget).observe(document.body,{attributes:true,attributeFilter:['data-haunt']});forget();}

/* Sound follows the interface state. Cues play only on a change of state (never on load), and respect the Sound toggle. */
{let prevHaunt=null,prevLight=null;
 const cue=()=>{const h=document.body.dataset.haunt,l=document.body.dataset.light;
  if(prevHaunt!==null&&h!==prevHaunt){if(h==='given')playCue('memoryGone');else if(h==='reclaimed')playCue('memoryReturn');}
  if(prevLight!==null&&l!==prevLight&&l==='low')playCue('lightLow');
  prevHaunt=h;prevLight=l;};
 new MutationObserver(cue).observe(document.body,{attributes:true,attributeFilter:['data-haunt','data-light']});}
