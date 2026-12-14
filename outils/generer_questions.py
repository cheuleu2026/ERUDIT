"""Fabrique questions.json et intrus.json.
Lancer : python outils/generer_questions.py

Les questions écrites à la main vivent dans outils/banque/<theme>.txt
(une ligne = Question|Bonne réponse|Faux 1|Faux 2|Faux 3 ; # = commentaire).
Ici : lecture de ces fichiers + séries calculées + listes d'intrus."""
import json, random, pathlib
random.seed(11)
RACINE = pathlib.Path(__file__).resolve().parent.parent / "src/main/resources"
Q = []

VUS = set()

def ajouter(theme, enonce, bonne, fausses, series=None, image=None, audio=None):
    cle = enonce + "#" + str(image) + str(audio)
    if cle in VUS:             # même question déjà présente : on garde la première version
        print("doublon ignoré :", enonce)
        return
    VUS.add(cle)
    q = {"theme": theme, "enonce": enonce, "reponse": bonne, "faux": fausses}
    if series: q["series"] = sorted(set(series))
    if image: q["image"] = image
    if audio: q["audio"] = audio
    Q.append(q)

def bloc(theme, texte):
    """Une ligne = Question|Bonne|Faux1|Faux2|Faux3 [|image=…;audio=…;series=a,b].
    Directives : @theme=xxx et @series=a,b valables pour les lignes suivantes du fichier."""
    series = []
    for ligne in texte.strip().split("\n"):
        if ligne.startswith("@theme="):
            theme = ligne[7:].strip(); continue
        if ligne.startswith("@series="):
            series = [x.strip() for x in ligne[8:].split(",") if x.strip()]; continue
        e, bonne, *reste = ligne.split("|")
        meta = {}
        if len(reste) == 4:
            for kv in reste.pop().split(";"):
                k, v = kv.split("=", 1)
                meta[k.strip()] = v.strip()
        assert len(reste) == 3, ligne
        ajouter(theme, e, bonne, reste, series + [x for x in meta.get("series", "").split(",") if x],
                meta.get("image"), meta.get("audio"))

BANQUE = pathlib.Path(__file__).resolve().parent / "banque"
for fichier in sorted(BANQUE.glob("*.txt")):
    lignes = [l for l in fichier.read_text(encoding="utf-8").split("\n") if l.strip() and not l.startswith("#")]
    bloc(fichier.stem, "\n".join(lignes))

bloc("monuments", """
Dans quelle ville camerounaise se dresse la statue La Nouvelle Liberté ?|Douala|Yaoundé|Bafoussam|Garoua
Dans quelle ville se trouve le monument de la Réunification du Cameroun ?|Yaoundé|Douala|Buéa|Foumban
Près de quelle ville se jettent les chutes de la Lobé ?|Kribi|Limbé|Édéa|Ébolowa
Dans quelle région se trouve le pic de Rhumsiki ?|Extrême-Nord|Adamaoua|Ouest|Est
Dans quelle ville se trouve le palais des sultans bamoun ?|Foumban|Bafoussam|Dschang|Bandjoun
""")

