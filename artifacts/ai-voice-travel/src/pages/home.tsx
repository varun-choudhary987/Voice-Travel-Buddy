import { useState, useEffect, useRef, useCallback } from "react";
import { useSendChat, ChatRequestPersonality } from "@workspace/api-client-react";
import {
  Mic, MicOff, Send, Globe, MapPin, Landmark, Wallet, Coffee,
  Volume2, VolumeX, Sparkles, Plane, Star, Clock, ChevronRight,
  IndianRupee, Utensils, BedDouble, Lightbulb, Play, Pause,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

/* ════════════════════════════════════════════════════════════════════
   Types
══════════════════════════════════════════════════════════════════════ */
type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  personality?: ChatRequestPersonality;
  audioBase64?: string | null;
  voiceFailed?: boolean;
};

/* ════════════════════════════════════════════════════════════════════
   Personality config
══════════════════════════════════════════════════════════════════════ */
const PERSONALITIES: {
  id: ChatRequestPersonality;
  label: string;
  emoji: string;
  icon: React.FC<{ className?: string }>;
  tagline: string;
  color: string;
  iconBg: string;
  iconColor: string;
  activeBorder: string;
}[] = [
  {
    id: "chill-friend",
    label: "Chill Friend",
    emoji: "☕",
    icon: Coffee,
    tagline: "Casual, fun travel buddy",
    color: "sky",
    iconBg: "bg-sky-100 dark:bg-sky-900/50",
    iconColor: "text-sky-600 dark:text-sky-400",
    activeBorder: "border-sky-300 dark:border-sky-700",
  },
  {
    id: "history-guide",
    label: "History Guide",
    emoji: "🏛",
    icon: Landmark,
    tagline: "Cultural & historical depth",
    color: "amber",
    iconBg: "bg-amber-100 dark:bg-amber-900/50",
    iconColor: "text-amber-600 dark:text-amber-400",
    activeBorder: "border-amber-300 dark:border-amber-700",
  },
  {
    id: "budget-planner",
    label: "Budget Planner",
    emoji: "💰",
    icon: Wallet,
    tagline: "Max value, minimum spend",
    color: "emerald",
    iconBg: "bg-emerald-100 dark:bg-emerald-900/50",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    activeBorder: "border-emerald-300 dark:border-emerald-700",
  },
  {
    id: "local-expert",
    label: "Local Expert",
    emoji: "📍",
    icon: MapPin,
    tagline: "Hidden gems & insider tips",
    color: "violet",
    iconBg: "bg-violet-100 dark:bg-violet-900/50",
    iconColor: "text-violet-600 dark:text-violet-400",
    activeBorder: "border-violet-300 dark:border-violet-700",
  },
];

const SAMPLE_PROMPTS = [
  { icon: "🏖", text: "2-day Goa trip under ₹5000" },
  { icon: "🏰", text: "Historical tour of Delhi in 2 days" },
  { icon: "🌿", text: "Hidden gems in Kerala for nature lovers" },
  { icon: "🎒", text: "Budget weekend getaway from Mumbai" },
  { icon: "🌄", text: "Best places in Rajasthan in 3 days" },
];

const LOADING_STAGES = [
  { icon: "✈️", text: "Planning your route…" },
  { icon: "📍", text: "Finding the best spots…" },
  { icon: "🍽", text: "Picking local favourites…" },
  { icon: "🎙", text: "Preparing your voice guide…" },
];

/* ════════════════════════════════════════════════════════════════════
   Itinerary formatter
══════════════════════════════════════════════════════════════════════ */
function highlightCosts(text: string) {
  const parts = text.split(/(₹[\d,]+(?:\s*[-–]\s*₹[\d,]+)?(?:\/\w+)?)/g);
  return parts.map((part, i) =>
    part.match(/^₹/) ? (
      <span key={i} className="inline-flex items-center gap-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
        <IndianRupee className="w-3 h-3" />{part.slice(1)}
      </span>
    ) : part
  );
}

function inlineParse(text: string): React.ReactNode {
  const segments = text.split(/(\*\*.*?\*\*|\*.*?\*|₹[\d,]+(?:\s*[-–]\s*₹[\d,]+)?(?:\/\w+)?)/g);
  return segments.map((seg, i) => {
    if (seg.startsWith("**") && seg.endsWith("**"))
      return <strong key={i} className="font-semibold text-foreground">{seg.slice(2, -2)}</strong>;
    if (seg.startsWith("*") && seg.endsWith("*"))
      return <em key={i}>{seg.slice(1, -1)}</em>;
    if (seg.match(/^₹/))
      return (
        <span key={i} className="inline-flex items-center gap-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
          <IndianRupee className="w-3 h-3" />{seg.slice(1)}
        </span>
      );
    return seg;
  });
}

