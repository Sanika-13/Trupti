export const getCertificateId = (user) => {
  const rolePrefix = user?.role === 'donor' ? 'TR-D' : 'TR-V';
  const userIdSuffix = String(user?._id || '').slice(0, 6).toUpperCase();
  return `${rolePrefix}-${userIdSuffix}`;
};
