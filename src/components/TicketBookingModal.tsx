import React, { useState } from 'react';
import { invokeFn } from '../lib/supabase';
import { X, Ticket, Loader2 } from 'lucide-react';

interface TicketBookingModalProps {
  tier: 'STANDARD' | 'VIP' | 'CORPORATE' | null;
  onClose: () => void;
}

const TIER_CONFIG = {
  STANDARD: { priceUsd: 15, label: 'Pass Standard (15 $)' },
  VIP: { priceUsd: 50, label: 'Pass VIP Prestige (50 $)' },
  CORPORATE: { priceUsd: 300, label: 'Table Corporate — 6 Places (300 $)' },
};

export const TicketBookingModal: React.FC<TicketBookingModalProps> = ({ tier, onClose }) => {
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!tier) return null;
  const config = TIER_CONFIG[tier];

  const handleReserve = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await invokeFn<{ paymentUrl: string }>('init-ticket-payment', {
        tier,
        buyerName: buyerName.trim(),
        buyerPhone: buyerPhone.trim(),
      });
      // Le billet n'est délivré qu'après confirmation du paiement par CinetPay.
      window.location.href = res.paymentUrl;
    } catch (err: any) {
      setErrorMsg(err.message || 'Erreur lors de la réservation.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-yellow-500/40 rounded-2xl max-w-md w-full p-6 relative text-white shadow-2xl">
        <button onClick={onClose} className="absolute top-4 right-4 text-zinc-400 hover:text-white">
          <X className="w-6 h-6" />
        </button>

        <div className="text-center mb-6">
          <span className="text-xs uppercase tracking-widest text-yellow-500 font-bold">Billetterie Officielle</span>
          <h3 className="text-xl font-bold mt-1">{config.label}</h3>
        </div>

        <form onSubmit={handleReserve} className="space-y-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Nom complet sur le billet</label>
            <input
              type="text"
              required
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Ex: JEAN KABONGO"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-yellow-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Numéro Mobile Money (M-Pesa, Airtel, Orange)</label>
            <input
              type="tel"
              required
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
              placeholder="081 000 0000"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-yellow-500 focus:outline-none"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">{errorMsg}</div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-600 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ticket className="w-4 h-4" />}
            <span>Payer {config.priceUsd} $ & recevoir mon billet</span>
          </button>
          <p className="text-xs text-zinc-400 text-center">
            Après paiement, vous serez redirigé vers votre billet PDF avec QR code.
          </p>
        </form>
      </div>
    </div>
  );
};
