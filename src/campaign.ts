import type { Tally } from './sim/chronicle';
import { TASKS, taskState } from './tasks';
import type { Battle } from './battles';
import type { Level } from './sim/opponent';
import { t } from './i18n';

export interface Mission extends Omit<Battle, 'about'> {
  /** Told before, and after a victory. */
  before: string; after: string;
  level: Level;
  /** Soldiers who come along besides the usual ones. */
  help?: Record<string, number>;
}
export interface Campaign { id: string; name: string; about: string; missions: Mission[] }

/** Several battles one after the other. The course of events is history, the maps are ours. */
export const CAMPAIGNS: Campaign[] = [
  {
    id: 'swiss', name: t('Der Weg der Eidgenossen'), about: t('Von Morgarten bis Marignano'),
    missions: [
      { name: t('Morgarten'), year: 1315, sides: { own: 'swiss', rival: 'habsburg' }, map: 'pass', season: 'summer', level: 'easy', help: { archer: 4 },
        before: t('Herzog Leopold I. zieht mit seinen Rittern gegen Schwyz. Der Weg führt durch einen Engpass zwischen Berg und See. Wer ihn hält, braucht kein grosses Heer.'),
        after: t('Die Ritter sind im Engpass stecken geblieben. Schwyz, Uri und Unterwalden erneuern ihren Bund.') },
      { name: t('Sempach'), year: 1386, sides: { own: 'swiss', rival: 'habsburg' }, map: 'lakes', season: 'summer', level: 'easy', help: { hero: 1 },
        before: t('Leopold III. lässt seine Ritter absteigen, ihre Lanzen stehen wie eine Wand. Winkelried steht auf Deiner Seite. Überlege gut, wann er sich opfert: Danach sind die Feinde um ihn herum wehrlos.'),
        after: t('Der Herzog ist gefallen, die Wand der Lanzen ist aufgebrochen. Die Eidgenossenschaft ist gerettet.') },
      { name: t('Näfels'), year: 1388, sides: { own: 'swiss', rival: 'habsburg' }, map: 'pass', season: 'winter', level: 'normal', help: { pikeman: 4 },
        before: t('Im April liegt in Glarus noch Schnee. Habsburg kommt mit einem grossen Heer durch das Tal, um Sempach zu rächen. Im Schnee kommen auch Pferde nur langsam voran.'),
        after: t('Die Glarner haben ihr Tal verteidigt. Bis heute gehen sie jedes Jahr im April auf die Näfelser Fahrt.') },
      { name: t('St. Jakob an der Birs'), year: 1444, sides: { own: 'swiss', rival: 'france', more: ['habsburg'] }, map: 'lakes', season: 'summer', level: 'normal', help: { pikeman: 6 },
        before: t('Mitten im Alten Zürichkrieg schickt Frankreich die Armagnaken, und Habsburg freut sich darüber. Du stehst zwischen zwei Gegnern. Vielleicht lässt einer von ihnen mit sich reden.'),
        after: t('Der französische Thronfolger ist beeindruckt und schliesst Frieden. Künftig will er diese Leute lieber in seinen Diensten haben.') },
      { name: t('Dorneck'), year: 1499, sides: { own: 'swiss', rival: 'habsburg' }, map: 'lakes', season: 'summer', level: 'easy', play: 'siege', help: { archer: 5, pikeman: 5 },
        before: t('Schwabenkrieg: Ein Heer des Kaisers liegt vor Schloss Dorneck. Halte die Mauern, bis die Solothurner, Berner und Zürcher da sind.'),
        after: t('Die Belagerer sind geschlagen. Im Frieden von Basel lässt das Reich die Eidgenossen in Ruhe.') },
      { name: t('Marignano'), year: 1515, sides: { own: 'swiss', rival: 'france' }, map: 'pass', season: 'summer', time: 'evening', level: 'normal', help: { pikeman: 6, guard: 2 },
        before: t('König Franz I. will Mailand und bringt viele Kanonen mit. Es wird bis in die Nacht hinein gekämpft. In Wirklichkeit haben die Eidgenossen hier verloren. Kannst Du es besser?'),
        after: t('Die Geschichte hätte anders weitergehen können! In Wirklichkeit blieben die Eidgenossen nach Marignano daheim, und Frankreich schloss mit ihnen einen ewigen Frieden.') },
    ],
  },
  {
    id: 'bund', name: t('Vom Bund zum Staat'), about: t('Die Schweiz von der Escalade bis 1914'),
    missions: [
      { name: t('Escalade'), year: 1602, sides: { own: 'swiss', rival: 'habsburg' }, map: 'lakes', season: 'winter', time: 'night', play: 'siege', level: 'easy', help: { royaume: 1, gunner: 4, archer: 3 },
        before: t('Genf ist mit Bern und Zürich verbündet. In der längsten Nacht des Jahres steigen Soldaten des Herzogs von Savoyen heimlich über die Mauer, in unserem Spiel vertritt ihn Habsburg. Mère Royaume wohnt gleich beim Tor, und auf ihrem Herd steht ein grosser Topf Suppe.'),
        after: t('Genf bleibt frei, und im Jahr darauf schliesst der Herzog Frieden. Jeden Dezember zerschlagen die Kinder in Genf einen Suppentopf aus Schokolade.') },
      { name: t('Neuenegg'), year: 1798, sides: { own: 'swiss', rival: 'france' }, map: 'river', season: 'summer', level: 'easy', help: { line: 4, rifleman: 2 },
        before: t('In der Nacht auf den 5. März haben die Franzosen die Brücke über die Sense genommen, und viele Berner sind in die Stadt geflohen. Am Morgen kehren sie um. Ihr Anführer heisst Graffenried, und er will die Brücke zurück.'),
        after: t('Gewonnen, und doch vergeblich: Noch am selben Tag verloren die Berner im Grauholz, und Bern hatte sich schon ergeben. Die alte Eidgenossenschaft war zu Ende.') },
      { name: t('Rothenthurm'), year: 1798, sides: { own: 'swiss', rival: 'france' }, map: 'pass', season: 'summer', level: 'normal', help: { line: 4, rifleman: 4 },
        before: t('Fast das ganze Land hat aufgegeben, nur Schwyz und seine Nachbarn noch nicht. Alois Reding führt sie an. Gleich nebenan liegt Morgarten, wo ihre Vorfahren fast fünfhundert Jahre zuvor gewonnen haben. Halte den Weg nach Schwyz!'),
        after: t('Bei Rothenthurm hielten sie stand, aber die Franzosen kamen auf einem anderen Weg. Zwei Tage später gab Schwyz auf. Reding wurde danach der erste Landammann der Schweiz.') },
      { name: t('Gisikon'), year: 1847, sides: { own: 'swiss', rival: 'habsburg' }, map: 'river', season: 'winter', level: 'normal', help: { marshal: 1, line: 4, fieldgun: 1 },
        before: t('Schweizer gegen Schweizer: Sieben Kantone haben einen eigenen Bund geschlossen und hoffen auf Hilfe aus Österreich. In unserem Spiel vertritt sie Habsburg. General Dufour will, dass es schnell vorbei ist und dass möglichst wenige sterben. Verwundete und Gefangene sind zu schonen!'),
        after: t('Am nächsten Tag ergab sich Luzern. Nach nicht einmal vier Wochen war der Krieg vorbei, mit rund hundert Toten. Es war der letzte in der Schweiz. Ein Jahr später gab es die Bundesverfassung, und aus dem alten Bund wurde ein Staat.') },
      { name: t('Les Verrières'), year: 1871, sides: { own: 'swiss', rival: 'france' }, map: 'pass', season: 'winter', level: 'normal', help: { fusilier: 4, ambulance: 1 },
        before: t('Tiefer Schnee im Jura. Eine ganze französische Armee ist vor den Deutschen auf der Flucht: 87 000 hungrige, frierende Männer. Was, wenn sie an der Grenze ihre Waffen nicht abgeben? Heute spielen wir, was zum Glück nie geschah. Baue auch Krankenwagen!'),
        after: t('In Wirklichkeit fiel hier kein Schuss: General Herzog liess die Soldaten herein, und sie legten ihre Waffen auf einen Haufen. Die Leute teilten mit ihnen Brot, Decken und Betten. In Luzern zeigt ein riesiges Rundbild, wie es war.') },
      { name: t('Der Kaiser schaut zu'), year: 1912, sides: { own: 'swiss', rival: 'habsburg' }, map: 'lakes', season: 'summer', level: 'normal', help: { fusilier: 4, maxim: 1, cyclist: 2 },
        before: t('Nur eine Übung in der Ostschweiz, die Gegner spielt Habsburg. Aber der deutsche Kaiser Wilhelm II. ist zu Besuch, und Oberst Wille möchte ihm zeigen, dass man an diesem Land besser vorbeimarschiert.'),
        after: t('Man erzählt sich, der Kaiser habe gefragt, was die Schweizer täten, wenn doppelt so viele Deutsche kämen. „Dann schiesst jeder zweimal“, soll ein Soldat gesagt haben. Ob es stimmt, weiss niemand.') },
      { name: t('An der Grenze'), year: 1914, sides: { own: 'swiss', rival: 'france', more: ['habsburg'] }, map: 'lakes', season: 'summer', level: 'normal', help: { fusilier: 7, maxim: 1, quickgun: 1, monoplane: 1 },
        before: t('August 1914. Ringsum beginnt der Erste Weltkrieg, und rund 220 000 Männer rücken an die Grenze ein. Für die neue Fliegertruppe bringt Oskar Bider, der als Erster über die Alpen geflogen ist, seine eigenen Flugzeuge mit. Du stehst zwischen zwei Lagern. Rede mit ihnen, wenn es geht!'),
        after: t('In Wirklichkeit griff niemand an, vier lange Jahre nicht. Die Soldaten standen im Schnee und hörten die Kanonen von jenseits der Grenze. Seit dem Krieg von 1847 hat die Schweiz keinen mehr geführt. Hier hört unser Spiel auf.') },
    ],
  },
  {
    id: 'vikings', name: t('Das grosse Heer'), about: t('Die Wikinger in England und Irland'),
    missions: [
      { name: t('Lindisfarne'), year: 793, sides: { own: 'vikings', rival: 'saxons' }, map: 'strait', season: 'summer', level: 'easy', help: { berserker: 2 },
        before: t('Niemand in England rechnet mit einem Angriff vom Meer. Baue ein Dock und ein Langschiff und setze über.'),
        after: t('Die Nachricht vom Überfall geht durch ganz Europa. Ihr kommt wieder.') },
      { name: t('Das Land der Pikten'), year: 839, sides: { own: 'vikings', rival: 'picts' }, map: 'lakes', season: 'summer', level: 'easy',
        before: t('Im Norden herrscht König Eóganán über die Pikten. Seine Leute verstecken sich gern. Schicke einen Späher voraus.'),
        after: t('König Eóganán ist gefallen. Das Reich der Pikten wird sich davon nicht mehr erholen.') },
      { name: t('York'), year: 867, sides: { own: 'vikings', rival: 'saxons' }, map: 'lakes', season: 'summer', level: 'easy', play: 'storm',
        before: t('Ein grosses Heer ist gelandet und will dieses Mal bleiben. York hat Mauern. Nimm die Stadt, bevor Hilfe kommt.'),
        after: t('York gehört Euch und heisst von nun an Jórvík.') },
      { name: t('Reading'), year: 871, sides: { own: 'vikings', rival: 'saxons' }, map: 'river', season: 'winter', level: 'normal', play: 'siege',
        before: t('Euer Winterlager liegt zwischen zwei Flüssen. Wessex rennt mit allem dagegen an, was es hat. Haltet stand!'),
        after: t('Wessex zieht ab. Sein junger Prinz Alfred hat gut aufgepasst: Man wird noch von ihm hören.') },
      { name: t('Edington'), year: 878, sides: { own: 'vikings', rival: 'saxons' }, map: 'lakes', season: 'summer', level: 'normal', help: { berserker: 3 },
        before: t('Alfred hat sich in den Sümpfen versteckt und ein neues Heer gesammelt. Nun kommt er zurück. In Wirklichkeit hat er gewonnen.'),
        after: t('Wessex ist geschlagen. Ohne Alfred hätte England heute vielleicht einen nordischen Namen.') },
      { name: t('Clontarf'), year: 1014, sides: { own: 'vikings', rival: 'irish' }, map: 'strait', season: 'summer', level: 'normal', help: { berserker: 3 },
        before: t('Hochkönig Brian Boru will die Wikinger aus Dublin vertreiben. Seine Leibwächter tragen Äxte wie Ihr.'),
        after: t('Dublin bleibt eine Stadt der Nordleute, und an den Feuern wird noch lange davon erzählt.') },
    ],
  },
  {
    id: 'scots', name: t('Schottlands Freiheit'), about: t('William Wallace und Robert the Bruce'),
    missions: [
      { name: t('Stirling Bridge'), year: 1297, sides: { own: 'scots', rival: 'england' }, map: 'river', season: 'summer', level: 'easy', help: { wallace: 1, pikeman: 4 },
        before: t('William Wallace wartet am Fluss. Das englische Heer muss über schmale Brücken. Lass nur so viele herüber, wie Du schlagen kannst.'),
        after: t('Die Brücke war zu schmal für ein so grosses Heer. Wallace wird Hüter von Schottland.') },
      { name: t('Roslin'), year: 1303, sides: { own: 'scots', rival: 'england' }, map: 'lakes', season: 'winter', time: 'night', level: 'easy', help: { infantry: 4 },
        before: t('Eine Winternacht. Die Schotten marschieren im Dunkeln zum Lager der Engländer. Nachts sieht niemand weit, auch der Gegner nicht.'),
        after: t('Drei Kämpfe in einer Nacht und an einem Tag, und alle gewonnen.') },
      { name: t('Stirling Castle'), year: 1304, sides: { own: 'scots', rival: 'england' }, map: 'lakes', season: 'summer', level: 'normal', play: 'siege',
        before: t('Die letzte Festung. König Eduard lässt die grösste Schleuder bauen, die es je gab: den Warwolf. In Wirklichkeit mussten die Schotten aufgeben.'),
        after: t('Die Mauern stehen noch, und Eduard muss seinen Warwolf wieder nach Hause ziehen.') },
      { name: t('Bannockburn'), year: 1314, sides: { own: 'scots', rival: 'england' }, map: 'lakes', season: 'summer', level: 'normal', help: { hero: 1, pikeman: 4 },
        before: t('Robert the Bruce ist jetzt König. Seine Speerträger schliessen sich zum Schiltron zusammen: Daran zerbricht jeder Angriff zu Pferd.'),
        after: t('Englands Ritter fliehen. Schottland ist frei und bleibt für lange Zeit ein eigenes Königreich.') },
    ],
  },
  {
    id: 'jeanne', name: t('Jeanne d’Arc'), about: t('Wie Frankreich den Hundertjährigen Krieg gewann'),
    missions: [
      { name: t('Orléans'), year: 1429, sides: { own: 'france', rival: 'england' }, map: 'river', season: 'summer', level: 'easy', play: 'siege',
        before: t('Seit einem halben Jahr liegen die Engländer vor Orléans. Eine junge Frau aus Lothringen ist mit einem Heer unterwegs: Jeanne d’Arc. Halte durch, bis sie da ist.'),
        after: t('Neun Tage nach Jeannes Ankunft ziehen die Engländer ab. Ganz Frankreich spricht von ihr.') },
      { name: t('Patay'), year: 1429, sides: { own: 'france', rival: 'england' }, map: 'lakes', season: 'summer', level: 'easy', help: { hero: 1, cavalry: 4 },
        before: t('Die Engländer ziehen sich zurück. Ihre Langbogenschützen sind gefürchtet, aber nur, wenn sie Zeit haben, sich aufzustellen. Deine Ritter sind schnell.'),
        after: t('Überrannt, bevor die Pfähle im Boden waren. Der Weg nach Reims ist frei, dort wird Karl VII. zum König gekrönt.') },
      { name: t('Formigny'), year: 1450, sides: { own: 'france', rival: 'england' }, map: 'lakes', season: 'summer', level: 'normal', help: { archer: 4, infantry: 2 },
        before: t('Jeanne lebt nicht mehr: 1431 wurde sie in Rouen hingerichtet. Aber was sie begonnen hat, geht weiter, und in Deinem Heer darf sie trotzdem mitkämpfen. In der Normandie ist ein neues englisches Heer gelandet.'),
        after: t('Die Normandie ist wieder französisch.') },
      { name: t('Castillon'), year: 1453, sides: { own: 'france', rival: 'england' }, map: 'lakes', season: 'summer', level: 'normal', play: 'siege', help: { cannon: 2, archer: 4, infantry: 4 },
        before: t('Hinter Gräben und Wällen steht Frankreichs neue Artillerie. Der alte Feldherr Talbot glaubt, Ihr seid auf der Flucht, und greift an. Haltet das Lager!'),
        after: t('Der Hundertjährige Krieg ist zu Ende. Von allem, was England in Frankreich hatte, bleibt nur Calais.') },
    ],
  },
  {
    id: 'castles', name: t('Burgen und Mineure'), about: t('Von Château Gaillard bis Melun'),
    missions: [
      { name: t('Château Gaillard'), year: 1203, sides: { own: 'england', rival: 'france' }, map: 'river', season: 'summer', level: 'easy', help: { archer: 4 },
        before: t('Richard Löwenherz liess hoch über der Seine eine Burg bauen, in nur zwei Jahren, und nannte sie seine schöne einjährige Tochter. Nun ist Richard tot, und König Philipp von Frankreich will sie haben. Baue eine Burg und ziehe einen Graben darum.'),
        after: t('Deine Burg hat gehalten! Die echte fiel 1204: Mineure untergruben einen Turm, und ein paar Soldaten kletterten durch ein Fenster hinein, das jemand vergessen hatte.') },
      { name: t('Dover'), year: 1216, sides: { own: 'england', rival: 'france' }, map: 'lakes', season: 'summer', play: 'siege', level: 'normal', help: { archer: 4 },
        before: t('Prinz Ludwig von Frankreich steht vor der Burg von Dover, und er hat Mineure mitgebracht. Baue hinter Deiner Mauer einen Tunneleingang: Dort hörst Du sie graben und kannst ihnen entgegengehen.'),
        after: t('Ein Turm des Tors stürzte damals wirklich ein, aber die Verteidiger stopften die Lücke mit Balken und Baumstämmen. Einige der alten Tunnel kann man in Dover noch heute besuchen.') },
      { name: t('Der Warwolf'), year: 1304, sides: { own: 'england', rival: 'scots' }, map: 'lakes', season: 'summer', play: 'storm', level: 'easy', help: { trebuchet: 1, archer: 6, infantry: 6 },
        before: t('Stirling ist die letzte Burg der Schotten. König Eduard lässt davor die grösste Schleuder bauen, die es je gab, und nennt sie Warwolf. Baue noch zwei dazu und brich die Mauer auf.'),
        after: t('Die Schotten wollten schon vorher aufgeben. Eduard erlaubte es nicht: Zuerst wollte er sehen, ob der Warwolf auch wirklich funktioniert.') },
      { name: t('Halidon Hill'), year: 1333, sides: { own: 'england', rival: 'scots' }, map: 'lakes', season: 'summer', level: 'normal', help: { archer: 10, infantry: 4 },
        before: t('Eduard III. ist zwanzig. Vor drei Jahren schlichen seine Freunde nachts durch einen geheimen Gang in die Burg von Nottingham und nahmen den Mann gefangen, der an seiner Stelle regierte. Baue zwei Burgen und verbinde auch Du sie unter der Erde.'),
        after: t('Die Langbogen auf dem Hügel haben entschieden, und Berwick öffnet die Tore. Den Gang von Nottingham gibt es noch: Er heisst bis heute Mortimers Loch.') },
      { name: t('Harfleur'), year: 1415, sides: { own: 'england', rival: 'france' }, map: 'river', season: 'summer', play: 'storm', level: 'easy', help: { archer: 6, infantry: 6, citizen: 3 },
        before: t('Heinrich V. ist über den Kanal gekommen und braucht einen Hafen. Harfleur hat dicke Mauern. Grabe einen Tunnel darunter durch und lass sie einstürzen. Aber Vorsicht: Auch die Franzosen verstehen etwas vom Graben.'),
        after: t('Harfleur gehört Dir. In Wirklichkeit fanden die Franzosen jeden Tunnel, und erst die Kanonen halfen. Einen Monat später stand Heinrich bei Azincourt.') },
      { name: t('Melun'), year: 1420, sides: { own: 'england', rival: 'france' }, map: 'river', season: 'summer', weather: 'showers', play: 'storm', level: 'normal', help: { trebuchet: 1, archer: 12, infantry: 12 },
        before: t('Seit Wochen graben beide Seiten unter Melun. Manchmal treffen sich die Tunnel, dann kämpfen Ritter bei Fackelschein tief unter der Erde. Man erzählt, sogar König Heinrich sei hinuntergestiegen.'),
        after: t('Nach achtzehn Wochen war die Stadt ausgehungert. Man erzählt, ihr Hauptmann Barbazan habe sein Leben behalten, weil er mit dem König im Tunnel gekämpft hatte: Wer das tat, galt als Waffenbruder.') },
    ],
  },
  {
    id: 'hussites', name: t('Žižkas Wagen'), about: t('Böhmische Bauern gegen die Ritter des Reichs'),
    missions: [
      { name: t('Sudoměř'), year: 1420, sides: { own: 'hussites', rival: 'habsburg' }, map: 'lakes', season: 'summer', level: 'easy', help: { wagon: 2 },
        before: t('Jan Žižka ist mit Frauen, Kindern und wenigen Kämpfern unterwegs, als ihn die Ritter einholen. Er stellt seine Wagen zwischen den Teichen auf. Dort kommen Pferde schlecht durch.'),
        after: t('Die Ritter mussten absteigen und kamen nicht über die Wagen. Eine neue Art zu kämpfen ist geboren.') },
      { name: t('Veitsberg'), year: 1420, sides: { own: 'hussites', rival: 'habsburg' }, map: 'pass', season: 'summer', level: 'easy', help: { infantry: 4 },
        before: t('König Sigismund steht mit einem Kreuzfahrerheer vor Prag. Wer den Veitsberg hält, hält die Stadt.'),
        after: t('Prag ist gerettet. Der Berg heisst bis heute auch Žižkov.') },
      { name: t('Kuttenberg'), year: 1421, sides: { own: 'hussites', rival: 'habsburg' }, map: 'lakes', season: 'winter', time: 'night', level: 'normal', help: { hero: 1, wagon: 3 },
        before: t('Kurz vor Weihnachten, im Schnee: Die Wagen sind eingekreist. In der Nacht lässt Žižka alle Geschütze laden und fährt los, mitten durch das Lager des Königs.'),
        after: t('Durchgebrochen! Wenige Wochen später muss Sigismund aus Böhmen fliehen.') },
      { name: t('Aussig'), year: 1426, sides: { own: 'hussites', rival: 'habsburg' }, map: 'river', season: 'summer', level: 'normal', help: { gunner: 4 },
        before: t('Žižka ist tot, seine Leute nennen sich nun die Waisen. Prokop der Kahle führt das Heer. Aus Sachsen kommt ein grosses Ritterheer über die Berge.'),
        after: t('Auch ohne Žižka sind die Wagen nicht zu schlagen.') },
      { name: t('Taus'), year: 1431, sides: { own: 'hussites', rival: 'habsburg' }, map: 'lakes', season: 'summer', level: 'normal', help: { wagon: 4 },
        before: t('Der fünfte Kreuzzug gegen Böhmen. Man erzählt, die Ritter seien schon davongelaufen, als sie Euer Lied von weitem hörten. Verlass Dich nicht darauf.'),
        after: t('Danach will niemand mehr kämpfen. Man setzt sich an einen Tisch und verhandelt.') },
    ],
  },
  {
    id: 'ottomans', name: t('Der Weg des Sultans'), about: t('Von Nikopolis bis Wien und Chotyn'),
    missions: [
      { name: t('Nikopolis'), year: 1396, sides: { own: 'ottomans', rival: 'france' }, map: 'river', season: 'summer', level: 'easy', help: { archer: 4 },
        before: t('Ritter aus Frankreich und Ungarn sind die Donau herunter gezogen. Sie sind stolz und warten auf niemanden. Lass sie kommen.'),
        after: t('Die Ritter sind einzeln in Deine Reihen geritten. Sultan Bayezid trägt seinen Namen zu Recht: der Blitz.') },
      { name: t('Warna'), year: 1444, sides: { own: 'ottomans', rival: 'poland' }, map: 'lakes', season: 'summer', level: 'normal', help: { infantry: 4, horsearcher: 2 },
        before: t('Władysław, König von Polen und Ungarn, ist zwanzig Jahre alt und steht mit seinem Heer am Schwarzen Meer. Seine Reiter sind schnell und mutig.'),
        after: t('Der junge König ist gefallen. Neun Jahre später erobern die Osmanen Konstantinopel.') },
      { name: t('Wien'), year: 1529, sides: { own: 'ottomans', rival: 'habsburg' }, map: 'lakes', season: 'summer', weather: 'showers', level: 'normal', play: 'storm',
        before: t('Süleyman steht vor Wien. Der Regen hat die schweren Kanonen aufgehalten, und der Winter ist nicht mehr weit. In Wirklichkeit musste er umkehren.'),
        after: t('Wien ist gefallen! In Wirklichkeit hat die Stadt gehalten, auch beim zweiten Mal 1683.') },
      { name: t('Chotyn'), year: 1621, sides: { own: 'ottomans', rival: 'poland' }, map: 'river', season: 'summer', level: 'normal', help: { cavalry: 3, horsearcher: 3 },
        before: t('Am Dnister warten die Flügelhusaren. Das Rauschen ihrer Federn hört man, bevor man sie sieht. Nimm Dich vor ihrem ersten Angriff in Acht.'),
        after: t('In Wirklichkeit hat keiner gewonnen, und beide schlossen Frieden. Heute hast Du gewonnen.') },
    ],
  },
  {
    id: 'napoleon', name: t('Der Adler Napoleons'), about: t('Vom jungen General bis Waterloo'),
    missions: [
      { name: t('Arcole'), year: 1796, sides: { own: 'france', rival: 'habsburg' }, map: 'river', season: 'summer', level: 'easy', help: { line: 4 },
        before: t('Der General ist erst 27 Jahre alt, und seine Soldaten haben nicht einmal genug Schuhe. Auf der anderen Seite des Flusses stehen die Österreicher, und es gibt nur eine Brücke.'),
        after: t('Drei Tage lang wurde um die Brücke gekämpft. Ganz Europa kennt nun den Namen Bonaparte.') },
      { name: t('Bei den Pyramiden'), year: 1798, sides: { own: 'france', rival: 'ottomans' }, map: 'oasis', season: 'summer', level: 'easy', help: { line: 6 },
        before: t('Ägypten gehört zum Reich des Sultans und wird von den Mamluken beherrscht, den besten Reitern weit und breit. Stelle Deine Soldaten dicht zusammen: Im Karree kommt kein Reiter durch.'),
        after: t('Die Reiter sind an den Karrees gescheitert. Mit der Armee reisten auch Gelehrte. Ein Jahr später findet ein Soldat den Stein von Rosetta, und mit ihm kann man endlich die Hieroglyphen lesen.') },
      { name: t('Marengo'), year: 1800, sides: { own: 'france', rival: 'habsburg' }, map: 'lakes', season: 'summer', time: 'evening', level: 'normal', help: { hussar: 3 },
        before: t('Bonaparte ist im Mai über den verschneiten Grossen St. Bernhard gezogen, die Kanonen in ausgehöhlten Baumstämmen. Am Nachmittag sah die Schlacht verloren aus. Jetzt ist es Abend, und General Desaix kommt mit frischen Truppen.'),
        after: t('Aus der Niederlage ist doch noch ein Sieg geworden. General Desaix hat ihn mit dem Leben bezahlt.') },
      { name: t('Trafalgar'), year: 1805, sides: { own: 'france', rival: 'england' }, map: 'strait', season: 'summer', level: 'normal',
        before: t('Wer nach England will, muss zuerst an Nelsons Flotte vorbei. Baue Linienschiffe, bevor Du übersetzt. In Wirklichkeit verlor Frankreich hier fast seine ganze Flotte.'),
        after: t('Die Geschichte hätte anders ausgehen können! In Wirklichkeit siegte Admiral Nelson, wurde aber selbst tödlich getroffen, und England beherrschte die Meere für hundert Jahre.') },
      { name: t('Austerlitz'), year: 1805, sides: { own: 'france', rival: 'habsburg' }, map: 'lakes', season: 'winter', level: 'normal', help: { guard: 3 },
        before: t('Der 2. Dezember, genau ein Jahr nach Napoleons Krönung zum Kaiser. Über den gefrorenen Teichen liegt Nebel. Österreich und Russland haben zusammen mehr Soldaten als Du.'),
        after: t('Die Sonne von Austerlitz! Österreich muss Frieden schliessen, und das alte Heilige Römische Reich geht wenige Monate später zu Ende.') },
      { name: t('Wagram'), year: 1809, sides: { own: 'france', rival: 'habsburg' }, map: 'river', season: 'summer', level: 'normal', help: { line: 4, fieldgun: 1 },
        before: t('Vor wenigen Wochen hat Erzherzog Karl Napoleon bei Aspern zum ersten Mal geschlagen. Nun geht es noch einmal über die Donau. Diesmal sollen viele Kanonen an einem Ort stehen.'),
        after: t('Die grosse Batterie hat entschieden. Im Jahr darauf heiratet Napoleon die Tochter des Kaisers von Österreich.') },
      { name: t('Waterloo'), year: 1815, sides: { own: 'france', rival: 'england' }, map: 'lakes', season: 'summer', weather: 'showers', level: 'normal', help: { guard: 3, fieldgun: 1 },
        before: t('Napoleon ist von der Insel Elba zurückgekehrt. Es hat die ganze Nacht geregnet, der Boden ist weich. Wellington wartet hinter einem Hügel, und am Abend werden ihm die Preussen helfen. Beeile Dich!'),
        after: t('In Wirklichkeit hat Napoleon hier verloren und musste auf die Insel St. Helena, weit draussen im Atlantik. Heute gehört das Feld Dir.') },
    ],
  },
  {
    id: 'steam', name: t('Dampf und Draht'), about: t('Von Magenta bis zu den ersten Flugzeugen'),
    missions: [
      { name: t('Magenta'), year: 1859, sides: { own: 'france', rival: 'habsburg' }, map: 'river', season: 'summer', level: 'easy', help: { fusilier: 4 },
        before: t('Zum ersten Mal fährt ein ganzes Heer mit der Eisenbahn in den Krieg. Was früher zwei Monate dauerte, geht nun in elf Tagen. Baue zwei Bahnhöfe und lass Deine Soldaten einsteigen.'),
        after: t('Mailand ist frei. Im selben Jahr sucht jemand einen Namen für eine neue, leuchtend rosarote Farbe und nennt sie nach dieser Schlacht. Jeder Farbdrucker kennt sie bis heute.') },
      { name: t('Solferino'), year: 1859, sides: { own: 'france', rival: 'habsburg' }, map: 'lakes', season: 'summer', weather: 'showers', level: 'normal', help: { fusilier: 4, balloon: 1 },
        before: t('Zwei Kaiser führen ihre Heere selbst an, und keiner weiss genau, wo der andere steht. Ein Fesselballon sieht mehr als jeder Reiter. Am Nachmittag zieht ein schweres Gewitter auf.'),
        after: t('Gewonnen, aber am Abend liegen Tausende Verwundete auf dem Feld. Der Genfer Kaufmann Henry Dunant hilft mit den Frauen aus dem Dorf allen, egal welche Uniform sie tragen. Daraus wird das Rote Kreuz.') },
      { name: t('Faschoda'), year: 1898, sides: { own: 'france', rival: 'england' }, map: 'savanna', season: 'summer', level: 'normal', help: { fusilier: 5, maxim: 1 },
        before: t('Zwei Jahre lang ist Hauptmann Marchand quer durch Afrika gezogen, nun steht er am Nil. Da kommen die Engländer den Fluss herauf und wollen dasselbe Fort. Halb Europa hält den Atem an.'),
        after: t('In Wirklichkeit fiel kein Schuss: Die beiden Anführer tranken zusammen ein Glas, und Frankreich zog ab. Sechs Jahre später waren die beiden Länder Freunde. Die Menschen, die dort wohnten, hat niemand gefragt.') },
      { name: t('Das grosse Manöver'), year: 1910, sides: { own: 'france', rival: 'england' }, map: 'lakes', season: 'summer', level: 'normal', help: { fusilier: 4, quickgun: 1, monoplane: 1 },
        before: t('Nur eine Übung, mit Gästen aus England als Gegner. Zum ersten Mal fliegen bei einem Manöver Flugzeuge mit. Die Generäle lachen noch über die Kisten aus Holz und Leinwand. Zeig ihnen, was man von oben sieht.'),
        after: t('Die Generäle lachen nicht mehr. Vier Jahre später beginnt der Erste Weltkrieg, und danach ist nichts mehr, wie es war. Hier hört unser Spiel auf.') },
    ],
  },
  {
    id: 'channel', name: t('Keine Insel mehr'), about: t('England zwischen 1871 und 1912: Romane, Tunnel und Manöver'),
    missions: [
      { name: t('Die Schlacht von Dorking'), year: 1871, sides: { own: 'england', rival: 'france' }, map: 'lakes', season: 'summer', level: 'easy', help: { fusilier: 4 },
        before: t('Eine Schlacht, die es nie gab: In einem Roman landet ein fremdes Heer in England, und niemand ist vorbereitet. Halb London liest ihn und bekommt Angst. Mach es besser als die Leute im Buch!'),
        after: t('Im Buch geht England unter, bei Dir nicht. Der Premierminister schimpfte damals öffentlich über den Roman. Solche Geschichten blieben trotzdem beliebt, bis hin zu Landungen vom Mars.') },
      { name: t('Der Tunnel unter dem Meer'), year: 1882, sides: { own: 'england', rival: 'france' }, map: 'river', season: 'summer', level: 'normal', help: { fusilier: 4 },
        before: t('Von beiden Seiten graben Ingenieure einen Eisenbahntunnel unter dem Ärmelkanal. Dann fragen die Generäle: Und wenn eines Nachts ein ganzes Heer herauskommt? Heute probieren wir es aus. Grabe selbst einen Tunnel!'),
        after: t('In Wirklichkeit wurde das Graben 1882 verboten, aus Angst vor genau diesem Angriff. Erst 1994 fuhren die ersten Züge durch den Kanaltunnel, und heraus kamen nur Reisende.') },
      { name: t('Kleine Boote, grosse Schiffe'), year: 1889, sides: { own: 'england', rival: 'france' }, map: 'strait', season: 'summer', level: 'normal', help: { fusilier: 4 },
        before: t('Frankreich baut kleine, schnelle Torpedoboote. Eines davon kann ein riesiges Schiff versenken, das viel, viel mehr gekostet hat. England antwortet mit noch mehr Schiffen. Baue Panzerkreuzer, bevor Du übersetzt!'),
        after: t('Ab 1889 galt eine Regel: Englands Flotte muss so stark sein wie die beiden nächstgrössten zusammen. Das wurde sehr teuer, denn alle anderen bauten nun auch.') },
      { name: t('Das Boot, das untergehen will'), year: 1904, sides: { own: 'england', rival: 'france' }, map: 'strait', season: 'summer', weather: 'showers', level: 'normal', help: { fusilier: 4 },
        before: t('Ein Schiff, das mit Absicht taucht? Viele Admirale finden Unterseeboote feige und unenglisch. Bei einem Seemanöver vor Portsmouth sollen sie zeigen, was sie können. Baue selbst zwei und warte, bis die Gegner nahe sind.'),
        after: t('Die Mannschaften sagten danach, sie hätten vier Schlachtschiffe versenken können. Im selben Monat aber stiess ein Dampfer mit dem Boot A1 zusammen, und niemand an Bord überlebte. Es war auch ohne Krieg gefährlich dort unten.') },
      { name: t('Blériot landet'), year: 1909, sides: { own: 'england', rival: 'france' }, map: 'lakes', season: 'summer', level: 'normal', help: { fusilier: 4, maxim: 1 },
        before: t('Am 25. Juli fliegt Louis Blériot in einer guten halben Stunde von Frankreich nach Dover, mit einem verletzten Fuss. Alle jubeln, und dann werden sie still: Schiffe allein schützen England nicht mehr. Baue Kanonen, die in den Himmel schiessen!'),
        after: t('„England ist keine Insel mehr“, hiess es in einer Zeitung. Blériot bekam tausend Pfund Preisgeld. Sein Flugzeug hängt heute in Paris in einem Museum.') },
      { name: t('Das Auge am Himmel'), year: 1912, sides: { own: 'england', rival: 'france' }, map: 'savanna', season: 'summer', level: 'normal', help: { fusilier: 4, airship: 1, armoured_car: 1 },
        before: t('Das grosse Herbstmanöver bei Cambridge: General Grierson gegen General Haig, der als der Bessere gilt. Grierson hat ein Luftschiff, das ihm über Funk meldet, was es sieht. Seine eigenen Leute verstecken sich vor den Fliegern unter Bäumen.'),
        after: t('Grierson hat gewonnen, weil er von oben alles sah. Zwei Jahre später war aus der Übung Ernst geworden, und England und Frankreich standen auf derselben Seite. Vor dem Ersten Weltkrieg hört unser Spiel auf.') },
    ],
  },
  {
    id: 'sweden', name: t('Der Löwe aus Mitternacht'), about: t('Von Gustav Adolf bis Karl XII.'),
    missions: [
      { name: t('Riga'), year: 1621, sides: { own: 'sweden', rival: 'poland' }, map: 'river', season: 'summer', play: 'storm', level: 'easy', help: { gunner: 4, cannon: 2 },
        before: t('Riga ist die grösste Stadt an der Ostsee nach Danzig und gehört dem König von Polen. Der ist ein Vetter Deines Königs und möchte selbst König von Schweden sein. Schiesse eine Bresche in die Mauer, bevor Hilfe kommt.'),
        after: t('Nach fünf Wochen öffnet Riga die Tore. Fast neunzig Jahre lang gehört es nun zu Schweden, und zeitweise wohnen dort mehr Leute als in Stockholm.') },
      { name: t('Die Vasa sticht in See'), year: 1628, sides: { own: 'sweden', rival: 'poland' }, map: 'strait', season: 'summer', weather: 'showers', level: 'easy', help: { gunner: 3 },
        before: t('Der König will das schönste und stärkste Schiff der Ostsee: zwei Reihen Kanonen übereinander, dazu Hunderte geschnitzte Figuren. Die Schiffsbauer sagen leise, es sei zu schmal. Baue die Vasa, aber lass sie nicht zu lange am Stück feuern.'),
        after: t('Bei Dir schwimmt sie! Die echte Vasa sank am 10. August 1628 nach gut einem Kilometer, noch im Hafen von Stockholm. 333 Jahre später hat man sie gehoben, und heute steht sie dort in einem Museum.') },
      { name: t('Breitenfeld'), year: 1631, sides: { own: 'sweden', rival: 'habsburg' }, map: 'lakes', season: 'summer', level: 'normal', help: { gunner: 4, cannon: 2 },
        before: t('Seit dreizehn Jahren ist Krieg in Deutschland, und der Feldherr des Kaisers, Graf Tilly, hat noch nie eine grosse Schlacht verloren. Seine Leute stehen in riesigen Vierecken. Deine stehen in dünnen Reihen und schiessen alle auf einmal.'),
        after: t('Die leichten Kanonen und die Salven haben gewonnen. In ganz Europa machen es die Heere nun den Schweden nach.') },
      { name: t('Am Lech'), year: 1632, sides: { own: 'sweden', rival: 'habsburg' }, map: 'river', season: 'summer', level: 'normal', help: { gunner: 4 },
        before: t('Der Fluss ist tief und kalt vom Schnee der Alpen, und drüben wartet Tilly. Der König verspricht jedem, der als Erster hinüberkommt, einen Beutel Gold.'),
        after: t('Im Rauch von nassem Stroh haben sie die Brücke gebaut, und niemand sah es. Der Weg nach München ist frei. Der alte Tilly wurde verwundet und starb zwei Wochen später.') },
      { name: t('Lützen'), year: 1632, sides: { own: 'sweden', rival: 'habsburg' }, map: 'lakes', season: 'winter', level: 'normal', help: { gunner: 4, cavalier: 2 },
        before: t('Ein Morgen im November, und der Nebel ist so dick, dass man kaum das eigene Pferd sieht. Gegenüber steht Wallenstein. Der König reitet immer ganz vorne mit, und er sieht nicht gut. Pass auf ihn auf!'),
        after: t('In Wirklichkeit ritt Gustav Adolf im Nebel mitten unter die Feinde und fiel. Seine Soldaten siegten trotzdem. Seine Tochter Christine wurde Königin, da war sie noch keine sechs Jahre alt.') },
      { name: t('Warschau'), year: 1656, sides: { own: 'sweden', rival: 'poland' }, map: 'river', season: 'summer', level: 'normal', help: { cavalier: 3 },
        before: t('Drei Tage im Juli, am Ufer der Weichsel. Ein neuer König, Karl X. Gustav, steht vor den besten Reitern Europas, den Flügelhusaren. Spiesse und Gewehre gehören hier dicht zusammen.'),
        after: t('Der Angriff der Husaren war gewaltig, aber die Reihen haben gehalten. Lange blieben die Schweden trotzdem nicht: Das ganze Land stand gegen sie auf.') },
      { name: t('Klissow'), year: 1702, sides: { own: 'sweden', rival: 'poland' }, map: 'lakes', season: 'summer', level: 'normal', help: { line: 5, hussar: 2 },
        before: t('Karl XII. ist gerade zwanzig geworden. Er trinkt keinen Wein, schläft auf dem Boden und trägt denselben blauen Rock wie seine Soldaten. Seine Regel ist einfach: nicht lange schiessen, sondern los!'),
        after: t('Nach wenigen Stunden war alles vorbei. Sieben Jahre später verlor er bei Poltawa gegen den Zaren sein ganzes Heer, und Schweden war danach nie mehr eine Grossmacht. Seit 1814 hat es keinen Krieg mehr geführt.') },
    ],
  },
];

