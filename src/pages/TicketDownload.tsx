import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { downloadGalaTicketPDF, TicketData } from '../utils/generateTicketPDF';
import { CheckCircle2, Loader2, Download, XCircle } from 'lucide-react';

type State = 'loading' | 'pending' | 'paid' | 'failed' | 'notfound';

export const TicketDownload: React.FC = () => {
  const [params] = useSearchParams();
  const secret = params.get('t') || '';
  const [state, setState] = useState<State>('loading');
  const [ticket, setTicket] = useState<TicketData | null>(null);

  useEffect(() => {
    if (!secret) {
      setState('notfound');
      return;
    }
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;

    const check = async () => {
      const { data } = await supabase.rpc('get_ticket_by_secret', { p_secret: secret });
      if (cancelled) return;
      if (!data) return setState('notfound');
      if (data.payment_status === 'paid') {
        setTicket(data as TicketData);
        return setState('paid');
      }
      if (data.payment_status === 'failed') return setState('failed');
      setState('pending');
      // Le webhook peut prendre quelques secondes : on revérifie pendant ~3 minutes.
      if (++tries < 45) timer = setTimeout(check, 4000);
    };
    check();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [secret]);

  return (
    <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-zinc-900 border border-yellow-500/30 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
        {(state === 'loading' || state === 'pending') && (
          <>
            <Loader2 className="w-12 h-12 text-yellow-500 animate-spin mx-auto" />
            <h1 className="text-xl font-bold">Confirmation du paiement…</h1>
            <p className="text-sm text-zinc-400">
              Validez le paiement sur votre téléphone (code PIN). Cette page se met à jour automatiquement.
            </p>
          </>
        )}

        {state === 'paid' && ticket && (
          <>
            <CheckCircle2 className="w-16 h-16 text-yellow-500 mx-auto" />
            <h1 className="text-2xl font-bold">Paiement confirmé !</h1>
            <p className="text-sm text-zinc-300">
              Billet <strong className="text-yellow-400">{ticket.ticket_code}</strong> au nom de{' '}
              <strong>{ticket.buyer_name}</strong>.
            </p>
            <button
              onClick={() => downloadGalaTicketPDF(ticket)}
              className="w-full py-3.5 rounded-xl bg-yellow-500 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              Télécharger mon billet PDF
            </button>
            <p className="text-xs text-zinc-400">
              Conservez cette page en favori : votre billet reste téléchargeable à tout moment.
            </p>
          </>
        )}

        {(state === 'failed' || state === 'notfound') && (
          <>
            <XCircle className="w-14 h-14 text-red-500 mx-auto" />
            <h1 className="text-xl font-bold">
              {state === 'failed' ? 'Paiement non abouti' : 'Billet introuvable'}
            </h1>
            <p className="text-sm text-zinc-400">
              {state === 'failed'
                ? "Le paiement a été refusé ou annulé. Aucun montant n'est dû."
                : 'Ce lien ne correspond à aucun billet.'}
            </p>
          </>
        )}

        <Link to="/" className="inline-block text-xs text-zinc-400 hover:text-yellow-400 underline">
          Retour au site
        </Link>
      </div>
    </div>
  );
};
