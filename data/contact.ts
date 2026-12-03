export const teamEmail = 'hello@hitchhubtech.com';

export function enquiryLink(subject: string) {
  return `mailto:${teamEmail}?subject=${encodeURIComponent(subject)}`;
}
