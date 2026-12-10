import { adminClient, clientIp, corsHeaders, initCinetPay, json, normalizePhone } from '../_shared/common.ts';

// Les prix sont fixés ICI (serveur) : le navigateur ne décide jamais du montant.
const PACKS: Record<number, number> = { 1: 0, 5: 1000, 15: 2500, 50: 7500, 150: 20000 };
const OPERATORS = ['M-Pesa', 'Airtel Money', 'Orange Money'];
const FREE_PER_PHONE_PER_DAY = 1;
const FREE_PER_IP_PER_DAY = 10; // prudent : beaucoup d'abonnés mobiles partagent la même adresse IP

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { nomineeId, voterPhone, operator, votes } = await req.json();
    if (!(Number(votes) in PACKS)) throw new Error('Pack de voix invalide.');
    const amountCdf = PACKS[Number(votes)];
    const phone = normalizePhone(voterPhone);
    const ip = clientIp(req);
    const db = adminClient();
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: userData } = token ? await db.auth.getUser(token) : { data: { user: null } };
    const user = userData?.user ?? null;

    const { data: nominee } = await db
      .from('nominees').select('id, code, full_name, is_active').eq('id', nomineeId).maybeSingle();
    if (!nominee || !nominee.is_active) throw new Error('Candidat introuvable.');

    // ---------- Vote gratuit ----------
    if (amountCdf === 0) {
      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      const base = () =>
        db.from('vote_transactions').select('id', { count: 'exact', head: true })
          .eq('operator', 'Gratuit').eq('status', 'completed').gte('created_at', since);

      if (user) {
        const { count: byUser } = await base().eq('voter_user_id', user.id);
        if ((byUser ?? 0) >= FREE_PER_PHONE_PER_DAY)
          throw new Error("Vous avez déjà utilisé votre vote gratuit aujourd'hui.");
      }
      const { count: byPhone } = await base().eq('voter_phone', phone);
      if ((byPhone ?? 0) >= FREE_PER_PHONE_PER_DAY)
        throw new Error("Vous avez déjà utilisé votre vote gratuit aujourd'hui.");
      const { count: byIp } = await base().eq('voter_ip', ip);
      if ((byIp ?? 0) >= FREE_PER_IP_PER_DAY)
        throw new Error('Trop de votes gratuits depuis cette connexion aujourd\'hui.');

      const ref = `FA-V-FREE-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const args = {
        p_nominee_id: nominee.id, p_voter_phone: phone, p_operator: 'Gratuit',
        p_votes: 1, p_amount_cdf: 0, p_reference: ref, p_ip: ip, p_user_id: user?.id ?? null,
      };
      const { error: e1 } = await db.rpc('create_pending_vote', args);
      if (e1) throw e1;
      const { error: e2 } = await db.rpc('finalize_webhook_vote', { p_reference: ref });
      if (e2) throw e2;
      return json({ success: true, free: true });
    }

    // ---------- Vote payant ----------
    if (!OPERATORS.includes(operator)) throw new Error('Opérateur invalide.');
    const hourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
    const { count: pendingRecent } = await db.from('vote_transactions').select('id', { count: 'exact', head: true })
      .eq('voter_ip', ip).eq('status', 'pending').gte('created_at', hourAgo);
    if ((pendingRecent ?? 0) >= 10) throw new Error('Trop de tentatives. Réessayez dans une heure.');
    const ref = `FA-V-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const { error } = await db.rpc('create_pending_vote', {
      p_nominee_id: nominee.id, p_voter_phone: phone, p_operator: operator,
      p_votes: Number(votes), p_amount_cdf: amountCdf, p_reference: ref, p_ip: ip, p_user_id: user?.id ?? null,
    });
    if (error) throw error;

    try {
      const paymentUrl = await initCinetPay({
        transactionId: ref,
        amount: amountCdf,
        currency: 'CDF',
        description: `Vote FUNGURUME AWARDS - ${nominee.code} (${votes} voix)`,
        phone: `+${phone}`,
        name: 'Votant',
        returnUrl: Deno.env.get('PUBLIC_SITE_URL') ?? 'https://fungume-awards.vercel.app',
      });
      return json({ success: true, free: false, transactionId: ref, paymentUrl });
    } catch (err) {
      await db.from('vote_transactions').update({ status: 'failed' })
        .eq('payment_reference', ref).eq('status', 'pending');
      throw err;
    }
  } catch (e: any) {
    return json({ success: false, error: e.message ?? 'Erreur inattendue.' }, 400);
  }
});