bloc("culture-camerounaise", """
Quel peuple célèbre le Ngondo sur les rives du Wouri ?|Les Sawa|Les Bamoun|Les Massa|Les Peuls
Le Nguon est la grande célébration de quel peuple ?|Les Bamoun|Les Bassa|Les Douala|Les Ewondo
Quel plat associe des feuilles amères et des arachides ?|Le ndolé|L'éru|Le koki|Le sanga
Quel plat à la sauce jaune est typique du Nord-Ouest ?|L'achu|Le ndolé|Le mbongo tchobi|Le sanga
Avec quel ingrédient principal prépare-t-on le koki ?|Le niébé|Le maïs|Le manioc|Le riz
Le sanga se prépare avec du maïs et quelles feuilles ?|Les feuilles de manioc|Les feuilles d'éru|Les épinards|Les feuilles de baobab
Le kondrè est un ragoût à base de quoi ?|Banane plantain|Igname|Patate douce|Mil
Le mbongo tchobi se reconnaît à sa sauce de quelle couleur ?|Noire|Jaune|Rouge|Verte
L'éru est surtout associé à quelle région ?|Le Sud-Ouest|Le Nord|L'Est|L'Adamaoua
Quel rythme est surtout associé aux Beti ?|Le bikutsi|Le makossa|L'assiko|Le bend-skin
Quel genre musical est né à Douala ?|Le makossa|Le bikutsi|Le coupé-décalé|La rumba
L'assiko est une danse surtout associée à quel peuple ?|Les Bassa|Les Bamoun|Les Massa|Les Peuls
Quel saxophoniste a composé Soul Makossa ?|Manu Dibango|Richard Bona|Francis Bebey|Lapiro de Mbanga
Quel bassiste de jazz est originaire du Cameroun ?|Richard Bona|Youssou N'Dour|Lokua Kanza|Salif Keïta
Qui a écrit Une vie de boy ?|Ferdinand Oyono|Mongo Beti|Camara Laye|Ahmadou Kourouma
Qui a écrit Le Pauvre Christ de Bomba ?|Mongo Beti|Ferdinand Oyono|Francis Bebey|Sembène Ousmane
Qui a écrit Trois prétendants, un mari ?|Guillaume Oyônô Mbia|Mongo Beti|Bernard Dadié|Ferdinand Oyono
Qui a écrit Les Impatientes ?|Djaïli Amadou Amal|Calixthe Beyala|Léonora Miano|Mariama Bâ
Quel roman de Léonora Miano a reçu le prix Femina en 2013 ?|La Saison de l'ombre|Contours du jour qui vient|Les Aubes écarlates|Rouge impératrice
Quelle date marque la fête nationale du Cameroun ?|20 mai|1er janvier|11 février|1er octobre
Quand célèbre-t-on la fête de la jeunesse au Cameroun ?|11 février|20 mai|1er mai|1er juin
Combien de régions compte le Cameroun ?|10|8|12|14
Quelles sont les deux langues officielles du Cameroun ?|Français et anglais|Français et ewondo|Anglais et fulfulde|Français et allemand
Quelle est la couleur de la bande centrale du drapeau camerounais ?|Rouge|Vert|Jaune|Bleu
En 1986, de quel lac s'est échappé un nuage de gaz mortel ?|Le lac Nyos|Le lac Tchad|Le lac Ossa|Le lac Municipal
Quelle réserve camerounaise du bassin du Congo est inscrite à l'UNESCO ?|La réserve du Dja|La réserve de Douala-Édéa|Le parc de la Bénoué|Le parc de Waza
Quelle puissance a colonisé le Cameroun à partir de 1884 ?|L'Allemagne|La France|Le Royaume-Uni|Le Portugal
""")
bloc("presidents", """
Qui fut le premier président des États-Unis ?|George Washington|Thomas Jefferson|John Adams|Benjamin Franklin
Qui fut le premier président du Cameroun ?|Ahmadou Ahidjo|Paul Biya|John Ngu Foncha|André-Marie Mbida
En quelle année Paul Biya est-il devenu président du Cameroun ?|1982|1975|1960|1990
Qui fut le premier président du Sénégal ?|Léopold Sédar Senghor|Abdou Diouf|Abdoulaye Wade|Mamadou Dia
Qui fut le premier président de la Côte d'Ivoire ?|Félix Houphouët-Boigny|Henri Konan Bédié|Laurent Gbagbo|Robert Guéï
Qui fut le premier président de la Ve République française ?|Charles de Gaulle|Georges Pompidou|Vincent Auriol|René Coty
Qui devint président de l'Afrique du Sud en 1994 ?|Nelson Mandela|Thabo Mbeki|Frederik de Klerk|Jacob Zuma
Qui fut le premier président du Ghana ?|Kwame Nkrumah|Jerry Rawlings|John Kufuor|Kofi Busia
Qui présidait les États-Unis pendant la guerre de Sécession ?|Abraham Lincoln|Ulysses Grant|Andrew Johnson|James Monroe
Qui fut élu président de la France en 1981 ?|François Mitterrand|Jacques Chirac|Valéry Giscard d'Estaing|Michel Rocard
Qui fut le premier président du Gabon ?|Léon Mba|Omar Bongo|Jean-Hilaire Aubame|Ali Bongo
Qui fut le premier président de la Guinée indépendante ?|Ahmed Sékou Touré|Lansana Conté|Alpha Condé|Moussa Dadis Camara
Qui devint président des États-Unis en 2009 ?|Barack Obama|George W. Bush|Joe Biden|Bill Clinton
Qui fut élu président de la France en 2017 ?|Emmanuel Macron|François Hollande|Nicolas Sarkozy|Marine Le Pen
Qui fut le premier président du Kenya ?|Jomo Kenyatta|Daniel arap Moi|Mwai Kibaki|Julius Nyerere
Qui fut le premier président de la Tanzanie ?|Julius Nyerere|Jomo Kenyatta|Milton Obote|Kenneth Kaunda
Qui fut le premier président du Mali indépendant ?|Modibo Keïta|Moussa Traoré|Amadou Toumani Touré|Alpha Oumar Konaré
""")
# Faits datés, vérifiés par recherche web le 8 décembre 2026
bloc("actualite", """
Quel pays a remporté la Coupe du monde de football 2026 ?|L'Espagne|L'Argentine|La France|Le Brésil
Quelle équipe a perdu la finale du Mondial 2026 ?|L'Argentine|L'Angleterre|La France|Le Portugal
Sur quel score s'est terminée la finale du Mondial 2026 ?|1-0|2-1|3-2|2-0
Quel pays n'était PAS co-organisateur du Mondial 2026 ?|Le Brésil|Le Canada|Le Mexique|Les États-Unis
En avril 2026, autour de quel astre la mission Artemis II a-t-elle fait voyager des astronautes ?|La Lune|Mars|Vénus|Le Soleil
Qui commandait la mission Artemis II en 2026 ?|Reid Wiseman|Victor Glover|Jeremy Hansen|Neil Armstrong
Quel pays a dominé le tableau des médailles des JO d'hiver 2026 ?|La Norvège|Les États-Unis|L'Italie|L'Allemagne
Quel pays a accueilli les JO d'hiver 2026 ?|L'Italie|La France|La Suisse|La Chine
Qui a reçu le prix Nobel de littérature 2026 ?|Anne Carson|Han Kang|Salman Rushdie|Mia Couto
Qui a reçu le prix Nobel de la paix 2026 ?|Navi Pillay|Denis Mukwege|António Guterres|Greta Thunberg
Le Nobel de médecine 2026 récompense des travaux sur quoi ?|L'optogénétique|La pénicilline|Le microARN|Les vaccins à ARN messager
Les travaux sur quelles particules ont valu le Nobel de physique 2026 à Francis Halzen ?|Les neutrinos|Les photons|Les quarks|Les électrons
Quel poste la révision constitutionnelle d'avril 2026 a-t-elle institué au Cameroun ?|Vice-président|Médiateur|Vice-Premier ministre|Gouverneur général
Quel art musical camerounais fut inscrit à l'UNESCO en décembre 2025 avec le Gabon et le Congo ?|Le Mvet Oyeng|Le makossa|Le bikutsi|L'assiko
Quelle pratique pastorale des Massa fut inscrite à l'UNESCO en décembre 2025 ?|Le Guruna|Le Nguon|Le Ngondo|Le Lela
Le mandat de quel Secrétaire général de l'ONU s'achève le 31 décembre 2026 ?|António Guterres|Ban Ki-moon|Kofi Annan|Amina Mohammed
""")
# =============== Séries générées à partir de tableaux ===============
def serie(theme, table, modele, inverse=None):
    paires = [x.split("=") for x in table.split(";")]
    for cle, val in paires:
        autres = sorted({v for _, v in paires if v != val})
        ajouter(theme, modele.format(cle), val, random.sample(autres, 3))
        if inverse:
            cles = [k for k, v in paires if k != cle and v != val]
            maj = lambda x: x[0].upper() + x[1:]
            ajouter(theme, inverse.format(val), maj(cle), [maj(k) for k in random.sample(cles, 3)])

