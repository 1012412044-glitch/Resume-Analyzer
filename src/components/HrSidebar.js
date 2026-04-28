import React from "react";
import { Link, useLocation } from "react-router-dom";

const NAV_ITEMS = [
  { to: "/", icon: "🏠", label: "Dashboard" },
  { to: "/post-job", icon: "➕", label: "Post Job" },
  { to: "/resumes", icon: "📁", label: "Resumes" },
  { to: "/analytics", icon: "📊", label: "Analytics" },
];

function HrSidebar({ onLogout }) {
  const location = useLocation();

  return (
    <div style={{
      width: "220px",
      minHeight: "100vh",
      background: "#1f2937",
      color: "white",
      position: "fixed",
      top: 0,
      left: 0,
      padding: "24px 0",
      display: "flex",
      flexDirection: "column",
      zIndex: 100,
    }}>
      {/* Logo */}
      <div style={{
        padding: "0 20px 24px",
        borderBottom: "1px solid #374151",
        marginBottom: "16px"
      }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: "#60a5fa", letterSpacing: "-0.5px" }}>
          Resume<span style={{ color: "#34d399" }}>AI</span>
        </div>
        <div style={{ fontSize: 11, color: "#6b7280", marginTop: 4 }}>HR Panel</div>
      </div>

      {/* Nav Links */}
      <div style={{ flex: 1 }}>
        {NAV_ITEMS.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              style={{ textDecoration: "none" }}
            >
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "11px 20px",
                margin: "2px 10px",
                borderRadius: "10px",
                background: active ? "#3b82f6" : "transparent",
                color: active ? "white" : "#9ca3af",
                fontWeight: active ? 700 : 500,
                fontSize: "14px",
                transition: "all 0.15s",
                cursor: "pointer",
              }}>
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Logout */}
      {onLogout && (
        <div style={{ padding: "16px 20px", borderTop: "1px solid #374151" }}>
          <button
            onClick={onLogout}
            style={{
              width: "100%",
              padding: "10px",
              background: "#ef4444",
              color: "white",
              border: "none",
              borderRadius: "10px",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: "13px",
              fontFamily: "inherit",
            }}
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
}

export default HrSidebar;