import { describe, expect, it } from 'vitest';
import { distanceToRouteMeters } from '@/lib/geo';

describe('distance to a mapped road route', () => {
  const straightRoute: [number, number][] = [[0, 0], [0, 0.001]];

  it('measures a point beside the road in meters', () => {
    expect(distanceToRouteMeters([0.0004, 0.0005], straightRoute)).toBeCloseTo(44.5, 0);
  });

  it('returns infinity when the route has no road segment', () => {
    expect(distanceToRouteMeters([0, 0], [[0, 0]])).toBe(Number.POSITIVE_INFINITY);
  });
});