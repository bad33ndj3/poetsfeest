# Tandenpoets-PoC

Kan een camera zien **of er een poetsbeweging is**? Meer niet. Dit zegt niets over
tandplak, welke tanden, of schoon. Een ouder blijft erbij en poetst na.

![Dansende speelgoeddino](docs/spel-dino.png)
![Dansende speelgoedprinses](docs/spel-prinses.png)

## Het spel: Poetsfeest

Open https://bad33ndj3.github.io/poetsfeest/ (of lokaal de adressen hieronder). Kies dino of prinses en druk op Start.
Met **Camera aan** geef je toestemming en zie je of je goed in beeld bent; het spel zelf toont alleen de avatar.
Liedje en speeltje gaan alleen verder zolang er gepoetst wordt; het speeltje wiegt dan rustig.
Zes stappen van 20 seconden (onder, dan boven; binnenkant, buitenkant, bovenop) met tonen en stem.
Daarna poetst papa of mama na. Pas na **Klaar, nagepoetst** volgt het feest met het grote dansje.
Wacht het speeltje 7 seconden, dan volgt één uitnodiging. Achtergrond: `docs/leerontwerp.md` en `docs/peuters.md`.
Het kind ziet alleen de avatar, niet zichzelf.

- Na de laatste poetsbeweging speelt het nog even door (ongeveer 1,5 s, bij twijfel 2,5 s).
- `Proberen zonder camera`: houd het toneel vast = poetsen.
- Kort proefrondje: `/?sec=20`. Liedjeslengte: `SONG_SECONDS` in `public/song.mjs`.
- Het liedje is eigen en wordt ter plekke gemaakt (`public/music.mjs`).
- Nog niet gebouwd: zelf een avatar samenstellen.

Test op de iPhone:

| # | Doe dit | Verwacht | Gezien |
| --- | --- | --- | --- |
| S1 | Start met de stil-schakelaar aan én uit | muziek hoorbaar | |
| S2 | Poets, stop, poets weer | liedje en dans pauzeren en gaan verder | |
| S3 | Luister naar het volume met camera aan | hard genoeg in de badkamer | |
| S4 | Twee minuten niet aanraken | scherm blijft aan | |
| S5 | Sta goed in beeld en start | geen "Ik zie je niet" (anders levert Safari geen beelden) | |
| S6 | Poets echt | liedje start. Zo niet: kijk op de testpagina naar `beelden/s` (onder 6 telt hij niet) | |

Geen geluid? Tik één keer op het toneel.

Niet getest: het liedje is nooit beluisterd (alleen gemeten dat er geluid uitkomt),
liedje starten door echt poetsen via de camera, iPhone-geluid, Safari, en of een peuter dit leuk vindt.

## Starten

Nodig: Node 20+. Geen `npm install`; modellen en bibliotheek staan in `public/`.

**Mac**

```bash
node server.mjs
```

Open <http://localhost:8600> en druk op **Start camera**.
Wil je de iPhone als camera: Continuity Camera (iPhone bij de Mac, zelfde Apple ID)
en kies die camera in de browserinstellingen. Niet door mij getest.
Getest in Chromium, niet in Safari: neem op de Mac eerst Chrome.

**iPhone (Safari)**

```bash
node server.mjs --https
```

Open op de iPhone de `https://….local:8643`-link die verschijnt (zelfde wifi).

- Safari geeft de camera alleen via HTTPS of `localhost`. Een `http://192.168…`-adres werkt niet.
- Het certificaat is zelfgemaakt. Safari waarschuwt: **Toon details → bezoek deze website**.
- Vraagt de Mac of `node` inkomende verbindingen mag ontvangen: sta dat toe.
- **Niet getest:** of jouw iPhone na die waarschuwing de camera geeft. Lukt het niet:
  AirDrop `.cert/cert.pem` (nooit `key.pem`), installeer het profiel, en zet vertrouwen aan
  bij Instellingen → Algemeen → Info → Certificaatvertrouwen. Na de test weer verwijderen.
- Ander netwerk of IP-adres: verwijder de map `.cert` en start opnieuw (30 dagen geldig).
- `--https` is zichtbaar voor iedereen op je wifi. Stop de server na het testen (Ctrl-C).

## Online

Elke push naar `main` draait de tests en zet `public/` op GitHub Pages.
De testpagina staat op `/test.html`. Modellen en bibliotheek: Apache-2.0, van Google MediaPipe.

## Privacy

