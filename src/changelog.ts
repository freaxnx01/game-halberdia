import { t } from './i18n';

declare const __BUILT__: string;
/** When this page was built, see vite.config.ts. */
export const BUILT = new Date(__BUILT__);

interface Change { version: string; /** ISO date. */ day: string; news: string[] }

/** What is new for players, newest first. The first one is the version shown in the menu: a new entry makes a new version. */
export const CHANGES: Change[] = [
  { version: '0.57', day: '2027-01-02', news: [
    t('Neue Musik: Die Wikinger haben ihr eigenes Stück, „Langschiff am Ufer“, und bei den Eidgenossen spielt im Industriezeitalter das Handörgeli einen Ländler.'),
  ] },
  { version: '0.56', day: '2027-01-01', news: [
    t('Kampfwagen, grosse Schiffe und Belagerungstürme tragen die Fahne ihres Volkes statt eines einfarbigen Tuchs, die Hussiten also den Kelch.'),
  ] },
  { version: '0.55', day: '2026-12-31', news: [
    t('Fussspuren im Schnee und im Sand sind nicht mehr so gleichmässig: Jeder geht in seinem eigenen Schritt.'),
    t('Vögel zwitschern nur noch ab und zu und leiser, in der Wüste gar nicht mehr.'),
  ] },
  { version: '0.54', day: '2026-12-31', news: [
    t('Alles, was nur an oder aus sein kann, hat jetzt einen Schalter: in den Einstellungen und im Karteneditor.'),
  ] },
  { version: '0.53', day: '2026-12-30', news: [
    t('In den Einstellungen sind die Häkchen für Musik, Geräusche und Stimmen jetzt Schalter.'),
  ] },
  { version: '0.52', day: '2026-12-30', news: [
    t('Musik, Geräusche und Stimmen lassen sich in den Einstellungen mit einem Häkchen aus- und einschalten. Der Regler bleibt dabei, wo er ist.'),
    t('Im Nachschlagewerk gibt es jetzt „Musik“: alle Stücke des Spiels und die Feldmusik der Völker zum Anhören.'),
  ] },
  { version: '0.51', day: '2026-12-30', news: [
    t('Der Karteneditor ist aufgeräumt: Werkzeuge in Gruppen, „Zurück“ immer sichtbar, Tiere und Einstellungen zum Zuklappen, und auf Tablets grössere Knöpfe.'),
  ] },
  { version: '0.50', day: '2026-12-30', news: [
    t('Neuer Feldzug „Vom Bund zum Staat“: die Schweiz in sieben Schlachten, von der Escalade in Genf 1602 über Dufour bis zur Grenzbesetzung 1914.'),
  ] },
  { version: '0.49', day: '2026-12-30', news: [
    t('Ganz selten platzt einer Kanone beim Schuss das Rohr und biegt sich vorne auf wie eine Blume. Dann schiesst sie nicht mehr, bis Bürger sie für ein wenig Gold geflickt haben.'),
  ] },
  { version: '0.48', day: '2026-12-30', news: [
    t('Auch Pulverfässer und Feuergräben können sich jetzt selbst auslösen: anklicken und wählen, ab wie vielen Feinden. Ein Graben zählt in seiner ganzen Länge.'),
  ] },
  { version: '0.47', day: '2026-12-30', news: [
    t('Unter jedem Spruch im Nachschlagewerk steht jetzt, was er bedeutet.'),
  ] },
  { version: '0.46', day: '2026-12-30', news: [
    t('Brandkugeln können sich selbst auslösen: Kugel anklicken und wählen, ab wie vielen Feinden sie losrollt. Für eigene Fallen gibt es den Skriptbefehl „roll“ und das Beispiel „Brandkugel-Falle“.'),
    t('Im Nachschlagewerk stehen links jetzt die Sprüche aller Völker zur Auswahl.'),
  ] },
  { version: '0.45', day: '2026-12-30', news: [
    t('Vierzehn neue Sprüche auf Zürichdeutsch, vom „Sali!“ bis zum „Uf si mit Gebrüll!“. Winkelried, Tell und Bubenberg haben jetzt je einen eigenen.'),
    t('Im Nachschlagewerk steht bei jedem Volk eine Seite „Sprüche“: alles, was die Leute sagen, zum Lesen und Anhören. Das Fenster ist auch grösser.'),
  ] },
  { version: '0.44', day: '2026-12-30', news: [
    t('Die Eidgenossen kommen jetzt aus dem ganzen Land: Die einen sprechen weiter Zürichdeutsch, andere Französisch oder Italienisch, und ein paar grüssen mit „Allegra!“.'),
    t('Dufour, Guisan und Mère Royaume sprechen Französisch, denn sie kommen aus Genf und der Waadt.'),
    t('Neue Musik: „Morgen am See“, ein ruhiges Stück für Harfe.'),
  ] },
  { version: '0.43', day: '2026-12-30', news: [
    t('Auf Tablets bleibt mehr von der Karte sichtbar: Die Knopfleiste unten ist flacher und lässt sich schieben, Reiter und kleine Knöpfe sind gross genug für Finger.'),
    t('Behoben: Auf schmaleren Bildschirmen verdeckte die Vorratsleiste die Glocke und die Knöpfe für das Tempo.'),
  ] },
  { version: '0.42', day: '2026-12-30', news: [
    t('Die Eidgenossen kommen jetzt bis 1914: mit Milizsoldaten, Scharfschützen, Grenadieren, Radfahrern und allem, was das Industriezeitalter bringt, nur ohne Reiter.'),
    t('Zwei neue Feldherren: General Dufour breitet seine Landkarte aus, dort siehst Du alles und triffst härter. General Guisan macht Mauern und Türme zum Réduit.'),
    t('Neue Häuser für die Eidgenossen: weisse Stadthäuser mit Fensterläden, später Sandstein mit grünen Kuppeln, dazu Bahnhof, Fabrik und Flugplatz.'),
  ] },
  { version: '0.41', day: '2026-12-30', news: [
    t('Stempel: Speichere Mauern, Türme, Tore oder ein ganzes Dorf unter einem Namen und baue es genau so nochmals. Umschalt+C oder der Knopf neben den Favoriten.'),
    t('Behoben: Bei England, Frankreich, Habsburg und Schweden öffnete sich das Fenster „Fortschritt“ nicht richtig.'),
  ] },
  { version: '0.40', day: '2026-12-29', news: [
    t('Drei neue Schweizer Helden zur Wahl: Wilhelm Tell mit dem Apfelschuss, Adrian von Bubenberg für Mauern und Türme und Mère Royaume mit ihrer heissen Suppe.'),
  ] },
  { version: '0.39', day: '2026-12-29', news: [
    t('Neues Skript-Beispiel „Fleissiges Dorf“: Freie Bürger sammeln von selbst, neue kommen nach, und wenn der Platz ausgeht, entsteht ein Haus.'),
  ] },
  { version: '0.38', day: '2026-12-29', news: [
    t('Einstellungen und Feldzüge sind breiter und in Gruppen geordnet. „Zurück“ bleibt auf allen Menüseiten unten im Bild.'),
  ] },
  { version: '0.37', day: '2026-12-29', news: [
    t('Neuer Feldzug für England: „Keine Insel mehr“, sechs Schlachten von 1871 bis 1912 mit Tunnel, Unterseebooten und Luftschiff.'),
    t('„Neue Partie“ ist breiter und in vier Gruppen geordnet. Der Zeitraum heisst jetzt „Mittelalter bis 1914“.'),
    t('Einstellungen: Musik, Geräusche und Stimmen haben je einen Lautstärkeregler. Von Anfang an sind Musik und Geräusche etwas leiser als die Stimmen.'),
    t('Wer ein Gebäude platziert, sieht nun, dass er es mit R drehen kann.'),
    t('Eichhörnchen klettern nun dicht an der Rinde, auch an schiefen Stämmen.'),
  ] },
  { version: '0.36', day: '2026-12-29', news: [
    t('Eindecker greifen an: Der Pilot wirft auf Befehl kleine Bomben von Hand, auch auf Panzerwagen. Der Computer nutzt sie ebenfalls.'),
    t('Der Computer ist klüger: Er wartet Stürme ab, hält sein Pulver trocken, legt Stacheldraht und Krähenfüsse, nutzt Geheimgänge und sprengt Deine Schienen.'),
  ] },
  { version: '0.35', day: '2026-12-29', news: [
    t('Übungsplatz: Auf der neuen Seite „Wetter“ stellst Du Tag, Abend, Nacht, Regen oder Sturm ein, mitten im Gefecht.'),
    t('Gebäude und Truppen lassen sich aus dem Feld direkt auf die Karte ziehen. Die Karte scrollt dabei nicht mehr davon.'),
    t('Ist eine Brandkugel gewählt, zeigt ein roter Pfeil, wohin und wie weit sie rollt.'),
    t('Nach dem Platzieren ist Schluss: Ein Klick stellt hin, und was Du hingestellt hast, ist gleich ausgewählt.'),
    t('Übungsplatz und Kreativmodus: C kopiert ausgewählte Truppen, samt ihrer Aufstellung.'),
    t('Übungsplatz: Ein Suchfeld findet Truppen und Gebäude aller Völker, schon mit ein paar Buchstaben wie „pulv“.'),
    t('Ein Klick neben das Menü schliesst es, und das Spiel geht weiter.'),
    t('Wer ein Ziel gar nicht oder kaum verletzen kann, sagt es jetzt: Ein Eindecker ist unbewaffnet, und an Panzerwagen prallt fast alles ab.'),
    t('Fischschwärme kräuseln das Wasser mit feinen, unregelmässigen Wellen.'),
    t('Luftschiffe und Flugzeuge weichen einander aus und fliegen auf verschiedenen Höhen, statt ineinander zu stecken.'),
    t('Neue Haltung „Abwartend“: Truppen greifen nur auf Befehl an, wehren sich aber. Auf dem Übungsplatz gilt sie am Anfang für alle.'),
    t('Übungsplatz übersichtlicher: Wasser, Luft, Mauern und Fallen haben eigene Seiten.'),
  ] },
  { version: '0.34', day: '2026-12-29', news: [
    t('Die Eidgenossen sprechen jetzt Zürichdeutsch, vom „Grüezi!“ der Bürger bis zum „Jetz chlöpft\'s!“ der Soldaten.'),
    t('Übungsplatz: Ein Knopf mit der Flagge zeigt, wessen Truppen Du aufstellst, und führt zur Auswahl aller Völker.'),
    t('Helden tragen in jedem Kästchen eine Krone, und ihr Tooltip zeigt die Flagge ihres Volkes. Auf dem Übungsplatz haben sie eine eigene Seite.'),
    t('Auf dem Übungsplatz stehen sich die Heere am Anfang weiter entfernt gegenüber: Das Gefecht beginnt erst, wenn Du es willst.'),
    t('Wer den Übungsplatz oder den Kreativmodus verlässt, kommt ins Hauptmenü.'),
    t('Auf dem Übungsplatz ist alles gratis: Auch Ausbilden und Forschen kostet keine Rohstoffe mehr.'),
    t('Ein Doppelklick auf eine Mauer, Palisade oder einen Graben wählt die ganze Linie. Entf reisst sie auf einmal ab.'),
    t('Die Zugbrücke liegt jetzt unten, bis ein Feind naht. Mit „Oben halten“ bleibt sie zu.'),
    t('Regenpfützen sehen jetzt aus wie Wasser, mit Schlamm am Rand.'),
    t('Tooltips sagen nur noch, was eine Einheit oder ein Gebäude ausmacht. Wie man baut und ausbildet, steht einmal darunter.'),
    t('Das runde Schnellbaumenü gibt es jetzt auch auf dem Übungsplatz: Rechtsklick auf freien Boden.'),
  ] },
  { version: '0.33', day: '2026-12-29', news: [
    t('Feldmusiker für jedes Volk: Dudelsackspieler, Tambouren, Trompeter, Hornbläser und mehr. Fusssoldaten in ihrer Nähe marschieren schneller, und wer nahe heranzoomt, hört sie spielen.'),
    t('Karacken, Linienschiffe und die Vasa feuern bei einer Breitseite mit jedem Rohr eine Kugel ab, eine kurz nach der anderen.'),
    t('Bürger pflücken Beeren und Pilze jetzt auf den Knien von Hand, statt sie mit der Sichel zu schlagen.'),
    t('Neue Geräusche: Maschinengewehre feuern in Garben, und beim Bäumefällen hört man eine echte Axt.'),
    t('Die Vorführung im Hauptmenü heisst jetzt „Einblicke ins Spiel“.'),
  ] },
  { version: '0.32', day: '2026-12-29', news: [
    t('Einblicke ins Spiel: Der Ton läuft von Anfang an, und Bild und Ton gehen weich von einer Szene in die nächste über.'),
    t('Schiffe weichen einander aus, statt ineinander zu fahren.'),
    t('Torpedotreffer explodieren, und wo ein Schiff sinkt, schiessen Fontänen aus dem Wasser.'),
    t('Auf den Schiffen stehen jetzt Matrosen in der Kleidung ihrer Zeit, keine Soldaten. Auf dem Panzerkreuzer bleibt das Deck leer.'),
    t('Gleise lassen sich mit Pulverfässern sprengen. Bürger, die neben der Lücke stehen, legen neue Schienen.'),
    t('Fussspuren, Hufabdrücke und Wagenspuren nun auch im Sand von Oase und Savanne. Ein Sandsturm verweht sie rasch.'),
    t('Zwischen Bahnhof und Strecke ist keine Lücke mehr in den Gleisen, und sie führen um Stonehenge herum.'),
  ] },
  { version: '0.31', day: '2026-12-29', news: [
    t('Neu im Hauptmenü: Einblicke ins Spiel mit Szenen aus dem ganzen Spiel, von Völkern und Tieren bis zu Wetter, Schiffen und allen Epochen.'),
  ] },
  { version: '0.30', day: '2026-12-29', news: [
    t('Regen, Schnee und Stürme springen beim Zoomen nicht mehr.'),
  ] },
  { version: '0.29', day: '2026-12-29', news: [
    t('Computer „normal“ und „schwer“: Ist der Gegner fast besiegt, greifen alle gemeinsam an, statt zu Hause zu warten. So enden mehr Partien mit einem Sieger.'),
    t('Grosse Dörfer des Computers holen Gold auch von weiter weg und verkaufen früher, was herumliegt.'),
  ] },
  { version: '0.28', day: '2026-12-29', news: [
    t('Zoomen mit Tasten: Umschalt und Pfeil nach oben oder unten, oder Bild auf und Bild ab.'),
    t('Taste 0 zeigt die ganze Karte bis zum Rand. Noch einmal 0 führt zurück.'),
  ] },
  { version: '0.27', day: '2026-12-29', news: [
    t('Der Kartenrand als alte Karte ist jetzt Standard. In den Einstellungen lässt er sich wieder schlicht machen.'),
    t('Nachschlagen: „Die alte Karte“ erklärt die lateinischen Worte am Rand.'),
    t('Die Bilder im Nachschlagewerk sind auch mitten im Spiel mit Kriegsnebel ganz zu sehen.'),
    t('Kartenrand „alte Karte“: Der Nebel über unerforschtem Gebiet bleibt grau.'),
  ] },
  { version: '0.26', day: '2026-12-29', news: [
    t('Übungsplatz: Platzieren geht jetzt wie im Kreativmodus. Jeder Klick stellt noch jemanden auf, Rechtsklick beendet, dann sind alle ausgewählt.'),
  ] },
  { version: '0.25', day: '2026-12-29', news: [
    t('Kartenrand wählbar: In den Einstellungen gibt es ihn auch als alte Karte auf Pergament, Terra incognita.'),
  ] },
  { version: '0.24', day: '2026-12-29', news: [
    t('Reiter und Knöpfe bleiben unter dem Mauszeiger: Die Leiste unten behält beim Umschalten ihre Grösse.'),
    t('Übungsplatz: Alle Völker lassen sich direkt aufstellen, ohne neu zu laden, auch die Eidgenossen.'),
    t('Übungsplatz: „Helden & Besondere“ zeigt alle Helden und Sondereinheiten aller Völker, so viele Du willst.'),
    t('Ein geladener Spielstand zeigt wieder die Stelle, an der Du gespeichert hast, und auf dem Übungsplatz nur das, was dort stand.'),
    t('Wer in einem späteren Zeitalter beginnt, hat mehr Vorräte.'),
  ] },
  { version: '0.23', day: '2026-12-29', news: [
    t('FAQ: Der Name des Spiels zum Anhören, auf Deutsch und auf Englisch.'),
    t('FAQ: Altersempfehlung und alles, was es extra für Kinder gibt.'),
    t('Industriezeitalter ausgemessen: Das Schnellfeuergeschütz ist nicht mehr allen überlegen, Radfahrer und reitende Artillerie lohnen sich eher.'),
    t('Der Computergegner bildet im Industriezeitalter keine veralteten Truppen mehr aus.'),
    t('Der Hinweis zu Stonehenge kommt ohne Nebel erst, wenn jemand von Deinen Leuten dort ist.'),
  ] },
  { version: '0.22', day: '2026-12-29', news: [
    t('Unterseeboote bleiben unsichtbar, bis sie schiessen oder ein Torpedoboot sie findet.'),
    t('Der Sanitätswagen fährt mit dem Heer und pflegt Verwundete.'),
    t('Stacheldraht hält Fusstruppen und Reiter auf, aber keinen Panzerwagen.'),
    t('Der Scheinwerfer leuchtet bei Nacht weit voraus.'),
    t('Radfahrer: schnell am Ort, schiessen zu Fuss.'),
    t('Das Orgelgeschütz: zwölf Läufe, eine Salve, im Schiesspulver-Zeitalter.'),
    t('Reitende Artillerie: Geschütze, die mit der Reiterei Schritt halten.'),
    t('Die Osmanen rudern Galeeren: nahe am Ufer schneller und stärker.'),
    t('Krähenfüsse halten Reiter auf, in jedem Zeitalter.'),
    t('Der Computergegner legt Seeminen vor sein Dock und stellt ein Geschütz auf seinen Zug.'),
    t('Skripte starten jetzt auch auf langsamen Geräten zuverlässig.'),
  ] },
  { version: '0.21', day: '2026-12-28', news: [
    t('Die schwere Haubitze wirft ihre Granaten über Mauern und Hügel.'),
    t('Torpedoboote: klein und schnell, aber gefährlich für die grössten Schiffe.'),
  ] },
  { version: '0.20', day: '2026-12-28', news: [
    t('Neu im Industriezeitalter: der Panzerwagen mit Drehturm, aus der Werkstatt.'),
    t('Die Flugabwehrkanone holt Flugzeuge, Luftschiffe und Ballone herunter.'),
    t('Geschützwagen: Am Bahnhof lässt sich ein weit schiessendes Geschütz an den Zug hängen.'),
    t('Seeminen: Der Minenleger aus dem Dock legt sie, findet fremde und räumt sie.'),
  ] },
  { version: '0.19', day: '2026-12-28', news: [
    t('Neues Wetter: Schneestürme im Winter und Sandstürme in Wüste und Savanne. Alle sehen dann weniger weit und kommen langsamer voran.'),
    t('Neu im Nachschlagewerk: FAQ zu Name, Aussprache, Ursprung und Vorbild des Spiels.'),
    t('Der Computer spart für seine erste Fabrik und tauscht am Marktplatz, wenn die Goldminen leer sind.'),
  ] },
  { version: '0.18', day: '2026-12-28', news: [
    t('Übungsplatz: Truppen und Gebäude sind nach Zeitalter geordnet, unter „Völker“ stehen alle Völker zur Wahl, und es gibt einen grossen See für Seeschlachten.'),
    t('Was Du auf dem Übungsplatz aufstellst, ist gleich ausgewählt: Rechtsklick auf einen Gegner greift an.'),
    t('Nicht jeder Regen ist ein Gewitter: Nur etwa bei jedem dritten Schauer blitzt und donnert es, und der Blitz trifft nur selten einen Baum.'),
  ] },
  { version: '0.17', day: '2026-12-28', news: [
    t('Vor einem Zug treten alle vom Gleis, und wer hinüber will, wartet, bis er vorbei ist.'),
    t('Kreuzen sich zwei Strecken, wartet ein Zug auf den anderen. Vor einer zerstörten Brücke hält er an.'),
    t('Eindecker und Luftschiffe haben ein Motorengeräusch.'),
  ] },
  { version: '0.16', day: '2026-12-28', news: [
    t('Neuer Feldzug „Burgen und Mineure“: sechs Schlachten für England, von Château Gaillard bis Melun.'),
    t('In der Belagerung bringen die Angreifer ab „normal“ mit der dritten und sechsten Welle Mineure mit, die Deine Mauer untergraben.'),
  ] },
  { version: '0.15', day: '2026-12-28', news: [
    t('Horchen und Gegentunnel: Ein Tunneleingang hinter der eigenen Mauer hört fremde Mineure früh, und Deine bringen ihren Tunnel zum Einsturz. Der Computer kann das auch.'),
    t('Geheimgang: Zwischen zwei Burgen kann die Besatzung unter der Erde wechseln.'),
  ] },
  { version: '0.14', day: '2026-12-28', news: [
    t('Der Computer baut ab „normal“ eine Burg, zieht einen Wassergraben darum und zieht die Zugbrücke hoch, wenn Feinde kommen.'),
    t('Im Industriezeitalter bildet der Computer endlich Füsiliere, Maschinengewehre und Schnellfeuergeschütze aus.'),
  ] },
  { version: '0.13', day: '2026-12-28', news: [
    t('Eigene Musik im Industriezeitalter: „Sommer an der Promenade“.'),
    t('Wer im Industriezeitalter beginnt, dessen Soldaten schiessen nicht mehr sofort aufeinander.'),
  ] },
  { version: '0.12', day: '2026-12-28', news: [
    t('Städte der Gründerzeit: neue Häuser, Rathäuser, Kasernen und Fabrikhallen im Industriezeitalter.'),
    t('Vier neue Feldherren: Wolseley, Denfert-Rochereau, Erzherzog Albrecht und Oscar II.'),
    t('Der Feldzug „Dampf und Draht“, von 1859 bis 1910.'),
    t('Ein neues Kapitel „Tiere“ im Nachschlagewerk: alle Arten nach Region, jede mit Bild.'),
  ] },
  { version: '0.11', day: '2026-12-28', news: [
    t('Das Flugfeld mit Fesselballon, Eindecker und Luftschiff: Sie sehen über Berge und fliegen über Wasser und Mauern.'),
  ] },
  { version: '0.10', day: '2026-12-28', news: [
    t('Die Eisenbahn: Zwei Bahnhöfe verbinden sich mit Gleisen, der Zug bringt Gold und nimmt Truppen mit.'),
    t('Der Telegraf.'),
  ] },
  { version: '0.9', day: '2026-12-28', news: [
    t('Das Industriezeitalter, etwa 1870 bis 1914, für England, Frankreich, Österreich und Schweden.'),
    t('Füsiliere, Maschinengewehre, Schnellfeuergeschütze und Panzerkreuzer.'),
  ] },
  { version: '0.8', day: '2026-12-28', news: [
    t('„Tiere schützen“ in den Einstellungen: Niemand jagt, es gibt keine Wölfe, und Pferde laufen nach Hause.'),
    t('Spione kriechen durch eigene Tunnel unter Mauern hindurch.'),
    t('Die Versionsnummer im Menü, mit dieser Liste.'),
  ] },
  { version: '0.7', day: '2026-12-28', news: [
    t('Das Spiel heisst jetzt Halberdia und hat ein eigenes Hauptmenü.'),
    t('Alles gibt es auch auf Englisch.'),
    t('Eine neue Partie beginnt mit dem Dorfzentrum allein.'),
    t('Burgen, Wassergräben, Tunnel, Fallen, Mönche, Späher und Spione.'),
    t('Moore, Bäche und Schilf, dazu Frösche, Wüstenfüchse und Luchse.'),
    t('Ein schwerer Computergegner.'),
  ] },
  { version: '0.6', day: '2026-12-27', news: [
    t('Eigene Banner, Brauereien und Sammellager.'),
    t('Weiche Dämmerung, und Lampen gehen Haus für Haus an.'),
    t('Eine Einführung in den Kreativmodus, auch für Kinder.'),
  ] },
  { version: '0.5', day: '2026-12-26', news: [
    t('Zu zweit spielen, gegeneinander oder am gleichen Dorf.'),
    t('Karteneditor und Skripte.'),
    t('Stimmen, neue Musik, Savanne und viele wilde Tiere.'),
  ] },
  { version: '0.4', day: '2026-12-25', news: [
    t('Das Zeitalter der Revolutionen, Wunder und Feldzüge.'),
    t('Bedienung mit den Fingern, und das Spiel als App.'),
  ] },
  { version: '0.3', day: '2026-12-24', news: [
    t('Helden, Schiffe, Berge, Winter und der Kreativmodus.'),
    t('Wikinger, Pikten, Iren, Schotten und weitere Völker.'),
  ] },
  { version: '0.2', day: '2026-12-23', news: [t('Bauen, sammeln und kämpfen gegen einen Computergegner.')] },
  { version: '0.1', day: '2026-12-22', news: [t('Die ersten Figuren und Häuser.')] },
];

export const VERSION = CHANGES[0]!.version;
