import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { sessionActiveGuard } from './guards/session-active.guard';

const routes: Routes = [
  {
    path: 'home',
    loadChildren: () => import('./home/home.module').then( m => m.HomePageModule)
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full'
  },
  {
    path: 'session',
    loadChildren: () => import('./session/session.module').then( m => m.SessionPageModule),
    canActivate: [sessionActiveGuard]
  },
  {
    path: 'settings',
    loadChildren: () => import('./settings/settings.module').then( m => m.SettingsPageModule)
  },
  {
    path: 'progress',
    loadChildren: () => import('./progress/progress.module').then( m => m.ProgressPageModule)
  },
  {
    path: 'course',
    loadChildren: () => import('./course/course.module').then( m => m.CoursePageModule)
  },
  {
    path: 'course/:langCode',
    loadChildren: () => import('./course/course.module').then( m => m.CoursePageModule)
  },
  {
    path: 'practice',
    loadChildren: () => import('./flashcards/flashcards.module').then( m => m.FlashcardsPageModule)
  },
  {
    path: 'words',
    loadChildren: () => import('./words/words.module').then( m => m.WordsPageModule)
  },
  {
    // Grammar hub: every Explore lesson rule in one searchable reference.
    path: 'grammar',
    loadChildren: () => import('./grammar/grammar.module').then( m => m.GrammarPageModule)
  },
  {
    // Experimental: compares recorded audio with on-device Supertonic-3 audio.
    path: 'audio-lab',
    loadChildren: () => import('./audio-compare/audio-compare.module').then( m => m.AudioComparePageModule)
  },
  {
    // Dev/testing "how it works" page (reached from Settings → Admin).
    path: 'admin',
    loadChildren: () => import('./admin/admin.module').then( m => m.AdminPageModule)
  },
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule { }
