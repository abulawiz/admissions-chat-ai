import { useEffect, useState } from "react";
import { Mail, MailOpen, Search, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type ContactMessage = {
  id: string;
  full_name: string;
  email: string;
  message: string;
  status: "unread" | "read";
  created_at: string;
};

export default function Mailbox() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ContactMessage | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) toast.error(error.message || "Could not load messages");
    else setMessages((data ?? []) as ContactMessage[]);
    setLoading(false);
  };

  useEffect(() => {
    void load();
    const channel = (supabase as any)
      .channel("admin-contact-inbox")
      .on("postgres_changes", { event: "*", schema: "public", table: "contact_messages" }, () => void load())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, []);

  const openMessage = async (message: ContactMessage) => {
    setSelected(message);
    if (message.status === "unread") {
      const { error } = await (supabase as any).from("contact_messages").update({ status: "read" }).eq("id", message.id);
      if (!error) {
        setMessages((current) => current.map((item) => item.id === message.id ? { ...item, status: "read" } : item));
        setSelected({ ...message, status: "read" });
      }
    }
  };

  const deleteMessage = async (message: ContactMessage) => {
    const { error } = await (supabase as any).from("contact_messages").delete().eq("id", message.id);
    if (error) {
      toast.error(error.message || "Could not delete message");
      return;
    }
    setMessages((current) => current.filter((item) => item.id !== message.id));
    setSelected(null);
    toast.success("Message deleted");
  };

  const filtered = messages.filter((message) => {
    const value = query.trim().toLowerCase();
    if (!value) return true;
    return message.full_name.toLowerCase().includes(value) || message.email.toLowerCase().includes(value) || message.message.toLowerCase().includes(value);
  });

  const unreadCount = messages.filter((message) => message.status === "unread").length;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <div>
            <CardTitle>Message Inbox</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">{unreadCount} unread</p>
          </div>
          <Button variant="outline" onClick={() => void load()} disabled={loading}>Refresh</Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, or message" className="pl-9" />
          </div>

          {loading ? (
            <div className="py-12 text-center text-muted-foreground">Loading messages...</div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">No messages found.</div>
          ) : (
            <div className="divide-y border rounded-lg overflow-hidden">
              {filtered.map((message) => (
                <button key={message.id} type="button" onClick={() => void openMessage(message)} className="w-full text-left p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">{message.status === "unread" ? <Mail className="h-5 w-5 text-primary" /> : <MailOpen className="h-5 w-5 text-muted-foreground" />}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold truncate">{message.full_name}</p>
                        {message.status === "unread" && <Badge>Unread</Badge>}
                      </div>
                      <p className="text-sm text-primary truncate">{message.email}</p>
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{message.message}</p>
                      <p className="text-xs text-muted-foreground mt-2">{new Date(message.created_at).toLocaleString()}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.full_name}</DialogTitle>
                <DialogDescription>{selected.email}</DialogDescription>
              </DialogHeader>
              <div className="text-sm text-muted-foreground">{new Date(selected.created_at).toLocaleString()}</div>
              <div className="whitespace-pre-wrap rounded-lg border bg-muted/30 p-4 text-sm leading-relaxed">{selected.message}</div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button asChild variant="outline"><a href={`mailto:${encodeURIComponent(selected.email)}?subject=${encodeURIComponent("Re: NSUK admissions enquiry")}`}>Reply by email</a></Button>
                <Button variant="destructive" onClick={() => void deleteMessage(selected)}><Trash2 className="h-4 w-4 mr-2" />Delete</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
