/**
 * Haversine formula: calculates straight-line distance in kilometers
 * between two (lat, lng) coordinates on Earth.
 */
const calculateDistanceKm = (lat1, lng1, lat2, lng2) => {
  if (
    lat1 === null || lng1 === null || lat2 === null || lng2 === null ||
    lat1 === undefined || lng1 === undefined || lat2 === undefined || lng2 === undefined
  ) {
    return null;
  }

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10; // 1 decimal place
};

module.exports = { calculateDistanceKm };
