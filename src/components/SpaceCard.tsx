import { ReactNode } from "react";

interface SpaceCardProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  count: number;
  colorClass: string;
  onClick: () => void;
  delay?: number;
}

const SpaceCard = ({ icon, title, subtitle, count, colorClass, onClick, delay = 0 }: SpaceCardProps) => {
  return (
    <button
      onClick={onClick}
      className={`group relative w-full p-6 rounded-2xl border border-border/50 glass shadow-soft 
        hover:shadow-glow transition-all duration-500 text-left overflow-hidden
        animate-fade-in-up`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={`absolute top-0 right-0 w-24 h-24 ${colorClass} rounded-bl-[4rem] opacity-40 
        group-hover:opacity-60 transition-opacity duration-500`} />
      <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl ${colorClass} mb-4`}>
        {icon}
      </div>
      <h3 className="font-display text-lg font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground mb-3">{subtitle}</p>
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {count} {count === 1 ? 'entry' : 'entries'}
        </span>
        <div className={`w-1.5 h-1.5 rounded-full ${colorClass} animate-pulse-soft`} />
      </div>
    </button>
  );
};

export default SpaceCard;
