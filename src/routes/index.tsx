import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ShoppingCart } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Athenaeum — Curated Online Bookstore" },
      { name: "description", content: "Browse and buy timeless books from our curated collection." },
    ],
  }),
  component: Index,
});

interface Book {
  id: string; title: string; author: string; price: number;
  cover_url: string | null; genre: string | null; description: string | null;
}

function Index() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    supabase.from("books").select("*").order("created_at").then(({ data }) => {
      setBooks((data as Book[]) ?? []);
      setLoading(false);
    });
  }, []);

  const addToCart = async (bookId: string) => {
    if (!user) { navigate({ to: "/auth" }); return; }
    const { data: existing } = await supabase
      .from("cart_items").select("id, quantity").eq("user_id", user.id).eq("book_id", bookId).maybeSingle();
    if (existing) {
      await supabase.from("cart_items").update({ quantity: existing.quantity + 1 }).eq("id", existing.id);
    } else {
      await supabase.from("cart_items").insert({ user_id: user.id, book_id: bookId, quantity: 1 });
    }
    toast.success("Added to cart");
  };

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="mx-auto max-w-7xl px-6 py-24 md:py-32">
          <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">Est. MMXXVI</p>
          <h1 className="font-serif text-5xl md:text-7xl leading-[1.05] max-w-3xl">
            A quiet library, <em className="text-primary not-italic">open all night.</em>
          </h1>
          <p className="mt-6 max-w-xl text-muted-foreground">
            Hand-picked editions of timeless works. Sign in, fill your cart, and let the words find you.
          </p>
        </div>
        <div className="pointer-events-none absolute -right-20 -top-20 h-96 w-96 rounded-full bg-primary/10 blur-3xl" />
      </section>

      {/* Catalog */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="flex items-end justify-between mb-10">
          <h2 className="font-serif text-3xl">The Collection</h2>
          <span className="text-xs uppercase tracking-widest text-muted-foreground">{books.length} volumes</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] bg-card animate-pulse rounded" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-8 gap-y-12">
            {books.map((b) => (
              <article key={b.id} className="group">
                <div className="relative aspect-[2/3] overflow-hidden rounded bg-secondary mb-4 shadow-[var(--shadow-card)]">
                  {b.cover_url ? (
                    <img src={b.cover_url} alt={b.title} loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground text-xs">No cover</div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent opacity-0 group-hover:opacity-100 transition flex items-end p-4">
                    <Button size="sm" onClick={() => addToCart(b.id)}
                      className="w-full bg-primary text-primary-foreground hover:bg-accent gap-1.5">
                      <ShoppingCart className="h-3.5 w-3.5" /> Add to cart
                    </Button>
                  </div>
                </div>
                <h3 className="font-serif text-lg leading-tight">{b.title}</h3>
                <p className="text-sm text-muted-foreground mt-0.5">{b.author}</p>
                <p className="text-sm text-primary mt-2 font-medium">${b.price.toLocaleString("en-IN")}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
