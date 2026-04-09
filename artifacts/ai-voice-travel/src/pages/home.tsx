import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { useSendChat, ChatRequestPersonality, TravelInfo } from "@workspace/api-client-react";
import {
  Mic, MicOff, Send, Globe, MapPin, Landmark, Wallet, Coffee,
  VolumeX, Sparkles, Plane, Clock, Play, Pause,
  Sun, IndianRupee, Languages, Building2, ChevronDown, ChevronUp,
  Volume2, Map, Camera, Utensils, Star, LogOut, PenSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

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
  voiceMode?: boolean;
};

/* ═══════════════════════════════════════════════════════════════
   Personality config
═══════════════════════════════════════════════════════════════ */
const PERSONALITIES: {
  id: ChatRequestPersonality;
  label: string;
  emoji: string;
  icon: React.FC<{ className?: string }>;
  tagline: string;
  iconBg: string;
  iconColor: string;
  activeBorder: string;
}[] = [
  { id: "chill-friend",   label: "Chill Friend",   emoji: "☕", icon: Coffee,   tagline: "Casual, fun travel buddy",        iconBg: "bg-sky-100 dark:bg-sky-900/50",     iconColor: "text-sky-600 dark:text-sky-400",     activeBorder: "border-sky-300 dark:border-sky-700" },
  { id: "history-guide",  label: "History Guide",  emoji: "🏛", icon: Landmark, tagline: "Deep history & culture",          iconBg: "bg-amber-100 dark:bg-amber-900/50", iconColor: "text-amber-600 dark:text-amber-400", activeBorder: "border-amber-300 dark:border-amber-700" },
  { id: "budget-planner", label: "Budget Planner", emoji: "💰", icon: Wallet,   tagline: "Full cost breakdown in ₹",        iconBg: "bg-emerald-100 dark:bg-emerald-900/50", iconColor: "text-emerald-600 dark:text-emerald-400", activeBorder: "border-emerald-300 dark:border-emerald-700" },
  { id: "local-expert",   label: "Local Expert",   emoji: "📍", icon: MapPin,   tagline: "Hidden gems & insider tips",      iconBg: "bg-violet-100 dark:bg-violet-900/50", iconColor: "text-violet-600 dark:text-violet-400",   activeBorder: "border-violet-300 dark:border-violet-700" },
  { id: "map-mode",       label: "Map Mode",       emoji: "🗺",  icon: Map,      tagline: "Explore the interactive map",     iconBg: "bg-rose-100 dark:bg-rose-900/50",   iconColor: "text-rose-600 dark:text-rose-400",   activeBorder: "border-rose-300 dark:border-rose-700" },
];


const LANGUAGES = [
  { code: "en", flag: "🇬🇧", native: "English" },
  { code: "de", flag: "🇩🇪", native: "Deutsch" },
  { code: "es", flag: "🇪🇸", native: "Español" },
  { code: "fr", flag: "🇫🇷", native: "Français" },
  { code: "it", flag: "🇮🇹", native: "Italiano" },
  { code: "pl", flag: "🇵🇱", native: "Polski" },
  { code: "hi", flag: "🇮🇳", native: "हिन्दी" },
  { code: "ko", flag: "🇰🇷", native: "한국어" },
] as const;

type LangCode = typeof LANGUAGES[number]["code"];

const LANG_PLACEHOLDER: Record<LangCode, string> = {
  en: 'try "Plan a trip to Switzerland"',
  de: 'z.B. "Reise nach der Schweiz"',
  es: 'p.ej. "Viaje a Suiza"',
  fr: 'p.ex. "Voyage en Suisse"',
  it: 'es. "Viaggio in Svizzera"',
  pl: 'np. "Podróż do Szwajcarii"',
  hi: '"स्विट्ज़रलैंड की यात्रा"',
  ko: '예: "스위스 여행 계획"',
};

type SamplePrompt = { icon: string; text: string };
type UIStrings = {
  heading: string; subheading: string; chooseLang: string;
  guideMode: string; sidebarHint: string;
  listening: string; tapMicCancel: string; inputHint: string;
  you: string; voicePlay: string; voicePlaying: string;
  roadmapTitle: string; goHere: string; avoid: string;
  fullItinerary: string; scrollExplore: string; voiceUnavailable: string;
  loading: [string, string, string, string];
  samplePrompts: [SamplePrompt, SamplePrompt, SamplePrompt, SamplePrompt, SamplePrompt];
};

