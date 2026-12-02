import test from 'node:test';import assert from 'node:assert/strict';import {initial,choose,endingFor} from '../necroscroll/story.js';
test('choices affect resources and ending',()=>{let s=initial();for(const id of ['enter','study','maker','raise','offer','grant','release'])s=choose(s,id);assert.equal(endingFor(s).title,'The Keeper of Names');assert.equal(s.memories,2);});

import {replayChoices,available,scenes} from '../necroscroll/story.js';
test('chapter two continues from any chapter one ending with carried state',()=>{
  const ch1=['enter','study','maker','raise','offer','grant','release'];
  let s=initial();for(const id of ch1)s=choose(s,id);
  assert.equal(s.completed,true);
  s=choose(s,'continue');assert.equal(s.current,'c2_return');assert.equal(s.completed,false);assert.equal(s.ch1,'ending_release');
  for(const id of ['meet','reclaim','read','forgive'])s=choose(s,id);
  assert.equal(s.current,'c2_end_forgiven');assert.equal(endingFor(s).title,'The Open Door');assert.equal(s.memories,3);assert.equal(s.energy,1);
  assert.equal(replayChoices(s.choices).current,'c2_end_forgiven','full two-chapter journey replays from choices alone');
});
test('chapter two gates: no memory to reclaim without a summon; ch2 endings are all reachable',()=>{
  let s=initial();for(const id of ['enter','descend','phase','pass','bind'])s=choose(s,id);
  assert.equal(s.current,'ending_regent');s=choose(s,'continue');s=choose(s,'meet');
  assert.equal(choose(s,'reclaim'),s,'reclaim needs a prior summon');
  s=choose(s,'refuse');s=choose(s,'burn');assert.equal(s.mother,false);
  assert.equal(choose(s,'forgive'),s,'third line needs earlier care or the mother page');
  assert.equal(choose(s,'close').current,'c2_end_closed');assert.equal(choose(s,'keep').current,'c2_end_keeper');
  const ends=Object.keys(scenes).filter(k=>k.startsWith('c2_end_'));assert.equal(ends.length,3);
  assert.equal(choose(choose(s,'close'),'continue').current,'c3_morning','chapter two endings continue into chapter three');
});

import fs from 'node:fs';
test('every scene has a shipped illustration for its chapter',()=>{
  for(const [id,sc] of Object.entries(scenes)){
    const f=new URL(`../necroscroll/assets/chapter${sc.chapter===1?1:2}-${sc.image}.png`,import.meta.url);
    assert.ok(fs.existsSync(f)&&fs.statSync(f).size>10000,id+' art missing');
  }
  const c2=Object.values(scenes).filter(x=>x.chapter===2&&!x.route);assert.equal(new Set(c2.map(x=>x.image)).size,c2.length,'chapter two scenes each have distinct art');
});
import {memoryEcho,kitchenStatus,scenes as _sc} from '../necroscroll/story.js';
test('the spent memory is named, shown in prose, and reclaiming it changes the prose',()=>{
  let s=initial();for(const id of ['enter','study','maker','raise'])s=choose(s,id);
  assert.equal(kitchenStatus2(s),'given');
  const s2=choose(s,'offer');assert.ok(memoryEcho('oath',s2).includes('nothing at all'));
  assert.equal(kitchenStatus(initial()),'kept');
  assert.equal(memoryEcho('c2_archive',{summon:true,reclaimed:true}).startsWith('Bread and smoke'),true);
  assert.equal(memoryEcho('arrival',s),'');
  for(const id of Object.keys(_sc))for(const st of ['given','kept','reclaimed']){const e=memoryEcho(id,{summon:st!=='kept',reclaimed:st==='reclaimed'});assert.equal(typeof e,'string');}
});

import {memoryLedger} from '../necroscroll/story.js';
test('memory ledger reports retained, sacrificed and reclaimed states without guessing',()=>{
 let state=initial();
 assert.deepEqual(memoryLedger(state).map(x=>[x.name,x.status]),[['The smell of his childhood kitchen','kept']]);
 assert.deepEqual(memoryLedger(state)[0].history.map(x=>x.status),['kept']);
 for(const id of ['enter','study','maker','raise'])state=choose(state,id);
 assert.equal(memoryLedger(state)[0].status,'given');
 assert.deepEqual(memoryLedger(state)[0].history.map(x=>x.status),['kept','given']);
 assert.match(memoryLedger(state)[0].consequence,/not silently refund/);
 state=choose(state,'offer');state=choose(state,'grant');state=choose(state,'release');state=choose(state,'continue');
 for(const id of ['meet','reclaim'])state=choose(state,id);
 assert.equal(memoryLedger(state)[0].status,'reclaimed');
 assert.deepEqual(memoryLedger(state)[0].history.map(x=>x.status),['kept','given','reclaimed']);
 assert.match(memoryLedger(state)[0].consequence,/returned/);
});

