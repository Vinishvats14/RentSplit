import { Home } from "lucide-react";

export default function AuthShell({ children }) {
  return (
    <main className="min-h-screen bg-[#f4f6f1] text-[#17231f] lg:grid lg:grid-cols-[1.05fr_.95fr]">
      <aside
        className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#173f36] px-12 py-10 text-white lg:flex xl:px-20"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)",
          backgroundSize: "42px 42px",
        }}
      >
        <div className="relative flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-[#c4ec77] text-[#173f36]">
            <Home size={21} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="text-xl font-semibold">RentSplit</span>
        </div>

        <div className="relative max-w-xl py-16">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-[#c4ec77]">
            Shared home, clear books
          </p>
          <h1 className="max-w-lg text-5xl font-semibold leading-[1.08]">
            Make room for living, not money confusion.
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-white/75">
            Rent, utilities, groceries: keep the household numbers in one calm place.
          </p>
          <div className="mt-12 flex items-center gap-3 border-t border-white/20 pt-5 text-sm text-white/70">
            <span className="size-2 rounded-full bg-[#c4ec77]" />
            For the people you share a roof with
          </div>
        </div>

        <p className="relative text-xs text-white/50">RentSplit · Household expenses</p>
      </aside>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-14">
        <div className="w-full max-w-[420px]">
          <div className="mb-12 flex items-center gap-3 lg:hidden">
            <span className="grid size-10 place-items-center rounded-lg bg-[#173f36] text-[#c4ec77]">
              <Home size={21} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span className="text-xl font-semibold">RentSplit</span>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}