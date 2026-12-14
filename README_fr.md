<p align="center">
  <img src="./icon.svg" alt="Logo Parakeet Web" width="128" height="128" />
</p>

# Parakeet Web

**[English](./README.md) | [Français](./README_fr.md)**

> ⚠️ **PROJET EXPÉRIMENTAL EN COURS** – Réalisé avec soin mais avec l'IA. Attendez-vous à des bugs, des changements cassants et des aspérités.

**Essayez-le maintenant sur [parakeetweb.olicorne.org](https://parakeetweb.olicorne.org/) :** rien à installer, aucun compte à créer, aucune publicité, aucun pistage personnel ni intersites. Fonctionne partout où Chrome est installé, et toute la transcription se fait localement dans votre navigateur.

Réalisé par Olivier Cornelis, psychiatre et développeur / data scientist ([bio](https://olicorne.org)).

---

## Table des matières

- [Fonctionnalités](#fonctionnalités)
- [Démarrage rapide](#démarrage-rapide)
- [Fonctionnalités en détail](#fonctionnalités-en-détail)
  - [Mode dictée](#mode-dictée)
  - [Correction des noms de médicaments](#correction-des-noms-de-médicaments)
  - [Identification des locuteurs](#identification-des-locuteurs)
  - [Appareils de dictée (SpeechMike)](#appareils-de-dictée-speechmike)
  - [Transcription en direct](#transcription-en-direct)
  - [Renforcement de phrases](#renforcement-de-phrases)
  - [Microphone distant (téléphone comme micro)](#microphone-distant-téléphone-comme-micro)
  - [Banc d'essai](#banc-dessai)
- [Performances et matériel](#performances-et-matériel)
  - [Performances sur du matériel ordinaire](#performances-sur-du-matériel-ordinaire)
  - [Un moteur CPU compilé pour cette application](#un-moteur-cpu-compilé-pour-cette-application)
  - [Choisir entre CPU et GPU](#choisir-entre-cpu-et-gpu)
  - [Configuration automatique : mesurer plutôt que supposer](#configuration-automatique--mesurer-plutôt-que-supposer)
- [Auto-hébergement](#auto-hébergement)
  - [Proposer plusieurs modèles](#proposer-plusieurs-modèles)
  - [Relais des modèles HuggingFace](#relais-des-modèles-huggingface)
  - [Serveur d'API compatible OpenAI](#serveur-dapi-compatible-openai)
- [Dépannage](#dépannage)
  - [Réinitialiser l'application](#réinitialiser-lapplication)
  - [Débogage mobile](#débogage-mobile)
- [Le projet](#le-projet)
  - [Architecture](#architecture)
  - [Dépôts liés](#dépôts-liés)
  - [Journal des modifications](./app/ui/changelog/)
  - [Licence](#licence)
  - [Remerciements](#remerciements)
  - [Crédits](#crédits)

---

Reconnaissance vocale dans le navigateur, fonctionnant entièrement côté client grâce au modèle [Parakeet TDT 0.6B v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3) de NVIDIA (converti au format ONNX par [istupakov](https://huggingface.co/istupakov/parakeet-tdt-0.6b-v3-onnx), puis re-quantizé et optimisé au niveau du graphe pour cette application) sur le backend WASM (CPU). Le modèle par défaut est [moondream/parakeet-ultra](https://huggingface.co/moondream/parakeet-ultra), un v3 entraîné plus longuement, construit de la même façon sous [Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx).

**Le déploiement de référence propose trois modèles**, et l'on passe de l'un à l'autre depuis le sélecteur de modèle de la barre latérale (voir [Proposer plusieurs modèles](#proposer-plusieurs-modèles)) :

- [**Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx**](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx) (celui par défaut) : un export ONNX de [moondream/parakeet-ultra](https://huggingface.co/moondream/parakeet-ultra), un Parakeet TDT 0.6B v3 entraîné plus longuement. Sur la partition de validation FLEURS complète de 25 langues (glouton, int8), il obtient un WER macro de 11,57 % contre 13,14 % pour l'export v3 simple ([Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx), qu'il remplace et qui n'est plus proposé). `?model=ultra`.
- [**Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx**](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx) : le parakeet-ultra de moondream (un Parakeet TDT 0.6B v3 post-entraîné) affiné sur de la parole médicale française afin de mieux transcrire les sujets médicaux. Tout s'exécutant dans votre navigateur, la dictée médicale ne quitte jamais votre machine. Un lien peut le sélectionner directement avec `?model=ultra-ultimed-v1`. Il s'agit d'UltiMed **v1**, le modèle médical par défaut. [Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx) (`?model=ultra-ultimed-v2.1`), publié le 2026-12-07, est une alternative prise en charge sur les instances qui le proposent : un réentraînement sur [Olicorne/UltiMed-ASR-FR-v2](https://huggingface.co/datasets/Olicorne/UltiMed-ASR-FR-v2) avec la recette de la v1, meilleur que la v1 en dictée réelle (WER sur vraie voix 9,5 contre 11,3, anglais 5,7 contre 7,4, noms de médicaments à égalité). Il remplace UltiMed v2, qui donnait souvent des résultats bien moins bons sur de la vraie dictée. L'identifiant de la v2 `Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2-onnx` (renommé sur le hub) est lu par l'application comme la v2.1, et les anciens identifiants `Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-onnx` et `Olicorne/parakeet-tdt-0.6b-v3-UltiMed-onnx` comme la v1 : réglages enregistrés, anciens liens et anciennes valeurs de `VITE_MODEL_REPO` continuent donc de fonctionner.
- [**Olicorne/parakeet-tdt-0.6b-v3-redux-onnx**](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-redux-onnx) : un export ONNX de [moondream/parakeet-redux](https://huggingface.co/moondream/parakeet-redux), dont les poids de l'encodeur sont ternaires (chaque poids vaut -a, 0 ou +a). Un encodeur sur 2 bits y est donc sans perte, et ce dépôt fournit aussi **w2a8**, un encodeur de 190 Mo, environ un tiers du téléchargement int8, qui obtient un WER macro de 12,64 % sur la même partition, identique à Redux en int8 et en fp32. `?model=redux`.

Les trois figurent, avec le reste de la chaîne, dans [Dépôts liés](#dépôts-liés).

![](./image.png)

## Fonctionnalités

| Fonctionnalité | Détails |
|---|---|
| 🔒 **100% privé** | Fonctionne entièrement dans votre navigateur, et aucun audio ne quitte jamais votre appareil |
| ⚡ **Fonctionne partout (WASM int8)** | La transcription s'exécute sur le backend WASM (CPU) avec un encodeur int8, donc elle marche dans tout navigateur moderne sans GPU, confortablement plus vite que le temps réel sur une machine courante. Si votre machine a un GPU, l'application mesure les deux voies dessus et ne bascule vers WebGPU que si c'est nettement plus rapide ([Choisir entre CPU et GPU](#choisir-entre-cpu-et-gpu)) |
| 🧵 **Encodage parallèle** | Sur les enregistrements longs, les segments audio sont encodés en parallèle dans des workers en arrière-plan pendant que le fil principal décode, ce qui met à profit les cœurs inutilisés. Activé par défaut sur les machines capables (8 cœurs et plus, 8 Go de RAM et plus ; cela consomme plus de mémoire car chaque worker garde sa propre copie de l'encodeur) et désactivable dans les réglages. Le gain dépend du nombre de cœurs réellement libres : sur une machine chargée, répartir le budget de threads entre plusieurs workers peut finir plus lent que le chemin simple, donc testez les deux sur vos fichiers longs si les derniers pourcents comptent |
| 🎙️ **Téléphone comme micro** | Utilisez votre téléphone comme microphone sans fil via WebRTC chiffré de bout en bout |
| ⏱️ **Transcription en direct** | Mode streaming optionnel : le texte apparaît au fur et à mesure que vous parlez, les regex de dictée étant appliquées en temps réel |
| 🎯 **Renforcement de phrases** | Oriente le décodeur vers votre propre liste de phrases (noms, jargon, noms de médicaments, acronymes), avec des poids optionnels par phrase. Fonctionne entièrement côté client |
| 🔦 **Recherche en faisceau (beam search)** | Décodage multi-hypothèses optionnel (transcription de fichier) qui permet au renforcement de phrases de récupérer des mots que le décodage glouton aurait écartés ; la valeur par défaut s'adapte à votre appareil (glouton sur téléphone, jusqu'à une largeur de 5 sur ordinateur de bureau) |
| 📝 **Mode dictée** | Post-traite les transcriptions avec des règles regex (vocabulaire médical français, ponctuation, unités) |
| 💊 **Correction des noms de médicaments** | Affichage optionnel qui répare les noms de médicaments que le modèle entend mal (« dolut et gravir » devient « dolutégravir »), et les termes médicaux (« paniculite » devient « panniculite »), avec environ 60 000 règles tirées des erreurs des modèles UltiMed v2 et v2.1 |
| 🔢 **Nombres en chiffres** | Les nombres dictés en toutes lettres sont écrits en chiffres (« vingt-cinq milligrammes » devient « 25 milligrammes », « un virgule cinq » devient « 1.5 »), en français et en anglais. Activé par défaut, avec une case à décocher dans les paramètres |
| 🗣️ **Identification des locuteurs** | Vue optionnelle « qui parle quand » : regroupe la transcription en tours `Premier :`/`Deuxième :`/... colorés, entièrement côté client avec le [Streaming Sortformer](https://huggingface.co/nvidia/Nemotron-3-Diarization) de NVIDIA (dans un worker en arrière-plan sur le CPU, donc sans jamais figer l'interface). Le nombre de locuteurs est détecté automatiquement (jusqu'à 8) et peut être plafonné, les locuteurs en trop étant fusionnés ; renommez un locuteur avec l'étiquette d'un autre pour les fusionner |
| 🕐 **Horodatage des mots** | Horodatage par mot |
| 📁 **Fichier ou micro** | Transcrivez des fichiers audio téléversés ou enregistrez directement depuis votre microphone. Les fichiers téléversés sont décodés en PCM par un **ffmpeg.wasm** intégré localement (chargé à la demande au premier téléversement), afin que le navigateur reproduise à l'octet près le décodage de l'outil en ligne de commande, y compris le rognage du délai/amorçage d'encodeur AAC que le décodeur natif du navigateur ignore (ce qui faisait autrement mal entendre p. ex. « Venlafaxine »). Repli sur le décodeur Web Audio si ffmpeg ne peut pas se charger. Chaque entrée conserve l'audio à partir duquel elle a été transcrite : son menu **⋮** permet donc de le réécouter et de l'enregistrer en WAV mono 16 kHz (en mémoire seulement, il ne survit donc pas à un rechargement) |
| 🎚️ **Contrôles de capture** | Bascules par enregistrement pour la suppression de bruit et le contrôle automatique du gain |
| 🌐 **Interface bilingue** | Interface disponible en anglais et en français, sélectionnée automatiquement selon la langue de votre navigateur (le modèle sous-jacent est lui-même multilingue) |
| 🌗 **Thème jour / nuit** | Suit le réglage du système par défaut ; le bouton soleil / lune en haut de la page le bascule, et le choix est mémorisé sur l'appareil |
| 🧭 **Visite guidée** | Une courte visite des principales commandes se lance à la première visite ; on peut la relancer depuis la fenêtre « À propos » (ou en ouvrant la page avec `?tour=1`) |
| 📦 **Encodeur int8 par défaut** | L'encodeur tourne par défaut en **modèle int8** : depuis le 2026-09-03, c'est une version MatMulNBits 8 bits (902 Mo), int8 sur les poids seulement, les activations étant quantifiées dynamiquement à l'exécution, si bien qu'elle ne demande aucune donnée de calibration. Sa précision égale celle de fp32 sur les deux bancs d'essai, sur les clips courts (FLEURS, 25 langues : WER macro de 12,88 contre 12,85 pour fp32) comme sur les longs passages d'un seul tenant (huit discours : WER global moyen de 8,1 % contre 8,2 % pour fp32), ce qui compte ici car une conversion int8 standard se dégrade fortement au-delà d'environ 30 s. Depuis le sélecteur de précision de l'encodeur, vous pouvez opter pour l'encodeur **fp32 fragmenté** complet (~2,4 Go, environ 35 % plus lent sur la voie CPU d'après les mesures sur la machine de référence, découpé en morceaux de moins de 2 Go par le `scripts/shard-fp32.py` du dépôt du modèle pour qu'il tienne dans le navigateur, et partiellement conservé entre deux chargements : un navigateur refuse de relire plus d'environ 2,1 Go de poids stockés, donc 1,5 Go de l'ensemble est mis en cache et le reste est retéléchargé, ce qui ramène un chargement suivant à environ 0,95 Go transférés au lieu de 2,4 Go) pour une qualité maximale. Une troisième option, **w4a8**, stocke les poids sur 4 bits : 648 Mo, la plus rapide des trois à charger et la meilleure précision sur clips courts par octet proposée (FLEURS 13,67), mais elle est nettement plus faible sur les longs passages d'un seul tenant (WER global moyen de 11,2 % contre 8,1 % pour la version 8 bits) et elle transcrit plus lentement (environ 2,6x le temps réel sur la voie CPU contre 3,6x pour le fp32 du même modèle, et int8 est plus rapide que les deux) car l'encodeur est limité par le calcul et non par les accès mémoire. Une quatrième, **w2a8**, stocke les poids sur 2 bits et n'apparaît que là où le dépôt du modèle la fournit, c'est-à-dire en pratique pour un modèle dont les poids sont ternaires dès le départ ([parakeet-redux](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-redux-onnx)) : elle y est exacte, pas approchée, et son encodeur pèse 190 Mo. Chacune de ces options s'arrête avec un message clair plutôt qu'une rétrogradation silencieuse lorsque le dépôt du modèle ne fournit pas les fichiers correspondants. Le décodeur tourne en fp32 (environ 70 Mo contre 18 Mo pour int8) chaque fois que la source de modèles le fournit, et en int8 sinon : il tourne toujours sur le CPU, où fp32 est aussi rapide qu'int8 avec le lot par défaut de 8 morceaux, et contrairement à int8 il donne la même transcription que les morceaux soient décodés un par un ou regroupés en lot. Sur le backend WebGPU, l'encodeur est en fp16 par défaut (sans perte, ~1,2 Go, moitié moins que fp32), c'est ce qu'un visiteur obtient avant d'avoir choisi quoi que ce soit, et int8, fp32 ou w4a8 peuvent être choisis à la main. int8 tourne sur le GPU parce que l'encodeur int8 livré est construit en MatMulNBits, pour lequel le fournisseur d'exécution GPU a un noyau : mesuré dans l'application sur la machine de référence (RTX 3090 Ti, extrait de 3 minutes, glouton, 3 passes entrelacées chacun), il donne mot pour mot la même transcription que fp32 et encode en 1,8 s contre 2,9 s pour fp32 (médianes), pour un téléchargement environ quatre fois plus petit. fp16 n'est utilisé que sur un GPU qui annonce la fonctionnalité `shader-f16`, car sans elle le modèle se construit puis renvoie une transcription vide ; un GPU sans cette fonctionnalité reçoit int8, toujours sur le GPU. Quand la source de modèles n'héberge pas le fichier, le chargement bascule sur le CPU en int8 avant le moindre octet téléchargé. Aucun de ces cas ne se replie jamais sur fp32 ni sur w4a8, qui ne s'obtiennent qu'à la main (l'un triple presque un téléchargement non demandé, l'autre est le plus faible des encodeurs sur les longs enregistrements). Une précision que ce déploiement ne peut pas fournir n'est pas proposée du tout plutôt que découverte à la fin d'un chargement, et quand int8 lui-même ne se charge depuis aucune source, l'application s'arrête sur un message bloquant qui nomme ce qui manque plutôt que sur un simple « Échec » |
| 📊 **Banc d'essai en un clic** | Une section de la barre latérale mesure tous les moteurs et toutes les précisions que votre appareil peut réellement exécuter, sur un extrait audio livré avec l'application, et produit un rapport anonymisé unique que vous pouvez lire, copier ou (si l'instance les collecte) envoyer pour aider à optimiser l'application pour du matériel comme le vôtre. Voir [Banc d'essai](#banc-dessai) |
| 🐳 **Prêt pour Docker** | Déploiement auto-hébergé en une seule commande |
| 🔌 **API compatible OpenAI** | Mode sans interface optionnel : servez le même pipeline via l'API de transcription audio d'OpenAI (ainsi que les dialectes whisper.cpp et whisper-asr-webservice) pour que des clients existants transcrivent en local, avec le renforcement de phrases et l'identification des locuteurs pilotables par requête. Voir [Serveur d'API compatible OpenAI](#serveur-dapi-compatible-openai) |

> **Prévu :** au fur et à mesure de la maturation du projet, je souhaite à terme ajouter la prise en charge de [WEBCAT](https://github.com/freedomofpress/webcat/) (Web-based Code Assurance and Transparency) pour des garanties de sécurité encore plus fortes, afin que vous puissiez vérifier cryptographiquement que le code exécuté dans votre navigateur est bien celui qui a été réellement publié.

## Démarrage rapide

```bash
# 1. Copiez le fichier d'environnement d'exemple et éditez-le avec vos propres valeurs
cp docker/env.example docker/.env

# 2. Lancez la démo localement avec Docker
sudo docker compose -f docker/docker-compose.yml up
```

3. Rendez-vous ensuite sur `http://localhost:5173`

## Fonctionnalités en détail

### Mode dictée

<details>
<summary><strong>Détails</strong></summary>

Parakeet Web inclut un **mode dictée expérimental** qui post-traite les transcriptions à l'aide de règles regex pour nettoyer la ponctuation dictée et les abréviations d'unités. C'est particulièrement utile pour la dictée médicale en français.

Les règles regex sont la liste de dictée (`rules/dictation_rules.csv`) de [UltiMed-ASR-FR-v2-regex-fixes](https://github.com/UltiMed-Org/UltiMed-ASR-FR-v2-regex-fixes), qui suit sa branche `main` pour que chaque démarrage du conteneur récupère les dernières règles. Elles viennent du [dépôt murmure-regex](https://framagit.org/interhop/murmure-regex) de l'association à but non lucratif [interhop.org](https://interhop.org/), écrit à l'origine pour le logiciel [Murmure](https://github.com/Kieirra/murmure), que ce dépôt remplace. Le CSV est téléchargé au démarrage du conteneur.

Les règles sont en français et couvrent la ponctuation et la mise en page dictées (virgule, à la ligne, paragraphe suivant, parenthèses, guillemets) et les constantes et unités (`tension 120 80` devient `TA : 120/80`). Les corrections de médicaments et de termes médicaux sont une étape à part (les règles de correction du même dépôt).

Cette fonctionnalité est très précoce et s'améliorera rapidement.

#### Comment ça marche

- **Docker** : le script d'entrée télécharge `rules/dictation_rules.csv` de [UltiMed-ASR-FR-v2-regex-fixes](https://github.com/UltiMed-Org/UltiMed-ASR-FR-v2-regex-fixes) (dernière version de `main`) à chaque démarrage du conteneur.
- **Frontend** : l'application charge les règles CSV au démarrage via un fichier manifeste et les applique comme des remplacements JavaScript `RegExp`. Après le traitement regex, chaque ligne est débarrassée des espaces de début/fin et sa première lettre est mise en majuscule. Deux modes d'affichage sont disponibles par transcription : **Brut** et **Dictée** (nettoyé par regex).
- **Source regex personnalisée** : définissez la variable d'environnement `DICTATION_REGEX_SOURCE` pour remplacer l'URL par défaut. Il peut s'agir de l'URL https d'un fichier `.csv`, d'une URL de dépôt compatible GitLab contenant `regex.csv` (par ex. `https://framagit.org/interhop/murmure-regex`, désormais obsolète) ou d'un chemin de dossier local contenant des fichiers regex CSV (par ex. `/path/to/my/regex-csvs`). Cela vous permet d'itérer sur les règles regex localement sans attendre les changements en amont.

</details>

### Correction des noms de médicaments

<details>
<summary><strong>Détails</strong></summary>

Le modèle entend parfois un nom de médicament comme des mots ordinaires (« dolut et gravir » au lieu de « dolutégravir », « missile de garde » au lieu de « Mysildecard »). La case **Corriger les noms de médicaments mal entendus**, dans la section Général des paramètres, ajoute un affichage **Médicaments**, à droite de **Brut**, sur chaque transcription : il réécrit ces erreurs, ainsi que les termes médicaux mal orthographiés (« paniculite » au lieu de « panniculite »), avec 45 112 règles : 4 145 règles de noms de médicaments, puis 38 864 règles de termes médicaux (36 177 dictionnaire, 2 502 PARHAF, 138 PARROT, 47 acronymes), puis 2 103 règles écrites à la main (`scanner lodose` -> `scanner low-dose`, `ceresta` -> `Seresta`) EN DERNIER, dans cet ordre. Les règles apprises viennent des erreurs du modèle UltiMed v2, de sa quantification w4a8 et du fine-tune redux sur tous les splits du corpus UltiMed v2, test compris, plus les règles v1 réécrites dans l'orthographe v2 : elles sont donc une liste de corrections pour chaque erreur vue sur ce jeu de données, pas une mesure de leur généralisation. Ensemble, elles ne modifient aucune des 602 776 étiquettes correctes du jeu de données entier et 0 des 1 662 transcriptions VoxPopuli en français, mais elles réécrivent 67 des 100 000 phrases de presse en français (environ 0,07 %, dont la moitié à cause des conventions d'orthographe écrites à la main : `cardio-vasculaire` -> `cardiovasculaire`) : attendez-vous à une surcorrection occasionnelle sur du français général. Sur les clips dictés par l'auteur du modèle (206 clips, 3 544 mots, int8 greedy), les seules règles de médicaments font baisser le WER du modèle UltiMed de 8,69 % à 7,76 % et de parakeet-ultra de 24,52 % à 22,35 %, et les 45 110 règles (dépôt de regex v2.0.2) ensemble le font baisser à 7,51 % et 21,47 % (mieux sur 38 clips et moins bien sur 3 pour UltiMed, mieux sur 89 et moins bien sur 1 pour parakeet-ultra). Le mode dictée médicale active ce réglage, et l'application s'en souvient sinon.

- L'affichage s'applique au texte brut **avant** les regex de la Dictée, car les règles ont été apprises sur la sortie brute du modèle. Chaque affichage se bascule par transcription : désactiver Médicaments montre ce que le modèle a réellement entendu. La copie, la copie automatique et l'aperçu en direct utilisent les mêmes couches que l'affichage.
- Avec la vue de débogage du décodeur activée (paramètres Débogage), l'affichage **Debug** d'une transcription dessine chaque réécriture au-dessus des tokens qu'elle a remplacés : les morceaux mal entendus barrés sous une étiquette « → remplacement », pour savoir si un mot faux vient du décodeur ou d'une règle.
- Les règles ne valent que pour le **français** : dans d'autres langues elles peuvent réécrire un mot ordinaire qui ressemble à un médicament ou un terme mal orthographié (espagnol `tienen` -> `Tyenne`, portugais `ocorre` -> `Zocor`).
- Les règles sont livrées avec l'application, compilées (`app/ui/public/drug-rules/drug_rules.json`, provenance dans son `SOURCE.md`), elles fonctionnent donc quel que soit le modèle chargé. `node scripts/compile-drug-rules.mjs` recompile les six fichiers de règles en ce seul fichier, et `--check` échoue quand l'un d'eux ne correspond plus à la copie commitée (ou quand le dépôt de regex n'est pas cloné). Elles viennent du dossier `rules/` de [UltiMed-ASR-FR-v2-regex-fixes](https://github.com/UltiMed-Org/UltiMed-ASR-FR-v2-regex-fixes) (AGPL-3.0-or-later) ; leur construction est décrite dans son dossier [scripts/](https://github.com/UltiMed-Org/UltiMed-ASR-FR-v2-regex-fixes/tree/main/scripts).
- Le fichier compilé (environ 3,6 Mo tel que servi, en brotli ; 50,3 Mo une fois décompressé) n'est téléchargé qu'une fois le réglage activé, et chaque regex n'est construite que la première fois qu'une transcription contient son mot. Les règles sont indexées par leur mot le plus long, une transcription n'exécute donc que la poignée dont elle contient le mot : environ 0,3 ms par texte au lieu de 120 ms pour toutes dans l'ordre, pour le même résultat (mesuré sous Node sur les règles livrées).

</details>

### Identification des locuteurs

<details>
<summary><strong>Détails</strong></summary>

Parakeet Web peut répondre à la question **« qui parle quand »** : il découpe une transcription en tours de parole par locuteur, en regroupant les mots en blocs colorés `Premier :`, `Deuxième :`, `Troisième :` ... (au-delà du douzième, repli sur `Locuteur 13 :` et au-delà). Tout s'exécute **localement dans votre navigateur** : aucun audio ne quitte votre appareil, exactement comme la transcription elle-même.

L'identification des locuteurs est entièrement **optionnelle** et ne se lance jamais sans votre action :

- **Par transcription** : un bouton **Locuteurs** se trouve juste après le bouton **Dictée** de chaque transcription. Cliquez dessus pour identifier les locuteurs de cette transcription ; la vue passe alors en tours de parole colorés. Cliquez sur **Brut** / **Dictée** pour revenir en arrière.
- **Automatiquement pour tout** : dans le panneau de paramètres, réglez le mode d'affichage par défaut sur **Locuteurs** (à côté de **Brut** et **Dictée**). Chaque nouvelle transcription est alors traitée automatiquement, comme le mode dictée par défaut.

Le **nombre de locuteurs est détecté automatiquement** par défaut, vous n'avez donc pas à le préciser. Si vous le connaissez, vous pouvez fixer un nombre :

- un contrôle **Nombre de locuteurs** dans le panneau de paramètres définit la valeur par défaut (**Auto**, ou 1-10), et
- le menu **⋮** de chaque transcription possède son propre remplacement **Nombre de locuteurs** qui **re-segmente cet enregistrement** lorsque vous le modifiez (pratique quand la détection auto sur-découpe ou sous-découpe un extrait précis). La re-segmentation s'exécute dans un worker en arrière-plan, donc la page ne se fige jamais ; un bouton **Annuler** à côté de **Locuteurs** interrompt un traitement en cours.

**Renommer les locuteurs** : cliquez sur une étiquette de locuteur (par ex. **Premier**) pour la modifier directement. Le nouveau nom remplace ce locuteur partout dans la transcription. **Fusionnez deux locuteurs** en renommant l'un avec l'étiquette actuelle de l'autre (par ex. renommez **Troisième** en **Deuxième**) : ils fusionnent en un seul locuteur d'une seule couleur, et les couleurs/numéros se re-compactent sans laisser de trous. La **copie** d'une transcription identifiée produit des blocs `Nom : texte` propres, prêts à coller.

**Réutiliser les noms entre enregistrements** : une fois que vous avez nommé un locuteur, l'identification d'un autre enregistrement dans la même session réutilise automatiquement ce nom pour la même voix. L'application compare une empreinte vocale de chaque locuteur à celles que vous avez déjà nommées et vous propose l'étiquette correspondante (vous pouvez toujours la modifier). Cette mise en correspondance se fait entièrement en mémoire, pour la session en cours uniquement : les empreintes vocales sont des données biométriques, elles ne sont donc jamais écrites sur le disque et disparaissent au rechargement de la page.

**Conservation** : lorsque l'option **Sauvegarder l'historique des transcriptions localement** est activée, les tours de parole et vos noms personnalisés sont enregistrés avec le texte, de sorte qu'une transcription identifiée revient dans la vue **Locuteurs** (mêmes couleurs et étiquettes renommées) après un rechargement. Pour préserver la confidentialité, seuls les tours regroupés (`Locuteur : texte`) et les noms sont stockés, jamais les horodatages par mot ni les segments audio bruts.

#### Comment ça marche

L'identification des locuteurs utilise [Nemotron-3-Diarization](https://huggingface.co/nvidia/Nemotron-3-Diarization) de NVIDIA (un Streaming Sortformer), exporté pour le navigateur sous [Olicorne/Nemotron-3-Diarization-web-onnx](https://huggingface.co/Olicorne/Nemotron-3-Diarization-web-onnx), sur le même ONNX Runtime que la transcription. Il lit l'audio 16 kHz déjà en mémoire et donne, toutes les 80 ms, la probabilité que chacun des 8 locuteurs au plus soit en train de parler ; les locuteurs sont numérotés par ordre d'apparition, sans étape de regroupement. Le modèle se compose d'un petit graphe de caractéristiques et d'un graphe d'encodeur par précision, et seule la précision exécutée par votre moteur est téléchargée : int8 (~100 Mo) sur le CPU, fp16 (~200 Mo) sur un GPU avec `shader-f16`, fp32 (~400 Mo) sur les autres GPU. Sur le CPU il tourne dans un worker en arrière-plan ; en WebGPU il tourne sur le GPU. Un modèle d'empreinte vocale [3D-Speaker CAM++](https://huggingface.co/csukuangfj/speaker-embedding-models) (~28 Mo) sert uniquement à reconnaître une voix d'un enregistrement à l'autre.

Les segments de locuteurs obtenus sont mis en correspondance avec les horodatages de mots existants (chaque mot reçoit le locuteur dont le segment le chevauche le plus), et les mots consécutifs d'un même locuteur sont regroupés en tours de parole.

- Les modèles sont récupérés depuis le même hub que le modèle ASR (variables d'environnement `VITE_DIARIZATION_*`, avec un repli via le relais `/models`) et mis en cache dans IndexedDB. Ils ne sont préchargés en arrière-plan, une fois le modèle ASR chargé, que si **Locuteurs** est votre affichage par défaut ; sinon ils se téléchargent à votre premier clic sur **Locuteurs**, donc la fonctionnalité ne coûte rien si vous ne l'utilisez jamais. Si ce téléchargement échoue, le bouton **Locuteurs** et l'option d'affichage par défaut **Locuteurs** sont grisés et affichent la raison au survol (au lieu d'une fenêtre d'erreur).
- Changer le nombre de locuteurs d'une entrée ne fait que regrouper à nouveau le résultat déjà calculé, sans relancer le modèle.

Cette fonctionnalité a été mise en place avec [Claude Code](https://www.anthropic.com/claude-code).

</details>

### Appareils de dictée (SpeechMike)

<details>
<summary><strong>Détails</strong></summary>

Parakeet Web prend en charge les appareils de dictée physiques (Philips SpeechMike et similaires) via [GoogleChromeLabs/dictation_support](https://github.com/GoogleChromeLabs/dictation_support). Les boutons RECORD, PLAY/PAUSE et STOP de l'appareil contrôlent le cycle de vie de l'enregistrement dans l'application :

- **RECORD** : démarre un nouvel enregistrement (ignoré si un enregistrement est déjà en cours ; utilisez PLAY pour mettre en pause/reprendre à la place).
- **PLAY** : met en pause ou reprend l'enregistrement en cours.
- **STOP** : arrête l'enregistrement (ou en démarre un nouveau lorsqu'inactif).

Appairez l'appareil une fois via le bouton **Connecter l'appareil de dictée** dans les paramètres ; lors des visites suivantes, la page se reconnecte automatiquement sans clic supplémentaire.

> **Limitation du navigateur :** cette fonctionnalité utilise l'[API WebHID](https://developer.mozilla.org/en-US/docs/Web/API/WebHID_API), qui n'est actuellement disponible que dans les **navigateurs basés sur Chromium** (Chrome, Edge, Brave, Opera, Vivaldi, ...). Firefox et Safari n'implémentent pas WebHID, les boutons physiques ne peuvent donc pas piloter l'application sur ces navigateurs. Vous pouvez toujours utiliser l'appareil comme un microphone USB classique dans n'importe quel navigateur, mais vous devez démarrer et arrêter l'enregistrement avec les contrôles à l'écran. Sur les navigateurs non-Chromium, Parakeet Web tente de détecter un SpeechMike branché à partir de la liste des périphériques d'entrée audio et affiche une indication vous orientant vers un navigateur compatible.

Cette intégration a été mise en place avec [Claude Code](https://www.anthropic.com/claude-code).

</details>

### Transcription en direct

<details>
<summary><strong>Détails</strong></summary>

Par défaut, la transcription s'exécute une fois lorsque vous arrêtez l'enregistrement. Si vous préférez voir le texte apparaître au fur et à mesure que vous parlez, activez la **Transcription en direct** dans le panneau des paramètres. Le modèle est alors ré-exécuté toutes les quelques secondes sur une fenêtre glissante d'audio récent, et la transcription se met à jour de façon incrémentale pendant l'enregistrement. La regex de dictée (si chargée) est appliquée à tout le texte visible à chaque mise à jour, donc des corrections comme « point virgule » → « ; » se produisent aussi en direct.

Cela fonctionne à la fois pour le microphone local et pour le chemin [téléphone-comme-micro](#microphone-distant-téléphone-comme-micro), car le transcripteur en direct consomme le même tampon audio dans les deux cas.

#### Comment ça marche

L'encodeur de Parakeet n'est pas en streaming (il voit toute la fenêtre d'un coup avec auto-attention), donc la précision dépend fortement de la présence de suffisamment de contexte acoustique. Le transcripteur en direct maintient une **fenêtre de contexte** glissante des *N* dernières secondes d'audio et ré-exécute le modèle dessus toutes les quelques secondes. Les mots proches du bord arrière de la fenêtre sont « en attente » (peuvent être révisés par la fenêtre suivante, à contexte plus large) et les mots passés au-delà d'une frontière de validation de 3 secondes sont figés définitivement. Résultat : chaque mot finit par être transcrit avec au moins 3 secondes de contexte droit, tout en vous laissant voir les mises à jour pendant que vous parlez.

Lorsque vous appuyez sur stop, la passe de transcription canonique sur l'audio complet s'exécute comme toujours, et son résultat remplace celui en direct, si bien que le mode direct n'affecte donc jamais la précision finale.

#### Paramètres

- **Transcription en direct** (désactivée par défaut) : active ou désactive le mode streaming.
- **Fenêtre de contexte** : combien de secondes d'audio récent l'encodeur voit à chaque mise à jour.
  - **Auto** (recommandé) : commence à 15 s et s'adapte d'elle-même entre **10 s et 60 s** selon la vitesse réelle de transcription de votre machine. Les machines plus rapides obtiennent une fenêtre plus large (plus de contexte, meilleure précision) ; les machines plus lentes en obtiennent une plus petite (pour que les mises à jour suivent).
  - Ou choisissez une valeur fixe (10/15/20/30/45/60 s) si vous voulez surcharger l'adaptateur auto : par exemple, choisissez 60 s sur un ordinateur de bureau rapide pour maximiser la précision, ou 10 s sur un téléphone pour maintenir une latence faible.

La cadence (à quelle fréquence la transcription en direct se met à jour) est toujours auto-adaptée : si une passe de transcription prend plus de temps que prévu, les mises à jour ralentissent pour que la file ne grossisse jamais. Activez **Afficher plus de détails** dans les paramètres pour voir la taille de fenêtre actuelle, l'intervalle de pas et le temps de traitement par tick sous la transcription en direct.

Cette fonctionnalité a été implémentée avec [Claude Code](https://www.anthropic.com/claude-code).

</details>

### Renforcement de phrases

<details>
<summary><strong>Détails</strong></summary>

Les modèles vocaux entendent de façon fiable mal les mots qu'ils ont rarement vus à l'entraînement : noms de personnes, noms de lieux locaux, noms de médicaments, jargon de niche, acronymes. Le **renforcement de phrases** vous permet de donner au décodeur une courte liste de mots et de phrases à favoriser, afin qu'un audio acoustiquement ambigu se résolve vers eux plutôt que vers un sosie plus courant.

Ouvrez le panneau des paramètres et trouvez le groupe **Renforcement de phrases** :

- **Phrases à renforcer** : une phrase par ligne, avec jusqu'à trois champs optionnels séparés par des deux-points (`phrase:POIDS:MINP:AUG`). La syntaxe complète par ligne se trouve dans la référence dépliable ci-dessous ; les deux champs les plus courants sont :
  - `phrase:POIDS`, par ex. `acetaminophen:2.5`. Un poids positif pousse le décodeur *vers* la phrase ; un poids **négatif** l'en éloigne (une pénalité), par ex. `euh:-3` pour supprimer un mot de remplissage. La plage valide est de -10 à 10 (non nul) ; un poids hors plage ou nul est ignoré avec un avertissement en ligne et traité comme 1.
  - `phrase:POIDS:MINP`, par ex. `venlafaxine:5:0.1`, définit une **barrière min-p** par phrase : la phrase n'est poussée que lorsque son token est au moins `MINP` fois aussi probable que le meilleur candidat du modèle pour cette étape. Cela maintient le renforcement comme un coup de pouce au classement plutôt qu'un marteau qui pourrait halluciner une phrase que le modèle n'a jamais considérée, et contrairement à un top-k fixe, cela s'adapte à la confiance du modèle à chaque étape (serré près d'un pic confiant, plus large quand le modèle hésite). Le min-p par défaut est 0.1 (au moins 10 % aussi probable que le meilleur candidat).
- **Force de renforcement** : un multiplicateur global appliqué par-dessus le poids de chaque phrase. Va de -10 à 10 ; mettez-le à 0 pour désactiver le renforcement sans effacer votre liste. Une force négative inverse toutes les phrases d'un coup (les renforcements deviennent des pénalités).
- **Augmenter une phrase en formes supplémentaires** : le décodeur compare des tokens sensibles à la casse, donc `venlafaxine` seul ne correspond pas à `Venlafaxine`. Ajoutez le champ `AUG` (le troisième champ séparé par deux-points, voir la référence ci-dessous) pour décliner une phrase en Casse De Titre, MAJUSCULES, préfixes proclitiques (si bien qu'un terme commençant par une voyelle comme `amoxicilline` renforce aussi `l'amoxicilline` / `d'amoxicilline`) et formes sans symboles (si bien que `alpha-methyl` renforce aussi `alpha methyl`), ex. : `amoxicilline:5::faph`. Appliquez-le à toutes les lignes suivantes d'un coup avec une ligne de valeurs par défaut `*:::AUG`.

Votre liste de phrases et la force sont enregistrées localement (IndexedDB) et survivent aux rechargements. Comme tout le reste de cette application, le renforcement fonctionne **100% dans votre navigateur** : rien de vos phrases n'est envoyé où que ce soit.

**Listes fournies par l'opérateur (optionnel, auto-hébergé) :** définissez la variable d'environnement `BOOST_PHRASES_SOURCE` sur un dossier local de fichiers `.txt` (une phrase par ligne, même syntaxe par ligne que la boîte de saisie) ou sur une URL https pointant vers un unique fichier `.txt`. Lorsqu'au moins une liste est trouvée, un sélecteur apparaît au-dessus de la boîte pour que les utilisateurs puissent choisir quelle liste charger ; en choisir une remplit la boîte avec le contenu de ce fichier. Le sélecteur inclut toujours une entrée **Personnalisé** pour saisir vos propres phrases (et ce texte personnalisé est enregistré entre les sessions indépendamment des fichiers chargés) ainsi qu'une entrée **Désactivé** qui coupe le boosting ; passer sur **Désactivé** est instantané même depuis une très grande liste, car cela vide simplement les phrases sans rien reconstruire. Une liste servie peut être pré-réglée en portant ses propres valeurs par défaut par phrase sur une ligne `*:POIDS:MINP:AUG` (voir la référence dépliable ci-dessous), et les très grandes listes peuvent être précompilées en fichiers `.pwc` pour que le conteneur évite de les ré-encoder à chaque démarrage (un gain au démarrage du serveur, pas côté visiteur ; voir la référence dépliable ci-dessous). Lorsque la variable n'est pas définie, aucun sélecteur n'est affiché et la boîte fonctionne exactement comme décrit ci-dessus (saisie manuelle uniquement). Le `docker-compose.yml` fourni embarque une liste curée prête à l'emploi : il monte (bind-mount) le dossier `phrase_boosting/` du dépôt (actuellement une liste `french_medical`) à `/boost-defaults` et fixe `BOOST_PHRASES_SOURCE` par défaut sur ce chemin, si bien que le sélecteur est rempli sans configuration supplémentaire. Mettez `BOOST_PHRASES_SOURCE=` (vide) dans votre `.env` pour ne servir aucune liste.

**Pré-sélectionner une liste par défaut :** définissez `VITE_PHRASE_BOOST_DEFAULT` sur l'un des noms de liste servis (un nom simple comme `medical` ou `medical.txt`) pour qu'elle soit pré-sélectionnée pour les nouveaux visiteurs. Le conteneur refuse de démarrer si le nom ne correspond à aucune liste qu'il sert, de sorte qu'une faute de frappe de l'opérateur ne peut jamais retomber silencieusement sur la saisie manuelle. Vous pouvez aussi pré-sélectionner une liste lien par lien avec le paramètre d'URL `?phrase_boost=<nom>` (ex. `https://votre-hote/?phrase_boost=medical`), pratique pour partager un lien prêt à l'emploi. Ni la valeur par défaut d'environnement ni le paramètre d'URL ne remplacent la sélection enregistrée d'un utilisateur de retour ; ils ne fixent le défaut que lorsque le visiteur n'a pas encore de choix enregistré. Le `docker-compose.yml` fourni fixe cette valeur par défaut sur `french_medical` (la liste embarquée) ; mettez `VITE_PHRASE_BOOST_DEFAULT=` (vide) dans votre `.env` pour ne rien pré-sélectionner.

<details>
<summary><strong>Syntaxe complète par ligne, fonctionnement du renforcement et listes précompilées</strong></summary>

##### Syntaxe par ligne

Chaque ligne est `phrase` suivie de jusqu'à trois champs optionnels séparés par des deux-points, `phrase:POIDS:MINP:AUG` :

- `POIDS` (par défaut 1) : le poids de renforcement, de -10 à 10 (non nul). Positif pousse *vers* la phrase, négatif *à l'écart* (une pénalité). Hors plage ou nul est ignoré avec un avertissement en ligne et traité comme 1.
- `MINP` (par défaut 0.1) : la barrière min-p par phrase, un nombre dans (0, 1] ; la phrase n'est poussée que lorsque son token est au moins `MINP` fois aussi probable que le meilleur candidat du modèle pour cette étape. Contrairement à un rang top-k fixe, cela s'adapte à la confiance du modèle à chaque étape.
- `AUG` (par défaut aucune) : augmente cette phrase en formes supplémentaires. N'importe quel mélange de `f` (Casse De Titre), `a` (MAJUSCULES), `p` (préfixes proclitiques, par ex. `l'`/`d'` collés à un terme commençant par une voyelle) et `h` (suppression des symboles/séparateurs, si bien que `alpha-methyl` renforce aussi `alpha methyl` ; couvre `, . ' " - _ ? !` et consorts). Deux raccourcis : `s` n'en force aucune (telle quelle) et `i` les active toutes. Omettez pour laisser la phrase telle quelle, ou définissez une valeur par défaut pour toute la liste avec une ligne `*:::AUG` (voir ci-dessous).

Laissez un champ antérieur vide pour conserver sa valeur par défaut tout en définissant un champ ultérieur, par ex. `venlafaxine::0.1` conserve le poids 1 mais fixe le min-p à 0.1, et `amoxicilline:5::faph` définit les trois.

Une liste peut arriver pré-réglée grâce à une ligne de valeurs par défaut `*:POIDS:MINP:AUG` : elle fixe le poids, le min-p et l'augmentation par défaut pour chaque ligne qui la suit (jusqu'à ce qu'une autre ligne `*` les change), avec exactement les mêmes champs qu'une phrase. Ainsi `*:2` met le reste de la liste au poids 2, `*:::faph` augmente le reste, et `*:1.5:0.1:fhp` définit les trois ; chaque champ vide laisse cette valeur par défaut inchangée, et un champ par phrase l'emporte toujours sur la valeur par défaut `*`. Un poids `*` est une valeur *par défaut* par phrase, pas le multiplicateur global : le curseur de force multiplie encore l'ensemble (vos phrases saisies et la liste) par-dessus, si bien qu'un `*:2` de la liste avec un curseur à 1,5 donne un poids effectif de 3. Une liste peut aussi remplacer les préfixes proclitiques utilisés par l'augmentation `p` avec une ligne `#!prefixes a' b' ...` (séparés par des espaces) ; le défaut est l'ensemble d'élision française (`l'`, `d'`, `L'`, `D'`). Un préfixe se terminant par une apostrophe ne s'attache que devant une voyelle (donc `l'amoxicilline` mais jamais `l'beta`) ; tout autre préfixe (par ex. l'arabe `al-`) s'attache sans condition.

##### Comment ça marche

Il s'agit d'un portage navigateur du *concept* derrière le [Phrase-Boosting accéléré par GPU](https://github.com/NVIDIA-NeMo/NeMo/pull/14277) de NVIDIA NeMo (voir aussi le ticket [#14772](https://github.com/NVIDIA-NeMo/NeMo/issues/14772)). Chaque phrase est tokenisée avec une réimplémentation fidèle du tokeniseur BPE du modèle et insérée dans un **trie de renforcement** au niveau des tokens. Pendant le décodage, avant que chaque token ne soit choisi, le trie ajoute une récompense additive (fusion superficielle) dans l'**espace des logits** aux tokens qui commenceraient ou continueraient l'une de vos phrases. Cette récompense est proportionnelle à la part de la phrase que la correspondance engage : le premier token d'une phrase longue ne gagne donc qu'une fraction de son poids, et le poids complet n'est atteint qu'à l'achèvement de la phrase. Sans cela, un token qui ne fait que *commencer* une phrase serait récompensé autant qu'un token qui la termine presque, et sur une grande liste cela place un bonus permanent sur une large part du vocabulaire à chaque étape (une source fiable de mots insérés à tort). Les correspondances plus profondes sont en outre un peu plus récompensées, pour encourager la finition d'une phrase une fois commencée. Ajouter à un logit est le coup de pouce principiel dans le domaine logarithmique : cela multiplie la probabilité de ce token avant que le softmax ne renormalise, plutôt que de mettre grossièrement à l'échelle la probabilité finale. Une **barrière min-p** garde la récompense honnête : un token n'est renforcé que lorsque sa probabilité atteint au moins une fraction fixe de celle du meilleur candidat du modèle pour cette étape (par défaut 0.1, soit 10 %, configurable par phrase), de sorte qu'un poids fort pousse le classement sans forcer un mot que le modèle n'a jamais considéré. C'est la règle min-p de l'échantillonnage des LLM : elle s'adapte à la distribution de chaque étape (serrée près d'un pic confiant, plus large quand le modèle hésite), là où un rang top-k fixe admettrait du bruit sur les étapes confiantes et raterait un terme rare mais plausible sur les étapes incertaines. Un poids négatif applique la même récompense avec le signe opposé, pénalisant la phrase à la place.

À une largeur de faisceau de 1, cette application décode de façon **gloutonne** (un meilleur token par étape), donc le renforcement fait au mieux : il biaise chaque étape vers vos phrases, mais il ne peut pas récupérer une phrase que le décodeur glouton a déjà écartée à une étape antérieure. Augmenter le paramètre **Largeur de faisceau (Beam Width)** (transcription de fichier uniquement ; voir ci-dessous) laisse le décodeur conserver plusieurs hypothèses concurrentes, de sorte qu'une phrase renforcée peut survivre dans un faisceau de rang inférieur jusqu'à ce que l'audio la confirme, ce qui est exactement le cas que le glouton ne peut pas récupérer. La recherche en faisceau coûte environ Nx le temps de décodage pour une largeur N, et un banc d'essai a montré qu'un faisceau plus large n'aide que lorsqu'une liste de phrases donne au décodeur un vocabulaire à viser (sans liste, il est plus lent et légèrement moins précis sur la parole technique), donc la valeur par défaut est automatique et couplée au renforcement : gloutonne tant qu'aucune liste de phrases n'est chargée, puis une largeur adaptée à l'appareil (jusqu'à 5 sur un ordinateur de bureau typique) dès qu'une liste l'est. Fixer la largeur vous-même désactive ce couplage automatique. La force de renforcement aide aussi, mais de très grandes valeurs peuvent déformer un texte autrement correct, alors commencez petit et augmentez seulement au besoin. Le texte latin accentué et les ligatures (par ex. `isotrétinoïne`, `sœur`) sont entièrement pris en charge. Les écritures pour lesquelles le tokeniseur n'a aucun token (par ex. chinois/japonais/coréen) s'effondrent en un seul token inconnu et ne peuvent pas être renforcées ; de telles phrases sont automatiquement ignorées et listées dans un avertissement en ligne plutôt que silencieusement écartées. Il s'agit d'une limitation du tokeniseur, pas d'un bug.

##### Listes précompilées (`.pwc`, auto-hébergé uniquement)

Lorsque le relais des modèles est actif (par défaut), le conteneur encode chaque liste fournie par l'opérateur en identifiants de tokens au démarrage et sert le résultat (un fichier `.json` voisin) afin que les navigateurs des visiteurs sautent ce travail. Les visiteurs sont déjà rapides dans les deux cas ; ce qui n'est pas gratuit, c'est cet encodage au démarrage lui-même, qui se relance à **chaque** démarrage du conteneur et est lent pour une très grande liste (10k à 100k phrases). La précompilation épargne au **serveur** ce travail répété au démarrage (elle ne change pas la vitesse côté visiteur). Compilez la liste une fois :

```bash
node scripts/compile-boost.mjs my-list.txt --model-dir /path/to/model
```

(n'importe quel téléchargement local du même dépôt de modèle convient, par exemple `hf download <dépôt> --local-dir /path/to/model`) et déposez le fichier `my-list.pwc` résultant à côté de `my-list.txt` dans votre dossier `BOOST_PHRASES_SOURCE`. Le `.pwc` est un fichier compressé en gzip (il n'est jamais relu que par le conteneur, jamais récupéré par un navigateur, il est donc livré plus petit). Le conteneur réutilise alors les identifiants de tokens du `.pwc` au démarrage au lieu de ré-encoder, réduisant le temps de démarrage du conteneur, tant que sa signature de vocabulaire correspond au modèle. Si le modèle (et donc le vocabulaire) diffère, le `.pwc` périmé est silencieusement ignoré et le `.txt` est ré-encodé, donc un `.pwc` non concordant n'est jamais erroné, seulement sauté. La réutilisation de `.pwc` ne concerne que les dossiers locaux (la forme à URL unique ré-encode toujours).

</details>

Cette fonctionnalité a été implémentée avec [Claude Code](https://www.anthropic.com/claude-code).

</details>

### Microphone distant (téléphone comme micro)

<details>
<summary><strong>Détails</strong></summary>

**Pas de microphone ? Pas de problème !** Utilisez votre téléphone comme micro sans fil via WebRTC. L'audio est chiffré entre les deux navigateurs par un échange de clés hybride post-quantique (ECDH P-384 + ML-KEM-1024, puis AES-GCM-256, les tailles CNSA 2.0) : un attaquant doit casser les deux moitiés pour lire une session, donc un enregistrement fait aujourd'hui reste protégé face à un futur ordinateur quantique. Le serveur de signalisation et tout relais ne transportent que des données chiffrées et ne voient jamais l'audio en clair. Les clés sont renouvelées toutes les 10 minutes sans interrompre l'audio, si bien qu'une clé volée plus tard ne permet pas de déchiffrer ce qui a été envoyé avant. Quand les deux navigateurs le permettent (WebCodecs), l'audio est compressé en Opus (environ 16 fois plus léger que le PCM brut), ce qui aide sur les connexions mobiles faibles ; sinon il est envoyé en PCM 16 bits brut.

Cette garantie a une limite à connaître : le serveur qui relaie l'audio sert aussi la page web (le JavaScript qui chiffre) à l'ordinateur et au téléphone. Elle tient face à un relais ou un réseau hostile, ou à un serveur curieux après coup, mais pas face à une instance qui sert du code modifié : un opérateur compromis ou malveillant pourrait livrer une page qui envoie l'audio ailleurs, et aucune vérification dans la page ne peut le détecter. Utilisez une instance de confiance, ou hébergez la vôtre.

1. Cliquez sur le bouton **Micro téléphone** dans l'application
2. Un QR code apparaît, scannez-le avec votre téléphone
3. Accordez l'autorisation du microphone sur le téléphone
4. Les deux appareils s'appairent seuls, sans code à comparer. Le QR code contient un secret à usage unique dans son fragment `#`, que les navigateurs n'envoient jamais à aucun serveur, et les deux appareils le mêlent aux clés de chiffrement. Un serveur de signalisation qui tenterait d'échanger les clés de chiffrement (une interception MITM du canal supposé chiffré de bout en bout) ne peut pas connaître ce secret : ses clés ne correspondent pas, le premier message chiffré échoue au déchiffrement, et l'appairage s'interrompt avec une erreur au lieu de se connecter. C'est pourquoi le QR code ne doit être montré qu'au téléphone que vous appairez : quiconque le voit détient le secret. À noter : quand l'appli appareil photo du téléphone ouvre le QR, le navigateur enregistre le lien complet, secret compris, dans son historique (et sa synchronisation) avant que la page ne puisse agir ; la page ne fait que l'effacer de la barre d'adresse. Pour rendre ce lien enregistré inutile, l'ordinateur retire les secrets du QR dès que votre téléphone est appairé : il envoie au téléphone de nouveaux secrets par le canal chiffré (gardés en mémoire uniquement) et le serveur cesse d'accepter les anciens. Reste la fenêtre avant le premier appairage : quelqu'un qui lirait l'historique pendant ces quelques secondes pourrait s'appairer à la place du téléphone et envoyer de l'audio à votre ordinateur (vous verriez un téléphone connecté), sans jamais déchiffrer votre propre session. Détails dans le modèle de menace du micro distant dans [ARCHITECTURE.md](ARCHITECTURE.md#remote-mic-threat-model).
5. Parlez, et l'audio chiffré est diffusé vers l'ordinateur en temps réel
6. Cliquez sur **Stop** sur l'un ou l'autre appareil, et l'audio est transcrit normalement

#### Envoyer un fichier audio enregistré depuis le téléphone

Une fois l'appairage effectué, la page du téléphone propose aussi **📁 Envoyer
un fichier audio**. Choisissez n'importe quel fichier audio sur le téléphone
(mp3, m4a, wav, ...) : il est décodé en PCM **sur le téléphone**, puis diffusé
par le même tunnel chiffré de bout en bout que le micro en direct. L'ordinateur
le découpe, le rééchantillonne et le transcrit exactement comme un
enregistrement, y compris le découpage reprenable des longs audios, et il n'y a
pas de chemin d'envoi distinct et le relais ne voit toujours que du chiffré.
Une barre de progression affiche le transfert (plus rapide que le temps réel),
que vous pouvez annuler. Les fichiers très longs sont tronqués sur le téléphone
avec un avertissement (la limite de session correspond à environ 60 minutes
d'audio à 16 kHz). Le téléphone ne rééchantillonne jamais : il envoie le PCM
décodé et c'est l'ordinateur qui le sous-échantillonne, exactement comme un
micro de téléphone en direct, ce qui garde le décodage robuste sur tous les
navigateurs, y compris iOS Safari. Pratique quand le fichier se trouve sur
votre téléphone mais que vous voulez le transcrire sur l'ordinateur. Réalisé
avec l'aide de Claude Code.

#### Se reconnecter après une coupure

Les connexions du téléphone se coupent (l'écran se verrouille, vous changez
d'application, le Wi-Fi vacille). Dans ce cas, l'ordinateur **garde la même
salle ouverte et attend** le retour du téléphone, au lieu de vous obliger à tout
recommencer. Le QR code affiché est alors un QR renouvelé : les codes d'un
appairage déjà effectué ne fonctionnent plus (voir la note sur l'historique
ci-dessus). Deux niveaux de récupération couvrent ce scénario :

- **Reconnexion automatique.** Le téléphone mémorise l'appairage (avec les
  secrets renouvelés que l'ordinateur lui a envoyés) et rejoint
  silencieusement la même salle avec un court délai exponentiel. Une coupure
  brève se rétablit généralement toute seule, sans aucune action.
- **Re-scan par la caméra, dans la page.** Si la reconnexion automatique
  n'aboutit pas (trop d'échecs, ou la page du téléphone a été rechargée et a
  perdu le lien), touchez **📷 Scanner le QR code** sur le téléphone. La caméra
  arrière s'ouvre directement dans la page et vous scannez le QR désormais
  affiché sur l'ordinateur pour vous ré-appairer, sans avoir à quitter la page ni
  ouvrir une application de scan séparée. C'est aussi la solution si le
  téléphone s'est coupé juste après l'appairage, avant d'avoir reçu les secrets
  renouvelés. (Un ré-appairage relance toujours l'échange de clés et la
  confirmation de clé, la garantie de bout en bout reste donc inchangée.)

Si vous préférez un appairage entièrement neuf, cliquez sur **Générer un
nouveau QR** sur l'ordinateur. Les salles vivent environ 10 minutes, après quoi
il vous faudra un nouveau QR. Réalisé avec l'aide de Claude Code.

#### Prérequis

- **Réseau local uniquement** : fonctionne d'emblée sans configuration supplémentaire (STUN seul / P2P direct).
- **Par Internet** : nécessite un relais TURN [coturn](https://github.com/coturn/coturn). Un service coturn commenté est inclus dans `docker/docker-compose.yml` : décommentez-le et définissez `TURN_SERVER`, `TURN_SECRET` et `TURN_EXTERNAL_IP` dans `docker/.env`. Si vous faites déjà tourner coturn (par ex. pour [WebSend](https://github.com/nicMusic/websend) ou Nextcloud Talk), pointez vers lui et réutilisez le même `TURN_SECRET`.
- **Réseaux restrictifs (en dernier recours)** : lorsque WebRTC direct et TURN/TURNS sont tous deux bloqués (certains proxys d'entreprise suppriment l'UDP et la mise à niveau TURNS CONNECT), le sidecar de signalisation peut transférer lui-même les trames audio chiffrées, par WebSocket (préféré) ou HTTP long-poll. Après l'échange SDP, le client fait courir en parallèle WebRTC et le relais pendant ~10 s : WebRTC l'emporte s'il passe, sinon le relais prend le relais et la connexion pair-à-pair est démontée. L'audio reste chiffré de bout en bout en AES-256-GCM, donc le relais ne voit jamais que du texte chiffré (c'est purement un repli de transport). Activé par défaut ; basculez avec `RELAY_ENABLE` (serveur) et `VITE_RELAY_ENABLE` (client).

Voir `docker/env.example` pour toutes les options de configuration.

</details>

### Banc d'essai

<details>
<summary><strong>Détails</strong></summary>

La barre latérale contient une section **Banc d'essai** qui mesure, en un clic, tous les moteurs et toutes les précisions que votre appareil peut réellement exécuter, et rassemble le résultat dans un rapport unique que vous pouvez lire, copier ou envoyer à la personne qui héberge l'instance.

Pourquoi elle existe : la vitesse de l'application dépend de matériel que le mainteneur ne possède pas (le niveau de SIMD exposé par votre processeur, le nombre de cœurs réellement libres, l'adaptateur GPU que votre navigateur expose, la façon dont le moteur WASM de votre navigateur compile les noyaux de calcul). Des mesures réelles sur des machines réelles sont le seul moyen de décider quoi optimiser ensuite.

**Pendant l'exécution.** Le banc d'essai emprunte les mêmes chemins de chargement et de transcription que vous : les commandes d'enregistrement et d'envoi de fichier disparaissent donc le temps de l'exécution, car une capture ne ferait que disputer au banc d'essai le modèle qu'il est en train de mesurer. À la fin, la barre latérale se rouvre sur les résultats et défile jusqu'au rapport. Si aucun modèle n'était chargé au départ, aucun ne reste chargé à l'arrivée (les poids en mémoire seraient ceux de la dernière combinaison mesurée, pas ceux que vos réglages affichent) : le bouton de chargement du modèle réapparaît, et le prochain chargement sera celui que vous avez demandé.

**Le tableau.** Le tableau complet s'affiche dès que vous lancez le test : toutes les lignes prévues sont là dès le départ, marquées en attente, puis indiquent ce qu'elles font (chargement, transcription) pendant qu'elles le font, puis se figent sur leur résultat. Une ligne déjà mesurée conserve son résultat quoi qu'il advienne du reste du test. La colonne de vitesse indique de l'audio par seconde de calcul : 5x signifie cinq minutes d'enregistrement traitées en une minute, et plus grand vaut mieux. Les combinaisons que cette instance ne peut pas fournir sont retirées du plan plutôt que mesurées jusqu'à l'échec, et un chargement de banc d'essai n'accepte jamais de précision de substitution : une ligne doit être la précision qu'elle annonce, ou dire qu'elle n'a pas pu s'exécuter.

**Ce qu'elle fait.** Elle transcrit un court extrait livré avec l'application (11 s du discours d'investiture de JFK, dans le domaine public) une fois par combinaison sélectionnée, en passant exactement par le même code qu'une transcription normale : les chiffres décrivent donc ce que vous obtenez vraiment, et non un micro-banc d'essai synthétique. Vous pouvez ajouter un profil audio long (l'extrait répété jusqu'à environ 90 s, ce qui sollicite le découpage en morceaux, le recollement des coutures et l'encodage parallèle) et demander jusqu'à 3 exécutions par combinaison, auquel cas la médiane est rapportée.

**Avant de commencer.** Un seul modèle est conservé dans le cache du navigateur à la fois : tester plusieurs précisions les télécharge donc l'une après l'autre, et le modèle que vous utilisez habituellement est retéléchargé ensuite. Le téléchargement estimé est affiché au-dessus du bouton, la ligne que vous utilisez déjà ne coûte rien, et les lignes fp32 (~2,3 Go) ne sont jamais présélectionnées. L'exécution se termine sur votre propre combinaison, de sorte que le cache conserve à la fin le modèle que vous utilisez vraiment.

**Ce que contient le rapport :** les mesures de temps (chargement du modèle, temps total, temps par seconde d'audio, répartition encodage/décodage), ce que votre processeur et votre GPU prennent en charge (nombre de cœurs, classe de mémoire, architecture et plateforme du processeur, SIMD et threads WASM, tous les adaptateurs WebGPU que votre navigateur veut bien exposer avec leurs fonctionnalités et leurs limites, les noms de GPU rapportés par votre navigateur via WebGL, la configuration ONNX Runtime en vigueur), les réglages de l'application qui changent la vitesse (threads, largeur du faisceau, fenêtre de découpage, renforcement de phrases actif ou non), et un score de similarité de chaque transcription avec la phrase connue de l'extrait, ce qui permet de détecter un moteur qui renvoie silencieusement du vide. Sur un portable équipé de deux GPU, le GPU intégré et le GPU dédié sont tous les deux listés : une mesure que personne ne peut rattacher à une puce ne répond à rien. Aucun navigateur n'expose le modèle du processeur, à qui que ce soit : c'est la seule chose qu'un rapport ne peut pas contenir.

**Ce qu'il ne contient pas :** aucun audio, aucune transcription, aucun user agent, aucun fuseau horaire, aucune langue, aucune taille d'écran, aucune estimation de stockage, et aucun identifiant d'aucune sorte. L'anonymisation fonctionne par liste blanche et non par liste noire : une sonde ajoutée plus tard ne peut donc pas se retrouver par accident dans un rapport, et les deux moitiés de cette promesse (ce qui est conservé, ce qui ne doit jamais apparaître) sont vérifiées par la suite de tests, y compris dans un vrai navigateur.

**L'envoi est toujours une décision.** Le texte complet du rapport est affiché avant que quoi que ce soit ne se produise. Rien n'est transmis tant que vous n'appuyez pas sur « Envoyer au développeur » ; une case à cocher permet d'accepter l'envoi automatique des rapports suivants, une fois que vous avez vu à quoi l'un d'eux ressemble. Si l'instance ne collecte pas de rapports, le bouton d'envoi n'existe pas du tout et la section se limite à la copie.

#### Collecter les rapports (auto-hébergement)

La collecte des rapports est désactivée par défaut. Pour l'activer sur votre propre instance :

1. Décommentez le volume `../benchmark_reports:/benchmark-reports` dans `docker/docker-compose.yml`.
2. Définissez `BENCHMARK_REPORTS_DIR=/benchmark-reports` dans `docker/.env`.
3. Assurez-vous que le dossier hôte appartient à l'UID 1000 (le conteneur écrit sous cet utilisateur).
4. Pour rapatrier les rapports sur votre machine, lancez `./benchmark_reports/sync.sh` (même environnement `VPS_USERNAME`/`VPS_IP`/`VPS_PORT` qu'un déploiement ; `--dry-run` montre ce qui bougerait). C'est une fusion bidirectionnelle par ajout seulement : aucune suppression dans un sens ni dans l'autre, un nom déjà présent du côté receveur n'est jamais écrasé, seuls les fichiers `report-*.json` de premier niveau bougent, il tire avant de pousser, et il vérifie ensuite qu'aucun rapport préexistant n'a changé et qu'aucun côté n'en manque un.

Le point d'entrée teste l'accès en écriture au démarrage et en déduit l'interrupteur côté client : un dossier dans lequel il ne peut pas écrire laisse donc la section en mode copie seule, avec un avertissement dans les journaux du conteneur, plutôt que de montrer aux visiteurs un bouton qui échoue toujours.

Les rapports arrivent sur `POST /api/signal/benchmark-report` du service de signalisation : limité à 3 par minute et par IP et à 30 par minute pour toute l'instance (`BENCHMARK_REPORTS_MAX_PER_MINUTE`, pour qu'une inondation depuis des adresses tournantes ne puisse pas remplir le dossier en quelques minutes), plafonné à 32 Ko chacun et à 20000 fichiers au total, avec vérification de la forme (champs connus seulement, aucune clé polluant le prototype, profondeur et longueur des chaînes bornées, aucun caractère de contrôle, de sorte que le fichier stocké peut être fusionné ou affiché sans surprise), et stocké à raison d'un rapport par fichier sous un nom choisi par le serveur lui-même (rien venant de la requête n'atteint un chemin). Rien concernant l'expéditeur n'est écrit à côté du contenu, car un rapport anonyme dans le navigateur ne doit pas cesser de l'être à l'arrivée.

</details>

## Performances et matériel

### Performances sur du matériel ordinaire

Cette application est faite pour tourner sur la machine que vous possédez déjà, le plus souvent un portable sans GPU utilisable. Une grande part du travail consiste donc à tirer le maximum de vitesse d'un matériel ordinaire, et à ne jamais faire payer à votre machine un choix qui ne lui convient pas.

Concrètement : des graphes de décodeur qui ne renvoient que les logits top-K, pour que chaque étape de décodage cesse de recopier une ligne de vocabulaire entière hors du modèle ; une fenêtre de découpage de 60 secondes choisie par la mesure et non par habitude ; un encodage réparti sur des workers d'arrière-plan quand, et seulement quand, la machine a des cœurs réellement libres ; et un backend choisi en chronométrant les deux voies sur votre propre matériel plutôt qu'en se fiant à un chiffre obtenu sur le GPU de quelqu'un d'autre ([Configuration automatique](#configuration-automatique--mesurer-plutôt-que-supposer)).

Côté processeur, l'application exécute aussi sa propre compilation du moteur d'inférence, avec des noyaux entiers écrits pour l'encodeur quantifié de ce modèle : sur un enregistrement de 3 minutes, elle réduit le temps de transcription d'environ 40 %, dans Chromium comme dans Firefox. Voir [Un moteur CPU compilé pour cette application](#un-moteur-cpu-compilé-pour-cette-application).

La règle derrière tout cela : une affirmation ne survit que si elle a été mesurée sur une vraie machine, à travers la vraie application. C'est aussi ainsi qu'a été trouvé le plus gros gain de cette version : WebGPU était désactivé depuis un mois sur un diagnostic qui s'est révélé faux (voir la section suivante), et le correctif réel a fait passer un extrait de 3 minutes de 12 min 39 s à 8,5 s.

La même règle vaut dans l'autre sens, et il faut donc le dire clairement. En comparant la version 9.9.0 telle que publiée à la version 10.0.0 telle que publiée, sur le même enregistrement de 6,5 minutes, en alternant l'ordre des deux versions à chaque répétition, la voie GPU est devenue **50x plus rapide** (de 1004 s à 20 s) tandis que la voie CPU est devenue environ **7 % plus lente** (de 104 s à 111 s, 20 exécutions par version). Ce coût CPU n'est pas la somme de plusieurs changements qui coûteraient chacun un peu : tout ce que la 10.0.0 a changé au travail CPU en dehors de la fenêtre de découpage mesure +0,5 %, c'est-à-dire rien. La totalité vient du passage de la fenêtre de 20 s à 60 s, et c'était un choix délibéré, car une fenêtre plus longue signifie moins de coutures et environ un demi-point de WER de mieux. La fenêtre reste réglable dans les Paramètres si vous préférez récupérer ces 7 %.

Chaque changement mesuré est listé dans le [notes de version](./app/ui/changelog/), et vous pouvez mesurer votre propre machine avec le [banc d'essai](#banc-dessai) intégré.

### Un moteur CPU compilé pour cette application

L'application repose sur [ONNX Runtime Web](https://onnxruntime.ai/), et sa version standard laisse beaucoup de performance de côté pour ce modèle précis. Le profilage de l'encodeur sur le backend processeur a montré que 83 % de son temps part dans un seul opérateur, `MatMulNBits`, le produit matriciel avec les poids quantifiés (int8, 4 bits ou 2 bits). En WebAssembly, le moteur standard n'a pas de voie entière pour lui : chaque appel reconvertit les poids en flottants 32 bits et effectue un produit matriciel flottant, si bien que le modèle quantifié paie le calcul flottant et n'économise que du téléchargement. Demander une précision entière dans le fichier du modèle n'y change rien : en WebAssembly, l'option est ignorée.

L'application embarque donc sa propre compilation d'ONNX Runtime, identique à la version standard à cet opérateur près :

- **Des noyaux entiers pour les poids 8, 4 et 2 bits.** Les activations sont quantifiées par bloc à la volée puis multipliées en entiers avec les poids grâce au SIMD WebAssembly, la mise à l'échelle n'étant appliquée qu'une fois par bloc. Chaque noyau a été vérifié contre une référence exacte (écart relatif inférieur à 1e-6) avant d'approcher l'application.
- **Deux versions, choisies par détection de fonctionnalités.** L'une utilise le SIMD relaxé (les instructions de produit scalaire que Chromium et Firefox exposent), l'autre le SIMD128 simple, pour les moteurs qui en sont dépourvus comme Safari. La page demande au moteur quelles instructions il valide et charge le fichier correspondant : le choix est déterministe, pas une estimation par chronométrage.
- **Un bogue amont corrigé au passage.** Une garde de plateforme du moteur standard mettait à zéro toutes les sorties 4 bits en WebAssembly dès que la voie entière existait ; le correctif la rectifie.
- **Reproductible et figé.** `scripts/ort-custom/build.sh` le compile depuis l'étiquette amont figée avec un compilateur figé et consigne chaque entrée ; un test unitaire échoue si la version d'ONNX Runtime embarquée, le correctif ou les octets livrés cessent de correspondre à cette trace. Les fichiers passent par le même manifeste d'intégrité que tous les autres fichiers du moteur.
- **Le moteur standard reste toujours le repli.** Un fichier absent ou altéré, ou un moteur incapable de créer une session de test à un nœud, ramène la page au moteur standard avant tout chargement de modèle : la version compilée ne peut qu'ajouter de la vitesse. Le backend GPU garde le moteur standard (la version compilée ne gère pas WebGPU), et passer de l'un à l'autre recharge la page une fois.

Mesuré dans l'application réelle, en transcrivant l'enregistrement de test de 3 minutes sur le backend processeur avec l'encodeur int8 (glouton, 3 exécutions entrelacées par bras, sur une machine chargée) :

| Navigateur | Moteur standard | Moteur compilé | Écart |
|---|---|---|---|
| Chromium 156 | 144 s | 86 s | -40 % |
| Firefox 157 | 117 s | 66 s | -44 % |

Les transcriptions du moteur compilé étaient identiques mot pour mot dans les deux navigateurs, et différaient du moteur standard d'un mot sur 360. La précision a aussi été contrôlée sur 691 énoncés FLEURS avant la mise en service : taux d'erreur sur les mots de 5,02 % contre 5,08 % en int8, 4,99 % contre 4,98 % en 4 bits, dans le bruit de mesure dans les deux cas. La version SIMD simple est plus lente que la version relaxée (dans un banc d'essai de l'encodeur, elle gagnait peu en int8 dans Chromium, et environ 1,5x en 4 et 2 bits) ; elle n'a pas été mesurée dans l'application.

Pour comparer vous-même, ou si quelque chose semble anormal, réglez **Moteur CPU** sur **Standard** dans Modèle et performance, ou ajoutez `?ortep=stock` à l'adresse. (Noyaux, compilation et mesures réalisés avec l'aide de [Claude Code](https://claude.com/claude-code).)

### Choisir entre CPU et GPU

L'application fixait auparavant chaque utilisateur sur le backend WASM (CPU) avec l'encodeur int8, pour une raison qui s'est depuis révélée fausse. Cela mérite d'être raconté correctement, car la mauvaise réponse a paru convaincante pendant un an.

WebGPU mesurait autrefois environ 15x plus lent que WASM int8 sur ce modèle. La faute en revenait à l'encodeur (un Conformer), qui émet des centaines d'opérateurs à forme dynamique pour lesquels le moteur WebGPU du navigateur ([onnxruntime-web](https://onnxruntime.ai/)) n'a pas de noyaux GPU : il les exécute sur le CPU, découpant l'encodeur en îlots GPU/CPU, et le GPU restait proche de 0 % d'utilisation alors que les poids étaient manifestement en VRAM. Cette explication collait au symptôme et était pourtant fausse.

La vraie cause était la page elle-même. Le moteur rend la main à la boucle d'événements environ 2000 fois par exécution de l'encodeur, et Chromium ne délivre ces rappels qu'au rythme où la page produit des images de composition, et ce pour tout le processus. Le simple indicateur d'attente animé taxait donc chacune de ces 2000 interruptions. Mettre en pause les animations de la page pendant toute la durée d'une exécution GPU a supprimé la totalité de cette taxe : le même extrait de 3 minutes est passé de 12 min 39 s à 8,5 s. Sur la machine de référence (une RTX 3090 Ti), WebGPU traite désormais un enregistrement de 6,5 minutes en environ 20 s contre environ 111 s pour WASM int8, soit environ 5x plus rapide au lieu de 15x plus lent.

WebGPU est donc de nouveau disponible. Il n'est pour autant pas sélectionné pour tout le monde, car « le GPU est-il plus rapide ici » est une question sur votre machine, pas sur ce modèle, et se tromper coûte cher dans un sens : la voie GPU télécharge 1,2 à 2,4 Go de poids au lieu d'environ 600 Mo. Plutôt que d'extrapoler d'un seul GPU mesuré à tous les visiteurs, l'application mesure la machine sur laquelle elle tourne et ne bascule vers le GPU qu'en cas de gain net (voir [Configuration automatique](#configuration-automatique--mesurer-plutôt-que-supposer) ci-dessous). Une machine sans GPU, ou dont le GPU ne peut pas exécuter le modèle, reste sur la voie CPU exactement comme avant. Et si la source du modèle ne fournit elle-même aucune version GPU de l'encodeur, ce à quoi ressemble une installation autohébergée pointée vers un dépôt de modèles CPU uniquement, le chargement bascule sur la version CPU et vous le signale, au lieu d'échouer.

Les boutons de précision décrivent eux aussi CETTE instance, et non les précisions que l'application connaît dans l'absolu. Pendant le chargement de la page, l'application demande à la source de modèles qu'un chargement utiliserait réellement ce qu'elle héberge, et grise les précisions que cette source ne peut pas fournir, chacune avec sa raison : le moteur ne sait pas l'exécuter, ce GPU n'annonce pas `shader-f16`, ou la source n'héberge pas le fichier. Ces raisons désignent trois personnes différentes (la version de l'application, votre matériel, l'administrateur de votre instance), elles ne sont donc jamais fondues en un seul message. Si la liste des fichiers ne peut pas être lue, toutes les précisions restent proposées exactement comme avant : une vérification incertaine ne doit pas retirer un choix qui aurait fonctionné.

Si la précision utilisée s'avère finalement absente de la source (un réglage enregistré devenu obsolète, un miroir qui a changé entre-temps), l'application cherche une autre précision que le GPU sait exécuter et que cette source héberge, en commençant par le plus petit téléchargement, et charge celle-là : vous conservez le moteur que vous avez choisi, et le message indique ce qui a été demandé, ce qui a été chargé et la taille approximative. Ce n'est que si aucune précision GPU ne peut être fournie que le repli vers le processeur a lieu.

Lorsqu'un repli se produit, les réglages suivent : le moteur bascule (il le doit, puisque la nouvelle tentative le relit) et la précision d'encodeur suit, de sorte que vos réglages enregistrés ne contredisent jamais discrètement ce qu'affiche le panneau. Le sélecteur de dépôt est délibérément laissé tel quel, pour qu'un changement de modèle que vous venez de demander ne soit pas annulé à votre insu.

Comme l'application a le droit de résoudre votre sélection autrement dans tous ces cas, le panneau de réglages affiche une ligne **Actuellement chargé** au-dessus des réglages de modèle dès qu'un modèle est en place : le moteur, la précision d'encodeur réellement montée, et si les poids viennent de HuggingFace ou de ce serveur. Les réglages en dessous décrivent ce que le PROCHAIN chargement demandera ; cette ligne décrit ce qui répond en ce moment, et le signale explicitement quand les deux divergent.

Si vous devez écarter le GPU (dépannage, ou pilote capricieux), ajoutez `?webgpu=0` à l'adresse et rechargez : cela force WASM pour ce chargement de page sans modifier vos réglages. (Cette analyse, ainsi que l'application, ont été réalisées avec l'aide de [Claude Code](https://claude.com/claude-code).)

### Configuration automatique : mesurer plutôt que supposer

Savoir si un GPU bat le CPU pour ce travail dépend entièrement de la machine : l'application le mesure donc sur place au lieu de le supposer. Deux petits graphes ONNX (environ 5 Mo au total, livrés avec l'application) sont téléchargés discrètement en arrière-plan d'un chargement de page normal, et au premier chargement du modèle ils sont chronométrés sur les deux voies : celui en int8 via WASM, celui en fp32 via WebGPU. Le côté processeur correspond à ce que ce backend exécute vraiment ; le côté graphique est la plus lourde des deux précisions qu'il pourrait exécuter, si bien que la mesure sous-estime le GPU au lieu de le flatter, seule direction dans laquelle une erreur reste supportable ici. Le plus rapide gagne et est sélectionné avant le début du téléchargement, si bien que le verdict décide des poids que vous récupérez. La mesure est entièrement escamotée quand la carte graphique n'a rien que l'application y mettrait sans qu'on le lui demande (sa précision par défaut est fp16 avec `shader-f16` et int8 sans, et la source de modèles n'héberge pas ce fichier) : inutile de dépenser deux exécutions chronométrées à prouver qu'une carte est plus rapide pour charger malgré tout sur le processeur.

Quelques détails qui comptent plus qu'il n'y paraît :

- **Le basculement vers le GPU n'a lieu qu'en cas de gain net** (au moins 2x). Un GPU à peine devant ne vaut pas 1,2 à 2,4 Go de téléchargement supplémentaire.
- **Tout échec vous laisse sur le CPU.** Pas d'adaptateur, un GPU incapable d'exécuter le graphe, une mesure cassée ou une branche qui se bloque : tout cela aboutit à WASM, parce que c'est la réponse qui ne coûte rien.
- **Cela ne remplace jamais un choix que vous avez fait.** Choisissez un backend vous-même et la mesure cesse de décider à votre place.
- **Cela s'exécute une fois par machine.** Le verdict est conservé et réutilisé, et n'est remesuré qu'en cas de mise à jour de l'application, de changement de GPU, ou au bout de 90 jours, car une mise à jour de pilote peut modifier silencieusement la vitesse du GPU.
- **Vous pouvez la relancer à tout moment** avec le bouton « Configurer automatiquement les performances » dans les paramètres.

La mesure met les animations de la page en pause pendant son exécution, pour la même raison que les vraies exécutions GPU (voir ci-dessus). Sur une machine sans GPU, et sous `?webgpu=0`, rien de tout cela ne s'exécute ni ne télécharge quoi que ce soit. (Réalisé avec l'aide de [Claude Code](https://claude.com/claude-code).)

## Auto-hébergement

### Proposer plusieurs modèles

`VITE_MODEL_REPO` accepte une liste de dépôts HuggingFace séparés par des
virgules, et pas seulement un seul. Avec une liste, la section *Modèle et
performances* de la barre latérale affiche un sélecteur de modèle, et la
première entrée est celle que reçoit un visiteur n'ayant jamais choisi :

```bash
# Dans docker/.env :
VITE_MODEL_REPO=Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx,Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx
```

C'est le couple que propose `docker/env.example` : le modèle multilingue par
défaut d'abord, puis l'affinage médical français, UltiMed v1 (voir le haut
de ce README pour savoir ce qu'est chacun). UltiMed v2.1
(`Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx`) peut être ajouté en
alternative, un choix normal mémorisé comme les autres. Le déploiement de référence ajoute
`Olicorne/parakeet-tdt-0.6b-v3-redux-onnx` à la même liste.

Pas d'espace autour des virgules : l'espace n'est pas un caractère valide
dans un identifiant de dépôt HuggingFace, et le conteneur refuse de démarrer
plutôt que de servir un identifiant qu'il ne sait pas résoudre. Le choix du
visiteur est mémorisé, et changer de modèle télécharge les nouveaux poids et
retire les anciens du cache du navigateur : revenir en arrière retéléchargera.

Un lien peut en imposer un avec `?model=<requête>`, comparé de façon souple à
la liste : `https://votre-hote/?model=ultra-ultimed-v1` sélectionne donc
`Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx`. Contrairement à
`?phrase_boost=`, ce paramètre **remplace bel et bien** le choix enregistré
d'un visiteur de retour, car un lien qui atterrirait sur ce que le
destinataire a utilisé en dernier n'aurait aucun intérêt à être partagé. Il
n'est délibérément pas enregistré par-dessus ce choix : leur propre sélection
revient dès leur visite ordinaire suivante. Une valeur `?model=` qui ne
correspond à rien, ou qui correspond aussi bien à deux dépôts, est ignorée
plutôt que devinée (avec les deux versions d'UltiMed dans la liste,
`?model=ultimed` correspond aux deux, il est donc ignoré).

Les identifiants UltiMed antérieurs à la v2 (`Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-onnx`
et le plus ancien `Olicorne/parakeet-tdt-0.6b-v3-UltiMed-onnx`) sont remplacés
par celui de la v1, et celui de la v2
(`Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2-onnx`) par celui de la v2.1,
partout où ils apparaissent : dans `VITE_MODEL_REPO` (le point d'entrée
journalise la substitution et le relais autorise le nouvel identifiant), dans
le choix enregistré d'un visiteur et dans un lien `?model=`. Pour servir aussi
UltiMed v2.1, indiquez
`Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx`.

Un dépôt dont l'identifiant se termine par `-experimental-onnx` (les hybrides
redux-UltiMed) est listé en dernier dans le sélecteur, marqué expérimental,
signalé par un avertissement quand on le choisit, et jamais mémorisé comme
choix du visiteur.

Réalisé avec [Claude Code](https://claude.com/claude-code).

### Mode dictée médicale

Il existe une configuration en un clic pour la dictée médicale française,
accessible de deux façons : le bouton **Mode Dictée Médical** en haut du
panneau de réglages, ou un lien `?mode=med` (`medecin`, `médecin`, `medical`,
`doc`, `doctor` et `ultimed` fonctionnent aussi, quelle que soit la casse). Les
deux appliquent le même préréglage :

- le modèle **UltiMed**, si cette instance le propose ;
- la **liste de phrases médicales françaises** (`french_medical.txt`) à son
  intensité et sa garde min-p par défaut ;
- des **segments de 30 secondes** pour l'audio long, au lieu des 60 habituelles ;
- l'audio **ralenti à 80 %** avant la transcription finale (hauteur de la voix conservée, l'aperçu en direct ne change pas), ce qui aide quand on parle vite ; réglage « Ralentir l'audio » dans la section « Modèle et performance », 100 le désactive ;
- l'**affichage dictée** comme vue par défaut des transcriptions, et l'affichage de **correction des noms de médicaments et des termes médicaux** ;
- la **copie automatique dans le presse-papiers**, pour que chaque énoncé
  terminé soit prêt à coller dans un dossier. C'est le seul réglage que le
  préréglage *active* au lieu de le réinitialiser : il est désactivé d'origine
  car le presse-papiers système est lisible par d'autres applications et
  extensions, et un poste de dictée échange cela contre le clic économisé à
  chaque énoncé. Décochez-le dans la section Général si vous préférez ;
- la précision **int8** sur le processeur et **fp16** sur la carte graphique,
  pour que le choix soit déjà le bon quel que soit le moteur sur lequel la
  machine atterrira. Les deux sont écrites, et les deux REMPLACENT une
  précision choisie à la main auparavant : un lien mode médical configure
  tout le poste, donc un poste un jour basculé à la main sur l'encodeur de
  2,4 Go cesse de le télécharger ;
- une **interface en français** ;
- un **autoconfigure lancé au chargement de la page** plutôt qu'au clic sur
  Charger le modèle, afin que la question processeur-ou-GPU soit tranchée avant
  que vous ne touchiez à quoi que ce soit. Ici il mesure même une machine dont
  le moteur avait été choisi à la main, contrairement au lancement d'un
  chargement de page ordinaire : demander le mode médical, c'est demander le
  poste entier, et le préréglage ci-dessus remplace déjà le modèle, la fenêtre,
  l'affichage, la langue de l'interface et les deux précisions d'encodeur,
  autant de choses que vous pouviez tout aussi bien avoir réglées vous-même. Il
  ne mesure toujours une machine donnée qu'une seule fois, et ne fait toujours
  rien du tout sur une machine sans GPU.

Contrairement à `?model=`, celui-ci **est** enregistré : un lien nommé « mode
médical » est une instruction de configuration, donc la machine reste
configurée après un simple rechargement. Chacun de ces réglages reste un
contrôle ordinaire que vous pouvez modifier ensuite. Une valeur `?mode=` qui ne
fait pas partie des alias ci-dessus signifie « pas d'avis » et ne change rien.

Deux éléments dépendent de l'opérateur : le préréglage ne peut sélectionner le
modèle UltiMed que s'il figure dans `VITE_MODEL_REPO`, et il ne peut charger le
lexique médical que si `french_medical.txt` fait partie des listes servies via
`BOOST_PHRASES_SOURCE`. Lorsqu'il en manque un, le reste du préréglage
s'applique quand même et un avertissement en console indique l'élément ignoré.

Réalisé avec [Claude Code](https://claude.com/claude-code).

### Relais des modèles HuggingFace

Certains visiteurs ne peuvent pas joindre huggingface.co (proxy d'hôpital ou d'entreprise, blocage national) mais peuvent joindre votre site. Pour eux, le conteneur relaie les modèles : le navigateur essaie d'abord HuggingFace et, en cas d'échec, demande le chemin `/models/` de ce serveur. Le service de signalisation répond en **diffusant en flux** le fichier depuis HuggingFace au fur et à mesure qu'il arrive. Rien n'est stocké sur disque, et la mémoire se limite à quelques petits tampons par téléchargement, quelle que soit la taille du fichier. Les requêtes Range sont transmises telles quelles, donc un téléchargement interrompu reprend où il s'était arrêté.

C'est activé par défaut et ne demande aucune configuration. Quand un modèle est passé par le relais, l'application le dit au visiteur : un avis au-dessus de la transcription indique que HuggingFace n'était pas joignable depuis son réseau, et la barre latérale étiquette le modèle chargé « relayé par ce serveur ».

Seuls les dépôts de `VITE_MODEL_REPO` et les deux dépôts de diarisation sont relayés, chacun à sa révision configurée. Toute autre demande reçoit un 404 : ce n'est pas un proxy ouvert. Au **démarrage** du conteneur (et non à la construction de l'image, qui est mise en cache et ne dit rien de la machine où le conteneur tourne réellement), l'entrypoint récupère depuis HuggingFace la liste des fichiers et le `vocab.txt` de chaque dépôt relayé. Si l'un d'eux échoue, le conteneur **refuse de démarrer** : un relais incapable de joindre HuggingFace ne peut donc jamais être déployé sans que personne ne le remarque.

Réglages, tous dans `docker/.env` (voir `docker/env.example`) :

- `HF_TOKEN` : jeton HuggingFace facultatif, utilisé uniquement côté serveur et jamais envoyé aux navigateurs. Les requêtes anonymes partagent une limite de débit plus basse par IP de serveur ; un jeton la relève. Un jeton permet aussi au relais de servir un dépôt privé ou restreint que le jeton peut lire, et ce dépôt devient alors téléchargeable publiquement via `/models/`. Un jeton en lecture seule suffit.
- `HF_RELAY_MAX_STREAMS` : nombre maximal de téléchargements simultanés, tous visiteurs confondus (16 par défaut, et 8 par visiteur). Les requêtes en trop reçoivent un 503 avec `Retry-After`, et le navigateur réessaie.
- `HF_MODEL_RELAY=false` : désactive le relais. Les navigateurs téléchargent alors directement depuis HuggingFace, et rien d'autre.

Chaque téléchargement relayé traverse votre serveur deux fois (entrée depuis HuggingFace, sortie vers le visiteur) : comptez-le dans votre bande passante.

L'application vérifie aussi en arrière-plan, dès le chargement de la page, si HuggingFace est joignable (un HEAD vers son API, budget de quatre secondes). C'est important sur les réseaux qui font disparaître le trafic sortant au lieu de le refuser : la tentative HuggingFace n'y échoue pas, elle **reste bloquée** pendant tout le délai de connexion du navigateur avant même que le relais soit essayé. Quand la vérification est négative, le chargement commence par `/models/` et saute la tentative vouée à l'échec, et les deux modèles de diarisation suivent la même réponse. Si `/models/` échoue ensuite, HuggingFace est essayé quand même, donc ce réordonnancement ne peut pas faire échouer un chargement. Sans réponse du tout, l'ordre reste inchangé.

**Vérifier le relais depuis un navigateur.** Sur une machine où HuggingFace fonctionne, le relais ne sert normalement jamais rien. Pour l'exercer, ouvrez la section **Debug** de la barre latérale et réglez **Source des modèles (relais /models)** sur **Forcer le relais** : tous les poids passent alors par `/models/`, et la barre latérale affiche « depuis HuggingFace, relayé par ce serveur » pour le modèle chargé. **HuggingFace uniquement** fait l'inverse et ne touche jamais `/models/`. **Auto** (par défaut) est le comportement décrit plus haut. Le choix est enregistré, et la console affiche `[App] relay debug mode: ...` tant qu'il n'est pas sur Auto.

**Migration depuis l'ancien miroir local.** `LOCAL_MODEL_PATH`, `PRECOMPRESS_MODELS` et `VITE_MODEL_SOURCE` ont disparu, avec le dossier de modèles monté qu'ils configuraient. Le conteneur refuse de démarrer tant que l'une d'elles est encore définie, ou que quelque chose est encore monté sur `/models`, pour qu'un réglage oublié ne puisse pas être ignoré en silence. Retirez-les de `docker/.env`, supprimez le volume de modèles de votre fichier compose, puis le dossier.

Réalisé avec [Claude Code](https://claude.com/claude-code).

### Serveur d'API compatible OpenAI

L'application navigateur reste le produit ; mais le même pipeline peut aussi être servi sans interface, en HTTP, pour un client qui parle déjà l'**API de transcription audio d'OpenAI** (les SDK OpenAI, Open WebUI, des greffons de prise de notes, le client de `whisper.cpp`, un script curl). Ce serveur se trouve dans [`scripts/openai-like-server/`](./scripts/openai-like-server/README.md) et fournit son propre `Dockerfile` durci et son `docker-compose.yml`.

```bash
cd scripts/openai-like-server
cp env.example .env                 # MODEL_DIR est la seule valeur obligatoire
docker compose up -d --build

curl -sS -F file=@reunion.ogg http://127.0.0.1:8002/v1/audio/transcriptions
# {"text":"..."}
```

Ce qu'il apporte de plus qu'une simple encapsulation :

- `POST /v1/audio/transcriptions` avec `json` / `text` / `srt` / `vtt` / `verbose_json`, ainsi que les orthographes de whisper.cpp (`POST /inference`) et de whisper-asr-webservice (`audio_file`, `output`, `initial_prompt`, `hotwords`, ...).
- **Le renforcement de phrases en HTTP** : choisissez une liste par requête avec `phrase_boost=<nom>`, ou envoyez des termes en ligne. Le champ `prompt` d'OpenAI atterrit ici, parakeet n'ayant aucun conditionnement textuel par lequel l'orienter.
- **L'identification des locuteurs** en option via `diarize=true`, avec le moteur utilisé par l'application navigateur, donc des étiquettes identiques.
- Les options et champs whisper qu'il ne peut pas honorer sont **refusés avec une explication**, jamais ignorés en silence : une transcription correspond toujours à ce qui a été demandé.
- Authentification Bearer (clé vide = aucune authentification, et il refuse de démarrer sans clé sur une adresse non locale), file d'attente FIFO stricte avec 429/504, plafond de téléversement, conteneur non-root en lecture seule, et un journal qui ne contient jamais vos transcriptions.

Il **importe** le pipeline de ce dépôt au lieu de le réimplémenter : sa sortie est donc identique octet pour octet à celle de la CLI `scripts/transcribe.mjs` à options égales. Voir son [README](./scripts/openai-like-server/README.md) pour la référence complète de l'API.

Construit avec [Claude Code](https://claude.com/claude-code).

## Dépannage

### Réinitialiser l'application

Si un paramètre enregistré laisse un jour l'application dans un état bloqué ou figé
(au point que le bouton **Tout réinitialiser** intégré n'est plus accessible), chargez
la page avec `?reset` ajouté à l'URL, par exemple `https://votre-instance/?reset`. Cela
efface les paramètres enregistrés et démarre sur les valeurs par défaut ; le `?reset`
est ensuite retiré de la barre d'adresse afin qu'un rechargement normal ne purge pas à
nouveau. Votre historique de transcriptions est stocké séparément et reste intact. Un
repli via le hash `#reset` est aussi pris en compte lors d'un chargement ou d'un
rechargement neuf.

Construit avec [Claude Code](https://claude.com/claude-code).

### Débogage mobile

Ajoutez `?debug=1` à n'importe quelle URL pour charger les outils de développement [eruda](https://github.com/liriliri/eruda)
intégrés à la page, utiles pour inspecter les journaux de la console et les requêtes réseau sur un téléphone
où vous ne pouvez pas ouvrir les devtools de bureau. Eruda est vendorisé localement (servi
depuis la même origine avec SRI), donc rien n'est récupéré depuis un CDN à l'exécution.

Exemples :

- Application principale : `https://votre-hote/?debug=1`
- Page micro distant : `https://votre-hote/remote-mic.html?debug=1#ROOMID:SECRET:K`
  (les infos de salle sont dans le fragment de hash, donc `?debug=1` va avant le `#`)

Sans `?debug=1`, aucune surface de devtools n'est livrée à l'utilisateur.

## Le projet

### Architecture

Pour une carte fichier par fichier de la base de code (le moteur d'inférence, l'interface,
le serveur de signalisation, l'empaquetage Docker et la suite de tests) voir
[ARCHITECTURE.md](./ARCHITECTURE.md).

### Dépôts liés

Les modèles chargés par cette application, ainsi que toute la chaîne ASR médicale française qui les produit, sont publics.

| Dépôt | Ce que c'est |
| --- | --- |
| [Olicorne/UltiMed-ASR-FR-v2](https://huggingface.co/datasets/Olicorne/UltiMed-ASR-FR-v2) | Le jeu de données sur lequel le fine-tune a été entraîné : 601 228 clips / 3 348 h de parole médicale française synthétisée, plus un sous-ensemble [PARROT](https://doi.org/10.1016/j.ejrai.2025.100066) réservé à l'évaluation. |
| [Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx) | Le fine-tune médical français (UltiMed v1), exporté en ONNX (fp32 / fp16 / int8 / w4a8). Le modèle médical par défaut de l'application, celui que choisit le mode médical. |
| [Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx) | UltiMed v2.1 (publié le 2026-12-07), exporté en ONNX (fp32 / fp16 / int8 / w4a8) : le jeu de données v2 réentraîné avec la recette de la v1, meilleur que la v1 en dictée réelle (WER sur vraie voix 9,5 contre 11,3, anglais 5,7 contre 7,4, noms de médicaments à égalité). Une alternative prise en charge à la v1, pas expérimentale : même tokenizer et mêmes fichiers, seuls les poids changent. |
| [Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-ultra-onnx) | [moondream/parakeet-ultra](https://huggingface.co/moondream/parakeet-ultra) exporté en ONNX (fp32 / fp16 / int8 / w4a8). |
| [Olicorne/parakeet-tdt-0.6b-v3-redux-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-redux-onnx) | [moondream/parakeet-redux](https://huggingface.co/moondream/parakeet-redux), un modèle à poids ternaires, exporté en ONNX (fp32 / fp16 / int8 / w4a8 / w2a8, les trois derniers encodant les poids ternaires exactement). |
| [Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx) | L'export v3 simple dont dérive le fine-tune : l'ONNX amont re-quantifié pour la précision int8 sur les longs audios et optimisé au niveau du graphe pour la vitesse en navigateur. Remplacé par l'export ultra et plus proposé par l'application ; laissé en ligne pour que les liens existants fonctionnent encore. |
| [Olicorne/Nemotron-3-Diarization-web-onnx](https://huggingface.co/Olicorne/Nemotron-3-Diarization-web-onnx) | [nvidia/Nemotron-3-Diarization](https://huggingface.co/nvidia/Nemotron-3-Diarization), le modèle d'identification des locuteurs, exporté en ONNX pour le navigateur (fp32 / fp16 / int8). |
| [plumedorg](https://github.com/plumedorg/) | Plumed, une application de reconnaissance vocale multiplateforme pour les soignants francophones (un fork de [Murmure](https://github.com/Kieirra/murmure)), et sa page d'accueil. |
| [UltiMed-Org](https://github.com/UltiMed-Org) | La chaîne ASR médicale française : les scripts qui ont construit les jeux de données UltiMed-ASR-FR v1 et v2, les installations TTS Voxtral qui les ont prononcés, les scripts d'entraînement NeMo des fine-tunes et les règles de correction des noms de médicaments et des termes médicaux derrière l'affichage **Médicaments**. |
| **Ce dépôt** | L'application navigateur documentée ici. |

### Licence

Le code de l'application est sous licence **AGPLv3** (voir le fichier LICENSE).

Certaines listes de phrase boosting fournies incluent des noms de bactéries dérivés de LPSN (List of Prokaryotic names with Standing in Nomenclature), qui est sous licence **CC BY-SA 4.0**, pas AGPLv3 : la liste `lorn` (List of Recommended Names for bacteria of medical importance) et les noms de bactéries fusionnés dans la liste `french_medical`. Voir [ATTRIBUTION.md](./ATTRIBUTION.md) pour les détails et l'attribution requise.

La police de l'interface, [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) du Braille Institute, est fournie sous **SIL Open Font License 1.1** (voir `app/ui/vendor/atkinson-hyperlegible-next/LICENSE`).

L'échange de clés post-quantique du micro distant utilise ML-KEM-1024 de [@noble/post-quantum](https://github.com/paulmillr/noble-post-quantum) par Paul Miller, fourni sous **licence MIT** (voir `app/ui/vendor/noble-post-quantum/LICENSE`).

### Remerciements

- **[ysdede/parakeet.js](https://github.com/ysdede/parakeet.js)** – Projet original dont celui-ci est forké
- **[LPSN (List of Prokaryotic names with Standing in Nomenclature)](https://lpsn.dsmz.de/)** – Source des noms de bactéries dans les listes de boosting `lorn` (List of Recommended Names for bacteria of medical importance) et `french_medical`, utilisés sous licence CC BY-SA 4.0 (voir [ATTRIBUTION.md](./ATTRIBUTION.md))
- **[nvidia/parakeet-tdt-0.6b-v3](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3)** – Le modèle ASR sous-jacent par NVIDIA
- **[istupakov/parakeet-tdt-0.6b-v3-onnx](https://huggingface.co/istupakov/parakeet-tdt-0.6b-v3-onnx)** – Conversion ONNX du modèle
  - Cela a été essentiel pour me permettre de réaliser ma propre quantization améliorée, disponible sur [Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx](https://huggingface.co/Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx)
- **[istupakov/onnx-asr](https://github.com/istupakov/onnx-asr)** – Implémentation de référence en Python
- **ONNX Runtime Web** – Rend l'inférence dans le navigateur possible
- **[nvidia/Nemotron-3-Diarization](https://huggingface.co/nvidia/Nemotron-3-Diarization)** – Modèle d'identification des locuteurs Streaming Sortformer de NVIDIA (OpenMDW-1.1), exporté pour le navigateur avec Claude Code sous le nom [Olicorne/Nemotron-3-Diarization-web-onnx](https://huggingface.co/Olicorne/Nemotron-3-Diarization-web-onnx)
- **[3D-Speaker CAM++](https://huggingface.co/csukuangfj/speaker-embedding-models)** – Modèle d'empreinte vocale servant à reconnaître une voix d'un enregistrement à l'autre (Apache-2.0)

### Crédits

Ce fork est basé sur **[ysdede/parakeet.js](https://github.com/ysdede/parakeet.js)** – tout le gros du travail et le crédit de l'implémentation originale lui reviennent. Cela n'existerait pas sans leur excellent travail.
