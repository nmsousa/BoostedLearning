/**
 * Grammar reference for Explore+.
 * Grammar points are authored once and linked to lessons by stable IDs.
 */
import { LESSONS } from './lessons';
import type { Lesson, LessonBand } from './lesson-types';

export interface GrammarPoint {
  id: string;
  lessonId: string;
  band: LessonBand;
  title: string;
  explanation: string;
  examples: string[];
  prerequisites: string[];
}

const definitions: Record<string, Omit<GrammarPoint, 'lessonId' | 'band'>> = {
  'greetings-and-register': {
    id: 'greetings-and-register', title: 'Greetings and register',
    explanation: 'Choose a greeting that fits the time of day and relationship. Bonjour is the normal daytime greeting, bonsoir an evening greeting, and salut is informal. Bonne soirée is a farewell; bonne nuit is usually said before sleep.',
    examples: ['Bonjour, madame.', 'Bonsoir, monsieur.', 'Salut, ça va ?', 'Bonne nuit !'], prerequisites: [],
  },
  'polite-requests-fixed-expressions': {
    id: 'polite-requests-fixed-expressions', title: 'Polite expressions',
    explanation: 'S’il vous plaît means “please” and goes with vous: strangers, shop staff, several people. With tu it becomes s’il te plaît — the same word, following the person you are speaking to. Merci and de rien form a common thank-you exchange: merci beaucoup, then de rien.',
    examples: ['Un café, s’il vous plaît.', 'Un café, s’il te plaît.', 'Merci beaucoup. — De rien.'], prerequisites: ['greetings-and-register'],
  },
  'subject-pronouns-je-tu-vous': {
    id: 'subject-pronouns-je-tu-vous', title: 'You: tu or vous?',
    explanation: 'French has two words for “you”. Use tu for one person you know well — friends, family, classmates, children. Use vous for one adult you do not know well, and for any group of people, however close. Strangers, shop assistants, teachers and older people get vous; when in doubt, start with vous and let the other person invite tu. Only one letter in the verb usually shows the difference: tu es / vous êtes, tu as / vous avez, tu parles / vous parlez. Je means I.',
    examples: ['Je suis Léa.', 'Tu es Alex ?', 'Vous êtes monsieur Martin ?', 'Tu as faim ? — Vous avez faim, madame ?'], prerequisites: [],
  },
  'etre-present-singular': {
    id: 'etre-present-singular', title: 'Être in the present',
    explanation: 'Être means to be. The forms introduced here are je suis, tu es and vous êtes.',
    examples: ['Je suis Alex.', 'Tu es belge ?', 'Vous êtes madame Dupont ?'], prerequisites: ['subject-pronouns-je-tu-vous'],
  },
  'sappeler-present-singular': {
    id: 'sappeler-present-singular', title: 'S’appeler in the present',
    explanation: 'S’appeler means to be called. Learn the complete forms je m’appelle, tu t’appelles and vous vous appelez.',
    examples: ['Je m’appelle Léa.', 'Comment tu t’appelles ?', 'Comment vous vous appelez ?'], prerequisites: ['subject-pronouns-je-tu-vous'],
  },
  'noun-gender': {
    id: 'noun-gender', title: 'Grammatical gender',
    explanation: 'Every French noun is masculine or feminine. Learn the article together with the noun; gender is not always predictable from the ending.',
    examples: ['un livre', 'une chaise', 'un téléphone', 'une maison'], prerequisites: [],
  },
  'indefinite-articles-un-une-des': {
    id: 'indefinite-articles-un-une-des', title: 'Indefinite articles',
    explanation: 'Use un with masculine singular nouns, une with feminine singular nouns, and des with plural nouns.',
    examples: ['un livre', 'une maison', 'des amis'], prerequisites: ['noun-gender'],
  },
  'definite-articles-le-la-les': {
    id: 'definite-articles-le-la-les', title: 'Definite articles',
    explanation: 'Use le with masculine singular nouns, la with feminine singular nouns, and les with plural nouns. Before a vowel sound, le/la becomes l’.',
    examples: ['le livre', 'la maison', 'les livres', 'l’ami'], prerequisites: ['noun-gender'],
  },
  'cest-ce-sont': {
    id: 'cest-ce-sont', title: 'C’est and ce sont',
    explanation: 'Use c’est to identify one person or thing and ce sont to identify more than one.',
    examples: ['C’est un livre.', 'C’est une chaise.', 'Ce sont des amis.'], prerequisites: ['indefinite-articles-un-une-des'],
  },
  'numbers-zero-to-twenty': {
    id: 'numbers-zero-to-twenty', title: 'Numbers 0–20',
    explanation: 'Learn the numbers from zero to twenty. Un can be the number one or the masculine indefinite article; the sentence context distinguishes them.',
    examples: ['zéro, un, deux, trois', 'dix, onze, douze', 'dix-sept, dix-huit, dix-neuf, vingt'], prerequisites: [],
  },
  'avoir-present-singular': {
    id: 'avoir-present-singular', title: 'Avoir in the present',
    explanation: 'Avoir means to have. The forms introduced here are j’ai, tu as, il a and elle a.',
    examples: ['J’ai deux livres.', 'Tu as un frère.', 'Elle a quinze ans.'], prerequisites: ['numbers-zero-to-twenty'],
  },
  'age-with-avoir': {
    id: 'age-with-avoir', title: 'Expressing age with avoir',
    explanation: 'French uses avoir for age: literally “I have ten years”. Do not use être to say how old someone is.',
    examples: ['J’ai dix ans.', 'Tu as vingt ans ?', 'Elle a quinze ans.'], prerequisites: ['avoir-present-singular'],
  },
  'nationality-adjective-agreement': {
    id: 'nationality-adjective-agreement', title: 'Nationality agreement',
    explanation: 'Nationality adjectives agree with the person’s gender. They are not capitalised in French when used as adjectives.',
    examples: ['Il est portugais.', 'Elle est portugaise.', 'Il est belge.', 'Elle est belge.'], prerequisites: ['etre-present-singular'],
  },
  'countries-prepositions': {
    id: 'countries-prepositions', title: 'Prepositions with countries and cities',
    explanation: 'Use à with cities, en with most feminine countries, au with masculine countries and aux with plural countries. Venir de changes to du / des where needed.',
    examples: ['à Bruxelles', 'en Belgique', 'au Portugal', 'aux États-Unis', 'venir du Portugal'], prerequisites: [],
  },
  'venir-de-present': {
    id: 'venir-de-present', title: 'Venir de',
    explanation: 'Venir de means to come from. The preposition combines with the country article: du Portugal, de Belgique, des États-Unis.',
    examples: ['Je viens du Portugal.', 'Elle vient de Belgique.'], prerequisites: ['countries-prepositions'],
  },
  'habiter-parler-present': {
    id: 'habiter-parler-present', title: 'Habiter and parler',
    explanation: 'Use habiter à + city to say where you live and parler + language to say which language you speak.',
    examples: ['J’habite à Bruxelles.', 'Je parle français.'], prerequisites: ['countries-prepositions'],
  },
  'possessive-adjectives-mon-ma-mes': {
    id: 'possessive-adjectives-mon-ma-mes', title: 'Possessive adjectives mon, ma, mes',
    explanation: 'The possessive agrees with the noun: mon for masculine singular, ma for feminine singular and mes for plural. Use mon before a feminine noun beginning with a vowel sound.',
    examples: ['mon père', 'ma mère', 'mes parents', 'mon amie'], prerequisites: ['noun-gender'],
  },
  'family-nouns': {
    id: 'family-nouns', title: 'Family vocabulary',
    explanation: 'Learn family nouns together with their articles. Some words have meanings that depend on context, such as fille (girl or daughter).',
    examples: ['le père', 'la sœur', 'le fils', 'la fille'], prerequisites: ['noun-gender'],
  },
  'polite-request-je-voudrais': {
    id: 'polite-request-je-voudrais', title: 'Polite requests with je voudrais',
    explanation: 'Je voudrais means “I would like”. It is a polite request and is more courteous than je veux.',
    examples: ['Je voudrais un café.', 'Je voudrais un verre d’eau.'], prerequisites: [],
  },
  'avec-sans': {
    id: 'avec-sans', title: 'Avec and sans',
    explanation: 'Avec means with and sans means without. They are followed by a noun or noun phrase.',
    examples: ['un thé avec du lait', 'un café sans sucre'], prerequisites: [],
  },
  'cafe-ordering-expressions': {
    id: 'cafe-ordering-expressions', title: 'Café expressions',
    explanation: 'Un café in France usually means an espresso. La carte is the list of dishes and drinks; le menu often means a set-price meal.',
    examples: ['Un café, s’il vous plaît.', 'La carte, s’il vous plaît.', 'L’addition, s’il vous plaît.'], prerequisites: ['polite-request-je-voudrais'],
  },
  'adjective-gender-number-agreement': {
    id: 'adjective-gender-number-agreement', title: 'Adjective agreement',
    explanation: 'Many adjectives change spelling to agree with the noun in gender and number. Feminine forms often add -e, but common adjectives may have irregular forms.',
    examples: ['un garçon grand', 'une fille grande', 'un homme vieux', 'une femme vieille'], prerequisites: ['noun-gender'],
  },
  'adjective-position': {
    id: 'adjective-position', title: 'Adjective position',
    explanation: 'Many adjectives follow the noun, but common short adjectives such as petit, grand, beau and vieux often come before it.',
    examples: ['un petit garçon', 'une belle maison', 'un vieux livre'], prerequisites: ['adjective-gender-number-agreement'],
  },
  'beau-vieux-forms': {
    id: 'beau-vieux-forms', title: 'Beau and vieux before vowel sounds',
    explanation: 'Before a masculine singular noun beginning with a vowel sound, beau becomes bel and vieux becomes vieil.',
    examples: ['un bel homme', 'un vieil ami'], prerequisites: ['adjective-position'],
  },
  'present-regular-er-verbs': {
    id: 'present-regular-er-verbs', title: 'Regular -er verbs in the present',
    explanation: 'Remove -er and add -e, -es, -e, -ons, -ez, -ent. The endings -e, -es and -ent are usually silent.',
    examples: ['je parle', 'tu parles', 'elle parle', 'nous parlons', 'vous parlez', 'ils parlent'], prerequisites: ['subject-pronouns-je-tu-vous'],
  },
  'subject-pronouns-all-persons': {
    id: 'subject-pronouns-all-persons', title: 'All subject pronouns',
    explanation: 'French present-tense verbs change according to the subject. Learn nous, ils and elles alongside je, tu, il, elle and vous.',
    examples: ['nous parlons', 'vous parlez', 'ils parlent', 'elles parlent'], prerequisites: ['present-regular-er-verbs'],
  },
  'negation-ne-pas-preview': {
    id: 'negation-ne-pas-preview', title: 'Preview: ne…pas',
    explanation: 'A standard negative places ne before the conjugated verb and pas after it. This lesson previews the structure; it is explained fully in the questions lesson.',
    examples: ['Je ne parle pas.', 'Elle ne travaille pas.'], prerequisites: ['present-regular-er-verbs'],
  },
  'il-y-a': {
    id: 'il-y-a', title: 'Il y a',
    explanation: 'Il y a means there is or there are. It has the same form with singular and plural nouns.',
    examples: ['Il y a une école.', 'Il y a des restaurants.'], prerequisites: [],
  },
  'ou-est-ou-sont': {
    id: 'ou-est-ou-sont', title: 'Où est and où sont',
    explanation: 'Use où est with one thing and où sont with plural things.',
    examples: ['Où est la gare ?', 'Où sont les toilettes ?'], prerequisites: ['il-y-a'],
  },
  'place-prepositions': {
    id: 'place-prepositions', title: 'Place prepositions',
    explanation: 'Près de means near, loin de means far from and à côté de means next to. The form de may contract with le or les.',
    examples: ['près du café', 'à côté de la gare', 'loin des magasins'], prerequisites: [],
  },
  'basic-directions': {
    id: 'basic-directions', title: 'Basic directions',
    explanation: 'Use à gauche, à droite and tout droit to give or understand simple directions.',
    examples: ['à gauche', 'à droite', 'tout droit'], prerequisites: [],
  },
  'question-words': {
    id: 'question-words', title: 'Question words',
    explanation: 'Learn the common question words qui, quoi, où, quand, pourquoi, comment and combien.',
    examples: ['Qui est là ?', 'Où habites-tu ?', 'Pourquoi ?', 'Combien ça coûte ?'], prerequisites: [],
  },
  'question-formation-three-patterns': {
    id: 'question-formation-three-patterns', title: 'Three ways to ask questions',
    explanation: 'French questions can use rising intonation, est-ce que or inversion. Est-ce que is a useful neutral pattern; inversion is more formal.',
    examples: ['Tu viens ?', 'Est-ce que tu viens ?', 'Viens-tu ?'], prerequisites: ['question-words'],
  },
  'negation-ne-pas': {
    id: 'negation-ne-pas', title: 'Negation with ne…pas',
    explanation: 'In standard written French, ne comes before the conjugated verb and pas after it. In informal speech, ne is often omitted.',
    examples: ['Je ne sais pas.', 'Elle ne parle pas anglais.'], prerequisites: ['present-regular-er-verbs'],
  },
  'days-of-week': {
    id: 'days-of-week', title: 'Days of the week',
    explanation: 'Days are masculine and not capitalised in French. Le + day can express a recurring weekly habit.',
    examples: ['lundi', 'mardi', 'le vendredi'], prerequisites: [],
  },
  'telling-time-il-est': {
    id: 'telling-time-il-est', title: 'Telling the time',
    explanation: 'Use il est + number + heure(s). French often uses the 24-hour clock in schedules and written contexts.',
    examples: ['Il est huit heures.', 'Il est midi.', 'Il est vingt heures.'], prerequisites: ['numbers-zero-to-twenty'],
  },
  'et-quart-et-demie': {
    id: 'et-quart-et-demie', title: 'Quarter past and half past',
    explanation: 'Et quart means quarter past; et demie means half past. The word heure is feminine, which explains demie.',
    examples: ['huit heures et quart', 'neuf heures et demie'], prerequisites: ['telling-time-il-est'],
  },
  'frequency-le-plus-day': {
    id: 'frequency-le-plus-day', title: 'Recurring days',
    explanation: 'Use le before a weekday to talk about something that happens regularly on that day.',
    examples: ['Je travaille le lundi.', 'Je fais du sport le samedi.'], prerequisites: ['days-of-week'],
  },
  'partitive-articles-du-de-la-de-l-des': {
    id: 'partitive-articles-du-de-la-de-l-des', title: 'Partitive articles',
    explanation: 'Use du with masculine singular nouns, de la with feminine singular nouns, de l’ before a vowel sound and des with plural nouns for an unspecified quantity.',
    examples: ['du pain', 'de la viande', 'de l’eau', 'des pommes'], prerequisites: ['definite-articles-le-la-les'],
  },
  'quantity-de': {
    id: 'quantity-de', title: 'De after quantities',
    explanation: 'After a quantity expression such as un kilo, beaucoup or un peu, use de or d’ rather than a partitive article.',
    examples: ['un kilo de pommes', 'beaucoup de pain', 'un peu d’eau'], prerequisites: ['partitive-articles-du-de-la-de-l-des'],
  },
  'negative-quantity-de': {
    id: 'negative-quantity-de', title: 'De in negative quantity expressions',
    explanation: 'After a negative verb, du, de la, de l’ and des usually become de or d’.',
    examples: ['Je ne mange pas de viande.', 'Je ne bois pas de lait.'], prerequisites: ['negation-ne-pas', 'partitive-articles-du-de-la-de-l-des'],
  },
  'countable-food-nouns': {
    id: 'countable-food-nouns', title: 'Countable food nouns',
    explanation: 'Use un or une for one countable item, such as une pomme or une banane.',
    examples: ['une pomme', 'une orange', 'une tomate'], prerequisites: ['indefinite-articles-un-une-des'],
  },
  'home-and-room-vocabulary': {
    id: 'home-and-room-vocabulary', title: 'Rooms and household objects',
    explanation: 'Learn household nouns together with their articles. This helps you remember both meaning and grammatical gender.',
    examples: ['une cuisine', 'un salon', 'un réfrigérateur'], prerequisites: ['noun-gender'],
  },
  'prepositions-dans-sur-sous': {
    id: 'prepositions-dans-sur-sous', title: 'Dans, sur and sous',
    explanation: 'Dans means in/inside, sur means on and sous means under. They introduce a noun phrase.',
    examples: ['dans la cuisine', 'sur la table', 'sous le lit'], prerequisites: [],
  },
  'preference-verbs-plus-infinitive': {
    id: 'preference-verbs-plus-infinitive', title: 'Preference verbs + infinitive',
    explanation: 'Aimer, adorer, détester and préférer can be followed by an infinitive to talk about activities.',
    examples: ['J’aime lire.', 'Elle adore danser.', 'Nous préférons voyager.'], prerequisites: ['present-regular-er-verbs'],
  },
  'jouer-a-contractions': {
    id: 'jouer-a-contractions', title: 'Jouer à and contractions',
    explanation: 'Use jouer à for games and sports. À + le contracts to au; à + les contracts to aux.',
    examples: ['jouer au football', 'jouer à la pétanque', 'jouer aux cartes'], prerequisites: ['definite-articles-le-la-les'],
  },
  'faire-de-activities': {
    id: 'faire-de-activities', title: 'Faire de for activities',
    explanation: 'Use faire de with many activities. De + le contracts to du; de + la remains de la; de + les becomes des.',
    examples: ['faire du vélo', 'faire de la natation', 'faire des exercices'], prerequisites: ['definite-articles-le-la-les'],
  },
  'weather-impersonal-il-fait': {
    id: 'weather-impersonal-il-fait', title: 'Il fait for the weather',
    explanation: 'Use il fait + adjective to describe temperature and general conditions. The il is impersonal.',
    examples: ['Il fait chaud.', 'Il fait froid.', 'Il fait beau.'], prerequisites: [],
  },
  'weather-il-y-a': {
    id: 'weather-il-y-a', title: 'Il y a for weather nouns',
    explanation: 'Use il y a + noun to say that something is present in the weather.',
    examples: ['Il y a du soleil.', 'Il y a du vent.', 'Il y a des nuages.'], prerequisites: ['il-y-a'],
  },
  'weather-pleut-neige': {
    id: 'weather-pleut-neige', title: 'Il pleut and il neige',
    explanation: 'These are impersonal expressions for rain and snow: il pleut, il neige.',
    examples: ['Il pleut.', 'Il neige en hiver.'], prerequisites: [],
  },
  'seasons': {
    id: 'seasons', title: 'The seasons',
    explanation: 'Learn the four seasons with their articles. Use en with seasons in common time expressions.',
    examples: ['au printemps', 'en été', 'en automne', 'en hiver'], prerequisites: [],
  },
};

export const GRAMMAR_POINTS: readonly GrammarPoint[] = LESSONS.flatMap(lesson =>
  (lesson.grammarPoints ?? []).flatMap(id => {
    const definition = definitions[id];
    return definition ? [{ ...definition, lessonId: lesson.id, band: lesson.band }] : [];
  }),
);

export function grammarForLesson(lessonId: string): GrammarPoint[] {
  return GRAMMAR_POINTS.filter(point => point.lessonId === lessonId);
}


/** Check that every grammar-point ID referenced by a lesson has a definition. */
export function validateGrammarLinks(lessons: readonly Lesson[] = LESSONS): string[] {
  const issues: string[] = [];
  for (const lesson of lessons) {
    for (const pointId of lesson.grammarPoints ?? []) {
      if (!definitions[pointId]) issues.push(`${lesson.id}: missing grammar definition “${pointId}”`);
    }
  }
  return issues;
}