const UI_STRINGS: Record<LangCode, UIStrings> = {
  en: {
    heading: "Where to next?",
    subheading: "Speak or type a destination. Get travel info, photos, an interactive map, and a voice guide — all at once.",
    chooseLang: "🌐 Choose your language",
    guideMode: "Guide Mode",
    sidebarHint: "Speak a destination to get travel info, photos, map & voice guide.",
    listening: "Listening… speak your destination",
    tapMicCancel: "Tap mic again to cancel",
    inputHint: "🎙 Speak a destination  •  Enter to send  •  Get photos, map & voice guide",
    you: "You", voicePlay: "Listen to voice guide", voicePlaying: "Playing voice guide…",
    roadmapTitle: "AI Travel Roadmap", goHere: "Go Here", avoid: "Avoid",
    fullItinerary: "Full Itinerary", scrollExplore: "Scroll & zoom to explore",
    voiceUnavailable: "Voice unavailable",
    loading: ["Planning your route…", "Finding the best spots…", "Curating photos & map…", "Preparing your voice guide…"],
    samplePrompts: [
      { icon: "🏔", text: "Plan a trip to Switzerland" },
      { icon: "🏖", text: "2 days in Bali on a budget" },
      { icon: "🏯", text: "Historical tour of Kyoto" },
      { icon: "🌿", text: "Hidden gems in Kerala" },
      { icon: "🎒", text: "Backpacking across South-East Asia" },
    ],
  },
  de: {
    heading: "Wohin als nächstes?",
    subheading: "Sprich oder tippe ein Reiseziel. Erhalte Infos, Fotos, eine interaktive Karte und einen Sprachführer — alles auf einmal.",
    chooseLang: "🌐 Sprache wählen",
    guideMode: "Reiseführer",
    sidebarHint: "Nenne ein Ziel für Reiseinfos, Fotos, Karte & Sprachführer.",
    listening: "Höre zu… sprich dein Reiseziel",
    tapMicCancel: "Mikrofon erneut tippen zum Abbrechen",
    inputHint: "🎙 Ziel sprechen  •  Enter senden  •  Fotos, Karte & Sprachführer",
    you: "Du", voicePlay: "Sprachführer anhören", voicePlaying: "Sprachführer läuft…",
    roadmapTitle: "KI-Reisekarte", goHere: "Hingehen", avoid: "Meiden",
    fullItinerary: "Vollständiger Reiseplan", scrollExplore: "Scrollen & zoomen zum Erkunden",
    voiceUnavailable: "Sprache nicht verfügbar",
    loading: ["Route wird geplant…", "Beste Orte werden gesucht…", "Fotos & Karte werden vorbereitet…", "Sprachführer wird vorbereitet…"],
    samplePrompts: [
      { icon: "🏔", text: "Reise in die Schweiz planen" },
      { icon: "🏖", text: "2 Tage auf Bali mit kleinem Budget" },
      { icon: "🏯", text: "Historische Tour durch Kyoto" },
      { icon: "🌿", text: "Verborgene Schätze in Kerala" },
      { icon: "🎒", text: "Backpacking durch Südostasien" },
    ],
  },
  es: {
    heading: "¿A dónde ir?",
    subheading: "Habla o escribe un destino. Obtén información de viaje, fotos, mapa interactivo y guía de voz — todo a la vez.",
    chooseLang: "🌐 Elige tu idioma",
    guideMode: "Modo guía",
    sidebarHint: "Habla un destino para obtener info, fotos, mapa y guía de voz.",
    listening: "Escuchando… habla tu destino",
    tapMicCancel: "Toca el micrófono otra vez para cancelar",
    inputHint: "🎙 Habla un destino  •  Enter para enviar  •  Fotos, mapa y guía de voz",
    you: "Tú", voicePlay: "Escuchar guía de voz", voicePlaying: "Reproduciendo guía…",
    roadmapTitle: "Mapa de viaje IA", goHere: "Ir aquí", avoid: "Evitar",
    fullItinerary: "Itinerario completo", scrollExplore: "Desplaza y haz zoom para explorar",
    voiceUnavailable: "Voz no disponible",
    loading: ["Planificando tu ruta…", "Buscando los mejores lugares…", "Preparando fotos y mapa…", "Preparando tu guía de voz…"],
    samplePrompts: [
      { icon: "🏔", text: "Planear un viaje a Suiza" },
      { icon: "🏖", text: "2 días en Bali con presupuesto bajo" },
      { icon: "🏯", text: "Tour histórico por Kioto" },
      { icon: "🌿", text: "Joyas ocultas en Kerala" },
      { icon: "🎒", text: "Mochilero por el Sudeste Asiático" },
    ],
  },
  fr: {
    heading: "Où aller ensuite ?",
    subheading: "Parlez ou tapez une destination. Obtenez des infos voyage, photos, carte interactive et guide vocal — en une seule fois.",
    chooseLang: "🌐 Choisissez votre langue",
    guideMode: "Mode guide",
    sidebarHint: "Dites une destination pour infos, photos, carte & guide vocal.",
    listening: "J'écoute… parlez votre destination",
    tapMicCancel: "Touchez à nouveau le micro pour annuler",
    inputHint: "🎙 Parlez une destination  •  Entrée pour envoyer  •  Photos, carte & guide",
    you: "Vous", voicePlay: "Écouter le guide vocal", voicePlaying: "Lecture du guide…",
    roadmapTitle: "Carte de voyage IA", goHere: "Aller ici", avoid: "Éviter",
    fullItinerary: "Itinéraire complet", scrollExplore: "Faites défiler et zoomez pour explorer",
    voiceUnavailable: "Voix indisponible",
    loading: ["Planification de l'itinéraire…", "Recherche des meilleurs endroits…", "Préparation des photos et carte…", "Préparation du guide vocal…"],
    samplePrompts: [
      { icon: "🏔", text: "Planifier un voyage en Suisse" },
      { icon: "🏖", text: "2 jours à Bali avec petit budget" },
      { icon: "🏯", text: "Visite historique de Kyoto" },
      { icon: "🌿", text: "Trésors cachés du Kerala" },
      { icon: "🎒", text: "Sac à dos en Asie du Sud-Est" },
    ],
  },
  it: {
    heading: "Dove andare?",
    subheading: "Parla o digita una destinazione. Ottieni info viaggio, foto, mappa interattiva e guida vocale — tutto in una volta.",
    chooseLang: "🌐 Scegli la tua lingua",
    guideMode: "Modalità guida",
    sidebarHint: "Parla una destinazione per info, foto, mappa e guida vocale.",
    listening: "In ascolto… parla la tua destinazione",
    tapMicCancel: "Tocca di nuovo il microfono per annullare",
    inputHint: "🎙 Parla una destinazione  •  Invio per inviare  •  Foto, mappa e guida",
    you: "Tu", voicePlay: "Ascolta la guida vocale", voicePlaying: "Riproduzione guida…",
    roadmapTitle: "Mappa di viaggio IA", goHere: "Vai qui", avoid: "Evita",
    fullItinerary: "Itinerario completo", scrollExplore: "Scorri e ingrandisci per esplorare",
    voiceUnavailable: "Voce non disponibile",
    loading: ["Pianificazione del percorso…", "Ricerca dei migliori posti…", "Preparazione foto e mappa…", "Preparazione guida vocale…"],
    samplePrompts: [
      { icon: "🏔", text: "Pianifica un viaggio in Svizzera" },
      { icon: "🏖", text: "2 giorni a Bali con budget basso" },
      { icon: "🏯", text: "Tour storico di Kyoto" },
      { icon: "🌿", text: "Gemme nascoste del Kerala" },
      { icon: "🎒", text: "Zaino in spalla nel Sud-Est Asiatico" },
    ],
  },
  pl: {
    heading: "Dokąd jedziesz?",
    subheading: "Mów lub wpisz cel podróży. Uzyskaj informacje, zdjęcia, mapę interaktywną i przewodnik głosowy — wszystko naraz.",
    chooseLang: "🌐 Wybierz język",
    guideMode: "Tryb przewodnika",
    sidebarHint: "Powiedz cel, aby uzyskać info, zdjęcia, mapę i przewodnik głosowy.",
    listening: "Słucham… mów swój cel",
    tapMicCancel: "Dotknij mikrofonu ponownie, aby anulować",
    inputHint: "🎙 Mów cel  •  Enter, aby wysłać  •  Zdjęcia, mapa i przewodnik",
    you: "Ty", voicePlay: "Słuchaj przewodnika głosowego", voicePlaying: "Odtwarzanie przewodnika…",
    roadmapTitle: "Mapa podróży AI", goHere: "Idź tu", avoid: "Unikaj",
    fullItinerary: "Pełny plan podróży", scrollExplore: "Przewiń i powiększ, aby eksplorować",
    voiceUnavailable: "Głos niedostępny",
    loading: ["Planowanie trasy…", "Szukanie najlepszych miejsc…", "Przygotowanie zdjęć i mapy…", "Przygotowanie przewodnika głosowego…"],
    samplePrompts: [
      { icon: "🏔", text: "Zaplanuj podróż do Szwajcarii" },
      { icon: "🏖", text: "2 dni na Bali z małym budżetem" },
      { icon: "🏯", text: "Historyczna wycieczka po Kioto" },
      { icon: "🌿", text: "Ukryte perełki Kerali" },
      { icon: "🎒", text: "Podróż z plecakiem przez Azję Południowo-Wschodnią" },
    ],
  },
  hi: {
    heading: "अब कहाँ जाएं?",
    subheading: "अपनी मंज़िल बोलें या टाइप करें। पाएं यात्रा जानकारी, फोटो, इंटरेक्टिव मैप और वॉयस गाइड — एक साथ।",
    chooseLang: "🌐 अपनी भाषा चुनें",
    guideMode: "गाइड मोड",
    sidebarHint: "यात्रा जानकारी, फोटो, मैप और वॉयस गाइड के लिए मंज़िल बोलें।",
    listening: "सुन रहा हूँ… अपनी मंज़िल बोलें",
    tapMicCancel: "रद्द करने के लिए माइक दोबारा दबाएं",
    inputHint: "🎙 मंज़िल बोलें  •  Enter करें  •  फोटो, मैप और वॉयस गाइड पाएं",
    you: "आप", voicePlay: "वॉयस गाइड सुनें", voicePlaying: "वॉयस गाइड चल रहा है…",
    roadmapTitle: "AI ट्रैवल रोडमैप", goHere: "यहाँ जाएं", avoid: "बचें",
    fullItinerary: "पूरा यात्रा कार्यक्रम", scrollExplore: "देखने के लिए स्क्रॉल करें",
    voiceUnavailable: "वॉयस उपलब्ध नहीं",
    loading: ["रूट प्लान हो रहा है…", "बेहतरीन जगहें ढूंढ रहे हैं…", "फोटो और मैप तैयार हो रहे हैं…", "वॉयस गाइड तैयार हो रहा है…"],
    samplePrompts: [
      { icon: "🏔", text: "स्विट्ज़रलैंड की यात्रा प्लान करें" },
      { icon: "🏖", text: "बजट में बाली में 2 दिन" },
      { icon: "🏯", text: "क्योटो का ऐतिहासिक दौरा" },
      { icon: "🌿", text: "केरल के छुपे हुए रत्न" },
      { icon: "🎒", text: "दक्षिण-पूर्व एशिया में बैकपैकिंग" },
    ],
  },
  ko: {
    heading: "다음 여행지는?",
    subheading: "목적지를 말하거나 입력하세요. 여행 정보, 사진, 지도, 음성 가이드를 한번에 받아보세요.",
    chooseLang: "🌐 언어 선택",
    guideMode: "가이드 모드",
    sidebarHint: "목적지를 말하면 여행 정보, 사진, 지도 & 음성 가이드를 제공합니다.",
    listening: "듣고 있습니다… 목적지를 말씀하세요",
    tapMicCancel: "취소하려면 마이크를 다시 누르세요",
    inputHint: "🎙 목적지 말하기  •  Enter로 전송  •  사진, 지도 & 음성 가이드",
    you: "나", voicePlay: "음성 가이드 듣기", voicePlaying: "음성 가이드 재생 중…",
    roadmapTitle: "AI 여행 지도", goHere: "여기 가기", avoid: "피하기",
    fullItinerary: "전체 일정", scrollExplore: "스크롤하고 확대하여 탐색",
    voiceUnavailable: "음성 사용 불가",
    loading: ["경로 계획 중…", "최고의 명소 찾는 중…", "사진 & 지도 준비 중…", "음성 가이드 준비 중…"],
    samplePrompts: [
      { icon: "🏔", text: "스위스 여행 계획" },
      { icon: "🏖", text: "발리 2일 저예산 여행" },
      { icon: "🏯", text: "교토 역사 투어" },
      { icon: "🌿", text: "케랄라의 숨겨진 보석" },
      { icon: "🎒", text: "동남아시아 배낭여행" },
    ],
  },
};

