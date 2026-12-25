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
  const audioSrc = currentTrack?.provider === 'synth'
    ? '/api/v1/demo/' + encodeURIComponent(currentTrack.provider_track_id) + '.wav' : undefined;
  const [failed, setFailed] = useState(false);
  const [waiting, setWaiting] = useState(false);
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
  }, [playbackState]);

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
        audioCtxRef.current.resume().catch(() => setIsAutoplayBlocked(true));
      }

      filtersRef.current.forEach((f, i) => {
        f.gain.value = eqEnabled ? (eqGains[i] ?? 0) : 0;
      });
    } catch (_) {
      console.warn("Equalizer unavailable");
    }
  }, [eqEnabled, eqGains, isLiveStream, isPlayingLocally]);

  useEffect(() => () => {
    void audioCtxRef.current?.close();
    sourceAttachedRef.current = false;
  }, []);

  const startAudio = (audio: HTMLAudioElement) => {
    audio.play().then(() => {
      setIsAutoplayBlocked(false);
      setFailed(false);
      setIsPlayingLocally(true);
    }).catch(err => {
      if (err.name === 'AbortError') return;
      setIsPlayingLocally(false);
      if (err.name === 'NotAllowedError') setIsAutoplayBlocked(true);
      else setFailed(true);
    });
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setFailed(false);
    setIsAutoplayBlocked(false);
    setWaiting(false);
    if (audioSrc) audio.src = audioSrc;
    else audio.removeAttribute('src');
    audio.load();
  }, [audioSrc]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioSrc || playbackState?.status !== 'playing') {
      audio?.pause();
      setIsPlayingLocally(false);
      setWaiting(false);
      setIsAutoplayBlocked(false);
      return;
    }
    const target = getExpectedPositionSeconds();
    const delta = target - audio.currentTime;
    if (Math.abs(delta) > .65) audio.currentTime = target;
    audio.playbackRate = Math.abs(delta) > .12 && Math.abs(delta) <= .65
      ? 1 + Math.sign(delta) * .03 : 1;
    if (audio.paused && !isAutoplayBlocked && !failed && target < currentTrack.duration_ms / 1000) {
      startAudio(audio);
    }
  }, [playbackState, audioSrc]);

  const handleUserUnblock = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (failed) audio.load();
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => setFailed(true));
    }
    audio.currentTime = getExpectedPositionSeconds();
    startAudio(audio);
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
        onError={() => { if (audioSrc) setFailed(true); }}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        preload="auto"
        onEnded={() => {
          setIsPlayingLocally(false);
          if (onTrackEnded) {
            onTrackEnded();
          }
        }}
      />

      {(isAutoplayBlocked || failed) && playbackState?.status === 'playing' && (
        <div className="fixed top-4 left-4 right-4 z-50">
          <button
            onClick={handleUserUnblock}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-black font-semibold text-sm flex items-center justify-center gap-2 shadow-cyan-glow"
          >
            <Radio className="w-5 h-5 animate-pulse" />
            <span>{failed ? 'Audio unavailable · Retry' : 'Tap to listen'}</span>
          </button>
        </div>
      )}

      {/* Synchronized status badge in bottom dock */}
      <div className="flex items-center justify-between text-xs text-gray-400 px-3 py-1.5">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${isPlayingLocally ? 'bg-cyan-400 animate-ping' : 'bg-gray-600'}`} />
          <span className="font-mono uppercase text-[10px] tracking-wider text-cyan-300">
            {currentTrack && !audioSrc ? 'Source unavailable' : waiting ? 'Buffering' : isPlayingLocally ? 'Listening' : 'Ready'}
          </span>
        </div>
        <button
          aria-label={isMuted ? 'Unmute' : 'Mute'}
          onClick={toggleMute}
          className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-cyan-400 transition-colors"
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
