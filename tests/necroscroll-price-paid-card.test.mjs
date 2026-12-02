import test from 'node:test';
import assert from 'node:assert/strict';
import {scenes,initial,choose,rewind,validateSaved,memoryCardFor,OFFERED} from '../necroscroll/story.js';

// Chapter Three "price paid" card: derived from the choice record, never stored state.
const toBargain=['enter','study','maker','phase','pass','release','continue','meet','ask','read','close','continue','enter','listen'];
const walk=ids=>{let s=initial();for(const id of ids)s=choose(s,id);return s;};

test('price paid card: names the offered memory with its real cost and remaining count',()=>{
  for(const id of ['offerKitchen','offerVoice','offerBell','offerFriend']){
    const s=walk([...toBargain,id]);
    assert.equal(s.current,'c3_price');
    const card=memoryCardFor('c3_price',s);
    assert.deepEqual(card,{status:'given',role:'sacrifice',name:OFFERED[s.offered].name,price:{cost:1,remaining:2}});
  }
});

test('price paid card: cost comes from the actual bargain choice effect',()=>{
  const option=scenes.c3_bargain.choices.find(c=>c.id==='offerVoice');
  assert.equal(option.effect.memories,-1);
  const s=walk([...toBargain,'offerVoice']);
  assert.equal(memoryCardFor('c3_price',s).price.cost,-option.effect.memories);
});

test('price paid card: remaining count is the count at the price scene, after earlier costs',()=>{
  // The guardian spell spends one memory first; the bargain spends the second.
  const s=walk(['enter','study','maker','raise','offer','grant','release','continue','meet','ask','read','close','continue','enter','listen','offerBell']);
  assert.equal(s.current,'c3_price');
  assert.equal(s.memories,1);
  assert.deepEqual(memoryCardFor('c3_price',s).price,{cost:1,remaining:1});
});

test('price paid card: no card before the bargain is struck',()=>{
  const s=walk(toBargain);
  assert.equal(s.current,'c3_bargain');
  assert.equal(memoryCardFor('c3_price',s),null);
});

test('price paid card: only the price scene carries it',()=>{
  const s=walk([...toBargain,'offerVoice','accept']);
  assert.equal(s.current,'c3_underside');
  assert.ok(memoryCardFor('c3_price',s));
  assert.equal(memoryCardFor('c3_underside',s),null);
  assert.equal(memoryCardFor('c3_reckoning',s),null);
});

test('price paid card: survives a save/reload round trip',()=>{
  const s=walk([...toBargain,'offerFriend']);
  const restored=validateSaved(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(memoryCardFor('c3_price',restored),memoryCardFor('c3_price',s));
});

test('price paid card: disappears when the journey rewinds past the offer',()=>{
  const s=walk([...toBargain,'offerVoice']);
  const back=rewind(s);
  assert.equal(back.current,'c3_bargain');
  assert.equal(back.offered,null);
  assert.equal(memoryCardFor('c3_price',back),null);
});
