import React from 'react';
import { Link } from 'react-router-dom';
import { Trophy } from 'lucide-react';

export const NotFound: React.FC = () => (
  <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-4">
    <div className="max-w-md w-full text-center space-y-5">
      <div className="w-14 h-14 rounded-full border border-yellow-500 flex items-center justify-center bg-zinc-900 mx-auto">
        <Trophy className="w-6 h-6 text-yellow-500" />
      </div>
      <p className="font-display text-6xl font-extrabold text-yellow-500">404</p>
      <h1 className="text-xl font-bold">Cette page n'existe pas</h1>
      <p className="text-sm text-zinc-400">
        Le lien est peut-être incorrect ou la page a été déplacée.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
        <Link to="/" className="px-6 py-3 rounded-full bg-yellow-500 text-black font-bold text-xs uppercase tracking-wider">
          Retour à l'accueil
        </Link>
        <Link to="/#votes" className="px-6 py-3 rounded-full border border-white/20 text-xs font-bold uppercase tracking-wider hover:border-yellow-500">
          Voir les nominés
        </Link>
      </div>
    </div>
  </div>
);
