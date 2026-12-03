"""
Cyber Watch — tri des articles par une petite IA open source (v7, essai).

Pourquoi : les listes de mots et la note de proximité ne « comprennent » pas un article (« cyberharcèlement »
contient « cyber », « pharmacogénomique » est proche de « diagnostic »…). Une petite IA de langage open source,
gratuite, sans clé, exécutée sur le serveur GitHub, lit le titre, le résumé et le début de la page, puis répond
selon des critères écrits en clair : pertinent / à surveiller / pas pertinent, avec un motif pris dans une liste
fixe. Elle ne rédige rien pour le site : seuls l'avis et le motif (libellé fixe) sont enregistrés.

Modèle : config/veille.json › "ia_tri" › "modele" (voir MODELES : modèles open source à licence permissive,
format GGUF, exécutés avec llama.cpp sur le processeur du serveur GitHub). Le nom de l'entreprise suivie n'est jamais écrit dans le dépôt ni sur le site : il est lu, si
présent, dans le secret GitHub VEILLE_ENTREPRISE (variable d'environnement) et sert uniquement à l'IA.
Si l'IA ne peut pas être installée, la collecte continue avec les règles seules.
"""

import json
import os
import time

VERSION = "t6"   # v14.1 (23/11/2026) : + responsabilité des produits numériques, coordinateurs DSA (t5 : données et numérique)

PAYS = ("Union européenne (textes européens), Allemagne, Autriche, Belgique, Bulgarie, Danemark, Espagne, "
        "Finlande, France, Grèce, Hongrie, Irlande, Italie, Luxembourg, Norvège, Pays-Bas, Pologne, Portugal, "
        "République tchèque, Royaume-Uni, Suède, Suisse")

def pays_suivis():
    """Étape 3 (monde, 26/11/2026) : Europe + pays hors Europe de config/veille.json (« pays_suivis_hors_europe »).
    VERSION n'est pas changée pour un ajout de pays : les articles européens déjà jugés n'ont pas à être rejugés."""
    import regles
    return PAYS + "".join(", " + p for p in regles.PAYS_HORS_EUROPE)


ENTREPRISE = (
    "{nom}, fabricant de diagnostic in vitro (DIV) dont le siège est en Europe, avec des filiales, des sites et des "
    "clients dans TOUS les pays suivis (Europe, Amérique du Nord, Asie-Pacifique, Amérique latine, Moyen-Orient, Afrique) : un texte d'un de ces pays la "
    "concerne autant qu'un texte européen. Activités : "
    "diagnostic clinique (microbiologie, immunoessais, biologie moléculaire, tests rapides, sepsis, résistance aux "
    "antibiotiques), automates de laboratoire connectés et logiciels associés (logiciels de laboratoire et LIMS, "
    "connectivité et maintenance à distance des instruments, logiciels médicaux), et applications industrielles "
    "(contrôle qualité pharmaceutique et biopharmaceutique, sécurité alimentaire, microbiologie industrielle, tests "
    "de stérilité, surveillance environnementale). Elle traite des données de santé, fournit des hôpitaux et des "
    "laboratoires (y compris publics), utilise le cloud et l'IA, et relève notamment, en Europe, de NIS2 "
    "(fabrication de dispositifs médicaux), du règlement DIV (IVDR) et du Cyber Resilience Act.")

