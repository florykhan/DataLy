/**
 * Auth helpers — placeholder until FastAPI JWT auth is implemented.
 * Future: login via POST /api/v1/auth/login, store token in httpOnly cookie or secure storage.
 */

import type { User } from "@/types/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type LoginResponse = {
  access_token: string;
  token_type: string;
};

function getToken()
{
  if (typeof window === "undefined") return null;

  return localStorage.getItem("access_token");
}

export async function getSession(): Promise<User | null> {
  const token = getToken();

  if (!token) return null;

  const res = await fetch(`${API_URL}/auth/me`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    localStorage.removeItem("access_token");
    return null;
  }

  return res.json();
}

const MOCK_USER: User = {
  id: "user-1",
  email: "analyst@dataly.dev",
  name: "Alex Analyst",
};


export async function signIn(_email: string, _password: string, /*_username?: string*/): Promise<User> {
  // const formData = new URLSearchParams();
  // const log = (_email ?? _username)!;
  // formData.append("email", log);
  // formData.append("email", _email);
  // formData.append("password", _password);

  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: _email, /*username: _username,*/ password: _password }),
  });

  if (!res.ok) {
    const errorText = await res.text();
  
    console.error("LOGIN FAILED:", {
      status: res.status,
      statusText: res.statusText,
      body: errorText,
      url: `${API_URL}/auth/login`,
    });
  
    throw new Error(`Login failed: ${res.status} ${errorText}`);
  }

  const data: LoginResponse = await res.json();

  localStorage.setItem("access_token", data.access_token);

  const user = await getSession();

  if (!user) {
    throw new Error("Failed to fetch user info");
  }

  return user;
}

export async function signUp(
  _username: string,
  _email: string,
  _password: string
): Promise<User> {
  const res = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: _username, email: _email, password: _password }),
  });

  if (!res.ok) {
    throw new Error("Registration failed");
  }

  return signIn(_email = _email, _password = _password, /*_username = _username*/);
}

export async function signOut(): Promise<void> {
  localStorage.removeItem("access_token");
}
