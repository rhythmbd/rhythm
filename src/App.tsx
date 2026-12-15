import { useCallback, useEffect, useMemo, useState } from "react";
import { Fragment } from "react";
import type { FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  Activity,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Droplet,
  Filter,
  LoaderCircle,
  LogOut,
  MessageCircle,
  PencilLine,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { fetchDonors, updateDonor } from "./lib/donors";
import type { DonorFilters, DonorRow, DonorUpdate } from "./lib/donors";
import { bangladeshDialDigits, localTodayISO } from "./lib/donor-utils";
import { hasSupabaseConfig, supabase } from "./lib/supabase";
import { isAllowedAdminEmail } from "./lib/admin-access";


const PAGE_SIZE = 10;
const BLOOD_GROUPS = ["A+", "A-", "AB+", "AB-", "B+", "B-", "O+", "O-"];

const EMPTY_FILTERS: DonorFilters = {
  phone: "",
  bloodGroup: "",
  category: "",
  minimumDonationCount: "",
  lastDonationFrom: "",
  lastDonationTo: "",
  callDateFrom: "",
  callDateTo: "",
  fourMonthsComplete: false,
};

 function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-BD").format(value);
}

function displayValue(value: string | null | undefined): string {
  return value === null || value === undefined || value === "" ? "—" : value;
}

