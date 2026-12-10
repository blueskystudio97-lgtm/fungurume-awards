import React, { useState } from 'react';
import { invokeFn } from '../lib/supabase';
import { downloadGalaTicketPDF, TicketData } from '../utils/generateTicketPDF';
import { Search, Download, Loader2 } from 'lucide-react';

const TIER_LABEL = { STANDARD: 'Pass Standard', VIP: 'Pass VIP', CORPORATE: 'Table Corporate' } as const;

export const FindTicket: React.FC = () => {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tickets, setTickets] = useState<TicketData[]>([]);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setTickets([]);
    setLoading(true);
    try {
      const res = await invokeFn<{ tickets: TicketData[] }>('find-ticket', { buyerPhone: phone, buyerName: name });
      setTickets(res.tickets);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="billet-perdu" className="py-16 border-t border-white/10 bg-zinc-950">
      <div className="max-w-xl mx-auto px-4">
        <div className="text-center mb-8">
          <span className="text-yellow-500 text-xs font-bold uppercase tracking-[0.25em]">Billet perdu ?</span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold mt-2 mb-2">Retrouver mon billet</h2>
          <p className="text-zinc-400 text-sm">
            Saisissez le numéro de téléphone et le nom complet utilisés lors de l'achat pour télécharger à nouveau votre billet payé.
          </p>
        </div>

        <form onSubmit={search} className="bg-zinc-900 border border-white/10 rounded-2xl p-6 space-y-4">
          <div>
            <label htmlFor="ft-phone" className="block text-xs text-zinc-300 mb-1">Numéro de téléphone</label>
            <input
              id="ft-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="081 000 0000"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-yellow-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="ft-name" className="block text-xs text-zinc-300 mb-1">Nom complet sur le billet</label>
            <input
              id="ft-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex : JEAN KABONGO"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-yellow-500 focus:outline-none"
            />
          </div>
          {error && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">{error}</div>}
          <button
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-600 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Retrouver mon billet
          </button>
        </form>

        {tickets.length > 0 && (
          <ul className="mt-6 space-y-3">
            {tickets.map((t) => (
              <li key={t.ticket_code} className="bg-zinc-900 border border-yellow-500/30 rounded-xl p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold truncate">{t.buyer_name}</div>
                  <div className="text-xs text-zinc-400">
                    {TIER_LABEL[t.tier]} · {t.seats_count} place(s) · <span className="font-mono text-yellow-400">{t.ticket_code}</span>
                  </div>
                </div>
                <button
                  onClick={() => downloadGalaTicketPDF(t)}
                  className="shrink-0 px-4 py-2.5 rounded-lg bg-yellow-500 text-black text-xs font-bold uppercase flex items-center gap-2"
                >
                  <Download className="w-4 h-4" /> PDF
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
