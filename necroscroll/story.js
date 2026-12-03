/** First three chapters: original fiction and branching logic. No external LLM calls. */
export const scenes={
 arrival:{number:'01',image:1,eyebrow:'THE CITY THAT WOULD NOT DIE',title:'The Last Bell',text:'The kingdom of Orris had buried its dead beneath the bridge of saints. For three hundred years, its bells rang only for births. Tonight, the largest bell rang thirteen times. Silas Vale heard his mother’s voice in the final note. She had been dead since he was seven.',quote:'The dead do not return for nothing.',choices:[{id:'enter',label:'Climb toward the cathedral',next:'threshold'},{id:'hear',label:'Follow the strange lament',next:'omen'}]},
 omen:{number:'02',image:2,eyebrow:'AN OMEN, NOT AN ENEMY',title:'The Woman Who Warned',text:'A figure stood among the gravestones, her face hidden by a silver veil. She did not attack. Her lament named people who had not yet died. When she said Silas, the chapel windows stopped trembling. The voice in the bell grew quiet enough for him to hear its warning.',quote:'"The first life you raise will remember what you do to it."',choices:[{id:'listen',label:'Remember the warning',next:'riddle',effect:{omen:true}},{id:'hurry',label:'Keep moving',next:'threshold'}]},
 threshold:{number:'03',image:2,eyebrow:'THE CHAPEL OF SEVEN LOCKS',title:'A Gate Made of Names',text:'At the cathedral steps, the stone gates were covered in names. The first belonged to the architect. The last belonged to Silas, though the carving looked older than the kingdom. Under a broken statue lay an ancient book: seven stories and a question at the end of each.',quote:'To open a door, someone must decide what it protects.',choices:[{id:'study',label:'Read the book of riddles',next:'riddle'},{id:'descend',label:'Touch the grave-sigil',next:'casting'}]},
 riddle:{number:'04',image:3,eyebrow:'INSPIRED BY VETALA RIDDLE-TALES',title:'The Question of the Maker',text:'A voice from the book asked: "A maker gives a creature breath, then flees when it calls him father. Who holds the greater debt: the being who was brought to life, or the one who gave it life?" The pages would not turn until Silas answered. The silence made the question feel less like a test than a verdict.',quote:'A riddle is a door with no handle.',choices:[{id:'maker',label:'The maker bears responsibility',next:'casting',effect:{truth:true}},{id:'creature',label:'The creature must earn its place',next:'casting',effect:{truth:false}}]},
 casting:{number:'05',image:3,eyebrow:'TOUCH THE SIGIL',title:'What Will You Wake?',text:'The stones beneath Silas’s boots warmed like skin. He could feel two spells coiled around the dead: a vow that would raise a guardian, and a shadow that would let him slip unseen into the crypt. Either would cost soul-light. Only the vow demanded a memory in return.',quote:'You cannot borrow a life without being changed.',choices:[{id:'raise',label:'Hold to raise the fallen guardian',next:'guardian',hold:true,effect:{energy:-1,memories:-1,summon:true}},{id:'phase',label:'Hold to enter the shadow passage',next:'passage',hold:true,effect:{energy:-1,phase:true}}]},
 guardian:{number:'06',image:4,eyebrow:'THE FIRST NECROMANCY',title:'The Knight Who Kneels',text:'Bone did not burst from the ground. It rose carefully, as though afraid to wake the sleeping world. The knight touched its empty chest, bowed, and waited. Silas remembered the smell of his childhood kitchen. A moment later the memory vanished, leaving the knowledge that something precious had been taken.',quote:'"Tell me what you remember," Silas said. "Not what I command."',choices:[{id:'offer',label:'Promise the knight a choice',next:'oath',effect:{mercy:true}},{id:'order',label:'Demand obedience',next:'oath',effect:{mercy:false}}]},
 oath:{number:'07',image:5,eyebrow:'A CHOICE, NOT AN UPGRADE',title:'The Oath of Ash',text:'The knight carried the name Ada etched into the inside of its vambrace. She had guarded the cathedral while living; in death, she had guarded it without rest. She asked Silas for one thing: not strength or treasure, but permission to stop when the gate opened.',quote:'A summoned soldier is still someone who once had a life.',choices:[{id:'grant',label:'Grant Ada her freedom at the gate',next:'gate',effect:{freedom:true}},{id:'deny',label:'Keep the guardian bound',next:'gate',effect:{freedom:false}}]},
 passage:{number:'06',image:5,eyebrow:'THE SHADOW ROAD',title:'A Door Without Hinges',text:'Silas slid into the wall’s shadow and emerged behind the gate. The world was quiet, and nothing followed him. This was the clean way, the clever way. Yet beside the gate he found a small empty helmet, with a faded name scratched into the metal. Someone else had tried to find freedom here.',quote:'No debt was paid. That did not mean none was owed.',choices:[{id:'inspect',label:'Read the name on the helmet',next:'gate',effect:{seenName:true}},{id:'pass',label:'Leave the helmet undisturbed',next:'gate'}]},
 gate:{number:'08',image:5,eyebrow:'THE LAST DECISION',title:'A Crown Beneath the Gate',text:'Under the cathedral stood the old king’s throne. Its crown was made from the rings of nine imprisoned spirits. A whisper offered Silas a simple bargain: bind the dead and rule the city, or break the crown and let the gate forget his name. The bell above was waiting for a final answer.',quote:'Power is easy. What it costs is the story.',choices:[{id:'release',label:'Shatter the crown and free the dead',next:'ending_release'},{id:'bind',label:'Take the crown and command them',next:'ending_regent'},{id:'listen',label:'Listen for the hidden third answer',next:'ending_truth'}]},
 ending_release:{number:'09',image:6,eyebrow:'ENDING / THE KEEPER',title:'A Name Freely Given',text:'Silas broke the crown. The sound was not a scream but a door opening. If Ada stood beside him, she laid down her sword and walked toward the dawn. The cathedral’s bells rang once, gently, for every name that could finally be spoken aloud. Silas left without a throne, but he left with his own voice.',quote:'Some kingdoms are saved by the people who refuse to rule them.',ending:'The Keeper of Names',continues:true,choices:[{id:'continue',label:'Continue to Chapter Two',next:'c2_return'}]},
 ending_regent:{number:'09',image:6,eyebrow:'ENDING / THE REGENT',title:'A Crown That Remembers',text:'The crown accepted Silas as if it had known him all his life. Every silent grave answered the command he whispered, and the city woke beneath a sky that did not lighten. His army could not leave him. That was the first warning. The second came when he tried to remember his mother’s face and found only a throne.',quote:'He had conquered death. It was the living he had lost.',ending:'The Night Regent',continues:true,choices:[{id:'continue',label:'Continue to Chapter Two',next:'c2_return'}]},
 ending_truth:{number:'09',image:6,eyebrow:'ENDING / THE THIRD ANSWER',title:'The Bell That Listened',text:'Silas knelt before the crown and spoke the name carved into the small helmet. The throne did not know what to do with a question. The whisper had promised two choices, but the book had warned him that every maker owed an answer. The dead chose for themselves. At dawn, the cathedral became a place where no one was forced to stay.',quote:'The door was never locked from the outside.',ending:'The Unwritten Oath',continues:true,choices:[{id:'continue',label:'Continue to Chapter Two',next:'c2_return'}]},
 c2_return:{number:'10',image:1,chapter:2,eyebrow:'CHAPTER TWO · THE LEDGER OF ORRIS',title:'The Bell Rings Again',text:'By noon the bell was ringing again. Not thirteen times. Once, for each name Silas had spoken, and then once more for a name he had not. A thin figure in a clerk’s grey coat crossed the bridge of saints carrying a ledger as tall as a door. He did not look like an enemy. He looked like someone who had come to collect.',quote:'Every miracle is entered somewhere.',choices:[{id:'meet',label:'Meet the clerk on the bridge',next:'c2_registrar'},{id:'avoid',label:'Slip into the cathedral archive first',next:'c2_archive',effect:{ahead:true}}]},
 c2_registrar:{number:'11',image:2,chapter:2,eyebrow:'THE REGISTRAR OF DEBTS',title:'An Itemised Resurrection',text:'The Registrar opened the ledger. Silas’s pages were already written: soul-light spent, a memory surrendered, a crown broken or worn. "Nothing here is a punishment," the clerk said. "It is only arithmetic. Orris has remembered its dead for three hundred years by forgetting something else. Today the account comes due."',quote:'"Who pays for a city that refuses to forget?"',choices:[{id:'reclaim',label:'Ask for your lost memory back',next:'c2_archive',req:'summon',effect:{memories:1,energy:-1,reclaimed:true}},{id:'ask',label:'Ask what Orris forgot',next:'c2_archive',effect:{learned:true}},{id:'refuse',label:'Refuse to be audited',next:'c2_archive'}]},
 c2_archive:{number:'12',image:3,chapter:2,eyebrow:'THE ARCHIVE BENEATH THE BELL',title:'Seven Shelves, One Missing',text:'The archive held a page for every voice the bell had ever carried. Six shelves were full. The seventh was empty except for a single sheet in a hand Silas knew: his mother’s. It said she had been the last Keeper before the gate, and that the bell had not been haunted. It had been her way of leaving him a door.',quote:'The dead leave instructions in the shape of their absence.',choices:[{id:'read',label:'Read his mother’s page to the end',next:'c2_choice',effect:{mother:true}},{id:'ada',label:'Look for Ada’s page',next:'c2_choice',req:'summon',effect:{adaPage:true}},{id:'burn',label:'Burn the ledger',next:'c2_choice',effect:{burned:true}}]},
 c2_choice:{number:'13',image:4,chapter:2,eyebrow:'THE FINAL ENTRY',title:'Who Signs For the Dead',text:'The Registrar held out a pen. One signature would close the account: either the city forgot the dead it had raised, or the living agreed to remember them at a cost. A third line stood blank at the bottom of the page, the way a door stands slightly open. The bell above held its note and waited.',quote:'A debt is a promise that someone is still listening.',choices:[{id:'close',label:'Sign to close the account and let Orris forget',next:'c2_end_closed'},{id:'keep',label:'Sign as Keeper and carry the city’s memory',next:'c2_end_keeper'},{id:'forgive',label:'Write the third line: let the dead decide what is owed',next:'c2_end_forgiven',req:'kind'},{id:'margin',label:'Follow the line in your mother’s hand',next:'c2_margin',ghost:true,req:'clue:mothersHand',effect:{margin:true}},{id:'testimony',label:'Leave the line unanswered',next:'c2_testimony',testimony:true}]},
 c2_margin:{number:'12B',image:3,chapter:2,route:true,eyebrow:'THE MARGIN OF THE LEDGER',title:'The Hand Between the Lines',text:'The margin opened like a door. Beneath the Registrar’s columns, Silas’s mother had written a name the ledger had never carried: the Registrar’s own. He had been the first voice the bell ever held, and he had been balancing every account except his.',quote:'A name is a door. Even a collector may walk through it.',choices:[{id:'return',label:'Carry the name back to the account',next:'c2_choice'}]},
 c2_testimony:{number:'13B',image:4,chapter:2,route:true,eyebrow:'THE UNANSWERED LINE',title:'What the Bellkeeper Left',text:'The bellkeeper sets the ledger beneath the bell. One column says DEBT. The other stops after the name. Between them is a space wide enough for a hand. Silas can leave a note there, or carry the silence back to the city.',quote:'A witness is not a signature.',choices:[{id:'witnessNote',label:'Leave a witness note: ‘She said she would return.’',next:'c2_choice',effect:{witness:'note'}},{id:'witnessSilence',label:'Return carrying the silence',next:'c2_choice',effect:{witness:'silence'}}]},
 c2_end_closed:{number:'14',image:5,chapter:2,eyebrow:'ENDING / THE CLOSED ACCOUNT',title:'Nothing Left Owing',text:'Silas signed. The ledger sealed itself like a healed wound. By evening the bell rang for births again and no one in Orris could say why the cathedral felt hollow. Silas could still name everything he had lost. He was the only one left who could.',quote:'Peace can be a kind of forgetting.',ending:'The Closed Account',continues:true,choices:[{id:'continue',label:'Continue to Chapter Three',next:'c3_morning'}]},
 c2_end_keeper:{number:'14',image:6,chapter:2,eyebrow:'ENDING / THE KEEPER’S LEDGER',title:'A City That Remembers',text:'Silas signed his name beside his mother’s. The seventh shelf filled, one page at a time, and the bell learned to ring for the dead without taking anyone’s childhood kitchen. It cost him a quiet life. Orris kept its dead, and for the first time, they were allowed to be kept.',quote:'Remembering is also work.',ending:'The Keeper of the Ledger',continues:true,choices:[{id:'continue',label:'Continue to Chapter Three',next:'c3_morning'}]},
 c2_end_forgiven:{number:'14',image:7,chapter:2,eyebrow:'ENDING / THE THIRD LINE',title:'The Door Left Open',text:'Silas wrote nothing in the blank line. He set down the pen and said that the dead could answer for themselves. The Registrar read the silence, closed the ledger, and for the first time in three hundred years looked unsure of the sum. The bell rang once more, and the archive doors swung open from the inside.',quote:'Some debts are only honored by being released.',ending:'The Open Door',continues:true,choices:[{id:'continue',label:'Continue to Chapter Three',next:'c3_morning'}]},
 c3_morning:{number:'15',image:1,chapter:3,eyebrow:'CHAPTER THREE · THE LIVING DEBT',title:'Three Ways the City Woke',text:'',quote:'The bell had no choice. Neither did Silas.',choices:[{id:'enter',label:'Enter the morning',next:'c3_errand'}]},
 c3_errand:{number:'16',image:2,chapter:3,eyebrow:'THE WEIGHT OF REMEMBERING',title:'What the City Lost',text:'',quote:'Every place carries what was taken from it.',choices:[{id:'listen',label:'Listen to the errand',next:'c3_bargain'}]},
 c3_bargain:{number:'17',image:3,chapter:3,eyebrow:'THE OFFERED SACRIFICE',title:'What Will You Give',text:'Four memories rose before him like candles. He could feel them waiting. Costs one memory.',quote:'A bargain is not a gift. It is an exchange with no way back.',choices:[{id:'offerKitchen',label:'Hold to offer the smell of your childhood kitchen',next:'c3_price',hold:true,effect:{offered:'kitchen',memories:-1}},{id:'offerVoice',label:'Hold to offer your mother’s voice',next:'c3_price',hold:true,effect:{offered:'voice',memories:-1}},{id:'offerBell',label:'Hold to offer the song of the first bell',next:'c3_price',hold:true,effect:{offered:'bell',memories:-1}},{id:'offerFriend',label:'Hold to offer a friend’s laugh',next:'c3_price',hold:true,effect:{offered:'friend',memories:-1}}]},
 c3_price:{number:'18',image:4,chapter:3,eyebrow:'THE COST IS COUNTED',title:'What Is No Longer',text:'',quote:'The bargain took what it was owed.',choices:[{id:'accept',label:'Walk forward',next:'c3_underside'}]},
 c3_underside:{number:'19',image:5,chapter:3,eyebrow:'THE REGISTRAR’S HOUR',title:'The Debt That Cannot Close',text:'',quote:'Even the collectors collect something.',choices:[{id:'challenge',label:'Challenge the Registrar',next:'c3_reckoning'},{id:'listen',label:'Listen to his confession',next:'c3_reckoning',req:'memory:voice'},{id:'submit',label:'Accept the closed account',next:'c3_reckoning'},{id:'releaseRegistrar',label:'Enter the Registrar’s name in his own ledger',next:'c3_release',deduction:'release-registrar',effect:{registrarFreed:true}}]},
 c3_release:{number:'19B',image:5,chapter:3,route:true,eyebrow:'THE COLLECTOR’S RELEASE',title:'The Name Beneath the Question',text:'Silas wrote the Registrar’s name in the empty entry. The clerk did not vanish. He simply stopped being a clerk. For the first time, the ledger held a name that was not a debt, and the bell above them rang a note neither man had heard before.',quote:'The account was never closed. It was answered.',choices:[{id:'return',label:'Return to the reckoning',next:'c3_reckoning'}]},
 c3_reckoning:{number:'20',image:6,chapter:3,eyebrow:'THE FINAL CHOICE',title:'How Orris Will Remember',text:'The Registrar laid his quill across three empty lines. Silas could leave without a name, let the bells speak it, or take the ledger with him. He set a finger on the page. The ink would dry before the next bell.',quote:'Some prices are paid not once, but always.',choices:[{id:'silence',label:'Accept silence and go unnamed',next:'c3_end_silence'},{id:'chorus',label:'Let the city remember you',next:'c3_end_chorus'},{id:'debt',label:'Carry the ledger forward',next:'c3_end_debt'},{id:'waitingName',label:'Read the waiting name',next:'c3_waiting_name',waitingName:true}]},
 c3_waiting_name:{number:'20B',image:6,chapter:3,route:true,eyebrow:'THE NAME THAT WAITED',title:'The Name That Waited',text:'A folded slip waited beneath the bell. The city’s official ledger had left a space beside it. A name written without its owner’s leave became a debt; left unwritten, it remained a life. Silas could speak it, or leave it for the voice that owned it.',quote:'A name is not a debt until someone writes it down.',choices:[{id:'speakName',label:'Speak the name aloud',next:'c3_reckoning',effect:{unclaimedName:'spoken'}},{id:'leaveName',label:'Leave it for its owner',next:'c3_reckoning',effect:{unclaimedName:'left'}}]},
 c3_end_silence:{number:'21',image:7,chapter:3,eyebrow:'ENDING / THE SILENT PRICE',title:'Peace Without Memory',text:'',quote:'The bell rang once. Then it did not ring again.',ending:'The Silent Price'},
 c3_end_chorus:{number:'21',image:7,chapter:3,eyebrow:'ENDING / THE LIVING CHORUS',title:'Named Among the Dead',text:'',quote:'The dead speak your name now, and the living listen.',ending:'The Living Chorus'},
 c3_end_debt:{number:'21',image:7,chapter:3,eyebrow:'ENDING / THE LEDGER’S HEIR',title:'The City That Chooses',text:'',quote:'You became the bridge. The dead and the living walk across you now.',ending:'The Ledger’s Heir'}
};
export const initial=()=>({current:'arrival',visited:['arrival'],choices:[],energy:3,memories:3,omen:false,truth:null,summon:false,phase:false,mercy:null,freedom:null,seenName:false,ch1:null,ch2:null,offered:null,ahead:false,reclaimed:false,learned:false,mother:false,adaPage:false,burned:false,completed:false,margin:false,registrarFreed:false,witness:null,unclaimedName:null});
export const hasChoice=(s,id)=>!!scenes[s.current]?.choices?.some(c=>c.id===id);
/** Clues are derived only from replayed choices and flags, never trusted from saved UI state. */
export const CLUES={
 mothersHand:{id:'mothersHand',title:'The Keeper’s hand',detail:'A line in the ledger matches the hand on your mother’s page.',earned:s=>s.mother===true},
 registrarName:{id:'registrarName',title:'The name in the margin',detail:'The Registrar was the first voice the bell ever held.',earned:s=>s.margin===true},
 blankEntry:{id:'blankEntry',title:'The page with one name',detail:'The Registrar’s own page has no debts, only a crossed-out question.',earned:s=>Array.isArray(s.visited)&&s.visited.includes('c3_underside')},
 witnessNote:{id:'witnessNote',title:'The unanswered witness',detail:'A note left in the last space: she said she would return.',earned:s=>s.witness==='note'}
};
export const INTERPRETATIONS=[
 {id:'release',title:'The Registrar is the last unpaid name.'},
 {id:'city',title:'Orris must keep paying until the ledger balances.'},
 {id:'burn',title:'The ledger should be burned, and the dead with it.'}
];
export const DEDUCTIONS=[{id:'release-registrar',interpretation:'release',scene:'c3_underside',choice:'releaseRegistrar',requires:['mothersHand','registrarName']}];
/** Second readings appear only in scenes already visited and only when an earned clue supports them. */
export const GHOST_INKS={
 c2_choice:{clue:'mothersHand',choice:'margin',title:'The hand beneath the ink',text:'A second line rises through the Registrar’s columns. It is your mother’s hand: “The account was never his. It was mine.”'}
};
/** Two earned accounts of the same line. Neither is available until the reader has returned from the margin. */
export const TESTIMONIES={
 registrar:{id:'registrar',label:'The Registrar’s entry',text:'The Registrar writes: “Ada Venn. One debt, unpaid.” His quill does not lift.'},
 bellkeeper:{id:'bellkeeper',label:'The bellkeeper’s memory',text:'The bellkeeper reads the same name. “Ada Venn. One debt—” She stops. “She said she would come back. The last space is not ours to fill.”'}
};
export const hasClue=(state,id)=>!!CLUES[id]?.earned(state);
export function earnedClues(state){return Object.values(CLUES).filter(clue=>clue.earned(state)).map(({id,title,detail})=>({id,title,detail}));}
/** The optional second layer requires the original margin route, its return, and a second earned account. */
export function testimoniesEarned(state){
 const returned=(state.choices||[]).some(choice=>choice.from==='c2_margin'&&choice.id==='return');
 return state.margin===true&&returned&&hasClue(state,'mothersHand')&&hasClue(state,'registrarName')&&(state.learned===true||state.truth===true);
}
export function testimonyFor(id,state){
 if(id!=='c2_choice'||!Array.isArray(state?.visited)||!state.visited.includes(id))return null;
 const returned=(state.choices||[]).some(choice=>choice.from==='c2_margin'&&choice.id==='return');
 if(!returned)return null;
 const registrar=hasClue(state,'registrarName')?TESTIMONIES.registrar:null;
 const bellkeeper=(state.learned===true||state.truth===true)?TESTIMONIES.bellkeeper:null;
 if(!registrar&&!bellkeeper)return null;
 return {registrar,bellkeeper,ready:testimoniesEarned(state)&&state.witness==null,used:state.witness!=null,outcome:state.witness||null};
}
export function ghostInkFor(id,state){
 const ghost=GHOST_INKS[id];
 if(!ghost||!Array.isArray(state?.visited)||!state.visited.includes(id)||!hasClue(state,ghost.clue))return null;
 const option=scenes[id]?.choices?.find(choice=>choice.id===ghost.choice);
 if(!option)return null;
 return {...ghost,used:state.margin===true,available:available(state,option)};
}
/** Validate a board attempt against clues the current replay actually earned. Unknown or unearned pins are ignored. */
export function deductionFor(state,interpretation,evidence){
 const earned=new Set(earnedClues(state).map(clue=>clue.id));
 const pins=[...new Set((Array.isArray(evidence)?evidence.slice(0,32):[]).filter(id=>typeof id==='string'&&earned.has(id)))];
 const rule=DEDUCTIONS[0];
 if(!pins.length)return {ok:false,reason:'empty',pins};
 const exact=pins.length===rule.requires.length&&rule.requires.every(id=>pins.includes(id));
 if(exact&&interpretation===rule.interpretation)return {ok:true,reason:'ok',rule,pins};
 if(exact)return {ok:false,reason:'interpretation',pins};
 return {ok:false,reason:'evidence',pins};
}
const DEDUCTION_RESPONSES={empty:'The Registrar waits. “A conclusion without evidence is only a guess.”',evidence:'The ink will not settle. “These lines do not belong to the same account.”',interpretation:'The Registrar shakes his head. “The evidence is right. The meaning is not.”'};
export function deductionResponse(result){return result?.ok?'The Registrar opens the ledger. “At last, an account that answers itself.”':DEDUCTION_RESPONSES[result?.reason]||DEDUCTION_RESPONSES.evidence;}
/** Choice requirements: gated options are hidden and rejected on replay. */
export function available(state,option){
 if(state.current==='gate'&&option.id==='listen')return state.truth===true||state.seenName;
 if(option.id==='margin'&&state.margin===true)return false;
 if(option.id==='releaseRegistrar'&&state.registrarFreed===true)return false;
 if(option.testimony)return state.witness==null&&testimoniesEarned(state);
 if((option.id==='witnessNote'||option.id==='witnessSilence')&&state.witness!=null)return false;
 if(option.waitingName)return (state.witness==='note'||state.registrarFreed===true)&&state.unclaimedName==null;
 if((option.id==='speakName'||option.id==='leaveName')&&state.unclaimedName!=null)return false;
 if(option.req==='summon')return state.summon===true;
 if(option.req==='kind')return state.mother===true||state.truth===true||state.seenName===true||(state.summon&&state.mercy===true&&state.freedom===true);
 if(option.req?.startsWith('clue:'))return hasClue(state,option.req.substring(5));
 if(option.deduction){const rule=DEDUCTIONS.find(d=>d.choice===option.id);return !!rule&&rule.requires.every(id=>hasClue(state,id));}
 if(option.req==='memory:voice')return state.offered==='voice';
 if(option.req?.startsWith('memory:'))return state.offered===option.req.substring(7);
 if(/^offer/.test(option.id)&&state.memories<1)return false;
 // Kitchen memory is unavailable if it was sacrificed and not reclaimed
 if(option.id==='offerKitchen'&&state.summon===true&&state.reclaimed!==true)return false;
 return true;
}
export function choose(state,id){const scene=scenes[state.current],option=scene?.choices?.find(c=>c.id===id);if(!option)return state;
 if(state.completed&&!scene.continues)return state;
 if(!available(state,option))return state;
 const s=structuredClone(state);
 if(option.effect){for(const [key,value] of Object.entries(option.effect)){if(typeof value==='number'&&key!=='truth')s[key]+=value;else s[key]=value;}}
 if(s.memories<0||s.energy<0)return state;
 if(scene.continues&&state.completed){if(scene.chapter!==2)s.ch1=state.current;s.completed=false;}
 // Record chapter 2 ending when transitioning to chapter 3
 if(state.current?.startsWith('c2_end_')&&scenes[option.next]?.chapter===3){s.ch2=state.current;}
 s.choices.push({from:state.current,id,label:option.label,to:option.next});s.current=option.next;s.visited.push(option.next);s.completed=!!scenes[s.current]?.ending;return s;
}
/** Saved choices are evidence; saved counters and flags are not trusted. */
export function replayChoices(choices) {
  if (!Array.isArray(choices) || choices.length > 50) throw new Error('Invalid journey.');
  let state = initial();
  for (const item of choices) {
    if (!item || typeof item.id !== 'string' || item.from !== state.current) throw new Error('Broken journey sequence.');
    const next = choose(state, item.id);
    if (next === state || (item.to && item.to !== next.current)) throw new Error('Unavailable story choice.');
    state = next;
  }
  return state;
}
export function validateSaved(raw) {
  try {
    if (!raw || typeof raw !== 'object') return initial();
    const state = replayChoices(raw.choices);
    return state.current === raw.current ? state : initial();
  } catch { return initial(); }
}
export function rewind(state) { return replayChoices(state.choices.slice(0, -1)); }
const registrarCoda=state=>state.registrarFreed?' Behind him, the Registrar wrote his own name at last.':'';
const WAITING_CODAS={
 c3_end_silence:{spoken:' In the silence, the spoken name is the only sound.',left:' In the silence, the name waits without being spent.'},
 c3_end_chorus:{spoken:' The chorus makes room for the spoken name.',left:' The chorus leaves one voice unclaimed.'},
 c3_end_debt:{spoken:' The ledger records the name at last, and closes.',left:' The ledger carries an empty space that no hand can close.'}
};
const waitingCoda=(id,state)=>WAITING_CODAS[id]?.[state.unclaimedName]||'';
export function sceneText(id, state) {
  if (id === 'c2_return') {
    const open = state.ch1 === 'ending_regent' ? 'The crown sat heavy on the city, and the dead who served it did not look up.' : state.ch1 === 'ending_truth' ? 'The cathedral doors stood open and the dead came and went as they pleased.' : state.summon ? 'Ada’s empty vambrace lay by the gate, the name inside it dull now.' : 'Without a throne to rule from, the city simply waited to see what Silas would do.';
    return `${open} ` + scenes.c2_return.text;
  }
  if (id === 'ending_release') {
    const guardian = state.summon ? (state.freedom && state.mercy ? 'Ada set down her sword. This time, nobody commanded her to walk toward the dawn.' : 'Ada set down her sword. Before she left, she looked at Silas once. Freedom did not erase the memory of a chain.') : 'An empty suit of armor settled beside the gate. Silas had never heard its owner speak, but the name inside it no longer glowed.';
    return `Silas broke the crown. The sound was not a scream but a door opening. ${guardian} The bells rang once for every name that could finally be spoken aloud. Silas left without a throne, but he left with his own voice.`;
  }
  if (id === 'ending_truth') {
    const clue = state.seenName ? 'Silas spoke the name carved into the abandoned helmet.' : state.summon ? 'Silas asked Ada what she wanted. Not what the crown commanded. Not what he needed.' : 'Silas repeated the book’s question: what did a maker owe the life he had created?';
    return `${clue} The throne did not know what to do with a question. Its whisper had promised only two choices. Silas refused both. One by one, the dead answered for themselves. At dawn, the cathedral became a place where no one was forced to stay.`;
  }
  if (id === 'c3_morning') {
    const prefix = state.ch2 === 'c2_end_closed' ? 'The city had forgotten. It happened in the night, quick and clean as a knife through silk. Silas alone remembered the bell ringing thirteen times.' : state.ch2 === 'c2_end_keeper' ? 'Silas kept the ledger. The seventh shelf was filling with new pages every morning, the handwriting changing as the dead learned to write about themselves.' : state.ch2 === 'c2_end_forgiven' ? 'The archive doors stood open. The dead came and went, petitioning and testifying, their voices layering like bells. Silas had become the keeper not of their silence, but of their right to speak.' : 'The bell had rung through the night, and now the city was quiet in a way that felt like holding breath.';
    return prefix + ' ' + scenes.c3_morning.text;
  }
  if (id === 'c3_errand') {
    const task = state.ch2 === 'c2_end_closed' ? 'He could not say how he knew, but the city was searching for something it no longer remembered. That was his errand: to find what Orris had lost.' : state.ch2 === 'c2_end_keeper' ? 'The Registrar returned with a question that cut between the lines of the ledger. A page went missing from the seventh shelf, and with it, a name.' : state.ch2 === 'c2_end_forgiven' ? 'A dead petitioner stood at the archive doors. She had come to settle a debt, but could not decide if it was hers to pay or if the city owed it to her.' : 'The errand was not spoken aloud. It simply waited at the edge of the morning.';
    return task + ' ' + scenes.c3_errand.text;
  }
  if (id === 'c3_bargain') {
    return scenes.c3_bargain.text;
  }
  if (id === 'c3_price') {
    const memory = state.offered;
    const memoryLabel = memory === 'kitchen' ? 'childhood kitchen smell' : memory === 'voice' ? 'mother\'s voice' : memory === 'bell' ? 'bell\'s song' : memory === 'friend' ? 'friend\'s laugh' : '(unknown)';
    const echo = memory === 'kitchen' ? 'The smell of bread and smoke vanished like it had been drawn through his lungs and offered to the air.' : memory === 'voice' ? 'He had stopped hearing her voice the moment he began to speak for the city. Now he could not remember it at all.' : memory === 'bell' ? 'The first time he had reached for the bell’s rope, before all of this, the rope had seemed to sing. Now he could not recall that song.' : memory === 'friend' ? 'The laugh was gone. He knew the friend’s face, the friend’s name, but the sound of their laughter had been given away and would not return.' : 'The bargain took what it was owed. The world shifted slightly, as if one of the cathedral’s stones had been removed.';
    // Prepend cost accessibility info for screen readers before the narrative
    const a11yCost = `Bargain cost: one memory (${memoryLabel}) has been given. `;
    return a11yCost + echo + ' ' + scenes.c3_price.text;
  }
  if (id === 'c3_underside') {
    const registrar = state.offered === 'voice' ? 'The Registrar appeared in the archival shadow, and when he spoke, his voice was thin and desperate. He had come not to collect, but to confess.' : 'The Registrar opened his ledger to a page that bore only one name. His own. And the entry was blank—no debts recorded, no price written, only a question mark that had been crossed out and rewritten a hundred times.';
    return registrar + ' ' + scenes.c3_underside.text;
  }
  if (id === 'c3_reckoning') {
    return scenes.c3_reckoning.text;
  }
  if (id === 'c3_end_silence') {
    const path = state.ch2 === 'c2_end_closed' ? 'Silas signed the account closed a second time. The ledger became dust. The bell hung silent. Orris had forgotten twice now, and the forgetting was complete.' : state.ch2 === 'c2_end_keeper' ? 'Silas closed the ledger and sealed the archive. The seventh shelf fell dark. The dead would no longer be named or remembered; the price was too high.' : state.ch2 === 'c2_end_forgiven' ? 'Silas shut the doors. The dead returned to their graves. The bargain was paid in silence. No one would know what he had given, or what he had taken away.' : 'The bell rang once. Then it did not ring again.';
    return path + ' ' + scenes.c3_end_silence.text + registrarCoda(state) + waitingCoda('c3_end_silence',state);
  }
  if (id === 'c3_end_chorus') {
    const path = state.ch2 === 'c2_end_closed' ? 'The city’s forgetting broke like glass. Every name the bell had carried came back at once—the dead spoke through the city’s streets, and Silas was named among them, the one who remembered for everyone else.' : state.ch2 === 'c2_end_keeper' ? 'The ledger fell open of its own accord. Every page, every name, every voice rose as one chorus. And among them, Silas heard his own name called by the dead he had honored.' : state.ch2 === 'c2_end_forgiven' ? 'The doors burst open. The dead filled the streets with their voices, naming and being named. Silas stood at the center of that chorus, and they named him as the bridge between the two worlds.' : 'The dead speak your name now, and the living listen.';
    return path + ' ' + scenes.c3_end_chorus.text + registrarCoda(state) + waitingCoda('c3_end_chorus',state);
  }
  if (id === 'c3_end_debt') {
    const path = state.ch2 === 'c2_end_closed' ? 'The ledger reformed itself in Silas’s hands. The city had forgotten, but the forgetting had to be recorded. He became the keeper of absences—a walking archive of everything Orris had chosen to lose.' : state.ch2 === 'c2_end_keeper' ? 'Silas took the ledger forward. The seventh shelf became the eighth, the ninth, spreading through the city like roots. He was no longer the Keeper. He was the ledger itself, and the city grew around him.' : state.ch2 === 'c2_end_forgiven' ? 'The archive opened into something larger—not just a building, but a living space where the dead and the living could speak to each other. Silas became the threshold. The bridge. The place where the two worlds touched.' : 'You became the bridge. The dead and the living walk across you now.';
    return path + ' ' + scenes.c3_end_debt.text + registrarCoda(state) + waitingCoda('c3_end_debt',state);
  }
  return scenes[id]?.text || '';
}

