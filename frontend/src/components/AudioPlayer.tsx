import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Radio } from 'lucide-react';
import { PlaybackState } from '../types';

interface AudioPlayerProps {
  playbackState?: PlaybackState;
  onTrackEnded?: () => void;
  eqEnabled?: boolean;
  eqGains?: number[];
}

const EQ_FREQS = [60, 230, 910, 3600, 14000];

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  playbackState,
  onTrackEnded,
  eqEnabled = false,
  eqGains = [0, 0, 0, 0, 0],
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const sourceAttachedRef = useRef(false);
  const [isAutoplayBlocked, setIsAutoplayBlocked] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isPlayingLocally, setIsPlayingLocally] = useState(false);

  const currentTrack = playbackState?.current_queue_item?.track;
  const currentTrackId = currentTrack?.id;
  const audioSrc = currentTrack?.audio_url;
  const isLiveStream = (currentTrack?.duration_ms || 0) === 0;

  const lastSyncRef = useRef<{ baseMs: number; receivedAt: number }>({
    baseMs: 0,
    receivedAt: performance.now()
  });

  useEffect(() => {
    if (!playbackState) return;
    lastSyncRef.current = {
      baseMs: playbackState.position_ms || 0,
      receivedAt: performance.now()
    };
  }, [playbackState?.position_ms, playbackState?.version]);

  const getExpectedPositionSeconds = (): number => {
    if (!playbackState) return 0;
    if (playbackState.status !== 'playing') {
      return (playbackState.position_ms || 0) / 1000;
    }
    const { baseMs, receivedAt } = lastSyncRef.current;
    const elapsedSec = ((performance.now() - receivedAt) / 1000) * (playbackState.playback_rate || 1.0);
    const durationSec = (currentTrack?.duration_ms || 0) / 1000;
    const currentSec = (baseMs / 1000) + elapsedSec;
    return durationSec > 0 ? Math.min(currentSec, durationSec) : Math.max(0, currentSec);
  };

  // Initialize Web Audio 5-Band Equalizer when enabled on CORS-compatible audio
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !eqEnabled || isLiveStream) {
      filtersRef.current.forEach((f) => {
        f.gain.value = 0;
      });
      return;
    }

    try {
      if (!sourceAttachedRef.current) {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const src = ctx.createMediaElementSource(audio);
        const filters = EQ_FREQS.map((freq, i) => {
          const filter = ctx.createBiquadFilter();
          filter.type = i === 0 ? 'lowshelf' : i === EQ_FREQS.length - 1 ? 'highshelf' : 'peaking';
          filter.frequency.value = freq;
          filter.Q.value = 1.0;
          filter.gain.value = eqGains[i] ?? 0;
          return filter;
        });
        src.connect(filters[0]);
        for (let i = 0; i < filters.length - 1; i++) {
          filters[i].connect(filters[i + 1]);
        }
        filters[filters.length - 1].connect(ctx.destination);
        audioCtxRef.current = ctx;
        filtersRef.current = filters;
        sourceAttachedRef.current = true;
      }

      if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }

      filtersRef.current.forEach((f, i) => {
        f.gain.value = eqEnabled ? (eqGains[i] ?? 0) : 0;
      });
    } catch (_) {
      // Fallback gracefully if WebAudio cannot attach
    }
  }, [eqEnabled, eqGains, isLiveStream, isPlayingLocally]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioSrc) return;

    // Detect track change and load new audio file immediately
    if (audio.src !== audioSrc) {
      if (!isLiveStream && audioSrc.includes('raw.githubusercontent.com')) {
        audio.crossOrigin = 'anonymous';
      } else {
        audio.removeAttribute('crossOrigin');
      }
      audio.src = audioSrc;
      audio.load();
      audio.currentTime = 0;
    }

    if (playbackState?.status === 'playing') {
      if (!isLiveStream) {
        const expectedSec = getExpectedPositionSeconds();
        // Seek only when drift exceeds 3 seconds to avoid micro-stutters or jumps
        if (Math.abs(audio.currentTime - expectedSec) > 3.0) {
          audio.currentTime = expectedSec;
        }
      }

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsAutoplayBlocked(false);
            setIsPlayingLocally(true);
          })
          .catch((err) => {
            // Autoplay policy prevented playback until user interaction
            if (err.name === 'NotAllowedError') {
              setIsAutoplayBlocked(true);
              setIsPlayingLocally(false);
            }
          });
      }
    } else {
      audio.pause();
      setIsPlayingLocally(false);
      const posSec = (playbackState?.position_ms || 0) / 1000;
      if (Math.abs(audio.currentTime - posSec) > 1.0) {
        audio.currentTime = posSec;
      }
    }
  }, [playbackState?.status, playbackState?.version, currentTrackId, audioSrc]);

  const handleUserUnblock = () => {
    const audio = audioRef.current;
    if (audio) {
      const expectedSec = getExpectedPositionSeconds();
      audio.currentTime = expectedSec;
      audio.play().then(() => {
        setIsAutoplayBlocked(false);
        setIsPlayingLocally(true);
      });
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  return (
    <div>
      <audio
        ref={audioRef}
        src={audioSrc}
        preload="auto"
        onEnded={() => {
          setIsPlayingLocally(false);
          if (onTrackEnded) {
            onTrackEnded();
          }
        }}
      />

      {isAutoplayBlocked && (
        <div className="fixed top-4 left-4 right-4 z-50 animate-bounce">
          <button
            onClick={handleUserUnblock}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-black font-semibold text-sm flex items-center justify-center gap-2 shadow-cyan-glow"
          >
            <Radio className="w-5 h-5 animate-pulse" />
            <span>Tap to Join Live Synchronized Audio</span>
          </button>
        </div>
      )}

      {/* Synchronized status badge in bottom dock */}
      <div className="flex items-center justify-between text-xs text-gray-400 px-3 py-1.5">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${isPlayingLocally ? 'bg-cyan-400 animate-ping' : 'bg-gray-600'}`} />
          <span className="font-mono uppercase text-[10px] tracking-wider text-cyan-300">
            {isPlayingLocally ? 'Synced Stream' : 'Ready'}
          </span>
        </div>
        <button
          onClick={toggleMute}
          className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-cyan-400 transition-colors"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
