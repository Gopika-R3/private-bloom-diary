import { useEffect, useRef, useState } from "react";
import { Send, Trash2, Sparkles } from "lucide-react";
import { useSoulMessages, useClearSoulChat, streamSoulReply, SoulMessage } from "@/hooks/useSoulChat";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

const SoulChatView = () => {
  const { data: messages } = useSoulMessages();
  const clear = useClearSoulChat();
  const qc = useQueryClient();
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streamingText]);

  const send = async () => {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");
    setStreaming(true);
    setStreamingText("");
    // Optimistically add user message to query cache
    qc.setQueryData<SoulMessage[]>(["soul-chats", undefined], (old) => old); // noop — refetch after
    try {
      // Show user msg immediately by refetching — but to avoid lag, push to local
      await streamSoulReply(text, (delta) => setStreamingText((s) => s + delta));
    } catch (e: any) {
      toast.error(e?.message || "Soul couldn't reply");
    } finally {
      setStreaming(false);
      setStreamingText("");
      qc.invalidateQueries({ queryKey: ["soul-chats"] });
    }
  };

  const handleClear = async () => {
    if (!confirm("Clear your entire chat with Soul?")) return;
    try {
      await clear.mutateAsync();
      toast.success("Chat cleared");
    } catch {
      toast.error("Could not clear");
    }
  };

  const list = messages || [];

  return (
    <div className="flex flex-col h-[calc(100vh-9rem)] animate-fade-in-up">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full gradient-sunset shadow-glow flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-foreground leading-none">Soul</h2>
            <p className="text-[10px] text-muted-foreground">your companion · always here</p>
          </div>
        </div>
        {list.length > 0 && (
          <button onClick={handleClear} className="p-2 rounded-full hover:bg-muted text-muted-foreground" title="Clear chat">
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 px-1 pb-3">
        {list.length === 0 && !streaming && (
          <div className="text-center mt-12 px-6">
            <div className="w-16 h-16 mx-auto rounded-full gradient-sunset shadow-glow flex items-center justify-center mb-3">
              <Sparkles className="w-7 h-7 text-primary-foreground" />
            </div>
            <p className="font-display text-lg font-semibold text-foreground">Hi, I'm Soul.</p>
            <p className="text-sm text-muted-foreground mt-1">
              Tell me anything — how your day is, what's on your mind, a goal you're chasing, or just say hi.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-2 max-w-xs mx-auto">
              {[
                "I'm feeling overwhelmed today",
                "Help me think through a decision",
                "I want to build a new habit",
                "I need a reframe — i'm spiraling",
              ].map((s) => (
                <button
                  key={s}
                  onClick={() => setInput(s)}
                  className="text-xs text-left px-3 py-2 rounded-xl glass border border-border/50 hover:shadow-soft text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {list.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm whitespace-pre-wrap leading-relaxed ${
                m.role === "user"
                  ? "gradient-sunset text-primary-foreground rounded-br-md shadow-soft"
                  : "glass border border-border/50 text-foreground rounded-bl-md"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}

        {streaming && (
          <div className="flex justify-start">
            <div className="max-w-[80%] px-3.5 py-2.5 rounded-2xl rounded-bl-md text-sm whitespace-pre-wrap leading-relaxed glass border border-border/50 text-foreground">
              {streamingText || <span className="opacity-60">Soul is thinking…</span>}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-end gap-2 pt-2 border-t border-border/40">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={1}
          placeholder="Talk to Soul…"
          className="flex-1 resize-none bg-transparent px-3 py-2 rounded-xl border border-border/50 text-sm focus:outline-none focus:border-primary/50 max-h-32"
        />
        <button
          onClick={send}
          disabled={!input.trim() || streaming}
          className="w-10 h-10 rounded-full gradient-sunset text-primary-foreground flex items-center justify-center shadow-soft disabled:opacity-50 hover:scale-105 active:scale-95 transition-transform"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default SoulChatView;
