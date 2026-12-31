import { audio, soundPrefs, tracks } from './engine/garden/audio.ts';
import { lighting, labels, localLight, savedLight, type Atmosphere } from './engine/garden/light.ts';
import { Share } from './components/Share.tsx';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  Sparkles, Box, Layers, Boxes, Sunrise, Sun, Sunset, MoonStar, Settings2, Scan, Trees, ChevronDown, ArrowLeft, ArrowRight, ArrowUpRight,  CircleHelp, GitCommitHorizontal,
  GitFork, LoaderCircle, LockKeyhole, RefreshCw, Search, Star, X,
} from 'lucide-react';
import { useGarden } from './store/useGarden.ts';
import type { Repository, Snapshot } from './services/github/model.ts';
import cover from './assets/ginkgo.webp';
import './styles/connect.css';
import './styles/garden.css';
import { CanvasErrorBoundary } from './three/components/CanvasErrorBoundary.tsx';
import { describe } from './engine/garden/plant.ts';
import type { GardenSnapshot } from './services/storage/gardenDb.ts';

import { savedQuality, type Quality } from './engine/garden/quality.ts';
const World = lazy(() => import('./three/garden/World.tsx'));

const date = (value: string) => new Date(value).toLocaleString(undefined, {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
});

function Brand() {
  return <span className="brand font-display">
    <svg width="32" height="32" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
      <path d="M15 28C15 20 16 5 31 3C31 14 27 20 18 20L18 28Z" />
      <path d="M1 8Q15 8 15 22Q1 22 1 8" />
      <path d="M9 29Q16 21 24 29Z" />
    </svg>ROOTED.
  </span>;
}

function Help() {
  const ref = useRef<HTMLDialogElement>(null);
  return <>
    <button className="plain help" onClick={() => ref.current?.showModal()}>
      <CircleHelp size={17} />How it works
    </button>
    <dialog ref={ref} aria-labelledby="help-heading">
      <button aria-label="Close" className="plain close" onClick={() => ref.current?.close()}><X /></button>
      <h2 id="help-heading" className="font-display">Your code. Your forest.</h2>
      <p>Enter a public GitHub username to see the repositories that belong to that account, including forks and archived projects.</p>
      <p>Each repository grows into a tree. Its language determines the species, commits shape its growth and stars add golden fruit.</p>
      <p>Counts include all authors on the default branch. GitHub limits public requests. Counts resume when quota returns.</p>
      <p>ROOTED saves public snapshots in this browser. Clear site data to remove them.</p>
    </dialog>
  </>;
}

function Connection() {
  const { connect, progress, warning, switching, switchProfile, garden, cancel } = useGarden();
  const [input, setInput] = useState('');
  return <form className="connect-form" onSubmit={event => {
    event.preventDefault();
    if (!progress) { audio.unlock(); void connect(input); }
  }}>
    {switching && garden && <button className="plain back" type="button" disabled={!!progress}
      onClick={() => switchProfile(false)}><ArrowLeft size={17}/> Back to @{garden.profile.login}</button>}
    <h1 className="font-display">{switching ? 'Switch profiles' : <>Every commit<br/>grows something<span>.</span></>}</h1>
    <p className="intro">Your code. Your forest. Each public GitHub repository becomes a tree. {import.meta.env.VITE_GITHUB_BACKEND !== 'same-origin' && 'Public lookup shares GitHub’s request limit for your network.'} Commits shape its growth and stars add golden fruit.</p>
    <label htmlFor="login">GitHub username</label>
    <div className="login-field">
      <span aria-hidden="true">@</span>
      <input id="login" placeholder="octocat" value={input} disabled={!!progress} autoCapitalize="none"
        autoCorrect="off" spellCheck={false} autoComplete="off" aria-describedby="connect-message"
        onChange={e => setInput(e.target.value)} />
    </div>
    <div id="connect-message" aria-live="polite">
      {warning && <p className="warning" role="alert">{warning}</p>}
    </div>
    <button className="primary" type="submit" disabled={!!progress}>
      {progress ? <><LoaderCircle className="spin" size={19}/><span role="status">{progress}</span></>
        : <>Find repositories <ArrowRight size={20}/></>}
    </button>
    {progress ? <button type="button" onClick={cancel} className="plain center">Cancel</button> :
      <small><LockKeyhole size={14}/> Public data only. No sign-in required.</small>}
    {!progress && <button type="button" className="plain demo-link" onClick={()=>{audio.unlock();useGarden.getState().preview();}}><Trees size={18}/> Explore a demo garden</button>}
  </form>;
}

