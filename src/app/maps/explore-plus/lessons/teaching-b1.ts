/**
 * Teaching content for the B1 lessons, written as grammar-book spreads.
 *
 * Same shape as teaching-a1.ts. The reader now knows the present, the passé
 * composé and the imparfait, so each spread contrasts tenses and adds the B1
 * connectors with a worked table.
 *
 * @module explore-plus/lessons/teaching-b1
 */
import type { LessonTeaching } from './lesson-types';
import { check, rule } from './teaching-utils';

export const TEACHING_B1: Record<string, LessonTeaching> = {

  'b1-01': {
    sections: [
      rule(
        'Règle 1',
        'Background and events',
        'The imparfait paints the scene — the weather, the habits, what was going on. The passé composé moves the story forward with a finished event.',
        {
          table: {
            head: ['', 'Tense', 'Example'],
            rows: [
              ['background', 'imparfait', 'il faisait beau'],
              ['habit', 'imparfait', 'd’habitude, je marchais'],
              ['event', 'passé composé', 'soudain, j’ai vu Paul'],
              ['result', 'passé composé', 'finalement, il est parti'],
            ],
          },
          checks: [
            check('Il ___ beau ce jour-là.', 'The weather was fine that day.', 'faisait', ['faisait', 'fait'], 'A description uses the imparfait: il faisait.'),
            check('Soudain, j’___ un bruit.', 'Suddenly, I heard a noise.', 'ai entendu', ['ai entendu', 'entendais'], 'Soudain marks a finished event: passé composé.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'The two together',
        'One sentence often holds both: the imparfait sets the scene, the passé composé interrupts it. Pendant que links two ongoing actions; tout à coup and soudain mark the jolt.',
        {
          examples: [
            {
              fr: 'Je marchais quand j’ai vu Paul.',
              en: 'I was walking when I saw Paul.',
            },
          ],
          checks: [
            check('Pendant que je ___, le téléphone a sonné.', 'While I was cooking, the phone rang.', 'cuisinais', ['cuisinais', 'cuisine'], 'Pendant que + an ongoing action: imparfait.'),
            check('___ , il est tombé.', 'Suddenly, he fell.', 'Tout à coup', ['Tout à coup', 'D’habitude'], 'tout à coup marks the sudden event.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Tell a story',
        'Scene, jolt, ending.',
        {
          checks: [
            check('Ce jour-là, il ___ du vent.', 'That day, it was windy.', 'faisait', ['faisait', 'fait'], 'A scene uses the imparfait: il faisait.'),
            check('Finalement, nous ___ rentrés.', 'Finally, we went home.', 'sommes', ['sommes', 'étions'], 'The closing event takes the passé composé.'),
          ],
        },
      ),
    ],
    remember: [
      'Imparfait = scene and habits.',
      'Passé composé = the event that moves the story.',
      'je marchais quand j’ai vu Paul.',
    ],
  },

  'b1-02': {
    sections: [
      rule(
        'Règle 1',
        'The futur simple',
        'Add the future endings to the infinitive: -ai, -as, -a, -ons, -ez, -ont. For -re verbs, drop the final -e first: je prendrai.',
        {
          table: {
            head: ['Subject', 'Parler', 'Prendre'],
            rows: [
              ['je', 'je parlerai', 'je prendrai'],
              ['tu', 'tu parleras', 'tu prendras'],
              ['il / elle', 'il parlera', 'il prendra'],
              ['nous', 'nous parlerons', 'nous prendrons'],
              ['vous', 'vous parlerez', 'vous prendrez'],
              ['ils / elles', 'ils parleront', 'ils prendront'],
            ],
          },
          checks: [
            check('Demain, je ___ à Paris.', 'Tomorrow, I will speak in Paris.', 'parlerai', ['parlerai', 'parlerais'], 'The future ending is -ai.'),
            check('Nous ___ le train.', 'We will take the train.', 'prendrons', ['prendrons', 'prendrez'], 'nous prendrons.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Irregular stems',
        'Six stems cover most of the irregulars: ser-, aur-, ir-, fer-, pourr-, viendr-. They take the same endings.',
        {
          table: {
            head: ['Verb', 'Future'],
            rows: [
              ['être', 'je serai'],
              ['avoir', 'j’aurai'],
              ['aller', 'j’irai'],
              ['faire', 'je ferai'],
              ['pouvoir', 'je pourrai'],
              ['venir', 'je viendrai'],
            ],
          },
          checks: [
            check('J’___ vingt ans en mai.', 'I will be twenty in May.', 'aurai', ['aurai', 'serai'], 'avoir → j’aurai (age takes avoir).'),
            check('Je ___ venir plus tard.', 'I will be able to come later.', 'pourrai', ['pourrai', 'pourra'], 'je pourrai, il pourra.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Plans and predictions',
        'A project, a date, a hope.',
        {
          checks: [
            check('Dans dix ans, je ___ médecin.', 'In ten years, I will be a doctor.', 'serai', ['serai', 'seront'], 'je serai, ils seront.'),
            check('Bientôt, nous ___ la réponse.', 'Soon, we will know the answer.', 'saurons', ['saurons', 'serons'], 'savoir → nous saurons.'),
          ],
        },
      ),
    ],
    remember: [
      'infinitive + -ai, -as, -a, -ons, -ez, -ont.',
      'ser-, aur-, ir-, fer-, pourr-, viendr-.',
      'je prendrai (drop the -e of -re).',
    ],
  },

  'b1-03': {
    sections: [
      rule(
        'Règle 1',
        'The conditionnel présent',
        'Take the future stem and add the imparfait endings: -ais, -ais, -ait, -ions, -iez, -aient. It makes a request softer or a situation hypothetical.',
        {
          table: {
            head: ['Subject', 'Pouvoir', 'Devoir'],
            rows: [
              ['je', 'je pourrais', 'je devrais'],
              ['tu', 'tu pourrais', 'tu devrais'],
              ['il / elle', 'il pourrait', 'il devrait'],
              ['nous', 'nous pourrions', 'nous devrions'],
              ['vous', 'vous pourriez', 'vous devriez'],
            ],
          },
          checks: [
            check('___-vous m’aider?', 'Could you help me?', 'Pourriez', ['Pourriez', 'Pouvez'], 'The conditional makes the request polite.'),
            check('Tu ___ te reposer.', 'You should rest.', 'devrais', ['devrais', 'devrai'], 'Advice uses the conditional: tu devrais.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Advice and politeness',
        'Je pourrais, j’aimerais and ce serait open requests without demanding. À ta place + the conditional gives advice, and il vaudrait mieux does the same impersonally.',
        {
          examples: [
            {
              fr: 'À ta place, je me reposerais.',
              en: 'In your place, I would rest.',
            },
            {
              fr: 'Ce serait mieux demain.',
              en: 'It would be better tomorrow.',
            },
          ],
          checks: [
            check('À ta place, je ___ ce poste.', 'In your place, I would take this job.', 'prendrais', ['prendrais', 'prendrai'], 'Advice takes the conditional.'),
            check('Il vaudrait ___ partir tôt.', 'It would be better to leave early.', 'mieux', ['mieux', 'meilleur'], 'The fixed phrase is il vaudrait mieux.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Advise politely',
        'A suggestion, a request, a small favour.',
        {
          checks: [
            check('J’___ un conseil.', 'I would like some advice.', 'aimerais', ['aimerais', 'aimerai'], 'j’aimerais is the polite conditional.'),
            check('Volontiers, je ___ venir.', 'Gladly, I could come.', 'pourrais', ['pourrais', 'pourrai'], 'A possibility stated politely uses the conditional.'),
          ],
        },
      ),
    ],
    remember: [
      'future stem + -ais, -ais, -ait, -ions, -iez, -aient.',
      'tu devrais / tu pourrais.',
      'à ta place…, ce serait…, il vaudrait mieux…',
    ],
  },

  'b1-04': {
    sections: [
      rule(
        'Règle 1',
        'A real condition',
        'Si + présent opens a condition that can really happen; the result is present or future. Never put the future directly after si.',
        {
          examples: [
            {
              fr: 'Si tu viens, on ira au cinéma.',
              en: 'If you come, we will go to the cinema.',
            },
            {
              fr: 'Si j’ai le temps, je lis.',
              en: 'If I have time, I read.',
            },
          ],
          watch: 'After si, use the present, never the future: si tu viendras is wrong.',
          checks: [
            check('Si tu ___, on partira.', 'If you are ready, we will leave.', 'es prêt', ['es prêt', 'seras prêt'], 'Si takes the present, not the future.'),
            check('S’il pleut, je ___ à la maison.', 'If it rains, I will stay at home.', 'resterai', ['resterai', 'resterais'], 'A real condition takes the future in the result.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'An imaginary condition',
        'Si + imparfait describes something unlikely or untrue; the result takes the conditionnel. Si j’avais le temps, je voyagerais.',
        {
          table: {
            head: ['If…', 'then…'],
            rows: [
              ['si + présent', 'présent / futur'],
              ['si + imparfait', 'conditionnel présent'],
              ['au cas où', 'conditionnel (different pattern)'],
            ],
          },
          checks: [
            check('Si j’avais le temps, je ___.', 'If I had time, I would travel.', 'voyagerais', ['voyagerais', 'voyagerai'], 'An imaginary condition takes the conditional.'),
            check('Si je gagnais la loterie, je ___ le tour du monde.', 'If I won the lottery, I would travel the world.', 'ferais', ['ferais', 'ferai'], 'Si + imparfait → conditionnel.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Conditions',
        'One real, one imaginary.',
        {
          checks: [
            check('___ tu veux, on se dépêche.', 'If you want, we will hurry.', 'Si', ['Si', 'Même si'], 'si opens a plain condition.'),
            check('Sinon, je ___ .', 'Otherwise, I would stay.', 'resterais', ['resterais', 'resterai'], 'sinon marks the alternative result.'),
          ],
        },
      ),
    ],
    remember: [
      'si + présent → présent / futur.',
      'si + imparfait → conditionnel.',
      'Never the future right after si.',
    ],
  },

  'b1-05': {
    sections: [
      rule(
        'Règle 1',
        'Qui, que, où',
        'Qui is the subject of the relative clause; que is its direct object (and becomes qu’ before a vowel); où points at a place or a time.',
        {
          table: {
            head: ['Pronoun', 'Role', 'Example'],
            rows: [
              ['qui', 'subject', 'le livre qui est là'],
              ['que / qu’', 'direct object', 'le livre que je lis'],
              ['où', 'place or time', 'la ville où je vis'],
            ],
          },
          checks: [
            check('Le roman ___ je lis est passionnant.', 'The novel that I am reading is exciting.', 'que', ['que', 'qui'], 'je lis is missing its object: que.'),
            check('La ville ___ je vis est calme.', 'The city where I live is calm.', 'où', ['où', 'que'], 'A place takes où.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Dont: de + noun',
        'Dont replaces de + noun. Use it with avoir besoin de, parler de, se souvenir de: le livre dont j’ai besoin.',
        {
          examples: [
            {
              fr: 'Le film dont je parle est nouveau.',
              en: 'The film I am talking about is new.',
            },
          ],
          checks: [
            check('C’est le livre ___ j’ai besoin.', 'That is the book I need.', 'dont', ['dont', 'que'], 'avoir besoin de → dont.'),
            check('Je me souviens du jour ___ il est parti.', 'I remember the day he left.', 'où', ['où', 'dont'], 'A point in time takes où.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Join the sentences',
        'Subject, object, place.',
        {
          checks: [
            check('Voilà le quartier ___ j’habite.', 'Here is the area where I live.', 'où', ['où', 'que'], 'habiter à + a place → où.'),
            check('L’ordinateur ___ est sur la table est neuf.', 'The computer that is on the table is new.', 'qui', ['qui', 'que'], 'The computer is the subject of the clause: qui.'),
          ],
        },
      ),
    ],
    remember: [
      'qui = subject, que = object.',
      'où = place or time.',
      'dont = de + noun.',
    ],
  },

  'b1-06': {
    sections: [
      rule(
        'Règle 1',
        'Y: a place or à + thing',
        'Y replaces a place introduced by à, dans or chez, and also a thing introduced by à: je vais à Paris → j’y vais; je pense à mon examen → j’y pense.',
        {
          examples: [
            {
              fr: 'Tu vas au musée? J’y vais.',
              en: 'Are you going to the museum? I am going (there).',
            },
          ],
          checks: [
            check('Tu vas à Paris? Oui, j’___ vais.', 'Are you going to Paris? Yes, I am going there.', 'y', ['y', 'en'], 'A place takes y.'),
            check('Il pense à son examen? Oui, il ___ pense.', 'Is he thinking about his exam? Yes, he is thinking about it.', 'y', ['y', 'en'], 'penser à → y.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'En: de + noun, or a quantity',
        'En replaces de + noun and any noun with an article or a number: je parle de ce livre → j’en parle; j’ai trois frères → j’en ai trois. Il y en a combines both.',
        {
          table: {
            head: ['Full', 'With en'],
            rows: [
              ['j’ai trois frères', 'j’en ai trois'],
              ['je parle de ce livre', 'j’en parle'],
              ['il y a des fleurs', 'il y en a'],
            ],
          },
          checks: [
            check('Tu as des bouteilles? J’___ ai deux.', 'Do you have bottles? I have two (of them).', 'en', ['en', 'y'], 'A quantity takes en.'),
            check('Il y a du lait? Oui, il y ___ a.', 'Is there milk? Yes, there is some.', 'en', ['en', 'y'], 'The fixed form is il y en a.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Avoid the repetition',
        'A place, a quantity, a thing.',
        {
          checks: [
            check('Je vais à la plage; j’___ vais demain.', 'I am going to the beach; I am going there tomorrow.', 'y', ['y', 'en'], 'à la plage → y.'),
            check('Beaucoup de gens ___ parlent.', 'Many people talk about it.', 'en', ['en', 'y'], 'parler de → en.'),
          ],
        },
      ),
    ],
    remember: [
      'y = place / à + thing.',
      'en = de + noun / a quantity.',
      'il y en a.',
    ],
  },

  'b1-07': {
    sections: [
      rule(
        'Règle 1',
        'Depuis, il y a, pendant',
        'Depuis + present: it started then and still goes on. Il y a + past event: it happened that long ago. Pendant + passed duration: a finished stretch.',
        {
          table: {
            head: ['Time word', 'Structure', 'Example'],
            rows: [
              ['depuis', 'present', 'je travaille ici depuis trois ans'],
              ['il y a', 'past', 'j’ai commencé il y a deux ans'],
              ['pendant', 'past', 'j’ai travaillé pendant six mois'],
            ],
          },
          checks: [
            check('Je travaille ici ___ trois ans.', 'I have been working here for three years.', 'depuis', ['depuis', 'pendant'], 'Still true now: depuis + present.'),
            check('J’ai travaillé à Londres ___ six mois.', 'I worked in London for six months.', 'pendant', ['pendant', 'depuis'], 'A finished duration takes pendant.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'The interview’s words',
        'Un entretien is the interview, un poste the position, l’expérience what you bring, une compétence a skill. Postuler applies, embaucher hires, le salaire is the pay.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['the interview', 'un entretien'],
              ['the position', 'un poste'],
              ['a skill', 'une compétence'],
              ['the salary', 'le salaire'],
            ],
          },
          checks: [
            check('Je ___ un poste.', 'I am applying for a position.', 'postule', ['postule', 'embauche'], 'postuler = to apply.'),
            check('L’entreprise ___ un collègue.', 'The company hires a colleague.', 'embauche', ['embauche', 'appelle'], 'embaucher = to hire.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Your experience',
        'A duration, a date, a reason.',
        {
          checks: [
            check('J’ai commencé ___.', 'I started two years ago.', 'il y a deux ans', ['il y a deux ans', 'depuis deux ans'], 'A point in the past takes il y a.'),
            check('Je suis ___.', 'I am motivated.', 'motivé', ['motivé', 'motivation'], 'motivé = motivated.'),
          ],
        },
      ),
    ],
    remember: [
      'depuis + present.',
      'il y a = ago.',
      'pendant + a finished duration.',
    ],
  },

  'b1-08': {
    sections: [
      rule(
        'Règle 1',
        'Faire + infinitive',
        'Faire + infinitive means to have something done by somebody else: je fais réparer la machine.',
        {
          examples: [
            {
              fr: 'Je fais réparer le chauffage.',
              en: 'I am having the heating repaired.',
            },
          ],
          watch: 'Compare je répare (I repair it myself) with je fais réparer (somebody else does it).',
          checks: [
            check('Je ___ réparer la machine.', 'I am having the machine repaired.', 'fais', ['fais', 'fais faire'], 'faire + infinitive: je fais réparer.'),
            check('Le plombier ___ la fuite.', 'The plumber repairs the leak.', 'répare', ['répare', 'fait réparer'], 'The plumber does the work himself.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Ne… plus, jamais, rien',
        'Ne… plus means no longer, ne… jamais never, ne… rien nothing. They replace pas rather than adding to it.',
        {
          table: {
            head: ['Negative', 'Meaning'],
            rows: [
              ['ne… plus', 'no longer'],
              ['ne… jamais', 'never'],
              ['ne… rien', 'nothing'],
            ],
          },
          checks: [
            check('Il n’y a ___ chauffage.', 'There is no heating any more.', 'plus', ['plus', 'jamais'], 'No longer: ne… plus.'),
            check('Je ne vois ___.', 'I see nothing.', 'rien', ['rien', 'plus'], 'Nothing: ne… rien.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Call the plumber',
        'The problem, the repair, the owner.',
        {
          checks: [
            check('Le chauffage est en ___.', 'The heating is broken.', 'panne', ['panne', 'fuite'], 'en panne = out of order.'),
            check('Le propriétaire paie le ___.', 'The owner pays the rent.', 'loyer', ['loyer', 'plombier'], 'le loyer = the rent.'),
          ],
        },
      ),
    ],
    remember: [
      'faire + infinitive = have it done.',
      'ne… plus / jamais / rien.',
      'en panne, une fuite.',
    ],
  },

  'b1-09': {
    sections: [
      rule(
        'Règle 1',
        'Opinion + indicative',
        'Je crois que and je pense que state an opinion and take the indicative: je crois que c’est vrai.',
        {
          examples: [
            {
              fr: 'Je crois qu’il vient.',
              en: 'I think he is coming.',
            },
          ],
          checks: [
            check('Je crois qu’il ___ raison.', 'I think he is right.', 'a', ['a', 'as'], 'croire que + indicative; il a, tu as.'),
            check('Selon moi, c’___ une bonne idée.', 'In my view, it is a good idea.', 'est', ['est', 'soit'], 'selon moi introduces a plain statement.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Doubt and necessity take the subjunctive',
        'Je ne pense pas que, il faut que, je suis content que and j’ai peur que take the subjunctive: que je sois, que tu viennes, que nous fassions.',
        {
          table: {
            head: ['Trigger', 'Subjunctive'],
            rows: [
              ['il faut que', 'que tu viennes'],
              ['je ne pense pas que', 'que ce soit vrai'],
              ['je suis content que', 'que tu sois là'],
              ['j’ai peur que', 'qu’il parte'],
            ],
          },
          checks: [
            check('Il faut que tu ___.', 'You must come.', 'viennes', ['viennes', 'viens'], 'il faut que + subjunctive.'),
            check('Je ne pense pas que ce ___ vrai.', 'I do not think it is true.', 'soit', ['soit', 'est'], 'Doubt takes the subjunctive.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Argue a point',
        'Agree, disagree, justify.',
        {
          checks: [
            check('Je suis ___ ce projet.', 'I am against this project.', 'contre', ['contre', 'pour'], 'être contre = to be against.'),
            check('D’un côté…, d’un autre ___.', 'On one hand…, on the other hand…', 'côté', ['côté', 'argument'], 'The pair is d’un côté / d’un autre côté.'),
          ],
        },
      ),
    ],
    remember: [
      'croire / penser que + indicative.',
      'il faut que, je ne pense pas que + subjunctive.',
      'être pour / contre.',
    ],
  },

  'b1-10': {
    sections: [
      rule(
        'Règle 1',
        'Reporting after a past verb',
        'After a past reporting verb, the present often shifts to the imparfait and the future to the conditional: il a dit qu’il viendrait.',
        {
          table: {
            head: ['Direct', 'Reported'],
            rows: [
              ['« Je suis libre »', 'elle a dit qu’elle était libre'],
              ['« Je viendrai »', 'il a dit qu’il viendrait'],
              ['« Tu viens ? »', 'il a demandé si tu venais'],
            ],
          },
          checks: [
            check('Elle a dit qu’elle ___ libre.', 'She said she was free.', 'était', ['était', 'est'], 'After a past verb, the present shifts to the imparfait.'),
            check('Il a dit qu’il ___.', 'He said he would come.', 'viendrait', ['viendrait', 'viendrons'], 'The future becomes the conditional; nous viendrons.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Questions and what-clauses',
        'A yes/no question is reported with demander si. What as the object becomes ce que; que introduces the reported clause.',
        {
          examples: [
            {
              fr: 'Il m’a demandé si j’étais prêt.',
              en: 'He asked me if I was ready.',
            },
            {
              fr: 'Elle a expliqué ce qu’elle voulait.',
              en: 'She explained what she wanted.',
            },
          ],
          checks: [
            check('Il a demandé ___ j’étais prêt.', 'He asked if I was ready.', 'si', ['si', 'que'], 'A yes/no question takes si.'),
            check('Elle a expliqué ___ elle voulait.', 'She explained what she wanted.', 'ce qu’', ['ce qu’', 'si'], 'What as the object is ce que.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Report the news',
        'A newspaper, a strike, a promise.',
        {
          checks: [
            check('Le journaliste a ___ la nouvelle.', 'The journalist announced the news.', 'annoncé', ['annoncé', 'annonce'], 'A past reporting verb takes the participle.'),
            check('Le gouvernement a ___ une réforme.', 'The government promised a reform.', 'promis', ['promis', 'promet'], 'promettre → promis.'),
          ],
        },
      ),
    ],
    remember: [
      'present → imparfait after a past verb.',
      'future → conditional.',
      'demander si…, ce que…',
    ],
  },
};
