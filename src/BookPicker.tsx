import {useEffect,useState} from 'react';
import {coverUrl,choiceFromTitle,matchesBook,mergeCatalogue,searchCatalogue,starterBooks} from './catalogue.mjs';

export type BookChoice={title:string;author:string;catalogKey?:string;coverId?:number;localId?:string};
export function BookCover({book,compact=false}:{book?:BookChoice|null;compact?:boolean}) {
  const src=coverUrl(book);
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[src]);
  return <div className={`book-cover ${compact?'cover-compact':''}`}>
    {src&&!failed?<img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<div className="cover-fallback"><span>{book?.title?.slice(0,1)||'U'}</span></div>}
  </div>;
}
const choiceKey=(book:BookChoice)=>book.localId??book.catalogKey??`${book.title}|${book.author}`;
type Props={id:string;value:BookChoice|null;onSelect:(book:BookChoice|null)=>void;library?:BookChoice[]};
export function BookPicker({id,value,onSelect,library=[]}:Props) {
  const [query,setQuery]=useState('');
  const [remote,setRemote]=useState<{query:string;books:BookChoice[]}>({query:'',books:[]});
  const [status,setStatus]=useState<'idle'|'loading'|'done'|'error'>('idle');
  const [editing,setEditing]=useState(!value);
  useEffect(()=>{
    const trimmed=query.trim();
    setRemote({query:trimmed,books:[]});
    if(!editing||trimmed.length<2){setStatus('idle');return;}
    const controller=new AbortController();
    setStatus('loading');
    const timer=setTimeout(async()=>{
      try {
        const books=await searchCatalogue(trimmed,controller.signal);
        if(!controller.signal.aborted){setRemote({query:trimmed,books});setStatus('done');}
      }catch{if(!controller.signal.aborted)setStatus('error');}
    },450);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[query,editing]);
  const local=[...library,...starterBooks].filter(book=>matchesBook(book,query));
  const results=mergeCatalogue(local,remote.query===query.trim()?remote.books:[]).slice(0,24) as BookChoice[];
  const choose=(book:BookChoice)=>{onSelect(book);setEditing(false);setQuery('');};
  if(value&&!editing)return <div className="selected-book"><BookCover book={value} compact/><div className="selected-book-info"><strong>{value.title}</strong>{value.author&&<span>{value.author}</span>}</div><button type="button" className="change-book" onClick={()=>{setEditing(true);setQuery('');}}>Change</button><button type="button" className="clear-book" aria-label="Remove selected book" onClick={()=>{onSelect(null);setEditing(true);setQuery('');}}>×</button></div>;
  return <div className="book-picker">
    <div className="search-field"><span className="search-mark" aria-hidden="true"></span><input id={id} aria-label="Search for a book" type="search" autoComplete="off" maxLength={120} placeholder="Search title or author" value={query} onChange={e=>setQuery(e.target.value)}/>{value&&<button type="button" className="change-book" onClick={()=>{setEditing(false);setQuery('');}}>Cancel</button>}</div>
    <div className="picker-heading"><span>{query.trim()? 'Search results':'Pick a book'}</span><span className="muted small">{status==='loading'?'Searching…':''}</span></div>
    <div className="book-grid" aria-label="Book choices">
      {results.map(book=><button type="button" className="book-tile" aria-pressed={!!value&&choiceKey(value)===choiceKey(book)} key={choiceKey(book)} onClick={()=>choose(book)} title={`${book.title}${book.author?' — '+book.author:''}`}><BookCover book={book}/><span className="tile-title">{book.title}</span>{book.author&&<span className="tile-author">{book.author}</span>}</button>)}
    </div>
    {!results.length&&status!=='loading'&&<p className="caption" role="status">{status==='error'?'Catalogue unavailable. You can still add your book.':'No matching books.'}</p>}
    {status==='error'&&!!results.length&&<p className="caption" role="status">Live search unavailable. Showing matching saved and featured books.</p>}
    {query.trim()&&<button type="button" className="manual-book" onClick={()=>{const book=choiceFromTitle(query);if(book)choose(book);}}>Can't find it? Add “{query.trim()}” manually</button>}
    <p className="catalogue-credit">Catalogue &amp; covers: <a href="https://openlibrary.org/" target="_blank" rel="noreferrer">Open Library</a></p>
  </div>;
}
