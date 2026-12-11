import { describe, expect, it } from 'vitest';
import type { AuditIssue, AuditRuleId } from './lesson-audit';
import { auditErrors, auditLessons, normToken, sameWord, stemOf } from './lesson-audit';
import { model, s, type Lesson, type LessonSentence } from './lesson-types';
import { LESSONS, lessonPhrases, levelOfLesson, toPhrase } from './lessons';

function lesson(id: string, sentences: LessonSentence[], words: Array<{ fr: string; en: string }> = []): Lesson {
  return { id, band: 'a1', icon: 'x', title: id, goal: id, grammar: '', words, sentences };
}

const of = (issues: AuditIssue[], rule: AuditRuleId) => issues.filter(i => i.rule === rule);

describe('Explore+ content audit', () => {
  it('accepts a well-authored sentence', () => {
    const issues = auditLessons([
      lesson('k-01', [s('Je mange une pomme.', 'I eat an apple.', 'pomme', ['poire', 'orange', 'banane'])],
        [{ fr: 'pomme', en: 'apple' }, { fr: 'poire', en: 'pear' }, { fr: 'orange', en: 'orange' }, { fr: 'banane', en: 'banana' }]),
    ]);
    expect(issues).toEqual([]);
  });

  it('reports a focus word that is not in the sentence', () => {
    const issues = auditLessons([lesson('k-01', [s('Bonjour, madame.', 'Hello, madam.', 'monsieur', ['salut', 'merci', 'non'])])]);
    expect(of(issues, 'sentence-key-missing')).toHaveLength(1);
    expect(auditErrors(issues)).toHaveLength(1);
  });

  it('requires exactly three different distractors', () => {
    const issues = auditLessons([lesson('k-01', [s('Je mange une pomme.', 'I eat an apple.', 'pomme', ['poire', 'poire', 'banane'])])]);
    expect(of(issues, 'sentence-distractor-count')).toHaveLength(1);
  });

  it('rejects an option that is the answer itself', () => {
    const issues = auditLessons([lesson('k-01', [s('Je mange une pomme.', 'I eat an apple.', 'pomme', ['pomme', 'poire', 'banane'])])]);
    expect(of(issues, 'sentence-distractor-key')).toHaveLength(1);
  });

  it('rejects an option that already appears in the sentence', () => {
    const issues = auditLessons([lesson('a1-02', [s('Merci beaucoup, monsieur.', 'Thank you very much, sir.', 'beaucoup', ['merci', 'bonjour', 'salut'])])]);
    expect(of(issues, 'sentence-distractor-in-sentence')).toHaveLength(1);
  });

  it('allows a determiner to appear again when the blank tests that determiner', () => {
    const issues = auditLessons([lesson('a1-01', [s('Une femme regarde un homme.', 'A woman is looking at a man.', 'un', ['une', 'le', 'les'])])]);
    expect(of(issues, 'sentence-distractor-in-sentence')).toHaveLength(0);
  });

  it('rejects an option the course itself uses as the key of the same frame', () => {
    const issues = auditLessons([
      lesson('a1-02', [
        s('Bonsoir, monsieur.', 'Good evening, sir.', 'Bonsoir', ['Bonjour', 'Salut', 'Non']),
        s('Bonjour, monsieur.', 'Hello, sir.', 'Bonjour', ['Bonsoir', 'Salut', 'Non']),
      ]),
    ]);
    const also = of(issues, 'sentence-distractor-also-valid');
    expect(also).toHaveLength(2);
    expect(also.every(i => /also completes this sentence/.test(i.detail))).toBe(true);
  });

  it('does not play the options of a model sentence', () => {
    const issues = auditLessons([lesson('a1-02', [model('Merci beaucoup, monsieur.', 'Thank you very much, sir.', 'beaucoup', ['merci', 'très', 'trop'])])]);
    expect(of(issues, 'sentence-distractor-in-sentence')).toHaveLength(0);
    expect(auditErrors(issues)).toEqual([]);
  });

  it('warns about an option the course never teaches, without failing the check', () => {
    const issues = auditLessons([lesson('k-01', [s('Je mange une pomme.', 'I eat an apple.', 'pomme', ['poire', 'pluie', 'nuage'])], [{ fr: 'pomme', en: 'apple' }, { fr: 'poire', en: 'pear' }])]);
    expect(of(issues, 'sentence-distractor-untaught')).toHaveLength(2);
    expect(auditErrors(issues)).toEqual([]);
  });

  it('accepts another form of a word the course teaches', () => {
    // "savons" is savoir, "brille" is briller, "nom" is taught in the same lesson.
    // 'brille' (briller) and 'savons' (savoir) share no four letters with their infinitive.
    const issues = auditLessons([lesson('k-01', [
      s('Nous savons tout.', 'We know everything.', 'savons', ['tasse', 'bip', 'route']),
      s('Le nom brille.', 'The name shines.', 'nom', ['savons', 'brille', 'bip']),
    ], [
      { fr: 'savoir', en: 'to know' }, { fr: 'briller', en: 'to shine' }, { fr: 'le bip', en: 'beep' },
      { fr: 'la tasse', en: 'cup' }, { fr: 'le pas', en: 'step' }, { fr: 'la route', en: 'road' },
    ])]);
    expect(of(issues, 'sentence-distractor-untaught')).toEqual([]);
  });

  it('judges a form by its dictionary family, not by shared letters', () => {
    expect(sameWord('mes', 'mon')).toBe(true);
    expect(sameWord("n'est", 'être')).toBe(false);
    expect(sameWord('nom', 'nombre')).toBe(false);
    // A stem the course does not teach proves nothing: "comprend" is not "comment".
    const issues = auditLessons([lesson('k-01', [s('Elle comment beaucoup.', 'x', 'comment', ['comprend', 'couleur', 'poire'])])]);
    expect(of(issues, 'sentence-distractor-untaught').length).toBeGreaterThan(0);
  });

  it('flags a mid-sentence proper noun when only the answer is capitalised', () => {
    const bad = auditLessons([lesson('k-01', [s('Il habite à Paris.', 'He lives in Paris.', 'Paris', ['lyon', 'nice', 'marseille'])])]);
    expect(of(bad, 'sentence-option-case-leak')).toHaveLength(1);
    const good = auditLessons([lesson('k-01', [s('Il habite à Paris.', 'He lives in Paris.', 'Paris', ['Lyon', 'Nice', 'Marseille'])])]);
    expect(of(good, 'sentence-option-case-leak')).toHaveLength(0);
  });

  it('flags the same sentence authored twice but keeps statement and question apart', () => {
    const twice = auditLessons([
      lesson('a1-07', [s('Tu habites ici ?', 'Do you live here?', 'habites', ['habite', 'habitez', 'habitons'])]),
      lesson('a1-20', [s('Tu habites ici ?', 'Do you live here?', 'habites', ['habite', 'habitez', 'habitons'])]),
    ]);
    expect(of(twice, 'sentence-duplicate')).toHaveLength(1);
    const statement = auditLessons([lesson('a1-07', [
      s('Tu habites ici.', 'You live here.', 'habites', ['habite', 'habitez', 'habitons']),
      s('Tu habites ici ?', 'Do you live here?', 'habites', ['habite', 'habitez', 'habitons']),
    ])]);
    expect(of(statement, 'sentence-duplicate')).toHaveLength(0);
  });

  it('normalises case, accents and surrounding punctuation for comparisons', () => {
    expect(normToken('  « Bonjour ! »')).toBe('bonjour');
    expect(normToken('Élève')).toBe('élève');
  });

  it('finds no error in the authored curriculum', () => {
    expect(auditErrors(auditLessons(LESSONS))).toEqual([]);
  });

  it('accepts a quick check that teaches nothing new', () => {
    const clean = lesson('k-01', [], [{ fr: 'pomme', en: 'apple' }, { fr: 'poire', en: 'pear' }]);
    clean.teaching = { sections: [{ label: 'Règle 1', title: 't', body: 'b', checks: [{ prompt: 'Je mange une ___.', en: 'I eat an apple.', answer: 'pomme', options: ['pomme', 'poire'] }] }] };
    expect(auditLessons([clean])).toEqual([]);
  });

  it('reports a quick check whose answer is not among its options', () => {
    const broken = lesson('k-01', [], [{ fr: 'pomme', en: 'apple' }]);
    broken.teaching = { sections: [{ label: 'Règle 1', title: 't', body: 'b', checks: [{ prompt: 'Je mange une ___.', en: 'I eat an apple.', answer: 'pomme', options: ['poire', 'orange'] }] }] };
    const issues = auditLessons([broken]);
    expect(of(issues, 'check-answer-missing')).toHaveLength(1);
    expect(auditErrors(issues)).toHaveLength(1);
  });

  it('requires exactly one blank in a quick check', () => {
    const broken = lesson('k-01', [], [{ fr: 'pomme', en: 'apple' }]);
    broken.teaching = { sections: [{ label: 'Règle 1', title: 't', body: 'b', checks: [{ prompt: 'Je mange ___ pomme et ___ poire.', en: 'I eat an apple and a pear.', answer: 'une', options: ['une', 'un'] }] }] };
    const issues = auditLessons([broken]);
    expect(of(issues, 'check-blank-count')).toHaveLength(1);
    expect(auditErrors(issues)).toHaveLength(1);
  });

  it('requires two or three different options in a quick check', () => {
    const broken = lesson('k-01', [], [{ fr: 'pomme', en: 'apple' }]);
    broken.teaching = { sections: [{ label: 'Règle 1', title: 't', body: 'b', checks: [{ prompt: 'Je mange une ___.', en: 'I eat an apple.', answer: 'pomme', options: ['pomme', 'pomme'] }] }] };
    expect(of(auditLessons([broken]), 'check-option-count')).toHaveLength(1);
  });

  it('warns about a quick check that offers a word from a later lesson', () => {
    const early = lesson('a1-07', [], [{ fr: 'pain', en: 'bread' }]);
    early.teaching = { sections: [{ label: 'Règle 1', title: 't', body: 'b', checks: [{ prompt: 'Je voudrais du ___.', en: 'I would like some bread.', answer: 'pain', options: ['pain', 'poisson'] }] }] };
    const late = lesson('a1-16', [s('Je mange du poisson.', 'I eat fish.', 'poisson', ['pain', 'riz', 'sel'])], [{ fr: 'poisson', en: 'fish' }]);
    const issues = auditLessons([early, late]);
    expect(of(issues, 'check-option-ahead')).toHaveLength(1);
    expect(auditErrors(issues)).toHaveLength(0);
  });

  it('keeps model sentences out of the Blanks question pool', () => {
    const st = LESSONS.find(l => l.id === 'a1-02')!;
    const playable = st.sentences.filter(x => x.blank !== false);
    expect(st.sentences.length).toBeGreaterThan(playable.length);
    const phrases = lessonPhrases(levelOfLesson('a1-02'), 100);
    expect(phrases).toHaveLength(st.sentences.length);
    expect(phrases.filter(p => p.blankIndex !== undefined)).toHaveLength(playable.length);
    const modelSentence = st.sentences.find(x => x.blank === false)!;
    expect(toPhrase(modelSentence).blankIndex).toBeUndefined();
  });
});
describe('sentence source references', () => {
  it('points every authored sentence at its file and line', () => {
    // The six lessons that open A1 are authored in their own file, in front of the band's.
    const opening = ['a1-01', 'a1-02', 'a1-03', 'a1-04', 'a1-05', 'a1-06'];
    for (const lesson of LESSONS) {
      const expected = opening.includes(lesson.id) ? 'lessons-a1-basics.ts' : `lessons-${lesson.id.split('-')[0]}.ts`;
      for (const sentence of lesson.sentences) {
        expect(sentence.__file).toBe(expected);
        expect(sentence.__line).toBeGreaterThan(0);
      }
    }
    // Authored order is file order: line numbers must climb inside a lesson.
    // (Whether they still match the file is checked by `npm run content:source`.)
    for (const lesson of LESSONS) {
      const lines = lesson.sentences.map(x => x.__line ?? 0);
      expect(lines).toEqual([...lines].sort((a, b) => a - b));
      expect(new Set(lines).size).toBe(lines.length);
    }
  });

  it('carries the reference through to the phrase the games build', () => {
    const sentence = LESSONS.find(l => l.id === 'a1-02')!.sentences.find(x => x.blank !== false)!;
    expect(toPhrase(sentence).source).toEqual({ file: 'lessons-a1-basics.ts', line: sentence.__line });
  });
});