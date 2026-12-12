export function getStaffAuthHeaders(withJson = false): Record<string, string> {
  if (typeof window === 'undefined') {
    return withJson ? { 'Content-Type': 'application/json' } : {};
  }
  const token =
    sessionStorage.getItem('success_v7_token') ||
    localStorage.getItem('success_v7_token') ||
    sessionStorage.getItem('nagah_trainer_portal_token') ||
    localStorage.getItem('nagah_trainer_portal_token') ||
    localStorage.getItem('token') ||
    '';

  return {
    ...(withJson ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}
