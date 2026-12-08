import React from 'react';
import { Play, Pause, SkipForward } from 'lucide-react';
import { Room, ThemeConfig } from '../types';

interface MiniPlayerProps {
  room: Room;
  theme: ThemeConfig;
  onExpand: () => void;
  onControlAction: (action: string, payload?: any) => Promise<void>;
}

export const MiniPlayer: React.FC<MiniPlayerProps> = ({
  room,
  theme,
  onExpand,
  onControlAction,
}) => {
  const playback = room.playback_state;
  const track = playback?.current_queue_item?.track;
  if (!track) return null;

  const isPlaying = playback?.status === 'playing';
  const isDJ = room.is_dj ?? false;

  return (
    <div className="fixed bottom-[92px] left-4 right-4 z-30 max-w-md mx-auto pointer-events-auto animate-fade-in">
      <div
        onClick={onExpand}
        className="w-full px-3 py-2 rounded-[24px] apple-glass-dock flex items-center justify-between gap-3 cursor-pointer border border-white/15 shadow-2xl hover:border-white/25 transition-all"
        style={{ boxShadow: `0 12px 30px -8px rgba(0, 0, 0, 0.85), 0 0 18px ${theme.glow}` }}
      >
        {/* Spinning Mini Vinyl + Track Info */}
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-full overflow-hidden border border-white/25 flex-shrink-0 relative animate-spin flex items-center justify-center"
            style={{
              animationDuration: '10s',
              animationPlayState: isPlaying ? 'running' : 'paused',
            }}
          >
            <img
              src={track.artwork_url || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=100'}
              alt={track.title}
              className="w-full h-full object-cover"
            />
            <div
              className="absolute w-3 h-3 rounded-full border border-white/40"
              style={{ backgroundColor: theme.primary }}
            />
          </div>

          <div className="min-w-0">
            <h4 className="text-xs font-bold text-white truncate">{track.title}</h4>
            <p className="text-[10px] text-gray-400 truncate">{track.artist}</p>
          </div>
        </div>

        {/* Quick Playback Controls */}
        <div
          className="flex items-center gap-1.5 flex-shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {isDJ ? (
            <>
              <button
                onClick={() => onControlAction(isPlaying ? 'pause' : 'resume')}
                className="w-8 h-8 rounded-full apple-glass-pill flex items-center justify-center text-white active:scale-90 transition-transform"
                style={{ color: theme.primary }}
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current translate-x-0.5" />
                )}
              </button>
              <button
                onClick={() => onControlAction('skip')}
                className="w-8 h-8 rounded-full apple-glass-pill flex items-center justify-center text-gray-300 hover:text-white active:scale-90 transition-transform"
                title="Skip"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
            </>
          ) : (
            <span
              className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-white/5 border border-white/10"
              style={{ color: theme.primary }}
            >
              {isPlaying ? 'LIVE' : 'PAUSED'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
