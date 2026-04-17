import { Heart, Quote } from "lucide-react";
import { useState } from "react";
import { getDailyQuote } from "@/lib/dailyQuote";
import { useCreateEntry } from "@/hooks/useEntries";
import { toast } from "sonner";

const DailyQuote = () => {
  const quote = getDailyQuote();
  const [saved, setSaved] = useState(false);
  const createEntry = useCreateEntry();

  const handleSave = async () => {
    if (saved) return;
    try {
      await createEntry.mutateAsync({
        entryType: "quotes",
        content: `"${quote.text}" — ${quote.author}`,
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
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          ✨ Quote of the day
        </p>
        <p className="font-display text-base sm:text-lg font-semibold text-foreground italic leading-relaxed">
          "{quote.text}"
        </p>
        <div className="flex items-center justify-between pt-1">
          <p className="text-xs text-muted-foreground">— {quote.author}</p>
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
