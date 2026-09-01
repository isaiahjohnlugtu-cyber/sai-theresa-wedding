"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { guests } from "@/lib/guests";

export default function Home() {
  const params = useParams();

  const code = String(params.code || "").toUpperCase();

  const guest = guests.find(
    (item) => item.code === code
  );

  const guestName =
    guest?.name || "Our Dear Guest";

  /* =========================================================
     ENVELOPE STATES
  ========================================================= */

const [isOpening, setIsOpening] = useState(false);
const [showEnvelope, setShowEnvelope] = useState(true);
const [cardOut, setCardOut] = useState(false);
useEffect(() => {
  setShowEnvelope(true);
  setIsOpening(false);
  setCardOut(false);
}, []);

/* =========================================================
   RESET ENVELOPE WHEN PERSONALIZED GUEST CODE CHANGES
========================================================= */

useEffect(() => {
  setIsOpening(false);
  setShowEnvelope(true);
  setCardOut(false);
}, [code]);

  /* =========================================================
     MUSIC
  ========================================================= */

  const audioRef =
    useRef<HTMLAudioElement | null>(null);

  // The song should begin at exactly 00:11 after the seal is tapped.
  const MUSIC_START_TIME = 11;

  const [isMusicPlaying, setIsMusicPlaying] =
    useState(false);

  /* =========================================================
     WEDDING DATE
  ========================================================= */

  /*
    Fixed wedding timestamp: 13 September 2026, 15:00 in Nice
    (UTC+02:00). The countdown is calculated from Date.now()
    every second so it cannot get stuck at its initial zero state.
  */
  const WEDDING_TIME =
    new Date("2026-09-13T15:00:00+02:00").getTime();

  const getTimeLeft = () => {
    const difference =
      Math.max(0, WEDDING_TIME - Date.now());

    return {
      days: Math.floor(
        difference / (1000 * 60 * 60 * 24)
      ),
      hours:
        Math.floor(
          difference / (1000 * 60 * 60)
        ) % 24,
      minutes:
        Math.floor(
          difference / (1000 * 60)
        ) % 60,
      seconds:
        Math.floor(difference / 1000) % 60,
    };
  };

  const [timeLeft, setTimeLeft] =
    useState(getTimeLeft);

  useEffect(() => {
    const updateCountdown = () => {
      setTimeLeft(getTimeLeft());
    };

    updateCountdown();

    const timer = window.setInterval(
      updateCountdown,
      1000
    );

    return () =>
      window.clearInterval(timer);
  }, []);

  /* =========================================================
     LOCK BODY SCROLL ONLY BEFORE THE ENVELOPE IS OPENED

     Scrolling is released immediately after the wax seal is tapped.
  ========================================================= */

  useEffect(() => {
    const shouldLockScroll =
      showEnvelope && !isOpening;

    document.body.style.overflow =
      shouldLockScroll ? "hidden" : "";

    document.documentElement.style.overflow =
      shouldLockScroll ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [showEnvelope, isOpening]);

  /* =========================================================
     OPEN ENVELOPE
     
     IMPORTANT:
     MUSIC STARTS AT EXACTLY 00:22
  ========================================================= */

  const openEnvelope = () => {
    if (isOpening) return;

    setIsOpening(true);

    // Release scrolling immediately after the wax-seal tap.
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";

    const audio = audioRef.current;

    if (audio) {
      /*
        Mobile browsers require playback to be initiated by the
        user's gesture. This function is called directly by the
        wax-seal click, so play() is called immediately.

        If metadata is already available, seek to 22 seconds first.
        If it is not available yet, play the file muted. Once the
        browser has loaded metadata, seek to 22 seconds and unmute.
        This prevents the beginning of the song from being heard.
      */
      audio.pause();
      audio.volume = 1;

      const seekToStart = () => {
        if (
          Number.isFinite(audio.duration) &&
          audio.duration > MUSIC_START_TIME
        ) {
          try {
            audio.currentTime = MUSIC_START_TIME;
            audio.muted = false;
            return true;
          } catch {
            return false;
          }
        }
        return false;
      };

      const metadataAlreadyAvailable = seekToStart();

      if (!metadataAlreadyAvailable) {
        audio.muted = true;

        const handleMetadata = () => {
          audio.removeEventListener(
            "loadedmetadata",
            handleMetadata
          );

          try {
            if (
              Number.isFinite(audio.duration) &&
              audio.duration > MUSIC_START_TIME
            ) {
              audio.currentTime = MUSIC_START_TIME;
            }
          } catch {
            // The browser may need another media event before seeking.
          }

          audio.muted = false;
          audio.volume = 1;
        };

        audio.addEventListener(
          "loadedmetadata",
          handleMetadata,
          { once: true }
        );

        // Force the browser to load the MP3 if necessary.
        if (audio.readyState === 0) {
          audio.load();
        }
      }

      /*
        IMPORTANT: do not await anything before this call.
        It must remain inside the original user tap/click.
      */
      audio.play()
        .then(() => {
          setIsMusicPlaying(true);
        })
        .catch((error) => {
          console.error(
            "Wedding music playback failed:",
            error
          );
          audio.muted = false;
          setIsMusicPlaying(false);
        });
    }

    window.setTimeout(() => {
      setCardOut(true);
    }, 800);

    window.setTimeout(() => {
      setShowEnvelope(false);
    }, 3500);
  };

  /* =========================================================
     MUSIC TOGGLE
  ========================================================= */

  const toggleMusic = () => {
    const audio = audioRef.current;

    if (!audio) return;

    if (audio.paused) {
      if (audio.currentTime < 0.5) {
        try {
          if (
            Number.isFinite(audio.duration) &&
            audio.duration > MUSIC_START_TIME
          ) {
            audio.currentTime = MUSIC_START_TIME;
          }
        } catch {
          // Ignore browser-specific seek timing issues.
        }
      }

      audio.muted = false;
      audio.volume = 1;

      audio.play()
        .then(() => setIsMusicPlaying(true))
        .catch((error) => {
          console.error(
            "Music could not play:",
            error
          );
          setIsMusicPlaying(false);
        });
    } else {
      audio.pause();
      setIsMusicPlaying(false);
    }
  };

  /* =========================================================
     RETURN
  ========================================================= */

  return (
    <>
      {/* =====================================================
          WEDDING MUSIC
      ====================================================== */}

      <audio
        ref={audioRef}
        src="/music/wedding-song2.mp3"
        preload="auto"
        playsInline
        onPlay={() => setIsMusicPlaying(true)}
        onPause={() => setIsMusicPlaying(false)}
        onEnded={() => setIsMusicPlaying(false)}
        onError={(event) => {
          console.error(
            "Wedding music failed to load:",
            event.currentTarget.error
          );
          setIsMusicPlaying(false);
        }}
      />
      {/* =====================================================
          ENVELOPE INTRO
      ====================================================== */}

      {showEnvelope && (
        <div
          className={`opening-screen ${
            isOpening
              ? "opening-fade"
              : ""
          }`}
        >
          <div className="scene">

            {/* =================================================
                INVITATION CARD
            ================================================== */}

            <div
              className={`invitation-card ${
                cardOut
                  ? "card-out"
                  : ""
              }`}
            >
              <div className="card-inner">

                {/* =================================================
                    CARD DECORATIONS
                ================================================== */}

                <div className="card-circle card-circle-one" />

                <div className="card-circle card-circle-two" />

                <div className="card-flower card-flower-top">
                  ❀
                </div>

                <div className="card-flower card-flower-bottom">
                  ❀
                </div>

                <div className="card-leaf card-leaf-left">
                  ❧
                </div>

                <div className="card-leaf card-leaf-right">
                  ❧
                </div>

                <div className="card-corner card-corner-tl" />

                <div className="card-corner card-corner-tr" />

                <div className="card-corner card-corner-bl" />

                <div className="card-corner card-corner-br" />

                {/* =================================================
                    CARD CONTENT
                ================================================== */}

                <p className="card-kicker">
                  Together with our families
                </p>

                <p className="card-dear">
                  Dear
                </p>

                <p className="card-guest">
                  {guestName}
                </p>

                <div className="card-small-line" />

                <h1>
                  ISAIAH
                </h1>

                <p className="card-and">
                  and
                </p>

                <h2>
                  THERESA
                </h2>

                <div className="card-date">
                  <span />

                  <p>
                    13 • 09 • 2026
                  </p>

                  <span />
                </div>

                <p className="card-place">
                  Mairie de Nice, France
                </p>
                

              </div>
            </div>
            {/* =================================================
                ENVELOPE
            ================================================== */}

            <div className="envelope">

              {/* ENVELOPE BACK */}

              <div className="envelope-back">

                <div className="back-left" />

                <div className="back-right" />

              </div>

              {/* ENVELOPE FRONT */}

              <div className="envelope-front">

                <div className="front-left" />

                <div className="front-right" />

                <div className="front-bottom" />

              </div>

              {/* FLAP */}

              <div
                className={`flap ${
                  isOpening
                    ? "flap-open"
                    : ""
                }`}
              />

              {/* =================================================
                  WAX SEAL
              ================================================== */}

              <button
                type="button"
                onClick={openEnvelope}
                disabled={isOpening}
                className={`seal ${
                  isOpening
                    ? "seal-open"
                    : ""
                }`}
                aria-label="Open wedding invitation"
              >
                <img
                  src="/images/LogoSeal.png"
                  alt="Isaiah & Theresa"
                  className="seal-logo"
                />
              </button>

            </div>

            {/* =================================================
                ENVELOPE INSTRUCTION
            ================================================== */}

            <div
              className={`instruction ${
                isOpening
                  ? "instruction-hide"
                  : ""
              }`}
            >
              <div className="instruction-line" />

              <p className="instruction-main">
                OPEN THE ENVELOPE
              </p>

              <p className="instruction-sub">
                Touch the seal to open
              </p>
            </div>

          </div>
        </div>
      )}

      {/* =====================================================
          MAIN WEBSITE
      ====================================================== */}

      <main
        id="home"
        className="min-h-screen bg-[#F8F5EF] text-[#3F4439]"
      >

        {/* ===================================================
            NAVIGATION
        ==================================================== */}

        <nav className="fixed left-0 right-0 top-0 z-50 border-b border-[#DDD7CB] bg-[#F8F5EF]/90 backdrop-blur-md">

          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 md:px-8">

            {/* LOGO */}

            <a
              href="#home"
              className="relative block h-12 w-12"
              aria-label="Isaiah and Theresa"
            >
              <img
                src="/images/LogoSeal.png"
                alt="Isaiah and Theresa wedding logo"
                className="absolute inset-0 h-full w-full object-contain"
              />
            </a>

            {/* NAVIGATION */}

            <div className="hidden items-center gap-8 text-xs uppercase tracking-[3px] md:flex">

              <a
                href="#home"
                className="transition-opacity hover:opacity-60"
              >
                Home
              </a>

              <a
                href="#guest"
                className="transition-opacity hover:opacity-60"
              >
                For You
              </a>

              <a
                href="#details"
                className="transition-opacity hover:opacity-60"
              >
                The Day
              </a>

              <a
                href="#story"
                className="transition-opacity hover:opacity-60"
              >
                Our Story
              </a>

              <a
                href="#reception"
                className="transition-opacity hover:opacity-60"
              >
                Reception
              </a>

              <a
                href="#dress-code"
                className="transition-opacity hover:opacity-60"
              >
                Dress Code
              </a>

            </div>

            {/* MUSIC BUTTON */}

            <button
              type="button"
              onClick={toggleMusic}
              className="music-control"
              aria-label={
                isMusicPlaying
                  ? "Pause music"
                  : "Play music"
              }
            >
              <span
                className={
                  isMusicPlaying
                    ? "music-note music-playing"
                    : "music-note"
                }
              >
                ♫
              </span>
            </button>

          </div>
        </nav>

        {/* ===================================================
            HERO
        ==================================================== */}

        <section
          id="hero"
          className="relative flex min-h-screen items-center justify-center overflow-hidden pt-20"
        >

          <div className="absolute inset-0">

            <img
              src="/images/Cover.jpg"
              alt="Isaiah and Theresa"
              className="absolute inset-0 h-full w-full object-cover hero-cover"
              fetchPriority="high"
            />

            <div className="absolute inset-0 bg-[#F8F5EF]/60" />

            <div className="absolute inset-0 bg-gradient-to-b from-[#F8F5EF]/25 via-transparent to-[#F8F5EF]/75" />

          </div>

          <div className="relative z-10 mx-auto w-full max-w-4xl px-6 py-24 text-center">

            <p className="mb-5 text-xs uppercase tracking-[5px] text-[#4F5748]">
              We are getting married
            </p>

            <h1 className="font-serif text-5xl tracking-[3px] text-[#65745A] sm:text-6xl md:text-8xl">
              ISAIAH
            </h1>

            <p className="my-2 font-serif text-2xl italic text-[#65745A] md:text-3xl">
              and
            </p>

            <h1 className="font-serif text-5xl tracking-[3px] text-[#65745A] sm:text-6xl md:text-8xl">
              THERESA
            </h1>

            <div className="mx-auto mt-10 flex items-center justify-center gap-4">

              <span className="h-px w-10 bg-[#B9A88C]" />

              <p className="text-sm tracking-[5px] text-[#4F5748]">
                13 • 09 • 2026
              </p>

              <span className="h-px w-10 bg-[#B9A88C]" />

            </div>

            <p className="mt-5 text-xs uppercase tracking-[4px] text-[#4F5748]">
              Mairie de Nice, France
            </p>

            <a
              href="#guest"
              className="mt-10 inline-block bg-[#65745A] px-8 py-4 text-xs uppercase tracking-[3px] text-white transition-all hover:bg-[#536149]"
            >
              Enter Invitation
            </a>

          </div>

        </section>

        {/* ===================================================
            COUNTDOWN
        ==================================================== */}

        <section className="border-y border-[#D8CCB8] bg-[#EEE7DC] px-5 py-16">

          <div className="mx-auto max-w-5xl text-center">

            <h2 className="font-serif text-3xl italic text-[#65745A] md:text-4xl">
              Until we say "I do"
            </h2>

            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">

              <CountdownBox
                value={timeLeft.days}
                label="Days"
              />

              <CountdownBox
                value={timeLeft.hours}
                label="Hours"
              />

              <CountdownBox
                value={timeLeft.minutes}
                label="Minutes"
              />

              <CountdownBox
                value={timeLeft.seconds}
                label="Seconds"
              />

            </div>

          </div>

        </section>

        {/* ===================================================
            PERSONALIZED GUEST
        ==================================================== */}

        <section
          id="guest"
          className="guest-section px-6 py-24 md:py-32"
        >

          <div className="guest-ring guest-ring-one" />

          <div className="guest-ring guest-ring-two" />

          <div className="guest-botanical guest-botanical-left">
            ❧
          </div>

          <div className="guest-botanical guest-botanical-right">
            ❧
          </div>

          <div className="mx-auto max-w-4xl text-center">

            <p className="text-xs uppercase tracking-[5px] text-[#B9A88C]">
              Especially for you
            </p>

            <div className="mx-auto mt-7 h-px w-12 bg-[#B9A88C]" />

            <p className="mt-8 font-serif text-xl italic text-[#65745A] md:text-2xl">
              Dear
            </p>

            <h2 className="guest-name mt-2 font-serif text-4xl md:text-6xl">
              {guestName}
            </h2>

            <div className="mx-auto mt-7 flex items-center justify-center gap-3">

              <span className="h-px w-12 bg-[#D8CCB8]" />

              <span className="text-xs text-[#B9A88C]">
                ✦
              </span>

              <span className="h-px w-12 bg-[#D8CCB8]" />

            </div>

            <p className="mx-auto mt-9 max-w-2xl text-sm leading-8 text-[#4F5748] md:text-base">
              This invitation was lovingly prepared
              especially for you. As we begin this
              beautiful new chapter together, having
              you as part of our wedding day makes
              the celebration even more meaningful.
            </p>

            <p className="mx-auto mt-5 max-w-xl font-serif text-lg italic leading-8 text-[#65745A]">
              We look forward to sharing this
              unforgettable moment with you.
            </p>

          </div>

        </section>

        {/* ===================================================
            THE DAY
        ==================================================== */}

        <section
          id="details"
          className="px-6 py-24 md:py-32"
        >

          <div className="mx-auto max-w-4xl text-center">

            <p className="text-xs uppercase tracking-[4px] text-[#B9A88C]">
              The Day
            </p>

            <h2 className="mt-4 font-serif text-4xl text-[#65745A] md:text-5xl">
              A day to remember
            </h2>

            <div className="mx-auto mt-8 h-px w-16 bg-[#B9A88C]" />

            <p className="mx-auto mt-8 max-w-2xl text-sm leading-8 text-[#4F5748] md:text-base">
              With grateful hearts and surrounded by
              the people we love, we invite you to
              celebrate the beginning of our forever.
            </p>

            <div className="mt-14 grid gap-8 md:grid-cols-2">

              {/* DATE */}

              <div className="border border-[#DDD7CB] bg-[#F3EFE7] px-8 py-10">

                <p className="text-[10px] uppercase tracking-[4px] text-[#65745A]">
                  Wedding Date
                </p>

                <p className="mt-5 font-serif text-3xl text-[#4F5748]">
                  13 September 2026
                </p>

                <p className="mt-3 text-xs uppercase tracking-[3px] text-[#65745A]">
                  Sunday
                </p>

              </div>

              {/* CEREMONY */}

              <div className="border border-[#DDD7CB] bg-[#F3EFE7] px-8 py-10">

                <p className="text-[10px] uppercase tracking-[4px] text-[#65745A]">
                  Ceremony
                </p>

                <p className="mt-5 font-serif text-3xl text-[#4F5748]">
                  Mairie de Nice
                </p>

                <p className="mt-3 text-xs uppercase tracking-[3px] text-[#65745A]">
                  5 rue de l'Hotel de Ville
                </p>

                <p className="mt-2 text-xs uppercase tracking-[3px] text-[#65745A]">
                  Nice, France
                </p>

              </div>

            </div>

          </div>

        </section>

        {/* ===================================================
            OUR STORY
        ==================================================== */}

        <section
          id="story"
          className="story-section px-5 py-24 md:py-32"
        >

          <div className="mx-auto max-w-6xl">

            <div className="story-heading text-center">

              <p className="text-xs uppercase tracking-[5px] text-[#B9A88C]">
                Our Story
              </p>

              <h2 className="mt-5 font-serif text-4xl leading-tight text-[#65745A] md:text-6xl">
                Before forever,
                <br />
                there was us.
              </h2>

              <div className="mx-auto mt-8 h-px w-12 bg-[#B9A88C]" />

              <p className="mx-auto mt-8 max-w-xl text-sm leading-8 text-[#4F5748] md:text-base">
                A collection of little moments,
                beautiful places, and memories
                that brought us to this chapter.
              </p>

            </div>

            {/* =================================================
                STORYBOARD / COLLAGE
            ================================================== */}

            <div className="storyboard">

              {/* PHOTO 1 */}

              <article className="story-frame story-one">

                <div className="story-photo">

                  <img
                    src="/images/Picture1.jpg"
                    alt="Isaiah and Theresa"
                    className="story-image story-native-image"
                    loading="lazy"
                  />

                </div>

                <div className="story-number">
                  01
                </div>

                <div className="story-caption">

                  <span>
                    THE BEGINNING
                  </span>

                  <p>
                    Every journey feels better
                    when we take it together.
                  </p>

                </div>

              </article>

              {/* PHOTO 2 */}

              <article className="story-frame story-two">

                <div className="story-photo">

                  <img
                    src="/images/Picture2.jpg"
                    alt="Isaiah and Theresa"
                    className="story-image story-bw story-native-image"
                    loading="lazy"
                  />

                </div>

                <div className="story-number">
                  02
                </div>

                <div className="story-caption">

                  <span>
                    HOME
                  </span>

                  <p>
                    In every embrace,
                    we found home.
                  </p>

                </div>

              </article>

              {/* QUOTE */}

              <div className="story-quote">

                <span className="quote-mark">
                  “
                </span>

                <p>
                  It was never about
                  the destination.
                  It was always about
                  who was beside us.
                </p>

                <span className="quote-line" />

              </div>

              {/* PHOTO 3 */}

              <article className="story-frame story-three">

                <div className="story-photo">

                  <img
                    src="/images/Picture3.jpg"
                    alt="Isaiah and Theresa"
                    className="story-image story-native-image"
                    loading="lazy"
                  />

                </div>

                <div className="story-number">
                  03
                </div>

                <div className="story-caption">

                  <span>
                    PARIS
                  </span>

                  <p>
                    Paris became part of
                    our love story.
                  </p>

                </div>

              </article>

              {/* PHOTO 4 */}

              <article className="story-frame story-four">

                <div className="story-photo">

                  <img
                    src="/images/Picture4.jpg"
                    alt="Isaiah and Theresa"
                    className="story-image story-native-image"
                    loading="lazy"
                  />

                </div>

                <div className="story-number">
                  04
                </div>

                <div className="story-caption">

                  <span>
                    THE LITTLE THINGS
                  </span>

                  <p>
                    The little moments
                    became our favorite ones.
                  </p>

                </div>

              </article>

              {/* PHOTO 5 */}

              <article className="story-frame story-five">

                <div className="story-photo">

                  <img
                    src="/images/Picture5.jpg"
                    alt="Isaiah and Theresa"
                    className="story-image story-native-image"
                    loading="lazy"
                  />

                </div>

                <div className="story-number">
                  05
                </div>

                <div className="story-caption">

                  <span>
                    TOGETHER
                  </span>

                  <p>
                    Hand in hand,
                    wherever life takes us.
                  </p>

                </div>

              </article>

              {/* PHOTO 6 */}

              <article className="story-frame story-six">

                <div className="story-photo">

                  <img
                    src="/images/Picture6.jpg"
                    alt="Isaiah and Theresa"
                    className="story-image story-bw story-native-image"
                    loading="lazy"
                  />

                </div>

                <div className="story-number">
                  06
                </div>

                <div className="story-caption">

                  <span>
                    STILL COUNTING
                  </span>

                  <p>
                    A thousand memories,
                    and still counting.
                  </p>

                </div>

              </article>

              {/* PHOTO 7 */}

              <article className="story-frame story-seven">

                <div className="story-photo">

                  <img
                    src="/images/Picture7.jpg"
                    alt="Isaiah and Theresa"
                    className="story-image story-native-image"
                    loading="lazy"
                  />

                </div>

                <div className="final-photo-overlay">

                  <div className="final-photo-content">

                    <p>
                      AND THIS IS ONLY
                      THE BEGINNING
                    </p>

                    <span />

                    <h3>
                      Forever
                      <br />
                      starts here.
                    </h3>

                    <small>
                      ISAIAH & THERESA
                    </small>

                  </div>

                </div>

              </article>

            </div>

          </div>

        </section>

        {/* ===================================================
            RECEPTION
        ==================================================== */}

        <section
          id="reception"
          className="bg-[#EEE7DC] px-6 py-24 md:py-32"
        >

          <div className="mx-auto max-w-5xl">

            <div className="text-center">

              <p className="text-xs uppercase tracking-[4px] text-[#B9A88C]">
                After the Ceremony
              </p>

              <h2 className="mt-4 font-serif text-4xl text-[#65745A] md:text-5xl">
                Reception
              </h2>

              <div className="mx-auto mt-8 h-px w-16 bg-[#B9A88C]" />

              <p className="mx-auto mt-8 max-w-2xl text-sm leading-8 text-[#4F5748] md:text-base">
                After the ceremony, please join us for
                an intimate celebration filled with good
                food, laughter, and beautiful memories.
              </p>

            </div>

            {/* =================================================
                RECEPTION CARD
            ================================================== */}

            <div className="mx-auto mt-14 max-w-4xl overflow-hidden border border-[#D8CCB8] bg-[#F8F5EF] shadow-sm">

              <div className="flex flex-col justify-center px-8 py-12 text-center md:px-12">

                <p className="text-[10px] uppercase tracking-[4px] text-[#B9A88C]">
                  Reception Venue
                </p>

                <h3 className="mt-5 font-serif text-3xl text-[#4F5748] md:text-4xl">
                  Le Grand Aigle
                </h3>

                <p className="mt-2 text-xs uppercase tracking-[2px] text-[#65745A]">
                  Restaurant Buffet à Volonté
                </p>

                <div className="mx-auto my-7 h-px w-10 bg-[#B9A88C]" />

                <div className="flex flex-col items-center">

                  <p className="text-[10px] uppercase tracking-[3px] text-[#65745A]">
                    Address
                  </p>

                  <p className="mt-3 font-serif text-lg text-[#4F5748]">
                    16 Avenue François Mitterrand
                  </p>

                  <p className="mt-1 text-sm text-[#65745A]">
                    06300 Nice, France
                  </p>

                </div>

                <div className="mt-8 flex items-center justify-center gap-3">

                  <span className="h-px w-8 bg-[#B9A88C]" />

                  <span className="text-[8px] text-[#B9A88C]">
                    ✦
                  </span>

                  <span className="h-px w-8 bg-[#B9A88C]" />

                </div>

              </div>

            </div>

            <div className="mt-8 text-center">

              <p className="text-[10px] uppercase tracking-[3px] text-[#65745A]">
                Nice • France
              </p>

            </div>

          </div>

        </section>

        {/* ===================================================
            DRESS CODE
        ==================================================== */}

        <section
          id="dress-code"
          className="bg-[#F8F5EF] px-5 py-20 md:py-28"
        >

          <div className="mx-auto max-w-5xl text-center">

            <p className="text-xs uppercase tracking-[4px] text-[#65745A]">
              Dress Code
            </p>

            <h2 className="mt-4 font-serif text-4xl text-[#4F5748] md:text-5xl">
              Wedding Guest Attire
            </h2>

            <p className="mt-4 text-xs uppercase tracking-[3px] text-[#65745A]">
              Semi-Formal • Sage Green • Champagne • Beige
            </p>

            <div className="relative mx-auto mt-12 overflow-hidden bg-[#F8F5EF] shadow-sm">

              <img
                src="/images/DressCode.png"
                alt="Wedding guest semi-formal color palette"
                className="h-auto w-full"
              />

            </div>

            <p className="mx-auto mt-8 max-w-2xl text-xs leading-6 text-[#4F5748]">
              Our dress code is semi-formal. We invite
              our guests to wear comfortable and elegant
              outfits in soft shades of sage green,
              champagne, beige, and other neutral tones.
              Formal gowns and tuxedos are not required.
            </p>

            <div className="gift-note-section mt-16 border-t border-[#D8CCB8] pt-12 text-center">
              <p className="gift-note-label">
                A Note for Our Guests
              </p>

              <p className="gift-note-title mt-4">
                Your presence is our greatest gift.
              </p>

              <div className="gift-note-divider mx-auto mt-5" />

              <p className="gift-note-text mx-auto mt-6 max-w-2xl">
                Your love and presence on our special day mean the world to us.
                Should you wish to bless us with a gift, a monetary gift would be
                greatly appreciated.
              </p>
            </div>

          </div>

        </section>

        {/* ===================================================
            FINAL MESSAGE
        ==================================================== */}

        <section className="final-message-section px-6 py-20 md:px-8 md:py-28">

          <div className="final-message-inner mx-auto max-w-3xl text-center">

            <div className="final-message-ornament mx-auto mt-6">
              <span />
              <b>✦</b>
              <span />
            </div>

            <h2 className="final-message-title mx-auto mt-8 max-w-3xl">
              We can't wait to celebrate
              <br className="hidden sm:block" />
              this beautiful day with you.
            </h2>

            <p className="final-message-text mx-auto mt-8 max-w-xl">
              Thank you for being part of our journey and for sharing in the joy
              of this very special chapter of our lives.
            </p>

          </div>

        </section>

        {/* ===================================================
            FOOTER
        ==================================================== */}

        <footer className="border-t border-[#D8CCB8] bg-[#F3EFE7] px-6 py-16 text-center">

          <div className="mx-auto max-w-3xl">

            <div className="relative mx-auto h-24 w-24">

              <img
                src="/images/LogoSeal.png"
                alt="Isaiah and Theresa"
                className="absolute inset-0 h-full w-full object-contain"
              />

            </div>

            <div className="mx-auto mb-6 mt-7 h-px w-10 bg-[#B9A88C]" />

            <p className="text-xs uppercase tracking-[4px] text-[#65745A]">
              With love
            </p>

            <p className="mt-4 font-serif text-2xl tracking-[3px] text-[#4F5748]">
              ISAIAH & THERESA
            </p>

            <p className="mt-5 text-xs tracking-[3px] text-[#65745A]">
              13 • 09 • 2026
            </p>

            <div className="mx-auto mt-6 h-px w-10 bg-[#B9A88C]" />

            <p className="mt-6 text-[10px] uppercase tracking-[3px] text-[#4F5748]">
              Forever starts here
            </p>

          </div>

        </footer>

      </main>

      {/* =====================================================
          GLOBAL CSS
      ====================================================== */}

      <style jsx global>{`

        * {
          box-sizing: border-box;
        }

        html {
          scroll-behavior: smooth;
        }

        html,
        body {
          margin: 0;
          padding: 0;
          width: 100%;
          min-height: 100%;
          overflow-x: hidden;
          background: #F8F5EF;
        }

        img {
          max-width: 100%;
        }

        /* =====================================================
           HERO
        ====================================================== */

        .hero-cover {
          object-fit: cover;

          /*
            This position keeps more of the couple visible
            instead of placing them too low in the hero.
          */
          object-position: center 66%;
        }

        /* =====================================================
           OPENING SCREEN
        ====================================================== */

        .opening-screen {
          position: fixed;
          inset: 0;

          width: 100%;
          height: 100vh;
          height: 100dvh;

          display: flex;
          align-items: center;
          justify-content: center;

          background:
            radial-gradient(
              circle at center,
              #ffffff 0%,
              #f8f5ef 45%,
              #eee7dc 100%
            );

          overflow: hidden;

          opacity: 1;
          visibility: visible;
          pointer-events: auto;

          z-index: 999999;

          transition:
            opacity 900ms cubic-bezier(.4,0,.2,1);
        }

        .opening-screen.opening-fade {
          opacity: 0;
          pointer-events: none;
        }

        .opening-screen::before {
          content: "";

          position: absolute;

          width: 620px;
          height: 620px;

          border:
            1px solid
            rgba(185,168,140,.18);

          border-radius: 50%;

          left: 50%;
          top: 50%;

          transform:
            translate(-50%, -50%);

          pointer-events: none;
        }

        .opening-screen::after {
          content: "";

          position: absolute;

          width: 500px;
          height: 500px;

          border:
            1px solid
            rgba(185,168,140,.14);

          border-radius: 50%;

          left: 50%;
          top: 50%;

          transform:
            translate(-50%, -50%);

          pointer-events: none;
        }

        .opening-screen .scene {
          position: relative;

          width: min(88vw, 360px);
          height: 500px;

          perspective: 1400px;

          flex-shrink: 0;

          z-index: 2;
        }

        .opening-screen .envelope {
          z-index: 20;
        }

        .opening-screen .invitation-card {
          z-index: 10;
        }

        .opening-screen .seal {
          z-index: 100;
          pointer-events: auto;
        }

        /* =====================================================
           SCENE
        ====================================================== */

        .scene {
          position: relative;

          width: min(88vw, 360px);

          height: 500px;

          perspective: 1400px;

          z-index: 2;

          flex-shrink: 0;
        }

        /* =====================================================
           ENVELOPE
        ====================================================== */

        .envelope {
          position: absolute;

          width: 100%;

          max-width: 320px;

          height: 210px;

          left: 50%;

          top: 170px;

          transform:
            translateX(-50%);

          transform-style:
            preserve-3d;

          z-index: 20;
        }

        /* =====================================================
           CARD
        ====================================================== */

        .invitation-card {
          position: absolute;

          width: 250px;

          height: 190px;

          left: 50%;

          top: 180px;

          transform:
            translateX(-50%);

          background: #f8f5ef;

          border:
            1px solid
            #ddd7cb;

          z-index: 10;

          box-shadow:
            0 12px 28px
            rgba(45,49,40,.16);

          transition:
            transform 1900ms
            cubic-bezier(.16,1,.3,1);

          will-change:
            transform;
        }

        .invitation-card.card-out {
          transform:
            translateX(-50%)
            translateY(-225px);
        }

        .card-inner {
          position: relative;

          width: 100%;

          height: 100%;

          display: flex;

          flex-direction: column;

          align-items: center;

          justify-content: center;

          text-align: center;

          padding: 13px;

          overflow: hidden;
        }

        /* =====================================================
           CARD DECORATIONS
        ====================================================== */

        .card-circle {
          position: absolute;

          border-radius: 50%;

          pointer-events: none;

          z-index: 0;

          border:
            1px solid
            rgba(185,168,140,.28);
        }

        .card-circle-one {
          width: 115px;

          height: 115px;

          top: -55px;

          right: -55px;
        }

        .card-circle-two {
          width: 90px;

          height: 90px;

          bottom: -45px;

          left: -45px;
        }

        .card-flower {
          position: absolute;

          font-family: Georgia, serif;

          color:
            rgba(185,168,140,.55);

          pointer-events: none;

          z-index: 1;

          line-height: 1;
        }

        .card-flower-top {
          top: 10px;

          right: 17px;

          font-size: 17px;

          transform:
            rotate(15deg);
        }

        .card-flower-bottom {
          bottom: 9px;

          left: 17px;

          font-size: 16px;

          transform:
            rotate(-20deg);
        }

        .card-leaf {
          position: absolute;

          font-family: Georgia, serif;

          color:
            rgba(101,116,90,.30);

          pointer-events: none;

          z-index: 1;

          line-height: 1;
        }

        .card-leaf-left {
          left: -3px;

          top: 33px;

          font-size: 24px;

          transform:
            rotate(-35deg);
        }

        .card-leaf-right {
          right: -3px;

          bottom: 33px;

          font-size: 24px;

          transform:
            rotate(145deg);
        }

        .card-corner {
          position: absolute;

          width: 22px;

          height: 22px;

          pointer-events: none;

          z-index: 2;
        }

        .card-corner::before,
        .card-corner::after {
          content: "";

          position: absolute;

          background:
            rgba(185,168,140,.65);
        }

        .card-corner::before {
          width: 16px;

          height: 1px;
        }

        .card-corner::after {
          width: 1px;

          height: 16px;
        }

        .card-corner-tl {
          left: 8px;

          top: 8px;
        }

        .card-corner-tl::before {
          left: 0;

          top: 0;
        }

        .card-corner-tl::after {
          left: 0;

          top: 0;
        }

        .card-corner-tr {
          right: 8px;

          top: 8px;
        }

        .card-corner-tr::before {
          right: 0;

          top: 0;
        }

        .card-corner-tr::after {
          right: 0;

          top: 0;
        }

        .card-corner-bl {
          left: 8px;

          bottom: 8px;
        }

        .card-corner-bl::before {
          left: 0;

          bottom: 0;
        }

        .card-corner-bl::after {
          left: 0;

          bottom: 0;
        }

        .card-corner-br {
          right: 8px;

          bottom: 8px;
        }

        .card-corner-br::before {
          right: 0;

          bottom: 0;
        }

        .card-corner-br::after {
          right: 0;

          bottom: 0;
        }

        /* =====================================================
           CARD TYPOGRAPHY
        ====================================================== */

        .card-inner > p,
        .card-inner > h1,
        .card-inner > h2 {
          position: relative;

          z-index: 5;
        }

        .card-kicker {
          margin: 0;

          font-family: Georgia, serif;

          font-size: 6px;

          letter-spacing: 3px;

          text-transform: uppercase;

          color: #65745a;
        }

        .card-dear {
          margin: 8px 0 0;

          font-family: Georgia, serif;

          font-size: 8px;

          font-style: italic;

          color: #65745a;
        }

        .card-guest {
          margin: 3px 0 0;

          max-width: 210px;

          font-family: Georgia, serif;

          font-size: 14px;

          font-weight: 600;

          letter-spacing: 1.8px;

          color: #65745a;

          position: relative;

          z-index: 6;
        }

        .card-small-line {
          width: 25px;

          height: 1px;

          margin-top: 6px;

          background: #b9a88c;

          position: relative;

          z-index: 5;
        }

        .card-inner h1 {
          margin: 8px 0 0;

          font-family: Georgia, serif;

          font-size: 26px;

          font-weight: 400;

          line-height: 1;

          color: #65745a;
        }

        .card-and {
          margin: 2px 0;

          font-family: Georgia, serif;

          font-size: 10px;

          font-style: italic;

          color: #65745a;
        }

        .card-inner h2 {
          margin: 0;

          font-family: Georgia, serif;

          font-size: 21px;

          font-weight: 400;

          line-height: 1;

          color: #65745a;
        }

        .card-date {
          position: relative;

          z-index: 5;

          display: flex;

          align-items: center;

          gap: 7px;

          margin-top: 11px;
        }

        .card-date span {
          width: 18px;

          height: 1px;

          background: #b9a88c;
        }

        .card-date p {
          margin: 0;

          font-size: 6px;

          letter-spacing: 2px;

          color: #4f5748;
        }

        .card-place {
          margin: 5px 0 0;

          font-size: 5px;

          letter-spacing: 2px;

          text-transform: uppercase;

          color: #4f5748;
        }
        /* =====================================================
           ELEGANT GUEST NOTE
        ====================================================== */

        .gift-note-section {
          width: 100%;
        }

        .gift-note-label,
        .final-message-label {
          margin: 0;

          font-family: Arial, Helvetica, sans-serif;
          font-size: 10px;
          line-height: 1.5;
          font-weight: 500;
          letter-spacing: 3.5px;
          text-transform: uppercase;

          color: #9a896b;
        }

        .gift-note-title {
          margin: 0;

          font-family: Georgia, "Times New Roman", serif;
          font-size: 22px;
          line-height: 1.45;
          font-weight: 400;
          letter-spacing: 0.2px;

          color: #65745a;
        }

        .gift-note-divider {
          width: 34px;
          height: 1px;
          background: #b9a88c;
        }

        .gift-note-text {
          margin: 0 auto;

          font-family: Arial, Helvetica, sans-serif;
          font-size: 12px;
          line-height: 1.9;
          font-weight: 400;
          letter-spacing: 0.15px;

          color: #5f6959;
        }

        /* =====================================================
           ELEGANT FINAL MESSAGE
        ====================================================== */

        .final-message-section {
          background: #f8f5ef;
          border-top: 1px solid #e1d8ca;
        }

        .final-message-inner {
          position: relative;
        }

        .final-message-ornament {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          width: 100%;
        }

        .final-message-ornament span {
          display: block;
          width: 38px;
          height: 1px;
          background: #c4b59d;
        }

        .final-message-ornament b {
          font-family: Georgia, "Times New Roman", serif;
          font-size: 10px;
          font-weight: 400;
          color: #b9a88c;
        }

        .final-message-title {
          margin: 0 auto;

          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(34px, 4.2vw, 58px);
          line-height: 1.13;
          font-weight: 400;
          letter-spacing: -0.5px;

          color: #65745a;
        }

        .final-message-text {
          margin: 0 auto;

          font-family: Arial, Helvetica, sans-serif;
          font-size: 13px;
          line-height: 2;
          font-weight: 400;
          letter-spacing: 0.15px;

          color: #5f6959;
        }

        /* =====================================================
           ENVELOPE BACK
        ====================================================== */

        .envelope-back {
          position: absolute;

          inset: 0;

          background: #65745a;

          overflow: hidden;

          z-index: 20;

          box-shadow:
            0 18px 35px
            rgba(50,55,45,.20);
        }

        .back-left {
          position: absolute;

          left: 0;

          top: 0;

          width: 50%;

          height: 100%;

          background: #59664f;

          clip-path:
            polygon(
              0 0,
              100% 50%,
              0 100%
            );
        }

        .back-right {
          position: absolute;

          right: 0;

          top: 0;

          width: 50%;

          height: 100%;

          background: #59664f;

          clip-path:
            polygon(
              100% 0,
              0 50%,
              100% 100%
            );
        }

        /* =====================================================
           ENVELOPE FRONT
        ====================================================== */

        .envelope-front {
          position: absolute;

          inset: 0;

          background: #65745a;

          z-index: 35;

          overflow: hidden;
        }

        .front-left {
          position: absolute;

          left: 0;

          top: 0;

          width: 50%;

          height: 100%;

          background: #59664f;

          clip-path:
            polygon(
              0 0,
              100% 50%,
              0 100%
            );
        }

        .front-right {
          position: absolute;

          right: 0;

          top: 0;

          width: 50%;

          height: 100%;

          background: #59664f;

          clip-path:
            polygon(
              100% 0,
              0 50%,
              100% 100%
            );
        }

        .front-bottom {
          position: absolute;

          left: 0;

          bottom: 0;

          width: 100%;

          height: 70%;

          background: #5d6b52;

          clip-path:
            polygon(
              0 100%,
              50% 12%,
              100% 100%
            );
        }

        /* =====================================================
           FLAP
        ====================================================== */

        .flap {
          position: absolute;

          left: 0;

          top: 0;

          width: 100%;

          height: 135px;

          background: #718064;

          clip-path:
            polygon(
              0 0,
              50% 100%,
              100% 0
            );

          transform-origin:
            top center;

          transform:
            rotateX(0deg);

          transform-style:
            preserve-3d;

          z-index: 45;

          transition:
            transform 900ms
            cubic-bezier(.2,.8,.2,1);

          backface-visibility:
            hidden;

          pointer-events: none;
        }

        .flap-open {
          transform:
            rotateX(180deg);
        }

        /* =====================================================
           WAX SEAL
        ====================================================== */

        .seal {
          position: absolute;

          left: 50%;

          top: 50%;

          width: 74px;

          height: 74px;

          transform:
            translate(-50%, -50%);

          padding: 0;

          border:
            3px solid
            #c8b99d;

          border-radius: 50%;

          background: #d8ccb8;

          display: flex;

          align-items: center;

          justify-content: center;

          overflow: hidden;

          cursor: pointer;

          z-index: 100;

          pointer-events: auto;

          touch-action: manipulation;

          -webkit-tap-highlight-color: transparent;

          box-shadow:
            0 5px 12px
            rgba(45,49,40,.22),

            inset 0 0 0 2px
            rgba(248,245,239,.55);

          transition:
            transform 250ms ease,
            box-shadow 250ms ease;
        }

        .seal-logo {
          display: block;

          width: 100%;

          height: 100%;

          object-fit: contain;

          border-radius: 50%;

          pointer-events: none;
        }

        .seal:hover {
          transform:
            translate(-50%, -50%)
            scale(1.05);

          box-shadow:
            0 7px 16px
            rgba(45,49,40,.26),

            inset 0 0 0 2px
            rgba(248,245,239,.65);
        }

        .seal-open {
          transform:
            translate(-50%, -50%)
            scale(.92);
        }

        /* =====================================================
           ENVELOPE INSTRUCTION
        ====================================================== */

        .instruction {
          position: absolute;

          left: 50%;

          top: 405px;

          transform:
            translateX(-50%);

          z-index: 100;

          text-align: center;

          white-space: nowrap;

          transition:
            opacity 500ms ease,
            transform 500ms ease;
        }

        .instruction-line {
          width: 28px;

          height: 1px;

          margin:
            0 auto 10px;

          background: #b9a88c;
        }

        .instruction-main {
          margin: 0;

          font-family: Georgia, serif;

          font-size: 9px;

          font-weight: 500;

          letter-spacing: 3px;

          color: #4f5748;
        }

        .instruction-sub {
          margin: 7px 0 0;

          font-family: Georgia, serif;

          font-size: 8px;

          font-style: italic;

          letter-spacing: 1px;

          color: #65745a;
        }

        .instruction-hide {
          opacity: 0;

          transform:
            translateX(-50%)
            translateY(8px);
        }

        /* =====================================================
           MUSIC BUTTON
        ====================================================== */

        .music-control {
          width: 38px;

          height: 38px;

          border-radius: 50%;

          border:
            1px solid
            rgba(185,168,140,.60);

          background:
            rgba(248,245,239,.75);

          color: #65745a;

          cursor: pointer;

          display: flex;

          align-items: center;

          justify-content: center;

          transition:
            transform 200ms ease,
            background 200ms ease;
        }

        .music-control:hover {
          transform: scale(1.05);

          background:
            rgba(238,231,220,.95);
        }

        .music-note {
          font-family: Georgia, serif;

          font-size: 15px;
        }

        .music-playing {
          animation:
            musicPulse 1.2s infinite;
        }

        @keyframes musicPulse {
          0% {
            transform: scale(1);
            opacity: .55;
          }

          50% {
            transform: scale(1.18);
            opacity: 1;
          }

          100% {
            transform: scale(1);
            opacity: .55;
          }
        }

        /* =====================================================
           GUEST SECTION
        ====================================================== */

        .guest-section {
          position: relative;

          overflow: hidden;

          background:
            radial-gradient(
              circle at center,
              #ffffff 0%,
              #f8f5ef 58%,
              #f3efe7 100%
            );
        }

        .guest-name {
          color: #65745a;

          letter-spacing: 2px;

          font-weight: 400;
        }

        .guest-ring {
          position: absolute;

          border:
            1px solid
            rgba(185,168,140,.22);

          border-radius: 50%;

          pointer-events: none;
        }

        .guest-ring-one {
          width: 430px;

          height: 430px;

          left: -280px;

          top: 50%;

          transform:
            translateY(-50%);
        }

        .guest-ring-two {
          width: 390px;

          height: 390px;

          right: -270px;

          top: 50%;

          transform:
            translateY(-50%);
        }

        .guest-botanical {
          position: absolute;

          font-family: Georgia, serif;

          font-size: 110px;

          color:
            rgba(185,168,140,.25);

          pointer-events: none;
        }

        .guest-botanical-left {
          left: 1%;

          bottom: 3%;

          transform:
            rotate(-25deg);
        }

        .guest-botanical-right {
          right: 1%;

          top: 3%;

          transform:
            rotate(155deg);
        }

        /* =====================================================
           STORY SECTION
        ====================================================== */

        .story-section {
          background: #eee7dc;
        }

        .story-heading {
          margin-bottom: 70px;
        }

        .storyboard {
          display: grid;

          grid-template-columns:
            repeat(12, minmax(0, 1fr));

          gap: 26px;

          align-items: start;
        }

        .story-frame {
          position: relative;
        }

        .story-photo {
          position: relative;

          width: 100%;

          overflow: hidden;

          background: #ddd7cb;

          box-shadow:
            0 12px 30px
            rgba(55,57,49,.10);
        }

        .story-image {
          object-fit: cover;

          transition:
            transform 1s
            cubic-bezier(.2,.8,.2,1);
        }

        .story-native-image {
          display: block !important;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          transition:
            transform 1s
            cubic-bezier(.2,.8,.2,1);
        }

        .story-photo:hover
        .story-image,
        .story-photo:hover
        .story-native-image {
          transform:
            scale(1.035);
        }

        .story-bw {
          filter:
            grayscale(100%);
        }

        /* =====================================================
           STORY FRAME POSITIONS
        ====================================================== */

        .story-one {
          grid-column:
            1 / span 7;
        }

        .story-one .story-photo {
          aspect-ratio: 4 / 5;
        }

        .story-two {
          grid-column:
            9 / span 4;

          margin-top: 110px;
        }

        .story-two .story-photo {
          aspect-ratio: 3 / 4;
        }

        .story-three {
          grid-column:
            2 / span 5;

          margin-top: 20px;
        }

        .story-three .story-photo {
          aspect-ratio: 4 / 5;
        }

        .story-four {
          grid-column:
            8 / span 5;

          margin-top: 100px;
        }

        .story-four .story-photo {
          aspect-ratio: 3 / 4;
        }

        .story-five {
          grid-column:
            1 / span 7;

          margin-top: 45px;
        }

        .story-five .story-photo {
          aspect-ratio: 4 / 5;
        }

        .story-six {
          grid-column:
            9 / span 4;

          margin-top: 150px;
        }

        .story-six .story-photo {
          aspect-ratio: 3 / 4;
        }

        .story-seven {
          grid-column:
            1 / span 12;

          margin-top: 40px;
        }

        .story-seven .story-photo {
          aspect-ratio: 16 / 9;
        }

        /* =====================================================
           STORY NUMBERS
        ====================================================== */

        .story-number {
          position: absolute;

          top: 12px;

          left: 12px;

          z-index: 5;

          padding:
            7px 9px;

          background:
            rgba(248,245,239,.88);

          font-size: 8px;

          letter-spacing: 2px;

          color: #65745a;
        }

        /* =====================================================
           STORY CAPTIONS
        ====================================================== */

        .story-caption {
          display: flex;

          align-items: flex-start;

          gap: 13px;

          padding-top: 14px;
        }

        .story-caption span {
          flex-shrink: 0;

          font-size: 8px;

          letter-spacing: 2px;

          color: #b9a88c;
        }

        .story-caption p {
          margin: 0;

          max-width: 330px;

          font-family: Georgia, serif;

          font-size: 13px;

          line-height: 1.7;

          font-style: italic;

          color: #65745a;
        }

        /* =====================================================
           STORY QUOTE
        ====================================================== */

        .story-quote {
          grid-column:
            6 / span 4;

          margin-top: 70px;

          text-align: center;

          padding:
            20px 10px;
        }

        .quote-mark {
          display: block;

          font-family: Georgia, serif;

          font-size: 54px;

          line-height: .6;

          color: #b9a88c;
        }

        .story-quote p {
          margin:
            20px auto;

          font-family: Georgia, serif;

          font-size: 18px;

          font-style: italic;

          line-height: 1.8;

          color: #65745a;
        }

        .quote-line {
          display: block;

          width: 30px;

          height: 1px;

          margin: 0 auto;

          background: #b9a88c;
        }

        /* =====================================================
           FINAL PHOTO
        ====================================================== */

        .final-photo-overlay {
          position: absolute;

          inset: 0;

          display: flex;

          align-items: center;

          justify-content: center;

          text-align: center;

          background:
            linear-gradient(
              to bottom,
              rgba(35,38,32,.05),
              rgba(35,38,32,.58)
            );
        }

        .final-photo-content {
          color: white;

          padding: 25px;
        }

        .final-photo-content p {
          margin: 0;

          font-size: 9px;

          letter-spacing: 5px;
        }

        .final-photo-content span {
          display: block;

          width: 35px;

          height: 1px;

          margin:
            18px auto;

          background:
            rgba(255,255,255,.75);
        }

        .final-photo-content h3 {
          margin: 0;

          font-family: Georgia, serif;

          font-size: 38px;

          font-weight: 400;

          font-style: italic;

          line-height: 1.15;
        }

        .final-photo-content small {
          display: block;

          margin-top: 20px;

          font-size: 8px;

          letter-spacing: 4px;
        }

        /* =====================================================
           FINAL MESSAGE
        ====================================================== */

        .final-message-section {
          background: #f8f5ef;
        }

        /* =====================================================
           FOOTER
        ====================================================== */

        footer {
          position: relative;
        }

        /* =====================================================
           MOBILE
        ====================================================== */

        @media (max-width: 767px) {

          .opening-screen {
            position: fixed;
            inset: 0;

            width: 100%;
            height: 100vh;
            height: 100dvh;

            display: flex;
            align-items: center;
            justify-content: center;

            opacity: 1;
            visibility: visible;
            pointer-events: auto;

            z-index: 999999;
          }

          .opening-screen .scene {
            width: 92vw;
            max-width: 360px;
            height: 500px;
          }

          .opening-screen .envelope {
            width: min(88vw, 320px);

            height: 210px;

            top: 155px;
          }

          .invitation-card {
            width: min(72vw, 250px);

            height: 190px;

            top: 165px;
          }

          .flap {
            height: 138px;
          }

          .seal {
            width: 72px;

            height: 72px;
          }

          .instruction {
            top: 385px;

            width: 100%;

            white-space: normal;
          }

          .nav-inner {
            height: 70px;
          }

          .nav-logo img {
            width: 46px;

            height: 46px;
          }

          .nav-inner > div:nth-child(2) {
            display: none;
          }

          .hero-cover {
            object-position:
              50% 65%;
          }

          .hero {
            min-height: 720px;
          }

          .hero h1 {
            font-size:
              clamp(
                52px,
                15vw,
                80px
              );
          }

          .guest-section {
            min-height: 590px;
          }

          .guest-ring-one {
            width: 300px;

            height: 300px;

            left: -210px;
          }

          .guest-ring-two {
            width: 280px;

            height: 280px;

            right: -200px;
          }

          .guest-botanical {
            font-size: 80px;
          }

          /* ================================================
             STORY MOBILE
          ================================================= */

          .story-heading {
            margin-bottom: 50px;
          }

          .storyboard {
            display: flex;

            flex-direction: column;

            gap: 42px;
          }

          .story-frame {
            width: 100%;

            margin-top: 0 !important;
          }

          .story-one .story-photo,
          .story-two .story-photo,
          .story-three .story-photo,
          .story-four .story-photo,
          .story-five .story-photo,
          .story-six .story-photo {
            aspect-ratio: 4 / 5;
          }

          .story-seven .story-photo {
            aspect-ratio: 4 / 5;
          }

          .story-quote {
            order: 4;

            width: 100%;

            margin: 0;

            padding:
              15px 25px 5px;
          }

          .story-quote p {
            font-size: 17px;
          }

          .story-caption p {
            font-size: 12px;
          }

          .final-photo-content h3 {
            font-size: 32px;
          }

          .final-photo-content p {
            font-size: 8px;

            letter-spacing: 4px;
          }

          .reception-section {
            display: block;
          }

        }

        /* =====================================================
           SMALL PHONES
        ====================================================== */

        @media (max-width: 360px) {

          .opening-screen .scene {
            width: 90vw;
          }

          .opening-screen .envelope {
            width: 310px;

            height: 200px;
          }

          .opening-screen .invitation-card {
            width: 238px;

            height: 180px;
          }

          .invitation-card.card-out {
            transform:
              translateX(-50%)
              translateY(-195px);
          }

          .flap {
            height: 128px;
          }

          .instruction {
            top: 390px;
          }

          .card-guest {
            font-size: 12px;
          }

          .instruction-main {
            font-size: 8px;
          }

          .instruction-sub {
            font-size: 7px;
          }

        }

        /* =====================================================
           DESKTOP
        ====================================================== */

        @media (min-width: 768px) {

          .opening-screen .scene {
            width: 390px;

            height: 540px;
          }

          .opening-screen .envelope {
            width: 350px;

            height: 230px;

            top: 170px;
          }

          .opening-screen .invitation-card {
            width: 270px;

            height: 200px;

            top: 180px;
          }

          .invitation-card.card-out {
            transform:
              translateX(-50%)
              translateY(-235px);
          }

          .opening-screen .flap {
            height: 150px;
          }

          .opening-screen .instruction {
            top: 425px;
          }

        }

      `}</style>
    </>
  );
}

/* =========================================================
   COUNTDOWN BOX
========================================================= */

function CountdownBox({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return (
    <div className="bg-[#F8F5EF] px-4 py-7">

      <p className="font-serif text-4xl text-[#65745A] md:text-5xl">
        {String(value).padStart(2, "0")}
      </p>

      <p className="mt-2 text-[10px] uppercase tracking-[4px] text-[#4F5748]">
        {label}
      </p>

    </div>
  );
}