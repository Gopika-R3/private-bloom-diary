import { Heart, Quote, RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { quoteOfTheDay, randomQuote } from "@/lib/quotePool";
import { useCreateEntry } from "@/hooks/useEntries";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const STORAGE_KEY = "soul.quote.refreshed";

const DailyQuote = () => {
  const initial = quoteOfTheDay();
  const { user } = useAuth();
  const [quote, setQuote] = useState<{ text: string; author?: string }>(initial);
  const [saved, setSaved] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const createEntry = useCreateEntry();

  // Restore last refreshed quote from sessionStorage so it persists across re-renders
  useEffect(() => {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setQuote(JSON.parse(stored));
      } catch { /* ignore */ }
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("is_premium").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => setIsPremium(!!data?.is_premium));
  }, [user]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setSaved(false);
    try {
      if (isPremium) {
        const { data, error } = await supabase.functions.invoke("ai-quote");
        if (error) throw error;
        if (data?.quote) {
          const next = { text: data.quote, author: "Soul ✨" };
          setQuote(next);
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        }
      } else {
        const next = randomQuote(quote.text);
        setQuote(next);
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
    } catch (e: any) {
      toast.error(e?.message || "Could not refresh");
    } finally {
      setRefreshing(false);
    }
  };

  const handleSave = async () => {
    if (saved) return;
    try {
      await createEntry.mutateAsync({
        entryType: "quotes",
        content: quote.author ? `"${quote.text}" — ${quote.author}` : `"${quote.text}"`,
      });
      setSaved(true);
      toast.success("Saved to your Quotes ✨");
    } catch {
      toast.error("Could not save");
    }
  };

  return (
    <div className="relative overflow-hidden gradient-warm rounded-3xl p-5 shadow-soft animate-fade-in-up">
      <Quote className="absolute top-3 right-3 w-8 h-8 text-foreground/10" />
      <div className="relative space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            ✨ Quote of the day {isPremium && <span className="ml-1 text-foreground/70">· Premium</span>}
          </p>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            title={isPremium ? "AI-crafted refresh" : "Get a fresh quote"}
            className="p-1.5 rounded-full bg-background/40 hover:bg-background/60 transition-all disabled:opacity-50"
          >
            {isPremium ? (
              <Sparkles className={`w-3.5 h-3.5 text-foreground ${refreshing ? "animate-spin" : ""}`} />
            ) : (
              <RefreshCw className={`w-3.5 h-3.5 text-foreground ${refreshing ? "animate-spin" : ""}`} />
            )}
          </button>
        </div>
        <p className="font-display text-base sm:text-lg font-semibold text-foreground italic leading-relaxed">
          "{quote.text}"
        </p>
        <div className="flex items-center justify-between pt-1">
          <p className="text-xs text-muted-foreground">{quote.author ? `— ${quote.author}` : ""}</p>
          <button
            onClick={handleSave}
            disabled={saved || createEntry.isPending}
            className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full
              bg-background/40 hover:bg-background/60 text-foreground transition-all disabled:opacity-60"
          >
            <Heart className={`w-3 h-3 ${saved ? "fill-rose-500 text-rose-500" : ""}`} />
            {saved ? "Saved" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DailyQuote;
