import {test} from 'node:test';
import assert from 'node:assert/strict';
import {starterBooks,validChoice,coverUrl,choiceFromTitle,normalizeBooks,matchesBook,mergeCatalogue,catalogueURL,searchCatalogue} from './catalogue.mjs';
test('real starter works have safe cover URLs and unique IDs',()=>{
  assert.equal(new Set(starterBooks.map(b=>b.catalogKey)).size,starterBooks.length);
  assert.ok(starterBooks.every(b=>validChoice(b)&&coverUrl(b).startsWith('https://covers.openlibrary.org/b/id/')));
  assert.equal(coverUrl({coverId:'https://bad.example/'}),undefined);
});
test('catalogue rows are bounded, valid, de-duplicated and use only known cover IDs',()=>{
  const good={key:'/works/OL123W',title:' Test ',author_name:['Writer'],cover_i:42};
  assert.deepEqual(normalizeBooks({docs:[good,good,{...good,key:'evil'},{...good,key:'/works/OL124W',cover_i:'bad'}]}),[
    {title:'Test',author:'Writer',catalogKey:'/works/OL123W',coverId:42},{title:'Test',author:'Writer',catalogKey:'/works/OL124W'}
  ]);
  assert.throws(()=>normalizeBooks({}));
});
test('search uses title or author; manual options remain distinct',()=>{
  assert.equal(matchesBook(starterBooks[0],'James habits'),true);
  assert.equal(matchesBook(starterBooks[0],'other'),false);
  const manual=choiceFromTitle('Atomic Habits');
  assert.equal(mergeCatalogue([manual,starterBooks[0]],[starterBooks[0]]).length,2);
  assert.equal(choiceFromTitle('   '),null);
  const url=new URL(catalogueURL('x & y'));
  assert.equal(url.searchParams.get('q'),'x & y');
  assert.equal(url.origin,'https://openlibrary.org');
});
test('search uses bounded keyless request and caches results',async()=>{
  let calls=0;
  const fetcher=async(url,options)=>{calls++;assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');return Response.json({docs:[{key:'/works/OL123W',title:'Test',author_name:['Writer']}]});};
  const a=await searchCatalogue('synthetic sample',new AbortController().signal,fetcher);
  const b=await searchCatalogue('synthetic sample',new AbortController().signal,fetcher);
  assert.equal(calls,1);assert.deepEqual(a,b);
});

import {saveGuest,readGuest,defaultPlan} from './guest.mjs';
import {addBook,loadLibrary,saveActive,loadActive,finishTimer,loadSessions} from './reading.mjs';
test('selected catalogue cover and author survive guest, library, active timer and finished session storage',()=>{
  const map=new Map();
  const storage={getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)};
  const book=starterBooks[0];
  assert.ok(saveGuest(storage,{...defaultPlan,book:book.title,bookChoice:book}).ok);
  assert.deepEqual(readGuest(storage).history[0].plan.bookChoice,book);
  assert.ok(addBook(storage,{...book,id:'book-1',status:'reading'}).ok);
  assert.equal(loadLibrary(storage).books[0].coverId,book.coverId);
  const active={id:'a',book:book.title,bookMeta:book,bookId:'book-1',goal:20,startedAt:null,accumulated:60000};
  assert.ok(saveActive(storage,active));
  assert.deepEqual(loadActive(storage).active.bookMeta,book);
  assert.ok(finishTimer(storage,active,Date.now()).ok);
  assert.deepEqual(loadSessions(storage).sessions[0].bookMeta,book);
});
