import { useState } from "react";
import { useLocation } from "wouter";
import { Mail, Lock, User, Plane, MapPin, Map, Globe, Eye, EyeOff, ArrowRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ── Google "G" SVG logo ─────────────────────────────────────── */
function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

/* ── Google Account Picker Modal ─────────────────────────────── */
function GooglePickerModal({
  onSelect,
  onClose,
}: {
  onSelect: (email: string, name: string) => void;
  onClose: () => void;
}) {
  const [step, setStep] = useState<"pick" | "enter">("pick");
  const [gmail, setGmail] = useState("");
  const [picking, setPicking] = useState(false);

  const handleUseAnother = () => setStep("enter");

  const handleEnterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gmail.trim()) return;
    const raw = gmail.trim().replace(/@.*$/, "");
    const displayName = raw.charAt(0).toUpperCase() + raw.slice(1).replace(/[._]/g, " ");
    const finalEmail = gmail.includes("@") ? gmail.trim() : `${raw}@gmail.com`;
    setPicking(true);
    setTimeout(() => onSelect(finalEmail, displayName), 900);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="google-modal bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">

        {/* Header */}
        <div className="px-8 pt-8 pb-5 text-center">
          <div className="flex justify-center mb-4">
            <GoogleIcon className="w-8 h-8" />
          </div>
          <p className="text-[13px] font-medium text-[#5f6368] mb-1">Sign in with</p>
          <h2 className="text-[22px] font-normal text-[#202124] leading-tight">
            {step === "pick" ? "Choose an account" : "Enter your Google Account"}
          </h2>
          <p className="text-[13px] text-[#5f6368] mt-1">to continue to <strong className="text-[#202124]">Wanderlust Voice</strong></p>
        </div>

        <div className="border-t border-[#e8eaed]" />

        {step === "pick" ? (
          <div className="py-2">
            {/* Demo account row — clicking it logs in instantly */}
            <button
              className="w-full flex items-center gap-4 px-6 py-3.5 hover:bg-[#f8f9fa] transition-colors text-left"
              onClick={() => {
                setPicking(true);
                setTimeout(() => onSelect("traveller@gmail.com", "Travel Explorer"), 900);
              }}
            >
              <div className="w-9 h-9 rounded-full bg-[#1a73e8] flex items-center justify-center text-white text-sm font-semibold shrink-0">T</div>
              <div>
                <p className="text-sm font-medium text-[#202124]">Travel Explorer</p>
                <p className="text-xs text-[#5f6368]">traveller@gmail.com</p>
              </div>
              {picking && (
                <div className="ml-auto w-4 h-4 border-2 border-[#1a73e8] border-t-transparent rounded-full animate-spin" />
              )}
            </button>

            <button
              className="w-full flex items-center gap-4 px-6 py-3.5 hover:bg-[#f8f9fa] transition-colors text-left"
              onClick={handleUseAnother}
            >
              <div className="w-9 h-9 rounded-full bg-[#e8eaed] flex items-center justify-center shrink-0">
                <User className="w-4 h-4 text-[#5f6368]" />
              </div>
              <p className="text-sm text-[#202124]">Use another account</p>
            </button>
          </div>
        ) : (
          <form onSubmit={handleEnterSubmit} className="px-8 py-6 space-y-5">
            <div className="relative">
              <input
                autoFocus
                type="text"
                value={gmail}
                onChange={e => setGmail(e.target.value)}
                placeholder="Email or phone"
                className="w-full border border-[#dadce0] rounded-md px-3 pt-4 pb-2 text-sm text-[#202124] outline-none focus:border-[#1a73e8] focus:ring-1 focus:ring-[#1a73e8] transition-all peer"
              />
            </div>
            <p className="text-xs text-[#5f6368]">
              Not your computer? Use a private browsing window to sign in.
            </p>
            <div className="flex justify-between items-center pt-1">
              <button
                type="button"
                className="text-sm text-[#1a73e8] font-medium hover:bg-[#e8f0fe] px-3 py-2 rounded transition-colors"
                onClick={() => setStep("pick")}
              >
                Back
              </button>
              <button
                type="submit"
                disabled={!gmail.trim() || picking}
                className="bg-[#1a73e8] hover:bg-[#1557b0] disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded flex items-center gap-2 transition-colors"
              >
                {picking ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin inline-block" /> : null}
                Next
              </button>
            </div>
          </form>
        )}

        {step === "pick" && (
          <>
            <div className="border-t border-[#e8eaed]" />
            <div className="px-6 py-4 flex justify-between text-[12px] text-[#1a73e8]">
              <a href="#" className="hover:underline" onClick={e => e.preventDefault()}>English (United States)</a>
              <div className="flex gap-4">
                <a href="#" className="hover:underline" onClick={e => e.preventDefault()}>Help</a>
                <a href="#" className="hover:underline" onClick={e => e.preventDefault()}>Privacy</a>
                <a href="#" className="hover:underline" onClick={e => e.preventDefault()}>Terms</a>
              </div>
            </div>
          </>
        )}

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-[#5f6368] hover:bg-[#f1f3f4] rounded-full p-1.5 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Main Login page
═══════════════════════════════════════════════════════════════ */
export default function Login() {
  const [, navigate] = useLocation();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showGooglePicker, setShowGooglePicker] = useState(false);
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

  const handleGoogleSelect = (gEmail: string, gName: string) => {
    localStorage.setItem("wv_authed", "1");
    localStorage.setItem("wv_email", gEmail);
    localStorage.setItem("wv_name", gName);
    setShowGooglePicker(false);
    navigate("/");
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
          <div className="login-tab-wrap rounded-2xl p-1 flex mb-5">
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

          {/* ── Google Button ── */}
          <button
            type="button"
            onClick={() => setShowGooglePicker(true)}
            className="google-btn w-full flex items-center justify-center gap-3 rounded-2xl py-3.5 px-4 font-semibold text-sm transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] mb-4"
          >
            <GoogleIcon className="w-5 h-5 shrink-0" />
            <span>Continue with Google</span>
          </button>

          {/* ── Divider ── */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-white/15" />
            <span className="text-[11px] font-semibold text-white/35 uppercase tracking-widest">or continue with email</span>
            <div className="flex-1 h-px bg-white/15" />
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

      {/* ── Google Picker Modal ── */}
      {showGooglePicker && (
        <GooglePickerModal
          onSelect={handleGoogleSelect}
          onClose={() => setShowGooglePicker(false)}
        />
      )}
    </div>
  );
}
