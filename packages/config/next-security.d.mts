export function securityHeaders(opts?: {
  supabaseUrl?: string;
  dev?: boolean;
}): { key: string; value: string }[];