export function endingFor(state){
 if(!state.completed)return null;
 const registrarEnding=state.registrarFreed?' The Registrar’s own name is entered, and the account can close.':'';
 if(state.current==='c2_end_closed')return {title:'The Closed Account',detail:'You let Orris forget. Peace came at the price of memory.'};
 if(state.current==='c2_end_keeper')return {title:'The Keeper of the Ledger',detail:'You took on the city’s memory so the dead could be kept without taking from the living.'};
 if(state.current==='c2_end_forgiven')return {title:'The Open Door',detail:'You left the third line blank and trusted the dead to decide. Your earlier choices made that possible.'};
 if(state.current==='ending_release'&&state.summon&&state.freedom&&state.mercy)return {title:'The Keeper of Names',detail:'You honored Ada’s wish. The guardian was freed by choice, not simply by magic.'};
 if(state.current==='ending_release'&&state.summon)return {title:'Mercy After Command',detail:'The crown is broken, but the guardian remembers how you treated her before granting freedom.'};
 if(state.current==='ending_release')return {title:'The Quiet Road',detail:'You freed the city without raising the guardian; another path through the same world.'};
 if(state.current==='ending_regent')return {title:'The Night Regent',detail:'Every bound soul increases your power, and costs you the chance to be trusted.'};
 if(state.current==='ending_truth')return {title:'The Unwritten Oath',detail:'Your earlier clue unlocked the secret third choice.'};
 if(state.current==='c3_end_silence')return {title:'The Silent Price',detail:'The bargain was paid in silence. ' + (state.offered ? `You offered the ${state.offered} and paid the price.` : '') + registrarEnding};
 if(state.current==='c3_end_chorus')return {title:'The Living Chorus',detail:'The dead speak your name now. ' + (state.offered ? `You sacrificed the ${state.offered} and became their voice.` : '') + registrarEnding};
 if(state.current==='c3_end_debt')return {title:'The Ledger’s Heir',detail:'You became the bridge between worlds. ' + (state.offered ? `The price was the ${state.offered}, and the payment was eternal.` : '') + registrarEnding};
 return null;
}

