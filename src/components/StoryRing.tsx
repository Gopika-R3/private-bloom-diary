import { Plus } from "lucide-react";
import { useActiveStories } from "@/hooks/useStories";

interface StoryRingProps {
  onAdd: () => void;
  onView: (userId: string) => void;
}

const StoryRing = ({ onAdd, onView }: StoryRingProps) => {
  const { data: groups } = useActiveStories();

  return (
    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide -mx-1 px-1">
      {/* Add story button */}
      <button
        onClick={onAdd}
        className="flex flex-col items-center gap-1 shrink-0"
      >
        <div className="relative w-16 h-16 rounded-full bg-muted/30 border-2 border-dashed border-border/60 flex items-center justify-center">
          <Plus className="w-5 h-5 text-muted-foreground" />
        </div>
        <span className="text-[10px] text-muted-foreground">Add story</span>
      </button>

      {(groups || []).map((g) => {
        const cover = g.stories[0];
        return (
          <button
            key={g.user_id}
            onClick={() => onView(g.user_id)}
            className="flex flex-col items-center gap-1 shrink-0"
          >
            <div className="p-[2px] rounded-full gradient-sunset">
              <div className="w-16 h-16 rounded-full overflow-hidden bg-background border-2 border-background">
                {cover.media_type === "video" ? (
                  <video src={cover.media_url} className="w-full h-full object-cover" muted />
                ) : (
                  <img src={cover.media_url} alt="" className="w-full h-full object-cover" />
                )}
              </div>
            </div>
            <span className="text-[10px] text-foreground max-w-[64px] truncate">
              {g.is_me ? "You" : g.display_name}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default StoryRing;