import {journeyRecap} from '../necroscroll/story.js';
test('journey recap is derived from the validated choices and contains no unvisited branches',()=>{
 let state=initial();for(const id of ['enter','study','maker','raise'])state=choose(state,id);
 const recap=journeyRecap(state);
 assert.equal(recap.length,4);
 assert.equal(recap[0].scene,'The Last Bell');
 assert.equal(recap[0].destination,'A Gate Made of Names');
 assert.equal(recap[3].choice,'Hold to raise the fallen guardian');
 assert.equal(recap.some(item=>item.destination==='The Woman Who Warned'),false);
});

test('a bounded reachable-state walk replays exactly and real paths reach all nine endings',()=>{
 const stateKey=s=>JSON.stringify([s.current,s.energy,s.memories,s.omen,s.truth,s.summon,s.phase,s.mercy,s.freedom,s.seenName,s.ch1,s.ch2,s.offered,s.ahead,s.reclaimed,s.learned,s.mother,s.adaPage,s.burned,s.completed,s.margin,s.registrarFreed]);
 const MAX_STATES=10000,queue=[initial()],seen=new Set();let transitions=0;
 while(queue.length){
  if(seen.size>=MAX_STATES)break;
  const state=queue.shift(),key=stateKey(state);
  if(seen.has(key))continue;seen.add(key);
  if(state.choices.length>=50)continue;
  for(const option of scenes[state.current]?.choices||[]){
   if(!available(state,option))continue;
   const next=choose(state,option.id);
   if(next===state)continue;
   assert.deepEqual(replayChoices(next.choices),next,'replay mismatch after '+option.id+' from '+state.current);
   transitions++;queue.push(next);
  }
 }
 const paths=[
  ['enter','study','maker','raise','offer','grant','release'],
  ['enter','descend','phase','pass','bind'],
  ['enter','study','maker','raise','offer','grant','listen'],
  ['enter','descend','phase','pass','bind','continue','meet','ask','burn','close'],
  ['enter','descend','phase','pass','bind','continue','meet','ask','burn','keep'],
  ['enter','study','maker','raise','offer','grant','release','continue','meet','ask','read','forgive'],
  ['enter','study','maker','raise','offer','grant','release','continue','meet','ask','read','forgive','continue','enter','listen','offerVoice','accept','challenge','silence'],
  ['enter','study','maker','raise','offer','grant','release','continue','meet','ask','read','forgive','continue','enter','listen','offerVoice','accept','challenge','chorus'],
  ['enter','study','maker','raise','offer','grant','release','continue','meet','ask','read','forgive','continue','enter','listen','offerVoice','accept','challenge','debt']
 ];
 const endings=new Set();
 for(const path of paths){
  let state=initial();
  for(const id of path){const next=choose(state,id);assert.notEqual(next,state,'path blocked at '+id+' from '+state.current);state=next;}
  assert.equal(state.completed,true,'path did not end: '+path.join(','));
  assert.deepEqual(replayChoices(state.choices),state,'path replay mismatch: '+path.join(','));
  endings.add(state.current);
 }
 assert.equal(endings.size,9);
 assert.deepEqual([...endings].sort(),['c2_end_closed','c2_end_forgiven','c2_end_keeper','c3_end_chorus','c3_end_debt','c3_end_silence','ending_regent','ending_release','ending_truth']);
 assert.ok(seen.size>1000);
 assert.ok(transitions>5000);
 assert.ok(seen.size<=MAX_STATES);
});

import {memoryCardFor} from '../necroscroll/story.js';
import {kitchenStatus as kitchenStatus2} from '../necroscroll/story.js';
test('memory card: sacrifice scene shows the price, later echo scenes show the absence, reclaim returns it',()=>{
  let s=initial();for(const id of ['enter','study','maker'])s=choose(s,id);
  assert.equal(memoryCardFor('guardian',s),null,'no card before the spell');
  s=choose(s,'raise');
  assert.equal(kitchenStatus2(s),'given');
  const card=memoryCardFor('guardian',s);
  assert.deepEqual([card.status,card.role],['given','sacrifice']);
  assert.equal(memoryCardFor('gate',s).role,'absence','the gate echo carries the absence marker');
  assert.equal(memoryCardFor('c2_archive',s).role,'absence');
  s=choose(s,'offer');s=choose(s,'grant');s=choose(s,'release');s=choose(s,'continue');s=choose(s,'meet');
  assert.equal(memoryCardFor('c2_archive',s).role,'absence','still missing before reclaim');
  s=choose(s,'reclaim');
  const back=memoryCardFor('c2_archive',s);
  assert.deepEqual([back.status,back.role],['reclaimed','reclaim']);
  assert.equal(memoryCardFor('gate',s),null,'no absence marker once reclaimed');
});
test('memory card: the shadow-passage route never shows one',()=>{
  let s=initial();for(const id of ['enter','descend','phase','pass','bind'])s=choose(s,id);
  for(const scene of s.visited)assert.equal(memoryCardFor(scene,s),null,scene);
});
