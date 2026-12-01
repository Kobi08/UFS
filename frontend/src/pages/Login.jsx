import { useNavigate } from "react-router";
import { useAuth } from "../contexts/AuthContext.js";
import { isDemo } from "../app/config.js";
import { useRef, useState } from "react";
import "./Login.css";

export default function Login() {
  const { signIn, enterDemo, logoutMessage } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const tiltRef = useRef(null);

  function handlePointerMove(event) {
    if (
      document.documentElement.dataset.calm === "true" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      event.pointerType === "touch" ||
      !tiltRef.current
    )
      return;
    const r = event.currentTarget.getBoundingClientRect();
    tiltRef.current.style.setProperty(
      "--ry",
      `${((event.clientX - r.left) / r.width - 0.5) * 14}deg`,
    );
    tiltRef.current.style.setProperty(
      "--rx",
      `${-((event.clientY - r.top) / r.height - 0.5) * 14}deg`,
    );
  }

  function resetTilt() {
    if (!tiltRef.current) return;
    tiltRef.current.style.setProperty("--rx", "0deg");
    tiltRef.current.style.setProperty("--ry", "0deg");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    setError("");
    setMessage("");
    setLoading(true);
    try {
      await signIn({ email: email.trim(), password });
      setPassword("");
      navigate("/dashboard", { replace: true });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to connect to the server.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="uc-login-page">
      <section className="uc-login-hero" aria-label="About UniCore">
        <p className="uc-login-eyebrow">
          <span className="uc-login-spark" /> YOUR RESOURCE WORKSPACE
        </p>
        <h1>
          Everything in place.
          <br />
          Everyone in sync.
        </h1>
        <p className="uc-login-copy">
          UniCore keeps labs, workshops and warehouses running. Find equipment,
          reserve a time slot and report faults in one connected workspace.
        </p>
        <div className="uc-login-facts" aria-label="Platform capabilities">
          <div>
            <strong>One</strong>
            <span>connected workspace</span>
          </div>
          <div>
            <strong>Five</strong>
            <span>role perspectives</span>
          </div>
        </div>
      </section>

      <section
        className="uc-login-scene"
        aria-label="Sign in"
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
      >
        <div className="uc-login-tilt" ref={tiltRef}>
          <div className={`uc-login-flip${flipped ? " is-flipped" : ""}`}>
            <section
              className="uc-login-face uc-login-front"
              aria-hidden={flipped}
              inert={flipped}
            >
              <div className="uc-login-face-heading">
                <span className="uc-login-eyebrow">WELCOME BACK</span>
                <h2>Sign in to UniCore</h2>
                <p>Enter your organization's credentials to continue.</p>
              </div>
              {isDemo ? (
                <div>
                  <p className="uc-login-success">
                    Demo mode · No credentials or database access
                  </p>
                  <button
                    className="uc-login-submit"
                    onClick={() => {
                      enterDemo();
                      navigate("/dashboard");
                    }}
                  >
                    Explore demo workspace
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  {logoutMessage && (
                    <p role="alert" className="uc-login-error">
                      {logoutMessage}
                    </p>
                  )}
                  <label htmlFor="uc-login-email">Email address</label>
                  <input
                    id="uc-login-email"
                    type="email"
                    placeholder="name@organization.com"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                  <label htmlFor="uc-login-password">Password</label>
                  <div className="uc-login-password-wrap">
                    <input
                      id="uc-login-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Your password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      className="uc-login-show"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  {error && (
                    <p role="alert" className="uc-login-error">
                      {error}
                    </p>
                  )}
                  {message && (
                    <p role="status" className="uc-login-success">
                      {message}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="uc-login-submit"
                    disabled={loading}
                  >
                    {loading ? "Signing in…" : "Sign in"}
                  </button>
                </form>
              )}
              <p className="uc-login-bottom-note">
                Secure access for authorized organization members.
              </p>
              <button
                type="button"
                className="uc-login-text-button"
                onClick={() => {
                  resetTilt();
                  setFlipped(true);
                }}
              >
                What is UniCore?
              </button>
            </section>

            <section
              className="uc-login-face uc-login-back"
              aria-hidden={!flipped}
              inert={!flipped}
            >
              <span className="uc-login-eyebrow">ABOUT THE PLATFORM</span>
              <h2>One place for every resource.</h2>
              <p>
                Discover organizational equipment, manage bookings and follow
                maintenance workflows. Available actions depend on your verified
                account permissions.
              </p>
              <div className="uc-login-feature-list">
                <span>✦ Asset discovery and availability</span>
                <span>✦ Bookings and approvals</span>
                <span>✦ Maintenance and verification</span>
              </div>
              <button
                type="button"
                className="uc-login-submit"
                onClick={() => {
                  resetTilt();
                  setFlipped(false);
                }}
              >
                Back to sign in
              </button>
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}
