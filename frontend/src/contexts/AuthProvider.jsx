import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./AuthContext.js";
import { createApiClient } from "../services/apiClient.js";
import * as authApi from "../services/authApi.js";
import { isDemo, apiBase } from "../app/config.js";
export default function AuthProvider({ children }) {
  // Memory only. Reload requires sign-in; no bearer tokens are persisted in browser storage.
  const [logoutMessage, setLogoutMessage] = useState("");
  const [session, setSession] = useState(null);
  const [expired, setExpired] = useState(false);
  const expire = useCallback(() => {
    setSession(null);
    setExpired(true);
  }, []);
  const request = useMemo(
    () =>
      createApiClient({
        baseUrl: apiBase,
        token: session?.token,
        onUnauthorized: expire,
      }),
    [session?.token, expire],
  );
  useEffect(() => {
    if (!session?.expiresAt) return;
    const timer = setTimeout(
      expire,
      Math.max(0, session.expiresAt - Date.now()),
    );
    const check = () => {
      if (Date.now() >= session.expiresAt) expire();
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [session, expire]);
  async function signIn(credentials) {
    if (isDemo) throw Error("Use the explicit demo entry button.");
    const startedAt = Date.now();
    setLogoutMessage("");
    const data = await authApi.login(request, credentials);
    const verifiedRequest = createApiClient({
      baseUrl: apiBase,
      token: data.accessToken,
    });
    const user = await authApi.currentUser(verifiedRequest);
    setExpired(false);
    setSession({
      token: data.accessToken,
      user,
      expiresAt: startedAt + data.expiresIn * 1000,
    });
  }
  function enterDemo() {
    if (!isDemo) return;
    setExpired(false);
    setSession({
      user: {
        id: "demo-self",
        name: "Nimali Perera",
        email: "nimali@example.test",
        activeOrganization: {
          id: "demo-org",
          name: "Faculty of Engineering",
          role: "STANDARD_USER",
        },
      },
    });
  }
  async function signOut() {
    let error;
    try {
      if (!isDemo && session) await authApi.logout(request);
    } catch (e) {
      error = e;
    } finally {
      setSession(null);
      setExpired(false);
    }
    if (error)
      setLogoutMessage(
        "Signed out locally, but the server could not confirm token revocation.",
      );
  }
  return (
    <AuthContext.Provider
      value={{
        user: session?.user,
        logoutMessage,
        expired,
        request,
        signIn,
        enterDemo,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
