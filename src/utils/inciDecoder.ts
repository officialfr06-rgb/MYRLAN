import { Product } from '../types';

export type InciSafetyTier = 'optimal' | 'moderate' | 'caution';

export interface DecodedInciItem {
  raw: string;
  commonName: string;
  category: string;
  role: string;
  tier: InciSafetyTier;
  tierLabel: string;
  pregnancySafe: boolean;
  sensitiveSafe: boolean;
  note?: string;
}

export interface ProductInciReport {
  items: DecodedInciItem[];
  toleranceScore: number;
  summaryLabel: string;
  keyActivesCount: number;
  cautionCount: number;
  fragranceFree: boolean;
  sulfateFree: boolean;
  essentialOilFree: boolean;
}

interface InciDictionaryEntry {
  patterns: string[];
  commonName: string;
  category: string;
  role: string;
  tier: InciSafetyTier;
  pregnancySafe: boolean;
  sensitiveSafe: boolean;
  note?: string;
}

const INCI_DICTIONARY: InciDictionaryEntry[] = [
  {
    patterns: ['aqua', 'water', 'eau thermale', 'thermal spring water'],
    commonName: 'Eau purifiée / Eau thermale',
    category: 'Base / Solvant',
    role: 'Base aqueuse servant à dissoudre les actifs hydrosolubles et apaiser l’épiderme.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['glycerin', 'glycérine'],
    commonName: 'Glycérine végétale',
    category: 'Hydratant',
    role: 'Humectant de référence qui capte l’eau dans les couches supérieures de la peau.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['sodium hyaluronate', 'hyaluronic acid', 'acide hyaluronique', 'hydrolyzed hyaluronic'],
    commonName: 'Acide hyaluronique',
    category: 'Actif hydratant & anti-âge',
    role: 'Retient jusqu’à 1000 fois son poids en eau pour repulper et lisser les ridules.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['niacinamide', 'vitamine b3'],
    commonName: 'Niacinamide (Vitamine B3)',
    category: 'Actif barrière & éclat',
    role: 'Renforce la barrière cutanée, calme les rougeurs et affine le grain de peau.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['panthenol', 'panthénol', 'vitamine b5', 'provitamine b5'],
    commonName: 'Panthénol (Provitamine B5)',
    category: 'Actif apaisant',
    role: 'Accélère la réparation épidermique et apaise les tiraillements.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['madecassoside', 'centella asiatica', 'asiaticoside'],
    commonName: 'Extrait de Centella Asiatica',
    category: 'Actif réparateur',
    role: 'Stimule la régénération cutanée et calme les zones fragilisées.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['ceramide', 'céramide'],
    commonName: 'Céramides biomimétiques',
    category: 'Actif barrière',
    role: 'Restaure le ciment lipidique intercellulaire et limite la perte en eau.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['squalane', 'squalène'],
    commonName: 'Squalane végétal',
    category: 'Émollient biomimétique',
    role: 'Nourrit et assouplit sans effet gras ni fini comédogène.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['butyrospermum parkii', 'beurre de karité', 'shea butter'],
    commonName: 'Beurre de karité',
    category: 'Émollient nourrissant',
    role: 'Riche en acides gras essentiels, protège durablement les peaux sèches.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['tocopherol', 'tocopheryl acetate', 'vitamine e'],
    commonName: 'Vitamine E antioxydante',
    category: 'Antioxydant',
    role: 'Protège les lipides cutanés du stress oxydatif et stabilise la formule.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['ascorbic acid', 'ascorbyl', 'vitamine c'],
    commonName: 'Vitamine C',
    category: 'Actif éclat & antioxydant',
    role: 'Unifie le teint, booste l’éclat et soutient la synthèse de collagène.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['zinc', 'zinc pca', 'zinc gluconate', 'zinc oxide'],
    commonName: 'Zinc dermo-purifiant',
    category: 'Actif purifiant / minéral',
    role: 'Régule l’excès de sébum, apaise les imperfections ou protège la peau.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['salicylic acid', 'acide salicylique', 'bha'],
    commonName: 'Acide salicylique (BHA)',
    category: 'Actif exfoliant kératolytique',
    role: 'Désincruste les pores et réduit les imperfections en douceur.',
    tier: 'moderate',
    pregnancySafe: false,
    sensitiveSafe: false,
    note: 'Actif kératolytique : espacer si peau très réactive et demander avis médical en cas de grossesse.'
  },
  {
    patterns: ['glycolic acid', 'lactic acid', 'acide glycolique', 'aha'],
    commonName: 'Acides de fruits (AHA)',
    category: 'Actif exfoliant',
    role: 'Lisse le grain de peau et ravive l’éclat par exfoliation douce.',
    tier: 'moderate',
    pregnancySafe: true,
    sensitiveSafe: false,
    note: 'Appliquer le soir et associer à une protection SPF le matin.'
  },
  {
    patterns: ['retinol', 'rétinol', 'retinal', 'retinyl'],
    commonName: 'Rétinoïde (Vitamine A)',
    category: 'Actif anti-âge intense',
    role: 'Accélère le renouvellement cellulaire et cible les rides installées.',
    tier: 'caution',
    pregnancySafe: false,
    sensitiveSafe: false,
    note: 'Déconseillé pendant la grossesse et sur peau très sensible sans avis.'
  },
  {
    patterns: ['calendula', 'aloe barbadensis', 'aloe vera', 'avena sativa', 'avoine', 'camomille', 'chamomilla'],
    commonName: 'Extrait végétal apaisant',
    category: 'Extrait botanique',
    role: 'Calme les sensations d’échauffement et adoucit les épidermes délicats.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['argania', 'argan', 'jojoba', 'simmondsia', 'prunus amygdalus', 'amande douce', 'macadamia', 'tournesol', 'helianthus'],
    commonName: 'Huile végétale vierge',
    category: 'Émollient naturel',
    role: 'Nourrit, assouplit et préserve le film hydrolipidique naturel.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['coco-glucoside', 'decyl glucoside', 'lauryl glucoside', 'cocamidopropyl betaine', 'caprylyl/capryl glucoside'],
    commonName: 'Tensioactif doux',
    category: 'Base lavante douce',
    role: 'Nettoie sans décaper ni irriter le film protecteur de la peau.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['sodium laureth sulfate', 'sodium lauryl sulfate', 'sls', 'sles'],
    commonName: 'Sulfate nettoyant moussant',
    category: 'Tensioactif moussant',
    role: 'Agent nettoyant à fort pouvoir moussant.',
    tier: 'caution',
    pregnancySafe: true,
    sensitiveSafe: false,
    note: 'Peut être asséchant sur peau atopique ou cuir chevelu très sensible.'
  },
  {
    patterns: ['bis-ethylhexyloxyphenol', 'tinosorb', 'ethylhexyl triazone', 'mexoryl', 'titanium dioxide', 'drometrizole'],
    commonName: 'Filtre solaire haute tolérance',
    category: 'Filtre UV',
    role: 'Protège l’épiderme des rayons UVA/UVB et du photovieillissement.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['homosalate', 'avobenzone', 'octisalate', 'octocrylene', 'butyl methoxydibenzoylmethane'],
    commonName: 'Filtre solaire organique',
    category: 'Filtre UV',
    role: 'Absorbe les rayons UV pour assurer l’indice SPF indiqué.',
    tier: 'moderate',
    pregnancySafe: true,
    sensitiveSafe: false,
    note: 'À bien rincer en fin de journée sur peau très réactive.'
  },
  {
    patterns: ['parfum', 'fragrance', 'aroma'],
    commonName: 'Parfum / Fragrance',
    category: 'Parfum',
    role: 'Apporte une note sensorielle agréable à l’application.',
    tier: 'moderate',
    pregnancySafe: true,
    sensitiveSafe: false,
    note: 'Les peaux allergiques ou atopiques privilégient généralement les formules sans parfum.'
  },
  {
    patterns: ['linalool', 'limonene', 'geraniol', 'citronellol', 'eugenol', 'citral', 'coumarin'],
    commonName: 'Allergène aromatique naturel',
    category: 'Parfum / Allergène',
    role: 'Composant odorant naturellement présent dans les huiles essentielles et parfums.',
    tier: 'caution',
    pregnancySafe: false,
    sensitiveSafe: false,
    note: 'À surveiller en cas d’allergie de contact ou de grossesse (si issu d’huile essentielle).'
  },
  {
    patterns: ['huile essentielle', 'lavandula', 'melaleuca', 'tea tree', 'eucalyptus', 'mentha', 'rosmarinus'],
    commonName: 'Huile essentielle',
    category: 'Actif aromatique concentré',
    role: 'Extrait végétal concentré aux propriétés purifiantes ou relaxantes.',
    tier: 'caution',
    pregnancySafe: false,
    sensitiveSafe: false,
    note: 'Déconseillé au 1er trimestre de grossesse, pendant l’allaitement et chez les jeunes enfants.'
  },
  {
    patterns: ['phenoxyethanol'],
    commonName: 'Phénoxyéthanol',
    category: 'Conservateur',
    role: 'Protège le soin contre les développements bactériens après ouverture.',
    tier: 'moderate',
    pregnancySafe: true,
    sensitiveSafe: true,
    note: 'Réglementé à ≤ 1 % dans les cosmétiques européens (évité chez le nourrisson sur zone du siège).'
  },
  {
    patterns: ['caprylyl glycol', 'pentylene glycol', 'propanediol', 'potassium sorbate', 'sodium benzoate', 'citric acid'],
    commonName: 'Agent conservateur / pH doux',
    category: 'Stabilisant / Conservateur doux',
    role: 'Maintient la fraîcheur microbiologique et l’équilibre du pH cutané.',
    tier: 'optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  },
  {
    patterns: ['magnesium', 'magnésium', 'vitamine b6', 'biotine', 'kératine', 'collagène', 'probiotique', 'lactobacillus', 'oméga', 'fer', 'vitamine d'],
    commonName: 'Micronutriment / Actif nutritionnel',
    category: 'Vitamine / Minéral',
    role: 'Soutient les fonctions physiologiques, l’énergie, l’immunité ou la beauté des phanères.',
    tier: 'optimal',
    pregnancySafe: false,
    sensitiveSafe: true,
    note: 'Complément alimentaire : demander conseil à un professionnel de santé en cas de grossesse.'
  }
];

function decodeSingleIngredient(rawIngredient: string, product: Product): DecodedInciItem {
  const raw = String(rawIngredient || '').trim();
  const lower = raw.toLowerCase();

  for (const entry of INCI_DICTIONARY) {
    if (entry.patterns.some(p => lower.includes(p))) {
      return {
        raw,
        commonName: entry.commonName,
        category: entry.category,
        role: entry.role,
        tier: entry.tier,
        tierLabel: entry.tier === 'optimal' ? 'Optimal' : entry.tier === 'moderate' ? 'Modéré' : 'Vigilance',
        pregnancySafe: entry.pregnancySafe,
        sensitiveSafe: entry.sensitiveSafe,
        note: entry.note
      };
    }
  }

  // Intelligent fallback classification based on INCI naming conventions
  if (lower.includes('extract') || lower.includes('extrait') || lower.includes('leaf') || lower.includes('flower') || lower.includes('root')) {
    return {
      raw,
      commonName: raw,
      category: 'Extrait végétal',
      role: 'Extrait d’origine botanique apportant des propriétés apaisantes, antioxydantes ou tonifiantes.',
      tier: 'optimal',
      tierLabel: 'Optimal',
      pregnancySafe: true,
      sensitiveSafe: true
    };
  }

  if (lower.includes('oil') || lower.includes('huile') || lower.includes('butter')) {
    return {
      raw,
      commonName: raw,
      category: 'Corps gras nourrissant',
      role: 'Apporte nutrition, douceur et protection contre la déshydratation.',
      tier: 'optimal',
      tierLabel: 'Optimal',
      pregnancySafe: true,
      sensitiveSafe: true
    };
  }

  if (lower.includes('vitamine') || lower.includes('vitamin')) {
    return {
      raw,
      commonName: raw,
      category: 'Vitamine / Minéral',
      role: 'Micronutriment actif contribuant à l’équilibre cutané ou nutritionnel.',
      tier: 'optimal',
      tierLabel: 'Optimal',
      pregnancySafe: !product.category.toLowerCase().includes('compléments'),
      sensitiveSafe: true
    };
  }

  return {
    raw,
    commonName: raw,
    category: 'Ingrédient de formulation',
    role: 'Participe à la texture, la stabilité ou l’efficacité globale de la formule.',
    tier: 'optimal',
    tierLabel: 'Optimal',
    pregnancySafe: true,
    sensitiveSafe: true
  };
}

export function decodeProductInci(product: Product): ProductInciReport {
  const rawList = Array.isArray(product.ingredients) && product.ingredients.length > 0
    ? product.ingredients
    : ['Aqua', 'Glycerin'];

  const items = rawList
    .map(ing => decodeSingleIngredient(ing, product))
    .filter(item => Boolean(item.raw));

  const cautionItems = items.filter(i => i.tier === 'caution');
  const moderateItems = items.filter(i => i.tier === 'moderate');
  const keyActivesCount = items.filter(i =>
    i.category.includes('Actif') ||
    i.category.includes('Hydratant') ||
    i.category.includes('Vitamine') ||
    i.category.includes('Filtre')
  ).length;

  const fullText = items.map(i => i.raw.toLowerCase()).join(' ');
  const fragranceFree = !fullText.includes('parfum') && !fullText.includes('fragrance');
  const sulfateFree = !fullText.includes('laureth sulfate') && !fullText.includes('lauryl sulfate');
  const essentialOilFree =
    !fullText.includes('huile essentielle') &&
    !fullText.includes('lavandula') &&
    !fullText.includes('linalool') &&
    !fullText.includes('limonene') &&
    !fullText.includes('geraniol');

  let score = 100 - cautionItems.length * 14 - moderateItems.length * 6;
  if (product.tags.includes('Hypoallergénique')) score += 4;
  if (product.tags.includes('Bio')) score += 2;
  score = Math.max(45, Math.min(100, score));

  const summaryLabel =
    score >= 90
      ? 'Excellente tolérance cutanée'
      : score >= 75
        ? 'Bonne tolérance générale'
        : 'Formule active à cibler selon sensibilité';

  return {
    items,
    toleranceScore: score,
    summaryLabel,
    keyActivesCount,
    cautionCount: cautionItems.length + moderateItems.length,
    fragranceFree,
    sulfateFree,
    essentialOilFree
  };
}
