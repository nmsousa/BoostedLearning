import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { FlashcardsPage } from './flashcards.page';

const routes: Routes = [
  {
    path: '',
    component: FlashcardsPage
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
    // Also serves the Journey 'blanks' node via ?mode=journey-blanks.
    path: 'blanks/:id',
    loadChildren: () => import('../exercises/blanks/blanks.module').then(m => m.BlanksPageModule)
  },
  {
    // EXPERIMENTAL: Journey+ — redesigned map. Same journey-* progress.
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
    // Explore — the CEFR lesson path. Old 'explore-plus' links redirect below.
    path: 'explore',
    loadChildren: () => import('../maps/explore-plus/explore-plus.module').then(m => m.ExplorePlusPageModule)
  },
  {
    // The retired Tree and old Explore pages now resolve to Explore.
    path: 'tree',
    redirectTo: 'explore',
    pathMatch: 'full'
  },
  {
    path: 'tree-plus',
    redirectTo: 'explore',
    pathMatch: 'full'
  },
  {
    path: 'explore-plus',
    redirectTo: 'explore',
    pathMatch: 'full'
  },
  {
    // The level page used by Explore: one node's level (words, Learn, 8 games
    // — 6 of them required, the 2 audio games optional). /practice/tier/<core|themeId>/<tier>?origin=…
    path: 'tier/:nodeId/:tier',
    loadChildren: () => import('../maps/tier-detail/tier-detail.module').then(m => m.TierDetailPageModule)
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
    // the 'journey' mode (via ?mode=journey).
    path: 'journey-play/:id',
    loadChildren: () => import('../exercises/study/study.module').then(m => m.StudyPageModule)
  },
  {
    // Learn: the intro step (meaning + grammar/emoji) before the Tree drills.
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
    // Journey BUILDER node: the same audio-only phrase builder, scored under
    // 'journey-builder' (via ?mode=journey-builder&level=N).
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
    // 'journey-sentence-builder' (via ?mode=journey-sentence-builder&level=N).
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
export class FlashcardsPageRoutingModule {}
