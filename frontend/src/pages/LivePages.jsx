import { Link } from "react-router";
import { useAuth } from "../contexts/AuthContext.js";
import {
  PageHeader, PreviewNotice
} from "../components/PremiumUI.jsx";

export function LiveDashboard() {
  const { user } = useAuth();
  return (
    <main className="uc-main-page">
      <PageHeader title={"Welcome, " + user.name + "."} subtitle={user.activeOrganization.name} />
      <PreviewNotice />
      <section className="uc-dashboard-hero">
        <div className="uc-dashboard-hero-copy">
          <span className="uc-eyebrow">YOUR AUTHENTICATED WORKSPACE</span>
          <h2>Everything in place.<br />Everyone in sync.</h2>
          <p>Your identity is verified through PostgreSQL. Asset inventory is loaded
            from the API. Booking and maintenance are still demo-only workflows.</p>
          <Link className="uc-action uc-action-primary" to="/assets">Open live asset directory</Link>
        </div>
      </section>
    </main>
  );
}

