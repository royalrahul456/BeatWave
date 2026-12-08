import React, { useState } from 'react';
import { Search, Bell, Play, Plus, Check, Palette, Sparkles, MoreVertical, Radio } from 'lucide-react';
import { User, Room, Track, ThemeConfig } from '../types';

interface HomeViewProps {
  user?: User | null;
  room?: Room | null;
  theme: ThemeConfig;
  onOpenSearch: () => void;
  onOpenThemeModal: () => void;
  onRequestTrack: (provider: string, trackId: string) => Promise<{ success: boolean; message: string }>;
  onSelectTrackDirect: (track: Track) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  user,
  room,
  theme,
  onOpenSearch,
  onOpenThemeModal,
  onRequestTrack,
  onSelectTrackDirect,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  const displayName = user?.display_name || user?.username || "Listener";
  const userPhoto = user?.photo_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&q=80";

  const categories = ['All', 'Pop', 'Rock', 'Classic', 'Baroque'];

  const REPO_BASE = "https://raw.githubusercontent.com/m-inan/react-native-music-app/master/data";

  const popularSongs: Track[] = [
    {
      id: "rn_1",
      provider: "beatwave_repo",
      provider_track_id: "rn_1",
      title: "Get Lucky",
      artist: "Daft Punk ft. Pharrell Williams",
      album: "Pop",
      duration_ms: 249000,
      artwork_url: `${REPO_BASE}/artworks/getlucky.png`,
      audio_url: `${REPO_BASE}/sounds/getlucky.mp3`,
      availability_status: "available"
    },
    {
      id: "rn_2",
      provider: "beatwave_repo",
      provider_track_id: "rn_2",
      title: "Counting Stars",
      artist: "OneRepublic",
      album: "Pop",
      duration_ms: 258000,
      artwork_url: `${REPO_BASE}/artworks/countingstars.jpg`,
      audio_url: `${REPO_BASE}/sounds/countingstars.mp3`,
      availability_status: "available"
    },
    {
      id: "rn_3",
      provider: "beatwave_repo",
      provider_track_id: "rn_3",
      title: "Lights",
      artist: "Ellie Goulding",
      album: "Pop",
      duration_ms: 242000,
      artwork_url: `${REPO_BASE}/artworks/lights.jpg`,
      audio_url: `${REPO_BASE}/sounds/lights.mp3`,
      availability_status: "available"
    },
    {
      id: "rn_4",
      provider: "beatwave_repo",
      provider_track_id: "rn_4",
      title: "Grenade",
      artist: "Bruno Mars",
      album: "Pop",
      duration_ms: 230000,
      artwork_url: `${REPO_BASE}/artworks/grenade.jpg`,
      audio_url: `${REPO_BASE}/sounds/grenade.mp3`,
      availability_status: "available"
    },
    {
      id: "rn_5",
      provider: "beatwave_repo",
      provider_track_id: "rn_5",
      title: "Addicted To You",
      artist: "Avicii",
      album: "Pop",
      duration_ms: 146000,
      artwork_url: `${REPO_BASE}/artworks/addictedtoyou.jpg`,
      audio_url: `${REPO_BASE}/sounds/addictedtoyou.mp3`,
      availability_status: "available"
    },
    {
      id: "rn_6",
      provider: "beatwave_repo",
      provider_track_id: "rn_6",
      title: "Renegades",
      artist: "X Ambassadors",
      album: "Pop",
      duration_ms: 200000,
      artwork_url: `${REPO_BASE}/artworks/renegades.jpg`,
      audio_url: `${REPO_BASE}/sounds/renegades.mp3`,
      availability_status: "available"
    },
    {
      id: "rn_7",
      provider: "beatwave_repo",
      provider_track_id: "rn_7",
      title: "Riptide",
      artist: "Vance Joy",
      album: "Pop",
      duration_ms: 198000,
      artwork_url: `${REPO_BASE}/artworks/riptide.jpg`,
      audio_url: `${REPO_BASE}/sounds/riptide.mp3`,
      availability_status: "available"
    },
    {
      id: "rn_8",
      provider: "beatwave_repo",
      provider_track_id: "rn_8",
      title: "Dont Stop Me Now",
      artist: "Queen",
      album: "Rock",
      duration_ms: 212000,
      artwork_url: `${REPO_BASE}/artworks/dontstopmenow.jpg`,
      audio_url: `${REPO_BASE}/sounds/dontstopmenow.mp3`,
      availability_status: "available"
    },
    {
      id: "rn_9",
      provider: "beatwave_repo",
      provider_track_id: "rn_9",
      title: "Another Brick In The Wall",
      artist: "Pink Floyd",
      album: "Rock",
      duration_ms: 236000,
      artwork_url: `${REPO_BASE}/artworks/anotherbrickinthewall.jpg`,
      audio_url: `${REPO_BASE}/sounds/anotherbrickinthewall.mp3`,
      availability_status: "available"
    },
    {
      id: "rn_10",
      provider: "beatwave_repo",
      provider_track_id: "rn_10",
      title: "Piano Sonata No. 1",
      artist: "Ludwig van Beethoven",
      album: "Classic",
      duration_ms: 1072000,
      artwork_url: `${REPO_BASE}/artworks/pianosonata.jpg`,
      audio_url: `${REPO_BASE}/sounds/pianosonata.mp3`,
      availability_status: "available"
    },
    {
      id: "rn_11",
      provider: "beatwave_repo",
      provider_track_id: "rn_11",
      title: "Symphony No. 40 in G minor",
      artist: "Wolfgang Amadeus Mozart",
      album: "Classic",
      duration_ms: 1585000,
      artwork_url: `${REPO_BASE}/artworks/symphony.jpg`,
      audio_url: `${REPO_BASE}/sounds/symphony.mp3`,
      availability_status: "available"
    },
    {
      id: "rn_12",
      provider: "beatwave_repo",
      provider_track_id: "rn_12",
      title: "Violin Sonata No. 2",
      artist: "Johann Sebastian Bach",
      album: "Baroque",
      duration_ms: 1476000,
      artwork_url: `${REPO_BASE}/artworks/violinsonata.jpg`,
      audio_url: `${REPO_BASE}/sounds/violinsonata.mp3`,
      availability_status: "available"
    },
    {
      id: "rn_13",
      provider: "beatwave_repo",
      provider_track_id: "rn_13",
      title: "Cello Sonata No. 3",
      artist: "Antonio Vivaldi",
      album: "Baroque",
      duration_ms: 887000,
      artwork_url: `${REPO_BASE}/artworks/cellosonata.jpg`,
      audio_url: `${REPO_BASE}/sounds/cellosonata.mp3`,
      availability_status: "available"
    }
  ];

