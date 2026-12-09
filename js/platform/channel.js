// Channel detection and storage key names. Key names live here and nowhere else.

/** @param {string} pathname */
export function channelFromPath(pathname) {
  return typeof pathname === 'string' && pathname.includes('/next/') ? 'next' : 'live';
}

let memo = null;
export function getChannel() {
  if (memo) return memo;
  memo = typeof location === 'undefined' ? 'live' : channelFromPath(location.pathname);
  return memo;
}

export const saveKey = (channel) => `ftl:${channel}:save`;
export const backupKey = (channel, v) => `ftl:${channel}:backup:v${v}`;
export const repairKey = (channel) => `ftl:${channel}:backup:repair`;
