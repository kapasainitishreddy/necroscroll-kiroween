import {undoable,transition} from '../shared/product-ui/interactions.js';
import {scenes,initial,choose,available,validateSaved,endingFor,rewind,sceneText,replayChoices,memoryEcho,kitchenStatus,KITCHEN,memoryLedger,journeyRecap,memoryCardFor,chapterIndex,addBookmark,removeBookmark,bookmarkView,returnToBookmark,validBookmarks,endingShelfView,unwrittenRoads,takeRoad} from './story.js';
import {load,save,escapeHtml,download,toast} from '../shared/common.js';
import {registerCues,playCue,installAudioToggle} from '../shared/audio-cues.js';
registerCues({pageTurn:'assets/audio/page-turn.ogg',chapterOpen:'assets/audio/chapter-open.ogg',memoryGone:'assets/audio/memory-gone.ogg',lightLow:'assets/audio/light-low.ogg',memoryReturn:'assets/audio/memory-return.ogg'});
installAudioToggle();
const key='kiroween.necroscroll.chapter1.v1';let state=validateSaved(load(key,initial()));
const story=document.getElementById('story'),buttons=document.getElementById('currentChoice');
let shelf=load('necroscroll.endings.v1',[]);if(!Array.isArray(shelf))shelf=[];shelf=shelf.filter(x=>typeof x==='string');
const prefs=load('necroscroll.prefs.v1',{})||{};document.getElementById('tapCasting').checked=prefs.tap===true;document.getElementById('readingMode').checked=prefs.reading===true;document.body.classList.toggle('reading-mode',prefs.reading===true);let readerScale=Number.isFinite(Number(prefs.scale))?Math.max(0.9,Math.min(1.5,Number(prefs.scale))):1;document.body.style.setProperty('--reader-scale',String(readerScale));
let bookmarks=load('necroscroll.bookmarks.v1',[]);if(!Array.isArray(bookmarks))bookmarks=[];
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
   button.textContent=(alt.hold?'Hold instead: ':'Take the road: ')+alt.label;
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
function sceneHtml(id,index){const sc=scenes[id],last=index===state.visited.length-1;return `<article id="scene-${index}" class="scene ${sc.ending?'outcome':''}"><img loading="${index===0?'eager':'lazy'}" class="scene-image" alt="Original illustrated scene: ${escapeHtml(sc.title)}" src="assets/chapter${sc.chapter===1?1:2}-${sc.image}.png"><div class="scene-content"><span class="scene-number">${escapeHtml(sc.eyebrow)} · ${index+1}</span><h2>${escapeHtml(sc.title)}</h2><p>${escapeHtml(sceneText(id,state))}</p>${memoryEcho(id,state)?`<p class="echo">${escapeHtml(memoryEcho(id,state))}</p>`:''}<blockquote>${escapeHtml(sc.quote)}</blockquote>${memoryCardHtml(id)}</div></article>`;}
function memoryCardHtml(id){const mc=memoryCardFor(id,state);if(!mc)return '';
 if(mc.role==='absence')return `<div class="memory-card absence" role="note"><span class="mc-icon" aria-hidden="true">◇</span><span>${escapeHtml(mc.name)}: given to the guardian. The story remembers the absence.</span></div>`;
 return `<div class="memory-card ${mc.status}" role="note"><div class="mc-label">${mc.role==='sacrifice'?'THE PRICE':'RETURNED'}</div><div class="mc-name">${escapeHtml(mc.name)}</div><div class="mc-status">${mc.status==='given'?'This memory is gone. Later scenes will echo what is missing; the story does not silently refund it.':'The memory has returned, and later scenes reflect the change.'}</div></div>`;}
