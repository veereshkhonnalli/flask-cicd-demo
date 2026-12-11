import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import React from 'react';
import './style.css';

const icons = {
  album: <><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8.5" cy="10" r="1.4"/><path d="m5 17 4-3 3 2 4-5 4 5"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  heart: <path d="M12 20S4 15 4 9.5a4 4 0 0 1 8-1 4 4 0 0 1 8 1C20 15 12 20 12 20Z"/>,
  lock: <><rect x="6" y="10" width="12" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3m-3 4v2"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
};

function Icon({ name }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}

function AlbumArt() {
  return <svg className="art" aria-hidden="true" viewBox="0 0 410 290" fill="none">
    <defs>
      <pattern id="gingham" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M0 0h26v13H0z" fill="#e1a690" opacity=".25"/><path d="M0 0h13v26H0z" fill="#e1a690" opacity=".25"/></pattern>
    </defs>
    <circle cx="215" cy="148" r="116" fill="#f4dfcc"/>
    <circle cx="215" cy="148" r="116" fill="url(#gingham)"/>
    <g transform="rotate(14 255 144)"><rect x="170" y="57" width="156" height="186" rx="8" fill="#aa7864" opacity=".17"/><rect x="167" y="52" width="156" height="186" rx="8" fill="#fff9ee"/><rect x="178" y="63" width="134" height="139" rx="3" fill="#d7dbba"/><path d="M181 165q42-95 130 0v37H179Z" fill="#b3bc91"/><path d="M240 140q-22-48-44-36m44 36q4-54 36-61m-36 61q22-36 54-30" stroke="#fdf5dd" strokeWidth="3" strokeLinecap="round"/></g>
    <g transform="rotate(-12 181 149)"><rect x="91" y="53" width="161" height="197" rx="8" fill="#aa7864" opacity=".2"/><rect x="87" y="48" width="161" height="197" rx="8" fill="#fffaf2"/><rect x="99" y="60" width="137" height="144" rx="4" fill="#ecd2b9"/>
    <path d="M115 177q51-34 104-4v31H99v-16Z" fill="#e6bda0"/><circle cx="138" cy="112" r="16" fill="#bd8a64"/><circle cx="198" cy="112" r="16" fill="#bd8a64"/><circle cx="167" cy="141" r="42" fill="#c99670"/><ellipse cx="167" cy="153" rx="21" ry="15" fill="#efd0ae"/><circle cx="151" cy="134" r="2.6" fill="#593b30"/><circle cx="183" cy="134" r="2.6" fill="#593b30"/><path d="M163 149q4-3 8 0l-4 5z" fill="#593b30"/><path d="M167 154q-3 6-7 2m7-2q3 6 7 2" stroke="#593b30" strokeWidth="1.4" strokeLinecap="round"/><path d="M168 220c-7-9-15 2 0 9 15-7 7-18 0-9Z" fill="#c67863"/></g>
    <path d="M69 94v22m-11-11h22m249 101v20m-10-10h20m-12-161v14m-7-7h14" stroke="#be765e" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="68" cy="189" r="3" fill="#ba765d"/><circle cx="345" cy="137" r="4" fill="#ba765d"/>
  </svg>;
}

async function requestPhotos(options) {
  const response = await fetch('/api/photos', options);
  if (!response.ok) {
    const details = await response.json().catch(() => null);
    throw new Error(details?.error || 'Could not reach the gallery. Try again.');
  }
  return response.json();
}

const dateLabel = seconds => new Date(seconds * 1000).toLocaleDateString(undefined, {
  month: 'long', day: 'numeric', year: 'numeric',
});

