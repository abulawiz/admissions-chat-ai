import { useCallback, useEffect, useState } from "react";
import { Bell, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/components/AuthProvider";
import { toast } from "sonner";

type ReminderRow = {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
  cancelled_at: string | null;
  delivered_at: string | null;
};

export default function RemindersPage() {
  const { user } = useAuth();
  const [reminders, setReminders] = useState<ReminderRow[]>([]);
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [reminderResult, settingResult] = await Promise.all([
      supabase
        .from("post_utme_reminders")
        .select("id,email,full_name,created_at,cancelled_at,delivered_at")
        .order("created_at", { ascending: false })
        .limit(200),
      supabase.from("site_settings").select("value").eq("key", "post_utme_started").maybeSingle(),
    ]);

    if (reminderResult.error || settingResult.error) {
      toast.error("Could not load POST-UTME reminders.");
    } else {
      setReminders(reminderResult.data ?? []);
      setStarted(settingResult.data?.value === true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateStarted = async (value: boolean) => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("site_settings").upsert({
      key: "post_utme_started",
      value,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      toast.error("Could not update the POST-UTME status.");
    } else {
      setStarted(value);
      toast.success(value ? "POST-UTME marked as started." : "POST-UTME status reset.");
    }
    setSaving(false);
  };

  const cancelReminder = async (id: string) => {
    const { error } = await supabase
      .from("post_utme_reminders")
      .update({ cancelled_at: new Date().toISOString() })
      .eq("id", id);
    if (error) {
      toast.error("Could not cancel this reminder.");
      return;
    }
    toast.success("Reminder cancelled.");
    await load();
  };

  const pending = reminders.filter((reminder) => !reminder.cancelled_at && !reminder.delivered_at).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">POST-UTME reminders</h2>
          <p className="mt-1 text-sm text-muted-foreground">{pending} active sign-ups</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => void load()} disabled={loading} aria-label="Refresh reminders">
            <RefreshCw className="mr-2 size-4" /> Refresh
          </Button>
          <Button onClick={() => void updateStarted(!started)} disabled={saving}>
            <Bell className="mr-2 size-4" />
            {saving ? "Saving…" : started ? "Reset status" : "Mark registration started"}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Registration status</CardTitle>
          <CardDescription>{started ? "Marked as started" : "Not yet marked as started"}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Sign-ups are stored securely. Email alerts are not yet enabled because this app has no verified sender domain.
          </p>
        </CardContent>
      </Card>

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Signed up</TableHead>
              <TableHead>Status</TableHead>
              <TableHead><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reminders.map((reminder) => (
              <TableRow key={reminder.id}>
                <TableCell>{reminder.full_name || "—"}</TableCell>
                <TableCell>{reminder.email}</TableCell>
                <TableCell>{new Date(reminder.created_at).toLocaleDateString()}</TableCell>
                <TableCell>
                  {reminder.cancelled_at ? "Cancelled" : reminder.delivered_at ? "Delivered" : "Pending"}
                </TableCell>
                <TableCell className="text-right">
                  {!reminder.cancelled_at && !reminder.delivered_at && (
                    <Button size="sm" variant="outline" onClick={() => void cancelReminder(reminder.id)}>
                      Cancel
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {!loading && reminders.length === 0 && (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No reminder sign-ups yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}