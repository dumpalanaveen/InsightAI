import { useState } from "react";
import { Bell, Globe2, LockKeyhole, Palette, Save, UserRound } from "lucide-react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";

function Switch({ checked, onChange }) {
  return <button type="button" aria-pressed={checked} onClick={() => onChange(!checked)} className={`relative h-7 w-12 rounded-full transition ${checked ? "bg-violet-500" : "bg-slate-300"}`}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${checked ? "left-6" : "left-1"}`} /></button>;
}

export default function Settings() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.full_name || "");
  const [workspace, setWorkspace] = useState(() => localStorage.getItem("insightai_workspace") || "InsightAI Workspace");
  const [website, setWebsite] = useState(() => localStorage.getItem("insightai_website") || "https://insightai.app");
  const [saved, setSaved] = useState(false);
  const [alerts, setAlerts] = useState(true);
  const [weekly, setWeekly] = useState(true);
  const save = () => { updateUser({ full_name: name }); localStorage.setItem("insightai_workspace", workspace); localStorage.setItem("insightai_website", website); setSaved(true); setTimeout(() => setSaved(false), 1800); };
  return <Layout><div className="mx-auto max-w-5xl"><div className="mb-7"><p className="text-xs font-bold uppercase tracking-[.16em] text-violet-500">Workspace</p><h1 className="mt-1 text-3xl font-bold text-[#111936]">Settings</h1><p className="mt-2 text-sm text-slate-500">Personalize your profile, workspace, and notifications.</p></div>
    <div className="grid gap-5 lg:grid-cols-[.85fr_1.5fr]"><aside className="panel h-fit p-3"><a href="#profile" className="nav-active flex items-center gap-3 px-3 py-3 text-sm font-semibold"><UserRound size={17}/>Profile</a><a href="#website" className="nav-item flex items-center gap-3 px-3 py-3 text-sm font-medium"><Globe2 size={17}/>Website settings</a><a href="#preferences" className="nav-item flex items-center gap-3 px-3 py-3 text-sm font-medium"><Palette size={17}/>Preferences</a><a href="#notifications" className="nav-item flex items-center gap-3 px-3 py-3 text-sm font-medium"><Bell size={17}/>Notifications</a></aside>
      <div className="space-y-5"><section id="profile" className="panel p-6"><SectionTitle icon={UserRound} title="Profile" text="Your identity across the InsightAI workspace."/><div className="mt-5 flex items-center gap-4"><div className="avatar grid h-16 w-16 place-items-center rounded-2xl text-xl font-bold">{name.slice(0,1).toUpperCase() || "U"}</div><div><p className="text-sm font-semibold text-slate-700">{name || "Your profile"}</p><p className="mt-1 text-xs text-slate-400">Avatar is generated from your name</p></div></div><div className="mt-6 grid gap-4 sm:grid-cols-2"><Field label="Full name" value={name} onChange={setName}/><Field label="Email address" value={user?.email || ""} disabled/></div></section>
      <section id="website" className="panel p-6"><SectionTitle icon={Globe2} title="Website settings" text="Set the details used in reports and shared workspace links."/><div className="mt-6 grid gap-4 sm:grid-cols-2"><Field label="Workspace name" value={workspace} onChange={setWorkspace}/><Field label="Website URL" value={website} onChange={setWebsite}/></div></section>
      <section id="preferences" className="panel p-6"><SectionTitle icon={Palette} title="Preferences" text="Keep your workspace comfortable and accessible."/><div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-white/40 p-4"><div><p className="text-sm font-semibold text-slate-700">Appearance</p><p className="mt-1 text-xs text-slate-400">Use the sun and moon button in the header to switch light or dark mode.</p></div><LockKeyhole className="shrink-0 text-violet-500" size={20}/></div></section>
      <section id="notifications" className="panel p-6"><SectionTitle icon={Bell} title="Notifications" text="Choose what InsightAI should keep you informed about."/><ToggleRow title="Workspace alerts" text="Notify me when data processing is complete." checked={alerts} onChange={setAlerts}/><ToggleRow title="Weekly insights" text="Send a summary of new patterns and activity." checked={weekly} onChange={setWeekly}/></section>
      <div className="flex justify-end"><button className="btn-primary" onClick={save}><Save size={16}/>{saved ? "Saved changes" : "Save changes"}</button></div></div></div></div></Layout>;
}
function SectionTitle({ icon: Icon, title, text }) { return <div className="flex gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-100 text-violet-600"><Icon size={19}/></span><div><h2 className="text-base font-bold text-[#172040]">{title}</h2><p className="mt-0.5 text-xs text-slate-400">{text}</p></div></div>; }
function Field({ label, value, onChange, disabled }) { return <label className="text-xs font-semibold text-slate-600">{label}<input className="input-field mt-2" value={value} disabled={disabled} onChange={(e) => onChange?.(e.target.value)}/></label>; }
function ToggleRow({ title, text, checked, onChange }) { return <div className="mt-5 flex items-center justify-between gap-5 border-t border-slate-100 pt-5"><div><p className="text-sm font-semibold text-slate-700">{title}</p><p className="mt-1 text-xs text-slate-400">{text}</p></div><Switch checked={checked} onChange={onChange}/></div>; }
