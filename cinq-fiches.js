// « Cinq à la fois », expressions du Quotidien : une fiche par expression, écrite et relue une par une.
// situation (ne donne ni le japonais ni la traduction) | sorte de mot | mot à retrouver, en japonais, kana et rōmaji | voisines
// Sans mot : expression d'un seul bloc, retrouvée à l'oreille. Voisines : réponses qui pourraient aussi convenir, jamais proposées ensemble.
// Sortes : n nom, v verbe, x négation, t demande en -te, o proposition, p passé, g action en cours, a adjectif, k adjectif en -ku, d adverbe, q question, s endroit.
'use strict';
const TEXT=`
001|Le réveil a sonné trois fois et tu es encore sous la couette. Tu te parles à toi-même.|x|起きない|おきない|okinai|005
002|Ton invité te rejoint dans la cuisine, au saut du lit.|p|寝た|ねた|neta|003 101
003|Il y a eu de l’orage cette nuit. Tu demandes à ton amie si elle a réussi à fermer l’œil.|p|眠れた|ねむれた|nemureta|002 101 094
004|On te secoue à six heures du matin. Tes yeux se referment tout seuls.|d|まだ|まだ|mada|061 062 063 119
005|Il est très tôt, et ton ami s’assied déjà au bord du lit. Ça t’étonne.|v|起きる|おきる|okiru|001
006|La cafetière est pleine. Tu penses à la personne à côté de toi.|v|飲む|のむ|nomu|007 102 104
007|Au salon de thé, ton amie hésite devant la carte. Tu lui souffles une idée.|n|お茶|おちゃ|ocha|006 091 092
008|Il est huit heures et tu mets la table. Ton ami n’a encore rien avalé.|n|朝ごはん|あさごはん|asagohan|009 010 103
009|Le frigo est plein, mais personne n’a d’idée pour ce soir.|q|何|なに|nani|008 010 054 089 099
010|Vous marchez depuis des heures et il est midi passé. Tu penses à l’estomac de ton ami.|n|お腹|おなか|onaka|008 009 011 060 061
011|Tu n’as rien avalé depuis hier soir, et ton ventre gargouille.|p|すいた|すいた|suita|009 010 012
012|On t’appelle pour le dîner, mais tu viens de prendre un gros goûter.|x|すいてない|すいてない|suitenai|011 013 016 095
013|On veut te resservir, mais ton troisième bol t’a suffi.|a|いっぱい|いっぱい|ippai|012 018 095
014|La minuterie du four affiche encore 10:00. Tu préviens toute la famille.|v|食べる|たべる|taberu|015 103
015|Ça mijote et on s’impatiente. Tu soulèves le couvercle : encore un tout petit peu.|d|もうすぐ|もうすぐ|mōsugu|014 036 103
016|Un appel te retient et le plat refroidit. Tu ne veux pas que l’autre t’attende.|d|先に|さき に|saki ni|103 081
017|Tu joins les mains devant ton bol, juste avant la première bouchée.|||||018 019
018|Ton bol est vide, tu reposes tes baguettes et tu vas te lever de table.|||||013 017 019
019|Première bouchée de rāmen : ton visage s’éclaire.|||||017 018
020|Tu goûtes la soupe : la main a été lourde sur la sauce soja.|a|しょっぱい|しょっぱい|shoppai|019 106
021|Tu enfiles tes baskets pour te dégourdir les jambes dans le quartier. Tu préviens chez toi.|n|散歩|さんぽ|sanpo|022 023 117
022|Tu t’absentes une petite heure, sans dire où tu vas.|d|ちょっと|ちょっと|chotto|021 023
023|Tes chaussures sont mises, ta main est sur la poignée. C’est la formule de tous les matins.|||||021 022 024 034 075
024|On te lance « ittekimasu » depuis l’entrée. Tu réponds.|||||023 026 096
025|Tu pousses la porte de chez toi après ta journée. Tu lances la formule habituelle.|||||026 061
026|On te lance « tadaima » depuis l’entrée. Tu réponds.|||||024 025
027|Le frigo se vide et il faudra bien s’en occuper. Tu voudrais fixer un moment avec l’autre.|q|いつ|いつ|itsu|028 029 071 124
028|Tu pars au supermarché et tu te demandes ce qui manque à la maison.|v|買う|かう|kau|027
029|Tu veux préparer un chocolat chaud, mais la bouteille est vide.|n|牛乳|ぎゅうにゅう|gyūnyū|030
030|Tu secoues la boîte de biscuits : rien ne tombe.|d|もう|もう|mō|029
031|Le magasin est loin et tu as déjà les clés de contact en main. Tu consultes l’autre.|n|車|くるま|kuruma|032 033
032|Le restaurant est à dix minutes et il fait doux. Tu proposes de laisser les vélos au garage.|t|歩いて|あるいて|aruite|031 033 117
033|Le film commence bientôt et vous traînez encore au café. Tu glisses une suggestion.|d|そろそろ|そろそろ|sorosoro|031 032 034 070 071 030
034|Vous avez assez attendu. Tu te lèves : c’est décidé.|o|行こう|いこう|ikō|023 033 037 038
035|Ton ami file devant toi dans la rue, beaucoup trop vite.|||||036
036|Tu remontes chercher ton portefeuille. L’autre patiente sur le trottoir.|t|待ってて|まってて|mattete|015 035 037
037|On t’écrit que la table est prise et que tout le monde est là, sauf toi.|d|すぐ|すぐ|sugu|036 038 078 030 033
038|On crie ton nom depuis la cuisine. Tu réponds en criant toi aussi.|d|今|いま|ima|037 078 030 033
039|Tu essaies de déplacer une armoire, et elle ne bouge pas.|t|手伝って|てつだって|tetsudatte|040 108
040|Tu as les mains prises et tu tends un paquet à ton ami.|n|お願い|おねがい|onegai|039 046 110
041|Les éboueurs passent demain matin. Tu voudrais que l’autre s’en charge.|n|ゴミ|ゴミ|gomi|040
042|Le panier à linge déborde et il fait grand soleil.|n|洗濯|せんたく|sentaku|043 044
043|Des invités arrivent demain, et il y a de la poussière partout.|n|掃除|そうじ|sōji|042 044
044|Les jouets et les livres traînent par terre. Vous vous y mettez ensemble.|||||042 043
045|Tu aides un ami à emménager, un carton dans les bras.|q|どこ|どこ|doko|046 092 114
046|Un ami t’apporte un colis et ne sait pas quoi en faire. Tu montres la table.|t|置いといて|おいといて|oitoite|040 045
047|On étouffe dans la pièce. Tu te lèves, mais tu demandes avant d’agir.|n|窓|まど|mado|049
048|Le soir tombe sur la terrasse et tu cherches ton pull.|a|寒い|さむい|samui|049
049|Plein mois d’août, pas un souffle d’air. Tu engages la conversation.|a|暑い|あつい|atsui|047 048 052
050|Tu ouvres les rideaux : le trottoir est trempé et les gens courent.|n|雨|あめ|ame|051 052 123
051|Le ciel est noir et ton ami s’apprête à partir les mains vides.|n|傘|かさ|kasa|050 069 123
052|Ciel bleu et soleil dès le matin. Tu fais la conversation.|n|天気|てんき|tenki|049 050
053|Soirée canapé. Tu veux connaître le programme des chaînes.|n|テレビ|テレビ|terebi|054 055
054|La plateforme propose des centaines de films, et vous n’avez rien choisi.|v|見る|みる|miru|009 053 055 089 091
055|Tu tombes sur le film parfait et tu mets fin aux hésitations.|o|見よう|みよう|miyō|053 054 056 057
056|Tu lis le dos d’un roman, et il te fait envie.|a|おもしろそう|おもしろそう|omoshirosō|055
057|L’épisode d’hier s’est arrêté en plein suspense. Vous revoilà devant l’écran.|n|続き|つづき|tsuzuki|055 058
058|Le générique défile, il est tard, mais tu n’as pas envie d’arrêter.|n|一話|いちわ|ichiwa|057 059
059|Vous étudiez depuis ce matin. Tu refermes les cahiers.|n|今日|きょう|kyō|058 061 113 118
060|Tu jardines depuis deux heures. Tu poses tes outils quelques minutes.|v|休む|やすむ|yasumu|061 098 118 119
061|Tu t’effondres sur le canapé après une longue journée de travail.|||||004 025 060 062 119
062|Il est 22 heures, et tu bâilles devant le film.|k|眠く|ねむく|nemuku|004 061 063 064 119
063|Minuit. Tu te lèves du canapé : la soirée est finie pour toi.|v|寝る|ねる|neru|062 064 065 119
064|L’autre veut finir son film, mais toi, tu montes déjà.|d|先に|さき に|saki ni|062 063 065 075
065|Tout le monde gagne sa chambre. Tu dis un dernier mot dans le couloir.|||||063 064 066
066|Tu es déjà au lit, et la lampe du couloir te gêne.|n|電気|でんき|denki|065 120 122
067|Avant de monter dormir, tu penses aux portes et aux fenêtres de la maison.|n|戸締まり|とじまり|tojimari|066 068
068|Vous êtes déjà sur le palier, et tu regardes la serrure.|n|鍵|かぎ|kagi|067 069
069|Vous quittez l’hôtel. Tu penses au chargeur et au passeport de ton ami.|n|忘れ物|わすれもの|wasuremono|051 068 070
070|Le taxi attend en bas et ton ami est encore dans la salle de bains.|n|準備|じゅんび|junbi|033 069 112
071|Vous prenez le train demain matin. Tu veux savoir quand quitter la maison.|v|出る|でる|deru|027 033 072
072|Ton ami part travailler. Tu veux savoir pour quand préparer le dîner.|v|帰る|かえる|kaeru|071 073
073|Ton ami a une réunion en fin de journée. Tu te demandes s’il faut l’attendre pour dîner.|k|遅く|おそく|osoku|072 074
074|Ta réunion s’éternise. Tu appelles à la maison pour qu’on ne t’attende pas.|v|なる|なる|naru|073 075 081
075|La fête continue, mais toi, tu prends ton manteau.|v|帰る|かえる|kaeru|023 034 064 074 071
076|Tu attends devant la gare et tu ne vois pas ton ami. Tu l’appelles.|d|今|いま|ima|077 079
077|Ton ami a pris le train ce matin. Tu lui écris pour savoir si le trajet est terminé.|p|着いた|ついた|tsuita|076 112
078|Tu es dans le bus, et on te demande si tu as oublié le rendez-vous.|g|向かってる|むかってる|mukatteru|037 038
079|Vous roulez depuis longtemps, et tu voudrais savoir ce qu’il reste de trajet.|q|何分|なんぷん|nanpun|076 077 124
080|Tu as une longue histoire à raconter à ton amie, et tu n’aimes pas écrire.|n|電話|でんわ|denwa|081 082
081|On t’appelle en pleine réunion. Tu chuchotes une réponse rapide.|d|あとで|あと で|ato de|074 080 109
082|Ton ami n’a pas regardé son écran. Tu lui signales ce qui l’y attend.|p|送った|おくった|okutta|080 083
083|Tu as envoyé une photo ce matin, et personne n’a réagi.|||||082 084 085
084|Une rumeur court dans le quartier. Tu te demandes si elle est arrivée jusqu’à ton ami.|||||083 085
085|Tu parles d’un petit restaurant, et ton ami fait une drôle de tête.|||||083 084
086|On te demande comment s’appelle cet acteur. Aucune idée.|||||088
087|On te montre comment faire, et tout est clair.|||||095 109 110
088|On te répète la règle du jeu pour la troisième fois, et c’est toujours flou.|||||086 090
089|Le restaurant est fermé. Tu te tournes vers l’autre pour décider.|||||009 054 090 091 099 100
090|Tes clés ont disparu, il fait nuit, et tu paniques.|||||088 089 111 114
091|Tu montres deux chemises à ton ami.|q|どっち|どっち|dotchi|007 054 089 092 093 009
092|Tu montres la table près de la fenêtre et tu attends l’accord de l’autre.|s|こっち|こっち|kotchi|007 045 091 093 125
093|Tu as plié les serviettes à ta façon et tu montres le résultat.|||||091 092 094 125
094|Ton ami vient de trébucher dans l’escalier.|||||003 093 095
095|On s’inquiète parce que tu as toussé. Tu rassures tout le monde.|||||012 013 087 094 125
096|Ton ami prend la route de nuit, sous la pluie.|||||024 097
097|Ton amie sort de maladie et veut déjà tout nettoyer.|||||096 098
098|Ton invitée veut débarrasser la table. Tu préfères qu’elle reste assise.|||||060 095 097 118
099|Dimanche matin, rien n’est prévu. Tu interroges l’autre.|n|今日|きょう|kyō|009 054 089 100 118
100|Vous allez vous coucher sans avoir rien prévu pour la suite du week-end.|n|明日|あした|ashita|065 089 099
101|Il est sept heures, et tu retrouves ta famille dans la cuisine.|||||002 003
102|Tu remplis la cafetière et tu l’annonces à la maison.|v|入れる|いれる|ireru|006
103|Tout est sur la table. Tu appelles la famille.|p|できた|できた|dekita|008 014 015 016 017
104|Le bol de ton invité est vide, et il reste du riz.|n|おかわり|おかわり|okawari|006 008 009 010
105|Devant la casserole, tu tends une cuillère de sauce à ton ami.|n|味見|あじみ|ajimi|020 040 106
106|Un plat rouge vif arrive, et tu te méfies.|a|辛い|からい|karai|020 105
107|Le repas est fini et l’évier déborde. Tu te lèves de toi-même.|n|お皿|おさら|osara|018 108 110
108|Ton amie porte trois sacs de courses.|||||039 107 110
109|On te demande de trier de vieux papiers. Ce n’est pas pressé.|d|あとで|あと で|ato de|081 087 110
110|Ton ami est débordé. Il reste une lettre à poster, et tu la prends.|||||040 087 107 108 109
111|On te parle de ton rendez-vous chez le dentiste… et tu bondis : c’est aujourd’hui !|||||090
112|Ton ami a le nez dans ses devoirs depuis une heure. Tu passes la tête par la porte.|p|終わった|おわった|owatta|070 077 113 103
113|Tu poses ton pinceau : le mur est repeint.|p|終わった|おわった|owatta|059 112 103
114|Tu avais tes lunettes il y a cinq minutes, et tu te grattes la tête.|p|置いた|おいた|oita|045 090 115
115|Tu voulais passer un appel, mais tes poches sont vides.|n|スマホ|スマホ|sumaho|076 114 116
116|L’écran de ton téléphone affiche 3 %.|n|充電|じゅうでん|jūden|115
117|Il fait doux après le dîner. Tu as envie de prendre l’air à deux.|n|散歩|さんぽ|sanpo|021 032 033 034
118|Aucun projet pour le week-end, et c’est très bien ainsi. Tu le dis à l’autre.|d|のんびり|のんびり|nonbiri|059 060 098 099
119|Il est 14 heures, et tes paupières sont lourdes après le déjeuner.|n|昼寝|ひるね|hirune|004 060 061 062 063
120|Le repas est servi, mais tout le monde regarde l’écran.|n|テレビ|テレビ|terebi|066 121
121|La musique couvre la conversation.|k|小さく|ちいさく|chiisaku|120
122|Le jour baisse, et tu n’arrives plus à lire.|n|電気|でんき|denki|066
123|Vous vous êtes abrités sous un porche. Ton ami jette un œil dehors.|p|やんだ|やんだ|yanda|050 051 052 112 113
124|Tu n’as pas ta montre, et tu crains de rater ton train.|q|何時|なんじ|nanji|071 079
125|Ton ami accroche ton tableau au mur et attend ton avis. Pour toi, c’est bon.|||||087 092 093 095`;
export const FICHES=Object.fromEntries(TEXT.trim().split('\n').map(l=>{const [n,cue,sort,jp,kana,romaji,near]=l.split('|');return ['Q'+n,{cue,sort,word:jp?{jp,kana,romaji}:null,near:near?near.split(' ').map(x=>'Q'+x):[]}];}));
// Mots en plus, pour les sortes trop peu nombreuses : ils ne servent que de fausses réponses.
export const EXTRA=Object.fromEntries(Object.entries({x:'行かない いかない ikanai,見ない みない minai',t:'消して けして keshite,見せて みせて misete',o:'食べよう たべよう tabeyō,寝よう ねよう neyō',g:'食べてる たべてる tabeteru,見てる みてる miteru,寝てる ねてる neteru',k:'寒く さむく samuku,暑く あつく atsuku',s:'そっち そっち sotchi,あっち あっち atchi'}).map(([k,v])=>[k,v.split(',').map(w=>{const [jp,kana,romaji]=w.split(' ');return {jp,kana,romaji};})]));
