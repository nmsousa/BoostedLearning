/**
 * Teaching content for the A1 lessons, written as grammar-book spreads.
 *
 * A lesson with a `teaching` block (authored inline or here) reads one page per
 * rule and answers that rule's quick checks straight away, in one continuous
 * flow (see lesson-teaching.ts). Lessons without one keep the plain word list,
 * so this file can grow lesson by lesson without breaking anything.
 *
 * Every check uses ONLY words the course has taught by that lesson, and every
 * option is a plausible rival of the answer — never a word from a later lesson.
 *
 * @module explore-plus/lessons/teaching-a1
 */
import type { LessonTeaching } from './lesson-types';
import { check, rule } from './teaching-utils';

export const TEACHING_A1: Record<string, LessonTeaching> = {
  'a1-02': {
    sections: [
      rule(
        'Règle 1',
        'Bonjour, or salut?',
        'French has two daytime greetings. Bonjour works with everybody, at any hour before the evening. Salut is for friends and family only, and the same word also means bye.',
        {
          table: {
            head: ['', 'Who', 'When'],
            rows: [
              ['bonjour', 'everyone', 'morning and afternoon'],
              ['bonsoir', 'everyone', 'evening'],
              ['salut', 'friends, family', 'day or night'],
            ],
          },
          watch: 'Salut with a shop assistant sounds too familiar: keep bonjour for people you do not know.',
          checks: [
            check('___, madame.', 'Good morning, madam.', 'Bonjour', ['Bonjour', 'Salut'], 'A stranger gets bonjour.'),
            check('___, ça va?', 'Hi, how are you?', 'Salut', ['Bonjour', 'Salut', 'Bonsoir'], 'Between friends, salut.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Saying goodbye',
        'Au revoir is the neutral goodbye, for everyone. Salut also means bye, but only with friends. Bonne journée wishes someone a good day when you leave during the day, and bonne soirée wishes a good evening when you leave at night. Bonne nuit is only for bedtime. À bientôt means see you soon.',
        {
          examples: [
            {
              fr: 'Au revoir, madame !',
              en: 'Goodbye, madam!',
            },
            {
              fr: 'Bonne journée !',
              en: 'Have a good day!',
            },
            {
              fr: 'Bonne soirée, monsieur.',
              en: 'Have a good evening, sir.',
            },
            {
              fr: 'À bientôt !',
              en: 'See you soon!',
            },
          ],
          table: {
            head: ['Expression', 'When to use it'],
            rows: [
              ['au revoir', 'any time, with anyone'],
              ['salut', 'with friends; it also means hello'],
              ['bonne journée', 'when you leave during the day'],
              ['bonne soirée', 'when you leave in the evening'],
              ['bonne nuit', 'when someone goes to bed'],
              ['à bientôt', 'when you expect to meet again'],
            ],
          },
          watch: 'Bonjour and bonsoir greet someone; bonne journée and bonne soirée say goodbye.',
        },
      ),
      rule(
        'Règle 3',
        'Merci and the polite reply',
        'Merci thanks someone, and de rien answers it, a little like no problem. S’il vous plaît adds the please that French keeps for requests.',
        {
          examples: [
            {
              fr: 'Un café, s’il vous plaît.',
              en: 'A coffee, please.',
            },
            {
              fr: 'Merci beaucoup!',
              en: 'Thank you very much!',
            },
          ],
          checks: [
            check('Merci! — ___', 'Thanks! — You are welcome.', 'De rien', ['De rien', 'Bonjour'], 'The fixed reply to merci is de rien.'),
            check('Un café, ___ vous plaît.', 'A coffee, please.', 's’il', ['s’il', 'de'], 'The please phrase is s’il vous plaît.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Greet, thank and say goodbye',
        'Three quick choices using everything from this lesson.',
        {
          checks: [
            check('___, monsieur, au revoir.', 'Good evening, sir, goodbye.', 'Bonsoir', ['Bonsoir', 'Bonne nuit'], 'In the evening, bonsoir greets somebody.'),
            check('___ journée!', 'Have a good day!', 'Bonne', ['Bonne', 'Bonjour'], 'Journée is feminine: bonne journée.'),
            check('À ___!', 'See you soon!', 'bientôt', ['bientôt', 'revoir'], 'Au revoir is goodbye; à bientôt is see you soon.'),
          ],
        },
      ),
    ],
    remember: [
      'Bonjour all day, bonsoir in the evening, salut with friends.',
      'Merci… de rien.',
      'S’il vous plaît closes every request.',
    ],
  },

  'a1-03': {
    sections: [
      rule(
        'Règle 1',
        'S’appeler: to give your name',
        'The verb for to be called is reflexive: it carries a little pronoun that changes with the person. Learn the three forms you actually use in conversation.',
        {
          table: {
            head: ['Person', 'Form'],
            rows: [
              ['je', 'je m’appelle'],
              ['tu', 'tu t’appelles'],
              ['vous', 'vous vous appelez'],
            ],
            note: 'The pronoun (me, te, se) always matches the subject.',
          },
          checks: [
            check('Je ___ Marie.', 'My name is Marie.', 'm’appelle', ['m’appelle', 't’appelles'], 'je takes the reflexive pronoun me.'),
            check('Comment vous ___?', 'What is your name?', 'appelez', ['appelez', 'appelles'], 'vous takes the -ez ending.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Être, the core verb',
        'Je suis, tu es and vous êtes are the three forms you need to introduce yourself. They can be followed by a name, a job or an adjective.',
        {
          examples: [
            {
              fr: 'Je suis étudiant.',
              en: 'I am a student.',
            },
            {
              fr: 'Vous êtes madame Martin?',
              en: 'Are you Mrs Martin?',
            },
          ],
          watch: 'A job or a nationality comes without un or une: je suis médecin.',
          checks: [
            check('Je ___ enchanté.', 'I am pleased to meet you.', 'suis', ['suis', 'es'], 'je suis.'),
            check('Vous ___ français?', 'Are you French?', 'êtes', ['êtes', 'es'], 'vous êtes.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Introduce yourself',
        'Say your name, ask for help and give your first name.',
        {
          checks: [
            check('Je ne ___ pas.', 'I do not understand.', 'comprends', ['comprends', 'comprenez'], 'je takes the -s ending: je comprends.'),
            check('Comment ça s’___?', 'How do you spell it?', 'écrit', ['écrit', 'écrivez'], 'The fixed question is comment ça s’écrit.'),
            check('Quel est votre ___?', 'What is your first name?', 'prénom', ['prénom', 'nom'], 'The first name is le prénom; le nom is the surname.'),
          ],
        },
      ),
    ],
    remember: [
      'je m’appelle, tu t’appelles, vous vous appelez.',
      'Je suis, tu es, vous êtes.',
      'Je ne comprends pas asks for a repeat.',
    ],
  },

  'a1-06': {
    sections: [
      rule(
        'Règle 1',
        'Zero to twenty',
        'Numbers from one to sixteen are their own words. From seventeen on, French counts on: dix-sept, dix-huit, dix-neuf — ten plus seven, eight, nine.',
        {
          table: {
            head: ['', 'Number'],
            rows: [
              ['0 – 5', 'zéro, un, deux, trois, quatre, cinq'],
              ['6 – 11', 'six, sept, huit, neuf, dix, onze'],
              ['12 – 16', 'douze, treize, quatorze, quinze, seize'],
              ['17 – 20', 'dix-sept, dix-huit, dix-neuf, vingt'],
            ],
          },
          checks: [
            check('Il y a ___ livres.', 'There are three books.', 'trois', ['trois', 'treize'], 'trois = 3, treize = 13.'),
            check('J’ai ___ ans.', 'I am twelve years old.', 'douze', ['douze', 'deux'], 'douze = 12.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Age with avoir',
        'English says I am twelve; French says I have twelve years. Age always goes with avoir, never with être.',
        {
          examples: [
            {
              fr: 'J’ai dix ans.',
              en: 'I am ten.',
            },
            {
              fr: 'Quel âge as-tu?',
              en: 'How old are you?',
            },
          ],
          table: {
            head: ['Person', 'Avoir'],
            rows: [
              ['j’', 'ai'],
              ['tu', 'as'],
              ['il / elle', 'a'],
            ],
          },
          watch: 'Un an is used for age; une année counts a whole year of time.',
          checks: [
            check('Tu ___ quel âge?', 'How old are you?', 'as', ['as', 'a'], 'tu as.'),
            check('Elle ___ vingt ans.', 'She is twenty.', 'a', ['a', 'as'], 'il / elle a.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Count and give your age',
        'Numbers first, then avoir.',
        {
          checks: [
            check('___ ans, s’il vous plaît.', 'Fifteen years, please.', 'Quinze', ['Quinze', 'Cinq'], 'quinze = 15.'),
            check('J’ai ___ livres.', 'I have eight books.', 'huit', ['huit', 'dix'], 'huit = 8.'),
            check('Dix-neuf, c’est ___?', 'Nineteen, is that right?', 'oui', ['oui', 'non'], 'dix-neuf is nineteen: yes.'),
          ],
        },
      ),
    ],
    remember: [
      'dix-sept, dix-huit, dix-neuf = 10 + 7, 8, 9.',
      'Age takes avoir: j’ai dix ans.',
      'Quel âge as-tu?',
    ],
  },

  'a1-07': {
    sections: [
      rule(
        'Règle 1',
        'The six endings of a regular -er verb',
        'Take the infinitive, drop -er, then add the ending that matches the subject. Most -er verbs work exactly this way, so one table unlocks hundreds of verbs.',
        {
          examples: [
            {
              fr: 'parler',
              en: 'to speak',
            },
          ],
          table: {
            head: ['Subject', 'Parler'],
            rows: [
              ['je', 'parle'],
              ['tu', 'parles'],
              ['il / elle / on', 'parle'],
              ['nous', 'parlons'],
              ['vous', 'parlez'],
              ['ils / elles', 'parlent'],
            ],
            note: 'The endings -e, -es, -e and -ent are silent: parle, parles and parlent sound the same.',
          },
          checks: [
            check('Nous ___ français.', 'We speak French.', 'parlons', ['parlons', 'parlez'], 'nous takes -ons.'),
            check('Ils ___ ici.', 'They live here.', 'habitent', ['habitent', 'habite'], 'ils takes -ent, which is silent.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Saying no: ne… pas',
        'Negation wraps the verb: ne goes in front, pas behind. Before a vowel ne becomes n’.',
        {
          examples: [
            {
              fr: 'Je ne parle pas anglais.',
              en: 'I do not speak English.',
            },
            {
              fr: 'Il n’habite pas ici.',
              en: 'He does not live here.',
            },
          ],
          checks: [
            check('Je ne regarde ___ la télé.', 'I do not watch TV.', 'pas', ['pas', 'ne'], 'pas comes after the verb.'),
            check('Elle n’aime ___ danser.', 'She does not like dancing.', 'pas', ['pas', 'ne'], 'n’ already carries the ne.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Talk about what you do',
        'Conjugate, then say who does what.',
        {
          checks: [
            check('J’___ la musique.', 'I listen to music.', 'écoute', ['écoute', 'écoutes'], 'je takes -e.'),
            check('Tu ___ à Paris?', 'Do you live in Paris?', 'habites', ['habites', 'habite'], 'tu takes -es.'),
            check('Vous ___ bien.', 'You sing well.', 'chantez', ['chantez', 'chantes'], 'vous takes -ez; tu takes -es.'),
          ],
        },
      ),
    ],
    remember: [
      '-e, -es, -e, -ons, -ez, -ent.',
      'ne + verb + pas.',
      'The -ent ending is silent.',
    ],
  },

  'a1-08': {
    sections: [
      rule(
        'Règle 1',
        'Nationality follows the person',
        'A nationality adjective agrees with the person it describes. The usual feminine marker is a final -e; some nationalities change more.',
        {
          table: {
            head: ['', 'Masculine', 'Feminine'],
            tones: ['masc', 'fem'],
            rows: [
              ['England', 'anglais', 'anglaise'],
              ['America', 'américain', 'américaine'],
              ['Belgium', 'belge', 'belge'],
            ],
          },
          watch: 'In French, nationalities take no capital letter: elle est française.',
          checks: [
            check('Elle est ___.', 'She is American.', 'américaine', ['américaine', 'américain'], 'elle takes the feminine.'),
            check('Il est ___.', 'He is English.', 'anglais', ['anglais', 'anglaise'], 'il takes the masculine.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Coming from somewhere: de',
        'Venir de tells where you come from. De shrinks to d’ before a vowel, and it combines with the article of a masculine country: du Portugal, des États-Unis.',
        {
          examples: [
            {
              fr: 'Il vient d’Espagne.',
              en: 'He comes from Spain.',
            },
            {
              fr: 'Nous venons de Belgique.',
              en: 'We come from Belgium.',
            },
          ],
          table: {
            head: ['Place', 'Form'],
            rows: [
              ['a feminine country', 'de France, de Belgique'],
              ['a masculine country', 'du Portugal'],
              ['a plural country', 'des États-Unis'],
            ],
          },
          checks: [
            check('Elle vient ___ Portugal.', 'She comes from Portugal.', 'du', ['du', 'de'], 'Portugal is masculine: du.'),
            check('Je viens ___ France.', 'I come from France.', 'de', ['de', 'du'], 'France is feminine: de.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Where are you from?',
        'Say your nationality and your country.',
        {
          checks: [
            check('Je viens ___ Bruxelles.', 'I come from Brussels.', 'de', ['de', 'du'], 'A city takes plain de.'),
            check('Nous sommes ___.', 'We are Belgian.', 'belges', ['belges', 'belge'], 'Two people take the plural.'),
            check('Vous venez ___ États-Unis?', 'Do you come from the United States?', 'des', ['des', 'du'], 'Les États-Unis is plural: des.'),
          ],
        },
      ),
    ],
    remember: [
      'The adjective agrees: anglais / anglaise.',
      'de + feminine country, du + masculine, des + plural.',
      'No capital letter on nationalities.',
    ],
  },

  'a1-09': {
    sections: [
      rule(
        'Règle 1',
        'Talking about where you live',
        'Habiter à names a city. For a country, the preposition follows the country’s article: en for feminine and vowel-initial countries, au for masculine ones, aux for plurals.',
        {
          table: {
            head: ['Place', 'Form'],
            rows: [
              ['a city', 'à Paris, à Bruxelles'],
              ['a feminine country', 'en France, en Espagne'],
              ['a masculine country', 'au Portugal'],
              ['a plural country', 'aux États-Unis'],
            ],
          },
          checks: [
            check('J’habite ___ France.', 'I live in France.', 'en', ['en', 'au'], 'France is feminine: en.'),
            check('Il habite ___ Portugal.', 'He lives in Portugal.', 'au', ['au', 'en'], 'Portugal is masculine: au.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Languages and origins',
        'Je parle a language with no article: je parle français. For origin, je viens de keeps the article rules you already know.',
        {
          examples: [
            {
              fr: 'Je parle français et anglais.',
              en: 'I speak French and English.',
            },
            {
              fr: 'Elle vient de Belgique.',
              en: 'She comes from Belgium.',
            },
          ],
          checks: [
            check('Je parle ___.', 'I speak Portuguese.', 'portugais', ['portugais', 'portugaise'], 'A language uses the masculine form.'),
            check('Vous parlez ___ langues?', 'Do you speak two languages?', 'deux', ['deux', 'douze'], 'deux = 2.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Introduce your origins',
        'One sentence at a time.',
        {
          checks: [
            check('Elle est ___.', 'She is Spanish.', 'espagnole', ['espagnole', 'espagnol'], 'elle takes the feminine.'),
            check('Je viens ___ Espagne.', 'I come from Spain.', 'd’', ['d’', 'de'], 'Espagne starts with a vowel: d’Espagne.'),
            check('Ils habitent ___ Bruxelles.', 'They live in Brussels.', 'à', ['à', 'en'], 'A city takes à.'),
          ],
        },
      ),
    ],
    remember: [
      'à + city, en / au / aux + country.',
      'Je parle français — no article.',
      'Je viens de / d’ + place.',
    ],
  },

  'a1-10': {
    sections: [
      rule(
        'Règle 1',
        'Avoir, all six forms',
        'Avoir means to have. It also builds the fixed phrases for hunger, thirst and cold: French says I have hunger, not I am hungry.',
        {
          table: {
            head: ['Subject', 'Avoir'],
            rows: [
              ['j’', 'ai'],
              ['tu', 'as'],
              ['il / elle / on', 'a'],
              ['nous', 'avons'],
              ['vous', 'avez'],
              ['ils / elles', 'ont'],
            ],
          },
          checks: [
            check('Nous ___ un chat.', 'We have a cat.', 'avons', ['avons', 'avez'], 'nous avons.'),
            check('Elles ___ faim.', 'They are hungry.', 'ont', ['ont', 'avez'], 'elles ont.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Avoir faim, avoir soif',
        'These phrases drop the article: avoir faim, avoir soif, avoir froid, avoir raison. Only avoir changes with the person.',
        {
          examples: [
            {
              fr: 'J’ai soif.',
              en: 'I am thirsty.',
            },
            {
              fr: 'Tu as raison.',
              en: 'You are right.',
            },
          ],
          watch: 'Never say je suis faim: the feeling goes with avoir.',
          checks: [
            check('Vous ___ soif?', 'Are you thirsty?', 'avez', ['avez', 'avons'], 'vous avez.'),
            check('Il a ___.', 'He is right.', 'raison', ['raison', 'froid'], 'Avoir raison = to be right.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Have, need and feel',
        'The same verb, three uses.',
        {
          checks: [
            check('Tu ___ sommeil?', 'Are you sleepy?', 'as', ['as', 'a'], 'tu as.'),
            check('J’___ froid.', 'I am cold.', 'ai', ['ai', 'as'], 'j’ai.'),
            check('Ils ___ une maison.', 'They have a house.', 'ont', ['ont', 'avons'], 'ils ont.'),
          ],
        },
      ),
    ],
    remember: [
      'j’ai, tu as, il a, nous avons, vous avez, ils ont.',
      'Avoir faim / soif / froid / raison.',
      'The article disappears in these phrases.',
    ],
  },

  'a1-11': {
    sections: [
      rule(
        'Règle 1',
        'Mon, ma, mes',
        'The possessive agrees with the thing owned, not with the owner. Mon goes with masculine nouns, ma with feminine ones, mes with the plural.',
        {
          table: {
            head: ['', 'Form', 'Example'],
            rows: [
              ['masculine', 'mon', 'mon frère'],
              ['feminine', 'ma', 'ma sœur'],
              ['plural', 'mes', 'mes parents'],
            ],
          },
          checks: [
            check('___ mère est ici.', 'My mother is here.', 'Ma', ['Mon', 'Ma'], 'mère is feminine: ma.'),
            check('___ frère est ici.', 'My brother is here.', 'Mon', ['Mon', 'Ma'], 'frère is masculine: mon.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Mon before a vowel',
        'For a feminine noun that starts with a vowel sound, mon replaces ma so that two vowels never meet: mon amie, mon école.',
        {
          examples: [
            {
              fr: 'Mon amie s’appelle Léa.',
              en: 'My friend is called Léa.',
            },
            {
              fr: 'Mes cousins habitent à Lyon.',
              en: 'My cousins live in Lyon.',
            },
          ],
          checks: [
            check('___ amie est ici.', 'My friend is here.', 'Mon', ['Mon', 'Ma'], 'amie starts with a vowel: mon.'),
            check('___ parents sont ici.', 'My parents are here.', 'Mes', ['Mon', 'Mes'], 'parents is plural: mes.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Talk about your family',
        'Choose the possessive, then the noun.',
        {
          checks: [
            check('___ oncle habite ici.', 'My uncle lives here.', 'Mon', ['Mon', 'Ma'], 'oncle is masculine.'),
            check('___ fille est petite.', 'My daughter is small.', 'Ma', ['Mon', 'Ma'], 'fille is feminine.'),
            check('___ sœur est ici.', 'My sister is here.', 'Ma', ['Mon', 'Ma'], 'sœur is feminine.'),
          ],
        },
      ),
    ],
    remember: [
      'mon + masculine, ma + feminine, mes + plural.',
      'The possessive agrees with the thing, not the owner.',
      'mon before a feminine noun starting with a vowel.',
    ],
  },
  'a1-12': {
    sections: [
      rule(
        'Règle 1',
        'One family, two genders',
        'Family nouns come in pairs. Some change ending (un cousin / une cousine); others keep the same word and only the article changes (un enfant / une enfant).',
        {
          table: {
            head: ['Masculine', 'Feminine'],
            tones: ['masc', 'fem'],
            rows: [
              ['le père', 'la mère'],
              ['le frère', 'la sœur'],
              ['le grand-père', 'la grand-mère'],
              ['un cousin', 'une cousine'],
            ],
          },
          checks: [
            check('Elle est ma ___.', 'She is my cousin.', 'cousine', ['cousine', 'cousin'], 'A woman is une cousine.'),
            check('Mon ___ est ici.', 'My grandfather is here.', 'grand-père', ['grand-père', 'grand-mère'], 'A man is le grand-père.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'The whole family',
        'Les parents means both parents, and les grands-parents the two grandparents. Use mes with every plural group.',
        {
          examples: [
            {
              fr: 'Mes parents sont ici.',
              en: 'My parents are here.',
            },
            {
              fr: 'Mon frère et ma sœur sont ici.',
              en: 'My brother and sister are here.',
            },
          ],
          checks: [
            check('___ grands-parents sont ici.', 'My grandparents are here.', 'Mes', ['Mes', 'Mon'], 'Plural takes mes.'),
            check('___ sœur a dix ans.', 'My sister is ten.', 'Ma', ['Ma', 'Mes'], 'One sister takes ma.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Describe your family',
        'Singular or plural, masculine or feminine.',
        {
          checks: [
            check('Mon ___ s’appelle Paul.', 'My brother is called Paul.', 'frère', ['frère', 'sœur'], 'Paul is a man: frère.'),
            check('Ma ___ s’appelle Anne.', 'My aunt is called Anne.', 'tante', ['tante', 'oncle'], 'Anne is a woman: tante.'),
            check('Les ___ sont ici.', 'The parents are here.', 'parents', ['parents', 'parent'], 'Both parents take the plural.'),
          ],
        },
      ),
    ],
    remember: [
      'Every family noun has a masculine and a feminine form.',
      'les parents = both parents.',
      'mes with a plural group.',
    ],
  },

  'a1-13': {
    sections: [
      rule(
        'Règle 1',
        'Je voudrais: the polite order',
        'Je voudrais means I would like. It is softer than je veux and is the form you use in a café. The noun follows with its article.',
        {
          examples: [
            {
              fr: 'Je voudrais un café.',
              en: 'I would like a coffee.',
            },
            {
              fr: 'Je voudrais un thé, s’il vous plaît.',
              en: 'I would like a tea, please.',
            },
          ],
          watch: 'Je veux sounds like a demand in a shop; keep je voudrais.',
          checks: [
            check('___ un café.', 'I would like a coffee.', 'Je voudrais', ['Je voudrais', 'Je veux'], 'Je voudrais is the polite form of je veux.'),
            check('Je voudrais ___ thé.', 'I would like a tea.', 'un', ['un', 'une'], 'thé is masculine: un thé.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Avec and sans',
        'Avec adds an ingredient and sans leaves it out. Both sit after the drink.',
        {
          examples: [
            {
              fr: 'Un café avec du sucre.',
              en: 'A coffee with sugar.',
            },
            {
              fr: 'Un thé sans lait.',
              en: 'A tea without milk.',
            },
          ],
          checks: [
            check('Un café ___ sucre.', 'A coffee with sugar.', 'avec', ['avec', 'sans'], 'avec = with.'),
            check('Un thé ___ lait.', 'A tea without milk.', 'sans', ['sans', 'avec'], 'sans = without.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Order and ask',
        'Polite request, then the extras.',
        {
          checks: [
            check('L’___, s’il vous plaît.', 'The bill, please.', 'addition', ['addition', 'table'], 'l’addition is the bill.'),
            check('Je voudrais de l’___.', 'I would like some water.', 'eau', ['eau', 'lait'], 'de l’eau: water.'),
            check('Le ___, s’il vous plaît.', 'The menu, please.', 'menu', ['menu', 'sucre'], 'le menu is what you read first.'),
          ],
        },
      ),
    ],
    remember: [
      'Je voudrais + noun + s’il vous plaît.',
      'avec / sans an ingredient.',
      'l’addition closes the meal.',
    ],
  },

  'a1-14': {
    sections: [
      rule(
        'Règle 1',
        'Je voudrais or je prends',
        'Je voudrais asks politely, je prends is the simple I am having. Both are correct at the counter; the first is softer.',
        {
          examples: [
            {
              fr: 'Je prends un café.',
              en: 'I am having a coffee.',
            },
            {
              fr: 'Je voudrais un croissant.',
              en: 'I would like a croissant.',
            },
          ],
          checks: [
            check('Je ___ un thé, s’il vous plaît.', 'I would like a tea, please.', 'voudrais', ['voudrais', 'prends'], 's’il vous plaît makes the request polite.'),
            check('Je ___ un chocolat chaud.', 'I am having a hot chocolate.', 'prends', ['prends', 'voudrais'], 'prendre says what you take.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Un, une, du, de l’',
        'A drink you count takes un or une. A portion you measure takes du (masculine) or de l’ (before a vowel).',
        {
          table: {
            head: ['', 'Article', 'Example'],
            rows: [
              ['one item', 'un / une', 'un croissant, une table'],
              ['masculine portion', 'du', 'du lait'],
              ['before a vowel', 'de l’', 'de l’eau'],
            ],
          },
          checks: [
            check('Je prends ___ verre d’eau.', 'I am having a glass of water.', 'un', ['un', 'du'], 'A glass is counted: un verre; du would ask for an amount.'),
            check('Je voudrais ___ fromage.', 'I would like some cheese.', 'du', ['du', 'des'], 'fromage is masculine and singular: du fromage.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Order, then ask for the bill',
        'Order one drink and one extra.',
        {
          checks: [
            check('Je voudrais ___ jus d’orange.', 'I would like an orange juice.', 'un', ['un', 'une'], 'jus is masculine: un jus.'),
            check('La ___, s’il vous plaît.', 'The menu, please.', 'carte', ['carte', 'addition'], 'la carte lists what you can order.'),
            check('Un café ___ lait.', 'A coffee without milk.', 'sans', ['sans', 'avec'], 'sans = without.'),
          ],
        },
      ),
    ],
    remember: [
      'Je voudrais is softer than je prends.',
      'un / une for one item, du / de l’ for a portion.',
      'l’addition is the bill.',
    ],
  },

  'a1-15': {
    sections: [
      rule(
        'Règle 1',
        'The adjective agrees',
        'An adjective describing a person takes the gender and number of that person. The usual signs are a final -e for the feminine and -s for the plural.',
        {
          table: {
            head: ['', 'Masculine', 'Feminine'],
            tones: ['masc', 'fem'],
            rows: [
              ['size', 'grand', 'grande'],
              ['size', 'petit', 'petite'],
              ['character', 'sympathique', 'sympathique'],
            ],
          },
          checks: [
            check('Elle est ___.', 'She is tall.', 'grande', ['grande', 'grand'], 'elle takes the feminine.'),
            check('Il est ___.', 'He is small.', 'petit', ['petit', 'petite'], 'il takes the masculine.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Before or after the noun',
        'Most adjectives follow the noun: un homme grand. A small group of very common ones goes before it: un grand homme, une belle maison.',
        {
          examples: [
            {
              fr: 'un jeune homme',
              en: 'a young man',
            },
            {
              fr: 'une femme drôle',
              en: 'a funny woman',
            },
          ],
          watch: 'Some adjectives change meaning with their place: un grand homme is a great man.',
          checks: [
            check('Une ___ femme.', 'A beautiful woman.', 'belle', ['belle', 'beau'], 'femme is feminine: belle.'),
            check('Un ___ homme.', 'An old man.', 'vieux', ['vieux', 'vieille'], 'homme is masculine: vieux.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Describe somebody',
        'Appearance, then character.',
        {
          checks: [
            check('Il est ___.', 'He is funny.', 'drôle', ['drôle', 'timide'], 'drôle = funny.'),
            check('Elle est ___.', 'She is shy.', 'timide', ['timide', 'drôle'], 'timide = shy.'),
            check('Une ___ fille.', 'A young girl.', 'jeune', ['jeune', 'vieux'], 'jeune does not change for the feminine.'),
          ],
        },
      ),
    ],
    remember: [
      'The adjective agrees: grand / grande.',
      'Most adjectives follow the noun.',
      'beau, vieux and petit come before it.',
    ],
  },
  'a1-16': {
    sections: [
      rule(
        'Règle 1',
        'Irregular agreements',
        'A few very common adjectives change more than a final -e. Learn them as pairs: beau / belle, vieux / vieille, gentil / gentille.',
        {
          table: {
            head: ['Masculine', 'Feminine'],
            tones: ['masc', 'fem'],
            rows: [
              ['beau', 'belle'],
              ['vieux', 'vieille'],
              ['gentil', 'gentille'],
              ['sympa', 'sympa'],
            ],
          },
          watch: 'Before a masculine word starting with a vowel, vieux becomes vieil and beau becomes bel: un vieil homme, un bel homme.',
          checks: [
            check('Une ___ femme.', 'A beautiful woman.', 'belle', ['belle', 'beau'], 'A feminine noun takes belle.'),
            check('Un ___ homme.', 'An old man.', 'vieux', ['vieux', 'vieille'], 'A masculine noun takes vieux.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Very and quite',
        'Très makes an adjective stronger and sits before it. Il est and elle est link the person to the adjective.',
        {
          examples: [
            {
              fr: 'Elle est très gentille.',
              en: 'She is very kind.',
            },
            {
              fr: 'Il est très grand.',
              en: 'He is very tall.',
            },
          ],
          checks: [
            check('Elle est ___ gentille.', 'She is very kind.', 'très', ['très', 'tout'], 'très = very.'),
            check('Il ___ grand.', 'He is tall.', 'est', ['est', 'es'], 'il est.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Describe people',
        'Choose the right form for the person.',
        {
          checks: [
            check('Elles sont ___.', 'They are small.', 'petites', ['petites', 'petite'], 'elles takes the feminine plural.'),
            check('Il est ___.', 'He is nice.', 'sympa', ['sympa', 'sympas'], 'sympa does not change.'),
            check('Une ___ maison.', 'A beautiful house.', 'belle', ['belle', 'beau'], 'maison is feminine.'),
          ],
        },
      ),
    ],
    remember: [
      'beau / belle, vieux / vieille, gentil / gentille.',
      'vieil and bel before a vowel.',
      'très goes before the adjective.',
    ],
  },

  'a1-17': {
    sections: [
      rule(
        'Règle 1',
        'The present of -er verbs',
        'Every regular -er verb follows one pattern. Take out -er and add the ending of the subject: -e, -es, -e, -ons, -ez, -ent.',
        {
          table: {
            head: ['Subject', 'Travailler'],
            rows: [
              ['je', 'travaille'],
              ['tu', 'travailles'],
              ['il / elle', 'travaille'],
              ['nous', 'travaillons'],
              ['vous', 'travaillez'],
              ['ils / elles', 'travaillent'],
            ],
          },
          checks: [
            check('Nous ___ à la maison.', 'We work at home.', 'travaillons', ['travaillons', 'travaillez'], 'nous takes -ons.'),
            check('Ils ___ la radio.', 'They listen to the radio.', 'écoutent', ['écoutent', 'écoute'], 'ils takes -ent.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Silent endings',
        'The -e, -es and -ent endings are not pronounced, so je parle, tu parles and ils parlent sound the same. Context, not sound, tells you who speaks.',
        {
          examples: [
            {
              fr: 'Je chante souvent.',
              en: 'I often sing.',
            },
            {
              fr: 'Elles dansent ici.',
              en: 'They dance here.',
            },
          ],
          checks: [
            check('Elle ___ bien.', 'She sings well.', 'chante', ['chante', 'chantent'], 'elle is singular: chante.'),
            check('Vous ___ ici.', 'You work here.', 'travaillez', ['travaillez', 'travaille'], 'vous takes -ez.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Everyday actions',
        'Who does what, and how often.',
        {
          checks: [
            check('Je ___ la radio.', 'I listen to the radio.', 'écoute', ['écoute', 'écoutons'], 'je takes -e.'),
            check('___ souvent ici.', 'We often sing here.', 'Nous chantons', ['Nous chantons', 'Nous chantez'], 'nous takes -ons.'),
            check('Tu ___ le café?', 'Do you make the coffee?', 'prépares', ['prépares', 'prépare'], 'tu takes -es.'),
          ],
        },
      ),
    ],
    remember: [
      '-e, -es, -e, -ons, -ez, -ent.',
      'The -e, -es and -ent endings are silent.',
      'Context tells you who is speaking.',
    ],
  },

  'a1-18': {
    sections: [
      rule(
        'Règle 1',
        'Il y a: there is, there are',
        'One form covers both there is and there are: il y a. Negate it with il n’y a pas.',
        {
          examples: [
            {
              fr: 'Il y a une banque ici.',
              en: 'There is a bank here.',
            },
            {
              fr: 'Il y a des toilettes?',
              en: 'Are there toilets?',
            },
          ],
          checks: [
            check('Il y ___ une banque.', 'There is a bank.', 'a', ['a', 'est'], 'The fixed phrase is il y a.'),
            check('Il n’y a ___ de banque.', 'There is no bank.', 'pas', ['pas', 'non'], 'The negative is il n’y a pas.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Where is it?',
        'Où est asks about one thing, où sont about several. The answer uses a preposition of place: dans, sur, sous, devant, derrière.',
        {
          table: {
            head: ['', 'Meaning', 'Example'],
            rows: [
              ['dans', 'inside', 'dans la banque'],
              ['sur', 'on', 'sur la table'],
              ['sous', 'under', 'sous la table'],
              ['derrière', 'behind', 'derrière la banque'],
            ],
          },
          checks: [
            check('Où ___ les toilettes?', 'Where are the toilets?', 'sont', ['sont', 'est'], 'Les toilettes is plural: où sont.'),
            check('La banque est ___ la rue.', 'The bank is on the street.', 'dans', ['dans', 'sous'], 'dans la rue: in the street.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Find your way',
        'Ask where, then follow the direction.',
        {
          checks: [
            check('Où ___ le cinéma?', 'Where is the cinema?', 'est', ['est', 'sont'], 'le cinéma is singular.'),
            check('Allez tout ___.', 'Go straight ahead.', 'droit', ['droit', 'gauche'], 'tout droit = straight on.'),
            check('C’est ___ gauche.', 'It is on the left.', 'à', ['à', 'au'], 'à gauche is the fixed phrase.'),
          ],
        },
      ),
    ],
    remember: [
      'il y a covers there is and there are.',
      'où est / où sont.',
      'dans, sur, sous, devant, derrière.',
    ],
  },

  'a1-19': {
    sections: [
      rule(
        'Règle 1',
        'Asking where a place is',
        'Use où est with one place and où sont with several. To say where it is, use près de, loin de or à côté de.',
        {
          examples: [
            {
              fr: 'Où est la gare?',
              en: 'Where is the station?',
            },
            {
              fr: 'La pharmacie est près de la banque.',
              en: 'The chemist is near the bank.',
            },
          ],
          checks: [
            check('Où ___ la gare?', 'Where is the station?', 'est', ['est', 'sont'], 'la gare is singular.'),
            check('La banque est ___ de l’école.', 'The bank is near the school.', 'près', ['près', 'loin'], 'près de = near.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Following directions',
        'Directions use the imperative: tournez à droite, continuez tout droit. À gauche and à droite name the side.',
        {
          table: {
            head: ['Direction', 'Meaning'],
            rows: [
              ['à gauche', 'on the left'],
              ['à droite', 'on the right'],
              ['tout droit', 'straight on'],
            ],
          },
          checks: [
            check('Tournez à ___.', 'Turn right.', 'droite', ['droite', 'gauche'], 'à droite = right.'),
            check('Continuez tout ___.', 'Carry on straight ahead.', 'droit', ['droit', 'gauche'], 'tout droit = straight on.'),
          ],
        },
      ),
      rule(
        'À toi',
        'In town',
        'Name the place, then ask for it.',
        {
          checks: [
            check('Je cherche la ___.', 'I am looking for the station.', 'gare', ['gare', 'ville'], 'la gare = the station.'),
            check('Il y a un ___ ici.', 'There is a supermarket here.', 'supermarché', ['supermarché', 'restaurant'], 'un supermarché = a supermarket.'),
            check('La pharmacie est ___ côté de l’hôpital.', 'The chemist is next to the hospital.', 'à', ['à', 'de'], 'à côté de = next to.'),
          ],
        },
      ),
    ],
    remember: [
      'où est / où sont.',
      'près de, loin de, à côté de.',
      'à gauche, à droite, tout droit.',
    ],
  },

  'a1-20': {
    sections: [
      rule(
        'Règle 1',
        'Three ways to ask',
        'A yes/no question can be made with intonation, with est-ce que, or by inverting verb and subject. Est-ce que works for every verb and is the safest choice.',
        {
          table: {
            head: ['Pattern', 'Example'],
            rows: [
              ['intonation', 'Tu parles français?'],
              ['est-ce que', 'Est-ce que tu parles français?'],
              ['inversion', 'Parles-tu français?'],
            ],
          },
          checks: [
            check('___ tu parles français?', 'Do you speak French?', 'Est-ce que', ['Est-ce que', 'Qui'], 'est-ce que opens a yes/no question.'),
            check('Tu ___ français?', 'Do you speak French?', 'parles', ['parles', 'parle'], 'tu parles.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Question words',
        'Qui asks who, que asks what, où asks where, quand asks when, comment asks how, combien asks how much, pourquoi asks why.',
        {
          examples: [
            {
              fr: 'Où habites-tu?',
              en: 'Where do you live?',
            },
            {
              fr: 'Pourquoi tu ris?',
              en: 'Why are you laughing?',
            },
          ],
          table: {
            head: ['Word', 'Asks'],
            rows: [
              ['qui', 'who'],
              ['où', 'where'],
              ['quand', 'when'],
              ['combien', 'how much / many'],
              ['pourquoi', 'why'],
            ],
          },
          checks: [
            check('___ est la banque?', 'Where is the bank?', 'Où', ['Où', 'Quand'], 'où = where.'),
            check('___ tu ris?', 'Why are you laughing?', 'Pourquoi', ['Pourquoi', 'Combien'], 'pourquoi = why.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Ask and deny',
        'One question, one negative.',
        {
          checks: [
            check('___ habites-tu?', 'Where do you live?', 'Où', ['Où', 'Qui'], 'A place takes où.'),
            check('Je ne parle ___ anglais.', 'I do not speak English.', 'pas', ['pas', 'jamais'], 'ne… pas is the plain negative.'),
            check('Il ne rit ___.', 'He never laughs.', 'jamais', ['jamais', 'pas'], 'ne… jamais = never.'),
          ],
        },
      ),
    ],
    remember: [
      'est-ce que + subject + verb.',
      'qui, où, quand, comment, combien, pourquoi.',
      'ne… pas / ne… jamais.',
    ],
  },
  'a1-21': {
    sections: [
      rule(
        'Règle 1',
        'Question words in use',
        'Qui asks about a person, qu’est-ce que about a thing, où about a place. Quel and quelle ask which, and agree with the noun.',
        {
          table: {
            head: ['Word', 'Asks', 'Example'],
            rows: [
              ['qui', 'who', 'Qui est là?'],
              ['qu’est-ce que', 'what', 'Qu’est-ce que tu fais?'],
              ['quel / quelle', 'which', 'Quelle heure est-il?'],
            ],
          },
          checks: [
            check('___ est-ce que tu fais?', 'What are you doing?', 'Qu’', ['Qu’', 'Qui'], 'qu’est-ce que asks about a thing.'),
            check('___ heure est-il?', 'What time is it?', 'Quelle', ['Quelle', 'Quel'], 'heure is feminine: quelle.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Saying no',
        'Ne… pas wraps the verb. Pas becomes jamais for never, and rien for nothing.',
        {
          examples: [
            {
              fr: 'Je ne sais pas.',
              en: 'I do not know.',
            },
            {
              fr: 'Il n’y a rien.',
              en: 'There is nothing.',
            },
          ],
          checks: [
            check('Je ne ___ pas.', 'I do not understand.', 'comprends', ['comprends', 'comprenez'], 'je comprends.'),
            check('Pourquoi? ___ je suis fatigué.', 'Why? Because I am tired.', 'Parce que', ['Parce que', 'Pourquoi'], 'parce que answers pourquoi.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Ask, answer, deny',
        'Three common exchanges.',
        {
          checks: [
            check('___ tu habites?', 'Where do you live?', 'Où', ['Où', 'Quand'], 'where = où.'),
            check('C’est ___, ce livre?', 'Whose book is this?', 'à qui', ['à qui', 'où'], 'à qui asks whose.'),
            check('Elle ne vient ___ ici.', 'She never comes here.', 'jamais', ['jamais', 'pas'], 'never = jamais.'),
          ],
        },
      ),
    ],
    remember: [
      'qui, qu’est-ce que, où, quel / quelle.',
      'ne… pas / ne… jamais.',
      'parce que answers pourquoi.',
    ],
  },

  'a1-22': {
    sections: [
      rule(
        'Règle 1',
        'Telling the time',
        'Il est + number + heure. Add et quart for quarter past, et demie for half past, and moins le quart for quarter to. Midi is noon, minuit midnight.',
        {
          table: {
            head: ['Time', 'French'],
            rows: [
              ['9:00', 'il est neuf heures'],
              ['9:15', 'il est neuf heures et quart'],
              ['9:30', 'il est neuf heures et demie'],
              ['12:00', 'il est midi'],
            ],
          },
          watch: 'Une heure is feminine, so the article is une, but the question is quelle heure est-il?',
          checks: [
            check('Il est huit heures ___ demie.', 'It is half past eight.', 'et', ['et', 'moins'], 'et demie = half past.'),
            check('Il est ___ heures.', 'It is noon.', 'midi', ['midi', 'minuit'], 'midi is noon.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Days of the week',
        'The week starts on Monday in France. Le + a day means every week on that day: le lundi, on Mondays.',
        {
          examples: [
            {
              fr: 'Le lundi, je travaille.',
              en: 'On Mondays, I work.',
            },
          ],
          table: {
            head: ['Day', 'French'],
            rows: [
              ['Monday', 'lundi'],
              ['Tuesday', 'mardi'],
              ['Wednesday', 'mercredi'],
              ['Thursday', 'jeudi'],
              ['Friday', 'vendredi'],
              ['Saturday', 'samedi'],
              ['Sunday', 'dimanche'],
            ],
          },
          checks: [
            check('___ lundi, je danse.', 'On Mondays, I dance.', 'Le', ['Le', 'La'], 'Days are masculine: le lundi.'),
            check('Aujourd’hui, c’est ___.', 'Today is Friday.', 'vendredi', ['vendredi', 'samedi'], 'vendredi is Friday.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Say when',
        'The hour, then the day.',
        {
          checks: [
            check('Il est dix heures et ___.', 'It is a quarter past ten.', 'quart', ['quart', 'demie'], 'et quart = quarter past.'),
            check('Il est neuf heures ___ le quart.', 'It is a quarter to nine.', 'moins', ['moins', 'et'], 'moins le quart = quarter to.'),
            check('Je travaille ___.', 'I work on Saturday.', 'samedi', ['samedi', 'dimanche'], 'samedi = Saturday.'),
          ],
        },
      ),
    ],
    remember: [
      'il est + heure + et quart / et demie / moins le quart.',
      'midi and minuit need no heure.',
      'le lundi = on Mondays.',
    ],
  },

  'a1-23': {
    sections: [
      rule(
        'Règle 1',
        'Days and the clock',
        'Il est gives the time. Hier means yesterday, c’était was, and demain means tomorrow — the tense of the sentence follows the day.',
        {
          examples: [
            {
              fr: 'Hier, c’était lundi.',
              en: 'Yesterday was Monday.',
            },
            {
              fr: 'Demain, c’est mardi.',
              en: 'Tomorrow is Tuesday.',
            },
          ],
          checks: [
            check('Il est une heure et ___.', 'It is half past one.', 'demie', ['demie', 'quart'], 'et demie = half past.'),
            check('___ , c’était dimanche.', 'Yesterday was Sunday.', 'Hier', ['Hier', 'Demain'], 'hier = yesterday.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Parts of the day',
        'Le matin is the morning, l’après-midi the afternoon, le soir the evening. Une semaine lasts seven days, un mois about thirty, une année twelve months.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['morning', 'le matin'],
              ['afternoon', 'l’après-midi'],
              ['evening', 'le soir'],
              ['a week', 'une semaine'],
            ],
          },
          checks: [
            check('Je travaille le ___.', 'I work in the morning.', 'matin', ['matin', 'soir'], 'le matin = the morning.'),
            check('Une ___ a sept jours.', 'A week has seven days.', 'semaine', ['semaine', 'année'], 'une semaine = a week.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Talk about your week',
        'Days, parts of the day and times.',
        {
          checks: [
            check('Il est ___ heures.', 'It is midnight.', 'minuit', ['minuit', 'midi'], 'minuit is midnight.'),
            check('___ , c’est mercredi.', 'Tomorrow is Wednesday.', 'Demain', ['Demain', 'Hier'], 'demain = tomorrow.'),
            check('Le ___, je danse.', 'In the evening, I dance.', 'soir', ['soir', 'matin'], 'le soir = in the evening.'),
          ],
        },
      ),
    ],
    remember: [
      'il est + time.',
      'et quart / et demie.',
      'le matin, l’après-midi, le soir.',
    ],
  },

  'a1-24': {
    sections: [
      rule(
        'Règle 1',
        'Some of it: du, de la, des',
        'The partitive names an unspecified quantity. It follows the gender of the noun: du for masculine, de la for feminine, de l’ before a vowel, des for the plural.',
        {
          table: {
            head: ['Noun', 'Article', 'Example'],
            tones: ['masc', 'fem', 'plur'],
            rows: [
              ['masculine', 'du', 'du pain'],
              ['feminine', 'de la', 'de la viande'],
              ['vowel', 'de l’', 'de l’eau'],
              ['plural', 'des', 'des pommes'],
            ],
          },
          checks: [
            check('Je voudrais ___ pain.', 'I would like some bread.', 'du', ['du', 'des'], 'pain is masculine and singular: du pain.'),
            check('Il y a ___ viande.', 'There is some meat.', 'de la', ['de la', 'du'], 'viande is feminine: de la viande.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Quantity turns the article into de',
        'After a quantity — un kilo de, beaucoup de, un peu de, assez de — the article disappears and only de remains.',
        {
          examples: [
            {
              fr: 'Un kilo de pommes.',
              en: 'A kilo of apples.',
            },
            {
              fr: 'Beaucoup de fromage.',
              en: 'A lot of cheese.',
            },
          ],
          watch: 'In a negative sentence the partitive also becomes de: je n’ai pas de pain.',
          checks: [
            check('Un kilo ___ tomates.', 'A kilo of tomatoes.', 'de', ['de', 'des'], 'After a quantity, de replaces des.'),
            check('Je n’ai pas ___ fromage.', 'I have no cheese.', 'de', ['de', 'du'], 'Negatives take de.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Buy and say how much',
        'Portion first, then the amount.',
        {
          checks: [
            check('Beaucoup ___ légumes.', 'A lot of vegetables.', 'de', ['de', 'des'], 'beaucoup de + noun.'),
            check('Je voudrais ___ eau.', 'I would like some water.', 'de l’', ['de l’', 'du'], 'eau starts with a vowel: de l’eau.'),
            check('___ pommes, s’il vous plaît.', 'Some apples, please.', 'Des', ['Des', 'De'], 'An unspecified plural takes des.'),
          ],
        },
      ),
    ],
    remember: [
      'du / de la / de l’ / des.',
      'After a quantity, use de.',
      'Negatives also take de.',
    ],
  },

  'a1-25': {
    sections: [
      rule(
        'Règle 1',
        'Food with and without an amount',
        'Du, de la, de l’ and des name an amount you do not count. One item keeps un or une: une pomme, un kilo.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['some bread', 'du pain'],
              ['some meat', 'de la viande'],
              ['some water', 'de l’eau'],
              ['some apples', 'des pommes'],
            ],
          },
          checks: [
            check('___ pommes, s’il vous plaît.', 'Some apples, please.', 'Des', ['Des', 'De'], 'des + plural noun.'),
            check('Je voudrais ___ eau.', 'I would like some water.', 'de l’', ['de l’', 'du'], 'eau begins with a vowel.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Asking the price',
        'Combien coûte asks the price of one thing, combien coûtent several. The answer uses ça coûte + price + euro(s).',
        {
          examples: [
            {
              fr: 'Combien coûte le fromage?',
              en: 'How much is the cheese?',
            },
            {
              fr: 'Ça coûte trois euros.',
              en: 'It costs three euros.',
            },
          ],
          checks: [
            check('___ coûte le pain?', 'How much is the bread?', 'Combien', ['Combien', 'Comment'], 'combien asks the price.'),
            check('Ça coûte ___ euros.', 'It costs two euros.', 'deux', ['deux', 'douze'], 'deux = 2, douze = 12.'),
          ],
        },
      ),
      rule(
        'À toi',
        'At the market',
        'Ask for a quantity, then pay.',
        {
          checks: [
            check('Un kilo ___ bananes.', 'A kilo of bananas.', 'de', ['de', 'des'], 'A quantity takes de.'),
            check('Je voudrais ___ tomates.', 'I would like some tomatoes.', 'des', ['des', 'de'], 'Plural partitive: des.'),
            check('C’est ___ euro.', 'It is one euro.', 'un', ['un', 'une'], 'euro is masculine: un euro.'),
          ],
        },
      ),
    ],
    remember: [
      'du / de la / de l’ / des.',
      'combien coûte / combien coûtent.',
      'After a quantity: de.',
    ],
  },

  'a1-26': {
    sections: [
      rule(
        'Règle 1',
        'The rooms of a home',
        'A home has a cuisine, a chambre, a salon and a salle de bains. Rooms are feminine, and most furniture is masculine.',
        {
          table: {
            head: ['Room', 'French'],
            rows: [
              ['kitchen', 'une cuisine'],
              ['bedroom', 'une chambre'],
              ['living room', 'un salon'],
              ['bathroom', 'une salle de bains'],
            ],
          },
          checks: [
            check('Je cuisine dans la ___.', 'I cook in the kitchen.', 'cuisine', ['cuisine', 'chambre'], 'la cuisine = the kitchen.'),
            check('Il dort dans la ___.', 'He sleeps in the bedroom.', 'chambre', ['chambre', 'cuisine'], 'la chambre = the bedroom.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Dans, sur, sous',
        'Dans means inside, sur means on top of, sous means under. Each is followed by the noun with its article.',
        {
          examples: [
            {
              fr: 'Le chat est sur le lit.',
              en: 'The cat is on the bed.',
            },
            {
              fr: 'Le sac est sous la table.',
              en: 'The bag is under the table.',
            },
          ],
          checks: [
            check('Le chat est ___ le lit.', 'The cat is on the bed.', 'sur', ['sur', 'sous'], 'sur = on.'),
            check('Le sac est ___ la table.', 'The bag is under the table.', 'sous', ['sous', 'sur'], 'sous = under.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Describe your home',
        'Name the room, then say where things are.',
        {
          checks: [
            check('Il y a un canapé dans le ___.', 'There is a sofa in the living room.', 'salon', ['salon', 'four'], 'le salon = the living room.'),
            check('Le miroir est ___ la porte.', 'The mirror is behind the door.', 'derrière', ['derrière', 'dans'], 'derrière = behind.'),
            check('La douche est dans la salle de ___.', 'The shower is in the bathroom.', 'bains', ['bains', 'chat'], 'la salle de bains.'),
          ],
        },
      ),
    ],
    remember: [
      'une cuisine, une chambre, un salon.',
      'dans = inside, sur = on, sous = under.',
      'The preposition keeps the noun’s article.',
    ],
  },

  'a1-27': {
    sections: [
      rule(
        'Règle 1',
        'Likes take an infinitive',
        'Aimer, adorer, détester and préférer are followed directly by the infinitive. Only the first verb changes with the person.',
        {
          examples: [
            {
              fr: 'J’aime nager.',
              en: 'I like swimming.',
            },
            {
              fr: 'Elle adore lire.',
              en: 'She loves reading.',
            },
          ],
          table: {
            head: ['', 'Strength'],
            rows: [
              ['j’adore', 'I love'],
              ['j’aime', 'I like'],
              ['je n’aime pas', 'I do not like'],
              ['je déteste', 'I hate'],
            ],
          },
          checks: [
            check('J’aime ___.', 'I like swimming.', 'nager', ['nager', 'nageons'], 'Two verbs in a row: the second stays in the infinitive.'),
            check('Je ___ lire.', 'I hate reading.', 'déteste', ['déteste', 'détestes'], 'je takes -e.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Jouer à, faire de',
        'Ball games and cards take jouer à: jouer au football, jouer aux cartes. Sports and music take faire de: faire du vélo, faire de la natation.',
        {
          table: {
            head: ['', 'Structure', 'Example'],
            rows: [
              ['team game', 'jouer au', 'jouer au football'],
              ['plural game', 'jouer aux', 'jouer aux cartes'],
              ['masculine sport', 'faire du', 'faire du vélo'],
              ['feminine sport', 'faire de la', 'faire de la natation'],
            ],
          },
          checks: [
            check('Je joue ___ football.', 'I play football.', 'au', ['au', 'du'], 'jouer au football.'),
            check('Je fais ___ vélo.', 'I ride a bike.', 'du', ['du', 'au'], 'faire du vélo.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Talk about your hobbies',
        'Say what you like, then how you do it.',
        {
          checks: [
            check('Je ___ danser.', 'I prefer dancing.', 'préfère', ['préfère', 'préférez'], 'je préfère.'),
            check('Elle fait de la ___.', 'She swims.', 'natation', ['natation', 'vélo'], 'de la natation is feminine.'),
            check('Nous jouons ___ cartes.', 'We play cards.', 'aux', ['aux', 'au'], 'cartes is plural: aux cartes.'),
          ],
        },
      ),
    ],
    remember: [
      'aimer / adorer / détester + infinitive.',
      'jouer au / aux for games.',
      'faire du / de la for sports.',
    ],
  },

  'a1-28': {
    sections: [
      rule(
        'Règle 1',
        'Preference verbs',
        'Aimer, adorer, détester and préférer take the infinitive. Negate with ne… pas around the first verb only.',
        {
          examples: [
            {
              fr: 'Je n’aime pas courir.',
              en: 'I do not like running.',
            },
            {
              fr: 'Nous préférons sortir.',
              en: 'We prefer going out.',
            },
          ],
          checks: [
            check('Je n’aime pas ___.', 'I do not like running.', 'courir', ['courir', 'courez'], 'The second verb stays in the infinitive.'),
            check('Nous ___ voyager.', 'We love travelling.', 'adorons', ['adorons', 'adorez'], 'nous adorons.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Games, sports and music',
        'Jouer à for games, faire de for sports, music and outings. The article combines with the preposition: au, aux, du, de la.',
        {
          table: {
            head: ['Activity', 'French'],
            rows: [
              ['football', 'jouer au football'],
              ['cards', 'jouer aux cartes'],
              ['cycling', 'faire du vélo'],
              ['music', 'faire de la musique'],
            ],
          },
          checks: [
            check('Je fais de la ___.', 'I play music.', 'musique', ['musique', 'vélo'], 'de la musique is feminine.'),
            check('Ils jouent ___ cartes.', 'They play cards.', 'aux', ['aux', 'au'], 'cartes is plural.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Your free time',
        'One preference, one activity.',
        {
          checks: [
            check('Je ___ le football.', 'I like football.', 'regarde', ['regarde', 'regardes'], 'je regarde.'),
            check('Elle fait ___ vélo.', 'She cycles.', 'du', ['du', 'des'], 'vélo is masculine and singular: du vélo.'),
            check('Tu aimes ___?', 'Do you like dancing?', 'danser', ['danser', 'danse'], 'Infinitive after aimer.'),
          ],
        },
      ),
    ],
    remember: [
      'Preference verb + infinitive.',
      'jouer au / aux.',
      'faire du / de la.',
    ],
  },

  'a1-29': {
    sections: [
      rule(
        'Règle 1',
        'Il fait: the weather',
        'Temperature and general conditions use il fait: il fait chaud, il fait froid, il fait beau. The adjective never changes.',
        {
          examples: [
            {
              fr: 'Il fait chaud aujourd’hui.',
              en: 'It is hot today.',
            },
            {
              fr: 'Il fait froid en hiver.',
              en: 'It is cold in winter.',
            },
          ],
          checks: [
            check('Il ___ chaud.', 'It is hot.', 'fait', ['fait', 'est'], 'Weather uses il fait.'),
            check('Il neige et il fait ___.', 'It is snowing and cold.', 'froid', ['froid', 'chaud'], 'Snow and cold go together: il fait froid.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Rain, snow and wind',
        'Rain and snow are verbs: il pleut, il neige. Wind, sun and clouds are nouns: il y a du vent, du soleil, des nuages.',
        {
          table: {
            head: ['Weather', 'French'],
            rows: [
              ['it is raining', 'il pleut'],
              ['it is snowing', 'il neige'],
              ['it is windy', 'il y a du vent'],
              ['it is sunny', 'il y a du soleil'],
            ],
          },
          checks: [
            check('Il ___ aujourd’hui.', 'It is raining today.', 'pleut', ['pleut', 'neige'], 'pleuvoir: il pleut.'),
            check('Il y a du ___.', 'It is windy.', 'vent', ['vent', 'soleil'], 'du vent = wind.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Weather and seasons',
        'What the weather is, and when.',
        {
          checks: [
            check('En ___, il neige.', 'In winter, it snows.', 'hiver', ['hiver', 'été'], 'en hiver = in winter.'),
            check('Il y a du ___.', 'The sun is out.', 'soleil', ['soleil', 'nuage'], 'du soleil = sunshine.'),
            check('Il fait ___ au printemps.', 'It is mild in spring.', 'doux', ['doux', 'chaud'], 'doux = mild.'),
          ],
        },
      ),
    ],
    remember: [
      'il fait + adjective.',
      'il pleut / il neige.',
      'il y a du vent, du soleil.',
    ],
  },

  'a1-30': {
    sections: [
      rule(
        'Règle 1',
        'Describing the weather',
        'Il fait covers conditions: il fait beau, il fait mauvais, il fait doux. Il y a introduces a noun: il y a des nuages, du vent, du soleil.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['good weather', 'il fait beau'],
              ['bad weather', 'il fait mauvais'],
              ['cloudy', 'il y a des nuages'],
              ['sunny', 'il y a du soleil'],
            ],
          },
          checks: [
            check('Il fait ___ aujourd’hui.', 'The weather is bad today.', 'mauvais', ['mauvais', 'mauvaise'], 'Weather stays masculine: il fait mauvais.'),
            check('Il y a ___ nuages.', 'There are some clouds.', 'des', ['des', 'du'], 'nuages is plural: des nuages.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'The four seasons',
        'Le printemps, l’été, l’automne and l’hiver. The usual forms are au printemps, en été, en automne and en hiver.',
        {
          table: {
            head: ['Season', 'French'],
            rows: [
              ['spring', 'au printemps'],
              ['summer', 'en été'],
              ['autumn', 'en automne'],
              ['winter', 'en hiver'],
            ],
          },
          checks: [
            check('___ printemps, il pleut.', 'In spring, it rains.', 'Au', ['Au', 'En'], 'The fixed form is au printemps.'),
            check('En ___, il fait chaud.', 'In summer, it is hot.', 'été', ['été', 'hiver'], 'en été = in summer.'),
          ],
        },
      ),
      rule(
        'À toi',
        'The forecast',
        'Read a simple forecast aloud.',
        {
          checks: [
            check('Il ___ aujourd’hui.', 'It is snowing today.', 'neige', ['neige', 'pleut'], 'neiger: il neige.'),
            check('En été, il fait ___.', 'In summer, it is hot.', 'chaud', ['chaud', 'froid'], 'en été means summer, so it is hot.'),
            check('Il y a du ___.', 'It is windy.', 'vent', ['vent', 'soleil'], 'du vent = wind.'),
          ],
        },
      ),
    ],
    remember: [
      'il fait beau / mauvais / doux.',
      'il y a du / des + noun.',
      'au printemps, en été, en automne, en hiver.',
    ],
  },
};
