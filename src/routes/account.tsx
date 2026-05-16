import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "Account — Athenaeum" }] }),
  component: AccountPage,
});

interface Profile {
  full_name: string | null; address: string | null; city: string | null;
  country: string | null; postal_code: string | null;
}
interface Order { id: string; total: number; status: string; created_at: string; }

function AccountPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile>({
    full_name: "", address: "", city: "", country: "", postal_code: "",
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data) setProfile({
        full_name: data.full_name ?? "", address: data.address ?? "",
        city: data.city ?? "", country: data.country ?? "", postal_code: data.postal_code ?? "",
      });
    });
    supabase.from("orders").select("*").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => setOrders((data as Order[]) ?? []));
  }, [user, authLoading]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update(profile).eq("id", user.id);
    setSaving(false);
    if (error) toast.error(error.message); else toast.success("Saved");
  };

  if (!user) return null;

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="font-serif text-4xl mb-2">Your Account</h1>
      <p className="text-muted-foreground mb-10">{user.email}</p>

      <section className="rounded-lg border border-border bg-card p-8 mb-10">
        <h2 className="font-serif text-2xl mb-6">Shipping details</h2>
        <form onSubmit={save} className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 space-y-2">
            <Label>Full name</Label>
            <Input value={profile.full_name ?? ""} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
          </div>
          <div className="sm:col-span-2 space-y-2">
            <Label>Address</Label>
            <Input value={profile.address ?? ""} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>City</Label>
            <Input value={profile.city ?? ""} onChange={(e) => setProfile({ ...profile, city: e.target.value })} />
          </div>
          <div className="space-y-2">
            <Label>Postal code</Label>
            <Input value={profile.postal_code ?? ""} onChange={(e) => setProfile({ ...profile, postal_code: e.target.value })} />
          </div>
          <div className="sm:col-span-2 space-y-2">
            <Label>Country</Label>
            <Input value={profile.country ?? ""} onChange={(e) => setProfile({ ...profile, country: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={saving} className="bg-primary text-primary-foreground hover:bg-accent">
              {saving ? "Saving..." : "Save details"}
            </Button>
          </div>
        </form>
      </section>

      <section>
        <h2 className="font-serif text-2xl mb-6">Order history</h2>
        {orders.length === 0 ? (
          <p className="text-muted-foreground text-sm">No orders yet.</p>
        ) : (
          <ul className="divide-y divide-border border border-border rounded-lg">
            {orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-mono text-xs text-muted-foreground">#{o.id.slice(0, 8)}</p>
                  <p className="text-sm mt-1">{new Date(o.created_at).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-primary font-medium">${Number(o.total).toLocaleString("en-IN")}</p>
                  <p className="text-xs text-muted-foreground capitalize">{o.status}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
