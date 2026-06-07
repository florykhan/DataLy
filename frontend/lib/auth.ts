/**
 * Auth helpers — JWT via FastAPI /api/auth/*
 */

import { API_BASE_URL } from "@/lib/constants";
import type { User } from "@/types/auth";

const API_URL = API_BASE_URL.replace(/\/$/, "");

export type OAuthProvider = "google" | "github";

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

  const data = await res.json();
  return {
    id: String(data.id),
    email: data.email ?? "",
    name: data.username ?? data.email ?? "",
  };
}

export async function signIn(_email: string, _password: string): Promise<User> {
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
    const detail = await res.text();
    throw new Error(detail || "Registration failed");
  }

  return signIn(_email, _password);
}

export async function signOut(): Promise<void> {
  localStorage.removeItem("access_token");
}


export function getOAuthUrl(provider: OAuthProvider){
  return `${API_URL}/auth/oauth/${provider}`
}

export function completeOAuthSignIn(access_token: string){
  localStorage.setItem("access_token", access_token);
}