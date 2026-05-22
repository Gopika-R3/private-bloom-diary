import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Send, ArrowLeft, MessageCircle, Plus, Users, X, Smile, Image as ImageIcon, Sparkles, Palette, Mic, Camera, Flame, Eye, Play, Pause } from "lucide-react";
import { useConversations, useMessages, useSendMessage, useOpenDM, useCreateGroup, useUpdateConversationTheme, useMarkSnapViewed, Conversation } from "@/hooks/useMessaging";
import { useCircleConnections } from "@/hooks/useCircle";
import { useAuth } from "@/hooks/useAuth";
import { usePresenceFor, isLive, lastSeenLabel } from "@/hooks/usePresence";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { useFriendStreak } from "@/hooks/useFriendStreak";
import { burstConfetti, heartBurst } from "@/lib/confetti";
import { getChatTheme } from "@/lib/chatExtras";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import ChatExtras from "./ChatExtras";
import VoiceRecorder from "./VoiceRecorder";
import { SignedImg, SignedVideo } from "./SignedMedia";
import { useSignedMediaUrl } from "@/hooks/useSignedMedia";

const MessagesView = () => {
  const { data: conversations } = useConversations();
  const { data: circle } = useCircleConnections();
  const { user } = useAuth();
  const openDM = useOpenDM();
  const createGroup = useCreateGroup();
  const [openId, setOpenId] = useState<string | null>(null);
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [showGroupBuilder, setShowGroupBuilder] = useState(false);

  const friends = circle?.mutual || [];
  const friendIds = useMemo(() => friends.map((f) => f.user_id), [friends]);
  const { data: presence } = usePresenceFor(friendIds);

  const startDM = async (otherId: string) => {
    try {
      const id = await openDM.mutateAsync(otherId);
      setOpenId(id);
      setShowNewMenu(false);
    } catch (e: any) {
      toast.error(e?.message || "Could not open chat");
    }
  };

  if (openId) {
    const conv = conversations?.find((c) => c.id === openId);
    return <ChatView conversationId={openId} conversation={conv} onBack={() => setOpenId(null)} />;
  }

  const titleFor = (c: Conversation) => {
    if (c.is_group) return c.name || "Group";
    const other = c.members.find((m) => m.user_id !== user?.id);
    return other?.display_name || "Friend";
  };

  const otherUserOf = (c: Conversation) =>
    c.is_group ? null : c.members.find((m) => m.user_id !== user?.id)?.user_id || null;

  return (
    <div className="space-y-4 animate-fade-in-up pb-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Messages</h2>
          <p className="text-xs text-muted-foreground">
            {friends.filter((f) => isLive(presence?.[f.user_id])).length > 0
              ? `${friends.filter((f) => isLive(presence?.[f.user_id])).length} of your circle online`
              : "Chat with your circle"}
          </p>
        </div>
        <button
          onClick={() => setShowNewMenu(true)}
          className="w-10 h-10 rounded-full gradient-sunset text-primary-foreground flex items-center justify-center shadow-soft hover:scale-105 active:scale-95"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {showNewMenu && !showGroupBuilder && (
        <div className="glass border border-border/50 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="font-display font-semibold text-foreground">Start a chat</p>
            <button onClick={() => setShowNewMenu(false)}><X className="w-4 h-4 text-muted-foreground" /></button>
          </div>
          {friends.length === 0 ? (
            <p className="text-sm text-muted-foreground">Add friends in your Circle first.</p>
          ) : (
            <>
              <button
                onClick={() => setShowGroupBuilder(true)}
                className="w-full flex items-center gap-2 p-3 rounded-xl bg-muted/50 hover:bg-muted transition-all text-left"
              >
                <Users className="w-4 h-4 text-foreground" />
                <span className="text-sm font-medium text-foreground">New group chat</span>
              </button>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground pt-2">Direct message</p>
              {friends.map((f) => (
                <button
                  key={f.user_id}
                  onClick={() => startDM(f.user_id)}
                  className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-muted/50 transition-all text-left"
                >
                  <div className="relative">
                    <div className="w-9 h-9 rounded-full gradient-sunset flex items-center justify-center text-primary-foreground text-sm font-semibold">
                      {f.display_name[0]?.toUpperCase()}
                    </div>
                    {isLive(presence?.[f.user_id]) && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-background" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm text-foreground block">{f.display_name}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {lastSeenLabel(presence?.[f.user_id])}
                    </span>
                  </div>
                </button>
              ))}
            </>
          )}
        </div>
      )}

      {showGroupBuilder && (
        <GroupBuilder
          friends={friends}
          onCancel={() => { setShowGroupBuilder(false); setShowNewMenu(false); }}
          onCreate={async (name, memberIds) => {
            try {
              const id = await createGroup.mutateAsync({ name, memberIds });
              setOpenId(id);
              setShowGroupBuilder(false);
              setShowNewMenu(false);
            } catch (e: any) {
              toast.error(e?.message || "Could not create");
            }
          }}
        />
      )}

      {(!conversations || conversations.length === 0) && !showNewMenu && (
        <div className="text-center py-12 glass border border-border/50 rounded-2xl">
          <MessageCircle className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
          <p className="font-display font-semibold text-foreground">No conversations yet</p>
          <p className="text-xs text-muted-foreground mt-1">Tap + to start a chat with your circle.</p>
        </div>
      )}

      <div className="space-y-2">
        {(conversations || []).map((c) => {
          const otherId = otherUserOf(c);
          const live = otherId ? isLive(presence?.[otherId]) : false;
          return (
            <button
              key={c.id}
              onClick={() => setOpenId(c.id)}
              className="w-full glass border border-border/50 rounded-2xl p-3 flex items-center gap-3 hover:shadow-soft hover:border-primary/30 transition-all text-left"
            >
              <div className="relative shrink-0">
                <div className="w-11 h-11 rounded-full gradient-sunset flex items-center justify-center text-primary-foreground font-semibold">
                  {c.is_group ? <Users className="w-5 h-5" /> : titleFor(c)[0]?.toUpperCase()}
                </div>
                {live && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-background" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="font-medium text-foreground text-sm truncate">{titleFor(c)}</p>
                  {live && <span className="text-[9px] text-emerald-500 font-semibold">● online</span>}
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {c.last_message?.content || "Say hi 👋"}
                </p>
              </div>
              {c.last_message && (
                <p className="text-[10px] text-muted-foreground shrink-0">
                  {formatDistanceToNow(new Date(c.last_message.created_at), { addSuffix: false })}
                </p>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const GroupBuilder = ({ friends, onCancel, onCreate }: {
  friends: { user_id: string; display_name: string }[];
  onCancel: () => void;
  onCreate: (name: string, ids: string[]) => Promise<void>;
}) => {
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (id: string) => setSelected((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id]);

  return (
    <div className="glass border border-border/50 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="font-display font-semibold text-foreground">New group</p>
        <button onClick={onCancel}><X className="w-4 h-4 text-muted-foreground" /></button>
      </div>
      <input
        value={name} onChange={(e) => setName(e.target.value)}
        placeholder="Group name"
        className="w-full bg-transparent border border-border/50 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary/50"
      />
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Add members</p>
      <div className="space-y-1 max-h-60 overflow-y-auto">
        {friends.map((f) => (
          <label key={f.user_id} className="flex items-center gap-2 p-2 rounded-xl hover:bg-muted/50 cursor-pointer">
            <input type="checkbox" checked={selected.includes(f.user_id)} onChange={() => toggle(f.user_id)} />
            <span className="text-sm text-foreground">{f.display_name}</span>
          </label>
        ))}
      </div>
      <button
        onClick={() => onCreate(name.trim() || "Group", selected)}
        disabled={selected.length === 0 || !name.trim()}
        className="w-full py-2 rounded-xl gradient-sunset text-primary-foreground text-sm font-medium shadow-soft disabled:opacity-60"
      >
        Create
      </button>
    </div>
  );
};

const ChatView = ({ conversationId, conversation, onBack }: {
  conversationId: string;
  conversation?: Conversation;
  onBack: () => void;
}) => {
  const { data: messages } = useMessages(conversationId);
  const send = useSendMessage();
  const updateTheme = useUpdateConversationTheme();
  const markSnap = useMarkSnapViewed();
  const { uploadMedia } = useMediaUpload();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [extrasOpen, setExtrasOpen] = useState(false);
  const [extrasTab, setExtrasTab] = useState<"emoji" | "gif" | "sticker" | "theme">("emoji");
  const [recording, setRecording] = useState(false);
  const snapInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const otherUserId = conversation?.is_group ? null : conversation?.members.find((m) => m.user_id !== user?.id)?.user_id || null;
  const { data: presence } = usePresenceFor(otherUserId ? [otherUserId] : []);
  const otherPresence = otherUserId ? presence?.[otherUserId] : undefined;
  const { data: streak = 0 } = useFriendStreak(conversationId, !!conversation?.is_group);

  const theme = getChatTheme(conversation?.theme);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const submit = async () => {
    if (!text.trim()) return;
    const t = text.trim();
    setText("");
    try {
      await send.mutateAsync({ conversation_id: conversationId, content: t });
    } catch (e: any) {
      toast.error(e?.message || "Could not send");
      setText(t);
    }
  };

  const sendDirect = async (content: string, kind: "text" | "gif" | "sticker" = "text", media_url?: string) => {
    try {
      await send.mutateAsync({ conversation_id: conversationId, content, kind, media_url, media_type: kind === "gif" ? "image" : undefined });
    } catch (e: any) {
      toast.error(e?.message || "Could not send");
    }
  };

  const sendVoice = async (blob: Blob, durationSec: number) => {
    try {
      const file = new File([blob], `voice-${Date.now()}.webm`, { type: "audio/webm" });
      // upload manually to media bucket since useMediaUpload only accepts image/video extensions
      const path = `${user!.id}/${Date.now()}.webm`;
      const { supabase } = await import("@/integrations/supabase/client");
      const { error: upErr } = await supabase.storage.from("media").upload(path, file);
      if (upErr) throw upErr;
      await send.mutateAsync({
        conversation_id: conversationId,
        kind: "voice",
        media_url: path,
        media_type: "audio",
        content: `🎙️ ${durationSec}s`,
      });
      setRecording(false);
    } catch (e: any) {
      toast.error(e?.message || "Could not send voice note");
    }
  };

  const sendSnap = async (file: File) => {
    try {
      const r = await uploadMedia(file);
      if (!r) throw new Error("Upload failed");
      await send.mutateAsync({
        conversation_id: conversationId,
        kind: "snap",
        media_url: r.url,
        media_type: r.type,
        content: "📸 Snap",
      });
      burstConfetti();
    } catch (e: any) {
      toast.error(e?.message || "Could not send snap");
    }
  };

  const openExtras = (tab: "emoji" | "gif" | "sticker" | "theme") => {
    setExtrasTab(tab);
    setExtrasOpen(true);
  };

  const title = conversation?.is_group
    ? (conversation.name || "Group")
    : (conversation?.members.find((m) => m.user_id !== user?.id)?.display_name || "Chat");

  const memberMap = new Map((conversation?.members || []).map((m) => [m.user_id, m.display_name]));

  return createPortal(
    <div className="fixed inset-0 z-[200] flex flex-col bg-background animate-fade-in-up">
      <div className="flex items-center gap-3 px-3 py-3 border-b border-border/40 bg-card/95 backdrop-blur-xl">
        <button onClick={onBack} className="p-1.5 rounded-lg hover:bg-muted/60">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="relative">
          <div className="w-9 h-9 rounded-full gradient-sunset flex items-center justify-center text-primary-foreground font-semibold">
            {conversation?.is_group ? <Users className="w-4 h-4" /> : title[0]?.toUpperCase()}
          </div>
          {!conversation?.is_group && isLive(otherPresence) && (
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-card" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="font-display font-semibold text-foreground leading-none truncate">{title}</p>
            {streak >= 2 && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-orange-500 bg-orange-500/10 px-1.5 py-0.5 rounded-full">
                <Flame className="w-3 h-3" fill="currentColor" /> {streak}
              </span>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {conversation?.is_group
              ? `${conversation.members.length} members`
              : lastSeenLabel(otherPresence)}
          </p>
        </div>
        <button
          onClick={() => openExtras("theme")}
          className="p-2 rounded-full hover:bg-muted/60"
          title="Chat theme"
        >
          <Palette className="w-4 h-4 text-muted-foreground" />
        </button>
      </div>

      <div ref={scrollRef} className={`flex-1 overflow-y-auto space-y-2 px-3 py-4 ${theme.bgClass}`}>
        {(messages || []).map((m) => {
          const mine = m.sender_id === user?.id;
          const isGifMsg = m.kind === "gif" || (!!m.content && /^https?:\/\//i.test(m.content));
          const isStickerMsg = m.kind === "sticker" || (!!m.content && /^sticker:/.test(m.content));
          const stickerEmoji = isStickerMsg ? m.content!.slice(8) : "";
          const isVoice = m.kind === "voice" && m.media_url;
          const isSnap = m.kind === "snap" && m.media_url;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[78%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
                {conversation?.is_group && !mine && (
                  <p className={`text-[10px] mb-0.5 px-1 ${theme.mutedFgClass}`}>{memberMap.get(m.sender_id) || "Friend"}</p>
                )}
                {isVoice ? (
                  <VoiceBubble url={m.media_url!} mine={mine} themeBubble={mine ? theme.bubbleMineClass : theme.bubbleTheirsClass} duration={m.content || ""} />
                ) : isSnap ? (
                  <SnapBubble
                    msg={m}
                    mine={mine}
                    onView={() => markSnap.mutate({ id: m.id, conversation_id: conversationId, viewed_by: m.viewed_by || [] })}
                  />
                ) : isStickerMsg ? (
                  <div className="text-7xl px-2 py-1">{stickerEmoji}</div>
                ) : isGifMsg ? (
                  // GIFs come from external Giphy/Tenor URLs, not our private bucket
                  <img src={m.content!} alt="GIF" className="rounded-2xl max-w-full max-h-64 shadow-soft" />
                ) : (
                  <div className={`px-3.5 py-2 rounded-2xl text-sm whitespace-pre-wrap leading-relaxed ${
                    mine ? `${theme.bubbleMineClass} rounded-br-md` : `${theme.bubbleTheirsClass} rounded-bl-md`
                  }`}>
                    {m.content}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <ChatExtras
        open={extrasOpen}
        onClose={() => setExtrasOpen(false)}
        initialTab={extrasTab}
        currentTheme={conversation?.theme || "watercolor"}
        onPickEmoji={(e) => setText((t) => t + e)}
        onPickGif={(url) => {
          // Store the external GIF URL as content so the renderer can show it directly
          sendDirect(url, "gif");
          setExtrasOpen(false);
        }}
        onPickSticker={(emoji) => {
          sendDirect(`sticker:${emoji}`, "sticker");
          heartBurst();
          setExtrasOpen(false);
        }}
        onPickTheme={async (id) => {
          await updateTheme.mutateAsync({ conversation_id: conversationId, theme: id });
          toast.success("Chat theme updated");
        }}
      />

      {recording ? (
        <VoiceRecorder onCancel={() => setRecording(false)} onSend={sendVoice} />
      ) : (
        <div className="flex items-end gap-1 px-2 py-2 border-t border-border/40 bg-card/80 backdrop-blur-xl">
          <button onClick={() => openExtras("emoji")} className="p-2 rounded-full hover:bg-muted/60 text-muted-foreground" title="Emoji">
            <Smile className="w-4 h-4" />
          </button>
          <button onClick={() => snapInputRef.current?.click()} className="p-2 rounded-full hover:bg-muted/60 text-muted-foreground" title="Send disappearing snap">
            <Camera className="w-4 h-4" />
          </button>
          <button onClick={() => openExtras("gif")} className="p-2 rounded-full hover:bg-muted/60 text-muted-foreground" title="GIF">
            <ImageIcon className="w-4 h-4" />
          </button>
          <button onClick={() => openExtras("sticker")} className="p-2 rounded-full hover:bg-muted/60 text-muted-foreground" title="Stickers">
            <Sparkles className="w-4 h-4" />
          </button>
          <textarea
            value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
            rows={1}
            placeholder="Message…"
            className="flex-1 min-w-0 resize-none bg-muted/40 px-3 py-2 rounded-2xl border border-border/50 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 max-h-32"
          />
          {text.trim() ? (
            <button
              onClick={submit}
              disabled={send.isPending}
              className="w-10 h-10 rounded-full gradient-sunset text-primary-foreground flex items-center justify-center shadow-soft disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => setRecording(true)}
              className="w-10 h-10 rounded-full gradient-sunset text-primary-foreground flex items-center justify-center shadow-soft hover:scale-105 active:scale-95"
              title="Record voice note"
            >
              <Mic className="w-4 h-4" />
            </button>
          )}
          <input
            ref={snapInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) sendSnap(f); e.target.value = ""; }}
          />
        </div>
      )}
    </div>,
    document.body
  );
};

/** Plays a voice note with a tiny play/pause button + animated bars */
const VoiceBubble = ({ url, mine, themeBubble, duration }: { url: string; mine: boolean; themeBubble: string; duration: string }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const signed = useSignedMediaUrl(url);
  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) { a.pause(); setPlaying(false); }
    else { a.play(); setPlaying(true); }
  };
  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-2xl ${themeBubble} ${mine ? "rounded-br-md" : "rounded-bl-md"}`}>
      <button onClick={toggle} className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center">
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" fill="currentColor" />}
      </button>
      <div className="flex items-end gap-0.5 h-5">
        {[3, 5, 7, 4, 6, 8, 5, 3, 6, 4, 7, 5].map((h, i) => (
          <span
            key={i}
            className={`w-0.5 bg-current rounded-full ${playing ? "animate-pulse-soft" : ""}`}
            style={{ height: `${h * 2}px`, animationDelay: `${i * 80}ms` }}
          />
        ))}
      </div>
      <span className="text-[10px] opacity-70">{duration}</span>
      <audio ref={audioRef} src={signed} onEnded={() => setPlaying(false)} preload="metadata" />
    </div>
  );
};

/** Disappearing snap bubble — tap to reveal once, then it shows "Opened" */
const SnapBubble = ({ msg, mine, onView }: { msg: any; mine: boolean; onView: () => void }) => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const opened = (msg.viewed_by || []).includes(user?.id);

  if (mine) {
    return (
      <div className="px-3 py-2 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-xs text-foreground/80 flex items-center gap-2">
        <Camera className="w-3.5 h-3.5" />
        Snap sent · {(msg.viewed_by?.length || 0) > 0 ? "Opened" : "Delivered"}
      </div>
    );
  }

  if (opened && !open) {
    return (
      <div className="px-3 py-2 rounded-2xl bg-muted/60 text-xs text-muted-foreground italic flex items-center gap-2">
        <Eye className="w-3 h-3" /> Snap opened — vanished
      </div>
    );
  }

  if (open) {
    return (
      <div className="fixed inset-0 z-[70] bg-black flex items-center justify-center" onClick={() => setOpen(false)}>
        {msg.media_type === "video" ? (
          <SignedVideo src={msg.media_url} className="max-h-full max-w-full" autoPlay onEnded={() => setOpen(false)} />
        ) : (
          <SignedImg src={msg.media_url} alt="" className="max-h-full max-w-full object-contain" />
        )}
        <p className="absolute top-4 left-4 text-white text-xs bg-black/40 px-3 py-1 rounded-full">Tap anywhere to close · vanishes after</p>
      </div>
    );
  }

  return (
    <button
      onClick={() => { onView(); setOpen(true); }}
      className="px-4 py-3 rounded-2xl bg-gradient-to-br from-amber-300 to-rose-400 text-white font-medium text-sm shadow-soft hover:scale-105 active:scale-95 flex items-center gap-2"
    >
      <Camera className="w-4 h-4" /> Tap to open snap
    </button>
  );
};

export default MessagesView;
