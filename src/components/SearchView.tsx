import { useState } from "react";
import { Search, X } from "lucide-react";
import { useSearchEntries, useToggleFavorite } from "@/hooks/useEntries";
import { formatDistanceToNow } from "date-fns";
import { Star } from "lucide-react";

const typeEmoji: Record<string, string> = {
  stories: "📖", thoughts: "💭", mood: "🌈", quotes: "✨",
  dreams: "🌙", highlights: "☀️", lows: "🌧️", posts: "🦋",
};

const SearchView = ({ onClose }: { onClose: () => void }) => {
  const [query, setQuery] = useState("");
  const { data: results, isLoading } = useSearchEntries(query);
  const toggleFavorite = useToggleFavorite();

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl animate-fade-in-up">
      <div className="max-w-lg mx-auto px-5 pt-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your memories..."
              autoFocus
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-muted/50 border border-border/50 
                text-foreground placeholder:text-muted-foreground outline-none
                focus:ring-2 focus:ring-primary/30 transition-all"
            />
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {query.length < 2 ? (
          <div className="text-center py-16">
            <Search className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">Type to search through your entries</p>
          </div>
        ) : isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass rounded-xl p-4 animate-pulse">
                <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                <div className="h-3 bg-muted rounded w-1/4" />
              </div>
            ))}
          </div>
        ) : results && results.length > 0 ? (
          <div className="space-y-2 pb-6 max-h-[calc(100vh-120px)] overflow-y-auto">
            {results.map((entry) => (
              <div key={entry.id} className="glass border border-border/50 rounded-xl p-4 flex items-start gap-3">
                <span className="text-lg mt-0.5">{typeEmoji[entry.entry_type] || "📝"}</span>
                <div className="flex-1 min-w-0">
                  {entry.title && (
                    <p className="text-sm font-semibold text-foreground font-display">{entry.title}</p>
                  )}
                  <p className="text-sm text-foreground line-clamp-2">{entry.content}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
                  </p>
                </div>
                <button
                  onClick={() => toggleFavorite.mutate({ id: entry.id, isFavorite: !entry.is_favorite })}
                  className="p-1 shrink-0"
                >
                  <Star className={`w-4 h-4 ${entry.is_favorite ? "text-golden fill-golden" : "text-muted-foreground"}`} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <p className="text-muted-foreground text-sm">No results found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchView;
