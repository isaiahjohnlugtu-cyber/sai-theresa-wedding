"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export default function OurStoryPage() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const MUSIC_START_TIME = 60;

  // Try to resume the song at 00:50 when this page opens.
  // Browsers may block autoplay after navigation; the music button is the fallback.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const startStoryMusic = () => {
      if (!Number.isFinite(audio.duration) || audio.duration <= MUSIC_START_TIME) return;
      try {
        audio.currentTime = MUSIC_START_TIME;
      } catch {
        return;
      }
      audio.volume = 1;
      audio.play()
        .then(() => setIsMusicPlaying(true))
        .catch(() => setIsMusicPlaying(false));
    };

    if (audio.readyState >= 1) {
      startStoryMusic();
    } else {
      audio.addEventListener("loadedmetadata", startStoryMusic, { once: true });
      audio.load();
    }

    return () => audio.removeEventListener("loadedmetadata", startStoryMusic);
  }, []);

  const playStoryMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;

    const seekAndPlay = () => {
      if (Number.isFinite(audio.duration) && audio.duration > MUSIC_START_TIME) {
        try {
          audio.currentTime = MUSIC_START_TIME;
        } catch {
          // The browser may not allow seeking until media data is ready.
        }
      }
      audio.volume = 1;
      audio.play()
        .then(() => setIsMusicPlaying(true))
        .catch((error) => {
          console.error("Our Story music could not play:", error);
          setIsMusicPlaying(false);
        });
    };

    if (audio.readyState >= 1) {
      seekAndPlay();
    } else {
      audio.addEventListener("loadedmetadata", seekAndPlay, { once: true });
      audio.load();
    }
  };

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      playStoryMusic();
    } else {
      audio.pause();
      setIsMusicPlaying(false);
    }
  };

  return (
    <main className="story-page min-h-screen overflow-hidden bg-[#F7F3EB] text-[#4D5848]">
      <audio
        ref={audioRef}
        src="/music/wedding%20song3.mp3"
        preload="auto"
        playsInline
        onPlay={() => setIsMusicPlaying(true)}
        onPause={() => setIsMusicPlaying(false)}
        onEnded={() => setIsMusicPlaying(false)}
        onError={() => setIsMusicPlaying(false)}
      />

      {/* Floating music control */}
      <button
        type="button"
        onClick={toggleMusic}
        aria-label={isMusicPlaying ? "Pause wedding music" : "Play wedding music from 60 seconds"}
        className="story-music fixed right-5 top-5 z-50 inline-flex min-h-11 items-center gap-2 rounded-full border border-[#CDBB9D] bg-[#FBF9F4]/95 px-4 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#59664D] shadow-sm backdrop-blur-md transition hover:bg-white"
      >
        <span className="font-serif text-lg text-[#AE946A]">♫</span>
        {isMusicPlaying ? "Pause" : "Music"}
      </button>

      {/* Header */}
      <header className="story-header mx-auto flex max-w-7xl items-center justify-between border-b border-[#DDD4C5] px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" className="story-back inline-flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#777563] transition hover:text-[#59664D]">
          <span aria-hidden="true">←</span>
          <span>Back to invitation</span>
        </Link>
        <Link href="/" aria-label="Isaiah and Theresa" className="story-monogram grid h-11 w-11 place-items-center rounded-full border border-[#CDBB9D] font-serif text-[15px] text-[#A78D63]">
          I<span className="mx-0.5 italic">&</span>T
        </Link>
        <p className="hidden text-right text-[8px] font-semibold uppercase tracking-[0.18em] text-[#8D826F] sm:block">
          16 January 2027 <span className="mx-1 text-[#B69B70]">·</span> Nice, France
        </p>
      </header>

      {/* Story title */}
      <section className="story-opening relative px-5 pb-12 pt-16 text-center sm:px-8 sm:pb-16 sm:pt-24">
        <div className="story-opening-ornament pointer-events-none absolute left-1/2 top-7 -translate-x-1/2 font-serif text-2xl text-[#D1C2A8]">✳</div>
        <p className="mb-5 text-[9px] font-semibold uppercase tracking-[0.38em] text-[#A58D68]">
          Isaiah &amp; Theresa
        </p>
        <h1 className="mx-auto max-w-4xl font-serif text-[clamp(44px,7vw,88px)] font-normal leading-[0.98] tracking-[-0.035em] text-[#59664D]">
          A Love That Began
          <br />
          <span className="story-title-italic italic text-[#A88E68]">in Faith</span>
        </h1>
        <div className="mx-auto my-7 flex items-center justify-center gap-3" aria-hidden="true">
          <span className="h-px w-12 bg-[#C6B28E]" />
          <span className="font-serif text-sm text-[#B59B71]">♡</span>
          <span className="h-px w-12 bg-[#C6B28E]" />
        </div>
        <p className="mx-auto max-w-xl font-serif text-[17px] italic leading-relaxed text-[#777565] sm:text-[19px]">
          From a quiet meeting to a lifetime of choosing each other.
        </p>
      </section>

      {/* Opening chapter with Picture 1 */}
      <section className="story-chapter story-chapter-one mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-5 pb-16 sm:px-8 md:grid-cols-[0.92fr_1.08fr] md:gap-14 md:pb-24 lg:gap-20">
        <div className="story-copy order-2 md:order-1">
          <p className="story-kicker">Chapter I <span>·</span> The first meeting</p>
          <h2 className="story-subtitle">Two paths, one beginning.</h2>
          <p>
            It all started in a Catholic church, where two paths crossed. One was there to serve, while the other was attending Mass. What seemed like an ordinary encounter slowly became something special.
          </p>
        </div>
        <figure className="story-photo story-photo-tall order-1 md:order-2">
          <img
            src="/images/Picture1.jpg"
            alt="Isaiah and Theresa together in Paris, a memory from their journey"
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
          <figcaption>Where our story quietly began</figcaption>
        </figure>
      </section>

      {/* Courtship chapter with Picture 3 */}
      <section className="story-band px-5 py-16 sm:px-8 sm:py-24">
        <div className="story-band-inner mx-auto grid max-w-6xl grid-cols-1 items-center gap-9 md:grid-cols-[1.05fr_0.95fr] md:gap-16">
          <figure className="story-photo story-photo-wide">
            <img
              src="/images/Picture3.jpg"
              alt="Another cherished photograph from Isaiah and Theresa's memories"
              loading="lazy"
              decoding="async"
            />
            <figcaption>Little moments that became our favourite memories</figcaption>
          </figure>
          <div className="story-copy story-copy-centered">
            <p className="story-kicker">Chapter II <span>·</span> Getting to know each other</p>
            <h2 className="story-subtitle">A simple hello became something more.</h2>
            <p>
              A simple birthday greeting on September 13 started the conversations, followed by more messages, shared laughs, and eventually, a courtship that led to a beautiful yes on November 18, 2022.
            </p>
          </div>
        </div>
      </section>

      {/* Everyday love chapter with Picture 5 */}
      <section className="story-chapter mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-5 py-16 sm:px-8 sm:py-24 md:grid-cols-[0.92fr_1.08fr] md:gap-14 lg:gap-20">
        <div className="story-copy">
          <p className="story-kicker">Chapter III <span>·</span> The little things</p>
          <h2 className="story-subtitle">Love lives in the everyday.</h2>
          <p>
            Since then, happiness has been found in the little things: meals after work, spontaneous road trips, food trips, and attending church together. Through laughter, misunderstandings, and tears, the journey hasn't always been perfect, but love has always been a reason to stay, grow, and keep choosing each other.
          </p>
        </div>
        <figure className="story-photo story-photo-tall">
          <img
            src="/images/Picture5.jpg"
            alt="A treasured moment from Isaiah and Theresa's life together"
            loading="lazy"
            decoding="async"
          />
          <figcaption>Finding joy in the ordinary, together</figcaption>
        </figure>
      </section>

      {/* Final chapter with Picture 7 */}
      <section className="story-finale relative mx-auto max-w-7xl px-5 pb-20 sm:px-8 sm:pb-28">
        <div className="story-finale-photo relative overflow-hidden">
          <img
            src="/images/Picture7.jpg"
            alt="Isaiah and Theresa sharing a kiss and celebrating their engagement"
            loading="lazy"
            decoding="async"
          />
          <div className="story-finale-shade" />
          <div className="story-finale-caption">
            <p className="mb-4 text-[9px] font-semibold uppercase tracking-[0.36em] text-[#E8D8B9]">Chapter IV <span className="mx-2">·</span> The promise</p>
            <h2 className="font-serif text-[clamp(35px,6vw,68px)] font-normal leading-[1.05] text-[#FFFDF8]">
              And so, our forever begins.
            </h2>
            <p className="mx-auto mt-5 max-w-2xl font-serif text-base italic leading-relaxed text-white/90 sm:text-lg">
              From a simple meeting to years of memories, the story continues with a promise to face whatever comes next, hand in hand.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="story-footer border-t border-[#DDD4C5] bg-[#EEE8DC] px-5 py-14 text-center sm:py-16">
        <p className="text-[9px] font-semibold uppercase tracking-[0.34em] text-[#A58D68]">16 · 01 · 2027</p>
        <p className="mt-4 font-serif text-3xl text-[#59664D]">Isaiah <span className="italic text-[#A88E68]">&amp;</span> Theresa</p>
        <p className="mt-2 text-[8px] font-semibold uppercase tracking-[0.25em] text-[#8D826F]">Nice, France</p>
        <Link
          href="/"
          className="story-return mt-8 inline-flex min-h-12 items-center justify-center border border-[#A9926D] px-7 py-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#59664D] transition hover:bg-[#59664D] hover:text-[#FBF9F4]"
        >
          Return to Invitation <span className="ml-3">→</span>
        </Link>
      </footer>

      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Manrope:wght@300;400;500;600;700&display=swap');

        .story-page {
          font-family: "Manrope", Arial, sans-serif;
          background: #F7F3EB;
          color: #4D5848;
        }
        .story-page h1,
        .story-page h2,
        .story-page p.font-serif,
        .story-page .font-serif {
          font-family: "Cormorant Garamond", Georgia, serif;
        }
        .story-header { min-height: 78px; }
        .story-back { text-decoration: none; }
        .story-opening { background: #F7F3EB; }
        .story-kicker {
          margin: 0 0 18px;
          color: #A58D68;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: .24em;
          line-height: 1.8;
          text-transform: uppercase;
        }
        .story-kicker span { padding: 0 7px; color: #C0AA83; }
        .story-subtitle {
          margin: 0 0 22px;
          color: #59664D;
          font-size: clamp(34px, 4vw, 52px);
          font-weight: 400;
          letter-spacing: -.025em;
          line-height: 1.04;
        }
        .story-copy p:not(.story-kicker) {
          max-width: 520px;
          color: #68695E;
          font-size: 13px;
          font-weight: 400;
          line-height: 2.15;
        }
        .story-photo {
          position: relative;
          margin: 0;
          padding: 10px;
          border: 1px solid rgba(183, 162, 128, .48);
          background: #FBF9F4;
          box-shadow: 0 24px 60px rgba(74, 65, 50, .10);
        }
        .story-photo img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          background: #E8E0D3;
          filter: saturate(.88) contrast(.98);
          transition: filter .8s ease, transform .8s ease;
        }
        .story-photo:hover img { filter: saturate(1) contrast(1); transform: scale(1.012); }
        .story-photo-tall { aspect-ratio: 4 / 5; }
        .story-photo-wide { aspect-ratio: 5 / 4; }
        .story-photo figcaption {
          padding: 13px 8px 4px;
          color: #92856F;
          font-family: "Cormorant Garamond", Georgia, serif;
          font-size: 15px;
          font-style: italic;
          text-align: center;
        }
        .story-band {
          background: linear-gradient(110deg, #EEE8DC 0%, #F2EDE4 48%, #EAE4D8 100%);
          border-top: 1px solid rgba(184, 164, 132, .30);
          border-bottom: 1px solid rgba(184, 164, 132, .30);
        }
        .story-copy-centered { padding: 12px 0; }
        .story-finale-photo {
          height: clamp(430px, 58vw, 680px);
          border: 1px solid rgba(183, 162, 128, .55);
          background: #34372F;
        }
        .story-finale-photo > img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center 42%;
          filter: grayscale(1) contrast(.98);
        }
        .story-finale-shade {
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, rgba(20, 23, 18, .04) 12%, rgba(20, 23, 18, .10) 38%, rgba(20, 23, 18, .76) 100%);
        }
        .story-finale-caption {
          position: absolute;
          right: 7%;
          bottom: 11%;
          left: 7%;
          text-align: center;
        }
        .story-return { text-decoration: none; }
        @media (max-width: 767px) {
          .story-header { min-height: 68px; padding-top: 14px; padding-bottom: 14px; }
          .story-header p { display: none; }
          .story-opening { padding-top: 76px; }
          .story-chapter, .story-band-inner { gap: 30px; }
          .story-copy p:not(.story-kicker) { font-size: 13px; line-height: 2; }
          .story-photo-tall { aspect-ratio: 4 / 4.7; }
          .story-photo-wide { aspect-ratio: 4 / 3.4; }
          .story-finale { padding-bottom: 76px; }
          .story-finale-photo { height: 560px; }
          .story-finale-photo > img { object-position: 54% center; }
          .story-finale-caption { right: 8%; bottom: 10%; left: 8%; }
        }
        @media (prefers-reduced-motion: reduce) {
          .story-photo img { transition: none; }
        }
      `}</style>
    </main>
  );
}