/** The one memory the guardian spell costs, named so the story can remember what it lost. Derived from the choices, so saves and imports stay replay-safe. */
export const KITCHEN='The smell of his childhood kitchen';
export const kitchenStatus=state=>state.offered==='kitchen'?'given':state.summon?(state.reclaimed?'reclaimed':'given'):'kept';
export const OFFERED={kitchen:{name:KITCHEN,detail:'The smell of bread and smoke, offered to close the account.'},voice:{name:'The sound of his mother’s voice',detail:'Her voice, offered to close the account.'},bell:{name:'The song of the first bell',detail:'The first bell’s song, offered to close the account.'},friend:{name:'A friend’s laugh',detail:'A friend’s laugh, offered to close the account.'}};
/** The Chapter Three bargain offer in the choice record (offerKitchen/Voice/Bell/Friend), not the guardian's 'offer'. */
const bargainOffer=state=>(state.choices||[]).find(c=>/^offer[A-Z]/.test(c.id));
export function journeyRecap(state){return (state.choices||[]).map((choice,index)=>({step:index+1,scene:scenes[choice.from]?.title||choice.from,choice:choice.label,destination:scenes[choice.to]?.title||choice.to}));}
export function memoryLedger(state){const status=kitchenStatus(state),history=[{status:'kept',label:'Memory retained',scene:'Before the first spell',detail:'Silas begins with the smell of his childhood kitchen.'}];const sacrifice=state.choices.find(choice=>choice.id==='raise'),reclaim=state.choices.find(choice=>choice.id==='reclaim');if(sacrifice)history.push({status:'given',label:'Memory sacrificed',scene:sacrifice.from,detail:'The guardian was raised. The memory is not silently refunded.'});if(reclaim)history.push({status:'reclaimed',label:'Memory reclaimed',scene:reclaim.from,detail:'The memory returns, and later narration reflects the change.'});const offer=bargainOffer(state);const offeredEntry=state.offered&&state.offered!=='kitchen'&&OFFERED[state.offered]?[{name:OFFERED[state.offered].name,status:'given',label:'Offered in the bargain',consequence:'The bargain took what it was owed. The counter, this ledger and the narration all keep the loss.',history:[{status:'given',label:'Memory offered',scene:offer?scenes[offer.from]?.title||offer.from:'What Will You Give',detail:OFFERED[state.offered].detail}]}]:[];if(state.offered==='kitchen'&&OFFERED.kitchen)history.push({status:'given',label:'Memory offered',scene:offer?scenes[offer.from]?.title||offer.from:'What Will You Give',detail:OFFERED.kitchen.detail});return [{name:KITCHEN,status,label:status==='kept'?'Retained':state.offered==='kitchen'?'Offered in the bargain':status==='given'?'Sacrificed':'Reclaimed',consequence:state.offered==='kitchen'?'The bargain took what it was owed. The counter, this ledger and the narration all keep the loss.':status==='kept'?'The memory remains available to shape what Silas notices and remembers.':status==='given'?'The guardian was raised at this cost. Later scenes may echo the absence; the story does not silently refund it.':'The memory has returned, and later narration reflects that change.',history},...offeredEntry];}
const ECHOES={
 oath:{given:'Silas reached for the kitchen again. There was a doorway, and behind it nothing at all.'},
 gate:{given:'He tried to remember the bread and smoke that used to wait for him at home. He could name them. He could no longer smell them.',kept:'Under the cold, he could still smell bread and smoke from his childhood kitchen. He had not known what that was worth until now.'},
 c2_return:{given:'The morning smelled of rain and stone. He looked for the old kitchen in it and found only a blank place where it should be.',kept:'The morning smelled of rain, and under it, faintly, of bread and smoke. He still had that.'},
 c2_registrar:{given:'He knew which line in the ledger was his. It was the one he could not feel.'},
 c2_archive:{given:'Nothing in the archive smelled of anything he knew.',kept:'The archive smelled of dust. Silas missed his kitchen, and was glad he still could.',reclaimed:'Bread and smoke came back all at once. Silas sat on the archive floor and let them.'},
 c2_choice:{reclaimed:'He was whole in one small way, and it made the choice harder, not easier.'}
};
/** A short authored line that shows the memory ledger's effect on the prose. Returns '' when the scene has none for this state. */
export function memoryEcho(id,state){return ECHOES[id]?.[kitchenStatus(state)]||'';}

