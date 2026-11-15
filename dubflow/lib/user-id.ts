const USER_ID_STORAGE_KEY = "dubflow.userId";

export function getOrCreateUserId(): string {
  const existingUserId = window.localStorage.getItem(USER_ID_STORAGE_KEY);
  if (existingUserId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(existingUserId)) {
    return existingUserId;
  }

  const userId = window.crypto.randomUUID();
  window.localStorage.setItem(USER_ID_STORAGE_KEY, userId);
  return userId;
}
