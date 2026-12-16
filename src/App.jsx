import React, { useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Search, Play, Heart, Tv, Radio, Compass, Clock3, Globe2, X, Volume2, Maximize, ChevronRight, LoaderCircle, AlertCircle } from 'lucide-react';
import { PLAYLIST_URL, parseM3U, categoryOf } from './lib/playlist';

const tabs = ['Home', 'TV Shows', 'Movies', 'Sports', 'News', 'Music', 'Star Sports', 'JioCinema', 'YouTube'];
const demo = [
  { name: 'World News', group: 'News', country: 'US', logo: '', url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', key: 'demo-news' },
  { name: 'Nature Live', group: 'Entertainment', country: 'GB', logo: '', url: 'https://test-streams.mux.dev/test_001/stream.m3u8', key: 'demo-nature' }
];

function Player({ channel, onClose }) {
  const videoRef = useRef(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !channel) return;
    let hls;
    setError('');
    if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hls.loadSource(channel.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_, data) => { if (data.fatal) setError('This stream is currently unavailable. Try another channel.'); });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) video.src = channel.url;
    else setError('Your browser does not support HLS playback.');
    return () => hls?.destroy();
  }, [channel]);
  if (!channel) return null;
  return <div className="player-backdrop" onClick={onClose}><div className="player-modal" onClick={e => e.stopPropagation()}>
    <div className="player-top"><div><span className="live-dot"/> LIVE NOW <b>{channel.name}</b></div><button className="icon-btn" onClick={onClose}><X/></button></div>
    <div className="video-wrap"><video ref={videoRef} controls autoPlay playsInline/><div className="player-error">{error && <><AlertCircle/><span>{error}</span></>}</div></div>
    <div className="player-bottom"><span>{channel.group || 'Live TV'} · {channel.country || 'International'}</span><button className="text-button" onClick={() => videoRef.current?.requestFullscreen()}><Maximize size={16}/> Full screen</button></div>
  </div></div>;
}

function ChannelCard({ channel, onPlay, favorite, onFavorite, index }) {
  const initials = channel.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  return <article className="channel-card" style={{'--delay': index * 25 + 'ms'}}>
    <button className="poster" onClick={() => onPlay(channel)} aria-label={'Watch ' + channel.name}>
      {channel.logo ? <img src={channel.logo} alt="" loading="lazy" onError={e=>e.currentTarget.style.display='none'}/> : <div className="poster-mark">{initials || <Tv/>}</div>}
      <span className="poster-play"><Play fill="currentColor" size={18}/></span><span className="live-pill"><i/> LIVE</span>
    </button>
    <div className="card-meta"><div className="card-title"><strong title={channel.name}>{channel.name}</strong><small>{channel.group || 'Live TV'}</small></div>
      <button className={'favorite ' + (favorite ? 'active' : '')} onClick={() => onFavorite(channel.key)} aria-label="Toggle favorite"><Heart size={17} fill={favorite ? 'currentColor' : 'none'}/></button>
    </div>
  </article>;
}

