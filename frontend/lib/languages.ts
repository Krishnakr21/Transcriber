export const LANGUAGES = [
  'English', 'Hindi', 'Spanish', 'French', 'German', 'Portuguese', 'Arabic', 'Bengali', 'Chinese', 'Dutch',
  'Indonesian', 'Italian', 'Japanese', 'Korean', 'Polish', 'Russian', 'Swedish', 'Tamil', 'Telugu', 'Thai',
  'Turkish', 'Urdu', 'Vietnamese',
];

export function languageLabel(code?: string): string {
  if (!code) return '';
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) || code;
  } catch {
    return code;
  }
}
