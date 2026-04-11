import { formatDate, formatDateShort, getAge, isOverdue } from '../../src/utils/dates';

describe('date utilities', () => {
  test('formatDate formats ISO date to readable string', () => {
    expect(formatDate('2024-03-15')).toBe('March 15, 2024');
  });

  test('formatDateShort formats to short format', () => {
    expect(formatDateShort('2024-03-15')).toBe('Mar 15, 2024');
  });

  test('getAge returns years and months for a date of birth', () => {
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
    const result = getAge(twoYearsAgo.toISOString().split('T')[0]);
    expect(result).toContain('2');
    expect(result).toContain('yr');
  });

  test('getAge returns months only for young pets', () => {
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    const result = getAge(threeMonthsAgo.toISOString().split('T')[0]);
    expect(result).toContain('3');
    expect(result).toContain('mo');
  });

  test('isOverdue returns true for dates more than 1 year ago', () => {
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
    expect(isOverdue(twoYearsAgo.toISOString().split('T')[0], 365)).toBe(true);
  });

  test('isOverdue returns false for recent dates', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(isOverdue(yesterday.toISOString().split('T')[0], 365)).toBe(false);
  });
});