CRITERES = """Tu fais une veille sur les RÉGLEMENTATIONS CYBER (cybersécurité, sécurité et protection des données,
régulation de l'IA et du numérique) applicables à : {entreprise}

IMPORTANT : beaucoup d'articles concernent le secteur de l'entreprise (dispositifs médicaux, diagnostic, laboratoires,
hôpitaux, médicaments) SANS aspect cyber. Ils sont HORS SUJET, même s'ils concernent directement l'entreprise.

Pays suivis : {pays}.

Analyse l'article en répondant à CINQ questions. Le classement final est calculé à partir de tes réponses.

1. TYPE de l'article (un seul) :
- texte_officiel : loi, règlement, décret, arrêté, directive adopté, publié ou entré en vigueur ; transposition nationale.
- projet_consultation : projet ou proposition de texte, consultation publique, appel à contributions, analyse
  d'impact, mandat de négociation, accord politique, vote ou étape d'une procédure législative.
- lignes_directrices : lignes directrices, recommandation, guide, référentiel, norme ou schéma de certification
  PUBLIÉ PAR UNE AUTORITÉ ou un organisme officiel (Commission, autorité nationale, agence, CNIL, EDPB, ENISA…).
- obligation_echeance : annonce par une autorité d'une obligation ou d'une échéance de conformité (enregistrement,
  notification, date d'application).
- sanction : décision ou amende d'une autorité contre une organisation.
- commentaire : article de presse, de cabinet ou de blog qui explique ou commente un texte, ses obligations, ses
  échéances ou son évolution (même s'il ne fait que rappeler une obligation).
- alerte_vulnerabilite : vulnérabilité, correctif, mise à jour de sécurité, CVE.
- attaque_incident : attaque, fuite, menace, logiciel malveillant, incident, procès suite à un incident.
- entreprise_produit : actualité d'une entreprise, produit, offre, partenariat, investissement, nomination, Y COMPRIS
  une entreprise qui annonce sa propre mise en conformité ou une offre d'accompagnement à un texte.
- evenement : événement, webinaire, conférence, formation, réunion.
- etude_enquete : rapport, étude, enquête, sondage, statistiques.
- financement : subvention, appel à projets, appel d'offres, programme de financement.
- politique : stratégie, discours, déclaration, prise de position, débat.
- autre.

2. SUJET CYBER (oui / non) : « oui » seulement si le sujet principal est la cybersécurité ou la sécurité de
   l'information ; la protection ou la sécurité des données personnelles ou de santé ; la régulation de l'intelligence
   artificielle ; la sécurité des logiciels, du cloud ou des produits connectés ; l'identité numérique ; la résilience
   des entités critiques (NIS2, CER) ; ou l'intégrité des données des systèmes informatisés en laboratoire (BPF
   Annexe 11 / 22, GAMP5).
   « oui » aussi pour la RÉGULATION DES DONNÉES ET DU NUMÉRIQUE qui s'impose aux entreprises : accès, partage et
   réutilisation des données (données des produits connectés, données industrielles, espaces européens de données,
   données de santé), exigences sur les produits numériques et les logiciels (sécurité, mises à jour, conformité),
   services cloud, systèmes d'IA ; les règles de RESPONSABILITÉ ou de conformité des produits quand elles couvrent
   les logiciels, l'IA, la cybersécurité, les mises à jour ou les données (un défaut de sécurité ou une mise à jour
   non fournie qui engage le fabricant) ; et la cybersécurité du secteur public quand elle s'impose aussi à ses
   fournisseurs et prestataires.
   ATTENTION : le SUJET porte sur le THÈME, pas sur le secteur. Un texte sur les données, le numérique, l'IA ou la
   cybersécurité qui vise toutes les entreprises, tous les produits ou plusieurs secteurs a « sujet » = oui, MÊME s'il
   ne parle ni de santé ni de dispositifs médicaux.
   Pour les dispositifs médicaux / de diagnostic (MDR, IVDR, MDCG) : « oui » SEULEMENT si l'article porte sur leur
   cybersécurité, leurs logiciels ou leurs données ; « non » pour le remboursement, la prise en charge, l'évaluation
   clinique, la vigilance, le marquage CE ou les organismes notifiés sans aspect cyber.
   Pour une sanction : « oui » seulement si elle porte sur des données de santé, la sécurité des données, l'IA ou
   les dispositifs médicaux (pas le télémarketing, la publicité, les célébrités…).
   « cyber » dans « cyberharcèlement » ou « cybercriminalité » ne suffit pas ; « radio » peut être la radiodiffusion.

3. APPLICABLE à l'entreprise (oui / incertain / non) : « oui » si le texte vise toutes les entreprises, plusieurs
   secteurs dont la santé, le secteur santé, les dispositifs médicaux / DIV, les fabricants de produits connectés ou
   de logiciels, les fournisseurs des hôpitaux et laboratoires ou le traitement de données, dans un pays suivi (quel
   que soit son continent) ou au niveau européen. « oui » aussi si le texte vise le secteur public ET ses fournisseurs ou prestataires (services,
   solutions ou systèmes informatiques). « incertain » si le texte vise SEULEMENT les administrations publiques, ou
   si l'article ne permet pas de savoir. « non » si le texte vise un autre secteur ou un pays non suivi (sauf portée mondiale).

4. SECTEUR VISÉ (oui / non), pour une alerte de vulnérabilité : « oui » seulement si la vulnérabilité (aspect
   cybersécurité) touche SPÉCIFIQUEMENT des dispositifs médicaux ou de diagnostic, des instruments, automates ou
   logiciels de laboratoire, ou des systèmes informatiques de santé (ex. faille d'un automate de laboratoire, d'un
   dispositif médical connecté, d'un logiciel hospitalier). Logiciel généraliste (messagerie, système
   d'exploitation, outil de développement…) : « non ». Pour les autres types d'article : « non ».

5. EXCLUSION (une seule, « aucune » sinon) :
- autre_secteur : texte qui vise EXCLUSIVEMENT un de ces secteurs : finance (banques, assurances, crypto-actifs,
  DORA), télécoms (opérateurs, spectre, radiodiffusion), automobile et véhicules connectés, aviation, ferroviaire,
  maritime, énergie seule. Jamais pour un texte qui vise tous les secteurs ou tous les produits ;
- medicaments : médicaments seuls (autorisation, essais cliniques, pénuries, remboursement, pharmacovigilance,
  pharmacogénomique) ;
- sante_hors_sujet : SEULEMENT pour un article qui parle de santé : santé, dispositifs médicaux, diagnostic ou
  laboratoires SANS aspect cyber, données ou numérique (remboursement,
  prise en charge, évaluation des technologies de santé, organisation, financement ou personnel des soins, santé
  publique, recherche médicale, vigilance…) ;
- societe_grand_public : santé mentale, cyberharcèlement, protection des mineurs en ligne et réseaux sociaux,
  désinformation, conseils au grand public ;
- dsa_dma : règles des PLATEFORMES EN LIGNE et des services aux consommateurs (et leurs autorités, comme les
  coordinateurs pour les services numériques) : réseaux sociaux, moteurs de
  recherche, places de marché, modération des contenus, concurrence entre grandes plateformes (DSA, DMA…),
  publicité et protection des consommateurs en ligne, médias et audiovisuel ;
- hors_pays_suivis : sujet qui concerne SEULEMENT un pays ABSENT de la liste des pays suivis, sans portée mondiale.
  Jamais pour un pays de la liste, quel que soit son continent.

Réponds uniquement en JSON : {{"raison": "<une phrase courte>", "type": "<type>", "sujet": "oui|non",
"applicable": "oui|incertain|non", "secteur_vise": "oui|non", "exclusion": "<exclusion>"}}."""

