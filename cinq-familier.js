// « Cinq à la fois », Familier & dramas : une scène par expression, écrite et relue une par une.
// nuances | scène où on l'entend (ne donne ni le japonais ni la traduction)
// Deux expressions qui partagent une nuance ne sont jamais proposées ensemble : l'une pourrait convenir à la place de l'autre.
// Nuances : A accord, C écoute et compréhension, D déception ou jugement négatif, E irritation, H hésitation, I détachement, L lassitude,
// N refus ou démenti, O rassurer, P enthousiasme ou admiration, Q demande d'explication, R résignation, S surprise, U soulagement, W souci, X reproche ou taquinerie, Z décision.
'use strict';
const TEXT=`
001|DPSUW|Deux amis voient une vague énorme foncer vers leurs serviettes.
002|PU|Les résultats du concours sont affichés, et ton ami y trouve son numéro.
003|PS|Une fillette de cinq ans joue du Chopin devant vous.
004|QS|« J’ai démissionné ce matin. » Ton ami n’en revient pas.
005|DERSW|Le dernier train est parti. Ton ami fixe le panneau et marmonne.
006|CQS|« Il paraît qu’un nouveau café ouvre en bas. » Ta voisine lève un sourcil.
007|NQSX|Tu annonces à ta sœur que tu te maries le mois prochain.
008|DENPS|Un joueur marque depuis son propre camp, à la dernière seconde.
009|SUX|Tu surgis derrière ton ami dans le couloir, et il fait un bond.
010|QS|Ton ami a mal entendu et retire ses écouteurs.
011|QSX|« Je ne viendrai pas samedi. » Ton amie veut une explication.
012|EQSX|Ton ami relit trois fois un message, les sourcils froncés.
013|ACR|« Le magasin ferme à 19 heures. » Ton ami en prend note.
014|AC|Tu expliques un tour de magie, et tout s’éclaire pour ton ami.
015|AC|« En train, on éviterait les bouchons. » Ton ami reconnaît que l’argument tient.
016|AC|« Il fait bon, ce soir. » Ton amie partage ton avis.
017|ACHP|« Tu es fier de ta note ? » Ton ami répond avec modestie.
018|DHIOX|Deux amis se disputent à table, et un troisième tente de les apaiser.
019|DLORZ|L’orage annule le pique-nique. Ton ami replie la nappe sans râler.
020|DLORZ|Le musée est fermé pour travaux. Ton amie te regarde en haussant les épaules.
021|CDEIN|« Qu’est-ce qui ne va pas ? » Un adolescent répond sans lever les yeux.
022|AIOZ|« Thé ou café ? » Ton ami te laisse trancher.
023|EILNR|On raconte à ta sœur la vie d’une star, et elle bâille.
024|AOP|Une amie doute de sa nouvelle coupe de cheveux, et sa copine l’encourage.
025|ACP|Tu montres à ton ami les photos de ton nouvel appartement.
026|PU|Un bain chaud, la neige dehors, une bière fraîche : ton ami est aux anges.
027|DHIN|« Alors, ce film ? » Ton ami fait la moue.
028|HP|Ton ami s’attarde dans un petit café. Le lieu lui plaît, sans raison précise.
029|DHQSW|Le moteur fait un drôle de bruit, et ton ami tend l’oreille.
030|DELNRX|Troisième week-end de travail d’affilée : ta sœur jette son sac par terre.
031|EILNRXZ|La dispute tourne en rond, et quelqu’un y met fin d’un mot.
032|DLNRWZ|Au trentième kilomètre, le coureur s’assied au bord de la route.
033|DLRW|Après trois nuits blanches, ton collègue pose la tête sur son clavier.
034|DELRX|Encore une réunion sur le même sujet : ton collègue lève les yeux au ciel.
035|DEILNR|Il faut remplir douze pages de formulaires, et ton frère traîne les pieds.
036|DELX|L’ordinateur plante pour la cinquième fois, et ton ami tapote la table du bout des doigts.
037|DELX|Quelqu’un a rayé sa voiture exprès, et ton ami serre les poings.
038|DELNX|On veut encore faire chanter ton ami au karaoké, et il joint les mains.
039|ELNX|Un garçon chatouille sa grande sœur, et elle se débat.
040|ELNX|Deux élèves font les idiots pendant l’exercice d’évacuation, et le moniteur hausse le ton.
041|DNQSX|« Le loyer double le mois prochain. » Ton ami attend que tu te mettes à rire.
042|DELQRSX|L’imprimante se bloque, comme hier et avant-hier.
043|DELRSX|Un enfant renverse son verre, et sa mère soupire en souriant.
044|DELNX|Il l’invite à sortir pour la cinquième fois de la journée, et elle perd patience.
045|DELNX|Les voisins font la fête à deux heures du matin.
046|EQSX|Quelqu’un passe devant tout le monde dans la file.
047|EQSX|Ta mère te trouve à quatre pattes sous la table.
048|HNRWZ|Le ciel noircit au pied du sentier, et ton ami préfère faire demi-tour.
049|AIORZ|Il manque un œuf pour le gâteau, et ton amie se lance quand même.
050|INOR|Tu as cassé une tasse, et tu demandes pardon trois fois.
051|INOX|« Il n’a pas mis de cœur dans son message… » Ton ami te taquine un peu.
052|INOX|Tu imagines dix catastrophes avant un simple rendez-vous, et ton ami sourit.
053|DNOX|« Je meurs de faim ! » Pourtant, tu as mangé il y a une heure.
054|INORX|« Je crois qu’on nous suit. » Ton ami se retourne : la rue est vide.
055|ELORXZ|Son petit ami a encore oublié son parapluie, et elle lui tend le sien en souriant.
056|DELRSX|Le chat a encore volé le poisson, et ta tante le gronde sans y croire.
057|ACP|Tu gagnes ta première partie d’échecs, et ton adversaire te salue de la tête.
058|ACP|Le grand champion gagne encore, et le public applaudit sans être étonné.
059|ACP|Ton amie, pâtissière de métier, apporte un gâteau splendide.
060|DOPRSW|Le ballon frappe le poteau et ressort.
061|ACDRZ|Ton ami avait prévu la pluie, et les premières gouttes tombent.
062|HNRZ|Ton amie a déjà sa carte bancaire en main, puis elle repose la robe.
063|DHQSW|Ton ami a perdu son passeport la veille du départ.
064|DHRW|Le distributeur n’accepte pas les billets, et ta tante n’a pas de monnaie.
065|HIQWZ|Ton ami parcourt lentement le menu, un doigt sur les lèvres.
066|AIORZ|Les rideaux sont un peu trop courts, mais ton ami les garde.
067|AC|« Le lundi matin devrait être interdit. » Un copain de classe est à fond avec toi.
068|AC|« Sans café, je ne vaux rien le matin. » Ton amie vit la même chose.
069|DENSX|« Et si on mettait du ketchup sur les sushis ? » Ton ami est catégorique.
070|INOSX|On demande à ta sœur si elle sort avec le voisin, et elle agite la main en riant.
071|HNQSW|On raconte que le voisin si discret serait un célèbre cambrioleur.
072|HNOQSW|La porte de la vieille maison a grincé toute seule, et ton ami rit jaune.
073|DEPSW|Un pigeon frôle la tête de ton ami.
074|DPSUW|Ton amie ouvre les volets : trente centimètres de neige.
075|CIPQS|« Les poulpes ont trois cœurs. » Ton amie t’écoute avec curiosité.
076|ACS|Tu racontes d’où vient le nom de ta rue, et ton ami hoche la tête.
077|CQS|« En fait, je suis né à Kyōto. » Ton ami l’ignorait.
078|AC|Tu montres à ton amie comment marche l’autocuiseur, et ta réponse l’éclaire.
079|PU|Ton ami allait partir sous l’averse, et tu lui prêtes un parapluie.
080|PU|Le portefeuille disparu était simplement au fond du sac.
081|DRW|Le concert affiche complet, et ton amie range son téléphone.
082|DELRSW|Il rate son bus, il pleut, et sa semelle se décolle.
083|DELRW|Toutes les caisses avancent, sauf celle que ton ami a choisie.
084|PSU|Ton ami trouve un billet oublié dans un vieux manteau.
085|AP|Ton amie sort d’un concert, les yeux brillants.
086|AP|Un lycéen essaie ses nouvelles baskets et saute sur place.
087|AP|Un chaton s’endort dans une chaussure, et ta nièce fond.
088|AHIPZ|« Et si on dînait de crêpes ? » Pour ton ami, l’idée tient la route.
089|DENXZ|On propose à ton ami de porter des chaussettes dans ses sandales.
090|IORZ|Vous n’avez ni plan ni réservation, et ton ami garde le sourire.
091|OX|Ton ami est raide comme un piquet devant le photographe.
092|INO|Tu enfiles ton manteau en courant, et ton amie te fait signe de ralentir.
093|HINORZ|« Papa, on l’achète quand, ce chien ? » Il reste très vague.
094|AHIPZ|« On part à la mer dimanche ? » L’idée tente ton ami, mais il ne promet rien.
095|DHNQW|« Tu crois que ce pull lui plairait ? » Ton amie penche la tête.
096|ACP|Tu retrouves enfin le nom de l’acteur, et ton ami confirme.
097|AC|« Ce restaurant est vraiment trop cher. » Ton amie le pense depuis longtemps.
098|ACH|« Il est timide, tout simplement. » Ton ami envisage cette explication.
099|CQS|« J’ai vu ce film quinze fois. » Ton ami ouvre de grands yeux.
100|HQW|Ton ami a le titre de la chanson sur le bout de la langue.
101|HQW|Un passant demande son chemin à ton ami, qui cherche ses mots.
102|INORZ|« Tu voulais me dire quelque chose ? » Ton amie se ravise.
103|AIOZ|« Qu’est-ce que je te rapporte à boire ? » Ton ami n’est pas difficile.
104|NOPX|« Je suis nul en japonais. » Ton amie proteste gentiment.
105|NX|On appelle ton ami Tanaka, mais son nom est Tanabe.
106|AP|Vous avez accroché des lampions dans le salon, et ton ami recule pour les voir.
107|PU|L’hôpital appelle : les résultats sont bons. Ton amie pose la main sur son cœur.
108|AOPZ|Avant votre petit spectacle, ton ami secoue les bras et sourit à la troupe.
109|CHQSW|Vous parlez de vacances, et un souvenir revient soudain à ton ami.
110|LOPU|L’entraînement est fini, et les joueurs se séparent devant le gymnase.
111|ACINOPR|« Je peux m’asseoir ici ? » Ton voisin de train répond en souriant.
112|DHNRW|« Tu viens boire un verre ce soir ? » Ta collègue baisse les yeux et ne finit pas sa phrase.`;
export const FAMILIER=Object.fromEntries(TEXT.trim().split('\n').map(l=>{const [n,tags,cue]=l.split('|');return ['F'+n,{cue,tags,near:[]}];}));