  const filteredSongs = selectedCategory === 'All'
    ? popularSongs
    : popularSongs.filter((s) => s.album === selectedCategory || (selectedCategory === 'Pop' && s.provider_track_id === 'rn_8'));

  const favoritePlaylists = [
    {
      id: "f1",
      title: "Pop Essentials",
      subtitle: "Daft Punk • OneRepublic • Ellie Goulding • 8 Tracks",
      artwork: `${REPO_BASE}/artworks/getlucky.png`,
      tracks: popularSongs.slice(0, 8)
    },
    {
      id: "f2",
      title: "Rock Anthems",
      subtitle: "Queen • Pink Floyd • High-Energy Classics",
      artwork: `${REPO_BASE}/artworks/dontstopmenow.jpg`,
      tracks: popularSongs.slice(7, 9)
    },
    {
      id: "f3",
      title: "Classical Masterworks",
      subtitle: "Beethoven • Mozart • Full Symphonies",
      artwork: `${REPO_BASE}/artworks/pianosonata.jpg`,
      tracks: popularSongs.slice(9, 11)
    },
    {
      id: "f4",
      title: "Baroque Focus",
      subtitle: "Bach • Vivaldi • Deep Study & Chill",
      artwork: `${REPO_BASE}/artworks/violinsonata.jpg`,
      tracks: popularSongs.slice(11, 13)
    }
  ];