TYPES = ["texte_officiel", "projet_consultation", "lignes_directrices", "obligation_echeance", "sanction",
         "commentaire", "alerte_vulnerabilite", "attaque_incident", "entreprise_produit", "evenement",
         "etude_enquete", "financement", "politique", "autre"]
OFFICIELS = {"texte_officiel", "projet_consultation", "lignes_directrices", "obligation_echeance", "sanction"}
A_SURVEILLER = {"politique", "etude_enquete"}
EXCLUSIONS = ["aucune", "autre_secteur", "medicaments", "sante_hors_sujet", "societe_grand_public", "dsa_dma",
              "hors_europe"]
# v18.1 (01/12/2026) : l'IA répond « hors_pays_suivis » (le nom « hors_europe » la poussait à écarter les pays suivis
# hors d'Europe) ; la valeur enregistrée reste « hors_europe » pour les avis déjà donnés
EXCLUSIONS_IA = EXCLUSIONS[:-1] + ["hors_pays_suivis"]

MOTIFS = {
    "texte_officiel": "texte adopté, publié ou en vigueur",
    "projet_consultation": "projet de texte ou consultation",
    "lignes_directrices": "lignes directrices / recommandation officielle",
    "obligation_echeance": "obligation ou échéance de conformité",
    "sanction": "sanction d'une autorité",
    "commentaire": "commentaire / évolution d'un texte",
    "vulnerabilite_secteur": "vulnérabilité touchant le secteur (dispositifs, laboratoires, santé)",
    "politique": "stratégie / prise de position",
    "etude_enquete": "étude ou enquête",
    "alerte_vulnerabilite": "alerte de vulnérabilité",
    "attaque_incident": "attaque ou incident",
    "entreprise_produit": "actualité d'entreprise",
    "evenement": "événement / formation",
    "financement": "financement / appel à projets",
    "autre": "pas une règle",
    "autre_secteur": "autre secteur (finance, télécoms, automobile…)",
    "medicaments": "médicaments seuls",
    "sante_hors_sujet": "santé sans lien cyber ni réglementaire",
    "societe_grand_public": "société / grand public",
    "dsa_dma": "DSA / DMA (hors périmètre)",
    "hors_europe": "hors des pays suivis",
    "hors_sujet": "hors du sujet suivi",
    "non_applicable": "ne vise pas l'entreprise",
    "incertain": "applicabilité incertaine",
    "pme": "vise les PME (hors périmètre)",
    "public_seul": "vise seulement les administrations publiques",
    "preparation": "travaux préparatoires (projet de texte en cours)",
    "consultation_droit_souple": "consultation sur un projet de guide ou de lignes directrices",
    "guide_sans_texte": "guide ou commentaire sans texte suivi",
}
LIBELLES = {k: "IA : " + v for k, v in MOTIFS.items()}

SCHEMA = {"type": "object", "properties": {
    "raison": {"type": "string", "maxLength": 200},
    "type": {"type": "string", "enum": TYPES},
    "sujet": {"type": "string", "enum": ["oui", "non"]},
    "applicable": {"type": "string", "enum": ["oui", "incertain", "non"]},
    "secteur_vise": {"type": "string", "enum": ["oui", "non"]},
    "exclusion": {"type": "string", "enum": EXCLUSIONS_IA}},
    "required": ["raison", "type", "sujet", "applicable", "secteur_vise", "exclusion"]}


# textes suivis qui sont par nature des réglementations cyber / données / IA : s'ils sont cités dans un article
# officiel ou un commentaire, le sujet est cyber (test du 16/10 : l'IA répondait « sujet non » sur des articles du CRA)
TEXTES_CYBER = {"NIS2", "CRA", "AI Act", "RGPD / GDPR", "Data Act", "CER (entités critiques)",
                "Cybersecurity Act / certification UE", "Cloud and AI Development Act (CADA)",
                "eIDAS 2 / portefeuille européen d'identité", "RED (équipements radio) / EN 18031",
                "IEC 81001-5-1 / IEC 62443", "ISO/IEC 27001 et normes ISO", "EHDS", "ENS / CPSTIC (Espagne)",
                "HDS / SecNumCloud / PGSSI-S (France)", "C5 / B3S / KHZG (Allemagne)", "NEN 7510 (Pays-Bas)",
                "DTAC / DSPT / Cyber Essentials (NHS)",
                # étape 3 (monde) : textes suivis des États-Unis et du Canada
                "HIPAA (États-Unis)", "FDA — cybersécurité des dispositifs (section 524B)", "CCPA / CPRA (Californie)",
                "PIPEDA / réforme de la vie privée (Canada)", "Loi 25 (Québec)", "Loi C-8 / cybersystèmes essentiels (Canada)",
                "NIST CSF / SP 800 (États-Unis)",
                # étape 4 (monde) : Asie-Pacifique
                "PIPL / DSL / CSL (Chine)", "APPI (Japon)", "PIPA (Corée du Sud)", "DPDP Act (Inde)",
                "PDPA (Singapour / Malaisie / Thaïlande)", "Cyber Security Act (Singapour / Malaisie / Australie)",
                "Privacy Act (Australie)", "UU PDP (Indonésie)", "Data Privacy Act (Philippines)",
                "Loi sur les données personnelles (Vietnam)",
                # étape 5 (monde) : Amérique latine
                "LGPD / ANPD (Brésil)", "Cybersécurité (Brésil) : PNCiber / ANVISA RDC 657", "Projet de loi IA PL 2338 (Brésil)",
                "Loi 25.326 (Argentine)", "Lois 21.663 et 21.719 (Chili)", "Loi 1581 (Colombie)",
                "LFPDPPP / cybersécurité (Mexique)",
                # étape 6 (monde) : Moyen-Orient, Turquie, Afrique
                "PDPL / contrôles NCA (Arabie saoudite)", "PDPL fédérale / DIFC / ADGM (Émirats)",
                "KVKK / loi sur la cybersécurité (Turquie)", "POPIA / Cybercrimes Act (Afrique du Sud)", "Loi 18-07 (Algérie)",
                "Loi 2013-450 (Côte d'Ivoire)", "Loi 151/2020 (Égypte)", "Data Protection Act / Cybercrimes Act (Kenya)",
                "NDPA / Cybercrimes Act (Nigeria)"}


