import { useEffect, useState } from "react";
import { X, Trash2 } from "lucide-react";
import { useActiveStories, useDeleteStory } from "@/hooks/useStories";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

interface StoryViewerProps {
  startUserId: string;
  onClose: () => void;
}

const STORY_DURATION_MS = 5000;

const StoryViewer = ({ startUserId, onClose }: StoryViewerProps) => {
  const { data: groups } = useActiveStories();
  const deleteStory = useDeleteStory();
  const [groupIdx, setGroupIdx] = useState(() =>
    Math.max(0, (groups || []).findIndex((g) => g.user_id === startUserId))
  );
  const [storyIdx, setStoryIdx] = useState(0);
  const [progress, setProgress] = useState(0);

  const group = groups?.[groupIdx];
  const story = group?.stories[storyIdx];

  useEffect(() => {
    if (!story || story.media_type === "video") return;
    setProgress(0);
    const start = Date.now();
    const interval = setInterval(() => {
      const pct = Math.min(((Date.now() - start) / STORY_DURATION_MS) * 100, 100);
      setProgress(pct);
      if (pct >= 100) {
        clearInterval(interval);
        next();
      }
    }, 50);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupIdx, storyIdx, story?.id]);

  if (!group || !story) {
    return null;
  }

  const next = () => {
    if (storyIdx < group.stories.length - 1) {
      setStoryIdx(storyIdx + 1);
    } else if (groups && groupIdx < groups.length - 1) {
      setGroupIdx(groupIdx + 1);
      setStoryIdx(0);
    } else {
      onClose();
    }
  };

  const prev = () => {
    if (storyIdx > 0) {
      setStoryIdx(storyIdx - 1);
    } else if (groupIdx > 0) {
      setGroupIdx(groupIdx - 1);
      setStoryIdx(0);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this story?")) return;
    try {
      await deleteStory.mutateAsync(story.id);
      toast.success("Deleted");
      next();
    } catch {
      toast.error("Could not delete");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
      {/* Progress bars */}
      <div className="absolute top-2 left-2 right-2 flex gap-1 z-20">
        {group.stories.map((_, i) => (
          <div key={i} className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden">
            <div
              className="h-full bg-white transition-all"
              style={{
                width: i < storyIdx ? "100%" : i === storyIdx ? `${progress}%` : "0%",
              }}
            />
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="absolute top-5 left-3 right-3 flex items-center gap-2 z-20">
        <div className="w-8 h-8 rounded-full gradient-sunset flex items-center justify-center text-white text-sm font-semibold">
          {group.display_name[0]?.toUpperCase()}
        </div>
        <div className="flex-1">
          <p className="text-white text-sm font-medium">{group.display_name}</p>
          <p className="text-white/60 text-[10px]">
            {formatDistanceToNow(new Date(story.created_at), { addSuffix: true })}
          </p>
        </div>
        {group.is_me && (
          <button onClick={handleDelete} className="p-2 text-white/80 hover:text-white">
            <Trash2 className="w-4 h-4" />
          </button>
        )}
        <button onClick={onClose} className="p-2 text-white/80 hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tap zones */}
      <button
        onClick={prev}
        className="absolute left-0 top-0 bottom-0 w-1/3 z-10"
        aria-label="Previous"
      />
      <button
        onClick={next}
        className="absolute right-0 top-0 bottom-0 w-1/3 z-10"
        aria-label="Next"
      />

      {/* Media */}
      <div className="relative max-w-md w-full h-full flex items-center justify-center">
        {story.media_type === "video" ? (
          <video
            src={story.media_url}
            className="max-w-full max-h-full object-contain"
            autoPlay
            playsInline
            onEnded={next}
          />
        ) : (
          <img src={story.media_url} alt="" className="max-w-full max-h-full object-contain" />
        )}
        {story.caption && (
          <div className="absolute bottom-16 left-4 right-4 z-20">
            <p className="text-white text-center bg-black/40 backdrop-blur-sm rounded-xl px-4 py-2">
              {story.caption}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StoryViewer;