export interface Place { campaign: Campaign; at: number }
/** "swiss.2" is the third battle of the Swiss. */
export function placeOf(text: string | null | undefined): Place | null {
  const [, id, number] = /^([a-z]+)\.(\d+)$/.exec(text ?? '') ?? [];
  const campaign = CAMPAIGNS.find((c) => c.id === id);
  const at = Number(number);
  return campaign?.missions[at] ? { campaign, at } : null;
}
export const nameOf = ({ campaign, at }: Place): string => `${campaign.id}.${at}`;
export const missionOf = ({ campaign, at }: Place): Mission => campaign.missions[at]!;
/** The one after it, null after the last. */
export const nextOf = ({ campaign, at }: Place): Place | null => (campaign.missions[at + 1] ? { campaign, at: at + 1 } : null);

export const PROGRESS_KEY = 'rts.campaigns';
/** How many battles of each have been won; only the next one is open. */
export function readProgress(stored: string | null): Record<string, number> {
  let known: unknown = null;
  try { known = JSON.parse(stored ?? '{}'); } catch { /* starts anew */ }
  const won = (id: string, most: number) => {
    const n = Number((known as Record<string, unknown> | null)?.[id]);
    return Number.isInteger(n) ? Math.max(0, Math.min(most, n)) : 0;
  };
  return Object.fromEntries(CAMPAIGNS.map(({ id, missions }) => [id, won(id, missions.length)]));
}
export function progress(): Record<string, number> {
  try { return readProgress(localStorage.getItem(PROGRESS_KEY)); } catch { return readProgress(null); }
}
export function rememberWon({ campaign, at }: Place): void {
  const all = progress();
  all[campaign.id] = Math.max(all[campaign.id]!, at + 1);
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(all)); } catch { /* only for this visit */ }
}