# --------------------------------------------------------------------------- décision v8 (retours du 20/10 et du 26/10)
# Regex appliquées au TITRE (original + traductions), sans accents. Elles ne changent pas les questions posées à
# l'IA : ses réponses déjà enregistrées sont réutilisées, la décision est recalculée à chaque collecte.
import re as _re

# D1 : texte qui ne vise que les administrations publiques ou désigne un organisme (« Le NCSC reste le CSIRT des
# municipalités ») : pas une obligation pour une entreprise
PUBLIC_SEUL = _re.compile(
    r"\b(municipalit\w*|collectivites( territoriales| locales)?|gemeenten|gemeente|kommuner(na)?|kommunerne|"
    r"kunnat|kuntien|gemeinden|kommunen|ayuntamientos|municipios|comuni\b|samorzad\w*|onkormanyzat\w*|obce\b|"
    r"administrations? publiques?|public (sector|administration|bodies|authorities)|secteur public|offentlig(a)? (sektor|myndigheter|forvaltning)|"
    r"offentlige myndighed\w*|offentliga myndighet\w*|overheidsorganisaties|bundesverwaltung|offentliche verwaltung|pubblica amministrazione|"
    r"administracion publica|administracao publica|administracja publiczna|ministeres)\b", _re.I)
DESIGNATION = _re.compile(
    # (les désignations d'autorités de surveillance du marché CRA / AI Act restent pertinentes : elles décident
    # qui contrôle l'entreprise)
    r"\b(blijft|remains?|reste|demeure|bleibt|sigue siendo|resta|forblir|pysyy)\b.{0,40}\b(csirt|cert)\b", _re.I)
ENTREPRISES = _re.compile(r"entreprise|compan|business|bedrijf|unternehm|empresa|impres|operat\w*|fabricant|manufactur|"
                          r"hersteller|fabrikant|entit(y|ies|e)s? (essenti|important)|essential|important entities", _re.I)

# D2 : travaux préparatoires de mise en œuvre, sans obligation nouvelle (« La Suède prépare la mise en œuvre de l'EHDS »)
PREPARATION = _re.compile(
    r"\bprepar(e|es|ent|ing|ation|ations)\b|chargees? de preparer|forbereder|forberedelse|vorbereit\w*|preparan?\b|"
    r"preparacion|preparazione|valmistel\w*|voorbereid\w*|voorbereiding|uppdrag att|regeringsuppdrag|utredning|"
    r"(state of|etat de la) (play|transposition)", _re.I)

# C : consultation sur un PROJET de lignes directrices, guide, avis (droit souple) : rien à appliquer encore
DROIT_SOUPLE = _re.compile(r"guideline|guidance|lignes directrices|recommandation|recommendation|\bguide\b|\bfaq\b|"
                           r"opinion|avis\b|leitlinie|leitfaden|richtsnoer|orientaciones|linee guida|wytyczn|iranymutat", _re.I)
# v14.1 : PLD (décision du 23/11/2026) : suivie seulement sous l'angle cyber / numérique, plus ses transpositions
PLD = "Directive responsabilité produits (PLD)"
TRANSPOSITION = _re.compile(r"transpos|umsetzung|recepimento|implementa|omzetting|wetsvoorstel|projet de loi|"
                            r"gesetzentwurf|referentenentwurf|kabinett|anteproyecto|disegno di legge|projekt ustawy|"
                            r"lakiehdotus|hallituksen esitys|lagforslag|lovforslag", _re.I)
# v14.1 : mot de « règle » au sens large (pour corriger le sujet d'un texte sur le numérique d'après son titre)
REGLE = _re.compile(r"\b(rules?|regles?|regels?|vorschriften|regeln|normas?|norme|liability|responsabilite|haftung|"
                    r"aansprakelijkheid|responsabilidad|responsabilita|odpowiedzialnosc|requirements?|exigences|anforderungen)\b", _re.I)

