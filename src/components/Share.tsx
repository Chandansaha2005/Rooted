import { useRef, useState } from 'react';
import { Share2, X } from 'lucide-react';

export function Share({login, demo, statusLabel}: {login:string; demo:boolean; statusLabel?:string}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status,setStatus]=useState('');
  const url = new URL(location.pathname,location.origin);
  url.searchParams.set(demo?'demo':'garden',demo?'1':login);
  const text=demo?'Explore the ROOTED demo garden.':'Every commit grows something. Explore my GitHub garden on ROOTED.';
  async function send(native:boolean) {
    try {
      if(native) await navigator.share({title:'ROOTED.',text,url:url.href});
      else await navigator.clipboard.writeText(url.href);
      setStatus(native?'Shared':'Link copied');
    } catch(e) {
      setStatus(e instanceof DOMException && e.name==='AbortError'?'':'Select the link above to copy it manually.');
    }
  }
  function download(){
    const source=document.querySelector<HTMLCanvasElement>('.viewport canvas');
    const output=document.createElement('canvas');
    const ctx=output.getContext('2d');
    const failure=()=>setStatus('Garden unavailable. Try again after loading.');
    if(!source || !ctx || !source.width || !source.height) return failure();
    output.width=source.width;
    output.height=source.height;
    // Request a fresh render synchronously while the WebGL back buffer is valid.
    const request=new CustomEvent('rooted-capture',{cancelable:true});
    if(source.dispatchEvent(request)) return failure();
    ctx.drawImage(source,0,0);
    const size=Math.max(12, Math.round(output.width*.022));
    const compact=output.width<580;
    const bar=size*(compact?4.1:2.5);
    ctx.fillStyle='#f9f8ee';
    ctx.fillRect(0,output.height-bar,output.width,bar);
    ctx.fillStyle='#174e38';
    ctx.font='700 '+size+'px sans-serif';
    const caption=demo?'Demo · Simulated activity':'@'+login+(statusLabel?'  ·  '+statusLabel:'');
    const inner=output.width-2*size;
    ctx.fillText('ROOTED.   /   '+caption,size,output.height-size*(compact?2.36:.88),compact?inner:inner*.64);
    ctx.fillStyle='#5b685e';
    ctx.font='500 '+Math.round(size*.72)+'px sans-serif';
    ctx.textAlign=compact?'left':'right';
    ctx.fillText('Every commit grows something.',compact?size:output.width-size,output.height-size*.94,compact?inner:inner*.32);
    ctx.textAlign='left';
    output.toBlob(blob=>{
      if(!blob) return failure();
      const anchor=document.createElement('a');
      anchor.href=URL.createObjectURL(blob);
      anchor.download='ROOTED-'+login+'.png';
      anchor.click();
      setTimeout(()=>URL.revokeObjectURL(anchor.href),30000);
    });
  }
  return <>
    <button className="paper round" aria-label="Share garden" onClick={()=>{setStatus('');dialog.current?.showModal();}}><Share2 size={18}/></button>
    <dialog ref={dialog} className="share" aria-label="Share garden">
      <button className="plain dismiss" aria-label="Close sharing" onClick={()=>dialog.current?.close()}><X/></button>
      <h2 className="font-display">Share this garden</h2>
      <p>{demo?'This opens the simulated demo.':'The link opens public GitHub data for @'+login+'.'}</p>
      <input readOnly aria-label="Garden link" value={url.href} onFocus={e=>e.currentTarget.select()}/>
      <button className="primary" onClick={()=>void send(false)}>Copy garden link</button>
      {typeof navigator.share==='function' && <button className="plain" onClick={()=>void send(true)}>Share via device</button>}
      <button className="plain" onClick={download}>Download garden image</button>
      <div role="status">{status}</div>
    </dialog>
  </>;
}
