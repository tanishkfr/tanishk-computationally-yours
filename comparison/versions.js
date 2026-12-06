export const route = new URLSearchParams(location.search);
export const version = route.get('renderer') === 'descent' ? '053-round3-v1'
  : route.get('renderer') === 'hybrid' ? '047-v1' : '046';
export const isDescent = version === '053-round3-v1';
export const isHybrid = version === '047-v1';
export const embedded = route.has('embed');
export const hybrid = {
  spiral: 'hybrid', spiralStrength: 'balanced', spiralVoid: 'reduced',
  spiralPull: 'moderate', spiralDepth: 'shallow',
};
export const sharedKeys = [
  'composition', 'harmony', 'regionScale', 'dominance', 'richness', 'density', 'diversity', 'markScale',
];
