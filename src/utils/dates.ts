const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('T')[0].split('-').map(Number);
  return `${MONTH_NAMES[month - 1]} ${day}, ${year}`;
}

export function formatDateShort(isoDate: string): string {
  const [year, month, day] = isoDate.split('T')[0].split('-').map(Number);
  return `${MONTH_SHORT[month - 1]} ${day}, ${year}`;
}

export function getAge(dateOfBirth: string): string {
  const dob = new Date(dateOfBirth);
  const now = new Date();

  let years = now.getFullYear() - dob.getFullYear();
  let months = now.getMonth() - dob.getMonth();

  if (months < 0) {
    years--;
    months += 12;
  }
  if (now.getDate() < dob.getDate()) {
    months--;
    if (months < 0) {
      years--;
      months += 12;
    }
  }

  if (years === 0) {
    return `${months} mo`;
  }
  if (months === 0) {
    return `${years} yr`;
  }
  return `${years} yr ${months} mo`;
}

export function isOverdue(dateString: string, intervalDays: number): boolean {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays > intervalDays;
}

export function toISODate(date: Date): string {
  return date.toISOString().split('T')[0];
}
