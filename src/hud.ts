import { t } from './i18n';
import type { Rank } from './roster';
import { FORMS, SHAPES, type Shape } from './sim/forms';
import { clock } from './techtree';
import { isWoman } from './women';
import { forFingers, listenToButtons } from './touch';
import { TECHS } from './techs';
import { lookOf } from './looks';
import { Hint } from './hint';
import { tilesOf } from './tiles';
import { HERO_RELOAD, TRIP, isTripped, type Tripped, SURVEY, HELD, isChosen, type Chosen, MINE, RAILGUN, SMITHY, secondsIn, SAP, BURST, PASSAGE, isFortress, KEEP, PIT, NOSE, DRUID, MONK, MUSIC, SPY, BREWERY, isTower, FACTORY, GARRISON, roomOf, RAIL, SCALE, SCHOOL, FORT, POPULATION_FREE, MILL, MARKET, isHero, heroKind, BARRAGE, DRILL, LOW, WONDERS, SHELTER, isBoat, HORN, MEHTER, WAGONS, GALLOP, VOLLEY, HEEL, SCHILTRON, AMBUSH, LAST_AGE, PERIODS, periodOf, RAGE, FUSE_SECONDS, isExplosive, BANNER, HERO_PACE, LUNGE, SQUARE, BUILDINGS, FIGHTERS, FOUNDATION_ONLY, HAIL, SEATS, HERO_DAMAGE, HERO_HEAL, HERO_REST, HIGH, ON_WALL, healthOfType, RESEARCH, TOWERS, TRAINING, type Age, type BuildingType, type Civ, type FighterRule, type Resource, type Stock, TICKS_PER_SECOND, PITCH } from './sim/rules';
import { healthOf, type Refusal, type SimBuilding, type SimUnit } from './sim/sim';
import { creativeName, type Page } from './creative';
import type { Unit } from './unitBatch';

/** Where a long word may break in a narrow button. */
export const split = (name: string): string => name.replace(/(\p{L}{4,})(schütze|kämpfer|krieger|reiter|gardist)/gu, '$1&shy;$2');

