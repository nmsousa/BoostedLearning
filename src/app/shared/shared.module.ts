/**
 * Shared module: reusable declarables (pipes) for feature page modules.
 *
 * @module app/shared
 */
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular/lazy';
import { TranslatePipe } from '../pipes/translate.pipe';
import { WaveformComponent } from './waveform.component';
import { AudioPlayIconComponent } from './audio-play-icon.component';
import { GenderBadgeComponent } from './gender-badge.component';
import { RegisterBadgeComponent } from './register-badge.component';
import { TapTextComponent } from './tap-text.component';
import { ArcadeHudComponent } from './arcade-hud.component';
import { AnswerSheetComponent } from './answer-sheet.component';
import { GameProgressComponent } from './game-progress.component';
import { SessionHeaderComponent } from './session-header.component';
import { EnterActionDirective } from './enter-action.directive';

@NgModule({
  // The components below are standalone: they must be imported (not
  // declared) here, then re-exported so feature modules get them via SharedModule.
  imports: [CommonModule, IonicModule, WaveformComponent, AudioPlayIconComponent, GenderBadgeComponent, RegisterBadgeComponent, TapTextComponent, ArcadeHudComponent, AnswerSheetComponent, GameProgressComponent],
  declarations: [TranslatePipe, SessionHeaderComponent, EnterActionDirective],
  exports: [CommonModule, IonicModule, TranslatePipe, WaveformComponent, AudioPlayIconComponent, GenderBadgeComponent, RegisterBadgeComponent, TapTextComponent, ArcadeHudComponent, AnswerSheetComponent, GameProgressComponent, SessionHeaderComponent, EnterActionDirective],
})
export class SharedModule {}