/** Where the memory card appears in the reading scroll, derived only from the choice record,
 * so saves, imports and replays render the same evidence. 'sacrifice' marks the scene the raising
 * produced, 'reclaim' the scene the return produced, 'absence' the later scenes that echo the loss. */
export function memoryCardFor(id,state){
 const sacrifice=(state.choices||[]).find(c=>c.id==='raise'),reclaim=(state.choices||[]).find(c=>c.id==='reclaim'),offer=bargainOffer(state);
 if(offer&&id===offer.to&&state.offered&&OFFERED[state.offered]){
  // The bargain's price is read from the actual choice effect, and the remaining count
  // is replayed to the moment of the price scene, so reloads and rewinds stay truthful.
  const option=scenes[offer.from]?.choices?.find(c=>c.id===offer.id),spent=option?.effect?.memories;
  const cost=typeof spent==='number'&&spent<0?-spent:0;
  const atPrice=replayChoices(state.choices.slice(0,state.choices.indexOf(offer)+1));
  return {status:'given',role:'sacrifice',name:OFFERED[state.offered].name,price:{cost,remaining:atPrice.memories}};
 }
 if(sacrifice&&id===sacrifice.to)return {status:'given',role:'sacrifice',name:KITCHEN};
 if(reclaim&&id===reclaim.to)return {status:'reclaimed',role:'reclaim',name:KITCHEN};
 if(kitchenStatus(state)==='given'&&ECHOES[id]?.given)return {status:'given',role:'absence',name:KITCHEN};
 return null;
}
/** Scenes whose narration names a memory. If that memory was given away, the index entry fades. Verified against scene text. */
export const MEMORY_SCENES={kitchen:['guardian','c2_end_keeper'],voice:['c2_archive','c3_underside']};
export function memoryGiven(state,key){return key==='kitchen'?kitchenStatus(state)==='given':state.offered===key;}
/** Index of visited scenes; entries tied to a given memory are marked faded, never silently removed. */
export function chapterIndex(state){
  const faded=new Map();
  for(const [mem,ids] of Object.entries(MEMORY_SCENES))if(memoryGiven(state,mem))for(const id of ids)faded.set(id,mem);
  return state.visited.filter((id,i)=>state.visited.indexOf(id)===i).map(id=>({id,number:scenes[id].number,title:scenes[id].title,faded:faded.has(id),memory:faded.get(id)||null}));
}
/** Bookmarks are positions on the current journey (step count plus the scene reached), never stored game state. */
export const MAX_BOOKMARKS=8;
const sceneAtStep=(state,step)=>step===0?'arrival':state.choices[step-1]?.to;
export function validBookmarks(list,state){
 const seen=new Set();
 return (Array.isArray(list)?list:[]).filter(b=>b&&Number.isInteger(b.step)&&b.step>=0&&b.step<=state.choices.length&&b.scene===sceneAtStep(state,b.step)&&!seen.has(b.step)&&seen.add(b.step)).slice(0,MAX_BOOKMARKS).map(b=>({step:b.step,scene:b.scene}));
}
export function addBookmark(list,state){
 const ok=validBookmarks(list,state),step=state.choices.length;
 if(ok.some(b=>b.step===step)||ok.length>=MAX_BOOKMARKS)return ok;
 return [...ok,{step,scene:state.current}].sort((a,b)=>a.step-b.step);
}
export function removeBookmark(list,step){return (Array.isArray(list)?list:[]).filter(b=>b&&b.step!==step);}
/** Bookmarks tied to a given-away memory lose their title but still work. */
export function bookmarkView(list,state){
 const faded=new Map(chapterIndex(state).filter(e=>e.faded).map(e=>[e.id,e.memory]));
 return validBookmarks(list,state).map(b=>({step:b.step,scene:b.scene,number:scenes[b.scene].number,title:faded.has(b.scene)?null:scenes[b.scene].title,faded:faded.has(b.scene),memory:faded.get(b.scene)||null}));
}
export function returnToBookmark(state,b){
 if(!validBookmarks([b],state).length)return state;
 return replayChoices(state.choices.slice(0,b.step));
}

