import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Activity, Users, ListMusic, Search, Plus, X, Play, Pause, SkipBack, SkipForward,
  Repeat, Repeat1, Shuffle, SlidersHorizontal, Library, ListPlus, Headphones, ChevronRight } from 'lucide-react';
import type { Track, Playlist } from './types';
import { THEMES } from './theme';
import { useRoom, tg } from './room';
import { Cover } from './components/Cover';
import { LiquidGlassCard } from './components/LiquidGlassCard';
import './player.css';
import { AudioPlayer } from './components/AudioPlayer';
import { PlaylistModal } from './components/PlaylistModal';
import { EqualizerModal, EQ_PRESETS, EqPresetId } from './components/EqualizerModal';


const tabs = [
  ['Player', Headphones], ['Search', Search], ['Queue', ListMusic], ['Room', Users]
] as const;
const clock = (ms: number) => Math.floor(ms/60000) + ':' + String(Math.floor(ms/1000)%60).padStart(2,'0');

function loadLists(): Playlist[] {
  try {
    const saved = JSON.parse(localStorage.getItem('beatwave_user_playlists') || '[]');
    return Array.isArray(saved) ? saved.filter(p => p && Array.isArray(p.tracks)) : [];
  } catch { return []; }
}

export const App: React.FC = () => {
  const { room, user, queue, error, connection, received, request, refresh } = useRoom();
  const [tab, setTab] = useState(0);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Track[]>([]);
  const [searchStatus, setSearchStatus] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(performance.now());
  const [drag, setDrag] = useState<number>();
  const [playlists, setPlaylists] = useState(loadLists);
  const activeThemeConfig = THEMES.cyan;
  const [isPlaylistModalOpen, setIsPlaylistModalOpen] = useState(false);
  const [trackToAddToPlaylist, setTrackToAddToPlaylist] = useState<Track | null>(null);

  // 5-Band Equalizer State (from Musify)
  const [isEqualizerOpen, setIsEqualizerOpen] = useState(false);
  const [eqEnabled, setEqEnabled] = useState(false);
  const [eqPreset, setEqPreset] = useState<EqPresetId | 'custom'>('balanced');
  const [eqGains, setEqGains] = useState<number[]>(EQ_PRESETS.balanced.gains);

  // Playlist Handlers
  const handleCreatePlaylist = useCallback((title: string, description?: string) => {
    const newPl: Playlist = {
      id: `pl-${Date.now()}`,
      title,
      description,
      tracks: [],
      gradient: `linear-gradient(135deg, ${activeThemeConfig.secondary}, ${activeThemeConfig.primary})`,
      created_at: new Date().toISOString()
    };
    setPlaylists(prev => [newPl, ...prev]);
  }, [activeThemeConfig]);

  const handleDeletePlaylist = useCallback((playlistId: string) => {
    if (window.confirm("Delete this playlist from this device?")) setPlaylists(prev => prev.filter(p => p.id !== playlistId));
  }, []);

  const handleAddTrackToPlaylist = useCallback((playlistId: string, track: Track) => {
    setPlaylists(prev => prev.map(p => {
      if (p.id === playlistId) {
        if (p.tracks.some(t => t.provider === track.provider && t.provider_track_id === track.provider_track_id)) return p;
        return { ...p, tracks: [...p.tracks, track] };
      }
      return p;
    }));
  }, []);

  const handleRemoveTrackFromPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists(prev => prev.map(p => {
      if (p.id === playlistId) {
        return { ...p, tracks: p.tracks.filter(t => t.id !== trackId) };
      }
      return p;
    }));
  }, []);


  const pb = room?.playback_state;
  const current = pb?.current_queue_item;
  const track = current?.track;
  const playing = pb?.status === 'playing';
  const dj = room?.is_dj || room?.is_admin;
  const duration = track?.duration_ms || 0;
  const elapsed = Math.min(duration, (pb?.position_ms || 0) +
    (playing ? Math.max(0, now - received) * pb.playback_rate : 0));
  const lock = useRef(false);

  useEffect(() => {
    document.body.classList.add('theme-cyan');
    try { localStorage.setItem('beatwave_user_playlists', JSON.stringify(playlists)); }
    catch { setNotice('Could not save playlists on this device'); }
  }, [playlists]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3200);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setNow(performance.now()), 250);
    return () => clearInterval(timer);
  }, [playing]);
  useEffect(() => { setDrag(undefined); }, [current?.id]);
  useEffect(() => {
    window.scrollTo(0,0);
    const back = tg?.BackButton;
    if (!back) return;
    const close = () => {
      if (isEqualizerOpen) setIsEqualizerOpen(false);
      else if (isPlaylistModalOpen) setIsPlaylistModalOpen(false);
      else setTab(0);
    };
    if (tab || isEqualizerOpen || isPlaylistModalOpen) back.show();
    else back.hide();
    back.onClick(close);
    return () => back.offClick(close);
  }, [tab, isEqualizerOpen, isPlaylistModalOpen]);

  useEffect(() => {
    if (tab !== 1 || !room) return;
    let cancelled = false;
    setSearchStatus('Searching…');
    setResults([]);
    const timer = setTimeout(async () => {
      try {
        const data = await request('/search', {query: query.trim() || 'demo'});
        if (cancelled) return;
        setResults(data.results);
        setSearchStatus(data.results.length ? '' : 'No matching demos. Try another title.');
      } catch {
        if (!cancelled) setSearchStatus('Search unavailable. Reopen Search to retry.');
      }
    }, 240);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query, tab, room?.id]);

  async function mutate(work: () => Promise<string>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try { setNotice(await work()); }
    catch (err: any) { setNotice(err.message || 'Please try again'); }
    finally { refresh.current(); lock.current = false; setBusy(false); }
  }
  function control(action: string, body = {}) {
    return mutate(async () => {
      await request('/controls/' + action, body);
      return action === 'shuffle' ? 'Queue shuffled' : '';
    });
  }
  const add = (t: Track) => request('/requests', {
    provider: t.provider, provider_track_id: t.provider_track_id, play_now: false
  });
  const handlePlayPlaylist = (list: Playlist) => mutate(async () => {
    let count = 0;
    for (const t of list.tracks) {
      try { await add(t); count++; }
      catch (e: any) { return count + ' added. ' + e.message; }
    }
    return count + ' tracks added';
  });
  function library(t?: Track) {
    setTrackToAddToPlaylist(t || null);
    setIsPlaylistModalOpen(true);
  }
  function row(t: Track, detail: string, buttons: React.ReactNode, key: string) {
    return <div className="song" key={key}>
      <div className={'thumb ' + t.provider_track_id}><Activity size={21}/></div>
      <div className="copy"><strong>{t.title}</strong><small>{detail}</small></div>
      {buttons}
    </div>;
  }
  function upcoming(limit?: number) {
    return queue.length ? queue.slice(0,limit).map((item,i) => row(item.track,
      (i+1) + ' · ' + (item.requested_by.display_name || 'Listener') + ' · ' + clock(item.track.duration_ms),
      dj && tab === 2 ? <button aria-label={'Remove '+item.track.title} disabled={busy}
        onClick={() => mutate(async () => {
          await request('/queue/' + item.id, undefined, 'DELETE');
          return 'Removed from queue';
        })}><X size={18}/></button> : null, item.id)) :
      <button className="empty" onClick={() => setTab(1)}><Plus size={18}/> Choose a song for the room</button>;
  }

  if (!room || error) return <div className="wave gate">
    <Activity size={54}/><h1>BeatWave</h1>
    <p role="status">{error || 'Connecting to your room…'}</p>
    {error && tg?.initData && <button className="cta" onClick={() => location.reload()}>Retry</button>}
  </div>;

  return (<div className="wave">
    <header>
      <div className="brand"><Activity/>BeatWave</div>
      <button className="people" onClick={() => setTab(3)}><Users size={16}/>{room.members_count}</button>
      <button aria-label="My playlists" onClick={() => library()}><Library size={21}/></button>
    </header>
    {connection && <p className="offline" role="status">{connection} · Waiting for room updates</p>}
    <main>
      {tab === 0 && <div className="stage">
        <section>
          <div className="art">
            <Cover song={track?.provider_track_id}/>
            <LiquidGlassCard><i className={playing ? 'live' : ''}/>{playing ? 'LIVE' : track ? pb.status.toUpperCase() : 'READY'}</LiquidGlassCard>
            <div className="caption">{room.group_title || 'Music room'}</div>
          </div>
          <div className="title">
            <div className="copy">
              <h1>{track?.title || 'Start the room'}</h1>
              <p>{track ? (track.artist || 'Unknown artist') + (track.provider === 'synth' ? ' · Demo' : ' · Unavailable') : 'Everyone can request a song'}</p>
            </div>
            {track && <button aria-label="Save to playlist" onClick={() => library(track)}><ListPlus/></button>}
            <button aria-label="Equalizer" onClick={() => setIsEqualizerOpen(true)}><SlidersHorizontal size={21}/></button>
          </div>
          {track ? <>
            <input className="seek" type="range" min={0} max={duration} value={drag ?? Math.floor(elapsed)}
              disabled={!dj || !duration} aria-label="Playback position"
              style={{'--fill': ((drag ?? elapsed) / (duration || 1) * 100) + '%'} as React.CSSProperties}
              onChange={e => setDrag(+e.target.value)}
              onPointerCancel={() => setDrag(undefined)}
              onPointerUp={e => { control('seek',{position_ms:+e.currentTarget.value}); setDrag(undefined); }}
              onKeyUp={e => { if (drag !== undefined) { control('seek',{position_ms:drag}); setDrag(undefined); } }}/>
            <div className="times"><span>{clock(drag ?? elapsed)}</span><span>{clock(duration)}</span></div>
            <div className="controls">
              <button aria-label="Shuffle queue" disabled={!dj || busy || queue.length<2} onClick={() => control('shuffle')}><Shuffle size={20}/></button>
              <button aria-label="Previous" disabled={!dj || busy} onClick={() => control('previous')}><SkipBack fill="currentColor"/></button>
              <button className="play" aria-label={playing?'Pause':'Resume'} disabled={!dj || busy} onClick={() => control(playing?'pause':'resume')}>
                {playing ? <Pause fill="currentColor"/> : <Play fill="currentColor"/>}
              </button>
              <button aria-label="Skip" disabled={!dj || busy} onClick={() => control('skip')}><SkipForward fill="currentColor"/></button>
              <button aria-label={'Repeat ' + pb.loop_mode} className={pb.loop_mode==='off'?'':'active'} disabled={!dj || busy}
                onClick={() => control('loop',{mode:pb.loop_mode==='off'?'track':pb.loop_mode==='track'?'queue':'off'})}>
                {pb.loop_mode==='track'?<Repeat1/>:<Repeat size={21}/>}
              </button>
            </div>
            {!dj && <p className="hint">The DJ controls playback. You can add songs.</p>}
          </> : <button className="cta" onClick={() => setTab(1)}><Plus size={19}/>Request a song</button>}
        </section>
        <section className="next">
          <div className="heading"><h2>Up next <small>{queue.length}</small></h2>
            <button onClick={() => setTab(2)}>Queue <ChevronRight size={15}/></button></div>
          {upcoming(3)}
          <div className="hint">DJ · {room.current_dj?.display_name || 'Group admins'}</div>
        </section>
      </div>}
      {tab === 1 && <section>
        <h1>Search</h1>
        <label className="find"><Search size={20}/><input type="search" value={query} maxLength={100}
          placeholder="Song or artist" aria-label="Search demos" onChange={e => setQuery(e.target.value)}/></label>
        <h2>Original demos</h2>
        <p role="status">{searchStatus}</p>
        {results.map(t => row(t, t.artist + ' · ' + clock(t.duration_ms), <>
          <button aria-label={'Save '+t.title} onClick={() => library(t)}><ListPlus size={20}/></button>
          <button className="active" disabled={busy} aria-label={'Request '+t.title} onClick={() => mutate(async () => {
            const item = await add(t);
            return item.status === 'current' ? 'Now playing ' + t.title : t.title + ' added to queue';
          })}><Plus/></button>
        </>,t.id))}
      </section>}
      {tab === 2 && <section>
        <div className="heading"><h1>Queue</h1><button onClick={() => setTab(1)}><Plus size={18}/> Add song</button></div>
        {track && row(track,pb.status, <button aria-label="Player" onClick={() => setTab(0)}><Activity/></button>,current.id)}
        <h2>Up next <small>{queue.length}</small></h2>{upcoming()}
      </section>}
      {tab === 3 && <section>
        <h1>{room.group_title || 'Music room'}</h1>
        <p>Everyone can request songs. The DJ and group admins control playback.</p>
        <h2>DJ · {room.current_dj?.display_name || 'Group admins'}</h2>
        <h2>In the room <small>{room.members_count}</small></h2>
        {room.members?.map(m => <div className="song" key={m.id}>
          <div className="thumb">{(m.display_name || 'L')[0]}</div>
          <div className="copy">{m.display_name || 'Listener'} {m.id===user?.id && '(you)'}</div>
          {m.id===room.current_dj?.id ? 'DJ' : room.is_admin && <button className="active" onClick={() => mutate(async () => {
            await request('/dj',{user_id:m.id}); return 'DJ updated';
          })}>Make DJ</button>}
        </div>)}
        <button className="empty" onClick={() => library()}><Library/>My playlists</button>
      </section>}
    </main>
    {notice && <div className="notice" role="status">{notice}</div>}
    <footer>
      <div className="monitor">
        {tab !== 0 && track && <button className="mini" onClick={() => setTab(0)}><Activity size={17}/>{track.title}</button>}
        <AudioPlayer playbackState={pb} onTrackEnded={() => refresh.current()} eqEnabled={eqEnabled} eqGains={eqGains}/>
      </div>
      <nav>{tabs.map(([label,Icon],i) => <button key={label} aria-current={tab===i?'page':undefined} onClick={() => setTab(i)}>
        <Icon size={21}/>{label}
      </button>)}</nav>
    </footer>
      {/* Playlist Management Modal */}
      <PlaylistModal key={isPlaylistModalOpen ? "open" : "closed"}
        isOpen={isPlaylistModalOpen}
        onClose={() => {
          setIsPlaylistModalOpen(false);
          setTrackToAddToPlaylist(null);
        }}
        playlists={playlists}
        onCreatePlaylist={handleCreatePlaylist}
        onDeletePlaylist={handleDeletePlaylist}
        onAddTrackToPlaylist={handleAddTrackToPlaylist}
        onRemoveTrackFromPlaylist={handleRemoveTrackFromPlaylist}
        onPlayPlaylist={handlePlayPlaylist}
        trackToAdd={trackToAddToPlaylist}
        theme={activeThemeConfig}
      />

      {/* 5-Band Sound Equalizer Modal */}
      <EqualizerModal
        isOpen={isEqualizerOpen}
        onClose={() => setIsEqualizerOpen(false)}
        theme={activeThemeConfig}
        enabled={eqEnabled}
        onToggleEnabled={setEqEnabled}
        activePreset={eqPreset}
        gains={eqGains}
        onSelectPreset={(preset) => {
          setEqEnabled(true);
          setEqPreset(preset);
          setEqGains([...EQ_PRESETS[preset].gains]);
        }}
        onChangeBand={(idx, val) => {
          setEqEnabled(true);
          setEqPreset('custom');
          setEqGains((prev) => prev.map((g, i) => (i === idx ? val : g)));
        }}
      />
    </div>
  );
};

export default App;
