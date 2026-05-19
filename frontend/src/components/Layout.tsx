import { Outlet, Link } from "react-router-dom";

export function Layout() {
  return (
    <>
      <header style={{ padding: "1rem 1.5rem", borderBottom: "1px solid #e2e8f0" }}>
        <Link to="/" style={{ fontWeight: 700, textDecoration: "none", color: "inherit" }}>
          DataLy
        </Link>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
