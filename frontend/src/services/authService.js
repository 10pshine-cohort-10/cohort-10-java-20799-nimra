
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

async function request(endpoint, data) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.message || result.error || "Something went wrong. Please try again."
    );
  }

  return result;
}

export function registerUser(userData) {
  return request("/api/auth/register", userData);
}

export function loginUser(credentials) {
  return request("/api/auth/login", credentials);
}
