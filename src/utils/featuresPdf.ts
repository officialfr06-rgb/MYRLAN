import { jsPDF } from 'jspdf';

interface FeatureSection {
  title: string;
  items: { label: string; detail: string }[];
}

const FEATURE_SECTIONS: FeatureSection[] = [
  {
    title: '1. BOUTIQUE EN LIGNE & CATALOGUE',
    items: [
      {
        label: 'Bannière Hero dynamique',
        detail: 'Modèles graphiques, titres et mises en avant configurables depuis l’espace administrateur.'
      },
      {
        label: 'Recherche & Filtres avancés',
        detail: 'Recherche instantanée par nom, marque ou description ; filtres par catégorie, marque et labels (Bio, Vegan, Sans Paraben, Promo, Best-seller) ; tri par popularité, prix ou notes.'
      },
      {
        label: 'Stocks en temps réel (WebSocket)',
        detail: 'Mise à jour immédiate de la disponibilité produit sur l’ensemble des sessions actives.'
      },
      {
        label: 'Favoris & Comparateur',
        detail: 'Liste de souhaits persistante et comparaison côte à côte de plusieurs références.'
      },
      {
        label: 'Pages éditoriales & SEO',
        detail: 'Pages dédiées Marques (/marques), Promotions (/promotions), Conseils (/conseils), À propos (/a-propos), Contact (/contact) et pages légales (CGV, Livraison, Confidentialité, Mentions légales).'
      }
    ]
  },
  {
    title: '2. FICHES PRODUITS & DÉCODEUR D’ÉTIQUETTES INCI',
    items: [
      {
        label: 'Fiche produit complète',
        detail: 'Visuels HD, code EAN, poids unitaire, tarifs, labels qualité, conseils d’utilisation et avis clients vérifiés.'
      },
      {
        label: 'Décodeur INCI intégré',
        detail: 'Analyse automatique de chaque ingrédient : nom courant en français, catégorie, rôle fonctionnel et niveau de tolérance (Optimal, Modéré, Vigilance) avec score global.'
      },
      {
        label: 'Filtres & Indicateurs de vigilance',
        detail: 'Onglets Tous / Actifs clés / Vigilance, barre de recherche interne et indicateurs Sans parfum, Sans sulfates, Sans huiles essentielles, grossesse et peau sensible.'
      },
      {
        label: 'Passerelle Routine (-10 %)',
        detail: 'Bouton d’ajout direct vers le Créateur de Routine avec pré-sélection du produit consulté.'
      }
    ]
  },
  {
    title: '3. OUTILS CONSEIL & DIFFÉRENCIATION CLIENT',
    items: [
      {
        label: 'Créateur de Routine Matin / Soir (/routine)',
        detail: 'Configurateur 4 étapes Visage ou 3 étapes Cure & Bien-être, filtrage par tolérance, protocole d’application imprimable et remise automatique PACKROUTINE10 (-10 %) dès 3 articles distincts.'
      },
      {
        label: 'Click & Collect Express Photo / Liste (/click-collect-express)',
        detail: 'Dépôt sécurisé par compte client d’une photo (boîte, flacon, liste) et/ou d’une liste texte, code retrait unique CC-..., suivi live et alerte email lorsque le panier est prêt à Draguignan.'
      },
      {
        label: 'Diagnostic Peau & Bien-être (/diagnostic)',
        detail: 'Questionnaire en 4 étapes générant une sélection personnalisée selon les besoins.'
      },
      {
        label: 'Rendez-vous Conseil (/rendez-vous)',
        detail: 'Prise de rendez-vous en ligne en boutique (6 bd Général Leclerc, Draguignan) ou en visio.'
      },
      {
        label: 'Tchat Conseil en direct & Assistant Routine',
        detail: 'Messagerie temps réel reliée au back-office administrateur et assistant d’aide au choix.'
      }
    ]
  },
  {
    title: '4. COMPTE CLIENT, FIDÉLITÉ & COMMANDES',
    items: [
      {
        label: 'Compte client obligatoire avant commande',
        detail: 'Inscription ou connexion intégrée avant validation du paiement pour garantir suivi et facturation.'
      },
      {
        label: 'Espace Client (/compte)',
        detail: 'Profil personnalisé, carnet d’adresses multiples, préférences peau et réinitialisation de mot de passe (/reset-password).'
      },
      {
        label: 'Mes Commandes & Factures (/commandes)',
        detail: 'Suivi détaillé (En préparation, Expédiée, En cours de livraison, Livré, Annulée), factures PDF officielles téléchargeables et demandes SAV / Retour.'
      },
      {
        label: 'Club Fidélité & Parrainage',
        detail: '1 EUR = 1 point fidélité, paliers Bronze / Silver / Gold, récompenses débloquables et code de parrainage personnel.'
      }
    ]
  },
  {
    title: '5. PANIER, LIVRAISON AU POIDS & TUNNEL DE COMMANDE',
    items: [
      {
        label: 'Pesée automatique & Devis serveur',
        detail: 'Calcul en temps réel du poids net articles + emballage et tarification exacte par tranches de poids.'
      },
      {
        label: 'Transporteurs & Click & Collect Draguignan',
        detail: 'Colissimo, Chronopost, Mondial Relay (seuil de gratuité paramétrable, ex. 49 EUR) et retrait boutique sur créneaux horaires d’ouverture.'
      },
      {
        label: 'Modes de paiement sécurisés',
        detail: 'Paiement CB en ligne, ou règlement au comptoir (CB / Espèces) en Click & Collect avec validation finale et édition de facture en caisse.'
      }
    ]
  },
  {
    title: '6. BACK-OFFICE ADMINISTRATEUR (/admin — 14 MODULES)',
    items: [
      {
        label: 'Vue d’ensemble & Analytics',
        detail: 'Chiffre d’affaires, panier moyen, commandes en cours, graphiques et alertes prioritaires.'
      },
      {
        label: 'Commandes & Expéditions',
        detail: 'Filtres par statut/paiement/SAV, inspecteur complet, validation encaissement Click & Collect et factures PDF.'
      },
      {
        label: 'C&C Express Photo',
        detail: 'Inspection sécurisée des photos clients privées avec zoom, chiffrage estimé, note équipe, statuts et email automatique.'
      },
      {
        label: 'Rendez-vous & Messages Clients',
        detail: 'Gestion du planning boutique/visio et boîte unifiée Tchat en direct + Formulaire de contact.'
      },
      {
        label: 'Catalogue, Niveaux de stock & Réapprovisionnement',
        detail: 'CRUD produits (EAN, poids, INCI, SEO), alertes seuil critique automatiques et envoi/historique d’emails grossistes.'
      },
      {
        label: 'Livraison, Codes Promo & CRM',
        detail: 'Tranches poids/tarifs, simulateur, codes promo, annuaire clients, newsletter et parrainages.'
      },
      {
        label: 'Design, Emails, SEO Webmaster & Sécurité',
        detail: 'Personnalisation Hero, mode maintenance, templates SMTP, Sitemap XML / robots.txt / JSON-LD / redirections 301-302, pare-feu IP, anti-sabotage stock et SPF/DKIM/DMARC.'
      }
    ]
  }
];

