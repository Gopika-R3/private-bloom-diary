import { Home, BookOpen, Heart, Image, Plus, User } from "lucide-react";

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onAdd: () => void;
}

const tabs = [
  { id: "home", icon: Home, label: "Home" },
  { id: "journal", icon: BookOpen, label: "Journal" },
  { id: "gallery", icon: Image, label: "Gallery" },
  { id: "self-care", icon: Heart, label: "Care" },
  { id: "profile", icon: User, label: "You" },
];

const BottomNav = ({ activeTab, onTabChange, onAdd }: BottomNavProps) => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 glass border-t border-border/50">
      <div className="max-w-lg mx-auto flex items-center justify-around px-1 py-2">
        {tabs.slice(0, 2).map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all duration-300
              ${activeTab === tab.id ? 'text-primary scale-105' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <tab.icon className="w-5 h-5" />
            <span className="text-[10px] font-medium">{tab.label}</span>
          </button>
        ))}

        <button
          onClick={onAdd}
          className="relative -mt-6 flex items-center justify-center w-14 h-14 rounded-full 
            gradient-sunset shadow-glow text-primary-foreground
            hover:scale-110 active:scale-95 transition-all duration-300"
        >
          <Plus className="w-6 h-6" />
        </button>

        {tabs.slice(2).map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all duration-300
              ${activeTab === tab.id ? 'text-primary scale-105' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <tab.icon className="w-5 h-5" />
            <span className="text-[10px] font-medium">{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};

export default BottomNav;
