export const EXPIRING_SOON_MS = 45 * 60 * 1000;

export const isExpiringSoon = (bestBefore, now = Date.now()) =>
  new Date(bestBefore).getTime() - now > 0 &&
  new Date(bestBefore).getTime() - now <= EXPIRING_SOON_MS;

export const formatCountdown = (bestBefore, now = Date.now()) => {
  const diffMs = new Date(bestBefore).getTime() - now;
  if (diffMs <= 0) return 'Expired';

  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `Expires in ${hours}h ${minutes}m`;
  }
  return `Expires in ${minutes}m ${seconds}s`;
};
