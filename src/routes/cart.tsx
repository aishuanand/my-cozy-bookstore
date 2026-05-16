import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ title: "Your Cart — Athenaeum" }] }),
  component: CartPage,
});

interface CartRow {
  id: string;
  quantity: number;
  book_id: string;
  books: { id: string; title: string; author: string; price: number; cover_url: string | null } | null;
}

function CartPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<CartRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("cart_items")
      .select("id, quantity, book_id, books(id, title, author, price, cover_url)")
      .eq("user_id", user.id);
    setItems((data as any) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    load();
  }, [user, authLoading]);

  const setQty = async (id: string, qty: number) => {
    if (qty < 1) return remove(id);
    await supabase.from("cart_items").update({ quantity: qty }).eq("id", id);
    load();
  };
  const remove = async (id: string) => {
    await supabase.from("cart_items").delete().eq("id", id);
    load();
  };

  const total = items.reduce((s, i) => s + (i.books?.price ?? 0) * i.quantity, 0);

  const checkout = async () => {
    if (!user || items.length === 0) return;
    setPlacing(true);
    const { data: order, error } = await supabase
      .from("orders").insert({ user_id: user.id, total }).select().single();
    if (error || !order) { toast.error("Checkout failed"); setPlacing(false); return; }
    const orderItems = items.map((i) => ({
      order_id: order.id, book_id: i.book_id,
      title: i.books?.title ?? "Unknown", price: i.books?.price ?? 0, quantity: i.quantity,
    }));
    await supabase.from("order_items").insert(orderItems);
    await supabase.from("cart_items").delete().eq("user_id", user.id);
    toast.success("Order placed! Thank you.");
    navigate({ to: "/account" });
  };

  if (loading) return <main className="mx-auto max-w-5xl px-6 py-16 text-muted-foreground">Loading...</main>;

  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="font-serif text-4xl mb-10">Your Cart</h1>
      {items.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-border rounded-lg">
          <p className="text-muted-foreground mb-4">Your cart is empty.</p>
          <Button asChild className="bg-primary text-primary-foreground hover:bg-accent">
            <Link to="/">Browse books</Link>
          </Button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_360px] gap-12">
          <ul className="divide-y divide-border">
            {items.map((i) => (
              <li key={i.id} className="flex gap-4 py-6">
                {i.books?.cover_url && (
                  <img src={i.books.cover_url} alt={i.books.title} className="w-20 h-28 object-cover rounded" />
                )}
                <div className="flex-1">
                  <h3 className="font-serif text-lg">{i.books?.title}</h3>
                  <p className="text-sm text-muted-foreground">{i.books?.author}</p>
                  <p className="text-sm text-primary mt-1">₹{i.books?.price.toLocaleString("en-IN")}</p>
                  <div className="flex items-center gap-2 mt-3">
                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setQty(i.id, i.quantity - 1)}>
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-8 text-center text-sm">{i.quantity}</span>
                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setQty(i.id, i.quantity + 1)}>
                      <Plus className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 ml-2 text-muted-foreground" onClick={() => remove(i.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="font-medium">₹{((i.books?.price ?? 0) * i.quantity).toLocaleString("en-IN")}</div>
              </li>
            ))}
          </ul>
          <aside className="h-fit rounded-lg border border-border bg-card p-6 sticky top-24">
            <h2 className="font-serif text-xl mb-4">Summary</h2>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground">Subtotal</span><span>₹{total.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-sm mb-4">
              <span className="text-muted-foreground">Shipping</span><span>Free</span>
            </div>
            <div className="border-t border-border pt-4 flex justify-between font-serif text-lg">
              <span>Total</span><span className="text-primary">₹{total.toLocaleString("en-IN")}</span>
            </div>
            <Button onClick={checkout} disabled={placing}
              className="w-full mt-6 bg-primary text-primary-foreground hover:bg-accent">
              {placing ? "Placing order..." : "Place order"}
            </Button>
          </aside>
        </div>
      )}
    </main>
  );
}
