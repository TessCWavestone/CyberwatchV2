/* Cyber Watch — « Briefing exécutif » (.pptx modifiable, en anglais) pour le RSSI et le Head of Compliance.
   Gratuit, sans IA ni serveur : généré dans le navigateur avec PptxGenJS (MIT), comme slides.js.
   Tout le contenu vient des données de la veille, par règles fixes et documentées (aucune invention) :
   - les sujets sont les points clés détectés pendant la période (même sélection que le support « Synthétique ») ;
   - priorité = score (texte suivi, référentiel, type de point clé, source officielle, échéance proche, amende, à vérifier) ;
   - « pourquoi c'est important » et amende maximale : référentiel des textes applicables (pourquoi_en, amende_max_en) ;
   - applicabilité jamais affirmée : « POTENTIALLY APPLICABLE » si le référentiel juge le texte très pertinent, sinon « TO BE CONFIRMED » ;
   - charte Wavestone (design system « Cyber Regulatory Watch ») : couleurs de la charte uniquement, formes carrées, tuiles-icônes,
     intercalaires avec photo en cercle, cartes géographiques modifiables (une forme par pays, fond Natural Earth de data/monde.js).
   Point d'entrée : CW_SLIDES_EXEC.construire(PptxGenJS, images, donnees) -> objet pptx ; nécessite slides.js (CW_SLIDES.preparer). */
