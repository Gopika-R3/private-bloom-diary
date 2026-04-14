import { useState } from "react";
import { Lock, Calendar, Clock, Gift } from "lucide-react";

interface MemoryCapsuleProps {
  onSetDate: (date: Date) => void;
  selectedDate: Date | null;
}

const quickOptions = [
  { label: "1 week", days: 7, emoji: "📬" },
  { label: "1 month", days: 30, emoji: "📅" },
  { label: "6 months", days: 180, emoji: "🎁" },
  { label: "1 year", days: 365, emoji: "💝" },
  { label: "My birthday", days: 0, emoji: "🎂" },
  { label: "New Year", days: 0, emoji: "🎆" },
];

const MemoryCapsule = ({ onSetDate, selectedDate }: MemoryCapsuleProps) => {
  const [showPicker, setShowPicker] = useState(false);
  const [customDate, setCustomDate] = useState("");

  const handleQuickOption = (option: typeof quickOptions[0]) => {
    const date = new Date();
    if (option.label === "My birthday") {
      // Default to next occurrence, user can pick custom
      setShowPicker(true);
      return;
    }
    if (option.label === "New Year") {
      date.setFullYear(date.getFullYear() + 1, 0, 1);
      date.setHours(0, 0, 0, 0);
    } else {
      date.setDate(date.getDate() + option.days);
    }
    onSetDate(date);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Lock className="w-4 h-4 text-primary" />
        <h4 className="text-sm font-medium text-foreground">Memory Capsule</h4>
      </div>
      <p className="text-xs text-muted-foreground">Lock this entry to open on a future date</p>

      <div className="flex flex-wrap gap-2">
        {quickOptions.map((option) => (
          <button
            key={option.label}
            onClick={() => handleQuickOption(option)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all
              ${selectedDate && option.days > 0 
                ? "gradient-sunset text-primary-foreground shadow-soft"
                : "glass border border-border/50 text-muted-foreground hover:text-foreground hover:shadow-soft"
              }`}
          >
            <span>{option.emoji}</span>
            {option.label}
          </button>
        ))}
      </div>

      <button
        onClick={() => setShowPicker(!showPicker)}
        className="text-xs text-primary hover:underline flex items-center gap-1"
      >
        <Calendar className="w-3 h-3" />
        Pick a specific date
      </button>

      {showPicker && (
        <input
          type="date"
          value={customDate}
          min={new Date(Date.now() + 86400000).toISOString().split("T")[0]}
          onChange={(e) => {
            setCustomDate(e.target.value);
            if (e.target.value) {
              onSetDate(new Date(e.target.value));
            }
          }}
          className="w-full px-3 py-2 rounded-xl border border-border/50 bg-background text-foreground text-sm"
        />
      )}

      {selectedDate && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-lavender text-sm">
          <Gift className="w-4 h-4 text-accent-foreground" />
          <span className="text-foreground">
            Opens on {selectedDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
          </span>
          <button
            onClick={() => onSetDate(null as any)}
            className="ml-auto text-xs text-muted-foreground hover:text-destructive"
          >
            Remove
          </button>
        </div>
      )}
    </div>
  );
};

export default MemoryCapsule;
