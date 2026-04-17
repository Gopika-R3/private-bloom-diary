import { useState, useEffect } from "react";
import { Save, ChevronDown, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { PROFILE_SECTIONS, calcProfileCompletion } from "@/lib/profileQuestions";
import { toast } from "sonner";

const ProfileBuilder = () => {
  const { user } = useAuth();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [openSection, setOpenSection] = useState<string | null>("essentials");
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("profile_answers")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        const stored = (data?.profile_answers as Record<string, string>) || {};
        setAnswers(stored);
        setLoaded(true);
      });
  }, [user]);

  const completion = calcProfileCompletion(answers);

  const update = (key: string, value: string) =>
    setAnswers((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ profile_answers: answers })
      .eq("user_id", user.id);
    setSaving(false);
    if (error) toast.error("Could not save");
    else toast.success("Profile saved 🌸");
  };

  if (!loaded) {
    return <p className="text-center text-sm text-muted-foreground py-8">Loading…</p>;
  }

  return (
    <div className="space-y-5 animate-fade-in-up pb-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-foreground">About You</h2>
        <p className="text-muted-foreground text-sm">The little things that make you, you 🌷</p>
      </div>

      {/* Progress */}
      <div className="gradient-warm rounded-2xl p-4 shadow-soft">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            Profile {completion}% complete
          </p>
          {completion === 100 && <span className="text-xs">✨ Done!</span>}
        </div>
        <div className="h-2 rounded-full bg-background/40 overflow-hidden">
          <div
            className="h-full gradient-sunset transition-all duration-500"
            style={{ width: `${completion}%` }}
          />
        </div>
      </div>

      {/* Sections */}
      {PROFILE_SECTIONS.map((section) => {
        const isOpen = openSection === section.id;
        const sectionFilled = section.questions.filter((q) => answers[q.key]?.trim()).length;
        return (
          <div key={section.id} className="glass border border-border/50 rounded-2xl overflow-hidden">
            <button
              onClick={() => setOpenSection(isOpen ? null : section.id)}
              className="w-full p-4 flex items-center justify-between hover:bg-muted/20 transition-all"
            >
              <div className="flex items-center gap-3 text-left">
                <span className="text-2xl">{section.emoji}</span>
                <div>
                  <p className="font-display font-semibold text-foreground">{section.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {sectionFilled}/{section.questions.length} · {section.description}
                  </p>
                </div>
              </div>
              <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
            </button>

            {isOpen && (
              <div className="p-4 pt-0 space-y-4 border-t border-border/30">
                {section.questions.map((q) => (
                  <div key={q.key} className="space-y-1.5">
                    <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                      <span>{q.emoji}</span>
                      {q.label}
                    </label>
                    {q.type === "textarea" ? (
                      <textarea
                        value={answers[q.key] || ""}
                        onChange={(e) => update(q.key, e.target.value)}
                        placeholder={q.placeholder}
                        rows={2}
                        className="w-full bg-background/40 border border-border/30 rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-primary resize-none"
                      />
                    ) : q.type === "select" ? (
                      <select
                        value={answers[q.key] || ""}
                        onChange={(e) => update(q.key, e.target.value)}
                        className="w-full bg-background/40 border border-border/30 rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                      >
                        <option value="">Choose…</option>
                        {q.options?.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={q.type}
                        value={answers[q.key] || ""}
                        onChange={(e) => update(q.key, e.target.value)}
                        placeholder={q.placeholder}
                        className="w-full bg-background/40 border border-border/30 rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* Save */}
      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl gradient-sunset text-primary-foreground font-medium shadow-soft hover:shadow-glow transition-all disabled:opacity-50"
      >
        <Save className="w-4 h-4" />
        {saving ? "Saving…" : "Save profile"}
      </button>
    </div>
  );
};

export default ProfileBuilder;
