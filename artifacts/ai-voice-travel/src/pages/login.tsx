import { useState } from "react";
import { useLocation } from "wouter";
import { Mail, Lock, User, Plane, MapPin, Map, Globe, Eye, EyeOff, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Login() {
  const [, navigate] = useLocation();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setTimeout(() => {
      localStorage.setItem("wv_authed", "1");
      localStorage.setItem("wv_email", email.trim());
      if (name.trim()) localStorage.setItem("wv_name", name.trim());
      navigate("/");
    }, 1200);
  };

  const isSignup = mode === "signup";

  return (
    <div className="login-page relative flex items-center justify-center min-h-screen w-full overflow-hidden">

      {/* ── Animated gradient background ── */}
      <div className="absolute inset-0 login-bg" />
      <div className="absolute inset-0 login-overlay" />

      {/* ── Mountain silhouette ── */}
      <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 1440 320" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        <path fill="rgba(255,255,255,0.06)" d="M0,200 L120,120 L240,180 L360,80 L480,160 L600,60 L720,140 L840,40 L960,130 L1080,70 L1200,150 L1320,100 L1440,180 L1440,320 L0,320 Z" />
        <path fill="rgba(255,255,255,0.04)" d="M0,250 L180,170 L320,220 L480,140 L640,210 L800,130 L960,200 L1120,150 L1280,220 L1440,170 L1440,320 L0,320 Z" />
        <path fill="rgba(255,255,255,0.08)" d="M0,290 L240,240 L480,270 L720,230 L960,265 L1200,245 L1440,260 L1440,320 L0,320 Z" />
      </svg>

      {/* ── Floating travel icons ── */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
        <div className="login-float login-float-1"><Plane className="w-7 h-7 text-white/20" /></div>
        <div className="login-float login-float-2"><MapPin className="w-6 h-6 text-white/15" /></div>
        <div className="login-float login-float-3"><Globe className="w-8 h-8 text-white/10" /></div>
        <div className="login-float login-float-4"><Map className="w-5 h-5 text-white/20" /></div>
        <div className="login-float login-float-5"><Plane className="w-5 h-5 text-white/15 scale-x-[-1]" /></div>
        <div className="login-float login-float-6"><MapPin className="w-7 h-7 text-white/10" /></div>
      </div>

      {/* ── Card ── */}
      <div className="relative z-10 w-full max-w-md mx-4 login-card-in">
        <div className="login-card rounded-3xl p-8 md:p-10 shadow-2xl">

          {/* Logo */}
          <div className="flex flex-col items-center mb-6">
            <div className="w-14 h-14 rounded-2xl login-logo-bg flex items-center justify-center shadow-lg mb-3">
              <Globe className="w-7 h-7 text-white" />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/50 mb-1">AI Voice Travel Companion</p>
            <h1 className="font-serif text-2xl font-bold text-white text-center leading-tight">
              Explore the World with Your Voice 🌍
            </h1>
            <p className="text-xs text-white/55 mt-1.5 text-center">Your AI-powered travel companion</p>
          </div>

          {/* ── Login / Sign Up tabs ── */}
          <div className="login-tab-wrap rounded-2xl p-1 flex mb-6">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={cn("flex-1 py-2.5 rounded-xl text-sm font-bold transition-all duration-300", !isSignup ? "login-tab-active" : "text-white/40 hover:text-white/70")}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={cn("flex-1 py-2.5 rounded-xl text-sm font-bold transition-all duration-300", isSignup ? "login-tab-active" : "text-white/40 hover:text-white/70")}
            >
              Sign Up
            </button>
          </div>

          {/* Tagline */}
          <div className="login-tagline rounded-xl px-4 py-2 mb-5 text-center">
            <p className="text-xs text-white/65">
              ✈️ Plan, explore, and experience the world using just your voice
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3">

            {/* Name (sign-up only) */}
            {isSignup && (
              <div className={cn("login-input-wrap rounded-2xl flex items-center gap-3 px-4 py-3.5 transition-all duration-300", nameFocused ? "login-input-focused" : "")}>
                <User className={cn("w-4 h-4 shrink-0 transition-colors duration-200", nameFocused ? "text-emerald-300" : "text-white/40")} />
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  onFocus={() => setNameFocused(true)}
                  onBlur={() => setNameFocused(false)}
                  placeholder="Your full name"
                  className="flex-1 bg-transparent text-white placeholder-white/30 text-sm outline-none font-medium"
                />
              </div>
            )}

            {/* Email */}
            <div className={cn("login-input-wrap rounded-2xl flex items-center gap-3 px-4 py-3.5 transition-all duration-300", emailFocused ? "login-input-focused" : "")}>
              <Mail className={cn("w-4 h-4 shrink-0 transition-colors duration-200", emailFocused ? "text-emerald-300" : "text-white/40")} />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                placeholder="Your email address"
                required
                className="flex-1 bg-transparent text-white placeholder-white/30 text-sm outline-none font-medium"
              />
            </div>

            {/* Password */}
            <div className={cn("login-input-wrap rounded-2xl flex items-center gap-3 px-4 py-3.5 transition-all duration-300", passFocused ? "login-input-focused" : "")}>
              <Lock className={cn("w-4 h-4 shrink-0 transition-colors duration-200", passFocused ? "text-emerald-300" : "text-white/40")} />
              <input
                type={showPass ? "text" : "password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                onFocus={() => setPassFocused(true)}
                onBlur={() => setPassFocused(false)}
                placeholder={isSignup ? "Create a password" : "Password"}
                className="flex-1 bg-transparent text-white placeholder-white/30 text-sm outline-none font-medium"
              />
              <button type="button" onClick={() => setShowPass(p => !p)} className="text-white/30 hover:text-white/70 transition-colors">
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !email.trim()}
              className={cn(
                "w-full login-btn rounded-2xl py-4 flex items-center justify-center gap-2.5 font-bold text-sm tracking-wide transition-all duration-300 mt-1",
                loading ? "opacity-80 cursor-not-allowed" : "hover:scale-[1.02] active:scale-[0.98]"
              )}
            >
              {loading ? (
                <><span className="login-spinner" /><span>Launching your journey...</span></>
              ) : isSignup ? (
                <><User className="w-4 h-4" /><span>Create Account</span><ArrowRight className="w-4 h-4" /></>
              ) : (
                <><Plane className="w-4 h-4" /><span>Start Your Journey</span><ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </form>

          {/* Switch mode link */}
          <p className="text-center text-xs text-white/35 mt-5">
            {isSignup ? (
              <>Already have an account?{" "}
                <button onClick={() => setMode("login")} className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors">Log in</button>
              </>
            ) : (
              <>New here?{" "}
                <button onClick={() => setMode("signup")} className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors">Create a free account</button>
              </>
            )}
          </p>

          {/* Feature pills */}
          <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
            {["🗺 Maps", "🎙 Voice", "✈️ Plans", "🏛 Culture"].map(tag => (
              <span key={tag} className="login-pill text-[10px] font-semibold px-2.5 py-1 rounded-full">{tag}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