(function (racine) {
  'use strict';

  /* ------------------------------------------------------------------ charte (tokens du design system) */
  var C = { vb: '451DC7', db: '250F6B', gr: '04F06A', ink: '000000', wh: 'FFFFFF',
            v100: 'D8CEF8', v200: 'B09DF1', surf: 'F4F2FC', tblue: 'E8E3F8', tgreen: 'D2FCE4' };
  var F = 'Aptos';
  var PT = { title: 28.5, h2: 18, card: 14, sm: 12, kicker: 10.5, cap: 10, badge: 8.25, stat: 40.5 };
  var W = 13.333, MX = 0.5625, CW = W - 2 * MX, PAD = 0.26, GAP = 0.23;
  var MOIS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MOIS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  // pastilles : statuts pleins, niveaux de suivi en bleu vif (aucune couleur hors charte)
  var BADGE = {
    'CONFIRMED': [C.db, C.wh], 'IN EFFECT': [C.db, C.wh], 'BINDING LAW': [C.db, C.wh],
    'TO BE CONFIRMED': [C.gr, C.db],
    'CONSULTATION': [C.tblue, C.vb], 'GUIDANCE': [C.tblue, C.vb],
    'ACTION REQUIRED': [C.vb, C.wh], 'ANALYSE': [C.wh, C.vb, C.vb], 'MONITOR': [C.wh, C.db, C.v200],
    'CRITICAL': [C.db, C.gr], 'HIGH': [C.vb, C.wh], 'MODERATE': [C.wh, C.vb, C.vb]
  };
  var EU27 = [40, 56, 100, 191, 196, 203, 208, 233, 246, 250, 276, 300, 348, 372, 380, 428, 440, 442, 470, 528, 616, 620, 642, 703, 705, 724, 752];
  var TYPES = { 'New text adopted': 'adopte', 'Draft text in progress': 'proposition', 'Announced deadline': 'echeance',
                'New text to be assessed': 'a_qualifier', 'Flagged by a reader': 'signale' };

  function dateCourte(iso) { return (!iso || iso.length < 10) ? (iso || '') : +iso.slice(8, 10) + ' ' + MOIS[+iso.slice(5, 7) - 1] + ' ' + iso.slice(0, 4); }
  function dateLongue(iso) { return (!iso || iso.length < 10) ? (iso || '') : +iso.slice(8, 10) + ' ' + MOIS_LONG[+iso.slice(5, 7) - 1] + ' ' + iso.slice(0, 4); }
  function couper(s, n) { s = (s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/[\s,;:–—-]+\S*$/, '') + '…' : s; }
  function jours(a, b) { return Math.round((Date.parse(a) - Date.parse(b)) / 864e5); }
  function titreEn(a) { if (a.langue === 'en') return a.titre || ''; var tr = (a.trad || {}).en; return (tr && tr.titre) || a.titre || ''; }
  function resumeEn(a) { if (a.langue === 'en') return a.resume || ''; var tr = (a.trad || {}).en; return (tr && tr.resume) || ''; }
  // le référentiel parle « du client » : dans un support destiné au client, on écrit « the company »
  function client(t) { return (t || '').replace(/\bthe client's\b/gi, "the company's").replace(/\bthe client\b/gi, 'the company').replace(/\bclient's\b/gi, "company's").replace(/^./, function (c) { return c.toUpperCase(); }); }
  function synopsis(a, n) {
    var t = (resumeEn(a) || titreEn(a)).replace(/^\s*Background information\s*/i, '').replace(/^Date of final decision:\s*[\d\/]+\s*/i, '');
    return couper(t, n);
  }
  function pluriel(n, s, p) { return n + ' ' + (n !== 1 ? (p || s + 's') : s); }
  var THEMES_EXCLUS = ['retours_importants'];   // thèmes « techniques » (avis des lecteurs) : pas une catégorie éditoriale
  function themeDe(a) { return (a.themes || []).filter(function (t) { return THEMES_EXCLUS.indexOf(t) < 0; })[0] || ''; }

  /* ------------------------------------------------------------------ préparation (règles fixes) */
  function refDe(D, g) {
    if (!g.texte) return null;
    var c = (D.ref || []).filter(function (r) {
      return r.acronyme === g.texte || r.nom === g.texte || (r.acronyme && g.texte.indexOf(r.acronyme) === 0);
    });
    return c.filter(function (r) { return r.zone === g.zone; })[0] || c.filter(function (r) { return r.zone === 'Europe'; })[0] || null;
  }
  function enrichir(D, g) {
    g.type = TYPES[g.etapeEn] || '';
    g.ref = refDe(D, g);
    var st = {}; g.articles.forEach(function (a) { if (a.statut) st[a.statut] = 1; });
    g.statuts = st;
    g.officiel = g.articles.some(function (a) { return a.nature === 'officielle'; });
    g.amende = (g.articles.filter(function (a) { return a.amende && a.amende.texte; })[0] || {}).amende || null;
    var futures = g.dates.filter(function (d) { return !d.publication && d.date >= D.genere; });
    g.prochaine = futures[0] || null;
    g.passees = g.dates.filter(function (d) { return d.date < D.genere; });
    g.dans = g.prochaine ? jours(g.prochaine.date, D.au) : null;
    var pts = [];   // détail du score, repris dans la slide masquée « Priority scoring » et dans les notes
    function ajoute(n, lib) { if (n) pts.push([n, lib]); }
    ajoute(g.texte ? 3 : 0, 'tracked text');
    ajoute(g.ref ? (g.ref.pertinence === 'elevee' ? 3 : 1) : 0, g.ref && g.ref.pertinence === 'elevee' ? 'rated highly relevant in the reference' : 'listed in the reference');
    ajoute({ adopte: 3, echeance: 3, proposition: 1 }[g.type] || 0, { adopte: 'text adopted', echeance: 'announced deadline', proposition: 'draft text' }[g.type] || '');
    ajoute(g.officiel ? 2 : 0, 'official source');
    if (g.prochaine) ajoute(g.dans <= 90 ? 3 : (g.dans <= 365 ? 2 : 1), 'upcoming date ' + dateCourte(g.prochaine.date) + (g.dans <= 90 ? ' (≤ 90 days)' : g.dans <= 365 ? ' (≤ 1 year)' : ''));
    ajoute(g.amende || (g.ref && g.ref.amende_max_en) ? 1 : 0, 'penalty stated');
    ajoute(g.zone === 'Europe' ? 1 : 0, 'EU level');
    ajoute(g.verifier ? -3 : 0, 'flagged “to verify” by the watch');
    g.points = pts;
    var s = 0; pts.forEach(function (p) { s += p[0]; });
    g.score = s;
    g.detail = pts.map(function (p) { return (p[0] > 0 ? '+' : '') + p[0] + ' ' + p[1]; }).join(', ') || 'no criterion met';
    var COURT = { 'tracked text': 'tracked text', 'rated highly relevant in the reference': 'reference: high', 'listed in the reference': 'reference',
                  'text adopted': 'adopted', 'announced deadline': 'deadline', 'draft text': 'draft', 'official source': 'official',
                  'penalty stated': 'penalty', 'EU level': 'EU', 'flagged “to verify” by the watch': 'to verify' };
    g.detailCourt = pts.map(function (p) {
      var l = /^upcoming date/.test(p[1]) ? 'date ' + (g.prochaine ? dateCourte(g.prochaine.date) : '') : (COURT[p[1]] || p[1]);
      return (p[0] > 0 ? '+' : '') + p[0] + ' ' + l;
    }).join(' · ') || 'no criterion met';
    // priorité : CRITICAL seulement si une amende est citée dans l'article et une échéance tombe sous 30 jours
    g.priorite = (g.amende && g.prochaine && g.dans <= 30 && !g.verifier) ? 'CRITICAL' : (s >= 9 ? 'HIGH' : 'MODERATE');
    g.niveau = (g.priorite !== 'MODERATE') ? 'ACTION REQUIRED' : ((g.texte || g.officiel) && !g.verifier ? 'ANALYSE' : 'MONITOR');
    g.statut = st.lignes_directrices ? 'GUIDANCE'
             : (g.type === 'proposition' || st.projet || st.consultation) ? 'CONSULTATION'
             : st.en_vigueur ? 'IN EFFECT' : (g.type === 'adopte' || g.type === 'echeance') ? 'CONFIRMED' : 'TO BE CONFIRMED';
    var info = D.zoneInfo(g.zone) || {};
    g.region = info.r || '';
    g.iso = info.iso || null;
    g.ue = g.zone === 'Europe';
    g.juri = g.ue ? 'EU' : g.zoneEn;
    g.nom = g.texteEn ? g.texteEn + ' — ' + couper(g.titre, 48) : couper(g.titre, 60);
    g.court = couper(g.texteEn || g.titre, 30);
    var role = g.acteurs[0] ? g.acteurs[0].charAt(0).toUpperCase() + g.acteurs[0].slice(1)
             : (g.texteEn ? 'Activities in scope of ' + couper(g.texteEn, 28) : 'Activities in ' + g.zoneEn);
    var impact = (g.ref && client(g.ref.pourquoi_en)) ? client(g.ref.pourquoi_en).replace(/\.$/, '')
               : ({ adopte: 'new obligations adopted', echeance: 'date announced by the authority', proposition: 'draft rules in preparation' }[g.type] || 'development to assess');
    g.pourquoi = couper(role + ' → ' + impact, 95);
    g.implication = couper(impact.charAt(0).toUpperCase() + impact.slice(1), 70);
    g.dateTxt = g.prochaine ? (g.prochaine.approx ? 'Around ' : '') + dateCourte(g.prochaine.date) : 'To be confirmed';
    g.jalon = g.prochaine ? (g.prochaine.ref ? 'Applicable from' : g.type === 'echeance' ? 'Announced deadline' : 'Date cited in source') : 'No future date in sources';
    g.risque = g.amende ? 'Fine cited in source: ' + g.amende.texte
             : (g.ref && g.ref.amende_max_en) ? 'Statutory max.: ' + g.ref.amende_max_en : 'No penalty stated in sources';
    return g;
  }
  function preparer(D) {
    var P = racine.CW_SLIDES.preparer(Object.assign({}, D, { mode: 'synthese' }));
    // un même article ne fait qu'un sujet (deux points clés peuvent pointer vers la même publication)
    var vusA = {};
    var G = P.groupes.filter(function (g) { var k = g.articles[0].id; if (vusA[k]) return false; vusA[k] = 1; return true; })
      .map(function (g) { return enrichir(D, g); });
    function dp(g) { return (g.prochaine && g.prochaine.date) || '9999'; }
    G.sort(function (x, y) { return (y.score - x.score) || (dp(x) < dp(y) ? -1 : dp(x) > dp(y) ? 1 : 0); });
    var focus = G.filter(function (g) { return g.prochaine && !g.verifier; })[0] || G[0] || null;
    var enGroupe = {}; P.articles.forEach(function (a) { enGroupe[a.id] = 1; });
    var periode = (D.tous || []).filter(function (a) { return a.date >= D.du && a.date <= D.au && a.nature !== 'opinion' && !a.doublon_de && (!D.pays || !D.pays.length || D.pays.indexOf(a.zone || '') >= 0); });
    var news = periode.filter(function (a) {
      return !enGroupe[a.id] && (a.pertinence === 'elevee' || a.pertinence === 'moyenne') && a.nature !== 'rkc' && a.avis_lecteur !== 'pas_pertinent';
    }).map(function (a) {
      var s = (a.pertinence === 'elevee' ? 3 : 1) + (a.nature === 'officielle' ? 2 : 0) + (a.amende ? 2 : 0) + ((a.textes_cles || []).length ? 1 : 0);
      return { a: a, s: s };
    }).sort(function (x, y) { return (y.s - x.s) || (x.a.date < y.a.date ? 1 : -1); });
    // une actualité par thème si possible
    var vusTh = {}, choix = [];
    news.forEach(function (n) { var th = themeDe(n.a) || n.a.id; if (choix.length < 3 && !vusTh[th]) { vusTh[th] = 1; choix.push(n.a); } });
    news.forEach(function (n) { if (choix.length < 3 && choix.indexOf(n.a) < 0) choix.push(n.a); });
    // « What you may have missed » : points clés des 4 mois précédant la période, encore utiles aujourd'hui
    var dDu = new Date(D.du + 'T00:00:00Z'), debut = new Date(dDu); debut.setUTCMonth(debut.getUTCMonth() - 4);
    var veille = new Date(dDu.getTime() - 864e5), iso = function (d) { return d.toISOString().slice(0, 10); };
    var D2 = Object.assign({}, D, { du: iso(debut), au: iso(veille), mode: 'synthese' });
    var vusM = {}; G.forEach(function (g) { vusM[g.articles[0].id] = 1; });
    var M = racine.CW_SLIDES.preparer(D2).groupes.filter(function (g) { var k = g.articles[0].id; if (vusM[k]) return false; vusM[k] = 1; return true; })
      .map(function (g) { return enrichir(D2, g); })
      .filter(function (g) { return !g.verifier && (g.texte || g.officiel) && (g.prochaine || g.type === 'adopte' || g.type === 'echeance'); });
    // complément (veille plus ancienne que les points clés) : articles très pertinents sur un texte suivi, regroupés par texte et pays
    if (M.length < 5) {
      var D3 = Object.assign({}, D2, { mode: 'complet', articles: (D.tous || []).filter(function (a) { return a.pertinence === 'elevee' && (a.textes_cles || []).length; }) });
      var dejaT = {}; M.forEach(function (g) { dejaT[(g.texte || '') + '|' + g.zone] = 1; });
      racine.CW_SLIDES.preparer(D3).groupes.forEach(function (g) {
        var k = g.articles[0].id, kt = (g.texte || '') + '|' + g.zone;
        if (vusM[k] || dejaT[kt] || !g.texte) return;
        g = enrichir(D2, g);
        var enCours = g.statuts.adopte || g.statuts.en_vigueur || g.statuts.sanction;
        if (g.verifier || !g.officiel || !(g.prochaine || enCours)) return;
        vusM[k] = 1; dejaT[kt] = 1; M.push(g);
      });
    }
    M.sort(function (x, y) { return (y.score - x.score) || (dp(x) < dp(y) ? -1 : 1); });
    var det = function (g) {   // première date (détection ou publication) d'un article du sujet tombant dans la fenêtre
      var ds = []; g.articles.forEach(function (a) { [a.detecte_le, a.date].forEach(function (d) { if (d && d >= D2.du && d <= D2.au) ds.push(d); }); });
      return ds.sort()[0] || '';
    };
    M = M.filter(function (g) { g.vu = det(g); return !!g.vu; });
    var unTZ = {}; M = M.filter(function (g) { var k = (g.texte || g.articles[0].id) + '|' + g.zone; if (unTZ[k]) return false; unTZ[k] = 1; return true; });   // un seul sujet par texte et pays
    var manques = diversifier(M, 10, 2).sort(function (x, y) { return x.vu < y.vu ? -1 : 1; });
    return { G: G, top: diversifier(G, 4, 2), manques: manques, depuis: D2.du, jusqua: D2.au, nbManques: M.length, focus: focus, articles: P.articles, periode: periode, news: choix };
  }

  // au plus « max » sujets sur un même texte, pour que la vue reste variée ; complété ensuite si la liste est courte
  function diversifier(liste, n, max) {
    var cpt = {}, r = [];
    liste.forEach(function (g) { var k = g.texteEn || g.articles[0].id; if (r.length < n && (cpt[k] || 0) < max) { cpt[k] = (cpt[k] || 0) + 1; r.push(g); } });
    liste.forEach(function (g) { if (r.length < n && r.indexOf(g) < 0) r.push(g); });
    return r;
  }

  /* ------------------------------------------------------------------ cartes (TopoJSON -> formes PowerPoint) */
  var VUES = {
    EMEA: { lon: [-12, 52], lat: [-35, 66], p: 'merc' },
    NA: { lon: [-168, -52], lat: [24, 72], p: 'eq', lat0: 50 },
    ASPAC: { lon: [62, 180], lat: [-47, 52], p: 'merc' },
    LATAM: { lon: [-118, -34], lat: [-56, 32], p: 'merc' }
  };
  var RAD = Math.PI / 180;
  function projeter(v, lon, lat) {
    if (v.p === 'eq') return [lon * Math.cos(v.lat0 * RAD), -lat];
    lat = Math.max(-80, Math.min(80, lat));
    return [lon, -Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2)) / RAD];
  }
  function decoderArcs(topo) {
    var t = topo.transform;
    return topo.arcs.map(function (arc) {
      var x = 0, y = 0;
      return arc.map(function (p) { x += p[0]; y += p[1]; return t ? [x * t.scale[0] + t.translate[0], y * t.scale[1] + t.translate[1]] : [p[0], p[1]]; });
    });
  }
  function anneau(arcs, idx) {
    var pts = [];
    idx.forEach(function (i) {
      var a = i >= 0 ? arcs[i] : arcs[~i].slice().reverse();
      a.forEach(function (p, k) { if (k || !pts.length) pts.push(p); });
    });
    return pts;
  }
  function clipper(pts, w, h) {   // Sutherland–Hodgman sur le rectangle [0,w]x[0,h]
    var bords = [function (p) { return p[0] >= 0; }, function (p) { return p[0] <= w; }, function (p) { return p[1] >= 0; }, function (p) { return p[1] <= h; }];
    var inter = [
      function (a, b) { var t = (0 - a[0]) / (b[0] - a[0]); return [0, a[1] + t * (b[1] - a[1])]; },
      function (a, b) { var t = (w - a[0]) / (b[0] - a[0]); return [w, a[1] + t * (b[1] - a[1])]; },
      function (a, b) { var t = (0 - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), 0]; },
      function (a, b) { var t = (h - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), h]; }
    ];
    var out = pts;
    for (var e = 0; e < 4 && out.length; e++) {
      var inp = out; out = [];
      for (var i = 0; i < inp.length; i++) {
        var cur = inp[i], prev = inp[(i + inp.length - 1) % inp.length];
        var ci = bords[e](cur), pi = bords[e](prev);
        if (ci) { if (!pi) out.push(inter[e](prev, cur)); out.push(cur); } else if (pi) out.push(inter[e](prev, cur));
      }
    }
    return out;
  }
  function dessinerCarte(pptx, s, topo, region, box, style) {
    var v = VUES[region], arcs = decoderArcs(topo);
    var a = projeter(v, v.lon[0], v.lat[1]), b = projeter(v, v.lon[1], v.lat[0]);
    var k = Math.min(box.w / (b[0] - a[0]), box.h / (b[1] - a[1]));
    var ox = (box.w - (b[0] - a[0]) * k) / 2 - a[0] * k, oy = (box.h - (b[1] - a[1]) * k) / 2 - a[1] * k;
    var centres = {};
    var geoms = topo.objects.countries.geometries.slice().sort(function (x, y) { return (style(+x.id).z || 0) - (style(+y.id).z || 0); });
    geoms.forEach(function (g) {
      var polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
      var anneaux = [], plusGrand = null, aire = 0;
      polys.forEach(function (poly) {
        poly.forEach(function (idx) {
          var pts = anneau(arcs, idx).map(function (p) { var q = projeter(v, p[0], p[1]); return [q[0] * k + ox, q[1] * k + oy]; });
          var lon0 = anneau(arcs, idx)[0][0];
          if (region === 'ASPAC' && lon0 < -100) return;               // morceaux au-delà de l'antiméridien
          pts = clipper(pts, box.w, box.h);
          var simple = [];
          pts.forEach(function (p) { var l = simple[simple.length - 1]; if (!l || Math.abs(p[0] - l[0]) + Math.abs(p[1] - l[1]) > 0.012) simple.push(p); });
          if (simple.length < 3) return;
          anneaux.push(simple);
          var xs = simple.map(function (p) { return p[0]; }), ys = simple.map(function (p) { return p[1]; });
          var ar = (Math.max.apply(null, xs) - Math.min.apply(null, xs)) * (Math.max.apply(null, ys) - Math.min.apply(null, ys));
          if (ar > aire) { aire = ar; plusGrand = [(Math.max.apply(null, xs) + Math.min.apply(null, xs)) / 2, (Math.max.apply(null, ys) + Math.min.apply(null, ys)) / 2]; }
        });
      });
      if (!anneaux.length) return;
      var tous = [].concat.apply([], anneaux);
      var x0 = Math.min.apply(null, tous.map(function (p) { return p[0]; })), y0 = Math.min.apply(null, tous.map(function (p) { return p[1]; }));
      var x1 = Math.max.apply(null, tous.map(function (p) { return p[0]; })), y1 = Math.max.apply(null, tous.map(function (p) { return p[1]; }));
      if (x1 - x0 < 0.02 && y1 - y0 < 0.02) return;
      var points = [];
      anneaux.forEach(function (r) {
        r.forEach(function (p, i) { var o = { x: p[0] - x0, y: p[1] - y0 }; if (!i) o.moveTo = true; points.push(o); });
        points.push({ close: true });
      });
      var st = style(+g.id);
      s.addShape('custGeom', { x: box.x + x0, y: box.y + y0, w: Math.max(x1 - x0, 0.01), h: Math.max(y1 - y0, 0.01), points: points,
        objectName: (g.properties || {}).name || String(g.id), fill: { color: st.fill }, line: { color: st.line || C.wh, width: 0.5 } });
      if (plusGrand) centres[+g.id] = { x: box.x + plusGrand[0], y: box.y + plusGrand[1] };
    });
    return centres;
  }

  /* ------------------------------------------------------------------ construction */
  function construire(PptxGenJS, IMG, D) {
    var P = preparer(D), G = P.G, focus = P.focus;
    var pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.title = 'Cyber regulatory watch — Executive briefing';
    pptx.company = 'Wavestone'; pptx.author = 'Wavestone';
    pptx.theme = { headFontFace: F, bodyFontFace: F };
    pptx.defineSlideMaster({ title: 'CONTENT', background: { color: C.wh },
      objects: [{ image: { data: IMG.logo_violet, x: MX, y: 7.0, w: 1.6, h: 0.219 } }],
      slideNumber: { x: W - MX - 0.6, y: 6.96, w: 0.6, h: 0.3, fontFace: F, fontSize: PT.cap, color: C.db, align: 'right', margin: 0 } });

    // texte tenu dans sa boîte : PowerPoint n'applique l'ajustement automatique qu'après une modification, donc on coupe à la capacité
    function capacite(w, h, pt, gras) { var cpl = Math.floor(w * 72 / (pt * (gras ? 0.6 : 0.56))), l = Math.max(1, Math.floor(h * 72 / (pt * 1.22))); return { cpl: cpl, l: l, n: Math.floor(cpl * l * 0.9) }; }
    function T(s, text, o) {
      var b = { fontFace: F, margin: 0, valign: 'top', color: C.ink }; for (var k in o) b[k] = o[k];
      if (b.fit === 'shrink') { delete b.fit; if (typeof text === 'string') text = couper(text, capacite(b.w, b.h, b.fontSize || 12, b.bold).n); }
      s.addText(text, b);
    }
    function contenu(kicker, titre) {
      var s = pptx.addSlide({ masterName: 'CONTENT' });
      T(s, kicker, { x: MX, y: 0.458, w: CW, h: 0.25, fontSize: PT.kicker, bold: true, color: C.db });
      T(s, couper(titre, 58), { x: MX, y: 0.74, w: CW, h: 0.55, fontSize: PT.title, color: C.vb });   // une ligne
      return s;
    }
    function carte(s, x, y, w, h, fill, line) {
      s.addShape('rect', { x: x, y: y, w: w, h: h, fill: { color: fill || C.wh }, line: { color: line || C.v100, width: 0.75 },
        shadow: { type: 'outer', color: C.db, opacity: 0.14, blur: 8, offset: 2, angle: 90 } });
    }
    function panneau(s, x, y, w, h, fill) { s.addShape('rect', { x: x, y: y, w: w, h: h, fill: { color: fill }, line: { color: fill, width: 0 } }); }
    function tuile(s, icone, x, y, taille, fill, transp) {
      var t = { lg: [0.604, 0.292], md: [0.5, 0.25], sm: [0.458, 0.208] }[taille || 'md'];
      var f = { color: fill || C.tblue }; if (transp) f.transparency = transp;
      s.addShape('rect', { x: x, y: y, w: t[0], h: t[0], fill: f, line: { color: fill || C.tblue, width: 0, transparency: 100 } });
      if (IMG[icone]) s.addImage({ data: IMG[icone], x: x + (t[0] - t[1]) / 2, y: y + (t[0] - t[1]) / 2, w: t[1], h: t[1] });
    }
    function entete(s, icone, titre, x, y, w) {
      tuile(s, icone, x, y, 'sm');
      T(s, titre, { x: x + 0.58, y: y, w: w - 0.58, h: 0.458, fontSize: PT.card, bold: true, color: C.db, valign: 'middle' });
    }
    function bw(t) { return 0.2 + t.length * 0.072; }
    function pastille(s, t, x, y, w) {
      var b = BADGE[t] || BADGE['TO BE CONFIRMED']; w = w || bw(t);
      s.addText(t, { x: x, y: y, w: w, h: 0.26, shape: 'rect', fill: { color: b[0] }, line: { color: b[2] || b[0], width: 0.75 },
        fontFace: F, fontSize: PT.badge, bold: true, color: b[1], align: 'center', valign: 'middle', margin: 0, charSpacing: 0.4 });
      return w;
    }
    function marqueur(s, n, x, y, fill, color) {
      s.addText(n, { x: x, y: y, w: 0.3, h: 0.3, shape: 'rect', fill: { color: fill }, line: { color: fill === C.gr ? C.db : fill, width: 0.75 },
        fontFace: F, fontSize: PT.cap, bold: true, color: color, align: 'center', valign: 'middle', margin: 0 });
    }
    function puces(items, o) {
      return items.map(function (t, i) { var r = { bullet: { indent: 11 }, breakLine: i < items.length - 1 }; for (var k in o) r[k] = o[k]; return { text: t, options: r }; });
    }
    function bandeau(s, libelle, texte) {
      panneau(s, MX, 6.05, CW, 0.62, C.vb);
      T(s, [{ text: libelle + '  ', options: { bold: true, color: C.gr } }, { text: texte, options: { color: C.wh } }],
        { x: MX + PAD, y: 6.05, w: CW - 2 * PAD, h: 0.62, fontSize: 12.5, valign: 'middle' });
    }
    function chevron(s, x, y) { s.addShape('chevron', { x: x, y: y, w: 0.2, h: 0.3, fill: { color: C.vb }, line: { color: C.vb, width: 0 } }); }
    function ligneSource(s, lib, t) {
      T(s, [{ text: lib + ' ', options: { bold: true, color: C.db } }, { text: t }], { x: MX, y: 6.62, w: CW, h: 0.22, fontSize: PT.cap });
    }
    function intercalaire(fond, num, kicker, titre, lead, lignes) {
      var s = pptx.addSlide(); s.background = { data: IMG[fond] };
      var X = 0.833;
      T(s, num, { x: X, y: 0.3, w: 3, h: 1.05, fontSize: 80, color: C.wh, transparency: 68, lineSpacingMultiple: 0.82 });
      T(s, kicker, { x: X, y: 1.3, w: 6.8, h: 0.3, fontSize: 12, bold: true, color: C.gr });
      T(s, titre, { x: X, y: 1.62, w: 6.9, h: 0.6, fontSize: 36, color: C.wh });
      T(s, lead, { x: X, y: 2.25, w: 6.2, h: 0.6, fontSize: 14.25, color: C.wh });
      lignes.forEach(function (l, i) {
        var y = 5.25 + i * 0.62;
        tuile(s, l[0], X, y, 'sm', C.wh, 82);
        T(s, [{ text: l[1] + '  ', options: { bold: true } }, { text: l[2] }], { x: X + 0.6, y: y, w: 2.2, h: 0.458, fontSize: PT.sm, color: C.wh, valign: 'middle' });
      });
      s.addImage({ data: IMG.logo_white, x: X, y: 6.75, w: 1.6, h: 0.219 });
    }

    var periode = dateLongue(D.du) + ' to ' + dateLongue(D.au);
    var periodeC = dateCourte(D.du) + ' to ' + dateCourte(D.au);
    var zones = {}; G.forEach(function (g) { zones[g.zone] = 1; });
    var nbZones = Object.keys(zones).length;

    /* Couverture */
    var s = pptx.addSlide(); s.background = { data: IMG.cover };
    T(s, 'CISO and Compliance — Cyber regulatory watch', { x: 0.833, y: 0.75, w: 10, h: 0.3, fontSize: 12, bold: true, color: C.gr });
    T(s, [{ text: 'Regulatory developments', options: { breakLine: true } }, { text: 'requiring ' }, { text: 'attention', options: { color: C.gr } }],
      { x: 0.833, y: 1.15, w: 11, h: 1.75, fontSize: 52, color: C.wh, lineSpacingMultiple: 0.92 });
    T(s, pluriel(G.length, 'key point') + ' detected from ' + periode + ' across ' + pluriel(nbZones, 'jurisdiction') + '.',
      { x: 0.833, y: 3.05, w: 8.6, h: 0.75, fontSize: 17, color: C.wh });
    var panneaux = [['w_world', pluriel(G.length, 'key point') + ', ' + pluriel(nbZones, 'jurisdiction'), couper(Object.keys(zones).map(function (z) { return z === 'Europe' ? 'EU' : D.zoneEn(z); }).join(', '), 60) || 'No key point in the period']];
    if (focus && focus.prochaine) panneaux.push(['w_calendar', dateLongue(focus.prochaine.date), couper(focus.nom + ' — ' + focus.jalon.toLowerCase(), 70)]);
    panneaux.forEach(function (p, i) {
      var x = 0.833 + i * (3.54 + 0.21), y = 4.05;
      s.addShape('rect', { x: x, y: y, w: 3.54, h: 1.9, fill: { color: C.wh, transparency: 88 }, line: { color: C.wh, width: 0.75, transparency: 70 } });
      tuile(s, p[0], x + 0.26, y + 0.24, 'lg', C.wh, 82);
      T(s, p[1], { x: x + 0.26, y: y + 0.98, w: 3.02, h: 0.32, fontSize: PT.card, bold: true, color: C.wh });
      T(s, p[2], { x: x + 0.26, y: y + 1.3, w: 3.02, h: 0.5, fontSize: PT.sm, color: C.wh });
    });
    s.addText('Edition of ' + dateLongue(D.genere), { x: W - 0.833 - 2.4 - 0.2 - 1.9, y: 6.5, w: 2.4, h: 0.32, shape: 'rect', fill: { color: C.gr },
      fontFace: F, fontSize: PT.cap, bold: true, color: C.db, align: 'center', valign: 'middle', margin: 0 });
    s.addText('Executive briefing', { x: W - 0.833 - 1.9, y: 6.5, w: 1.9, h: 0.32, shape: 'rect', fill: { color: C.wh, transparency: 85 },
      line: { color: C.wh, width: 0.75, transparency: 60 }, fontFace: F, fontSize: PT.cap, bold: true, color: C.wh, align: 'center', valign: 'middle', margin: 0 });
    s.addImage({ data: IMG.logo_white, x: 0.833, y: 6.55, w: 1.75, h: 0.239 });

    /* Agenda — trois parties, chacune illustrée par la photo de son intercalaire */
    var parts = [];
    if (focus) parts.push(['Focus regulation', focus.court, 'ag_1']);
    parts.push(['Regional view', 'Four regions', 'ag_2']);
    parts.push(['Wider signals', 'News and trends', 'ag_3']);
    if (P.manques.length) parts.push(['What you may have missed', 'Last four months', 'ag_4']);
    s = pptx.addSlide({ masterName: 'CONTENT' });
    T(s, 'Agenda', { x: MX, y: 0.74, w: CW, h: 0.55, fontSize: PT.title, color: C.vb });
    var aw3 = (CW - (parts.length - 1) * GAP) / parts.length, ay = 1.6, ah = 4.9, ph = parts.length > 3 ? 2.6 : 3.1;
    parts.forEach(function (pt, i) {
      var x = MX + i * (aw3 + GAP);
      carte(s, x, ay, aw3, ah);
      s.addImage({ data: IMG[pt[2]], x: x + 0.01, y: ay + 0.01, w: aw3 - 0.02, h: ph, sizing: { type: 'cover', w: aw3 - 0.02, h: ph } });
      s.addText(('0' + (i + 1)).slice(-2), { x: x + PAD, y: ay + ph - 0.45, w: 0.9, h: 0.9, shape: 'rect', fill: { color: C.vb },
        fontFace: F, fontSize: 30, color: C.wh, align: 'center', valign: 'middle', margin: 0 });
      T(s, pt[0], { x: x + PAD, y: ay + ph + 0.65, w: aw3 - 2 * PAD, h: 0.75, fontSize: parts.length > 3 ? 20 : 22, color: C.vb });
      T(s, pt[1], { x: x + PAD, y: ay + ph + (parts.length > 3 && pt[0].length > 18 ? 1.45 : 1.15), w: aw3 - 2 * PAD, h: 0.3, fontSize: PT.card, bold: true, color: C.db, fit: 'shrink' });
    });

    /* Slide 0 — périmètre */
    var pertinents = P.periode.filter(function (a) { return a.pertinence === 'elevee' || a.pertinence === 'moyenne'; });
    var lies = G.filter(function (g) { return g.texte; }), dates = G.filter(function (g) { return g.prochaine; });
    var nbDates = 0; G.forEach(function (g) { nbDates += g.dates.filter(function (d) { return !d.publication && !d.approx; }).length; });
    var sourcesKP = {}; P.articles.forEach(function (a) { if (a.source) sourcesKP[a.source] = 1; });
    s = contenu('Watch perimeter — ' + periodeC, pluriel(P.periode.length, 'publication') + ' screened, ' + pluriel(G.length, 'key point') + ' retained');
    var kw = (CW - 3 * GAP) / 4;
    [[P.periode.length, 'Publications screened', 'collected over the period', 'i_search', C.tblue],
     [G.length, 'Key points retained', 'from ' + pluriel(Object.keys(sourcesKP).length, 'source'), 'i_list', C.tgreen],
     [nbZones, 'Jurisdictions', couper(Object.keys(zones).map(function (z) { return z === 'Europe' ? 'EU' : D.zoneEn(z); }).join(', '), 30) || '—', 'i_world', C.tgreen],
     [nbDates, 'Regulatory dates', 'cited in the key points', 'i_calendar', C.tblue]].forEach(function (k, i) {
      var x = MX + i * (kw + GAP);
      carte(s, x, 1.55, kw, 1.2);
      tuile(s, k[3], x + kw - PAD - 0.5, 1.75, 'md', k[4]);
      T(s, String(k[0]), { x: x + PAD, y: 1.65, w: 1.6, h: 0.65, fontSize: PT.stat, color: C.vb });
      T(s, [{ text: k[1], options: { bold: true, color: C.db, breakLine: true } }, { text: k[2], options: { fontSize: 11 } }], { x: x + PAD, y: 2.27, w: kw - 2 * PAD, h: 0.45, fontSize: PT.sm });
    });
    T(s, 'Selection process', { x: MX, y: 3.0, w: 5, h: 0.28, fontSize: PT.card, bold: true, color: C.db });
    var etapes = [[P.periode.length, 'Publications screened', ['Official, press and law-firm sources', 'Collected every week']],
                  [pertinents.length, 'Rated relevant', ['Fixed rules on topic and source', 'Experts’ opinions excluded']],
                  [G.length, 'Key points retained', ['New texts, drafts and deadlines', pluriel(lies.length, 'linked to a tracked text', 'linked to tracked texts')]],
                  [dates.length, 'With an upcoming date', dates.slice(0, 2).map(function (g) { return couper(g.court, 18) + ': ' + dateCourte(g.prochaine.date); })]];
    var sw = (CW - 3 * 0.3) / 4;
    etapes.forEach(function (e, i) {
      var x = MX + i * (sw + 0.3), der = i === 3;
      carte(s, x, 3.35, sw, 1.5, der ? C.vb : i === 2 ? C.surf : C.wh, der ? C.vb : C.v100);
      T(s, String(e[0]), { x: x + PAD, y: 3.45, w: 1.0, h: 0.62, fontSize: 34, color: der ? C.gr : C.vb });
      T(s, e[1], { x: x + PAD + 0.95, y: 3.51, w: sw - 2 * PAD - 0.95, h: 0.5, fontSize: PT.sm, bold: true, color: der ? C.wh : C.db, valign: 'middle' });
      if (e[2].length) T(s, puces(e[2]), { x: x + PAD, y: 4.17, w: sw - 2 * PAD, h: 0.6, fontSize: 11, color: der ? C.wh : C.ink });
      if (i < 3) chevron(s, x + sw + 0.05, 3.95);
    });
    var themes = {};
    P.articles.forEach(function (a) { (a.themes || []).forEach(function (t) { if (THEMES_EXCLUS.indexOf(t) < 0) themes[t] = (themes[t] || 0) + 1; }); });
    var doms = Object.keys(themes).sort(function (a, b) { return themes[b] - themes[a]; }).map(D.themeEn).filter(Boolean).slice(0, 3);
    if (!doms.length) doms = lies.map(function (g) { return g.texteEn; }).filter(function (x, i, l) { return x && l.indexOf(x) === i; }).slice(0, 4);
    panneau(s, MX, 5.1, 7.6, 1.4, C.surf);
    T(s, 'Regulatory domains covered', { x: MX + PAD, y: 5.25, w: 4, h: 0.26, fontSize: PT.sm, bold: true, color: C.db });
    var px = MX + PAD, fin = MX + 7.6 - PAD;
    doms.forEach(function (t) {
      t = couper(t.replace(/\s*\(.*$/, '').replace(/ and .*$/, ''), 28); var w = 0.35 + t.length * 0.072;
      if (px + w > fin) return;                       // une pastille qui ne tient pas entière n'est pas affichée
      s.addText(t, { x: px, y: 5.6, w: w, h: 0.34, shape: 'rect', fill: { color: C.wh }, line: { color: C.v100, width: 0.75 },
        fontFace: F, fontSize: 10, color: C.vb, bold: true, align: 'center', valign: 'middle', margin: 0 });
      px += w + 0.12;
    });
    T(s, 'Calendar keeps entry into force, application and compliance deadlines only; consultation dates are excluded. Consultation and guidance are never presented as binding law.',
      { x: MX + PAD, y: 6.05, w: 7.6 - 2 * PAD, h: 0.4, fontSize: 11 });
    var rx = MX + 7.6 + GAP, rw = W - MX - rx;
    carte(s, rx, 5.1, rw, 1.4);
    T(s, 'Status legend', { x: rx + PAD, y: 5.25, w: 3, h: 0.26, fontSize: PT.sm, bold: true, color: C.db });
    [['CONFIRMED', 'Adopted, in effect or announced'], ['TO BE CONFIRMED', 'Applicability to confirm'], ['CONSULTATION', 'Draft, guidance or watch']].forEach(function (b, i) {
      var y = 5.6 + i * 0.29;
      pastille(s, b[0], rx + PAD, y, 1.45);
      T(s, b[1], { x: rx + PAD + 1.58, y: y, w: rw - 2 * PAD - 1.58, h: 0.26, fontSize: 11, valign: 'middle' });
    });

    /* Slide 1 — résumé exécutif */
    var top = P.top;
    s = contenu('Executive summary — Developments requiring attention',
      top.length ? (top[0].priorite === 'MODERATE' ? 'No development reaches a high priority this period'
        : couper(top[0].court, 26) + ' leads the executive agenda') : 'No key point detected over the period');
    if (!top.length) {
      T(s, 'No key point was detected between ' + periode + '.', { x: MX, y: 1.8, w: CW, h: 0.5, fontSize: 16 });
    } else {
      [[0.2, 2.9, '01  Regulation'], [3.35, 3.7, '02  Why it matters'], [7.25, 1.85, '03  Key date'], [9.35, 1.75, '04  Risk / penalty'], [11.25, 0.85, '05  Priority']]
        .forEach(function (c) { T(s, c[2], { x: MX + c[0], y: 1.5, w: c[1], h: 0.24, fontSize: PT.cap, bold: true, color: C.db }); });
      var ch = 0.92;
      top.forEach(function (g, i) {
        var y = 1.82 + i * (ch + 0.14);
        carte(s, MX, y, CW, ch);
        [3.2, 7.1, 9.2, 11.1].forEach(function (dx) { s.addShape('line', { x: MX + dx, y: y + 0.14, w: 0, h: ch - 0.28, line: { color: C.v100, width: 0.75 } }); });
        tuile(s, g.texte ? (/eidas|identit/i.test(g.texte) ? 'i_shield' : /ai act|ia\b/i.test(g.texte) ? 'i_robot' : 'i_gavel') : 'i_gavel', MX + 0.2, y + 0.23, 'sm');
        T(s, couper((g.ue ? '' : g.juri + ' — ') + g.court, 26), { x: MX + 0.78, y: y + 0.13, w: 2.35, h: 0.3, fontSize: PT.sm, bold: true, color: C.db });
        pastille(s, g.statut, MX + 0.78, y + 0.52);
        T(s, [{ text: couper(g.titre, 52), options: { bold: true, color: C.db, fontSize: 11, breakLine: true } }, { text: couper(g.pourquoi, 88) }],
          { x: MX + 3.35, y: y + 0.1, w: 3.65, h: ch - 0.2, fontSize: 11, valign: 'middle' });
        T(s, [{ text: g.dateTxt, options: { color: C.vb, fontSize: g.prochaine ? PT.h2 : PT.card, breakLine: true } }, { text: g.jalon, options: { fontSize: 11, color: C.db } }],
          { x: MX + 7.25, y: y + 0.12, w: 1.85, h: ch - 0.24, valign: 'middle' });
        T(s, g.risque, { x: MX + 9.35, y: y + 0.14, w: 1.7, h: ch - 0.28, fontSize: 11, valign: 'middle' });
        pastille(s, g.priorite, MX + 11.25, y + (ch - 0.26) / 2, 0.85);
      });
      var suivis = G.filter(function (g) { return g.niveau === 'MONITOR'; }).length;
      bandeau(s, 'Management implication', 'Confirm whether ' + top[0].court + ' applies to the company' +
        (top[0].prochaine ? ' before ' + dateCourte(top[0].prochaine.date) : '') + '; ' + pluriel(suivis, 'other key point') + ' remain' + (suivis > 1 ? '' : 's') + ' monitoring items.');
    }

    /* Slide masquée (usage interne) : détail du score de priorité de chaque sujet */
    var RAPPEL = 'Scoring rules: tracked text +3; reference rates the text highly relevant +3 (listed +1); text adopted or announced deadline +3 (draft +1); ' +
      'official source +2; upcoming date ≤ 90 days +3 (≤ 1 year +2, later +1); penalty stated +1; EU level +1; flagged “to verify” by the watch −3. ' +
      'Priority: HIGH from 9 points. Focus: highest score with an upcoming date and an official source; ties go to the nearest date. Dates are counted from the generation day.';
    if (G.length) {
      var lignes = G.slice(0, 14), pages = [];
      for (var pi = 0; pi < lignes.length; pi += 7) pages.push(lignes.slice(pi, pi + 7));
      pages.forEach(function (bloc, pi) {
        var sm = contenu('Internal — hidden slide, not shown in presentation mode', 'Priority scoring' + (pages.length > 1 ? ' (' + (pi + 1) + '/' + pages.length + ')' : ''));
        sm.hidden = true;
        var hdr = ['Subject', 'Score', 'Points obtained', 'Priority'].map(function (t) {
          return { text: t, options: { bold: true, color: C.wh, fill: { color: C.vb } } };
        });
        var rows = bloc.map(function (g, i) {
          var f = { color: i % 2 ? C.wh : C.surf };
          return [{ text: couper((g.ue ? 'EU' : g.juri) + ' — ' + g.nom, 70), options: { fill: f, bold: true, color: C.db } },
                  { text: String(g.score), options: { fill: f, align: 'center', bold: true, color: C.vb, fontSize: 14 } },
                  { text: g.detailCourt, options: { fill: f } },
                  { text: g.priorite + (focus === g ? '\nFocus' : ''), options: { fill: f, align: 'center', bold: true, color: focus === g ? C.vb : C.db } }];
        });
        sm.addTable([hdr].concat(rows), { x: MX, y: 1.55, w: CW, colW: [3.6, 0.8, 6.3, 1.51], fontFace: F, fontSize: 10.5, color: C.ink, valign: 'middle',
          border: { type: 'solid', pt: 0.75, color: C.wh }, margin: [0.05, 0.08, 0.05, 0.08], rowH: 0.55, autoPage: false });
        T(sm, RAPPEL, { x: MX, y: 6.0, w: CW, h: 0.62, fontSize: 10, color: C.db });
        if (G.length > 14 && pi === pages.length - 1) T(sm, (G.length - 14) + ' lower-scored key points not listed.', { x: MX, y: 6.62, w: CW, h: 0.22, fontSize: 10, italic: true, color: C.db });
      });
    }

    /* Focus (intercalaire + slides 2 et 3) */
    if (focus) {
      var app = focus.ref && focus.ref.pertinence === 'elevee' ? 'POTENTIALLY APPLICABLE' : 'TO BE CONFIRMED';
      intercalaire('div_focus', '01', 'Part 01 — Focus regulation', focus.court,
        'The key point of the period with the strongest combination of priority, maturity and date proximity.',
        [['w_calendar', focus.prochaine ? dateCourte(focus.prochaine.date) : 'Date', focus.prochaine ? 'next date' : 'to be confirmed'], ['w_scale', focus.juri, couper(focus.statut.toLowerCase(), 16)]]);

      s = contenu('Focus — ' + couper(focus.nom, 90), couper(focus.court, 24) + ': applicability still to be confirmed');
      var b4 = (8.4 - 3 * 0.3) / 4, y0 = 1.6, h0 = 3.85;
      var role = focus.acteurs.length ? ['Possible role: ' + focus.acteurs.slice(0, 2).join(', '), 'Company profile not in the watch data'] : ['Role not documented in the watch data', 'Company activities to be mapped'];
      var blocs = [
        ['i_robot', '01', 'Company role', role, 'TO BE CONFIRMED', false],
        ['w_scale', '02', 'Scope criterion', [(focus.ue ? 'EU-wide text' : 'Activity in ' + focus.zoneEn), focus.texteEn ? 'In scope of ' + couper(focus.texteEn, 40) : couper(focus.titre, 60)], null, true],
        ['i_list', '03', 'Resulting requirement', [couper(focus.etapeEn + (focus.ref && focus.ref.resume_en ? ': ' + focus.ref.resume_en : ''), 90), focus.prochaine ? 'Key date: ' + dateCourte(focus.prochaine.date) : 'No future date in sources'],
          focus.statut === 'CONFIRMED' || focus.statut === 'IN EFFECT' ? 'BINDING LAW' : focus.statut, false],
        ['i_bank', '04', 'Impacted functions', ['CISO and Compliance to steer the assessment', focus.acteurs.length ? 'Teams acting as ' + couper(focus.acteurs[0], 40) : 'Business owners of activities in scope'], 'TO BE CONFIRMED', false]
      ];
      blocs.forEach(function (b, i) {
        var x = MX + i * (b4 + 0.3), em = b[5];
        carte(s, x, y0, b4, h0, em ? C.vb : C.wh, em ? C.vb : C.v100);
        tuile(s, b[0], x + 0.2, y0 + 0.2, 'sm', em ? C.wh : C.tblue, em ? 82 : 0);
        T(s, b[1], { x: x + b4 - 0.8, y: y0 + 0.2, w: 0.6, h: 0.45, fontSize: 22, color: em ? C.gr : C.vb, align: 'right' });
        T(s, b[2], { x: x + 0.2, y: y0 + 0.8, w: b4 - 0.4, h: 0.5, fontSize: PT.card, bold: true, color: em ? C.wh : C.db });
        T(s, puces(b[3], { paraSpaceAfter: 6 }), { x: x + 0.2, y: y0 + 1.35, w: b4 - 0.4, h: 1.85, fontSize: PT.sm, color: em ? C.wh : C.ink });
        if (b[4]) pastille(s, b[4], x + 0.2, y0 + h0 - 0.45);
        if (em) T(s, 'Legal link between the company and the requirement', { x: x + 0.2, y: y0 + h0 - 0.62, w: b4 - 0.4, h: 0.45, fontSize: PT.cap, italic: true, color: C.wh });
        if (i < 3) chevron(s, x + b4 + 0.05, y0 + h0 / 2 - 0.15);
      });
      T(s, 'Each link must hold for the requirement to apply: a missing link means it does not apply.', { x: MX, y: y0 + h0 + 0.18, w: 8.4, h: 0.4, fontSize: PT.sm, color: C.db });
      var ax = MX + 8.4 + GAP + 0.05, aw = W - MX - ax;
      carte(s, ax, 1.6, aw, 4.85);
      T(s, 'APPLICABILITY', { x: ax + PAD, y: 1.8, w: aw - 2 * PAD, h: 0.25, fontSize: PT.kicker, bold: true, color: C.db, charSpacing: 1 });
      s.addText(app, { x: ax + PAD, y: 2.12, w: aw - 2 * PAD, h: 0.55, shape: 'rect', fill: { color: app === 'TO BE CONFIRMED' ? C.gr : C.tblue },
        fontFace: F, fontSize: 15, bold: true, color: app === 'TO BE CONFIRMED' ? C.db : C.vb, align: 'center', valign: 'middle', margin: 0 });
      var etabli = [focus.etapeEn + ' (' + focus.juri + ')'];
      if (focus.prochaine) etabli.push(focus.jalon + ': ' + dateCourte(focus.prochaine.date));
      if (focus.ref && focus.ref.pertinence === 'elevee') etabli.push('Reference rates the text highly relevant');
      else if (focus.officiel) etabli.push('Published by an official source');
      var confirmer = ['Whether the company is among ' + (focus.acteurs[0] ? couper(focus.acteurs[0], 45) : 'the entities in scope'),
                       'Whether its activities ' + (focus.ue ? 'in the EU' : 'in ' + focus.zoneEn) + ' are covered'];
      entete(s, 'i_search', 'What is established', ax + PAD, 2.9, aw - 2 * PAD);
      T(s, puces(etabli.slice(0, 3), { paraSpaceAfter: 4 }), { x: ax + PAD, y: 3.45, w: aw - 2 * PAD, h: 1.3, fontSize: PT.sm });
      entete(s, 'i_alert', 'What must be confirmed', ax + PAD, 4.85, aw - 2 * PAD);
      T(s, puces(confirmer.slice(0, 3), { paraSpaceAfter: 4 }), { x: ax + PAD, y: 5.4, w: aw - 2 * PAD, h: 0.95, fontSize: PT.sm });
      var a0 = focus.articles[0];
      ligneSource(s, 'Source:', couper((a0.source || '') + ', ' + dateCourte(a0.date) + ' — ' + titreEn(a0), 150));

      /* Slide 3 — calendrier, risques, position */
      s = contenu('Focus — ' + focus.court + ': calendar, risks and regulatory position',
        focus.prochaine ? couper(focus.court, 30) + ': next milestone on ' + dateCourte(focus.prochaine.date) : couper(focus.court, 30) + ': no future milestone stated yet');
      var jal = [{ date: a0.date, texte: 'Publication detected by the watch', passe: true }];
      focus.dates.forEach(function (d) { if (!d.publication && jal.length < 5 && d.date !== a0.date) jal.push({ date: d.date, texte: d.ref ? 'Applicable from this date' : (focus.type === 'echeance' ? 'Announced deadline' : 'Date cited in source'), passe: d.date < D.genere, approx: d.approx }); });
      jal.sort(function (x, y) { return x.date < y.date ? -1 : 1; });
      var lx0 = MX + 0.4, lx1 = W - MX - 0.4, ly = 2.42, pas = (lx1 - lx0) / Math.max(jal.length, 2);
      s.addShape('line', { x: lx0, y: ly, w: lx1 - lx0, h: 0, line: { color: C.vb, width: 1.5 } });
      jal.forEach(function (j, i) {
        var cx = lx0 + pas * (i + 0.5), der = i === jal.length - 1 && !j.passe;
        var f = j.passe ? C.tblue : der ? C.gr : C.vb, l = j.passe ? C.v200 : der ? C.db : C.vb;
        s.addShape('rect', { x: cx - 0.08, y: ly - 0.08, w: 0.16, h: 0.16, fill: { color: f }, line: { color: l, width: 1 } });
        T(s, (j.approx ? '~' : '') + dateCourte(j.date), { x: cx - 1.3, y: ly - 0.72, w: 2.6, h: 0.42, fontSize: PT.h2, color: j.passe ? C.db : C.vb, align: 'center', valign: 'bottom' });
        T(s, j.texte, { x: cx - 1.3, y: ly + 0.22, w: 2.6, h: 0.55, fontSize: 11, align: 'center' });
      });
      var cy = 3.15, chh = 2.75, cw3 = (CW - 2 * GAP) / 3;
      var actions = [['Map', ' activities in scope of ' + couper(focus.court, 26)], ['Assess', ' whether the company is concerned']];
      if (focus.prochaine) actions.push(['Prepare', ' for ' + dateCourte(focus.prochaine.date)]);
      actions.push(focus.statut === 'CONSULTATION' || focus.statut === 'GUIDANCE' ? ['Monitor', ' the next steps of the text'] : ['Document', ' the assessment and its owner']);
      var x3 = MX; carte(s, x3, cy, cw3, chh); entete(s, 'i_list', 'What the company needs to do', x3 + PAD, cy + 0.18, cw3 - 2 * PAD);
      T(s, [].concat.apply([], actions.map(function (a, i) { return [{ text: a[0], options: { bold: true, color: C.vb } }, { text: a[1], options: { breakLine: i < actions.length - 1, paraSpaceAfter: 5 } }]; })),
        { x: x3 + PAD, y: cy + 0.78, w: cw3 - 2 * PAD, h: chh - 0.9, fontSize: PT.sm });
      var risques = [];
      if (focus.statut === 'CONFIRMED' || focus.statut === 'IN EFFECT' || focus.type === 'echeance') risques.push(['Compliance', (focus.prochaine ? 'Deadline on ' + dateCourte(focus.prochaine.date) : 'Obligation announced') + ', if in scope']);
      if (focus.amende || (focus.ref && focus.ref.amende_max_en)) risques.push(['Financial', focus.risque]);
      if (focus.statut === 'CONSULTATION' || focus.statut === 'GUIDANCE' || !focus.prochaine) risques.push(['Timing', 'Text not final or date not stated']);
      x3 += cw3 + GAP; carte(s, x3, cy, cw3, chh); entete(s, 'i_alert', 'Risk', x3 + PAD, cy + 0.18, cw3 - 2 * PAD);
      T(s, [].concat.apply([], risques.slice(0, 2).map(function (r) { return [{ text: r[0], options: { bold: true, color: C.vb, breakLine: true } }, { text: r[1], options: { breakLine: true, paraSpaceAfter: 6 } }]; }))
        .concat([{ text: 'Likelihood and severity not assessed in the watch data.', options: { fontSize: PT.cap, italic: true, color: C.db } }]),
        { x: x3 + PAD, y: cy + 0.78, w: cw3 - 2 * PAD, h: chh - 0.9, fontSize: PT.sm });
      var position = focus.statut === 'CONSULTATION' || focus.statut === 'GUIDANCE';
      x3 += cw3 + GAP; carte(s, x3, cy, cw3, chh); entete(s, 'i_gavel', position ? 'Regulatory position' : 'Penalties', x3 + PAD, cy + 0.18, cw3 - 2 * PAD - 1.0);
      pastille(s, position ? 'GUIDANCE' : 'BINDING LAW', x3 + cw3 - PAD - 1.0, cy + 0.28, 1.0);
      var src = (focus.articles.filter(function (a) { return a.nature === 'officielle'; })[0] || a0).source || 'Not stated';
      var lignesPos = position
        ? [['Authority', couper(src, 34)], ['Type', focus.etapeEn], ['Position', couper(focus.titre, 44)], ['Implication', 'Assess before the text is final']]
        : [['Penalty', couper(focus.risque, 60)], ['Authority', couper((focus.ref && focus.ref.autorite_en) || src, 34)], ['Applies to', couper(focus.acteurs[0] || 'Entities in scope (to confirm)', 40)]];
      T(s, [].concat.apply([], lignesPos.map(function (l) { return [{ text: l[0] + '  ', options: { bold: true, color: C.db } }, { text: l[1], options: { breakLine: true, paraSpaceAfter: 4 } }]; })),
        { x: x3 + PAD, y: cy + 0.78, w: cw3 - 2 * PAD, h: chh - 0.9, fontSize: PT.sm });
      bandeau(s, 'Decision / next step', 'Confirm ' + (focus.prochaine ? 'before ' + dateCourte(focus.prochaine.date) + ' ' : '') + 'whether ' + focus.court + ' applies to the company and assign an owner for the assessment.');
    }

    /* Régions (intercalaire + 4 slides) */
    var REGS = [['EMEA', 'EMEA', 'EMEA'], ['NA', 'North America (US and Canada)', 'North America'], ['ASPAC', 'APAC', 'APAC'], ['LATAM', 'LATAM', 'LATAM']];
    var parReg = {}; REGS.forEach(function (r) { parReg[r[0]] = diversifier(G.filter(function (g) { return g.region === r[0]; }), 4, 2); });
    intercalaire('div_region', focus ? '02' : '01', 'Part ' + (focus ? '02' : '01') + ' — Regional view', 'Developments by region',
      'Up to four key points per region, ranked by the same rules; regions without signal stay intentionally sparse.',
      [['w_world', 'EMEA', pluriel(parReg.EMEA.length, 'item')], ['w_world', 'Others', pluriel(parReg.NA.length + parReg.ASPAC.length + parReg.LATAM.length, 'item')]]);
    var MAP = { x: MX, y: 1.55, w: 4.75, h: 4.05 };
    var PHOTO = { NA: 'ph_na', ASPAC: 'ph_apac', LATAM: 'ph_latam', EMEA: 'ph_news' };
    REGS.forEach(function (r) {
      var items = parReg[r[0]];
      var nat = items.filter(function (g) { return !g.ue; }), eu = items.length - nat.length;
      s = contenu('Highly relevant developments by region — ' + r[1],
        items.length ? r[2] + ': ' + pluriel(items.length, 'relevant development') + ', led by ' + couper(items[0].court.split(' / ')[0].split(' (')[0], 16) : r[2] + ': no relevant development this period');
      carte(s, MAP.x, MAP.y, MAP.w, MAP.h);
      var iso = {}, num = {};
      items.forEach(function (g, i) { if (!g.ue && g.iso) { iso[g.iso] = 'n'; if (!num[g.iso]) num[g.iso] = ('0' + (i + 1)).slice(-2); } });
      var centres = D.monde ? dessinerCarte(pptx, s, D.monde, r[0], { x: MAP.x + 0.02, y: MAP.y + 0.02, w: MAP.w - 0.04, h: MAP.h - 0.04 }, function (id) {
        if (iso[id] === 'n') return { fill: C.db, z: 3 };
        if (iso[id] === 'v') return { fill: C.gr, line: C.db, z: 3 };
        if (eu && EU27.indexOf(id) >= 0) return { fill: C.v200, z: 2 };
        return { fill: C.tblue };
      }) : {};
      Object.keys(num).forEach(function (id, i) {
        var p = centres[id]; if (!p) return;
        marqueur(s, num[id], Math.min(MAP.x + MAP.w - 0.35, Math.max(MAP.x + 0.05, p.x + (i % 2 ? 0.25 : -0.55))), Math.max(MAP.y + 0.05, p.y - 0.3), iso[id] === 'v' ? C.gr : C.db, iso[id] === 'v' ? C.db : C.wh);
      });
      var leg = items.length ? [[C.v200, 'EU-wide'], [C.db, r[0] === 'EMEA' ? 'Member State / country' : 'Country'], [C.tblue, 'None']] : [[C.tblue, 'No development identified']];
      if (!eu && items.length) leg.shift();
      var lx = MAP.x;
      leg.forEach(function (l) {
        s.addShape('rect', { x: lx, y: 5.75, w: 0.16, h: 0.16, fill: { color: l[0] }, line: { color: l[0] === C.gr ? C.db : C.v200, width: 0.5 } });
        T(s, l[1], { x: lx + 0.22, y: 5.7, w: 0.15 + l[1].length * 0.07, h: 0.26, fontSize: PT.cap, color: C.db, valign: 'middle' });
        lx += 0.49 + l[1].length * 0.07;
      });
      var rx2 = MAP.x + MAP.w + 0.3, rw2 = W - MX - rx2;
      if (items.length) {
        var ih = (4.4 - 3 * 0.15) / 4;
        items.forEach(function (g, i) {
          var y = 1.55 + i * (ih + 0.15);
          carte(s, rx2, y, rw2, ih);
          marqueur(s, ('0' + (i + 1)).slice(-2), rx2 + 0.18, y + 0.17, g.ue ? C.vb : C.db, C.wh);
          T(s, [{ text: g.juri + '  ', options: { bold: true, color: C.db } }, { text: couper(g.nom, 46), options: { bold: true } }], { x: rx2 + 0.65, y: y + 0.14, w: rw2 - 2.4, h: 0.3, fontSize: PT.sm, valign: 'middle' });
          T(s, couper(g.implication, 58), { x: rx2 + 0.65, y: y + 0.44, w: rw2 - 2.4, h: 0.26, fontSize: PT.sm });
          T(s, [{ text: 'Key date  ', options: { bold: true, color: C.db } }, { text: g.dateTxt, options: { bold: true, color: C.vb } }], { x: rx2 + 0.65, y: y + 0.72, w: rw2 - 2.4, h: 0.22, fontSize: 10.5 });
          pastille(s, g.niveau, rx2 + rw2 - 1.65, y + 0.16, 1.45);
          pastille(s, g.statut, rx2 + rw2 - 1.65, y + 0.5, 1.45);
        });
      } else {
        carte(s, rx2, 1.55, rw2, 4.4);
        if (IMG[PHOTO[r[0]]]) s.addImage({ data: IMG[PHOTO[r[0]]], x: rx2 + 0.01, y: 1.56, w: rw2 - 0.02, h: 1.7 });
        tuile(s, 'i_world', rx2 + PAD, 3.5, 'sm', C.tgreen);
        T(s, r[2], { x: rx2 + PAD + 0.58, y: 3.5, w: rw2 - 2 * PAD - 0.58, h: 0.458, fontSize: PT.h2, bold: true, color: C.db, valign: 'middle' });
        T(s, 'No highly relevant development identified in the watch data for this period.', { x: rx2 + PAD, y: 4.15, w: rw2 - 2 * PAD, h: 0.7, fontSize: PT.h2, color: C.vb });
      }
      var tk = items.length
        ? pluriel(items.length, 'key point') + ': ' + eu + ' at EU level, ' + nat.length + ' national' + (nat.length ? ' (' + nat.map(function (g) { return g.juri; }).filter(function (z, i, l) { return l.indexOf(z) === i; }).join(', ') + ')' : '') + '; ' +
          (function (n) { return n + (n === 1 ? ' requires' : ' require') + ' action.'; })(items.filter(function (g) { return g.niveau === 'ACTION REQUIRED'; }).length)
        : 'No ' + r[2] + ' signal in this period’s watch data.';
      panneau(s, MX, 6.08, CW, 0.6, C.surf);
      T(s, [{ text: 'Regional takeaway  ', options: { bold: true, color: C.vb } }, { text: tk, options: { color: C.db } }], { x: MX + PAD, y: 6.08, w: CW - 2 * PAD, h: 0.6, fontSize: 12.5, valign: 'middle' });
    });

    /* Partie 03 — signaux plus larges */
    var N = P.news;
    intercalaire('div_signals', focus ? '03' : '02', 'Part ' + (focus ? '03' : '02') + ' — Wider signals', 'Wider signals',
      'Relevant developments beyond the key points of the period, and the trends they point to.',
      [['w_filetime', pluriel(N.length, 'story', 'stories'), 'selected'], ['w_world', String(P.periode.length), 'publications read']]);
    s = contenu('Wider signals — Regulatory and cyber news', N.length ? 'Wider signals: ' + couper(N.map(function (a) { return D.themeEn(themeDe(a)) || ''; }).filter(function (x, i, l) { return x && l.indexOf(x) === i; }).slice(0, 2).join(' and ') || 'other relevant developments', 42) : 'No wider development to report this period');
    function cat(a) { return D.themeEn(themeDe(a)) || ((a.textes_cles || [])[0] ? D.texteEn(a.textes_cles[0]) : 'Regulatory news'); }
    function pourquoiArt(a) {
      var g = { texte: (a.textes_cles || [])[0] || '', zone: a.zone };
      var rf = refDe(D, g);
      return rf && rf.pourquoi_en ? client(rf.pourquoi_en) : 'Relates to ' + cat(a).toLowerCase() + ': relevance for the company to be confirmed.';
    }
    if (N.length) {
      var f = N[0], fx = MX, fy = 1.55, fw = 5.45, fh = 4.3;
      carte(s, fx, fy, fw, fh);
      s.addImage({ data: IMG.ph_news, x: fx + 0.01, y: fy + 0.01, w: fw - 0.02, h: 1.2 });
      var t0 = fy + 1.35;
      tuile(s, 'i_search', fx + PAD, t0, 'sm');
      T(s, [{ text: couper(cat(f), 40), options: { bold: true, color: C.db, breakLine: true } }, { text: dateCourte(f.date) + ' · ' + couper(f.source || '', 50), options: { fontSize: PT.cap } }],
        { x: fx + PAD + 0.58, y: t0, w: fw - 2 * PAD - 0.58, h: 0.458, fontSize: PT.sm, valign: 'middle' });
      T(s, couper(titreEn(f), 80), { x: fx + PAD, y: t0 + 0.55, w: fw - 2 * PAD, h: 0.6, fontSize: 15, bold: true, color: C.db });
      T(s, synopsis(f, 110), { x: fx + PAD, y: t0 + 1.15, w: fw - 2 * PAD, h: 0.5, fontSize: PT.sm });
      panneau(s, fx + PAD, t0 + 1.8, fw - 2 * PAD, 0.72, C.surf);
      T(s, [{ text: 'Why this matters  ', options: { bold: true, color: C.vb } }, { text: couper(pourquoiArt(f), 90), options: { color: C.db } }],
        { x: fx + PAD + 0.15, y: t0 + 1.8, w: fw - 2 * PAD - 0.3, h: 0.72, fontSize: PT.sm, valign: 'middle' });
      pastille(s, f.pertinence === 'elevee' ? 'ANALYSE' : 'MONITOR', fx + PAD, fy + fh - 0.42, 1.2);
      var sx = fx + fw + GAP, swd = W - MX - sx, sh = (fh - GAP) / 2;
      N.slice(1, 3).forEach(function (a, i) {
        var y = fy + i * (sh + GAP);
        carte(s, sx, y, swd, sh);
        tuile(s, 'i_gavel', sx + PAD, y + 0.2, 'sm');
        T(s, [{ text: couper(cat(a), 40), options: { bold: true, color: C.db, breakLine: true } }, { text: dateCourte(a.date) + ' · ' + couper(a.source || '', 50), options: { fontSize: PT.cap } }],
          { x: sx + PAD + 0.58, y: y + 0.2, w: swd - 2 * PAD - 0.58 - 1.3, h: 0.458, fontSize: PT.sm, valign: 'middle' });
        pastille(s, a.pertinence === 'elevee' ? 'ANALYSE' : 'MONITOR', sx + swd - PAD - 1.2, y + 0.3, 1.2);
        T(s, couper(titreEn(a), 62), { x: sx + PAD, y: y + 0.78, w: swd - 2 * PAD, h: 0.3, fontSize: PT.card, bold: true, color: C.db });
        T(s, synopsis(a, 72), { x: sx + PAD, y: y + 1.12, w: swd - 2 * PAD, h: 0.26, fontSize: PT.sm });
        T(s, [{ text: 'Company implication  ', options: { bold: true, color: C.vb } }, { text: couper(pourquoiArt(a), 70) }], { x: sx + PAD, y: y + 1.45, w: swd - 2 * PAD, h: 0.4, fontSize: PT.sm });
      });
      // signaux : seulement si au moins deux tendances ressortent (texte suivi cité au moins deux fois)
      var cpt = {};
      G.concat(N.map(function (a) { return { texteEn: (a.textes_cles || [])[0] ? D.texteEn(a.textes_cles[0]) : '' }; })).forEach(function (g) { if (g.texteEn) cpt[g.texteEn] = (cpt[g.texteEn] || 0) + 1; });
      var sig = Object.keys(cpt).filter(function (k) { return cpt[k] >= 2; }).sort(function (a, b) { return cpt[b] - cpt[a]; }).slice(0, 2);
      if (sig.length >= 2) {
        panneau(s, MX, 6.02, CW, 0.66, C.surf);
        if (IMG.binoculars) s.addImage({ data: IMG.binoculars, x: MX + PAD, y: 6.12, w: 0.44, h: 0.465 });
        T(s, 'Signals to watch', { x: MX + PAD + 0.6, y: 6.02, w: 1.6, h: 0.66, fontSize: PT.sm, bold: true, color: C.vb, valign: 'middle' });
        T(s, sig.map(function (k, i) { return { text: k + ': ' + pluriel(cpt[k], 'item') + ' in the period', options: { breakLine: i < sig.length - 1 } }; }),
          { x: MX + PAD + 2.3, y: 6.07, w: CW - 2 * PAD - 2.3, h: 0.56, fontSize: PT.sm, valign: 'middle' });
      }
    } else {
      T(s, 'No other relevant publication was found between ' + periode + '.', { x: MX, y: 1.8, w: CW, h: 0.5, fontSize: 16 });
    }

    /* Partie 04 — ce que vous avez peut-être manqué (4 mois avant la période) */
    var MQ = P.manques;
    if (MQ.length) {
      var depuisL = dateCourte(P.depuis), jusquaL = dateCourte(P.jusqua);
      intercalaire('div_missed', focus ? '04' : '03', 'Part ' + (focus ? '04' : '03') + ' — What you may have missed', 'What you may have missed',
        'Earlier developments, from ' + depuisL + ' to ' + jusquaL + ', that remain relevant today.',
        [['w_calendar', String(MQ.length), MQ.length > 1 ? 'developments' : 'development'], ['w_filetime', '4 months', 'look-back']]);
      var parPage = 5, nbP = Math.ceil(MQ.length / parPage);
      for (var pg = 0; pg < nbP; pg++) {
        var bloc = MQ.slice(pg * parPage, pg * parPage + parPage);
        s = contenu('What you may have missed — ' + depuisL + ' to ' + jusquaL + (nbP > 1 ? ' (' + (pg + 1) + '/' + nbP + ')' : ''),
          pg ? 'Earlier developments still relevant (continued)' : pluriel(MQ.length, 'earlier development') + ' still relevant today');
        // en-têtes de colonnes
        [[1.45, 'Detected'], [2.55, 'Regulation and what it is'], [8.35, 'Key date'], [10.3, 'Status']].forEach(function (c) {
          T(s, c[1], { x: MX + c[0], y: 1.45, w: 2.5, h: 0.24, fontSize: PT.cap, bold: true, color: C.db });
        });
        var rh = 0.8, rg = 0.12, y0m = 1.78;
        // fil chronologique à gauche
        s.addShape('line', { x: MX + 0.6, y: y0m + 0.2, w: 0, h: (bloc.length - 1) * (rh + rg), line: { color: C.v200, width: 1.5 } });
        bloc.forEach(function (g, i) {
          var y = y0m + i * (rh + rg), a0m = g.articles[0], dDet = g.vu;
          var ic = /eidas|identit/i.test(g.texte) ? 'i_shield' : /ai act|\bia\b/i.test(g.texte) ? 'i_robot' : 'i_gavel';
          tuile(s, ic, MX + 0.6 - 0.229, y + (rh - 0.458) / 2, 'sm', C.tblue);
          carte(s, MX + 1.3, y, CW - 1.3, rh);
          T(s, [{ text: String(+dDet.slice(8, 10)), options: { fontSize: 20, color: C.vb, breakLine: true } }, { text: MOIS[+dDet.slice(5, 7) - 1] + ' ' + dDet.slice(0, 4), options: { fontSize: PT.cap, color: C.db } }],
            { x: MX + 1.45, y: y + 0.08, w: 0.95, h: rh - 0.16, valign: 'middle' });
          s.addShape('line', { x: MX + 2.45, y: y + 0.14, w: 0, h: rh - 0.28, line: { color: C.v100, width: 0.75 } });
          var jm = g.ue ? 'EU' : g.juri, nm = couper((g.texteEn || 'Regulatory development').replace(/\s*\(.*$/, ''), 22);
          var reste = Math.max(20, 66 - jm.length - nm.length);   // une seule ligne : juridiction + texte + titre
          T(s, [{ text: jm + '  ', options: { bold: true, color: C.vb } }, { text: nm, options: { bold: true, color: C.db } },
                 { text: '  ' + couper(titreEn(a0m).replace(/^.*?—\s*/, '').replace(new RegExp('^' + g.juri + '\\s*:\\s*'), ''), reste), options: { color: C.db } }],
            { x: MX + 2.55, y: y + 0.08, w: 5.6, h: 0.3, fontSize: PT.sm });
          T(s, [{ text: 'Why it matters  ', options: { bold: true, color: C.vb } }, { text: couper(g.ref && client(g.ref.pourquoi_en) ? client(g.ref.pourquoi_en).replace(/\.$/, '') : g.implication, 52) }],
            { x: MX + 2.55, y: y + 0.42, w: 5.6, h: 0.3, fontSize: 11 });
          s.addShape('line', { x: MX + 8.25, y: y + 0.14, w: 0, h: rh - 0.28, line: { color: C.v100, width: 0.75 } });
          T(s, [{ text: g.dateTxt.replace(/^Around /, '≈ '), options: { color: C.vb, fontSize: g.prochaine ? 16 : PT.sm, breakLine: true } }, { text: g.prochaine ? g.jalon : 'No future date in sources', options: { fontSize: PT.cap, color: C.db } }],
            { x: MX + 8.35, y: y + 0.08, w: 1.85, h: rh - 0.16, valign: 'middle' });
          pastille(s, g.statut, MX + 10.3, y + (rh - 0.26) / 2, 1.5);
        });
        T(s, 'Developments detected in the four months before this briefing, from official sources or on tracked texts, still pending or in effect. Up to two items per regulation.',
          { x: MX, y: 6.6, w: CW, h: 0.24, fontSize: PT.cap, color: C.db });
      }
    }

    /* Clôture */
    s = pptx.addSlide(); s.background = { data: IMG.end };
    s.addImage({ data: IMG.logo_white, x: (W - 3.2) / 2, y: 3.53, w: 3.2, h: 0.437 });
    return pptx;
  }

  // nombre de slides : couverture, périmètre, résumé, (intercalaire + 2 slides focus), intercalaire régions, 4 régions, actualités, fin
  function compter(D) {
    var P = preparer(D);
    var masquees = Math.ceil(Math.min(P.G.length, 14) / 7);
    return 1 + 1 + 2 + masquees + (P.focus ? 3 : 0) + 1 + 4 + 2 + (P.manques.length ? 1 + Math.ceil(P.manques.length / 5) : 0) + 1;
  }
  racine.CW_SLIDES_EXEC = { construire: construire, preparer: preparer, compter: compter };
  if (typeof module !== 'undefined' && module.exports) module.exports = racine.CW_SLIDES_EXEC;
})(typeof window !== 'undefined' ? window : this);
