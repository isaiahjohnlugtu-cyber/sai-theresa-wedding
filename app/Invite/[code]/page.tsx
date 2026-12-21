"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { guests } from "@/lib/guests";

type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

type GuestBookEntry = {
  id: string;
  name: string;
  message: string;
  createdAt: string;
};

const GUESTBOOK_STORAGE_KEY = "isaiah-theresa-guestbook-v1";

const WEDDING_TIME = new Date("2027-01-16T15:40:00+01:00").getTime();
const MUSIC_START_TIME = 11;

const CEREMONY_MAP =
  "https://www.google.com/maps/search/?api=1&query=Mairie+de+Nice%2C+5+Rue+de+l%27H%C3%B4tel+de+Ville%2C+Nice%2C+France";

const RECEPTION_MAP =
  "https://www.google.com/maps/search/?api=1&query=Le+Grand+Aigle%2C+16+Avenue+Fran%C3%A7ois+Mitterrand%2C+06300+Nice%2C+France";

function getTimeLeft(): TimeLeft {
  const difference = Math.max(0, WEDDING_TIME - Date.now());

  return {
    days: Math.floor(difference / 86_400_000),
    hours: Math.floor(difference / 3_600_000) % 24,
    minutes: Math.floor(difference / 60_000) % 60,
    seconds: Math.floor(difference / 1_000) % 60,
  };
}

