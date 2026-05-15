import { useEffect, useState } from "react";
import { X, Trash2 } from "lucide-react";
import { Story, useDeleteStory, useMarkStoryViewed } from "@/hooks/useStories";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { SignedImg, SignedVideo } from "./SignedMedia";

const DURATION = 5000; // ms per story

const StoryViewer = ({
  groups,
  startUserIndex,
  onClose,
}: {
  groups: { user_id: string; display_name: string; stories: Story[] }[];
  startUserIndex: number;
  onClose: () => void;
}) => {
  const { user } = useAuth();
  const [u, setU] = useState(startUserIndex);
  const [s, setS] = useState(0);
  const [progress, setProgress] = useState(0);
  const markViewed = useMarkStoryViewed();
  const del = useDeleteStory();

  const group = groups[u];
  const story = group?.stories[s];
  const isMine = story?.user_id === user?.id;

  // Mark viewed
  useEffect(() => {
    if (story && !isMine) markViewed.mutate(story.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id]);

  // Progress timer
  useEffect(() => {
    if (!story) return;
    setProgress(0);
    const start = Date.now();
    const interval = setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / DURATION);
      setProgress(p);
      if (p >= 1) {
        clearInterval(interval);
        next();
      }
    }, 50);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id]);

  const next = () => {
    if (!group) return;
    if (s < group.stories.length - 1) setS(s + 1);
    else if (u < groups.length - 1) { setU(u + 1); setS(0); }
    else onClose();
  };
  const prev = () => {
    if (s > 0) setS(s - 1);
    else if (u > 0) { setU(u - 1); setS(groups[u - 1].stories.length - 1); }
  };

  if (!story) { onClose(); return null; }

  return (
    <div className="fixed inset-0 z-[60] bg-black flex flex-col animate-fade-in-up">
      {/* Progress bars */}
      <div className="flex gap-1 p-2 pt-3">
        {group.stories.map((_, i) => (
          <div key={i} className="flex-1 h-1 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full bg-white"
              style={{
                width: i < s ? "100%" : i === s ? `${progress * 100}%` : "0%",
                transition: i === s ? "none" : "width 0.2s",
              }}
            />
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full gradient-sunset flex items-center justify-center text-primary-foreground text-xs font-semibold">
            {group.display_name[0]?.toUpperCase()}
          </div>
          <p className="text-white text-sm font-medium">{group.display_name}</p>
          <p className="text-white/50 text-[10px]">
            {Math.max(0, Math.round((new Date(story.expires_at).getTime() - Date.now()) / 3600000))}h left
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isMine && (
            <button
              onClick={async () => {
                await del.mutateAsync(story.id);
                toast.success("Story deleted");
                next();
              }}
              className="p-2 rounded-full bg-white/10 text-white"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button onClick={onClose} className="p-2 rounded-full bg-white/10 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 relative flex items-center justify-center">
        {story.media_type === "video" ? (
          <SignedVideo key={story.id} src={story.media_url} className="max-h-full max-w-full" autoPlay muted playsInline />
        ) : (
          <SignedImg key={story.id} src={story.media_url} alt="" className="max-h-full max-w-full object-contain" />
        )}
        {story.caption && (
          <p className="absolute bottom-8 left-4 right-4 text-white text-center text-base font-medium px-4 py-2 bg-black/40 rounded-2xl backdrop-blur">
            {story.caption}
          </p>
        )}
        {/* Tap zones */}
        <button onClick={prev} className="absolute inset-y-0 left-0 w-1/3" aria-label="Previous" />
        <button onClick={next} className="absolute inset-y-0 right-0 w-2/3" aria-label="Next" />
      </div>
    </div>
  );
};

export default StoryViewer;