/** The Unwritten Roads: spoiler-safe branch exploration. For every choice already recorded,
 * list the other options that were actually available at that moment. Only scenes the reader
 * has already visited are named; no future scene title, text or ending is revealed. The
 * alternatives are recomputed by replaying the recorded prefix, so requirements (clues,
 * resources, memories already given) are exactly the ones the reader faced. */
export function unwrittenRoads(state){
 const roads=[],choices=Array.isArray(state?.choices)?state.choices:[];
 let prefix=initial();
 for(let step=0;step<choices.length;step++){
  const record=choices[step],scene=scenes[prefix.current];
  if(!record||!scene||record.from!==prefix.current)break;
  const options=(scene.choices||[]).filter(option=>available(prefix,option));
  if(!options.some(option=>option.id===record.id))break;
  const alternatives=options.filter(option=>option.id!==record.id&&!option.deduction&&!option.testimony&&!option.waitingName).map(option=>({id:option.id,label:option.label,hold:!!option.hold}));
  if(alternatives.length)roads.push({step,scene:prefix.current,number:scene.number,chapter:scene.chapter||1,title:scene.title,chosen:record.label,alternatives});
  const next=choose(prefix,record.id);
  if(next===prefix)break;
  prefix=next;
 }
 return roads;
}
/** Take a different road at a recorded crossroads. The prefix is replayed from the choices,
 * the alternative must have been available then, and the later path is intentionally replaced.
 * Invalid steps, the same choice, or an unavailable alternative return the identical state. */
