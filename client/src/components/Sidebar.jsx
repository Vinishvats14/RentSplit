// src/components/Sidebar.jsx
import React from "react";
import { Link, NavLink } from "react-router-dom";
import { Home, List, PlusCircle, House, LogOut, WalletCards } from "lucide-react";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

const Sidebar = () => {
  const { user, logout } = useContext(AuthContext);

  const youOwe = user?.youOwe || 0; // fallback values
  const owedToYou = user?.owedToYou || 0;
  const links = [
    { to: "/", label: "Dashboard", icon: <Home size={20} aria-hidden="true" /> },
    { to: "/expenses", label: "Expenses", icon: <List size={20} aria-hidden="true" /> },
    { to: "/house", label: "House", icon: <House size={20} aria-hidden="true" /> },
    { to: "/add-expense", label: "Add", icon: <PlusCircle size={20} aria-hidden="true" /> },
  ];

  return (
    <aside className="fixed inset-x-0 bottom-0 z-50 flex h-16 w-full flex-row border-t border-gray-200 bg-white shadow-lg lg:inset-y-0 lg:right-auto lg:h-screen lg:w-64 lg:flex-col lg:justify-between lg:border-r lg:border-t-0">
      <div className="hidden lg:block">
        <Link to="/" className="flex h-[72px] items-center gap-3 border-b border-slate-200 px-7 text-slate-900">
          <span className="grid size-9 place-items-center rounded-lg bg-indigo-600 text-white">
            <WalletCards size={20} aria-hidden="true" />
          </span>
          <span className="text-xl font-bold">RentSplit</span>
        </Link>
        <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-5">
          {user?.photoURL ? (
            <img src={user.photoURL} alt="Profile" className="size-11 rounded-full object-cover ring-2 ring-slate-100" />
          ) : (
            <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-800">
              {(user?.name || "U").trim().charAt(0).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold capitalize text-slate-900">{user?.name || "User"}</h2>
            <p className="truncate text-xs text-slate-500">{user?.email || "Household member"}</p>
          </div>
        </div>

        <div className="mx-4 mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs">
          <p className="flex justify-between gap-2">
            <span className="text-slate-600">You Owe</span>
            <span className="font-semibold tabular-nums text-rose-700">₹{Number(youOwe).toLocaleString("en-IN")}</span>
          </p>
          <p className="mt-1.5 flex justify-between gap-2">
            <span className="text-slate-600">You're Owed</span>
            <span className="font-semibold tabular-nums text-emerald-700">₹{Number(owedToYou).toLocaleString("en-IN")}</span>
          </p>
        </div>
      </div>

      <nav aria-label="Main navigation" className="flex w-full items-stretch justify-around lg:mt-4 lg:flex-1 lg:flex-col lg:justify-start">
        {links.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-6 lg:py-3 lg:text-sm ${
                isActive ? "bg-indigo-50 font-semibold text-indigo-700 lg:border-r-2 lg:border-indigo-600" : ""
              }`
            }
          >
            {icon}
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <button
        onClick={logout}
        aria-label="Log out"
        title="Log out"
        className="m-2 flex w-12 shrink-0 items-center justify-center rounded-lg text-rose-700 transition hover:bg-rose-50 lg:m-4 lg:w-auto lg:gap-2 lg:py-2"
      >
        <LogOut size={18} aria-hidden="true" />
        <span className="sr-only lg:not-sr-only">Logout</span>
      </button>
    </aside>
  );
};

export default Sidebar;
