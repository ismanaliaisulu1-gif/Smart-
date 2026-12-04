export const QAJET_IOS = 'https://apps.apple.com/kz/app/qajet-taxi/id6786571870';
export const QAJET_ANDROID = ''; // кейін Google Play сілтемесі қойылады

export function getQajetTaxiUrl(): string {
  const isAndroid =
    typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

  if (isAndroid && QAJET_ANDROID.trim().length > 0) {
    return QAJET_ANDROID.trim();
  }

  return QAJET_IOS;
}