/* ── Follow-up quick-answer chips ──────────────────────────────────── */
const FOLLOW_UP_CHIPS = [
  { icon: "🌤", label: "Best time to visit?" },
  { icon: "💰", label: "Budget?" },
  { icon: "💎", label: "Hidden gems?" },
  { icon: "🚗", label: "How to reach?" },
  { icon: "🍜", label: "Local food?" },
];

const AUTO_QUERIES: Record<ChatRequestPersonality, (loc: string) => string> = {
  "chill-friend":   (loc) => `Give me a fun and relaxed travel guide for ${loc}`,
  "history-guide":  (loc) => `Tell me about the deep history, dynasties, and cultural past of ${loc}`,
  "budget-planner": (loc) => `Give me a complete budget breakdown in INR for visiting ${loc} — flights, hotels, food, transport, activities, everything`,
  "local-expert":   (loc) => `I want insider tips for ${loc} — hidden spots, where locals actually eat, what tourists should avoid, and real budget tricks only a local would know`,
  "map-mode":       (loc) => `Show me the map and key areas of ${loc}`,
};

/* ═══════════════════════════════════════════════════════════════
   Itinerary formatter (markdown → React)
═══════════════════════════════════════════════════════════════ */
function inlineParse(text: string): React.ReactNode {
  return text.split(/(\*\*.*?\*\*|\*.*?\*|₹[\d,]+(?:\s*[-–]\s*₹[\d,]+)?(?:\/\w+)?)/g).map((seg, i) => {
    if (seg.startsWith("**") && seg.endsWith("**"))
      return <strong key={i} className="font-semibold text-foreground">{seg.slice(2, -2)}</strong>;
    if (seg.startsWith("*") && seg.endsWith("*"))
      return <em key={i}>{seg.slice(1, -1)}</em>;
    if (/^₹/.test(seg))
      return <span key={i} className="font-semibold text-emerald-600 dark:text-emerald-400">{seg}</span>;
    return seg;
  });
}

function formatItinerary(text: string) {
  const lines = text.split("\n");
  const out: React.ReactNode[] = [];
  let bullets: string[] = [];

  const flush = (k: string) => {
    if (!bullets.length) return;
    out.push(
      <ul key={k} className="space-y-1.5 my-2 pl-1">
        {bullets.map((b, i) => (
          <li key={i} className="flex gap-2 text-sm text-foreground/80 leading-relaxed">
            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-primary/50 shrink-0" />
            <span>{inlineParse(b)}</span>
          </li>
        ))}
      </ul>
    );
    bullets = [];
  };

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (!line) { flush(`bl-${idx}`); return; }
    if (/^#\s/.test(line)) { flush(`bl-${idx}`); out.push(<h1 key={idx} className="font-serif text-xl font-bold mt-1 mb-3">{line.replace(/^#+\s*/, "").replace(/\*\*/g, "")}</h1>); return; }
    if (/^#{2,3}\s/.test(line)) { flush(`bl-${idx}`); out.push(<p key={idx} className="font-semibold text-xs text-muted-foreground uppercase tracking-wide mt-4 mb-1">{line.replace(/^#{2,4}\s*/, "").replace(/\*\*/g, "")}</p>); return; }
    const dayMatch = line.match(/^\*{0,2}Day\s+(\d+)[\s:–*]*(.*?)\*{0,2}$/i);
    if (dayMatch) {
      flush(`bl-${idx}`);
      out.push(
        <div key={idx} className="flex items-center gap-3 bg-primary/8 border border-primary/15 rounded-xl px-4 py-2.5 mt-4 mb-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <span className="text-white font-bold text-sm">{dayMatch[1]}</span>
          </div>
          <span className="font-semibold text-foreground text-sm">{dayMatch[2].replace(/\*\*/g, "").trim() || `Day ${dayMatch[1]}`}</span>
        </div>
      );
      return;
    }
    if (/^[-•*]\s/.test(line)) { bullets.push(line.replace(/^[-•*]\s/, "")); return; }
    if (/^\d+\.\s/.test(line)) { flush(`bl-${idx}`); out.push(<p key={idx} className="text-sm text-foreground/80 leading-relaxed my-1 pl-2 border-l-2 border-primary/30">{inlineParse(line.replace(/^\d+\.\s/, ""))}</p>); return; }
    if (/^---+$/.test(line)) { flush(`bl-${idx}`); out.push(<hr key={idx} className="border-border/40 my-3" />); return; }
    flush(`bl-${idx}`);
    out.push(<p key={idx} className="text-sm text-foreground/80 leading-relaxed my-1">{inlineParse(line)}</p>);
  });
  flush("final");
  return <div className="space-y-0.5">{out}</div>;
}