export const CIV_NAMES: Record<Civ, string> = { england: t('England'), france: t('Frankreich'), swiss: t('Eidgenossen'), habsburg: t('Habsburg'), vikings: t('Wikinger'), saxons: t('Angelsachsen'), picts: t('Pikten'), scots: t('Schottland'), irish: t('Irland'), ottomans: t('Osmanen'), hussites: t('Hussiten'), poland: t('Polen-Litauen'), sweden: t('Schweden') };
const BUILDING_NAMES: Record<BuildingType, string> = {
  house: t('Haus'), settlement: t('Sammellager'), barracks: t('Kaserne'), stable: t('Stall'),
  siege_workshop: t('Werkstatt'), temple: t('Kirche'), town_center: t('Stadtzentrum'), farm: t('Feld'),
  wall: t('Mauer'), gate: t('Tor'), tower: t('Turm'), trench: t('Feuergraben'), fireball: t('Brandkugel'), pit: t('Fallgrube'), station: t('Bahnhof'), airfield: t('Flugfeld'), keep: t('Burg'), sap: t('Tunnel'), palisade: t('Palisade'), rampart: t('Erdwall'), stakes: t('Spitze Pfähle'), caltrops: t('Krähenfüsse'), wire: t('Stacheldraht'), moat: t('Wassergraben'), drawbridge: t('Zugbrücke'), wicket: t('Palisadentor'), dock: t('Dock'), bridge: t('Brücke'), powder: t('Pulverfässer'), petard: t('Petarde'), wonder: t('Wunder'), mill: t('Mühle'), market: t('Marktplatz'), lighthouse: t('Leuchtturm'), school: t('Universität'), fort: t('Sternfestung'), factory: t('Fabrik'), towngate: t('Torturm'), postern: t('Pforte'), brewery: t('Brauerei'), smithy: t('Schmiede'),
};
/** What they drink, and where. */
interface Drink { house: string; serve: string; cheers: string }
const BEER: Drink = { house: t('Brauerei'), serve: t('Bier ausschenken'), cheers: t('Zum Wohl!') };
const MEAD: Drink = { house: t('Methalle'), serve: t('Met ausschenken'), cheers: t('Skål!') };
const WINE: Drink = { house: t('Weinschenke'), serve: t('Wein ausschenken'), cheers: t('Zum Wohl!') };
const DRINKS: Partial<Record<Civ, Drink>> = { vikings: MEAD, saxons: { ...MEAD, cheers: 'Wæs hæl!' }, france: { ...WINE, cheers: t('Santé!') }, habsburg: WINE, ottomans: { house: t('Kaffeehaus'), serve: t('Kaffee ausschenken'), cheers: t('Afiyet olsun!') }, irish: { ...BEER, cheers: t('Sláinte!') }, scots: { ...BEER, cheers: t('Slàinte!') }, poland: { ...BEER, cheers: t('Na zdrowie!') }, hussites: { ...BEER, cheers: t('Na zdraví!') }, sweden: { ...BEER, cheers: t('Skål!') }, england: { ...BEER, cheers: t('Cheers!') } };
export const drinkOf = (civ: Civ): Drink => DRINKS[civ] ?? BEER;
export const buildingName = (type: BuildingType, civ: string) => (type === 'temple' && civ === 'ottomans' ? t('Moschee') : type === 'brewery' && civ ? drinkOf(civ as Civ).house : type === 'school' ? (civ === 'ottomans' ? t('Medrese') : civ && periodOf(civ as Civ) === 'viking' ? (civ === 'vikings' || civ === 'picts' ? t('Halle der Skalden') : t('Klosterschule')) : BUILDING_NAMES.school) : type === 'wonder' ? WONDERS[civ as Civ]?.name ?? BUILDING_NAMES.wonder : BUILDING_NAMES[type]);
export const BUILDING_HINTS: Partial<Record<BuildingType, string>> = {
  temple: t(' Verwundete daneben werden langsam gesund.'),
  mill: t` Eigene Felder in der Nähe bringen ${MILL.more} % mehr, und Bürger laden hier Nahrung ab. Am Wasser mit Mühlrad, sonst mit Windflügeln; in der Wikingerzeit nur am Wasser.`,
  brewery: t` Eine Runde kostet einmalig ${BREWERY.food} Nahrung. Soldaten im Umkreis von ${BREWERY.reach} Feldern schlagen danach ${BREWERY.seconds} Sekunden lang schneller zu und erholen sich langsam. Gut vor einem Angriff.`,
  smithy: t` Was mit Waffen und Rüstungen zu tun hat, wird hier in ${SMITHY.time} % der Zeit erforscht, und die Kaserne bleibt frei zum Ausbilden. Beschädigte Geschütze daneben werden wieder ganz.`,
  market: t(' Hier tauschst Du Nahrung, Holz und Stein gegen Gold und umgekehrt.'),
  factory: t` Dampf statt Hände: alle ${FACTORY.seconds} Sekunden ${FACTORY.lot} Stück von dem Rohstoff, den Du wählst. Höchstens ${FACTORY.most} pro Seite.`,
  station: t` Zwei Bahnhöfe, mindestens ${RAIL.least / SCALE} Felder voneinander entfernt, verbinden sich von selbst mit Gleisen. Jede Fahrt des Zuges bringt Gold, und bis zu ${RAIL.room} Leute fahren mit. Höchstens ${RAIL.most} pro Seite.`,
  airfield: t(' Schickt Augen in den Himmel: Fesselballon, Eindecker und Luftschiff. Sie sehen über Berge und Mauern, und Eindecker werfen Handbomben.'),
  palisade: t(' Ziehen: eine Reihe aus Holz, schnell und billig. Hält Angreifer auf, aber keine Rammböcke. Setze ein Palisadentor hinein.'),
  moat: t(' Ziehen: ein Graben voll Wasser. Niemand kommt hinüber, auch keine Rammböcke und Belagerungstürme. Soldaten zu Fuss können ihn mit der Zeit zuschütten.'),
  drawbridge: t(' Kommt in einen Wassergraben: lässt nur die eigenen Leute hinüber und lässt sich ganz hochziehen.'),
  wicket: t(' Kommt in eine Palisade: lässt nur die eigenen Leute durch.'),
  rampart: t(' Ziehen: ein Wall aus Erde. Er kostet nur Arbeit, und Schützen können hinaufsteigen.'),
  caltrops: t(' Ziehen: Pferde treten hinein und werden langsam und schwer verletzt, Fussvolk kaum. Mit jedem Pferd werden es weniger.'),
  wire: t(' Ziehen: Feinde bleiben darin hängen und verletzen sich, zu Fuss und zu Pferd. Panzerwagen walzen ihn nieder, eigene Leute kennen den Weg hindurch.'),
  stakes: t` Ziehen: Feindliche Reiter bleiben darin fast stecken und verletzen sich. Fussvolk geht einfach hindurch.`,
  sap: t` Vor feindlichen Mauern bauen, dann mit Rechtsklick auf eine Mauer, einen Turm oder eine Burg zeigen: Mineure graben sich bis ${SAP.reach} weit darunter durch. Am Ziel brennst Du die Stützen ab oder sprengst mit Pulver, und oben stürzt alles ein.`,
  keep: t` Schützen auf den Mauern schiessen bis ${String(KEEP.range).replace('.', ',')} weit. ${GARRISON} Leute zu Fuss finden darin Platz und schiessen mit.`,
  fort: t` Kanonen auf vier Bastionen schiessen bis ${String(FORT.range).replace('.', ',')} weit auf Feinde. ${GARRISON} Leute zu Fuss finden darin Platz und schiessen mit.`,
  school: t` Alle Fortschritte dauern ${SCHOOL.study} % weniger lang, und hier gibt es eigene: Heilkunde, Messkunst und Buchdruck.`,
  lighthouse: t(' Nur am Ufer. Sieht weit übers Wasser, und nachts sehen Deine Schiffe in seinem Schein so weit wie am Tag.'),
  settlement: t(' Hier laden Bürger Holz, Nahrung, Gold und Stein ab. Am besten gleich daneben aufstellen. Abbrechen gibt alles zurück, so zieht es mit.'),
  wall: t(' Ziehen: ganze Mauer auf einmal.'), gate: t(' Lässt nur die eigenen Einheiten durch, auch nachträglich in eine Mauer.'), tower: t(' Schiesst selbständig auf Feinde.'),
  towngate: t(' Tor und Turm in einem: lässt die eigenen Leute durch, schiesst selbständig, und Truppen können hinein. Auch nachträglich in eine Mauer oder an die Stelle eines Tors.'),
  postern: t(' Kleine Tür in der Mauer, nur für die eigenen Leute. Schwächer als die Mauer selbst.'),
  trench: t(' Ziehen: ganzer Graben. Mit Bogenschützen und Rechtsklick anzünden, verbrennt Freund und Feind. Danach können Bürger ihn neu füllen.'),
  dock: t(' Nur am Ufer, dreht sich von selbst zum Wasser. Baut Fischerboote, Transporter und Kriegsschiffe.'),
  bridge: t(' Baut die zerstörte Brücke wieder auf. Danach dürfen alle darüber.'),
  powder: t(' Anklicken und die Lunte anzünden, oder mit Bogenschützen und Rechtsklick. Trifft Freund und Feind, andere Fässer in der Nähe gehen mit hoch. Auf einer Brücke oder auf Gleisen sprengt es diese.'),
  petard: t(' Sprengladung für Tore und Mauern: direkt davor aufstellen, Lunte anzünden, weglaufen.'),
  pit: t` Unter Zweigen versteckt: Der erste Gegner darauf verliert ${PIT.foot} Leben, ein Reiter ${PIT.rider}. Danach können Bürger sie neu decken. Späher mit Hund finden sie.`,
  fireball: t(' Nur auf einem Hügel. Anklicken und mit Rechtsklick die Richtung zeigen: rollt brennend hinunter.'),
};
const UNIT_NAMES: Record<string, [one: string, many: string]> = {
  citizen: [t('Bürger'), t('Bürger~many')], infantry: [t('Schwertkämpfer'), t('Schwertkämpfer~many')],
  archer: [t('Bogenschütze'), t('Bogenschützen')], cavalry: [t('Ritter'), t('Ritter~many')],
  gunner: [t('Arkebusier'), t('Arkebusiere')], cavalier: [t('Schwerer Reiter'), t('Schwere Reiter')], cannon: [t('Kanone'), t('Kanonen')], horsegun: [t('Reitende Artillerie'), t('Reitende Artillerie~many')], organ_gun: [t('Orgelgeschütz'), t('Orgelgeschütze')], mortar: [t('Mörser'), t('Mörser~many')],
  ram: [t('Rammbock'), t('Rammböcke')], catapult: [t('Katapult'), t('Katapulte')], trebuchet: [t('Trebuchet'), t('Trebuchets')],
  wagon: [t('Kampfwagen'), t('Kampfwagen~many')],
  horsearcher: [t('Berittener Bogenschütze'), t('Berittene Bogenschützen')],
  footknight: [t('Ritter zu Fuss'), t('Ritter zu Fuss~many')], berserker: [t('Berserker'), t('Berserker~many')], shieldmaid: [t('Schildmaid'), t('Schildmaiden')], pikeman: [t('Pikenier'), t('Pikeniere')], guard: [t('Schweizergardist'), t('Schweizergardisten')],
  fishing_boat: [t('Fischerboot'), t('Fischerboote')], transport: [t('Transporter'), t('Transporter~many')], warship: [t('Kriegsschiff'), t('Kriegsschiffe')], galley: [t('Galeere'), t('Galeeren')], carrack: [t('Karacke'), t('Karacken')], fireship: [t('Brander'), t('Brander~many')],
  line: [t('Linieninfanterist'), t('Linieninfanteristen')], rifleman: [t('Scharfschütze'), t('Scharfschützen')], hussar: [t('Husar'), t('Husaren')], fieldgun: [t('Feldgeschütz'), t('Feldgeschütze')], liner: [t('Linienschiff'), t('Linienschiffe')], vasa: [t('Vasa'), t('Vasa~many')],
  fusilier: [t('Füsilier'), t('Füsiliere')], cyclist: [t('Radfahrer'), t('Radfahrer~many')], maxim: [t('Maschinengewehr'), t('Maschinengewehre')], quickgun: [t('Schnellfeuergeschütz'), t('Schnellfeuergeschütze')], searchlight: [t('Scheinwerfer'), t('Scheinwerfer~many')], ambulance: [t('Sanitätswagen'), t('Sanitätswagen~many')], howitzer: [t('Schwere Haubitze'), t('Schwere Haubitzen')], skygun: [t('Flugabwehrkanone'), t('Flugabwehrkanonen')], armoured_car: [t('Panzerwagen'), t('Panzerwagen~many')], balloon: [t('Fesselballon'), t('Fesselballone')], monoplane: [t('Eindecker'), t('Eindecker~many')], airship: [t('Luftschiff'), t('Luftschiffe')], cruiser: [t('Panzerkreuzer'), t('Panzerkreuzer~many')], submarine: [t('Unterseeboot'), t('Unterseeboote')], torpedo_boat: [t('Torpedoboot'), t('Torpedoboote')], minelayer: [t('Minenleger'), t('Minenleger~many')],
  crossbow: [t('Pavesenschütze'), t('Pavesenschützen')], grenadier: [t('Grenadier'), t('Grenadiere')], dragoon: [t('Dragoner'), t('Dragoner~many')],
  slinger: [t('Steinschleuderer'), t('Steinschleuderer~many')], druid: [t('Druide'), t('Druiden')], monk: [t('Mönch'), t('Mönche')], spy: [t('Spion'), t('Spione')], scout: [t('Späher'), t('Späher~many')], musician: [t('Feldmusiker'), t('Feldmusiker~many')], ballista: [t('Balliste'), t('Ballisten')], siege_tower: [t('Belagerungsturm'), t('Belagerungstürme')],
};
/** Where a side has its own word for them. */
const OWN_NAMES: Partial<Record<string, typeof UNIT_NAMES>> = {
  england: { musician: [t('Trompeter'), t('Trompeter~many')], crossbow: [t('Armbrustschütze'), t('Armbrustschützen')], line: [t('Rotrock'), t('Rotröcke')], rifleman: [t('Grünrock'), t('Grünröcke')], hussar: [t('Leichter Dragoner'), t('Leichte Dragoner')] },
  france: { musician: [t('Trompeter'), t('Trompeter~many')], archer: [t('Armbrustschütze'), t('Armbrustschützen')], guard: [t('Gardegrenadier'), t('Gardegrenadiere')] },
  swiss: { musician: [t('Tambour'), t('Tambouren')], infantry: [t('Hellebardier'), t('Hellebardiere')], archer: [t('Armbrustschütze'), t('Armbrustschützen')], line: [t('Milizsoldat'), t('Milizsoldaten')] },
  habsburg: { musician: [t('Trommler'), t('Trommler~many')], rifleman: [t('Tiroler Jäger'), t('Tiroler Jäger~many')], infantry: [t('Fussknecht'), t('Fussknechte')], archer: [t('Armbrustschütze'), t('Armbrustschützen')], guard: [t('Landsknecht'), t('Landsknechte')] },
  vikings: { musician: [t('Hornbläser'), t('Hornbläser~many')], infantry: [t('Krieger'), t('Krieger~many')], transport: [t('Langschiff'), t('Langschiffe')], warship: [t('Drachenboot'), t('Drachenboote')] },
  saxons: { musician: [t('Hornbläser'), t('Hornbläser~many')], pikeman: [t('Fyrdkrieger'), t('Fyrdkrieger~many')], infantry: [t('Huskarl'), t('Huskarle')] },
  scots: { musician: [t('Dudelsackspieler'), t('Dudelsackspieler~many')], pikeman: [t('Speerträger'), t('Speerträger~many')], infantry: [t('Hochländer'), t('Hochländer~many')], cavalry: [t('Leichter Reiter'), t('Leichte Reiter')], guard: [t('Claymorekämpfer'), t('Claymorekämpfer~many')] },
  sweden: { musician: [t('Trommler'), t('Trommler~many')], infantry: [t('Dalkarl'), t('Dalkarle')], archer: [t('Armbrustschütze'), t('Armbrustschützen')], gunner: [t('Musketier'), t('Musketiere')], cavalier: [t('Hakkapelit'), t('Hakkapeliten')], cannon: [t('Regimentsgeschütz'), t('Regimentsgeschütze')], line: [t('Karoliner'), t('Karoliner~many')], hussar: [t('Karolinischer Reiter'), t('Karolinische Reiter')] },
  poland: { musician: [t('Trompeter'), t('Trompeter~many')], pikeman: [t('Spiessträger'), t('Spiessträger~many')], infantry: [t('Fusssoldat'), t('Fusssoldaten')], archer: [t('Armbrustschütze'), t('Armbrustschützen')], horsearcher: [t('Litauischer Reiter'), t('Litauische Reiter')], gunner: [t('Heiduck'), t('Heiducken')], cavalier: [t('Flügelhusar'), t('Flügelhusaren')] },
  hussites: { musician: [t('Trommler'), t('Trommler~many')], monk: [t('Prediger'), t('Prediger~many')], pikeman: [t('Spiessträger'), t('Spiessträger~many')], infantry: [t('Flegelkämpfer'), t('Flegelkämpfer~many')], archer: [t('Armbrustschütze'), t('Armbrustschützen')], gunner: [t('Büchsenschütze'), t('Büchsenschützen')], cannon: [t('Haufnitze'), t('Haufnitzen')] },
  ottomans: { musician: [t('Davulspieler'), t('Davulspieler~many')], monk: [t('Derwisch'), t('Derwische')], infantry: [t('Azab'), t('Azabs')], cavalry: [t('Sipahi'), t('Sipahis')], horsearcher: [t('Akindschi'), t('Akindschis')], guard: [t('Janitschar'), t('Janitscharen')], cannon: [t('Bombarde'), t('Bombarden')] },
  irish: { musician: [t('Dudelsackspieler'), t('Dudelsackspieler~many')], pikeman: [t('Speerträger'), t('Speerträger~many')], infantry: [t('Axtkämpfer'), t('Axtkämpfer~many')], archer: [t('Speerwerfer'), t('Speerwerfer~many')], guard: [t('Leibwächter'), t('Leibwächter~many')] },
  picts: { musician: [t('Carnyxbläser'), t('Carnyxbläser~many')], pikeman: [t('Speerträger'), t('Speerträger~many')], infantry: [t('Krieger'), t('Krieger~many')], archer: [t('Armbrustschütze'), t('Armbrustschützen')], cavalry: [t('Reiter'), t('Reiter~many')] },
};
export const HERO_NAMES: Record<Civ, string> = { england: t('Heinrich V.'), france: t('Jeanne d’Arc'), swiss: t('Winkelried'), habsburg: t('Leopold III.'), vikings: t('Harald'), saxons: t('Alfred'), picts: 'Eóganán', scots: t('Robert Bruce'), irish: t('Brian Boru'), ottomans: t('Süleyman'), hussites: t('Jan Žižka'), poland: t('Jagiełło'), sweden: t('Gustav Adolf') };
/** `short` fits below the health of the selected hero. */
export const HEROES: Record<Civ, { short: string; hint: string }> = {
  habsburg: { short: t`Soldaten in der Nähe: +${HERO_DAMAGE - 100} % Schaden`, hint: t` Herzog Leopold III. Soldaten in seiner Nähe machen ${HERO_DAMAGE - 100} % mehr Schaden. Kann seine Ritter absitzen lassen.` },
  vikings: { short: t`Soldaten in der Nähe: +${HERO_DAMAGE - 100} % Schaden`, hint: t` Harald Hardrada. Soldaten in seiner Nähe machen ${HERO_DAMAGE - 100} % mehr Schaden. Kann sie in Raserei versetzen.` },
  scots: { short: t`Soldaten in der Nähe: +${HERO_DAMAGE - 100} % Schaden`, hint: t` Robert the Bruce. Soldaten in seiner Nähe machen ${HERO_DAMAGE - 100} % mehr Schaden. Kann seine Speerträger zum Schiltron schliessen.` },
  sweden: { short: t`Soldaten in der Nähe laufen ${HERO_PACE - 100} % schneller`, hint: t` König Gustav II. Adolf. Soldaten in seiner Nähe laufen ${HERO_PACE - 100} % schneller. Lässt alle Gewehre und Geschütze auf einmal feuern.` },
  poland: { short: t`Soldaten in der Nähe: +${HERO_DAMAGE - 100} % Schaden`, hint: t` König Władysław II. Jagiełło. Soldaten in seiner Nähe machen ${HERO_DAMAGE - 100} % mehr Schaden. Kann seine Reiter im Galopp angreifen lassen.` },
  hussites: { short: t`Soldaten in der Nähe: +${HERO_DAMAGE - 100} % Schaden`, hint: t` Jan Žižka. Soldaten in seiner Nähe machen ${HERO_DAMAGE - 100} % mehr Schaden. Kann die Kampfwagen zur Wagenburg zusammenketten.` },
  ottomans: { short: t`Soldaten in der Nähe laufen ${HERO_PACE - 100} % schneller`, hint: t` Sultan Süleyman der Prächtige. Soldaten in seiner Nähe laufen ${HERO_PACE - 100} % schneller. Lässt die Kapelle der Janitscharen aufspielen.` },
  irish: { short: t`Soldaten in der Nähe laufen ${HERO_PACE - 100} % schneller, Speere fliegen öfter`, hint: t` Hochkönig Brian Boru. Soldaten in seiner Nähe laufen ${HERO_PACE - 100} % schneller, und Speerwerfer werfen öfter. Seine Kriegshörner jagen Feinde in die Flucht.` },
  picts: { short: t`Soldaten in der Nähe laufen ${HERO_PACE - 100} % schneller`, hint: t` König Eóganán. Soldaten in seiner Nähe laufen ${HERO_PACE - 100} % schneller. Kann sie in den Hinterhalt legen.` },
  saxons: { short: t`Soldaten in der Nähe heilen ${HERO_HEAL}/s`, hint: t` Alfred der Grosse. Soldaten in seiner Nähe heilen langsam. Kann sie einen Schildwall bilden lassen.` },
  england: { short: t('Bogenschützen in der Nähe schiessen schneller'), hint: t(' Bogenschützen in seiner Nähe schiessen schneller. Kann einen Pfeilhagel herbeirufen.') },
  france: { short: t`Soldaten in der Nähe: +${HERO_DAMAGE - 100} % Schaden, heilen ${HERO_HEAL}/s`, hint: t` Soldaten in ihrer Nähe machen ${HERO_DAMAGE - 100} % mehr Schaden und heilen langsam. Ihr Banner schützt alle für kurze Zeit.` },
  swiss: { short: t`Soldaten in der Nähe laufen ${HERO_PACE - 100} % schneller`, hint: t` Soldaten in seiner Nähe laufen ${HERO_PACE - 100} % schneller. Kann sich in die Reihen der Feinde stürzen: Er fällt, aber sie sind danach wehrlos.` },
};
export const SPECIALS: Record<Civ, { name: string; hint: string; icon: string }> = {
  habsburg: { name: t('Absitzen!'), hint: t`Ritter in seiner Nähe steigen vom Pferd und kämpfen als Ritter zu Fuss weiter: langsamer, aber viel besser gegen Spiesse. Alle Soldaten bei ihm nehmen ${BANNER.ticks / TICKS_PER_SECOND} Sekunden lang ${100 - BANNER.damage} % weniger Schaden. Danach ${HERO_REST} s Pause.`, icon: '<path d="M18 4c-9 8-9 25 1 33l5-5c-6-6-6-17 0-23zM42 4c9 8 9 25-1 33l-5-5c6-6 6-17 0-23z" fill="#b9bfc6" stroke="#4b4f55" stroke-width="1.500"/><path d="M22 7q8-6 16 0" fill="none" stroke="#b9bfc6" stroke-width="6"/><path d="M30 14v15M24 24l6 8 6-8" fill="none" stroke="#ffd45c" stroke-width="4"/>' },
  vikings: { name: t('Raserei'), hint: t`alle Soldaten in seiner Nähe machen ${RAGE.ticks / TICKS_PER_SECOND} Sekunden lang ${RAGE.damage - 100} % mehr Schaden, nehmen aber auch ${RAGE.taken - 100} % mehr. Danach ${HERO_REST} s Pause.`, icon: '<g stroke="#8a5a2b" stroke-width="3.500"><path d="M12 38 42 6M48 38 18 6"/></g><path d="M34 6c8-6 15-2 17 7-6-2-10 0-13 4zM26 6C18 0 11 4 9 13c6-2 10 0 13 4z" fill="#d9dde0" stroke="#4b4f55"/><path d="M30 22c5 5 4 11 0 14-5-3-5-9 0-14z" fill="#ff5a2c"/>' },
  scots: { name: t('Schiltron'), hint: t`Speerträger in seiner Nähe strecken die Speere nach allen Seiten: ${SCHILTRON.ticks / TICKS_PER_SECOND} Sekunden lang nehmen sie von Hieben ${100 - SCHILTRON.taken} % weniger Schaden, und wer zuschlägt, verletzt sich, vor allem Reiter. Gegen Pfeile hilft es nicht. Danach ${HERO_REST} s Pause.`, icon: '<g stroke="#8a5a2b" stroke-width="2.500"><path d="M30 21 5 6M30 21 55 6M30 21V2M30 21 3 25M30 21l27 4"/></g><g fill="#e3e8ec" stroke="#4b4f55"><path d="M2 3l9 2-5 6zM58 3l-9 2 5 6zM26 5l4-6 4 6zM0 25l7-4 1 7zM60 25l-7-4-1 7z"/></g><circle cx="30" cy="27" r="12" fill="#2b62c0" stroke="#17233f" stroke-width="2"/><path d="M22 19l16 16M38 19 22 35" stroke="#f3f1ea" stroke-width="4"/>' },
  sweden: { name: t('Salve'), hint: t`alle Schützen und Geschütze in seiner Nähe haben sofort geladen, und ihr nächster Schuss trifft ${VOLLEY.damage / 100}-mal so hart. Gilt ${VOLLEY.ticks / TICKS_PER_SECOND} Sekunden lang für einen Schuss. Danach ${HERO_REST} s Pause.`, icon: '<g stroke="#6b3f22" stroke-width="4"><path d="M3 12h26M3 22h26M3 32h26"/></g><g stroke="#c3c8ce" stroke-width="2"><path d="M12 10h22M12 20h22M12 30h22"/></g><g fill="#ffb03a" stroke="#d8541c"><path d="M35 10l9-7-2 6 12 1-12 2 2 6zM35 20l9-7-2 6 12 1-12 2 2 6zM35 30l9-7-2 6 12 1-12 2 2 6z"/></g>' },
  poland: { name: t('Sturmritt'), hint: t`Reiter in seiner Nähe galoppieren bis zu ${GALLOP.ticks / TICKS_PER_SECOND} Sekunden lang ${GALLOP.ridden - 100} % schneller, und ihr erster Stoss macht fast den dreifachen Schaden. Also vorher in Stellung gehen, dann losreiten. Danach ${HERO_REST} s Pause.`, icon: '<g stroke="#8a5a2b" stroke-width="2.500"><path d="M4 34 46 14M4 26 46 6M10 41l42-19"/></g><g fill="#e3e8ec" stroke="#4b4f55"><path d="M44 3l13-2-9 9zM44 11l13-2-9 9zM50 19l9-1-6 7z"/></g><g fill="#ece6d8" stroke="#b03030" stroke-width="1.500"><path d="M32 9l-2-7 9 4zM32 17l-13-3 11-3z"/></g>' },
  hussites: { name: t('Wagenburg'), hint: t`Kampfwagen in seiner Nähe werden zusammengekettet: ${WAGONS.ticks / TICKS_PER_SECOND} Sekunden lang fahren sie nicht, schiessen aber viel schneller, und kein Feind kommt zwischen ihnen durch. Die Wagen und alle, die zu Fuss dicht bei ihnen stehen, nehmen ${100 - WAGONS.taken} % weniger Schaden. Danach ${HERO_REST} s Pause.`, icon: '<g fill="#9a6f42" stroke="#4a3018" stroke-width="2"><path d="M4 12h22v14H4zM34 12h22v14H34z"/></g><g stroke="#4a3018" stroke-width="1.500"><path d="M4 19h22M34 19h22"/></g><g fill="#14100c"><path d="M9 14h3v4H9zM18 14h3v4h-3zM39 14h3v4h-3zM48 14h3v4h-3z"/></g><g fill="#c9a26a" stroke="#4a3018" stroke-width="2"><circle cx="9" cy="31" r="6"/><circle cx="22" cy="31" r="6"/><circle cx="39" cy="31" r="6"/><circle cx="52" cy="31" r="6"/></g><path d="M26 22h3a2 2 0 0 1 2 0h3" fill="none" stroke="#c9ced6" stroke-width="3"/>' },
  ottomans: { name: t('Mehterkapelle'), hint: t`Trommeln, Oboen und Becken: Alle Soldaten in seiner Nähe schlagen und schiessen ${MEHTER.ticks / TICKS_PER_SECOND} Sekunden lang viel schneller und laufen ${MEHTER.pace - 100} % schneller. Danach ${HERO_REST} s Pause.`, icon: '<path d="M10 15v17c0 5 9 8 20 8s20-3 20-8V15z" fill="#12908c" stroke="#0a4644" stroke-width="2"/><ellipse cx="30" cy="15" rx="20" ry="7" fill="#f1e4c4" stroke="#6b4d1c" stroke-width="2"/><path d="M10 18l8 20 8-15 8 17 8-17 8 13" fill="none" stroke="#e0b23c" stroke-width="2"/><g stroke="#8a5a2b" stroke-width="3.500"><path d="M27 14 8 2M34 14 53 3"/></g>' },
  irish: { name: t('Kriegshörner'), hint: t`alle feindlichen Soldaten in seiner Nähe laufen ${HORN.ticks / TICKS_PER_SECOND} Sekunden lang davon und hören auf keinen Befehl. Helden, Belagerungswaffen und Schützen auf Mauern bleiben. Danach ${HERO_REST} s Pause.`, icon: '<path d="M6 30C16 36 34 34 44 20l6 5C38 42 16 44 4 36z" fill="#e2c77a" stroke="#6b4d1c" stroke-width="2"/><path d="M43 21 54 4l5 14-9 8z" fill="#e0a92c" stroke="#6b4d1c" stroke-width="2"/><g stroke="#fff3c4" stroke-width="2.500" fill="none"><path d="M38 12q-5-5-3-10M29 15q-9-6-8-13M20 19Q9 13 9 4"/></g>' },
  picts: { name: t('Hinterhalt'), hint: t`alle Soldaten in seiner Nähe sind bis zu ${AMBUSH.ticks / TICKS_PER_SECOND} Sekunden lang für den Gegner unsichtbar. Der erste Schlag macht ${AMBUSH.damage - 100} % mehr Schaden und verrät sie. Danach ${HERO_REST} s Pause.`, icon: '<path d="M4 38C6 20 14 10 20 8c-2 6 0 9 3 12 1-8 6-14 12-16-2 7 0 11 4 15 2-5 6-8 11-9-3 8 2 14 6 28z" fill="#4f8a3c" stroke="#28481f" stroke-width="2"/><g fill="#fff6c8" stroke="#28481f"><ellipse cx="24" cy="29" rx="4" ry="2.500"/><ellipse cx="37" cy="29" rx="4" ry="2.500"/></g><g fill="#1c1a14"><circle cx="25" cy="29" r="1.500"/><circle cx="38" cy="29" r="1.500"/></g>' },
  saxons: { name: t('Schildwall'), hint: t`alle Soldaten in seiner Nähe nehmen ${BANNER.ticks / TICKS_PER_SECOND} Sekunden lang ${100 - BANNER.damage} % weniger Schaden. Danach ${HERO_REST} s Pause.`, icon: '<g stroke="#4b3a20" stroke-width="2"><circle cx="14" cy="23" r="11" fill="#2a62b8"/><circle cx="46" cy="23" r="11" fill="#2a62b8"/><circle cx="30" cy="21" r="13" fill="#e2c77a"/></g><g fill="#d9dde0" stroke="#4b4f55"><circle cx="14" cy="23" r="3"/><circle cx="46" cy="23" r="3"/><circle cx="30" cy="21" r="4"/></g>' },
  england: { name: t('Pfeilhagel'), hint: t`danach die Stelle anklicken. Trifft ${HAIL.ticks / TICKS_PER_SECOND} Sekunden lang alle Feinde im Kreis. Danach ${HERO_REST} s Pause.`, icon: '<g stroke="#8a5a2b" stroke-width="2.500"><path d="M12 3 20 27M27 2 33 28M42 3 46 25"/></g><g fill="#e3e8ec" stroke="#4b4f55"><path d="M16 26l8-3-1 12zM29 27l8-2-3 12zM42 24l8-1-4 12z"/></g><g stroke="#e4503a" stroke-width="3"><path d="M9 6l6-3M24 5l7-2M39 6l7-3"/></g>' },
  france: { name: t('Banner'), hint: t`schützt sie und alle Soldaten in ihrer Nähe: ${BANNER.ticks / TICKS_PER_SECOND} Sekunden lang ${100 - BANNER.damage} % weniger Schaden. Danach ${HERO_REST} s Pause.`, icon: '<path d="M16 39V3" stroke="#8a5a2b" stroke-width="3"/><path d="M17 5h28l-6 9 6 9H17z" fill="#f6f1e2" stroke="#e0b23c" stroke-width="2"/><path d="M27 8l3 6-3 6-3-6z" fill="#e0b23c"/>' },
  swiss: { name: t('Gasse öffnen'), hint: t`danach die Stelle anklicken. Winkelried stürzt sich hinein und fällt. Alle Feinde um ihn herum können ${LUNGE.ticks / TICKS_PER_SECOND} Sekunden lang nicht zuschlagen und nehmen ${LUNGE.damage - 100} % mehr Schaden. Der nächste Held kommt schon nach ${LUNGE.wait} s.`, icon: '<g stroke="#8a5a2b" stroke-width="2.500"><path d="M4 4 27 17M4 21h22M4 38 27 25M56 4 33 17M56 21H34M56 38 33 25"/></g><g fill="#e3e8ec" stroke="#4b4f55"><path d="M21 11l7 6-9-1zM21 18l8 3-8 3zM21 31l7-6-9 1zM39 11l-7 6 9-1zM39 18l-8 3 8 3zM39 31l-7-6 9 1z"/></g><circle cx="30" cy="21" r="6" fill="#e4503a"/><path d="M30 17v8M26 21h8" stroke="#fff" stroke-width="2.500"/>' },
};
/** Who leads in the third age. */
const MARSHALS: Partial<Record<Civ, { name: string; short: string; hint: string; special: { name: string; hint: string; icon: string } }>> = {
  england: {
    name: t('Wellington'), short: t`Schützen in der Nähe laden ${100 - DRILL} % schneller`, hint: t` Arthur Wellesley, Herzog von Wellington. Soldaten mit Gewehr laden in seiner Nähe ${100 - DRILL} % schneller. Kann alle in Deckung gehen lassen.`,
    special: { name: t('Hinlegen!'), hint: t`alle Soldaten in seiner Nähe gehen in Deckung: ${LOW.ticks / TICKS_PER_SECOND} Sekunden lang machen Kugeln, Kanonen und Pfeile ${100 - LOW.taken} % weniger Schaden. Gegen Säbel und Bajonette hilft es nicht. Danach ${HERO_REST} s Pause.`, icon: '<path d="M2 36Q18 14 34 24T58 20V40H2z" fill="#6f9a45" stroke="#33491f" stroke-width="2"/><path d="M12 30l17-4 4 5-20 4z" fill="#c23a30" stroke="#4a1512"/><circle cx="35" cy="27" r="3.500" fill="#e9c39c" stroke="#4a3018"/><g stroke="#fff3c4" stroke-width="2.500"><path d="M58 6H34M52 13H26"/></g><circle cx="29" cy="6" r="3.500" fill="#33363b"/><circle cx="21" cy="13" r="3.500" fill="#33363b"/>' },
  },
  france: {
    name: t('Napoleon'), short: t`Soldaten in der Nähe: +${HERO_DAMAGE - 100} % Schaden, laufen ${HERO_PACE - 100} % schneller`, hint: t` Kaiser Napoleon. Soldaten in seiner Nähe machen ${HERO_DAMAGE - 100} % mehr Schaden und laufen ${HERO_PACE - 100} % schneller. Lässt seine Grosse Batterie feuern.`,
    special: { name: t('Grosse Batterie'), hint: t`danach die Stelle anklicken. ${BARRAGE.ticks / TICKS_PER_SECOND} Sekunden lang schlagen dort Kanonenkugeln ein und treffen alle Feinde und ihre Gebäude im Kreis. Danach ${HERO_REST} s Pause.`, icon: '<g fill="#c99a3c" stroke="#4a3018" stroke-width="2"><path d="M8 26 36 12l4 7-27 15z"/></g><circle cx="17" cy="33" r="8" fill="none" stroke="#5e6b3c" stroke-width="4"/><path d="M40 14l10-10 0 8 9 0-8 6 5 8-10-4-4 6z" fill="#ffb03a" stroke="#d8541c"/>' },
  },
  habsburg: {
    name: t('Erzherzog Karl'), short: t`Soldaten in der Nähe heilen ${HERO_HEAL}/s und laufen ${HERO_PACE - 100} % schneller`, hint: t` Erzherzog Karl von Österreich. Soldaten in seiner Nähe heilen langsam und laufen ${HERO_PACE - 100} % schneller. Hebt die Fahne und gibt allen Mut.`,
    special: { name: t('Fahne hoch!'), hint: t`er hebt die Fahne, und alle Soldaten in seiner Nähe halten stand: ${BANNER.ticks / TICKS_PER_SECOND} Sekunden lang ${100 - BANNER.damage} % weniger Schaden. Danach ${HERO_REST} s Pause.`, icon: '<path d="M14 40V3" stroke="#8a5a2b" stroke-width="3"/><path d="M15 5q10-4 20 0t20 0v23q-10 4-20 0t-20 0z" fill="#f4f0e4" stroke="#c23a30" stroke-width="2.500"/><path d="M35 9l3 4 6-2-3 6 3 6-6-2-3 4-3-4-6 2 3-6-3-6 6 2z" fill="#2b2625"/>' },
  },
  sweden: {
    name: t('Karl XII.'), short: t`Soldaten in der Nähe: +${HERO_DAMAGE - 100} % Schaden`, hint: t` König Karl XII. Soldaten in seiner Nähe machen ${HERO_DAMAGE - 100} % mehr Schaden. Schickt alle zum Sturm nach vorn.`,
    special: { name: 'Gå på!', hint: t`„Drauflos!“ Alle Soldaten in seiner Nähe, auch die zu Fuss, stürmen bis zu ${GALLOP.ticks / TICKS_PER_SECOND} Sekunden lang ${GALLOP.pace - 100} % schneller vor, und ihr erster Schlag oder Schuss macht fast den dreifachen Schaden. Danach ${HERO_REST} s Pause.`, icon: '<path d="M5 6h20l13 15-13 15H5l13-15z" fill="#e8c34a" stroke="#6b4d1c" stroke-width="2"/><path d="M27 6h12l14 15-14 15H27l13-15z" fill="#2f6fc0" stroke="#173a68" stroke-width="2"/>' },
  },
  swiss: {
    name: t('Dufour'), short: t`Soldaten in der Nähe heilen ${HERO_HEAL}/s`, hint: t` General Guillaume-Henri Dufour. Er schont seine Leute: Soldaten in seiner Nähe heilen langsam. Und er hat das ganze Land vermessen.`,
    special: { name: t('Dufourkarte'), hint: t`danach die Stelle anklicken, auch weit weg. ${SURVEY.ticks / TICKS_PER_SECOND} Sekunden lang siehst Du dort alles, und wer von den Feinden dort steht, nimmt ${SURVEY.damage - 100} % mehr Schaden. Danach ${HERO_REST} s Pause.`, icon: '<path d="M4 8l17-4 17 4 17-4v29l-17 4-17-4-17 4z" fill="#efe6cc" stroke="#6b4d1c" stroke-width="2"/><path d="M21 4v29M38 8v29" stroke="#b9a77c" stroke-width="1.500"/><path d="M8 28l8-12 5 6 7-10 8 13 6-7 8 9" fill="none" stroke="#7d6a48" stroke-width="2"/><path d="M8 33q14-6 26-2t18-3" fill="none" stroke="#3f86b8" stroke-width="2"/><path d="M40 21l5-12 5 12z" fill="#c42a1c" stroke="#5a1512"/>' },
  },
};
/** And in the fourth. */
const GENERALS: typeof MARSHALS = {
  swiss: {
    name: t('Guisan'), short: t`Schützen laden ${100 - DRILL} % schneller, Mauern und Türme: ${100 - HELD.near} % weniger Schaden`, hint: t` General Henri Guisan. Soldaten mit Gewehr laden in seiner Nähe ${100 - DRILL} % schneller, und Mauern, Tore und Türme nehmen ${100 - HELD.near} % weniger Schaden.`,
    special: { name: t('Réduit'), hint: t`flickt sofort alle Mauern, Tore und Türme in seiner Nähe, und ${HELD.ticks / TICKS_PER_SECOND} Sekunden lang nehmen sie ${100 - HELD.taken} % weniger Schaden. Danach ${HERO_REST} s Pause.`, icon: '<g transform="translate(5 4) scale(.84)"><path d="M2 39L20 8l9 14 8-12 21 29z" fill="#8d9298" stroke="#3a3f45" stroke-width="2"/><path d="M20 8l5 8-4 3-4-2-3 2zM37 10l6 9-4 1-3-3-3 1z" fill="#fff"/><path d="M18 30h24v9H18z" fill="#5d625c" stroke="#23272c" stroke-width="2"/><path d="M22 33h16v3H22z" fill="#14100c"/><path d="M36 34l14-4" stroke="#23272c" stroke-width="3"/></g>' },
  },
  england: {
    name: t('Wolseley'), short: t`Schützen in der Nähe laden ${100 - DRILL} % schneller, alle laufen ${HERO_PACE - 100} % schneller`, hint: t` Sir Garnet Wolseley. Soldaten mit Gewehr laden in seiner Nähe ${100 - DRILL} % schneller, und alle laufen ${HERO_PACE - 100} % schneller. Lässt alle Gewehre und Geschütze auf einmal feuern.`,
    special: { name: t('Schnellfeuer!'), hint: t`alle Gewehre und Geschütze in seiner Nähe sind sofort geladen, und der nächste Schuss macht ${VOLLEY.damage / 100}-fachen Schaden. Danach ${HERO_REST} s Pause.`, icon: '<g stroke="#3a2a1a" stroke-width="1.500"><path d="M4 32l30-9 1.500 4-30 9z" fill="#8a5a2b"/><path d="M4 22l30-6 1 4-30 6z" fill="#8a5a2b"/><path d="M4 12l30-3 .5 4-30 3z" fill="#8a5a2b"/></g><path d="M38 6l5 4 7-4-3 7 9 1-8 4 6 6-9-1 0 8-6-6-6 5 2-8-5-4 6-2z" fill="#ffb03a" stroke="#d8541c" stroke-width="1.500"/>' },
  },
  france: {
    name: t('Denfert-Rochereau'), short: t`Soldaten in der Nähe: +${HERO_DAMAGE - 100} % Schaden, heilen ${HERO_HEAL}/s`, hint: t` Oberst Denfert-Rochereau, der Löwe von Belfort. Soldaten in seiner Nähe machen ${HERO_DAMAGE - 100} % mehr Schaden und heilen langsam. Mit ihm weicht niemand zurück.`,
    special: { name: t('Durchhalten!'), hint: t`alle Soldaten in seiner Nähe halten stand wie in Belfort: ${BANNER.ticks / TICKS_PER_SECOND} Sekunden lang ${100 - BANNER.damage} % weniger Schaden. Danach ${HERO_REST} s Pause.`, icon: '<path d="M12 38V13h6v4h6v-4h6v4h6v-4h6v4h6v-4h0v25z" fill="#b9a27c" stroke="#4a3a24" stroke-width="2"/><path d="M26 38v-9q4-5 8 0v9z" fill="#4a3a24"/><path d="M30 13V2" stroke="#4a3018" stroke-width="2"/><path d="M31 3h5v7h-5z" fill="#2450c8"/><path d="M36 3h5v7h-5z" fill="#f4f0e4"/><path d="M41 3h5v7h-5z" fill="#c23a30"/>' },
  },
  habsburg: {
    name: t('Erzherzog Albrecht'), short: t`Soldaten in der Nähe: +${HERO_DAMAGE - 100} % Schaden, laufen ${HERO_PACE - 100} % schneller`, hint: t` Erzherzog Albrecht von Österreich. Soldaten in seiner Nähe machen ${HERO_DAMAGE - 100} % mehr Schaden und laufen ${HERO_PACE - 100} % schneller. Schickt alle zum Angriff nach vorn.`,
    special: { name: t('Attacke!'), hint: t`alle Soldaten in seiner Nähe, auch die zu Fuss, stürmen bis zu ${GALLOP.ticks / TICKS_PER_SECOND} Sekunden lang ${GALLOP.pace - 100} % schneller vor, und ihr erster Schlag oder Schuss macht fast den dreifachen Schaden. Danach ${HERO_REST} s Pause.`, icon: '<path d="M6 30q2-12 14-14l22-9q9-3 10 6 0 5-5 5l-19 5q-10 3-14 13z" fill="#c99a3c" stroke="#4a3018" stroke-width="2"/><path d="M12 32q8 8 20 1" fill="none" stroke="#c23a30" stroke-width="3"/><g stroke="#4a3018" stroke-width="2" stroke-linecap="round"><path d="M54 5l4-3M56 12h4M54 19l4 3"/></g>' },
  },
  sweden: {
    name: t('Oscar II.'), short: t`Soldaten in der Nähe heilen ${HERO_HEAL}/s und laufen ${HERO_PACE - 100} % schneller`, hint: t` König Oscar II. Soldaten in seiner Nähe heilen langsam und laufen ${HERO_PACE - 100} % schneller. Ruft die Kanonen der Festung Boden.`,
    special: { name: t('Festungsgeschütze'), hint: t`danach die Stelle anklicken. ${BARRAGE.ticks / TICKS_PER_SECOND} Sekunden lang schlagen dort Kanonenkugeln ein und treffen alle Feinde und ihre Gebäude im Kreis. Danach ${HERO_REST} s Pause.`, icon: '<path d="M4 38V26q12-12 26-6v18z" fill="#8d8a86" stroke="#3a3834" stroke-width="2"/><path d="M20 20l26-13 3 6-26 13z" fill="#59616a" stroke="#23272c" stroke-width="2"/><path d="M50 8l8-5M52 12h8M50 15l7 5" stroke="#ffb03a" stroke-width="3" stroke-linecap="round"/>' },
  },
};
/** The other hero of the Scots: from the film rather than from history, as far as his face goes. */
const WALLACE: NonNullable<(typeof MARSHALS)[Civ]> = {
  name: t('William Wallace'), short: t`Soldaten in der Nähe laufen ${HERO_PACE - 100} % schneller`, hint: t` Mit Zweihänder und blauem Gesicht. Schlägt härter zu als Bruce, hat aber weniger Rüstung. Soldaten in seiner Nähe laufen ${HERO_PACE - 100} % schneller.`,
  special: { name: t('Freiheit!'), hint: t`alle Soldaten in seiner Nähe stürmen mit ihm bis zu ${GALLOP.ticks / TICKS_PER_SECOND} Sekunden lang ${GALLOP.pace - 100} % schneller vor, und ihr erster Schlag macht fast den dreifachen Schaden. Danach ${HERO_REST} s Pause.`, icon: '<g transform="rotate(24 30 21)"><path d="M28 3l2-3 2 3v26h-4z" fill="#dfe5ea" stroke="#4b4f55" stroke-width="1.500"/><path d="M20 28h20" stroke="#c9a54e" stroke-width="3.500"/><path d="M30 30v9" stroke="#5a3a20" stroke-width="4"/></g><g fill="none" stroke="#2f6fd0" stroke-width="3.500"><path d="M6 10q5 11 0 22M14 14q3 7 0 14M54 10q-5 11 0 22M46 14q-3 7 0 14"/></g>' },
};
const POT = '<path d="M14 17h32q1 21-16 21T14 17z" fill="#3b3a3c" stroke="#17161a" stroke-width="2"/><path d="M12 17h36" stroke="#6b6a70" stroke-width="3.500"/><ellipse cx="30" cy="17" rx="14" ry="3" fill="#d9a13a"/><path d="M22 12q-3-4 0-8M30 11q-3-5 0-9M38 12q-3-4 0-8" fill="none" stroke="#e9e4da" stroke-width="2.200"/>';
const CHOSEN: Record<Chosen, NonNullable<(typeof MARSHALS)[Civ]>> = {
  wallace: WALLACE,
  tell: {
    name: t('Wilhelm Tell'), short: t`Schützen in der Nähe schiessen ${Math.round(10000 / HERO_RELOAD) - 100} % schneller`, hint: t` Der Meister mit der Armbrust, fast ohne Rüstung. Bogen- und Armbrustschützen in seiner Nähe schiessen ${Math.round(10000 / HERO_RELOAD) - 100} % schneller.`,
    special: { name: t('Apfelschuss'), hint: t`danach einen Gegner anklicken. Ein einziger Schuss, doppelt so weit wie sonst ein Schütze und mit gewaltiger Wucht. Danach ${HERO_REST} s Pause.`, icon: '<circle cx="42" cy="22" r="12" fill="#c9302a" stroke="#5a1512" stroke-width="2"/><path d="M42 11q0-6 5-8" fill="none" stroke="#5a3a20" stroke-width="2.500"/><path d="M46 7q7-4 10 1-6 4-10-1z" fill="#4f8a34"/><path d="M3 25h40" stroke="#8a5a2b" stroke-width="3"/><path d="M3 19l6 6-6 6M9 19l6 6-6 6" fill="none" stroke="#e9e4da" stroke-width="2.500"/><path d="M38 20l10 5-10 5z" fill="#dfe5ea" stroke="#4b4f55"/>' },
  },
  bubenberg: {
    name: t('Bubenberg'), short: t`Mauern und Türme in der Nähe: ${100 - HELD.near} % weniger Schaden`, hint: t` Der Verteidiger von Murten, schwer gerüstet. Mauern, Tore und Türme in seiner Nähe nehmen ${100 - HELD.near} % weniger Schaden.`,
    special: { name: t('Keiner gibt nach!'), hint: t`flickt sofort alle Mauern, Tore und Türme in seiner Nähe, und ${HELD.ticks / TICKS_PER_SECOND} Sekunden lang nehmen sie ${100 - HELD.taken} % weniger Schaden. Danach ${HERO_REST} s Pause.`, icon: '<path d="M8 38V12h7v5h6v-5h8v5h6v-5h8v5h6v-5h4v26z" fill="#a39e92" stroke="#47443c" stroke-width="2"/><path d="M8 25h45M20 17v8M34 17v8M27 25v13M43 25v13" stroke="#6f6b60" stroke-width="1.500"/><path d="M22 6h16v9q0 8-8 11-8-3-8-11z" fill="#c42a1c" stroke="#f3ecd8" stroke-width="2"/><path d="M30 10v10M25 15h10" stroke="#fff" stroke-width="3"/>' },
  },
  royaume: {
    name: t('Mère Royaume'), short: t`Soldaten in der Nähe heilen ${HERO_HEAL}/s`, hint: t` Die Heldin aus Genf mit dem Suppentopf. Ihre Suppe stärkt: Soldaten in ihrer Nähe heilen langsam.`,
    special: { name: t('Heisse Suppe'), hint: t`giesst den Topf über alle Feinde dicht um sie herum: Sie werden verbrüht, und Soldaten laufen davon. Danach ${HERO_REST} s Pause.`, icon: POT },
  },
};
const marshal = (civ: Civ, kind: string) => (isChosen(kind) ? CHOSEN[kind] : kind === 'marshal' ? MARSHALS[civ] : kind === 'general' ? GENERALS[civ] : undefined);
export const heroName = (civ: Civ, kind = 'hero'): string => marshal(civ, kind)?.name ?? HERO_NAMES[civ];
export const heroInfo = (civ: Civ, kind = 'hero'): { short: string; hint: string } => marshal(civ, kind) ?? HEROES[civ];
export const specialInfo = (civ: Civ, kind = 'hero'): { name: string; hint: string; icon: string } => marshal(civ, kind)?.special ?? SPECIALS[civ];
/** Leads from a button to its page in the reference book. */
const pageOf = (civ: Civ, key: string, leader = 'hero'): string => {
  const page = key === 'special' ? `unit:${civ}:${leader}` : TRAINING[civ][key] ? `unit:${civ}:${key}` : key in BUILDINGS[civ] ? `building:${civ}:${key}` : RESEARCH[key] ? `tech:${key}` : '';
  return page && ` data-about="${page}"`;
};
const MORE = (page: string) => `<button class="more" data-more${page} aria-label="${t('Nachschlagen')}" title="${t('Nachschlagen')}">?</button>`;
export const unitNames = (civ: string, kind: string): [string, string] => (isHero(kind) ? [heroName(civ as Civ, kind), heroName(civ as Civ, kind)] : OWN_NAMES[civ]?.[kind] || (UNIT_NAMES[kind] ?? [kind, kind]));
/** Where the usual hint does not fit. */
export const OWN_HINTS: Record<string, string> = {
  'habsburg|guard': t(' Mit dem Zweihänder in die vorderste Reihe: teuer und schlagkräftig.'),
  'france|guard': t(' Die Alte Garde mit ihren Bärenfellmützen: sehr zäh und sehr teuer. Schiesst, und sticht mit dem Bajonett, wer ihr zu nahe kommt.'),
  'scots|cavalry': t(' Schnell und günstig, gut zum Erkunden und gegen Schützen. Gegen Ritter zu leicht gerüstet.'),
  'scots|guard': t(' Mit dem grossen Zweihänder: teilt kräftig aus, steckt aber weniger ein.'),
  'sweden|infantry': t(' Freier Bauer aus Dalarna mit der Axt: günstig und kräftig, aber kaum gerüstet.'),
  'sweden|cavalier': t(' Leichter Reiter aus Finnland, der mit dem Schwert mitten hinein reitet. Schnell und günstig, aber wenig gerüstet.'),
  'sweden|cannon': t(' So leicht, dass drei Mann es ziehen: kommt mit den Truppen mit und lädt schnell. Trifft weniger hart und weniger weit als andere Kanonen.'),
  'sweden|line': t(' Eine Salve aus der Nähe, dann mit dem Bajonett drauf: schiesst kürzer als andere, sticht dafür viel härter zu.'),
  'sweden|hussar': t(' Reitet Knie an Knie in den Feind. Vorsicht vor Bajonetten.'),
  'swiss|line': t(' Trifft gut und wehrt sich mit dem Bajonett. Eidgenossen haben keine Reiter: Decke mit ihm die Geschütze.'),
  'swiss|rifleman': t(' Vom Schützenfest ins Feld: schiesst am weitesten von allen. Halte ihm Feinde vom Leib.'),
  'swiss|fusilier': t(' Mit zwölf Patronen im Magazin schiesst er schneller als die meisten. Mit Bajonett.'),
  'poland|horsearcher': t(' Leichter Reiter mit Bogen: gut zum Erkunden und um langsame Truppen zu ärgern. Vorsicht vor Bogenschützen.'),
  'poland|cavalier': t(' Mit Flügeln am Rücken und einer Lanze, die länger ist als ein Spiess: Darum schaden ihm Spiesse weniger als anderen Reitern.'),
  'hussites|infantry': t(' Bauer mit eisenbeschlagenem Dreschflegel: schlägt hart zu, trägt aber kaum Rüstung.'),
  'hussites|gunner': t(' Handbüchse schon im Mittelalter: durchschlägt Rüstungen, schiesst aber kurz und lädt langsam.'),
  'hussites|cannon': t(' Kurzes, leichtes Geschütz: schiesst weniger weit, lädt dafür schnell. Von ihr hat die Haubitze den Namen.'),
  'ottomans|cavalry': t(' Gepanzerte Reiter mit Lanze: etwas leichter als Ritter, dafür günstiger und schneller.'),
  'ottomans|guard': t(' Die Elite des Sultans mit der Muskete: schiesst weit und hält auch im Nahkampf mehr aus als andere Schützen.'),
  'ottomans|cannon': t(' Das grösste Geschütz seiner Zeit: zerschmettert Mauern, lädt aber lange und kommt kaum vom Fleck.'),
  'irish|archer': t(' Muss nahe heran, trifft dafür hart und läuft schnell wieder weg.'),
  'irish|guard': t(' Leibwache des Hochkönigs, vom Stamm der Dál gCais: gut gerüstet und zäh, aber teuer.'),
  'picts|cavalry': t(' Schnell und günstig, gut zum Erkunden und gegen Schützen. Keine Ritter: Vorsicht vor Speeren.'),
};
export const UNIT_HINTS: Record<string, string> = {
  wagon: t(' Fahrende Festung mit Schützen hinter dicken Brettern: Pfeile und Lanzen prallen fast ab. Fürchtet Kanonen und Katapulte. Vier oder mehr stellen sich am Ziel zur Wagenburg auf, die anderen Truppen in der Mitte.'),
  slinger: t(' Billig und ohne Gold. Gegen den Schlag eines Steins hilft kein Kettenhemd, aber er selbst hält nichts aus und richtet an Gebäuden fast nichts an.'),
  crossbow: t(' Schwere Armbrust: Der Bolzen trifft hart, das Spannen dauert. Der hohe Schild auf dem Rücken fängt Pfeile ab.'),
  grenadier: t(' Wirft Handgranaten: Sie treffen ganze Gruppen und Gebäude, aber nur aus der Nähe. Wer ihm zu nahe kommt, bekommt das Bajonett.'),
  dragoon: t(' Schiesst vom Pferd aus mit der Muskete: schnell da und schnell wieder weg. Vorsicht vor Spiessen und Bajonetten.'),
  horsearcher: t(' Schiesst vom Pferd aus und ist schnell wieder weg. Gut gegen langsame Fusstruppen, Vorsicht vor Bogenschützen und Speeren.'),
  footknight: t(' Schwere Rüstung und gekürzte Lanze: zäh und stark gegen Reiter, aber langsam.'),
  shieldmaid: t` Fängt Pfeile mit dem Schild ab und ist flinker als die Krieger, schlägt aber weniger hart zu. Stehen ${SQUARE.friends + 1} oder mehr dicht beisammen, decken sie sich gegenseitig und nehmen von Hieben ${100 - SQUARE.damage} % weniger Schaden.`,
  spy: t` Reist als Händler verkleidet, darum wird er auf dem Marktplatz ausgebildet. Er kämpft nicht, aber Feinde beachten ihn nicht, und er geht sogar durch ihre Tore. Rechtsklick auf einen fertigen eigenen Tunnel: Er kriecht unter der Mauer hindurch. Nur Soldaten und Türme gleich neben ihm erkennen ihn, und Hunde wittern ihn. Rechtsklick auf ein Gebäude: Feuer legen, einen Brunnen vergiften oder ein Tor aufschliessen. Rechtsklick auf einen Baum: Wald anzünden. Danach hält er sich ${SPY.rest} Sekunden zurück.`,
  scout: t` Kämpft nicht, ist aber schnell und sieht am weitesten. Er geht von selbst auf Erkundung, ausser Du setzt ihm eine Flagge. Sein Hund wittert im Umkreis von ${NOSE} Feldern alle, die im Hinterhalt liegen. Rechtsklick auf einen eigenen Soldaten: Er begleitet ihn, und der Hund warnt das Heer vor Fallgruben.`,
  druid: t` Kämpft nicht, heilt aber alle Verwundeten in seiner Nähe, auch mitten im Kampf (${DRUID.life} Leben/s). Schiesst jemand auf Deine Leute, ruft er alle ${DRUID.fog.rest} Sekunden einen Nebel: ${DRUID.fog.lasts} Sekunden lang machen Pfeile und Kugeln darin ${100 - DRUID.fog.taken} % weniger Schaden. Rechtsklick auf einen Soldaten: Er geht mit.`,
  monk: t` Kämpft nicht. Pflegt Verwundete in seiner Nähe, sobald niemand mehr auf sie losgeht. Steht er an der Kirche oder Schule, schreibt er Bücher ab: Jede Forschung geht ${MONK.copies.each} % schneller, bis zu ${MONK.copies.most} helfen mit. In der Nähe des Brauhauses ist die nächste Runde ${MONK.brews} % früher bereit. Rechtsklick auf einen Gegner: Er redet auf ihn ein, bis dieser die Seite wechselt. Rechtsklick auf einen eigenen Soldaten: Er geht mit.`,
  musician: t` Kämpft nicht. Wo er spielt, marschieren die eigenen Fusssoldaten ringsum ${MUSIC.pace - 100} % schneller; zwei Musiker nützen nicht mehr als einer. Rechtsklick auf einen eigenen Soldaten: Er geht mit.`,
  berserker: t(' Schnell und stark, aber ohne jede Rüstung.'),
  pikeman: t` Stark gegen Reiter. Stehen ${SQUARE.friends + 1} oder mehr dicht beisammen, nehmen sie von Hieben ${100 - SQUARE.damage} % weniger Schaden.`,
  guard: t(' Zäh und teuer, stark gegen Reiter.'),
  ram: t(' Bricht Mauern, Tore und Gebäude, wehrlos gegen Soldaten.'),
  catapult: t(' Steine treffen ganze Gruppen, helfen aber nicht aus der Nähe.'),
  trebuchet: t(' Schiesst weiter als ein Turm, stark gegen Gebäude.'),
  ballista: t(' Weite Schüsse, stark gegen Gruppen.'),
  fishing_boat: t(' Rechtsklick auf einen Fischschwarm: fischt und bringt die Nahrung zum Dock. Wehrlos.'),
  transport: t` Trägt ${SEATS} Leute übers Wasser (Reiter zählen 2, Belagerungsgeräte 3). Truppen wählen und Rechtsklick aufs Schiff: einsteigen. Schiff wählen und Rechtsklick aufs Land: aussteigen.`,
  line: t` Schiesst mit der Muskete und sticht mit dem Bajonett, vor allem Reiter. Stehen ${SQUARE.friends + 1} oder mehr dicht beisammen, decken sie sich gegenseitig und nehmen von Hieben ${100 - SQUARE.damage} % weniger Schaden.`,
  rifleman: t(' Gezogener Lauf: trifft hart und sehr weit, lädt aber lange. Ohne Bajonett, darum nie allein lassen.'),
  hussar: t(' Der schnellste Reiter: gut gegen Schützen und Geschütze. Vorsicht vor Bajonetten.'),
  horsegun: t(' Fast so schnell wie Reiter: fährt vor, protzt ab, schiesst und ist wieder weg. Schwächer als das Feldgeschütz.'),
  organ_gun: t(' Zwölf Läufe, ein Schlag: Eine Salve trifft eine ganze Gruppe. Danach dauert das Laden sehr lange.'),
  mortar: t(' Wirft Bomben im hohen Bogen über Mauern: Sie treffen alle im Umkreis und setzen Häuser in Brand. Aus der Nähe ganz wehrlos.'),
  fieldgun: t(' Leichter als die alten Kanonen: schneller unterwegs, schiesst weit und trifft ganze Gruppen.'),
  liner: t(' Schwimmende Festung mit zwei Decks voller Kanonen. Langsam und sehr teuer.'),
  cyclist: t(' Schnell wie ein leichter Reiter, schiesst aber zu Fuss. Gut, um Lücken zu stopfen. In Sumpf und Schnee schiebt er sein Rad.'),
  fusilier: t(' Lädt mehrere Patronen auf einmal: schiesst weiter und viel schneller als mit der Muskete. Mit Bajonett.'),
  maxim: t(' Eine Garbe von Kugeln trifft auch, wer daneben steht: stark gegen Fusstruppen und Reiter, schwach gegen Gebäude. Geschütze reichen weiter.'),
  searchlight: t(' Leuchtet bei Nacht weit in die Ferne. Soldaten und Geschütze daneben bemerken Feinde so früh wie am Tag. Der Gegner sieht das Licht aber auch. Bei Tag ohne Nutzen.'),
  ambulance: t(' Kämpft nicht. Wer in seiner Nähe steht und gerade nicht beschossen wird, wird schnell gesund. Soldaten und Türme verschonen ihn, solange es niemand anders befiehlt. Rechtsklick auf einen Soldaten: Er fährt mit.'),
  howitzer: t(' Wirft schwere Granaten im hohen Bogen über Mauern und Hügel, weiter als jedes andere Geschütz auf Rädern. Langsam und aus der Nähe wehrlos: Stelle Soldaten davor.'),
  skygun: t(' Schiesst steil in den Himmel und weit: gut gegen Flugzeuge, Luftschiffe und Fesselballone. Gegen alles am Boden kann sie nichts tun, darum braucht sie Schutz.'),
  armoured_car: t(' Fährt schnell, und Gewehrkugeln prallen ab: gut gegen Füsiliere, Reiter und Maschinengewehre. Geschütze und Pulver zerstören ihn, und im Sumpf bleibt er fast stecken.'),
  quickgun: t(' Das Rohr gleitet beim Schuss zurück, das Geschütz bleibt stehen: schiesst sehr weit und doppelt so schnell wie das Feldgeschütz.'),
  submarine: t(' Fährt unter Wasser: Der Gegner sieht es erst, wenn es schiesst. Torpedoboote, Minenleger und Flugzeuge entdecken es schon von weitem. Schiesst nur auf Schiffe.'),
  torpedo_boat: t(' Klein, schnell und billig. Sein Torpedo reisst auch einem Panzerkreuzer den Bauch auf, läuft aber geradeaus: Wer rechtzeitig wegfährt, entkommt. Greife mit mehreren an.'),
  minelayer: t(' Legt Seeminen mit dem Knopf „Mine legen“. Feindliche Schiffe fahren darauf, eigene nicht. Er findet auch fremde Minen und räumt sie. Selber unbewaffnet.'),
  cruiser: t(' Ganz aus Stahl, mit Dampfmaschinen und drehbaren Türmen: schneller als jedes Segelschiff, und kein Pfeil kann ihm etwas anhaben.'),
  balloon: t(' Hängt am Seil eines Pferdewagens und sieht weiter als jeder Turm, auch über Berge. Langsam, und über Wasser kommt er nicht.'),
  monoplane: t(' Sehr schnell, fliegt über Berge, Wasser und Mauern und kreist über seinem Ziel. Der Pilot wirft auf Befehl kleine Bomben von Hand. Vorsicht vor Gewehren und Bogen.'),
  airship: t(' Fliegt langsam, sieht sehr weit und hält viele Treffer aus. Unbewaffnet: Schnellfeuergeschütze sind sein grösster Feind.'),
  vasa: t(' Das prächtigste Schiff seiner Zeit, mit zu vielen Kanonen: Jede Breitseite legt es schiefer, bei Regen noch mehr. Feuert es auf Deinen Befehl zu lange, kentert es. Ohne Befehl hört der Kapitän rechtzeitig auf. Es gibt nur eine.'),
  warship: t(' Greift Schiffe an und beschiesst Ziele am Ufer.'),
  galley: t(' Rudert, wohin sie will. Nahe am Ufer ist sie schneller und ihre Kanonen im Bug treffen härter. Weit draussen ist die Karacke stärker.'),
  carrack: t(' Trägt Kanonen: stark gegen Schiffe, Türme und Gebäude am Ufer.'),
  fireship: t(' Voll Pech und Stroh. Rechtsklick auf ein Schiff oder Dock: fährt hinein und geht in Flammen auf, auch neben eigenen Schiffen.'),
  siege_tower: t(' Rechtsklick auf eine Mauer: Deine Soldaten kommen darüber.'),
};
export const AGE_NAMES: Record<Age, string> = { 1: t('Mittelalter'), 2: t('Schiesspulver-Zeitalter'), 3: t('Zeitalter der Revolutionen'), 4: t('Industriezeitalter') };
export const ageName = (civ: Civ, age: Age): string => (LAST_AGE[civ] > 1 ? AGE_NAMES[age] : PERIODS[periodOf(civ)].name);
const RESOURCES: Record<Resource, { name: string; icon: string }> = {
  food: { name: t('Nahrung'), icon: '<path d="M10 19V8" stroke="#b98a2f" stroke-width="1.6"/><g fill="#e8bd4a"><ellipse cx="10" cy="4" rx="1.8" ry="3"/><ellipse cx="6.8" cy="8" rx="1.6" ry="2.8" transform="rotate(-28 6.8 8)"/><ellipse cx="13.2" cy="8" rx="1.6" ry="2.8" transform="rotate(28 13.2 8)"/><ellipse cx="6.8" cy="12.6" rx="1.6" ry="2.8" transform="rotate(-28 6.8 12.6)"/><ellipse cx="13.2" cy="12.6" rx="1.6" ry="2.8" transform="rotate(28 13.2 12.6)"/></g>' },
  wood: { name: t('Holz'), icon: '<path d="M6.5 5.4l5.6 -3.2a3.7 3.7 0 0 1 3.7 6.4l-5.6 3.2z" fill="#7a4a24" stroke="#38200e" stroke-width=".8" stroke-linejoin="round"/><circle cx="8.3" cy="8.6" r="3.7" fill="#efc98b" stroke="#38200e" stroke-width=".9"/><circle cx="8.3" cy="8.6" r="1.9" fill="none" stroke="#a8682f" stroke-width=".8"/><circle cx="8.3" cy="8.6" r=".6" fill="#a8682f"/><path d="M2.6 12.0l5.6 -3.2a3.7 3.7 0 0 1 3.7 6.4l-5.6 3.2z" fill="#7a4a24" stroke="#38200e" stroke-width=".8" stroke-linejoin="round"/><circle cx="4.4" cy="15.2" r="3.7" fill="#efc98b" stroke="#38200e" stroke-width=".9"/><circle cx="4.4" cy="15.2" r="1.9" fill="none" stroke="#a8682f" stroke-width=".8"/><circle cx="4.4" cy="15.2" r=".6" fill="#a8682f"/><path d="M10.2 12.0l5.6 -3.2a3.7 3.7 0 0 1 3.7 6.4l-5.6 3.2z" fill="#7a4a24" stroke="#38200e" stroke-width=".8" stroke-linejoin="round"/><circle cx="12.0" cy="15.2" r="3.7" fill="#efc98b" stroke="#38200e" stroke-width=".9"/><circle cx="12.0" cy="15.2" r="1.9" fill="none" stroke="#a8682f" stroke-width=".8"/><circle cx="12.0" cy="15.2" r=".6" fill="#a8682f"/>' },
  gold: { name: t('Gold'), icon: '<circle cx="10" cy="10" r="7.5" fill="#e9b93a" stroke="#8d6512" stroke-width="1.4"/><circle cx="10" cy="10" r="4.6" fill="none" stroke="#a97b1b" stroke-width="1.2"/>' },
  stone: { name: t('Stein'), icon: '<path d="M2.5 15.5 5 7l6-3.5 6 4.5 1 7.5-6 2.500z" fill="#a9a79f" stroke="#55534c"/><path d="M5 7l5 3.5 7-2.500M10 10.5 12 18" stroke="#6f6d65" fill="none"/>' },
};
/** "2 Bogenschützen, 1 Bürger" */
function crewText(civ: Civ, people: SimUnit[]): string {
  const counts = new Map<string, number>();
  for (const p of people) counts.set(p.kind, (counts.get(p.kind) ?? 0) + 1);
  return [...counts].map(([kind, n]) => `${n} ${unitNames(civ, kind)[n === 1 ? 0 : 1]}`).join(', ');
}
const REFUSALS: Record<Refusal, string> = {
  spared: t('Die Tiere sind geschützt, hier wird nicht gejagt. Nahrung geben Beeren, Pilze, Felder und Fische.'), unready: t('Durch diesen Tunnel kommt noch niemand. Er muss zuerst bis unter die Mauer gegraben sein, und dahinter braucht es Platz.'),
  lielow: t('Der Spion muss zuerst Gras über die Sache wachsen lassen.'), harmless: t('Hier kann der Spion nichts anrichten.'),
  norail: t('Zuerst braucht es einen zweiten Bahnhof und Schienen dazwischen.'),
  minefield: t('Hier liegt schon eine Mine: etwas weiter fahren.'),
  hush: t('Von einem fremden Tunnel ist nichts zu hören.'), apart: t('Dafür braucht es eine zweite eigene Burg in der Nähe, und kein Gewässer dazwischen.'), undug: t('Der Geheimgang ist noch nicht fertig.'),
  flooded: t('Durch einen Wassergraben kommt kein Tunnel: Er liefe voll.'), silence: t('Der Mönch muss sich zuerst sammeln.'), deaf: t('Helden, Geistliche, Geräte und Leute auf Mauern lassen sich nicht bekehren.'),
  works: t('Mehr davon kannst Du nicht bauen.'),
  market: t('Dafür brauchst Du einen Marktplatz.'),
  resources: t('Nicht genug Rohstoffe.'), space: t('Hier ist kein Platz, oder der Boden passt nicht.'),
  population: t('Bevölkerungslimit erreicht. Baue Häuser.'), queue: t('Die Warteschlange ist voll.'), barracks: t('Dafür brauchst Du eine Kaserne.'), workshop: t('Dafür brauchst Du eine Werkstatt.'), factory: t('Dafür brauchst Du eine Fabrik.'),
  pact: t('Mit dieser Seite herrscht Frieden. Den Krieg erklärst Du auf ihrer Karte oben rechts.'), way: t('Kein Weg dorthin.'), store: t('Kein Ort zum Abladen: Bürger brauchen ein Sammellager, Boote ein Dock.'), uphill: t('Bergauf rollt sie nicht.'), full: t('Hier ist nichts mehr frei zum Sammeln.'),
  trade: t('Mit Feinden wird nicht gehandelt. Schliesse erst eine Waffenruhe.'),
  short: t('Davon haben sie selbst zu wenig.'), pitch: t('Das Pech muss erst wieder heiss werden.'), pourer: t('Dafür muss jemand oben auf dem Tor stehen.'), brewing: t('Die nächste Runde ist noch nicht bereit.'), sober: t('Es ist kein Soldat in der Nähe. Ruf sie zuerst zusammen.'),
  vasa: t('Die Vasa gibt es nur einmal.'), nobody: t('Dort steht kein Gegner.'), hero: t('Es gibt nur einen Helden pro Seite.'), mourning: t('Der Held ist gefallen. Warte noch etwas, bis Du ihn neu ausbilden kannst.'), rest: t('Der Held muss sich noch ausruhen.'), far: t('Das ist zu weit weg vom Helden.'),
  seats: t('Der Transporter ist voll.'), room: t('Da ist kein Platz mehr.'), shelter: t('Kein Platz mehr im Stadtzentrum und in den Türmen.'), rampart: t('Auf dieser Mauer ist kein Platz mehr.'), shore: t('Hier kommt das Schiff nicht nah genug ans Land.'),
};
/** In the corner of a button: these go to a flag of their own. */
const flagButton = (name: string) => `<span class="flag" data-name="${t('Eigene Flagge')}" data-hint="${t`Hier klicken und dann auf die Karte: Dorthin geht, wer als ${name} ausgebildet wird. Rechtsklick auf dieses Zeichen: wieder zur gemeinsamen Flagge.`}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 18V2.500" stroke-width="2" stroke-linecap="round"/><path class="cloth" d="M6 3.200c4-1.600 6 1.600 10.500 0v7c-4.500 1.600-6.500-1.600-10.500 0z"/></svg></span>`;
/** What one gets at the market, large, and what one gives for it. */
function dealIcon(key: string): string | undefined {
  const [deal, resource] = key.split(':') as [string, Resource];
  if (key === 'railgun') return '<path d="M22 17 53 5l1.500 4-29 13z" fill="#59616a" stroke="#22262a"/><path d="M15 25l5-9h10l4 9z" fill="#7d868c" stroke="#22262a"/><path d="M5 25h50v5H5z" fill="#474d52" stroke="#22262a"/><g fill="#2b2e31" stroke="#9aa3a8" stroke-width="1.500"><circle cx="13" cy="33" r="4.500"/><circle cx="23" cy="33" r="4.500"/><circle cx="37" cy="33" r="4.500"/><circle cx="47" cy="33" r="4.500"/></g><path d="M2 39h56" stroke="#8a5a2b" stroke-width="2.500"/>';
  if (deal === 'make') return `<g transform="translate(8 8) scale(2)">${RESOURCES[resource].icon}</g>`;
  if (deal !== 'buy' && deal !== 'sell') return undefined;
  const [got, given] = deal === 'buy' ? [resource, 'gold' as const] : ['gold' as const, resource];
  return `<g transform="translate(25 4) scale(1.7)">${RESOURCES[got].icon}</g><g transform="translate(3 13) scale(.85)">${RESOURCES[given].icon}</g><path d="M20 28c3 7 9 8 13 5l-1-3 8 1-3 8-2-3c-6 4-14 2-17-6z" fill="#ffe9a8" stroke="#4b3a16" stroke-width=".8"/>`;
}
/** The order of the original. */
const ORDER: Resource[] = ['food', 'wood', 'gold', 'stone'];

