# 13.3.0 (2026-12-10)

## Modèles

- UltiMed v2.1 est désormais proposé comme un choix normal à côté d'UltiMed v1, qui reste le modèle médical par défaut. Sur de la dictée réelle, v2.1 a mesuré un taux d'erreur de mots de 9,5 % contre 11,3 % pour v1 (5,7 % contre 7,4 % en anglais), à égalité sur les noms de médicaments. Les liens et choix enregistrés qui pointaient vers l'ancien UltiMed v2 chargent maintenant v2.1.

## Mode médical

- La liste de mots médicaux français est maintenant séparée en deux : les noms de médicaments sont renforcés à la force 1, les autres termes médicaux plus légèrement (0,33). Sur 400 extraits médicaux français (UltiMed v1, int8, faisceau 5), le taux d'erreur de mots passe de 4,37 % sans renforcement à 4,19 %.
- Nouveau réglage **Ralentir l'audio** (Modèle et performance) : l'audio est étiré avant la transcription, sans changer la hauteur de la voix, ce qui peut aider avec les personnes qui parlent vite. La lecture, l'audio enregistré et les horodatages des mots ne changent pas. Le mode médical le règle à 80 %.
- Les corrections de noms de médicaments et de termes médicaux comptent maintenant environ 60 000 règles (contre environ 25 000), dont des variantes trouvées avec UltiMed v2.1 sur de l'audio bruité, ralenti et accéléré.
- Une correction dont le remplacement commence par un article ne le double plus après une élision : « l'asperlatine » reste tel quel au lieu de devenir « l'la scarlatine » (environ 5 700 règles concernées).
- Dictée : « trois points » seul ne devient plus des points de suspension, donc « trois points de suture » reste tel quel. « Trois petits points » et « points de suspension » fonctionnent toujours.

## Micro à distance

- La liaison entre le téléphone et l'ordinateur utilise maintenant un échange de clés hybride (P-384 + ML-KEM-1024) et un secret de QR code plus long, pour qu'une session enregistrée reste protégée même face à un futur ordinateur quantique.
- Dès qu'un téléphone est connecté, le secret contenu dans le QR code est remplacé : quelqu'un qui lit l'historique du navigateur du téléphone ne peut plus s'en servir pour prendre sa place.
- Les deux côtés doivent utiliser cette version : un ancien onglet resté ouvert sur le téléphone ou l'ordinateur refusera l'appairage. Rechargez-le.

## Corrections

- Dans de rares cas, l'application pouvait oublier tous vos réglages au rechargement suivant. Ils sont désormais conservés.

## Sécurité

- La bibliothèque WebSocket du serveur de signalisation a été mise à jour pour corriger une faille qui permettait à un pair d'épuiser la mémoire du serveur en l'inondant de pings.