function render(scroll=false){story.innerHTML=state.visited.map(sceneHtml).join('');document.body.dataset.haunt=kitchenStatus(state);document.body.dataset.light=state.energy<=1?'low':'ok';document.getElementById('energy').textContent=`✦ Soul-light ${state.energy}`;document.getElementById('memories').textContent=`◇ Memories ${state.memories}`;{const k=kitchenStatus(state),el=document.getElementById('ledger');el.className='ledger '+k;el.textContent=k==='kept'?`${KITCHEN}: still yours.`:k==='given'?`${KITCHEN}: given to the guardian.`:`${KITCHEN}: reclaimed.`;const ledgerBody=document.getElementById('memoryLedgerBody');if(ledgerBody)ledgerBody.innerHTML=memoryLedger(state).map(item=>`<dl><dt>Memory</dt><dd>${escapeHtml(item.name)}</dd><dt>Status</dt><dd>${escapeHtml(item.label)}</dd><dt>Consequence</dt><dd>${escapeHtml(item.consequence)}</dd></dl><ol class="memory-history">${item.history.map(event=>`<li><strong>${escapeHtml(event.label)}</strong><span>${escapeHtml(event.scene)} · ${escapeHtml(event.detail)}</span></li>`).join('')}</ol>`).join('');}{const ol=document.getElementById('sceneIndexBody');if(ol)ol.innerHTML=chapterIndex(state).map(e=>e.faded?`<li class="faded"><span class="faded-title" aria-hidden="true">${escapeHtml(e.number)} ▒▒▒▒▒▒▒▒</span><span class="sr-only">${escapeHtml(e.number)} Title forgotten</span> <small>faded: ${e.memory==='kitchen'?'the kitchen smell is gone':'her voice is gone'}</small></li>`:`<li>${escapeHtml(e.number)} ${escapeHtml(e.title)}</li>`).join('');}renderBookmarks();document.getElementById('chapterProgress').textContent=state.completed?(scenes[state.current].continues?('Chapter '+(scenes[state.current].chapter===2?'2':'1')+' complete'):'Story complete'):`${scenes[state.current].chapter===2?'Ch. 2 · ':''}Scene ${state.visited.length}`;const recap=journeyRecap(state),recapList=document.getElementById('journeyRecapList');if(recapList)recapList.innerHTML=recap.length?recap.map(item=>`<li><strong>${item.step}. ${escapeHtml(item.scene)}</strong><span>${escapeHtml(item.choice)} → ${escapeHtml(item.destination)}</span></li>`).join(''):'<li>Your choices will appear here as the story unfolds.</li>';document.getElementById('journeyRecapCount').textContent=recap.length+' choice'+(recap.length===1?'':'s');const roads=unwrittenRoads(state);renderRoads(roads);document.getElementById('fontSizeValue').textContent=Math.round(readerScale*100)+'%';
 const current=scenes[state.current];const ending=endingFor(state);const availableChoices=(current.choices||[]).filter(c=>available(state,c));buttons.innerHTML=state.completed?`<div class="endcard"><span class="choice-eyebrow">ENDING UNLOCKED</span><h2>${escapeHtml(ending.title)}</h2><p>${escapeHtml(ending.detail)} Your path is saved in this browser. Replay to discover other possible endings, or export your decisions as a JSON file.</p>${current.continues?`<button class="btn" data-choice="continue" data-hold="false">Continue to Chapter ${scenes[state.current].chapter===2?'Three':'Two'} →</button> `:''}<button class="btn" id="playAgain">Begin a different life ↶</button>${roads.length?'<button class="btn ghost" id="exploreRoads" type="button">Explore the roads not taken</button>':''}</div>`:`<div class="choice-eyebrow">YOUR STORY · CHOOSE THE NEXT TURN</div><h2>What will Silas do?</h2><div class="choice-list">${availableChoices.map(c=>`<button type="button" class="choice" data-choice="${escapeHtml(c.id)}" data-hold="${!!c.hold}">${escapeHtml(c.label)} ${c.hold?'<span class="hold-tip">HOLD 0.7s</span>':''}<span class="progress"></span></button>`).join('')}</div><div class="choice-notice">${availableChoices.some(c=>c.hold)?'Hold a spell to activate it, or enable tap-to-cast for accessibility.':'Every choice changes your journey; try replaying to find another ending.'}</div>`;
 if(state.completed){buttons.querySelector('#playAgain').addEventListener('click',reset);const cont=buttons.querySelector('[data-choice=continue]');if(cont)cont.addEventListener('click',()=>makeChoice('continue'));const explore=buttons.querySelector('#exploreRoads');if(explore)explore.addEventListener('click',()=>{const el=document.getElementById('unwrittenRoads');if(!el)return;el.open=true;el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});el.querySelector('summary')?.focus({preventScroll:true});});}else setupChoices();if(!save(key,state))toast('Storage unavailable. Export your journey to keep it.');
 document.getElementById('rewind').disabled=state.choices.length===0;
 if(ending&&!shelf.includes(ending.title)){shelf.push(ending.title);save('necroscroll.endings.v1',shelf);}
 {const view=endingShelfView(shelf),host=document.getElementById('endingShelf');const head=document.createElement('span');head.className='shelf-count';head.textContent=view.found?('Endings found: '+view.found+' of '+view.total):'Your ending collection begins with your first completed journey.';const ul=document.createElement('ul');ul.className='shelf-slots';ul.setAttribute('aria-label','Ending shelf');for(const slot of view.slots){const li=document.createElement('li');li.className=slot.found?'found':'hidden';li.textContent=slot.found?slot.title:('▒▒▒▒▒▒ Chapter '+slot.chapter+' ending');ul.append(li);}host.replaceChildren(head,ul);}
 preloadUpcoming();
 if(scroll){requestAnimationFrame(()=>{const target=story.lastElementChild;target?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});});}
}
function preloadUpcoming(){const current=scenes[state.current];for(const c of (current.choices||[])){const sc=scenes[c.next];if(sc&&sc.image!==undefined){const img=new Image();img.src=`assets/chapter${sc.chapter===1?1:2}-${sc.image}.png`;}}}
function makeChoice(id){const next=choose(state,id);if(next===state)return toast('This path is not available.');state=next;playCue(id==='continue'?'chapterOpen':'pageTurn');render(true);const heading=story.querySelector('article:last-child h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
function setupChoices(){for(const btn of buttons.querySelectorAll('[data-choice]')){
  const id=btn.dataset.choice,hold=btn.dataset.hold==='true';if(!hold){btn.addEventListener('click',()=>makeChoice(id));continue;}
  let timer=null,triggered=false;const clear=()=>{if(timer!==null)clearTimeout(timer);timer=null;btn.classList.remove('holding');};
  btn.addEventListener('pointerdown',e=>{if(e.button!==0||e.isPrimary===false)return;if(document.querySelector('#tapCasting').checked)return;triggered=false;btn.classList.add('holding');timer=setTimeout(()=>{timer=null;triggered=true;makeChoice(id);},700);});
  for(const event of ['pointerup','pointercancel','pointerleave'])btn.addEventListener(event,clear);
  btn.addEventListener('click',e=>{if(triggered){triggered=false;return;}if(document.querySelector('#tapCasting').checked||e.detail===0){clear();makeChoice(id);}else toast('Press and hold the spell, or enable tap-to-cast.');});
 }
}
function reset(){const previous=structuredClone(state);undoable('New journey started',()=>{state=previous;render(true);});state=initial();transition(()=>render());window.scrollTo({top:0,behavior:'auto'});}
document.getElementById('bookmarkHere').addEventListener('click',()=>{const before=validBookmarks(bookmarks,state).length;bookmarks=addBookmark(bookmarks,state);save('necroscroll.bookmarks.v1',bookmarks);renderBookmarks();toast(bookmarks.length>before?'Bookmarked.':'Already bookmarked, or the limit of 8 is reached.');});
document.getElementById('restart').addEventListener('click',reset);
document.getElementById('export').addEventListener('click',()=>download('necroscroll-the-last-bell-journey.json',{...state,ending:endingFor(state)||null}));
document.getElementById('verifyJourney').addEventListener('click',()=>{try{const replayed=replayChoices(state.choices);const verified=JSON.stringify(replayed)===JSON.stringify(state);toast(verified?'Journey replay verified: '+state.choices.length+' choices reproduce this exact story state.':'Replay mismatch: the visible journey differs from the recorded choices.');}catch(error){toast('Journey verification failed: '+error.message);}});
render();

document.getElementById('rewind').addEventListener('click',()=>{state=rewind(state);render(true);});
for(const id of ['tapCasting','readingMode'])document.getElementById(id).addEventListener('change',()=>{
  const reading=document.getElementById('readingMode').checked;
  document.body.classList.toggle('reading-mode',reading);
  persistReaderPrefs();
});
document.getElementById('fontDown').addEventListener('click',()=>{readerScale=Math.max(0.9,Math.round((readerScale-0.1)*10)/10);persistReaderPrefs();});
document.getElementById('fontUp').addEventListener('click',()=>{readerScale=Math.min(1.5,Math.round((readerScale+0.1)*10)/10);persistReaderPrefs();});
document.getElementById('importJourney').addEventListener('change',async e=>{
  try{const file=e.target.files[0];if(!file)return;if(file.size>100000)throw new Error('Maximum journey size is 100 KB.');const raw=JSON.parse(await file.text());const verified=replayChoices(raw.choices);if(raw.current!==verified.current)throw new Error('Journey scene does not match its choices.');const previous=structuredClone(state);undoable('Journey imported',()=>{state=previous;render(true);});state=verified;render(true);toast('Journey restored from verified choices.');}
  catch(error){toast('Import rejected: '+error.message);}finally{e.target.value='';}
});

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
