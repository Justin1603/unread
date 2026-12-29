import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { addBook, bookPage, loadLibrary, libraryReadState, selectedLibraryBookId, moveBook, elapsedSeconds, finishTimer, formatTime, loadActive, loadPageDraft, loadSessions, localDay, pauseTimer, pendingPageSession, resumeTimer, saveActive, savePageDraft, savePages } from './reading.mjs';
import { defaultPlan, readGuest, saveGuest, planForDay } from './guest.mjs';
import {BookPicker,BookCover,type BookChoice} from './BookPicker';
import {choiceFromTitle} from './catalogue.mjs';
import {progressFor,GOAL_BONUS} from './rewards.mjs';
import {SessionCard} from './SessionCard';
import {sessionCardData} from './session-card.mjs';
import {Capture,Wrapped,type Note} from './AIExperience';
import {loadNotes,saveNote,removeNote} from './ai-data.mjs';
import './style.css';

type Session = { startHour?:number; bookMeta?:BookChoice; bookId?: string; id?: string; day: string; seconds: number; book: string; pageStatus?: 'pending' | 'logged' | 'skipped'; pages?: { current: number; previous?: number } };
type Active = { startHour?:number; bookMeta?:BookChoice; bookId?: string; id: string; book: string; goal: number; accumulated: number; startedAt: number | null };
type BookStatus = 'reading' | 'up-next' | 'finished';
type Book = BookChoice & { id:string; status:BookStatus; completedOn?:string; completionRewardDay?:string };
type GuestPlan = { days: number[]; dailyMinutes: number; annualBooks: number | null; book: string; bookChoice?:BookChoice };
type PlanEntry = { effectiveDay: string; plan: GuestPlan };
const weekdays = [{id:1,label:'Mon'},{id:2,label:'Tue'},{id:3,label:'Wed'},{id:4,label:'Thu'},{id:5,label:'Fri'},{id:6,label:'Sat'},{id:0,label:'Sun'}];
type Screen = 'onboarding' | 'home' | 'setup' | 'timer' | 'pages' | 'finished' | 'library' | 'add-book' | 'compete' | 'you' | 'capture' | 'wrapped';
const goals = [5, 10, 15, 20, 30, 45, 60];
function App() {
  const [initial] = useState(() => ({ guest: readGuest(localStorage), sessions: loadSessions(localStorage), active: loadActive(localStorage), library: loadLibrary(localStorage) }));
  const [screen, setScreen] = useState<Screen>(initial.active.active ? 'timer' : pendingPageSession(initial.sessions.sessions) ? 'pages' : !initial.guest.error && !initial.guest.history.length && !initial.sessions.sessions.length && !initial.library.books.length ? 'onboarding' : 'home');
  const [privateNotes,setPrivateNotes]=useState<{notes:Note[];error:boolean}>(()=>loadNotes(localStorage));
  const [noteError,setNoteError]=useState('');
  const [planHistory, setPlanHistory] = useState<PlanEntry[]>(initial.guest.history);
  const [planDraft, setPlanDraft] = useState<GuestPlan>(() => initial.guest.history.at(-1)?.plan ?? defaultPlan);
  const [annualInput,setAnnualInput]=useState(() => String(initial.guest.history.at(-1)?.plan.annualBooks ?? ''));
  const [planError,setPlanError]=useState(initial.guest.error ? 'Your saved reading plan could not be read.' : '');
  const [library, setLibrary] = useState<{ books: Book[]; error: boolean }>(initial.library);
  const { books } = library;
  const [completionNotice,setCompletionNotice]=useState('');
  const [libraryTab, setLibraryTab] = useState<BookStatus>('reading');
  const [newChoice,setNewChoice]=useState<BookChoice|null>(null);
  const [newStatus, setNewStatus] = useState<BookStatus>('up-next');
  const [selectedBookId, setSelectedBookId] = useState<string | undefined>(() => selectedLibraryBookId(initial.active.active?.bookId ?? initial.sessions.sessions.at(-1)?.bookId, initial.library));
  const [sessions, setSessions] = useState<Session[]>(initial.sessions.sessions);
  const [active, setActive] = useState<Active | null>(initial.active.active);
  const [bookChoice,setBookChoice]=useState<BookChoice|null>(() => {
    const last=initial.active.active ?? initial.sessions.sessions.at(-1);
    const linked=initial.library.books.find((item:Book)=>item.id===last?.bookId);
    const savedPlan=planForDay(initial.guest.history,localDay(new Date()));
    return linked?{...linked,localId:linked.id}:last?.bookMeta??choiceFromTitle(last?.book)??savedPlan.bookChoice??choiceFromTitle(savedPlan.book);
  });
  const book=bookChoice?.title??'';
  const libraryChoices:BookChoice[]=books.map(item=>({...item,localId:item.id}));
  function chooseForReading(choice:BookChoice|null) {
    setBookChoice(choice);
    setSelectedBookId(choice?.localId??(choice?.catalogKey?books.find(item=>item.catalogKey===choice.catalogKey)?.id:undefined));
  }

  const [goal, setGoal] = useState(initial.active.active?.goal || planForDay(initial.guest.history,localDay(new Date())).dailyMinutes);
  const [now, setNow] = useState(Date.now());
  const [finished, setFinished] = useState<Session | null>(() => pendingPageSession(initial.sessions.sessions));
  const [draft] = useState(() => loadPageDraft(localStorage, pendingPageSession(initial.sessions.sessions)?.id));
  const [currentPage, setCurrentPage] = useState(draft.current);
  const [previousPage, setPreviousPage] = useState(draft.previous);
  const [draftError, setDraftError] = useState(draft.error ? 'Could not read saved page inputs on this device.' : '');
  const [pageError, setPageError] = useState<{ message: string; current: boolean; previous: boolean } | null>(null);
  const currentRef = useRef<HTMLInputElement>(null);
  const previousRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState(initial.sessions.error || initial.active.error ? 'Local data could not be read. Your existing data has not been replaced.' : '');
  const busy = useRef(false);
  useEffect(() => { window.scrollTo(0, 0); }, [screen]);
  useEffect(() => { if (!active || active.startedAt === null) return; const id = window.setInterval(() => setNow(Date.now()), 250); return () => window.clearInterval(id); }, [active]);
  useEffect(()=>{const timer=window.setInterval(()=>setNow(Date.now()),60000);const refresh=()=>setNow(Date.now());window.addEventListener('focus',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh);};},[]);
  const seconds = active ? elapsedSeconds(active.accumulated, active.startedAt, now) : finished?.seconds || 0;
  const today = localDay(new Date());
  const plan: GuestPlan = planForDay(planHistory, today);
  const dailyTarget = plan.dailyMinutes;
  const nextPlan = planHistory.at(-1);
  const pendingPlan = nextPlan && nextPlan.effectiveDay > today ? nextPlan : null;
  const progress=useMemo(()=>progressFor(sessions,planHistory,books,today),[sessions,planHistory,books,today]);
  const todaySeconds=progress.days.get(today)?.seconds??0;
  const earned=finished?.id?progress.perSession.get(finished.id):undefined;
  const shareData=useMemo(()=>finished?sessionCardData(finished,earned):null,[finished,earned]);
  const dailyBonus=GOAL_BONUS[dailyTarget as keyof typeof GOAL_BONUS]??0;
  const nextStreak=[3,7,14,30,50,100,365].find(n=>n>progress.streak);
  const currentBook = book.trim() || sessions.at(-1)?.book || '';
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + i); return d; });
  function openPlan() {
    const latest=planHistory.at(-1)?.plan ?? defaultPlan;
    setPlanDraft(latest);setAnnualInput(String(latest.annualBooks ?? ''));setScreen('onboarding');
  }
  function completePlan(skip: boolean) {
    if (!skip && annualInput.trim() && (!/^\d+$/.test(annualInput) || Number(annualInput)<1 || Number(annualInput)>365)) {setPlanError('Annual goal must be between 1 and 365 books.');return;}
    const draft: GuestPlan = skip ? defaultPlan : {...planDraft,annualBooks:annualInput.trim()?Number(annualInput):null};
    const result=saveGuest(localStorage,draft);
    if (!result.ok || !result.history) {
      setPlanError(result.error ?? 'Could not save your reading plan.');
      if (skip) {setScreen('home');setError('Using default goals for now. Your saved data has not been replaced.');}
      return;
    }
    setPlanHistory(result.history);setPlanError('');setError('');
    if (!planHistory.length && !active) {if (!book.trim())chooseForReading(draft.bookChoice??choiceFromTitle(draft.book));setGoal(draft.dailyMinutes);}
    setScreen('home');
  }
  function start() {
    if (!bookChoice || !book.trim()) return;
    const stored=loadActive(localStorage);
    if(stored.error||stored.active){setError('An existing timer could not be opened or is already active. Reload before starting another.');return;}
    const loadedLibrary=loadLibrary(localStorage);
    setLibrary(previous=>libraryReadState(previous,loadedLibrary));
    if(loadedLibrary.error){setError('Could not read your library. Retry before starting.');return;}
    let bookId=selectedLibraryBookId(selectedBookId,loadedLibrary);
    if(!bookId&&bookChoice.catalogKey)bookId=loadedLibrary.books.find((item:Book)=>item.catalogKey===bookChoice.catalogKey)?.id;
    const bookMeta:BookChoice={title:bookChoice.title,author:bookChoice.author,...(bookChoice.catalogKey?{catalogKey:bookChoice.catalogKey}:{}),...(bookChoice.coverId?{coverId:bookChoice.coverId}:{})};
    // Catalogue works retain their stable identity; never merge manual books by title.
    if(!bookId){
      const item:Book={...bookMeta,id:crypto.randomUUID(),status:'reading'};
      const added=addBook(localStorage,item);
      if(!added.ok||!added.books){setError('Could not save your selected book. Try again.');return;}
      bookId=item.id;setLibrary({books:added.books,error:false});
    }else{
      const existing=loadedLibrary.books.find((item:Book)=>item.id===bookId);
      if(existing&&existing.status!=='reading'){
        const moved=moveBook(localStorage,bookId,'reading');
        if(!moved.ok||!moved.books){setError('Could not move your book to Reading. Try again.');return;}
        setLibrary({books:moved.books,error:false});
      }
    }
    // Keep the local ID on retry, even if the timer save fails.
    setSelectedBookId(bookId);setBookChoice({...bookMeta,localId:bookId});
    const time=Date.now();
    const next:Active={id:`${time}-${Math.random().toString(36).slice(2)}`,book:book.trim(),bookId,bookMeta,goal,accumulated:0,startedAt:time,startHour:new Date(time).getHours()};
    if(!saveActive(localStorage,next)){setError('Could not save the timer on this device. Check browser storage and try again.');return;}
    setError('');setNow(time);setActive(next);setScreen('timer');
  }
  function changeTimer() { if (!active) return; const time = Date.now(); const next = active.startedAt === null ? resumeTimer(active, time) : pauseTimer(active, time); if (!saveActive(localStorage, next)) { setError('Could not save this timer change. Check browser storage and try again.'); return; } setError(''); setNow(time); setActive(next); }
  function finish() { if (!active || busy.current) return; busy.current = true; const time = Date.now(); const stopped = pauseTimer(active, time); if (!saveActive(localStorage, stopped)) { setError('Could not save the paused timer. Check browser storage and try again.'); busy.current = false; return; } setActive(stopped); setNow(time); const result = finishTimer(localStorage, stopped, time); if (!result.ok || !result.record) { setError('Could not finish saving this session. Your timer is paused; try Finish again.'); busy.current = false; return; } setSessions(result.sessions); setFinished(result.record); const draft = loadPageDraft(localStorage, result.record.pageStatus === 'pending' ? result.record.id : undefined); setCurrentPage(draft.current); setPreviousPage(draft.previous); setDraftError(draft.error ? 'Could not read saved page inputs on this device.' : ''); setPageError(null); setActive(null); setError(''); setScreen(result.record.pageStatus === 'pending' ? 'pages' : 'finished'); busy.current = false; }
  function updateDraft(current: string, previous: string) { setCurrentPage(current); setPreviousPage(previous); setPageError(null); if (finished?.id) setDraftError(savePageDraft(localStorage, finished.id, current, previous) ? '' : 'Could not save page inputs on this device. They may be lost on reload.'); }
  function completePages(skip: boolean) { if (!finished?.id || busy.current) return; busy.current = true; const result = savePages(localStorage, finished.id, currentPage, previousPage, skip); if (!result.ok) { if ('currentInvalid' in result && (result.currentInvalid || result.previousInvalid)) { setPageError({ message: result.error || 'Check the page numbers.', current: !!result.currentInvalid, previous: !!result.previousInvalid }); (result.currentInvalid ? currentRef : previousRef).current?.focus(); } else setError(result.error || 'Could not save page progress.'); } else if (result.sessions && result.record) { setSessions(result.sessions); setFinished(result.record); setError(''); setScreen('finished'); } busy.current = false; }
  const go = (target: Screen) => setScreen(target);
  function reloadLibrary() { const result = loadLibrary(localStorage); setLibrary(previous => libraryReadState(previous, result)); if (!result.error) setSelectedBookId(id => selectedLibraryBookId(id, result)); }
  function addSelectedBook() {
    if(!newChoice||library.error)return;
    const current=loadLibrary(localStorage);
    if(current.error){setLibrary(previous=>({...previous,error:true}));return;}
    const existing=newChoice.localId?current.books.find((item:Book)=>item.id===newChoice.localId):newChoice.catalogKey?current.books.find((item:Book)=>item.catalogKey===newChoice.catalogKey):undefined;
    if(existing){setLibrary({books:current.books,error:false});setLibraryTab(existing.status);setNewChoice(null);setError('');go('library');return;}
    const meta:BookChoice={title:newChoice.title,author:newChoice.author,...(newChoice.catalogKey?{catalogKey:newChoice.catalogKey}:{}),...(newChoice.coverId?{coverId:newChoice.coverId}:{})};
    const item:Book={...meta,id:crypto.randomUUID(),status:newStatus};
    const result=addBook(localStorage,item);
    if(!result.ok||!result.books){if(result.readError)setLibrary(previous=>({...previous,error:true}));setError('Could not save your library. Try again.');return;}
    setLibrary({books:result.books,error:false});setNewChoice(null);setLibraryTab(newStatus);setError('');go('library');
  }
  function move(item: Book, status: BookStatus) {
    if(library.error)return;
    const result=moveBook(localStorage,item.id,status);
    if(!result.ok||!result.books){if(result.readError)setLibrary(previous=>({...previous,error:true}));setError('Could not update your library. Your existing data has not been replaced. Try again.');return;}
    setLibrary({books:result.books,error:false});setError('');
    if(status==='finished'){
      const after=progressFor(sessions,planHistory,result.books,today);
      const gained=after.bookXP-progress.bookXP;
      setCompletionNotice(gained>0?`Book completed! +${gained} XP`:'Book marked finished.');
    }else setCompletionNotice('');
  }
  function continueBook(item: Book) { if (active) { go('timer'); return; } chooseForReading({...item,localId:item.id}); go('setup'); }

  return <div className={`app ${screen==="onboarding"?"guest-app":""}`}>{screen !== 'timer' && <header className="top"><div className="wordmark">unread<span>.</span></div><div className="demo">GUEST DEMO</div></header>}
    <main>{library.error && <div className="error" role="alert">Could not read your library. Your existing data has not been replaced. <button type="button" onClick={reloadLibrary}>Retry library</button></div>}{draftError && screen === 'pages' && <p className="error" role="alert">{draftError}</p>}{error && <p className="error" role="alert">{error}</p>}
      {screen === 'onboarding' && <div className="guest-setup">
        {planHistory.length > 0 && <button className="back" onClick={() => go('you')}>← Back</button>}
        <h1>Make time<br/>for reading.</h1>
        <p className="lead">Your pace, your routine. No account needed.</p>{!planHistory.length&&<button className="outline skip-guest" type="button" onClick={()=>completePlan(true)}>Skip setup · Explore now</button>}
        <form onSubmit={e=>{e.preventDefault();completePlan(false);}}>
          <section><div className="section-title"><h2>Reading days</h2><span className="muted small">{planDraft.days.length} / week</span></div>
            <div className="schedule-grid" role="group" aria-label="Choose planned reading days">
              {weekdays.map(day=><button type="button" key={day.id} aria-pressed={planDraft.days.includes(day.id)} onClick={()=>setPlanDraft(old=>({...old,days:old.days.includes(day.id)?old.days.filter(value=>value!==day.id):[...old.days,day.id]}))}>{day.label}</button>)}
            </div><p className="caption">Unselected days are rest days.</p>
          </section>
          <section><h2>Daily goal</h2><div className="goal-grid" role="group" aria-label="Daily reading goal">{goals.map(value=><button type="button" key={value} aria-pressed={planDraft.dailyMinutes===value} onClick={()=>setPlanDraft(old=>({...old,dailyMinutes:value}))}><strong>{value}</strong><small>min</small></button>)}</div></section>
          <section><label htmlFor="annual-goal" className="field-label">Annual book goal <span className="muted">(optional)</span></label><input id="annual-goal" inputMode="numeric" maxLength={3} value={annualInput} placeholder="e.g. 12" onChange={e=>setAnnualInput(e.target.value)}/></section>
          {!planHistory.length && <section><label htmlFor="first-book" className="field-label">First book <span className="muted">(optional)</span></label><BookPicker id="first-book" value={planDraft.bookChoice??choiceFromTitle(planDraft.book)} library={libraryChoices} onSelect={choice=>setPlanDraft(old=>({...old,book:choice?.title??"",bookChoice:choice??undefined}))}/></section>}
          {planError && <p className="error" role="alert">{planError}</p>}
          {planHistory.length>0 && <p className="caption">Changes take effect tomorrow. Today's goal stays unchanged.</p>}
          <div className="guest-actions"><button className="primary" type="submit" disabled={!planDraft.days.length}>{planHistory.length?'Save changes':'Continue'} <span>↗</span></button></div>
        </form>
      </div>}
      {screen === 'home' && <><div className="welcome"><div className="row"><p className="muted">Welcome</p><button className="xp-chip" onClick={()=>go('you')}>{progress.xp.toLocaleString()} XP</button></div><h1>Welcome back.</h1></div>
        <section className="today"><div className="row"><div><p className="eyebrow">DAILY READING GOAL</p><h2>{Math.floor(todaySeconds / 60)} <span>/ {dailyTarget} min</span></h2></div><span className="round-icon">↗</span></div><div className="track"><div style={{width: `${Math.min(100, todaySeconds / (dailyTarget * 60) * 100)}%`}} /></div><div className="goal-meta"><p className="muted">{todaySeconds >= dailyTarget * 60 ? 'Daily goal reached.' : !plan.days.includes(new Date().getDay()) ? 'Rest day' : 'Keep showing up.'}</p><span>{todaySeconds>=dailyTarget*60?`${progress.todayXP} XP today`:`+${dailyBonus} XP goal bonus`}</span></div><button className="primary" onClick={() => go(active ? 'timer' : 'setup')}>{active ? 'Return to session' : 'Start reading'} <span>↗</span></button></section>
        <section className="streak-card">
          <div className="row"><div><p className="eyebrow">CURRENT STREAK</p><div className="streak-value"><span aria-hidden="true">♨</span><strong>{progress.streak}</strong><span>{progress.streak===1?'day':'days'}</span></div></div><div className="best-streak"><p className="muted small">Personal best</p><strong>{progress.best} days</strong></div></div>
          <div className="week">{week.map(d=>{const key=localDay(d),value=progress.days.get(key),scheduled=planForDay(planHistory,key).days.includes(d.getDay()),reached=!!value?.reached,partial=!!value?.seconds&&!reached;return <div key={key} className="day" aria-label={`${key}: ${!scheduled?'rest day':reached?'goal met':partial?'reading logged':'planned'}`}><span>{['S','M','T','W','T','F','S'][d.getDay()]}</span><b className={`${reached&&scheduled?'read':''} ${partial&&scheduled?'partial':''} ${key===today?'is-today':''} ${!scheduled?'rest':''}`}>{reached&&scheduled?'✓':!scheduled?'–':d.getDate()}</b></div>})}</div>
          <p className="caption">{nextStreak?`${nextStreak-progress.streak} scheduled ${nextStreak-progress.streak===1?'day':'days'} to your next milestone`:'Your longest milestone is complete.'} · Rest days don't break your streak.</p>
        </section>
        <section><div className="section-title"><h2>Currently reading</h2></div><div className="book-row book-card"><BookCover book={bookChoice} compact/><div><strong>{currentBook || 'No book selected'}</strong><p className="muted">{currentBook ? 'Ready when you are' : 'Find a book to start reading'}</p></div><button className="text-button" onClick={() => go(active ? 'timer' : 'setup')} aria-label="Set up reading">↗</button></div></section>
        <section className="annual"><div><p className="eyebrow">YOUR READING YEAR</p><h2>Annual target</h2><p className="muted">{plan.annualBooks? `${progress.annualBooks} of ${plan.annualBooks} books finished` : "Set a book goal for the year."}</p><button className="text-button" aria-label="Edit reading plan" onClick={openPlan}>↗</button></div></section></>}
      {screen === 'setup' && <><button className="back" onClick={() => go('home')}>← Back</button><h1>Ready to read?</h1><p className="lead">Pick your book and set a goal for this session.</p><section className="setup-section"><h2>Your book</h2><BookPicker id="book" value={bookChoice} onSelect={chooseForReading} library={libraryChoices}/></section><section className="setup-section"><h2>Session goal</h2><p className="muted">How long would you like to read?</p><div className="pills">{goals.map(g => <button key={g} className={goal === g ? 'selected' : ''} onClick={() => setGoal(g)} aria-pressed={goal === g}>{g} min</button>)}</div><p className="caption">Your daily goal is {dailyTarget} minutes.</p></section><button className="primary bottom-action" disabled={!book.trim()} onClick={start}>Start reading <span>↗</span></button></>}
      {screen === 'timer' && active && <div className="timer-screen"><div className="timer-header"><button className="back" onClick={() => go('home')}>← Back</button><div><h2>Reading session</h2><p className="muted">{active.startedAt === null ? 'Session paused' : 'In session'}</p></div></div><div className="book-row book-card"><BookCover book={active.bookMeta??choiceFromTitle(active.book)} compact/><div><p className="eyebrow">CURRENTLY READING</p><strong>{active.book}</strong></div></div><div className="timer-center"><p className="eyebrow">ELAPSED TIME</p><div className="timer" aria-label={`Elapsed time ${formatTime(seconds)}`}>{formatTime(seconds)}</div><p className="muted">{active.startedAt === null ? 'Paused' : 'Reading'}</p><div className="goal-row"><strong>{seconds >= active.goal * 60 ? 'Session goal reached' : 'Session goal'}</strong><span>{Math.min(100, Math.floor(seconds / (active.goal * 60) * 100))}% · {active.goal} min</span></div><div className="track"><div style={{width: `${Math.min(100, seconds / (active.goal * 60) * 100)}%`}} /></div></div><div className="timer-actions"><button className={active.startedAt === null ? 'primary' : 'secondary'} onClick={changeTimer}>{active.startedAt === null ? 'Resume reading' : 'Pause reading'}</button><button className="outline" onClick={finish}>Finish session</button></div></div>}
      {screen === 'pages' && finished && <div className="pages-screen"><p className="eyebrow">SESSION COMPLETE</p><h1>How far did you get?</h1><p className="lead">Page logging is optional.</p><div className="book-row book-card page-book"><BookCover book={finished.bookMeta??choiceFromTitle(finished.book)} compact/><div><p className="eyebrow">YOUR BOOK</p><strong>{finished.book}</strong></div></div><form onSubmit={e => { e.preventDefault(); completePages(false); }} noValidate><label htmlFor="current-page">Current page</label><input id="current-page" type="text" inputMode="numeric" pattern="[0-9]*" ref={currentRef} value={currentPage} onChange={e => updateDraft(e.target.value, previousPage)} aria-invalid={pageError?.current || undefined} aria-describedby={pageError?.current ? "page-help page-error" : "page-help"} /><label htmlFor="previous-page">Previous page <span className="muted">(optional)</span></label><input id="previous-page" type="text" inputMode="numeric" pattern="[0-9]*" ref={previousRef} value={previousPage} onChange={e => updateDraft(currentPage, e.target.value)} aria-invalid={pageError?.previous || undefined} aria-describedby={pageError?.previous ? "page-help page-error" : "page-help"} />{pageError && <p id="page-error" className="error" role="alert">{pageError.message}</p>}<p id="page-help" className="caption">Enter your previous page to calculate pages read. Pages are saved for this session only.</p><div className="page-summary"><div><span>Reading time</span><strong>{formatTime(finished.seconds)}</strong></div><div><span>Pages read</span><strong>{/^\d+$/.test(currentPage) && /^\d+$/.test(previousPage) && Number.isSafeInteger(Number(currentPage)) && Number.isSafeInteger(Number(previousPage)) && Number(currentPage) >= Number(previousPage) ? Number(currentPage) - Number(previousPage) : 'Not available'}</strong></div></div><button className="primary" type="submit">Continue</button><button className="outline page-skip" type="button" onClick={() => completePages(true)}>Skip page logging</button></form></div>}
      {screen === 'finished' && finished && <div className="finish"><p className="eyebrow">SESSION COMPLETE</p><h1>Time well<br/>spent.</h1>
        {shareData&&<SessionCard data={shareData}/>}
        <button className="outline capture-entry" disabled={!finished.id||privateNotes.error} onClick={()=>go('capture')}>+ Add a private reflection or highlight</button>
        <div className="finish-card reward-finish">
          <div className="reward-metrics"><div><p className="eyebrow">READING TIME</p><strong>{formatTime(finished.seconds)}</strong></div><div><p className="eyebrow">XP EARNED</p><strong className="accent">+{earned?.total??0}</strong></div></div>
          {finished.pages&&<p className="page-result">Page {finished.pages.current}{finished.pages.previous!==undefined&&` · ${finished.pages.current-finished.pages.previous} pages read`}</p>}
          <div className="reward-breakdown"><div><span>Reading minutes</span><b>+{earned?.timeXP??0} XP</b></div>{!!earned?.goalXP&&<div><span>Daily goal bonus</span><b>+{earned.goalXP} XP</b></div>}{!!earned?.milestoneXP&&<div><span>Streak milestone</span><b>+{earned.milestoneXP} XP</b></div>}</div>
          <p className="reward-streak">♨ {earned?.streak??0} day streak</p>
        </div>
        <p className="caption">{!earned?.total?'Every minute counts. XP is awarded for whole cumulative minutes, up to the daily cap.':'One step closer to your next level.'} Local demo rewards.</p>
        <button className="outline share-home" onClick={()=>go('home')}>Back to home <span>↗</span></button></div>}
      {screen==='capture'&&finished&&<Capture session={finished} notes={privateNotes.notes} onBack={()=>go('finished')} onSave={note=>{const result=saveNote(localStorage,note);if(result.ok)setPrivateNotes({notes:result.notes,error:false});return result.ok;}}/>}
      {screen==='wrapped'&&<Wrapped sessions={sessions} notes={privateNotes.notes} today={today} onBack={()=>go('you')}/>}
      {screen === 'library' && <><div className="library-heading"><h1>Library</h1><button className="add-button" disabled={library.error} onClick={() => {setNewChoice(null);go('add-book');}}>+ Add book</button></div>{completionNotice&&<p className="completion-notice" role="status">{completionNotice}</p>}<div className="library-tabs" aria-label="Library status">{([['reading','Reading'],['up-next','Up next'],['finished','Finished']] as const).map(([value,label]) => <button aria-pressed={libraryTab === value} key={value} onClick={() => setLibraryTab(value)}>{label}</button>)}</div>{library.error ? <div className="empty">Library unavailable. Retry to load your books.</div> : books.filter(item => item.status === libraryTab).length === 0 ? <div className="empty">No books here yet.</div> : <div className="library-list">{books.filter(item => item.status === libraryTab).map(item => <article className="library-card" key={item.id}><div className="book-row"><BookCover book={item} compact/><div><strong>{item.title}</strong><p className="muted">{item.author || 'Author not added'}</p><p className="muted">{bookPage(sessions, item.id) === null ? 'No page logged' : `Page ${bookPage(sessions, item.id)}`}</p></div></div>{item.status === 'reading' && <button className="secondary library-continue" onClick={() => continueBook(item)}>{active ? 'Return to active session' : 'Continue reading'}</button>}<div className="move-actions" aria-label={`Move ${item.title}`}>{([['reading','Currently reading'],['up-next','Up next'],['finished','Finished']] as const).filter(([value]) => value !== item.status).map(([value,label]) => <button key={value} onClick={() => move(item, value)}>Move to {label}</button>)}</div></article>)}</div>}</>}
      {screen === 'add-book' && <><button className="back" onClick={() => go('library')}>? Back</button><h1>Add to Library</h1><form className="add-form" onSubmit={e=>{e.preventDefault();addSelectedBook();}}><section><BookPicker id="library-search" value={newChoice} onSelect={setNewChoice} library={libraryChoices}/></section><fieldset><legend>Add to</legend><div className="pills">{([['up-next','Up next'],['reading','Currently reading']] as const).map(([value,label]) => <button type="button" key={value} className={newStatus === value ? 'selected' : ''} aria-pressed={newStatus === value} onClick={() => setNewStatus(value)}>{label}</button>)}</div></fieldset><button className="secondary bottom-action" disabled={!newChoice || library.error} type="submit">Add to Library</button></form></>}
      {screen==='you' && <><h1>Your space.</h1>
        <button className="wrapped-entry" onClick={()=>go('wrapped')}><div><p className="eyebrow">YOUR MONTH IN BOOKS</p><strong>Unread Wrapped.</strong><span>Discover your reading patterns</span></div><b aria-hidden="true">↗</b></button>
        <section className="level-card"><div className="row"><div><p className="eyebrow">LEVEL {progress.level.number}</p><h2>{progress.level.title}</h2></div><div className="level-emblem" aria-hidden="true">✦</div></div>
          <div className="lifetime-xp"><strong>{progress.xp.toLocaleString()}</strong><span> lifetime XP</span></div><div className="track"><div style={{width:`${progress.level.progress*100}%`}}/></div>
          <p className="caption">{progress.level.next===null?'Highest level reached':`${(progress.level.next-progress.xp).toLocaleString()} XP to level ${progress.level.number+1}`}</p></section>
        <section className="reader-stats"><div><p className="eyebrow">READING TIME</p><strong>{Math.floor(progress.readingSeconds/60)}</strong><span> min</span></div><div><p className="eyebrow">BEST STREAK</p><strong>{progress.best}</strong><span> days</span></div><div><p className="eyebrow">READING DAYS</p><strong>{progress.readingDays}</strong></div><div><p className="eyebrow">BOOKS FINISHED</p><strong>{progress.completedBooks}</strong></div></section>
        <section><div className="section-title"><h2>Achievements</h2><span className="muted small">{progress.badges.filter(b=>b.earned).length} / {progress.badges.length}</span></div><div className="badge-grid">{progress.badges.map(b=><div className={`achievement ${b.earned?'earned':''}`} key={b.name}><div className="badge-symbol" aria-hidden="true">{b.mark}</div><strong>{b.name}</strong><span>{b.rule}</span><small>{b.earned?'Unlocked':'Locked'}</small></div>)}</div></section>
        <section><div className="section-title"><h2>Reading plan</h2></div><div className="plan-card"><div><p className="eyebrow">DAILY GOAL</p><h2>{dailyTarget} min</h2></div><div><p className="eyebrow">READING DAYS</p><h2>{plan.days.length} / week</h2></div><div className="plan-week">{weekdays.filter(day=>plan.days.includes(day.id)).map(day=><span key={day.id}>{day.label}</span>)}</div><button className="secondary" onClick={openPlan}>Edit reading plan</button>{pendingPlan&&<p className="caption">Updated plan starts {pendingPlan.effectiveDay}.</p>}{planError&&<p className="error" role="alert">{planError}</p>}</div></section>
        <section><h2>Private notes</h2>{privateNotes.error?<p className="error">Could not read saved notes.</p>:privateNotes.notes.length===0?<p className="muted">Reflections and highlights you save after reading appear here.</p>:privateNotes.notes.slice().reverse().map(n=><article className="private-note" key={n.sessionId+n.kind}><p className="eyebrow">{n.kind==='reflection'?'REFLECTION':'HIGHLIGHT'} · {sessions.find(s=>s.id===n.sessionId)?.book??'Book'}</p><p>{n.text}</p><button className="text-button" onClick={()=>{const r=removeNote(localStorage,n.sessionId,n.kind);if(r.ok){setPrivateNotes({notes:r.notes,error:false});setNoteError('');}else setNoteError('Could not remove note.');}}>Remove</button></article>)}{noteError&&<p className="error">{noteError}</p>}</section>
        <p className="caption">Guest XP and achievements are saved on this device. Not eligible for public rankings.</p></>}

      {screen === 'compete' && <><p className="eyebrow">UNREAD</p><h1>Read together.</h1><p className="lead">Friends and leaderboards are unavailable.</p><div className="empty">This part of Unread is unavailable in this demo.</div><button className="secondary" onClick={() => go('home')}>Back to home</button></>}
    </main>
    {screen !== 'timer' && screen !== 'finished' && screen !== 'pages' && screen !== 'setup' && screen !== 'add-book' && screen !== 'onboarding' && screen !== 'capture' && screen !== 'wrapped' && <nav className="nav" aria-label="Main navigation">{([{id:'home',icon:'⌂',label:'Home'},{id:'library',icon:'▤',label:'Library'},{id:'setup',icon:'+',label:'Read'},{id:'compete',icon:'♧',label:'Compete'},{id:'you',icon:'○',label:'You'}] as const).map(item => <button key={item.id} onClick={() => go(item.id === 'setup' && active ? 'timer' : item.id)} aria-current={screen === item.id ? 'page' : undefined} className={item.id === 'setup' ? 'read-nav' : ''}><span>{item.icon}</span><small>{item.label}</small></button>)}</nav>}
    <div className="demo-note">Guest mode · Saved on this device</div>
  </div>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);

