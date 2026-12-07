import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import YT from "./data/yt.json";

const ease = [0.22, 1, 0.36, 1];
const BASE = import.meta.env.BASE_URL;
const M = `${BASE}m/`;
const JOB = "https://jobs.ashbyhq.com/Solana%20Foundation/7f5050ef-6e46-42c8-93ab-668d8fd55837";
const CH = "https://www.youtube.com/@solana";
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const HERO_WORDS = ["long talks.", "full keynotes.", "stage recordings."];

/* the four cuts. Kept pieces are seconds inside the original upload on youtube.com/@solana. */
const SHORTS = [
  {
    id: "tattoo", tab: "The tattoo", file: "solana-tattoo", len: 58, yt: "BkAXO0MQcoo", talkLen: 2699,
    talk: "The Long and Winding Road", who: "Peter Moore", where: "Breakpoint 2026",
    kept: [[2182.9, 2186.2], [2192.1, 2199.3], [2203.8, 2224.1], [2224.9, 2243.9], [2245.8, 2251.6]],
    why: "A story everyone gets in one line: the man who launched the Xbox 360 put a launch date on his arm. Gamers and young builders share stories like this. The original sits in minute 36 of a 45-minute talk.",
    copy: {
      "YouTube Shorts": "The Xbox boss with a launch date tattooed on his arm | Peter Moore at Breakpoint",
      Instagram: "Peter Moore wrote Rockstar a $50 million check to bring GTA to Xbox. Then Bungie wouldn't give him a Halo 2 date, so he showed it on stage, tattooed on his arm.\n\nFull talk on our YouTube: The Long and Winding Road",
      TikTok: "he really put the ship date on his arm 💪 Peter Moore at #Breakpoint #xbox #halo #solana",
    },
  },
  {
    id: "code", tab: "Your code", file: "solana-code", len: 35, yt: "pUGhmKqsiWw", talkLen: 908,
    talk: "Economy / AI", who: "Emad Mostaque", where: "Solana's YouTube",
    kept: [[577.2, 583.0], [583.5, 587.6], [588.2, 593.7], [595.1, 601.4], [609.6, 619.9]],
    why: "A question every developer argues about, asked to a live room, with a crowd count as the payoff. It invites replies. Your most-watched upload of the last 40 is this talk, so the audience is already there.",
    copy: {
      "YouTube Shorts": "Will you still read your own code in two years? | Emad Mostaque",
      Instagram: "Emad Mostaque asked a room of builders who still reads their own code. A few hands went up. In two years? One.\n\nFull talk on our YouTube.",
      TikTok: "be honest, do you still read your code? 👀 Emad Mostaque on the Solana stage #ai #coding #solana",
    },
  },
  {
    id: "here", tab: "You are here", file: "solana-here", len: 38, yt: "2JPi-Hl6MXA", talkLen: 1131,
    talk: "Firedancer: You Are Here", who: "Michael McGee", where: "Scale or Die London",
    kept: [[1063.1, 1071.0], [1072.4, 1074.7], [1078.6, 1082.9], [1083.6, 1090.4], [1100.0, 1106.0], [1107.0, 1115.0]],
    why: "The ending of a deep technical talk, without the technical part. It speaks to anyone who feels late to crypto, and the slide behind him does the work: a curve with a dot that says you are here.",
    copy: {
      "YouTube Shorts": "Thinking of leaving crypto for AI? Watch this first | Michael McGee, Firedancer",
      Instagram: "“You are at the start of a quest.” Michael McGee from Firedancer, for anyone who thinks they showed up late.\n\nFull talk on our YouTube.",
      TikTok: "for everyone who thinks they're late to crypto 🫡 #firedancer #solana #builders",
    },
  },
  {
    id: "code-hi", tab: "हिंदी", file: "solana-code-hi", len: 35, yt: "pUGhmKqsiWw", talkLen: 908, hi: true,
    talk: "Economy / AI", who: "Emad Mostaque", where: "Solana's YouTube",
    kept: [[577.2, 583.0], [583.5, 587.6], [588.2, 593.7], [595.1, 601.4], [609.6, 619.9]],
    why: "The same cut with Hindi captions and a Hindi hook. India has one of the biggest young developer crowds anywhere, and the role asks for non-English content. I speak Hindi, so I can make these every week.",
    copy: {
      "YouTube Shorts": "दो साल बाद भी अपना कोड खुद पढ़ेंगे? | Emad Mostaque (हिंदी सबटाइटल)",
      Instagram: "Emad Mostaque ने builders से पूछा: अपना कोड अब भी कौन पढ़ता है? कुछ हाथ उठे। दो साल बाद? बस एक।\n\nपूरा टॉक हमारे YouTube पर।",
      TikTok: "सच बताओ, अपना कोड खुद पढ़ते हो? 👀 #solana #coding #ai #hindi",
    },
  },
];

