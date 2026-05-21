/**
 * Auth helpers — placeholder until FastAPI JWT auth is implemented.
 * Future: login via POST /api/v1/auth/login, store token in httpOnly cookie or secure storage.
 */

import type { User } from "@/types/auth";

const MOCK_USER: User = {
  id: "user-1",
  email: "analyst@dataly.dev",
  name: "Alex Analyst",
};

export async function getSession(): Promise<User | null> {
  // FastAPI: validate session / JWT
  return MOCK_USER;
}

export async function signIn(_email: string, _password: string): Promise<User> {
  // FastAPI: POST /api/v1/auth/login
  return MOCK_USER;
}

export async function signUp(
  _email: string,
  _password: string,
  _name: string
): Promise<User> {
  // FastAPI: POST /api/v1/auth/signup
  return MOCK_USER;
}

export async function signOut(): Promise<void> {
  // FastAPI: POST /api/v1/auth/logout
}
