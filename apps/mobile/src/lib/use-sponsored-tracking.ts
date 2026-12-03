import { useCallback, useEffect } from 'react';
import { track } from './tracker';

/** Sponsorlu kartların gösterimini ölçer ve tıklama için işaretleyici döndürür. */
export function useSponsoredTracking(
  rows: { sponsorship_id?: string | null }[],
  placement: string,
) {
  const ids = rows
    .map((r) => r.sponsorship_id)
    .filter((x): x is string => !!x)
    .join(',');

  useEffect(() => {
    if (!ids) return;
    for (const id of ids.split(','))
      track({
        kind: 'impression',
        subject_type: 'sponsored_place',
        subject_id: id,
        placement_key: placement,
      });
  }, [ids, placement]);

  return useCallback(
    (sponsorshipId: string | null | undefined) => {
      if (sponsorshipId)
        track({
          kind: 'click',
          subject_type: 'sponsored_place',
          subject_id: sponsorshipId,
          placement_key: placement,
        });
    },
    [placement],
  );
}
