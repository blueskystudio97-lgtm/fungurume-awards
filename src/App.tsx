import React, { useEffect, useState, useMemo } from 'react';
import { supabase, Category, Nominee } from './lib/supabase';
import { VoteModal } from './components/VoteModal';
import { TicketBookingModal } from './components/TicketBookingModal';
import { FindTicket } from './components/FindTicket';
import { Link } from 'react-router-dom';
import { AuthModal } from './components/AuthModal';
import { Trophy, Award, CheckSquare, Search, Sparkles, Check, ShieldCheck, Scale, GlassWater } from 'lucide-react';

type Tier = 'STANDARD' | 'VIP' | 'CORPORATE';

const TIERS: {
  id: Tier; kicker: string; title: string; price: string; unit: string; cta: string; featured?: boolean; perks: string[];
}[] = [
  { id: 'STANDARD', kicker: 'Accès Salle', title: 'Pass Standard', price: '15 $', unit: '/ personne', cta: 'Réserver',
    perks: ['Accès à la cérémonie', 'Passage Tapis Rouge', 'Rafraîchissement inclus'] },
  { id: 'VIP', kicker: 'Expérience Prestige', title: 'Pass VIP', price: '50 $', unit: '/ personne', cta: 'Réserver VIP', featured: true,
    perks: ['Place réservée Zone VIP (Avant-scène)', 'Dîner de Gala & Cocktail complet', 'Shooting photo officiel Tapis Rouge', 'Accès After-Party des Lauréats'] },
  { id: 'CORPORATE', kicker: 'Entreprises & Sponsors', title: 'Table Corporate', price: '300 $', unit: '/ 6 places', cta: 'Réserver la table',
    perks: ['Table privée 6 personnes + Champagne', 'Logo affiché sur l’écran géant', 'Remise officielle d’un trophée'] },
];