LOI = _re.compile(r"\b(law|act|bill|regulation|directive|decree|loi|reglement|decret|ordonnance|arrete|gesetz\w*|"
                  r"verordnung|wet|wetsvoorstel|ley|real decreto|legge|decreto|ustaw\w*|zakon\w*|torveny\w*|lag|lov|laki)\b", _re.I)

# PME : article qui ne vise que les PME (étude, guide, aide) : hors périmètre pour un grand groupe industriel
# v14 : textes qui visent le secteur public ET ses fournisseurs (l'ENS espagnol s'impose aux prestataires
# informatiques des hôpitaux publics) : jamais écartés comme « public seul »
PUBLIC_ET_FOURNISSEURS = {"ENS / CPSTIC (Espagne)"}
FOURNISSEURS = _re.compile(r"fournisseur|prestataire|supplier|provider|vendor|proveedor|prestador|anbieter|lieferant|"
                           r"dienstleister|leverancier|fornitor|dostawc|contractor", _re.I)
# v14 : l'exclusion « santé sans lien cyber » n'a de sens que pour un article qui parle de santé (tests du 18-19/11 :
# l'IA l'utilisait pour le Data Act, le CRA, l'ENS…)
SANTE = _re.compile(r"sant[eé]|health|gesundheit|salud|salute|saude|zorg|zdrow|terveys|halsa|helse|sundhed|medic|"
                    r"medizin|hospital|hopita|krankenh|klinik|clinic|diagnos|laborat|patient|pharma|biolog|soins|ehds", _re.I)

# v14 : un TEXTE (loi, règlement…) sur les données ou le numérique, applicable, que la petite IA jugerait quand même
# « pas cyber » (tests du 18-19/11 : Data Act, EHDS, AI Act) : le sujet est corrigé d'après le titre
NUMERIQUE = _re.compile(r"cyber|\bdata\b|donnees|\bdaten\w*|\bdatos\b|\bdati\b|gegevens|\bdane\b|artificial intelligence|"
                        r"intelligence artificielle|kunstliche intelligenz|inteligencia artificial|intelligenza artificiale|"
                        r"\b(ai|ia|ki)\b|software|logiciel|\bcloud\b|digital|numerique|connected (products|devices)|"
                        r"produits connectes|vernetzte", _re.I)

PME = _re.compile(r"\b(pme|pmi|tpe|kmu|kmus|smes?|mkb|pymes?|msp|kkv|mittelstand)\b|small (and medium[- ]sized |and medium |business|businesses|firms|companies)|"
                  r"petites et moyennes entreprises|kleine(n)? und mittlere(n)? unternehmen|piccole e medie imprese|"
                  r"pequenas y medianas empresas|male i srednie przedsiebiorstwa|midden- en kleinbedrijf", _re.I)


def _sa(s):
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFD", s or "") if unicodedata.category(c) != "Mn")


def titres(a):
    """Titre original + titres traduits, sans accents (les règles de décision v8 ne lisent que le titre)."""
    t = [a.get("titre", "")] + [(x or {}).get("titre", "") for x in (a.get("trad") or {}).values()]
    # certains flux collent au titre la signature et les rubriques du site (« … Av Viktor Eriksson 22 sep. 2026
    # 1 min Offentlig sektor … ») : on s'arrête à la signature
    t = [_TEMPS_LECTURE.split(_SIGNATURE.split(x)[0])[0] for x in t if x]
    return _sa(" \n ".join(x for x in t if x))


_TEMPS_LECTURE = _re.compile(r"\s\d{1,2} min\b")
_SIGNATURE = _re.compile(r"\s(?:[Aa]v|[Bb]y|[Pp]ar|[Vv]on|[Dd]oor|[Pp]or|[Dd]i|[Oo]f)\s+[A-ZÅÄÖÉ][\w-]+\s+[A-ZÅÄÖÉ][\w-]+\s+\d")


def _sonde_fils():
    """Processus fils (lancé par sonde) : charge le modèle et juge un article fictif. Un plantage ici n'atteint pas
    le programme principal. Configuration lue sur l'entrée standard ; réponse : « OK » ou « INDISPONIBLE <message> »."""
    import sys
    ia = TriIA(json.loads(sys.stdin.read()))
    if not ia.actif:
        print("INDISPONIBLE " + ia.erreur)
        return
    try:
        ia.juger({"titre": "Commission publishes guidelines on the security of medical device software",
                  "resume": "Test article.", "source": "test", "zone": "Europe", "date": "2026-01-01"})
    except Exception:
        pass   # une réponse hors format n'est pas un plantage
    print("OK")


