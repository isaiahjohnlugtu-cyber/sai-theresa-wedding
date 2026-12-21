"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

type WeddingMusicContextValue = {
  isMusicPlaying: boolean;
  startWeddingMusic: () => void;
  toggleWeddingMusic: () => void;
};

const WeddingMusicContext = createContext<WeddingMusicContextValue | null>(null);

const MUSIC_SOURCE = "/music/wedding%20song3.mp3";
const MUSIC_START_TIME = 60;

export function WeddingMusicProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasStartedRef = useRef(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);

  const startWeddingMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    // The seal click is the user's gesture. Keep play() in this call,
    // even when the MP3 metadata has not loaded yet.
    audio.pause();
    audio.volume = 1;

    const seekToCue = () => {
      if (!Number.isFinite(audio.duration) || audio.duration <= MUSIC_START_TIME) {
        return false;
      }

      try {
        audio.currentTime = MUSIC_START_TIME;
        audio.muted = false;
        hasStartedRef.current = true;
        return true;
      } catch {
        return false;
      }
    };

    if (!seekToCue()) {
      // Start silently while metadata loads, then jump to 01:00 and unmute.
      audio.muted = true;
      const handleMetadata = () => {
        audio.removeEventListener("loadedmetadata", handleMetadata);
        seekToCue();
        audio.muted = false;
        audio.volume = 1;
      };
      audio.addEventListener("loadedmetadata", handleMetadata, { once: true });
      if (audio.readyState === 0) audio.load();
    }

    audio
      .play()
      .then(() => {
        setIsMusicPlaying(true);
      })
      .catch((error: unknown) => {
        audio.muted = false;
        setIsMusicPlaying(false);
        console.error("Wedding music could not start:", error);
      });
  }, []);

  const toggleWeddingMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      // If the music has already started, resume from the exact position
      // where it was paused. Only the first play starts at 01:00.
      if (!hasStartedRef.current) {
        startWeddingMusic();
        return;
      }

      audio.muted = false;
      audio.volume = 1;
      audio
        .play()
        .then(() => setIsMusicPlaying(true))
        .catch((error: unknown) => {
          setIsMusicPlaying(false);
          console.error("Wedding music could not resume:", error);
        });
    } else {
      audio.pause();
      setIsMusicPlaying(false);
    }
  }, [startWeddingMusic]);

  const value = useMemo(
    () => ({ isMusicPlaying, startWeddingMusic, toggleWeddingMusic }),
    [isMusicPlaying, startWeddingMusic, toggleWeddingMusic],
  );

  return (
    <WeddingMusicContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        src={MUSIC_SOURCE}
        preload="auto"
        playsInline
        onPlay={() => setIsMusicPlaying(true)}
        onPause={() => setIsMusicPlaying(false)}
        onEnded={() => {
          hasStartedRef.current = false;
          setIsMusicPlaying(false);
        }}
        onError={(event) => {
          setIsMusicPlaying(false);
          console.error("Wedding music failed to load:", event.currentTarget.error);
        }}
        aria-hidden="true"
        style={{ display: "none" }}
      />
    </WeddingMusicContext.Provider>
  );
}

export function useWeddingMusic() {
  const context = useContext(WeddingMusicContext);
  if (!context) {
    throw new Error("useWeddingMusic must be used inside WeddingMusicProvider");
  }
  return context;
}
