import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

export const adminClient = () =>
  createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');

/** Normalise un numéro RDC en 243XXXXXXXXX (12 chiffres). */
export function normalizePhone(raw: string): string {
  const d = String(raw ?? '').replace(/\D/g, '');
  let n = d;
  if (d.startsWith('243')) n = d;
  else if (d.startsWith('0')) n = '243' + d.slice(1);
  else if (d.length === 9) n = '243' + d;
  if (n.length !== 12) throw new Error('Numéro de téléphone invalide (ex : 081 697 2187).');
  return n;
}

export function clientIp(req: Request): string {
  return (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
}

/** Initialise un paiement CinetPay et renvoie l'URL de paiement. */
export async function initCinetPay(p: {
  transactionId: string;
  amount: number;
  currency: 'CDF' | 'USD';
  description: string;
  phone: string;
  name: string;
  returnUrl: string;
}): Promise<string> {
  const res = await fetch('https://api-checkout.cinetpay.com/v2/payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      apikey: Deno.env.get('CINETPAY_API_KEY'),
      site_id: Deno.env.get('CINETPAY_SITE_ID'),
      transaction_id: p.transactionId,
      amount: p.amount,
      currency: p.currency,
      description: p.description,
      notify_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/cinetpay-webhook`,
      return_url: p.returnUrl,
      channels: 'MOBILE_MONEY',
      lang: 'fr',
      customer_name: p.name,
      customer_surname: p.name,
      customer_phone_number: p.phone,
      customer_country: 'CD',
    }),
  });
  const data = await res.json();
  if (data.code !== '201') throw new Error(data.message || "Échec de l'initialisation Mobile Money");
  return data.data.payment_url as string;
}
