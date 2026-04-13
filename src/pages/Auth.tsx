import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Heart, Mail, Lock, User, Eye, EyeOff, Sparkles } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";

const Auth = () => {
  const { signIn, signUp } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (isLogin) {
        const { error } = await signIn(email, password);
        if (error) setError(error.message);
      } else {
        if (!displayName.trim()) {
          setError("Please enter a display name");
          setLoading(false);
          return;
        }
        const { error } = await signUp(email, password, displayName);
        if (error) {
          setError(error.message);
        } else {
          setSuccess("Check your email to confirm your account! ✨");
        }
      }
    } catch (err: any) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden px-4">
      <div
        className="fixed inset-0 opacity-40 pointer-events-none"
        style={{
          backgroundImage: `url(${heroBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      <div className="relative z-10 w-full max-w-md animate-fade-in-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full gradient-sunset shadow-glow mb-4">
            <Heart className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="font-display text-3xl font-bold text-foreground">Soulspace</h1>
          <p className="text-muted-foreground text-sm mt-1">Your private sanctuary</p>
        </div>

        {/* Form */}
        <div className="glass border border-border/50 rounded-3xl p-8 shadow-glow">
          <div className="flex rounded-full bg-muted p-1 mb-6">
            <button
              onClick={() => { setIsLogin(true); setError(""); setSuccess(""); }}
              className={`flex-1 py-2.5 rounded-full text-sm font-medium transition-all duration-300
                ${isLogin ? "gradient-sunset text-primary-foreground shadow-soft" : "text-muted-foreground"}`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsLogin(false); setError(""); setSuccess(""); }}
              className={`flex-1 py-2.5 rounded-full text-sm font-medium transition-all duration-300
                ${!isLogin ? "gradient-sunset text-primary-foreground shadow-soft" : "text-muted-foreground"}`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your beautiful name"
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-muted/50 border border-border/50 
                    text-foreground placeholder:text-muted-foreground outline-none
                    focus:ring-2 focus:ring-primary/30 transition-all"
                />
              </div>
            )}

            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                required
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-muted/50 border border-border/50 
                  text-foreground placeholder:text-muted-foreground outline-none
                  focus:ring-2 focus:ring-primary/30 transition-all"
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
                minLength={6}
                className="w-full pl-11 pr-11 py-3 rounded-xl bg-muted/50 border border-border/50 
                  text-foreground placeholder:text-muted-foreground outline-none
                  focus:ring-2 focus:ring-primary/30 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {error && (
              <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">{error}</p>
            )}
            {success && (
              <p className="text-sm text-secondary-foreground bg-sage rounded-lg px-3 py-2">{success}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl gradient-sunset text-primary-foreground font-medium 
                shadow-soft hover:shadow-glow transition-all duration-300
                disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "..." : isLogin ? "Enter Your Sanctuary" : "Create Your Space"}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-2 text-muted-foreground">
            <Sparkles className="w-3 h-3" />
            <p className="text-xs">Completely private. No one will know you're here.</p>
            <Sparkles className="w-3 h-3" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
