import { describe, it, expect } from 'vitest';
import { getFollowUpQuestions } from '../src/follow-up';

describe('getFollowUpQuestions', () => {
  it('returns negative questions for sentiment 1-2', () => {
    const q = getFollowUpQuestions(1);
    expect(q.primary).toBe('What went wrong?');
    expect(q.secondary).toBe('What were you trying to do?');
  });

  it('returns neutral question for sentiment 3', () => {
    const q = getFollowUpQuestions(3);
    expect(q.primary).toBe("What's on your mind?");
    expect(q.secondary).toBeUndefined();
  });

  it('returns positive question for sentiment 4-5', () => {
    const q = getFollowUpQuestions(5);
    expect(q.primary).toBe('What did you enjoy?');
    expect(q.secondary).toBeUndefined();
  });
});
