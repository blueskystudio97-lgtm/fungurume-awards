import React, { useEffect, useState } from 'react';
import { supabase, Category, Nominee } from '../lib/supabase';
import jsPDF from 'jspdf';
import { resizeImage } from '../utils/resizeImage';
import autoTable from 'jspdf-autotable';
import {
  Lock,
  LogOut,
  Plus,
  Trash2,
  Download,
  FileText,
  Upload,
  TrendingUp,
  Users,
  Wallet,
  Loader2,
  CheckCircle,
} from 'lucide-react';

interface Transaction {
  id: string;
  voter_phone: string;
  operator: string;
  votes_purchased: number;
  amount_cdf: number;
  payment_reference: string;
  status: string;
  created_at: string;
  nominees?: {
    full_name: string;
    code: string;
  };
}

export const AdminDashboard: React.FC = () => {
  // Authentification Admin
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Données
  const [categories, setCategories] = useState<Category[]>([]);
  const [nominees, setNominees] = useState<Nominee[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activeTab, setActiveTab] = useState<'nominees' | 'categories' | 'finances'>('nominees');

  // Formulaire Catégorie
  const [newCatName, setNewCatName] = useState('');

  // Formulaire Nominé
  const [nomName, setNomName] = useState('');
  const [nomCode, setNomCode] = useState('');
  const [nomCatId, setNomCatId] = useState('');
  const [nomBio, setNomBio] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) loadAdminData();
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) loadAdminData();
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  const loadAdminData = async () => {
    const [{ data: cats }, { data: noms }, { data: txs }] = await Promise.all([
      supabase.from('categories').select('*').order('display_order', { ascending: true }),
      supabase.from('nominees').select('*, categories(name)').order('votes_count', { ascending: false }),
      supabase
        .from('vote_transactions')
        .select('*, nominees(full_name, code)')
        .order('created_at', { ascending: false })
        .limit(200),
    ]);

    if (cats) {
      setCategories(cats);
      if (cats.length > 0 && !nomCatId) setNomCatId(cats[0].id);
    }
    if (noms) setNominees(noms as Nominee[]);
    if (txs) setTransactions(txs as Transaction[]);
  };

  // Connexion Admin
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError('Identifiants administrateur invalides.');
    setAuthLoading(false);
  };

  // Ajouter une catégorie
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const slug = newCatName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '-');

    const { error } = await supabase.from('categories').insert({
      name: newCatName.trim(),
      slug,
      display_order: categories.length + 1,
    });

    if (!error) {
      setNewCatName('');
      loadAdminData();
    }
  };

  // Ajouter un nominé + Upload Photo
  const handleAddNominee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomName || !nomCode || !nomCatId) return;
    setSubmitting(true);

    try {
      let publicPhotoUrl = '';

      if (photoFile) {
        const optimized = await resizeImage(photoFile);
        const fileName = `${nomCode.trim().toLowerCase().replace(/[^a-z0-9-]/g, '')}-${Date.now()}.webp`;
        const { error: uploadError } = await supabase.storage
          .from('nominees-photos')
          .upload(fileName, optimized, { contentType: 'image/webp', cacheControl: '31536000' });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from('nominees-photos')
          .getPublicUrl(fileName);
        publicPhotoUrl = urlData.publicUrl;
      }

      const { error } = await supabase.from('nominees').insert({
        full_name: nomName.trim(),
        code: nomCode.trim().toUpperCase(),
        category_id: nomCatId,
        bio: nomBio.trim(),
        photo_url: publicPhotoUrl,
      });

      if (error) throw error;

      setNomName('');
      setNomCode('');
      setNomBio('');
      setPhotoFile(null);
      loadAdminData();
    } catch (err: any) {
      alert('Erreur : ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Supprimer un nominé
  const handleDeleteNominee = async (id: string) => {
    if (!confirm('Voulez-vous vraiment supprimer ce nominé ?')) return;
    await supabase.from('nominees').delete().eq('id', id);
    loadAdminData();
  };

  // Export CSV (Excel) — cellules protégées contre l'injection de formules
  const csvCell = (v: unknown) => {
    let t = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return `"${t.replace(/"/g, '""')}"`;
  };

  const exportToCSV = () => {
    const headers = ['Date', 'Reference', 'Code Candidat', 'Nom Candidat', 'Telephone', 'Operateur', 'Voix', 'Montant (CDF)', 'Statut'];
    const rows = transactions.map((t) => [
      new Date(t.created_at).toLocaleString('fr-FR'),
      t.payment_reference,
      t.nominees?.code || '-',
      t.nominees?.full_name || '-',
      t.voter_phone,
      t.operator,
      t.votes_purchased,
      t.amount_cdf,
      t.status,
    ]);

    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map(csvCell).join(';')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `Rapport_Financier_Fungurume_Awards_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Export PDF Officiel
  const exportToPDF = () => {
    const doc = new jsPDF();
    const totalRevenue = transactions.filter((t) => t.status === 'completed').reduce((sum, t) => sum + Number(t.amount_cdf || 0), 0);
    const totalVoices = nominees.reduce((sum, n) => sum + Number(n.votes_count || 0), 0);

    doc.setFontSize(18);
    doc.text('FUNGURUME AWARDS — RAPPORT OFFICIEL DES VOTES', 14, 20);
    doc.setFontSize(10);
    doc.text(`Date d'édition : ${new Date().toLocaleString('fr-FR')} | Commune de Fungurume, Lualaba`, 14, 28);
    doc.text(`Total Voix : ${totalVoices.toLocaleString()} | Recettes Mobile Money : ${totalRevenue.toLocaleString()} CDF`, 14, 34);

    autoTable(doc, {
      startY: 42,
      head: [['Code', 'Candidat', 'Catégorie', 'Voix Cumulées']],
      body: nominees.map((n) => [
        n.code,
        n.full_name,
        n.categories?.name || '-',
        Number(n.votes_count).toLocaleString(),
      ]),
      theme: 'grid',
      headStyles: { fillColor: [212, 175, 55], textColor: [0, 0, 0] },
    });

    doc.save(`Classement_Fungurume_Awards_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  // ÉCRAN DE CONNEXION ADMIN
  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4 text-white bg-zinc-950">
        <div className="w-full max-w-md p-8 border shadow-2xl bg-zinc-900 border-yellow-500/30 rounded-2xl">
          <div className="mb-6 text-center">
            <div className="flex items-center justify-center w-12 h-12 mx-auto mb-3 border border-yellow-500 rounded-full bg-yellow-500/10">
              <Lock className="w-6 h-6 text-yellow-500" />
            </div>
            <h1 className="text-xl font-bold tracking-wider uppercase">Administration</h1>
            <p className="mt-1 text-xs text-zinc-400">Comité d'Organisation FUNGURUME AWARDS</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block mb-1 text-xs text-zinc-400">Email Administrateur</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 text-sm border bg-zinc-950 border-zinc-800 rounded-xl focus:border-yellow-500 focus:outline-none"
                placeholder="admin@fungurumeawards.cd"
              />
            </div>
            <div>
              <label className="block mb-1 text-xs text-zinc-400">Mot de passe</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 text-sm border bg-zinc-950 border-zinc-800 rounded-xl focus:border-yellow-500 focus:outline-none"
                placeholder="••••••••"
              />
            </div>
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 text-xs font-bold tracking-wider text-black uppercase transition bg-yellow-500 rounded-xl hover:bg-yellow-400"
            >
              {authLoading ? 'Connexion...' : 'Accéder au Panel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // KPIs Financiers & Votes
  const totalRevenueCdf = transactions.filter((t) => t.status === 'completed').reduce((sum, t) => sum + Number(t.amount_cdf || 0), 0);
  const totalVotesCount = nominees.reduce((sum, n) => sum + Number(n.votes_count || 0), 0);

  return (
    <div className="min-h-screen text-white bg-zinc-950">
      {/* HEADER ADMIN */}
      <header className="flex items-center justify-between px-6 py-4 border-b bg-zinc-900 border-white/10">
        <div>
          <h1 className="text-lg font-bold tracking-wide text-yellow-500">PANEL ADMIN • FUNGURUME AWARDS</h1>
          <p className="text-xs text-zinc-400">Connecté : {session.user.email}</p>
        </div>
        <button
          onClick={() => supabase.auth.signOut()}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold transition rounded-lg bg-zinc-800 hover:bg-red-500/20 hover:text-red-400"
        >
          <LogOut className="w-4 h-4" />
          <span>Déconnexion</span>
        </button>
      </header>

      <div className="px-4 py-8 mx-auto max-w-7xl">
        {/* CARTES KPI */}
        <div className="grid gap-6 mb-8 sm:grid-cols-3">
          <div className="flex items-center gap-4 p-6 border bg-zinc-900 border-white/10 rounded-2xl">
            <div className="p-3 text-yellow-500 rounded-xl bg-yellow-500/10">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs uppercase text-zinc-400">Total Voix Cumulées</div>
              <div className="text-2xl font-bold">{totalVotesCount.toLocaleString()}</div>
            </div>
          </div>

          <div className="flex items-center gap-4 p-6 border bg-zinc-900 border-white/10 rounded-2xl">
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs uppercase text-zinc-400">Recettes Mobile Money</div>
              <div className="text-2xl font-bold text-emerald-400">{totalRevenueCdf.toLocaleString()} FC</div>
            </div>
          </div>

          <div className="flex items-center gap-4 p-6 border bg-zinc-900 border-white/10 rounded-2xl">
            <div className="p-3 text-blue-400 rounded-xl bg-blue-500/10">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs uppercase text-zinc-400">Nominés Actifs</div>
              <div className="text-2xl font-bold">{nominees.length}</div>
            </div>
          </div>
        </div>

        {/* NAVIGATION ONGLETS + EXPORTS */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'nominees', label: 'Gestion des Nominés' },
              { id: 'categories', label: 'Catégories' },
              { id: 'finances', label: 'Transactions & Finances' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition ${
                  activeTab === tab.id
                    ? 'bg-yellow-500 text-black'
                    : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              onClick={exportToCSV}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold border rounded-xl bg-zinc-900 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10"
            >
              <Download className="w-4 h-4" />
              <span>Export Excel (CSV)</span>
            </button>
            <button
              onClick={exportToPDF}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-yellow-400 border rounded-xl bg-zinc-900 border-yellow-500/40 hover:bg-yellow-500/10"
            >
              <FileText className="w-4 h-4" />
              <span>Classement PDF</span>
            </button>
          </div>
        </div>

        {/* ONGLET 1 : NOMINÉS */}
        {activeTab === 'nominees' && (
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Formulaire d'ajout */}
            <form onSubmit={handleAddNominee} className="p-6 space-y-4 border bg-zinc-900 border-white/10 rounded-2xl h-fit">
              <h2 className="text-base font-bold text-yellow-500">Ajouter un Nominé</h2>

              <div>
                <label className="block mb-1 text-xs text-zinc-400">Nom complet / Nom d'artiste</label>
                <input
                  type="text"
                  required
                  value={nomName}
                  onChange={(e) => setNomName(e.target.value)}
                  placeholder="Ex: TEMØ"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 text-xs text-zinc-400">Code Vote</label>
                  <input
                    type="text"
                    required
                    value={nomCode}
                    onChange={(e) => setNomCode(e.target.value)}
                    placeholder="FA-105"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-xs text-zinc-400">Catégorie</label>
                  <select
                    value={nomCatId}
                    onChange={(e) => setNomCatId(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block mb-1 text-xs text-zinc-400">Biographie courte</label>
                <textarea
                  rows={3}
                  value={nomBio}
                  onChange={(e) => setNomBio(e.target.value)}
                  placeholder="Parcours et réalisations à Fungurume..."
                  className="w-full px-3 py-2 text-sm border bg-zinc-950 border-zinc-800 rounded-xl"
                />
              </div>

              <div>
                <label className="block mb-1 text-xs text-zinc-400">Photo officielle</label>
                <label className="flex items-center justify-center gap-2 p-4 text-xs border border-dashed cursor-pointer border-zinc-700 hover:border-yellow-500 rounded-xl text-zinc-300">
                  <Upload className="w-4 h-4 text-yellow-500" />
                  <span>{photoFile ? photoFile.name : 'Choisir une image (JPG, PNG)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex items-center justify-center w-full gap-2 py-3 text-xs font-bold tracking-wider text-black uppercase bg-yellow-500 rounded-xl"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                <span>Enregistrer le Candidat</span>
              </button>
            </form>

            {/* Liste des nominés */}
            <div className="overflow-x-auto border lg:col-span-2 bg-zinc-900 border-white/10 rounded-2xl">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase border-b bg-zinc-950 text-zinc-400 border-white/10">
                  <tr>
                    <th className="p-4">Candidat</th>
                    <th className="p-4">Catégorie</th>
                    <th className="p-4">Voix</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {nominees.map((n) => (
                    <tr key={n.id} className="hover:bg-white/[0.02]">
                      <td className="flex items-center gap-3 p-4">
                        <img
                          src={n.photo_url || '/trophy.jpg'}
                          alt={n.full_name}
                          loading="lazy"
                          className="object-cover w-10 h-10 border rounded-full border-yellow-500/40"
                        />
                        <div>
                          <div className="font-bold text-white">{n.full_name}</div>
                          <div className="font-mono text-xs text-yellow-500">{n.code}</div>
                        </div>
                      </td>
                      <td className="p-4 text-xs text-zinc-300">{n.categories?.name}</td>
                      <td className="p-4 font-bold text-yellow-400">{Number(n.votes_count).toLocaleString()}</td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteNominee(n.id)}
                          className="p-2 transition text-zinc-400 hover:text-red-400"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ONGLET 2 : CATÉGORIES */}
        {activeTab === 'categories' && (
          <div className="max-w-xl p-6 space-y-6 border bg-zinc-900 border-white/10 rounded-2xl">
            <form onSubmit={handleAddCategory} className="flex gap-3">
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Nouvelle catégorie (ex: Meilleur Artiste Gospel)"
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-yellow-500 text-black font-bold text-xs uppercase"
              >
                Ajouter
              </button>
            </form>

            <ul className="divide-y divide-white/10">
              {categories.map((cat) => (
                <li key={cat.id} className="flex items-center justify-between py-3 text-sm">
                  <span className="font-semibold">{cat.name}</span>
                  <span className="font-mono text-xs text-zinc-400">{cat.slug}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* ONGLET 3 : FINANCES */}
        {activeTab === 'finances' && (
          <div className="overflow-x-auto border bg-zinc-900 border-white/10 rounded-2xl">
            <table className="w-full text-xs text-left">
              <thead className="uppercase border-b bg-zinc-950 text-zinc-400 border-white/10">
                <tr>
                  <th className="p-4">Date</th>
                  <th className="p-4">Référence</th>
                  <th className="p-4">Candidat</th>
                  <th className="p-4">Téléphone</th>
                  <th className="p-4">Opérateur</th>
                  <th className="p-4">Voix</th>
                  <th className="p-4">Montant</th>
                  <th className="p-4">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="p-4 text-zinc-400">{new Date(tx.created_at).toLocaleString('fr-FR')}</td>
                    <td className="p-4 font-mono">{tx.payment_reference}</td>
                    <td className="p-4 font-bold">
                      {tx.nominees?.full_name} ({tx.nominees?.code})
                    </td>
                    <td className="p-4">{tx.voter_phone}</td>
                    <td className="p-4">{tx.operator}</td>
                    <td className="p-4 font-bold text-yellow-500">+{tx.votes_purchased}</td>
                    <td className="p-4 font-bold text-emerald-400">{Number(tx.amount_cdf).toLocaleString()} FC</td>
                    <td className="p-4">
                      {tx.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle className="w-3.5 h-3.5" /> Validé
                        </span>
                      ) : tx.status === 'pending' ? (
                        <span className="text-amber-400">En attente</span>
                      ) : (
                        <span className="text-red-400">Échoué</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
