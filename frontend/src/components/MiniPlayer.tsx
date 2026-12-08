import React, { useRef, useState } from 'react';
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
  const touchStartX = useRef<number | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);

  if (!track) return null;

  const isPlaying = playback?.status === 'playing';
  const isDJ = room.is_dj ?? false;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null || !isDJ) return;
    const delta = e.touches[0].clientX - touchStartX.current;
    setDragOffsetX(Math.max(-48, Math.min(48, delta * 0.45)));
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    setDragOffsetX(0);

    if (!isDJ) return;
    if (delta < -50) {
      try {
        (window as any).Telegram?.WebApp?.HapticFeedback?.impactOccurred?.('light');
      } catch (_) {}
      onControlAction('skip');
    } else if (delta > 50) {
      try {
        (window as any).Telegram?.WebApp?.HapticFeedback?.impactOccurred?.('light');
      } catch (_) {}
      onControlAction('previous');
    }
  };

  return (
    <div className="fixed bottom-[92px] left-4 right-4 z-30 max-w-md mx-auto pointer-events-auto animate-fade-in">
      <div
        onClick={onExpand}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="w-full px-3.5 py-2 rounded-[26px] apple-glass-dock flex items-center justify-between gap-3 cursor-pointer border border-white/15 shadow-2xl hover:border-white/25 transition-transform duration-150"
        style={{
          transform: `translateX(${dragOffsetX}px)`,
          boxShadow: `0 14px 32px -8px rgba(0, 0, 0, 0.85), 0 0 18px ${theme.glow}`,
        }}
        title="Tap to open player • Swipe left/right to change track"
      >
        {/* Spinning Mini Vinyl + Track Info (Content layer) */}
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

        {/* Crisp Plain Symbol Controls (No glass-on-glass) */}
        <div
          className="flex items-center gap-1 flex-shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {isDJ ? (
            <>
              <button
                onClick={() => onControlAction(isPlaying ? 'pause' : 'resume')}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 active:scale-90 transition-all"
                style={{ color: theme.primary }}
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current translate-x-0.5" />
                )}
              </button>
              <button
                onClick={() => onControlAction('skip')}
                className="w-9 h-9 rounded-full flex items-center justify-center text-gray-200 hover:text-white hover:bg-white/10 active:scale-90 transition-all"
                title="Skip"
              >
                <SkipForward className="w-5 h-5 fill-current" />
              </button>
            </>
          ) : (
            <span
              className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/10"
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
