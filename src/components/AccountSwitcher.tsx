import { useState } from "react";
import { Plus, Check, Trash2, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAccounts } from "@/hooks/useAccounts";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const AccountSwitcher = () => {
  const { user, signOut } = useAuth();
  const { accounts, captureCurrent, switchTo, forget } = useAccounts();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleOpen = async () => {
    setOpen((o) => !o);
    if (!open) await captureCurrent();
  };

  const onAdd = async () => {
    await captureCurrent();
    await signOut();
    navigate("/auth");
  };

  const onSwitch = async (userId: string) => {
    if (userId === user?.id) return;
    try {
      await captureCurrent();
      await switchTo(userId);
      toast("Sign in to continue", { description: "For your security, switching accounts requires re-authentication." });
      navigate("/auth");
    } catch (e: any) {
      toast.error(e.message || "Could not switch — please sign in again");
      navigate("/auth");
    }
  };

  return (
    <div className="relative">
      <button
        onClick={handleOpen}
        className="w-full flex items-center justify-between p-4 rounded-2xl glass border border-border/50 hover:shadow-soft transition-all"
      >
        <div className="flex items-center gap-3">
          <Users className="w-4 h-4 text-foreground" />
          <div className="text-left">
            <p className="text-sm font-medium text-foreground">Accounts</p>
            <p className="text-xs text-muted-foreground">
              {accounts.length} signed in · tap to switch
            </p>
          </div>
        </div>
        <span className="text-xs text-muted-foreground">{open ? "Close" : "Manage"}</span>
      </button>

      {open && (
        <div className="mt-2 space-y-1 glass border border-border/50 rounded-2xl p-2 animate-fade-in-up">
          {accounts.map((a) => (
            <div
              key={a.userId}
              className={`flex items-center gap-3 p-2 rounded-xl hover:bg-muted/50 ${
                a.userId === user?.id ? "bg-primary/10" : ""
              }`}
            >
              <button
                onClick={() => onSwitch(a.userId)}
                className="flex-1 flex items-center gap-3 min-w-0 text-left"
              >
                <div className="w-9 h-9 rounded-full gradient-sunset flex items-center justify-center text-sm font-semibold text-primary-foreground shrink-0">
                  {(a.displayName || a.email || "?")[0]?.toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground truncate">{a.displayName}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{a.email}</p>
                </div>
                {a.userId === user?.id && <Check className="w-4 h-4 text-primary shrink-0" />}
              </button>
              {a.userId !== user?.id && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    forget(a.userId);
                    toast.success("Account removed");
                  }}
                  className="p-1.5 rounded-lg hover:bg-destructive/10"
                  title="Forget this account"
                >
                  <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              )}
            </div>
          ))}

          <button
            onClick={onAdd}
            className="w-full flex items-center gap-2 p-2 rounded-xl text-sm font-medium text-primary hover:bg-primary/10"
          >
            <Plus className="w-4 h-4" /> Add another account
          </button>
        </div>
      )}
    </div>
  );
};

export default AccountSwitcher;