import { NavLink, Link } from "react-router-dom";
import ProfileMenu from "./ProfileMenu";
import Brand, { Icon } from "./Brand";
const sections = [
  ["dashboard", "Overview"],
  ["chat", "AI Analyst"],
  ["files", "Files"],
  ["analytics", "Analytics"],
  ["reports", "Reports"],
];
export default function Layout({ children, error, busy }) {
  return (
    <div className="workspace">
      <header className="mast">
        <div className="wrap bar">
          <Brand />
          <nav aria-label="Workspace navigation">
            {sections.map(([path, label]) => (
              <NavLink key={path} to={"/" + path}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="account">
            <Link className="button white" to="/chat?new=1" reloadDocument>
              <Icon name="add" />
              New analysis
            </Link>
            <ProfileMenu />
          </div>
        </div>
      </header>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {busy && (
        <p className="working" role="status">
          Working…
        </p>
      )}
      {children}
    </div>
  );
}