export function takeRoad(state,step,id){
 const choices=Array.isArray(state?.choices)?state.choices:[];
 if(!Number.isInteger(step)||step<0||step>=choices.length||typeof id!=='string')return state;
 const record=choices[step];
 if(!record||record.id===id)return state;
 let before;
 try{before=replayChoices(choices.slice(0,step));}catch{return state;}
 if(before.current!==record.from)return state;
 const option=scenes[before.current]?.choices?.find(choice=>choice.id===id);
 if(!option||!available(before,option))return state;
 const next=choose(before,id);
 return next===before?state:next;
}

/** Every ending the story can reach, in reading order. A test walks all reachable states to keep this list exact. */
export const ENDING_SLOTS=[
 {chapter:1,title:'The Keeper of Names'},{chapter:1,title:'Mercy After Command'},{chapter:1,title:'The Quiet Road'},{chapter:1,title:'The Night Regent'},{chapter:1,title:'The Unwritten Oath'},
 {chapter:2,title:'The Closed Account'},{chapter:2,title:'The Keeper of the Ledger'},{chapter:2,title:'The Open Door'},
 {chapter:3,title:'The Silent Price'},{chapter:3,title:'The Living Chorus'},{chapter:3,title:'The Ledger’s Heir'}];
/** Shelf view: found endings show their title, the rest stay hidden behind their chapter. Unknown or repeated saved titles are ignored. */
export function endingShelfView(found){
 const have=new Set((Array.isArray(found)?found:[]).filter(t=>typeof t==='string'));
 const slots=ENDING_SLOTS.map(s=>have.has(s.title)?{chapter:s.chapter,title:s.title,found:true}:{chapter:s.chapter,title:null,found:false});
 return {found:slots.filter(s=>s.found).length,total:slots.length,slots};
}