export function downloadSiteFeaturesPdf(): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const maxWidth = pageWidth - marginX * 2;
  const generatedDate = new Date().toLocaleDateString('fr-FR');

  const drawHeader = (isFirstPage: boolean) => {
    doc.setFillColor(30, 58, 138); // blue-900
    doc.rect(0, 0, pageWidth, isFirstPage ? 32 : 16, 'F');
    doc.setTextColor(255, 255, 255);

    if (isFirstPage) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(17);
      doc.text('MYRLAN PARAPHARMACIE', marginX, 14);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text('Dossier Complet des Fonctionnalités - Boutique & Back-Office Administrateur', marginX, 21);
      doc.setFontSize(8.5);
      doc.text('6 boulevard Général Leclerc, 83300 Draguignan', marginX, 26.5);
      doc.text(`Édité le ${generatedDate}`, pageWidth - marginX, 26.5, { align: 'right' });
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('MYRLAN PARAPHARMACIE — CAHIER DES FONCTIONNALITÉS', marginX, 10.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(`Édité le ${generatedDate}`, pageWidth - marginX, 10.5, { align: 'right' });
    }
  };

  drawHeader(true);
  let y = 40;

  // Intro box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, y, maxWidth, 16, 2, 2, 'FD');
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const introLines = doc.splitTextToSize(
    'Ce document présente l’ensemble des modules opérationnels de la plateforme Myrlan Parapharmacie : expérience e-commerce, outils différenciants (Décodeur INCI, Créateur de Routine -10%, Click & Collect Express Photo/Liste) et back-office complet de gestion.',
    maxWidth - 8
  );
  doc.text(introLines, marginX + 4, y + 6);
  y += 22;

  for (const section of FEATURE_SECTIONS) {
    if (y > pageHeight - 36) {
      doc.addPage();
      drawHeader(false);
      y = 24;
    }

    // Section title banner
    doc.setFillColor(239, 246, 255); // blue-50
    doc.setDrawColor(191, 219, 254); // blue-200
    doc.roundedRect(marginX, y, maxWidth, 8, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 58, 138);
    doc.text(section.title, marginX + 3.5, y + 5.5);
    y += 12;

    for (const item of section.items) {
      const detailLines = doc.splitTextToSize(item.detail, maxWidth - 8);
      const blockHeight = 5 + detailLines.length * 4 + 2.5;

      if (y + blockHeight > pageHeight - 18) {
        doc.addPage();
        drawHeader(false);
        y = 24;
      }

      doc.setFillColor(37, 99, 235);
      doc.circle(marginX + 2.5, y - 1.1, 0.9, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(item.label, marginX + 6, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(detailLines, marginX + 6, y + 4.3);

      y += blockHeight;
    }

    y += 4;
  }

  // Footer with page numbers across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Myrlan Parapharmacie - Documentation Fonctionnelle Officielle', marginX, pageHeight - 8);
    doc.text(`Page ${p} / ${totalPages}`, pageWidth - marginX, pageHeight - 8, { align: 'right' });
  }

  doc.save(`Myrlan-Parapharmacie-Fonctionnalites-${new Date().toISOString().slice(0, 10)}.pdf`);
}
