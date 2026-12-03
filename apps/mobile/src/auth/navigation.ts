import type { Href } from 'expo-router';

/** Yalnızca uygulama içi yollara dönülür (dış adrese yönlendirme açığı olmasın). */
export function safeNext(next: string | string[] | undefined): Href | null {
  const value = Array.isArray(next) ? next[0] : next;
  if (!value || !value.startsWith('/') || value.startsWith('//')) return null;
  return value as Href;
}