function App() {
  const [photos, setPhotos] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(null);
  const picker = useRef(null);
  const dialog = useRef(null);
  const reload = useCallback(async () => {
    setLoadError('');
    try { setPhotos(await requestPhotos()); }
    catch (error) { setLoadError(error.message); }
  }, []);

  useEffect(() => { reload(); }, [reload]);
  useEffect(() => {
    if (selected && !dialog.current.open) dialog.current.showModal();
  }, [selected]);

  async function addPhotos(event) {
    const files = Array.from(event.target.files);
    event.target.value = '';
    if (!files.length) return;
    setBusy(true);
    setNotice({ text: `Adding ${files.length === 1 ? 'a photo' : `${files.length} photos`}…` });
    let saved = 0;
    const errors = [];
    for (const file of files) {
      try {
        if (file.size > 15 * 1024 * 1024) throw new Error('Choose a photo no larger than 15 MB.');
        const body = new FormData();
        body.append('photo', file);
        await requestPhotos({ method: 'POST', body, headers: { 'X-Gallery-Upload': '1' } });
        saved++;
      } catch (error) { errors.push(`${file.name}: ${error.message}`); }
    }
    setNotice({ text: saved ? `Added ${saved} ${saved === 1 ? 'photo' : 'photos'}.` : 'No photos were added.', errors });
    await reload();
    setBusy(false);
  }

  function addButton(text = 'Add photos', className = '') {
    return <button className={`primary ${className}`} type="button" onClick={() => picker.current.click()} disabled={busy}>
      <Icon name="plus" />{text}
    </button>;
  }

  return <>
    <header className="top"><div className="wrap top-inner">
      <div className="brand"><span className="brand-mark"><Icon name="heart" /></span> Little Moments</div>
      <span className="local"><Icon name="lock" /> Local album</span>
    </div></header>
    <main className="wrap">
      <section className="hero" aria-labelledby="title">
        <div className="hero-copy"><p className="eyebrow"><span /> THE FAMILY ALBUM</p>
          <h1 id="title">Little moments,<br/><em>big memories.</em></h1>
          <p className="intro">From sleepy smiles to tiny firsts, keep all your favorite baby photos together in one place.</p>
          {addButton()}
        </div>
        <AlbumArt />
      </section>
      <input hidden type="file" accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif" multiple ref={picker} onChange={addPhotos} />
      <section className="gallery" aria-labelledby="gallery-title" aria-busy={busy}>
        <div className="section-head"><div><p className="eyebrow">THE COLLECTION</p><h2 id="gallery-title">Photo album</h2></div>
          {photos && <span className="count">{photos.length} {photos.length === 1 ? 'photo' : 'photos'}</span>}
        </div>
        {notice && <div className={`notice ${notice.errors?.length ? 'error' : ''}`} role="status">
          {notice.text}{notice.errors?.length > 0 && <ul>{notice.errors.map((error, index) => <li key={index}>{error}</li>)}</ul>}
        </div>}
        {loadError ? <div className="empty"><p role="alert">{loadError}</p><button className="outline" onClick={reload}>Try again</button></div>
          : photos === null ? <div className="empty" role="status">Loading your photos…</div>
          : photos.length === 0 ? <div className="empty">
            <span className="empty-mark"><Icon name="album" /></span>
            <h3>Your first memory goes here</h3>
            <p>Pick photos from your phone or computer to start the album.</p>
            {addButton('Add your first photos', 'outline')}
            <small>JPG, PNG, WebP or GIF · up to 15 MB each</small>
          </div> : <ul className="grid">{photos.map((photo, index) => <li key={photo.id}>
            <button className="photo" type="button" onClick={() => setSelected(photo)} aria-label={`View photo ${index + 1}, added ${dateLabel(photo.addedAt)}`}>
              <img src={photo.url} alt="" loading="lazy" /><span>{dateLabel(photo.addedAt)}</span>
            </button>
          </li>)}</ul>}
      </section>
    </main>
    <footer className="wrap footer"><Icon name="heart" /> Little Moments <span>Photos stay on your computer.</span></footer>
    <dialog ref={dialog} aria-label="Photo preview" onClose={() => setSelected(null)}>
      <button type="button" className="close" aria-label="Close photo" onClick={() => dialog.current.close()}><Icon name="close"/></button>
      {selected && <><img src={selected.url} alt="Selected album photo" /><p>Added {dateLabel(selected.addedAt)}</p></>}
    </dialog>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