/* Detect section keyword icons */
function sectionIcon(title: string) {
  const t = title.toLowerCase();
  if (/food|eat|dine|lunch|dinner|breakfast|restaurant|cafe|dhaba/.test(t)) return <Utensils className="w-3.5 h-3.5" />;
  if (/stay|hotel|accommodation|hostel|resort|lodge/.test(t)) return <BedDouble className="w-3.5 h-3.5" />;
  if (/tip|advice|note|important|pro|insider/.test(t)) return <Lightbulb className="w-3.5 h-3.5" />;
  if (/cost|budget|expense|price|spend/.test(t)) return <IndianRupee className="w-3.5 h-3.5" />;
  return <Star className="w-3.5 h-3.5" />;
}

function formatItinerary(text: string) {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];
  let dayCounter = 0;

  const flushBullets = (key: string) => {
    if (!bulletBuffer.length) return;
    elements.push(
      <ul key={key} className="space-y-1.5 my-2 pl-1">
        {bulletBuffer.map((item, i) => (
          <li key={i} className="flex gap-2 text-sm text-foreground/85 leading-relaxed">
            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary/50 shrink-0" />
            <span>{inlineParse(item)}</span>
          </li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  lines.forEach((raw, idx) => {
    const line = raw.trim();

    /* ── Blank line ── */
    if (!line) {
      flushBullets(`bl-${idx}`);
      return;
    }

    /* ── H1: # Title ── */
    if (/^#\s/.test(line)) {
      flushBullets(`bl-${idx}`);
      const title = line.replace(/^#+\s*/, "").replace(/\*\*/g, "");
      elements.push(
        <h1 key={idx} className="font-serif text-xl font-bold text-foreground mt-1 mb-3 leading-tight">
          {title}
        </h1>
      );
      return;
    }

    /* ── H2/H3: ## or ### heading ── */
    if (/^#{2,3}\s/.test(line)) {
      flushBullets(`bl-${idx}`);
      const title = line.replace(/^#{2,4}\s*/, "").replace(/\*\*/g, "");
      elements.push(
        <div key={idx} className="flex items-center gap-2 mt-4 mb-2">
          <span className="text-primary/60">{sectionIcon(title)}</span>
          <h2 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">{title}</h2>
        </div>
      );
      return;
    }

    /* ── Day heading: "Day 1", "**Day 1**", "Day 1 –", "Day 1:" etc ── */
    const dayMatch = line.match(/^\*{0,2}Day\s+(\d+)[\s:–*]*(.*?)\*{0,2}$/i);
    if (dayMatch) {
      flushBullets(`bl-${idx}`);
      dayCounter++;
      const dayNum = dayMatch[1];
      const dayTitle = dayMatch[2].replace(/\*\*/g, "").trim();
      elements.push(
        <div key={idx} className="flex items-start gap-3 bg-gradient-to-r from-primary/8 to-transparent border border-primary/15 rounded-2xl px-4 py-3 mt-5 mb-3">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-sm">
            <span className="text-primary-foreground font-bold text-sm">{dayNum}</span>
          </div>
          <div>
            <div className="text-[10px] text-primary/70 font-bold uppercase tracking-widest">Day {dayNum}</div>
            <div className="font-semibold text-foreground text-sm mt-0.5">{dayTitle || "Itinerary"}</div>
          </div>
        </div>
      );
      return;
    }

    /* ── Bullet item: - or • or * at start ── */
    if (/^[-•*]\s/.test(line)) {
      bulletBuffer.push(line.replace(/^[-•*]\s/, ""));
      return;
    }

    /* ── Numbered list: 1. item ── */
    if (/^\d+\.\s/.test(line)) {
      flushBullets(`bl-${idx}`);
      const content = line.replace(/^\d+\.\s/, "");
      elements.push(
        <div key={idx} className="flex gap-2.5 items-start my-1.5">
          <ChevronRight className="w-3.5 h-3.5 text-primary/60 mt-0.5 shrink-0" />
          <span className="text-sm text-foreground/85 leading-relaxed">{inlineParse(content)}</span>
        </div>
      );
      return;
    }

    /* ── Bold-only line (acts as sub-heading) ── */
    if (/^\*\*[^*]+\*\*[:\s]*$/.test(line) || /^\*\*[^*]+\*\*:/.test(line)) {
      flushBullets(`bl-${idx}`);
      const title = line.replace(/\*\*/g, "").replace(/:$/, "");
      elements.push(
        <div key={idx} className="flex items-center gap-2 mt-3.5 mb-1.5">
          <span className="text-primary/60">{sectionIcon(title)}</span>
          <span className="font-semibold text-sm text-foreground">{title}</span>
        </div>
      );
      return;
    }

    /* ── Horizontal rule ── */
    if (/^---+$/.test(line)) {
      flushBullets(`bl-${idx}`);
      elements.push(<hr key={idx} className="border-border/40 my-3" />);
      return;
    }

    /* ── Regular paragraph ── */
    flushBullets(`bl-${idx}`);
    elements.push(
      <p key={idx} className="text-sm text-foreground/85 leading-relaxed my-1">
        {inlineParse(line)}
      </p>
    );
  });

  flushBullets("final");
  return <div className="space-y-0.5">{elements}</div>;
}

/* ════════════════════════════════════════════════════════════════════
   Audio Player hook
══════════════════════════════════════════════════════════════════════ */
function useAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const rafRef = useRef<number>(0);

  const tick = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    setProgress(a.currentTime);
    if (!a.paused) rafRef.current = requestAnimationFrame(tick);
  }, []);

  const play = useCallback((base64: string, id: string) => {
    if (audioRef.current) { audioRef.current.pause(); cancelAnimationFrame(rafRef.current); }
    const audio = new Audio("data:audio/mpeg;base64," + base64);
    audioRef.current = audio;
    audio.onloadedmetadata = () => setDuration(audio.duration || 0);
    audio.onplay = () => { setPlayingId(id); setProgress(0); rafRef.current = requestAnimationFrame(tick); };
    audio.onended = () => { setPlayingId(null); setProgress(0); cancelAnimationFrame(rafRef.current); };
    audio.onpause = () => { setPlayingId(null); cancelAnimationFrame(rafRef.current); };
    audio.play().catch(() => setPlayingId(null));
  }, [tick]);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    setPlayingId(null);
    cancelAnimationFrame(rafRef.current);
  }, []);

  const toggle = useCallback((base64: string, id: string) => {
    if (playingId === id) stop();
    else play(base64, id);
  }, [playingId, play, stop]);

  return { playingId, progress, duration, play, stop, toggle, isPlaying: !!playingId };
}

/* ════════════════════════════════════════════════════════════════════
   Main component
══════════════════════════════════════════════════════════════════════ */
export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [personality, setPersonality] = useState<ChatRequestPersonality>("chill-friend");
  const [inputValue, setInputValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const loadingTimerRef = useRef<any>(null);
  const { toast } = useToast();
  const sendChat = useSendChat();
  const audio = useAudioPlayer();

  const activePersonality = PERSONALITIES.find(p => p.id === personality)!;
  const playingMsg = messages.find(m => m.id === audio.playingId);
  const playingPersonality = PERSONALITIES.find(p => p.id === playingMsg?.personality);

  /* ── Loading stage cycle ─────────────────────────────────────── */
  useEffect(() => {
    if (sendChat.isPending) {
      setLoadingStage(0);
      loadingTimerRef.current = setInterval(() => {
        setLoadingStage(s => Math.min(s + 1, LOADING_STAGES.length - 1));
      }, 1800);
    } else {
      clearInterval(loadingTimerRef.current);
    }
    return () => clearInterval(loadingTimerRef.current);
  }, [sendChat.isPending]);

  /* ── Speech recognition ──────────────────────────────────────── */
  useEffect(() => {
    if (!("SpeechRecognition" in window) && !("webkitSpeechRecognition" in window)) return;
    const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = "en-IN";
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          const final = e.results[i][0].transcript.trim();
          setInputValue(final);
          setIsListening(false);
          submitText(final);
          return;
        }
        interim += e.results[i][0].transcript;
      }
      setInputValue(interim);
    };
    rec.onend = () => setIsListening(false);
    rec.onerror = (e: any) => {
      setIsListening(false);
      if (e.error !== "no-speech")
        toast({ title: "Mic error", description: "Could not access your microphone.", variant: "destructive" });
    };
    recognitionRef.current = rec;
  }, []);

  /* ── Auto-scroll ─────────────────────────────────────────────── */
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sendChat.isPending]);

  /* ── Mic toggle ──────────────────────────────────────────────── */
  const toggleListen = () => {
    if (sendChat.isPending) return;
    if (isListening) { recognitionRef.current?.stop(); setIsListening(false); return; }
    if (!recognitionRef.current) {
      toast({ title: "Not supported", description: "Speech recognition is unavailable in this browser.", variant: "destructive" });
      return;
    }
    setInputValue("");
    setIsListening(true);
    recognitionRef.current.start();
  };

  /* ── Submit ──────────────────────────────────────────────────── */
  const submitText = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sendChat.isPending) return;
    const userMsg: Message = { id: Date.now().toString(), role: "user", text: trimmed };
    setMessages(prev => [...prev, userMsg]);
    setInputValue("");
    audio.stop();

    sendChat.mutate({ data: { message: trimmed, personality } }, {
      onSuccess: (data) => {
        const msgId = (Date.now() + 1).toString();
        const aiMsg: Message = { id: msgId, role: "assistant", text: data.text, personality, audioBase64: data.audioBase64, voiceFailed: data.voiceFailed };
        setMessages(prev => [...prev, aiMsg]);
        if (data.audioBase64 && !data.voiceFailed) audio.play(data.audioBase64, msgId);
      },
      onError: () => toast({ title: "Something went wrong", description: "Could not get a response. Please try again.", variant: "destructive" }),
    });
  };

  const isEmpty = messages.length === 0 && !sendChat.isPending;
  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  /* ══════════════════════════════════════════════════════════════
     Render
  ══════════════════════════════════════════════════════════════ */
  return (
    <div className="travel-bg flex flex-col h-[100dvh] overflow-hidden">

      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="shrink-0 px-5 py-3 flex items-center justify-between border-b border-border/50 bg-background/70 backdrop-blur-xl z-20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-md shadow-primary/25">
            <Globe className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="font-serif text-base font-bold leading-tight">Wanderlust Voice</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">AI Travel Companion</p>
          </div>
        </div>

        {/* ── Floating audio player pill ── */}
        {audio.isPlaying && playingPersonality && (
          <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-card border border-border/60 shadow-sm">
            {/* Waveform */}
            <span className={cn("flex items-end gap-0.5 h-4", playingPersonality.iconColor)}>
              <span className="wave-bar" /><span className="wave-bar" /><span className="wave-bar" />
              <span className="wave-bar" /><span className="wave-bar" />
            </span>
            {/* Mini progress */}
            <div className="w-20 h-1 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: audio.duration ? `${(audio.progress / audio.duration) * 100}%` : "0%" }}
              />
            </div>
            {audio.duration > 0 && (
              <span className="text-[10px] text-muted-foreground font-mono tabular-nums">
                {fmtTime(audio.duration - audio.progress)}
              </span>
            )}
            <button
              onClick={audio.stop}
              className="w-6 h-6 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center text-primary transition-colors"
            >
              <VolumeX className="w-3 h-3" />
            </button>
          </div>
        )}
      </header>

      {/* ── Main layout ────────────────────────────────────────── */}
      <main className="flex-1 flex overflow-hidden">

        {/* ── Sidebar ──────────────────────────────────────────── */}
        <aside className="shrink-0 w-60 hidden md:flex flex-col gap-1.5 p-4 border-r border-border/40 bg-background/40 backdrop-blur-sm overflow-y-auto">
          <p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest px-2 mb-1.5">Guide Personality</p>
          {PERSONALITIES.map(p => {
            const active = personality === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setPersonality(p.id)}
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-2xl text-left transition-all duration-200 border group",
                  active
                    ? `${p.activeBorder} bg-card shadow-sm`
                    : "border-transparent hover:border-border/50 hover:bg-card/60 opacity-70 hover:opacity-100"
                )}
              >
                <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105", p.iconBg)}>
                  <span className="text-lg">{p.emoji}</span>
                </div>
                <div className="min-w-0">
                  <div className={cn("font-semibold text-sm", active && "text-foreground")}>{p.label}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{p.tagline}</div>
                </div>
                {active && <div className="w-1.5 h-1.5 rounded-full bg-primary ml-auto shrink-0 animate-pulse" />}
              </button>
            );
          })}

          <div className="mt-auto pt-4 border-t border-border/30">
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground/50 justify-center">
              <Plane className="w-3 h-3" />
              <span>Powered by AI + ElevenLabs</span>
            </div>
          </div>
        </aside>

        {/* ── Chat area ────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0">

          {/* Mobile personality strip */}
          <div className="md:hidden flex gap-2 px-3 py-2 border-b border-border/40 overflow-x-auto scrollbar-hide bg-background/50">
            {PERSONALITIES.map(p => {
              const active = personality === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setPersonality(p.id)}
                  className={cn(
                    "shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200",
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card border-border/50 text-muted-foreground"
                  )}
                >
                  <span>{p.emoji}</span>{p.label}
                </button>
              );
            })}
          </div>

          {/* ── Messages ─────────────────────────────────────── */}
          <div className="flex-1 overflow-y-auto px-4 md:px-6 py-5 space-y-4">

            {/* Empty state */}
            {isEmpty && (
              <div className="flex flex-col items-center justify-center h-full gap-7 text-center pb-10">
                <div className="relative">
                  <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-xl shadow-primary/20">
                    <Sparkles className="w-9 h-9 text-white" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-xl bg-card border-2 border-background flex items-center justify-center text-sm">
                    {activePersonality.emoji}
                  </div>
                </div>
                <div className="space-y-2">
                  <h2 className="font-serif text-3xl font-bold text-foreground">Where to next?</h2>
                  <p className="text-muted-foreground text-sm max-w-xs">
                    Speak or type a destination. Your{" "}
                    <span className="font-semibold text-foreground">{activePersonality.label}</span>{" "}
                    will craft a personalised itinerary with voice narration.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-md">
                  {SAMPLE_PROMPTS.map(p => (
                    <button
                      key={p.text}
                      onClick={() => submitText(p.text)}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-card border border-border/60 rounded-full text-xs font-medium text-foreground/80 hover:border-primary/40 hover:text-primary hover:bg-primary/5 transition-all duration-200 shadow-sm"
                    >
                      <span>{p.icon}</span>{p.text}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Message list */}
            {messages.map(msg => {
              const msgP = PERSONALITIES.find(p => p.id === msg.personality);
              const isThisPlaying = audio.playingId === msg.id;
              return (
                <div
                  key={msg.id}
                  className={cn("flex gap-2.5 msg-in", msg.role === "user" ? "flex-row-reverse" : "flex-row")}
                >
                  {/* AI avatar */}
                  {msg.role === "assistant" && (
                    <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 mt-5 border border-border/40", msgP?.iconBg ?? "bg-muted")}>
                      {msgP?.emoji ?? "🤖"}
                    </div>
                  )}

                  <div className={cn("flex flex-col gap-1 max-w-[82%]", msg.role === "user" ? "items-end" : "items-start")}>

                    {/* Label */}
                    <span className="text-[10px] text-muted-foreground/60 font-semibold uppercase tracking-wider px-1">
                      {msg.role === "user" ? "You" : (msgP?.label ?? "AI Guide")}
                    </span>

                    {/* Bubble */}
                    <div className={cn(
                      "rounded-2xl shadow-sm text-sm leading-relaxed",
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground px-4 py-2.5 rounded-tr-sm"
                        : "bg-card border border-border/50 text-card-foreground px-5 py-4 rounded-tl-sm w-full"
                    )}>
                      {msg.role === "assistant" ? formatItinerary(msg.text) : msg.text}
                    </div>

                    {/* Audio controls */}
                    {msg.role === "assistant" && msg.audioBase64 && !msg.voiceFailed && (
                      <div className={cn(
                        "flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] font-semibold transition-all duration-200 cursor-pointer select-none",
                        isThisPlaying
                          ? "bg-primary/10 text-primary border-primary/25"
                          : "bg-card text-muted-foreground border-border/50 hover:border-primary/30 hover:text-primary"
                      )}
                        onClick={() => audio.toggle(msg.audioBase64!, msg.id)}
                      >
                        {isThisPlaying ? (
                          <>
                            <span className={cn("flex items-end gap-0.5 h-3", msgP?.iconColor)}>
                              <span className="wave-bar" /><span className="wave-bar" />
                              <span className="wave-bar" /><span className="wave-bar" />
                            </span>
                            <Pause className="w-3 h-3" />
                            <span>Stop playback</span>
                            {audio.duration > 0 && (
                              <span className="font-mono text-[10px] opacity-70">{fmtTime(audio.duration - audio.progress)}</span>
                            )}
                          </>
                        ) : (
                          <><Play className="w-3 h-3" /><Volume2 className="w-3 h-3" /><span>Play voice guide</span></>
                        )}
                      </div>
                    )}
                    {msg.role === "assistant" && msg.voiceFailed && (
                      <span className="text-[10px] text-muted-foreground/40 px-1 flex items-center gap-1">
                        <VolumeX className="w-3 h-3" /> Voice unavailable
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {/* ── Loading indicator ── */}
            {sendChat.isPending && (
              <div className="flex gap-2.5 msg-in">
                <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 border border-border/40 mt-5", activePersonality.iconBg)}>
                  {activePersonality.emoji}
                </div>
                <div className="flex flex-col gap-1 items-start">
                  <span className="text-[10px] text-muted-foreground/60 font-semibold uppercase tracking-wider px-1">{activePersonality.label}</span>
                  <div className="bg-card border border-border/50 rounded-2xl rounded-tl-sm shadow-sm px-5 py-4 min-w-[200px]">
                    <div className="flex items-center gap-3">
                      <div className="flex items-end gap-1 h-5">
                        <span className="think-dot w-2 h-2 rounded-full bg-primary/40" />
                        <span className="think-dot w-2 h-2 rounded-full bg-primary/60" />
                        <span className="think-dot w-2 h-2 rounded-full bg-primary/80" />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-medium text-foreground">{LOADING_STAGES[loadingStage].icon} {LOADING_STAGES[loadingStage].text}</span>
                        {/* shimmer bar */}
                        <div className="h-1 w-28 bg-muted rounded-full overflow-hidden">
                          <div className="h-full w-1/2 bg-primary/30 rounded-full animate-[shimmer_1.5s_ease-in-out_infinite]" />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 mt-3 flex-wrap">
                      {LOADING_STAGES.map((s, i) => (
                        <div key={i} className={cn("h-1 flex-1 rounded-full transition-all duration-500", i <= loadingStage ? "bg-primary" : "bg-border")} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div ref={scrollRef} className="h-1" />
          </div>

          {/* ── Input area ─────────────────────────────────────── */}
          <div className="shrink-0 px-4 md:px-6 pb-4 pt-3 border-t border-border/40 bg-background/70 backdrop-blur-xl">
            <div className="max-w-3xl mx-auto space-y-2">

              {/* Listening banner */}
              {isListening && (
                <div className="flex items-center justify-center gap-2 py-1 text-primary text-sm font-medium">
                  <span className={cn("flex items-end gap-0.5 h-4")}>
                    <span className="wave-bar" /><span className="wave-bar" /><span className="wave-bar" />
                    <span className="wave-bar" /><span className="wave-bar" />
                  </span>
                  <span>Listening… speak your travel dream</span>
                </div>
              )}

              <div className="flex items-center gap-3">
                {/* Mic button */}
                <div className="relative shrink-0">
                  {isListening && (
                    <>
                      <span className="mic-ring" />
                      <span className="mic-ring mic-ring-2" />
                      <span className="mic-ring mic-ring-3" />
                    </>
                  )}
                  <button
                    onClick={toggleListen}
                    disabled={sendChat.isPending}
                    className={cn(
                      "relative w-13 h-13 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg z-10",
                      isListening
                        ? "bg-primary text-white scale-110 shadow-primary/40"
                        : sendChat.isPending
                          ? "bg-muted text-muted-foreground cursor-not-allowed scale-95"
                          : "bg-primary text-white hover:scale-105 hover:shadow-primary/30"
                    )}
                    style={{ width: 52, height: 52 }}
                  >
                    {sendChat.isPending
                      ? <Clock className="w-5 h-5 animate-spin" style={{ animationDuration: "2s" }} />
                      : isListening
                        ? <MicOff className="w-5 h-5" />
                        : <Mic className="w-5 h-5" />}
                  </button>
                </div>

                {/* Text input */}
                <form
                  onSubmit={e => { e.preventDefault(); submitText(inputValue); }}
                  className="flex-1 flex items-center gap-2 bg-card border border-border/60 rounded-2xl pl-4 pr-2 py-2.5 shadow-sm focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/30 transition-all"
                >
                  <input
                    type="text"
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    placeholder={isListening ? "Listening…" : `Ask ${activePersonality.label} anything about travel…`}
                    disabled={isListening || sendChat.isPending}
                    className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground/50 disabled:opacity-60"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={!inputValue.trim() || sendChat.isPending}
                    className="w-9 h-9 rounded-xl shrink-0 bg-primary hover:bg-primary/90 shadow-sm disabled:opacity-30 transition-opacity"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </form>
              </div>

              <p className="text-[10px] text-muted-foreground/40 text-center">
                {isListening ? "Tap the mic again to cancel" : "🎙 Tap mic to speak  •  Enter to send  •  Click a prompt to start"}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
