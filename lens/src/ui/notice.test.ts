import { describe, expect, it } from 'vitest';
import { noticeLabel, noticeQuestion } from './sections';

describe('the label of a notice', () => {
  const loading = { tone: 'info' as const, message: 'Loading the data…' };

  it('says nothing while the data is still being read: nothing has been declined yet', () => {
    expect(noticeLabel(loading, { answer: null, phase: 'working' }, 'ready')).toBe('');
  });

  it('says "Not answered" for a question that was declined, and "Note" beside an answer', () => {
    expect(noticeLabel({ tone: 'info', message: 'Forecasts are not available.' }, { answer: null, phase: 'ready' }, 'ready')).toBe('Not answered');
    expect(noticeLabel({ tone: 'info', message: 'Two months are incomplete.' }, { answer: {} as never, phase: 'ready' }, 'ready')).toBe('Note');
  });

  it('always names a warning, loading or not', () => {
    expect(noticeLabel({ tone: 'warning', message: 'The data could not be read.' }, { answer: null, phase: 'working' }, 'ready')).toBe('Warning');
  });
});

describe('the question a notice declines', () => {
  const declined = { tone: 'info' as const, question: 'What if revenue doubles?', message: 'What-if questions are not available.' };

  it('is shown when nothing answered it', () => {
    expect(noticeQuestion(declined, { answer: null })).toBe('What if revenue doubles?');
    expect(noticeQuestion({ ...declined, question: '  Why?  ' }, { answer: null })).toBe('Why?');
  });

  it('is left to the answer, the statistic or the estimate on screen, which show their own', () => {
    expect(noticeQuestion(declined, { answer: {} as never })).toBe('');
    expect(noticeQuestion(declined, { answer: null, estimate: {} as never })).toBe('');
  });

  it('is nothing for a notice that declines no question (loading, a note about the view)', () => {
    expect(noticeQuestion({ tone: 'info', message: 'Loading the data…' }, { answer: null })).toBe('');
  });
});