def nom_pays(avec_article):
    for debut, article in (("de la ", "La "), ("de l'", "L'"), ("des ", "Les "), ("du ", "Le "), ("d'", ""), ("de ", "")):
        if avec_article.startswith(debut):
            return article + avec_article[len(debut):]
    return avec_article

serie("geographie", "du Japon=Le yen;de la Chine=Le yuan;de l'Inde=La roupie indienne;des États-Unis=Le dollar américain;du Royaume-Uni=La livre sterling;de la Suisse=Le franc suisse;du Nigeria=Le naira;du Ghana=Le cedi;de l'Afrique du Sud=Le rand;du Maroc=Le dirham marocain;de l'Algérie=Le dinar algérien;du Cameroun=Le franc CFA;du Kenya=Le shilling kényan;de l'Éthiopie=Le birr;de l'Angola=Le kwanza;du Brésil=Le réal;de la Russie=Le rouble;de la Turquie=La livre turque;de la Corée du Sud=Le won;de la Thaïlande=Le baht;du Vietnam=Le dong;de la Pologne=Le zloty;de la Suède=La couronne suédoise;de la Hongrie=Le forint;d'Israël=Le shekel;de l'Arabie saoudite=Le riyal saoudien;du Pérou=Le sol;de la Zambie=Le kwacha zambien",
      "Quelle est la monnaie {} ?")
