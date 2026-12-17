import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { ViewModeProvider } from "@/contexts/ViewModeContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { Auth } from "@/components/Auth";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { isSupabaseConfigured } from "@/lib/supabase";

const queryClient = new QueryClient();

const SetupRequired = () => (
  <main className="min-h-screen flex items-center justify-center bg-background px-6">
    <section className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-card-foreground shadow-lg">
      <h1 className="text-2xl font-bold">Stickee needs setup</h1>
      <p className="mt-3 text-muted-foreground">
        Add your Supabase credentials to{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 text-sm">
          .env.local
        </code>
        , then restart the development server.
      </p>
      <div className="mt-6 space-y-2 rounded-xl bg-muted p-4 font-mono text-sm">
        <div>VITE_SUPABASE_URL=your_supabase_url</div>
        <div>VITE_SUPABASE_ANON_KEY=your_supabase_anon_key</div>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        Copy{" "}
        <code className="rounded bg-muted px-1.5 py-0.5">
          .env.local.example
        </code>{" "}
        to{" "}
        <code className="rounded bg-muted px-1.5 py-0.5">.env.local</code> and
        fill in both values.
      </p>
    </section>
  </main>
);

const AppContent = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <>
      <Toaster />
      <Sonner />
      <HashRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </HashRouter>
    </>
  );
};

const App = () => {
  if (!isSupabaseConfigured) {
    return <SetupRequired />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="stickee-theme" attribute="class">
        <ViewModeProvider>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </ViewModeProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
