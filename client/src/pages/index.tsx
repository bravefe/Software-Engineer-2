import { Link } from "react-router-dom";

export default function HomePage() {
  return (
    <main className="container py-5">
      <h1 className="mb-3">
        Macau678 Purchase Approval System Version {__APP_VERSION__}
      </h1>
      <p className="lead">
        Manage, review, and track university purchase approval requests across roles.
      </p>
      <Link className="btn btn-primary" to="/health">
        Check system health
      </Link>
    </main>
  );
}