const PLAN = [
  ["One stage moment a day", "Breakpoint, Accelerate and Scale or Die are full of half-minute stories. I'd cut one a day for Shorts, Reels and TikTok, each with a hook on top and captions people can read on mute."],
  ["Same clip, more languages", "Hindi first, since I speak it. Then Spanish and Portuguese captions on the same cut, so one edit reaches three more crowds."],
  ["Check the numbers every week", "Two hooks for each clip. Keep the one that holds people past the first seconds, drop the other, and write down why."],
  ["Shows people come back for", "Turn what you already film into series: Founder Stories cut to a minute, a weekly Breakpoint recap, a builder answering one question."],
];

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

function useSmoothScroll() {
  useEffect(() => {
    if (reduced()) return;
    let lenis, id = 0, alive = true;
    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      const href = a?.getAttribute("href");
      if (!a || !href || href === "#" || !lenis) return;
      const el = document.querySelector(href);
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -84 }); }
    };
    import("lenis").then(({ default: Lenis }) => {
      if (!alive) return;
      lenis = new Lenis({ lerp: 0.1 });
      const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); };
      id = requestAnimationFrame(raf);
    });
    document.addEventListener("click", onClick);
    return () => { alive = false; cancelAnimationFrame(id); lenis?.destroy(); document.removeEventListener("click", onClick); };
  }, []);
}

function Reveal({ children, delay = 0, className = "", y = 22, as = "div", ...rest }) {
  const C = motion[as];
  return (
    <C className={className} initial={{ opacity: 0, y, filter: "blur(8px)" }} whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.9, delay, ease }} {...rest}>
      {children}
    </C>
  );
}