export default function App() {
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('Home');
  const [activeChannel, setActiveChannel] = useState(null);
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('manu-rao-tv-favorites') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [showFavorites, setShowFavorites] = useState(false);
  const [country, setCountry] = useState('All countries');
  const [youtubeQuery, setYoutubeQuery] = useState('');
  const [youtubeVideo, setYoutubeVideo] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch(PLAYLIST_URL, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error('Playlist could not be loaded'); return r.text(); })
      .then(text => { const parsed = parseM3U(text); setChannels(parsed); if (!parsed.length) setLoadError('The playlist loaded but contained no channels.'); })
      .catch(err => { if (err.name !== 'AbortError') setLoadError('We could not load the public playlist. Check your connection or try again.'); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    try { localStorage.setItem('manu-rao-tv-favorites', JSON.stringify(favorites)); } catch { /* storage may be unavailable */ }
  }, [favorites]);
  const countries = useMemo(() => ['All countries', ...new Set(channels.map(c=>c.country).filter(Boolean).sort())], [channels]);
  const filtered = useMemo(() => {
    let list = channels;
    if (showFavorites) list = list.filter(c=>favorites.includes(c.key));
    if (country !== 'All countries') list = list.filter(c=>c.country === country);
    if (activeTab === 'Star Sports') list = list.filter(c => /star\s*sports/i.test(c.name));
    else if (activeTab !== 'Home' && activeTab !== 'YouTube' && activeTab !== 'JioCinema') { const category = activeTab === 'TV Shows' ? 'Entertainment' : activeTab; list = list.filter(c=>categoryOf(c) === category); }
    if (query.trim()) list = list.filter(c => (c.name + ' ' + c.group + ' ' + c.country + ' ' + c.language).toLowerCase().includes(query.toLowerCase()));
    return list;
  }, [channels, showFavorites, favorites, country, activeTab, query]);
  const toggleFavorite = key => setFavorites(prev => prev.includes(key) ? prev.filter(x=>x!==key) : [...prev,key]);
  const featured = channels.find(c => /news|world|bbc|cnn/i.test(c.name)) || channels[0] || demo[0];
  const displayList = filtered.slice(0, 120);
  const serviceTab = activeTab === 'Star Sports' || activeTab === 'JioCinema';
  const shelves = showFavorites || query.trim() || (activeTab !== 'Home' && activeTab !== 'YouTube' && activeTab !== 'JioCinema')
    ? [{ title: showFavorites ? 'My list' : query.trim() ? 'Search results' : activeTab, items: displayList }]
    : [
        { title: 'Popular on MANU.RAO.TV', items: channels.slice(0, 24) },
        { title: 'News from around the world', items: channels.filter(c => categoryOf(c) === 'News').slice(0, 24) },
        { title: 'Live sports', items: channels.filter(c => categoryOf(c) === 'Sports').slice(0, 24) },
        { title: 'Movies & entertainment', items: channels.filter(c => ['Movies', 'Entertainment'].includes(categoryOf(c))).slice(0, 24) },
        { title: 'Music & more', items: channels.filter(c => ['Music', 'Kids'].includes(categoryOf(c))).slice(0, 24) }
      ].filter(shelf => shelf.items.length);

  return <div className="app-shell">
    <header className="topbar"><a className="brand" href="#" aria-label="MANU.RAO.TV home"><span className="brand-icon brand-n">N</span><span className="brand-wordmark">MANU.RAO.TV</span></a>
      <nav className="main-nav">{tabs.map(tab=><button key={tab} className={activeTab===tab?'selected':''} onClick={()=>{setActiveTab(tab);setShowFavorites(false);}}>{tab}</button>)}</nav>
      <div className="top-actions"><label className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search channels..."/>{query && <button onClick={()=>setQuery('')}><X size={14}/></button>}</label>
        <button className={'profile-btn ' + (showFavorites?'profile-active':'')} title="My list" onClick={()=>setShowFavorites(v=>!v)}><Heart size={18}/></button></div>
    </header>

    <main>
      {activeTab === 'YouTube' ? <section className="youtube-hub"><div className="youtube-heading"><span className="youtube-playmark">▶</span><div><div className="youtube-kicker">VIDEO DISCOVERY</div><h1>YouTube</h1><p>Search videos and watch them on YouTube.</p></div></div><form className="youtube-search" onSubmit={e=>{e.preventDefault();if(youtubeQuery.trim())window.open('https://www.youtube.com/results?search_query='+encodeURIComponent(youtubeQuery.trim()),'_blank','noopener,noreferrer');}}><input value={youtubeQuery} onChange={e=>setYoutubeQuery(e.target.value)} placeholder="Search YouTube videos..." aria-label="Search YouTube videos"/><button type="submit"><Search size={18}/> Search</button></form><div className="youtube-feature-grid"><a className="youtube-feature-card" href="https://www.youtube.com/feed/trending" target="_blank" rel="noreferrer"><span className="youtube-card-icon">▶</span><b>Trending</b><small>Explore what's popular</small></a><a className="youtube-feature-card" href="https://www.youtube.com/feed/subscriptions" target="_blank" rel="noreferrer"><span className="youtube-card-icon">◎</span><b>Subscriptions</b><small>See your subscribed channels</small></a><a className="youtube-feature-card" href="https://www.youtube.com/shorts" target="_blank" rel="noreferrer"><span className="youtube-card-icon">▣</span><b>YouTube Shorts</b><small>Quick videos and highlights</small></a></div><p className="youtube-footnote">YouTube search and videos open on YouTube. Sign in there to access your personal subscriptions.</p></section> : serviceTab ? <section className="service-hub"><div className="service-kicker">STREAMING DESTINATIONS</div><h1>{activeTab === 'Star Sports' ? 'Star Sports' : 'JioCinema'}</h1><p>{activeTab === 'Star Sports' ? 'Find available Star Sports live channels in the public playlist, or open the official sports destination.' : 'JioCinema content is now part of JioHotstar. Open the official destination to explore movies, shows and sports.'}</p>{activeTab === 'Star Sports' ? <><a className="service-cta" href="https://www.hotstar.com/in/sports" target="_blank" rel="noreferrer">Open sports on JioHotstar ↗</a><div className="service-channel-title">Star Sports channels in playlist</div>{loading ? <div className="loading-state"><LoaderCircle className="spin"/> Loading channels...</div> : filtered.length ? <div className="channel-grid service-channel-grid">{filtered.slice(0,60).map((channel,i)=><ChannelCard key={channel.key} channel={channel} index={i} onPlay={setActiveChannel} favorite={favorites.includes(channel.key)} onFavorite={toggleFavorite}/>)}</div> : <div className="empty-state"><Tv/><h3>No Star Sports channels found</h3><p>There are no matching Star Sports entries in the current public playlist.</p></div>}</> : <><a className="service-cta" href="https://www.hotstar.com/in/home" target="_blank" rel="noreferrer">Open JioHotstar ↗</a><div className="service-note">JioCinema and JioHotstar services have been brought together under JioHotstar. Sign in on the official service to access available content.</div></>}</section> : <>
      <section className="hero">
        <div className="hero-art"><div className="hero-orb orb-one"/><div className="hero-orb orb-two"/><div className="hero-grid"/></div>
        <div className="hero-copy"><div className="eyebrow hero-series"><span className="series-n">N</span> SERIES</div>
          <h1>Stories worth<br/>staying up for.</h1>
          <p>Binge-worthy stories. Anytime. Anywhere.</p>
          <div className="hero-actions"><button className="primary-btn" onClick={()=>setActiveChannel(featured)}><Play size={17} fill="currentColor"/> Play</button><button className="hero-list-btn" onClick={()=>toggleFavorite(featured.key)}><span>＋</span> My List</button></div>
        </div>
        <div className="hero-feature"><div className="feature-frame"><div className="feature-rings"/><div className="feature-center">{featured.logo ? <img className="feature-logo" src={featured.logo} alt=""/> : <Radio size={42}/>}<span className="feature-title">{featured.name || 'LIVE TV'}</span><small>{featured.group || 'FEATURED CHANNEL'}</small></div><div className="feature-label"><i/> NOW STREAMING <span>·</span> LIVE</div></div></div>
        <div className="hero-bottom"><span>01 / DISCOVER</span><span>LIVE TV, REIMAGINED</span></div>
      </section>

      <section className="content-section">
        <div className="section-heading"><div><div className="eyebrow muted-eyebrow">{showFavorites?'YOUR COLLECTION':'EXPLORE THE WORLD'}</div><h2>{showFavorites?'My List':query?'Search results':activeTab === 'Home'?'Trending Now':activeTab}</h2><p>{showFavorites?'Your saved channels, all in one place.':'Find something interesting. Stay a little longer.'}</p></div>
          <div className="filters"><select value={country} onChange={e=>setCountry(e.target.value)} aria-label="Filter by country">{countries.map(c=><option key={c}>{c}</option>)}</select><span>{filtered.length.toLocaleString()} channels</span></div>
        </div>
        {loading ? <div className="loading-state"><LoaderCircle className="spin"/><span>Finding your channels...</span></div> :
          loadError && channels.length===0 ? <div className="empty-state"><AlertCircle/><h3>We hit a little pause.</h3><p>{loadError}</p><button className="secondary-btn" onClick={()=>location.reload()}>Try again</button></div> :
          shelves.length ? shelves.map(shelf => <div className="shelf" key={shelf.title}>
            <div className="shelf-title"><h3>{shelf.title}</h3><span>Explore all <ChevronRight size={15}/></span></div>
            <div className="channel-grid">{shelf.items.map((channel,i)=><ChannelCard key={channel.key} channel={channel} index={i} onPlay={setActiveChannel} favorite={favorites.includes(channel.key)} onFavorite={toggleFavorite}/>)}</div>
          </div>) :
          <div className="empty-state"><Compass/><h3>Nothing on this frequency.</h3><p>Try another search or explore a different category.</p><button className="secondary-btn" onClick={()=>{setQuery('');setCountry('All countries');setShowFavorites(false);setActiveTab('Home');}}>Clear filters</button></div>}
      </section>
      </>}
    </main>
    <footer><a className="brand footer-brand" href="#"><span className="brand-icon"><Radio size={18}/></span>MANU.RAO.TV</a><span>Stories worth staying up for. Streaming links provided by public playlists.</span><span>© {new Date().getFullYear()} MANU.RAO.TV</span></footer>
    <Player channel={activeChannel} onClose={()=>setActiveChannel(null)}/>
  </div>;
}