export const priceOf = (cost: Record<string, number>): string => Object.entries(cost).map(([r, n]) => amount(r as Resource, n)).join('');
export const amount = (r: Resource, n: number | string) =>
  `<span class="amount" title="${RESOURCES[r].name}"><svg viewBox="0 0 20 20" aria-label="${RESOURCES[r].name}">${RESOURCES[r].icon}</svg>${n}</span>`;

export interface HudState {
  /** Health of a selected unit. */
  healthOf(id: number): number;
  /** Citizens without work. */
  idle: number;
  civ: Civ;
  stock: Stock;
  units: Unit[];
  building: SimBuilding | undefined;
  /** The selected gate, or the one under the selected men, and seconds until its pitch is hot again. */
  gate: { id: number; wait: number } | null;
  /** Does the selected shaft hear an enemy tunnel? */
  hears: boolean;
  /** Can a secret passage be dug from the selected castle? */
  digs: boolean;
  /** The selected brewery, and seconds until it has enough for another round. */
  brewery: { wait: number } | null;
  /** For how many seconds the selected one is still merry. */
  merry: number;
  /** The selected unit, if it is only one. */
  single: SimUnit | undefined;
  /** The only one chosen is a monk: what he is doing, how far his sermon is in percent, and seconds until the next. */
  monk: { copies: boolean; done: number | null; wait: number } | null;
  /** The same for a spy; `known`: somebody has seen through him. */
  spy: { known: boolean; done: number | null; wait: number } | null;
  /** How it fights, with all progress; and how the towers do. */
  rule: FighterRule | undefined;
  tower: FighterRule | undefined;
  /** The selected unit or building stands on a hill. */
  high: boolean;
  /** What the selected citizens carry together. */
  carried: Partial<Stock>;
  /** And how much those could carry. */
  room: Partial<Stock>;
  /** Gold for a lot at the selected market. */
  /** What the chosen factory makes. */
  makes: Resource | null;
  /** A station: what a journey brings, 0 without a line, and who waits or rides. */
  rail: { gold: number; aboard: number; gun: boolean } | null;
  prices: Partial<Record<Resource, { buy: number; sell: number }>> | null;
  buildable: BuildingType[];
  placing: BuildingType | null;
  /** Unit types the selected building trains. */
  trainable: string[];
  /** For which kind a flag is being set. */
  flagging: string | null;
  /** What it can research. */
  researchable: string[];
  age: Age;
  /** The way to the next age: how many there are, percent and seconds left of the one that is being researched; `left` null: not begun. */
  ages: { last: Age; percent: number; left: number | null };
  population: { now: number; limit: number };
  /** Orders for soldiers, null when none are selected. */
  orders: { /** Only scouts are chosen. */ scouts?: boolean; /** Only minelayers are chosen. */ layers?: boolean; aiming: boolean; patrol: boolean; hold: boolean; waits?: boolean; forms: { open: boolean; can: Shape[]; now: Shape | null }; scout: boolean; /** Are they out? Null by day. */ torches: boolean | null; /** Seconds the selected hero still has to rest. */ special: { rest: number; aiming: boolean; kind: string } | null } | null;
  /** Can the hero be trained, and if not, for how many seconds? */
  hero: { missing: 'hero' | 'mourning' | null; wait: number };
  /** Nothing costs anything. */
  gifts: boolean;
  /** Another one like the chosen building can be built. */
  copies: boolean;
  /** The chosen people can be put there once more. */
  clones: boolean;
  /** Can the chosen building be set up elsewhere? */
  moves: boolean;
  /** What tearing the selected building down gives back; null if that cannot be. */
  salvage: Partial<Stock> | null;
  /** So many pieces hang together with the chosen one, and are they all chosen? */
  line: { pieces: number; whole: boolean };
  /** Citizens are inside, so the bell calls them back to work. */
  sheltered: boolean;
  /** Bar of favourites; `can`: can be built now. */
  favourites: { item: string; can: boolean; active: boolean }[];
  /** Whom the player has, counted only while the list is open, and the kinds that are selected. */
  muster(): Rank[];
  selected: Set<string>;
  /** Saved groups: whom most of them are, how many, how healthy in percent, and whether just they are selected. */
  groups: { key: number; civ: Civ; kind: string; count: number; health: number; active: boolean }[];
  /** The number under which the selected ones could be saved. */
  newGroup: number | null;
  /** Is there a free place in it? */
  roomForMore: boolean;
  /** Practice ground: what can be put on the map for nothing. */
  practice: Practice | null;
}
/** Pages of the practice ground: on land, on the water and in the air, then what is built, what protects and what is a trap. */
export type Ground = 'units' | 'water' | 'air' | 'buildings' | 'defences' | 'traps' | 'heroes' | 'special' | 'weather';
export interface Practice {
  /** Pages on which this people has nothing at all. */
  empty?: Ground[];
  page: Ground | 'sides' | Page; items: string[]; chosen: string | null;
  /** The flag of whom one puts on the practice ground. */
  flag?: string;
  /** What is written in the search field; then the items are what fits, of all peoples. */
  sought?: string;
  /** Which weather is chosen there, on the page about weather and time. */
  sky?: string;
  /** The practice ground shows one age at a time. */
  eras?: { all: Age[]; now: Age };
  /** A picture for every people. */
  flags?: Record<string, string>;
  /** Creative mode: all pages, and whether the next click takes something away. */
  creative?: { pages: Record<Page, string>; taking: boolean };
}
/** Name of the age, and below it one step for each: full, filling up, or still empty. A click opens the overview. */
export function ageSteps({ civ, age, ages: { last, left } }: Pick<HudState, 'civ' | 'age' | 'ages'>): string {
  const name = ageName(civ, age);
  if (last < 2) return `<span class="age">${name}</span>`;
  const next = age < last ? AGE_NAMES[(age + 1) as Age] : null;
  const hint = !next ? t('Weiter geht es in dieser Partie nicht.') : left === null ? t`Als Nächstes: ${next}. Klick öffnet den Fortschritt.` : t`${next}: noch ${clock(left)}.`;
  const steps = ([1, 2, 3] as const).filter((a) => a <= last).map((a) => `<u class="${a <= age ? 'full' : a === age + 1 && left !== null ? 'now' : ''}"><i></i></u>`).join('');
  return `<button type="button" class="age" data-key-name="F" data-name="${name}" data-hint="${hint}"><span>${name}</span><span class="steps">${steps}</span></button>`;
}

