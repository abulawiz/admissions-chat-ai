import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type ManagedUser = { id: string; email: string | null; created_at: string; is_admin: boolean };

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke<{ users: ManagedUser[] }>("admin-users", { method: "GET" });
      if (error) throw error;
      setUsers(data?.users ?? []);
    } catch (e: any) { toast.error(e.message || "Could not load users"); }
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const setRole = async (id: string, role: string) => {
    try {
      const { error } = await supabase.functions.invoke("admin-users", { body: { userId: id, role } });
      if (error) throw error;
      toast.success("Updated"); await load();
    } catch (e: any) { toast.error(e.message || "Could not update user"); }
  };

  return (
    <Card>
      <CardHeader><CardTitle>Users</CardTitle></CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Actions</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u: any) => (
              <TableRow key={u.id}>
                <TableCell>{u.email ?? u.user?.email ?? u.id}</TableCell>
                <TableCell>{u.is_admin ? "Admin" : "User"}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    {!u.is_admin && <Button size="sm" onClick={() => setRole(u.id, "admin")}>Make admin</Button>}
                    {u.is_admin && <Button size="sm" variant="outline" onClick={() => setRole(u.id, "user")}>Revoke admin</Button>}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
