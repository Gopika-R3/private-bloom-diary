import { useEffect, useMemo, useRef, useState } from "react";
import { Send, ArrowLeft, MessageCircle, Plus, Users, X, Smile, Image as ImageIcon, Sparkles, Palette } from "lucide-react";
import { useConversations, useMessages, useSendMessage, useOpenDM, useCreateGroup, useUpdateConversationTheme, Conversation } from "@/hooks/useMessaging";
import { useCircleConnections } from "@/hooks/useCircle";
import { useAuth } from "@/hooks/useAuth";
import { usePresenceFor, isLive, lastSeenLabel } from "@/hooks/usePresence";
import { getChatTheme } from "@/lib/chatExtras";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import ChatExtras from "./ChatExtras";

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
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [extrasOpen, setExtrasOpen] = useState(false);
  const [extrasTab, setExtrasTab] = useState<"emoji" | "gif" | "sticker" | "theme">("emoji");
  const scrollRef = useRef<HTMLDivElement>(null);

  const otherUserId = conversation?.is_group ? null : conversation?.members.find((m) => m.user_id !== user?.id)?.user_id || null;
  const { data: presence } = usePresenceFor(otherUserId ? [otherUserId] : []);
  const otherPresence = otherUserId ? presence?.[otherUserId] : undefined;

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

  const sendDirect = async (content: string) => {
    try {
      await send.mutateAsync({ conversation_id: conversationId, content });
    } catch (e: any) {
      toast.error(e?.message || "Could not send");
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

  return (
    <div className="flex flex-col h-[calc(100vh-9rem)] animate-fade-in-up rounded-2xl overflow-hidden border border-border/40 shadow-soft">
      <div className="flex items-center gap-3 px-3 py-3 border-b border-border/40 bg-card/80 backdrop-blur-xl">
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
          <p className="font-display font-semibold text-foreground leading-none truncate">{title}</p>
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
          const isGifMsg = !!m.content && /^https?:\/\/.*\.(gif|webp|png|jpg|jpeg)(\?.*)?$/i.test(m.content);
          const isStickerMsg = !!m.content && /^sticker:/.test(m.content);
          const stickerEmoji = isStickerMsg ? m.content!.slice(8) : "";
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[78%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
                {conversation?.is_group && !mine && (
                  <p className="text-[10px] text-muted-foreground mb-0.5 px-1">{memberMap.get(m.sender_id) || "Friend"}</p>
                )}
                {isStickerMsg ? (
                  <div className="text-7xl px-2 py-1">{stickerEmoji}</div>
                ) : isGifMsg ? (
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
          sendDirect(url);
          setExtrasOpen(false);
        }}
        onPickSticker={(emoji) => {
          sendDirect(`sticker:${emoji}`);
          setExtrasOpen(false);
        }}
        onPickTheme={async (id) => {
          await updateTheme.mutateAsync({ conversation_id: conversationId, theme: id });
          toast.success("Chat theme updated");
        }}
      />

      <div className="flex items-end gap-1.5 px-2 py-2 border-t border-border/40 bg-card/80 backdrop-blur-xl">
        <button onClick={() => openExtras("emoji")} className="p-2 rounded-full hover:bg-muted/60 text-muted-foreground" title="Emoji">
          <Smile className="w-4 h-4" />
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
          className="flex-1 resize-none bg-muted/40 px-3 py-2 rounded-2xl border border-border/50 text-sm focus:outline-none focus:border-primary/50 max-h-32"
        />
        <button
          onClick={submit}
          disabled={!text.trim() || send.isPending}
          className="w-10 h-10 rounded-full gradient-sunset text-primary-foreground flex items-center justify-center shadow-soft disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default MessagesView;
