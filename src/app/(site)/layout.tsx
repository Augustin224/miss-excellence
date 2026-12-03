import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SiteAssistant } from "@/components/site-assistant";
import { ScrollProgress } from "@/components/scroll-progress";
import { ScrollReveal } from "@/components/scroll-reveal";
import { isSupabaseConfigured } from "@/lib/env";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollProgress />
      <SiteHeader />
      <ScrollReveal />
      {!isSupabaseConfigured && (
        <div className="border-b border-warning/20 bg-warning/10 px-4 py-2 text-center text-xs text-warning">
          Mode configuration : ajoutez vos clés Supabase dans <code className="font-semibold">.env.local</code> pour
          activer les données (voir README).
        </div>
      )}
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <SiteAssistant />
    </div>
  );
}
