import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const root = useRef(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(null);
  useEffect(() => {
    if (!open) return;
    function close(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  if (!user) return null;
  const name = user.full_name.trim() || user.email;
  return (
    <div className="profile-menu" ref={root}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (event.key === "Escape") {
          setOpen(false);
          root.current.firstElementChild.focus();
        }
      }}>
      <button className="profile-avatar" aria-label={`Profile for ${name}`}
        aria-expanded={open} onClick={() => setOpen(!open)}>
        {user.picture && failed !== user.picture ? (
          <img src={user.picture} alt="" referrerPolicy="no-referrer"
            onError={() => setFailed(user.picture)} />
        ) : name[0].toUpperCase()}
      </button>
      {open && (
        <div className="profile-card">
          <strong>{name}</strong>
          <p>{user.email}</p>
          <button onClick={logout}>Sign out</button>
        </div>
      )}
    </div>
  );
}
