import { useState, useRef, useEffect } from "react";
import { Volume2, VolumeX, ChevronDown, ChevronUp } from "lucide-react";

const ambientSounds = [
  { id: "rain", label: "Rain", emoji: "🌧️", url: "https://cdn.pixabay.com/audio/2022/02/22/audio_d1718ab41b.mp3" },
  { id: "ocean", label: "Ocean", emoji: "🌊", url: "https://cdn.pixabay.com/audio/2024/11/04/audio_4956b4ece1.mp3" },
  { id: "forest", label: "Forest", emoji: "🌲", url: "https://cdn.pixabay.com/audio/2022/08/31/audio_419263e1ea.mp3" },
  { id: "fire", label: "Fireplace", emoji: "🔥", url: "https://cdn.pixabay.com/audio/2024/09/26/audio_da4b353a52.mp3" },
  { id: "night", label: "Night", emoji: "🌙", url: "https://cdn.pixabay.com/audio/2022/03/24/audio_1bc7390a13.mp3" },
  { id: "cafe", label: "Café", emoji: "☕", url: "https://cdn.pixabay.com/audio/2024/11/24/audio_3fe82a1d39.mp3" },
];

const AmbientPlayer = () => {
  const [playing, setPlaying] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const toggleSound = (soundId: string) => {
    if (playing === soundId) {
      audioRef.current?.pause();
      audioRef.current = null;
      setPlaying(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    const sound = ambientSounds.find((s) => s.id === soundId);
    if (!sound) return;

    const audio = new Audio(sound.url);
    audio.loop = true;
    audio.volume = volume;
    audio.play().catch(() => {});
    audioRef.current = audio;
    setPlaying(soundId);
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    if (audioRef.current) audioRef.current.volume = newVol;
  };

  return (
    <div className="glass border border-border/50 rounded-2xl shadow-soft overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 py-4"
      >
        <div className="flex items-center gap-3">
          {playing ? (
            <Volume2 className="w-5 h-5 text-primary animate-pulse-soft" />
          ) : (
            <VolumeX className="w-5 h-5 text-muted-foreground" />
          )}
          <div className="text-left">
            <p className="text-sm font-medium text-foreground">
              {playing ? `Playing: ${ambientSounds.find((s) => s.id === playing)?.label}` : "Ambient Sounds"}
            </p>
            <p className="text-xs text-muted-foreground">Set the mood while you write</p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>

      {expanded && (
        <div className="px-5 pb-5 space-y-3 animate-fade-in-up">
          <div className="grid grid-cols-3 gap-2">
            {ambientSounds.map((sound) => (
              <button
                key={sound.id}
                onClick={() => toggleSound(sound.id)}
                className={`p-3 rounded-xl text-center transition-all duration-300
                  ${playing === sound.id
                    ? "gradient-calm shadow-soft scale-105"
                    : "bg-muted/50 hover:bg-muted hover:scale-105"
                  }`}
              >
                <span className="text-2xl block mb-1">{sound.emoji}</span>
                <span className="text-[10px] font-medium text-foreground">{sound.label}</span>
              </button>
            ))}
          </div>

          {playing && (
            <div className="flex items-center gap-3">
              <VolumeX className="w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="flex-1 accent-primary h-1"
              />
              <Volume2 className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AmbientPlayer;
