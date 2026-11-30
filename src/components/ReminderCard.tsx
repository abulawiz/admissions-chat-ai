import { useState, type FormEvent } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export default function ReminderCard() {
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const { error } = await supabase.from("post_utme_reminders").insert({
      full_name: name.trim() || null,
      email: email.trim().toLowerCase(),
    });
    if (error) {
      toast.error("Could not save your reminder. Please try again.");
    } else {
      toast.success("Your reminder sign-up was saved. Email alerts are pending sender setup.");
      setName("");
      setEmail("");
    }
    setSaving(false);
  };
  return <Card className="max-w-xl mx-auto border-primary/20"><CardHeader><CardTitle className="flex items-center gap-2"><Bell className="size-5 text-primary" /> POST-UTME reminder</CardTitle><CardDescription>Sign up for an email alert when POST-UTME registration officially starts. Email delivery is pending sender setup.</CardDescription></CardHeader><CardContent><form onSubmit={submit} className="space-y-3"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name (optional)" /><Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" /><Button disabled={saving} className="w-full">{saving ? "Saving…" : "Remind me"}</Button></form></CardContent></Card>;
}
