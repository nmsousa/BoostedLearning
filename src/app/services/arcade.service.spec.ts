import { describe, expect, it } from 'vitest';
import { ArcadeService, parseArcadeVariant } from './arcade.service';

describe('parseArcadeVariant', () => {
  it('accepts only the three skins', () => {
    expect(parseArcadeVariant('neon')).toBe('neon');
    expect(parseArcadeVariant('aurora')).toBe('aurora');
    expect(parseArcadeVariant('legend')).toBe('legend');
  });

  it('rejects unknown or missing values', () => {
    expect(parseArcadeVariant(null)).toBeNull();
    expect(parseArcadeVariant(undefined)).toBeNull();
    expect(parseArcadeVariant('')).toBeNull();
    expect(parseArcadeVariant('NEON')).toBeNull();
    expect(parseArcadeVariant('neon ')).toBeNull();
  });
});

describe('ArcadeService', () => {
  it('stays silent until a variant begins', () => {
    const arcade = new ArcadeService();
    arcade.correct();
    arcade.wrong();
    expect(arcade.active()).toBe(false);
    expect(arcade.score()).toBe(0);
    expect(arcade.streak()).toBe(0);
  });

  it('resets the run when beginning a new mode', () => {
    const arcade = new ArcadeService();
    arcade.begin('neon');
    arcade.correct();
    arcade.correct();
    arcade.begin('aurora');
    expect(arcade.variant()).toBe('aurora');
    expect(arcade.score()).toBe(0);
    expect(arcade.streak()).toBe(0);
    expect(arcade.hits()).toBe(0);
    expect(arcade.misses()).toBe(0);
  });

  it('grows the multiplier with the streak (neon caps at x2)', () => {
    const arcade = new ArcadeService();
    arcade.begin('neon');
    expect(arcade.multiplier()).toBe(1);
    arcade.correct(100); // 100
    expect(arcade.score()).toBe(100);
    arcade.correct(100); // x1.2
    expect(arcade.score()).toBe(220);
    arcade.correct(100); // x1.4
    expect(arcade.score()).toBe(360);
    for (let i = 0; i < 20; i++) arcade.correct(100);
    expect(arcade.multiplier()).toBe(2);
    expect(arcade.bestStreak()).toBe(23);
  });

  it('drops the streak and records a miss on a wrong answer', () => {
    const arcade = new ArcadeService();
    arcade.begin('legend');
    arcade.correct();
    arcade.correct();
    arcade.wrong();
    expect(arcade.streak()).toBe(0);
    expect(arcade.misses()).toBe(1);
    expect(arcade.score()).toBe(250);
    expect(arcade.lastGain()).toBe(150);
  });

  it('never scores while inactive', () => {
    const arcade = new ArcadeService();
    arcade.begin(null);
    arcade.correct();
    expect(arcade.score()).toBe(0);
    expect(arcade.hits()).toBe(0);
  });
});