serie("sciences", "la tension électrique=Le volt;l'intensité du courant=L'ampère;la puissance=Le watt;l'énergie=Le joule;la pression=Le pascal;la fréquence=Le hertz;la charge électrique=Le coulomb;la capacité électrique=Le farad;la température dans le système international=Le kelvin;la quantité de matière=La mole;l'intensité lumineuse=La candela;l'inductance=Le henry;le flux magnétique=Le weber",
      "Quelle est l'unité de {} ?")
serie("sciences", "des insectes=L'entomologie;des oiseaux=L'ornithologie;des poissons=L'ichtyologie;des champignons=La mycologie;des roches=La pétrographie;des séismes=La sismologie;des volcans=La volcanologie;des fossiles=La paléontologie;des cellules=La cytologie;des tissus vivants=L'histologie;du climat=La climatologie;des serpents et reptiles=L'herpétologie",
      "Comment s'appelle l'étude {} ?")
serie("informatique", "HTTP=80;HTTPS=443;SSH=22;FTP (contrôle)=21;SMTP=25;DNS=53;Telnet=23;POP3=110;IMAP=143;MySQL=3306;PostgreSQL=5432;RDP=3389",
      "Quel est le port par défaut de {} ?")
serie("informatique", "Java=James Gosling;Python=Guido van Rossum;C++=Bjarne Stroustrup;JavaScript=Brendan Eich;PHP=Rasmus Lerdorf;Ruby=Yukihiro Matsumoto;Pascal=Niklaus Wirth",
      "Qui a créé le langage {} ?")
serie("culture-du-monde", "L'Étranger=Albert Camus;Germinal=Émile Zola;Le Père Goriot=Honoré de Balzac;Madame Bovary=Gustave Flaubert;Candide=Voltaire;Le Petit Prince=Antoine de Saint-Exupéry;Les Trois Mousquetaires=Alexandre Dumas;Vingt Mille Lieues sous les mers=Jules Verne;Le Cid=Pierre Corneille;Phèdre=Jean Racine;L'Avare=Molière;Don Quichotte=Cervantès;Guerre et Paix=Léon Tolstoï;Crime et Châtiment=Fiodor Dostoïevski;Hamlet=William Shakespeare;Oliver Twist=Charles Dickens;L'Enfant noir=Camara Laye;L'Aventure ambiguë=Cheikh Hamidou Kane;Les Soleils des indépendances=Ahmadou Kourouma;Une si longue lettre=Mariama Bâ;Les Bouts de bois de Dieu=Sembène Ousmane;Cent ans de solitude=Gabriel García Márquez;Le Vieil Homme et la Mer=Ernest Hemingway;La Divine Comédie=Dante;L'Odyssée=Homère",
      "Qui a écrit « {} » ?")
serie("culture-du-monde", "La Nuit étoilée=Vincent van Gogh;La Persistance de la mémoire=Salvador Dalí;Le Cri=Edvard Munch;La Jeune Fille à la perle=Johannes Vermeer;La Liberté guidant le peuple=Eugène Delacroix;Impression, soleil levant=Claude Monet;La Naissance de Vénus=Sandro Botticelli;La Ronde de nuit=Rembrandt;Les Demoiselles d'Avignon=Pablo Picasso;Le Penseur=Auguste Rodin",
      "Quel artiste a créé « {} » ?")