  const radioStations: Track[] = [
    {
      id: "r_lofi_radio",
      provider: "radio",
      provider_track_id: "r_lofi_radio",
      title: "Lofi Radio",
      artist: "Lofi Chill Beats",
      album: "Radio",
      duration_ms: 0,
      artwork_url: "https://upload.wikimedia.org/wikipedia/en/f/f5/Lofi_Girl_logo_2024.jpg",
      availability_status: "available"
    },
    {
      id: "r_cap_london",
      provider: "radio",
      provider_track_id: "r_cap_london",
      title: "Capital London",
      artist: "Pop • Global Hits",
      album: "Radio",
      duration_ms: 0,
      artwork_url: "https://www.radio.net/300/capitalfmuk.png?version=5949ecef911a9e5232d0dba9643c8ba5b7da9363",
      availability_status: "available"
    },
    {
      id: "r_phonk_radio",
      provider: "radio",
      provider_track_id: "r_phonk_radio",
      title: "Phonk Radio",
      artist: "Phonk & Drift",
      album: "Radio",
      duration_ms: 0,
      artwork_url: "https://i.scdn.co/image/ab676161000051740e5f02df5be105222ceda8c0",
      availability_status: "available"
    },
    {
      id: "r_radio1rock",
      provider: "radio",
      provider_track_id: "r_radio1rock",
      title: "Radio 1 Rock",
      artist: "Rock Classics",
      album: "Radio",
      duration_ms: 0,
      artwork_url: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=400&q=80",
      availability_status: "available"
    },
    {
      id: "r_technobase",
      provider: "radio",
      provider_track_id: "r_technobase",
      title: "Technobase.FM",
      artist: "Techno & HandsUp",
      album: "Radio",
      duration_ms: 0,
      artwork_url: "https://kuasark.com/files/stations-logos/technobasefm.png",
      availability_status: "available"
    },
    {
      id: "r_global_rnb",
      provider: "radio",
      provider_track_id: "r_global_rnb",
      title: "Global RnB",
      artist: "R&B & Soul",
      album: "Radio",
      duration_ms: 0,
      artwork_url: "https://cdn-profiles.tunein.com/s199317/images/logog.jpg?t=1",
      availability_status: "available"
    }
  ];

  const handlePlayGenrePlaylist = async (tracksList: Track[]) => {
    if (tracksList.length === 0) return;
    onSelectTrackDirect(tracksList[0]);
    for (let i = 1; i < tracksList.length; i++) {
      await onRequestTrack(tracksList[i].provider, tracksList[i].provider_track_id);
    }
  };

  const handleQueueTrack = async (e: React.MouseEvent, track: Track) => {
    e.stopPropagation();
    const res = await onRequestTrack(track.provider, track.provider_track_id);
    if (res.success) {
      setAddedIds((prev) => new Set(prev).add(track.provider_track_id));
    }
  };

