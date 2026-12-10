/**
 * Teaching content for the B2 lessons, written as grammar-book spreads.
 *
 * Same shape as teaching-a1.ts. At this level each spread names the register or
 * the nuance the connective adds, then asks the reader to use it.
 *
 * @module explore-plus/lessons/teaching-b2
 */
import type { LessonTeaching } from './lesson-types';
import { check, rule } from './teaching-utils';

export const TEACHING_B2: Record<string, LessonTeaching> = {

  'b2-01': {
    sections: [
      rule(
        'Règle 1',
        'Concede before you answer',
        'Bien que and quoique admit a point and take the subjunctive. Même si makes the same move with the indicative. Malgré does it with a noun.',
        {
          table: {
            head: ['Structure', 'Followed by', 'Example'],
            rows: [
              ['bien que / quoique', 'subjunctive', 'bien qu’il soit tard'],
              ['même si', 'indicative', 'même s’il est tard'],
              ['malgré', 'a noun', 'malgré l’heure'],
            ],
          },
          checks: [
            check('Bien qu’il ___ tard, je continue.', 'Although it is late, I am carrying on.', 'soit', ['soit', 'est'], 'bien que + subjunctive.'),
            check('Même s’il ___ tard, je continue.', 'Even if it is late, I am carrying on.', 'est', ['est', 'soit'], 'même si + indicative.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Contrast and balance',
        'Pourtant, cependant and néanmoins mean however; en revanche introduces the opposite side. Certes opens the concession, and nuancer softens a claim.',
        {
          examples: [
            {
              fr: 'Certes, c’est cher; en revanche, c’est solide.',
              en: 'Admittedly it is expensive; on the other hand, it is solid.',
            },
          ],
          checks: [
            check('C’est cher; ___, c’est solide.', 'It is expensive; on the other hand, it is solid.', 'en revanche', ['en revanche', 'malgré'], 'en revanche contrasts two sides.'),
            check('Il pleut; ___, nous sortons.', 'It is raining; nevertheless, we are going out.', 'pourtant', ['pourtant', 'parce que'], 'pourtant = however.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Weigh both sides',
        'An advantage, a drawback, a conclusion.',
        {
          checks: [
            check('Il y a un ___.', 'There is a drawback.', 'inconvénient', ['inconvénient', 'avantage'], 'un inconvénient = a drawback.'),
            check('Je dois ___ mon opinion.', 'I must qualify my opinion.', 'nuancer', ['nuancer', 'admettre'], 'nuancer = to add nuance.'),
          ],
        },
      ),
    ],
    remember: [
      'bien que / quoique + subjunctive.',
      'même si + indicative.',
      'pourtant, cependant, néanmoins, en revanche.',
    ],
  },

  'b2-02': {
    sections: [
      rule(
        'Règle 1',
        'Cause',
        'Parce que answers a direct question, puisque states an obvious cause, comme opens the sentence. Étant donné que is formal; grâce à introduces a good cause, à cause de a bad one.',
        {
          table: {
            head: ['Connector', 'Register / shade', 'Followed by'],
            rows: [
              ['parce que', 'neutral', 'a clause'],
              ['puisque', 'obvious', 'a clause'],
              ['comme', 'opening', 'a clause'],
              ['grâce à', 'positive', 'a noun'],
              ['à cause de', 'negative', 'a noun'],
            ],
          },
          checks: [
            check('___ il pleut, nous restons.', 'Since it is raining, we are staying.', 'Comme', ['Comme', 'Grâce à'], 'comme opens the sentence with the cause.'),
            check('Il est absent ___ sa maladie.', 'He is absent because of his illness.', 'à cause de', ['à cause de', 'grâce à'], 'à cause de introduces a bad cause.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Consequence',
        'Donc and par conséquent announce the result; c’est pourquoi links it to the reason; si bien que marks a result that follows naturally.',
        {
          examples: [
            {
              fr: 'La hausse est forte, donc les prix montent.',
              en: 'The rise is sharp, so prices are going up.',
            },
          ],
          checks: [
            check('Il pleut, ___ je prends un parapluie.', 'It is raining, so I am taking an umbrella.', 'donc', ['donc', 'puisque'], 'donc introduces the consequence.'),
            check('La hausse est forte; par ___, les prix montent.', 'The rise is sharp; consequently, prices are going up.', 'conséquent', ['conséquent', 'conséquence'], 'The fixed phrase is par conséquent.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Explain a chain',
        'Cause, effect, consequence.',
        {
          checks: [
            check('Cette décision ___ une hausse.', 'This decision leads to a rise.', 'entraîne', ['entraîne', 'entrez'], 'entraîner = to cause, to entail.'),
            check('C’est une ___ importante.', 'It is an important consequence.', 'conséquence', ['conséquence', 'conséquent'], 'la conséquence = the consequence.'),
          ],
        },
      ),
    ],
    remember: [
      'parce que, puisque, comme, étant donné que.',
      'grâce à (good), à cause de (bad).',
      'donc, c’est pourquoi, par conséquent.',
    ],
  },

  'b2-03': {
    sections: [
      rule(
        'Règle 1',
        'Same subject or different?',
        'When one subject does both actions, use pour or afin de + infinitive. When the subjects differ, use pour que or afin que + subjunctive.',
        {
          table: {
            head: ['Subjects', 'Structure', 'Example'],
            rows: [
              ['same', 'pour / afin de + infinitive', 'je travaille pour réussir'],
              ['different', 'pour que / afin que + subjunctive', 'je t’aide pour que tu réussisses'],
            ],
          },
          checks: [
            check('Je travaille ___ réussir.', 'I work in order to succeed.', 'pour', ['pour', 'pour que'], 'One subject: pour + infinitive.'),
            check('Je t’aide pour que tu ___.', 'I am helping you so that you succeed.', 'réussisses', ['réussisses', 'réussis'], 'Different subjects: pour que + subjunctive.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Conditions and fears',
        'À condition que and à moins que take the subjunctive. De peur de takes the infinitive when the subject is the same, de peur que the subjunctive when it differs.',
        {
          table: {
            head: ['Structure', 'Followed by', 'Meaning'],
            rows: [
              ['à condition que', 'subjunctive', 'provided that'],
              ['à moins que', 'subjunctive', 'unless'],
              ['de peur de', 'infinitive', 'for fear of'],
              ['de peur que', 'subjunctive', 'for fear that'],
            ],
          },
          checks: [
            check('Je viens ___ condition que tu sois là.', 'I will come provided that you are there.', 'à', ['à', 'de'], 'The fixed phrase is à condition que.'),
            check('Il part tôt de peur d’___ en retard.', 'He leaves early for fear of being late.', 'être', ['être', 'soit'], 'de peur de + infinitive.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Set a goal',
        'An aim, a condition, a precaution.',
        {
          checks: [
            check('Notre ___ est clair.', 'Our goal is clear.', 'objectif', ['objectif', 'objection'], 'un objectif = a goal.'),
            check('Il faut ___ les erreurs.', 'We must avoid mistakes.', 'éviter', ['éviter', 'prévenir'], 'éviter = to avoid.'),
          ],
        },
      ),
    ],
    remember: [
      'pour / afin de + infinitive (same subject).',
      'pour que / afin que + subjunctive (different subjects).',
      'à condition que, à moins que + subjunctive.',
    ],
  },

  'b2-04': {
    sections: [
      rule(
        'Règle 1',
        'The conditionnel passé',
        'Avoir or être in the conditional plus the past participle expresses a regret or a missed possibility: j’aurais dû, j’aurais pu, je serais venu.',
        {
          table: {
            head: ['', 'Meaning'],
            rows: [
              ['j’aurais dû', 'I should have'],
              ['j’aurais pu', 'I could have'],
              ['j’aurais aimé', 'I would have liked'],
              ['je serais venu', 'I would have come'],
            ],
          },
          checks: [
            check('J’___ dû partir plus tôt.', 'I should have left earlier.', 'aurais', ['aurais', 'avais'], 'Regret takes the conditional: j’aurais dû.'),
            check('Je ___ venu avec plaisir.', 'I would have come gladly.', 'serais', ['serais', 'serai'], 'être verb: je serais venu.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Si + plus-que-parfait',
        'An unreal past condition uses si + plus-que-parfait, and the result takes the conditionnel passé: si j’avais su, je serais venu.',
        {
          examples: [
            {
              fr: 'Si j’avais su, j’aurais agi autrement.',
              en: 'If I had known, I would have acted differently.',
            },
          ],
          checks: [
            check('Si j’avais ___, je serais venu.', 'If I had known, I would have come.', 'su', ['su', 'savais'], 'The plus-que-parfait is j’avais su.'),
            check('Si elle avait eu le temps, elle ___ venue.', 'If she had had the time, she would have come.', 'serait', ['serait', 'serais'], 'The result takes the conditionnel passé: elle serait.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Regrets',
        'A missed chance, a late decision.',
        {
          checks: [
            check('C’est une occasion ___.', 'It is a missed opportunity.', 'ratée', ['ratée', 'rater'], 'rater → ratée agrees with occasion.'),
            check('Il est arrivé trop ___.', 'He arrived too late.', 'tard', ['tard', 'tôt'], 'trop tard = too late.'),
          ],
        },
      ),
    ],
    remember: [
      'avoir / être in the conditional + participle.',
      'si + plus-que-parfait → conditionnel passé.',
      'j’aurais dû, j’aurais pu.',
    ],
  },

  'b2-05': {
    sections: [
      rule(
        'Règle 1',
        'The passive',
        'Être + past participle makes the passive, and the participle agrees with the subject: la loi a été votée. Par names the agent when it matters.',
        {
          table: {
            head: ['Active', 'Passive'],
            rows: [
              ['le gouvernement vote la loi', 'la loi est votée'],
              ['la police arrête le suspect', 'le suspect est arrêté'],
            ],
          },
          checks: [
            check('La loi a été ___.', 'The law was passed.', 'votée', ['votée', 'arrêtée'], 'The law is voted; the suspect is arrested.'),
            check('Le suspect a été ___ hier.', 'The suspect was arrested yesterday.', 'arrêté', ['arrêté', 'arrêtée'], 'suspect is masculine: arrêté.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Two ways to avoid the passive',
        'On + an active verb keeps the sentence anonymous: on a retrouvé le témoin. Se faire + infinitive puts the subject on the receiving end: il s’est fait blesser.',
        {
          examples: [
            {
              fr: 'On a publié l’enquête.',
              en: 'The investigation was published.',
            },
          ],
          checks: [
            check('___ a publié l’enquête.', 'The investigation was published.', 'On', ['On', 'Il'], 'on avoids naming the agent.'),
            check('Il s’est ___ blesser.', 'He got himself injured.', 'fait', ['fait', 'faire'], 'se faire + infinitive: s’est fait blesser.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Report the news',
        'An event, the services, a witness.',
        {
          checks: [
            check('Les ___ ont éteint l’incendie.', 'The fire brigade put out the fire.', 'pompiers', ['pompiers', 'témoins'], 'les pompiers = the fire brigade.'),
            check('Un ___ a tout vu.', 'A witness saw everything.', 'témoin', ['témoin', 'suspect'], 'un témoin = a witness.'),
          ],
        },
      ),
    ],
    remember: [
      'être + participle, agreeing with the subject.',
      'par = by.',
      'on + active verb, se faire + infinitive.',
    ],
  },

  'b2-06': {
    sections: [
      rule(
        'Règle 1',
        'Lequel after a preposition',
        'After a preposition, use lequel and make it agree: lequel, laquelle, lesquels, lesquelles. With à: auquel, à laquelle, auxquels, auxquelles. With de: duquel, de laquelle, desquels, desquelles.',
        {
          table: {
            head: ['', 'Masc. sing.', 'Fem. sing.', 'Masc. plur.', 'Fem. plur.'],
            rows: [
              ['with a preposition', 'lequel', 'laquelle', 'lesquels', 'lesquelles'],
              ['with à', 'auquel', 'à laquelle', 'auxquels', 'auxquelles'],
              ['with de', 'duquel', 'de laquelle', 'desquels', 'desquelles'],
            ],
          },
          checks: [
            check('L’outil avec ___ je travaille est neuf.', 'The tool I work with is new.', 'lequel', ['lequel', 'laquelle'], 'outil is masculine: avec lequel.'),
            check('La raison pour ___ il part est claire.', 'The reason he is leaving is clear.', 'laquelle', ['laquelle', 'lequel'], 'raison is feminine: pour laquelle.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Ce qui, ce que, ce dont',
        'Ce qui is the subject of what, ce que its object, ce dont replaces de + what. Ce dont has no other form.',
        {
          examples: [
            {
              fr: 'Ce qui m’intéresse, c’est l’outil.',
              en: 'What interests me is the tool.',
            },
            {
              fr: 'Ce dont j’ai besoin est simple.',
              en: 'What I need is simple.',
            },
          ],
          checks: [
            check('___ m’intéresse, c’est la raison.', 'What interests me is the reason.', 'Ce qui', ['Ce qui', 'Ce que'], 'Subject of the clause: ce qui.'),
            check('___ j’ai besoin, c’est un outil.', 'What I need is a tool.', 'Ce dont', ['Ce dont', 'Ce que'], 'avoir besoin de → ce dont.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Be precise',
        'A tool, a company, a discovery.',
        {
          checks: [
            check('L’entreprise dans ___ je travaille est petite.', 'The company I work in is small.', 'laquelle', ['laquelle', 'lesquelles'], 'entreprise is feminine singular.'),
            check('Je me rends ___ que c’est possible.', 'I realise that it is possible.', 'compte', ['compte', 'compte pas'], 'The phrase is se rendre compte.'),
          ],
        },
      ),
    ],
    remember: [
      'lequel / auquel / duquel + agreement.',
      'ce qui = subject, ce que = object.',
      'ce dont = de + what.',
    ],
  },

  'b2-07': {
    sections: [
      rule(
        'Règle 1',
        'The problem’s words',
        'La planète, les déchets, la sécheresse, une inondation and une espèce menacée name the issues; les énergies renouvelables name the answer.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['rubbish', 'les déchets'],
              ['drought', 'la sécheresse'],
              ['flood', 'une inondation'],
              ['endangered species', 'une espèce menacée'],
            ],
          },
          checks: [
            check('Il faut trier les ___.', 'We must sort the rubbish.', 'déchets', ['déchets', 'espèces'], 'les déchets = the rubbish.'),
            check('La ___ a duré six mois.', 'The drought lasted six months.', 'sécheresse', ['sécheresse', 'inondation'], 'la sécheresse = the drought.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Verb to noun',
        'Formal French turns the verb into a noun: réduire → la réduction, augmenter → l’augmentation, protéger → la protection. The article is feminine.',
        {
          table: {
            head: ['Verb', 'Noun'],
            rows: [
              ['réduire', 'la réduction'],
              ['augmenter', 'l’augmentation'],
              ['protéger', 'la protection'],
              ['recycler', 'le recyclage'],
            ],
          },
          checks: [
            check('La ___ des déchets est nécessaire.', 'The reduction of waste is necessary.', 'réduction', ['réduction', 'réduire'], 'The noun of réduire is la réduction.'),
            check('L’___ des prix inquiète.', 'The rise in prices is worrying.', 'augmentation', ['augmentation', 'augmenter'], 'la hausse → l’augmentation.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Make the case',
        'A problem, an action, a result.',
        {
          checks: [
            check('Nous devons ___ la planète.', 'We must protect the planet.', 'protéger', ['protéger', 'protection'], 'After devoir, the infinitive.'),
            check('Les énergies ___ sont l’avenir.', 'Renewable energy is the future.', 'renouvelables', ['renouvelables', 'renouvelable'], 'énergies is feminine plural.'),
          ],
        },
      ),
    ],
    remember: [
      'les déchets, la sécheresse, une inondation.',
      'réduire → la réduction.',
      'protéger → la protection.',
    ],
  },

  'b2-08': {
    sections: [
      rule(
        'Règle 1',
        'The gérondif',
        'En + present participle expresses a simultaneous action or the means: en travaillant. Form it from the nous form of the present, minus -ons, plus -ant.',
        {
          table: {
            head: ['Verb', 'Nous form', 'Gérondif'],
            rows: [
              ['travailler', 'nous travaillons', 'en travaillant'],
              ['faire', 'nous faisons', 'en faisant'],
              ['être', '—', 'en étant'],
              ['avoir', '—', 'en ayant'],
              ['savoir', '—', 'en sachant'],
            ],
          },
          checks: [
            check('Il apprend ___ écoutant.', 'He learns by listening.', 'en', ['en', 'à'], 'The gérondif starts with en.'),
            check('___ faisant attention, on évite les erreurs.', 'By being careful, we avoid mistakes.', 'En', ['En', 'À'], 'En + present participle.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Digital life’s words',
        'Un écran is the screen, un réseau social a social network, les données personnelles your personal data, un mot de passe a password. Se connecter logs in, télécharger downloads.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['the screen', 'un écran'],
              ['the password', 'un mot de passe'],
              ['to log in', 'se connecter'],
              ['to download', 'télécharger'],
            ],
          },
          checks: [
            check('Je ___ un fichier.', 'I am downloading a file.', 'télécharge', ['télécharge', 'télécharger'], 'je télécharge.'),
            check('Je me ___ à mon compte.', 'I log in to my account.', 'connecte', ['connecte', 'connecter'], 'se connecter → je me connecte.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Talk about technology',
        'A habit, a risk, a benefit.',
        {
          checks: [
            check('___ travaillant, j’écoute de la musique.', 'While working, I listen to music.', 'En', ['En', 'À'], 'The gérondif expresses simultaneity.'),
            check('Il faut partager avec ___ .', 'You have to share carefully.', 'prudence', ['prudence', 'données'], 'avec prudence = carefully.'),
          ],
        },
      ),
    ],
    remember: [
      'en + present participle.',
      'nous faisons → en faisant.',
      'étant, ayant, sachant.',
    ],
  },

  'b2-09': {
    sections: [
      rule(
        'Règle 1',
        'Open and close a formal email',
        'Madame, Monsieur open the email, cordialement closes it. Je me permets de + infinitive introduces the request politely.',
        {
          table: {
            head: ['', 'French'],
            rows: [
              ['opening', 'Madame, Monsieur,'],
              ['introducing', 'je me permets de…'],
              ['referring', 'à la suite de…'],
              ['closing', 'cordialement,'],
            ],
          },
          checks: [
            check('___ , Monsieur,', 'Dear Sir,', 'Madame', ['Madame', 'Cordialement'], 'The opening pairs Madame and Monsieur.'),
            check('Je me permets de vous ___.', 'I take the liberty of writing to you.', 'écrire', ['écrire', 'écrivez'], 'Je me permets de + infinitive.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'The request’s words',
        'Veuillez + infinitive is the polite imperative. Je vous prie de + infinitive requests formally, ci-joint attaches a document, and dans l’attente de votre réponse closes the wait.',
        {
          examples: [
            {
              fr: 'Veuillez trouver ci-joint ma demande.',
              en: 'Please find my request attached.',
            },
          ],
          checks: [
            check('___ trouver ma demande.', 'Please find my request.', 'Veuillez', ['Veuillez', 'Voulons'], 'veuillez + infinitive is the formal request.'),
            check('Je vous ___ de bien vouloir répondre.', 'I kindly ask you to reply.', 'prie', ['prie', 'doutons'], 'je vous prie de… is the formal formula.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Write the email',
        'The request, the attachment, the deadline.',
        {
          checks: [
            check('La ___ jointe est signée.', 'The attachment is signed.', 'pièce', ['pièce', 'demande'], 'une pièce jointe = an attachment.'),
            check('Le ___ est de deux jours.', 'The deadline is two days.', 'délai', ['délai', 'réponse'], 'un délai = a deadline.'),
          ],
        },
      ),
    ],
    remember: [
      'Madame, Monsieur … cordialement.',
      'veuillez + infinitive.',
      'je vous prie de + infinitive.',
    ],
  },

  'b2-10': {
    sections: [
      rule(
        'Règle 1',
        'Probability and doubt',
        'Il est possible que, il se peut que and je doute que take the subjunctive. Il est probable que normally takes the indicative, and peut-être que takes the indicative too.',
        {
          table: {
            head: ['Expression', 'Mood', 'Example'],
            rows: [
              ['il est possible que', 'subjunctive', 'qu’il vienne'],
              ['il se peut que', 'subjunctive', 'qu’il pleuve'],
              ['je doute que', 'subjunctive', 'qu’il sache'],
              ['il est probable que', 'indicative', 'qu’il vient'],
            ],
          },
          checks: [
            check('Il est possible qu’il ___.', 'It is possible that he is coming.', 'vienne', ['vienne', 'vient'], 'il est possible que + subjunctive.'),
            check('Il est probable qu’il ___.', 'It is probable that he is coming.', 'vient', ['vient', 'vienne'], 'il est probable que + indicative.'),
          ],
        },
      ),
      rule(
        'Règle 2',
        'Sans doute or sans aucun doute?',
        'Sans doute usually means probably, not certainly. Sans aucun doute means without any doubt. Apparemment and vraisemblablement hedge, and prouver demands evidence.',
        {
          examples: [
            {
              fr: 'Sans doute, il est déjà parti.',
              en: 'He has probably already left.',
            },
          ],
          checks: [
            check('Sans ___, il est déjà parti.', 'He has probably already left.', 'doute', ['doute', 'hypothèse'], 'Sans doute means probably.'),
            check('Sans aucun ___, c’est vrai.', 'Without any doubt, it is true.', 'doute', ['doute', 'hypothèse'], 'Sans aucun doute = without any doubt.'),
          ],
        },
      ),
      rule(
        'À toi',
        'Weigh the evidence',
        'A hypothesis, a doubt, a proof.',
        {
          checks: [
            check('Ce n’est qu’une ___.', 'It is only a hypothesis.', 'hypothèse', ['hypothèse', 'conséquence'], 'une hypothèse = a hypothesis.'),
            check('Je ___ de cette réponse.', 'I doubt this answer.', 'doute', ['doute', 'prouve'], 'douter de = to doubt.'),
          ],
        },
      ),
    ],
    remember: [
      'il est possible que / je doute que + subjunctive.',
      'il est probable que + indicative.',
      'sans doute = probably.',
    ],
  },
};
