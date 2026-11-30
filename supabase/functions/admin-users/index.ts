import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = req.headers.get("Authorization");
  const accessToken = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!url || !serviceRoleKey || !accessToken) return json({ error: "Sign in to continue" }, 401);

  const adminClient = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await adminClient.auth.getUser(accessToken);
  if (authError || !authData.user) return json({ error: "Your session is invalid. Sign in again." }, 401);

  const { data: adminRole, error: roleError } = await adminClient
    .from("user_roles")
    .select("user_id")
    .eq("user_id", authData.user.id)
    .eq("role", "admin")
    .maybeSingle();
  if (roleError) return json({ error: "Could not verify administrator access" }, 500);
  if (!adminRole) return json({ error: "Administrator access is required" }, 403);

  if (req.method === "GET") {
    const [{ data: usersData, error: usersError }, { data: roles, error: rolesError }] = await Promise.all([
      adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      adminClient.from("user_roles").select("user_id").eq("role", "admin"),
    ]);
    if (usersError || rolesError) return json({ error: "Could not load users" }, 500);
    const adminIds = new Set((roles ?? []).map((row) => row.user_id));
    return json({
      users: usersData.users.map((user) => ({
        id: user.id,
        email: user.email ?? null,
        created_at: user.created_at,
        is_admin: adminIds.has(user.id),
      })),
    });
  }

  let payload: { userId?: unknown; role?: unknown };
  try {
    payload = await req.json();
  } catch {
    return json({ error: "Invalid request" }, 400);
  }

  const { userId, role } = payload;
  if (typeof userId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    return json({ error: "Select a valid account" }, 400);
  }
  if (role !== "admin" && role !== "user") return json({ error: "Role must be admin or user" }, 400);
  if (userId === authData.user.id && role === "user") {
    return json({ error: "You cannot remove your own administrator access" }, 400);
  }

  if (role === "admin") {
    const { error } = await adminClient.from("user_roles").upsert(
      { user_id: userId, role: "admin" },
      { onConflict: "user_id,role", ignoreDuplicates: true },
    );
    if (error) return json({ error: "Could not grant administrator access" }, 500);
  } else {
    const { error } = await adminClient
      .from("user_roles")
      .delete()
      .eq("user_id", userId)
      .eq("role", "admin");
    if (error) return json({ error: "Could not remove administrator access" }, 500);
  }

  return json({ ok: true });
});