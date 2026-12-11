import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { exploreLessonGuard } from '../guards/explore-lesson.guard';

import { PracticeLevelsPage } from './practice-levels.page';

const routes: Routes = [
  {
    path: '',
    component: PracticeLevelsPage
  },
  {
    // Write mode (type-the-translation). Kept at both 'write' and the legacy
    // 'study' path so existing links keep working.
    path: 'write/:id',
    loadChildren: () => import('../exercises/study/study.module').then(m => m.StudyPageModule)
  },
  {
    path: 'study/:id',
    loadChildren: () => import('../exercises/study/study.module').then(m => m.StudyPageModule)
  },
  {
    // Flashcards mode (flip + self-rating).
    path: 'flip/:id',
    loadChildren: () => import('../exercises/flip/flip.module').then(m => m.FlipPageModule)
  },
  {
    // Match mode (connect the pairs).
    path: 'match/:id',
    loadChildren: () => import('../exercises/match/match.module').then(m => m.MatchPageModule)
  },
  {
    // Quiz mode (multiple choice).
    path: 'quiz/:id',
    loadChildren: () => import('../exercises/quiz/quiz.module').then(m => m.QuizPageModule)
  },
  {
    // EXPERIMENTAL: The Playroom — alternate solo games built from scratch
    // (Ink Rush / Four Corners / Constellation). They reuse the write, quiz
    // and match progress namespaces, so levels and stars stay in sync.
    path: 'play',
    loadChildren: () => import('../games/games.module').then(m => m.GamesModule)
  },
  {
    // Blanks mode (fill-in-the-blank: pick the missing word in a sentence).
    // Also serves the Journey 'blanks' node via ?mode=explore-blanks.
    path: 'blanks/:id',
    loadChildren: () => import('../exercises/blanks/blanks.module').then(m => m.BlanksPageModule)
  },
  {
    // EXPERIMENTAL: Journey+ — redesigned map over the Explore progress keys.
    // (The classic "Journey" map was removed; Journey+/++ remain.)
    path: 'journey-plus',
    loadChildren: () => import('../maps/journey-plus/journey-plus.module').then(m => m.JourneyPlusPageModule)
  },
  {
    // EXPERIMENTAL: Journey++ — high-fidelity pass of Journey+ (mockup match).
    path: 'journey-plus-plus',
    loadChildren: () => import('../maps/journey-plus-plus/journey-plus-plus.module').then(m => m.JourneyPlusPlusPageModule)
  },
  {
    // Explore — the CEFR lesson path.
    path: 'explore',
    loadChildren: () => import('../maps/explore-plus/explore-plus.module').then(m => m.ExplorePlusPageModule)
  },
  // ── Explore lessons ────────────────────────────────────────────────────────
  // /practice/fr/lessons/a1-01[/quiz]. The language identifies the lesson deck;
  // the level is derived from the lesson id. The guard checks that the lesson is
  // actually open, so editing the URL cannot unlock later content.
  {
    path: ':lang/lessons/:lessonId',
    canActivate: [exploreLessonGuard],
    loadChildren: () => import('../maps/lesson-detail/lesson-detail.module').then(m => m.LessonDetailPageModule)
  },
  {
    path: ':lang/lessons/:lessonId/learn',
    canActivate: [exploreLessonGuard],
    data: { lessonMode: 'explore-learn' },
    loadChildren: () => import('../exercises/learn/learn.module').then(m => m.LearnPageModule)
  },
  {
    path: ':lang/lessons/:lessonId/quiz',
    canActivate: [exploreLessonGuard],
    data: { lessonMode: 'explore-quiz' },
    loadChildren: () => import('../exercises/quiz/quiz.module').then(m => m.QuizPageModule)
  },
  {
    path: ':lang/lessons/:lessonId/quiz-audio',
    canActivate: [exploreLessonGuard],
    data: { lessonMode: 'explore-quiz-audio' },
    loadChildren: () => import('../exercises/quiz/quiz.module').then(m => m.QuizPageModule)
  },
  {
    path: ':lang/lessons/:lessonId/match',
    canActivate: [exploreLessonGuard],
    data: { lessonMode: 'explore-match' },
    loadChildren: () => import('../exercises/match/match.module').then(m => m.MatchPageModule)
  },
  {
    path: ':lang/lessons/:lessonId/match-audio',
    canActivate: [exploreLessonGuard],
    data: { lessonMode: 'explore-match-audio' },
    loadChildren: () => import('../exercises/match/match.module').then(m => m.MatchPageModule)
  },
  {
    path: ':lang/lessons/:lessonId/write',
    canActivate: [exploreLessonGuard],
    data: { lessonMode: 'explore-write' },
    loadChildren: () => import('../exercises/study/study.module').then(m => m.StudyPageModule)
  },
  {
    path: ':lang/lessons/:lessonId/builder',
    canActivate: [exploreLessonGuard],
    data: { lessonMode: 'explore-builder' },
    loadChildren: () => import('../exercises/audio-builder/audio-builder.module').then(m => m.AudioBuilderPageModule)
  },
  {
    path: ':lang/lessons/:lessonId/sentence-builder',
    canActivate: [exploreLessonGuard],
    data: { lessonMode: 'explore-sentence-builder' },
    loadChildren: () => import('../exercises/builder/builder.module').then(m => m.BuilderPageModule)
  },
  {
    path: ':lang/lessons/:lessonId/blanks',
    canActivate: [exploreLessonGuard],
    data: { lessonMode: 'explore-blanks' },
    loadChildren: () => import('../exercises/blanks/blanks.module').then(m => m.BlanksPageModule)
  },
  {
    path: ':lang/lessons/:lessonId/mix',
    canActivate: [exploreLessonGuard],
    data: { lessonMode: 'explore-mix' },
    loadChildren: () => import('../exercises/mix/mix.module').then(m => m.MixPageModule)
  },
  {
    path: ':lang/lessons/:lessonId/flip',
    canActivate: [exploreLessonGuard],
    data: { lessonMode: 'explore-flip' },
    loadChildren: () => import('../exercises/flip/flip.module').then(m => m.FlipPageModule)
  },
  {
    // Mix — a single session mixing several exercise types for a level.
    path: 'mix/:id',
    loadChildren: () => import('../exercises/mix/mix.module').then(m => m.MixPageModule)
  },
  {
    // Practice launcher: pick a word source (saved list / mistakes / all) + a
    // mode, then play a transient practice deck. Reached from the home card.
    path: 'custom',
    loadChildren: () => import('../practice/practice.module').then(m => m.PracticePageModule)
  },
  {
    // EXPERIMENTAL: a Journey level reuses the Write exercise, scored under
    // the 'explore-write' mode (via ?mode=explore-write).
    path: 'journey-play/:id',
    loadChildren: () => import('../exercises/study/study.module').then(m => m.StudyPageModule)
  },
  {
    // Learn: the intro step (meaning + grammar/emoji) before the lesson's games.
    path: 'learn/:id',
    loadChildren: () => import('../exercises/learn/learn.module').then(m => m.LearnPageModule)
  },
  {
    // Audio Builder: hear a sentence, then build it from blocks. Reached through
    // the practice list (Explore/Duome → level), never from a Home shortcut.
    path: 'audio-builder/:id',
    loadChildren: () => import('../exercises/audio-builder/audio-builder.module').then(m => m.AudioBuilderPageModule)
  },
  {
    // Journey+ BUILDER node: the same audio-only phrase builder, scored under
    // 'explore-builder' (via ?mode=explore-builder&level=N).
    path: 'journey-builder/:id',
    loadChildren: () => import('../exercises/audio-builder/audio-builder.module').then(m => m.AudioBuilderPageModule)
  },
  {
    // Builder: build a sentence from blocks, then (reverse stage) rebuild its
    // translation in the other language. Standalone = grammar-group map.
    path: 'builder',
    loadChildren: () => import('../exercises/builder/builder.module').then(m => m.BuilderPageModule)
  },
  {
    // Journey Builder node: the same block builder, scored under
    // 'explore-sentence-builder' (via ?mode=explore-sentence-builder&level=N).
    path: 'sentence-builder/:id',
    loadChildren: () => import('../exercises/builder/builder.module').then(m => m.BuilderPageModule)
  },
  {
    path: 'builder-plus',
    redirectTo: '',
    pathMatch: 'full'
  },
  {
    path: 'journey-builder-plus/:id',
    redirectTo: 'journey-builder/:id',
    pathMatch: 'full'
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class PracticeLevelsPageRoutingModule {}
