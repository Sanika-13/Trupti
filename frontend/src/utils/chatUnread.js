const STORAGE_KEY = 'chatSeenCounts';

const readMap = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
};

export const getUnreadChatCount = (listing, currentUserId) => {
  if (!listing?.messages?.length || !currentUserId) return 0;
  const fromOther = listing.messages.filter((m) => m.senderId !== currentUserId).length;
  const seenMap = readMap();
  const seen = seenMap[listing._id] || 0;
  return Math.max(0, fromOther - seen);
};

export const markChatSeen = (listingId, messages, currentUserId) => {
  if (!listingId || !currentUserId) return;
  const fromOther = (messages || []).filter((m) => m.senderId !== currentUserId).length;
  const seenMap = readMap();
  seenMap[listingId] = fromOther;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seenMap));
};