- Camera gaat alleen aan via de startknop. Uit bij Stop, tab verbergen of sluiten.
- Geen audio, geen opname, geen opslag, geen upload.
- MediaPipe [meldt zelf gebruiksstatistieken aan Google](https://github.com/google-ai-edge/mediapipe#privacy-notice)
  (geen beelden). De server blokkeert dat met `connect-src 'self'`. In de browser zie je
  daarom een geblokkeerde melding naar `odml.pa.googleapis.com`. Dat hoort zo.
  Host je `public/` ooit ergens anders, neem die header dan mee.

## Hoe het werkt

- [Face Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js): ogen en mond.
- [Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/web_js): 21 punten per hand.
- `public/detector.mjs`: poetsen = hand dicht bij de mond **en** minstens 3 omkeringen
  in 1,5 s, zowel ten opzichte van het gezicht als van de hand zelf.
  Zo tellen "nee" schudden en samen bewegen niet mee.
- Versie vastgezet: `@mediapipe/tasks-vision` 1.5.0 (Apache-2.0), modellen `float16/1`.

| Status | Betekenis |
| --- | --- |
| Poetsbeweging | hand gaat heen en weer bij de mond |
| Geen poetsbeweging | hand in beeld, maar stil of ver weg |
| Niet zeker | hand net uit zicht bij de mond, te traag beeld, of nog aan het kijken |
| Niet zichtbaar | geen gezicht of geen hand |

## Handmatige test (eerst jijzelf, ±5 minuten)

Telefoon rechtop op ooghoogte, gezicht en hand in beeld, licht van voren.
Houd elk 10 seconden vol.

| # | Doe dit | Verwacht | Gezien |
| --- | --- | --- | --- |
| 1 | Poets voorkant, hand in beeld | Poetsbeweging | |
| 2 | Poets kiezen links en rechts | Poetsbeweging | |
| 3 | Poets met kleine rustige streken | Poetsbeweging | |
| 4 | Borstel stil in de mond | Geen | |
| 5 | Borstel stil, schud "nee" en knik | Geen | |
| 6 | Poets terwijl je hoofd beweegt | Poetsbeweging | |
| 7 | Hand stil bij kin, zonder borstel | Geen | |
| 8 | Mond afvegen, doen alsof je eet | Geen (twijfelgeval) | |
| 9 | Zwaai met gestrekte arm, ver van je gezicht | Geen | |
| 9b | Zwaai vlak naast je oor | waarschijnlijk Poetsbeweging (bekende fout) | |
| 14 | Tweede persoon naast je in beeld, jij poetst | Poetsbeweging (kan mislukken) | |
| 10 | Hand helemaal voor de mond, poets | Poetsbeweging of Niet zeker | |
| 11 | Poets met alleen je pols (hand bijna stil) | onbekend: noteer | |
| 12 | Hand uit beeld | Niet zeker, na 4 s Niet zichtbaar | |
| 13 | Tab verbergen | camera-lampje uit | |

Noteer ook `beelden/s` uit het debugblok, en bij rij 1–2 de waarde `hand–mond`.
De grens voor "bij de mond" staat op 2,2 oogafstanden (ongeveer 20 cm bij een volwassene).
Dat is ruim; met jouw waarden kan `near` in `public/detector.mjs` omlaag.
**Het belangrijkste:** blijven `gezicht: ja` en `handen: 1` staan met een borstel in je vuist?

Pas daarna met een peuter, met jou ernaast. Niets opnemen.

## Getest

- `node --test`: 48 tests op **verzonnen** trajecten, ook op 15 en 10 beelden/s.
- In de T3-browser (Chromium): alle 11 simulaties gaven de verwachte status.
- Camerapad met een **nepstream** en openbare MediaPipe-testfoto's: gezicht en hand
  werden (apart) herkend, Stop beëindigde de stream.
  Snelheid daar: 16 beelden/s (verborgen browservenster, geen telefoonmaat).
- Grens in simulatie: heen-en-weer vanaf ongeveer 0,15 oogafstand telt (ongeveer 1 cm);
  trager dan ongeveer 1 Hz niet.

**Niet getest:** een echte camera, echt poetsen, Safari, iPhone, snelheid op de telefoon,
kinderen, slecht licht, gezicht en hand samen in één echt beeld.
De drempels zijn afgesteld op mijn eigen simulatie, dus die tests bewijzen alleen de
logica, niet de herkenning.

## Conclusie: voorlopig "go" voor de test, nog niet voor het spel

De techniek draait lokaal in de browser. Of het bij een peuter werkt, is onbekend.

Bekende risico's:
- Een vuist met borstel, half voor het gezicht, kan slecht herkend worden.
- Peuters draaien weg, kijken omlaag of kauwen op de borstel.
- Eten, vegen of krabben met snelle beweging telt als poetsen. De borstel wordt niet gezien.
- De hand van de ouder telt ook mee.
- Er wordt maar één gezicht gevolgd. Dat kan de ouder zijn in plaats van het kind.

**Go** als rij 1–6 bij jou grotendeels kloppen en `gezicht` en `handen` meestal blijven staan.
**No-go voor alleen handen** als de hand vaak wegvalt. Volgende stap is dan een
felgekleurde sticker of ring op de borstel en die kleur volgen (nog niet gebouwd).
Maak het spel hoe dan ook vergevingsgezind: belonen bij beweging, nooit straffen bij twijfel.
