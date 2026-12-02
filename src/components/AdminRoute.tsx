import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/integrations/supabase/client";

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate("/auth?next=/admin", { replace: true });
      return;
    }

    let active = true;
    (supabase as any)
      .from("user_roles")
      .select("user_id")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle()
      .then(({ data, error }: { data: unknown; error: unknown }) => {
        if (!active) return;
        setIsAdmin(Boolean(data) && !error);
        setChecking(false);
      });

    return () => { active = false; };
  }, [loading, navigate, user]);

  if (loading || checking) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="size-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-bold mb-2">Administrator access required</h1>
          <p className="text-muted-foreground">This area is only available to accounts assigned the admin role.</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
