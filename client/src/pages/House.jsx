import { useState, useEffect, useContext } from "react";
import { getHouse, createHouse, joinHouse, leaveHouse } from "../api";
import { AuthContext } from "../context/AuthContext";
import { House as HouseIcon, KeyRound, MapPin, UserRound, Users } from "lucide-react";

export default function House() {
  const { user, setUser } = useContext(AuthContext);
  const [house, setHouse] = useState(null);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    setLoading(true);
    getHouse()
      .then((response) => {
        setHouse(response);
        setUser((previous) => previous ? { ...previous, house: response } : previous);
        setError(null);
      })
      .catch((err) => {
        if (err.response && err.response.status === 404) {
          setHouse(null);
          setUser((previous) => previous ? { ...previous, house: null } : previous);
          setError(null);
        } else {
          setError(err.message || "Failed to fetch house data");
        }
      })
      .finally(() => setLoading(false));
  }, [setUser]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setActionError("");
    setActionLoading(true);
    try {
      const response = await createHouse({ name, address, description });
      setHouse(response);
      setUser((previous) => previous ? { ...previous, house: response } : previous);
      setError(null);
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to create house.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setActionError("");
    setActionLoading(true);
    try {
      const response = await joinHouse(inviteCode);
      setHouse(response);
      setUser((previous) => previous ? { ...previous, house: response } : previous);
      setError(null);
    } catch (err) {
      setActionError(err.response?.data?.message || "Invalid invite code or failed to join.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeaveHouse = async () => {
    if (!house?._id || actionLoading) return;
    if (!window.confirm("Are you sure you want to leave this house?")) return;

    setActionError("");
    setActionLoading(true);
    try {
      await leaveHouse(house._id);
      setHouse(null);
      setUser((previous) => previous ? { ...previous, house: null } : previous);
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to leave house.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center gap-3 text-sm text-slate-500">
        <span className="size-6 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
        Loading house details...
      </div>
    );
  }

  if (error) {
    return (
      <div className="m-4 rounded-lg border border-rose-200 bg-white px-5 py-4 text-rose-800 sm:m-6">
        <h3 className="font-semibold">Could not load house details</h3>
        <p>{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-3 rounded-md bg-rose-700 px-3 py-2 text-sm font-medium text-white hover:bg-rose-800"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5 p-4 sm:p-6 lg:p-8">
      {house ? (
        <>
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 items-start gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-700">
                  <HouseIcon size={23} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-xl font-semibold text-slate-900">{house.name}</h2>
                  {house.address && <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><MapPin size={15} aria-hidden="true" />{house.address}</p>}
                  {house.description && <p className="mt-2 max-w-2xl text-sm text-slate-500">{house.description}</p>}
                </div>
              </div>
              <button
                onClick={handleLeaveHouse}
                disabled={actionLoading}
                className="w-fit rounded-md border border-rose-200 px-3 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60"
              >
                {actionLoading ? "Leaving..." : "Leave House"}
              </button>
            </div>
            {house.inviteCode && (
              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-sm">
                <KeyRound size={15} className="text-slate-500" aria-hidden="true" />
                <span className="text-slate-500">Invite code</span>
                <code className="rounded bg-slate-100 px-2 py-1 font-mono font-semibold tracking-wide text-slate-800">{house.inviteCode}</code>
              </div>
            )}
            {actionError && <p role="alert" className="mt-4 text-sm text-rose-700">{actionError}</p>}
          </section>

          <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm" aria-labelledby="house-members-title">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 id="house-members-title" className="text-base font-semibold text-slate-900">Members ({house.members?.length || 0})</h2>
              <Users size={18} className="text-slate-500" aria-hidden="true" />
            </div>
            <div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(130px,1fr)_minmax(120px,1fr)] gap-4 bg-slate-50 px-5 py-3 text-xs font-medium uppercase text-slate-500 sm:grid">
              <span>Member</span><span>Role</span><span>Status</span>
            </div>
            {house.members?.length ? house.members.map((member) => {
              const isOwner = String(house.owner?._id || house.owner) === String(member._id);
              return (
                <div key={member._id} className="grid grid-cols-1 gap-2 border-b border-slate-100 px-5 py-4 last:border-b-0 sm:grid-cols-[minmax(0,1.5fr)_minmax(130px,1fr)_minmax(120px,1fr)] sm:items-center sm:gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600"><UserRound size={17} aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{member.name || "House member"}{String(member._id) === String(user?._id) ? " (You)" : ""}</p>
                      {member.email && <p className="truncate text-xs text-slate-500">{member.email}</p>}
                    </div>
                  </div>
                  <span className="pl-12 text-xs text-slate-600 sm:pl-0">{isOwner ? "Owner" : "Member"}</span>
                  <span className="pl-12 text-xs text-emerald-700 sm:pl-0">Active member</span>
                </div>
              );
            }) : (
              <p className="px-5 py-8 text-center text-sm text-slate-500">No members to display.</p>
            )}
          </section>
        </>
      ) : (
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-5 md:grid-cols-2">
          <form
            onSubmit={handleCreate}
            className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="mb-5 flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-lg bg-indigo-50 text-indigo-700"><HouseIcon size={20} aria-hidden="true" /></span>
              <div><h2 className="font-semibold text-slate-900">Create a house</h2><p className="text-xs text-slate-500">Start a shared household space.</p></div>
            </div>
            <input
              aria-label="House name"
              placeholder="House name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <input
              aria-label="Address"
              placeholder="Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
            <input
              aria-label="Description (optional)"
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <button disabled={actionLoading} className="w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60">{actionLoading ? "Creating..." : "Create House"}</button>
          </form>

          <form
            onSubmit={handleJoin}
            className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="mb-5 flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><KeyRound size={20} aria-hidden="true" /></span>
              <div><h2 className="font-semibold text-slate-900">Join a house</h2><p className="text-xs text-slate-500">Enter the invite code you received.</p></div>
            </div>
            <input
              aria-label="Invite code"
              placeholder="Enter invite code"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              autoCapitalize="characters"
              maxLength={6}
              required
            />
            <button disabled={actionLoading} className="w-full rounded-md border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60">{actionLoading ? "Joining..." : "Join House"}</button>
          </form>
          {actionError && <p role="alert" className="md:col-span-2 text-sm text-rose-700">{actionError}</p>}
        </div>
      )}
    </div>
  );
}
  