serie("histoire", "la prise de la Bastille=1789;le sacre de Charlemagne comme empereur=800;la chute de Constantinople=1453;la bataille de Waterloo=1815;l'abolition de l'esclavage dans les colonies françaises=1848;la conférence de Berlin sur l'Afrique, à son ouverture=1884;la révolution d'Octobre en Russie=1917;la crise boursière de Wall Street=1929;le débarquement de Normandie=1944;l'indépendance de l'Inde=1947;l'indépendance du Ghana=1957;l'indépendance de l'Algérie=1962;la réunification du Cameroun=1961;la proclamation de la République unie du Cameroun=1972;la fin de la guerre du Vietnam=1975;l'indépendance du Zimbabwe=1980;la catastrophe de Tchernobyl=1986;la libération de Nelson Mandela=1990;le génocide des Tutsi au Rwanda=1994;l'indépendance du Soudan du Sud=2011;les attentats contre le World Trade Center=2001;l'indépendance des États-Unis=1776;la bataille de Marignan=1515;la nationalisation du canal de Suez=1956",
      "En quelle année a eu lieu {} ?")
serie("sport", "1930=Uruguay;1950=Uruguay;1954=Allemagne;1958=Brésil;1966=Angleterre;1978=Argentine;1982=Italie;1986=Argentine;1990=Allemagne;1994=Brésil;1998=France;2002=Brésil;2006=Italie;2010=Espagne;2014=Allemagne",
      "Qui a gagné la Coupe du monde de football {} ?")
serie("sport", "1992=Barcelone;1996=Atlanta;2000=Sydney;2004=Athènes;2008=Pékin;2012=Londres;2016=Rio de Janeiro;1988=Séoul;1980=Moscou;1984=Los Angeles;1972=Munich;1976=Montréal;1968=Mexico;1964=Tokyo",
      "Quelle ville a accueilli les Jeux olympiques d'été de {} ?")
bloc("culture-camerounaise", """
Quelle ville est le chef-lieu de la région du Littoral ?|Douala|Édéa|Nkongsamba|Limbé
Quelle ville est le chef-lieu de la région de l'Ouest ?|Bafoussam|Dschang|Foumban|Mbouda
Quelle ville est le chef-lieu de la région du Nord ?|Garoua|Maroua|Ngaoundéré|Guider
Quelle ville est le chef-lieu de la région de l'Extrême-Nord ?|Maroua|Garoua|Kousséri|Yagoua
Quelle ville est le chef-lieu de la région de l'Adamaoua ?|Ngaoundéré|Meiganga|Tibati|Banyo
Quelle ville est le chef-lieu de la région de l'Est ?|Bertoua|Batouri|Abong-Mbang|Yokadouma
Quelle ville est le chef-lieu de la région du Sud ?|Ébolowa|Kribi|Sangmélima|Ambam
Quelle ville est le chef-lieu de la région du Sud-Ouest ?|Buéa|Limbé|Kumba|Mamfé
Quelle ville est le chef-lieu de la région du Nord-Ouest ?|Bamenda|Kumbo|Wum|Nkambé
Quelle ville est le chef-lieu de la région du Centre ?|Yaoundé|Mbalmayo|Obala|Bafia
Quel parc de l'Extrême-Nord est réputé pour ses éléphants et ses girafes ?|Waza|Korup|Lobéké|Campo-Ma'an
Quel port en eau profonde se trouve dans la région du Sud ?|Kribi|Tiko|Garoua|Idenau
Quel grand lac borde l'extrême nord du Cameroun ?|Le lac Tchad|Le lac Victoria|Le lac Nyos|Le lac Tanganyika
Quel gardien camerounais a été élu Ballon d'or africain en 1979 et 1982 ?|Thomas Nkono|Joseph-Antoine Bell|Jacques Songo'o|Idriss Kameni
""")

