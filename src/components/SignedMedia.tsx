import { ImgHTMLAttributes, VideoHTMLAttributes, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useSignedMediaUrl } from "@/hooks/useSignedMedia";

interface SignedImgProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src?: string | null;
  fallback?: string;
  errorLabel?: string;
}

export const SignedImg = ({ src, fallback, alt = "", errorLabel, className, ...rest }: SignedImgProps) => {
  const signed = useSignedMediaUrl(src);
  const [attempt, setAttempt] = useState(0);
  const [errored, setErrored] = useState(false);
  const finalSrc = signed || fallback;

  useEffect(() => { setErrored(false); }, [finalSrc]);

  const retry = () => {
    setErrored(false);
    setAttempt((a) => a + 1);
  };

  if (!finalSrc || errored) {
    return (
      <div
        className={className}
        aria-label={alt}
        role="img"
        style={{ background: "hsl(var(--muted))", display: "flex", alignItems: "center", justifyContent: "center", ...(rest as any).style }}
      >
        {errored && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); retry(); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background/90 text-foreground text-xs font-medium shadow-soft hover:bg-background"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        )}
      </div>
    );
  }
  return (
    <img
      key={attempt}
      src={finalSrc}
      alt={alt}
      className={className}
      onError={() => {
        setErrored(true);
        toast.error(errorLabel || "Couldn't load image", { description: "Tap retry to try again." });
      }}
      {...rest}
    />
  );
};

interface SignedVideoProps extends Omit<VideoHTMLAttributes<HTMLVideoElement>, "src"> {
  src?: string | null;
  errorLabel?: string;
}

export const SignedVideo = ({ src, errorLabel, className, ...rest }: SignedVideoProps) => {
  const signed = useSignedMediaUrl(src);
  const [attempt, setAttempt] = useState(0);
  const [errored, setErrored] = useState(false);

  useEffect(() => { setErrored(false); }, [signed]);

  if (!signed || errored) {
    return (
      <div
        className={className}
        style={{ background: "hsl(var(--muted))", display: "flex", alignItems: "center", justifyContent: "center", ...(rest as any).style }}
      >
        {errored && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setErrored(false); setAttempt((a) => a + 1); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background/90 text-foreground text-xs font-medium shadow-soft hover:bg-background"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        )}
      </div>
    );
  }
  return (
    <video
      key={attempt}
      src={signed}
      className={className}
      onError={() => {
        setErrored(true);
        toast.error(errorLabel || "Couldn't load video", { description: "Tap retry to try again." });
      }}
      {...rest}
    />
  );
};