import React, { useState, useEffect, useRef } from "react";
import { useSendChat, ChatRequestPersonality } from "@workspace/api-client-react";
import { Mic, Send, Globe, MapPin, Landmark, Wallet, Coffee, Music, PauseCircle, PlayCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  personality?: string;
  audioBase64?: string | null;
  voiceFailed?: boolean;
};

const PERSONALITIES = [
  { id: "chill-friend", label: "Chill Friend", icon: Coffee, description: "Casual, fun travel buddy", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  { id: "history-guide", label: "History Guide", icon: Landmark, description: "Informative, cultural educator", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  { id: "budget-planner", label: "Budget Planner", icon: Wallet, description: "Money-saving travel expert", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  { id: "local-expert", label: "Local Expert", icon: MapPin, description: "Insider tips & hidden gems", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
];

function formatMarkdown(text: string) {
  let formatted = text;
  formatted = formatted.replace(/\n/g, '<br/>');
  formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>');
  return <div dangerouslySetInnerHTML={{ __html: formatted }} className="prose dark:prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-pre:m-0" />;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hello! I'm your AI Travel Companion. Where are we heading next?",
      personality: "chill-friend"
    }
  ]);
  const [personality, setPersonality] = useState<ChatRequestPersonality>("chill-friend");
  const [inputValue, setInputValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const sendChat = useSendChat();

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      
      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            const finalTranscript = event.results[i][0].transcript;
            setInputValue(finalTranscript);
            handleSubmit(finalTranscript);
          } else {
            interimTranscript += event.results[i][0].transcript;
            setInputValue(interimTranscript);
          }
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
      
      recognitionRef.current.onerror = (event: any) => {
        setIsListening(false);
        if (event.error !== 'no-speech') {
          toast({ title: "Microphone error", description: "Could not hear you properly.", variant: "destructive" });
        }
      };
    }
  }, [personality]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, sendChat.isPending]);

  const toggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      if (recognitionRef.current) {
        setInputValue("");
        recognitionRef.current.start();
        setIsListening(true);
      } else {
        toast({ title: "Speech Recognition Unavailable", description: "Your browser does not support speech recognition.", variant: "destructive" });
      }
    }
  };

  const playAudio = (base64Audio: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const audio = new Audio('data:audio/mpeg;base64,' + base64Audio);
    audioRef.current = audio;
    audio.onplay = () => setIsPlaying(true);
    audio.onended = () => setIsPlaying(false);
    audio.onpause = () => setIsPlaying(false);
    audio.play().catch(e => {
      console.error("Audio playback failed", e);
      setIsPlaying(false);
    });
  };

  const handleSubmit = (text: string = inputValue) => {
    if (!text.trim() || sendChat.isPending) return;
    
    const newMsg: Message = { id: Date.now().toString(), role: "user", text };
    setMessages(prev => [...prev, newMsg]);
    setInputValue("");
    setIsListening(false);
    if (audioRef.current) audioRef.current.pause();

    sendChat.mutate({ data: { message: text, personality } }, {
      onSuccess: (data) => {
        const responseMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          text: data.text,
          personality,
          audioBase64: data.audioBase64,
          voiceFailed: data.voiceFailed
        };
        setMessages(prev => [...prev, responseMsg]);
        if (data.audioBase64 && !data.voiceFailed) {
          playAudio(data.audioBase64);
        }
      },
      onError: (error) => {
        toast({ title: "Failed to get response", description: "Please try again later.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-background bg-texture relative overflow-hidden">
      
      {/* Decorative header */}
      <header className="px-6 py-5 shrink-0 flex items-center justify-between z-10 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-sm">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-serif text-xl font-bold tracking-tight">Wanderlust Voice</h1>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Your AI Travel Companion</p>
          </div>
        </div>
        {isPlaying && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium animate-in fade-in zoom-in">
            <div className="flex items-center gap-1 h-3">
              <span className="audio-wave h-full" />
              <span className="audio-wave h-full" />
              <span className="audio-wave h-full" />
            </div>
            <span>Speaking...</span>
            <button onClick={() => audioRef.current?.pause()} className="ml-1 hover:text-primary/70 transition-colors">
              <PauseCircle className="w-4 h-4" />
            </button>
          </div>
        )}
      </header>

      {/* Main content area */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden max-w-6xl mx-auto w-full w-full">
        
        {/* Sidebar / Top bar for personalities */}
        <div className="shrink-0 p-4 md:p-6 md:w-80 flex flex-row md:flex-col gap-3 overflow-x-auto md:overflow-y-auto scrollbar-hide border-b md:border-b-0 md:border-r border-border/40 z-10 bg-background/50">
          <h2 className="hidden md:block text-sm font-bold text-muted-foreground uppercase tracking-widest mb-2 px-2">Guide Personality</h2>
          {PERSONALITIES.map((p) => (
            <button
              key={p.id}
              onClick={() => setPersonality(p.id as ChatRequestPersonality)}
              className={cn(
                "flex-shrink-0 md:w-full flex items-start gap-3 p-3 md:p-4 rounded-xl text-left transition-all duration-300 ease-out border-2",
                personality === p.id 
                  ? "border-primary bg-card shadow-md scale-[1.02]" 
                  : "border-transparent hover:bg-black/5 dark:hover:bg-white/5 opacity-70 hover:opacity-100"
              )}
            >
              <div className={cn("p-2 rounded-lg shrink-0", p.color)}>
                <p.icon className="w-5 h-5" />
              </div>
              <div className="hidden md:block">
                <div className="font-semibold text-foreground">{p.label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{p.description}</div>
              </div>
              <div className="md:hidden font-semibold text-sm whitespace-nowrap pt-1.5 pr-2">{p.label}</div>
            </button>
          ))}
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-card/30">
          <ScrollArea className="flex-1 p-4 md:p-6">
            <div className="flex flex-col gap-6 max-w-3xl mx-auto pb-4">
              {messages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={cn(
                    "flex flex-col max-w-[85%] animate-in slide-in-from-bottom-4 fade-in duration-300",
                    msg.role === "user" ? "self-end items-end" : "self-start items-start"
                  )}
                >
                  <div className={cn(
                    "px-5 py-3.5 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed",
                    msg.role === "user" 
                      ? "bg-primary text-primary-foreground rounded-br-sm" 
                      : "bg-card border border-border/50 text-card-foreground rounded-bl-sm"
                  )}>
                    {msg.role === "assistant" ? formatMarkdown(msg.text) : msg.text}
                  </div>
                  
                  {msg.role === "assistant" && (
                    <div className="flex items-center gap-2 mt-1.5 px-1">
                      <span className="text-xs text-muted-foreground font-medium">
                        {PERSONALITIES.find(p => p.id === msg.personality)?.label || "Assistant"}
                      </span>
                      {msg.audioBase64 && !msg.voiceFailed && (
                        <button 
                          onClick={() => playAudio(msg.audioBase64!)}
                          className="text-primary/60 hover:text-primary transition-colors flex items-center gap-1 text-xs font-medium"
                        >
                          <PlayCircle className="w-3.5 h-3.5" /> Replay
                        </button>
                      )}
                      {msg.voiceFailed && (
                        <span className="text-[10px] text-muted-foreground bg-black/5 px-2 py-0.5 rounded-full">Voice unavailable</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
              
              {sendChat.isPending && (
                <div className="self-start flex gap-2 items-center bg-card border border-border/50 px-5 py-4 rounded-2xl rounded-bl-sm shadow-sm animate-in fade-in">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 rounded-full bg-primary/40 animate-bounce" />
                    <span className="w-2 h-2 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: "0.2s" }} />
                    <span className="w-2 h-2 rounded-full bg-primary/80 animate-bounce" style={{ animationDelay: "0.4s" }} />
                  </div>
                </div>
              )}
              <div ref={scrollRef} className="h-1" />
            </div>
          </ScrollArea>

          {/* Input Area */}
          <div className="p-4 md:p-6 bg-background/80 backdrop-blur-md border-t border-border/40 z-10 shrink-0">
            <div className="max-w-3xl mx-auto flex flex-col gap-4 relative">
              
              {/* Giant Mic Button */}
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 -translate-y-full z-20">
                <button
                  onClick={toggleListen}
                  disabled={sendChat.isPending}
                  className={cn(
                    "w-20 h-20 md:w-24 md:h-24 rounded-full flex items-center justify-center text-white shadow-xl transition-all duration-300",
                    isListening 
                      ? "bg-primary mic-pulsing" 
                      : "bg-primary/90 hover:bg-primary hover:scale-105 hover:shadow-primary/25",
                    sendChat.isPending && "opacity-50 cursor-not-allowed scale-95"
                  )}
                >
                  {sendChat.isPending ? (
                    <Loader2 className="w-8 h-8 md:w-10 md:h-10 animate-spin" />
                  ) : (
                    <Mic className={cn("w-8 h-8 md:w-10 md:h-10", isListening && "animate-pulse")} />
                  )}
                </button>
              </div>

              {isListening && (
                <div className="text-center text-primary font-medium text-sm animate-pulse pt-2 md:pt-6">
                  Listening to your travel dreams...
                </div>
              )}

              {/* Text Fallback */}
              <form 
                onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
                className="flex items-center gap-2 bg-card border border-border/60 rounded-full pl-6 pr-2 py-2 shadow-sm focus-within:ring-2 focus-within:ring-primary/20 transition-all mt-8 md:mt-12"
              >
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Or type your destination here..."
                  className="flex-1 bg-transparent border-none outline-none text-sm md:text-base focus:ring-0 placeholder:text-muted-foreground/60"
                  disabled={isListening || sendChat.isPending}
                />
                <Button 
                  type="submit" 
                  size="icon" 
                  className="rounded-full w-10 h-10 shrink-0 bg-foreground text-background hover:bg-foreground/90"
                  disabled={!inputValue.trim() || isListening || sendChat.isPending}
                >
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
