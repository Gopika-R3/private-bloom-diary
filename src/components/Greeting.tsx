import { useStreak } from "@/hooks/useEntries";

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 6) return { text: "Sweet dreams", emoji: "🌙" };
  if (hour < 12) return { text: "Good morning", emoji: "☀️" };
  if (hour < 17) return { text: "Good afternoon", emoji: "🌤️" };
  if (hour < 21) return { text: "Good evening", emoji: "🌅" };
  return { text: "Good night", emoji: "✨" };
};

const Greeting = () => {
  const { text, emoji } = getGreeting();
  const { data: streak } = useStreak();
  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', month: 'long', day: 'numeric' 
  });

  return (
    <div className="space-y-2 animate-fade-in-up">
      <p className="text-sm font-medium text-muted-foreground">{today}</p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-foreground">
        {text} {emoji}
      </h1>
      {streak && streak > 0 ? (
        <p className="text-muted-foreground font-body text-sm">{streak} day streak 🔥 Keep going!</p>
      ) : (
        <p className="text-muted-foreground font-body text-sm">What's on your mind today?</p>
      )}
    </div>
  );
};

export default Greeting;
