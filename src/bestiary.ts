import { t } from './i18n';

/** Where the animals of the game live, in the order of the reference book. */
export const REGIONS = {
  village: t('Dorf und Weide'), forest: t('Wald und Wiese'), mountain: t('Berge'), lake: t('See, Bach und Moor'), sea: t('Meer und Strand'),
  north: t('Hoher Norden'), savanna: t('Savanne'), desert: t('Wüste und Oase'),
} as const;
export type Region = keyof typeof REGIONS;

export interface Animal {
  name: string;
  /** The first one is its real home in the book. */
  regions: [Region, ...Region[]];
  /** Where to look for it in the game, and what it does there. */
  where: string; does: string;
  /** From nature. */
  tale: string;
}

export const ANIMALS: Record<string, Animal> = {
  cow: { name: t('Kuh'), regions: ['village'], where: t('Auf der Weide neben jedem Dorf'), does: t('Sie grast und legt sich zum Wiederkäuen hin. Manchmal steht ein Kalb dabei. Geschlachtet wird sie nie.'),
    tale: t('Eine Kuh hat einen Magen mit vier Kammern und kaut ihr Gras zweimal. Viele haben eine Lieblingskuh in der Herde und sind ruhiger, wenn sie neben ihr stehen.') },
  sheep: { name: t('Schaf'), regions: ['village'], where: t('Rund ums Dorf'), does: t('Schafe geben Nahrung. Manchmal springt ein Lamm mit.'),
    tale: t('Schafe erkennen Gesichter und merken sich fünfzig andere Schafe über Jahre. Ihre Wolle wächst immer weiter, darum müssen sie geschoren werden.') },
  goat: { name: t('Ziege'), regions: ['village'], where: t('Am Rand des Dorfs'), does: t('Sie knabbert an allem und ist gern mit anderen Ziegen unterwegs.'),
    tale: t('Die Pupillen einer Ziege sind waagrechte Schlitze. So sieht sie fast rundherum, ohne den Kopf zu drehen. Klettern kann sie besser als die meisten Menschen.') },
  donkey: { name: t('Esel'), regions: ['village'], where: t('Bei den Häusern'), does: t('Er steht gern da und schaut zu. Man hört ihn von weitem.'),
    tale: t('Esel gelten als stur, dabei sind sie vorsichtig: Ist ihnen etwas nicht geheuer, bleiben sie stehen und denken nach, statt wegzurennen wie ein Pferd.') },
  horse: { name: t('Pferd'), regions: ['village'], where: t('Bei allen Reitern'), does: t('Es trabt, galoppiert und wird im Schnee langsamer. Mit „Tiere schützen“ läuft es nach Hause, wenn sein Reiter fällt.'),
    tale: t('Pferde können im Stehen schlafen. Schon wenige Stunden nach der Geburt läuft ein Fohlen neben seiner Mutter her.') },
  hen: { name: t('Huhn'), regions: ['village'], where: t('Zwischen den Häusern'), does: t('Es pickt, gackert und flattert davon, wenn jemand rennt. Im Sommer laufen Küken hinterher.'),
    tale: t('Hühner haben eine Rangordnung, daher kommt das Wort Hackordnung. Küken piepsen schon im Ei und werden von der Henne gehört.') },
  dog: { name: t('Hund'), regions: ['village'], where: t('In jedem Dorf und bei den Spähern'), does: t('Er besucht gern Leute. Der Hund des Spähers wittert Fallgruben und Verstecke.'),
    tale: t('Hunde stammen vom Wolf ab und leben seit mindestens 15 000 Jahren bei den Menschen, länger als jedes andere Tier.') },
  cat: { name: t('Katze'), regions: ['village'], where: t('Beim Stadtzentrum'), does: t('Sie schleicht herum, setzt sich hin und schläft viel. Meistens kommt man ihr nicht nahe.'),
    tale: t('Katzen kamen wegen der Mäuse in den Kornspeichern zu den Menschen. Sie verschlafen etwa zwei Drittel ihres Lebens. Die Wikinger nahmen sie auf ihren Schiffen mit.') },
  deer: { name: t('Hirsch'), regions: ['forest'], where: t('Auf Wiesen und am Waldrand'), does: t('Hirsche geben Nahrung und flüchten vor Jägern. Hirschkühe und gefleckte Kälber gehören dazu.'),
    tale: t('Jedes Jahr wirft der Hirsch sein Geweih ab, und ein neues wächst nach, bis zu zwei Zentimeter am Tag. Nichts anderes bei Säugetieren wächst so schnell.') },
  roe: { name: t('Reh'), regions: ['forest'], where: t('Zu zweit auf stillen Wiesen'), does: t('Es ist kleiner und schneller weg als ein Hirsch und gibt weniger Nahrung. Im Winter ist sein Fell grau.'),
    tale: t('Das Reh ist nicht die Frau vom Hirsch, sondern eine eigene Art. Ein Kitz hat kaum Geruch und bleibt bei Gefahr einfach reglos liegen.') },
  boar: { name: t('Wildschwein'), regions: ['forest'], where: t('Tief im Wald'), does: t('Es gibt viel Nahrung, aber es wehrt sich. Geh zu fünft oder nimm Soldaten mit.'),
    tale: t('Mit dem Rüssel riechen Wildschweine Wurzeln, die einen halben Meter tief im Boden liegen. Die Kleinen heissen Frischlinge und tragen Streifen.') },
  hare: { name: t('Hase'), regions: ['forest'], where: t('Auf offenen Wiesen'), does: t('Er sitzt still und rennt dann im Zickzack davon.'),
    tale: t('Ein Feldhase läuft bis zu siebzig Kilometer in der Stunde. Anders als Kaninchen wohnt er nicht in einem Bau, sondern in einer Mulde im Gras.') },
  fox: { name: t('Fuchs'), regions: ['forest'], where: t('Am Waldrand, weit weg von Leuten'), does: t('Er schleicht, lauscht und springt mit der Schnauze voran auf Mäuse. Hühner und Hasen fürchten ihn.'),
    tale: t('Im Schnee springt er am liebsten nach Nordosten: Forscher vermuten, dass er dabei das Magnetfeld der Erde spürt.') },
  squirrel: { name: t('Eichhörnchen'), regions: ['forest'], where: t('Unter Bäumen'), does: t('Es sucht Nüsse und flitzt den nächsten Stamm hinauf, wenn jemand kommt.'),
    tale: t('Es vergräbt im Herbst Tausende Nüsse und findet nicht alle wieder. Aus den vergessenen wachsen neue Bäume.') },
  lynx: { name: t('Luchs'), regions: ['forest', 'mountain'], where: t('Allein, weit draussen vor dem Dorf'), does: t('Er hält sich fern von Menschen. Man muss Geduld haben, um ihn zu sehen.'),
    tale: t('Vor hundert Jahren gab es in der Schweiz keinen einzigen Luchs mehr. Seit 1971 leben wieder welche dort.') },
  wolf: { name: t('Wolf'), regions: ['forest'], where: t('Im Wald um jedes Dorf, im Winter näher'), does: t('Ein Rudel greift an, wer ihm zu nahe kommt. Soldaten vertreiben es. Nachts heult es.'),
    tale: t('Ein Rudel ist eine Familie: die Eltern und ihre Kinder aus zwei oder drei Jahren. In Wirklichkeit gehen Wölfe den Menschen aus dem Weg.') },
  eagle: { name: t('Steinadler'), regions: ['mountain'], where: t('Über grossen Bergen'), does: t('Er zieht hoch oben seine Kreise und schlägt nur selten mit den Flügeln.'),
    tale: t('Von Flügelspitze zu Flügelspitze misst er über zwei Meter. Aus der Luft sieht er einen Hasen auf mehr als einen Kilometer.') },
  duck: { name: t('Ente'), regions: ['lake'], where: t('Auf Seen, nur im Sommer'), does: t('Sie schwimmt, taucht den Kopf ein und führt manchmal eine Reihe Küken an.'),
    tale: t('Enten schlafen oft mit einem offenen Auge: Eine Hälfte des Gehirns ruht, die andere passt auf. Ihr Gefieder fetten sie ein, damit das Wasser abperlt.') },
  stork: { name: t('Storch'), regions: ['lake'], where: t('Am Ufer grosser Seen, nur im Sommer'), does: t('Er stelzt durchs Gras, steht auf einem Bein und klappert.'),
    tale: t('Störche haben fast keine Stimme und klappern darum mit dem Schnabel. Im Herbst fliegen viele bis nach Afrika.') },
  frog: { name: t('Frosch'), regions: ['lake'], where: t('Im seichten Wasser, nur im Sommer'), does: t('Er sitzt am Rand, quakt und springt ins Wasser, wenn jemand kommt.'),
    tale: t('Frösche trinken nicht, sie nehmen das Wasser durch die Haut auf. Im Winter schlafen viele unten im Schlamm.') },
  fish: { name: t('Fische'), regions: ['lake', 'sea'], where: t('Schwärme in Seen und im Meer'), does: t('Fischerboote holen hier Nahrung. Ab und zu springt einer aus dem Wasser.'),
    tale: t('Im Schwarm stösst niemand zusammen: Fische spüren mit einer feinen Linie an der Seite jede Bewegung der anderen im Wasser.') },
  dolphin: { name: t('Delfin'), regions: ['sea'], where: t('Auf Karten mit Meer, im Sommer'), does: t('Eine Gruppe zieht durchs Meer und springt aus dem Wasser.'),
    tale: t('Jeder Delfin hat einen eigenen Pfiff, der wie ein Name ist. Andere rufen ihn damit.') },
  whale: { name: t('Wal'), regions: ['sea'], where: t('Mitten im Meer'), does: t('Er taucht auf, bläst eine Wolke in die Luft und verschwindet lange in der Tiefe.'),
    tale: t('Wale sind keine Fische: Sie atmen Luft und säugen ihre Jungen. Der Blauwal ist das grösste Tier, das je gelebt hat, grösser als jeder Dinosaurier.') },
  seal: { name: t('Robbe'), regions: ['sea'], where: t('Am Strand'), does: t('Sie liegt in der Sonne und rutscht ins Wasser, wenn jemand kommt.'),
    tale: t('An Land wirkt sie unbeholfen, im Wasser ist sie blitzschnell. Mit den Schnurrhaaren spürt sie, wo gerade ein Fisch vorbeigeschwommen ist.') },
  gull: { name: t('Möwe'), regions: ['sea'], where: t('Über Meer und Küste'), does: t('Sie segelt im Wind und kreischt.'),
    tale: t('Möwen können Salzwasser trinken. Das Salz tropft ihnen danach aus dem Schnabel.') },
  reindeer: { name: t('Rentier'), regions: ['north'], where: t('Im Winter bei Schweden und Wikingern, statt der Hirsche'), does: t('Es zieht in Gruppen durch den Schnee und gibt Nahrung.'),
    tale: t('Als einzige Hirsche tragen bei ihnen auch die Weibchen ein Geweih. Ihre Augen sind im Sommer golden und im Winter blau.') },
  orca: { name: t('Schwertwal'), regions: ['north'], where: t('Im Meer, nur im Winter'), does: t('Er kommt in einer Gruppe, wo im Sommer die Delfine sind. Die hohe Rückenflosse sieht man von weitem.'),
    tale: t('Er gehört zu den Delfinen. Eine Familie bleibt ein Leben lang zusammen, und die Grossmütter führen sie an.') },
  walrus: { name: t('Walross'), regions: ['north'], where: t('Am Strand, nur im Winter'), does: t('Es liegt mit anderen auf dem Bauch und lässt sich kaum stören.'),
    tale: t('Mit den Stosszähnen zieht es sich aufs Eis. Aus Walrosszahn waren vermutlich auch die berühmten Schachfiguren von der Insel Lewis geschnitzt, um 1150.') },
  giraffe: { name: t('Giraffe'), regions: ['savanna'], where: t('Auf der Karte „Savanne“'), does: t('Eine Familie wandert zum Wasserloch. Zum Trinken spreizt sie die Vorderbeine. Das Kalb stolpert ab und zu.'),
    tale: t('Ihr langer Hals hat nur sieben Wirbel, genau so viele wie Deiner. Das Muster ist bei jeder Giraffe anders, wie ein Fingerabdruck.') },
  elephant: { name: t('Elefant'), regions: ['savanna'], where: t('Auf der Karte „Savanne“'), does: t('Eine Mutter und ihr Kalb gehen gemächlich ihren Weg und lassen sich von niemandem stören.'),
    tale: t('Im Rüssel steckt kein einziger Knochen, dafür Zehntausende kleine Muskelbündel. Elefanten hören einander über viele Kilometer, mit Tönen, die für uns zu tief sind.') },
  zebra: { name: t('Zebra'), regions: ['savanna'], where: t('Auf der Karte „Savanne“, in einer Herde'), does: t('Zebras grasen zusammen und galoppieren zusammen los, wenn eines erschrickt.'),
    tale: t('Die Streifen halten lästige Fliegen ab: Sie finden auf dem Muster schlecht zum Landen. Darunter ist die Haut schwarz.') },
  gazelle: { name: t('Gazelle'), regions: ['savanna', 'desert'], where: t('In Savanne und Oase, statt der Hirsche'), does: t('Sie gibt Nahrung und ist schnell weg.'),
    tale: t('Vor Gefahr hüpft sie manchmal mit steifen Beinen hoch in die Luft. Damit zeigt sie: Ich bin fit, Du kriegst mich sowieso nicht.') },
  meerkat: { name: t('Erdmännchen'), regions: ['savanna', 'desert'], where: t('In Savanne und Oase, bei ihren Löchern'), does: t('Eines steht immer Wache. Kommt jemand, sind alle im Loch verschwunden.'),
    tale: t('Für Gefahr aus der Luft und am Boden haben sie verschiedene Rufe. Die Älteren bringen den Kleinen bei, wie man einen Skorpion frisst.') },
  camel: { name: t('Kamel'), regions: ['desert'], where: t('Auf der Karte „Oase“'), does: t('Kamele wandern am Teich entlang und trinken. Sie gehören niemandem.'),
    tale: t('Im Höcker steckt kein Wasser, sondern Fett als Vorrat. Aber ein durstiges Kamel trinkt hundert Liter in einer Viertelstunde.') },
  fennec: { name: t('Wüstenfuchs'), regions: ['desert'], where: t('Auf der Karte „Oase“, weit weg von allem'), does: t('Er schleicht umher und verschwindet in seinem Bau, wenn jemand kommt.'),
    tale: t('Er ist der kleinste Fuchs der Welt. Seine riesigen Ohren hören Käfer unter dem Sand und kühlen ihn, wenn es heiss ist.') },
};

export const animalsOf = (region: Region): string[] => Object.keys(ANIMALS).filter((kind) => ANIMALS[kind]!.regions.includes(region));
