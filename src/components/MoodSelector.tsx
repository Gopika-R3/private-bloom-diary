import { useState } from "react";

const moods = [
  { emoji: "🌸", label: "Peaceful", color: "bg-blush" },
  { emoji: "☀️", label: "Happy", color: "bg-warm-glow" },
  { emoji: "🌿", label: "Calm", color: "bg-sage" },
  { emoji: "💜", label: "Grateful", color: "bg-lavender" },
  { emoji: "🌙", label: "Reflective", color: "bg-sky" },
  { emoji: "🌧️", label: "Sad", color: "bg-muted" },
  { emoji: "⚡", label: "Anxious", color: "bg-warm-glow" },
  { emoji: "🔥", label: "Passionate", color: "bg-blush" },
];

interface MoodSelectorProps {
  selectedMood: string | null;
  onSelect: (mood: string) => void;
}

const MoodSelector = ({ selectedMood, onSelect }: MoodSelectorProps) => {
  return (
    <div className="space-y-3">
      <h3 className="font-display text-lg font-semibold text-foreground">How are you feeling?</h3>
      <div className="flex flex-wrap gap-2">
        {moods.map((mood) => (
          <button
            key={mood.label}
            onClick={() => onSelect(mood.label)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-all duration-300
              ${selectedMood === mood.label
                ? `${mood.color} border-primary shadow-soft scale-105`
                : 'border-border/50 glass hover:shadow-soft hover:scale-105'
              }`}
          >
            <span className="text-lg">{mood.emoji}</span>
            <span className="text-sm font-medium text-foreground">{mood.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default MoodSelector;