/** What the second and third star are for, the fourth is for the task. The computer playing against itself needs 29 minutes and loses 44 in the median battle. */
export function goalsOf({ level, play }: Mission): { minutes: number; losses: number } {
  const easy = level === 'easy';
  return { minutes: play === 'storm' ? (easy ? 12 : 20) : easy ? 30 : 35, losses: easy ? 25 : 40 };
}
/** In the order in which they are shown. */
export interface Stars { won: boolean; fast: boolean; spared: boolean; /** See `TASKS`. */ task: boolean }
export const starsFor = (place: Place, seconds: number, { lost, deeds }: Pick<Tally, 'lost' | 'deeds'>): Stars => {
  const { minutes, losses } = goalsOf(missionOf(place));
  return { won: true, fast: seconds <= minutes * 60, spared: lost <= losses, task: taskState(TASKS[nameOf(place)]!, deeds).met };
};
export const drawStars = ({ won, fast, spared, task }: Stars): string => [won, fast, spared, task].map((has) => (has ? '★' : '☆')).join('');

export const STARS_KEY = 'rts.stars';
/** Every star that was ever earned stays, also if the next try goes worse. */
export function readStars(stored: string | null): Record<string, Stars> {
  let known: unknown = null;
  try { known = JSON.parse(stored ?? '{}'); } catch { /* starts anew */ }
  const all = known && typeof known === 'object' ? (known as Record<string, Partial<Stars> | null>) : {};
  return Object.fromEntries(CAMPAIGNS.flatMap((campaign) => campaign.missions.flatMap((_, at) => {
    const name = nameOf({ campaign, at });
    const had = all[name];
    return had && typeof had === 'object' ? [[name, { won: had.won === true, fast: had.fast === true, spared: had.spared === true, task: had.task === true }]] : [];
  })));
}
export function stars(): Record<string, Stars> {
  try { return readStars(localStorage.getItem(STARS_KEY)); } catch { return {}; }
}
export function rememberStars(place: Place, now: Stars): void {
  const all = stars();
  const had = all[nameOf(place)];
  all[nameOf(place)] = { won: true, fast: now.fast || !!had?.fast, spared: now.spared || !!had?.spared, task: now.task || !!had?.task };
  try { localStorage.setItem(STARS_KEY, JSON.stringify(all)); } catch { /* only for this visit */ }
}