function Entry({ repo, focus }: { repo: Repository; focus?: (id:number) => void }) {
  const count = repo.commits?.count;
  const plant=describe(repo,repo.updatedAt,false);
  return <details className="entry">
    <summary>
      <span className="sprig" data-kind={plant.kind}><Trees size={17}/></span>
      <span className="name">{repo.name}<small>{repo.language ?? 'Language unknown'} · {plant.species}
        {repo.fork && ' · Fork'}{repo.archived && ' · Archived'}</small></span>
      <span className="metric" title="GitHub stars"><Star size={15} aria-label="Stars"/>{repo.stars.toLocaleString()}</span>
      <span className="metric" title="Default-branch commits"><GitCommitHorizontal size={17} aria-label="Commits"/>
        {count === undefined ? 'Unknown' : count.toLocaleString()}{repo.stale && ' (cached)'}</span>
      <ChevronDown className="fold" size={15}/>
    </summary>
    <div className="entry-info">
      <strong>{plant.stage}</strong>
      {repo.description && <p>{repo.description}</p>}
      <p><GitFork size={14}/> {repo.forks.toLocaleString()} forks · {repo.branch ?? 'Branch unknown'}</p>
      {repo.id>0 && <><p>Created {date(repo.createdAt)}<br/>Updated {date(repo.updatedAt)}</p>
      <p>{repo.commits ? 'History checked ' + date(repo.commits.checkedAt) : 'Commit count unavailable'}</p></>}
      {focus && <button className="plain" onClick={() => focus(repo.id)}><Scan size={16}/> Focus tree</button>}
      {repo.url && <a href={repo.url} target="_blank" rel="noreferrer">View on GitHub <ArrowUpRight size={16}/></a>}
    </div>
  </details>;
}

function Collection({ garden, focus }: { garden: Snapshot; focus?: (id:number) => void }) {
  const { profile, repositories } = garden;
  const { cached, changes, progress, warning, connect, switchProfile, cancel } = useGarden();
  const [query, setQuery] = useState('');
  const [limit,setLimit] = useState(100);
  const results = repositories.filter(repo => repo.name.toLowerCase().includes(query.trim().toLowerCase()));
  const checked = repositories.filter(r => r.commits && !r.stale).length;
  const incomplete = !garden.complete || checked !== repositories.length;
  return <section className="collection">
    <div className="toolbar">
      <button className="plain" disabled={!!progress} onClick={() => switchProfile(true)}>
        <ArrowLeft size={16}/> Switch profile
      </button>
      {profile.id>0 && <button className="plain" onClick={() => progress ? cancel() : void connect(profile.login)}>
        {progress ? <><X size={16}/> Cancel</> : <><RefreshCw size={16}/> Refresh</>}
      </button>}
    </div>
    <h1 className="font-display">{profile.name || profile.login}</h1>
    {profile.id>0 && <a href={'https://github.com/' + profile.login} target="_blank" rel="noreferrer">@{profile.login} <ArrowUpRight size={15}/></a>}
    <p className="sync" role="status">{profile.id<0 ? "Demo · Simulated activity" : progress ? <><LoaderCircle size={15} className="spin"/>{progress}</> :
      <>{cached ? 'Cached' : 'Live'}{incomplete && ' · Incomplete'} · {date(garden.observedAt)}</>}</p>
    {warning && <p className="warning" role="alert">{warning}</p>}
    {!!changes?.newlyListed.length && <p className="caption">{changes.newlyListed.length} newly listed since your last sync.</p>}
    <h2 className="font-display">Repositories <span>{repositories.length}{!garden.complete && ' of ' + profile.public_repos + ' reported'}</span></h2>
    <p className="caption">{profile.id<0 ? 'Nine example projects. Choose a tree to inspect its growth.' : 'Counts cover all authors on the default branch.'}</p>
    {repositories.length > 0 && <div className="search"><Search size={17}/>
      <input type="search" placeholder="Find a repository" aria-label="Find a repository" value={query}
        onKeyDown={e => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing || !focus) return;
          const match = results.find(r => r.name.toLowerCase() === query.trim().toLowerCase()) ?? results[0];
          if (match) focus(match.id);
        }} onChange={e => setQuery(e.target.value)}/>
    </div>}
    {!repositories.length ? <p>{garden.complete ? 'This profile has no public repositories.' : 'Repository discovery is incomplete.'}</p> :
      !results.length ? <p>No matching repositories.</p> :
        results.slice(0,limit).map(repo => <Entry key={repo.id} repo={repo} focus={focus}/>)}
    {results.length > limit && <button className="plain" onClick={() => setLimit(limit + 100)}>Show more repositories</button>}
  </section>;
}

