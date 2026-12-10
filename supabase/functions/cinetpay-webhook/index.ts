import { adminClient } from '../_shared/common.ts';

// Déployer avec : supabase functions deploy cinetpay-webhook --no-verify-jwt
// (CinetPay n'envoie pas de jeton Supabase ; l'authenticité est vérifiée auprès de CinetPay.)
Deno.serve(async (req) => {
  try {
    const ct = req.headers.get('content-type') || '';
    let transactionId = '';
    if (ct.includes('application/json')) {
      transactionId = (await req.json()).cpm_trans_id ?? '';
    } else {
      transactionId = (await req.formData()).get('cpm_trans_id')?.toString() ?? '';
    }
    if (!transactionId) return new Response('Transaction ID manquant', { status: 400 });

    const isTicket = transactionId.startsWith('FA-T-');
    const isVote = transactionId.startsWith('FA-V-');
    if (!isTicket && !isVote) return new Response('Référence inconnue', { status: 400 });

    const db = adminClient();

    // Montant et devise attendus, lus dans NOTRE base
    let expectedAmount = 0;
    let expectedCurrency = 'CDF';
    if (isVote) {
      const { data } = await db.from('vote_transactions').select('amount_cdf').eq('payment_reference', transactionId).maybeSingle();
      if (!data) return new Response('Transaction introuvable', { status: 404 });
      expectedAmount = Number(data.amount_cdf);
    } else {
      const { data } = await db.from('gala_tickets').select('amount_usd').eq('payment_reference', transactionId).maybeSingle();
      if (!data) return new Response('Transaction introuvable', { status: 404 });
      expectedAmount = Number(data.amount_usd);
      expectedCurrency = 'USD';
    }

    // Vérification serveur-à-serveur auprès de CinetPay
    const verifyRes = await fetch('https://api-checkout.cinetpay.com/v2/payment/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apikey: Deno.env.get('CINETPAY_API_KEY'),
        site_id: Deno.env.get('CINETPAY_SITE_ID'),
        transaction_id: transactionId,
      }),
    });
    const v = await verifyRes.json();

    const accepted =
      v.code === '00' &&
      v.data?.status === 'ACCEPTED' &&
      Number(v.data?.amount) === expectedAmount &&
      (!v.data?.currency || v.data.currency === expectedCurrency);

    if (accepted) {
      if (isVote) await db.rpc('finalize_webhook_vote', { p_reference: transactionId });
      else await db.rpc('finalize_ticket', { p_reference: transactionId });
    } else if (v.data?.status === 'REFUSED' || v.data?.status === 'CANCELED') {
      if (isVote) {
        await db.from('vote_transactions').update({ status: 'failed' })
          .eq('payment_reference', transactionId).eq('status', 'pending');
      } else {
        await db.from('gala_tickets').update({ payment_status: 'failed' })
          .eq('payment_reference', transactionId).eq('payment_status', 'pending');
      }
    }
    return new Response('OK', { status: 200 });
  } catch (err: any) {
    console.error('Webhook error:', err.message);
    return new Response('Erreur interne', { status: 500 });
  }
});
