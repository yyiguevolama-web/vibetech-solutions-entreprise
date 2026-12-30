export const dynamic = "force-dynamic";

export default async function PublishedStudentSite({ params }: { params: Promise<{ slug: string }> }) {\n  const { slug } = await params;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !anon) return <main style={{fontFamily:"Arial",padding:40}}>Service de publication indisponible.</main>;
  const response = await fetch(url + "/rest/v1/vibe_published_sites?select=title,html,slug&slug=eq." + encodeURIComponent(slug) + "&limit=1", {
    headers: { apikey: anon, Authorization: "Bearer " + anon },
    cache: "no-store"
  });
  const rows = response.ok ? await response.json().catch(() => []) : [];
  const site = Array.isArray(rows) ? rows[0] : null;
  if (!site) return <main style={{fontFamily:"Arial",padding:40,textAlign:"center"}}><h1>Site introuvable</h1><p>Ce site n’existe pas ou n’est plus publié.</p><a href="/">Retour à VibeTech Academy</a></main>;
  return <main style={{position:"fixed",inset:0,background:"#fff"}}><title>{site.title}</title><iframe title={site.title} srcDoc={site.html} sandbox="allow-scripts allow-forms allow-modals" style={{width:"100%",height:"100%",border:0,display:"block"}} /></main>;
}
