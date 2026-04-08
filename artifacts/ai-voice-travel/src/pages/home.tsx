import { useState, useEffect, useRef, useCallback } from "react";
import { useSendChat, ChatRequestPersonality, TravelInfo } from "@workspace/api-client-react";
import {
  Mic, MicOff, Send, Globe, MapPin,
  VolumeX, Plane, Clock, Play, Pause,
  Sun, IndianRupee, Languages, Building2, ChevronDown, ChevronUp,
  Volume2, Map, Camera, Utensils, Star, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

/* ═══════════════════════════════════════════════════════════════
   Language config  (flagCode = ISO 3166-1 alpha-2 for flagcdn.com)
═══════════════════════════════════════════════════════════════ */
const LANGUAGES = [
  { code:"en", flagCode:"gb", name:"English", native:"English",  srLang:"en-US", heading:"Where to next?",       sub:"Speak or type any destination.",           glow:"#f97316", bg:"from-orange-400 to-amber-500",    text:"text-amber-600" },
  { code:"es", flagCode:"es", name:"Spanish", native:"Español",  srLang:"es-ES", heading:"¿A dónde vamos?",      sub:"Habla o escribe un destino.",              glow:"#ef4444", bg:"from-red-400 to-rose-500",        text:"text-red-600"   },
  { code:"de", flagCode:"de", name:"German",  native:"Deutsch",  srLang:"de-DE", heading:"Wohin als nächstes?",  sub:"Ziel sprechen oder eingeben.",             glow:"#d97706", bg:"from-yellow-400 to-amber-600",   text:"text-amber-700" },
  { code:"it", flagCode:"it", name:"Italian", native:"Italiano", srLang:"it-IT", heading:"Dove andiamo?",        sub:"Parla o scrivi una destinazione.",          glow:"#16a34a", bg:"from-green-400 to-emerald-600", text:"text-emerald-700"},
  { code:"pl", flagCode:"pl", name:"Polish",  native:"Polski",   srLang:"pl-PL", heading:"Dokąd następnie?",     sub:"Powiedz lub wpisz cel podróży.",           glow:"#dc2626", bg:"from-red-500 to-rose-700",        text:"text-red-700"   },
  { code:"hi", flagCode:"in", name:"Hindi",   native:"हिन्दी",   srLang:"hi-IN", heading:"अगला पड़ाव कहाँ?",    sub:"बोलें या टाइप करें।",                      glow:"#ea580c", bg:"from-orange-500 to-green-600",    text:"text-orange-700"},
  { code:"ru", flagCode:"ru", name:"Russian", native:"Русский",  srLang:"ru-RU", heading:"Куда дальше?",         sub:"Говорите или вводите пункт назначения.",   glow:"#2563eb", bg:"from-blue-400 to-blue-700",       text:"text-blue-700"  },
  { code:"ko", flagCode:"kr", name:"Korean",  native:"한국어",    srLang:"ko-KR", heading:"다음 여행지는?",         sub:"목적지를 말하거나 입력하세요.",               glow:"#4f46e5", bg:"from-indigo-400 to-violet-600",  text:"text-indigo-700"},
] as const;
type LangCode = typeof LANGUAGES[number]["code"];

function flagUrl(code: string) {
  return `https://flagcdn.com/40x30/${code}.png`;
}

/* Floating travel icons */
const FLOAT_ICONS = [
  { emoji:"✈️", top:"8%",   left:"6%",    size:34, dur:"8s",  delay:"0s",   op:"0.35" },
  { emoji:"🌍", top:"15%",  right:"5%",   size:40, dur:"11s", delay:"1.2s", op:"0.30" },
  { emoji:"🏔", top:"58%",  left:"3%",    size:30, dur:"9s",  delay:"2.4s", op:"0.32" },
  { emoji:"🌴", bottom:"18%",right:"4%",  size:34, dur:"7s",  delay:"0.6s", op:"0.35" },
  { emoji:"🗺", top:"6%",   left:"42%",   size:28, dur:"13s", delay:"3.8s", op:"0.22" },
  { emoji:"🚢", bottom:"28%",left:"12%",  size:30, dur:"12s", delay:"1.8s", op:"0.28" },
  { emoji:"🏯", top:"68%",  right:"14%",  size:28, dur:"9s",  delay:"3.0s", op:"0.25" },
  { emoji:"🧭", top:"42%",  right:"2%",   size:30, dur:"10s", delay:"0.9s", op:"0.25" },
];

/* ═══════════════════════════════════════════════════════════════
   Types
═══════════════════════════════════════════════════════════════ */
type Message = {
  id: string;
  role: "user" | "assistant" | "system";
  text: string;
  personality?: ChatRequestPersonality;
  audioBase64?: string | null;
  voiceFailed?: boolean;
  location?: string | null;
  travelInfo?: TravelInfo | null;
  images?: string[];
  mapUrl?: string | null;
  roadmapImage?: string | null;
};

/* ═══════════════════════════════════════════════════════════════
   Personality config
═══════════════════════════════════════════════════════════════ */
const PERSONALITIES: {
  id: ChatRequestPersonality;
  label: string;
  emoji: string;
  tagline: string;
  iconBg: string;
  iconColor: string;
  activeBorder: string;
  gradient: string;
}[] = [
  { id:"chill-friend",   label:"Chill Friend",   emoji:"☕", tagline:"Casual, fun travel buddy",    iconBg:"bg-sky-100 dark:bg-sky-900/40",      iconColor:"text-sky-600",     activeBorder:"border-sky-300/80",   gradient:"from-sky-400 to-blue-500" },
  { id:"history-guide",  label:"History Guide",  emoji:"🏛", tagline:"Deep history & culture",      iconBg:"bg-amber-100 dark:bg-amber-900/40",  iconColor:"text-amber-600",   activeBorder:"border-amber-300/80", gradient:"from-amber-400 to-orange-500" },
  { id:"budget-planner", label:"Budget Planner", emoji:"💰", tagline:"Full cost breakdown in ₹",    iconBg:"bg-emerald-100 dark:bg-emerald-900/40",iconColor:"text-emerald-600",activeBorder:"border-emerald-300/80",gradient:"from-emerald-400 to-teal-500" },
  { id:"local-expert",   label:"Local Expert",   emoji:"📍", tagline:"Hidden gems & insider tips",  iconBg:"bg-violet-100 dark:bg-violet-900/40", iconColor:"text-violet-600",  activeBorder:"border-violet-300/80",gradient:"from-violet-400 to-purple-500" },
  { id:"map-mode",       label:"Map Mode",       emoji:"🗺", tagline:"Explore the interactive map",  iconBg:"bg-rose-100 dark:bg-rose-900/40",    iconColor:"text-rose-600",    activeBorder:"border-rose-300/80",  gradient:"from-rose-400 to-pink-500" },
];

const SAMPLE_PROMPTS = [
  { icon:"🏔", text:"Plan a trip to Switzerland" },
  { icon:"🏖", text:"2 days in Bali on a budget" },
  { icon:"🏯", text:"Historical tour of Kyoto" },
  { icon:"🌿", text:"Hidden gems in Kerala" },
  { icon:"🎒", text:"Backpacking South-East Asia" },
];

const LOADING_STAGES = [
  { icon:"✈️", text:"Planning your route…" },
  { icon:"📍", text:"Finding the best spots…" },
  { icon:"🖼", text:"Curating photos & map…" },
  { icon:"🎙", text:"Preparing your voice guide…" },
];

const AUTO_QUERIES: Record<ChatRequestPersonality,(loc:string)=>string> = {
  "chill-friend":   (loc)=>`Give me a fun and relaxed travel guide for ${loc}`,
  "history-guide":  (loc)=>`Tell me about the deep history, dynasties, and cultural past of ${loc}`,
  "budget-planner": (loc)=>`Complete budget breakdown in INR for visiting ${loc} — flights, hotels, food, transport, activities, everything`,
  "local-expert":   (loc)=>`Insider tips for ${loc} — hidden spots, where locals eat, tourist traps to avoid, real budget tricks`,
  "map-mode":       (loc)=>`Show me the map and key areas of ${loc}`,
};

/* ═══════════════════════════════════════════════════════════════
   Language picker
═══════════════════════════════════════════════════════════════ */
function LanguagePicker({ selected, onChange }: { selected: LangCode; onChange: (c:LangCode)=>void }) {
  return (
    <div className="w-full max-w-[420px]">
      <p className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest text-center mb-3 flex items-center justify-center gap-1.5">
        <Globe className="w-3 h-3" />  Choose your language
      </p>
      <div className="grid grid-cols-4 gap-2.5">
        {LANGUAGES.map(lang => {
          const active = selected === lang.code;
          return (
            <button
              key={lang.code}
              onClick={() => onChange(lang.code as LangCode)}
              className={cn(
                "group relative flex flex-col items-center gap-1.5 pt-3 pb-2.5 px-1 rounded-2xl border-2 transition-all duration-250 overflow-hidden select-none",
                active
                  ? "border-transparent scale-[1.07] shadow-lg"
                  : "border-border/30 bg-white/50 dark:bg-white/5 hover:scale-[1.03] hover:shadow-md hover:border-border/60"
              )}
              style={active ? {
                background: `linear-gradient(160deg, ${lang.glow}22, ${lang.glow}0C)`,
                borderColor: `${lang.glow}60`,
                boxShadow: `0 0 0 1px ${lang.glow}30, 0 6px 24px ${lang.glow}28, 0 12px 40px ${lang.glow}10`,
              } : {}}
            >
              {/* Hover shimmer */}
              {!active && <span className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-gradient-to-br from-white/30 via-transparent to-transparent transition-opacity duration-300 pointer-events-none" />}
              {/* Active bg glow */}
              {active && <span className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(ellipse at 50% 10%, ${lang.glow}25, transparent 65%)` }} />}

              {/* Flag image */}
              <div className={cn(
                "relative z-10 rounded-lg overflow-hidden shadow-sm transition-all duration-300",
                active ? "shadow-md scale-110" : "group-hover:scale-105"
              )} style={{ width: 40, height: 28 }}>
                <img
                  src={flagUrl(lang.flagCode)}
                  alt={lang.name}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                />
                {/* Flag shine */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/25 to-transparent pointer-events-none" />
              </div>

              {/* Names */}
              <span className={cn("text-[12px] font-bold leading-none relative z-10 transition-colors duration-200", active ? "text-foreground" : "text-foreground/80")}>
                {lang.native}
              </span>
              <span className="text-[9px] font-semibold relative z-10 uppercase tracking-wide" style={{ color: active ? lang.glow : undefined, opacity: active ? 0.9 : 0.4 }}>
                {lang.name}
              </span>

              {/* Active indicator line */}
              {active && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-10 rounded-full" style={{ background: `linear-gradient(90deg, transparent, ${lang.glow}, transparent)` }} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Itinerary formatter
═══════════════════════════════════════════════════════════════ */
function inlineParse(text: string): React.ReactNode {
  return text.split(/(\*\*.*?\*\*|\*.*?\*|₹[\d,]+(?:\s*[-–]\s*₹[\d,]+)?(?:\/\w+)?)/g).map((seg, i) => {
    if (seg.startsWith("**") && seg.endsWith("**")) return <strong key={i} className="font-semibold text-foreground">{seg.slice(2,-2)}</strong>;
    if (seg.startsWith("*") && seg.endsWith("*")) return <em key={i}>{seg.slice(1,-1)}</em>;
    if (/^₹/.test(seg)) return <span key={i} className="font-semibold text-emerald-600 dark:text-emerald-400">{seg}</span>;
    return seg;
  });
}

function formatItinerary(text: string) {
  const lines = text.split("\n");
  const out: React.ReactNode[] = [];
  let bullets: string[] = [];
  const flush = (k: string) => {
    if (!bullets.length) return;
    out.push(<ul key={k} className="space-y-1.5 my-2 pl-1">{bullets.map((b,i)=><li key={i} className="flex gap-2 text-sm text-foreground/80 leading-relaxed"><span className="mt-2 w-1.5 h-1.5 rounded-full bg-primary/50 shrink-0"/><span>{inlineParse(b)}</span></li>)}</ul>);
    bullets = [];
  };
  lines.forEach((raw,idx)=>{
    const line = raw.trim();
    if (!line){ flush(`b${idx}`); return; }
    if (/^#\s/.test(line)){ flush(`b${idx}`); out.push(<h1 key={idx} className="font-serif text-xl font-bold mt-1 mb-3">{line.replace(/^#+\s*/,"").replace(/\*\*/g,"")}</h1>); return; }
    if (/^#{2,3}\s/.test(line)){ flush(`b${idx}`); out.push(<p key={idx} className="font-semibold text-xs text-muted-foreground uppercase tracking-wide mt-4 mb-1">{line.replace(/^#{2,4}\s*/,"").replace(/\*\*/g,"")}</p>); return; }
    const d = line.match(/^\*{0,2}Day\s+(\d+)[\s:–*]*(.*?)\*{0,2}$/i);
    if (d){ flush(`b${idx}`); out.push(<div key={idx} className="flex items-center gap-3 bg-primary/8 border border-primary/15 rounded-xl px-4 py-2.5 mt-4 mb-2"><div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0"><span className="text-white font-bold text-sm">{d[1]}</span></div><span className="font-semibold text-foreground text-sm">{d[2].replace(/\*\*/g,"").trim()||`Day ${d[1]}`}</span></div>); return; }
    if (/^[-•*]\s/.test(line)){ bullets.push(line.replace(/^[-•*]\s/,"")); return; }
    if (/^\d+\.\s/.test(line)){ flush(`b${idx}`); out.push(<p key={idx} className="text-sm text-foreground/80 leading-relaxed my-1 pl-2 border-l-2 border-primary/30">{inlineParse(line.replace(/^\d+\.\s/,""))}</p>); return; }
    if (/^---+$/.test(line)){ flush(`b${idx}`); out.push(<hr key={idx} className="border-border/40 my-3"/>); return; }
    flush(`b${idx}`);
    out.push(<p key={idx} className="text-sm text-foreground/80 leading-relaxed my-1">{inlineParse(line)}</p>);
  });
  flush("final");
  return <div className="space-y-0.5">{out}</div>;
}

/* ═══════════════════════════════════════════════════════════════
   Audio player
═══════════════════════════════════════════════════════════════ */
function useAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement|null>(null);
  const [playingId, setPlayingId] = useState<string|null>(null);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const raf = useRef<number>(0);
  const tick = useCallback(()=>{ const a=audioRef.current; if(!a) return; setProgress(a.currentTime); if(!a.paused) raf.current=requestAnimationFrame(tick); },[]);
  const play = useCallback((b64:string,id:string)=>{
    audioRef.current?.pause(); cancelAnimationFrame(raf.current);
    const a=new Audio("data:audio/mpeg;base64,"+b64); audioRef.current=a;
    a.onloadedmetadata=()=>setDuration(a.duration||0);
    a.onplay=()=>{ setPlayingId(id); setProgress(0); raf.current=requestAnimationFrame(tick); };
    a.onended=()=>{ setPlayingId(null); setProgress(0); cancelAnimationFrame(raf.current); };
    a.onpause=()=>{ setPlayingId(null); cancelAnimationFrame(raf.current); };
    a.play().catch(()=>setPlayingId(null));
  },[tick]);
  const stop = useCallback(()=>{ audioRef.current?.pause(); setPlayingId(null); cancelAnimationFrame(raf.current); },[]);
  const toggle = useCallback((b64:string,id:string)=>{ if(playingId===id) stop(); else play(b64,id); },[playingId,play,stop]);
  return { playingId, progress, duration, play, stop, toggle, isPlaying:!!playingId };
}

/* ═══════════════════════════════════════════════════════════════
   Travel info block
═══════════════════════════════════════════════════════════════ */
function TravelInfoBlock({ info }: { info: TravelInfo }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {[
          { icon:Building2,   label:"Capital / Hub", value:info.capital,   color:"text-blue-500" },
          { icon:Sun,         label:"Best Time",     value:info.bestTime,  color:"text-amber-500" },
          { icon:IndianRupee, label:"Avg Budget",    value:info.avgBudget, color:"text-emerald-500" },
          { icon:Languages,   label:"Currency",      value:info.currency,  color:"text-violet-500" },
        ].map(({icon:Icon,label,value,color})=>(
          <div key={label} className="glass-card rounded-xl p-3">
            <div className="flex items-center gap-1.5 mb-1"><Icon className={cn("w-3.5 h-3.5",color)}/><span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wide">{label}</span></div>
            <p className="text-sm font-semibold text-foreground leading-tight">{value}</p>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
        <Languages className="w-3.5 h-3.5"/><span><strong className="text-foreground">Language:</strong> {info.language}</span>
      </div>
      {info.topPlaces?.length>0 && (
        <div>
          <div className="flex items-center gap-1.5 mb-2 px-1"><Star className="w-3.5 h-3.5 text-amber-400"/><span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Top Places</span></div>
          <div className="flex flex-wrap gap-1.5">{info.topPlaces.map(p=><span key={p} className="px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full text-xs font-medium">{p}</span>)}</div>
        </div>
      )}
      {info.cuisine?.length>0 && (
        <div>
          <div className="flex items-center gap-1.5 mb-2 px-1"><Utensils className="w-3.5 h-3.5 text-orange-400"/><span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Must-Try Food</span></div>
          <div className="flex flex-wrap gap-1.5">{info.cuisine.map(d=><span key={d} className="px-2.5 py-1 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-800/40 rounded-full text-xs font-medium">{d}</span>)}</div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Image gallery
═══════════════════════════════════════════════════════════════ */
function ImageGallery({ images, location }: { images: string[]; location: string }) {
  const [loaded,setLoaded]=useState<Record<number,boolean>>({});
  const [errored,setErrored]=useState<Record<number,boolean>>({});
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2"><Camera className="w-3.5 h-3.5 text-primary/60"/><span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Photos of {location}</span></div>
      <div className="grid grid-cols-3 gap-1.5 rounded-xl overflow-hidden">
        {images.slice(0,6).map((src,i)=>(
          <div key={i} className={cn("relative bg-muted overflow-hidden",i===0?"col-span-2 row-span-2 aspect-video":"aspect-square")}>
            {!loaded[i]&&!errored[i]&&<div className="absolute inset-0 bg-muted animate-pulse"/>}
            {!errored[i]&&<img src={src} alt={`${location} ${i+1}`} className={cn("w-full h-full object-cover transition-all duration-500 hover:scale-105",loaded[i]?"opacity-100":"opacity-0")} onLoad={()=>setLoaded(p=>({...p,[i]:true}))} onError={()=>setErrored(p=>({...p,[i]:true}))} loading="lazy"/>}
            {errored[i]&&<div className="absolute inset-0 flex items-center justify-center bg-muted/80"><Camera className="w-5 h-5 text-muted-foreground/30"/></div>}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Map embed
═══════════════════════════════════════════════════════════════ */
function MapEmbed({ mapUrl, location }: { mapUrl: string; location: string }) {
  const [show,setShow]=useState(false);
  return (
    <div>
      <button onClick={()=>setShow(v=>!v)} className="w-full flex items-center justify-between gap-2 py-2.5 px-4 rounded-xl glass-card hover:brightness-105 transition-all text-sm">
        <div className="flex items-center gap-2"><Map className="w-4 h-4 text-primary"/><span className="font-semibold">{show?"Hide":"Show"} Map of {location}</span></div>
        {show?<ChevronUp className="w-4 h-4 text-muted-foreground"/>:<ChevronDown className="w-4 h-4 text-muted-foreground"/>}
      </button>
      {show&&<div className="mt-2 rounded-xl overflow-hidden border border-border/40 shadow-sm"><iframe src={mapUrl} title={`Map of ${location}`} className="w-full h-56" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen/></div>}
    </div>
  );
}

function ItineraryAccordion({ text }: { text: string }) {
  const [open,setOpen]=useState(false);
  return (
    <div className="border border-border/50 rounded-xl overflow-hidden">
      <button onClick={()=>setOpen(v=>!v)} className="w-full flex items-center justify-between gap-2 px-4 py-3 bg-card hover:bg-muted/40 transition-colors">
        <div className="flex items-center gap-2"><Plane className="w-4 h-4 text-primary"/><span className="font-semibold text-sm">Full Itinerary</span></div>
        {open?<ChevronUp className="w-4 h-4 text-muted-foreground"/>:<ChevronDown className="w-4 h-4 text-muted-foreground"/>}
      </button>
      {open&&<div className="px-4 pb-4 pt-1 bg-card border-t border-border/40">{formatItinerary(text)}</div>}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Rich response card
═══════════════════════════════════════════════════════════════ */
function RichResponseCard({ msg, audio, msgP }: { msg:Message; audio:ReturnType<typeof useAudioPlayer>; msgP:typeof PERSONALITIES[0]|undefined }) {
  const isThisPlaying = audio.playingId===msg.id;
  const fmtTime = (s:number)=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`;
  const hasRichData = !!(msg.location&&(msg.travelInfo||(msg.images&&msg.images.length>0)||msg.mapUrl));
  const isMapMode = msg.personality==="map-mode";
  return (
    <div className="flex gap-2.5 msg-in">
      <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 mt-5 border border-border/30 shadow-sm",msgP?.iconBg??"bg-muted")}>{msgP?.emoji??"🤖"}</div>
      <div className="flex flex-col gap-1.5 max-w-[88%] min-w-0">
        <div className="flex items-center gap-2 px-1">
          <span className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-wider">{msgP?.label??"AI Guide"}</span>
          {msg.location&&<span className="flex items-center gap-1 text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20"><MapPin className="w-2.5 h-2.5"/>{msg.location}</span>}
        </div>
        <div className="glass-card rounded-2xl rounded-tl-sm overflow-hidden">
          {isMapMode&&msg.mapUrl&&(
            <>
              <div className="flex items-center gap-2 px-4 py-3 border-b border-border/40 bg-rose-50/60 dark:bg-rose-950/20">
                <Map className="w-4 h-4 text-rose-500"/><span className="font-semibold text-sm">Interactive Map · {msg.location}</span>
                <span className="ml-auto text-[10px] text-muted-foreground/60 font-medium">Scroll & zoom</span>
              </div>
              <iframe src={msg.mapUrl} title={`Map of ${msg.location}`} className="w-full" style={{height:"360px"}} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen/>
              {msg.text&&<div className="px-4 py-3 text-sm text-muted-foreground border-t border-border/30 leading-relaxed">{formatItinerary(msg.text)}</div>}
            </>
          )}
          {!isMapMode&&hasRichData&&(
            <>
              {msg.images&&msg.images.length>0&&(
                <div className="relative h-36 overflow-hidden bg-muted">
                  <img src={msg.images[0]} alt={msg.location??""} className="w-full h-full object-cover" onError={e=>{(e.target as HTMLImageElement).style.display="none";}}/>
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/65"/>
                  <div className="absolute bottom-0 left-0 right-0 p-4"><h2 className="font-serif text-2xl font-bold text-white drop-shadow-lg">{msg.location}</h2></div>
                </div>
              )}
              <div className="p-4 space-y-4">
                {msg.audioBase64&&!msg.voiceFailed&&(
                  <button onClick={()=>audio.toggle(msg.audioBase64!,msg.id)} className={cn("w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all duration-200 text-sm font-semibold",isThisPlaying?"bg-primary/10 border-primary/35 text-primary":"glass-card border-border/40 text-foreground hover:border-primary/30 hover:text-primary")}>
                    {isThisPlaying?(
                      <><span className={cn("flex items-end gap-0.5 h-4",msgP?.iconColor)}><span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/></span><span className="flex-1 text-left">Playing voice guide…</span><Pause className="w-4 h-4 shrink-0"/>{audio.duration>0&&<span className="font-mono text-xs opacity-60">{fmtTime(audio.duration-audio.progress)}</span>}</>
                    ):(
                      <><Volume2 className="w-4 h-4 shrink-0"/><span className="flex-1 text-left">Listen to voice guide</span><Play className="w-4 h-4 shrink-0 opacity-50"/></>
                    )}
                  </button>
                )}
                {isThisPlaying&&audio.duration>0&&<div className="h-1 bg-border rounded-full overflow-hidden -mt-2"><div className="h-full bg-primary rounded-full transition-all duration-300" style={{width:`${(audio.progress/audio.duration)*100}%`}}/></div>}
                {msg.travelInfo&&<TravelInfoBlock info={msg.travelInfo}/>}
                {msg.roadmapImage&&(
                  <div className="rounded-xl overflow-hidden border border-border/40 shadow-sm">
                    <div className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-emerald-50 to-rose-50 dark:from-emerald-950/30 dark:to-rose-950/30 border-b border-border/40">
                      <span className="text-base">🗺</span><span className="font-semibold text-sm">AI Travel Roadmap</span>
                      <div className="ml-auto flex items-center gap-3 text-[10px] font-semibold">
                        <span className="flex items-center gap-1 text-emerald-600"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"/> Go Here</span>
                        <span className="flex items-center gap-1 text-rose-600"><span className="w-2 h-2 rounded-full bg-rose-500 inline-block"/> Avoid</span>
                      </div>
                    </div>
                    <img src={msg.roadmapImage} alt={`Roadmap for ${msg.location}`} className="w-full object-cover" onError={e=>{(e.target as HTMLImageElement).parentElement!.style.display="none";}}/>
                  </div>
                )}
                {msg.images&&msg.images.length>1&&<ImageGallery images={msg.images} location={msg.location!}/>}
                {msg.mapUrl&&<MapEmbed mapUrl={msg.mapUrl} location={msg.location!}/>}
                <ItineraryAccordion text={msg.text}/>
              </div>
            </>
          )}
          {!hasRichData&&(
            <div className="px-5 py-4">
              {formatItinerary(msg.text)}
              {msg.audioBase64&&!msg.voiceFailed&&(
                <button onClick={()=>audio.toggle(msg.audioBase64!,msg.id)} className={cn("mt-3 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all",isThisPlaying?"bg-primary/10 text-primary border-primary/25":"text-muted-foreground border-border/50 hover:text-primary hover:border-primary/30")}>
                  {isThisPlaying?<><span>⏸</span> Stop</>:<><Play className="w-3 h-3"/><Volume2 className="w-3 h-3"/> Play</>}
                </button>
              )}
            </div>
          )}
        </div>
        {msg.voiceFailed&&!isMapMode&&<span className="text-[10px] text-muted-foreground/40 px-1 flex items-center gap-1"><VolumeX className="w-3 h-3"/> Voice unavailable</span>}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Main
═══════════════════════════════════════════════════════════════ */
export default function Home() {
  const [messages,setMessages]=useState<Message[]>([]);
  const [personality,setPersonality]=useState<ChatRequestPersonality>("chill-friend");
  const [language,setLanguage]=useState<LangCode>("en");
  const [inputValue,setInputValue]=useState("");
  const [isListening,setIsListening]=useState(false);
  const [loadingStage,setLoadingStage]=useState(0);
  const scrollRef=useRef<HTMLDivElement>(null);
  const recognitionRef=useRef<any>(null);
  const loadingTimerRef=useRef<any>(null);
  const lastLocationRef=useRef<string|null>(null);
  const {toast}=useToast();
  const sendChat=useSendChat();
  const audio=useAudioPlayer();
  const activeP=PERSONALITIES.find(p=>p.id===personality)!;
  const activeLang=LANGUAGES.find(l=>l.code===language)!;
  const fmtTime=(s:number)=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,"0")}`;

  useEffect(()=>{ if(recognitionRef.current) recognitionRef.current.lang=activeLang.srLang; },[language,activeLang.srLang]);

  const switchPersonality=(newId:ChatRequestPersonality)=>{
    if(newId===personality||sendChat.isPending) return;
    setPersonality(newId);
    const loc=lastLocationRef.current;
    if(!loc) return;
    const p=PERSONALITIES.find(x=>x.id===newId)!;
    setMessages(prev=>[...prev,{id:`sys-${Date.now()}`,role:"system",text:`${p.emoji} Switched to ${p.label} · ${loc}`}]);
    setInputValue(""); audio.stop();
    sendChat.mutate({data:{message:AUTO_QUERIES[newId](loc),personality:newId,language}},{
      onSuccess:(data)=>{ if(data.location) lastLocationRef.current=data.location; const msgId=(Date.now()+1).toString(); const aiMsg:Message={id:msgId,role:"assistant",text:data.text,personality:newId,audioBase64:data.audioBase64,voiceFailed:data.voiceFailed,location:data.location,travelInfo:data.travelInfo,images:data.images,mapUrl:data.mapUrl,roadmapImage:data.roadmapImage}; setMessages(prev=>[...prev,aiMsg]); if(data.audioBase64&&!data.voiceFailed) audio.play(data.audioBase64,msgId); },
      onError:()=>toast({title:"Something went wrong",description:"Could not get a response.",variant:"destructive"}),
    });
  };

  useEffect(()=>{
    if(sendChat.isPending){ setLoadingStage(0); loadingTimerRef.current=setInterval(()=>setLoadingStage(s=>Math.min(s+1,LOADING_STAGES.length-1)),2000); }
    else clearInterval(loadingTimerRef.current);
    return ()=>clearInterval(loadingTimerRef.current);
  },[sendChat.isPending]);

  useEffect(()=>{
    if(!("SpeechRecognition" in window)&&!("webkitSpeechRecognition" in window)) return;
    const SR=(window as any).SpeechRecognition??(window as any).webkitSpeechRecognition;
    const rec=new SR(); rec.continuous=false; rec.interimResults=true; rec.lang=activeLang.srLang;
    rec.onresult=(e:any)=>{ let interim=""; for(let i=e.resultIndex;i<e.results.length;i++){ if(e.results[i].isFinal){const f=e.results[i][0].transcript.trim();setInputValue(f);setIsListening(false);submitText(f);return;} interim+=e.results[i][0].transcript; } setInputValue(interim); };
    rec.onend=()=>setIsListening(false);
    rec.onerror=(e:any)=>{ setIsListening(false); if(e.error!=="no-speech") toast({title:"Mic error",description:"Could not access microphone.",variant:"destructive"}); };
    recognitionRef.current=rec;
  },[]);

  useEffect(()=>{
    if(messages.length>0||sendChat.isPending) scrollRef.current?.scrollIntoView({behavior:"smooth"});
  },[messages,sendChat.isPending]);

  const toggleListen=()=>{
    if(sendChat.isPending) return;
    if(isListening){recognitionRef.current?.stop();setIsListening(false);return;}
    if(!recognitionRef.current){toast({title:"Not supported",description:"Speech recognition unavailable.",variant:"destructive"});return;}
    setInputValue("");setIsListening(true);recognitionRef.current.start();
  };

  const submitText=(text:string)=>{
    const trimmed=text.trim();
    if(!trimmed||sendChat.isPending) return;
    setMessages(prev=>[...prev,{id:Date.now().toString(),role:"user",text:trimmed}]);
    setInputValue(""); audio.stop();
    sendChat.mutate({data:{message:trimmed,personality,language}},{
      onSuccess:(data)=>{ if(data.location) lastLocationRef.current=data.location; const msgId=(Date.now()+1).toString(); const aiMsg:Message={id:msgId,role:"assistant",text:data.text,personality,audioBase64:data.audioBase64,voiceFailed:data.voiceFailed,location:data.location,travelInfo:data.travelInfo,images:data.images,mapUrl:data.mapUrl,roadmapImage:data.roadmapImage}; setMessages(prev=>[...prev,aiMsg]); if(data.audioBase64&&!data.voiceFailed) audio.play(data.audioBase64,msgId); },
      onError:()=>toast({title:"Something went wrong",description:"Could not get a response.",variant:"destructive"}),
    });
  };

  const isEmpty=messages.length===0&&!sendChat.isPending;

  return (
    <div className="travel-bg flex flex-col h-[100dvh] overflow-hidden">
      <div className="travel-orb travel-orb-1"/>
      <div className="travel-orb travel-orb-2"/>
      <div className="travel-orb travel-orb-3"/>

      {/* ── Header ─────────────────────────────────────── */}
      <header className="travel-content shrink-0 px-4 py-2.5 flex items-center justify-between header-glass z-20">
        <div className="flex items-center gap-2.5">
          <div className="relative w-9 h-9 rounded-xl brand-logo flex items-center justify-center shadow-md">
            <Globe className="w-4.5 h-4.5 text-white" style={{width:18,height:18}}/>
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white flex items-center justify-center">
              <span className="w-1 h-1 rounded-full bg-white animate-pulse"/>
            </span>
          </div>
          <div>
            <h1 className="font-serif text-sm font-bold leading-tight gradient-text">Wanderlust Voice</h1>
            <p className="text-[8px] text-muted-foreground/55 uppercase tracking-[0.22em] font-bold">AI Travel Companion</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isEmpty&&(
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full glass-card text-xs font-semibold">
              <img src={flagUrl(activeLang.flagCode)} alt={activeLang.name} className="w-5 h-3.5 rounded-sm object-cover shadow-sm"/>
              <span className="text-foreground/70">{activeLang.native}</span>
            </div>
          )}
          {audio.isPlaying&&(
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full glass-card">
              <span className="flex items-end gap-0.5 h-4 text-primary"><span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/></span>
              {audio.duration>0&&<span className="text-[10px] font-mono text-muted-foreground">{fmtTime(audio.duration-audio.progress)}</span>}
              <button onClick={audio.stop} className="w-5 h-5 rounded-full bg-primary/15 hover:bg-primary/25 flex items-center justify-center text-primary transition-colors"><VolumeX className="w-3 h-3"/></button>
            </div>
          )}
        </div>
      </header>

      <main className="travel-content flex-1 flex overflow-hidden">
        {/* ── Sidebar ────────────────────────────────── */}
        <aside className="shrink-0 w-52 hidden md:flex flex-col gap-1 p-3 border-r border-border/25 sidebar-glass overflow-y-auto z-10">
          <p className="text-[9px] font-bold text-muted-foreground/45 uppercase tracking-[0.2em] px-2 mb-1.5">Guide Mode</p>
          {PERSONALITIES.map(p=>{
            const active=personality===p.id;
            return (
              <button key={p.id} onClick={()=>switchPersonality(p.id)} disabled={sendChat.isPending}
                className={cn("w-full flex items-center gap-2.5 p-2.5 rounded-2xl text-left transition-all duration-200 border disabled:opacity-50 disabled:cursor-not-allowed",
                  active?`${p.activeBorder} personality-btn-active`:"border-transparent hover:bg-white/45 dark:hover:bg-white/5 opacity-60 hover:opacity-100")}>
                <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm text-base transition-all",active?`bg-gradient-to-br ${p.gradient}`:p.iconBg)}>
                  {p.emoji}
                </div>
                <div className="min-w-0">
                  <div className={cn("font-semibold text-sm leading-tight",active?"text-foreground":"text-foreground/75")}>{p.label}</div>
                  <div className="text-[9px] text-muted-foreground/55 truncate mt-0.5">{p.tagline}</div>
                </div>
                {active&&<div className="w-1.5 h-1.5 rounded-full bg-primary ml-auto shrink-0 animate-pulse"/>}
              </button>
            );
          })}
          <div className="mt-auto pt-3 border-t border-border/20">
            <p className="text-[9px] text-muted-foreground/30 text-center leading-relaxed">✈️ Speak or type any destination</p>
          </div>
        </aside>

        {/* ── Chat area ──────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Mobile mode strip */}
          <div className="md:hidden flex gap-2 px-3 py-2 border-b border-border/25 overflow-x-auto scrollbar-hide bg-background/40 backdrop-blur-sm shrink-0">
            {PERSONALITIES.map(p=>{const active=personality===p.id;return(
              <button key={p.id} onClick={()=>switchPersonality(p.id)} disabled={sendChat.isPending} className={cn("shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all disabled:opacity-50",active?"bg-primary text-white border-primary shadow-sm":"glass-card border-border/35 text-muted-foreground")}>
                <span>{p.emoji}</span>{p.label}
              </button>
            );})}
          </div>

          {/* ── EMPTY STATE — its own full flex-1 area ── */}
          {isEmpty&&(
            <div className="flex-1 overflow-y-auto relative">
              {/* Floating background icons */}
              <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
                {FLOAT_ICONS.map((fi,i)=>(
                  <span key={i} className="travel-icon-float absolute" style={{
                    top:(fi as any).top, left:(fi as any).left, right:(fi as any).right, bottom:(fi as any).bottom,
                    fontSize:fi.size,
                    ["--dur" as any]:fi.dur,
                    ["--delay" as any]:fi.delay,
                    ["--op-lo" as any]:"0.15",
                    ["--op-hi" as any]:fi.op,
                  }}>{fi.emoji}</span>
                ))}
              </div>

              {/* Content — top-aligned, always visible from scroll top */}
              <div className="relative z-10 flex flex-col items-center gap-4 text-center px-4 pt-8 pb-6">

                {/* Orbit icon */}
                <div className="relative flex items-center justify-center shrink-0" style={{width:82,height:82}}>
                  <div className="orbit-ring-1" style={{width:78,height:78,top:2,left:2}}>
                    <span className="orbit-dot" style={{top:-3,left:"50%",transform:"translateX(-50%)"}}/>
                  </div>
                  <div className="orbit-ring-2" style={{width:58,height:58,top:12,left:12}}>
                    <span className="orbit-dot" style={{width:4,height:4,bottom:-2,right:5,background:"#6366f1",boxShadow:"0 0 6px #6366f180"}}/>
                  </div>
                  <div className="hero-icon-wrap w-13 h-13 rounded-2xl brand-logo flex items-center justify-center z-10 shadow-xl relative" style={{width:52,height:52}}>
                    <Sparkles className="w-6 h-6 text-white"/>
                  </div>
                  <div className="absolute -bottom-1 -right-2 w-7 h-7 rounded-xl glass-card flex items-center justify-center shadow-md z-20 border border-white/60 dark:border-white/10 p-0.5">
                    <img src={flagUrl(activeLang.flagCode)} alt={activeLang.name} className="w-full h-auto rounded-sm object-cover"/>
                  </div>
                </div>

                {/* Heading */}
                <div className="space-y-1.5">
                  <h2 className="font-serif text-4xl font-bold gradient-text leading-tight">{activeLang.heading}</h2>
                  <p className="text-muted-foreground/65 text-sm">{activeLang.sub}</p>
                  <div className="flex justify-center">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-800/30 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold backdrop-blur-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"/>
                      Voice · Photos · Map · Guide
                    </span>
                  </div>
                </div>

                {/* Language picker */}
                <div className="w-full flex justify-center">
                  <LanguagePicker selected={language} onChange={setLanguage}/>
                </div>

                {/* Sample prompts */}
                <div className="flex flex-wrap justify-center gap-2 max-w-[440px]">
                  {SAMPLE_PROMPTS.map(p=>(
                    <button key={p.text} onClick={()=>submitText(p.text)} className="prompt-chip flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-foreground/70">
                      <span>{p.icon}</span>{p.text}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Messages (only shown when there are messages/loading) ── */}
          {!isEmpty&&(
            <div className="flex-1 overflow-y-auto px-4 md:px-5 py-4 space-y-4">
              {messages.map(msg=>{
                const msgP=PERSONALITIES.find(p=>p.id===msg.personality);
                if(msg.role==="system") return (
                  <div key={msg.id} className="flex items-center gap-3 py-1 msg-in">
                    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-border/50 to-transparent"/>
                    <span className="text-[10px] font-bold text-muted-foreground/45 uppercase tracking-wider whitespace-nowrap px-2">{msg.text}</span>
                    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-border/50 to-transparent"/>
                  </div>
                );
                if(msg.role==="user") return (
                  <div key={msg.id} className="flex flex-row-reverse gap-2.5 msg-in">
                    <div className="flex flex-col items-end gap-1 max-w-[75%]">
                      <span className="text-[10px] text-muted-foreground/45 font-bold uppercase tracking-wider px-1">You</span>
                      <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm shadow-md text-sm leading-relaxed text-white" style={{background:"linear-gradient(135deg,hsl(22 90% 55%),hsl(35 100% 50%))"}}>{msg.text}</div>
                    </div>
                  </div>
                );
                return <RichResponseCard key={msg.id} msg={msg} audio={audio} msgP={msgP}/>;
              })}

              {sendChat.isPending&&(
                <div className="flex gap-2.5 msg-in">
                  <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 border border-border/25 mt-5 shadow-sm",activeP.iconBg)}>{activeP.emoji}</div>
                  <div className="flex flex-col gap-1 items-start">
                    <span className="text-[10px] text-muted-foreground/45 font-bold uppercase tracking-wider px-1">{activeP.label}</span>
                    <div className="glass-card rounded-2xl rounded-tl-sm px-5 py-4 min-w-[220px]">
                      <div className="flex items-center gap-3">
                        <div className="flex items-end gap-1 h-5"><span className="think-dot w-2 h-2 rounded-full bg-primary/40"/><span className="think-dot w-2 h-2 rounded-full bg-primary/65"/><span className="think-dot w-2 h-2 rounded-full bg-primary/90"/></div>
                        <div>
                          <p className="text-xs font-semibold text-foreground">{LOADING_STAGES[loadingStage].icon} {LOADING_STAGES[loadingStage].text}</p>
                          <div className="h-1 w-28 bg-muted rounded-full overflow-hidden mt-1.5"><div className="h-full w-1/3 bg-gradient-to-r from-primary/40 to-primary rounded-full" style={{animation:"shimmer 1.4s ease-in-out infinite"}}/></div>
                        </div>
                      </div>
                      <div className="flex gap-1 mt-3">{LOADING_STAGES.map((_,i)=><div key={i} className={cn("h-1 flex-1 rounded-full transition-all duration-500",i<=loadingStage?"bg-primary":"bg-border/35")}/>)}</div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={scrollRef} className="h-1"/>
            </div>
          )}

          {/* ── Input bar ────────────────────────────── */}
          <div className="shrink-0 px-4 pb-4 pt-2.5 border-t border-border/20 bg-background/45 backdrop-blur-xl">
            <div className="max-w-3xl mx-auto space-y-2">
              {isListening&&(
                <div className="flex items-center justify-center gap-2 py-1 text-primary text-sm font-semibold">
                  <span className="flex items-end gap-0.5 h-4"><span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/></span>
                  Listening… speak your destination
                </div>
              )}
              <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                  {isListening&&(<><span className="mic-ring"/><span className="mic-ring mic-ring-2"/><span className="mic-ring mic-ring-3"/></>)}
                  <button onClick={toggleListen} disabled={sendChat.isPending} style={{width:52,height:52}} className={cn("relative rounded-full flex items-center justify-center z-10 mic-btn",isListening&&"listening",sendChat.isPending&&"opacity-50 cursor-not-allowed")}>
                    {sendChat.isPending?<Clock className="w-5 h-5 text-white/70" style={{animation:"spin 2s linear infinite"}}/>:isListening?<MicOff className="w-5 h-5 text-white"/>:<Mic className="w-5 h-5 text-white"/>}
                  </button>
                </div>
                <form onSubmit={e=>{e.preventDefault();submitText(inputValue);}} className="flex-1 flex items-center gap-2.5 input-glass rounded-2xl pl-4 pr-2 py-2.5">
                  <img src={flagUrl(activeLang.flagCode)} alt={activeLang.name} className="w-6 h-4 rounded-sm object-cover shadow-sm shrink-0"/>
                  <input type="text" value={inputValue} onChange={e=>setInputValue(e.target.value)}
                    placeholder={isListening?"Listening…":`Ask ${activeP.label} — try "Plan a trip to Switzerland"`}
                    disabled={isListening||sendChat.isPending}
                    className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground/40 disabled:opacity-50"/>
                  <Button type="submit" size="icon" disabled={!inputValue.trim()||sendChat.isPending} className="w-9 h-9 rounded-xl shrink-0 disabled:opacity-30 shadow-sm border-none" style={{background:"linear-gradient(135deg,hsl(22 90% 55%),hsl(35 100% 50%))"}}>
                    <Send className="w-3.5 h-3.5"/>
                  </Button>
                </form>
              </div>
              <p className="text-[10px] text-muted-foreground/30 text-center font-medium">
                {isListening?"Tap mic to cancel  •  Speak clearly":`${activeLang.native}  ·  🎙 Speak or type  ·  📸 Photos  ·  🗺 Map  ·  🔊 Voice`}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
