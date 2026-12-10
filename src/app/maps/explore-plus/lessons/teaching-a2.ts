/**
 * Teaching content for the A2 lessons, written as grammar-book spreads.
 *
 * Same shape as teaching-a1.ts: a lesson gets a table of contents, one page per
 * rule and the quick checks answered right under it. Every check uses only
 * words the course has taught by that lesson (npm run content:check flags any
 * option the learner has not met yet).
 *
 * @module explore-plus/lessons/teaching-a2
 */
import type { LessonTeaching } from './lesson-types';
import { check, rule } from './teaching-utils';

export const TEACHING_A2: Record<string, LessonTeaching> = {
  'a2-01': {
    sections: [
      rule(
        'Règle 1',
        'Aller: to go',
        'Aller is irregular, so learn its forms as they are. It names a destination with à, and answers the question où vas-tu?',
        {
          table: {
            head: ['Subject', 'Aller'],
            rows: [
              ['je', 'vais'],
              ['tu', 'vas'],
              ['il / elle / on', 'va'],
              ['nous', 'allons'],
              ['vous', 'allez'],
              ['ils / elles', 'vont'],
            ],
          },
          checks: [
            check('Nous ___ à Paris.', 'We are going to Paris.', 'allons', ['allons', 'allez'], 'nous allons.'),
            check('Je ___ au marché.', 'I am going to the market.', 'vais', ['vais', 'va'], 'je vais.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'à + le = au',
        'The preposition à and the article le join into au; à and les join into aux. Places that already carry un or une keep them.',
        {
          examples: [
            {
              fr: 'Je vais au cinéma.',
              en: 'I am going to the cinema.',
            },
            {
              fr: 'Nous allons aux toilettes.',
              en: 'We are going to the toilets.',
            },
          ],
          table: {
            head: ['From', 'To'],
            rows: [
              ['à + le', 'au'],
              ['à + les', 'aux'],
              ['à + la', 'à la'],
              ['à + l’', 'à l’'],
            ],
          },
          checks: [
            check('Il a mal ___ ventre.', 'He has a stomach ache.', 'au', ['au', 'aux'], 'ventre is masculine singular: au ventre.'),
            check('Elle va ___ cinéma.', 'She is going to the cinema.', 'au', ['au', 'aux'], 'cinéma is singular: au cinéma.'),
          ],
        },
      ),
      rule(
        'Règle 3',
        'How you travel',
        'En train, en bus and en métro use en. À pied and à vélo use à. Un billet is the ticket you buy.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['by train', 'en train'],
              ['by bus', 'en bus'],
              ['by underground', 'en métro'],
              ['on foot', 'à pied'],
              ['by bike', 'à vélo'],
            ],
          },
          checks: [
            check('Je vais au travail ___ vélo.', 'I go to work by bike.', 'à', ['à', 'en'], 'à vélo is the fixed phrase.'),
            check('Nous voyageons ___ train.', 'We travel by train.', 'en', ['en', 'au'], 'en train: en for a closed vehicle.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Get around town',
        'Destination, then the way you travel.',
        {
          checks: [
            check('Où ___ -tu?', 'Where are you going?', 'vas', ['vas', 'va'], 'tu vas.'),
            check('Je prends le ___.', 'I take the underground.', 'métro', ['métro', 'billet'], 'le métro = the underground.'),
          ],
        },
      ),
    ],
    remember: [
      'je vais, tu vas, il va, nous allons, vous allez, ils vont.',
      'à + le = au, à + les = aux.',
      'en train, en bus, à pied.',
    ],
  },

  'a2-02': {
    sections: [
      rule(
        'Règle 1',
        'The near future',
        'For a plan just ahead, use aller + infinitive. It is the same construction as to be going to in English.',
        {
          examples: [
            {
              fr: 'Je vais manger avec vous.',
              en: 'I am going to eat with you.',
            },
            {
              fr: 'Nous allons sortir ce soir.',
              en: 'We are going out tonight.',
            },
          ],
          watch: 'Aller takes its own present forms: je vais, tu vas, nous allons.',
          checks: [
            check('Je ___ visiter Paris.', 'I am going to visit Paris.', 'vais', ['vais', 'vas'], 'je vais + infinitive.'),
            check('Ils vont ___ demain.', 'They are going to leave tomorrow.', 'partir', ['partir', 'partent'], 'After aller, the second verb stays in the infinitive.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Invite and answer',
        'Tu veux…? invites somebody. Avec plaisir accepts, désolé, je ne peux pas declines politely.',
        {
          table: {
            head: ['', 'Meaning'],
            rows: [
              ['tu veux… ?', 'do you want to… ?'],
              ['avec plaisir', 'with pleasure'],
              ['désolé', 'sorry'],
              ['je ne peux pas', 'I cannot'],
            ],
          },
          checks: [
            check('Tu ___ venir samedi prochain?', 'Do you want to come next Saturday?', 'veux', ['veux', 'peux'], 'vouloir: tu veux.'),
            check('___ plaisir, je viens à la fête.', 'With pleasure, I am coming to the party.', 'Avec', ['Avec', 'Sans'], 'avec plaisir accepts.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Make plans',
        'Invite, accept, decline.',
        {
          checks: [
            check('Je ne ___ pas venir.', 'I cannot come.', 'peux', ['peux', 'veux'], 'je ne peux pas = I cannot.'),
            check('Nous allons au ___ ce soir.', 'We are going to the cinema tonight.', 'cinéma', ['cinéma', 'restaurant'], 'un cinéma = a cinema.'),
          ],
        },
      ),
    ],
    remember: [
      'aller + infinitive = near future.',
      'tu veux… ? invites somebody.',
      'avec plaisir / je ne peux pas.',
    ],
  },

  'a2-03': {
    sections: [
      rule(
        'Règle 1',
        'The passé composé with avoir',
        'A completed action takes avoir in the present plus a past participle: j’ai mangé, tu as vu, il a fait. The auxiliary changes, never the participle.',
        {
          table: {
            head: ['Subject', 'Example'],
            rows: [
              ['j’', 'j’ai mangé'],
              ['tu', 'tu as regardé'],
              ['il / elle', 'il a fait'],
              ['nous', 'nous avons pris'],
              ['vous', 'vous avez acheté'],
            ],
          },
          checks: [
            check('Tu ___ vu ce film.', 'You have seen this film.', 'as', ['as', 'a'], 'tu as + participle.'),
            check('Ils ont ___ une promenade.', 'They went for a walk.', 'fait', ['fait', 'faire'], 'With avoir the participle never agrees: fait.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Saying no in the past',
        'Ne… pas surrounds the auxiliary: je n’ai pas mangé. Pas encore adds not yet.',
        {
          examples: [
            {
              fr: 'Je n’ai pas mangé.',
              en: 'I did not eat.',
            },
            {
              fr: 'Il n’est pas encore arrivé.',
              en: 'He has not arrived yet.',
            },
          ],
          checks: [
            check('Je n’ai ___ mangé.', 'I did not eat.', 'pas', ['pas', 'pas encore'], 'ne… pas = the plain negative.'),
            check('Elle n’a pas ___ fini.', 'She has not finished yet.', 'encore', ['encore', 'déjà'], 'pas encore = not yet.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Tell about last weekend',
        'A trip, a meal, a film.',
        {
          checks: [
            check('J’ai ___ une promenade.', 'I went for a walk.', 'fait', ['fait', 'faites'], 'avoir takes the masculine singular participle.'),
            check('___ , j’ai vu un film.', 'Yesterday, I saw a film.', 'Hier', ['Hier', 'Déjà'], 'hier = yesterday.'),
          ],
        },
      ),
    ],
    remember: [
      'avoir in the present + past participle.',
      'Ne… pas surrounds the auxiliary.',
      'pas encore = not yet.',
    ],
  },

  'a2-04': {
    sections: [
      rule(
        'Règle 1',
        'Movement verbs take être',
        'Aller, partir, arriver and rester build the passé composé with être. The past participle then agrees with the subject.',
        {
          table: {
            head: ['Subject', 'Example'],
            rows: [
              ['je, masc.', 'je suis allé'],
              ['je, fem.', 'je suis allée'],
              ['ils, masc.', 'ils sont partis'],
              ['elles', 'elles sont parties'],
            ],
          },
          checks: [
            check('Elle est ___.', 'She has left.', 'partie', ['partie', 'parties'], 'A feminine singular subject takes partie.'),
            check('Ils sont ___ à Marseille.', 'They have gone to Marseille.', 'allés', ['allés', 'allé'], 'A plural subject adds -s.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'The trip’s words',
        'Le voyage names the whole trip, l’avion the plane, l’aéroport where it lands, la valise what you carry. Les vacances are the holidays.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['the trip', 'le voyage'],
              ['the plane', 'l’avion'],
              ['the airport', 'l’aéroport'],
              ['the suitcase', 'la valise'],
              ['the beach', 'la plage'],
            ],
          },
          checks: [
            check('Nous partons en ___.', 'We are leaving by plane.', 'avion', ['avion', 'valise'], 'en avion = by plane.'),
            check('Une ___ en Espagne.', 'A week in Spain.', 'semaine', ['semaine', 'valise'], 'une semaine = a week.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Tell about a trip',
        'Say where you went and how.',
        {
          checks: [
            check('Je suis ___ à la plage.', 'I went to the beach.', 'allé', ['allé', 'allée'], 'A masculine subject takes allé.'),
            check('Nous sommes ___ une semaine.', 'We stayed for a week.', 'restés', ['restés', 'resté'], 'nous is plural: restés.'),
          ],
        },
      ),
    ],
    remember: [
      'être + participle for movement verbs.',
      'The participle agrees with the subject.',
      'le voyage, l’avion, la valise.',
    ],
  },
  'a2-05': {
    sections: [
      rule(
        'Règle 1',
        'Reflexive verbs',
        'A reflexive verb carries a pronoun that mirrors the subject. Put it before the conjugated verb and match it to the person.',
        {
          table: {
            head: ['Subject', 'Se lever'],
            rows: [
              ['je', 'je me lève'],
              ['tu', 'tu te lèves'],
              ['il / elle', 'il se lève'],
              ['nous', 'nous nous levons'],
              ['vous', 'vous vous levez'],
              ['ils / elles', 'ils se lèvent'],
            ],
          },
          checks: [
            check('Tu ___ lèves tôt.', 'You get up early.', 'te', ['te', 'se'], 'tu te lèves.'),
            check('Nous nous ___ à sept heures.', 'We get up at seven.', 'levons', ['levons', 'levez'], 'nous nous levons.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Me, te, se before a vowel',
        'Before a vowel or a mute h, me, te and se drop their e and take an apostrophe: je m’habille, tu t’habilles, il s’habille.',
        {
          examples: [
            {
              fr: 'Je m’habille vite.',
              en: 'I get dressed quickly.',
            },
            {
              fr: 'Il s’appelle Paul.',
              en: 'His name is Paul.',
            },
          ],
          checks: [
            check('Je ___ habille.', 'I get dressed.', 'm’', ['m’', 'me'], 'habiller starts with a mute h: m’habille.'),
            check('Elle ___ couche tard.', 'She goes to bed late.', 'se', ['se', 's’'], 'coucher starts with a consonant: se couche.'),
          ],
        },
      ),
      rule(
        'Règle 3',
        'A day in order',
        'D’abord comes first, ensuite after. Se réveiller is to wake up, se lever to get up, se coucher to go to bed.',
        {
          table: {
            head: ['Moment', 'Verb'],
            rows: [
              ['the morning', 'se réveiller, se lever'],
              ['washing', 'se doucher, s’habiller'],
              ['meals', 'le petit-déjeuner, le déjeuner, le dîner'],
              ['the evening', 'se coucher'],
            ],
          },
          checks: [
            check('___ , je me lève.', 'First, I get up.', 'D’abord', ['D’abord', 'Ensuite'], 'd’abord comes first.'),
            check('Je me couche ___.', 'I go to bed late.', 'tard', ['tard', 'tôt'], 'tard = late.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Describe your day',
        'Morning, then evening.',
        {
          checks: [
            check('Je me ___ à sept heures.', 'I get up at seven.', 'lève', ['lève', 'levez'], 'je me lève.'),
            check('Il se ___ à dix heures.', 'He goes to bed at ten.', 'couche', ['couche', 'couches'], 'il se couche.'),
          ],
        },
      ),
    ],
    remember: [
      'je me lève, tu te lèves, il se lève.',
      'm’, t’, s’ before a vowel.',
      'd’abord, ensuite, tôt, tard.',
    ],
  },

  'a2-06': {
    sections: [
      rule(
        'Règle 1',
        'Avoir mal à + body part',
        'To say where it hurts, use avoir mal à with the definite article of the body part. à + le becomes au, à + les becomes aux.',
        {
          table: {
            head: ['Body part', 'French'],
            rows: [
              ['the head', 'avoir mal à la tête'],
              ['the stomach', 'avoir mal au ventre'],
              ['the back', 'avoir mal au dos'],
              ['the teeth', 'avoir mal aux dents'],
            ],
          },
          checks: [
            check('J’ai mal ___ tête.', 'I have a headache.', 'à la', ['à la', 'au'], 'tête is feminine: à la tête.'),
            check('Il a mal ___ ventre.', 'He has a stomach ache.', 'au', ['au', 'aux'], 'ventre is masculine singular: au ventre.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Symptoms with avoir',
        'French says I have a fever, not I am feverish: j’ai de la fièvre. To be ill is être malade; the doctor is le médecin.',
        {
          examples: [
            {
              fr: 'J’ai de la fièvre.',
              en: 'I have a fever.',
            },
            {
              fr: 'Je suis malade.',
              en: 'I am ill.',
            },
          ],
          checks: [
            check('J’ai ___ la fièvre.', 'I have a fever.', 'de', ['de', 'la'], 'The phrase is de la fièvre: de + la.'),
            check('Je vais chez le ___.', 'I am going to the doctor.', 'médecin', ['médecin', 'médicament'], 'le médecin = the doctor.'),
          ],
        },
      ),
      rule(
        'Règle 3',
        'Booking an appointment',
        'Un rendez-vous is the appointment; demander un rendez-vous asks for one. The chemist is la pharmacie.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['an appointment', 'un rendez-vous'],
              ['a medicine', 'un médicament'],
              ['the chemist', 'la pharmacie'],
            ],
          },
          checks: [
            check('Je voudrais un ___.', 'I would like an appointment.', 'rendez-vous', ['rendez-vous', 'médicament'], 'un rendez-vous = an appointment.'),
            check('Prends un ___ à la pharmacie.', 'Get a medicine at the chemist.', 'médicament', ['médicament', 'rendez-vous'], 'un médicament = a medicine.'),
          ],
        },
      ),
      rule(
        'À toi',
        'At the doctor’s',
        'Where it hurts, then what you need.',
        {
          checks: [
            check('J’ai mal ___ dents.', 'I have toothache.', 'aux', ['aux', 'au'], 'dents is plural: aux dents.'),
            check('Je suis ___.', 'I am ill.', 'malade', ['malade', 'médecin'], 'malade = ill.'),
          ],
        },
      ),
    ],
    remember: [
      'avoir mal à la tête, au ventre, aux dents.',
      'avoir de la fièvre.',
      'un rendez-vous chez le médecin.',
    ],
  },

  'a2-07': {
    sections: [
      rule(
        'Règle 1',
        'Comparing with plus and moins',
        'Plus + adjective + que makes the comparative; moins + adjective + que makes the opposite. Aussi… que means as… as.',
        {
          examples: [
            {
              fr: 'Cette robe est plus chère que la veste.',
              en: 'This dress is more expensive than the jacket.',
            },
          ],
          table: {
            head: ['Comparison', 'French'],
            rows: [
              ['more expensive', 'plus cher'],
              ['less expensive', 'moins cher'],
              ['as expensive', 'aussi cher'],
            ],
          },
          checks: [
            check('Cette veste est ___ chère.', 'This jacket is less expensive.', 'moins', ['moins', 'plus'], 'moins = less.'),
            check('Elle est aussi grande ___ moi.', 'She is as tall as me.', 'que', ['que', 'de'], 'aussi… que compares two things.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'The adjective agrees',
        'The adjective in a comparison still agrees with its noun: une veste plus chère, des chaussures plus chères.',
        {
          checks: [
            check('Les chaussures sont trop ___.', 'The shoes are too big.', 'grandes', ['grandes', 'grande'], 'chaussures is feminine plural.'),
            check('Ce pantalon est trop ___.', 'These trousers are too big.', 'grand', ['grand', 'grande'], 'pantalon is masculine singular.'),
          ],
        },
      ),
      rule(
        'Règle 3',
        'Too much',
        'Trop + adjective means too, and trop + a noun needs de: trop de vêtements.',
        {
          examples: [
            {
              fr: 'C’est trop cher.',
              en: 'It is too expensive.',
            },
          ],
          checks: [
            check('C’est ___ cher.', 'It is too expensive.', 'trop', ['trop', 'plus'], 'trop = too.'),
            check('Je voudrais ___ la robe.', 'I would like to try the dress on.', 'essayer', ['essayer', 'essayé'], 'The infinitive follows a modal.'),
          ],
        },
      ),
      rule(
        'À toi',
        'In the shop',
        'Ask for a size, then compare.',
        {
          checks: [
            check('Quelle est votre ___?', 'What is your size?', 'taille', ['taille', 'chaussures'], 'la taille = the size.'),
            check('Elle est plus chère ___ la veste.', 'It is more expensive than the jacket.', 'que', ['que', 'de'], 'plus… que.'),
          ],
        },
      ),
    ],
    remember: [
      'plus / moins / aussi + adjective + que.',
      'The adjective agrees.',
      'trop = too, trop de + noun.',
    ],
  },

  'a2-08': {
    sections: [
      rule(
        'Règle 1',
        'Professions without an article',
        'After être, a profession drops un or une: je suis infirmier, elle est professeure. Compare I am a nurse.',
        {
          examples: [
            {
              fr: 'Je suis infirmier.',
              en: 'I am a nurse.',
            },
            {
              fr: 'Elle est professeure.',
              en: 'She is a teacher.',
            },
          ],
          watch: 'The adjective can precede it: je suis une bonne infirmière.',
          checks: [
            check('Je suis ___.', 'I am a nurse.', 'infirmier', ['infirmier', 'un infirmier'], 'A profession after être takes no article.'),
            check('Elle est ___.', 'She is a teacher.', 'professeure', ['professeure', 'une professeure'], 'No article after être.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Depuis: it started before',
        'An action that began in the past and still goes on uses the present with depuis: je travaille ici depuis lundi.',
        {
          examples: [
            {
              fr: 'Je travaille ici depuis lundi.',
              en: 'I have been working here since Monday.',
            },
          ],
          checks: [
            check('Je travaille ici ___ lundi.', 'I have been working here since Monday.', 'depuis', ['depuis', 'pour'], 'depuis marks the starting point.'),
            check('Elle est malade ___ trois jours.', 'She has been ill for three days.', 'depuis', ['depuis', 'dans'], 'depuis + duration = for.'),
          ],
        },
      ),
      rule(
        'Règle 3',
        'The office',
        'Le travail is the work, le bureau the office, le collègue the colleague, le patron the boss. Une réunion gathers them; un courriel is an email.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['the work', 'le travail'],
              ['the office', 'le bureau'],
              ['the colleague', 'un collègue'],
              ['the boss', 'le patron'],
              ['the email', 'un courriel'],
            ],
          },
          checks: [
            check('J’envoie un ___.', 'I send an email.', 'courriel', ['courriel', 'réunion'], 'un courriel = an email.'),
            check('La ___ commence à neuf heures.', 'The meeting starts at nine.', 'réunion', ['réunion', 'bureau'], 'la réunion = the meeting.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Talk about your job',
        'Say what you do, then a detail.',
        {
          checks: [
            check('Je ___ à neuf heures.', 'I start at nine.', 'commence', ['commence', 'commencent'], 'je commence.'),
            check('Elle finit ___ six heures.', 'She finishes at six.', 'à', ['à', 'en'], 'An hour takes à.'),
          ],
        },
      ),
    ],
    remember: [
      'être + profession, no article.',
      'depuis + the present.',
      'commencer / finir à + hour.',
    ],
  },
  'a2-09': {
    sections: [
      rule(
        'Règle 1',
        'Giving an opinion',
        'Three openers do the same job: je pense que + a clause, à mon avis + a clause, je suis d’accord to agree.',
        {
          examples: [
            {
              fr: 'Je pense que c’est génial.',
              en: 'I think it is great.',
            },
          ],
          table: {
            head: ['', 'Use'],
            rows: [
              ['je pense que…', 'I think that…'],
              ['à mon avis…', 'in my opinion…'],
              ['je suis d’accord', 'I agree'],
              ['parce que…', 'because…'],
            ],
          },
          checks: [
            check('___ mon avis, c’est facile.', 'In my opinion, it is easy.', 'À', ['À', 'De'], 'The fixed phrase is à mon avis.'),
            check('Je suis ___.', 'I agree.', 'd’accord', ['d’accord', 'peur'], 'je suis d’accord = I agree.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'C’est + masculine adjective',
        'A general comment uses c’est with the masculine adjective: c’est génial, c’est difficile. The adjective never agrees here because c’est points at a situation.',
        {
          examples: [
            {
              fr: 'C’est intéressant.',
              en: 'It is interesting.',
            },
            {
              fr: 'C’est ennuyeux.',
              en: 'It is boring.',
            },
          ],
          checks: [
            check('C’est ___.', 'It is interesting.', 'intéressant', ['intéressant', 'intéressante'], 'C’est takes the masculine form.'),
            check('C’est ___ pour moi.', 'It is difficult for me.', 'difficile', ['difficile', 'facile'], 'difficile = difficult.'),
          ],
        },
      ),
      rule(
        'Règle 3',
        'Feelings',
        'Triste, heureux, stressé describe how you feel. Avoir peur means to be afraid, and it also takes avoir.',
        {
          table: {
            head: ['', 'Meaning'],
            rows: [
              ['triste', 'sad'],
              ['heureux', 'happy'],
              ['stressé', 'stressed'],
              ['avoir peur', 'to be afraid'],
            ],
          },
          checks: [
            check('J’ai ___.', 'I am afraid.', 'peur', ['peur', 'heureux'], 'avoir peur = to be afraid.'),
            check('Elle est ___.', 'She is sad.', 'triste', ['triste', 'tristesse'], 'triste = sad.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Give your opinion',
        'An opinion, a reason, a feeling.',
        {
          checks: [
            check('J’aime ce film ___ c’est génial.', 'I like this film because it is great.', 'parce que', ['parce que', 'pourquoi'], 'parce que gives the reason.'),
            check('C’est ___.', 'It is boring.', 'ennuyeux', ['ennuyeux', 'ennuyeuse'], 'C’est takes the masculine form.'),
          ],
        },
      ),
    ],
    remember: [
      'je pense que…, à mon avis…',
      'c’est + masculine adjective.',
      'avoir peur.',
    ],
  },

  'a2-10': {
    sections: [
      rule(
        'Règle 1',
        'The imparfait',
        'The imparfait describes a habit or a scene in the past. Take the nous form of the present, drop -ons, then add the endings.',
        {
          table: {
            head: ['Subject', 'Jouer'],
            rows: [
              ['je', 'je jouais'],
              ['tu', 'tu jouais'],
              ['il / elle', 'il jouait'],
              ['nous', 'nous jouions'],
              ['vous', 'vous jouiez'],
              ['ils / elles', 'ils jouaient'],
            ],
          },
          checks: [
            check('Quand j’étais petit, je ___ au foot.', 'When I was little, I played football.', 'jouais', ['jouais', 'jouait'], 'je jouais.'),
            check('Ils ___ à l’école.', 'They used to be at school.', 'étaient', ['étaient', 'était'], 'ils étaient.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Être and avoir, the two to know',
        'Être gives j’étais, il était, ils étaient; avoir gives j’avais, il avait, ils avaient. Both are irregular in the present and regular here.',
        {
          table: {
            head: ['Subject', 'Être', 'Avoir'],
            rows: [
              ['je', 'j’étais', 'j’avais'],
              ['il / elle', 'il était', 'il avait'],
              ['ils / elles', 'ils étaient', 'ils avaient'],
            ],
          },
          checks: [
            check('J’___ un chien autrefois.', 'I used to have a dog.', 'avais', ['avais', 'avait'], 'j’avais.'),
            check('Il y ___ un chat dans le village.', 'There was a cat in the village.', 'avait', ['avait', 'avais'], 'il y avait.'),
          ],
        },
      ),
      rule(
        'Règle 3',
        'Habits',
        'Tous les jours marks a repeated habit; autrefois places it a long time ago. Quand j’étais petit introduces a childhood memory.',
        {
          examples: [
            {
              fr: 'Tous les jours, je jouais au village.',
              en: 'Every day, I played in the village.',
            },
          ],
          checks: [
            check('___ les jours, je jouais.', 'Every day, I played.', 'Tous', ['Tous', 'Tout'], 'tous les jours = every day.'),
            check('___ , c’était différent.', 'In the past, it was different.', 'Autrefois', ['Autrefois', 'Ensuite'], 'autrefois = in the past.'),
          ],
        },
      ),
      rule(
        'À toi',
        'When I was little',
        'A person, a place, a habit.',
        {
          checks: [
            check('C’___ génial.', 'It was great.', 'était', ['était', 'étaient'], 'c’était is singular.'),
            check('Nous ___ à l’école.', 'We used to be at school.', 'étions', ['étions', 'étiez'], 'nous étions.'),
          ],
        },
      ),
    ],
    remember: [
      '-ais, -ais, -ait, -ions, -iez, -aient.',
      'j’étais, j’avais, c’était, il y avait.',
      'tous les jours, autrefois.',
    ],
  },

  'a2-11': {
    sections: [
      rule(
        'Règle 1',
        'The imperative',
        'The imperative gives an instruction and drops the subject: attendez, appelez-moi. Allez and écoutez keep the vous form you already know.',
        {
          table: {
            head: ['Subject', 'Present', 'Imperative'],
            rows: [
              ['vous', 'vous attendez', 'attendez'],
              ['vous', 'vous appelez', 'appelez'],
              ['vous', 'vous tournez', 'tournez'],
            ],
          },
          checks: [
            check('___-moi demain.', 'Call me tomorrow.', 'Appelez', ['Appelez', 'Vous appelez'], 'The imperative drops the subject.'),
            check('___ ici, s’il vous plaît.', 'Wait here, please.', 'Attendez', ['Attendez', 'Attendons'], 'vous attendez → attendez.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Pouvez-vous… ?',
        'A polite request uses pouvez-vous + infinitive, or the bare infinitive after s’il vous plaît. Il faut + infinitive says what must be done.',
        {
          examples: [
            {
              fr: 'Pouvez-vous m’aider?',
              en: 'Can you help me?',
            },
            {
              fr: 'Il faut appeler la police.',
              en: 'We must call the police.',
            },
          ],
          checks: [
            check('Pouvez-vous m’___?', 'Can you help me?', 'aider', ['aider', 'appelez'], 'After pouvez-vous, the infinitive.'),
            check('Il ___ attendre.', 'We must wait.', 'faut', ['faut', 'est'], 'il faut + infinitive.'),
          ],
        },
      ),
      rule(
        'Règle 3',
        'A problem and its words',
        'Une problème is un problème, les clés the keys, le portefeuille the wallet, le passeport the passport. Perdre means to lose, trouver to find.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['the keys', 'les clés'],
              ['the wallet', 'le portefeuille'],
              ['the passport', 'le passeport'],
              ['the police', 'la police'],
            ],
          },
          checks: [
            check('J’ai ___ mes clés.', 'I have lost my keys.', 'perdu', ['perdu', 'trouvé'], 'perdre → perdu = lost.'),
            check('J’ai ___ mon portefeuille.', 'I have found my wallet.', 'trouvé', ['trouvé', 'perdu'], 'trouver → trouvé = found.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Ask for help',
        'Say the problem, then the request.',
        {
          checks: [
            check('J’ai un ___.', 'I have a problem.', 'problème', ['problème', 'passeport'], 'un problème = a problem.'),
            check('Il faut ___ la police.', 'We must call the police.', 'appeler', ['appeler', 'appelez'], 'il faut + infinitive.'),
          ],
        },
      ),
    ],
    remember: [
      'The imperative drops the subject.',
      'pouvez-vous + infinitive.',
      'il faut + infinitive.',
    ],
  },

  'a2-12': {
    sections: [
      rule(
        'Règle 1',
        'Le, la, les: the object comes first',
        'A direct object pronoun replaces the thing and sits right before the verb: je le vois, je la connais, je les appelle.',
        {
          table: {
            head: ['', 'Pronoun', 'Example'],
            rows: [
              ['masculine', 'le', 'je le vois'],
              ['feminine', 'la', 'je la connais'],
              ['plural', 'les', 'je les appelle'],
            ],
          },
          checks: [
            check('Tu connais Marie? Oui, je ___ connais.', 'Do you know Marie? Yes, I know her.', 'la', ['la', 'le'], 'Marie is feminine: je la connais.'),
            check('Le numéro? Je ___ ai.', 'The number? I have it.', 'l’', ['l’', 'les'], 'Before a vowel, le becomes l’.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Lui: to somebody',
        'Lui replaces à + a person: je lui parle, je lui laisse un message. It never changes for gender.',
        {
          examples: [
            {
              fr: 'Je lui parle demain.',
              en: 'I am talking to him tomorrow.',
            },
          ],
          checks: [
            check('Je ___ parle demain.', 'I am talking to him tomorrow.', 'lui', ['lui', 'le'], 'parler à quelqu’un takes lui.'),
            check('Je ___ rappelle ce soir.', 'I will call you back tonight.', 'te', ['te', 'lui'], 'Talking to you: te.'),
          ],
        },
      ),
      rule(
        'Règle 3',
        'With an infinitive',
        'With two verbs the pronoun goes before the infinitive it belongs to: je vais le rappeler. Te becomes t’ before a vowel: je t’appelle.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['to call back', 'rappeler'],
              ['to leave a message', 'laisser un message'],
              ['the number', 'le numéro'],
              ['later', 'plus tard'],
            ],
          },
          checks: [
            check('Je vais ___ rappeler.', 'I am going to call him back.', 'le', ['le', 'lui'], 'rappeler takes a direct object: le rappeler.'),
            check('Je ___ appelle plus tard.', 'I will call you later.', 't’', ['t’', 'te'], 'Before a vowel, te becomes t’.'),
          ],
        },
      ),
      rule(
        'À toi',
        'On the phone',
        'Answer, identify the caller, say goodbye.',
        {
          checks: [
            check('___ ?', 'Hello?', 'Allô', ['Allô', 'Au revoir'], 'Allô opens every phone call.'),
            check('C’est de la part de ___?', 'Who is calling?', 'qui', ['qui', 'quoi'], 'The fixed question is c’est de la part de qui?'),
          ],
        },
      ),
    ],
    remember: [
      'le, la, les before the verb.',
      'lui = to a person.',
      'je vais le rappeler; je t’appelle.',
    ],
  },
};