export default function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [nominees, setNominees] = useState<Nominee[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeNominee, setActiveNominee] = useState<Nominee | null>(null);
  const [activeTier, setActiveTier] = useState<Tier | null>(null);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);

  const fetchData = async () => {
    if (import.meta.env.VITE_SUPABASE_URL?.includes('placeholder')) {
      setCategories([]);
      setNominees([]);
      setLoading(false);
      return;
    }

    try {
      const [{ data: catData }, { data: nomData }] = await Promise.all([
        supabase.from('categories').select('*').order('display_order', { ascending: true }),
        supabase.from('nominees').select('*, categories(name)').eq('is_active', true).order('votes_count', { ascending: false }),
      ]);
      if (catData) setCategories(catData);
      if (nomData) setNominees(nomData as Nominee[]);
    } catch {
      setCategories([]);
      setNominees([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    if (import.meta.env.VITE_SUPABASE_URL?.includes('placeholder')) return;

    const channel = supabase
      .channel('realtime-votes')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'nominees' }, (payload) => {
        setNominees((prev) =>
          prev.map((n) => (n.id === payload.new.id ? { ...n, votes_count: payload.new.votes_count } : n))
        );
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (import.meta.env.VITE_SUPABASE_URL?.includes('placeholder')) return;

    supabase.auth.getSession().then(({ data }) => setUserEmail(data.session?.user.email ?? null));
    const { data: l } = supabase.auth.onAuthStateChange((_e, s) => {
      setUserEmail(s?.user.email ?? null);
      if (s) setAuthOpen(false);
    });
    return () => l.subscription.unsubscribe();
  }, []);

  const totalVotes = useMemo(() => nominees.reduce((acc, n) => acc + Number(n.votes_count || 0), 0), [nominees]);

  const filteredNominees = useMemo(
    () =>
      nominees.filter((n) => {
        const q = searchQuery.toLowerCase();
        const matchCat = selectedCategory === 'ALL' || n.category_id === selectedCategory;
        return matchCat && (n.full_name.toLowerCase().includes(q) || n.code.toLowerCase().includes(q));
      }),
    [nominees, selectedCategory, searchQuery]
  );

  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {};
    nominees.forEach((n) => {
      map[n.category_id] = (map[n.category_id] || 0) + Number(n.votes_count || 0);
    });
    return map;
  }, [nominees]);

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans">
      {/* NAVBAR */}
      <header className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <a href="#" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full border border-yellow-500 flex items-center justify-center bg-zinc-900">
              <Trophy className="w-5 h-5 text-yellow-500" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-wider block leading-none">FUNGURUME</span>
              <span className="text-[10px] tracking-[0.35em] text-yellow-500 font-semibold">AWARDS</span>
            </div>
          </a>
          <nav className="hidden md:flex items-center gap-8 text-sm text-zinc-300">
            <a href="#apropos" className="hover:text-yellow-500 transition">La Cérémonie</a>
            <a href="#votes" className="hover:text-yellow-500 transition">Votes</a>
            <a href="#gala" className="hover:text-yellow-500 transition">Soirée de Gala</a>
          </nav>
          <div className="flex items-center gap-3">
            {userEmail ? (
              <button onClick={() => supabase.auth.signOut()} className="hidden sm:block text-xs text-zinc-300 hover:text-white max-w-[10rem] truncate" title="Se déconnecter">
                {userEmail} · Déconnexion
              </button>
            ) : (
              <button onClick={() => setAuthOpen(true)} className="px-4 py-2.5 rounded-full border border-white/20 hover:border-yellow-500 text-xs font-bold uppercase tracking-wider transition">
                Connexion
              </button>
            )}
            <a href="#votes" className="px-5 py-2.5 rounded-full bg-yellow-500 text-black font-bold text-xs uppercase tracking-wider hover:bg-yellow-400 transition">
              Voter en direct
            </a>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative py-20 px-4 text-center border-b border-white/5 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-yellow-500/15 via-zinc-950 to-zinc-950">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-yellow-500/30 text-yellow-400 text-xs font-semibold uppercase tracking-widest mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Édition Officielle 2026 • Fungurume, Lualaba</span>
          </div>
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight mb-6">
            L'ÉLITE DE <span className="text-yellow-500">FUNGURUME</span> SOUS LES PROJECTEURS
          </h1>
          <p className="text-zinc-400 max-w-2xl mx-auto text-sm sm:text-base mb-10">
            Soutenez les artistes, entrepreneurs, médias et acteurs sociaux qui font la fierté de notre cité. Les résultats évoluent en temps réel.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-14">
            <a href="#votes" className="w-full sm:w-auto px-8 py-4 rounded-full bg-gradient-to-r from-yellow-500 to-amber-600 text-black font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2">
              <CheckSquare className="w-4 h-4" /> Accéder aux Votes
            </a>
            <a href="#gala" className="w-full sm:w-auto px-8 py-4 rounded-full border border-white/20 hover:border-yellow-500 text-white font-semibold text-sm uppercase tracking-wider transition">
              Réserver un Pass Gala
            </a>
          </div>
          <div className="grid grid-cols-3 gap-4 max-w-xl mx-auto pt-8 border-t border-white/10">
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-yellow-500">{categories.length}</div>
              <div className="text-xs uppercase tracking-wider text-zinc-400">Catégories</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-white">{totalVotes.toLocaleString()}</div>
              <div className="text-xs uppercase tracking-wider text-zinc-400">Voix en direct</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-bold text-yellow-500">{nominees.length}</div>
              <div className="text-xs uppercase tracking-wider text-zinc-400">Nominés</div>
            </div>
          </div>
        </div>
      </section>

      {/* LA CÉRÉMONIE + TROPHÉE */}
      <section id="apropos" className="py-20 bg-zinc-900/60 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-yellow-500 text-xs font-bold uppercase tracking-[0.25em]">Notre Vision</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2 mb-6">
              Valoriser les talents qui font rayonner Fungurume
            </h2>
            <p className="text-zinc-400 leading-relaxed mb-6">
              <strong className="text-white">FUNGURUME AWARDS</strong> récompense chaque année les personnalités, artistes, entrepreneurs, médias et acteurs communautaires qui marquent positivement la commune de Fungurume.
            </p>
            <ul className="space-y-4 text-sm text-zinc-300">
              <li className="flex items-center gap-3"><ShieldCheck className="w-5 h-5 text-yellow-500 shrink-0" /><span>Chaque voix est liée à une transaction vérifiée.</span></li>
              <li className="flex items-center gap-3"><Scale className="w-5 h-5 text-yellow-500 shrink-0" /><span>Combinaison du vote du public (60 %) et du jury d'experts (40 %).</span></li>
              <li className="flex items-center gap-3"><GlassWater className="w-5 h-5 text-yellow-500 shrink-0" /><span>Tapis rouge, prestations scéniques et remise de trophées en direct.</span></li>
            </ul>
          </div>
          <figure className="rounded-2xl overflow-hidden border border-yellow-500/30 bg-zinc-100 shadow-2xl">
            <img src="/trophy.jpg" alt="Trophée Prix d'Excellence FUNGURUME AWARDS" className="w-full h-auto object-cover" />
            <figcaption className="bg-zinc-950 px-5 py-3 text-xs text-zinc-400 flex items-center gap-2">
              <Award className="w-4 h-4 text-yellow-500" /> Le Prix d'Excellence — trophée officiel
            </figcaption>
          </figure>
        </div>
      </section>

      {/* VOTES */}
      <main id="votes" className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="text-yellow-500 text-xs font-bold uppercase tracking-[0.25em]">Compétition Officielle</span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2 mb-3">Votez pour vos Nominés</h2>
          <p className="text-zinc-400 text-sm">
            Choisissez votre candidat et validez via Mobile Money (M-Pesa, Airtel Money, Orange Money) ou profitez d'un vote gratuit par jour.
          </p>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-10">
          <div className="flex flex-wrap gap-2 justify-center">
            {[{ id: 'ALL', name: `Toutes (${nominees.length})` }, ...categories].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition ${
                  selectedCategory === cat.id
                    ? 'bg-yellow-500 text-black'
                    : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-yellow-500'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Rechercher un nom ou code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-full pl-10 pr-4 py-2 text-xs text-white focus:border-yellow-500 focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20 text-zinc-400 text-sm">Chargement des nominés...</div>
        ) : filteredNominees.length === 0 ? (
          <div className="text-center py-20 text-zinc-400 text-sm">Aucun nominé pour le moment.</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredNominees.map((nominee) => {
              const catTotal = categoryTotals[nominee.category_id] || 0;
              const pct = catTotal > 0 ? Math.round((Number(nominee.votes_count) / catTotal) * 100) : 0;
              return (
                <div key={nominee.id} className="bg-zinc-900 border border-white/10 rounded-2xl overflow-hidden hover:border-yellow-500/50 transition flex flex-col justify-between group">
                  <div>
                    <div className="relative h-64 bg-zinc-950 overflow-hidden">
                      <img
                        src={nominee.photo_url || '/trophy.jpg'}
                        alt={nominee.full_name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-transparent" />
                      <span className="absolute top-3 left-3 bg-black/75 border border-yellow-500/40 text-yellow-400 text-xs font-bold uppercase px-3 py-1 rounded-full">
                        {nominee.categories?.name}
                      </span>
                      <span className="absolute top-3 right-3 bg-yellow-500 text-black font-mono text-xs font-extrabold px-2.5 py-1 rounded">
                        {nominee.code}
                      </span>
                    </div>
                    <div className="p-6">
                      <h3 className="text-xl font-bold text-white">{nominee.full_name}</h3>
                      <p className="text-xs text-zinc-400 mt-2 line-clamp-2">{nominee.bio}</p>
                      <div className="mt-5">
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="font-semibold text-zinc-200">{Number(nominee.votes_count).toLocaleString()} voix</span>
                          <span className="font-bold text-yellow-500">{pct}%</span>
                        </div>
                        <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-amber-600 to-yellow-400 transition-all duration-500" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="px-6 pb-6">
                    <button
                      onClick={() => setActiveNominee(nominee)}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-600 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:opacity-95 transition"
                    >
                      <CheckSquare className="w-4 h-4" />
                      <span>Voter pour {nominee.code}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* GALA */}
      <section id="gala" className="py-20 bg-zinc-900/60 border-t border-white/10">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <span className="text-yellow-500 text-xs font-bold uppercase tracking-[0.25em]">Événement Majeur</span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2 mb-4">La Grande Soirée de Gala</h2>
          <p className="text-zinc-400 max-w-xl mx-auto text-sm mb-12">
            Réservez votre place pour le tapis rouge et le dévoilement des lauréats. Billet PDF avec QR code envoyé dès le paiement confirmé.
          </p>
          <div className="grid md:grid-cols-3 gap-6 text-left">
            {TIERS.map((t) => (
              <div
                key={t.id}
                className={`relative rounded-2xl p-6 flex flex-col justify-between ${
                  t.featured ? 'bg-gradient-to-b from-zinc-800 to-zinc-950 border-2 border-yellow-500 shadow-xl' : 'bg-zinc-950 border border-white/10'
                }`}
              >
                {t.featured && (
                  <span className="absolute -top-3 right-6 bg-yellow-500 text-black text-xs font-extrabold uppercase px-3 py-1 rounded-full">Populaire</span>
                )}
                <div>
                  <span className={`text-xs uppercase tracking-wider font-semibold ${t.featured ? 'text-yellow-400' : 'text-zinc-400'}`}>{t.kicker}</span>
                  <h3 className="font-display text-xl font-bold mt-1">{t.title}</h3>
                  <div className={`text-3xl font-bold my-4 ${t.featured ? 'text-yellow-500' : 'text-white'}`}>
                    {t.price} <span className="text-xs text-zinc-400 font-normal">{t.unit}</span>
                  </div>
                  <ul className="space-y-2.5 text-xs text-zinc-300 mb-6">
                    {t.perks.map((p) => (
                      <li key={p} className="flex gap-2"><Check className="w-4 h-4 text-yellow-500 shrink-0" />{p}</li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => setActiveTier(t.id)}
                  className={`w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
                    t.featured ? 'bg-gradient-to-r from-yellow-500 to-amber-600 text-black' : 'border border-white/20 hover:border-yellow-500'
                  }`}
                >
                  {t.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <FindTicket />

      <footer className="bg-black border-t border-white/10 py-10 text-xs text-zinc-400">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-center gap-2 text-white font-bold mb-6">
            <Award className="w-4 h-4 text-yellow-500" />
            <span className="font-display tracking-wider">FUNGURUME AWARDS</span>
          </div>
          <div className="flex flex-col items-center gap-2 mb-6 text-center">
            <a href="mailto:infos@fungurumeawards.cd" className="hover:text-yellow-500 transition">
              infos@fungurumeawards.cd
            </a>
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
              <a href="tel:+243816972187" className="hover:text-yellow-500 transition">+243 816 972 187</a>
              <a href="tel:+243975003527" className="hover:text-yellow-500 transition">+243 975 003 527</a>
            </div>
          </div>
          <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-zinc-400">
            <p>© 2026 FUNGURUME AWARDS — Fungurume, Lualaba, RDC. Tous droits réservés.</p>
            <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
              <Link to="/politiques#confidentialite" className="hover:text-yellow-500 transition">Confidentialité</Link>
              <Link to="/politiques#reglement-votes" className="hover:text-yellow-500 transition">Règlement des votes</Link>
              <Link to="/politiques#paiement-billetterie" className="hover:text-yellow-500 transition">Paiement &amp; billetterie</Link>
              <Link to="/politiques#charte-nomines" className="hover:text-yellow-500 transition">Charte des nominés</Link>
              <Link to="/politiques#securite-pi" className="hover:text-yellow-500 transition">Sécurité &amp; propriété intellectuelle</Link>
            </div>
          </div>
        </div>
      </footer>

      <VoteModal
        nominee={activeNominee}
        onClose={() => setActiveNominee(null)}
        onSuccess={fetchData}
      />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
      <TicketBookingModal tier={activeTier} onClose={() => setActiveTier(null)} />
    </div>
  );
}
