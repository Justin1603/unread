import {useEffect,useState} from 'react';
import {fileNameForCard,renderSessionCard,sessionCardData} from './session-card.mjs';

type Data=ReturnType<typeof sessionCardData>;
type Format='square'|'story';
type ImageResult={url:string;file:File;fallback:boolean};
export function SessionCard({data}:{data:Data}){
  const [format,setFormat]=useState<Format>('square');
  const [image,setImage]=useState<ImageResult|null>(null);
  const [error,setError]=useState('');const [message,setMessage]=useState('');const [retry,setRetry]=useState(0);const [sharing,setSharing]=useState(false);
  // The preview is the PNG itself, so the downloaded/shared content is exactly what is shown.
  useEffect(()=>{let cancelled=false;let url='';setImage(null);setError('');setMessage('');
    renderSessionCard(data,format).then(({blob,fallback})=>{if(cancelled)return;url=URL.createObjectURL(blob);setImage({url,file:new File([blob],fileNameForCard(data.day,format),{type:'image/png'}),fallback});}).catch(()=>{if(!cancelled)setError('Could not prepare the image. Your session is saved.');});
    return()=>{cancelled=true;if(url)URL.revokeObjectURL(url);};
  },[data,format,retry]);
  const save=()=>{if(!image)return;const link=document.createElement('a');link.href=image.url;link.download=image.file.name;document.body.appendChild(link);link.click();link.remove();setMessage('Image download requested. Check your downloads or photo files.');};
  const share=async()=>{if(!image||sharing)return;const payload={files:[image.file]};
    // Invoke native sharing directly from the click, without waiting on image generation.
    try{if(!navigator.share||!navigator.canShare?.(payload)){save();setMessage('Image download requested. Share it from your downloads or photos.');return;}setSharing(true);await navigator.share(payload);setMessage('Share sheet completed.');}
    catch(err){if(err instanceof DOMException&&err.name==='AbortError')return;setMessage('Sharing unavailable. Use Save image instead.');}finally{setSharing(false);}};
  return <section className="session-share" aria-label="Share your reading session">
    <div className="share-heading"><h2>Your reading card</h2><div className="share-formats" role="group" aria-label="Card format"><button type="button" aria-pressed={format==='square'} onClick={()=>setFormat('square')}>Post</button><button type="button" aria-pressed={format==='story'} onClick={()=>setFormat('story')}>Story</button></div></div>
    <div className={`share-preview ${format}`} aria-busy={!image&&!error}>
      {image?<img src={image.url} alt={`Reading session: ${data.title}, ${data.duration}, ${data.xp} XP, ${data.streak} day streak${data.pages===null?'':`, ${data.pages} pages read`}.`}/>:<div className="share-loading" role="status">{error?'Image unavailable':'Preparing your card…'}</div>}
    </div>
    {image?.fallback&&<p className="caption">Cover unavailable. Using a book placeholder.</p>}
    {error&&<div className="error" role="alert">{error} <button className="text-button" onClick={()=>setRetry(v=>v+1)}>Retry</button></div>}
    <div className="share-actions"><button className="primary" type="button" disabled={!image||sharing} onClick={share}>Share card <span aria-hidden="true">↗</span></button><button className="outline" type="button" disabled={!image||sharing} onClick={save}>Save image</button></div>
    {message&&<p className="caption" role="status">{message}</p>}
    <p className="caption">Only the details in this preview are included. Nothing is posted automatically.</p>
  </section>;
}