/** Who is inside, one button for each kind: a click lets one out. */
const crewButtons = (civ: Civ, inside: SimUnit[], picture: (civ: Civ, kind: string) => string | undefined): string => `<div class="crew">${[...new Set(inside.map((u) => u.kind))].map((kind) => {
  const n = inside.filter((u) => u.kind === kind).length;
  const name = unitNames(civ, kind)[n === 1 ? 0 : 1];
  return `<button type="button" data-out="${kind}"${markOf(civ, kind)} aria-label="${n} ${name}" data-name="${n} ${name}" data-hint="${t('Klick: einer geht hinaus. Umschalt: alle dieser Art.')}"><img src="${picture(civ, kind) ?? ''}" alt=""><b>${n}</b></button>`;
}).join('')}</div>`;

export type PracticeAction = `seek:${string}` | `page:${Ground}` | 'page:sides' | `era:${Age}` | 'clear' | 'leave' | 'age' | 'take' | `page:${Page}`;
/** Key of the ready-made castle among the items. */
export const CASTLE = 'castle';

const SKY_NAMES: Record<string, string> = {
  'time:day': t('Tag'), 'time:evening': t('Abend'), 'time:night': t('Nacht'), 'time:turn': t('Im Wechsel'),
  'sky:fair': t('Trocken'), 'sky:rain': t('Regen'), 'sky:snow': t('Schneesturm'), 'sky:sand': t('Sandsturm'),
};
const SKY_HINTS: Record<string, string> = {
  'time:night': t('Alle sehen weniger weit, aber Fackeln und Brände von weitem.'),
  'time:turn': t('Tag und Nacht lösen sich ab.'),
  'sky:rain': t('Feuer gehen aus, nasses Pulver lädt langsamer, Pferde sind langsamer.'),
  'sky:snow': t('Alle sehen weniger weit und sind langsamer, ausser Wikinger, Eidgenossen, Schotten und Schweden.'),
  'sky:sand': t('Alle sehen weniger weit und sind langsamer, ausser den Osmanen.'),
};

