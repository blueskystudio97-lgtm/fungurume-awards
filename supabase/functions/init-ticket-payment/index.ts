import { adminClient, corsHeaders, initCinetPay, json, normalizePhone } from '../_shared/common.ts';

// Tarifs fixés côté serveur.
const TIERS: Record<string, { usd: number; seats: number }> = {
  STANDARD: { usd: 15, seats: 1 },
  VIP: { usd: 50, seats: 1 },
  CORPORATE: { usd: 300, seats: 6 },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { tier, buyerName, buyerPhone } = await req.json();
    const cfg = TIERS[tier];
    if (!cfg) throw new Error('Type de billet invalide.');
    const name = String(buyerName ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80);
    if (name.length < 3) throw new Error('Nom complet requis (3 caractères minimum).');
    const phone = normalizePhone(buyerPhone);

    const ticketCode = `FA-GALA-${Math.floor(100000 + Math.random() * 900000)}`;
    const qrSecret = crypto.randomUUID();
    const ref = `FA-T-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const db = adminClient();

    const hourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
    const { count: pendingRecent } = await db.from('gala_tickets').select('id', { count: 'exact', head: true })
      .eq('buyer_phone', phone).eq('payment_status', 'pending').gte('created_at', hourAgo);
    if ((pendingRecent ?? 0) >= 5) throw new Error('Trop de réservations en attente pour ce numéro. Réessayez plus tard.');

    const { error } = await db.rpc('create_pending_ticket', {
      p_ticket_code: ticketCode, p_qr_secret: qrSecret, p_name: name, p_phone: phone,
      p_tier: tier, p_seats: cfg.seats, p_amount_usd: cfg.usd, p_reference: ref,
    });
    if (error) throw error;

    const site = Deno.env.get('PUBLIC_SITE_URL') ?? 'https://fungume-awards.vercel.app';
    try {
      const paymentUrl = await initCinetPay({
        transactionId: ref,
        amount: cfg.usd,
        currency: 'USD',
        description: `Billet gala FUNGURUME AWARDS - ${tier}`,
        phone: `+${phone}`,
        name,
        returnUrl: `${site}/billet?t=${qrSecret}`,
      });
      return json({ success: true, paymentUrl });
    } catch (err) {
      await db.from('gala_tickets').update({ payment_status: 'failed' })
        .eq('payment_reference', ref).eq('payment_status', 'pending');
      throw err;
    }
  } catch (e: any) {
    return json({ success: false, error: e.message ?? 'Erreur inattendue.' }, 400);
  }
});
