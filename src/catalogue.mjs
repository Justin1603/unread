// The starter shelf uses real Open Library works and cover IDs verified in its search API.
// No API credentials; the browser sends only the user's book query to the public catalogue.
export const starterBooks = [
  ['Atomic Habits','James Clear','/works/OL17930368W',12539702],
  ['Deep Work','Cal Newport','/works/OL17713267W',7988607],
  ['Thinking, Fast and Slow','Daniel Kahneman','/works/OL15992072W',13290711],
  ['The Power of Habit','Charles Duhigg','/works/OL16015154W',9078085],
  ['The Hobbit','J.R.R. Tolkien','/works/OL27482W',14627509],
  ['Pride and Prejudice','Jane Austen','/works/OL66554W',14348537],
  ['Emma','Jane Austen','/works/OL66513W',9278312],
  ['Sense and Sensibility','Jane Austen','/works/OL66562W',9278292],
].map(([title,author,catalogKey,coverId])=>({title,author,catalogKey,coverId}));

const validCoverId = id => Number.isSafeInteger(id) && id>0;
const validKey = key => typeof key==='string' && /^\/works\/OL\d+W$/.test(key);
export function validChoice(book) {
  return !!book && typeof book.title==='string' && book.title.trim().length>0 && book.title.length<=120 &&
    typeof book.author==='string' && book.author.length<=120 &&
    (book.catalogKey===undefined || validKey(book.catalogKey)) &&
    (book.coverId===undefined || validCoverId(book.coverId));
}
export function coverUrl(book) {
  return validCoverId(book?.coverId) ? `https://covers.openlibrary.org/b/id/${book.coverId}-M.jpg?default=false` : undefined;
}
export function choiceFromTitle(title,author='') {
  const choice={title:String(title??'').trim().slice(0,120),author:String(author??'').trim().slice(0,120)};
  return validChoice(choice)?choice:null;
}
export function normalizeBooks(payload) {
  if (!Array.isArray(payload?.docs)) throw Error('Invalid catalogue response');
  const rows=[],seen=new Set();
  for (const doc of payload.docs.slice(0,36)) {
    if (!validKey(doc?.key)||seen.has(doc.key)||typeof doc.title!=='string'||!doc.title.trim()) continue;
    const book={title:doc.title.trim().slice(0,120),author:Array.isArray(doc.author_name)?doc.author_name.filter(a=>typeof a==='string').slice(0,2).join(', ').slice(0,120):'',catalogKey:doc.key,...(validCoverId(doc.cover_i)?{coverId:doc.cover_i}:{})};
    if(validChoice(book)){seen.add(book.catalogKey);rows.push(book);}
  }
  return rows;
}
export function matchesBook(book,query) {
  const haystack=(book.title+' '+book.author).toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(word=>haystack.includes(word));
}
export function mergeCatalogue(local, remote) {
  // Only merge by verified catalogue work ID. Manual same-title entries remain distinct.
  const keys=new Set(),out=[];
  for(const book of [...local,...remote]){
    if(book.catalogKey && keys.has(book.catalogKey)) continue;
    if(book.catalogKey) keys.add(book.catalogKey);
    out.push(book);
  }
  return out;
}
export function catalogueURL(query) {
  const url=new URL('https://openlibrary.org/search.json');
  url.searchParams.set('q',query.trim().slice(0,120));
  url.searchParams.set('fields','key,title,author_name,cover_i');
  url.searchParams.set('limit','24');
  return url.toString();
}
const cache=new Map();
let lastRequest=0;
export async function searchCatalogue(query,signal,fetchImpl=fetch) {
  const key=query.trim().toLowerCase();
  if(key.length<2) return [];
  const hit=cache.get(key);
  if(hit&&Date.now()-hit.time<600000) return hit.books;
  const wait=Math.max(0,1100-(Date.now()-lastRequest));
  if(wait) await new Promise(resolve=>setTimeout(resolve,wait));
  signal?.throwIfAborted();
  lastRequest=Date.now();
  const requestSignal=signal?AbortSignal.any([signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000);
  const response=await fetchImpl(catalogueURL(query),{signal:requestSignal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok) throw Error('Catalogue unavailable');
  const books=normalizeBooks(await response.json());
  cache.set(key,{time:Date.now(),books});
  if(cache.size>40) cache.delete(cache.keys().next().value);
  return books;
}
