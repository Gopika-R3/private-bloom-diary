import { useState } from "react";
import { Plus } from "lucide-react";
import { useStories, useMyViewedStoryIds, groupStoriesByUser } from "@/hooks/useStories";
import { useAuth } from "@/hooks/useAuth";
import StoryComposer from "./StoryComposer";
import StoryViewer from "./StoryViewer";
import { SignedImg } from "./SignedMedia";

const StoriesBar = () => {
  const { data: stories } = useStories();
  const { data: viewed } = useMyViewedStoryIds();
  const { user } = useAuth();
  const [composerOpen, setComposerOpen] = useState(false);
  const [viewerStart, setViewerStart] = useState<number | null>(null);

  const groups = groupStoriesByUser(stories || []);
  // Put my own group first
  groups.sort((a, b) => (a.user_id === user?.id ? -1 : b.user_id === user?.id ? 1 : 0));

  const isAllViewed = (g: { user_id: string; stories: { id: string }[] }) =>
    g.user_id !== user?.id && g.stories.every((s) => viewed?.has(s.id));

  return (
    <div className="-mx-5 px-5">
      <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
        {/* Add my story */}
        <button
          onClick={() => setComposerOpen(true)}
          className="flex-shrink-0 flex flex-col items-center gap-1 group"
        >
          <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-blush via-lavender to-sky p-[2px] hover:scale-105 transition-transform">
            <div className="w-full h-full rounded-full bg-card flex items-center justify-center">
              <Plus className="w-5 h-5 text-foreground" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full gradient-sunset text-primary-foreground text-[10px] flex items-center justify-center font-bold border-2 border-background">
              +
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground">Your story</span>
        </button>

        {groups.map((g, i) => {
          const seen = isAllViewed(g);
          const isMine = g.user_id === user?.id;
          return (
            <button
              key={g.user_id}
              onClick={() => setViewerStart(i)}
              className="flex-shrink-0 flex flex-col items-center gap-1"
            >
              <div className={`relative w-16 h-16 rounded-full p-[2px] transition-transform hover:scale-105 ${
                seen
                  ? "bg-muted"
                  : "bg-gradient-to-tr from-pink-400 via-fuchsia-400 to-amber-300 animate-pulse-soft"
              }`}>
                <div className="w-full h-full rounded-full bg-card p-[2px]">
                  <div className="w-full h-full rounded-full overflow-hidden gradient-sunset flex items-center justify-center text-primary-foreground text-lg font-semibold">
                    {g.stories[0].media_type === "image" ? (
                      <SignedImg src={g.stories[0].media_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      g.display_name[0]?.toUpperCase()
                    )}
                  </div>
                </div>
              </div>
              <span className="text-[10px] text-foreground max-w-[64px] truncate">
                {isMine ? "You" : g.display_name}
              </span>
            </button>
          );
        })}

        {groups.length === 0 && (
          <div className="flex-1 flex items-center pl-2">
            <p className="text-[11px] text-muted-foreground italic">
              No stories yet — share a moment ✨
            </p>
          </div>
        )}
      </div>

      {composerOpen && <StoryComposer onClose={() => setComposerOpen(false)} />}
      {viewerStart !== null && (
        <StoryViewer groups={groups} startUserIndex={viewerStart} onClose={() => setViewerStart(null)} />
      )}
    </div>
  );
};

export default StoriesBar;