bloc("presidents", """
Qui fut le premier président du Nigeria ?|Nnamdi Azikiwe|Olusegun Obasanjo|Yakubu Gowon|Shehu Shagari
Qui fut le premier président de la Zambie ?|Kenneth Kaunda|Frederick Chiluba|Levy Mwanawasa|Julius Nyerere
Qui fut le premier président du Togo ?|Sylvanus Olympio|Gnassingbé Eyadéma|Nicolas Grunitzky|Edem Kodjo
Qui fut le premier président du Tchad ?|François Tombalbaye|Hissène Habré|Idriss Déby|Goukouni Oueddei
Qui fut le premier président de la Tunisie ?|Habib Bourguiba|Zine el-Abidine Ben Ali|Moncef Marzouki|Béji Caïd Essebsi
Qui fut le premier président de l'Algérie indépendante ?|Ahmed Ben Bella|Houari Boumédiène|Chadli Bendjedid|Abdelaziz Bouteflika
Qui fut le premier président de la Namibie ?|Sam Nujoma|Hifikepunye Pohamba|Hage Geingob|Thabo Mbeki
Qui devint la première femme élue présidente au Liberia ?|Ellen Johnson Sirleaf|Joyce Banda|Samia Suluhu Hassan|Catherine Samba-Panza
Quel président américain a été assassiné en 1963 ?|John F. Kennedy|Abraham Lincoln|Richard Nixon|Lyndon Johnson
Quel président américain a démissionné en 1974 ?|Richard Nixon|Gerald Ford|Jimmy Carter|Ronald Reagan
Qui présidait les États-Unis pendant la majeure partie de la Seconde Guerre mondiale ?|Franklin D. Roosevelt|Harry Truman|Dwight Eisenhower|Herbert Hoover
Qui fut élu président de la France en 1995 ?|Jacques Chirac|Lionel Jospin|Édouard Balladur|François Mitterrand
Qui fut élu président de la France en 2007 ?|Nicolas Sarkozy|Ségolène Royal|François Hollande|Dominique de Villepin
Qui fut le premier président du Burkina Faso (alors Haute-Volta) ?|Maurice Yaméogo|Thomas Sankara|Sangoulé Lamizana|Blaise Compaoré
""")
# ---------- Intrus : 6 bonnes propositions et 1 intrus ----------
I = []
for ligne in """
capitales|Capitales africaines|Dakar;Accra;Bamako;Lomé;Kigali;Lusaka|Lagos
capitales|Capitales européennes|Madrid;Rome;Berlin;Oslo;Vienne;Dublin|Genève
capitales|Capitales asiatiques|Tokyo;Pékin;Séoul;Bangkok;Manille;Téhéran|Bombay
capitales|Capitales d'Amérique|Lima;Quito;Bogota;Caracas;Ottawa;Montevideo|Sao Paulo
monuments|Monuments situés en Europe|La tour Eiffel;Le Colisée;Le Parthénon;Big Ben;L'Atomium;La Sagrada Família|Le Taj Mahal
monuments|Monuments ou sites d'Afrique|Pyramides de Gizeh;Lalibela;Grande Mosquée de Djenné;Mosquée Hassan II;Grand Zimbabwe;El Jem|Pétra
culture-camerounaise|Plats du Cameroun|Ndolé;Éru;Achu;Koki;Sanga;Kondrè|Thiéboudiène
culture-camerounaise|Villes du Cameroun|Garoua;Bafoussam;Bertoua;Ébolowa;Maroua;Ngaoundéré|Franceville
culture-camerounaise|Écrivains camerounais|Mongo Beti;Ferdinand Oyono;Léonora Miano;Calixthe Beyala;Francis Bebey;Djaïli Amadou Amal|Chinua Achebe
culture-camerounaise|Artistes musiciens camerounais|Manu Dibango;Richard Bona;Anne-Marie Nzié;Francis Bebey;Petit-Pays;Charlotte Dipanda|Youssou N'Dour
culture-camerounaise|Régions du Cameroun|Littoral;Adamaoua;Centre;Est;Ouest;Sud|Sahel
culture-du-monde|Instruments à cordes|Violon;Guitare;Kora;Harpe;Violoncelle;Banjo|Balafon
culture-du-monde|Danses|Tango;Samba;Salsa;Valse;Flamenco;Rumba|Haïku
culture-du-monde|Romans ou pièces d'auteurs français|Germinal;Candide;L'Étranger;Phèdre;Le Cid;Madame Bovary|Hamlet
presidents|Présidents des États-Unis|Lincoln;Kennedy;Obama;Reagan;Roosevelt;Washington|Franklin
presidents|Présidents de la Ve République française|De Gaulle;Pompidou;Mitterrand;Chirac;Sarkozy;Hollande|Jospin
politique|Pays membres de l'Union européenne|France;Italie;Espagne;Pologne;Grèce;Suède|Norvège
politique|Pays membres de la CEMAC|Cameroun;Gabon;Tchad;Congo;Guinée équatoriale;Centrafrique|Nigeria
sciences|Planètes du système solaire|Mars;Vénus;Jupiter;Saturne;Neptune;Uranus|Pluton
sciences|Gaz à température ambiante|Oxygène;Azote;Hélium;Néon;Hydrogène;Argon|Mercure
sciences|Mammifères|Baleine;Dauphin;Chauve-souris;Éléphant;Ornithorynque;Lamantin|Requin
sciences|Os du corps humain|Fémur;Tibia;Humérus;Radius;Sternum;Clavicule|Biceps
histoire|Anciens empires ou royaumes africains|Mali;Songhaï;Kanem-Bornou;Dahomey;Aksoum;Ghana|Inca
histoire|Figures des indépendances africaines|Nkrumah;Lumumba;Kenyatta;Um Nyobè;Sékou Touré;Nyerere|Gandhi
geographie|Fleuves d'Afrique|Nil;Congo;Niger;Zambèze;Sanaga;Sénégal|Amazone
geographie|Pays d'Afrique sans accès à la mer|Tchad;Mali;Niger;Burkina Faso;Centrafrique;Ouganda|Gabon
geographie|Pays insulaires|Madagascar;Japon;Cuba;Islande;Maurice;Sri Lanka|Portugal
sport|Sports qui se jouent avec un ballon|Football;Basket;Handball;Volley;Rugby;Water-polo|Badminton
sport|Footballeurs camerounais|Roger Milla;Samuel Eto'o;Thomas Nkono;Rigobert Song;Patrick Mboma;Geremi|Didier Drogba
informatique|Langages de programmation|Java;Python;C;Rust;Kotlin;PHP|HTML
informatique|Systèmes d'exploitation|Linux;Windows;macOS;Android;iOS;FreeBSD|Chrome
informatique|Protocoles réseau|TCP;UDP;HTTP;FTP;SMTP;DNS|HTML
manga-anime|Mangas publiés dans le Weekly Shōnen Jump|One Piece;Naruto;Bleach;Dragon Ball;Hunter x Hunter;My Hero Academia|L'Attaque des Titans
manga-anime|Films du studio Ghibli|Princesse Mononoké;Mon voisin Totoro;Ponyo sur la falaise;Le Château ambulant;Porco Rosso;Kiki la petite sorcière|Your Name
manga-anime|Œuvres de Hayao Miyazaki|Nausicaä de la vallée du vent;Le Château dans le ciel;Le vent se lève;Le Voyage de Chihiro;Princesse Mononoké;Le Garçon et le Héron|Le Tombeau des lucioles
manga-anime|Mangaka féminines|Rumiko Takahashi;Naoko Takeuchi;Hiromu Arakawa;Riyoko Ikeda;Kaoru Mori;Fumi Yoshinaga|Eiichiro Oda
manga-anime|Œuvres de Naoki Urasawa|Monster;20th Century Boys;Pluto;Billy Bat;Yawara;Happy!|Berserk
manga-anime|Œuvres de Shinichirō Watanabe|Cowboy Bebop;Samurai Champloo;Space Dandy;Carole & Tuesday;Terror in Resonance;Kids on the Slope|Death Note
manga-anime|Animes de robots géants|Mobile Suit Gundam;Evangelion;Code Geass;Gurren Lagann;Macross;Mazinger Z|Fullmetal Alchemist
manga-anime|Mangas de sport|Slam Dunk;Haikyu!!;Captain Tsubasa;Kuroko no Basket;Blue Lock;Hajime no Ippo|Death Note
manga-anime|Œuvres d'Osamu Tezuka|Astro Boy;Black Jack;Phénix;Dororo;Buddha;Princesse Saphir|Dragon Ball
manga-anime|Mangas de Junji Itō|Uzumaki;Gyo;Tomie;Hellstar Remina;Shiver;Smashed|One Piece
manga-anime|Œuvres de Satoshi Kon|Perfect Blue;Millennium Actress;Tokyo Godfathers;Paprika;Paranoia Agent;Dream Machine|Akira
manga-anime|Fruits du démon de One Piece|Gomu Gomu;Mera Mera;Hito Hito;Yami Yami;Gura Gura;Hie Hie|Chakra
cinema-musique|Réalisateurs de la Nouvelle Vague|Godard;Truffaut;Chabrol;Rohmer;Rivette;Varda|Kubrick
cinema-musique|Albums des Beatles|Abbey Road;Revolver;Help!;Let It Be;Rubber Soul;Sgt. Pepper's|Thriller
cinema-musique|Films de Christopher Nolan|Inception;Interstellar;Memento;Dunkerque;Tenet;Oppenheimer|Avatar
cinema-musique|Figures de la rumba congolaise|Franco;Tabu Ley Rochereau;Papa Wemba;Le Grand Kallé;Docteur Nico;Koffi Olomidé|Fela Kuti
economie|Pays membres de l'OPEP|Arabie saoudite;Irak;Iran;Koweït;Nigeria;Venezuela|Norvège
economie|Monnaies africaines|Naira;Cedi;Rand;Shilling kényan;Dinar tunisien;Birr|Yen
nature|Grands félins|Lion;Tigre;Léopard;Jaguar;Guépard;Panthère des neiges|Lynx
nature|Primates|Gorille;Chimpanzé;Bonobo;Orang-outan;Mandrill;Gibbon|Koala
nature|Arbres d'Afrique|Baobab;Fromager;Acajou;Iroko;Acacia;Karité|Chêne
sciences|Lauréats du prix Nobel de physique|Einstein;Bohr;Heisenberg;Dirac;Fermi;Planck|Darwin
sciences|Halogènes|Fluor;Chlore;Brome;Iode;Astate;Tennessine|Argon
histoire|Dirigeants de la Seconde Guerre mondiale|Churchill;Roosevelt;Staline;Hitler;De Gaulle;Mussolini|Napoléon
histoire|Explorateurs et navigateurs|Magellan;Vasco de Gama;Colomb;Cook;Dias;Cabral|Livingstone
informatique|Bases de données|MySQL;PostgreSQL;Oracle;MongoDB;SQLite;Redis|Apache
informatique|Frameworks Java|Spring;Hibernate;Quarkus;Micronaut;Struts;Jakarta EE|Django
informatique|Méthodes ou cycles de développement|Scrum;Kanban;Cascade;Cycle en V;Extreme Programming;Spirale|Merise
informatique|Patrons de conception du GoF|Singleton;Observer;Factory;Adapter;Decorator;Strategy|Repository
""".strip().split("\n"):
    theme, titre, bons, intrus = ligne.split("|")
    I.append({"theme": theme, "titre": titre, "valides": bons.split(";"), "intrus": intrus})