function RotatingWord({ word }) {
  return (
    <span className="relative inline-block h-[1.08em] overflow-hidden align-top">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={word} className="inline-flex" initial="hidden" animate="show" exit="exit">
          {word.split("").map((ch, k) => (
            <motion.span key={k} className="grad-text inline-block whitespace-pre"
              variants={{ hidden: { y: "100%", opacity: 0, filter: "blur(6px)" }, show: { y: 0, opacity: 1, filter: "blur(0px)" }, exit: { y: "-100%", opacity: 0, filter: "blur(6px)", transition: { duration: 0.22, delay: k * 0.006, ease: "easeIn" } } }}
              transition={{ duration: 0.5, delay: k * 0.022, ease }}>{ch}</motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const BTN = "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full transition duration-300 active:scale-[.97]";
const Chev = () => <svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true"><path d="M1.5 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>;

function ConceptStrip() {
  return (
    <div className="fixed inset-x-0 top-0 z-[60] flex h-7 items-center justify-center bg-black px-3 text-center text-[12px] leading-none text-white/85">
      <span>Concept by <a href="https://dhruvpaleja.vercel.app" className="underline underline-offset-2">Dhruv Paleja</a> &middot; not Solana&rsquo;s official site</span>
    </div>
  );
}

function Nav() {
  return (
    <motion.header initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className="fixed inset-x-0 top-7 z-50 border-b border-white/8 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-5 sm:px-8">
        <a href="#top" aria-label="Back to top" className="flex items-baseline gap-2">
          <span className="text-[22px] font-bold leading-none tracking-[-0.04em]">dhruv</span>
          <span className="hidden text-[14px] text-mute sm:inline">for Solana</span>
        </a>
        <nav className="mx-auto hidden items-center gap-8 text-[15px] text-soft md:flex">
          {[["#shorts", "The shorts"], ["#numbers", "The numbers"], ["#plan", "The plan"], ["#me", "Me"]].map(([h, t]) => (
            <a key={h} href={h} className="transition hover:text-white">{t}</a>
          ))}
        </nav>
        <a href={JOB} className={`${BTN} cta ml-auto px-4 py-2 text-[15px] font-medium md:ml-0`}>The role <Chev /></a>
      </div>
    </motion.header>
  );
}

/* the hero's live element: the phone plays every cut in turn, muted, with a progress line */
function HeroPhone() {
  const [i, setI] = useState(0);
  const [p, setP] = useState(0);
  const ref = useRef(null);
  const s = SHORTS[i];
  useEffect(() => { setP(0); const v = ref.current; if (v) { v.currentTime = 0; v.play?.().catch(() => {}); } }, [i]);
  return (
    <div className="relative mx-auto w-[min(78vw,300px)] lg:w-[320px]">
      <div className="phone relative aspect-[9/16] overflow-hidden bg-black">
        <video ref={ref} key={s.file} src={`${M}${s.file}.mp4`} poster={`${M}${s.file}.jpg`} muted playsInline autoPlay preload="metadata"
          onTimeUpdate={(e) => setP(e.currentTarget.currentTime / (e.currentTarget.duration || s.len))}
          onEnded={() => setI((i + 1) % SHORTS.length)} className="h-full w-full object-cover" />
        <div className="absolute inset-x-4 top-3 h-[3px] overflow-hidden rounded-full bg-white/20"><div className="h-full bg-white" style={{ width: `${p * 100}%` }} /></div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="Pick a cut">
        {SHORTS.map((x, k) => (
          <button key={x.id} role="tab" aria-selected={k === i} onClick={() => setI(k)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] transition ${k === i ? "bg-white text-black" : "bg-white/8 text-soft hover:bg-white/15"} ${x.hi ? "font-deva" : ""}`}>{x.tab}</button>
        ))}
      </div>
    </div>
  );
}

function Hero() {
  const [w, setW] = useState(0);
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yPhone = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const yGlow = useTransform(scrollYProgress, [0, 1], [0, -120]);
  useEffect(() => { if (reduced()) return; const id = setInterval(() => setW((x) => (x + 1) % HERO_WORDS.length), 2600); return () => clearInterval(id); }, []);
  const words = "Solana's best stories are stuck inside".split(" ");
  return (
    <section id="top" ref={ref} className="relative overflow-hidden px-5 pb-20 pt-36 sm:px-8 sm:pt-40 lg:pb-28">
      <motion.div style={{ y: yGlow }} aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 h-[560px] w-[560px] rounded-full bg-violet/30 blur-[120px]" />
        <div className="absolute -right-32 top-40 h-[460px] w-[460px] rounded-full bg-mint/15 blur-[120px]" />
      </motion.div>
      <div className="relative mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }} className="text-[15px] text-mute">For the New Media Manager role, made by Dhruv</motion.p>
          <h1 className="mt-5 font-bold leading-[0.98] tracking-[-0.05em] [font-size:clamp(2.6rem,6.2vw,5.6rem)]">
            {words.map((wd, k) => (
              <motion.span key={k} className="inline-block whitespace-pre" initial={{ opacity: 0, y: 26, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.8, delay: 0.08 + k * 0.06, ease }}>{wd} </motion.span>
            ))}
            <br />
            <RotatingWord word={HERO_WORDS[w]} />
          </h1>
          <Reveal delay={0.5}>
            <p className="mt-7 max-w-[540px] text-[19px] leading-relaxed text-soft">So I cut three of them into vertical shorts for YouTube, Instagram and TikTok, and made a Hindi version of one. In your colours, captioned for people watching on mute, ready to post.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#shorts" className={`${BTN} cta px-5 py-3 text-[16px] font-medium`}>Watch the shorts <Chev /></a>
              <a href="#numbers" className={`${BTN} border border-white/20 px-5 py-3 text-[16px] hover:bg-white/8`}>Why shorts</a>
            </div>
          </Reveal>
        </div>
        <motion.div style={{ y: yPhone }} initial={{ opacity: 0, y: 40, filter: "blur(12px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ duration: 1.1, delay: 0.3, ease }}>
          <HeroPhone />
        </motion.div>
      </div>
    </section>
  );
}

function Marquee() {
  const items = YT.long.slice(0, 14);
  const row = [...items, ...items];
  return (
    <section aria-label="Talks on Solana's YouTube channel" className="overflow-hidden border-y border-white/8 bg-char py-14 sm:py-16">
      <Reveal className="mx-auto mb-9 max-w-[1200px] px-5 sm:px-8">
        <p className="max-w-[620px] text-[18px] leading-relaxed text-soft">Your channel already has the raw material. These are the latest talks on youtube.com/@solana, each one a few great minutes inside a long upload.</p>
      </Reveal>
      <div className="flex w-max gap-5 [animation:ticker_70s_linear_infinite] hover:[animation-play-state:paused]">
        {row.map((v, k) => (
          <a key={k} href={`https://www.youtube.com/watch?v=${v.id}`} className="group w-[260px] shrink-0 sm:w-[300px]">
            <div className="aspect-video overflow-hidden rounded-2xl bg-iron"><img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" /></div>
            <p className="mt-3 line-clamp-2 text-[14px] leading-snug text-soft">{v.t}</p>
          </a>
        ))}
      </div>
    </section>
  );
}

function Bars({ list, color, label, med }) {
  const [hov, setHov] = useState(null);
  const max = Math.log10(Math.max(...YT.long.map((x) => x.v), ...YT.shorts.map((x) => x.v)));
  const sorted = useMemo(() => [...list].sort((a, b) => b.v - a.v), [list]);
  const cur = hov ?? sorted[Math.floor(sorted.length / 2)];
  return (
    <div className="rounded-3xl border border-white/8 bg-char p-5 sm:p-7">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-[17px] font-medium">{label}</p>
        <p className="tnum text-[15px] text-mute">typical: <span className="font-bold text-white">{med.toLocaleString()}</span> views</p>
      </div>
      <div className="mt-6 flex h-40 items-end gap-[3px]" onMouseLeave={() => setHov(null)}>
        {sorted.map((v) => (
          <button key={v.id} aria-label={`${v.t}: ${v.v} views`} onMouseEnter={() => setHov(v)} onFocus={() => setHov(v)} onClick={() => setHov(v)}
            className="flex-1 rounded-t-[3px] transition-opacity" style={{ height: `${Math.max(4, (Math.log10(Math.max(v.v, 10)) / max) * 100)}%`, background: color, opacity: cur?.id === v.id ? 1 : 0.45 }} />
        ))}
      </div>
      <p className="mt-4 min-h-[44px] text-[14px] leading-snug text-soft"><span className="tnum font-bold text-white">{cur.v.toLocaleString()}</span> views &middot; {cur.t}</p>
    </div>
  );
}

function Numbers() {
  const ml = median(YT.long.map((x) => x.v)), ms = median(YT.shorts.map((x) => x.v));
  return (
    <section id="numbers" className="px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-[1200px]">
        <Reveal>
          <h2 className="max-w-[860px] font-bold leading-[1.02] tracking-[-0.045em] [font-size:clamp(2rem,4.4vw,3.8rem)]">Same stage, same speakers. The short version gets watched about three times more.</h2>
          <p className="mt-5 max-w-[640px] text-[18px] leading-relaxed text-soft">Your last 40 long uploads against your last 40 Shorts, counted on {YT.checked}. Hover or tap a bar to see the video.</p>
        </Reveal>
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <Reveal><Bars list={YT.long} color="#9a9aa3" label="Full talks" med={Math.round(ml)} /></Reveal>
          <Reveal delay={0.1}><Bars list={YT.shorts} color="#14f195" label="Shorts" med={Math.round(ms)} /></Reveal>
        </div>
        <Reveal><p className="mt-6 max-w-[760px] text-[15px] leading-relaxed text-mute">The job post says it plainly: Solana is strong on X, and the people you want next are on YouTube, TikTok and Instagram. Most of what you film never gets there in a form those apps reward.</p></Reveal>
      </div>
    </section>
  );
}

function Copy({ text }) {
  const [ok, setOk] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1600); }); }}
      className={`${BTN} border border-white/20 px-3 py-1.5 text-[13px] text-soft hover:bg-white hover:text-black`}>{ok ? "Copied" : "Copy"}</button>
  );
}

