import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BookMarked, CircleHelp, GitCommitHorizontal,
  GitFork, LoaderCircle, LockKeyhole, RefreshCw, Search, Star, X,
} from 'lucide-react';
import { useGarden } from './store/useGarden.ts';
import type { Repository, Snapshot } from './services/github/model.ts';
import cover from './assets/ginkgo.webp';
import './styles/connect.css';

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
      <p>Each repository is a future tree. Its language determines the species, commits shape its growth and stars add golden fruit.</p>
      <p>Counts include all authors on the default branch. GitHub limits public requests, so some counts may take another refresh.</p>
      <p>ROOTED saves public snapshots in this browser. Clear site data to remove them.</p>
    </dialog>
  </>;
}

function Connection() {
  const { connect, progress, warning, switching, switchProfile, garden, cancel } = useGarden();
  const [input, setInput] = useState('');
  return <form className="connect-form" onSubmit={event => {
    event.preventDefault();
    if (!progress) void connect(input);
  }}>
    {switching && garden && <button className="plain back" type="button" disabled={!!progress}
      onClick={() => switchProfile(false)}><ArrowLeft size={17}/> Back to @{garden.profile.login}</button>}
    <h1 className="font-display">{switching ? 'Switch profiles' : <>Every commit<br/>grows something<span>.</span></>}</h1>
    <p className="intro">Enter a GitHub username to discover the public repositories behind your garden.</p>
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
  </form>;
}

function Entry({ repo }: { repo: Repository }) {
  const count = repo.commits?.count;
  return <details className="entry">
    <summary>
      <BookMarked size={19}/>
      <span className="name">{repo.name}<small>{repo.language ?? 'Language unknown'}
        {repo.fork && ' · Fork'}{repo.archived && ' · Archived'}</small></span>
      <span className="metric" title="GitHub stars"><Star size={15} aria-label="Stars"/>{repo.stars.toLocaleString()}</span>
      <span className="metric" title="Default-branch commits"><GitCommitHorizontal size={17} aria-label="Commits"/>
        {count === undefined ? 'Unknown' : count.toLocaleString()}{repo.stale && ' (cached)'}</span>
    </summary>
    <div className="entry-info">
      {repo.description && <p>{repo.description}</p>}
      <p><GitFork size={14}/> {repo.forks.toLocaleString()} forks · {repo.branch ?? 'Branch unknown'}</p>
      <p>Created {date(repo.createdAt)}<br/>Updated {date(repo.updatedAt)}</p>
      <p>{repo.commits ? 'History checked ' + date(repo.commits.checkedAt) : 'Commit count unavailable'}</p>
      <a href={repo.url} target="_blank" rel="noreferrer">View on GitHub <ArrowUpRight size={16}/></a>
    </div>
  </details>;
}

function Collection({ garden }: { garden: Snapshot }) {
  const { profile, repositories } = garden;
  const { cached, changes, progress, warning, connect, switchProfile, cancel } = useGarden();
  const [query, setQuery] = useState('');
  const results = repositories.filter(repo => repo.name.toLowerCase().includes(query.trim().toLowerCase()));
  const checked = repositories.filter(r => r.commits && !r.stale).length;
  const incomplete = !garden.complete || checked !== repositories.length;
  return <section className="collection">
    <div className="toolbar">
      <button className="plain" disabled={!!progress} onClick={() => switchProfile(true)}>
        <ArrowLeft size={16}/> Switch profile
      </button>
      <button className="plain" onClick={() => progress ? cancel() : void connect(profile.login)}>
        {progress ? <><X size={16}/> Cancel</> : <><RefreshCw size={16}/> Refresh</>}
      </button>
    </div>
    <h1 className="font-display">{profile.name || profile.login}</h1>
    <a href={'https://github.com/' + profile.login} target="_blank" rel="noreferrer">@{profile.login} <ArrowUpRight size={15}/></a>
    <p className="sync" role="status">{progress ? <><LoaderCircle size={15} className="spin"/>{progress}</> :
      <>{cached ? 'Cached' : 'Live'}{incomplete && ' · Incomplete'} · {date(garden.observedAt)}</>}</p>
    {warning && <p className="warning" role="alert">{warning}</p>}
    {!!changes?.newlyListed.length && <p className="caption">{changes.newlyListed.length} newly listed since your last sync.</p>}
    <h2 className="font-display">Repositories <span>{repositories.length}{!garden.complete && ' of ' + profile.public_repos + ' reported'}</span></h2>
    <p className="caption">Public repositories owned by @{profile.login}. Commit counts cover all authors on each default branch.</p>
    {repositories.length > 0 && <div className="search"><Search size={17}/>
      <input type="search" placeholder="Find a repository" aria-label="Find a repository" value={query} onChange={e => setQuery(e.target.value)}/>
    </div>}
    {!repositories.length ? <p>{garden.complete ? 'This profile has no public repositories.' : 'Repository discovery is incomplete.'}</p> :
      !results.length ? <p>No matching repositories.</p> :
        results.map(repo => <Entry key={repo.id} repo={repo}/>)}
  </section>;
}

export function App() {
  const { ready, hydrate, garden, switching } = useGarden();
  useEffect(() => { void hydrate(); }, [hydrate]);
  const connected = ready && !!garden && !switching;
  const root = useRef<HTMLElement>(null);
  useEffect(() => { root.current?.scrollTo(0, 0); }, [connected]);
  return <main ref={root} className={'rooted' + (connected ? ' connected' : '')}>
    <header><Brand/><Help/></header>
    <div className="art"><img src={cover} alt="" fetchPriority="high"/></div>
    <div className="content">
      {!ready ? <p role="status">Opening ROOTED…</p> :
        connected ? <Collection garden={garden} key={garden.profile.id}/> : <Connection/>}
    </div>
  </main>;
}