/* ═══════════════════════════════════════════════════════════════
   Audio player hook
═══════════════════════════════════════════════════════════════ */
function useAudioPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const raf = useRef<number>(0);

  const tick = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    setProgress(a.currentTime);
    if (!a.paused) raf.current = requestAnimationFrame(tick);
  }, []);

  const play = useCallback((base64: string, id: string) => {
    audioRef.current?.pause();
    cancelAnimationFrame(raf.current);
    const a = new Audio("data:audio/mpeg;base64," + base64);
    audioRef.current = a;
    a.onloadedmetadata = () => setDuration(a.duration || 0);
    a.onplay = () => { setPlayingId(id); setProgress(0); raf.current = requestAnimationFrame(tick); };
    a.onended = () => { setPlayingId(null); setProgress(0); cancelAnimationFrame(raf.current); };
    a.onpause = () => { setPlayingId(null); cancelAnimationFrame(raf.current); };
    a.play().catch(() => setPlayingId(null));
  }, [tick]);

  const stop = useCallback(() => {
    audioRef.current?.pause();
    setPlayingId(null);
    cancelAnimationFrame(raf.current);
  }, []);

  const toggle = useCallback((base64: string, id: string) => {
    if (playingId === id) stop(); else play(base64, id);
  }, [playingId, play, stop]);

  return { playingId, progress, duration, play, stop, toggle, isPlaying: !!playingId };
}

