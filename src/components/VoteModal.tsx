import React, { useState } from 'react';
import { invokeFn, Nominee } from '../lib/supabase';
import { X, ShieldCheck, Smartphone, Loader2, CheckCircle2 } from 'lucide-react';

interface VoteModalProps {
  nominee: Nominee | null;
  onClose: () => void;
  onSuccess: () => void;
}

// Affichage uniquement : les prix réels sont appliqués côté serveur (Edge Function).
const VOTE_PACKS = [
  { votes: 1, priceCdf: 0, label: '1 Vote — Gratuit (1x / jour)' },
  { votes: 5, priceCdf: 1000, label: '5 Votes — 1 000 FC' },
  { votes: 15, priceCdf: 2500, label: '15 Votes — 2 500 FC' },
  { votes: 50, priceCdf: 7500, label: '50 Votes — 7 500 FC (Pack Soutien)' },
  { votes: 150, priceCdf: 20000, label: '150 Votes — 20 000 FC (Pack Fan Club)' },
];

export const VoteModal: React.FC<VoteModalProps> = ({ nominee, onClose, onSuccess }) => {
  const [selectedPack, setSelectedPack] = useState(VOTE_PACKS[1]);
  const [operator, setOperator] = useState<'M-Pesa' | 'Airtel Money' | 'Orange Money'>('M-Pesa');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!nominee) return null;

  const handleClose = () => {
    setConfirmed(false);
    setErrorMsg('');
    onClose();
  };

  const handleVoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanPhone = phone.replace(/\s+/g, '');
    if (cleanPhone.length < 9) {
      setErrorMsg('Veuillez entrer un numéro valide (ex: 0816972187).');
      return;
    }

    setLoading(true);
    try {
      const res = await invokeFn<{ free: boolean; paymentUrl?: string }>('init-vote-payment', {
        nomineeId: nominee.id,
        voterPhone: cleanPhone,
        operator,
        votes: selectedPack.votes,
      });

      if (res.free) {
        setConfirmed(true);
        onSuccess();
      } else if (res.paymentUrl) {
        // Les voix sont créditées automatiquement par le webhook après validation du PIN.
        window.location.href = res.paymentUrl;
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Erreur lors de la validation du vote.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-yellow-500/40 rounded-2xl max-w-md w-full p-6 relative shadow-2xl text-white">
        <button onClick={handleClose} className="absolute top-4 right-4 text-zinc-400 hover:text-white transition">
          <X className="w-6 h-6" />
        </button>

        {confirmed ? (
          <div className="text-center py-8 space-y-4">
            <CheckCircle2 className="w-16 h-16 text-yellow-500 mx-auto" />
            <h3 className="text-2xl font-bold">Vote Enregistré !</h3>
            <p className="text-sm text-zinc-300">
              <span className="text-yellow-400 font-bold">+1 voix</span> pour{' '}
              <strong className="text-white">{nominee.full_name}</strong> ({nominee.code}).
            </p>
            <button
              onClick={handleClose}
              className="mt-4 w-full py-3 rounded-xl bg-yellow-500 text-black font-bold text-xs uppercase tracking-wider"
            >
              Fermer
            </button>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <span className="text-xs uppercase tracking-widest text-yellow-500 font-bold">
                {nominee.categories?.name || 'Candidat Officiel'}
              </span>
              <h3 className="text-2xl font-bold mt-1">{nominee.full_name}</h3>
              <span className="inline-block mt-1 px-2.5 py-0.5 bg-zinc-800 border border-zinc-700 rounded text-xs font-mono text-yellow-400">
                Code : {nominee.code}
              </span>
            </div>

            <form onSubmit={handleVoteSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Choisissez votre pack de voix</label>
                <select
                  value={selectedPack.votes}
                  onChange={(e) => {
                    const found = VOTE_PACKS.find((p) => p.votes === Number(e.target.value));
                    if (found) setSelectedPack(found);
                  }}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:border-yellow-500 focus:outline-none"
                >
                  {VOTE_PACKS.map((pack) => (
                    <option key={pack.votes} value={pack.votes}>
                      {pack.label}
                    </option>
                  ))}
                </select>
              </div>

              {selectedPack.priceCdf > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Opérateur Mobile Money</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['M-Pesa', 'Airtel Money', 'Orange Money'] as const).map((op) => (
                      <button
                        type="button"
                        key={op}
                        onClick={() => setOperator(op)}
                        className={`py-2.5 rounded-xl border text-xs font-bold transition ${
                          operator === op
                            ? 'border-yellow-500 bg-yellow-500/15 text-yellow-400'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400'
                        }`}
                      >
                        {op.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Numéro de téléphone (RDC)</label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3.5" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="081 000 0000"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:border-yellow-500 focus:outline-none"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">{errorMsg}</div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-600 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:opacity-95 transition disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Traitement en cours...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {selectedPack.priceCdf === 0
                        ? 'Valider mon Vote Gratuit'
                        : `Payer ${selectedPack.priceCdf.toLocaleString()} FC & Voter`}
                    </span>
                  </>
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