def sonde(cfg, delai_s=2400):
    """v13.4 (test du 18/11/2026 : « Illegal instruction (core dumped) ») : vérifie, dans un processus séparé, que
    l'IA se charge et répond sans planter. Retourne (True, "") ou (False, message). Si la sonde échoue, la collecte
    tourne avec les règles seules au lieu de s'arrêter.
    v13.5 : processus lancé par subprocess (et non multiprocessing, qui relançait le script principal dans le fils :
    plantage « code 1 » du test rétrospectif du 18/11 avant même de charger l'IA)."""
    if not (cfg.get("ia_tri") or {}).get("actif", True):
        return True, ""   # IA désactivée : TriIA le dira lui-même
    import subprocess
    import sys
    ici = os.path.dirname(os.path.abspath(__file__))
    code = "import sys; sys.path.insert(0, %r); import tri_ia; tri_ia._sonde_fils()" % ici
    try:
        r = subprocess.run([sys.executable, "-c", code], input=json.dumps(cfg, default=str), capture_output=True,
                           text=True, timeout=delai_s)
    except subprocess.TimeoutExpired:
        return False, "AI triage skipped for this run: the startup check took too long."
    sortie = (r.stdout or "").strip().splitlines()
    if r.returncode == 0 and sortie and sortie[-1] == "OK":
        return True, ""
    if r.returncode == 0 and sortie and sortie[-1].startswith("INDISPONIBLE"):
        return True, ""   # IA absente (non installée…) : TriIA le dira lui-même, sans plantage
    detail = ((r.stderr or "").strip().splitlines() or [""])[-1][:160]
    return False, ("AI triage skipped for this run: the model crashed during the startup check (code %s%s). "
                   "Rules-only sorting." % (r.returncode, (": " + detail) if detail else ""))


def decider(d, textes_cles=(), titre="", zone=""):
    """Classement calculé (et non choisi par l'IA) à partir de ses réponses : (avis, motif).
    Test du 16/10 : l'IA remplissait souvent « exclusion » même pour des articles pertinents (sanctions sur des
    données de santé, CRA…) ; l'exclusion ne compte donc que si le sujet ou l'applicabilité est déjà douteux.
    v8 (retours du 20/10 et du 26/10) : public seul, travaux préparatoires, guides et commentaires sans texte suivi,
    consultations sur du droit souple, PME (le titre est lu, voir les regex ci-dessus)."""
    if d["type"] == "alerte_vulnerabilite":
        # décision du 16/10 : une vulnérabilité n'est pertinente que si elle touche le secteur (et seulement alors)
        return ("pertinent", "vulnerabilite_secteur") if d.get("secteur_vise") == "oui" else ("pas_pertinent", d["type"])
    tc = set(textes_cles or ())
    sujet = d["sujet"]
    if tc & TEXTES_CYBER and (d["type"] in OFFICIELS or d["type"] == "commentaire"):
        sujet = "oui"
    # v14.1 : PLD suivie sous l'angle cyber / numérique (titre) et pour ses transpositions nationales
    if PLD in tc and titre and (d["type"] in OFFICIELS or d["type"] == "commentaire") and (
            NUMERIQUE.search(titre) or TRANSPOSITION.search(titre)):
        sujet = "oui"
    exclusion = d["exclusion"]
    if exclusion == "hors_europe" and zone and zone in _zones_suivies():
        exclusion = "aucune"   # v18.1 : jamais « hors des pays suivis » pour un article d'un pays suivi
    if exclusion == "hors_europe" and titre and _cite_pays_suivi(titre):
        exclusion = "aucune"   # v18.2 : source mondiale dont le titre nomme un pays suivi (« China's PIPL at 5 »)
    if exclusion == "sante_hors_sujet" and titre and (not SANTE.search(titre) or NUMERIQUE.search(titre)):
        # v14 : pas de « santé sans lien cyber » pour un article qui ne parle pas de santé ;
        # v14.1 : ni pour un article qui parle de données ou de numérique (EHDS : « Health Data Space »)
        exclusion = "aucune"
    if (sujet != "oui" and exclusion == "aucune" and d["applicable"] == "oui" and d["type"] in OFFICIELS and titre
            and (LOI.search(titre) or REGLE.search(titre)) and NUMERIQUE.search(titre)):
        sujet = "oui"   # v14 : texte sur les données ou le numérique, applicable : dans le sujet (v14.1 : « règles »)
    if exclusion != "aucune" and not (sujet == "oui" and d["applicable"] == "oui"):
        return "pas_pertinent", exclusion
    if sujet != "oui":
        return "pas_pertinent", "hors_sujet"
    if d["applicable"] == "non":
        return "pas_pertinent", "non_applicable"
    if titre:
        # retour du 26/10 (étude OFCS « PME Cybersécurité 2026 ») : ce qui ne vise que les PME ne concerne pas l'entreprise
        if PME.search(titre) and not tc:
            return "pas_pertinent", "pme"
        # D1 (retour du 20/10) : administrations publiques seules, ou désignation d'un organisme
        if ((PUBLIC_SEUL.search(titre) or DESIGNATION.search(titre)) and not ENTREPRISES.search(titre)
                and not FOURNISSEURS.search(titre) and not (tc & PUBLIC_ET_FOURNISSEURS)):
            return "pas_pertinent", "public_seul"
    if d["type"] in OFFICIELS or d["type"] == "commentaire":
        if d["applicable"] != "oui":
            return "a_surveiller", "incertain"
        if titre:
            # D2 : travaux préparatoires / mise en œuvre en préparation, sans obligation nouvelle
            # (pas pour un commentaire : « se préparer au CRA » explique des obligations, décision du 16/10)
            # 31/10 : s'il concerne l'entreprise (applicable « oui »), c'est un point clé « Projet de texte en cours »
            if d["type"] in ("projet_consultation", "lignes_directrices") and PREPARATION.search(titre):
                return "pertinent", "preparation"
            # C : consultation sur un projet de lignes directrices / guide / avis (rien à appliquer)
            if d["type"] == "projet_consultation" and DROIT_SOUPLE.search(titre) and not LOI.search(titre):
                return "a_surveiller", "consultation_droit_souple"
        # C : guide ou commentaire qui ne se rattache à aucun texte suivi : à surveiller
        if d["type"] in ("lignes_directrices", "commentaire") and not tc:
            return "a_surveiller", "guide_sans_texte"
        # décision du 16/10 : un commentaire qui explique une obligation ou une évolution d'un texte est pertinent
        return "pertinent", d["type"]
    if d["type"] in A_SURVEILLER:
        return "a_surveiller", d["type"]
    return "pas_pertinent", d["type"]


