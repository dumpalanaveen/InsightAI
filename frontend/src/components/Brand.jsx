import { Link } from "react-router-dom";
export default function Brand() {
  return (
    <Link to="/" className="wordmark" aria-label="InsightAI home">
      <img src="/insight-eye.svg" alt="" width="36" height="30" />
      InsightAI
    </Link>
  );
}
export function Icon({ name }) {
  return (
    <span className="material-symbols-outlined" aria-hidden="true">
      {name}
    </span>
  );
}
