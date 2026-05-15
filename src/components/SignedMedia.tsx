import { ImgHTMLAttributes, VideoHTMLAttributes } from "react";
import { useSignedMediaUrl } from "@/hooks/useSignedMedia";

interface SignedImgProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src?: string | null;
  fallback?: string;
}

export const SignedImg = ({ src, fallback, alt = "", ...rest }: SignedImgProps) => {
  const signed = useSignedMediaUrl(src);
  const finalSrc = signed || fallback;
  if (!finalSrc) {
    return <div {...(rest as any)} aria-label={alt} role="img" style={{ background: "hsl(var(--muted))", ...(rest as any).style }} />;
  }
  return <img src={finalSrc} alt={alt} {...rest} />;
};

interface SignedVideoProps extends Omit<VideoHTMLAttributes<HTMLVideoElement>, "src"> {
  src?: string | null;
}

export const SignedVideo = ({ src, ...rest }: SignedVideoProps) => {
  const signed = useSignedMediaUrl(src);
  if (!signed) return <div {...(rest as any)} style={{ background: "hsl(var(--muted))", ...(rest as any).style }} />;
  return <video src={signed} {...rest} />;
};