def _zones_suivies():
    import regles
    return regles.ZONES_SUIVIES


def _cite_pays_suivi(titre):
    import regles
    return bool(regles.PAYS_SUIVIS_SUJET.search(titre) or regles.EUROPE_SUJET.search(titre))


def a_rejuger_monde(a):
    """v18.1 (01/12/2026) : les consignes décrivaient un « fabricant européen » ; l'IA écartait des textes des pays
    suivis hors d'Europe (essai ASPAC du 30/11 : normes cyber chinoises, consultation IA et données en Malaisie,
    décret coréen sur les données personnelles, HIPAA…). On ne rejuge que ces articles-là (hors Europe, avis donné
    avant la correction « m », et écartés pour « hors des pays suivis » ou comme texte non applicable / hors sujet),
    sans changer VERSION : les articles européens ne sont pas rejugés."""
    import regles
    ia = a.get("ia") or {}
    if ia.get("m") or ia.get("erreur") or a.get("zone") in regles.EUROPE:
        return False
    if ia.get("exclusion") == "hors_europe":
        return True
    return ia.get("type") in OFFICIELS | {"commentaire"} and (ia.get("applicable") == "non" or ia.get("sujet") == "non")


def deja_juge(a):
    """Déjà jugé avec cette version (et avec la page si on l'a), et pas à rejuger (v18.1)."""
    ia = a.get("ia") or {}
    if ia.get("v") != VERSION or (a.get("_texte") and not ia.get("page")):
        return False
    return not a_rejuger_monde(a)


def reappliquer(a, textes_cles):
    """Recalcule l'avis à partir des réponses déjà enregistrées de l'IA (sans la relancer) : une évolution des
    règles de décision s'applique ainsi à tous les articles déjà jugés, dès la collecte suivante."""
    ia = a.get("ia") or {}
    if not ia.get("type") or ia.get("erreur") or "exclusion" not in ia:
        return   # réponses incomplètes (versions t1 à t3) : l'avis enregistré est gardé, l'IA les rejugera
    d = {"type": ia["type"], "sujet": ia.get("sujet", "non"), "applicable": ia.get("applicable", "incertain"),
         "secteur_vise": ia.get("secteur", "non"), "exclusion": ia.get("exclusion", "aucune")}
    ia["avis"], ia["motif"] = decider(d, textes_cles, titres(a), a.get("zone", ""))


# modèles possibles (licences permettant un usage professionnel) : (dépôt Hugging Face, fichier GGUF)
MODELES = {
    "qwen7b": ("bartowski/Qwen2.5-7B-Instruct-GGUF", "Qwen2.5-7B-Instruct-Q4_K_M.gguf"),       # Apache 2.0, multilingue
    "phi35": ("bartowski/Phi-3.5-mini-instruct-GGUF", "Phi-3.5-mini-instruct-Q4_K_M.gguf"),     # MIT, 3,8 Md, plus rapide
    "llama3b": ("bartowski/Llama-3.2-3B-Instruct-GGUF", "Llama-3.2-3B-Instruct-Q4_K_M.gguf"),   # licence Llama 3.2
}


# v11 — résumé et citations pour les slides (décision du 09/11). L'IA ne connaît pas le nom de l'entreprise ici.
CONSIGNE_RESUME = """You summarise a news article or official page for an internal regulatory watch on cybersecurity, data
protection and AI regulation. Use ONLY information stated in the text: never add facts, dates, names or numbers.

Answer in JSON with:
- "resume": 2 or 3 short factual sentences IN ENGLISH saying what happened (which text or rule, who issued it, what
  changes, who is concerned, key dates if stated). No opinion, no advice.
- "citations": 1 or 2 short passages (one sentence each, at most 40 words) COPIED EXACTLY, character for character, from
  the text in its ORIGINAL language, that best support the summary (the rule, the obligation or the date). Do not
  translate them, do not shorten them, do not change any word. If no passage fits, return an empty list."""

# Pas de « maxLength » ici : llama.cpp transforme une longueur maximale en règles imbriquées, et au-delà d'environ
# 250 caractères il dépasse sa limite de récursion (« grammar recursion depth limit exceeded ») puis plante
# (collecte du 16/11/2026, erreur 139). La longueur est limitée par max_tokens et coupée ensuite en Python.
SCHEMA_RESUME = {"type": "object", "properties": {
    "resume": {"type": "string"},
    "citations": {"type": "array", "items": {"type": "string"}}},
    "required": ["resume", "citations"]}


