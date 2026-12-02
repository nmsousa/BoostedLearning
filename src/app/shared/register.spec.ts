import {
  registerOf, withoutRegister,
} from './register';

describe('register metadata (no "(formal)" suffixes in glosses)', () => {
  it('reads the register a legacy gloss declares', () => {
    expect(registerOf('please (formal)')).toBe('formal');
    expect(registerOf('you should (informal)')).toBe('informal');
    expect(registerOf('hi / bye (informal)')).toBe('informal');
    expect(registerOf('so that (formal)')).toBe('formal');
    expect(registerOf('friendly (informal)')).toBe('informal');
  });

  it('ignores brackets that are not a register', () => {
    // A combined bracket is a meaning note, not a register declaration.
    expect(registerOf('you (plural / formal)')).toBeNull();
    expect(registerOf('you (plural)')).toBeNull();
    expect(registerOf('the trip / journey')).toBeNull();
    expect(registerOf('yes')).toBeNull();
  });

  it('drops the suffix from the gloss', () => {
    expect(withoutRegister('please (formal)')).toBe('please');
    expect(withoutRegister('hi / bye (informal)')).toBe('hi / bye');
    expect(withoutRegister('afin que (formal)')).toBe('afin que');
    expect(withoutRegister('you (plural / formal)')).toBe('you (plural / formal)');
    expect(withoutRegister('friendly')).toBe('friendly');
  });
});