function CountdownUnit({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  return (
    <div className="countdown-unit">
      <span className="countdown-number">
        {String(value).padStart(2, "0")}
      </span>
      <span className="countdown-label">{label}</span>
    </div>
  );
}

// Personalized version of the romantic invitation.
// The guest code is read from the /Invite/[code] route.
export default function PersonalizedInvitation() {
  const params = useParams();
  const code = typeof params?.code === "string" ? params.code.toUpperCase() : "";
  const guest = guests.find((item) => item.code === code);
  const guestName = guest?.name || "Our Dear Guest";

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [showEnvelope, setShowEnvelope] = useState(true);
  const [cardOut, setCardOut] = useState(false);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [guestBookName, setGuestBookName] = useState("");
  const [guestBookMessage, setGuestBookMessage] = useState("");
  const [guestBookEntries, setGuestBookEntries] = useState<GuestBookEntry[]>([]);
  const [guestBookReady, setGuestBookReady] = useState(false);
  const [guestBookNotice, setGuestBookNotice] = useState("");

  useEffect(() => {
    const updateCountdown = () => setTimeLeft(getTimeLeft());
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const savedEntries = window.localStorage.getItem(GUESTBOOK_STORAGE_KEY);
      if (savedEntries) {
        const parsed: unknown = JSON.parse(savedEntries);
        if (Array.isArray(parsed)) {
          const validEntries = parsed.filter(
            (entry): entry is GuestBookEntry =>
              entry !== null &&
              typeof entry === "object" &&
              typeof entry.id === "string" &&
              typeof entry.name === "string" &&
              typeof entry.message === "string" &&
              typeof entry.createdAt === "string"
          );
          setGuestBookEntries(validEntries.slice(0, 40));
        }
      }
    } catch (error) {
      console.error("Could not load guest book messages:", error);
    } finally {
      setGuestBookReady(true);
    }
  }, []);

  useEffect(() => {
    if (!guestBookReady) return;

    try {
      window.localStorage.setItem(
        GUESTBOOK_STORAGE_KEY,
        JSON.stringify(guestBookEntries)
      );
    } catch (error) {
      console.error("Could not save guest book messages:", error);
      setGuestBookNotice(
        "Your message is visible here, but this browser could not save it."
      );
    }
  }, [guestBookEntries, guestBookReady]);

  const handleGuestBookSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = guestBookName.trim().slice(0, 60);
    const message = guestBookMessage.trim().slice(0, 600);

    if (!name || !message) {
      setGuestBookNotice("Please enter your name and a message.");
      return;
    }

    const newEntry: GuestBookEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      message,
      createdAt: new Date().toISOString(),
    };

    setGuestBookEntries((currentEntries) =>
      [newEntry, ...currentEntries].slice(0, 40)
    );
    setGuestBookName("");
    setGuestBookMessage("");
    setGuestBookNotice("Thank you. Your message has been added to the guest book.");
  };

  useEffect(() => {
    const shouldLockScroll = showEnvelope && !isOpening;
    document.body.style.overflow = shouldLockScroll ? "hidden" : "";
    document.documentElement.style.overflow = shouldLockScroll
      ? "hidden"
      : "";

    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [showEnvelope, isOpening]);

  const startMusicFromSeal = () => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.pause();
    audio.volume = 1;

    const seekToMusicStart = () => {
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

    const metadataReady = seekToMusicStart();

    if (!metadataReady) {
      audio.muted = true;

      const handleMetadata = () => {
        audio.removeEventListener("loadedmetadata", handleMetadata);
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

      audio.addEventListener("loadedmetadata", handleMetadata, {
        once: true,
      });

      if (audio.readyState === 0) audio.load();
    }

    // Keep play() directly inside the wax-seal click for mobile browser permission.
    audio
      .play()
      .then(() => setIsMusicPlaying(true))
      .catch((error) => {
        console.error("Wedding music could not start:", error);
        audio.muted = false;
        setIsMusicPlaying(false);
      });
  };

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
      audio
        .play()
        .then(() => setIsMusicPlaying(true))
        .catch((error) => {
          console.error("Wedding music could not play:", error);
          setIsMusicPlaying(false);
        });
    } else {
      audio.pause();
      setIsMusicPlaying(false);
    }
  };

  const openEnvelope = () => {
    if (isOpening) return;

    setIsOpening(true);
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";

    startMusicFromSeal();

    window.setTimeout(() => setCardOut(true), 650);
    window.setTimeout(() => setShowEnvelope(false), 3000);
  };

  return (
    <>
      <audio
        ref={audioRef}
        src="/music/wedding-song2.mp3"
        preload="auto"
        playsInline
        onPlay={() => setIsMusicPlaying(true)}
        onPause={() => setIsMusicPlaying(false)}
        onEnded={() => setIsMusicPlaying(false)}
        onError={(event) => {
          console.error("Wedding music failed to load:", event.currentTarget.error);
          setIsMusicPlaying(false);
        }}
      />

      {showEnvelope && (
        <div className={`intro-screen ${isOpening ? "intro-screen-leaving" : ""}`}>
          <div className="intro-glow intro-glow-one" />
          <div className="intro-glow intro-glow-two" />
          <div className="intro-floral intro-floral-left">❧</div>
          <div className="intro-floral intro-floral-right">❧</div>

          <div className="intro-content">
            <div className={`intro-card ${cardOut ? "intro-card-out" : ""}`}>
              <img
                src="/images/LogoSeal.png"
                alt="Isaiah and Theresa"
                className="intro-monogram"
              />
              <p className="intro-kicker">Together with our families</p>
              <p className="intro-dear">A special invitation for</p>
              <p className="intro-recipient">{guestName}</p>
              <h1>Isaiah <span>&</span> Theresa</h1>
              <div className="intro-rule"><i />♡<i /></div>
              <p className="intro-date">16 January 2027 · 3:40 PM</p>
              <p className="intro-place">Mairie de Nice · France</p>
            </div>

            <div className={`envelope-wrap ${isOpening ? "envelope-wrap-opening" : ""}`}>
              <div className="envelope-back" />
              <div className="envelope-paper" />
              <div className="envelope-front-left" />
              <div className="envelope-front-right" />
              <div className="envelope-front-bottom" />
              <div className={`envelope-flap ${isOpening ? "envelope-flap-open" : ""}`} />
              <button
                type="button"
                className={`wax-seal ${isOpening ? "wax-seal-opening" : ""}`}
                onClick={openEnvelope}
                disabled={isOpening}
                aria-label="Open the wedding invitation"
              >
                <img src="/images/LogoSeal.png" alt="" />
              </button>
            </div>

            <div className={`intro-instruction ${isOpening ? "intro-instruction-hide" : ""}`}>
              <span className="intro-instruction-line" />
              <p>Open the invitation</p>
              <small>Touch the seal to begin</small>
            </div>
          </div>
        </div>
      )}

      <main className="wedding-site">
        <header className="site-header">
          <div className="site-nav">
            <a className="brand-mark" href="#home" aria-label="Isaiah and Theresa home">
              <img src="/images/LogoSeal.png" alt="" />
            </a>

            <nav className="nav-links" aria-label="Main navigation">
              <a href="#home">Home</a>
              <a href="#guest">For You</a>
              <a href="#details">The Day</a>
              <Link href="/OurStory">Our Story</Link>
              <a href="#reception">Reception</a>
              <a href="#dress-code">Dress Code</a>
              <a href="#guestbook">Guest Book</a>
            </nav>

            <button
              type="button"
              className={`music-button ${isMusicPlaying ? "music-button-active" : ""}`}
              onClick={toggleMusic}
              aria-label={isMusicPlaying ? "Pause wedding music" : "Play wedding music"}
              title={isMusicPlaying ? "Pause music" : "Play music"}
            >
              <span>{isMusicPlaying ? "Ⅱ" : "♫"}</span>
            </button>
          </div>
        </header>

        {/* HERO */}
        <section id="home" className="hero-section">
          <img
            src="/images/Cover.jpg"
            alt="Isaiah and Theresa in Paris"
            className="hero-photo"
            fetchPriority="high"
          />
          <div className="hero-shade" />
          <div className="hero-frame">
            <div className="hero-panel">
              <p className="eyebrow hero-eyebrow">Together with our families</p>
              <p className="hero-pretitle">request the pleasure of your company</p>
              <h1 className="hero-names">
                <span>Isaiah</span>
                <em>&</em>
                <span>Theresa</span>
              </h1>
              <div className="ornament-rule"><i />♡<i /></div>
              <p className="hero-date">Saturday, 16 January 2027</p>
              <p className="hero-time">at three forty in the afternoon</p>
              <p className="hero-venue">Mairie de Nice · Nice, France</p>
              <a href="#guest" className="primary-button">View your invitation</a>
            </div>
            <p className="hero-side-note">A day to remember · A lifetime to cherish</p>
          </div>
          <a href="#countdown" className="hero-scroll" aria-label="Scroll to countdown">
            <span />
            <small>Scroll to discover</small>
          </a>
        </section>

        {/* COUNTDOWN */}
        <section id="countdown" className="countdown-section">
          <div className="section-kicker">The beginning of forever</div>
          <h2>Until we say <em>“I do”</em></h2>
          <div className="countdown-grid">
            <CountdownUnit value={timeLeft.days} label="Days" />
            <CountdownUnit value={timeLeft.hours} label="Hours" />
            <CountdownUnit value={timeLeft.minutes} label="Minutes" />
            <CountdownUnit value={timeLeft.seconds} label="Seconds" />
          </div>
          <p className="countdown-date">16 · 01 · 2027</p>
        </section>

        {/* PERSONAL WELCOME */}
        <section id="guest" className="guest-section">
          <div className="guest-decoration guest-decoration-left">❧</div>
          <div className="guest-decoration guest-decoration-right">❧</div>
          <div className="guest-letter">
            <p className="eyebrow">Especially for you</p>
            <div className="guest-letter-rule">✦</div>
            <p className="guest-dear">Dear</p>
            <h2>{guestName}</h2>
            <div className="ornament-rule"><i />♡<i /></div>
            <p className="guest-message">
              This invitation was lovingly prepared especially for you.
              As we begin this beautiful new chapter together, having you
              as part of our wedding day makes the celebration even more meaningful.
            </p>
            <p className="guest-signoff">We look forward to sharing this unforgettable moment with you.</p>
          </div>
        </section>

        {/* THE DAY / CEREMONY */}
        <section id="details" className="day-section">
          <div className="section-heading">
            <p className="eyebrow">The day</p>
            <h2>A day to <em>remember</em></h2>
            <div className="ornament-rule"><i />♡<i /></div>
            <p>
              With grateful hearts and surrounded by the people we love,
              we invite you to celebrate the beginning of our forever.
            </p>
          </div>

          <div className="date-ribbon">
            <div className="date-ribbon-item">
              <span className="date-ribbon-label">Saturday</span>
              <strong>16</strong>
              <span className="date-ribbon-month">January 2027</span>
            </div>
            <div className="date-ribbon-divider" />
            <div className="date-ribbon-item date-ribbon-time">
              <span className="date-ribbon-label">The ceremony</span>
              <strong>3:40 <small>PM</small></strong>
              <span className="date-ribbon-month">Mairie de Nice</span>
            </div>
          </div>

          <article className="venue-card ceremony-card">
            <div className="venue-photo-wrap">
              <img
                src="/images/Ceremony.jpeg"
                alt="Mairie de Nice, our wedding ceremony venue"
                loading="lazy"
                decoding="async"
              />
              <span className="photo-caption">Where our forever begins</span>
            </div>
            <div className="venue-copy">
              <p className="eyebrow">Our ceremony</p>
              <h3>Mairie de <em>Nice</em></h3>
              <p className="venue-address">
                5 rue de l’Hôtel de Ville<br />
                Nice, France
              </p>
              <p className="venue-time">Saturday · 16 January 2027 · 3:40 PM</p>
              <a
                href={CEREMONY_MAP}
                target="_blank"
                rel="noopener noreferrer"
                className="outline-button"
              >
                View ceremony location <span>↗</span>
              </a>
            </div>
          </article>
        </section>

        {/* OUR STORY FEATURE */}
        <section className="story-feature-section">
          <div className="story-feature-intro">
            <p className="eyebrow">Our journey · Our promise</p>
            <p>Every love story is beautiful, but ours is our favourite.</p>
          </div>
          <Link
            href="/OurStory"
            prefetch={true}
            className="story-feature-card"
            aria-label="Discover Isaiah and Theresa's story"
          >
            <img
              src="/images/Picture7.jpg"
              alt="Isaiah and Theresa sharing a kiss and celebrating their engagement"
              loading="lazy"
              decoding="async"
            />
            <div className="story-feature-overlay" />
            <div className="story-feature-frame" />
            <div className="story-feature-content">
              <span className="story-monogram">I <b>♡</b> T</span>
              <span className="story-small-label">A lifetime begins with a promise</span>
              <h2>Forever Starts <em>Now.</em></h2>
              <span className="story-link-label">Discover our story&nbsp; ↗</span>
            </div>
          </Link>
        </section>

        {/* RECEPTION */}
        <section id="reception" className="reception-section">
          <div className="section-heading">
            <p className="eyebrow">After the ceremony</p>
            <h2>Let us celebrate <em>together.</em></h2>
            <div className="ornament-rule"><i />♡<i /></div>
            <p>
              After saying “I do,” we would love for you to join us
              for an evening of good food, laughter and beautiful memories.
            </p>
          </div>

          <article className="venue-card reception-card">
            <div className="venue-photo-wrap">
              <img
                src="/images/Reception.jpg"
                alt="Le Grand Aigle reception buffet venue"
                loading="lazy"
                decoding="async"
              />
              <span className="photo-caption">An evening to celebrate</span>
            </div>
            <div className="venue-copy">
              <p className="eyebrow">Our reception</p>
              <h3>Le Grand <em>Aigle</em></h3>
              <p className="venue-subtitle">Restaurant Buffet à Volonté</p>
              <div className="reception-time-block">
                <span className="reception-time-label">Join us from</span>
                <strong>7:00 <small>PM</small></strong>
              </div>
              <p className="venue-address">
                16 Avenue François Mitterrand<br />
                06300 Nice, France
              </p>
              <a
                href={RECEPTION_MAP}
                target="_blank"
                rel="noopener noreferrer"
                className="outline-button"
              >
                View reception location <span>↗</span>
              </a>
            </div>
          </article>
        </section>

        {/* DRESS CODE — COLOR PALETTE ONLY */}
        <section id="dress-code" className="dress-section">
          <div className="dress-layout">
            <div className="dress-copy">
              <p className="eyebrow">The dress code</p>
              <h2>Dress for the <em>occasion.</em></h2>
              <div className="ornament-rule"><i />♡<i /></div>
              <p className="dress-attire">Formal / Semi-Formal Attire</p>
              <p className="dress-description">
                We would love to see you in these soft, natural tones.
                Please feel free to choose the shade that makes you feel
                most comfortable and confident.
              </p>
            </div>

            <div className="palette-board">
              <p className="palette-board-kicker">Chosen with love</p>
              <h3 className="palette-board-title">Wedding Guest Colour Palette</h3>

              <div className="palette-groups">
                <div className="palette-group">
                  <h4>Sage Green</h4>
                  <div className="palette-swatches" aria-label="Sage green shades">
                    <span className="swatch swatch-sage" title="Deep sage green" />
                    <span className="swatch swatch-sage-mid" title="Muted sage" />
                    <span className="swatch swatch-sage-light" title="Soft sage" />
                    <span className="swatch swatch-sage-pale" title="Pale sage" />
                  </div>
                  <p>Calm, natural greens</p>
                </div>

                <div className="palette-group">
                  <h4>Champagne</h4>
                  <div className="palette-swatches" aria-label="Champagne and blush shades">
                    <span className="swatch swatch-champagne" title="Soft champagne" />
                    <span className="swatch swatch-champagne-light" title="Warm ivory" />
                    <span className="swatch swatch-blush" title="Dusty blush" />
                    <span className="swatch swatch-blush-deep" title="Muted rose" />
                  </div>
                  <p>Warm, delicate neutrals</p>
                </div>

                <div className="palette-group">
                  <h4>Beige &amp; Neutrals</h4>
                  <div className="palette-swatches" aria-label="Beige and neutral shades">
                    <span className="swatch swatch-beige" title="Light beige" />
                    <span className="swatch swatch-sand" title="Warm sand" />
                    <span className="swatch swatch-taupe" title="Soft taupe" />
                    <span className="swatch swatch-mocha" title="Warm mocha" />
                  </div>
                  <p>Earthy, timeless tones</p>
                </div>
              </div>

              <p className="palette-board-note">
                Kindly leave white and ivory for the bride.
              </p>
            </div>
          </div>

          <div className="gift-note">
            <span className="gift-note-ornament">♡</span>
            <p className="eyebrow">A note for our guests</p>
            <h3>Your presence is our greatest <em>gift.</em></h3>
            <div className="ornament-rule"><i />✦<i /></div>
            <p>
              Your love and presence on our special day mean the world to us.
              Should you wish to bless us with a gift, a monetary gift would
              be greatly appreciated.
            </p>
          </div>
        </section>

        {/* GUEST BOOK */}
        <section id="guestbook" className="guestbook-section">
          <div className="guestbook-shell">
            <div className="guestbook-heading">
              <p className="eyebrow">Wishes &amp; notes</p>
              <h2>Guest <em>Book</em></h2>
              <p className="guestbook-intro">
                Leave us a blessing, a memory, or a few words for our next chapter.
                We would love to keep your wishes close to our hearts.
              </p>
              <div className="ornament-rule"><i />♡<i /></div>
            </div>

            <form className="guestbook-form" onSubmit={handleGuestBookSubmit}>
              <label className="guestbook-field-label" htmlFor="guestbook-name">
                Your name
              </label>
              <input
                id="guestbook-name"
                className="guestbook-input"
                type="text"
                value={guestBookName}
                onChange={(event) => setGuestBookName(event.target.value)}
                placeholder="Your name"
                maxLength={60}
                required
              />

              <label className="guestbook-field-label" htmlFor="guestbook-message">
                Your message
              </label>
              <textarea
                id="guestbook-message"
                className="guestbook-input guestbook-textarea"
                value={guestBookMessage}
                onChange={(event) => setGuestBookMessage(event.target.value)}
                placeholder="Write your wishes for Isaiah & Theresa..."
                maxLength={600}
                rows={4}
                required
              />

              <button className="guestbook-submit" type="submit">
                Leave a message <span>♡</span>
              </button>

              {guestBookNotice && (
                <p className="guestbook-status" role="status">
                  {guestBookNotice}
                </p>
              )}
            </form>

            <div className="guestbook-messages-heading">
              <span />
              <p>Kind words from our favourite people</p>
              <span />
            </div>

            {guestBookEntries.length > 0 ? (
              <div className="guestbook-messages-grid">
                {guestBookEntries.map((entry) => (
                  <article className="guestbook-message-card" key={entry.id}>
                    <span className="guestbook-quote-mark">“</span>
                    <p className="guestbook-message-text">{entry.message}</p>
                    <div className="guestbook-message-footer">
                      <span>— {entry.name}</span>
                      <time dateTime={entry.createdAt}>
                        {new Intl.DateTimeFormat("en-GB", {
                          day: "2-digit",
                          month: "short",
                        }).format(new Date(entry.createdAt))}
                      </time>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="guestbook-empty">
                <span>♡</span>
                <p>Your message could be the first beautiful wish in our guest book.</p>
              </div>
            )}

            <p className="guestbook-storage-note">
              Thank you for taking a moment to leave us a note.
            </p>
          </div>
        </section>

        {/* CLOSING */}
        <section className="closing-section">
          <div className="closing-inner">
            <img src="/images/LogoSeal.png" alt="Isaiah and Theresa monogram" />
            <p className="eyebrow">With full hearts</p>
            <h2>We can’t wait to celebrate<br /><em>this beautiful day</em> with you.</h2>
            <p className="closing-message">
              Thank you for being part of our journey and for sharing
              in the joy of this very special chapter of our lives.
            </p>
            <div className="ornament-rule"><i />♡<i /></div>
            <p className="closing-names">Isaiah <span>&</span> Theresa</p>
            <p className="closing-date">16 January 2027 · Nice, France</p>
          </div>
        </section>

        <footer className="site-footer">
          <img src="/images/LogoSeal.png" alt="" />
          <p>Isaiah & Theresa</p>
          <span>16 · 01 · 2027</span>
          <a href="#home">Back to top ↑</a>
        </footer>
      </main>

      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Manrope:wght@300;400;500;600;700&display=swap');

        :root {
          --ivory: #f8f6ef;
          --paper: #fcfaf5;
          --sand: #eee8dc;
          --sand-deep: #e6dece;
          --sage: #64734e;
          --sage-dark: #4c5c43;
          --sage-soft: #b0be9d;
          --champagne: #e8ccbf;
          --champagne-light: #f9e3bd;
          --blush: #e6cfc4;
          --beige: #c8b095;
          --taupe: #aa9278;
          --gold: #b79b70;
          --ink: #3e4938;
          --body: #606456;
          --line: rgba(149, 129, 95, .32);
          --serif: "Cormorant Garamond", Georgia, serif;
          --sans: "Manrope", Arial, sans-serif;
        }

        html {
          scroll-behavior: smooth;
          scroll-padding-top: 84px;
        }

        body {
          margin: 0;
          background: var(--ivory);
          color: var(--ink);
          font-family: var(--sans);
          -webkit-font-smoothing: antialiased;
        }

        * { box-sizing: border-box; }
        img { display: block; max-width: 100%; }
        a { color: inherit; }
        button { font: inherit; }

        .wedding-site {
          overflow: clip;
          background: var(--ivory);
          color: var(--ink);
        }

        .eyebrow,
        .section-kicker {
          margin: 0;
          color: var(--gold);
          font-family: var(--sans);
          font-size: 9px;
          font-weight: 600;
          letter-spacing: .30em;
          line-height: 1.8;
          text-transform: uppercase;
        }

        .ornament-rule {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          color: var(--gold);
          font-family: var(--serif);
          font-size: 13px;
          line-height: 1;
        }

        .ornament-rule i {
          display: block;
          width: 35px;
          height: 1px;
          background: var(--gold);
          opacity: .8;
        }

        /* Envelope introduction */
        .intro-screen {
          position: fixed;
          inset: 0;
          z-index: 99999;
          display: grid;
          place-items: center;
          overflow: hidden;
          padding: 28px 18px;
          background:
            radial-gradient(ellipse at 18% 15%, rgba(176,190,157,.28), transparent 34%),
            radial-gradient(ellipse at 85% 88%, rgba(232,204,191,.35), transparent 34%),
            linear-gradient(135deg, #f8f6ef, #eee7dc);
          transition: opacity 1s ease, visibility 1s ease;
        }

        .intro-screen-leaving {
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
        }

        .intro-glow {
          position: absolute;
          width: 340px;
          height: 340px;
          border: 1px solid rgba(183,155,112,.18);
          border-radius: 50%;
          pointer-events: none;
        }

        .intro-glow-one { top: -190px; left: -150px; }
        .intro-glow-two { right: -180px; bottom: -200px; width: 430px; height: 430px; }

        .intro-floral {
          position: absolute;
          z-index: 0;
          color: rgba(100,115,78,.18);
          font-family: var(--serif);
          font-size: clamp(90px, 16vw, 180px);
          line-height: 1;
          pointer-events: none;
        }

        .intro-floral-left { left: 3%; bottom: 12%; transform: rotate(-24deg); }
        .intro-floral-right { right: 3%; top: 8%; transform: rotate(155deg); }

        .intro-content {
          position: relative;
          z-index: 2;
          width: min(100%, 560px);
          min-height: 610px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }

        .intro-card {
          position: absolute;
          z-index: 1;
          top: 50%;
          left: 50%;
          display: flex;
          width: min(340px, 78vw);
          min-height: 320px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 28px 24px;
          border: 1px solid rgba(183,155,112,.58);
          background: var(--paper);
          box-shadow: 0 15px 50px rgba(67,66,51,.13);
          text-align: center;
          transform: translate(-50%, -39%);
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
          transition:
            transform 1.8s cubic-bezier(.16,1,.3,1),
            opacity .35s ease,
            visibility 0s linear .35s;
        }

        .intro-card-out {
          transform: translate(-50%, -150%);
          opacity: 1;
          visibility: visible;
          transition:
            transform 1.8s cubic-bezier(.16,1,.3,1),
            opacity .4s ease,
            visibility 0s;
        }

        .intro-recipient {
          max-width: 100%;
          margin: 8px 0 2px;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(16px, 3.8vw, 21px);
          line-height: 1.2;
          overflow-wrap: anywhere;
          text-wrap: balance;
        }

        .intro-monogram {
          width: 49px;
          height: 49px;
          margin-bottom: 12px;
          object-fit: contain;
        }

        .intro-kicker {
          margin: 0;
          color: var(--gold);
          font-size: 7px;
          font-weight: 600;
          letter-spacing: .23em;
          text-transform: uppercase;
        }

        .intro-dear {
          margin: 12px 0 0;
          color: var(--body);
          font-family: var(--serif);
          font-size: 15px;
          font-style: italic;
        }

        .intro-card h1 {
          margin: 11px 0 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(30px, 7vw, 42px);
          font-weight: 500;
          line-height: .96;
          letter-spacing: .025em;
          text-transform: uppercase;
        }

        .intro-card h1 span {
          color: var(--gold);
          font-size: .75em;
          font-style: italic;
          text-transform: lowercase;
        }

        .intro-rule {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-top: 17px;
          color: var(--gold);
          font-family: var(--serif);
          font-size: 13px;
        }

        .intro-rule i {
          width: 24px;
          height: 1px;
          background: var(--gold);
        }

        .intro-date {
          margin: 15px 0 0;
          color: var(--sage-dark);
          font-size: 8px;
          font-weight: 600;
          letter-spacing: .18em;
          text-transform: uppercase;
        }

        .intro-place {
          margin: 8px 0 0;
          color: var(--body);
          font-size: 7px;
          letter-spacing: .19em;
          text-transform: uppercase;
        }

        .envelope-wrap {
          position: absolute;
          z-index: 3;
          bottom: 145px;
          left: 50%;
          width: min(380px, 88vw);
          height: 218px;
          perspective: 1300px;
          transform: translateX(-50%);
        }

        .envelope-back,
        .envelope-paper,
        .envelope-front-left,
        .envelope-front-right,
        .envelope-front-bottom,
        .envelope-flap {
          position: absolute;
          inset: 0;
        }

        .envelope-back {
          border: 1px solid #d7c7aa;
          background: linear-gradient(145deg, #e8dcc8, #d9c9ad);
          box-shadow: 0 28px 60px rgba(65,57,44,.20);
        }

        .envelope-paper {
          inset: 10px 11px 0;
          height: 92%;
          background: #fbf8f0;
        }

        .envelope-front-left {
          z-index: 4;
          background: linear-gradient(135deg, #eee4d3, #e6d9c3);
          clip-path: polygon(0 0, 52% 55%, 0 100%);
        }

        .envelope-front-right {
          z-index: 4;
          background: linear-gradient(225deg, #eee4d3, #e1d2b9);
          clip-path: polygon(100% 0, 48% 55%, 100% 100%);
        }

        .envelope-front-bottom {
          z-index: 5;
          background: linear-gradient(180deg, #e9ddc9, #d8c8ad);
          clip-path: polygon(0 100%, 50% 43%, 100% 100%);
        }

        .envelope-flap {
          z-index: 6;
          height: 64%;
          transform-origin: top center;
          background: linear-gradient(180deg, #f3eadb, #e8dcc8);
          clip-path: polygon(0 0, 100% 0, 50% 88%);
          transition: transform 1s cubic-bezier(.2,.8,.2,1);
          backface-visibility: visible;
        }

        .envelope-flap-open { transform: rotateX(180deg); }

        .wax-seal {
          position: absolute;
          z-index: 10;
          top: 48%;
          left: 50%;
          display: grid;
          width: 82px;
          height: 82px;
          place-items: center;
          padding: 10px;
          border: 1px solid rgba(255,255,255,.55);
          border-radius: 50%;
          background: radial-gradient(circle at 30% 25%, #f5ead5, #c3a778 72%, #a88a60);
          box-shadow: 0 9px 22px rgba(65,51,31,.27), inset 0 0 0 3px rgba(255,255,255,.19);
          cursor: pointer;
          transform: translate(-50%, -50%);
          transition: transform .6s ease, opacity .6s ease;
        }

        .wax-seal img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          filter: sepia(.12);
        }

        .wax-seal:hover { transform: translate(-50%, -50%) scale(1.05); }
        .wax-seal-opening { opacity: 0; transform: translate(-50%, -50%) scale(.6); }
        .envelope-wrap-opening { animation: envelope-drop .9s .3s ease forwards; }

        .intro-instruction {
          position: absolute;
          bottom: 45px;
          display: flex;
          flex-direction: column;
          align-items: center;
          color: var(--sage-dark);
          text-align: center;
          transition: opacity .45s ease, transform .45s ease;
        }

        .intro-instruction-line {
          width: 1px;
          height: 28px;
          margin-bottom: 14px;
          background: var(--gold);
        }

        .intro-instruction p {
          margin: 0;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: .23em;
          text-transform: uppercase;
        }

        .intro-instruction small {
          margin-top: 7px;
          color: #8a897e;
          font-family: var(--serif);
          font-size: 13px;
          font-style: italic;
        }

        .intro-instruction-hide { opacity: 0; transform: translateY(8px); }

        @keyframes envelope-drop {
          to { transform: translate(-50%, 90px) scale(.92); opacity: .55; }
        }

        /* Navigation */
        .site-header {
          position: sticky;
          top: 0;
          z-index: 100;
          height: 78px;
          border-bottom: 1px solid rgba(149,129,95,.22);
          background: rgba(250,248,242,.94);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
        }

        .site-nav {
          display: grid;
          width: min(1240px, calc(100% - 64px));
          height: 100%;
          margin: 0 auto;
          grid-template-columns: 90px 1fr 90px;
          align-items: center;
        }

        .brand-mark {
          display: flex;
          width: 48px;
          height: 48px;
          align-items: center;
          justify-content: center;
        }

        .brand-mark img {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .nav-links {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: clamp(17px, 2.4vw, 36px);
        }

        .nav-links a {
          position: relative;
          padding: 10px 0;
          color: #59614f;
          font-size: 9px;
          font-weight: 600;
          letter-spacing: .16em;
          text-decoration: none;
          text-transform: uppercase;
          transition: color .25s ease;
        }

        .nav-links a::after {
          position: absolute;
          right: 0;
          bottom: 3px;
          left: 0;
          height: 1px;
          background: var(--gold);
          content: "";
          transform: scaleX(0);
          transform-origin: left;
          transition: transform .25s ease;
        }

        .nav-links a:hover { color: var(--gold); }
        .nav-links a:hover::after { transform: scaleX(1); }

        .music-button {
          display: grid;
          width: 44px;
          height: 44px;
          place-items: center;
          justify-self: end;
          border: 1px solid rgba(183,155,112,.58);
          border-radius: 50%;
          background: rgba(255,255,255,.6);
          color: var(--sage-dark);
          cursor: pointer;
          font-size: 17px;
          transition: background .25s ease, color .25s ease, transform .25s ease;
        }

        .music-button:hover,
        .music-button-active {
          background: var(--sage-dark);
          color: #fffaf0;
          transform: translateY(-1px);
        }

        /* Hero */
        .hero-section {
          position: relative;
          display: grid;
          min-height: min(820px, calc(100svh - 78px));
          min-height: max(680px, min(820px, calc(100svh - 78px)));
          place-items: center;
          overflow: hidden;
          padding: 58px 24px 80px;
          background: #777b69;
          isolation: isolate;
        }

        .hero-photo,
        .hero-shade {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
        }

        .hero-photo {
          z-index: -2;
          object-fit: cover;
          object-position: center 54%;
          animation: hero-zoom 16s ease-out both;
        }

        .hero-shade {
          z-index: -1;
          background:
            linear-gradient(90deg, rgba(28,36,29,.28), rgba(28,36,29,.08) 50%, rgba(28,36,29,.28)),
            linear-gradient(180deg, rgba(24,31,25,.13), rgba(24,31,25,.22));
        }

        .hero-frame {
          position: relative;
          width: min(100%, 850px);
          text-align: center;
        }

        .hero-panel {
          position: relative;
          width: min(100%, 730px);
          margin: 0 auto;
          padding: clamp(38px, 5vw, 64px) clamp(22px, 5vw, 68px);
          border: 1px solid rgba(248,242,226,.78);
          background: rgba(249,247,239,.91);
          box-shadow: 0 24px 70px rgba(24,31,25,.23);
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
          animation: panel-rise .9s .1s both;
        }

        .hero-eyebrow { color: #857655; }
        .hero-pretitle {
          margin: 12px 0 0;
          color: #686e5b;
          font-family: var(--serif);
          font-size: clamp(15px, 2vw, 19px);
          font-style: italic;
        }

        .hero-names {
          display: flex;
          flex-direction: column;
          align-items: center;
          margin: 18px 0 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(58px, 8.5vw, 104px);
          font-weight: 400;
          letter-spacing: .045em;
          line-height: .76;
          text-transform: uppercase;
        }

        .hero-names em {
          margin: 13px 0 16px;
          color: var(--gold);
          font-size: .34em;
          font-weight: 400;
          line-height: 1;
          text-transform: lowercase;
        }

        .hero-panel .ornament-rule { margin-top: 29px; }

        .hero-date {
          margin: 23px 0 0;
          color: #4c5844;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .22em;
          text-transform: uppercase;
        }

        .hero-time {
          margin: 9px 0 0;
          color: #777461;
          font-family: var(--serif);
          font-size: 17px;
          font-style: italic;
        }

        .hero-venue {
          margin: 17px 0 0;
          color: #69705f;
          font-size: 9px;
          font-weight: 600;
          letter-spacing: .18em;
          text-transform: uppercase;
        }

        .primary-button,
        .outline-button {
          display: inline-flex;
          min-height: 48px;
          align-items: center;
          justify-content: center;
          gap: 16px;
          padding: 0 28px;
          border: 1px solid var(--sage-dark);
          font-size: 9px;
          font-weight: 700;
          letter-spacing: .18em;
          text-decoration: none;
          text-transform: uppercase;
          transition: background .25s ease, color .25s ease, border-color .25s ease, transform .25s ease;
        }

        .primary-button {
          margin-top: 29px;
          background: var(--sage-dark);
          color: #fffdf6;
        }

        .primary-button:hover {
          border-color: var(--gold);
          background: var(--gold);
          color: #fff;
          transform: translateY(-2px);
        }

        .hero-side-note {
          margin: 19px 0 0;
          color: rgba(255,255,255,.92);
          font-family: var(--serif);
          font-size: 14px;
          font-style: italic;
          letter-spacing: .04em;
          text-shadow: 0 2px 8px rgba(0,0,0,.4);
        }

        .hero-scroll {
          position: absolute;
          bottom: 18px;
          left: 50%;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 7px;
          color: #fffaf0;
          text-decoration: none;
          transform: translateX(-50%);
        }

        .hero-scroll span {
          width: 1px;
          height: 24px;
          background: rgba(255,255,255,.8);
        }

        .hero-scroll small {
          font-size: 7px;
          letter-spacing: .2em;
          text-transform: uppercase;
        }

        @keyframes hero-zoom {
          from { transform: scale(1.03); }
          to { transform: scale(1); }
        }

        @keyframes panel-rise {
          from { opacity: 0; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* Countdown */
        .countdown-section {
          position: relative;
          padding: 53px 24px 49px;
          border-bottom: 1px solid var(--line);
          background: var(--sand);
          text-align: center;
        }

        .countdown-section h2 {
          margin: 8px 0 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(30px, 4vw, 43px);
          font-weight: 400;
          line-height: 1.1;
        }

        .countdown-section h2 em { color: #9b8060; }

        .countdown-grid {
          display: grid;
          width: min(100%, 790px);
          margin: 30px auto 0;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }

        .countdown-unit {
          display: flex;
          min-height: 112px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(183,155,112,.32);
          background: rgba(255,253,248,.78);
          box-shadow: 0 8px 20px rgba(70,65,52,.035);
        }

        .countdown-number {
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(39px, 5vw, 55px);
          font-weight: 400;
          line-height: 1;
          font-variant-numeric: tabular-nums;
        }

        .countdown-label {
          margin-top: 10px;
          color: #8c806b;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: .22em;
          text-transform: uppercase;
        }

        .countdown-date {
          margin: 20px 0 0;
          color: #82745d;
          font-size: 8px;
          letter-spacing: .25em;
        }

        /* Guest welcome */
        .guest-section {
          position: relative;
          display: grid;
          min-height: 0;
          place-items: center;
          overflow: hidden;
          padding: 82px 24px 88px;
          background:
            radial-gradient(circle at 9% 50%, rgba(176,190,157,.15), transparent 22%),
            linear-gradient(135deg, #fbf9f3, #f5f0e6);
        }

        .guest-section::before,
        .guest-section::after {
          position: absolute;
          width: 260px;
          height: 260px;
          border: 1px solid rgba(183,155,112,.15);
          border-radius: 50%;
          content: "";
          pointer-events: none;
        }

        .guest-section::before { top: -170px; left: -110px; }
        .guest-section::after { right: -160px; bottom: -190px; width: 360px; height: 360px; }

        .guest-decoration {
          position: absolute;
          color: rgba(100,115,78,.15);
          font-family: var(--serif);
          font-size: 100px;
          line-height: 1;
        }

        .guest-decoration-left { top: 34px; left: 5%; transform: rotate(-25deg); }
        .guest-decoration-right { right: 6%; bottom: 22px; transform: rotate(155deg); }

        .guest-letter {
          position: relative;
          z-index: 1;
          width: min(100%, 720px);
          padding: 0;
          text-align: center;
        }

        .guest-letter-rule {
          margin-top: 16px;
          color: var(--gold);
          font-size: 11px;
        }

        .guest-dear {
          margin: 15px 0 0;
          color: #9a8060;
          font-family: var(--serif);
          font-size: 21px;
          font-style: italic;
        }

        .guest-letter h2 {
          max-width: 100%;
          margin: 4px auto 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(32px, 5.5vw, 60px);
          font-weight: 400;
          line-height: 1.08;
          overflow-wrap: anywhere;
          text-wrap: balance;
        }

        .guest-letter .ornament-rule { margin-top: 22px; }

        .guest-message {
          max-width: 630px;
          margin: 23px auto 0;
          color: var(--body);
          font-size: 13px;
          line-height: 2;
        }

        .guest-signoff {
          margin: 19px 0 0;
          color: #8a795f;
          font-family: var(--serif);
          font-size: 18px;
          font-style: italic;
        }

        /* Section headings */
        .section-heading {
          width: min(100%, 760px);
          margin: 0 auto;
          text-align: center;
        }

        .section-heading h2 {
          margin: 12px 0 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(42px, 5vw, 60px);
          font-weight: 400;
          line-height: 1.03;
        }

        .section-heading h2 em { color: #9a8060; font-weight: 400; }

        .section-heading .ornament-rule { margin-top: 22px; }

        .section-heading > p:last-child {
          max-width: 600px;
          margin: 23px auto 0;
          color: var(--body);
          font-size: 13px;
          line-height: 2;
        }

        /* The day */
        .day-section {
          padding: 100px 28px 112px;
          background: var(--paper);
        }

        .date-ribbon {
          display: flex;
          width: min(100%, 650px);
          align-items: center;
          justify-content: center;
          gap: clamp(25px, 6vw, 68px);
          margin: 42px auto 50px;
          padding: 22px 24px;
          border-top: 1px solid var(--line);
          border-bottom: 1px solid var(--line);
        }

        .date-ribbon-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }

        .date-ribbon-label {
          color: #917f62;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: .2em;
          text-transform: uppercase;
        }

        .date-ribbon-item strong {
          margin-top: 3px;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: 47px;
          font-weight: 400;
          line-height: 1;
        }

        .date-ribbon-time strong { font-size: 39px; }

        .date-ribbon-item strong small {
          font-family: var(--sans);
          font-size: 10px;
          letter-spacing: .15em;
        }

        .date-ribbon-month {
          margin-top: 7px;
          color: #737464;
          font-size: 9px;
          letter-spacing: .1em;
          text-transform: uppercase;
        }

        .date-ribbon-divider {
          width: 1px;
          height: 65px;
          background: var(--line);
        }

        .venue-card {
          display: grid;
          width: min(100%, 1080px);
          min-height: 410px;
          margin: 0 auto;
          grid-template-columns: 1.08fr .92fr;
          border: 1px solid rgba(149,129,95,.34);
          background: #fffdf8;
          box-shadow: 0 24px 60px rgba(63,66,49,.075);
        }

        .venue-photo-wrap {
          position: relative;
          min-height: 410px;
          overflow: hidden;
          background: #ded8c9;
        }

        .venue-photo-wrap img {
          width: 100%;
          height: 100%;
          min-height: 410px;
          object-fit: cover;
          transition: transform .9s ease;
        }

        .venue-card:hover .venue-photo-wrap img { transform: scale(1.025); }

        .photo-caption {
          position: absolute;
          right: 18px;
          bottom: 17px;
          padding: 9px 13px;
          background: rgba(249,247,239,.88);
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: 15px;
          font-style: italic;
        }

        .venue-copy {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 54px clamp(28px, 4vw, 60px);
          text-align: center;
        }

        .venue-copy h3 {
          margin: 13px 0 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(36px, 4vw, 49px);
          font-weight: 400;
          line-height: 1;
        }

        .venue-copy h3 em {
          color: #9a8060;
          font-weight: 400;
        }

        .venue-address {
          margin: 23px 0 0;
          color: #6c705f;
          font-family: var(--serif);
          font-size: 18px;
          line-height: 1.55;
        }

        .venue-time {
          margin: 15px 0 0;
          color: #8f7e62;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: .16em;
          line-height: 1.8;
          text-transform: uppercase;
        }

        .outline-button {
          margin-top: 26px;
          border-color: #b79b70;
          background: transparent;
          color: var(--sage-dark);
        }

        .outline-button span { font-size: 14px; }
        .outline-button:hover {
          border-color: var(--sage-dark);
          background: var(--sage-dark);
          color: #fffdf6;
          transform: translateY(-2px);
        }

        /* Story feature */
        .story-feature-section {
          padding: 88px 28px 100px;
          background: linear-gradient(130deg, #eee8dc, #f6f1e7);
        }

        .story-feature-intro {
          margin: 0 auto 30px;
          text-align: center;
        }

        .story-feature-intro > p:last-child {
          margin: 8px 0 0;
          color: #7d7868;
          font-family: var(--serif);
          font-size: 19px;
          font-style: italic;
        }

        .story-feature-card {
          position: relative;
          display: block;
          width: min(100%, 1120px);
          aspect-ratio: 2.05 / 1;
          margin: 0 auto;
          overflow: hidden;
          background: #30332d;
          box-shadow: 0 28px 65px rgba(52,49,39,.2);
          color: #fffdf6;
          text-decoration: none;
          isolation: isolate;
        }

        .story-feature-card > img,
        .story-feature-overlay,
        .story-feature-frame {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
        }

        .story-feature-card > img {
          z-index: -2;
          object-fit: cover;
          object-position: center 40%;
          filter: grayscale(1);
          transition: transform 1.2s ease;
        }

        .story-feature-card:hover > img { transform: scale(1.035); }

        .story-feature-overlay {
          z-index: -1;
          background: linear-gradient(180deg, rgba(16,20,16,.20), rgba(16,20,16,.02) 40%, rgba(16,20,16,.72));
        }

        .story-feature-frame {
          inset: 16px;
          width: calc(100% - 32px);
          height: calc(100% - 32px);
          border: 1px solid rgba(238,220,185,.75);
          pointer-events: none;
        }

        .story-feature-content {
          display: flex;
          height: 100%;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
          padding: 32px 22px 48px;
          text-align: center;
        }

        .story-monogram {
          position: absolute;
          top: 46px;
          color: #fbf3e5;
          font-family: var(--serif);
          font-size: 23px;
          letter-spacing: .2em;
        }

        .story-monogram b { color: #e7cda7; font-weight: 400; }

        .story-small-label {
          color: #f0dfc2;
          font-size: 8px;
          font-weight: 600;
          letter-spacing: .27em;
          text-transform: uppercase;
        }

        .story-feature-content h2 {
          margin: 12px 0 0;
          color: #fffaf0;
          font-family: var(--serif);
          font-size: clamp(42px, 7vw, 76px);
          font-weight: 400;
          line-height: .98;
          text-shadow: 0 2px 14px rgba(0,0,0,.24);
        }

        .story-feature-content h2 em {
          color: #f0d9b6;
          font-weight: 400;
        }

        .story-link-label {
          margin-top: 20px;
          padding-bottom: 6px;
          border-bottom: 1px solid rgba(240,217,182,.8);
          color: #fff8e9;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: .2em;
          text-transform: uppercase;
          transition: letter-spacing .3s ease;
        }

        .story-feature-card:hover .story-link-label { letter-spacing: .27em; }

        /* Reception */
        .reception-section {
          padding: 100px 28px 112px;
          background: #f9f6ef;
        }

        .reception-section .section-heading { margin-bottom: 48px; }

        .reception-card {
          grid-template-columns: .92fr 1.08fr;
          background: #fffdf8;
        }

        .reception-card .venue-photo-wrap { order: 0; }
        .reception-card .venue-copy { order: 1; }

        .venue-subtitle {
          margin: 8px 0 0;
          color: #81806f;
          font-size: 8px;
          letter-spacing: .16em;
          text-transform: uppercase;
        }

        .reception-time-block {
          display: flex;
          flex-direction: column;
          align-items: center;
          margin-top: 21px;
          padding: 12px 24px;
          border-top: 1px solid var(--line);
          border-bottom: 1px solid var(--line);
        }

        .reception-time-label {
          color: #927d5c;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: .2em;
          text-transform: uppercase;
        }

        .reception-time-block strong {
          margin-top: 2px;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: 39px;
          font-weight: 400;
          line-height: 1.1;
        }

        .reception-time-block small {
          font-family: var(--sans);
          font-size: 10px;
          letter-spacing: .12em;
        }

        /* Dress code palette */
        .dress-section {
          padding: 104px 28px 96px;
          background:
            radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.55), transparent 58%),
            var(--sand);
        }

        .dress-layout {
          display: block;
          width: min(100%, 1020px);
          margin: 0 auto;
        }

        .dress-copy {
          max-width: 720px;
          margin: 0 auto;
          text-align: center;
        }

        .dress-copy h2 {
          margin: 13px 0 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(43px, 5vw, 61px);
          font-weight: 400;
          line-height: .98;
        }

        .dress-copy h2 em {
          color: #9a8060;
          font-weight: 400;
        }

        .dress-copy .ornament-rule {
          justify-content: center;
          margin-top: 23px;
        }

        .dress-attire {
          margin: 24px 0 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: 23px;
          font-weight: 500;
        }

        .dress-description {
          max-width: 610px;
          margin: 13px auto 0;
          color: var(--body);
          font-size: 13px;
          line-height: 1.95;
        }

        .palette-board {
          width: min(100%, 940px);
          margin: 42px auto 0;
          padding: clamp(25px, 4vw, 44px);
          border: 1px solid rgba(149,129,95,.32);
          background: rgba(255,253,248,.76);
          box-shadow: 0 18px 45px rgba(63,66,49,.06);
          text-align: center;
        }

        .palette-board-kicker {
          margin: 0;
          color: #9a8060;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: .27em;
          text-transform: uppercase;
        }

        .palette-board-title {
          margin: 12px 0 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(23px, 3vw, 31px);
          font-weight: 400;
          letter-spacing: .06em;
        }

        .palette-groups {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          margin-top: 29px;
        }

        .palette-group {
          min-width: 0;
          padding: 5px 16px 9px;
        }

        .palette-group + .palette-group {
          border-left: 1px solid rgba(149,129,95,.25);
        }

        .palette-group h4 {
          margin: 0;
          color: #626653;
          font-family: var(--serif);
          font-size: 16px;
          font-weight: 500;
          letter-spacing: .04em;
        }

        .palette-swatches {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 12px;
          margin-top: 19px;
        }

        .swatch {
          display: block;
          width: clamp(34px, 4vw, 48px);
          height: clamp(34px, 4vw, 48px);
          border: 3px solid rgba(255,255,255,.92);
          border-radius: 50%;
          box-shadow: 0 3px 9px rgba(60,55,43,.13);
        }

        .swatch-sage { background: #687653; }
        .swatch-sage-mid { background: #849175; }
        .swatch-sage-light { background: #b2b99c; }
        .swatch-sage-pale { background: #dfe2d4; }
        .swatch-champagne { background: #f5dfb4; }
        .swatch-champagne-light { background: #f3e5cf; }
        .swatch-blush { background: #e6c6ba; }
        .swatch-blush-deep { background: #d9b8ad; }
        .swatch-beige { background: #e7d7c2; }
        .swatch-sand { background: #d8c6ad; }
        .swatch-taupe { background: #bea78f; }
        .swatch-mocha { background: #ad8f73; }

        .palette-group p {
          margin: 14px 0 0;
          color: #8b806d;
          font-family: var(--serif);
          font-size: 14px;
          font-style: italic;
        }

        .palette-board-note {
          margin: 29px 0 0;
          padding-top: 20px;
          border-top: 1px solid rgba(149,129,95,.2);
          color: #87765e;
          font-family: var(--serif);
          font-size: 16px;
          font-style: italic;
        }

        /* Guest book */
        .guestbook-section {
          padding: 108px 28px 112px;
          background:
            radial-gradient(ellipse at 50% 0%, rgba(176,190,157,.12), transparent 55%),
            var(--paper);
          border-top: 1px solid rgba(149,129,95,.22);
        }

        .guestbook-shell {
          width: min(100%, 1040px);
          margin: 0 auto;
        }

        .guestbook-heading {
          max-width: 720px;
          margin: 0 auto;
          text-align: center;
        }

        .guestbook-heading h2 {
          margin: 12px 0 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(42px, 5vw, 60px);
          font-weight: 400;
          line-height: 1;
        }

        .guestbook-heading h2 em {
          color: #9a8060;
          font-weight: 400;
        }

        .guestbook-intro {
          max-width: 620px;
          margin: 18px auto 0;
          color: var(--body);
          font-size: 13px;
          line-height: 1.9;
        }

        .guestbook-heading .ornament-rule {
          margin-top: 24px;
        }

        .guestbook-form {
          display: grid;
          width: min(100%, 900px);
          margin: 42px auto 48px;
          padding: clamp(23px, 4vw, 42px);
          border: 1px solid rgba(149,129,95,.24);
          background: rgba(237,239,231,.72);
          box-shadow: 0 16px 40px rgba(63,66,49,.055);
        }

        .guestbook-field-label {
          margin: 0 0 8px;
          color: #7b806b;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: .17em;
          text-transform: uppercase;
        }

        .guestbook-input {
          width: 100%;
          min-height: 51px;
          margin: 0 0 21px;
          padding: 14px 16px;
          border: 1px solid rgba(145,149,128,.34);
          border-radius: 0;
          outline: none;
          background: rgba(255,255,255,.88);
          color: var(--sage-dark);
          font-family: var(--sans);
          font-size: 13px;
          transition: border-color .2s ease, box-shadow .2s ease;
        }

        .guestbook-input::placeholder {
          color: #a4a493;
        }

        .guestbook-input:focus {
          border-color: #9a9d80;
          box-shadow: 0 0 0 3px rgba(132,145,117,.12);
        }

        .guestbook-textarea {
          min-height: 132px;
          resize: vertical;
          line-height: 1.7;
        }

        .guestbook-submit {
          display: flex;
          min-height: 52px;
          align-items: center;
          justify-content: center;
          gap: 12px;
          border: 1px solid var(--sage-dark);
          background: var(--sage-dark);
          color: #fffdf8;
          cursor: pointer;
          font-family: var(--sans);
          font-size: 9px;
          font-weight: 700;
          letter-spacing: .2em;
          text-transform: uppercase;
          transition: background .25s ease, color .25s ease, transform .25s ease;
        }

        .guestbook-submit:hover {
          background: transparent;
          color: var(--sage-dark);
          transform: translateY(-1px);
        }

        .guestbook-submit span {
          font-family: var(--serif);
          font-size: 17px;
        }

        .guestbook-status {
          margin: 13px 0 0;
          color: #788066;
          font-family: var(--serif);
          font-size: 14px;
          font-style: italic;
          text-align: center;
        }

        .guestbook-messages-heading {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 18px;
          margin: 0 auto 25px;
          color: #9a8060;
        }

        .guestbook-messages-heading span {
          width: 38px;
          height: 1px;
          background: rgba(149,129,95,.5);
        }

        .guestbook-messages-heading p {
          margin: 0;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: .2em;
          text-align: center;
          text-transform: uppercase;
        }

        .guestbook-messages-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .guestbook-message-card {
          min-width: 0;
          padding: 25px 27px 21px;
          border: 1px solid rgba(145,149,128,.23);
          background: rgba(238,240,233,.74);
        }

        .guestbook-quote-mark {
          display: block;
          color: #a7ad95;
          font-family: var(--serif);
          font-size: 35px;
          line-height: .8;
        }

        .guestbook-message-text {
          min-height: 58px;
          margin: 12px 0 22px;
          color: #59614f;
          font-family: var(--serif);
          font-size: 19px;
          line-height: 1.55;
          overflow-wrap: anywhere;
        }

        .guestbook-message-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-top: 13px;
          border-top: 1px solid rgba(145,149,128,.22);
          color: #6f765f;
          font-family: var(--serif);
          font-size: 14px;
          font-style: italic;
        }

        .guestbook-message-footer time {
          flex: 0 0 auto;
          color: #9a9c87;
          font-family: var(--sans);
          font-size: 8px;
          font-style: normal;
          letter-spacing: .15em;
          text-transform: uppercase;
        }

        .guestbook-empty {
          display: grid;
          min-height: 145px;
          place-content: center;
          justify-items: center;
          padding: 24px;
          border: 1px dashed rgba(145,149,128,.35);
          color: #8a8e78;
          text-align: center;
        }

        .guestbook-empty span {
          color: #b39a70;
          font-family: var(--serif);
          font-size: 27px;
        }

        .guestbook-empty p {
          max-width: 420px;
          margin: 8px 0 0;
          font-family: var(--serif);
          font-size: 17px;
          font-style: italic;
          line-height: 1.5;
        }

        .guestbook-storage-note {
          margin: 28px 0 0;
          color: #99917f;
          font-size: 9px;
          letter-spacing: .08em;
          line-height: 1.7;
          text-align: center;
        }

        .gift-note {
          position: relative;
          width: min(100%, 850px);
          margin: 90px auto 0;
          padding: 47px clamp(24px, 5vw, 62px) 50px;
          border: 1px solid rgba(149,129,95,.32);
          background: rgba(255,253,248,.7);
          text-align: center;
        }

        .gift-note-ornament {
          position: absolute;
          top: -17px;
          left: 50%;
          display: grid;
          width: 34px;
          height: 34px;
          place-items: center;
          border: 1px solid rgba(149,129,95,.45);
          border-radius: 50%;
          background: var(--sand);
          color: var(--gold);
          font-family: var(--serif);
          font-size: 16px;
          transform: translateX(-50%);
        }

        .gift-note h3 {
          margin: 12px 0 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(30px, 4vw, 42px);
          font-weight: 400;
          line-height: 1.1;
        }

        .gift-note h3 em { color: #9a8060; font-weight: 400; }
        .gift-note .ornament-rule { margin-top: 18px; }

        .gift-note > p:last-child {
          max-width: 620px;
          margin: 20px auto 0;
          color: var(--body);
          font-size: 12px;
          line-height: 1.9;
        }

        /* Closing and footer */
        .closing-section {
          padding: 104px 24px 105px;
          background:
            radial-gradient(ellipse at center, rgba(176,190,157,.15), transparent 57%),
            var(--paper);
          text-align: center;
        }

        .closing-inner {
          width: min(100%, 770px);
          margin: 0 auto;
        }

        .closing-inner > img {
          width: 76px;
          height: 76px;
          margin: 0 auto 27px;
          object-fit: contain;
        }

        .closing-inner h2 {
          margin: 17px 0 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: clamp(42px, 6vw, 67px);
          font-weight: 400;
          line-height: 1.02;
        }

        .closing-inner h2 em {
          color: #9a8060;
          font-weight: 400;
        }

        .closing-message {
          max-width: 540px;
          margin: 22px auto 0;
          color: var(--body);
          font-size: 12px;
          line-height: 1.95;
        }

        .closing-inner .ornament-rule { margin-top: 26px; }

        .closing-names {
          margin: 25px 0 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: 30px;
          letter-spacing: .05em;
        }

        .closing-names span {
          color: var(--gold);
          font-style: italic;
        }

        .closing-date {
          margin: 10px 0 0;
          color: #887a63;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: .2em;
          text-transform: uppercase;
        }

        .site-footer {
          display: flex;
          min-height: 115px;
          flex-wrap: wrap;
          align-items: center;
          justify-content: center;
          gap: 16px 27px;
          padding: 22px 24px;
          border-top: 1px solid var(--line);
          background: #eee8dc;
          text-align: center;
        }

        .site-footer img { width: 34px; height: 34px; object-fit: contain; }
        .site-footer p {
          margin: 0;
          color: var(--sage-dark);
          font-family: var(--serif);
          font-size: 18px;
          letter-spacing: .08em;
        }

        .site-footer span {
          color: #8b7b62;
          font-size: 8px;
          letter-spacing: .18em;
        }

        .site-footer a {
          color: #77735f;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: .15em;
          text-decoration: none;
          text-transform: uppercase;
        }

        .site-footer a:hover { color: var(--sage-dark); }

        @media (max-width: 900px) {
          .site-nav {
            width: calc(100% - 36px);
            grid-template-columns: 58px 1fr 58px;
          }

          .nav-links { gap: clamp(10px, 1.7vw, 18px); }
          .nav-links a { font-size: 8px; letter-spacing: .11em; }
          .venue-card { min-height: 370px; }
          .venue-photo-wrap, .venue-photo-wrap img { min-height: 370px; }
          .venue-copy { padding: 40px 26px; }
        }

        @media (max-width: 680px) {
          html { scroll-padding-top: 70px; }

          .site-header { height: 70px; }

          .site-nav {
            width: calc(100% - 24px);
            grid-template-columns: 42px minmax(0, 1fr) 42px;
            gap: 8px;
          }

          .brand-mark { width: 38px; height: 38px; }
          .music-button { width: 38px; height: 38px; font-size: 15px; }

          .nav-links {
            justify-content: flex-start;
            gap: 13px;
            overflow-x: auto;
            padding: 0 4px;
            scrollbar-width: none;
          }

          .nav-links::-webkit-scrollbar { display: none; }
          .nav-links a {
            flex: 0 0 auto;
            padding: 8px 0;
            font-size: 7px;
            letter-spacing: .08em;
          }

          .hero-section {
            min-height: 760px;
            min-height: max(690px, calc(100svh - 70px));
            padding: 43px 16px 66px;
          }

          .hero-photo { object-position: 54% center; }
          .hero-shade {
            background:
              linear-gradient(180deg, rgba(28,36,29,.12), rgba(28,36,29,.25)),
              linear-gradient(90deg, rgba(28,36,29,.2), rgba(28,36,29,.04), rgba(28,36,29,.2));
          }

          .hero-panel {
            width: min(100%, 520px);
            padding: 37px 20px 40px;
          }

          .hero-eyebrow { font-size: 8px; letter-spacing: .2em; }
          .hero-pretitle { font-size: 15px; }
          .hero-names {
            margin-top: 17px;
            font-size: clamp(53px, 15vw, 78px);
            line-height: .78;
          }

          .hero-names em { margin: 12px 0 15px; }
          .hero-panel .ornament-rule { margin-top: 23px; }
          .hero-date { font-size: 8px; letter-spacing: .14em; }
          .hero-time { font-size: 15px; }
          .hero-venue { font-size: 7px; letter-spacing: .13em; }
          .primary-button { min-height: 44px; margin-top: 23px; padding: 0 20px; font-size: 8px; }
          .hero-side-note { font-size: 13px; }

          .countdown-section { padding: 43px 16px 39px; }
          .countdown-section h2 { font-size: 31px; }
          .countdown-grid { gap: 7px; margin-top: 23px; }
          .countdown-unit { min-height: 91px; }
          .countdown-number { font-size: 38px; }
          .countdown-label { margin-top: 7px; font-size: 7px; letter-spacing: .13em; }

          .guest-section { padding: 65px 22px 70px; }
          .guest-decoration { font-size: 65px; }
          .guest-decoration-left { left: -4px; top: 18px; }
          .guest-decoration-right { right: 0; bottom: 8px; }
          .guest-letter h2 { font-size: clamp(40px, 11vw, 53px); }
          .guest-message { font-size: 11px; line-height: 1.9; }
          .guest-signoff { font-size: 16px; }

          .day-section,
          .reception-section {
            padding: 76px 17px 82px;
          }

          .section-heading h2 { font-size: 43px; }
          .section-heading > p:last-child { font-size: 11px; line-height: 1.85; }

          .date-ribbon {
            gap: 23px;
            margin: 31px auto 34px;
            padding: 17px 8px;
          }

          .date-ribbon-item strong { font-size: 39px; }
          .date-ribbon-time strong { font-size: 32px; }
          .date-ribbon-label { font-size: 7px; letter-spacing: .13em; }
          .date-ribbon-month { font-size: 7px; letter-spacing: .07em; }
          .date-ribbon-divider { height: 54px; }

          .venue-card,
          .reception-card {
            grid-template-columns: 1fr;
          }

          .venue-photo-wrap,
          .venue-photo-wrap img {
            min-height: 0;
            height: auto;
            aspect-ratio: 4 / 3;
          }

          .venue-copy { padding: 36px 23px 39px; }
          .venue-copy h3 { font-size: 39px; }
          .venue-address { margin-top: 18px; font-size: 16px; }
          .venue-time { font-size: 8px; letter-spacing: .1em; }
          .outline-button { min-height: 44px; margin-top: 22px; font-size: 8px; }

          .story-feature-section { padding: 67px 17px 75px; }
          .story-feature-intro > p:last-child { font-size: 16px; }
          .story-feature-card { aspect-ratio: 4 / 5; }
          .story-feature-frame {
            inset: 10px;
            width: calc(100% - 20px);
            height: calc(100% - 20px);
          }

          .story-feature-content { padding: 27px 15px 38px; }
          .story-monogram { top: 34px; font-size: 19px; }
          .story-small-label { font-size: 7px; letter-spacing: .18em; }
          .story-feature-content h2 { font-size: clamp(39px, 10vw, 54px); }
          .story-link-label { font-size: 7px; }

          .dress-section { padding: 76px 18px 78px; }
          .dress-copy { text-align: center; }
          .dress-copy .ornament-rule { justify-content: center; }
          .dress-copy h2 { font-size: 48px; }
          .dress-attire { font-size: 21px; }
          .dress-description { font-size: 11px; }
          .palette-board { margin-top: 30px; padding: 25px 17px; }
          .palette-groups { grid-template-columns: 1fr; margin-top: 22px; }
          .palette-group { padding: 19px 8px; }
          .palette-group + .palette-group {
            border-top: 1px solid rgba(149,129,95,.25);
            border-left: 0;
          }
          .palette-swatches { justify-content: center; gap: 10px; }
          .palette-board-note { font-size: 15px; }
          .gift-note { margin-top: 65px; padding: 43px 21px 38px; }

          .guestbook-section { padding: 77px 18px 82px; }
          .guestbook-intro { font-size: 11px; }
          .guestbook-form { margin: 32px auto 38px; padding: 22px 17px; }
          .guestbook-input { min-height: 48px; font-size: 12px; }
          .guestbook-textarea { min-height: 120px; }
          .guestbook-messages-grid { grid-template-columns: 1fr; gap: 12px; }
          .guestbook-message-card { padding: 22px 21px 19px; }
          .guestbook-message-text { min-height: 0; font-size: 18px; }
          .guestbook-messages-heading { gap: 10px; }
          .guestbook-messages-heading span { width: 22px; }
          .gift-note h3 { font-size: 34px; }
          .gift-note > p:last-child { font-size: 11px; }

          .closing-section { padding: 78px 22px 80px; }
          .closing-inner > img { width: 65px; height: 65px; }
          .closing-inner h2 { font-size: 43px; }
          .closing-message { font-size: 11px; }
          .closing-names { font-size: 25px; }
          .site-footer { gap: 12px 17px; }
          .site-footer p { font-size: 16px; }

          .intro-content { min-height: 560px; }
          .intro-card {
            top: 43%;
            width: min(300px, 79vw);
            min-height: 280px;
          }
          .envelope-wrap {
            bottom: 130px;
            width: min(350px, 88vw);
            height: 195px;
          }
          .wax-seal { width: 72px; height: 72px; }
          .intro-instruction { bottom: 28px; }
        }

        @media (max-width: 380px) {
          .nav-links { gap: 9px; }
          .nav-links a { font-size: 6.5px; letter-spacing: .04em; }
          .countdown-number { font-size: 33px; }
          .countdown-label { font-size: 6px; }
          .hero-names { font-size: 51px; }
          .hero-panel { padding-right: 15px; padding-left: 15px; }
          .date-ribbon { gap: 15px; }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </>
  );
}
