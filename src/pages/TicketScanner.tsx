import React, { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { supabase } from '../lib/supabase';
import { ShieldCheck, ShieldAlert, QrCode, RotateCcw, Lock } from 'lucide-react';

interface ScanResult {
  valid: boolean;
  reason?: string;
  ticket_code?: string;
  holder?: string;
  tier?: string;
  seats?: number;
}

export const TicketScanner: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [scanning, setScanning] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: l } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => l.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!scanning || !session) return;

    const scanner = new Html5QrcodeScanner('qr-reader', { fps: 10, qrbox: { width: 250, height: 250 } }, false);

    scanner.render(
      async (decodedText) => {
        setScanning(false);
        scanner.clear().catch(() => {});
        const { data, error } = await supabase.rpc('scan_gala_ticket', { p_qr_secret: decodedText.trim() });
        if (error) setScanResult({ valid: false, reason: 'ACCÈS NON AUTORISÉ OU ERREUR RÉSEAU' });
        else setScanResult(data as ScanResult);
      },
      () => {}
    );

    return () => {
      scanner.clear().catch(() => {});
    };
  }, [scanning, session]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError('Identifiants invalides.');
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="bg-zinc-900 border border-yellow-500/30 rounded-2xl max-w-sm w-full p-6 space-y-4">
          <div className="text-center">
            <Lock className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
            <h1 className="font-bold uppercase tracking-wider">Contrôle d'accès</h1>
            <p className="text-xs text-zinc-400">Réservé à l'équipe de protocole</p>
          </div>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email"
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-yellow-500 focus:outline-none" />
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe"
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-yellow-500 focus:outline-none" />
          {authError && <p className="text-xs text-red-400">{authError}</p>}
          <button className="w-full py-3 rounded-xl bg-yellow-500 text-black font-bold text-xs uppercase tracking-wider">
            Se connecter
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-4 flex flex-col items-center justify-center">
      <div className="max-w-md w-full bg-zinc-900 border border-white/10 rounded-2xl p-6 text-center shadow-2xl">
        <div className="flex items-center justify-center gap-2 text-yellow-500 font-bold mb-2">
          <QrCode className="w-5 h-5" />
          <span>CONTRÔLE D'ACCÈS GALA</span>
        </div>
        <p className="text-xs text-zinc-400 mb-6">Pointez la caméra vers le QR Code du billet.</p>

        {scanning ? (
          <div id="qr-reader" className="overflow-hidden rounded-xl border border-yellow-500/30 bg-black" />
        ) : (
          scanResult && (
            <div
              className={`p-6 rounded-2xl border-2 space-y-3 ${
                scanResult.valid
                  ? 'bg-emerald-950/40 border-emerald-500 text-emerald-300'
                  : 'bg-red-950/40 border-red-500 text-red-300'
              }`}
            >
              {scanResult.valid ? (
                <>
                  <ShieldCheck className="w-16 h-16 text-emerald-400 mx-auto" />
                  <h2 className="text-2xl font-extrabold text-white">ACCÈS AUTORISÉ</h2>
                  <div className="text-sm font-bold text-yellow-400">PASS {scanResult.tier} ({scanResult.seats} place(s))</div>
                  <div className="text-base font-bold text-white">{scanResult.holder}</div>
                  <div className="text-xs font-mono text-zinc-300">{scanResult.ticket_code}</div>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-16 h-16 text-red-500 mx-auto" />
                  <h2 className="text-2xl font-extrabold text-white">ACCÈS REFUSÉ</h2>
                  <p className="text-sm font-bold uppercase">{scanResult.reason}</p>
                  {scanResult.holder && (
                    <p className="text-xs text-zinc-300">Titulaire : {scanResult.holder} ({scanResult.tier})</p>
                  )}
                </>
              )}
              <button
                onClick={() => {
                  setScanResult(null);
                  setScanning(true);
                }}
                className="mt-4 w-full py-3.5 rounded-xl bg-white text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Scanner le billet suivant</span>
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
};
