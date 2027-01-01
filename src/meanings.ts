import type { Language } from './i18n';

/** What the lines of the peoples mean: the line, then German, then English. One in either language needs only the other. */
const TABLE = `
Yes, my lord?|Ja, mein Herr?|
What is it?|Was gibt es?|
At your service.|Zu Diensten.|
Right away.|Sofort.|
I'm on my way.|Bin schon unterwegs.|
I'll get to work.|Ich mache mich an die Arbeit.|
It shall be done.|Es wird erledigt.|
Ready, sire.|Bereit, Majestät.|
My lord?|Mein Herr?|
Your orders?|Eure Befehle?|
As you command.|Wie Ihr befehlt.|
Forward!|Vorwärts!|
Abso-bloody-lutely!|Aber so was von!|
For England!|Für England!|
Attack!|Angriff!|
Yes, lord?|Ja, Herr?|
Here I am.|Hier bin ich.|
At once.|Sogleich.|
I am going.|Ich gehe.|
To work!|An die Arbeit!|
Ready, lord.|Bereit, Herr.|
What is your will?|Was ist Euer Wille?|
As you wish.|Wie Ihr wünscht.|
For Wessex!|Für Wessex!|
Hold the shield wall!|Haltet den Schildwall!|
Aye, my lord?|Ja, mein Herr?|
Off to work.|Ab an die Arbeit.|
It will be done.|Es wird erledigt.|
Ready!|Bereit!|
Aye?|Ja?|
Aye, sir.|Jawohl, Herr.|
For Scotland!|Für Schottland!|
Charge!|Zum Sturm!|
Freedom!|Freiheit!|
Yes, my king?|Ja, mein König?|
God be with you.|Gott sei mit Euch.|
What are your orders?|Wie lauten Eure Befehle?|
Come on, lads!|Kommt, Jungs!|
For Ireland!|Für Irland!|
Up and at them!|Auf und drauf!|
Oui, monseigneur ?|Ja, gnädiger Herr?|Yes, my lord?
Qu'y a-t-il ?|Was gibt es?|What is it?
À votre service.|Zu Euren Diensten.|At your service.
Tout de suite.|Sofort.|Right away.
J'y vais.|Ich gehe schon.|I'm going.
Au travail !|An die Arbeit!|To work!
Ce sera fait.|Es wird erledigt.|It will be done.
Présent !|Anwesend!|Present!
Présente !|Anwesend!|Present!
Vos ordres ?|Eure Befehle?|Your orders?
Oui ?|Ja?|Yes?
À vos ordres.|Zu Befehl.|At your command.
En avant !|Vorwärts!|Forward!
Pour la France !|Für Frankreich!|For France!
À l'attaque !|Zum Angriff!|Attack!
Grüezi!|Guten Tag!|Good day!
Jo, was isch?|Ja, was ist?|Yes, what is it?
Was bruchsch?|Was brauchst Du?|What do you need?
Sali!|Hallo!|Hello!
Säg nu!|Sag nur!|Go on, tell me!
Ich bi ganz Ohr.|Ich bin ganz Ohr.|I'm all ears.
Bi scho underwägs.|Bin schon unterwegs.|I'm on my way already.
Mach i!|Mache ich!|Will do!
Mir gönd!|Wir gehen!|We're going!
Nume nöd gsprängt!|Nur keine Hetze!|No need to rush!
A d'Arbet!|An die Arbeit!|To work!
Wird gmacht.|Wird gemacht.|It will be done.
S git immer öppis z tue.|Es gibt immer etwas zu tun.|There is always something to do.
Zerscht de Znüni!|Zuerst die Pause am Vormittag!|First the mid-morning snack!
Parat!|Bereit!|Ready!
Da bin i!|Da bin ich!|Here I am!
Was söll i mache?|Was soll ich machen?|What shall I do?
Potz Blitz!|Donnerwetter!|Good heavens!
Los gaht's!|Los geht's!|Here we go!
Vorwärts, marsch!|Vorwärts, marsch!|Forward, march!
Hü, uf d'Socke!|Hopp, macht Euch auf den Weg!|Come on, get moving!
Für d'Eidgenosse!|Für die Eidgenossen!|For the Confederates!
Druf und dra!|Drauf und dran!|Up and at them!
Jetz chlöpft's!|Jetzt knallt's!|Now there will be a bang!
Uf si mit Gebrüll!|Auf sie mit Gebrüll!|At them with a roar!
Jetz isch gnueg Heu dune!|Jetzt reicht es! Wörtlich: Jetzt ist genug Heu unten.|That's enough! Literally: now enough hay is down.
De Freiheit e Gass!|Der Freiheit eine Gasse!|A path for freedom!
Mir gänd nöd na!|Wir geben nicht nach!|We won't give in!
Dur die hohl Gass mues er cho.|Durch diese hohle Gasse muss er kommen.|Through this sunken lane he must come.
Ja, Herr?||Yes, lord?
Was wünscht Ihr?||What do you wish?
Zu Diensten.||At your service.
Sogleich.||At once.
Ich gehe schon.||I'm going.
An die Arbeit!||To work!
Es wird erledigt.||It will be done.
Bereit, mein Herr.||Ready, my lord.
Eure Befehle?||Your orders?
Zu Befehl.||At your command.
Wie Ihr befehlt.||As you command.
Vorwärts!||Forward!
Für Habsburg!||For Habsburg!
Zum Angriff!||Attack!
Já, herra?|Ja, Herr?|Yes, lord?
Hvað er það?|Was gibt es?|What is it?
Til þjónustu.|Zu Diensten.|At your service.
Strax.|Sofort.|At once.
Ég fer af stað.|Ich mache mich auf den Weg.|I'm setting off.
Að verki!|Ans Werk!|To work!
Það skal gert.|Es wird erledigt.|It shall be done.
Tilbúinn.|Bereit.|Ready.
Tilbúin.|Bereit.|Ready.
Hvað skal gera?|Was ist zu tun?|What is to be done?
Já, jarl?|Ja, Jarl?|Yes, jarl?
Eins og þú vilt.|Wie Du willst.|As you wish.
Áfram!|Vorwärts!|Forward!
Fyrir Óðin!|Für Odin!|For Odin!
Til vopna!|Zu den Waffen!|To arms!
Ie, arglwydd?|Ja, Herr?|Yes, lord?
Beth sydd?|Was gibt es?|What is it?
Dw i yma.|Ich bin hier.|I am here.
Ar unwaith.|Sofort.|At once.
Dw i'n mynd.|Ich gehe.|I'm going.
I'r gwaith!|An die Arbeit!|To work!
Fe wnaf i.|Ich mache es.|I'll do it.
Yn barod.|Bereit.|Ready.
Arglwydd?|Herr?|Lord?
Beth yw eich gorchymyn?|Wie lautet Euer Befehl?|What is your command?
Fel y mynnwch.|Wie Ihr wünscht.|As you wish.
Ymlaen!|Vorwärts!|Forward!
Dros y brenin!|Für den König!|For the king!
Ymosodwch!|Greift an!|Attack!
Buyurun?|Bitte sehr?|Yes, please?
Evet, efendim?|Ja, mein Herr?|Yes, my lord?
Emrinizdeyim.|Ich stehe zu Euren Diensten.|I am at your command.
Hemen.|Sofort.|Right away.
Gidiyorum.|Ich gehe.|I'm going.
İş başına!|An die Arbeit!|To work!
Hemen yapıyorum.|Ich mache es sofort.|I'll do it right away.
Hazırım.|Ich bin bereit.|I am ready.
Emriniz?|Euer Befehl?|Your orders?
Evet?|Ja?|Yes?
Emredersiniz.|Wie Ihr befehlt.|As you command.
İleri!|Vorwärts!|Forward!
Padişah için!|Für den Padischah!|For the Padishah!
Hücum!|Angriff!|Charge!
Ano, pane?|Ja, Herr?|Yes, lord?
Co se děje?|Was ist los?|What is going on?
K službám.|Zu Diensten.|At your service.
Hned.|Sofort.|Right away.
Už jdu.|Ich gehe schon.|I'm going.
Do práce!|An die Arbeit!|To work!
Bude to hotovo.|Es wird erledigt.|It will be done.
Připraven.|Bereit.|Ready.
Co poroučíte?|Was befehlt Ihr?|What do you command?
Ano, bratře?|Ja, Bruder?|Yes, brother?
Jak rozkážete.|Wie Ihr befehlt.|As you command.
Vpřed!|Vorwärts!|Forward!
Za pravdu!|Für die Wahrheit!|For the truth!
Hr na ně!|Drauf auf sie!|At them!
Tak, panie?|Ja, Herr?|Yes, lord?
Co się stało?|Was ist geschehen?|What has happened?
Do usług.|Zu Diensten.|At your service.
Już idę.|Ich gehe schon.|I'm going.
Natychmiast.|Sofort.|At once.
Do roboty!|An die Arbeit!|To work!
Zrobi się.|Wird gemacht.|Will do.
Gotów.|Bereit.|Ready.
Jakie rozkazy?|Welche Befehle?|What orders?
Słucham?|Ich höre?|I'm listening?
Tak jest!|Jawohl!|Yes, sir!
Naprzód!|Vorwärts!|Forward!
Za Polskę!|Für Polen!|For Poland!
Do ataku!|Zum Angriff!|Attack!
Ja, herre?|Ja, Herr?|Yes, lord?
Vad är det?|Was gibt es?|What is it?
Till er tjänst.|Zu Euren Diensten.|At your service.
Genast.|Sofort.|At once.
Jag är på väg.|Ich bin unterwegs.|I'm on my way.
Till arbetet!|An die Arbeit!|To work!
Det ska bli gjort.|Es wird erledigt.|It will be done.
Redo.|Bereit.|Ready.
Era order?|Eure Befehle?|Your orders?
Ja?|Ja?|Yes?
Som ni befaller.|Wie Ihr befehlt.|As you command.
Framåt!|Vorwärts!|Forward!
För Sverige!|Für Schweden!|For Sweden!
Till anfall!|Zum Angriff!|Attack!
Adieu !|Grüss Dich! So begrüsst man sich im Welschland.|Hello! A greeting in western Switzerland.
Ça joue !|Passt! Wörtlich: Das spielt.|All good! Literally: it plays.
Y a pas le feu au lac !|Nur keine Eile! Wörtlich: Der See brennt nicht.|No hurry! Literally: the lake is not on fire.
On y va !|Gehen wir!|Let's go!
J'arrive !|Ich komme!|I'm coming!
Ça joue, je m'en occupe.|Passt, ich kümmere mich darum.|All good, I'll take care of it.
Nom de bleu !|Potztausend!|Good grief!
Vive la Suisse !|Es lebe die Schweiz!|Long live Switzerland!
En avant, la Suisse !|Vorwärts, Schweiz!|Forward, Switzerland!
Qu'est-ce qu'il y a ?|Was gibt es?|What is it?
À la soupe !|Die Suppe ist da!|Soup is served!
Ciao, dimmi!|Hallo, sag mir!|Hello, tell me!
Eccomi!|Da bin ich!|Here I am!
Che cosa c'è?|Was gibt es?|What is it?
Subito!|Sofort!|Right away!
Arrivo!|Ich komme!|I'm coming!
Al lavoro!|An die Arbeit!|To work!
Ci penso io!|Ich kümmere mich darum!|I'll take care of it!
Sono pronto!|Ich bin bereit!|I am ready!
Presente!|Anwesend!|Present!
Forza, andiamo!|Los, gehen wir!|Come on, let's go!
Avanti!|Vorwärts!|Forward!
All'attacco!|Zum Angriff!|Attack!
Viva la Svizzera!|Es lebe die Schweiz!|Long live Switzerland!
Forza, ragazzi!|Los, Jungs!|Come on, lads!
Allegra!|Freu Dich! So grüsst man im Engadin.|Rejoice! A greeting in the Engadine.
Viva la Svizra!|Es lebe die Schweiz!|Long live Switzerland!
`;

const all = new Map(TABLE.trim().split('\n').map((row) => { const [line, de, en] = row.split('|'); return [line!, { de: de!, en: en! }]; }));

/** In the language of the player; nothing if it says the same already. */
export const meaningOf = (line: string, language: Language): string | undefined => {
  const meaning = all.get(line)?.[language];
  return meaning === line ? undefined : meaning || undefined;
};
