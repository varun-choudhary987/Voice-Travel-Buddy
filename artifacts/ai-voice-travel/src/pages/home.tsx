import { useState, useEffect, useRef } from "react";
import { useSendChat, ChatRequestPersonality } from "@workspace/api-client-react";
import {
  Mic, MicOff, Send, Globe, MapPin, Landmark, Wallet, Coffee,
  PauseCircle, PlayCircle, Loader2, Volume2, VolumeX, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  personality?: ChatRequestPersonality;
  audioBase64?: string | null;
  voiceFailed?: boolean;
};

const PERSONALITIES: {
  id: ChatRequestPersonality;
  label: string;
  icon: React.FC<{ className?: string }>;
  tagline: string;
  gradient: string;
  activeGradient: string;
  iconBg: string;
  iconColor: string;
}[] = [
  {
    id: "chill-friend",
    label: "Chill Friend",
    icon: Coffee,
    tagline: "Casual, fun travel buddy",
    gradient: "from-sky-50 to-blue-50 dark:from-sky-950/40 dark:to-blue-950/30",
    activeGradient: "from-sky-100 to-blue-100 dark:from-sky-900/60 dark:to-blue-900/50",
    iconBg: "bg-sky-100 dark:bg-sky-900/50",
    iconColor: "text-sky-600 dark:text-sky-400",
  },
  {
    id: "history-guide",
    label: "History Guide",
    icon: Landmark,
    tagline: "Cultural & historical depth",
    gradient: "from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/30",
    activeGradient: "from-amber-100 to-orange-100 dark:from-amber-900/60 dark:to-orange-900/50",
    iconBg: "bg-amber-100 dark:bg-amber-900/50",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  {
    id: "budget-planner",
    label: "Budget Planner",
    icon: Wallet,
    tagline: "Max value, minimum spend",
    gradient: "from-emerald-50 to-green-50 dark:from-emerald-950/40 dark:to-green-950/30",
    activeGradient: "from-emerald-100 to-green-100 dark:from-emerald-900/60 dark:to-green-900/50",
    iconBg: "bg-emerald-100 dark:bg-emerald-900/50",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "local-expert",
    label: "Local Expert",
    icon: MapPin,
    tagline: "Hidden gems & insider tips",
    gradient: "from-violet-50 to-purple-50 dark:from-violet-950/40 dark:to-purple-950/30",
    activeGradient: "from-violet-100 to-purple-100 dark:from-violet-900/60 dark:to-purple-900/50",
    iconBg: "bg-violet-100 dark:bg-violet-900/50",
    iconColor: "text-violet-600 dark:text-violet-400",
  },
];

const SAMPLE_PROMPTS = [
  "Plan a 2-day trip to Goa under ₹5000",
  "Best places to visit in Rajasthan in 3 days",
  "Budget weekend trip from Mumbai",
  "Hidden gems in Kerala for nature lovers",
  "Historical tour of Delhi in 2 days",
];

function formatText(text: string) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;
        const parts = line.split(/(\*\*.*?\*\*)/g);
        return (
          <p key={i} className="leading-relaxed">
            {parts.map((part, j) =>
              part.startsWith("**") && part.endsWith("**")
                ? <strong key={j} className="font-semibold">{part.slice(2, -2)}</strong>
                : part
            )}
          </p>
        );
      })}
    </div>
  );
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [personality, setPersonality] = useState<ChatRequestPersonality>("chill-friend");
  const [inputValue, setInputValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const { toast } = useToast();
  const sendChat = useSendChat();

  const activePersonality = PERSONALITIES.find(p => p.id === personality)!;

  /* ── Speech Recognition setup ─────────────────────────────────── */
  useEffect(() => {
    if (!("SpeechRecognition" in window) && !("webkitSpeechRecognition" in window)) return;
    const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = "en-IN";

    rec.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          const final = event.results[i][0].transcript.trim();
          setInputValue(final);
          setIsListening(false);
          handleSubmitText(final);
          return;
        }
        interim += event.results[i][0].transcript;
      }
      setInputValue(interim);
    };
    rec.onend = () => setIsListening(false);
    rec.onerror = (e: any) => {
      setIsListening(false);
      if (e.error !== "no-speech") {
        toast({ title: "Mic error", description: "Could not access your microphone.", variant: "destructive" });
      }
    };
    recognitionRef.current = rec;
  }, []);

  /* ── Auto-scroll ─────────────────────────────────────────────── */
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sendChat.isPending]);

  /* ── Audio helpers ───────────────────────────────────────────── */
  const playAudio = (base64: string, msgId: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
    const audio = new Audio("data:audio/mpeg;base64," + base64);
    audioRef.current = audio;
    audio.onplay = () => { setIsPlaying(true); setPlayingMsgId(msgId); };
    audio.onended = () => { setIsPlaying(false); setPlayingMsgId(null); };
    audio.onpause = () => { setIsPlaying(false); setPlayingMsgId(null); };
    audio.play().catch(() => { setIsPlaying(false); setPlayingMsgId(null); });
  };

  const stopAudio = () => {
    audioRef.current?.pause();
    setIsPlaying(false);
    setPlayingMsgId(null);
  };

  /* ── Mic toggle ──────────────────────────────────────────────── */
  const toggleListen = () => {
    if (sendChat.isPending) return;
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      if (!recognitionRef.current) {
        toast({ title: "Not supported", description: "Speech recognition is not available in this browser.", variant: "destructive" });
        return;
      }
      setInputValue("");
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  /* ── Submit ──────────────────────────────────────────────────── */
  const handleSubmitText = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sendChat.isPending) return;

    const userMsg: Message = { id: Date.now().toString(), role: "user", text: trimmed };
    setMessages(prev => [...prev, userMsg]);
    setInputValue("");
    stopAudio();

    sendChat.mutate({ data: { message: trimmed, personality } }, {
      onSuccess: (data) => {
        const msgId = (Date.now() + 1).toString();
        const aiMsg: Message = {
          id: msgId,
          role: "assistant",
          text: data.text,
          personality,
          audioBase64: data.audioBase64,
          voiceFailed: data.voiceFailed,
        };
        setMessages(prev => [...prev, aiMsg]);
        if (data.audioBase64 && !data.voiceFailed) {
          playAudio(data.audioBase64, msgId);
        }
      },
      onError: () => {
        toast({ title: "Something went wrong", description: "Could not get a response. Please try again.", variant: "destructive" });
      },
    });
  };

  const handleSubmit = () => handleSubmitText(inputValue);

  const isEmpty = messages.length === 0 && !sendChat.isPending;

  return (
    <div className="travel-bg flex flex-col h-[100dvh] overflow-hidden">

      {/* ── Header ───────────────────────────────────────────────── */}
      <header className="shrink-0 px-5 py-3.5 flex items-center justify-between border-b border-border/50 bg-background/70 backdrop-blur-xl z-20">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-sm shadow-primary/30">
            <Globe className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <h1 className="font-serif text-lg font-bold leading-tight tracking-tight">Wanderlust Voice</h1>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">AI Travel Companion</p>
          </div>
        </div>

        {/* Speaking indicator */}
        {isPlaying && (
          <button
            onClick={stopAudio}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold border border-primary/20 hover:bg-primary/20 transition-colors"
          >
            <span className="flex items-end gap-0.5 h-4">
              <span className="wave-bar" /><span className="wave-bar" /><span className="wave-bar" />
              <span className="wave-bar" /><span className="wave-bar" />
            </span>
            <span>Speaking</span>
            <VolumeX className="w-3.5 h-3.5 ml-0.5 opacity-70" />
          </button>
        )}
      </header>

      {/* ── Main ─────────────────────────────────────────────────── */}
      <main className="flex-1 flex overflow-hidden">

        {/* ── Sidebar ──────────────────────────────────────────── */}
        <aside className="shrink-0 w-64 hidden md:flex flex-col gap-2 p-4 border-r border-border/40 bg-background/40 backdrop-blur-sm overflow-y-auto">
          <p className="text-[10px] font-bold text-muted-foreground/70 uppercase tracking-widest px-2 mb-1">Guide Personality</p>
          {PERSONALITIES.map(p => {
            const active = personality === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setPersonality(p.id)}
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-2xl text-left transition-all duration-200 border",
                  active
                    ? `bg-gradient-to-br ${p.activeGradient} border-primary/30 shadow-sm`
                    : `bg-gradient-to-br ${p.gradient} border-transparent hover:border-border/50 opacity-75 hover:opacity-100`
                )}
              >
                <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0", p.iconBg)}>
                  <p.icon className={cn("w-4.5 h-4.5", p.iconColor)} />
                </div>
                <div className="min-w-0">
                  <div className={cn("font-semibold text-sm", active ? "text-foreground" : "text-foreground/80")}>{p.label}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{p.tagline}</div>
                </div>
                {active && <div className="w-1.5 h-1.5 rounded-full bg-primary ml-auto shrink-0" />}
              </button>
            );
          })}

          {/* Divider */}
          <div className="mt-auto pt-4 border-t border-border/30">
            <p className="text-[10px] text-muted-foreground/60 text-center leading-relaxed">
              Speak or type your travel dream and get a personalised itinerary with voice narration.
            </p>
          </div>
        </aside>

        {/* ── Chat ─────────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0">

          {/* Mobile personality strip */}
          <div className="md:hidden flex gap-2 px-4 py-2.5 border-b border-border/40 overflow-x-auto scrollbar-hide bg-background/50">
            {PERSONALITIES.map(p => {
              const active = personality === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setPersonality(p.id)}
                  className={cn(
                    "shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200",
                    active
                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                      : "bg-card border-border/50 text-muted-foreground hover:border-primary/30"
                  )}
                >
                  <p.icon className="w-3.5 h-3.5" />
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 space-y-5">

            {/* Empty state */}
            {isEmpty && (
              <div className="flex flex-col items-center justify-center h-full gap-6 text-center pb-8">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center border border-primary/20 shadow-sm">
                  <Sparkles className="w-7 h-7 text-primary" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-bold text-foreground">Where to next?</h2>
                  <p className="text-muted-foreground text-sm mt-1">
                    Tap the mic or pick a prompt to get started.
                    <br />Currently in <span className="font-semibold text-foreground">{activePersonality.label}</span> mode.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                  {SAMPLE_PROMPTS.map(prompt => (
                    <button
                      key={prompt}
                      onClick={() => handleSubmitText(prompt)}
                      className="px-3.5 py-2 bg-card border border-border/60 rounded-full text-xs font-medium text-foreground/80 hover:border-primary/40 hover:text-primary hover:bg-primary/5 transition-all duration-200 shadow-sm"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Message list */}
            {messages.map(msg => {
              const msgPersonality = PERSONALITIES.find(p => p.id === msg.personality);
              const isThisPlaying = playingMsgId === msg.id && isPlaying;
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex gap-3 msg-in",
                    msg.role === "user" ? "flex-row-reverse" : "flex-row"
                  )}
                >
                  {/* Avatar */}
                  {msg.role === "assistant" && msgPersonality && (
                    <div className={cn(
                      "w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-1",
                      msgPersonality.iconBg
                    )}>
                      <msgPersonality.icon className={cn("w-4 h-4", msgPersonality.iconColor)} />
                    </div>
                  )}

                  <div className={cn("flex flex-col gap-1.5 max-w-[78%]", msg.role === "user" ? "items-end" : "items-start")}>
                    {/* Sender label */}
                    <span className="text-[10px] text-muted-foreground/70 font-semibold uppercase tracking-wide px-1">
                      {msg.role === "user" ? "You" : msgPersonality?.label ?? "AI Guide"}
                    </span>

                    {/* Bubble */}
                    <div className={cn(
                      "px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm",
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                        : "bg-card border border-border/50 text-card-foreground rounded-tl-sm"
                    )}>
                      {msg.role === "assistant" ? formatText(msg.text) : msg.text}
                    </div>

                    {/* Audio controls */}
                    {msg.role === "assistant" && msg.audioBase64 && !msg.voiceFailed && (
                      <button
                        onClick={() => isThisPlaying ? stopAudio() : playAudio(msg.audioBase64!, msg.id)}
                        className={cn(
                          "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all duration-200 border",
                          isThisPlaying
                            ? "bg-primary/10 text-primary border-primary/30"
                            : "bg-transparent text-muted-foreground border-border/40 hover:text-primary hover:border-primary/30"
                        )}
                      >
                        {isThisPlaying ? (
                          <>
                            <span className="flex items-end gap-0.5 h-3">
                              <span className="wave-bar" /><span className="wave-bar" /><span className="wave-bar" />
                            </span>
                            <PauseCircle className="w-3 h-3" /> Stop
                          </>
                        ) : (
                          <><Volume2 className="w-3 h-3" /> Play voice</>
                        )}
                      </button>
                    )}
                    {msg.role === "assistant" && msg.voiceFailed && (
                      <span className="text-[10px] text-muted-foreground/50 px-1">Voice unavailable</span>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Thinking indicator */}
            {sendChat.isPending && (
              <div className="flex gap-3 msg-in">
                <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-1", activePersonality.iconBg)}>
                  <activePersonality.icon className={cn("w-4 h-4", activePersonality.iconColor)} />
                </div>
                <div className="flex flex-col gap-1.5 items-start">
                  <span className="text-[10px] text-muted-foreground/70 font-semibold uppercase tracking-wide px-1">
                    {activePersonality.label}
                  </span>
                  <div className="px-5 py-4 bg-card border border-border/50 rounded-2xl rounded-tl-sm shadow-sm">
                    <div className="flex items-end gap-1 h-4">
                      <span className="think-dot w-2 h-2 rounded-full bg-primary/50" />
                      <span className="think-dot w-2 h-2 rounded-full bg-primary/70" />
                      <span className="think-dot w-2 h-2 rounded-full bg-primary/90" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div ref={scrollRef} className="h-2" />
          </div>

          {/* ── Input area ─────────────────────────────────────── */}
          <div className="shrink-0 px-4 md:px-8 pb-5 pt-3 border-t border-border/40 bg-background/60 backdrop-blur-xl">
            <div className="max-w-3xl mx-auto">

              {/* Listening status */}
              {isListening && (
                <div className="flex items-center justify-center gap-2 mb-3 text-primary font-medium text-sm">
                  <span className="flex items-end gap-0.5 h-4">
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
                      "relative w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg",
                      isListening
                        ? "bg-primary text-white scale-110 shadow-primary/40"
                        : sendChat.isPending
                          ? "bg-muted text-muted-foreground cursor-not-allowed"
                          : "bg-primary/90 text-white hover:bg-primary hover:scale-105 hover:shadow-primary/30"
                    )}
                  >
                    {sendChat.isPending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : isListening ? (
                      <MicOff className="w-5 h-5" />
                    ) : (
                      <Mic className="w-5 h-5" />
                    )}
                  </button>
                </div>

                {/* Text input */}
                <form
                  onSubmit={e => { e.preventDefault(); handleSubmit(); }}
                  className="flex-1 flex items-center gap-2 bg-card border border-border/60 rounded-2xl pl-4 pr-2 py-2 shadow-sm focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/30 transition-all"
                >
                  <input
                    type="text"
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), handleSubmit())}
                    placeholder={isListening ? "Listening…" : "Type your destination or ask anything…"}
                    disabled={isListening || sendChat.isPending}
                    className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground/50 disabled:opacity-60"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={!inputValue.trim() || sendChat.isPending}
                    className="w-9 h-9 rounded-xl shrink-0 bg-primary hover:bg-primary/90 shadow-sm disabled:opacity-40"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </form>
              </div>

              {/* Mic hint */}
              <p className="text-[10px] text-muted-foreground/50 text-center mt-2">
                {isListening ? "Tap the mic again to cancel" : "Tap the mic to speak  •  Press Enter to send"}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