for l in I:
    assert len(set(l["valides"])) == 6 and l["intrus"] not in l["valides"], l

# --- étiquettes de séries automatiques : thèmes entiers et mots-clés ---
import re
SERIES_THEMES = {"manga-anime": "manga", "informatique": "informatique", "cinema-musique": "cinema-musique",
                 "culture-camerounaise": "cameroun", "economie": "economie"}
MOTS = {
    "cameroun": r"Cameroun|camerounais|Yaoundé|Douala|Lions indomptables|BEAC|CEMAC|Sanaga|Wouri|Bamoun|Ngondo|Bamenda|Buéa",
    "afrique": r"Afri|Cameroun|Mali\b|Nigeria|Ghana|Sénégal|Côte d'Ivoire|Congo|Éthiopie|Kenya|Tchad|Gabon|Maroc|Égypte|Soudan|Tanzanie|Bénin|Niger\b|CEMAC|CEDEAO|BEAC|UEMOA|Sahara|Nil\b|Zambie|Zimbabwe|Mandela|Sankara|Soundiata|Nkrumah",
}
for q in Q:
    tags = set(q.get("series", []))
    if q["theme"] in SERIES_THEMES: tags.add(SERIES_THEMES[q["theme"]])
    texte = q["enonce"] + " " + q["reponse"]
    for id_, motif in MOTS.items():
        if re.search(motif, texte): tags.add(id_)
    if q["enonce"].startswith("Que signifie"): tags.add("sigles")
    if tags: q["series"] = sorted(tags)

assert len({(q["enonce"], q.get("image"), q.get("audio")) for q in Q}) == len(Q)
for q in Q:
    assert len({q["reponse"], *q["faux"]}) == 4, q
for nom_fichier, donnees in (("questions.json", Q), ("intrus.json", I)):
    (RACINE / nom_fichier).write_text("[\n" + ",\n".join("  " + json.dumps(d, ensure_ascii=False) for d in donnees) + "\n]\n", encoding="utf-8")
print(len(Q), "questions,", len(I), "listes intrus")
from collections import Counter
print(dict(Counter(q["theme"] for q in Q)))
print("séries :", dict(Counter(t for q in Q for t in q.get("series", []))))

