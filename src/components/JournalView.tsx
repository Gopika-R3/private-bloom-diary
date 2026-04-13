import { BookOpen, Calendar, Filter } from "lucide-react";

const sampleEntries = [
  { type: "thought", emoji: "💭", text: "Sometimes the quietest moments speak the loudest...", time: "2 hours ago", color: "bg-lavender" },
  { type: "mood", emoji: "🌸", text: "Feeling peaceful after a long walk in the park", time: "5 hours ago", color: "bg-blush" },
  { type: "quote", emoji: "✨", text: '"The only way out is through." — Robert Frost', time: "Yesterday", color: "bg-sage" },
  { type: "dream", emoji: "🌙", text: "Dreamt of flying over an endless ocean at sunset", time: "Yesterday", color: "bg-sky" },
  { type: "highlight", emoji: "☀️", text: "Had the best coffee and a genuine smile from a stranger", time: "2 days ago", color: "bg-warm-glow" },
];

const JournalView = () => {
  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-bold text-foreground">Journal</h2>
          <p className="text-muted-foreground text-sm">Your beautiful timeline</p>
        </div>
        <div className="flex gap-2">
          <button className="p-2 rounded-xl glass border border-border/50 hover:shadow-soft transition-all">
            <Calendar className="w-4 h-4 text-muted-foreground" />
          </button>
          <button className="p-2 rounded-xl glass border border-border/50 hover:shadow-soft transition-all">
            <Filter className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {sampleEntries.map((entry, i) => (
          <div
            key={i}
            className="glass border border-border/50 rounded-2xl p-5 shadow-soft 
              hover:shadow-glow transition-all duration-300 animate-fade-in-up"
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <div className="flex items-start gap-4">
              <div className={`${entry.color} w-10 h-10 rounded-xl flex items-center justify-center shrink-0`}>
                <span className="text-lg">{entry.emoji}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground leading-relaxed">{entry.text}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs text-muted-foreground">{entry.time}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground capitalize">
                    {entry.type}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="text-center py-4">
        <BookOpen className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
        <p className="text-sm text-muted-foreground italic">Start writing to fill your journal ✨</p>
      </div>
    </div>
  );
};

export default JournalView;
