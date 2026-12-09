import { describe, expect, it } from 'vitest';
import config from '../vite.config';

describe('build config', () => {
  it('serves from the GitHub Pages repo path', () => {
    expect(config).toMatchObject({ base: '/watch-calorie-helper/' });
  });
});