function Timeline({ s }) {
  const kept = s.kept.reduce((t, [a, b]) => t + b - a, 0);
  return (
    <div>
      <div className="flex items-baseline justify-between text-[14px] text-mute">
        <span>0:00</span><span className="text-soft">Kept <b className="tnum text-white">{Math.round(kept)}s</b> of a <b className="tnum text-white">{Math.round(s.talkLen / 60)}-minute</b> talk</span><span className="tnum">{fmt(s.talkLen)}</span>
      </div>
      <div className="relative mt-2 h-10 overflow-hidden rounded-xl bg-iron">
        {s.kept.map(([a, b], k) => (
          <motion.div key={`${s.id}-${k}`} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.5, delay: k * 0.06, ease }}
            className="grad absolute inset-y-0 origin-bottom" style={{ left: `${(a / s.talkLen) * 100}%`, width: `max(3px, ${((b - a) / s.talkLen) * 100}%)` }} />
        ))}
      </div>
      <p className="tnum mt-2 text-[13px] text-mute">From {fmt(s.kept[0][0])} to {fmt(s.kept[s.kept.length - 1][1])} of <a className="underline underline-offset-2 hover:text-white" href={`https://www.youtube.com/watch?v=${s.yt}&t=${Math.floor(s.kept[0][0])}s`}>{s.talk}</a></p>
    </div>
  );
}