export function App() {
  const { ready, hydrate, garden, switching } = useGarden();
  useEffect(() => { void hydrate(); }, [hydrate]);
  const connected = ready && !!garden && !switching;
  const root = useRef<HTMLElement>(null);
  useEffect(() => { root.current?.scrollTo(0, 0); }, [connected]);
  if (connected) return <Garden key={garden.profile.id} garden={garden}/>;
  return <main ref={root} className="rooted">
    <header><Brand/><Help/></header>
    <div className="art"><img src={cover} alt="" fetchPriority="high"/></div>
    <div className="content">
      {!ready ? <p role="status">Opening ROOTED…</p> :
        <Connection/>}
    </div>
  </main>;
}

function Focus({ repo, garden, close }: { repo: Repository; garden: Snapshot; close: () => void }) {
  const cached = useGarden(s => s.cached);
  const plant = describe(repo,garden.observedAt,cached);
  return <aside className="focus-panel paper" aria-label="Selected repository">
    <button className="plain dismiss" onClick={close} aria-label="Return to overview"><X size={20}/></button>
    <p className="botanical"><Trees size={17}/>{plant.species} · {plant.stage}</p>
    <h2 className="font-display">{repo.name}</h2>
    <p className="caption">{repo.language ?? 'Language unknown'}{repo.fork && ' · Fork'}{repo.archived && ' · Archived, dormant'}</p>
    {repo.description && <p className="focus-desc">{repo.description}</p>}
    <div className="numbers">
      <span><GitCommitHorizontal size={17}/>{repo.commits?.count.toLocaleString() ?? 'Unknown'} commits</span>
      <span><Star size={15}/>{repo.stars.toLocaleString()} stars</span>
      <span><GitFork size={15}/>{repo.forks.toLocaleString()} forks</span>
    </div>
    {repo.id<0 ? <p className="caption">Demo · Simulated activity</p> : <p className="caption">{repo.branch ?? 'Branch unknown'} (all authors) · {repo.commits
      ? (plant.history === 'cached' ? 'Cached ' : 'Checked ') + date(repo.commits.checkedAt) : 'History unavailable'}</p>}
    {repo.url && <a href={repo.url} target="_blank" rel="noreferrer">View on GitHub <ArrowUpRight size={16}/></a>}
  </aside>;
}

