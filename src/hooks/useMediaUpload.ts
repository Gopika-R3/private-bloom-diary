import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export const useMediaUpload = () => {
  const { user } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const uploadMedia = async (
    file: File,
    opts?: { allowAny?: boolean }
  ): Promise<{ url: string; type: string; name: string; mimeType: string } | null> => {
    if (!user) return null;
    setUploading(true);
    setProgress(10);

    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "";
      const isVideo = ["mp4", "mov", "webm", "avi"].includes(ext);
      const isImage = ["jpg", "jpeg", "png", "gif", "webp", "heic"].includes(ext);

      if (!isVideo && !isImage && !opts?.allowAny) throw new Error("Unsupported file type");

      const fileName = `${user.id}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      setProgress(30);

      const { error } = await supabase.storage
        .from("media")
        .upload(fileName, file, { upsert: false });

      if (error) throw error;
      setProgress(80);

      // Bucket is private. Store the storage path; readers fetch signed URLs on demand.
      setProgress(100);
      return {
        url: fileName, // storage path (e.g. "<userId>/<uuid>.jpg")
        type: isVideo ? "video" : isImage ? "image" : "file",
        name: file.name,
        mimeType: file.type || "",
      };
    } catch (err) {
      throw err;
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 500);
    }
  };

  return { uploadMedia, uploading, progress };
};
