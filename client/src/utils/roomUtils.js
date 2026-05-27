/**
 * Generates a random 4-character alphanumeric room ID.
 * Uses uppercase letters and numbers, avoiding easily confusable characters if possible,
 * but matches standard alphanumeric set.
 */
export function generateRoomId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Validates whether a room ID is exactly 4 alphanumeric characters.
 * @param {string} roomId 
 * @returns {boolean}
 */
export function isValidRoomId(roomId) {
  if (!roomId) return false;
  const regex = /^[A-Za-z0-9]{4}$/;
  return regex.test(roomId);
}
