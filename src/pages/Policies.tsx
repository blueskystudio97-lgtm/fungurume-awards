import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Trophy, ArrowLeft } from 'lucide-react';

/**
 * Brouillons rédigés d'après le fonctionnement réel du site.
 * Les zones « À COMPLÉTER » doivent être remplies, puis l'ensemble validé par un professionnel du droit avant publication.
 */
const Todo: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <mark className="bg-yellow-500/20 text-yellow-300 px-1.5 py-0.5 rounded font-semibold">À COMPLÉTER : {children}</mark>
);

const SECTIONS = [
  { id: 'confidentialite', label: 'Confidentialité' },
  { id: 'reglement-votes', label: 'Règlement des votes et éthique' },
  { id: 'paiement-billetterie', label: 'Paiement, remboursement et billetterie' },
  { id: 'charte-nomines', label: 'Charte des nominés et lauréats' },
  { id: 'securite-pi', label: 'Sécurité et propriété intellectuelle' },
];

const H: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => (
  <h2 id={id} className="font-display text-2xl sm:text-3xl font-bold text-white scroll-mt-24">
    {children}
  </h2>
);
const H4: React.FC<{ children: React.ReactNode }> = ({ children }) => <h3 className="font-bold text-white pt-2">{children}</h3>;

export const Policies: React.FC = () => {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 50);
    return () => clearTimeout(t);
  }, [hash]);

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans">
      <header className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full border border-yellow-500 flex items-center justify-center bg-zinc-900">
              <Trophy className="w-4 h-4 text-yellow-500" />
            </span>
            <span className="font-display font-bold tracking-wider">FUNGURUME AWARDS</span>
          </Link>
          <Link to="/" className="text-xs text-zinc-300 hover:text-white flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Retour au site
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12 space-y-14 text-sm text-zinc-300 leading-relaxed">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">Politiques et règlements</h1>
          <p className="mt-3 text-zinc-400">Dernière mise à jour : <Todo>date</Todo></p>
          <nav aria-label="Sommaire" className="mt-6 flex flex-wrap gap-2">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="px-4 py-2 rounded-full bg-zinc-900 border border-zinc-800 hover:border-yellow-500 text-xs font-semibold text-zinc-200">
                {s.label}
              </a>
            ))}
          </nav>
        </div>

        {/* 1. CONFIDENTIALITÉ */}
        <article className="space-y-4">
          <H id="confidentialite">Politique de confidentialité</H>
          <p>
            Éditeur du site : <Todo>nom légal de la structure, adresse, numéro d'enregistrement</Todo>. Contact :{' '}
            <a href="mailto:infos@fungurumeawards.cd" className="text-yellow-400 hover:underline">infos@fungurumeawards.cd</a>
            {' '}— <a href="tel:+243816972187" className="text-yellow-400 hover:underline">+243 816 972 187</a>
            {' '}— <a href="tel:+243975003527" className="text-yellow-400 hover:underline">+243 975 003 527</a>.
          </p>
          <H4>Données collectées</H4>
          <ul className="list-disc pl-5 space-y-1">
            <li>Vote : numéro de téléphone, opérateur Mobile Money, adresse IP, candidat choisi, nombre de voix et montant.</li>
            <li>Billet de gala : nom complet, numéro de téléphone, formule choisie, montant.</li>
            <li>Compte facultatif : adresse email et, si vous vous connectez avec Google ou Facebook, le nom et l'email fournis par ce service. Le mot de passe est géré par Supabase Authentication et n'est jamais visible par l'équipe.</li>
            <li>Comité d'organisation et agents d'accès : adresse email et mot de passe.</li>
          </ul>
          <p>Le site n'utilise ni cookies publicitaires ni outil de mesure d'audience.</p>
          <H4>Finalités</H4>
          <p>
            Enregistrer et contrôler les votes, lutter contre la fraude (limite d'un vote gratuit par jour), confirmer les paiements, émettre et vérifier les billets à l'entrée du gala, retrouver un billet perdu.
          </p>
          <H4>Partage et hébergement</H4>
          <p>
            Les paiements sont traités par CinetPay et les opérateurs Mobile Money (M-Pesa, Airtel Money, Orange Money). Les données sont hébergées par Supabase. Elles ne sont pas vendues.
          </p>
          <p>
            Durée de conservation : <Todo>durée, par exemple jusqu'à la fin de l'édition + délai légal</Todo>.
          </p>
          <H4>Vos droits</H4>
          <p>
            Vous pouvez demander l'accès, la correction ou la suppression de vos données à{' '}
            <a href="mailto:infos@fungurumeawards.cd" className="text-yellow-400 hover:underline">infos@fungurumeawards.cd</a>.
          </p>
        </article>

        {/* 2. RÈGLEMENT DES VOTES */}
        <article className="space-y-4">
          <H id="reglement-votes">Règlement général des votes et éthique</H>
          <ul className="list-disc pl-5 space-y-1">
            <li>Chaque personne dispose d'un vote gratuit par jour, limité par numéro de téléphone et par connexion internet.</li>
            <li>Voix supplémentaires par Mobile Money : 5 voix pour 1 000 FC, 15 voix pour 2 500 FC, 50 voix pour 7 500 FC, 150 voix pour 20 000 FC.</li>
            <li>Les voix sont créditées uniquement après confirmation du paiement par l'opérateur. Un paiement échoué ou annulé ne donne aucune voix.</li>
            <li>Le classement du public compte pour 60 % du résultat final, le jury d'experts pour 40 %.</li>
            <li>Dates d'ouverture et de clôture des votes : <Todo>dates</Todo>.</li>
          </ul>
          <H4>Éthique</H4>
          <ul className="list-disc pl-5 space-y-1">
            <li>Sont interdits : les programmes automatiques, les numéros de téléphone fictifs ou empruntés, et toute manœuvre visant à contourner les limites de vote.</li>
            <li>Les candidats ne doivent ni acheter de voix au nom de tiers sans leur accord, ni exercer de pression sur les votants ou sur le jury.</li>
            <li>L'organisation peut annuler les voix obtenues de manière frauduleuse et disqualifier les candidats concernés.</li>
            <li>
              Réclamations : <a href="mailto:infos@fungurumeawards.cd" className="text-yellow-400 hover:underline">infos@fungurumeawards.cd</a>,
              {' '}<a href="tel:+243816972187" className="text-yellow-400 hover:underline">+243 816 972 187</a> ou{' '}
              <a href="tel:+243975003527" className="text-yellow-400 hover:underline">+243 975 003 527</a>. <Todo>délai</Todo>
            </li>
            <li>Remboursement des packs de voix : <Todo>oui ou non, et conditions</Todo>.</li>
          </ul>
        </article>

        {/* 3. PAIEMENT ET BILLETTERIE */}
        <article className="space-y-4">
          <H id="paiement-billetterie">Politique de paiement, de remboursement et de billetterie du gala</H>
          <ul className="list-disc pl-5 space-y-1">
            <li>Formules : Pass Standard 15 $ (1 personne), Pass VIP 50 $ (1 personne), Table Corporate 300 $ (6 places).</li>
            <li>Le paiement se fait en ligne par Mobile Money via CinetPay. Le billet PDF avec QR code est disponible dès que le paiement est confirmé.</li>
            <li>Chaque QR code ne peut être utilisé qu'une seule fois. Un billet déjà scanné est refusé à l'entrée : ne le partagez pas.</li>
            <li>Billet perdu : il peut être retrouvé sur la page d'accueil avec le numéro de téléphone et le nom complet utilisés lors de l'achat.</li>
            <li>Tenue de soirée exigée. Ouverture du tapis rouge à 18h00.</li>
            <li>Date et lieu du gala : <Todo>date et adresse de la salle</Todo>.</li>
            <li>Annulation, remboursement et report de l'événement : <Todo>conditions</Todo>.</li>
            <li>
              Paiement débité sans billet : contactez{' '}
              <a href="mailto:infos@fungurumeawards.cd" className="text-yellow-400 hover:underline">infos@fungurumeawards.cd</a>
              {' '}ou WhatsApp au <a href="https://wa.me/243816972187" className="text-yellow-400 hover:underline">+243 816 972 187</a>
              {' '}ou au <a href="https://wa.me/243975003527" className="text-yellow-400 hover:underline">+243 975 003 527</a> avec la référence de paiement.
            </li>
          </ul>
        </article>

        {/* 4. CHARTE DES NOMINÉS */}
        <article className="space-y-4">
          <H id="charte-nomines">Charte des nominés et lauréats</H>
          <ul className="list-disc pl-5 space-y-1">
            <li>Les nominés garantissent l'exactitude des informations et des photos transmises à l'organisation.</li>
            <li>Ils s'engagent à respecter le règlement des votes et à ne pas inciter à la fraude.</li>
            <li>Ils autorisent l'organisation à utiliser leur nom, leur photo et leur biographie pour la promotion de l'événement.</li>
            <li>Les lauréats s'engagent à un comportement respectueux de l'image de la cérémonie. Présence à la remise des prix : <Todo>obligatoire ou non, conditions</Todo>.</li>
            <li>L'organisation peut retirer une nomination ou un titre en cas de manquement grave : <Todo>procédure et possibilité de recours</Todo>.</li>
          </ul>
        </article>

        {/* 5. SÉCURITÉ ET PI */}
        <article className="space-y-4">
          <H id="securite-pi">Sécurité et propriété intellectuelle</H>
          <ul className="list-disc pl-5 space-y-1">
            <li>Les connexions au site sont chiffrées (HTTPS). Les paiements sont effectués sur la plateforme de l'opérateur de paiement ; le site ne voit ni votre code PIN ni votre solde.</li>
            <li>L'accès à l'administration et au contrôle d'entrée est réservé à des comptes autorisés.</li>
            <li>
              Pour signaler une faille ou un abus :{' '}
              <a href="mailto:infos@fungurumeawards.cd" className="text-yellow-400 hover:underline">infos@fungurumeawards.cd</a>.
            </li>
            <li>Le nom FUNGURUME AWARDS, son logo, le design du trophée « Prix d'Excellence » et les contenus du site appartiennent à <Todo>titulaire des droits</Todo>. Toute reproduction sans autorisation écrite est interdite.</li>
            <li>Les photos et textes des nominés restent la propriété de leurs auteurs et sont utilisés avec leur autorisation.</li>
          </ul>
          <p className="text-xs text-zinc-400 pt-2">
            Ces textes sont une base de travail et ne constituent pas un avis juridique : faites-les valider avant publication.
          </p>
        </article>
      </main>
    </div>
  );
};
