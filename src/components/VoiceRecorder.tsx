import { useEffect, useRef, useState } from "react";
import { Mic, Square, Send, X } from "lucide-react";

const VoiceRecorder = ({
  onCancel,
  onSend,
}: {
  onCancel: () => void;
  onSend: (blob: Blob, durationSec: number) => Promise<void>;
}) => {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [sending, setSending] = useState(false);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    start();
    return () => stop(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const b = new Blob(chunksRef.current, { type: "audio/webm" });
        setBlob(b);
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      mediaRef.current = mr;
      setRecording(true);
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      onCancel();
    }
  };

  const stop = (silent = false) => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (mediaRef.current && mediaRef.current.state !== "inactive") {
      mediaRef.current.stop();
    }
    setRecording(false);
    if (silent) setBlob(null);
  };

  const submit = async () => {
    if (!blob) return;
    setSending(true);
    try {
      await onSend(blob, seconds);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex items-center gap-2 px-3 py-2 border-t border-border/40 bg-card/95 backdrop-blur-xl animate-fade-in-up">
      <button onClick={() => { stop(true); onCancel(); }} className="p-2 rounded-full hover:bg-muted/60 text-muted-foreground">
        <X className="w-4 h-4" />
      </button>
      <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-2xl bg-rose-500/10 border border-rose-500/30">
        <span className={`w-2.5 h-2.5 rounded-full bg-rose-500 ${recording ? "animate-pulse" : ""}`} />
        <span className="text-sm font-medium text-foreground">
          {recording ? "Recording…" : blob ? "Ready to send" : "…"}
        </span>
        <span className="text-xs text-muted-foreground ml-auto tabular-nums">
          {Math.floor(seconds / 60).toString().padStart(2, "0")}:{(seconds % 60).toString().padStart(2, "0")}
        </span>
      </div>
      {recording ? (
        <button onClick={() => stop()} className="w-10 h-10 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-soft hover:scale-105 active:scale-95">
          <Square className="w-4 h-4" fill="currentColor" />
        </button>
      ) : (
        <button
          onClick={submit}
          disabled={!blob || sending}
          className="w-10 h-10 rounded-full gradient-sunset text-primary-foreground flex items-center justify-center shadow-soft disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default VoiceRecorder;