function LoginScreen({ rejected }: { rejected: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const normalizedEmail = email.trim().toLowerCase();
    if (!isAllowedAdminEmail(normalizedEmail)) {
      setError("This email is not on the authorized admin list.");
      return;
    }
    if (!hasSupabaseConfig) {
      setError("The browser-safe Supabase key is not configured for this app yet.");
      return;
    }

    setBusy(true);
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    setBusy(false);
    if (authError) {
      setError(authError.message);
      return;
    }
    if (!data.session || !isAllowedAdminEmail(data.session.user.email)) {
      await supabase.auth.signOut();
      setError("Only the two approved admin accounts may use this system.");
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card" aria-labelledby="login-title">
        <div className="brand-lockup brand-lockup--login">
          <span className="brand-mark"><Droplet size={21} fill="currentColor" strokeWidth={1.6} /></span>
          <span className="brand-copy"><strong>Rhythm Donor Care</strong><small>Donor Desk</small></span>
        </div>
        <div className="login-eyebrow"><ShieldCheck size={15} /> PRIVATE ADMIN ACCESS</div>
        <h1 id="login-title">Sign in to your donor desk</h1>
        <p className="login-intro">This workspace is restricted to the two approved administrators.</p>
        {rejected && <div className="notice notice--warning" role="alert">That account is not authorized for this workspace.</div>}
        {error && <div className="notice notice--error" role="alert">{error}</div>}
        {!hasSupabaseConfig && <div className="notice notice--warning" role="status">Supabase is not fully configured for the browser build.</div>}
        <form className="login-form" onSubmit={submit}>
          <label className="field-label" htmlFor="admin-email">Admin email</label>
          <input
            id="admin-email"
            className="control"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
            required
          />
          <label className="field-label" htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            className="control"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <button className="button button--primary login-submit" type="submit" disabled={busy || !hasSupabaseConfig}>
            {busy ? <LoaderCircle className="spin" size={17} /> : <ShieldCheck size={17} />}
            {busy ? "Signing in…" : "Sign in securely"}
          </button>
        </form>
        <div className="login-footnote"><span className="status-dot" /> Supabase Auth · admin allowlist · database-enforced access</div>
      </section>
      <div className="login-side-note"><Droplet size={18} /> A calm, fast workspace for donor care.</div>
    </main>
  );
}

interface EditDraft {
  donationCount: string;
  lastDonationDate: string;
  address: string;
  category: string;
  note: string;
}

function draftFromDonor(donor: DonorRow): EditDraft {
  return {
    donationCount: donor.donation_count_raw,
    lastDonationDate: donor.last_donation_date ?? "",
    address: donor.address,
    category: donor.category,
    note: donor.note,
  };
}

function DonorEditor({ donor, onClose, onSaved }: { donor: DonorRow; onClose: () => void; onSaved: (message: string) => void }) {
  const initial = useMemo(() => draftFromDonor(donor), [donor]);
  const [draft, setDraft] = useState<EditDraft>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function setField(field: keyof EditDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function makeFullUpdate(): DonorUpdate {
    const update: DonorUpdate = {};
    if (draft.donationCount !== initial.donationCount) {
      const countText = draft.donationCount.trim();
      if (countText && !/^\d+$/.test(countText)) {
        throw new Error("Donation count must be a whole number or left blank.");
      }
      const count = countText ? Number(countText) : null;
      if (count !== null && (!Number.isSafeInteger(count) || count > 2147483647)) {
        throw new Error("Donation count is outside the supported range.");
      }
      update.donation_count = count;
      update.donation_count_raw = draft.donationCount;
    }
    if (draft.lastDonationDate !== initial.lastDonationDate) {
      update.last_donation_date = draft.lastDonationDate || null;
      update.last_donation_date_raw = draft.lastDonationDate;
    }
    if (draft.address !== initial.address) update.address = draft.address;
    if (draft.category !== initial.category) update.category = draft.category;
    if (draft.note !== initial.note) update.note = draft.note;

    const callDate = localTodayISO();
    update.call_date = callDate;
    update.call_date_raw = callDate;
    return update;
  }

  async function save(noteOnly: boolean) {
    setError("");
    let update: DonorUpdate;
    try {
      update = noteOnly ? { note: draft.note } : makeFullUpdate();
    } catch (cause) {
      setError(messageFrom(cause));
      return;
    }
    setBusy(true);
    try {
      await updateDonor(donor.id, update);
      onSaved(noteOnly ? "Note saved. Call date was left unchanged." : "Donor details saved and call date updated.");
    } catch (cause) {
      setError(messageFrom(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <tr className="editor-row">
      <td colSpan={9}>
        <section className="editor-panel" aria-label={`Edit donor ${donor.donor_name}`}>
          <div className="editor-heading">
            <div><span className="editor-kicker"><PencilLine size={14} /> EDIT DONOR</span><h3>{displayValue(donor.donor_name)}</h3></div>
            <button className="icon-button" onClick={onClose} type="button" aria-label="Close editor"><X size={18} /></button>
          </div>
          <div className="editor-fields">
            <label><span>Donation count</span><input className="control" type="text" inputMode="numeric" value={draft.donationCount} onChange={(event) => setField("donationCount", event.target.value)} /></label>
            <label><span>Last donation date</span><input className="control" type="date" value={draft.lastDonationDate} onChange={(event) => setField("lastDonationDate", event.target.value)} />
              {!donor.last_donation_date && donor.last_donation_date_raw && <small className="raw-hint">Imported source value: {donor.last_donation_date_raw}</small>}
            </label>
            <label><span>Category</span><input className="control" value={draft.category} onChange={(event) => setField("category", event.target.value)} /></label>
            <label className="editor-field--wide"><span>Address</span><input className="control" value={draft.address} onChange={(event) => setField("address", event.target.value)} /></label>
            <label className="editor-field--wide"><span>Note</span><textarea className="control control--textarea" rows={3} value={draft.note} onChange={(event) => setField("note", event.target.value)} /></label>
          </div>
          {error && <div className="notice notice--error editor-error" role="alert">{error}</div>}
          <div className="editor-actions">
            <span className="editor-call-note"><Clock3 size={14} /> Full save logs today's call date; note-only save does not.</span>
            <div className="editor-buttons">
              <button className="button button--quiet" type="button" onClick={() => void save(true)} disabled={busy}>
                {busy ? <LoaderCircle className="spin" size={15} /> : null} Save note only
              </button>
              <button className="button button--primary" type="button" onClick={() => void save(false)} disabled={busy}>
                {busy ? <LoaderCircle className="spin" size={15} /> : <Check size={16} />} Save &amp; log call
              </button>
            </div>
          </div>
        </section>
      </td>
    </tr>
  );
}

function DonorDesk({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  const [draftFilters, setDraftFilters] = useState<DonorFilters>(EMPTY_FILTERS);
  const [filters, setFilters] = useState<DonorFilters>(EMPTY_FILTERS);
  const [rows, setRows] = useState<DonorRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setFilters(draftFilters);
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timeout);
  }, [draftFilters]);

  useEffect(() => {
    const controller = new AbortController();
    let current = true;
    setLoading(true);
    setError("");
    fetchDonors(filters, page, controller.signal)
      .then((result) => {
        if (!current) return;
        setRows(result.rows);
        setTotal(result.total);
      })
      .catch((cause: unknown) => {
        if (!current || (cause instanceof DOMException && cause.name === "AbortError")) return;
        setError(messageFrom(cause));
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
      controller.abort();
    };
  }, [filters, page, refreshKey]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
    setPageInput(String(Math.min(page, pageCount)));
  }, [page, pageCount]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const setFilter = useCallback(<K extends keyof DonorFilters>(field: K, value: DonorFilters[K]) => {
    setDraftFilters((current) => ({ ...current, [field]: value }));
  }, []);

  const clearFilters = useCallback(() => {
    setDraftFilters(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    setPage(1);
  }, []);

  function goToPage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const requested = Number.parseInt(pageInput, 10);
    if (Number.isFinite(requested)) setPage(Math.min(pageCount, Math.max(1, requested)));
  }

  function handleSaved(message: string) {
    setEditingId(null);
    setToast(message);
    setRefreshKey((value) => value + 1);
  }

  const hasFilters = Object.entries(filters).some(([key, value]) => key === "fourMonthsComplete" ? value : Boolean(value));
  const endRecord = total === 0 ? 0 : Math.min(page * PAGE_SIZE, total);
  const startRecord = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand-lockup" href={import.meta.env.BASE_URL} aria-label="Rhythm Donor Desk home">
          <span className="brand-mark"><Droplet size={21} fill="currentColor" strokeWidth={1.6} /></span>
          <span className="brand-copy"><strong>Rhythm Donor Care</strong><small>DONOR DESK</small></span>
        </a>
        <div className="topbar-right">
          <div className="secure-chip"><ShieldCheck size={14} /><span>Admin workspace</span></div>
          <span className="account-email">{session.user.email}</span>
          <button type="button" className="button button--outline button--logout" onClick={onSignOut}><LogOut size={15} /><span>Sign out</span></button>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="page-heading">
          <div>
            <div className="eyebrow"><Activity size={14} /> DONOR OPERATIONS</div>
            <h1>Donor directory</h1>
            <p>Search and manage donor records securely. Results are loaded from Supabase as you need them.</p>
          </div>
          <div className="dataset-pill"><Users size={17} /><strong>{formatNumber(total)}</strong><span>{hasFilters ? "matching donors" : "donors in directory"}</span></div>
        </section>

        <section className="filter-card" aria-label="Donor search and filters">
          <div className="filter-card-heading">
            <div className="filter-title"><span className="filter-icon"><Filter size={16} /></span><div><h2>Find donors</h2><p>Filters are applied to the database, not the full browser dataset.</p></div></div>
            {hasFilters && <button className="text-button" type="button" onClick={clearFilters}><RotateCcw size={14} /> Clear filters</button>}
          </div>
          <div className="search-field-wrap">
            <Search size={18} aria-hidden="true" />
            <input
              className="search-field"
              aria-label="Search phone number"
              placeholder="Search by phone number…"
              type="search"
              value={draftFilters.phone}
              onChange={(event) => setFilter("phone", event.target.value)}
            />
            {draftFilters.phone && <button className="search-clear" type="button" aria-label="Clear phone search" onClick={() => setFilter("phone", "")}><X size={16} /></button>}
          </div>
          <div className="filter-grid">
            <label className="filter-control"><span>Blood group</span><select className="control" value={draftFilters.bloodGroup} onChange={(event) => setFilter("bloodGroup", event.target.value)}><option value="">All groups</option>{BLOOD_GROUPS.map((group) => <option key={group} value={group}>{group}</option>)}</select></label>
            <label className="filter-control"><span>Category</span><input className="control" value={draftFilters.category} onChange={(event) => setFilter("category", event.target.value)} placeholder="Any category" /></label>
            <label className="filter-control"><span>Minimum donation count</span><input className="control" type="number" min="0" step="1" value={draftFilters.minimumDonationCount} onChange={(event) => setFilter("minimumDonationCount", event.target.value)} placeholder="Any" /></label>
            <label className="filter-control"><span>Last donation from</span><input className="control" type="date" value={draftFilters.lastDonationFrom} onChange={(event) => setFilter("lastDonationFrom", event.target.value)} /></label>
            <label className="filter-control"><span>Last donation to</span><input className="control" type="date" value={draftFilters.lastDonationTo} onChange={(event) => setFilter("lastDonationTo", event.target.value)} /></label>
            <label className="filter-control"><span>Call date from</span><input className="control" type="date" value={draftFilters.callDateFrom} onChange={(event) => setFilter("callDateFrom", event.target.value)} /></label>
            <label className="filter-control"><span>Call date to</span><input className="control" type="date" value={draftFilters.callDateTo} onChange={(event) => setFilter("callDateTo", event.target.value)} /></label>
          </div>
          <label className="eligibility-toggle">
            <input type="checkbox" checked={draftFilters.fourMonthsComplete} onChange={(event) => setFilter("fourMonthsComplete", event.target.checked)} />
            <span className="toggle-indicator"><Check size={12} /></span>
            <span className="eligibility-copy"><strong>4 months completed</strong><small>Last donation was at least four calendar months ago</small></span>
            <CalendarDays className="eligibility-icon" size={18} />
          </label>
        </section>

        <section className="results-card" aria-label="Donor search results" aria-busy={loading}>
          <div className="results-heading">
            <div><h2>Donor records</h2><p>{loading ? "Updating results…" : total === 0 ? "No records match the current filters" : `Showing ${formatNumber(startRecord)}–${formatNumber(endRecord)} of ${formatNumber(total)} matches`}</p></div>
            <div className="page-size-note"><span className="status-dot" /> 10 records per page</div>
          </div>
          {error && <div className="notice notice--error results-error" role="alert"><span>{error}</span><button type="button" className="button button--quiet" onClick={() => setRefreshKey((value) => value + 1)}>Retry</button></div>}
          <div className="table-scroll">
            <table className="donor-table">
              <thead><tr><th>Donor</th><th>Donations</th><th>Last donated</th><th>Phone</th><th>Address</th><th>Category</th><th>Call date</th><th>Note</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {loading && rows.length === 0 && <tr><td colSpan={9} className="table-state"><LoaderCircle className="spin" size={20} /> Loading donor records…</td></tr>}
                {!loading && !error && rows.length === 0 && <tr><td colSpan={9} className="table-state table-state--empty"><span className="empty-mark"><Search size={19} /></span><strong>No donors found</strong><span>Try another phone number or clear some filters.</span></td></tr>}
                {rows.map((donor) => {
                  const dial = bangladeshDialDigits(donor.phone_no);
                  return (
                    <Fragment key={`donor-${donor.id}`}>
                      <tr className="donor-row">
                        <td><div className="donor-name">{displayValue(donor.donor_name)}</div><span className="blood-badge"><Droplet size={12} fill="currentColor" /> {displayValue(donor.blood_group)}</span></td>
                        <td><span className="count-value">{displayValue(donor.donation_count_raw)}</span></td>
                        <td>{displayValue(donor.last_donation_date_raw)}</td>
                        <td><div className="phone-value">{displayValue(donor.phone_no)}</div>{dial && <div className="quick-links"><a href={`tel:+${dial}`} aria-label={`Call ${donor.donor_name}`}><Phone size={13} /> Call</a><a href={`https://wa.me/${dial}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${donor.donor_name}`}><MessageCircle size={13} /> WhatsApp</a></div>}</td>
                        <td className="cell-muted cell-wrap">{displayValue(donor.address)}</td>
                        <td>{displayValue(donor.category)}</td>
                        <td>{displayValue(donor.call_date_raw)}</td>
                        <td className="note-cell" title={donor.note}>{displayValue(donor.note)}</td>
                        <td><button className={`icon-button edit-button ${editingId === donor.id ? "is-active" : ""}`} type="button" aria-label={`Edit ${donor.donor_name}`} onClick={() => setEditingId(editingId === donor.id ? null : donor.id)}><PencilLine size={16} /></button></td>
                      </tr>
                      {editingId === donor.id && <DonorEditor key={`edit-${donor.id}`} donor={donor} onClose={() => setEditingId(null)} onSaved={handleSaved} />}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="pagination-bar">
            <span className="pagination-summary">{total === 0 ? "0 records" : `${formatNumber(startRecord)}–${formatNumber(endRecord)} of ${formatNumber(total)}`}</span>
            <div className="pagination-controls">
              <button className="icon-button page-arrow" type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1 || loading} aria-label="Previous page"><ChevronLeft size={18} /></button>
              <form className="page-jump" onSubmit={goToPage}><label htmlFor="page-number">Page</label><input id="page-number" className="control" type="number" min="1" max={pageCount} value={pageInput} onChange={(event) => setPageInput(event.target.value)} onFocus={(event) => event.currentTarget.select()} /><span>of {formatNumber(pageCount)}</span><button type="submit" className="sr-only">Go to page</button></form>
              <button className="icon-button page-arrow" type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))} disabled={page >= pageCount || loading} aria-label="Next page"><ChevronRight size={18} /></button>
            </div>
          </div>
        </section>
        {toast && <div className="toast" role="status"><span className="toast-icon"><Check size={15} /></span>{toast}</div>}
        <footer className="dashboard-footer"><span><ShieldCheck size={14} /> Protected by Supabase row-level security</span><span>Rhythm Donor Care · Private admin system</span></footer>
      </main>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [rejected, setRejected] = useState(false);

  useEffect(() => {
    let mounted = true;
    const acceptSession = (nextSession: Session | null) => {
      if (!mounted) return;
      if (nextSession && !isAllowedAdminEmail(nextSession.user.email)) {
        setRejected(true);
        setSession(null);
        void supabase.auth.signOut();
        return;
      }
      if (nextSession) setRejected(false);
      setSession(nextSession);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => acceptSession(nextSession));
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) setRejected(false);
      acceptSession(data.session);
      setAuthReady(true);
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null);
  }

  if (!authReady) {
    return <main className="auth-loading"><span className="brand-mark"><Droplet size={21} fill="currentColor" /></span><LoaderCircle className="spin" size={19} /><span>Checking secure session…</span></main>;
  }
  if (!session) return <LoginScreen rejected={rejected} />;
  if (!isAllowedAdminEmail(session.user.email)) return <LoginScreen rejected />;
  return <DonorDesk session={session} onSignOut={() => void signOut()} />;
}