function Shorts() {
  const [i, setI] = useState(0);
  const [muted, setMuted] = useState(true);
  const [plat, setPlat] = useState("YouTube Shorts");
  const ref = useRef(null);
  const s = SHORTS[i];
  useEffect(() => { const v = ref.current; if (v) { v.currentTime = 0; v.play?.().catch(() => {}); } }, [i]);
  return (
    <section id="shorts" className="px-3 pb-20 sm:px-6 sm:pb-28">
      <div className="mx-auto max-w-[1200px] overflow-hidden rounded-[32px] border border-white/8 bg-[radial-gradient(80%_60%_at_0%_0%,rgba(153,69,255,.22),transparent_60%),radial-gradient(60%_50%_at_100%_100%,rgba(20,241,149,.12),transparent_60%)] px-5 py-12 sm:px-12 sm:py-16">
        <Reveal>
          <h2 className="max-w-[760px] font-bold leading-[1.02] tracking-[-0.045em] [font-size:clamp(2rem,4.4vw,3.8rem)]">Four cuts, ready to post.</h2>
          <p className="mt-4 max-w-[600px] text-[18px] leading-relaxed text-soft">Pick one. Turn the sound on. Each comes with a title and captions for every app, and the file to download.</p>
        </Reveal>
        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Pick a short">
          {SHORTS.map((x, k) => (
            <button key={x.id} role="tab" aria-selected={k === i} onClick={() => setI(k)}
              className={`rounded-full px-4 py-2 text-[15px] transition ${k === i ? "bg-white text-black" : "bg-white/8 text-soft hover:bg-white/15"} ${x.hi ? "font-deva" : ""}`}>{x.tab}</button>
          ))}
        </div>
        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[340px_1fr]">
          <div className="relative mx-auto w-[min(82vw,320px)] lg:w-[340px]">
            <div className="phone relative aspect-[9/16] overflow-hidden bg-black">
              <video ref={ref} key={s.file} src={`${M}${s.file}.mp4`} poster={`${M}${s.file}.jpg`} muted={muted} playsInline autoPlay loop preload="metadata" className="h-full w-full object-cover" />
            </div>
            <button onClick={() => setMuted(!muted)} className={`${BTN} absolute bottom-4 right-4 bg-black/70 px-3 py-2 text-[13px] text-white backdrop-blur hover:bg-black`}>{muted ? "Sound on" : "Mute"}</button>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={s.id} initial={{ opacity: 0, y: 14, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -8, filter: "blur(6px)" }} transition={{ duration: 0.45, ease }} className="space-y-7">
              <div>
                <p className="text-[15px] text-mute">{s.who} &middot; {s.where}</p>
                <p className="mt-3 max-w-[620px] text-[18px] leading-relaxed text-soft">{s.why}</p>
              </div>
              <Timeline s={s} />
              <div className="rounded-2xl border border-white/10 bg-black/30 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  {Object.keys(s.copy).map((k) => (
                    <button key={k} onClick={() => setPlat(k)} className={`rounded-full px-3 py-1.5 text-[13px] transition ${plat === k ? "bg-mint text-black" : "bg-white/8 text-soft hover:bg-white/15"}`}>{k}</button>
                  ))}
                  <span className="ml-auto"><Copy text={s.copy[plat]} /></span>
                </div>
                <p className={`mt-4 whitespace-pre-line text-[16px] leading-relaxed ${s.hi ? "font-deva" : ""}`}>{s.copy[plat]}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a href={`${M}${s.file}.mp4`} download className={`${BTN} cta px-5 py-3 text-[15px] font-medium`}>Download the video</a>
                <a href={`https://www.youtube.com/watch?v=${s.yt}&t=${Math.floor(s.kept[0][0])}s`} className={`${BTN} border border-white/20 px-5 py-3 text-[15px] hover:bg-white/8`}>See the original moment</a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function Plan() {
  return (
    <section id="plan" className="px-5 pb-20 sm:px-8 sm:pb-28">
      <div className="mx-auto max-w-[1200px]">
        <Reveal><h2 className="max-w-[800px] font-bold leading-[1.02] tracking-[-0.045em] [font-size:clamp(2rem,4.4vw,3.8rem)]">How I&rsquo;d run it from week one.</h2></Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {PLAN.map(([h, p], k) => (
            <Reveal key={h} delay={k * 0.06} className="rounded-3xl border border-white/8 bg-char p-6 sm:p-7">
              <p className="tnum text-[14px] text-mint">Step {k + 1}</p>
              <p className="mt-3 text-[21px] font-medium tracking-[-0.02em]">{h}</p>
              <p className="mt-2 text-[16px] leading-relaxed text-soft">{p}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Me() {
  return (
    <section id="me" className="px-3 pb-16 sm:px-6 sm:pb-24">
      <div className="mx-auto max-w-[1200px] overflow-hidden rounded-[32px] bg-white px-5 py-14 text-black sm:px-12 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <h2 className="font-bold leading-[1.02] tracking-[-0.05em] [font-size:clamp(2.1rem,4.4vw,3.7rem)]">I made these today. I&rsquo;d like to make them every day.</h2>
            <p className="mt-5 max-w-[520px] text-[18px] leading-relaxed text-black/70">I&rsquo;m Dhruv, 20, from Mumbai. I write, cut and post my own videos, and I build a page like this for each company I&rsquo;d love to work with. I can join immediately.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={JOB} className={`${BTN} bg-black px-5 py-3 text-[16px] text-white hover:bg-violet`}>See the role <Chev /></a>
              <a href="https://dhruvpaleja.vercel.app" className={`${BTN} border border-black/20 px-5 py-3 text-[16px] hover:bg-black/5`}>My work</a>
              <a href="https://www.linkedin.com/in/dhruvpaleja" className={`${BTN} border border-black/20 px-5 py-3 text-[16px] hover:bg-black/5`}>LinkedIn</a>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="space-y-3">
            {[
              ["Comfortable on camera", "From age 15 I was Head of Communications at Go Shoonya and did 600+ interviews, so talking to a lens and to founders is normal for me."],
              ["I can talk to builders", "5 years with TypeScript, React, Node and Python. I co-founded Soul Yatri and built its backend, including an AI calling agent. The app is used by 5,000 astrologers."],
              ["I watch the numbers", "2 years of SEO and hands-on Meta and Google ads, so I'm used to testing hooks and keeping only what works."],
            ].map(([h, p]) => (
              <div key={h} className="rounded-2xl border border-black/10 bg-black/[.03] p-4 sm:p-5">
                <p className="text-[16px] font-medium">{h}</p>
                <p className="mt-1 text-[15px] leading-snug text-black/60">{p}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  useSmoothScroll();
  return (
    <>
      <ConceptStrip />
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <Numbers />
        <Shorts />
        <Plan />
        <Me />
      </main>
      <footer className="px-5 pb-10 text-center text-[13px] leading-relaxed text-mute sm:px-8">
        Unsolicited concept by Dhruv Paleja, not affiliated with the Solana Foundation. The clips, thumbnails and talks belong to Solana and the speakers, taken from youtube.com/@solana for this review; the edits are mine. View counts read on {YT.checked}. Nothing here has been posted anywhere.
      </footer>
    </>
  );
}
