/**
 * In-app changelog (patch notes).
 *
 * Keep this in sync with the GitHub Release notes passed to
 * scripts/publish-ota.ps1 (`-Notes`). The newest version goes FIRST. Each entry
 * is a short list of user-facing bullet points. Shown:
 *   - as a "What's new in x.y.z" dialog once, right after an OTA update applies;
 *   - on demand from Settings → About → "What's new".
 *
 * Only the running version's notes need to exist for the post-update dialog;
 * older entries are kept so the Settings "What's new" can show recent history.
 *
 * @module app/services
 */

export interface ChangelogEntry {
  version: string;
  /** Short, user-facing bullet points. */
  notes: string[];
  /**
   * When this version was published, as an ISO 8601 UTC string (the GitHub
   * release time). Shown in the "What's new" list. Optional: older entries
   * from before dates were tracked simply omit it.
   */
  date?: string;
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.13.3',
    date: '2026-12-12T02:30:00Z',
    notes: [
      'Learn mode: the words a rule asks you to notice now use the theme colour instead of bold, so the sentence keeps an even rhythm.',
      'Learn mode: a quick check has one Next button, in the footer, instead of two.',
      'Learn mode: the words of a question are dotted and tappable, so “Il y a” and “ici” can be heard and translated.',
      'Word list: “une” is back. Un, une and des all appear in lesson 1.',
      'Word list: a row no longer says “Masculine noun.” under a Masculine badge. The gender is written once.',
      'Learn mode: the tab strip keeps one tab selected, and the tick on the selected tab is easy to read.',
    ],
  },
  {
    version: '1.13.2',
    date: '2026-12-11T22:56:00Z',
    notes: [
      'Learn mode: the top tabs are now Start, Exercises, Word list and To remember. The numbered 1, 2, 3 tabs are gone — they meant nothing.',
      'Learn mode: tap a dotted French word in an example or in a table to hear it and see what it means, in a small bubble right there.',
      'Learn mode: one short line under the first rule teaches you that tap, so you know what to do.',
    ],
  },
  {
    version: '1.13.1',
    date: '2026-12-11T22:35:00Z',
    notes: [
      'Learn mode: tapping a chapter tab no longer skips a quick check you have not answered. The tab takes you to that check, so the recap cannot finish the lesson early.',
      'Learn mode: the review chapter is called “Review” in the tab strip, the same name as on its page.',
    ],
  },
  {
    version: '1.13.0',
    date: '2026-12-11T21:55:00Z',
    notes: [
      'Learn mode has a new header: tap a numbered tab to jump to any rule, then the word list and the recap. Previous and Next sit in the footer, and the left and right arrow keys work too.',
      'Sections are marked with icons instead of “Rule 1”, “Your turn” and “Word list” labels. The recap uses the pin icon.',
      'Lesson 1 lets you hear un and une on their own before un livre or une maison, then des on its own before des livres.',
      'Every lesson now explains its rules: A2, B1 and B2 lessons that only had a word list have a full read, and the A1 lessons were completed.',
      'Word lists match what the lesson actually teaches, and the A1 order was tidied so each lesson only uses words you have already met.',
      'The gender badge no longer claims an article next to a word shown without one.',
    ],
  },
  {
    version: '1.12.0',
    date: '2026-12-11T02:31:40Z',
    notes: [
      'Learn mode now starts on Rule 1. The lesson index page and the top tabs are gone.',
      'The progress bar is back at the top and uses one theme colour. It follows your place in the lesson, including when you go back.',
      'A small outline button opens the lesson map at any time. Rules show one idea per line, and examples are speech bubbles with their own sound button.',
      'A1 lesson 2 now teaches bonne journée, bonne soirée, bonne nuit and à bientôt before its quick checks ask about them.',
      'Press Enter to continue or submit in the exercise screens.',
    ],
  },
  {
    version: '1.11.0',
    date: '2026-12-10T02:25:00Z',
    notes: [
      'Learn mode is now a grammar book: every lesson opens with a table of contents, then rule pages with tables and worked examples, a quick check right after each rule (with the reason), an “À toi” practice page, the word list with audio and a “To remember” page with your quick-check score.',
      'All 62 A1–B2 lessons carry the new pages: 424 quick checks in all.',
      'Answer options now match what you have learned: A1 quizzes offer three choices, A2 and above four, and every wrong option is a word the lesson has already taught — no more guessing at words from much later lessons.',
      'Fixed: A1 lesson 2 (“Hello and goodbye”) asked you to pick between adverbs the course teaches much later. It now practises greetings and goodbyes with the words it teaches, and that adverb drill moved to B1, where the words are known.',
      'Tapping a locked lesson you cannot play yet now scrolls the map back to your current lesson instead of leaving you on a card you cannot open.',
    ],
  },
  {
    version: '1.10.3',
    date: '2026-12-08T21:14:28Z',
    notes: [
      'The close (X) button in every game session is back to its original size and tap target, no longer smaller or restyled.',
      'The session progress bar keeps its place immediately to the right of the X in every mode.',
    ],
  },
  {
    version: '1.10.2',
    date: '2026-12-08T20:53:23Z',
    notes: [
      'Every game mode now shares the same session header: the close button sits on the left and the progress bar runs immediately to its right.',
      'Write, Quiz, Match, Learn, Flashcards, Mix, Builder, Audio Builder, Blanks and the session screen no longer show a title or extra header buttons during play.',
      'Builder progress has one slice per question in the session, including re-asked sentences, so it can no longer fill before the last exercise.',
      'Builder, Quiz and Audio Builder fill their slices green for a correct answer and red for a wrong one.',
    ],
  },
  {
    version: '1.10.1',
    date: '2026-12-08T20:07:10Z',
    notes: [
      'Builder: the header progress bar now turns each exercise green when it is right and red when it is wrong, like Blanks.',
      'Builder: the bar advances after every exercise instead of every two attempts; a sentence re-asked at the end updates its original slice.',
      'Builder: during a phrase session the header now shows only the close button and the progress bar — no title, admin shield or extra buttons.',
    ],
  },
  {
    version: '1.10.0',
    date: '2026-12-08T19:31:58Z',
    notes: [
      'Every game mode now uses the same progress bar in the header and the same bottom answer sheet.',
      'Report a problem is available from the bottom sheet in Blanks, Quiz, Builder, Mix and Audio Builder.',
      'The three-dot menu and its extra actions are gone from game screens.',
      'Builder and Audio Builder no longer show a capitalised duplicate block or reject the right answer because of letter case.',
      'Audio playback no longer fills the console with false “play interrupted” warnings or missing-audio messages.',
      'Explore Numbers: clearer notes for zéro and six, and article cards no longer show the number-one icon or article hints.',
      'Explore: greetings and other sentences without one correct blank are no longer used for multiple-choice questions; they remain in Write, Builder and Match.',
    ],
  },
  {
    version: '1.9.5',
    date: '2026-12-07T14:47:52Z',
    notes: [
      'Blanks: the answer circles are now empty until you pick one — the dot appears on your choice and stays there after Check, so you always see what you tapped.',
      'Blanks: the progress bar moved into the header, with “Choose the missing word” just below it.',
      'Blanks: the three-dots menu is gone from the screen.',
      'Quiz: your picked answer is clearly marked, in green when right and red when wrong.',
    ],
  },
  {
    version: '1.9.4',
    date: '2026-12-07T14:04:48Z',
    notes: [
      'Blanks: the result colours no longer linger — pressing Ok or Next opens the new exercise with a plain dashed box and a clean progress bar.',
      'Blanks: every option now shows its radio dot while you choose, not only once picked.',
      'Blanks: a bit more breathing room between the answered sentence and the Ok/Next button.',
      'Blanks: the “Report a problem” link moved to the top right of the result panel.',
      'Blanks and Mix: sentences keep their closing “?”, “!” and “…”, so questions no longer look like statements.',
      'Blanks and Mix: sentences are no longer cut off, and the correct word is highlighted properly in the result panel.',
    ],
  },
  {
    version: '1.9.3',
    date: '2026-12-07T12:42:43Z',
    notes: [
      'Blanks: the option you pick now stays selected after Check instead of clearing.',
      'Blanks: tap any word of the sentence to hear it and see its translation.',
      'Blanks: the Listen button is gone — tap the words you want to hear.',
      'Blanks: the result panel shows the whole sentence with the correct word underlined.',
      'Blanks: a “Report a problem” button now lives in the result panel, right after you answer. The 3-dots menu is admin-only.',
      'Blanks: the progress bar starts empty, fills one step per checked exercise, and is green for correct, red for wrong.',
      'Feedback: dragging the feedback dialog no longer scrolls the page behind it.',
    ],
  },
  {
    version: '1.9.2',
    date: '2026-12-07T01:36:21Z',
    notes: [
      'Blanks: the sentence no longer flashes the previous answer\'s red or green when you move to the next exercise.',
      'Blanks: after you check, the option you picked takes the result colour — green when right, red when wrong.',
      'Blanks: the grey translation line above the answers is gone, and a new Listen button reads the whole sentence aloud so you can hear the word in its context.',
      'Audio Builder: Check is ready as soon as you place one word, so you can submit a sentence that is shorter than the answer.',
    ],
  },
  {
    version: '1.9.1',
    date: '2026-12-07T00:30:23Z',
    notes: [
      'Blanks: the progress bar now fills as you check each exercise instead of jumping ahead, so the last exercise counts too — the bar is empty on the first one and turns fully green on the last.',
    ],
  },
  {
    version: '1.9.0',
    date: '2026-12-06T23:52:36Z',
    notes: [
      'New Playroom on Home: three alternate games that reuse your existing Write, Quiz and Match levels and progress — Ink Rush, Four Corners and Constellation.',
      'Blanks: a big solid progress bar that turns greener with every exercise, a Check button pinned to the bottom, and the result rising from the bottom in green or red.',
      'Blanks: the Correct / Incorrect line under the answers is gone — the result shows once, in the bottom panel.',
      'Blanks: the word you pick no longer sits in a coloured block — the dashed box around it changes colour instead (green when right, red when wrong).',
    ],
  },
  {
    version: '1.8.6',
    date: '2026-12-06T23:37:59Z',
    notes: [
      'Blanks: the word you pick no longer sits in a coloured block — the dashed box around it changes colour instead (green when right, red when wrong).',
    ],
  },
  {
    version: '1.8.5',
    date: '2026-12-06T23:17:56Z',
    notes: [
      'Blanks: the Correct / Incorrect line under the answers is gone — the result shows once, in the panel at the bottom.',
    ],
  },
  {
    version: '1.8.4',
    date: '2026-12-06T23:03:46Z',
    notes: [
      'Blanks: the progress bar is now solid and turns greener with every exercise — the last slice is full green.',
      'Blanks: the option you choose stays highlighted, and the Check button now sits at the bottom, like Builder. After you Check, the answer rises from the bottom in green (Next) or red (Ok).',
    ],
  },
  {
    version: '1.8.3',
    date: '2026-12-06T22:37:30Z',
    notes: [
      'Blanks: a big progress bar at the top with one slice per exercise, and the blank is now a dashed box that the word you pick fills in, so you read the whole sentence at once.',
      'Blanks: choose an option and confirm with Check, like Write. Your pick stays highlighted after Check.',
      'If a round is stopped because too many answers were wrong, Try again now restarts it on the spot, and a second Leave button takes you back.',
    ],
  },
  {
    version: '1.8.2',
    date: '2026-12-06T19:25:31Z',
    notes: [
      'Builder now has its own card on Home, next to Audio Builder, with a level list and stars like the other games.',
      'After you answer, a bar at the bottom says Correct with a green Next button, or Incorrect with the correct answer and a red Ok button. Your answer stays on screen. This works the same in Builder, Quiz, Quiz Audio, Blanks, Write+, Write++, Audio Builder and Mix.',
      'Buttons now respond when you tap them while the screen is still scrolling.',
      'Messages and confirmations now open as one full-width panel at the bottom of the screen, instead of small boxes or short pop-up notes.',
    ],
  },
  {
    version: '1.8.1',
    date: '2026-12-06T18:05:00Z',
    notes: [
      'After the placement test, a full-screen result shows your level on the A1 to B2 scale and where you stand in grammar, vocabulary, reading and listening.',
      'Match: a tapped word is now selected immediately, and tapping a word is silent. You hear a correct or wrong sound when you finish a pair.',
      'Quiz: Correct and Incorrect now show larger at the top, and the answer options no longer move when it appears.',
      'New on Home: the Playroom, with three extra games on your words: Ink Rush (write), Four Corners (quiz) and Constellation (match). They share the same levels and stars as Write, Quiz and Match.',
    ],
  },
  {
    version: '1.8.0',
    date: '2026-12-06T16:08:38Z',
    notes: [
      'The Arcade is here: 17 new game modes on Home, spread across three worlds — Neon Rush, Aurora Flow and the gold Legend.',
      'Play Learn+, Learn++, Blanks++, Blanks+++, Quiz+, Quiz++, Quiz Audio+, Quiz Audio++, Mix+, Mix++, Match+, Match++, Match Audio+, Match Audio++, Flashcards+, Flashcards++ and Write+++. They use the same lessons as their base exercises.',
      'Every Arcade run adds a score, a streak and a rising multiplier. Your normal progress still counts exactly as before.',
      'Builder drag and drop is smooth again: a block-sized drop ghost and floating preview are back, with no dashed target over occupied slots.',
      'Correct and wrong answers now show a readable result in Quiz, Blanks, Write+, Audio Builder, Mix and Match.',
      'Write+ no longer repeats the same English prompt in one session, and flashcards no longer repeat a card within a round.',
    ],
  },
  {
    version: '1.7.19',
    date: '2026-12-06T03:50:41Z',
    notes: [
      'Write+ and Blanks+ now keep the result on screen: after Check the button turns green with Next, or red with Ok, and waits for you.',
      'Write+ focuses the answer field automatically on every question, and its progress bar is taller with no duplicate bar in the header.',
      'Blanks+ no longer shows radio buttons; your picked option is the only highlight.',
      'The quiz prompt can be tapped to see what it means.',
    ],
  },
  {
    version: '1.7.18',
    date: '2026-12-05T21:25:28Z',
    notes: [
      'Write+ now shows the article in its prompt, for example a chair, and accepts both chaise and une chaise in every practice mode.',
      'Practice list headers now say Write+, Write++ or Blanks+ instead of always saying Blanks.',
      'The new Audio Builder replaces the old Builder: hear a sentence, then rebuild it from word blocks. The sentence stays hidden until you check your answer.',
      'Audio Builder and Quiz Audio open the Explore lesson list or the Duome decks, and Journey Build steps now use the new Audio Builder.',
      'Quiz Audio has a cleaner layout with a rounded progress bar, a full-width Listen button and a simpler skip link.',
      'The end-of-session confirmation now sizes itself to its content, so it no longer opens too tall.',
      'Correct and wrong answer sounds now use the latest recordings at a more comfortable volume.',
    ],
  },
  {
    version: '1.7.17',
    date: '2026-12-05T20:04:22Z',
    notes: [
      'Practice: the Explore and Duolingo tabs now have clear selected and unselected styles.',
      'Blanks+, Write+ and Write++ now take their questions from the lesson you picked. The lesson name is the page title, and the badge shows the CEFR level and lesson number.',
      'Blanks works again on Duolingo and tree levels; typed answers tolerate normal spacing, and each round includes the full set of questions.',
      'The end-of-session sheet now has a visible top edge and more space below the drag handle.',
      'Android Back now closes the end-of-session sheet instead of leaving the exercise. Only Stay or Leave ends the session.',
    ],
  },
  {
    version: '1.7.16',
    date: '2026-12-05T16:47:00Z',
    notes: [
      'Quiz Audio: "Can\'t listen right now" now ends the session cleanly and keeps the score for the words you already answered. If you have not answered any word, it leaves without saving.',
      'Practice: the back button on the level list now returns Home.',
      'Audio lab: clearer lesson headings and a "Generate lesson" run that shows progress, time per item and total time. The official Supertonic and int8 builds have separate tabs, and Slow now produces slower audio.',
      'Blanks+ and Write+ now open correctly from Home, and their back button returns to the screen that opened them.',
      'Fixed a storage leak: old downloaded update bundles could pile up and make the app\'s User Data grow. They are now cleaned up automatically. Old update bundles are no longer downloaded again on every launch. Your learning progress is not affected.',
    ],
  },
  {
    version: '1.7.15',
    date: '2026-12-05T16:30:00Z',
    notes: [
      'New Practice modes in CEFR-test style: Blanks+ (pick the missing word), Write+ (type the word for its meaning) and Write++ (type the missing word in a sentence). They are practice only and do not change your progress.',
      'Blanks and Write use the words from the Explore lessons, so the words match your current level.',
      'Each Explore level page has a "+" row with the extra practice modes. They are optional.',
      'Quiz Audio Builder: listen to a phrase and build it from the words.',
      'Practice can switch between Explore lessons and the Duome decks.',
      'The Blanks header shows the CEFR band and lesson, for example "A1 - Lesson 3", and fits on one row.',
      'Lesson words are registered when the app starts, so they should appear on Home and in Practice after a restart.',
    ],
  },
  {
    version: '1.7.14',
    date: '2026-12-05T03:35:00Z',
    notes: [
      'New optional Quiz Audio mode: listen to a word and pick the one you heard. You can skip a question you cannot hear right now.',
      'The volume reminder now appears only in exercises that need sound, and at most once every 10 minutes.',
      'Audio games (Match Audio and Quiz Audio) are optional for completing a level. The other games still count.',
      'Tapping a word in the A1 quiz opens the same word popup used in Study and Builder.',
      'The End Study sheet fits its content, and its title no longer sits under the drag handle.',
      'Leaving Practice from a finished exercise returns you to the Practice screen.',
      'Leaving a placement test asks you to confirm first, from the close button or the Android back button.',
      'Builder shows a short how-to line on the phrase screen.',
    ],
  },
  {
    version: '1.7.13',
    date: '2026-12-05T01:35:00Z',
    notes: [
      'Words you learn in Explore lessons and Tree now stay saved after you close and reopen the app.',
      'Your words progress is restored on startup.',
    ],
  },
  {
    version: '1.7.12',
    date: '2026-12-04T18:50:00Z',
    notes: [
      '"Your words" now sits inside the Practice section on Home, below the Practice, Grammar and Audio lab cards.',
      'This update also includes a new APK with the startup screen and splash matching the app colours.',
    ],
  },
  {
    version: '1.7.11',
    date: '2026-12-04T18:46:00Z',
    notes: [
      'Explore is now the main learning path on Home. The old Tree and Tree+ screens are retired, and their links open Explore.',
      'Builder+ is retired; its links open the regular Builder.',
      'Green and red answer feedback now plays a short success or buzzer sound on practice screens.',
      'Leaving an exercise with unsaved progress asks you to Stay or Leave.',
      'Explore lessons can be shown as a list or as cards, and grammar lessons are labelled.',
      'The startup screen matches the app colours. The full native splash needs the next APK update.',
    ],
  },
  {
    version: '1.7.10',
    date: '2026-12-04T03:40:00Z',
    notes: [
      'Settings Slow now plays the slow recording on every hearing, so it sounds more natural than a slowed-down clip.',
    ],
  },
  {
    version: '1.7.9',
    date: '2026-12-04T02:58:00Z',
    notes: [
      'Explore+ A1 is re-sequenced: each grammar lesson now comes before the practice lessons that use it. A1 progress in Explore+ restarts.',
      'The starter lessons are now part of A1.',
      'On the fourth hearing of a word, the app plays a slower recording (Normal speed setting only).',
      'Settings: speed is now Normal or Slow.',
      'English translations no longer show notes such as (masculine) or (polite).',
      'Builder: fixes for reverse phrases.',
      'Light mode is easier to read: stronger contrast on borders, buttons and success labels.',
      'Quiz answers stay on screen a little longer before moving on.',
      'Write: the keyboard closes when you leave the exercise.',
      'Match Audio shows an "Untimed" label in place of the timer.',
      'Locked levels on the map are clearer, and the Explore+ grammar subtitle is shorter.',
      'Opening a session with no active session now sends you back to Home with a message.',
      'If the device volume is off or very low, the app shows a reminder to turn it up. This arrives with the next Android app update.',
    ],
  },
  {
    version: '1.7.8',
    date: '2026-12-03T21:58:28Z',
    notes: [
      'Your vocabulary on the home page now counts the same Explore+ words as the Words list.',
    ],
  },
  {
    version: '1.7.7',
    date: '2026-12-03T21:47:34Z',
    notes: [
      'Words: the list now shows only words from Explore+ lessons. Duolingo and Explore words, and words you added yourself, are no longer listed.',
    ],
  },
  {
    version: '1.7.6',
    date: '2026-12-03T21:31:31Z',
    notes: [
      'Audio lab (experimental, from the home page): compare the recorded French clips with Supertonic-3 generated speech. The model downloads once (~360 MB) or can be picked from a folder.',
      'Settings: tap the Version row to open What\'s New. The separate entry has been removed.',
      'Builder: a correct answer no longer replays the sentence you already heard when it appeared.',
      'The app is locked to portrait. This takes effect in the next Android app update.',
    ],
  },
  {
    version: '1.7.5',
    date: '2026-12-03T19:50:08Z',
    notes: [
      'Level pages: the Optional tag now sits on the same line as the game name, with a clearer outline.',
      'Explore+: tapping a level jumps to your current lesson in that level, not its first lesson.',
      'Finished lessons: after reviewing a game, Back returns to the level page once, so you can pick another game.',
    ],
  },
  {
    version: '1.7.4',
    date: '2026-12-03T19:24:00Z',
    notes: [
      'Builder: dragging the first word into an empty answer row shows only the dashed square, with no drop bar.',
      'Explore+: English sentences no longer show notes such as (tu), (vous), (formal) or (masculine).',
    ],
  },
  {
    version: '1.7.3',
    date: '2026-12-03T18:57:17Z',
    notes: [
      'Learn and Builder: one audio button. Words slow down automatically after a few listens.',
      'Audio: every word uses the standard recording; the separate slow recordings are gone.',
      'Translation: "excuse-moi" and "excusez-moi" are accepted for "sorry" and show when tapping a word.',
      'Explore+: the level check appears only when every lesson in that level is done.',
      'Explore+: level colours are back on cards, chips and the listen button.',
      'Write: the End Study dialog matches the other exit dialogs.',
      'Builder: a gap shows where a dragged word will land; one missing word gets a warning before it counts as wrong.',
    ],
  },
  {
    version: '1.7.2',
    date: '2026-12-03T16:51:56Z',
    notes: [
      'Builder: a word already in the answer can be dragged, and a gap shows where it will land.',
      'Builder: a replay button lets you hear the sentence again.',
      'Grammar: "Start here" suggests grammar from the lessons you have just passed.',
      "Grammar: each level's button scrolls to its section without hiding it under the header.",
      'Exit dialogs: the Cancel button is wider, with a clear gap from the other button.',
      'Admin: Complete buttons in Builder, Builder+, Learn and Mix, and slow-audio comparison buttons in Builder and Learn.',
    ],
  },
  {
    version: '1.7.1',
    date: '2026-12-03T04:05:27Z',
    notes: [
      'Builder: the learning-language sentence is read aloud as soon as it appears.',
      'Builder: the "Review" label under the sentence has been removed.',
      'Builder: dragging a word that is already in the answer now follows your finger, like words from the word bank. It drops into place when you let go.',
    ],
  },
  {
    version: '1.7.0',
    date: '2026-12-03T03:41:06Z',
    notes: [
      'Write: the hint button is now yellow. The first press shows how many words the answer has and asks you to try again; the second shows the first word; the third keeps that word and adds the first letter of every word.',
      'Write: when auto-play is on, the word is spoken after a wrong answer too.',
      'Write: a word you hear slowly stays slow after the fourth hearing instead of switching back.',
      'Builder: a wrong attempt turns your words red and shows the correct sentence. Near misses get a specific hint: two swapped words turn orange, and one missing or extra word turns yellow.',
      'Builder: dragging a word off the answer row returns it to the word bank, and tapping right after a drag no longer selects a word by mistake.',
      'Match: every board shows at least four pairs.',
      'The exit dialog highlights Cancel as the main button.',
      'Journey and Practice: the match audio activity has a proper name and icon.',
      'The lesson header matches the Explore+ header, with the same back button and a clear lesson label such as A1 · Lesson 3.',
      'Explore+: returning from a lesson brings you back to the lesson you opened.',
      'Grammar: A2, B1 and B2 now have their own grammar points, linked to each lesson. Pre-A1 and A1 are shown together as A1.',
    ],
  },
  {
    version: '1.6.3',
    date: '2026-12-03T01:08:26Z',
    notes: [
      'The status bar and header no longer overlap: the header now starts below the status bar again on phones where it had moved up.',
      'French agreement tips now use inclusive wording, such as Feminine form: je suis allée, and the grammar shows both masculine and feminine forms.',
      'The nice to meet you translation no longer includes a stray masculine label.',
    ],
  },
  {
    version: '1.6.2',
    date: '2026-12-03T00:16:23Z',
    notes: [
      'Explore and Explore+ now use your chosen theme colour across cards, buttons, progress and lesson screens, with stronger text contrast.',
      'Builder: drag words from the word bank into any position, and get orange feedback for a wrong order or yellow feedback for wrong or missing words. Too many mistakes reveal the answer.',
      'Builder and Builder+: the language flag was removed, and the tap-or-drag hint now stays visible until the phrase is finished.',
      'Blanks: the blank keeps one fixed width and its underline now lines up with the dashed translation underline.',
      'Explore+: the admin reset now says it resets Explore+ progress, not Tree progress.',
      'Learner text no longer shows parenthetical authoring notes like (tu), and phrases such as in the are underlined as one block.',
      'Write hints now reveal all but the last letter before showing the full answer.',
      'The Android status bar now matches the app colour, with no empty gap above the header.',
      'French gare is translated as train station.',
    ],
  },
  {
    version: '1.6.1',
    date: '2026-12-02T22:10:00Z',
    notes: [
      'Returning to the app after switching apps or taking a screenshot brings you back to the screen you were on, instead of the home page.',
      'Explore+ lessons: grammar explanations for A2, B1 and B2 are fuller, with English guidance and French examples.',
      'Explore+ lessons: the drag handle sits a little lower, away from the top edge.',
      'Builder: after a wrong answer in a review, the correct sentence is shown under "The answer was".',
    ],
  },
  {
    version: '1.6.0',
    date: '2026-12-02T19:45:00Z',
    notes: [
      'Write mode has progressive hints: each press of Hints reveals a little more, from the first letter and the word count up to the full answer. Hints no longer show the trailing full stop, question or exclamation mark.',
      'The hint box is a softer colour so it reads well in every theme, including Slate.',
      'Pronunciation: every word and sentence now has a spoken clip, with a random male or female voice for each one. Where no clip exists, the sound button stays quiet instead of showing an error.',
      'Explore+ lessons: the level cards no longer flicker when you tap a CEFR band, and Pre-A1 is shown as A1 (level numbers and your progress are unchanged).',
      "Explore+ lessons: tu/vous is explained before \"s'il vous plait\", and word icons were added.",
      'New searchable grammar hub, with the grammar tip shown in the lesson header.',
      'Home cards are reordered, and bracketed notes are no longer shown as word blocks in Builder.',
      'Tap-to-translate shows only the accepted French answer, and the audio button is rounder.',
      "The 'don't show this word again' option has been removed from Words and study modes.",
      'Glossary: au, aux, du and des are accepted where they belong.',
      'Close buttons in pop-up windows are now on the left, for consistency.',
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-02T03:44:05Z',
    notes: [
      "Alternative correct answers are now accepted. If you write \"salut\" for \"hello\", \"tu\" instead of \"vous\", or another valid variant, Boostionary marks it correct and tells you when it is the natural choice.",
      "Formal and informal are shown as a badge next to the word instead of \"(formal)\" cluttering the translation.",
      "The level page is cleaner: the random word previews and the new-words counter are gone, and the header button opens the complete word list.",
      "The grammar tip now opens a proper grammar page with the rule, a plain-language explanation and examples.",
      "The next activity now follows the order on screen, so after Quiz you get Match, then Match audio, then Write.",
      "Small fixes: the Completed label no longer wraps awkwardly, and the skill headings have room to breathe.",
      "Tap-to-translate now knows the words from the B1 and B2 sentence banks, so fewer words come up blank.",
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-01T19:01:16Z',
    notes: [
      'Builder and Builder+ now mix in the reverse direction: first you build the English meaning of a sentence you can read, then you build the learning-language sentence from English. Early lessons start with the easier direction; later ones mix both in one session.',
      'A wrong answer now counts for half the progress. Each missed exercise comes back once at the end of the session; if you miss it again, the correct answer is shown.',
      'Builder and Builder+ word blocks no longer show the final punctuation, so they do not give away where the sentence ends. The sentence at the top keeps its punctuation.',
      'Explore+ map: Reset progress moved to the top-right corner of the header (admin only), and the admin banner was removed.',
      'Explore+ lessons: the Show words toggle is now a button in the top-right corner of the header.',
    ],
  },
  {
    version: '1.3.78',
    date: '2026-12-01T02:29:44Z',
    notes: [
      'Builder and Builder+ now only show the end-session prompt after you have actually made progress: moved past the first word, placed a word, or completed a group/phrase.',
      'If the progress bar is still empty, Back leaves the activity immediately - no prompt.',
      'The prompt still waits for you: End leaves, while Cancel or Back again keeps you in the activity.',
    ],
  },
  {
    version: '1.3.77',
    date: '2026-11-30T22:37:31Z',
    notes: [
      'Builder and Builder+ now behave like every other mode: once you have opened a group or phrase, Back - even on the activity map - shows the end-session prompt and waits for End.',
      'Moved the back/exit handling into one shared session base that every game mode now uses, so new modes get the same behaviour automatically.',
      'End closes the prompt then leaves; Cancel or Back again stays on the exercise; with nothing started yet, Back leaves immediately.',
    ],
  },
  {
    version: '1.3.76',
    date: '2026-11-30T21:57:33Z',
    notes: [
      'Hardware Back now truly waits for the end-session prompt in every mode: Quiz, Match, Match Audio, Blanks, Mix, Builder, Builder+, Write, Learn and Flashcards.',
      'Pressing Back mid-exercise shows the lose-progress prompt and STAYS on the exercise. Tap End to close the prompt and leave, or Cancel/Back again to keep playing.',
      'With no progress yet, Back leaves immediately - no prompt.',
      'Removed the double back handler that could navigate away while the prompt was still showing.',
    ],
  },
  {
    version: '1.3.75',
    date: '2026-11-30T19:20:00Z',
    notes: [
      'Fixed the hardware Back button in the game modes (Quiz, Match, Match Audio and the others): pressing Back now closes the lose-progress prompt and leaves the exercise - just like Write mode.',
      'Match Audio is back in the Practice mode list: it now opens the Match page in audio mode instead of a broken screen.',
    ],
  },
  {
    version: '1.3.73',
    date: '2026-11-29T19:56:34Z',
    notes: [
      'Upgraded to Angular 22.3 for a faster, more stable base.',
      'Tap-to-translate now explains more words, including "cinéma", "parc", "week-end" and common verb forms like "étudient" and "détestons".',
      'Fixed several build errors in the Mix game, Builder+ back navigation and the shared components.',
    ],
  },
  {
    version: '1.3.72',
    date: '2026-11-29T15:00:00Z',
    notes: [
      'Added unsaved exit guard to all game mode pages and updated routing modules.'
    ],
  },
  {
    version: '1.3.71',
    date: '2026-11-29T14:00:00Z',
    notes: [
      'Fixed unsaved exit guard modal issue when pressing back or close.',
      'Updated OTA build to include latest changes.',
      'Minor bug fixes and UI polish.'
    ],
  },
  {
    version: '1.3.70',
    date: '2026-11-29T00:00:00Z',
    notes: [
      'Implemented UnsavedExitGuard for swipe‑back navigation.',
      'Enhanced OTA update process with better error handling.',
      'Minor UI tweaks and performance improvements.'
    ],
  },
  {
    version: '1.3.69',
    date: '2026-11-26T13:08:00Z',
    notes: [
      'Words with the same meaning are now treated as the same: hello, hi and good morning all match "bonjour" in Match, Match Audio and typed answers, and Quiz never offers two of them as different options.',
      'Builder+ recap: the French phrases are no longer underlined, since their meaning is shown right below.',
    ],
  },
  {
    version: '1.3.68',
    date: '2026-11-26T10:54:00Z',
    notes: [
      'No more "hello / good morning" in the app: every screen now shows the one meaning that fits best. The other meanings appear when you tap the underlined word.',
    ],
  },
  {
    version: '1.3.67',
    date: '2026-11-26T10:24:00Z',
    notes: [
      'Word meanings now live on the sentence: tap an underlined word (or a group like "s\'il vous plaît") to see its meaning in one small popup with an arrow. It closes when you tap elsewhere or move the mouse away.',
      'Write mode prompts have the same tappable words.',
      'Builder: a word you place stays in the bank, greyed out, so the other words never move.',
      'Builder: fixed dragging a placed word to the right.',
      'Builder+: a small gap between placed words and the dashed lines.',
    ],
  },
  {
    version: '1.3.66',
    date: '2026-11-26T01:11:00Z',
    notes: [
      'Tap any French word in a sentence to see its meaning (or meanings), shown right under the word. Tap it again or tap elsewhere to hide it; you can open several at once.',
      'In Builder and Builder+, a new "Word meanings" button lets you tap the word tiles to see what they mean instead of placing them.',
      'Blanks is now one of the games in Explore and Explore+, so a level needs 6 of the 8 games to be complete.',
      'Builder and Builder+ now show a progress bar instead of "1/5", and Builder says "Correct" after each phrase.',
      'Placement test: no listening questions below A2, and a clear beginner is placed after 4 questions. Audio stops when you move on or close the test.',
      'Export my custom cards now saves a .json file. Problem reports are saved and sent later when you are offline, never by email.',
      'After a typo, the Continue button is yellow like the warning.',
    ],
  },
  {
    version: '1.3.65',
    date: '2026-11-23T12:11:10Z',
    notes: [
      'Placement test: the result now simply says where you start and which lesson comes first.',
      'Tests no longer reveal the answers, and each test picks different questions, so a retake is fair.',
      'Listening questions now have real audio.',
      'Test instructions are in your language up to A2 and in French from B1.',
      'The release date is back in "What\'s new".',
    ],
  },
  {
    version: '1.3.64',
    date: '2026-11-23T01:22:30Z',
    notes: [
      'Explore+ now goes up to B2: 20 new B1 and B2 lessons (48 in total).',
      'New placement test: 10–12 questions that adapt to your answers, with an explanation after each one and a summary of your strengths.',
      'Your test result unlocks lessons right away, and a later test never locks anything again.',
      'Tap a locked lesson of a higher level to take a short test for just that level (8–10 questions).',
    ],
  },
  {
    version: '1.3.63',
    date: '2026-11-22T23:50:26Z',
    notes: [
      'Explore+ is new: 28 French lessons by level (Pre-A1, A1, A2), each with its own words and real sentences.',
      'Swipe between big lesson cards; you start on your current lesson, and finished ones are greyed out.',
      'New "Find my level" test puts you in the right lesson: not too easy, not too hard.',
      'Builder, Write and Mix in Explore+ use written sentences instead of generated ones.',
    ],
  },
  {
    version: '1.3.62',
    date: '2026-11-21T23:46:17Z',
    notes: [
      'Getting at least half right now finishes a game (1 star). If more than half go wrong, the game stops with an encouraging message so you can try again.',
      'Match: 3 stars for no mistakes within 3 seconds per pair, the same at every level. Your best time and combo are saved correctly.',
      'An activity stays completed once you earn a star, even if a later play goes worse.',
      'Words show their article in both languages ("le café" = "the coffee"), with a small Masculine / Feminine badge instead of "(m.)".',
      'Mix adapts to you: new words start with recognition, then word blocks, then typing as you get to know them.',
      'Each game has its own colour, and the action buttons look the same everywhere.',
    ],
  },
  {
    version: '1.3.61',
    date: '2026-11-21T02:51:58Z',
    notes: [
      'Explore: the level is shown once, at the top next to "Your vocabulary adventure", instead of on the Core and on every topic card. Topic cards are more compact.',
      'Explore: only the next card has a coloured outline; the others stay clean so your eye goes to what to do next.',
      'Level page: each activity shows the same name, description and icon colour as on the home screen, with more space between the name and its description.',
      'Level page: the title card no longer has an outline, since it is not something you tap.',
    ],
  },
  {
    version: '1.3.60',
    date: '2026-11-20T23:02:42Z',
    notes: [
      'One speaker button everywhere: the snail is gone. The first 3 times you hear a word it plays at normal speed, the 4th is slower, then it starts over.',
      'New animated speaker icon: its sound waves play every time audio plays, including when a page plays a word on its own.',
      'Quiz: wrong answers now come from the same topic (this level and the topic\'s earlier levels), so you can\'t rule one out just because it is about something else.',
      'Explore: the next card or activity has one steady highlight colour everywhere, finished cards look the same grey (Core and topics), and "Start lesson" is gone from the cards.',
      'Explore: the Flashcards review button no longer says "(optional)".',
      'Fixed: refreshing the page on a lesson no longer leaves it stuck on the loading spinner, and it returns to the right level page.',
    ],
  },
  {
    version: '1.3.59',
    date: '2026-11-16T19:46:02Z',
    notes: [
      'Explore and Explore+ now share one level page: tap a Core or topic to see its words, the Learn step and the 7 games. Play Learn, then any 5 of the 7 games, in any order, to complete the level. The other games are optional.',
      'Explore: a Continue button at the bottom plays the next activity for you, whether it is the Core or a topic.',
      'Explore: the next thing to do keeps a steady gold border and a "Start lesson" button; finished ones show a check and fade back so you can focus on what is left.',
      'Explore: the level-complete message no longer repeats itself.',
      'Slow replay: a new snail icon whose sound waves animate while the slow audio plays.',
      'Match: the slow-replay snail is gone from Match and Match Audio (single words do not need it).',
      'Builder+: you now get a recap of the phrases you built when you finish, instead of it closing straight away.',
      'Builder+: the word bank no longer moves while you build (used words stay in place, greyed out), the answer area has one line per row of the bank, and nothing jumps as you place a word.',
      'Builder+: a correct phrase shows the check with the word "Correct", and tapping one of two identical wrong words only blinks the one you tapped.',
    ],
  },
  {
    version: '1.3.58',
    date: '2026-11-16T17:18:00Z',
    notes: [
      'Explore+: tap a topic to open its page, with a Continue button for the next activity, progress bars, a green tint once done, and a highlight on where to carry on.',
      'Explore+: the Core stands out clearly from topics (a bigger purple row with a round badge) and stays purple once completed; the level\'s words are behind a "Show words" toggle.',
      'Flashcards are now an optional review, not a required step to finish a level.',
      'New Practice lists: pick words in Your vocabulary, save them as a list, and practise them from the Home "Practice" card (Mix by default, or any mode).',
      '"Your words" is now "Your vocabulary". Each word shows 3 dots for your last 3 answers, and "Needs practice" puts the words with the most recent mistakes on top.',
      'Your vocabulary: words you add yourself go at the end with a "Custom" label, and the sort and filter menus no longer cover their button.',
      'Slow replay: a new snail button with a ring that fills as the audio plays and ends exactly with it; the normal-speed button shows the same ring.',
      'Quiz: the word plays when each question appears (not again after a right answer), and a quiz no longer gets stuck loading when reopened.',
      'Match: tap a word on the left to hear it. Match Audio: the slow icon no longer drifts off its card.',
      'Mix: your previous answer no longer shows up pre-filled in the next fill-in-the-blank.',
      'Write: the tap-to-peek eye is gone (the hint bulb covers it), and the card matches the Flashcards look.',
      'Builder: the dashed placeholder only shows on an empty row.',
      'Explore: the Home header no longer flashes for a moment when the page opens.',
    ],
  },
  {
    version: '1.3.55',
    date: '2026-11-15T03:20:00Z',
    notes: [
      'New activity: Builder+ — a self-checking phrase builder. Tap the words in the correct order (no Check button); a wrong word blinks red, and a single dashed line shows what\'s left. Available on its own and inside each Explore level.',
      'Audio now matches the text everywhere: words shown with their article (e.g. "le café", "l\'eau") are pronounced in full instead of just the bare noun.',
      'Explore: topics unlock the right way — a topic\'s Level N opens only after you finish Core Level N, and the Core can no longer race ahead of the topics.',
      'Explore: finishing a Core level now points you to the first topic to do next, and finishing a topic highlights the next one.',
      'Flashcards & Quiz: refreshed card look, with the sound button on its own line so long words stay readable; the sound icon gently animates while playing.',
      'Learn: Back now replays the audio, and the slow-replay icon no longer gets ahead of the sound.',
      'Mix: the matching exercise no longer lines the two columns up in the same order, and the quiz word plays its audio automatically.',
      'Every topic now shows a matching emoji at Levels 2 and 3, like Level 1 did.',
      'Settings: the typing-direction option moved under a clearer "Write mode" heading, with tidier spacing.',
    ],
  },
  {
    version: '1.3.54',
    date: '2026-11-14T18:50:00Z',
    notes: [
      'New home layout: the Tree is now "Explore" (your main vocabulary map), plus a stacked "Explore+" view and a "Mix" session that plays a bit of every activity.',
      'Mix: play a mix of activities for a level, one at a time with a Continue step between each.',
      'Explore: finish all of a level (Core + every topic) to unlock the next — a "Level complete!" message appears, the Core pulses, and everything moves up to the new level (earlier levels stay replayable).',
      'Explore: activity buttons are bigger and evenly sized; the level\'s words are tucked behind a "Show words" toggle.',
      'Learn: the word now matches its audio exactly (e.g. "le thé"), the audio button animates while playing, and navigating back/forward no longer triggers the slow version.',
      'Match Audio: no timer (listen at your pace), fairer scoring, and tap the sound again to replay.',
      'Blanks: the word you pick now fills the blank so you can read the full sentence before moving on.',
      'Audio: a one-time reminder to turn your volume on, and a clearer slow-replay (0.6×) button.',
      'Modes that have no content for your language are hidden (Explore is French-only for now).',
    ],
  },
  {
    version: '1.3.53',
    date: '2026-11-13T22:30:00Z',
    notes: [
      'Learn: the first word now plays its audio automatically, cards no longer change height between words, and Continue has a short animation so a double-tap can\'t skip a card.',
      'Learn: nouns are introduced as the bare word (e.g. "café" not "le café") — the article comes back in Write/Builder. Ends with a recap of everything you learned.',
      'Learn & Match Audio: tap the audio a second time to hear it slowly.',
      'Match Audio: scoring no longer penalises the time spent listening (a flawless run now earns full stars), and tapping the selected sound again replays it instead of deselecting.',
      'Builder: place all the words first, then press Check — no more instant red. Smoother drag-and-drop with a clear drop target.',
      'Tree+: opening a topic no longer pushes the card next to it out of place.',
    ],
  },
  {
    version: '1.3.52',
    date: '2026-11-13T21:50:00Z',
    notes: [
      'Tree & Tree+ audio now works fully offline: every word and example sentence has a bundled pronunciation clip, so you can hear them with no internet.',
    ],
  },
  {
    version: '1.3.51',
    date: '2026-11-12T00:30:00Z',
    notes: [
      'New "Learn" step: every Tree level now starts with a quick intro that teaches each word before the drills — meaning + a grammar/usage note for Core words, and an emoji + meaning for early theme words.',
      'New "Match Audio" mode: hear a word or phrase and pick its written translation. Available on its own from the home page and inside Journey, Journey+, Journey++ and the Tree.',
      'Tree Write now also asks you to type short phrases (e.g. "the doctor" → "le médecin"), not just single words, once you\'re past Core 1.',
      'Write: tap the prompt word to reveal its translation when you need a hand.',
      'Tree: known words stop being drilled as single cards (spaced out instead), but still appear inside phrases where they\'re useful.',
      'New "Tree+" layout: the same Tree, shown as a vertical list with progress bars — try it and tell us which you prefer.',
      '"What\'s new" now shows each version\'s publish date.',
    ],
  },
  {
    version: '1.3.50',
    date: '2026-11-10T03:40:08Z',
    notes: [
      'Tree: the Core is now split into small levels of about a dozen words each, so you can start building phrases after Core 1 instead of learning 64 words first.',
      'Tree Builder: it now builds real phrases from the words you\'ve learned — e.g. Core 1 + Education makes "Un professeur et un élève", "C\'est une école", "J\'ai un livre".',
      'Tree: each new Core level adds one idea (être/avoir, describing things, plurals, places, everyday verbs, questions, time…). Themes still have levels 1–3.',
      'Tree Write: gender hints like "(f.)" moved off the French word, so typing "l\'école" is accepted.',
      'Note: Tree progress restarts with the new layout — admin double-tap can fast-forward you.',
    ],
  },
  {
    version: '1.3.49',
    date: '2026-11-09T19:46:46Z',
    notes: [
      'Tree: closing a sub-star now smoothly recenters the main map.',
      'Tree: connector lines no longer show through the dimmed nodes — they correctly pass under them, while staying faintly visible in the open spaces.',
    ],
  },
  {
    version: '1.3.48',
    date: '2026-11-09T19:06:02Z',
    notes: [
      'Tree: tapping the empty space outside an open sub-star now closes it and returns to the main tree.',
    ],
  },
  {
    version: '1.3.47',
    date: '2026-11-09T19:00:16Z',
    notes: [
      'Tree: when a node is expanded, the lines to the other nodes are now hidden instead of showing through the dimmed nodes.',
    ],
  },
  {
    version: '1.3.46',
    date: '2026-11-09T18:52:35Z',
    notes: [
      'Tree: you can now drag to pan around the map and pinch (or scroll) to zoom, so nodes that fall off-screen are reachable.',
      'Tree: when a node is expanded, the lines to the other nodes fade back and no longer cross over them.',
      'Tree admin (testing): double-tap now also works on an individual activity node inside an open sub-star to complete just that activity, as well as on the Core node.',
    ],
  },
  {
    version: '1.3.45',
    date: '2026-11-09T18:34:26Z',
    notes: [
      'Tree: each Core and theme level is now a set of 5 activities (Cards → Quiz → Write → Match → Builder), done in order like Journey. A level is complete only when all 5 are done.',
      'Tapping a node opens a sub-star: that node in the middle with its 5 activity nodes around it. Only one node expands at a time; close it with the X.',
      'Every node now shows its last completed level, so it\'s clear where you are. A theme can only reach the level the Core has reached.',
    ],
  },
  {
    version: '1.3.44',
    notes: [
      'Tree: Core Levels 2 and 3 are now playable. The loop flows end to end: finish Core L1 to open every theme at Level 1; finish Core L2 to open Level 2; finish Core L3 to open Level 3.',
      'Theme lessons now mix in a few Core words you\'ve already learned, so core vocabulary keeps coming back as you practise topics.',
    ],
  },
  {
    version: '1.3.43',
    notes: [
      'Tree: every theme now has Levels 1, 2 and 3 of vocabulary. Open a theme to see all its levels.',
      'Admin (testing): double-tap a theme or the Core node to instantly complete its next available level. A tip shows at the top when admin mode is on.',
      'Tree: the Core node now shows just "Level x" (the redundant "Core" label was removed).',
    ],
  },
  {
    version: '1.3.42',
    notes: [
      'Fixed "What\'s new": it now lists every update again (it had been stuck showing 1.3.30 even after newer updates installed).',
    ],
  },
  {
    version: '1.3.41',
    notes: [
      'Tree: fixed a bug where opening a theme could start a different theme\'s lesson (e.g. Travel launched Education). Each lesson now opens its own words, even when a word is shared across themes.',
    ],
  },
  {
    version: '1.3.40',
    notes: [
      'Tree mode: Core Vocabulary is now a real, playable unit. Core Level 1 is the first node; completing it unlocks the themes; completing three themes unlocks Core Level 2, and so on.',
      'Each theme shows around ten topic words. (The French content is a first draft pending review.)',
    ],
  },
  {
    version: '1.3.39',
    notes: [
      'Tree: the central Core Vocabulary hub is a progress marker and no longer opens a theme when tapped.',
    ],
  },
  {
    version: '1.3.38',
    notes: [
      'Tree mode is now readable: the many skills are grouped into about a dozen themed units around the Core Vocabulary hub. Tap a theme to see its lessons.',
    ],
  },
  {
    version: '1.3.37',
    notes: [
      'New experimental Tree mode: a radial "learning network" map, opened from the home screen. Shares the same progress and exercises as the Journey maps.',
    ],
  },
  {
    version: '1.3.36',
    notes: [
      'Journey++: long chapter names are now readable — they wrap to two lines in both the chapter header and the top title instead of being cut off.',
    ],
  },
  {
    version: '1.3.35',
    notes: [
      'Fixed phone back when returning from a Journey node exercise: it no longer skips past the map straight to Home.',
    ],
  },
  {
    version: '1.3.34',
    notes: [
      'Journey++: the header no longer briefly flashes the wrong chapter when you switch language.',
    ],
  },
  {
    version: '1.3.33',
    notes: [
      'Journey++: more header polish when switching language (the title settles on the on-screen chapter before the view is shown).',
    ],
  },
  {
    version: '1.3.32',
    notes: [
      'Journey++: admin double-tap-to-complete now only works on the current (blue) node. Admin mode is on by default during testing.',
    ],
  },
  {
    version: '1.3.31',
    notes: [
      'Journey++: clearer decorative lines beside chapter titles, more spacing above the active node, and the Continue button now works while the map is still scrolling.',
      'Flashcards: the flip card back is a deeper blue (not red), no flicker when advancing, and no stars on the complete screen.',
    ],
  },
  {
    version: '1.3.30',
    notes: [
      'Journey++ visual polish: cleaner purple rings on the back/flag buttons and locked nodes, decorative lines beside chapter titles, brighter completed nodes with a check + chevron badge, bigger and clearer Quiz and Write icons, larger nodes with the lock tucked into the corner, a more premium blue action button and a more 3D "Continue" button, plus a nicer top progress bar.',
      'The Quiz and Write mode icons are refreshed everywhere they appear (Home, mode lists and the Journey maps).',
    ],
  },
  {
    version: '1.3.29',
    notes: [
      'Fixed icons sometimes failing to load (a blank square instead of the icon).',
      'Journey++: the background illustration now fills the screen properly instead of showing only a strip at the bottom with blue above.',
    ],
  },
  {
    version: '1.3.28',
    notes: [
      'Journey++ tidied up: chapter titles are centred (no number/emoji), the header now shows the section you\'re on plus its progress bar, "N/total" and % completed. Removed the "Great job!" caption and the XP trophy; a locked node now explains itself only when you tap it.',
    ],
  },
  {
    version: '1.3.27',
    notes: [
      'The "lose progress?" prompt on back now also appears in Quiz, Match and Builder (not just Write), when you\'re mid-exercise: back shows it, back again closes it and leaves.',
    ],
  },
  {
    version: '1.3.26',
    notes: [
      'Write mode back flow fixed properly: mid-exercise, back shows the "lose progress?" prompt on the exercise (no longer jumping to the list first). Back again closes it and returns to the list; back again goes Home.',
    ],
  },
  {
    version: '1.3.25',
    notes: [
      'Write mode: fixed the swipe-back still flickering the "lose progress?" prompt — a back swipe now shows it once and a second back closes it cleanly.',
      '"Check for updates" now reports the real result: if the check itself fails it says so (and falls back to a direct check) instead of wrongly claiming you\'re on the latest version.',
    ],
  },
  {
    version: '1.3.24',
    notes: [
      'Fixed the back gesture / hardware back across the exercises: in Write it now shows the "lose progress?" prompt once (no more flicker loop), and from Flashcards, Quiz, Match and Blanks — whether started from the level list or a Journey map — back now returns to where you came from instead of jumping to the home screen.',
    ],
  },
  {
    version: '1.3.23',
    notes: [
      'Admin/testing: a temporary "Level 0" (2 quick words) now appears at the top of every mode\'s level list when dev tools are on, for fast testing. It saves no progress and is invisible to normal users.',
    ],
  },
  {
    version: '1.3.22',
    notes: [
      'Journey++: the "go to current" button now jumps on the first tap even while the page is still scrolling, and its arrow points up or down depending on where the current node is.',
    ],
  },
  {
    version: '1.3.21',
    notes: [
      'Blanks (fill-in-the-blank) now works for Dutch too — short sentences are built from your Dutch words, so you can test the mode. It\'s on the Home screen when Dutch is your learning language.',
    ],
  },
  {
    version: '1.3.20',
    notes: [
      'Your words: the list now refreshes right after a lesson (no need to reopen the app), and the speaker actually plays the word.',
      'Your words: a slower-replay button appears after you play a word twice.',
      'Journey++: tapping a locked node now tells you why it\'s locked.',
      'Journey++: removed the small lock icon after a chapter title, and the "jump to current" button now works on the first tap even while the page is still scrolling.',
      'Clearer "play slower" icon across the exercises.',
      'Between-round message is now accurate — it only says a round focuses on your missed words when it actually does.',
    ],
  },
  {
    version: '1.3.19',
    notes: [
      'Fixed the phone back gesture re-opening an exercise after you finished it — back now returns to the previous screen properly.',
    ],
  },
  {
    version: '1.3.18',
    notes: [
      'Your words: tap the speaker on a row to hear the word (tap elsewhere still opens its options).',
      'Journey++: chapter titles have more room (removed the word count), and the "jump to current" button now stays put above the bar instead of scrolling.',
    ],
  },
  {
    version: '1.3.17',
    notes: [
      'Write mode: the keyboard now stays open after you answer (you just can\'t edit a graded answer until you continue).',
      'Your words: the list refreshes right after a session, shows only the colour dot (counts and % hidden), and the colour now reflects accuracy — green above 70%, yellow 50–70%, red below 50%.',
      'Removed the round counter (1/5…) from exercise headers — the level ring already shows round progress.',
      'Fixed the swipe-back gesture re-opening an exercise after you finished it.',
    ],
  },
  {
    version: '1.3.16',
    notes: [
      'Journey/Journey+/Journey++: fixed the back gesture — leaving a map after playing a few nodes no longer walks back through old exercises; one back press leaves the map.',
    ],
  },
  {
    version: '1.3.15',
    notes: [
      'Flashcards: re-studying a word now updates its colour — mark a red word "know it" and it turns green (the latest rating wins).',
      'Flashcards: new "Practice what I don\'t know" button drills up to 20 of your red words; marking one "know it" turns it green in its level.',
      'Fixed the progress bar at the top of an exercise sometimes not showing until you switched theme.',
    ],
  },
  {
    version: '1.3.14',
    notes: [
      'Write mode: after you answer, the input locks (you can no longer edit a judged answer) and you tap Continue to move on.',
      'Write mode: a correct answer now waits for you to tap Continue instead of jumping to the next card on its own.',
    ],
  },
  {
    version: '1.3.13',
    notes: [
      'Admin → How it works now explains when a typed answer is accepted as a typo or accent slip, and corrects the star rules.',
    ],
  },
  {
    version: '1.3.12',
    notes: [
      'Write mode: small typos (one letter off) and missing accents are now accepted, with a note — like Duolingo — so a slip no longer blocks you.',
      'Write mode: a "Previous mistake" marker shows when a word you missed earlier comes back around.',
      'Journey: the connecting line no longer shows through the locked stops.',
    ],
  },
  {
    version: '1.3.11',
    notes: [
      'Fixed the "What\'s new" page crashing when opened. It now opens correctly and shows the full version history.',
    ],
  },
  {
    version: '1.3.10',
    notes: [
      'Fixed the blank screen on launch — a startup crash introduced with the "What\'s new" page is resolved, so the app opens reliably every time.',
    ],
  },
  {
    version: '1.3.9',
    notes: [
      'Fixed the blank screen on relaunch and the app being stuck on an old version: updates now correctly replace the previous one instead of a stale copy lingering after reinstall.',
      'Catching up: Write mode focuses the answer box on open; swipe typing and keyboard suggestions work; Journey+ and Journey++ scroll through all chapters continuously; the full "What\'s new" history page.',
    ],
  },
  {
    version: '1.3.8',
    notes: [
      'Fixed a black screen that could appear after installing a new app build — the app now always falls back to its built-in version instead of getting stuck on an old downloaded update.',
    ],
  },
  {
    version: '1.3.7',
    notes: [
      'Write mode: the answer box is now focused the moment the screen opens, so you can start typing right away (no more tapping the field first).',
      '"What\'s new" is now a full page showing every version\'s changes, so you never miss updates that landed between app opens.',
    ],
  },
  {
    version: '1.3.6',
    notes: [
      'Write mode: swipe/glide typing and the keyboard\'s suggestion dictionary now work again.',
      'Journey++: all chapters now flow in one continuous scroll — just keep scrolling, no more chapter arrows. The language picker shows just the flag.',
      'Journey+ and Journey++: the map now auto-scrolls to the next step when you finish one.',
      'Journey: the trail now connects through the centre of each stop for a cleaner path.',
      'Builder: dragging a word to a later position now works, and fixed a bug where it could open to a blank screen.',
    ],
  },
  {
    version: '1.3.5',
    notes: [
      'New "Journey++" map: a polished, high-fidelity version of the journey with a night-sky scene, glowing stops and a redesigned progress bar.',
      'Open it from the home screen — the classic Journey and Journey+ are still there so you can compare.',
    ],
  },
  {
    version: '1.3.4',
    notes: [
      'Write mode: the keyboard no longer closes when you tap elsewhere (e.g. to hear the audio) — only tapping the header closes it.',
      'Write mode: the keyboard no longer shows a number row.',
      'Write mode: the wrong answer is no longer repeated inside the card — it stays visible in the input below.',
    ],
  },
  {
    version: '1.3.3',
    notes: [
      'Flashcards: simpler rating — tap 👎 (don\'t know) or 👍 (know it). The "so-so" option was removed.',
      'Flashcards: the level list no longer shows the "so-so" state.',
      'Flashcards: each level now has only that skill\'s words — no more repeated words across levels.',
    ],
  },
  {
    version: '1.3.2',
    notes: [
      'Flashcards: the level ring now shows your progress over the whole level — unstudied words stay grey instead of one word filling the whole circle.',
      'Builder: the group tiles are now the same size, so a long name no longer towers over its row.',
      'Fixed the "What\'s new" dialog showing "<br>" instead of line breaks.',
    ],
  },
  {
    version: '1.3.1',
    notes: [
      'Builder: the word bank now includes a few extra words, so building a phrase isn\'t just "tap every chip".',
      'Builder: dragging a word to reorder it is smoother and you can see the word move with your finger.',
      'Settings: new "Delete learning data" option wipes progress and added words for the current language (with a confirmation).',
    ],
  },
  {
    version: '1.3.0',
    notes: [
      'New: patch notes — see what changed after each update (here and in Settings → About → What\'s new).',
      'Updates now confirm with a "What\'s new" dialog after applying.',
      'Journey now looks right in the Light theme (chapters were dark).',
      'Match: you can tap the next pair immediately after a correct match.',
      'Write: the answer field stays editable after a wrong answer so the keyboard stays open.',
      'Feedback reports carry your tester name so issues show who reported them.',
    ],
  },
  {
    version: '1.2.9',
    notes: [
      'Feedback: reports now include a tester name (set it in Settings) so GitHub issues show who sent them.',
    ],
  },
  {
    version: '1.2.8',
    notes: [
      'Write mode: the keyboard now opens when you enter an exercise and reopens after a wrong or misspelled answer.',
    ],
  },
  {
    version: '1.2.7',
    notes: [
      'After an update applies, the app confirms the new version on the home screen.',
    ],
  },
  {
    version: '1.2.6',
    notes: [
      'Write mode: the keyboard stays open when moving on after a correct answer.',
    ],
  },
  {
    version: '1.2.5',
    notes: [
      'Write mode: fixed accented words being cut (e.g. "café"); removed the number row from the keyboard.',
    ],
  },
];

/** Notes for a specific version, or null if none are recorded. */
export function changelogFor(version: string): ChangelogEntry | null {
  return CHANGELOG.find(e => e.version === version) ?? null;
}

/** The newest recorded changelog entry. */
export function latestChangelog(): ChangelogEntry | null {
  return CHANGELOG[0] ?? null;
}