function Garden({garden}: {garden: GardenSnapshot}) {
  const {profile,repositories} = garden;
  const { progress, cached, warning, connect, cancel, changes } = useGarden();
  const [selected,select] = useState<number>();
  const [reset,setReset] = useState(0);
  const [mode,setMode]=useState(savedLight);
  const [now,setNow]=useState(()=>localLight());
  const live=mode==='live';
  const light=live?now:mode;
  function setLight(key:Atmosphere|'live'){
    if(key==='live')setNow(localLight());
    setMode(key);
    try{localStorage.setItem('rooted.light',key);}catch{/* Session only */}
  }
  useEffect(()=>{
    if(!live)return;
    function tick(){setNow(localLight());}
    let timer:number;
    function schedule(){
      window.clearTimeout(timer);
      if(document.hidden)return;
      tick();
      timer=window.setTimeout(schedule,60000-Date.now()%60000+25);
    }
    schedule();
    document.addEventListener('visibilitychange',schedule);
    window.addEventListener('pageshow',schedule);
    return ()=>{
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange',schedule);
      window.removeEventListener('pageshow',schedule);
    };
  },[live]);
  const [quality,setQuality] = useState(savedQuality);
  const [sounds,setSounds]=useState(soundPrefs);
  const settings = useRef<HTMLDialogElement>(null);
  const [lost,setLost] = useState(false);
  const [attempt,retry] = useState(0);
  const failed = useCallback(() => setLost(true),[]);
  const panel = useRef<HTMLDialogElement>(null);
  const [browsing, setBrowsing] = useState(false);
  const inspect = () => {
    setBrowsing(true);
    panel.current?.showModal();
  };
  const focus = (id:number) => { panel.current?.close(); select(id); setReset(n => n+1); };
  const repo = repositories.find(r => r.id === selected);
  useEffect(()=>lost ? undefined : audio.enter(),[lost,attempt]);
  useEffect(()=>audio.configure(light,sounds),[light,sounds,lost,attempt]);
  useEffect(()=>audio.select(!!repo),[repo?.id]);
  function changeSound(next:typeof sounds){
    setSounds(next);
    try{localStorage.setItem('rooted.audio',JSON.stringify(next));}catch{/* Session only */}
    audio.configure(light,next);
    if(next.enabled)audio.unlock();
  }
  const status = !garden.complete || repositories.some(r => !r.commits || r.stale) ? ' · Incomplete' : '';
  const overview = () => { select(undefined); setReset(n => n+1); };
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) select(undefined);
    };
    window.addEventListener('keydown',escape);
    return () => window.removeEventListener('keydown',escape);
  },[]);
  const fallback = <div className="no-webgl">
    <header><Brand/><Help/></header>
    <p>3D is unavailable. Your repositories are still accessible.</p>
    <button className="plain" onClick={() => { setLost(false); retry(n => n+1); }}>Retry 3D</button>
    <Collection garden={garden}/>
  </div>;
  return <main className="rooted garden">
    {lost ? fallback : <CanvasErrorBoundary key={attempt} fallback={fallback}>
      <div className="viewport" onWheel={audio.interact} aria-label="3D garden. Drag to orbit, right-drag or use two fingers to pan, pinch or scroll to zoom.">
        <Suspense fallback={<p className="preparing" role="status">Growing your garden…</p>}>
          <World gesture={audio.interact} atmosphere={light} quality={quality} garden={garden} changes={changes} selected={repo?.id} reset={reset} select={select} cached={cached} failed={failed}/>
        </Suspense>
      </div>
      <div className="garden-head">
        <button className="paper identity" onClick={inspect} aria-label="Profile and repositories">
          <Brand/><span className="account">@{profile.login}<ChevronDown size={14}/></span>
        </button>
        {profile.id<0 ? <button className="paper connect-real" onClick={()=>useGarden.getState().switchProfile(true)}>Connect</button> : <button className="paper round" aria-label={progress ? 'Cancel' : 'Refresh'} title={progress ? 'Cancel' : 'Refresh'}
          onClick={() => progress ? cancel() : void connect(profile.login)}>
          {progress ? <X size={18}/> : <RefreshCw size={18}/>}
        </button>}
      </div>
      <dialog className="graphics" ref={settings} aria-label="Garden settings">
        <button className="plain dismiss" aria-label="Close settings" onClick={() => settings.current?.close()}><X size={20}/></button>
        <h2 className="font-display">Garden settings</h2>
        <h3>Graphics</h3>
        <div className="choices">
          {(['Auto','Low','Medium','High'] as Quality[]).map((name,i) => {
            const Icon=[Sparkles,Box,Layers,Boxes][i];
            return <button key={name} aria-pressed={quality===name} onClick={()=>{
              setQuality(name);
              try { localStorage.setItem('rooted.quality',name); } catch { /* session only */ }
              settings.current?.close();
            }}><Icon size={21} aria-hidden/>{name}</button>;
          })}
        </div>
        <label className="setting-line">Live time<input type="checkbox" checked={live} onChange={()=>setLight(live?light:'live')}/></label>
        <div className="choices times">
          {(Object.keys(lighting) as Atmosphere[]).map((key,i)=>{
            const Icon=[Sunrise,Sun,Sunset,MoonStar][i];
            return <button key={key} aria-pressed={key===light} onClick={()=>{
              setLight(key);
              settings.current?.close();
            }}><Icon size={21} aria-hidden/>{labels[key]}</button>;
          })}
        </div>
        <label className="setting-line">Garden sounds<input type="checkbox" checked={sounds.enabled} onChange={e=>changeSound({...sounds,enabled:e.target.checked})}/></label>
        <label className="setting-line">Volume<input type="range" min="0" max="100" value={Math.round(sounds.volume*100)} onChange={e=>changeSound({...sounds,volume:Number(e.target.value)/100})}/></label>
        {sounds.enabled && light==='Nighttime' && !tracks.night && <small>Night recording unavailable</small>}
      </dialog>
      <div className="world-status">
        <button className="paper" onClick={inspect}>
          <span role="status">{profile.id<0 ? "Demo · Simulated activity" : progress || ((cached ? 'Cached' : 'Live') + status + ' · ' + date(garden.observedAt))}</span>
        </button>
        {warning && <button className="paper warning" onClick={inspect}>{warning}</button>}
      </div>
      {!repositories.length && <div className="paper empty">
        <h1 className="font-display">{garden.complete ? 'An open meadow.' : 'Still discovering.'}</h1>
        <p>{garden.complete ? 'This profile has no public repositories.' : 'Repository discovery is incomplete.'}</p>
        <button className="plain" onClick={inspect}>View profile <ArrowRight size={16}/></button>
      </div>}
      {repo ? <Focus repo={repo} garden={garden} close={overview}/> :
      <nav className="garden-nav paper" hidden={browsing} aria-label="Garden controls">
        <button className="paper round" aria-label="Graphics settings" onClick={() => settings.current?.showModal()}><Settings2 size={20}/></button>
        <button className="paper browse" onClick={inspect}><Search size={19}/> Find a tree <span>{repositories.length}</span></button>
        <button className="paper round" onClick={overview} aria-label="Reset view" title="Reframe"><Scan size={21}/></button>
        <Share login={profile.login} demo={profile.id<0} statusLabel={(cached ? 'Cached' : 'Live') + status + ' · ' + date(garden.observedAt)}/>
      </nav>}
      <dialog ref={panel} onClose={() => setBrowsing(false)} className="index" aria-label="Profile and repositories">
        <button className="plain dismiss" onClick={() => panel.current?.close()} aria-label="Close"><X size={20}/></button>
        {browsing && <Collection garden={garden} focus={focus}/>}
        <p className="caption">Press Enter in search to focus a match. Drag to orbit. Use two fingers or right-drag to pan. Pinch or scroll to zoom. Tap a tree to focus.</p>
      </dialog>
    </CanvasErrorBoundary>}
  </main>;
}