  return (
    <div className="w-full max-w-md mx-auto px-5 pt-3 pb-28 space-y-5 animate-fade-in">
      {/* Top Header matching Middle Screen: Avatar + Greeting + Search & Notification/Theme Icons */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-3">
          {/* Avatar with Halo Ring */}
          <div 
            className="w-12 h-12 rounded-full p-0.5 shadow-lg transition-transform active:scale-95"
            style={{ 
              background: `linear-gradient(135deg, ${theme.secondary}, ${theme.primary})`,
              boxShadow: `0 0 15px ${theme.glow}`
            }}
          >
            <div className="w-full h-full rounded-full overflow-hidden bg-black flex items-center justify-center">
              {user?.photo_url ? (
                <img src={userPhoto} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-black text-white">
                  {displayName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
          </div>

          <div>
            <span className="text-[11px] text-gray-400 block font-medium tracking-wide">
              Good Morning!
            </span>
            <h2 className="text-base font-bold text-white tracking-tight leading-tight line-clamp-1">
              {displayName}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Search Button */}
          <button
            onClick={onOpenSearch}
            className="w-10 h-10 rounded-full apple-glass-pill flex items-center justify-center text-gray-300 hover:text-white transition-all active:scale-95"
            title="Search Music"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Theme / Palette Button with theme color dot */}
          <button
            onClick={onOpenThemeModal}
            className="w-10 h-10 rounded-full apple-glass-pill flex items-center justify-center text-gray-300 hover:text-white transition-all active:scale-95 relative"
            title="Themes & Profile"
          >
            <Palette className="w-4 h-4" style={{ color: theme.primary }} />
            <span 
              className="absolute top-2 right-2 w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: theme.primary }}
            />
          </button>
        </div>
      </div>

      {/* New Collections Hero Carousel Banner (Exact match from middle screen) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-base font-bold text-white tracking-tight">New Collections</h3>
        </div>

        {/* Carousel Container */}
        <div className="relative w-full flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {/* Main Hero Card */}
          <div 
            onClick={() => onSelectTrackDirect(popularSongs[0])}
            className="relative min-w-[88%] sm:min-w-[90%] h-44 rounded-[28px] overflow-hidden apple-glass-card border border-white/15 p-5 shadow-2xl flex flex-col justify-center cursor-pointer group flex-shrink-0"
          >
            {/* Background artwork & gradient overlay */}
            <img
              src={popularSongs[0].artwork_url}
              alt="Get Lucky"
              className="absolute inset-0 w-full h-full object-cover object-right opacity-45 group-hover:scale-105 transition-transform duration-700 pointer-events-none"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/75 to-transparent pointer-events-none" />

            {/* Banner text & Play Button */}
            <div className="relative z-10 max-w-[210px] space-y-3">
              <span 
                className="text-[10px] font-bold uppercase tracking-wider block"
                style={{ color: theme.primary }}
              >
                Featured Room Stream
              </span>
              <h4 className="text-lg font-extrabold text-white leading-snug tracking-tight">
                Get Lucky &amp; Curated Hits
              </h4>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectTrackDirect(popularSongs[0]);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full apple-play-button text-white text-xs font-bold transition-all active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-white translate-x-0.5" />
                <span>Start Listening</span>
              </button>
            </div>
          </div>

          {/* Peeking Next Card in Carousel */}
          <div 
            onClick={() => handlePlayGenrePlaylist(favoritePlaylists[1].tracks)}
            className="relative min-w-[70%] h-44 rounded-[28px] overflow-hidden apple-glass-card border border-white/10 p-5 shadow-xl flex flex-col justify-center cursor-pointer group flex-shrink-0 opacity-85"
          >
            <img
              src={popularSongs[7].artwork_url}
              alt="Rock Anthems"
              className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform duration-700 pointer-events-none"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/95 to-transparent pointer-events-none" />
            <div className="relative z-10 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Rock Collection
              </span>
              <h4 className="text-base font-extrabold text-white leading-tight">
                Queen &amp; Pink Floyd
              </h4>
            </div>
          </div>
        </div>
      </div>

      {/* Categories Horizontal Pills (Exact match from middle screen) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-base font-bold text-white tracking-tight">Categories</h3>
          <span className="text-xs text-gray-400 hover:text-white cursor-pointer font-medium">See all</span>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all active:scale-95 ${
                  isActive ? 'text-white font-bold' : 'text-gray-400 hover:text-white'
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: theme.primary,
                        boxShadow: `0 0 18px ${theme.glow}`,
                        borderColor: 'rgba(255, 255, 255, 0.3)'
                      }
                    : {
                        backgroundColor: 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid rgba(255, 255, 255, 0.1)'
                      }
                }
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Popular Songs Horizontal Scroll (Exact match from middle screen) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-base font-bold text-white tracking-tight">Popular Songs</h3>
          <span className="text-xs text-gray-400 hover:text-white cursor-pointer font-medium">See all</span>
        </div>

        <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1">
          {filteredSongs.map((track) => {
            const isAdded = addedIds.has(track.provider_track_id);
            return (
              <div
                key={track.provider_track_id}
                onClick={() => onSelectTrackDirect(track)}
                className="w-32 flex-shrink-0 space-y-2 cursor-pointer group"
              >
                {/* Artwork Card */}
                <div className="relative w-32 h-32 rounded-2xl overflow-hidden border border-white/10 shadow-lg apple-glass-card">
                  <img
                    src={track.artwork_url}
                    alt={track.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  {/* Subtle Dark Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

                  {/* Quick add button (+) */}
                  <button
                    onClick={(e) => handleQueueTrack(e, track)}
                    className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-black/70 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:scale-110 transition-transform shadow-md"
                    title="Add to Up Next Queue"
                  >
                    {isAdded ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Title & Artist */}
                <div>
                  <h4 
                    className="text-xs font-bold text-white truncate transition-colors"
                    style={{ color: undefined }}
                  >
                    {track.title}
                  </h4>
                  <p className="text-[11px] text-gray-400 truncate mt-0.5">
                    {track.artist}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Radio Stations Shelf (from Musify) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <Radio className="w-4 h-4 animate-pulse" style={{ color: theme.primary }} />
            <span>Live Radio Stations</span>
          </h3>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold border border-rose-400/30">
            24/7 LIVE
          </span>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {radioStations.map((station) => (
            <div
              key={station.provider_track_id}
              onClick={() => onSelectTrackDirect(station)}
              className="w-28 flex-shrink-0 space-y-1.5 cursor-pointer group"
            >
              <div className="relative w-28 h-28 rounded-2xl overflow-hidden border border-white/15 shadow-lg apple-glass-card">
                <img
                  src={station.artwork_url}
                  alt={station.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-rose-500 text-white text-[8px] font-black tracking-wider">
                  LIVE
                </span>
              </div>
              <h4 className="text-xs font-bold text-white truncate">{station.title}</h4>
              <p className="text-[10px] text-gray-400 truncate">{station.artist}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Favorite Playlist Vertical List (Exact match from middle screen) */}
      <div className="space-y-3 pb-3">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-base font-bold text-white tracking-tight">Favorite Playlist</h3>
          <span className="text-xs text-gray-400 hover:text-white cursor-pointer font-medium">See all</span>
        </div>

        <div className="space-y-2.5">
          {favoritePlaylists.map((pl) => (
            <div
              key={pl.id}
              onClick={() => handlePlayGenrePlaylist(pl.tracks)}
              className="p-3 rounded-2xl apple-glass-card flex items-center justify-between gap-3 cursor-pointer group hover:border-white/20"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={pl.artwork}
                  alt={pl.title}
                  className="w-13 h-13 rounded-xl object-cover border border-white/10 flex-shrink-0 shadow-md"
                />
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-white truncate group-hover:text-gray-100 transition-colors">
                    {pl.title}
                  </h4>
                  <p className="text-xs text-gray-400 truncate mt-0.5">
                    {pl.subtitle}
                  </p>
                </div>
              </div>

              {/* Play Button & More Options (clean vibrant symbol, no glass-on-glass) */}
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  className="w-9 h-9 rounded-full flex items-center justify-center text-black hover:scale-105 transition-all shadow-md"
                  style={{ backgroundColor: theme.primary, boxShadow: `0 0 12px ${theme.glow}` }}
                  title="Play Playlist"
                >
                  <Play className="w-4 h-4 fill-current translate-x-0.5" />
                </button>
                <button 
                  className="p-1.5 text-gray-400 hover:text-white"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
