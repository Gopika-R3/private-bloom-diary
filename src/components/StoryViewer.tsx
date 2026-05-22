import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Trash2, Eye, Send, Heart } from "lucide-react";
import { Story, useDeleteStory, useMarkStoryViewed, useStoryViewers, useStoryLike } from "@/hooks/useStories";
import { useAuth } from "@/hooks/useAuth";
import { useOpenDM, useSendMessage } from "@/hooks/useMessaging";
import { toast } from "sonner";
import { SignedImg, SignedVideo } from "./SignedMedia";
import { formatDistanceToNow } from "date-fns";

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
  const [paused, setPaused] = useState(false);
  const [showViewers, setShowViewers] = useState(false);
  const [replyText, setReplyText] = useState("");
  const markViewed = useMarkStoryViewed();
  const del = useDeleteStory();
  const openDM = useOpenDM();
  const send = useSendMessage();
  const like = useStoryLike(story?.id || null);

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
    if (paused) return;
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
  }, [story?.id, paused]);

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

  const sendReply = async () => {
    if (!story || !replyText.trim() || isMine) return;
    const txt = replyText.trim();
    setReplyText("");
    try {
      const convId = await openDM.mutateAsync(story.user_id);
      await send.mutateAsync({
        conversation_id: convId,
        content: txt,
        reply_to_story_id: story.id,
      });
      toast.success(`Replied to ${group?.display_name}`);
    } catch (e: any) {
      toast.error(e?.message || "Could not send reply");
      setReplyText(txt);
    }
  };

  if (!story) { onClose(); return null; }

  const viewer = (
    <div className="fixed inset-0 z-[200] h-[100dvh] bg-black flex flex-col animate-fade-in-up overflow-hidden">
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

      <div className="flex-1 min-h-0 relative flex items-center justify-center">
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

      {/* Footer: viewers (mine) or reply (friend's) */}
      <div className="relative z-20 shrink-0 px-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-3 bg-gradient-to-t from-black/90 to-transparent">
        {isMine ? (
          <button
            onClick={() => { setPaused(true); setShowViewers(true); }}
            className="flex items-center gap-2 mx-auto px-4 py-2 rounded-full bg-white/10 text-white text-sm backdrop-blur hover:bg-white/20"
          >
            <Eye className="w-4 h-4" /> Viewers
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <input
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(); }
              }}
              placeholder={`Reply to ${group.display_name}…`}
              className="min-w-0 flex-1 bg-white/10 text-white placeholder:text-white/60 border border-white/20 rounded-full px-4 py-3 text-sm focus:outline-none focus:border-white/50 backdrop-blur"
            />
            <button
              onClick={() => like.toggle.mutate()}
              disabled={like.toggle.isPending}
              className="w-10 h-10 rounded-full bg-white/10 backdrop-blur flex items-center justify-center text-white hover:bg-white/20 disabled:opacity-50"
              aria-label={like.data?.liked ? "Unlike" : "Like"}
            >
              <Heart className={`w-5 h-5 ${like.data?.liked ? "fill-red-500 text-red-500" : ""}`} />
            </button>
            <button
              onClick={sendReply}
              disabled={!replyText.trim() || send.isPending}
              className="w-10 h-10 rounded-full gradient-sunset text-primary-foreground flex items-center justify-center shadow-soft disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {showViewers && isMine && (
        <ViewersSheet
          storyId={story.id}
          onClose={() => { setShowViewers(false); setPaused(false); }}
        />
      )}
    </div>
  );

  return createPortal(viewer, document.body);
};

const ViewersSheet = ({ storyId, onClose }: { storyId: string; onClose: () => void }) => {
  const { data: viewers, isLoading } = useStoryViewers(storyId);
  return (
    <div className="absolute inset-0 z-10 flex items-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60" />
      <div
        className="relative w-full max-h-[70vh] bg-card rounded-t-3xl p-4 overflow-y-auto animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto w-10 h-1 rounded-full bg-muted mb-3" />
        <div className="flex items-center justify-between mb-3">
          <p className="font-display font-semibold text-foreground flex items-center gap-2">
            <Eye className="w-4 h-4" /> Viewers · {viewers?.length || 0}
          </p>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-muted">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
        {isLoading && <p className="text-sm text-muted-foreground text-center py-6">Loading…</p>}
        {!isLoading && (viewers?.length || 0) === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">No one has viewed this yet</p>
        )}
        <div className="space-y-2">
          {(viewers || []).map((v) => (
            <div key={v.viewer_id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-muted/50">
              <div className="w-9 h-9 rounded-full gradient-sunset flex items-center justify-center text-primary-foreground text-sm font-semibold">
                {v.display_name[0]?.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground truncate">{v.display_name}</p>
                <p className="text-[10px] text-muted-foreground">
                  {formatDistanceToNow(new Date(v.viewed_at), { addSuffix: true })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StoryViewer;