/** How one puts there what the page shows, on the practice ground and in the creative mode. */
export function howToPut({ page, sought }: Pick<Practice, 'page' | 'sought'>): string {
  if (sought) return t('Treffer aus allen Völkern. Anklicken, dann auf die Karte klicken.');
  if (page === 'weather') return t('Anklicken: Es ändert sich in wenigen Sekunden und gilt auch für die Regeln.');
  if (page === 'sides') return t('Flagge anklicken, dann Truppen und Gebäude dieses Volkes wählen. Jedes Volk kämpft gegen jedes andere.');
  const people = page === 'units' || page === 'water' || page === 'air' || page === 'special' || page === 'people' || page === 'machines';
  const more = people ? t('Umschalt: fünf auf einmal.') : page === 'nature' || page === 'animals' ? t('Ziehen: gleich mehrere.') : page === 'ornaments' || page === 'houses' || page === 'buildings' ? t('Taste R: drehen.') : '';
  const paints = page === 'nature' || page === 'animals';
  return [t('Anklicken, dann auf die Karte klicken.'), more, paints ? t('Rechtsklick beendet.') : people || page === 'heroes' ? t('Danach sind sie ausgewählt.') : ''].filter(Boolean).join(' ');
}

/** Heroes carry a crown in every box, and their hint shows the flag of their people. */
export const markOf = (civ: Civ, kind: string): string => (isHero(kind) ? ` data-hero data-side="${civ}"` : '');

const HIGH_TEXT = `<p><small>${t`Anhöhe: weitere Sicht und Schüsse, +${HIGH.damage - 100} % Schaden nach unten`}</small></p>`;

export type Order = 'form' | 'array' | `form:${Shape | 'none'}` | 'special' | 'fight' | 'patrol' | 'hold' | 'loose' | 'wait' | 'scout' | 'torches' | 'mine' | 'stop';
const ORDERS: Record<Exclude<Order, 'special' | `form:${string}`>, { name: string; key: string; hint: string; icon: string }> = {
  fight: { name: t('Angriff'), key: 'A', hint: t('zum Ziel gehen und unterwegs alle Feinde angreifen. Danach Ziel anklicken, oder Strg + Rechtsklick. Umschalt: Wegpunkt.'), icon: '<path d="M6 32 26 8l5-3-1 6L10 35z" fill="#d9dde0" stroke="#4b4f55"/><path d="M5 27l9 9M4 37l5-5" stroke="#8a5a2b" stroke-width="3.500"/><path d="M32 30h20m-7-7 8 7-8 7" stroke="#ff5a3c" stroke-width="4" fill="none"/>' },
  patrol: { name: t('Patrouille'), key: 'P', hint: t('Ziel anklicken: zwischen hier und dort hin und her gehen, mit Umschalt mehrere Punkte. Eigene Leute oder Gebäude anklicken: bei ihnen bleiben und sie bewachen.'), icon: '<path d="M12 14h30m-8-7 9 7-9 7M48 29H18m8-7-9 7 9 7" stroke="#ffb43c" stroke-width="4" fill="none"/><circle cx="6" cy="14" r="3" fill="#ffb43c"/><circle cx="54" cy="29" r="3" fill="#ffb43c"/>' },
  hold: { name: t('Stellung'), key: 'T', hint: t('Stellung halten: nur angreifen, wer in Reichweite kommt, nicht nachlaufen.'), icon: '<path d="M30 5 46 10c0 13-4 21-16 27C18 31 14 23 14 10z" fill="#7d8791" stroke="#e4c36f" stroke-width="2.500"/><path d="M30 6v30M15 17h30" stroke="#e4c36f" stroke-width="2.500"/>' },
  loose: { name: t('Aggressiv'), key: 'J', hint: t('Feinde in Sicht selbst angreifen und verfolgen.'), icon: '<path d="M12 34 40 6l6-2-2 6-28 28zM48 34 20 6l-6-2 2 6 28 28z" fill="#d9dde0" stroke="#4b4f55"/><path d="M10 28l10 10M50 28 40 38" stroke="#8a5a2b" stroke-width="3.500"/>' },
  wait: { name: t('Abwartend'), key: '', hint: t('Greift nur auf Befehl an, auch wenn ein Feind daneben steht. Wehrt sich, wenn er getroffen wird.'), icon: '<circle cx="30" cy="21" r="16" fill="#7d8791" stroke="#e4c36f" stroke-width="2.500"/><path d="M24 13v16M36 13v16" stroke="#f3ecd0" stroke-width="5"/>' },
  form: { name: t('Formation'), key: 'M', hint: t('Zusammenstehen: zeigt, welche Formationen die Gewählten können.'), icon: '<g fill="#c9d1d8" stroke="#4b4f55"><circle cx="30" cy="8" r="5"/><circle cx="21" cy="20" r="5"/><circle cx="39" cy="20" r="5"/><circle cx="12" cy="32" r="5"/><circle cx="30" cy="32" r="5"/><circle cx="48" cy="32" r="5"/></g>' },
  array: { name: t('Aufstellung'), key: '', hint: t('Festlegen, wer vorne, in der Mitte, hinten und an den Flanken steht. Mehrere lassen sich speichern.'), icon: '<g fill="#c9d1d8" stroke="#4b4f55"><rect x="17" y="7" width="26" height="6"/></g><g fill="#d8a94a" stroke="#6d4c2c"><rect x="17" y="18" width="26" height="5"/><rect x="21" y="28" width="18" height="5"/></g><g fill="#b5522f" stroke="#5a2a18"><rect x="5" y="9" width="7" height="15"/><rect x="48" y="9" width="7" height="15"/></g>' },
  scout: { name: t('Erkunden'), key: 'I', hint: t('selbständig die unbekannten Gebiete absuchen, Angreifern ausweichen und danach zurückkommen.'), icon: '<circle cx="30" cy="21" r="18.500" fill="#b98a3c" stroke="#5b3b18" stroke-width="1.500"/><circle cx="30" cy="21" r="14.500" fill="#f1e6c8" stroke="#6b4a20"/><path d="M30 8.500v3.500M30 30v3.500M17.500 21h3.500M39 21h3.500" stroke="#5b3b18" stroke-width="1.600"/><path d="M37.500 10.500 32.800 22.600 27.200 19.400z" fill="#c23a24"/><path d="M22.500 31.500 32.800 22.600 27.200 19.400z" fill="#4a4f58"/><circle cx="30" cy="21" r="1.800" fill="#d9ae52" stroke="#5b3b18" stroke-width=".7"/>' },
  torches: { name: t('Ohne Fackeln'), key: 'N', hint: t('Fackeln löschen und sich anschleichen: Der Gegner sieht Euch nicht mehr von weitem, Ihr seht aber auch weniger. Nochmals: wieder anzünden.'), icon: '<path d="M27 18h7l-2 19h-3z" fill="#a8763a" stroke="#5b3b18"/><path d="M30 3c5 5 7 8 5 12-1 3-9 3-10 0-1-4 3-6 5-12z" fill="#ffb43c" stroke="#c2571b"/><path d="M13 34 47 6" stroke="#ff5a3c" stroke-width="4"/>' },
  mine: { name: t('Mine legen'), key: 'X', hint: t`${MINE.gold} Gold: legt hier eine Seemine. Der Gegner sieht sie nicht, ausser mit einem eigenen Minenleger.`, icon: '<g stroke="#8b9298" stroke-width="3.500"><path d="M30 4v30M15 19h30M19.500 8.500l21 21M40.500 8.500l-21 21"/></g><circle cx="30" cy="19" r="10.500" fill="#3b4146" stroke="#8b9298" stroke-width="1.500"/><path d="M6 36q6-5 12 0t12 0 12 0 12 0" stroke="#5fa3d8" stroke-width="3" fill="none"/>' },
  stop: { name: t('Halt'), key: '', hint: t('Alle Befehle und Wegpunkte vergessen.'), icon: '<path d="M23 5h14l10 10v12L37 37H23L13 27V15z" fill="#a83224" stroke="#e8cfa4" stroke-width="2.500"/><path d="M22 21h16" stroke="#fff3da" stroke-width="5"/>' },
};

