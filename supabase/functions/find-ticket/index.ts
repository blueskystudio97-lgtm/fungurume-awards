import { adminClient, clientIp, corsHeaders, json, normalizePhone } from '../_shared/common.ts';

const MAX_LOOKUPS_PER_15_MIN = 8;

// Compare des noms sans tenir compte des accents, de la casse ni des espaces multiples.
const norm = (s: string) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { buyerPhone, buyerName } = await req.json();
    const phone = normalizePhone(buyerPhone);
    const name = norm(buyerName);
    if (name.length < 3) throw new Error('Saisissez le nom complet inscrit sur le billet.');

    const db = adminClient();
    const ip = clientIp(req);

    // Limite les essais pour empêcher de deviner nom + numéro
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { count } = await db.from('ticket_lookups').select('id', { count: 'exact', head: true })
      .eq('ip', ip).gte('created_at', since);
    if ((count ?? 0) >= MAX_LOOKUPS_PER_15_MIN) throw new Error('Trop de recherches. Réessayez dans 15 minutes.');
    await db.from('ticket_lookups').insert({ ip });

    const { data } = await db.from('gala_tickets')
      .select('ticket_code, qr_secret, buyer_name, buyer_phone, tier, seats_count, amount_usd')
      .eq('buyer_phone', phone).eq('payment_status', 'paid');

    const tickets = (data ?? []).filter((t) => norm(t.buyer_name) === name);
    if (tickets.length === 0) throw new Error('Aucun billet payé trouvé avec ce numéro et ce nom.');

    return json({ success: true, tickets });
  } catch (e: any) {
    return json({ success: false, error: e.message ?? 'Erreur inattendue.' }, 400);
  }
});