/** Cross-run ending journal. Records are verified by replaying their choices, so edited
 * storage cannot invent visited scenes, clues or endings. */
export const JOURNAL_VERSION=1,MAX_JOURNAL_RUNS=50;
export function runId(state){
 const ending=endingFor(state);
 return state.choices.map(c=>`${c.from}>${c.id}>${c.to}`).join('|')+'@'+state.current+'@'+(ending?.title||'');
}
export function runRecord(state,now=Date.now()){
 const ending=endingFor(state);
 if(!state.completed||!ending||scenes[state.current]?.continues)return null;
 const date=new Date(now);
 return {id:runId(state),endedAt:Number.isNaN(date.getTime())?null:date.toISOString(),choices:state.choices.map(c=>({from:c.from,id:c.id,label:c.label,to:c.to}))};
}
function normalizeRun(item){
 try{
  if(!item||typeof item!=='object'||typeof item.id!=='string'||!Array.isArray(item.choices)||item.choices.length>50)return null;
  const state=replayChoices(item.choices);
  if(!state.completed||scenes[state.current]?.continues)return null;
  const ending=endingFor(state);if(!ending)return null;
  const id=runId(state);if(id!==item.id)return null;
  const endedAt=typeof item.endedAt==='string'&&!Number.isNaN(Date.parse(item.endedAt))?item.endedAt:null;
  return {id,endedAt,ending:ending.title,chapter:scenes[state.current]?.chapter||1,scene:state.current,steps:state.choices.length,choices:state.choices.map(c=>({from:c.from,id:c.id,label:c.label,to:c.to})),visited:[...new Set(state.visited)],clues:earnedClues(state).map(c=>c.id)};
 }catch{return null;}
}
export function journalView(raw){
 if(raw==null)return {version:JOURNAL_VERSION,runs:[],recovered:false,truncated:false};
 if(typeof raw!=='object'||raw.version!==JOURNAL_VERSION||!Array.isArray(raw.runs))return {version:JOURNAL_VERSION,runs:[],recovered:true,truncated:false};
 const truncated=raw.runs.length>MAX_JOURNAL_RUNS,items=truncated?raw.runs.slice(-MAX_JOURNAL_RUNS):raw.runs;
 let recovered=false;const seen=new Set(),runs=[];
 for(const item of items){const run=normalizeRun(item);if(!run||seen.has(run.id)){recovered=true;continue;}seen.add(run.id);runs.push(run);}
 return {version:JOURNAL_VERSION,runs,recovered,truncated};
}
export function compareRuns(a,b){
 if(!a||!b)return null;
 const aScenes=new Set(a.visited),bScenes=new Set(b.visited),aClues=new Set(a.clues),bClues=new Set(b.clues);
 return {sameEnding:a.ending===b.ending,sharedScenes:a.visited.filter(id=>bScenes.has(id)),onlyA:a.visited.filter(id=>!bScenes.has(id)),onlyB:b.visited.filter(id=>!aScenes.has(id)),sharedClues:a.clues.filter(id=>bClues.has(id)),cluesOnlyA:a.clues.filter(id=>!bClues.has(id)),cluesOnlyB:b.clues.filter(id=>!aClues.has(id))};
}