const less = (n: number) => `${100 - n} % weniger`;
const more = (n: number) => `${n - 100} % mehr`;
const SHIELD_ICON = (x: number, y: number) => `<g><circle cx="${x}" cy="${y}" r="7.500" fill="#a83224" stroke="#6d4c2c" stroke-width="2"/><path d="M${x} ${y - 6}V${y + 6}M${x - 6} ${y}H${x + 6}" stroke="#e9dfc4" stroke-width="2.500"/><circle cx="${x}" cy="${y}" r="2.200" fill="#c9d1d8"/></g>`;
const dots = (spots: number[][], r = 3.6) => `<g fill="#c9d1d8" stroke="#4b4f55">${spots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
export const FORMATIONS: Record<Shape, { name: string; good: string; bad: string; icon: string }> = {
  wall: { name: t('Schildwall'), good: t`Von vorne ${less(FORMS.wall.shots)} Schaden von Pfeilen und ${less(FORMS.wall.blows)} von Hieben.`, bad: t`Halb so schnell, läuft niemandem nach und schlägt ${less(FORMS.wall.attack)} hart zu. Von der Seite, von hinten und von Steinen nimmt er mehr Schaden.`, icon: [48, 36, 24, 12].map((x) => SHIELD_ICON(x, 21)).join('') },
  hedge: { name: t('Igel'), good: t`Spiesse oder Bajonette nach allen Seiten, Schützen in der Mitte: ${less(FORMS.hedge.riders)} Schaden von Reitern und ${more(FORMS.hedge.back)} gegen sie.`, bad: t`Kommt kaum vom Fleck. Pfeile und Kugeln schaden ${more(FORMS.hedge.shots)}, Steine und Kanonen ${more(FORMS.hedge.stones)}.`, icon: '<path d="M30 11V2M30 31v9M20 21H8M40 21h12M22 13l-8-8M38 13l8-8M22 29l-8 8M38 29l8 8" stroke="#d9b36a" stroke-width="2.500"/><rect x="21" y="12" width="18" height="18" rx="2" fill="none" stroke="#c9d1d8" stroke-width="5" stroke-dasharray="5 1.500"/>' },
  wedge: { name: t('Keil'), good: t`Nach einem Anlauf macht der erste Hieb ${more(FORMS.wedge.first)} Schaden und geht durch jeden Schildwall.`, bad: t`Pfeile und Kugeln schaden ${more(FORMS.wedge.shots)}. Gegen einen Igel hilft er nicht.`, icon: dots([[30, 7], [22, 18], [38, 18], [14, 29], [30, 29], [46, 29]]) },
  loose: { name: t('Lockere Ordnung'), good: t`Mit viel Abstand: ${less(FORMS.loose.stones)} Schaden von Steinen und Kanonen, ${less(FORMS.loose.shots)} von Pfeilen und Kugeln.`, bad: t`Im Nahkampf ${more(FORMS.loose.blows)} Schaden, weil jeder für sich steht.`, icon: dots([[10, 9], [30, 9], [50, 9], [20, 21], [40, 21], [10, 33], [30, 33], [50, 33]], 3) },
};
const SHAPE_ORDERS: Record<string, { name: string; key: string; hint: string; icon: string }> = {
  ...Object.fromEntries(SHAPES.map((shape) => [`form:${shape}`, { name: FORMATIONS[shape].name, key: '', hint: `${FORMATIONS[shape].good} ${FORMATIONS[shape].bad}`, icon: FORMATIONS[shape].icon }])),
  'form:none': { name: t('Auflösen'), key: '', hint: t('Wieder wie gewohnt, jeder für sich.'), icon: '<path d="M18 9l24 24M42 9 18 33" stroke="#e8cfa4" stroke-width="5"/>' },
};

interface Button { key: string; name: string; cost: Partial<Stock>; hint: string; active: boolean; count: number | string; seconds?: number; /** Cannot be used now, whatever it costs. */ blocked?: boolean }

const PERSON = t('<svg viewBox="0 0 20 20" aria-label="Bevölkerung"><circle cx="10" cy="6" r="3.6" fill="#e8cfa4" stroke="#6b5233"/><path d="M3 18c0-5 3-7 7-7s7 2 7 7z" fill="#b9a077" stroke="#6b5233"/></svg>');

/** Bottom bar in the arrangement of the original: selection on the left, commands beside it, stores in the middle above. */
/** Pages of the build panel. */
const GROUPS: Record<string, BuildingType[]> = {
  [t('Dorf')]: ['house', 'settlement', 'farm', 'mill', 'town_center', 'temple', 'market', 'brewery', 'dock', 'lighthouse', 'bridge', 'school', 'factory', 'station', 'airfield', 'wonder'],
  [t('Militär')]: ['barracks', 'stable', 'siege_workshop', 'smithy'],
  [t('Mauern')]: ['palisade', 'wicket', 'rampart', 'wall', 'postern', 'gate', 'tower', 'towngate', 'moat', 'drawbridge', 'keep', 'fort'],
  [t('Belagerung')]: ['stakes', 'caltrops', 'wire', 'pit', 'sap', 'trench', 'fireball', 'powder', 'petard'],
};

/** Type of what is dragged from the panel to the favourites; nothing else can be dropped there. */
const DRAGGED = 'application/x-rts-item';
/** What is being dragged out of a panel: does the same as a click on it. */
export const carried: { start: (() => void) | null } = { start: null };

/** What stands at the choice from how many enemies on a trap goes off, and what is said once it is on watch. */
const TRIPS: Record<Tripped, [string, string]> = {
  fireball: [t('Rollt von selbst ab so vielen Feinden:'), t('Ein Wächter hält Ausschau. Er wartet, solange eigene Leute im Weg stehen.')],
  powder: [t('Zündet von selbst ab so vielen Feinden:'), t('Zählt Feinde in der Reichweite der Explosion. Wartet, solange eigene Leute dort stehen.')],
  trench: [t('Zündet von selbst ab so vielen Feinden:'), t('Zählt Feinde im ganzen Graben. Wartet, solange eigene Leute darin stehen. Im Regen brennt er nicht.')],
};

export class Hud {
  private readonly shown = new Map<string, string>();
  private toastTimer = 0;
  private group = t('Dorf');
  private stock: Stock = { food: 0, wood: 0, gold: 0, stone: 0 };
  /** The building whose button to tear it down has been pressed once. */
  private asked: number | null = null;
  readonly hint = new Hint((cost) => Object.entries(cost).map(([r, n]) => `<span${this.stock[r as Resource] < n ? ' class="lacking"' : ''}>${amount(r as Resource, n)}</span>`).join(''), (civ) => ({ flag: this.on.flagOf(civ as Civ), name: CIV_NAMES[civ as Civ] }));

  constructor(
    private readonly portraits: Map<string, string>,
    private readonly on: {
      build(type: BuildingType): void;
      train(kind: string, count: number): void;
      untrain(kind: string): void;
      /** The selected building goes. */
      tearDown(): void;
      flagOf(civ: Civ): string;
      /** Chooses the whole line instead of one piece, or the other way round. */
      wholeLine(): void;
      /** The flag on the button of a kind: set one, or with `remove` take it away. */
      flag(kind: string, remove: boolean): void;
      make(resource: Resource): void;
      railgun(): void;
      barter(deal: 'buy' | 'sell', resource: Resource): void;
      cancel(building: number): void; leave(building: number, kind?: string, all?: boolean): void; bell(): void; copy(): void; move(): void;
      /** Fuse of a keg. */
      light(building: number): void;
      /** A round at this brewery. */
      serve(building: number): void;
      hoist(building: number, up: boolean): void;
      trip(building: number, many: number): void;
      counter(building: number): void;
      /** Digs a secret passage, or sends the garrison through it. */
      passage(building: number, go: boolean): void;
      /** Boiling pitch from this gate. */
      pour(building: number): void;
      order(order: Order): void;
      /** Opens the reference book on this page. */
      lookUp(page: string): void;
      practice(action: PracticeAction): void;
      put(item: string): void;
      /** Into the bar of favourites, on this place or at the end. */
      favour(item: string, place?: number): void;
      unfavour(item: string): void;
      /** Clicked in the bar. */
      useFavourite(item: string): void;
      /** Selects a saved group, saves the selected ones, or forgets a group. */
      group(key: number, what: 'select' | 'save' | 'remove', time: number): void;
      /** All of this kind. */
      rank(kind: string, more: boolean, time: number): void;
      /** Of the selection only this kind. */
      only(civ: string, kind: string): void;
      /** The next citizen without work, or all of them. */
      idle(all: boolean): void;
    },
  ) {
    document.getElementById('hud')!.addEventListener('contextmenu', (e) => e.preventDefault());
    listenToButtons(document.getElementById('hud')!);
    const idle = document.getElementById('idle')!;
    idle.addEventListener('click', (e) => { idle.blur(); this.on.idle(e.shiftKey); });
    const stock = document.getElementById('stock')!;
    stock.addEventListener('click', (e) => { if ((e.target as Element).closest('.people')) this.muster(); });
    for (const bar of [stock, document.getElementById('roster')!]) listenToButtons(bar);
  }

  lost(owner: Civ, type: BuildingType): void {
    this.say(t`${buildingName(type, owner)} zerstört (${CIV_NAMES[owner]}).`);
  }

  /** `wait`: seconds until the next one; `sacrificed`: Winkelried has opened a gap. */
  heroFell(owner: Civ, own: boolean, wait: number, sacrificed: boolean, kind = 'hero'): void {
    const what = sacrificed ? t`${heroName(owner, kind)} öffnet eine Gasse und fällt!` : t`${heroName(owner, kind)} ist gefallen.`;
    this.say(`${what}${own ? t` In ${wait} Sekunden kannst Du ${(owner === 'france' && kind === 'hero') || kind === 'royaume' ? t('sie') : t('ihn')} neu ausbilden.` : ''}`, 4000);
  }

  explored(hurt: boolean): void {
    this.say(hurt ? t('Kundschafter verletzt, er kehrt um.') : t('Erkundung beendet.'));
  }

  /** Somebody else has reached a new age. */
  ageNews(owner: Civ, age: Age): string {
    return owner === 'swiss' ? t`Die Eidgenossen erreichen das ${AGE_NAMES[age]}` : t`${CIV_NAMES[owner]} erreicht das ${AGE_NAMES[age]}`;
  }

  /** A side has reached a new age. */
  advanced(owner: Civ, age: Age, own: boolean, kind: string): void {
    if (!RESEARCH[kind]?.age) {
      if (own) this.say(`${TECHS[kind]!.name}: ${TECHS[kind]!.hint}`, 4000);
      return;
    }
    this.say(own ? t`Das ${AGE_NAMES[age]} beginnt!${heroKind(owner, age) !== 'hero' ? t` Von nun an führt ${heroName(owner, heroKind(owner, age))} Dein Heer.` : ''}` : `${this.ageNews(owner, age)}.`, 4000);
  }

  /** "Bogenschützen", or the name of a hero. */
  troopName(civ: Civ, kind: string): string {
    return unitNames(civ, kind)[1];
  }

  unitName(civ: Civ, kind: string): string {
    return unitNames(civ, kind)[0];
  }

  buildingName(type: BuildingType, civ = ''): string {
    return buildingName(type, civ);
  }

  refused(reason: Refusal): void {
    this.say(REFUSALS[reason]);
  }

  say(text: string, ms = 1800): void {
    const toast = document.getElementById('toast')!;
    toast.textContent = forFingers(text);
    // over the buttons of the panel, not on them
    const panel = document.getElementById('panel')!.getBoundingClientRect();
    toast.style.bottom = panel.height > 170 && panel.right > innerWidth / 2 ? `${Math.round(innerHeight - panel.top + 46)}px` : '';
    toast.classList.add('on');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => toast.classList.remove('on'), ms);
  }

  update(state: HudState): void {
    this.stock = state.gifts ? { food: Infinity, wood: Infinity, gold: Infinity, stone: Infinity } : state.stock;
    this.html('stock', `<b>${CIV_NAMES[state.civ]}</b>${ageSteps(state)}${ORDER.map((r) => amount(r, state.gifts ? '∞' : state.stock[r])).join('')}`
      + `<button class="amount people" aria-expanded="${this.mustered}" data-name="${t('Truppenübersicht')}" data-key-name="Y" data-hint="${t('Bevölkerung und Limit. Klick zeigt, wie viele Du wovon hast.')}">${PERSON}${state.population.now}${state.population.limit < POPULATION_FREE ? `/${state.population.limit}` : ''}</button>`);
    document.getElementById('stock')!.querySelector<HTMLElement>('.now i')?.style.setProperty('width', `${state.ages.percent}%`);
    this.selection(state);
    this.commands(state);
    this.favourites(state);
    this.groups(state);
    this.roster(state);
    this.idle(state);
    document.getElementById('panel')!.hidden = !['selection', 'commands'].some((id) => this.shown.get(id));
    this.hint.refresh();
  }

  private idle({ civ, idle, practice }: HudState): void {
    const button = document.getElementById('idle')!;
    button.hidden = !idle || practice !== null;
    if (this.html('idle', `<img src="${this.portraits.get(`${civ}|citizen`) ?? ''}" alt=""><b>${idle}</b> ${t('untätig')}`)) {
      Object.assign(button.dataset, { name: t('Untätige Bürger'), keyName: 'Tab', hint: t('Wählt den nächsten Bürger ohne Arbeit. Umschalt: alle.') });
    }
  }

  /** Is the list of all troops open? */
  private mustered = false;
  muster(): void {
    this.mustered = !this.mustered;
  }
  private roster({ civ, muster, selected }: HudState): void {
    const bar = document.getElementById('roster')!;
    bar.hidden = !this.mustered;
    if (!this.mustered) return;
    const ranks = muster();
    const changed = this.html('roster', ranks.map(({ kind, ids, inside }) => {
      const name = unitNames(civ, kind)[ids.length + inside === 1 ? 0 : 1];
      return `<button${markOf(civ, kind)} data-name="${ids.length + inside} ${name}" data-hint="${inside ? t`${inside} davon in Gebäuden oder auf Schiffen. ` : ''}${ids.length ? t('Klick wählt alle aus, zweimal springt hin. Umschalt: dazunehmen.') : ''}"><img src="${this.portraits.get(`${civ}|${kind}`) ?? ''}" alt=""><b>${ids.length + inside}</b><i><u></u></i></button>`;
    }).join('') || t('<span>Niemand mehr da</span>'));
    bar.querySelectorAll('button').forEach((element, i) => {
      const { kind, health, ids } = ranks[i]!;
      const line = element.querySelector('u')!;
      line.style.width = `${health}%`;
      line.className = health < 35 ? 'bad' : health < 70 ? 'low' : '';
      element.classList.toggle('active', ids.length > 0 && selected.has(kind));
      if (changed) element.addEventListener('click', (e) => { element.blur(); this.on.rank(kind, e.shiftKey, e.timeStamp); });
    });
  }

  private groups({ groups, newGroup }: HudState): void {
    const bar = document.getElementById('groups')!;
    const changed = this.html('groups', groups.map(({ key, civ, kind, count }) =>
      `<button aria-label="${t`Gruppe ${key}`}" data-group="${key}"${markOf(civ, kind)} data-name="${t`Gruppe ${key}`}" data-key-name="${key}" data-hint="${t('Klick wählt sie aus, zweimal springt hin. Rechtsklick: Gruppe auflösen.')}"><b>${key}</b><img src="${this.portraits.get(`${civ}|${kind}`) ?? ''}" alt="" draggable="false"><span>${count}</span><i></i></button>`).join('')
      + (newGroup === null ? '' : `<button class="free" data-group="${newGroup}" data-name="${t`Gruppe ${newGroup} bilden`}" data-key-name="${t`Strg + ${newGroup}`}" data-hint="${t('Merkt sich die ausgewählten Einheiten als Gruppe.')}">${t('+ Gruppe')}</button>`));
    const buttons = [...bar.querySelectorAll<HTMLElement>('button')];
    buttons.forEach((element, i) => {
      const group = groups[i];
      element.classList.toggle('active', group?.active ?? false);
      const health = element.querySelector('i');
      if (group && health) health.style.width = `${group.health}%`;
      if (!changed) return;
      const key = Number(element.dataset.group);
      element.addEventListener('click', (e) => { element.blur(); this.on.group(key, group ? 'select' : 'save', e.timeStamp); });
      element.addEventListener('contextmenu', (e) => { e.preventDefault(); if (group) this.on.group(key, 'remove', e.timeStamp); });
    });
  }

  private nameOf(civ: Civ, key: string): string {
    return key === CASTLE ? t('Ganze Burg') : creativeName(key) ?? (UNIT_NAMES[key] || isHero(key) ? unitNames(civ, key)[0] : BUILDING_NAMES[key as BuildingType] ? buildingName(key as BuildingType, civ) : '');
  }

  /** The search field of the practice ground stays the same element, so that one can go on writing. */
  private seeking(practice: Practice | null): void {
    const field = document.getElementById('seek') as HTMLInputElement;
    field.hidden = !practice || !!practice.creative || (!practice.sought && (practice.page === 'sides' || practice.page === 'weather'));
    if (document.activeElement !== field && field.value !== (practice?.sought ?? '')) field.value = practice?.sought ?? '';
    if (field.dataset.ready) return;
    field.dataset.ready = 'yes';
    field.placeholder = t('Suchen in allen Völkern');
    field.setAttribute('aria-label', field.placeholder);
    field.addEventListener('input', () => this.on.practice(`seek:${field.value}`));
    field.addEventListener('keydown', (e) => {
      e.stopPropagation(); // these letters are no orders
      if (e.key === 'Escape') { e.preventDefault(); field.value = ''; this.on.practice('seek:'); field.blur(); }
      if (e.key === 'Enter') { field.blur(); document.querySelector<HTMLElement>('#commands .kinds button')?.click(); }
    });
  }

  /** Attributes for the hint. */
  private costs({ civ, gifts }: HudState, item: string): string {
    const rule = gifts ? undefined : BUILDINGS[civ][item as BuildingType];
    return rule ? ` data-cost='${JSON.stringify(rule.cost)}' data-seconds="${rule.seconds}"` : '';
  }

  /** Name and picture, as in the bar of favourites. */
  looksOf(civ: Civ, item: string, age: Age): { name: string; picture: string } {
    return { name: this.nameOf(civ, item), picture: lookOf(this.portraits, `${civ}|${item === CASTLE ? 'tower' : item}`, age) ?? '' };
  }

  private favourites(state: HudState): void {
    const { civ, age, favourites, roomForMore } = state;
    const bar = document.getElementById('favourites')!;
    const changed = this.html('favourites', favourites.map(({ item }, i) => {
      const { name, picture } = this.looksOf(civ, item, age);
      return `<button draggable="true"${markOf(civ, item)} aria-label="${name}" data-name="${name}" data-key-name="B ${i + 1}"${this.costs(state, item)} data-hint="${t('Klick baut. Ziehen: verschieben. Rechtsklick: aus der Leiste nehmen.')}"><img src="${picture}" alt="" draggable="false"><b>${i + 1}</b></button>`;
    }).join('') + (roomForMore ? t('<button class="free" aria-label="Freier Platz" data-name="Freier Platz" data-hint="Platz für einen Favoriten: Gebäude aus der Bauleiste hierher ziehen oder dort mit der rechten Maustaste anklicken.">+</button>') : ''));
    const buttons = [...bar.querySelectorAll('button')];
    buttons.forEach((element, i) => {
      const favourite = favourites[i];
      element.classList.toggle('active', favourite?.active ?? false);
      element.classList.toggle('poor', favourite ? !favourite.can : false);
      if (!changed) return;
      element.addEventListener('dragover', (e) => { e.preventDefault(); element.classList.add('over'); });
      element.addEventListener('dragleave', () => element.classList.remove('over'));
      element.addEventListener('drop', (e) => {
        e.preventDefault();
        element.classList.remove('over');
        const item = e.dataTransfer?.getData(DRAGGED);
        if (item) this.on.favour(item, i);
      });
      element.addEventListener('contextmenu', (e) => { e.preventDefault(); if (favourite) this.on.unfavour(favourite.item); });
      if (!favourite) return;
      element.addEventListener('dragstart', (e) => { e.dataTransfer?.setData(DRAGGED, favourite.item); carried.start = () => this.on.useFavourite(favourite.item); });
      element.addEventListener('click', () => { element.blur(); this.on.useFavourite(favourite.item); });
    });
  }

  /** Shows the numbers of the favourites, while the next key chooses one. */
  asking(on: boolean): void {
    document.getElementById('favourites')!.classList.toggle('asking', on);
  }

  private selection({ civ, units, building, gate, single, high, carried, room, practice, age, healthOf: healthOfUnit, rule, tower, sheltered, copies, clones, moves, salvage, line, brewery, merry, monk, spy, rail, hears, digs }: HudState): void {
    const loads = ORDER.filter((r) => carried[r]).map((r) => amount(r, `${RESOURCES[r].name} ${carried[r]}/${room[r]}`)).join(' ');
    let html = '';
    let pictures = '';
    const picture = (side: string, key: string) => lookOf(this.portraits, `${side}|${key}`, age);
    const tiles = tilesOf(units.map((u) => ({ id: u.id, civ: u.civ, kind: u.kind, health: healthOfUnit(u.id), full: FIGHTERS[u.civ as Civ][u.kind]!.health })));
    if (practice?.creative) {
      const { pages, taking } = practice.creative;
      const tab = (action: PracticeAction, name: string, on: boolean) => `<button data-do="${action}" aria-pressed="${on}">${name}</button>`;
      html = `<div class="tabs">${(Object.entries(pages) as [Page, string][]).map(([key, name]) => tab(`page:${key}`, name, !taking && practice.page === key)).join('')}`
        + `${LAST_AGE[civ] > 1 ? tab('age', { 1: t('Mittelalter'), 2: t('Schiesspulver'), 3: t('Revolutionen'), 4: t('Industrie') }[age], age > 1) : ''}${tab('take', t('Wegnehmen'), taking)}</div>`;
    } else if (practice) {
      const page = (key: Ground, name: string) => `<button data-do="page:${key}" aria-pressed="${practice.page === key}"${practice.empty?.includes(key) ? ` disabled title="${t('Hat dieses Volk nicht.')}"` : ''}>${name}</button>`;
      // one button for the people: it names whom one puts there, and leads to all the others
      html = `<h2>${t('Übungsplatz')}</h2><button class="people" data-do="page:sides" aria-pressed="${practice.page === 'sides'}"><img src="${practice.flag}" alt=""><span><b>${CIV_NAMES[civ]}</b><small>${t('Volk wechseln')}</small></span></button>`
        + `<div class="three">${page('units', t('Truppen'))}${page('water', t('Wasser'))}${page('air', t('Luft'))}${page('buildings', t('Gebäude'))}${page('defences', t('Mauern'))}${page('traps', t('Fallen'))}${page('heroes', t('Helden'))}${page('special', t('Besondere'))}${page('weather', t('Wetter'))}</div>`
        + `<div class="foot"><button data-do="clear">${t('Alles räumen')}</button><button data-do="leave">${t('Verlassen')}</button></div>`;
    }
    if (units.length) {
      pictures = tiles.map(({ civ: side, kind, count }) => {
        const she = single !== undefined && isWoman(kind, single.id);
        const [one, many] = she ? [t('Bürgerin'), ''] : unitNames(side, kind);
        const name = count === 1 ? one : many;
        return `<button class="tile"${markOf(side as Civ, kind)}${pageOf(side as Civ, kind)} data-only="${side}|${kind}" data-name="${count === 1 ? '' : `${count} `}${name}" data-hint="${tiles.length > 1 ? t('Klick: nur diese auswählen.') : t('Ausgewählt.')}"><img src="${picture(side, she ? 'woman' : kind) ?? ''}" alt=""><b>${count > 1 ? count : ''}</b>${name}<i><u></u></i></button>`;
      }).join('');
      html = loads;
      if (single) {
        const { health, attack, armour } = rule ?? FIGHTERS[single.owner][single.kind]!;
        const sails = single.kind === 'transport';
        html += `<p>${t('Leben')} <span id="health"></span>/${health}`;
        if (!sails) html += `<br>${t`Angriff ${attack}`}<br>${t`Rüstung ${armour.sword}/${armour.arrow}/${armour.lance}/${armour.gun}`}`
          + t(' <small title="gegen Schwert, Pfeil, Lanze und Kugel">(S/P/L/K)</small></p>');
        else {
          html += `<br>${t`An Bord: ${crewText(single.owner, single.aboard ?? []) || t('niemand')}`}<br><small>${single.aboard?.length ? t('Rechtsklick aufs Land: aussteigen') : t('Truppen wählen, Rechtsklick aufs Schiff: einsteigen')}</small></p>`;
          if (single.owner === civ && single.aboard?.length) html += crewButtons(single.owner, single.aboard, picture);
        }
        if (isBoat(single.kind) && single.health < health) html += t('<p><small>Heilt langsam neben dem eigenen Dock: Rechtsklick aufs Dock</small></p>');
        if (single.kind === 'vasa') {
          const lean = Math.round((single.heel ?? 0) / (HEEL.over / 10)) * 10;
          html += `<p>${t`Schieflage ${lean} %`}<br><small>${lean >= 60 ? t('<b>Feuer einstellen, sonst kentert sie!</b>') : t('Jede Breitseite legt sie schiefer')}</small></p>`;
        }
        if (single.split) html += `<p><small><b>${t('Das Rohr ist geplatzt!')}</b> ${single.owner === civ ? t`Bürger wählen, Rechtsklick auf die Kanone: flicken (${BURST.gold} Gold)` : ''}</small></p>`;
        if (spy) html += `<p><small>${spy.known ? t('Erkannt! Schnell weg von den Wachen') : spy.done !== null ? t`Am Werk: ${spy.done} %` : t`Unerkannt. ${spy.wait ? t`Hält sich noch ${spy.wait} s zurück` : t('Rechtsklick auf Gebäude, Tor oder Baum')}`}</small></p>`;
        if (monk) html += `<p><small>${monk.done !== null ? t`Redet ihm zu: ${monk.done} %` : `${monk.copies ? t`Schreibt Bücher ab: Forschung ${MONK.copies.each} % schneller. ` : ''}${monk.wait ? t`Sammelt sich, bekehrt wieder in ${monk.wait} s` : t('Rechtsklick auf einen Gegner: bekehren')}`}</small></p>`;
        if (isHero(single.kind)) html += `<p><small>${heroInfo(single.owner, single.kind).short}</small></p>`;
        if (merry) html += `<p><small>${t`Frohen Mutes, noch ${merry} s`}</small></p>`;
        if (single.post) html += t('<p><small>Auf der Mauer: weiter, gedeckt</small></p>');
        else if (high) html += HIGH_TEXT;
      }
      if (clones) html += t('<button id="copy" title="Taste C">Kopieren (C)</button>');
    } else if (building) {
      const manned = building.owner === civ && !!building.aboard?.length;
      const image = picture(building.owner, building.type);
      if (image) pictures = `<div class="tile"><img src="${image}" alt=""><i><u></u></i></div>`;
      html = `<h2>${buildingName(building.type, building.owner)}${manned && building.type !== 'town_center' ? t(' <button id="getout" title="Taste U">Alle hinaus</button>') : ''}</h2><p>${CIV_NAMES[building.owner]} · ${building.crew ? t('Geplant') : `${t('Leben')} <span id="health"></span>/${healthOfType(building.owner, building.type)}`}</p>`;
      if (building.type === 'wonder') html += `<p>${WONDERS[building.owner].words}${building.done ? '' : t(' Wirkt, sobald es fertig ist.')}</p>`;
      if (isTower(building.type)) html += `<p>${t`Angriff ${(tower ?? TOWERS[building.owner]).attack} · Reichweite ${TOWERS[building.owner].range}`}</p>${high ? HIGH_TEXT : ''}`;
      if (building.type === 'fort') html += `<p>${t`Angriff ${FORT.attack} · Reichweite ${String(FORT.range).replace('.', ',')}`}</p>`;
      if (building.type === 'keep') html += `<p>${t`Angriff ${KEEP.attack} · Reichweite ${String(KEEP.range).replace('.', ',')}`}</p>`;
      if (rail) html += rail.gold ? `<p>${t`Jede Fahrt bringt ${rail.gold} Gold.`}${rail.aboard ? ` ${t`Reisende ${rail.aboard}/${RAIL.room}`}` : ''}${rail.gun ? ` ${t('Der Zug führt ein Geschütz mit.')}` : ''}</p><p><small>${t('Truppen wählen, Rechtsklick auf den Bahnhof: mit dem nächsten Zug fahren')}</small></p>`
        : `<p><small>${t`Noch keine Strecke. Baue einen zweiten Bahnhof, mindestens ${RAIL.least / SCALE} Felder entfernt und mit freiem Weg dazwischen.`}</small></p>`;
      if ((isTower(building.type) || isFortress(building.type)) && building.done && building.owner === civ) {
        const inside = building.aboard ?? [];
        html += inside.length ? `<p>${t`Besatzung ${inside.length}/${roomOf(building.type)}`}</p>` : `<p><small>${t`Truppen wählen, Rechtsklick auf ${building.type === 'fort' ? t('die Festung') : building.type === 'keep' ? t('die Burg') : t('den Turm')}: besetzen`}</small></p>`;
      }
      if (manned) {
        html += crewButtons(building.owner, building.aboard!, picture);
      }
      const way = building.passage;
      if (building.done && building.owner === civ && way) {
        html += way.gone < way.long ? `<p>${t`Geheimgang: ${Math.floor((10 * way.gone) / way.long) * 10} %`}</p>`
          : way.due ? `<p>${t('Die Besatzung ist im Geheimgang unterwegs.')}</p>`
          : building.aboard?.length ? `<button id="through" title="${t('So viele, wie dort Platz finden')}">${t('Durch den Geheimgang schicken')}</button>` : `<p><small>${t('Ein Geheimgang führt zur anderen Burg.')}</small></p>`;
      } else if (digs) html += `<button id="passage" title="${t('Danach gelangt die Besatzung unter der Erde von einer Burg in die andere')}">${t('Geheimgang zur nächsten Burg')} ${priceOf(PASSAGE.cost)}</button>`;
      if (building.type === 'town_center' && building.done && building.owner === civ) {
        const inside = building.aboard?.length ?? 0;
        html += `<button id="bell">${sheltered ? t('Zurück an die Arbeit') : t('Bürger in Sicherheit')} (G)</button>${inside ? `<p>${t`Im Schutz: ${inside}/${SHELTER.room} Bürger, sie schiessen aus den Fenstern`}</p>` : ''}`;
      }
      if (ON_WALL[building.type] && building.done && building.owner === civ) html += t('<p><small>Nur Schützen wählen, Rechtsklick hierauf: hinaufsteigen</small></p>');
      if (building.blaze && building.owner === civ) html += t('<p><b>Es brennt!</b> <small>Löschen: Bürger wählen, Rechtsklick. Wer nichts zu tun hat, kommt von selbst.</small></p>');
      else if (building.done && building.damage > 0 && building.owner === civ) html += t('<p><small>Reparieren: Bürger wählen, Rechtsklick</small></p>');
      if (building.type === 'pit') html += `<p><small>${!building.done ? t('Offen: Bürger decken sie wieder zu') : building.spotted ? t('Vom Gegner entdeckt') : t('Versteckt unter Zweigen')}</small></p>`;
      if (building.type === 'drawbridge' && building.done && building.owner === civ) html += `<button id="hoist" title="${building.raised ? t('Danach geht sie wieder von selbst für Deine Leute auf und zu') : t('Dann kommt niemand mehr hinüber, auch Deine Leute nicht')}">${building.raised ? t('Wieder herunterlassen') : t('Oben halten')}</button>`;
      if (building.type === 'fireball' && building.done) html += t('<p><small>Rechtsklick auf die Karte: Dorthin rollt sie los. Der rote Pfeil zeigt, wie weit.</small></p>');
      if (isTripped(building.type) && building.done && building.owner === civ && !building.burning && !building.fuse) {
        const [name, watch] = TRIPS[building.type];
        html += `<div id="trip"><span>${name}</span><div>${[0, ...TRIP.choices].map((many) => `<button data-trip="${many}" aria-pressed="${(building.trip ?? 0) === many}">${many || t('nie')}</button>`).join('')}</div>${building.trip ? `<small>${watch}</small>` : ''}</div>`;
      }
      if (building.type === 'sap' && building.done && building.owner === civ) {
        const { dig } = building;
        const blow = age > 1;
        html += !dig && hears ? `<p><b>${t('Es gräbt jemand!')}</b></p><button id="counter" title="${t('Deine Mineure lauern den fremden auf und bringen ihren Tunnel zum Einsturz')}">${t('Gegentunnel graben')}</button>`
          : !dig ? t('<p><small>Rechtsklick auf eine feindliche Mauer oder Burg: dorthin graben. Hinter der eigenen Mauer: horchen</small></p>')
          : dig.meets ? `<p>${dig.gone < dig.long ? t`Gegentunnel: ${Math.floor((10 * dig.gone) / dig.long) * 10} %` : t('Die Mineure lauern im Gegentunnel.')}</p>`
          : dig.lit ? `<p>${t`${blow ? t('Die Lunte brennt!') : t('Die Stützen brennen!')} Weg von der Mauer!`}</p>`
          : dig.gone < dig.long ? `<p>${t`Die Mineure graben: ${Math.floor((10 * dig.gone) / dig.long) * 10} %`}</p>`
          : `<button id="light">${t`${blow ? t('Sprengen') : t('Stützen anzünden')} (${SAP.wait} Sekunden)`}</button>`;
      }
      if (isExplosive(building.type) && building.done && building.owner === civ) html += building.fuse ? t('<p>Die Lunte brennt!</p>') : `<button id="light">${t`Lunte anzünden (${FUSE_SECONDS} Sekunden)`}</button>`;
      if (building.type === 'trench' && building.done) html += `<p><small>${building.burning ? t('Brennt!') : t('Bogenschützen, Rechtsklick: anzünden')}</small></p>`;
      if (building.queue.length) html += `<div>${RESEARCH[building.queue[0]!] ? t`Forschung: ${TECHS[building.queue[0]!]!.name}` : t`Ausbildung: ${unitNames(building.owner, building.queue[0]!)[0]}`} <small id="remains"></small></div><div id="progress"><i></i></div>`;
      if (copies) html += t('<button id="copy" title="Taste C">Kopieren (C)</button>');
      if (moves) html += t('<button id="move" title="Taste M. Mit R drehen. Bürger bauen es dort in halber Zeit wieder auf, ohne Kosten.">Verschieben, drehen (M)</button>');
      if (line.pieces > 1) html += `<button id="stretch" aria-pressed="${line.whole}" title="${t('Doppelklick auf ein Stück')}">${t`Ganze Linie (${line.pieces})`}</button>`;
      if (salvage) {
        const back = Object.entries(salvage).filter(([, n]) => n > 0).map(([r, n]) => amount(r as Resource, n)).join('');
        html += `<button id="teardown" title="${t('Taste Entf')}"${this.asked === building.id ? ' class="sure"' : ''}>${this.asked === building.id ? t('Sicher?') : building.type === 'settlement' ? t('Abbrechen') : line.whole ? t`${line.pieces} Stück abreissen` : t('Abreissen')} ${back && `<small>+</small>${back}`}</button>`;
      }
      if (!building.done && building.owner === civ) html += building.crew ? `<p><small>${t('Der Bau beginnt, sobald genug da ist:')}</small> ${priceOf(BUILDINGS[building.owner][building.type].cost)}</p><button id="cancel" data-building="${building.id}">${t('Doch nicht bauen')}</button>` : `<div id="progress"><i></i></div><button id="cancel" data-building="${building.id}">${t('Abbrechen, Kosten zurück')}</button>`;
    }
    const subject = single ? pageOf(single.owner, single.kind) : building ? pageOf(building.owner, building.type) : '';
    if (subject) html = MORE(subject) + html;
    if (brewery) html += brewery.wait ? `<p><small>${t`Nächste Runde in ${brewery.wait} Sekunden`}</small></p>` : `<button id="serve" title="${t('Für alle Soldaten in der Nähe')}">${drinkOf(civ).serve} ${priceOf({ food: BREWERY.food })}</button>`;
    // the men up there are easier to click than the gate below them
    if (gate) html += gate.wait ? `<p><small>${t`Neues Pech in ${gate.wait} Sekunden`}</small></p>` : `<button id="pour" title="${t('Trifft Feinde vor dem Tor. Dafür muss ein Schütze oben stehen.')}">${t`Heisses Pech ausgiessen ${priceOf({ wood: PITCH.wood })}`}</button>`;
    if (this.html('selection', pictures || html ? `<div id="tiles">${pictures}</div><div id="facts">${html}</div>` : '')) {
      for (const b of document.querySelectorAll<HTMLElement>('#selection [data-only]')) {
        const [side, kind] = b.dataset.only!.split('|');
        b.addEventListener('click', () => { b.blur(); this.on.only(side!, kind!); });
      }
      for (const b of document.querySelectorAll<HTMLElement>('#selection [data-do]')) b.addEventListener('click', () => this.on.practice(b.dataset.do as PracticeAction));
      document.querySelector<HTMLElement>('#selection [data-more]')?.addEventListener('click', (e) => this.on.lookUp((e.currentTarget as HTMLElement).dataset.about!));
      document.getElementById('getout')?.addEventListener('click', () => this.on.leave(building!.id));
      for (const b of document.querySelectorAll<HTMLElement>('#selection [data-out]')) b.addEventListener('click', (e) => this.on.leave((building ?? single)!.id, b.dataset.out, e.shiftKey));
      document.getElementById('copy')?.addEventListener('click', () => this.on.copy());
      document.getElementById('move')?.addEventListener('click', () => this.on.move());
      document.getElementById('bell')?.addEventListener('click', () => this.on.bell());
      document.getElementById('light')?.addEventListener('click', () => this.on.light(building!.id));
      document.getElementById('serve')?.addEventListener('click', () => this.on.serve(building!.id));
      document.getElementById('counter')?.addEventListener('click', () => this.on.counter(building!.id));
      document.getElementById('passage')?.addEventListener('click', () => this.on.passage(building!.id, false));
      document.getElementById('through')?.addEventListener('click', () => this.on.passage(building!.id, true));
      for (const b of document.querySelectorAll<HTMLElement>('#selection [data-trip]')) b.addEventListener('click', () => this.on.trip(building!.id, Number(b.dataset.trip)));
      document.getElementById('hoist')?.addEventListener('click', () => this.on.hoist(building!.id, !building!.raised));
      document.getElementById('pour')?.addEventListener('click', () => this.on.pour(gate!.id));
      document.getElementById('stretch')?.addEventListener('click', () => { this.asked = null; this.on.wholeLine(); });
      document.getElementById('teardown')?.addEventListener('click', () => {
        const { id } = building!;
        const sure = this.asked === id;
        this.asked = sure ? null : id;
        if (sure) this.on.tearDown();
        else setTimeout(() => { if (this.asked === id) this.asked = null; }, 3000);
      });
      document.getElementById('cancel')?.addEventListener('click', () => this.on.cancel(building!.id));
    }
    // changes all the time, so it must not rebuild the button beside it
    const health = document.getElementById('health');
    const left = String(Math.max(0, single ? single.health : building ? healthOf(building) : 0));
    if (health && health.textContent !== left) health.textContent = left;
    const percents = units.length ? tiles.map((t) => t.percent) : building ? [Math.round((100 * healthOf(building)) / healthOfType(building.owner, building.type))] : [];
    document.querySelectorAll<HTMLElement>('#tiles u').forEach((bar, i) => {
      const part = percents[i] ?? 100;
      // of a plan nothing stands yet
      bar.hidden = !!building?.crew;
      bar.style.width = `${part}%`;
      bar.className = part < 30 ? 'bad' : part < 60 ? 'low' : '';
    });
    const bar = document.querySelector<HTMLElement>('#progress i');
    if (bar && building) {
      const part = building.done ? building.trained / (secondsIn(building.owner, building.queue[0]!, building.type) * TICKS_PER_SECOND) : building.work / building.needed;
      bar.style.width = `${100 * part}%`;
      const remains = document.getElementById('remains');
      if (remains) remains.textContent = clock(Math.ceil(secondsIn(building.owner, building.queue[0]!, building.type) * (1 - part)));
    }
  }

  private commands({ gifts, civ, age, stock, buildable: all, placing, trainable, flagging, researchable, building, orders, practice, hero, prices, makes, rail }: HudState): void {
    const groups = Object.keys(GROUPS).filter((name) => GROUPS[name]!.some((type) => all.includes(type)));
    if (!groups.includes(this.group)) this.group = groups[0] ?? t('Dorf');
    const buildable = GROUPS[this.group]!.filter((type) => all.includes(type));
    // every group takes as much room as the largest one, so that the tabs stay under the mouse
    const spare = Math.max(0, ...groups.map((name) => GROUPS[name]!.filter((type) => all.includes(type)).length)) - buildable.length;
    const price = (cost: Partial<Stock>): Partial<Stock> => (gifts ? {} : cost);
    const costText = (cost: Partial<Stock>) => Object.entries(cost).map(([r, n]) => `${n} ${RESOURCES[r as Resource].name}`).join(', ') || t('kostenlos');
    const free = (practice?.items ?? []).map((key): Button => {
      if (key.startsWith('side:')) return { key, name: CIV_NAMES[key.slice(5) as Civ], cost: {}, hint: '', active: key === `side:${civ}`, count: 0 };
      if (practice?.sought) {
        const [whose, kind] = key.split('|') as [Civ, string];
        return { key, name: this.nameOf(whose, kind), cost: {}, hint: isHero(kind) ? heroInfo(whose, kind).hint : OWN_HINTS[key] ?? UNIT_HINTS[kind] ?? BUILDING_HINTS[kind as BuildingType] ?? '', active: practice.chosen === key, count: 0 };
      }
      if (practice?.page === 'weather') return { key, name: SKY_NAMES[key]!, cost: {}, hint: SKY_HINTS[key] ?? '', active: key === practice.chosen || key === practice.sky, count: 0 };
      if (practice?.page === 'special' || practice?.page === 'heroes') {
        const [whose, kind] = key.split('|') as [Civ, string];
        return { key, name: unitNames(whose, kind)[0], cost: {}, hint: isHero(kind) ? heroInfo(whose, kind).hint : OWN_HINTS[key] ?? UNIT_HINTS[kind] ?? '', active: practice.chosen === key, count: 0 };
      }
      const name = this.nameOf(civ, key);
      const hint = key === 'paving' ? t(' Ziehen: malen. Umschalt: breiter Pinsel.') : isHero(key) ? heroInfo(civ, key).hint : OWN_HINTS[`${civ}|${key}`] ?? UNIT_HINTS[key] ?? BUILDING_HINTS[key as BuildingType] ?? '';
      return { key, name, cost: {}, hint, active: practice!.chosen === key, count: 0 };
    });
    const buttons = [
      ...free,
      ...buildable.map((type): Button => {
        const { seconds } = BUILDINGS[civ][type];
        const cost = price(BUILDINGS[civ][type].cost);
        return { key: type, name: buildingName(type, civ), cost, seconds, hint: type === 'wonder' ? t`${WONDERS[civ].words} Jedes Volk kann nur eines haben.` : BUILDING_HINTS[type] ?? '', active: type === placing, count: 0 };
      }),
      ...trainable.map((kind): Button => {
        const { seconds } = TRAINING[civ][kind]!;
        const cost = price(TRAINING[civ][kind]!.cost);
        if (isHero(kind)) {
          const learning = building?.queue.includes(kind) ?? false;
          const hint = t`Nur einer pro Seite.${heroInfo(civ, kind).hint}`;
          return { key: kind, name: heroName(civ, kind), cost, seconds, hint, active: learning, count: hero.missing === 'mourning' ? `${hero.wait} s` : 0, blocked: hero.missing !== null && !learning };
        }
        const hint = OWN_HINTS[`${civ}|${kind}`] ?? UNIT_HINTS[kind] ?? '';
        return { key: kind, name: unitNames(civ, kind)[0], cost, seconds, hint, active: false, count: building?.queue.filter((k) => k === kind).length ?? 0 };
      }),
      ...researchable.map((kind): Button => {
        const { needs } = RESEARCH[kind]!;
        const seconds = building ? secondsIn(civ, kind, building.type) : RESEARCH[kind]!.seconds;
        const cost = price(RESEARCH[kind]!.cost);
        const hint = t`${TECHS[kind]!.hint}${needs ? t` Braucht eine ${BUILDING_NAMES[needs]}.` : ''}`;
        const busy = building?.queue.includes(kind) ?? false;
        return { key: kind, name: TECHS[kind]!.name, cost, seconds, hint, active: busy, count: 0 };
      }),
      // on the button is what one gets, below it what one gives for it
      ...(rail && !rail.gun ? [((): Button => ({ key: 'railgun', name: t('Geschützwagen'), cost: RAILGUN.cost, active: false, count: 0, hint: t('Hängt ein Geschütz an den Zug. Es schiesst weit, auch in der Fahrt, auf alles, was Ihr seht. Geht der Bahnhof verloren, ist auch das Geschütz weg.') }))()] : []),
      ...(makes ? ORDER : []).map((resource): Button => ({
        key: `make:${resource}`, name: RESOURCES[resource].name, cost: {}, active: resource === makes, count: 0,
        hint: t`Diese Fabrik macht ${RESOURCES[resource].name}: ${FACTORY.lot} Stück alle ${FACTORY.seconds} Sekunden.`,
      })),
      ...Object.entries(prices ?? {}).map(([resource, { buy }]): Button => ({
        key: `buy:${resource}`, name: `${MARKET.lot} ${RESOURCES[resource as Resource].name}`, cost: { gold: buy }, active: false, count: 0,
        hint: t('Kaufen. Jeder Kauf macht es teurer, mit der Zeit sinkt der Preis wieder.'),
      })),
      ...Object.entries(prices ?? {}).map(([resource, { sell }]): Button => ({
        key: `sell:${resource}`, name: t`${sell} Gold`, cost: { [resource]: MARKET.lot }, active: false, count: 0,
        hint: t`${RESOURCES[resource as Resource].name} verkaufen. Jeder Verkauf drückt den Preis, mit der Zeit steigt er wieder.`,
      })),
      ...(orders?.forms.open ? [...orders.forms.can.map((shape) => `form:${shape}`), ...(orders.forms.now ? ['form:none'] : []), 'form'].map((key, i): Button => {
        const { name, hint } = SHAPE_ORDERS[key] ?? { name: t('Zurück'), hint: t('Zu den anderen Befehlen.') };
        return { key, name, cost: {}, hint: i < orders.forms.can.length ? t`${hint} Taste ${i + 1}.` : hint, active: key === `form:${orders.forms.now}`, count: 0 };
      }) : []),
      ...(orders?.special && !orders.forms.open ? [{ key: 'special', name: specialInfo(civ, orders.special.kind).name, cost: {}, hint: specialInfo(civ, orders.special.kind).hint, active: orders.special.aiming, count: orders.special.rest ? `${orders.special.rest} s` : 0, blocked: orders.special.rest > 0 }] : []),
      ...(orders && !orders.forms.open ? (Object.keys(ORDERS) as (keyof typeof ORDERS)[]).filter((key) => (orders.layers ? key === 'mine' || key === 'stop' : key !== 'mine' && (!orders.scouts || key === 'scout' || key === 'stop'))).filter((key) => key !== 'form' || orders.forms.can.length > 0 || orders.forms.now).filter((key) => key !== 'torches' || orders.torches !== null) : []).map((key): Button => {
        const on = { fight: orders!.aiming, patrol: orders!.patrol, hold: orders!.hold, loose: !orders!.hold && !orders!.waits, wait: !!orders!.waits, form: orders!.forms.now !== null, array: false, scout: orders!.scout, torches: !!orders!.torches, mine: false, stop: false }[key];
        return { key, name: ORDERS[key].name, cost: {}, hint: ORDERS[key].hint, active: on, count: 0 };
      }),
    ];
    // what holds for every button is said once below them, and not in each hint again
    const how = !buttons.length ? (practice?.sought ? t('Nichts gefunden, bei keinem Volk.') : '') : practice ? howToPut(practice)
      : buildable.length ? (FOUNDATION_ONLY[civ] ? t('Baut sich nach dem Fundament selbst fertig.') : t('Mehr Bürger bauen schneller.'))
        : trainable.length ? t('Umschalt: fünf auf einmal, Rechtsklick: eine weniger.') : researchable.length ? t('Rechtsklick: abbrechen.') : '';
    const picture = (key: string) => lookOf(this.portraits, `${civ}|${key}`, age);
    // a scout is no order to explore
    const people = new Set([...free.map(({ key }) => key), ...trainable]);
    const orderOf = (key: string) => (people.has(key) ? null : key === 'special' ? { icon: specialInfo(civ, orders?.special?.kind).icon, key: 'X' } : SHAPE_ORDERS[key] ?? ORDERS[key as keyof typeof ORDERS]);
    // the kegs and the research about powder have the same name
    const iconOf = (key: string) => (practice || buildable.includes(key as never) ? undefined : (orderOf(key) ?? TECHS[key])?.icon ?? dealIcon(key));
    const container = document.getElementById('commands')!;
    const tabs = all.length ? `<div class="tabs" role="tablist">${groups.map((name) => `<button role="tab" data-tab="${name}" aria-selected="${name === this.group}">${name}</button>`).join('')}</div>` : practice?.eras && practice.eras.all.length > 1 ? `<div class="tabs eras" role="tablist">${practice.eras.all.map((one) => `<button role="tab" data-do="era:${one}" aria-selected="${one === practice.eras!.now}">${{ 1: t('Mittelalter'), 2: t('Schiesspulver'), 3: t('Revolutionen'), 4: t('Industrie') }[one]}</button>`).join('')}</div>` : '';
    // soldiers in one row, what there is to find out in the next
    const research = trainable.length ? researchable[0] : undefined;
    const changed = this.html('commands', tabs + (research ? '<div class="row">' : practice ? '<div class="kinds">' : '') + buttons.map(({ key, name, cost, hint, seconds }) =>
      `${key === research ? '</div><div class="row">' : ''}<button data-key="${key}"${key.includes('|') ? ` data-side="${key.split('|')[0]}"${isHero(key.split('|')[1]!) ? ' data-hero' : ''}${pageOf(...(key.split('|') as [Civ, string]))}` : markOf(civ, key) + pageOf(civ, key, orders?.special?.kind)}${practice ? ' class="free"' : ''} data-name="${name}" data-hint="${hint.trim()}"${orderOf(key)?.key ? ` data-key-name="${orderOf(key)!.key}"` : ''}${seconds ? ` data-cost='${JSON.stringify(cost)}' data-seconds="${seconds}"` : ''} aria-label="${name}${seconds ? `: ${costText(cost)}, ${seconds} s` : ''}">${iconOf(key) ? `<svg viewBox="0 0 60 42" aria-hidden="true">${iconOf(key)}</svg>` : `<img src="${practice?.flags?.[key] ?? picture(key === CASTLE ? 'tower' : key)}" alt="">`}${practice?.sought ? `<img class="of" src="${this.on.flagOf(key.split('|')[0] as Civ)}" alt="">` : ''}${split(name)}`
      + `<span class="cost${Object.keys(cost).length > 2 ? ' many' : ''}">${orderOf(key) ? orderOf(key)!.key && t`Taste ${orderOf(key)!.key}` : Object.entries(cost).map(([r, n]) => amount(r as Resource, n)).join('') || (key.startsWith('make:') ? t`${FACTORY.lot} alle ${FACTORY.seconds} s` : practice ? '' : t('kostenlos'))}</span><i class="count"></i>${trainable.length > 1 && trainable.includes(key) ? flagButton(name) : ''}</button>`).join('') + (research || practice ? '</div>' : '') + '<i class="pad"></i>'.repeat(spare) + (how && `<p class="how">${forFingers(how)}</p>`));
    document.getElementById('panel')!.classList.toggle('steady', practice !== null);
    this.seeking(practice);
    if (changed) for (const tab of container.querySelectorAll<HTMLElement>('[data-tab]')) tab.addEventListener('click', () => { this.group = tab.dataset.tab!; });
    if (changed) for (const tab of container.querySelectorAll<HTMLElement>('[data-do]')) tab.addEventListener('click', () => this.on.practice(tab.dataset.do as PracticeAction));
    container.querySelectorAll('button[data-key]').forEach((node, i) => {
      const element = node as HTMLButtonElement;
      const { key, cost, active, count, blocked } = buttons[i]!;
      const training = i >= buildable.length;
      if (changed) {
        element.addEventListener('click', (e) => {
          element.blur(); // otherwise space and enter would press it again
          if (i < free.length) this.on.put(key);
          else if (orderOf(key)) this.on.order(key as Order);
          else if (key === 'railgun') this.on.railgun();
          else if (key.startsWith('make:')) this.on.make(key.slice(5) as Resource);
          else if (/^(buy|sell):/.test(key)) this.on.barter(...(key.split(':') as ['buy' | 'sell', Resource]));
          else if (training) this.on.train(key, e.shiftKey ? 5 : 1);
          else this.on.build(key as BuildingType);
        });
        if (i < free.length || !training) {
          element.draggable = true;
          element.addEventListener('dragstart', (e) => {
            e.dataTransfer?.setData(DRAGGED, key);
            carried.start = i < free.length ? () => this.on.put(key) : orderOf(key) || key === 'railgun' || key.includes(':') ? null : () => this.on.build(key as BuildingType);
          });
          element.addEventListener('contextmenu', () => this.on.favour(key));
        } else if (!orderOf(key) && !key.includes(':')) element.addEventListener('contextmenu', () => this.on.untrain(key));
      }
      const flag = element.querySelector<HTMLElement>('.flag');
      if (flag) {
        if (changed) {
          flag.addEventListener('click', (e) => { e.stopPropagation(); this.on.flag(key, false); });
          flag.addEventListener('contextmenu', (e) => { e.stopPropagation(); e.preventDefault(); this.on.flag(key, true); });
        }
        flag.classList.toggle('set', Boolean(building?.rallies?.[key]));
        flag.classList.toggle('choosing', flagging === key);
      }
      element.classList.toggle('active', active);
      const lacking = Object.entries(cost).map(([r, n]) => stock[r as Resource] < n);
      element.classList.toggle('blocked', blocked === true);
      element.classList.toggle('poor', !blocked && lacking.includes(true));
      element.querySelectorAll('.cost .amount').forEach((amount, k) => amount.classList.toggle('lacking', lacking[k] ?? false));
      const badge = element.querySelector('.count')!;
      if (badge.textContent !== (count ? String(count) : '')) badge.textContent = count ? String(count) : '';
    });
  }

  /** Touch the page only when something changed, or a click on a button could get lost. */
  private html(id: string, said: string): boolean {
    const html = forFingers(said);
    if (this.shown.get(id) === html) return false;
    this.shown.set(id, html);
    document.getElementById(id)!.innerHTML = html;
    return true;
  }
}