/* ═══════════════════════════════════════════════════════════════
   Travel info card block
═══════════════════════════════════════════════════════════════ */
function TravelInfoBlock({ info, location }: { info: TravelInfo; location: string }) {
  return (
    <div className="space-y-3">
      {/* Stat grid */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { icon: Building2, label: "Capital / Hub", value: info.capital, color: "text-blue-500" },
          { icon: Sun,       label: "Best Time",     value: info.bestTime, color: "text-amber-500" },
          { icon: IndianRupee, label: "Avg Budget",  value: info.avgBudget, color: "text-emerald-500" },
          { icon: Languages,  label: "Currency",     value: info.currency, color: "text-violet-500" },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-muted/50 rounded-xl p-3 border border-border/40">
            <div className="flex items-center gap-1.5 mb-1">
              <Icon className={cn("w-3.5 h-3.5", color)} />
              <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wide">{label}</span>
            </div>
            <p className="text-sm font-semibold text-foreground leading-tight">{value}</p>
          </div>
        ))}
      </div>

      {/* Language */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
        <Languages className="w-3.5 h-3.5" />
        <span><strong className="text-foreground">Language:</strong> {info.language}</span>
      </div>

      {/* Top places */}
      {info.topPlaces?.length > 0 && (
        <div>
          <div className="flex items-center gap-1.5 mb-2 px-1">
            <Star className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Top Places</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {info.topPlaces.map(place => (
              <span key={place} className="px-2.5 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full text-xs font-medium">
                {place}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Cuisine */}
      {info.cuisine?.length > 0 && (
        <div>
          <div className="flex items-center gap-1.5 mb-2 px-1">
            <Utensils className="w-3.5 h-3.5 text-orange-400" />
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Must-Try Food</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {info.cuisine.map(dish => (
              <span key={dish} className="px-2.5 py-1 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-800/40 rounded-full text-xs font-medium">
                {dish}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Image gallery
═══════════════════════════════════════════════════════════════ */
function ImageGallery({ images, location }: { images: string[]; location: string }) {
  const [loaded, setLoaded] = useState<Record<number, boolean>>({});
  const [errored, setErrored] = useState<Record<number, boolean>>({});
  const visible = images.filter((_, i) => !errored[i]).slice(0, 6);

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        <Camera className="w-3.5 h-3.5 text-primary/60" />
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Photos of {location}</span>
      </div>
      <div className="grid grid-cols-3 gap-1.5 rounded-xl overflow-hidden">
        {images.slice(0, 6).map((src, i) => (
          <div key={i} className={cn("relative bg-muted overflow-hidden", i === 0 ? "col-span-2 row-span-2 aspect-video" : "aspect-square")}>
            {!loaded[i] && !errored[i] && (
              <div className="absolute inset-0 bg-muted animate-pulse" />
            )}
            {!errored[i] && (
              <img
                src={src}
                alt={`${location} photo ${i + 1}`}
                className={cn("w-full h-full object-cover transition-opacity duration-500 hover:scale-105 transition-transform", loaded[i] ? "opacity-100" : "opacity-0")}
                onLoad={() => setLoaded(prev => ({ ...prev, [i]: true }))}
                onError={() => setErrored(prev => ({ ...prev, [i]: true }))}
                loading="lazy"
              />
            )}
            {errored[i] && (
              <div className="absolute inset-0 flex items-center justify-center bg-muted/80">
                <Camera className="w-5 h-5 text-muted-foreground/30" />
              </div>
            )}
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
  const [show, setShow] = useState(false);
  return (
    <div>
      <button
        onClick={() => setShow(v => !v)}
        className="w-full flex items-center justify-between gap-2 py-2 px-3 rounded-xl bg-muted/50 border border-border/40 hover:bg-muted transition-colors text-sm"
      >
        <div className="flex items-center gap-2">
          <Map className="w-4 h-4 text-primary" />
          <span className="font-medium">{show ? "Hide" : "Show"} Map of {location}</span>
        </div>
        {show ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>
      {show && (
        <div className="mt-2 rounded-xl overflow-hidden border border-border/40 shadow-sm">
          <iframe
            src={mapUrl}
            title={`Map of ${location}`}
            className="w-full h-56"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Itinerary accordion
═══════════════════════════════════════════════════════════════ */
function ItineraryAccordion({ text, t }: { text: string; t: UIStrings }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-border/50 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 bg-card hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Plane className="w-4 h-4 text-primary" />
          <span className="font-semibold text-sm">{t.fullItinerary}</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>
      {open && (
        <div className="px-4 pb-4 pt-1 bg-card border-t border-border/40">
          {formatItinerary(text)}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Rich AI response card
═══════════════════════════════════════════════════════════════ */
function RichResponseCard({ msg, audio, msgP, t, onFollowUp }: {
  msg: Message;
  audio: ReturnType<typeof useAudioPlayer>;
  msgP: typeof PERSONALITIES[0] | undefined;
  t: UIStrings;
  onFollowUp: (q: string) => void;
}) {
  const isThisPlaying = audio.playingId === msg.id;
  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  const hasRichData = !!(msg.location && (msg.travelInfo || (msg.images && msg.images.length > 0) || msg.mapUrl));
  const isMapMode = msg.personality === "map-mode";

  return (
    <div className="flex gap-2.5 msg-in">
      {/* Avatar */}
      <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 mt-5 border border-border/40", msgP?.iconBg ?? "bg-muted")}>
        {msgP?.emoji ?? "🤖"}
      </div>

      <div className="flex flex-col gap-1.5 max-w-[88%] min-w-0">
        {/* Label + location badge */}
        <div className="flex items-center gap-2 px-1">
          <span className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-wider">
            {msgP?.label ?? "AI Guide"}
          </span>
          {msg.location && (
            <span className="flex items-center gap-1 text-[10px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">
              <MapPin className="w-2.5 h-2.5" />{msg.location}
            </span>
          )}
        </div>

        {/* Main card */}
        <div className="bg-card border border-border/50 rounded-2xl rounded-tl-sm shadow-sm overflow-hidden">

          {/* ── Map Mode: full-height map as hero ── */}
          {isMapMode && msg.mapUrl && (
            <>
              <div className="relative">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-border/40 bg-rose-50/50 dark:bg-rose-950/20">
                  <Map className="w-4 h-4 text-rose-500" />
                  <span className="font-semibold text-sm">Interactive Map · {msg.location}</span>
                  <span className="ml-auto text-[10px] text-muted-foreground/60 font-medium">{t.scrollExplore}</span>
                </div>
                <iframe
                  src={msg.mapUrl}
                  title={`Map of ${msg.location}`}
                  className="w-full"
                  style={{ height: "360px" }}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
              {msg.text && (
                <div className="px-4 py-3 text-sm text-muted-foreground border-t border-border/30 leading-relaxed">
                  {formatItinerary(msg.text)}
                </div>
              )}
            </>
          )}

          {!isMapMode && hasRichData && (
            <>
              {/* Hero image strip */}
              {msg.images && msg.images.length > 0 && (
                <div className="relative h-36 overflow-hidden bg-muted">
                  <img
                    src={msg.images[0]}
                    alt={msg.location ?? "destination"}
                    className="w-full h-full object-cover"
                    onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/60" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <h2 className="font-serif text-2xl font-bold text-white drop-shadow">{msg.location}</h2>
                  </div>
                </div>
              )}

              {/* Rich content sections */}
              <div className="p-4 space-y-4">

                {/* Voice playback */}
                {msg.audioBase64 && !msg.voiceFailed && (
                  <button
                    onClick={() => audio.toggle(msg.audioBase64!, msg.id)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-200 text-sm font-semibold",
                      isThisPlaying
                        ? "bg-primary/10 border-primary/30 text-primary"
                        : "bg-muted/50 border-border/50 text-foreground hover:border-primary/30 hover:text-primary"
                    )}
                  >
                    {isThisPlaying ? (
                      <>
                        <span className={cn("flex items-end gap-0.5 h-4", msgP?.iconColor)}>
                          <span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/>
                          <span className="wave-bar"/><span className="wave-bar"/>
                        </span>
                        <span className="flex-1 text-left">{t.voicePlaying}</span>
                        <Pause className="w-4 h-4 shrink-0" />
                        {audio.duration > 0 && (
                          <span className="font-mono text-xs opacity-60">{fmtTime(audio.duration - audio.progress)}</span>
                        )}
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4 shrink-0" />
                        <span className="flex-1 text-left">{t.voicePlay}</span>
                        <Play className="w-4 h-4 shrink-0 opacity-50" />
                      </>
                    )}
                  </button>
                )}
                {isThisPlaying && audio.duration > 0 && (
                  <div className="h-1 bg-border rounded-full overflow-hidden -mt-2">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-300"
                      style={{ width: `${(audio.progress / audio.duration) * 100}%` }}
                    />
                  </div>
                )}

                {/* Travel info */}
                {msg.travelInfo && <TravelInfoBlock info={msg.travelInfo} location={msg.location!} />}

                {/* AI Roadmap image */}
                {msg.roadmapImage && (
                  <div className="rounded-xl overflow-hidden border border-border/50 shadow-sm">
                    <div className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-emerald-50 to-rose-50 dark:from-emerald-950/30 dark:to-rose-950/30 border-b border-border/40">
                      <span className="text-base">🗺</span>
                      <span className="font-semibold text-sm">{t.roadmapTitle}</span>
                      <div className="ml-auto flex items-center gap-3 text-[10px] font-semibold">
                        <span className="flex items-center gap-1 text-emerald-600"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> {t.goHere}</span>
                        <span className="flex items-center gap-1 text-rose-600"><span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> {t.avoid}</span>
                      </div>
                    </div>
                    <img
                      src={msg.roadmapImage}
                      alt={`Travel roadmap for ${msg.location}`}
                      className="w-full object-contain bg-white"
                      onError={e => { (e.target as HTMLImageElement).parentElement!.style.display = "none"; }}
                    />
                  </div>
                )}

                {/* Image gallery */}
                {msg.images && msg.images.length > 1 && (
                  <ImageGallery images={msg.images} location={msg.location!} />
                )}

                {/* Map */}
                {msg.mapUrl && <MapEmbed mapUrl={msg.mapUrl} location={msg.location!} />}

                {/* Full itinerary */}
                <ItineraryAccordion text={msg.text} t={t} />

                {/* Follow-up chips */}
                <div className="pt-1">
                  <p className="text-[10px] text-muted-foreground/50 font-semibold uppercase tracking-wider mb-2">Ask a follow-up</p>
                  <div className="flex flex-wrap gap-1.5">
                    {FOLLOW_UP_CHIPS.map(chip => (
                      <button key={chip.label} className="followup-chip" onClick={() => onFollowUp(`${chip.label}${msg.location ? ` about ${msg.location}` : ""}`)}>
                        <span>{chip.icon}</span>{chip.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Fallback plain text (no location data) */}
          {!hasRichData && (
            <div className="px-5 py-4">
              {formatItinerary(msg.text)}
              {msg.audioBase64 && !msg.voiceFailed && (
                <button
                  onClick={() => audio.toggle(msg.audioBase64!, msg.id)}
                  className={cn(
                    "mt-3 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all",
                    isThisPlaying
                      ? "bg-primary/10 text-primary border-primary/25"
                      : "text-muted-foreground border-border/50 hover:text-primary hover:border-primary/30"
                  )}
                >
                  {isThisPlaying ? <><Pause className="w-3 h-3" /> Stop</> : <><Play className="w-3 h-3" /><Volume2 className="w-3 h-3" /> Play</>}
                </button>
              )}
              {/* Follow-up chips for plain responses */}
              {msg.location && (
                <div className="mt-3 pt-3 border-t border-border/30">
                  <div className="flex flex-wrap gap-1.5">
                    {FOLLOW_UP_CHIPS.map(chip => (
                      <button key={chip.label} className="followup-chip" onClick={() => onFollowUp(`${chip.label} about ${msg.location}`)}>
                        <span>{chip.icon}</span>{chip.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {msg.voiceFailed && !isMapMode && (
          <span className="text-[10px] text-muted-foreground/40 px-1 flex items-center gap-1">
            <VolumeX className="w-3 h-3" /> {t.voiceUnavailable}
          </span>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Main component
═══════════════════════════════════════════════════════════════ */
export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [personality, setPersonality] = useState<ChatRequestPersonality>("chill-friend");
  const [language, setLanguage] = useState<LangCode>("en");
  const [inputValue, setInputValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [lastPlace, setLastPlace] = useState<string | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const loadingTimerRef = useRef<any>(null);
  const lastLocationRef = useRef<string | null>(null);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const userEmail = localStorage.getItem("wv_email") || "";
  const userName = localStorage.getItem("wv_name") || "";
  const userInitial = (userName || userEmail).charAt(0).toUpperCase() || "U";

  const handleSignOut = () => {
    localStorage.removeItem("wv_authed");
    localStorage.removeItem("wv_email");
    localStorage.removeItem("wv_name");
    navigate("/login");
  };
  const sendChat = useSendChat();
  const audio = useAudioPlayer();

  const activePersonality = PERSONALITIES.find(p => p.id === personality)!;
  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const t = UI_STRINGS[language];
  const loadingStages = [
    { icon: "✈️", text: t.loading[0] },
    { icon: "📍", text: t.loading[1] },
    { icon: "🖼", text: t.loading[2] },
    { icon: "🎙", text: t.loading[3] },
  ];

  /* ── Switch personality with auto-query ──────────────────── */
  const switchPersonality = (newId: ChatRequestPersonality) => {
    if (newId === personality || sendChat.isPending) return;
    setPersonality(newId);
    const loc = lastLocationRef.current;
    if (!loc) return;
    const p = PERSONALITIES.find(x => x.id === newId)!;
    const query = AUTO_QUERIES[newId](loc);
    setMessages(prev => [...prev, {
      id: `sys-${Date.now()}`,
      role: "system",
      text: `${p.emoji} Switched to ${p.label} · ${loc}`,
    }]);
    setInputValue(""); audio.stop();
    sendChat.mutate({ data: { message: query, personality: newId, language, inputType: "text" } }, {
      onSuccess: (data) => {
        if (data.location) { lastLocationRef.current = data.location; setLastPlace(data.location); }
        const msgId = (Date.now() + 1).toString();
        const aiMsg: Message = { id: msgId, role: "assistant", text: data.text, personality: newId, audioBase64: data.audioBase64, voiceFailed: data.voiceFailed, location: data.location, travelInfo: data.travelInfo, images: data.images, mapUrl: data.mapUrl, roadmapImage: data.roadmapImage };
        setMessages(prev => [...prev, aiMsg]);
        if (data.audioBase64 && !data.voiceFailed) audio.play(data.audioBase64, msgId);
      },
      onError: () => toast({ title: "Something went wrong", description: "Could not get a response. Please try again.", variant: "destructive" }),
    });
  };

  /* ── Loading stage cycle ─────────────────────────────────── */
  useEffect(() => {
    if (sendChat.isPending) {
      setLoadingStage(0);
      loadingTimerRef.current = setInterval(() => setLoadingStage(s => Math.min(s + 1, loadingStages.length - 1)), 2000);
    } else clearInterval(loadingTimerRef.current);
    return () => clearInterval(loadingTimerRef.current);
  }, [sendChat.isPending]);

  /* ── Speech recognition ──────────────────────────────────── */
  useEffect(() => {
    if (!("SpeechRecognition" in window) && !("webkitSpeechRecognition" in window)) return;
    const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    const rec = new SR();
    rec.continuous = false; rec.interimResults = true; rec.lang = language === "hi" ? "hi-IN" : language === "ko" ? "ko-KR" : language === "de" ? "de-DE" : language === "es" ? "es-ES" : language === "fr" ? "fr-FR" : language === "it" ? "it-IT" : language === "pl" ? "pl-PL" : "en-IN";
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) { const f = e.results[i][0].transcript.trim(); setInputValue(f); setIsListening(false); submitVoice(f); return; }
        interim += e.results[i][0].transcript;
      }
      setInputValue(interim);
    };
    rec.onend = () => setIsListening(false);
    rec.onerror = (e: any) => { setIsListening(false); if (e.error !== "no-speech") toast({ title: "Mic error", description: "Could not access microphone.", variant: "destructive" }); };
    recognitionRef.current = rec;
  }, [language]);

  /* ── Auto-scroll ─────────────────────────────────────────── */
  useEffect(() => { scrollRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, sendChat.isPending]);

  /* ── Mic ─────────────────────────────────────────────────── */
  const toggleListen = () => {
    if (sendChat.isPending) return;
    if (isListening) { recognitionRef.current?.stop(); setIsListening(false); return; }
    if (!recognitionRef.current) { toast({ title: "Not supported", description: "Speech recognition is unavailable.", variant: "destructive" }); return; }
    setInputValue(""); setIsListening(true); recognitionRef.current.start();
  };

  /* ── Submit (text = full plan) ───────────────────────────── */
  const submitText = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sendChat.isPending) return;
    setMessages(prev => [...prev, { id: Date.now().toString(), role: "user", text: trimmed }]);
    setInputValue(""); audio.stop();
    sendChat.mutate({ data: { message: trimmed, personality, language, inputType: "text" } }, {
      onSuccess: (data) => {
        if (data.location) { lastLocationRef.current = data.location; setLastPlace(data.location); }
        const msgId = (Date.now() + 1).toString();
        const aiMsg: Message = { id: msgId, role: "assistant", text: data.text, personality, audioBase64: data.audioBase64, voiceFailed: data.voiceFailed, location: data.location, travelInfo: data.travelInfo, images: data.images, mapUrl: data.mapUrl, roadmapImage: data.roadmapImage, voiceMode: false };
        setMessages(prev => [...prev, aiMsg]);
        if (data.audioBase64 && !data.voiceFailed) audio.play(data.audioBase64, msgId);
      },
      onError: () => toast({ title: "Something went wrong", description: "Could not get a response. Please try again.", variant: "destructive" }),
    });
  };

  /* ── Submit (voice = quick Q&A) ──────────────────────────── */
  const submitVoice = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sendChat.isPending) return;
    setMessages(prev => [...prev, { id: Date.now().toString(), role: "user", text: trimmed, voiceMode: true }]);
    setInputValue(""); audio.stop();
    sendChat.mutate({ data: { message: trimmed, personality, language, inputType: "voice", lastPlace: lastPlace ?? undefined } }, {
      onSuccess: (data) => {
        const msgId = (Date.now() + 1).toString();
        const aiMsg: Message = { id: msgId, role: "assistant", text: data.text, personality, audioBase64: data.audioBase64, voiceFailed: data.voiceFailed, location: null, travelInfo: null, images: [], mapUrl: null, roadmapImage: null, voiceMode: true };
        setMessages(prev => [...prev, aiMsg]);
        if (data.audioBase64 && !data.voiceFailed) audio.play(data.audioBase64, msgId);
      },
      onError: () => toast({ title: "Something went wrong", description: "Could not get a response. Please try again.", variant: "destructive" }),
    });
  };

  const isEmpty = messages.length === 0 && !sendChat.isPending;

  return (
    <div className="travel-bg flex flex-col h-full overflow-hidden">

      {/* ── Header ─────────────────────────────────────────── */}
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

        <div className="flex items-center gap-3">
          {/* New Chat button */}
          {messages.length > 0 && (
            <button
              onClick={() => { setMessages([]); setLastPlace(null); lastLocationRef.current = null; audio.stop(); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border/60 bg-card hover:bg-primary/5 hover:border-primary/30 text-xs font-semibold text-muted-foreground hover:text-primary transition-all duration-200 shadow-sm"
            >
              <PenSquare className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Chat</span>
            </button>
          )}

          {/* Global audio pill */}
          {audio.isPlaying && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-card border border-border/50 shadow-sm">
              <span className="flex items-end gap-0.5 h-4 text-primary">
                <span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/>
                <span className="wave-bar"/><span className="wave-bar"/>
              </span>
              {audio.duration > 0 && (
                <span className="text-[10px] font-mono text-muted-foreground">{fmtTime(audio.duration - audio.progress)}</span>
              )}
              <button onClick={audio.stop} className="w-5 h-5 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center text-primary transition-colors">
                <VolumeX className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* User avatar + dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(v => !v)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full border border-border/60 bg-card hover:bg-card/80 hover:border-primary/30 transition-all duration-200 shadow-sm"
            >
              <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold shrink-0">
                {userInitial}
              </div>
              <span className="text-xs font-semibold text-foreground hidden sm:block max-w-[100px] truncate">
                {userName || userEmail || "Traveler"}
              </span>
            </button>

            {showUserMenu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setShowUserMenu(false)} />
                <div className="absolute right-0 top-full mt-2 z-40 w-52 bg-card border border-border/60 rounded-2xl shadow-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-border/40">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm font-bold shrink-0">
                        {userInitial}
                      </div>
                      <div className="min-w-0">
                        {userName && <p className="text-xs font-semibold text-foreground truncate">{userName}</p>}
                        <p className="text-[10px] text-muted-foreground truncate">{userEmail || "explorer@travel.ai"}</p>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">

        {/* ── Sidebar ──────────────────────────────────────── */}
        <aside className="shrink-0 w-56 hidden md:flex flex-col gap-1.5 p-4 border-r border-border/40 bg-background/40 backdrop-blur-sm overflow-y-auto">
          <p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest px-2 mb-1">{t.guideMode}</p>
          {PERSONALITIES.map(p => {
            const active = personality === p.id;
            return (
              <button key={p.id} onClick={() => switchPersonality(p.id)} disabled={sendChat.isPending} className={cn("w-full flex items-center gap-3 p-3 rounded-2xl text-left transition-all duration-200 border disabled:opacity-50 disabled:cursor-not-allowed", active ? `${p.activeBorder} bg-card shadow-sm` : "border-transparent hover:border-border/50 hover:bg-card/60 opacity-70 hover:opacity-100")}>
                <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0", p.iconBg)}>
                  <span className="text-lg">{p.emoji}</span>
                </div>
                <div className="min-w-0">
                  <div className={cn("font-semibold text-sm", active && "text-foreground")}>{p.label}</div>
                  <div className="text-[10px] text-muted-foreground truncate">{p.tagline}</div>
                </div>
                {active && <div className="w-1.5 h-1.5 rounded-full bg-primary ml-auto shrink-0 animate-pulse" />}
              </button>
            );
          })}
          <div className="mt-auto pt-4 border-t border-border/30">
            <p className="text-[10px] text-muted-foreground/40 text-center leading-relaxed">{t.sidebarHint}</p>
          </div>
        </aside>

        {/* ── Chat ─────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0">

          {/* Mobile pill strip */}
          <div className="md:hidden flex gap-2 px-3 py-2 border-b border-border/40 overflow-x-auto scrollbar-hide bg-background/50">
            {PERSONALITIES.map(p => {
              const active = personality === p.id;
              return (
                <button key={p.id} onClick={() => switchPersonality(p.id)} disabled={sendChat.isPending} className={cn("shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all disabled:opacity-50 disabled:cursor-not-allowed", active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border/50 text-muted-foreground")}>
                  <span>{p.emoji}</span>{p.label}
                </button>
              );
            })}
          </div>

          {/* ── Message list ─────────────────────────────── */}
          <div className={cn("flex-1 px-4 md:px-6 py-5 space-y-4", isEmpty ? "overflow-hidden" : "overflow-y-auto")}>

            {/* Empty state */}
            {isEmpty && (
              <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
                <div className="relative">
                  <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-xl shadow-primary/20">
                    <Sparkles className="w-9 h-9 text-white" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-xl bg-card border-2 border-background flex items-center justify-center text-sm">{activePersonality.emoji}</div>
                </div>
                <div className="space-y-2">
                  <h2 className="font-serif text-3xl font-bold">{t.heading}</h2>
                  <p className="text-muted-foreground text-sm max-w-xs">{t.subheading}</p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-md">
                  {t.samplePrompts.map(p => (
                    <button key={p.text} onClick={() => submitText(p.text)} className="flex items-center gap-1.5 px-3.5 py-2 bg-card border border-border/60 rounded-full text-xs font-medium text-foreground/80 hover:border-primary/40 hover:text-primary hover:bg-primary/5 transition-all duration-200 shadow-sm">
                      <span>{p.icon}</span>{p.text}
                    </button>
                  ))}
                </div>

                {/* Language picker */}
                <div className="w-full max-w-lg">
                  <p className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest text-center mb-2">{t.chooseLang}</p>
                  <div className="flex items-center justify-center gap-1">
                    {LANGUAGES.map(lang => (
                      <button
                        key={lang.code}
                        onClick={() => setLanguage(lang.code)}
                        title={lang.native}
                        className={cn(
                          "flex flex-col items-center gap-0.5 px-1.5 py-1.5 rounded-lg border text-center transition-all duration-200",
                          language === lang.code
                            ? "bg-primary/10 border-primary/40 shadow-sm scale-110"
                            : "bg-card border-border/40 hover:border-border hover:bg-card/70 opacity-60 hover:opacity-100"
                        )}
                      >
                        <span className="text-base leading-none">{lang.flag}</span>
                        <span className={cn("text-[9px] font-semibold leading-tight", language === lang.code ? "text-primary" : "text-muted-foreground")}>{lang.native}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Messages */}
            {messages.map(msg => {
              const msgP = PERSONALITIES.find(p => p.id === msg.personality);
              if (msg.role === "system") {
                return (
                  <div key={msg.id} className="flex items-center gap-3 py-1 msg-in">
                    <div className="flex-1 h-px bg-border/40" />
                    <span className="text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wider whitespace-nowrap px-1">{msg.text}</span>
                    <div className="flex-1 h-px bg-border/40" />
                  </div>
                );
              }
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="flex flex-row-reverse gap-2.5 msg-in">
                    <div className="flex flex-col items-end gap-1 max-w-[75%]">
                      <div className="flex items-center gap-1.5 px-1">
                        {msg.voiceMode && <Mic className="w-3 h-3 text-primary/60" />}
                        <span className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-wider">{t.you}</span>
                      </div>
                      <div className="bg-primary text-primary-foreground px-4 py-2.5 rounded-2xl rounded-tr-sm shadow-sm text-sm leading-relaxed">{msg.text}</div>
                    </div>
                  </div>
                );
              }
              if (msg.voiceMode) {
                const p = PERSONALITIES.find(x => x.id === (msg.personality ?? personality))!;
                return (
                  <div key={msg.id} className="flex gap-2.5 msg-in">
                    <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 border border-border/40 mt-5", p.iconBg)}>{p.emoji}</div>
                    <div className="flex flex-col gap-1.5 items-start max-w-[82%]">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-wider px-1">{p.label}</span>
                        <span className="text-[10px] text-primary/60 font-semibold flex items-center gap-1"><Mic className="w-3 h-3" /> Voice Q&A</span>
                      </div>
                      <div className="bg-card border border-border/50 rounded-2xl rounded-tl-sm shadow-sm px-4 py-3 text-sm leading-relaxed text-foreground">{msg.text}</div>
                      {msg.audioBase64 && !msg.voiceFailed && (
                        <button onClick={() => audio.isPlaying && audio.playingId === msg.id ? audio.stop() : audio.play(msg.audioBase64!, msg.id)} className="flex items-center gap-1.5 text-[10px] text-primary/70 hover:text-primary font-semibold px-1 transition-colors">
                          {audio.playingId === msg.id ? <><Pause className="w-3 h-3" /> Stop</> : <><Play className="w-3 h-3" /> Play</>}
                        </button>
                      )}
                      {/* Follow-up chips after voice answer */}
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {FOLLOW_UP_CHIPS.map(chip => (
                          <button key={chip.label} className="followup-chip" onClick={() => submitVoice(`${chip.label}${lastPlace ? ` about ${lastPlace}` : ""}`)}>
                            <span>{chip.icon}</span>{chip.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }
              return <RichResponseCard key={msg.id} msg={msg} audio={audio} msgP={msgP} t={t} onFollowUp={q => submitVoice(q)} />;
            })}

            {/* Loading */}
            {sendChat.isPending && (
              <div className="flex gap-2.5 msg-in">
                <div className={cn("w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 border border-border/40 mt-5", activePersonality.iconBg)}>{activePersonality.emoji}</div>
                <div className="flex flex-col gap-1 items-start">
                  <span className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-wider px-1">{activePersonality.label}</span>
                  <div className="bg-card border border-border/50 rounded-2xl rounded-tl-sm shadow-sm px-5 py-4 min-w-[220px]">
                    <div className="flex items-center gap-3">
                      <div className="flex items-end gap-1 h-5">
                        <span className="think-dot w-2 h-2 rounded-full bg-primary/40" />
                        <span className="think-dot w-2 h-2 rounded-full bg-primary/65" />
                        <span className="think-dot w-2 h-2 rounded-full bg-primary/90" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-foreground">{loadingStages[loadingStage].icon} {loadingStages[loadingStage].text}</p>
                        <div className="h-1 w-28 bg-muted rounded-full overflow-hidden mt-1">
                          <div className="h-full w-1/3 bg-primary/40 rounded-full" style={{ animation: "shimmer 1.4s ease-in-out infinite" }} />
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1 mt-3">
                      {loadingStages.map((_, i) => (
                        <div key={i} className={cn("h-1 flex-1 rounded-full transition-all duration-500", i <= loadingStage ? "bg-primary" : "bg-border")} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div ref={scrollRef} className="h-1" />
          </div>

          {/* ── Input ────────────────────────────────────────── */}
          <div className="shrink-0 px-4 md:px-6 pb-5 pt-3 border-t border-border/40 bg-background/80 backdrop-blur-xl">
            <div className="max-w-3xl mx-auto space-y-3">
              {isListening && (
                <div className="flex items-center justify-center gap-2 py-1 text-primary text-sm font-semibold">
                  <span className="flex items-end gap-0.5 h-5"><span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/><span className="wave-bar"/></span>
                  <span>{t.listening}</span>
                </div>
              )}
              <div className="flex items-end gap-3">
                {/* Large Mic */}
                <div className="relative shrink-0 flex flex-col items-center">
                  {isListening && (<><span className="mic-ring"/><span className="mic-ring mic-ring-2"/><span className="mic-ring mic-ring-3"/></>)}
                  <button
                    onClick={toggleListen}
                    disabled={sendChat.isPending}
                    className={cn("mic-btn-large z-10", isListening && "listening")}
                  >
                    {sendChat.isPending
                      ? <Clock className="w-6 h-6" style={{ animation: "spin 2s linear infinite" }} />
                      : isListening
                      ? <MicOff className="w-6 h-6" />
                      : <Mic className="w-7 h-7" />
                    }
                  </button>
                  <span className="text-[9px] font-semibold text-muted-foreground/50 mt-1.5 uppercase tracking-wider">
                    {isListening ? "Stop" : "Voice"}
                  </span>
                </div>
                {/* Text input */}
                <form onSubmit={e => { e.preventDefault(); submitText(inputValue); }} className="flex-1 flex items-center gap-2 bg-card border border-border/60 rounded-2xl pl-4 pr-2 py-3 shadow-sm focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/30 transition-all">
                  <span className="text-base leading-none shrink-0 select-none">{LANGUAGES.find(l => l.code === language)?.flag}</span>
                  <input
                    type="text"
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    placeholder={isListening ? "Listening…" : `Ask ${activePersonality.label} — ${LANG_PLACEHOLDER[language]}`}
                    disabled={isListening || sendChat.isPending}
                    className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground/50 disabled:opacity-60"
                  />
                  <Button type="submit" size="icon" disabled={!inputValue.trim() || sendChat.isPending} className="w-9 h-9 rounded-xl shrink-0 bg-primary hover:bg-primary/90 shadow-sm disabled:opacity-30">
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </form>
              </div>
              <p className="text-[10px] text-muted-foreground/35 text-center">
                {isListening ? t.tapMicCancel : "🎙 Hold mic to speak  ·  Type for a full trip plan  ·  Click chips for quick answers"}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
