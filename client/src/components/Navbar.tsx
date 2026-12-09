import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Navbar() {
  const { user, isAuthenticated, isLoading, authError, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary">
      <div className="container">
        <Link className="navbar-brand" to="/" onClick={closeMenu}>
          Macau678
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          data-testid="navbar-toggler"
          aria-controls="main-navbar-nav"
          aria-expanded={isMenuOpen}
          aria-label="Toggle navigation"
          onClick={() => setIsMenuOpen((prev) => !prev)}
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div
          id="main-navbar-nav"
          data-testid="navbar-collapse"
          className={`collapse navbar-collapse ${isMenuOpen ? "show" : ""}`}
        >
          <div className="navbar-nav me-auto">
            <Link className="nav-link" to="/" onClick={closeMenu}>
              Home
            </Link>
            <Link className="nav-link" to="/health" onClick={closeMenu}>
              Health
            </Link>

            {isAuthenticated && user?.role === "REQUESTER" && (
              <>
                <Link className="nav-link" to="/requests" onClick={closeMenu}>
                  My Requests
                </Link>
                <Link className="nav-link" to="/requests/new" onClick={closeMenu}>
                  New Request
                </Link>
              </>
            )}

            {isAuthenticated && user?.role === "REVIEWER" && (
              <>
                <Link className="nav-link" to="/reviewer/queue" onClick={closeMenu}>
                  Review Queue
                </Link>
                <Link className="nav-link" to="/reports" onClick={closeMenu}>
                  Reports
                </Link>
              </>
            )}
          </div>

          <div className="navbar-nav mt-2 mt-lg-0">
            {authError && (
              <span className="navbar-text text-warning" role="alert">
                {authError}
              </span>
            )}
            {isLoading ? null : isAuthenticated && user ? (
              <div className="d-flex flex-wrap align-items-center gap-2 py-1 py-lg-0">
                <span className="navbar-text text-white">
                  {user.name} ({user.role})
                </span>
                <button
                  type="button"
                  className="btn btn-outline-light btn-sm"
                  onClick={() => {
                    closeMenu();
                    void logout().catch(() => undefined);
                  }}
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                className="btn btn-outline-light btn-sm align-self-start align-self-lg-center"
                to="/login"
                onClick={closeMenu}
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
