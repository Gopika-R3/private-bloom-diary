import { Shield, UserPlus, Lock, Eye, EyeOff } from "lucide-react";

const CircleView = () => {
  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="space-y-2">
        <h2 className="font-display text-2xl font-bold text-foreground">Your Circle</h2>
        <p className="text-muted-foreground text-sm">
          Share only with those who deserve your world
        </p>
      </div>

      <div className="glass border border-border/50 rounded-2xl p-6 shadow-soft space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-sage flex items-center justify-center">
            <Shield className="w-5 h-5 text-secondary-foreground" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-foreground">Ultra Private</h3>
            <p className="text-xs text-muted-foreground">No one knows you're here</p>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          {[
            { icon: Lock, text: "Your account is completely invisible" },
            { icon: EyeOff, text: "No one can search or find you" },
            { icon: Eye, text: "Only mutual follows can see shared entries" },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 text-sm text-muted-foreground">
              <item.icon className="w-4 h-4 text-primary" />
              <span>{item.text}</span>
            </div>
          ))}
        </div>
      </div>

      <button className="w-full flex items-center justify-center gap-2 px-6 py-4 rounded-2xl 
        border-2 border-dashed border-border hover:border-primary/50 
        text-muted-foreground hover:text-primary transition-all duration-300">
        <UserPlus className="w-5 h-5" />
        <span className="font-medium">Invite someone to your circle</span>
      </button>

      <div className="text-center py-8">
        <p className="text-5xl mb-3">🤍</p>
        <p className="text-muted-foreground text-sm font-body italic">
          "Your circle is empty and that's perfectly okay.<br />
          Solo peace is also beautiful."
        </p>
      </div>
    </div>
  );
};

export default CircleView;
