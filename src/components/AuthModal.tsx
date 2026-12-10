import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { X, Loader2 } from 'lucide-react';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

const friendly = (msg: string) => {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'Email ou mot de passe incorrect.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Un compte existe déjà avec cet email. Connectez-vous.';
  if (m.includes('password') && m.includes('6')) return 'Le mot de passe doit contenir au moins 6 caractères.';
  if (m.includes('email not confirmed')) return 'Confirmez votre email avant de vous connecter (vérifiez vos messages).';
  if (m.includes('rate limit')) return 'Trop de tentatives. Réessayez dans quelques minutes.';
  if (m.includes('provider is not enabled') || m.includes('unsupported provider')) {
    return 'Ce fournisseur de connexion n’est pas encore activé dans Supabase.';
  }
  if (m.includes('redirect') && (m.includes('not allowed') || m.includes('allow list'))) {
    return 'L’adresse de redirection n’est pas autorisée dans les paramètres URL de Supabase.';
  }
  return msg || 'Connexion impossible pour le moment. Réessayez.';
};

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'facebook' | null>(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  if (!open) return null;

  const oauth = async (provider: 'google' | 'facebook') => {
    setError('');
    setOauthLoading(provider);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin + '/#votes' },
      });
      if (error) setError(friendly(error.message));
    } catch (err: unknown) {
      setError(friendly(err instanceof Error ? err.message : 'Connexion impossible pour le moment. Réessayez.'));
    } finally {
      setOauthLoading(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin + '/#votes' },
        });
        if (error) throw error;
        if (!data.session) setInfo('Compte créé. Ouvrez le message que nous venons de vous envoyer pour confirmer votre email.');
        else onClose();
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        onClose();
      }
    } catch (err: any) {
      setError(friendly(err.message || ''));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-yellow-500/40 rounded-2xl max-w-md w-full p-6 relative text-white shadow-2xl">
        <button onClick={onClose} className="absolute top-4 right-4 text-zinc-400 hover:text-white" aria-label="Fermer">
          <X className="w-6 h-6" />
        </button>

        <div className="text-center mb-5">
          <h3 className="font-display text-2xl font-bold">{mode === 'signup' ? 'Créer mon compte' : 'Me connecter'}</h3>
          <p className="text-xs text-zinc-400 mt-1">Le compte est facultatif : vous pouvez voter sans en créer.</p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => oauth('google')}
            disabled={oauthLoading !== null || loading}
            className="w-full py-3 rounded-xl bg-white text-zinc-900 font-bold text-sm flex items-center justify-center gap-3 disabled:opacity-50"
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
              <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.100 0 24s.9 7.600 2.600 10.800l7.900-6.100z" />
              <path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.600-5.900c-2.100 1.400-4.900 2.300-8.300 2.300-6.300 0-11.600-4.100-13.500-9.800l-7.900 6.100C6.500 42.600 14.600 48 24 48z" />
            </svg>
            {oauthLoading === 'google' ? 'Redirection vers Google…' : 'Continuer avec Google'}
          </button>
          <button
            type="button"
            onClick={() => oauth('facebook')}
            disabled={oauthLoading !== null || loading}
            className="w-full py-3 rounded-xl bg-[#1877F2] text-white font-bold text-sm flex items-center justify-center gap-3 disabled:opacity-50"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
              <path d="M24 12a12 12 0 1 0-13.900 11.900v-8.400H7.100V12h3V9.400c0-3 1.800-4.700 4.500-4.700 1.300 0 2.700.2 2.700.2v3h-1.500c-1.500 0-2 .9-2 1.900V12h3.400l-.5 3.500h-2.800v8.400A12 12 0 0 0 24 12z" />
            </svg>
            {oauthLoading === 'facebook' ? 'Redirection vers Facebook…' : 'Continuer avec Facebook'}
          </button>
        </div>

        <div className="flex items-center gap-3 my-5 text-xs text-zinc-400">
          <span className="flex-1 h-px bg-white/10" /> ou avec votre email <span className="flex-1 h-px bg-white/10" />
        </div>

        <form onSubmit={submit} className="space-y-3">
          <div>
            <label htmlFor="auth-email" className="block text-xs text-zinc-300 mb-1">Email</label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-yellow-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="block text-xs text-zinc-300 mb-1">Mot de passe (6 caractères minimum)</label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:border-yellow-500 focus:outline-none"
            />
          </div>

          {error && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">{error}</div>}
          {info && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">{info}</div>}

          <button
            type="submit"
            disabled={loading || oauthLoading !== null}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-yellow-500 to-amber-600 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'signup' ? 'Créer mon compte' : 'Me connecter'}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-400 mt-4">
          {mode === 'signup' ? 'Déjà un compte ?' : 'Pas encore de compte ?'}{' '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signup' ? 'signin' : 'signup');
              setError('');
              setInfo('');
            }}
            className="text-yellow-400 underline"
          >
            {mode === 'signup' ? 'Me connecter' : 'Créer un compte'}
          </button>
        </p>
        <p className="text-center text-xs text-zinc-400 mt-3">
          En continuant, vous acceptez notre <Link to="/politiques#confidentialite" className="underline">politique de confidentialité</Link>.
        </p>
      </div>
    </div>
  );
};
