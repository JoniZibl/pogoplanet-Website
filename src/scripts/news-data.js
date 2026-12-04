/* ==========================================================================
   POGO PLANET – devlog entries (newest first). Used by the home page teaser
   and by news.html. Images are paths below src/assets/game/.
   ========================================================================== */
window.PP_NEWS = [
  {
    id: "launch-polish", date: "2026-12-04", tag: "Update", img: "shots/mainmenu.webp",
    en: {
      title: "Friends, cloud saves and a smoother launch",
      teaser: "Add friends by code, keep your progress in the cloud and enjoy a game that runs noticeably smoother on older phones.",
      body: [
        "<b>Friends.</b> Every player now has a six-character friend code. Add friends, see who is online and jump straight into their lobby.",
        "<b>Cloud save.</b> Link your progress to Google and pick it up on a new phone – hats, sticks, coins, crystals and medals included.",
        "<b>Rejoin.</b> Lost connection in an online match? Guests can now rejoin the lobby, and the host can restart the relay without kicking everyone.",
        "<b>Performance.</b> Three rounds of optimisation: static platforms, preloaded sounds and fewer GPU passes. Older devices feel a lot smoother.",
        "<b>Your data, your call.</b> You can now delete your online account right inside the game under Settings → Credits.",
      ],
    },
    de: {
      title: "Freunde, Cloud-Spielstand und ein flüssigerer Start",
      teaser: "Freunde per Code hinzufügen, Fortschritt in der Cloud sichern – und das Spiel läuft auf älteren Handys spürbar flüssiger.",
      body: [
        "<b>Freunde.</b> Jeder Spieler hat jetzt einen sechsstelligen Freundes-Code. Füge Freunde hinzu, sieh, wer online ist, und spring direkt in ihre Lobby.",
        "<b>Cloud-Spielstand.</b> Verknüpfe deinen Fortschritt mit Google und spiel auf einem neuen Handy weiter – mit Hüten, Sticks, Münzen, Kristallen und Medaillen.",
        "<b>Wieder beitreten.</b> Verbindung im Online-Spiel verloren? Gäste können der Lobby jetzt wieder beitreten, und der Host kann neu starten, ohne alle rauszuwerfen.",
        "<b>Performance.</b> Drei Runden Optimierung: statische Plattformen, vorgeladene Sounds und weniger GPU-Durchgänge. Ältere Geräte laufen deutlich flüssiger.",
        "<b>Deine Daten, deine Entscheidung.</b> Du kannst dein Online-Konto jetzt direkt im Spiel löschen: Einstellungen → Mitwirkende.",
      ],
    },
  },
  {
    id: "online", date: "2026-11-30", tag: "Online", img: "shots/worldmap.webp",
    en: {
      title: "Online mode: hop through the world together",
      teaser: "Flip the online switch, open a lobby and explore the world map with your friends.",
      body: [
        "A new <b>online switch</b> in the main menu takes you into a lobby. Invite friends, pick a level from the shared world map and play it together.",
        "Community maps work online, too – moving blocks and physics objects stay in sync for everyone.",
        "The host can remove players, and foreign player names are filtered.",
        "Community maps can now be <b>reported</b>, and you can block a map's creator so you never see their maps again.",
        "The online panel is fully translated into all 10 languages.",
      ],
    },
    de: {
      title: "Online-Modus: gemeinsam über die Welt hüpfen",
      teaser: "Online-Schalter an, Lobby öffnen und die Weltkarte mit Freunden erkunden.",
      body: [
        "Ein neuer <b>Online-Schalter</b> im Hauptmenü bringt dich in eine Lobby. Lade Freunde ein, wählt ein Level auf der gemeinsamen Weltkarte und spielt es zusammen.",
        "Auch Community-Maps laufen online – bewegliche Blöcke und Physik-Objekte bleiben für alle synchron.",
        "Der Host kann Mitspieler entfernen, und fremde Spielernamen werden gefiltert.",
        "Community-Maps lassen sich jetzt <b>melden</b>, und du kannst den Ersteller einer Map blockieren.",
        "Das Online-Panel ist komplett in alle 10 Sprachen übersetzt.",
      ],
    },
  },
  {
    id: "languages-album", date: "2026-11-08", tag: "Update", img: "skaboo/CrystalSkaboo.webp", imgFit: "contain",
    en: {
      title: "10 languages, the Skaboo album and a crystal surprise",
      teaser: "POGO PLANET now speaks 10 languages. Plus: a Skaboo album to fill and a tiny ruby Skaboo worth hunting.",
      body: [
        "On first launch you pick your language: English, German, Spanish, French, Italian, Portuguese, Dutch, Turkish, Polish or Indonesian.",
        "<b>Skaboo album.</b> Squash a Skaboo for the first time and it gets its own page. Complete a page for coins and a crystal.",
        "<b>Crystal Skaboo.</b> A tiny ruby Skaboo drops in once every 20 minutes of play. Catch it for a crystal.",
        "<b>Coin rain</b> – every now and then it rains coins. Grab what you can.",
        "<b>Map editor:</b> every map gets its own world (sky, ground, deco), a settings window, an intro text and a reward for whoever beats it.",
      ],
    },
    de: {
      title: "10 Sprachen, das Skaboo-Album und eine Kristall-Überraschung",
      teaser: "POGO PLANET spricht jetzt 10 Sprachen. Dazu: ein Skaboo-Album zum Füllen und ein winziger Rubin-Skaboo, der sich lohnt.",
      body: [
        "Beim ersten Start wählst du deine Sprache: Englisch, Deutsch, Spanisch, Französisch, Italienisch, Portugiesisch, Niederländisch, Türkisch, Polnisch oder Indonesisch.",
        "<b>Skaboo-Album.</b> Springst du einen Skaboo zum ersten Mal kaputt, bekommt er seine eigene Seite. Volle Seite = Münzen und ein Kristall.",
        "<b>Kristall-Skaboo.</b> Ein winziger Rubin-Skaboo taucht alle 20 Minuten Spielzeit auf. Fang ihn für einen Kristall.",
        "<b>Münzregen</b> – ab und zu regnet es Münzen. Schnapp dir, was du kriegen kannst.",
        "<b>Map-Editor:</b> Jede Map bekommt ihre eigene Welt (Himmel, Boden, Deko), ein Einstellungsfenster, einen Einführungstext und eine Belohnung für alle, die sie schaffen.",
      ],
    },
  },
  {
    id: "race-shop", date: "2026-11-06", tag: "Big update", img: "levels/LevelNormal_4.webp",
    en: {
      title: "Race mode, a brand-new body and the shop",
      teaser: "Grand Prix cups, quick races against AI, a pogo that squashes when he lands – and 25 new sticks.",
      body: [
        "<b>Race.</b> Win Grand Prix cups of three tracks or start a quick race on any level – even on your own editor maps.",
        "<b>New body.</b> The pogo player is now a living rig: knees bend on landing, arms follow the stick, the head nods.",
        "<b>Skaboo transformation.</b> Special platforms turn you into a Skaboo you fling around with slingshot controls.",
        "<b>New level pieces:</b> ferris wheels, suspension bridges, conveyor blocks, marble switches and magic orbs.",
        "<b>Shop &amp; rarities.</b> Hats and sticks now have four rarity tiers. 25 new common sticks join the collection, epic and legendary ones with their own effects.",
        "<b>Achievements</b> and full <b>controller navigation</b> in every menu.",
      ],
    },
    de: {
      title: "Race-Modus, ein ganz neuer Körper und der Shop",
      teaser: "Grand-Prix-Cups, schnelle Rennen gegen KI, ein Pogo, der beim Landen in die Knie geht – und 25 neue Sticks.",
      body: [
        "<b>Race.</b> Gewinne Grand-Prix-Cups mit drei Strecken oder starte ein schnelles Rennen auf jedem Level – sogar auf deinen eigenen Editor-Maps.",
        "<b>Neuer Körper.</b> Der Pogo ist jetzt lebendig: Die Knie federn beim Landen, die Arme folgen dem Stick, der Kopf nickt.",
        "<b>Skaboo-Verwandlung.</b> Spezielle Plattformen verwandeln dich in einen Skaboo, den du mit Schleuder-Steuerung herumschleuderst.",
        "<b>Neue Level-Teile:</b> Riesenräder, Hängebrücken, Förderblöcke, Murmel-Schalter und magische Kugeln.",
        "<b>Shop &amp; Seltenheiten.</b> Hüte und Sticks haben jetzt vier Seltenheitsstufen. 25 neue Common-Sticks kommen dazu, epische und legendäre mit eigenen Effekten.",
        "<b>Erfolge</b> und volle <b>Controller-Steuerung</b> in allen Menüs.",
      ],
    },
  },
  {
    id: "ai-rivals", date: "2026-10-15", tag: "Race", img: "levels/LevelEasy_4a.webp",
    en: {
      title: "AI rivals that learned to pogo",
      teaser: "The race opponents aren't scripted – they really bounce, and they learned every level jump by jump.",
      body: [
        "Every AI rival is a real physical pogo pressing the same single button you do.",
        "They learned the levels from recorded runs: which jumps to take, when to tap, how to chain springboards.",
        "Race quests now pit you against up to 7 opponents at once – starting shoulder to shoulder on the line.",
      ],
    },
    de: {
      title: "KI-Gegner, die Pogo gelernt haben",
      teaser: "Die Race-Gegner sind nicht geskriptet – sie springen wirklich und haben jedes Level Sprung für Sprung gelernt.",
      body: [
        "Jeder KI-Gegner ist ein echter Physik-Pogo, der denselben einen Knopf drückt wie du.",
        "Sie haben die Level aus aufgezeichneten Läufen gelernt: welche Sprünge, wann tippen, wie man Sprungbretter verkettet.",
        "Race-Quests schicken dich jetzt gegen bis zu 7 Gegner gleichzeitig – Schulter an Schulter an der Startlinie.",
      ],
    },
  },
  {
    id: "xp-quests", date: "2026-10-08", tag: "Update", img: "levels/LevelEasy_6.webp",
    en: {
      title: "XP, quests and breakable Skaboos",
      teaser: "Every perfect tap and every loop now earns XP. Level up, unlock the menu machines and take on daily and weekly quests.",
      body: [
        "<b>XP levels</b> with a reward road: coins, crystals, vouchers and cosmetics – never pay-to-win.",
        "Menu machines unlock step by step as you level up.",
        "<b>Daily &amp; weekly quests</b> on a brand-new quest board (with a flickering lamp).",
        "Blue Skaboos are now <b>breakable</b> – bounce on them with your stick until they crack.",
        "New: a daily <b>wheel of fortune</b> in the main menu.",
      ],
    },
    de: {
      title: "XP, Quests und zerbrechliche Skaboos",
      teaser: "Jeder Perfect Tap und jeder Looping gibt jetzt XP. Steig auf, schalte die Menü-Automaten frei und meistere tägliche und wöchentliche Quests.",
      body: [
        "<b>XP-Stufen</b> mit Belohnungsstraße: Münzen, Kristalle, Gutscheine und Kosmetik – niemals Pay-to-Win.",
        "Die Automaten im Menü schalten sich nach und nach mit deiner Stufe frei.",
        "<b>Tägliche &amp; wöchentliche Quests</b> auf einem neuen Quest-Brett (mit flackernder Lampe).",
        "Blaue Skaboos sind jetzt <b>zerbrechlich</b> – spring mit dem Stick auf sie, bis sie zerspringen.",
        "Neu: ein tägliches <b>Glücksrad</b> im Hauptmenü.",
      ],
    },
  },
  {
    id: "menus", date: "2026-10-04", tag: "Update", img: "worlds/bg1.webp",
    en: {
      title: "New menus, new pause screen, new feel",
      teaser: "A fresh settings menu, a pause menu in every level, screen shake on head hits and the new game colours.",
      body: [
        "The settings menu was rebuilt from scratch, and every level got the new pause menu.",
        "Landing on your head now shakes the screen – you'll feel it.",
        "The whole game moved to the new colour palette you see on this website.",
      ],
    },
    de: {
      title: "Neue Menüs, neuer Pausenbildschirm, neues Gefühl",
      teaser: "Ein frisches Einstellungsmenü, ein Pausenmenü in jedem Level, Screen Shake bei Kopflandungen und die neuen Spielfarben.",
      body: [
        "Das Einstellungsmenü wurde komplett neu gebaut, und jedes Level hat das neue Pausenmenü bekommen.",
        "Landest du auf dem Kopf, wackelt jetzt der Bildschirm – das spürst du.",
        "Das ganze Spiel hat die neue Farbpalette bekommen, die du auch auf dieser Website siehst.",
      ],
    },
  },
  {
    id: "hard-boss", date: "2026-01-07", tag: "v0.9.3", img: "levels/LevelHard_10.webp",
    en: {
      title: "The Hard world boss",
      teaser: "Anti-gravity balls, flying Skaboos – the boss of the Hard world forgives nothing.",
      body: [
        "The final boss of the Hard world got a whole new set of attacks: anti-gravity balls that turn your movement upside down and flying Skaboos that keep the pressure on.",
        "There are only two ways to hurt him: land right on top of him, or collect the golden anti-gravity bullets.",
      ],
    },
    de: {
      title: "Der Boss der Hard-Welt",
      teaser: "Anti-Gravitations-Kugeln, fliegende Skaboos – der Boss der Hard-Welt verzeiht nichts.",
      body: [
        "Der Endboss der Hard-Welt hat neue Attacken: Anti-Gravitations-Kugeln, die deine Bewegung auf den Kopf stellen, und fliegende Skaboos, die ständig Druck machen.",
        "Verletzen kannst du ihn nur auf zwei Wegen: direkt auf ihn springen oder die goldenen Anti-Gravity-Bullets einsammeln.",
      ],
    },
  },
  {
    id: "practice", date: "2026-01-03", tag: "v0.9.2", img: "levels/LevelEasy_8a.webp",
    en: {
      title: "Practice mode with slow motion",
      teaser: "Slow the game down with a slider to train tricky jumps.",
      body: [
        "Practice mode lets you slow the game down; a slider shows the current speed in percent.",
        "To keep things fair, practice runs can't finish a map or save a best time – switching it off restarts the level.",
      ],
    },
    de: {
      title: "Übungsmodus mit Zeitlupe",
      teaser: "Verlangsame das Spiel per Regler und trainiere knifflige Sprünge.",
      body: [
        "Im Übungsmodus kannst du das Spiel verlangsamen; ein Regler zeigt die Geschwindigkeit in Prozent.",
        "Damit es fair bleibt, kannst du im Übungsmodus keine Map beenden und keine Bestzeit speichern – beim Ausschalten startet das Level neu.",
      ],
    },
  },
  {
    id: "perfect-tap", date: "2025-12-22", tag: "v0.9.1", img: "levels/LevelEasy_4.webp",
    en: {
      title: "Perfect Tap boost and medal panel",
      teaser: "Tap in the last 0.1 seconds before landing for a speed boost – and chain them into combos.",
      body: [
        "Right before you land you have a tiny 0.1-second window. Tap once, briefly – nail it and the bounce gets a boost.",
        "Chain perfect taps for bigger boosts: 1.6× for the first three, 1.9× from four, 2.2× from seven and more beyond.",
        "Every level now starts with a medal panel showing the times for bronze, silver and gold.",
      ],
    },
    de: {
      title: "Perfect-Tap-Boost und Medaillen-Panel",
      teaser: "Tippe in den letzten 0,1 Sekunden vor der Landung für einen Speed-Boost – und reih sie zu Combos.",
      body: [
        "Kurz vor der Landung hast du ein winziges Fenster von 0,1 Sekunden. Tipp einmal kurz – triffst du es, bekommt der Sprung einen Boost.",
        "Mehrere Perfect Taps in Folge geben mehr Boost: 1,6× für die ersten drei, 1,9× ab vier, 2,2× ab sieben und mehr.",
        "Jedes Level startet jetzt mit einem Medaillen-Panel mit den Zeiten für Bronze, Silber und Gold.",
      ],
    },
  },
];