class TriIA:
    def __init__(self, cfg):
        c = dict({"actif": True, "modele": "qwen7b", "contexte": 4096, "caracteres_page": 2000,
                  "budget_minutes": 120, "max_articles": 600}, **(cfg.get("ia_tri") or {}))
        if os.environ.get("IA_MODELE"):
            c["modele"] = os.environ["IA_MODELE"]
        c["modele_depot"], c["modele_fichier"] = MODELES.get(c["modele"], MODELES["qwen7b"])
        self.cfg, self.llm, self.erreur, self.faits = c, None, "", 0
        nom = os.environ.get("VEILLE_ENTREPRISE", "").strip() or "un fabricant de diagnostic in vitro"
        self.systeme = CRITERES.format(entreprise=ENTREPRISE.format(nom=nom), pays=pays_suivis())
        if not c.get("actif"):
            self.erreur = "AI triage disabled (config/veille.json › ia_tri)."
            return
        try:
            from huggingface_hub import hf_hub_download
            from llama_cpp import Llama
            chemin = hf_hub_download(c["modele_depot"], c["modele_fichier"])
            self.llm = Llama(model_path=chemin, n_ctx=c["contexte"], n_threads=os.cpu_count() or 4,
                             verbose=False, seed=0)
        except Exception as e:
            self.erreur = "AI triage unavailable (%s): rules-only sorting." % str(e)[:160]

    @property
    def actif(self):
        return self.llm is not None

    def message(self, a):
        tr = (a.get("trad") or {})
        lignes = ["Source : %s (%s)" % (a.get("source", ""), a.get("zone", "")),
                  "Date : %s" % a.get("date", ""), "Titre : %s" % a.get("titre", "")]
        for lg in ("fr", "en"):
            t = (tr.get(lg) or {}).get("titre")
            if t and t != a.get("titre"):
                lignes.append("Titre traduit (%s) : %s" % (lg, t))
                break
        if a.get("resume"):
            lignes.append("Résumé : %s" % a["resume"][:800])
        texte = (a.get("_texte") or "")[:self.cfg["caracteres_page"]]
        lignes.append(("Début de l'article : %s" % texte) if texte else "(page de l'article non lisible : juger sur le titre et le résumé)")
        return "\n".join(lignes)

    def juger(self, a):
        r = self.llm.create_chat_completion(
            messages=[{"role": "system", "content": self.systeme}, {"role": "user", "content": self.message(a)}],
            temperature=0, max_tokens=200, response_format={"type": "json_object", "schema": SCHEMA})
        d = json.loads(r["choices"][0]["message"]["content"])
        if d.get("type") not in TYPES or d.get("sujet") not in ("oui", "non") or \
                d.get("applicable") not in ("oui", "incertain", "non") or d.get("exclusion") not in EXCLUSIONS_IA or \
                d.get("secteur_vise") not in ("oui", "non"):
            raise ValueError("réponse hors format")
        if d["exclusion"] == "hors_pays_suivis":
            d["exclusion"] = "hors_europe"
        d["avis"], d["motif"] = decider(d, a.get("textes_cles"), titres(a), a.get("zone", ""))
        return d

    def resumer(self, a, texte):
        """Résumé anglais + citations (non vérifiées ici : voir collecte/resumes.py)."""
        msg = "Title: %s\nSource: %s (%s), %s\n\nText:\n%s" % (a.get("titre", ""), a.get("source", ""), a.get("zone", ""),
                                                             a.get("date", ""), texte[:self.cfg.get("caracteres_resume", 3500)])
        r = self.llm.create_chat_completion(
            messages=[{"role": "system", "content": CONSIGNE_RESUME}, {"role": "user", "content": msg}],
            temperature=0, max_tokens=600, response_format={"type": "json_object", "schema": SCHEMA_RESUME})
        d = json.loads(r["choices"][0]["message"]["content"])
        return (d.get("resume") or "").strip()[:900], [c.strip()[:400] for c in (d.get("citations") or []) if c and c.strip()][:2]

    def trier(self, articles, garder_raison=False):
        """Juge les articles donnés (dans l'ordre) qui ne l'ont pas encore été, dans le temps imparti.
        Écrit a['ia'] = {v, avis, motif, page} (+ raison seulement si garder_raison : tests, jamais publié)."""
        if not self.actif:
            return 0
        debut, n = time.time(), 0
        for a in articles:
            if deja_juge(a):
                continue
            if n >= self.cfg["max_articles"] or time.time() - debut > 60 * self.cfg["budget_minutes"]:
                self.erreur = "Time limit reached: %d articles sorted by the AI, the others will be at the next collection." % n
                break
            try:
                d = self.juger(a)
            except Exception as e:
                a["ia"] = {"v": VERSION, "erreur": str(e)[:80]}
                continue
            a["ia"] = {"v": VERSION, "avis": d["avis"], "motif": d["motif"], "type": d["type"], "sujet": d["sujet"],
                       "applicable": d["applicable"], "secteur": d["secteur_vise"], "exclusion": d["exclusion"],
                       "page": bool(a.get("_texte")), "m": 1}
            if garder_raison:   # tests seulement ; le nom de l'entreprise n'apparaît jamais dans un rapport
                r = d.get("raison", "")[:200]
                nom = os.environ.get("VEILLE_ENTREPRISE", "").strip()
                if nom:
                    import re
                    r = re.sub(re.escape(nom), "l'entreprise", r, flags=re.I)
                    r = re.sub(re.escape(nom.lower().replace("é", "e")), "l'entreprise", r, flags=re.I)
                a["ia"]["raison"] = r
            n += 1
        self.faits += n
        return n
