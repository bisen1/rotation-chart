import React, { useState, useEffect, useMemo } from "react";

// ---- Design tokens ----
// Paper cream background, deep scrub-teal ink, brick-red vitals accent, amber secondary.
// Display: Spectral (serif, textbook/chart feel) | Data: IBM Plex Mono | UI: Inter

const FONT_IMPORT_URL =
  "https://fonts.googleapis.com/css2?family=Spectral:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600&display=swap";

const DEPARTMENTS = [
  "Medicine",
  "Surgery",
  "Pediatrics",
  "OB-GYN",
  "Orthopedics",
  "Psychiatry",
  "Dermatology",
  "ENT",
  "Ophthalmology",
  "Emergency",
  "Radiology",
  "Anesthesia",
  "Community Medicine",
];

const DEPT_COLORS = {
  Medicine: "#14524A",
  Surgery: "#B23A2E",
  Pediatrics: "#C08A2E",
  "OB-GYN": "#6B4A8A",
  Orthopedics: "#3D6B8A",
  Psychiatry: "#7A5A3A",
  Dermatology: "#A65B8A",
  ENT: "#4A7A5A",
  Ophthalmology: "#2E6B7A",
  Emergency: "#8A2E2E",
  Radiology: "#5A5A8A",
  Anesthesia: "#6A6A4A",
  "Community Medicine": "#3A7A5A",
};

function deptColor(d) {
  return DEPT_COLORS[d] || "#5A5A5A";
}

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function fmtDate(iso) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// ---- Storage helpers (browser localStorage — data stays on this device) ----
async function loadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}
async function saveJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error("storage save failed", key, e);
  }
}

export default function RotationChart() {
  const [loaded, setLoaded] = useState(false);
  const [profile, setProfile] = useState(null); // { name }
  const [nameInput, setNameInput] = useState("");
  const [cases, setCases] = useState([]);
  const [rotations, setRotations] = useState([]);
  const [tab, setTab] = useState("dashboard");
  const [deptFilter, setDeptFilter] = useState("All");
  const [query, setQuery] = useState("");

  // Case form state
  const [cForm, setCForm] = useState({
    date: todayISO(),
    department: DEPARTMENTS[0],
    title: "",
    notes: "",
  });

  // Rotation form state
  const [rForm, setRForm] = useState({
    department: DEPARTMENTS[0],
    start: todayISO(),
    end: "",
  });

  useEffect(() => {
    const font = document.createElement("link");
    font.rel = "stylesheet";
    font.href = FONT_IMPORT_URL;
    document.head.appendChild(font);

    (async () => {
      const p = await loadJSON("profile", null);
      const c = await loadJSON("cases", []);
      const r = await loadJSON("rotations", []);
      setProfile(p);
      setCases(c);
      setRotations(r);
      setLoaded(true);
    })();
  }, []);

  const saveName = async () => {
    if (!nameInput.trim()) return;
    const p = { name: nameInput.trim() };
    setProfile(p);
    await saveJSON("profile", p);
  };

  const addCase = async () => {
    if (!cForm.title.trim()) return;
    const entry = { id: uid(), ...cForm };
    const next = [entry, ...cases];
    setCases(next);
    await saveJSON("cases", next);
    setCForm({ date: todayISO(), department: cForm.department, title: "", notes: "" });
  };

  const deleteCase = async (id) => {
    const next = cases.filter((c) => c.id !== id);
    setCases(next);
    await saveJSON("cases", next);
  };

  const addRotation = async () => {
    const entry = { id: uid(), ...rForm };
    const next = [entry, ...rotations].sort((a, b) => (a.start < b.start ? 1 : -1));
    setRotations(next);
    await saveJSON("rotations", next);
    setRForm({ department: rForm.department, start: todayISO(), end: "" });
  };

  const deleteRotation = async (id) => {
    const next = rotations.filter((r) => r.id !== id);
    setRotations(next);
    await saveJSON("rotations", next);
  };

  const deptCounts = useMemo(() => {
    const counts = {};
    cases.forEach((c) => {
      counts[c.department] = (counts[c.department] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [cases]);

  const maxCount = deptCounts.length ? deptCounts[0][1] : 1;

  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const matchesDept = deptFilter === "All" || c.department === deptFilter;
      const matchesQuery =
        query.trim() === "" ||
        c.title.toLowerCase().includes(query.toLowerCase()) ||
        c.notes.toLowerCase().includes(query.toLowerCase());
      return matchesDept && matchesQuery;
    });
  }, [cases, deptFilter, query]);

  if (!loaded) {
    return (
      <div style={styles.loadingScreen}>
        <div style={styles.loadingText}>loading chart…</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div style={styles.onboardWrap}>
        <style>{globalCSS}</style>
        <div style={styles.onboardCard}>
          <div style={styles.stampNumber}>№ 001</div>
          <h1 style={styles.onboardTitle}>Rotation Chart</h1>
          <p style={styles.onboardSub}>
            A running record of your clinical rotations and case exposure — kept the way a
            chart is kept: dated, tabbed, and yours.
          </p>
          <label style={styles.label}>Your name, for the chart cover</label>
          <input
            style={styles.input}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="e.g. Ananya Rao"
            onKeyDown={(e) => e.key === "Enter" && saveName()}
          />
          <button style={styles.primaryBtn} onClick={saveName}>
            Open my chart
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.app}>
      <style>{globalCSS}</style>

      {/* Header — chart spine */}
      <header style={styles.header}>
        <div>
          <div style={styles.headerEyebrow}>PATIENT-EXPERIENCE LOG</div>
          <h1 style={styles.headerTitle}>{profile.name}'s Chart</h1>
        </div>
        <div style={styles.headerStats}>
          <div style={styles.headerStatBlock}>
            <div style={styles.headerStatNum}>{cases.length}</div>
            <div style={styles.headerStatLabel}>cases logged</div>
          </div>
          <div style={styles.headerStatBlock}>
            <div style={styles.headerStatNum}>{rotations.length}</div>
            <div style={styles.headerStatLabel}>rotations</div>
          </div>
        </div>
      </header>

      {/* Tabs — like chart dividers */}
      <nav style={styles.tabs}>
        {[
          { key: "dashboard", label: "Overview" },
          { key: "cases", label: "Case Log" },
          { key: "rotations", label: "Rotations" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              ...styles.tabBtn,
              ...(tab === t.key ? styles.tabBtnActive : {}),
            }}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main style={styles.main}>
        {tab === "dashboard" && (
          <div style={styles.grid}>
            <section style={styles.panel}>
              <h2 style={styles.panelTitle}>Case distribution</h2>
              {deptCounts.length === 0 ? (
                <EmptyState text="No cases logged yet. Add your first case in the Case Log tab." />
              ) : (
                <div style={styles.barList}>
                  {deptCounts.map(([dept, count]) => (
                    <div key={dept} style={styles.barRow}>
                      <div style={styles.barLabel}>{dept}</div>
                      <div style={styles.barTrack}>
                        <div
                          style={{
                            ...styles.barFill,
                            width: `${(count / maxCount) * 100}%`,
                            background: deptColor(dept),
                          }}
                        />
                      </div>
                      <div style={styles.barCount}>{count}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section style={styles.panel}>
              <h2 style={styles.panelTitle}>Current rotation</h2>
              {rotations.length === 0 ? (
                <EmptyState text="No rotation set. Add one in the Rotations tab." />
              ) : (
                <CurrentRotation rotations={rotations} />
              )}
              <h2 style={{ ...styles.panelTitle, marginTop: 28 }}>Recent entries</h2>
              {cases.slice(0, 5).length === 0 ? (
                <EmptyState text="Nothing logged yet." />
              ) : (
                <div style={styles.recentList}>
                  {cases.slice(0, 5).map((c) => (
                    <div key={c.id} style={styles.recentRow}>
                      <div
                        style={{ ...styles.deptDot, background: deptColor(c.department) }}
                      />
                      <div style={styles.recentText}>
                        <div style={styles.recentTitle}>{c.title}</div>
                        <div style={styles.recentMeta}>
                          {c.department} · {fmtDate(c.date)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {tab === "cases" && (
          <div style={styles.grid}>
            <section style={styles.panel}>
              <h2 style={styles.panelTitle}>Log a case</h2>
              <label style={styles.label}>Date</label>
              <input
                type="date"
                style={styles.input}
                value={cForm.date}
                onChange={(e) => setCForm({ ...cForm, date: e.target.value })}
              />
              <label style={styles.label}>Department</label>
              <select
                style={styles.input}
                value={cForm.department}
                onChange={(e) => setCForm({ ...cForm, department: e.target.value })}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <label style={styles.label}>Case / procedure summary</label>
              <input
                style={styles.input}
                placeholder="e.g. Appendectomy, 34F, uncomplicated"
                value={cForm.title}
                onChange={(e) => setCForm({ ...cForm, title: e.target.value })}
              />
              <label style={styles.label}>Notes (learning points — no patient identifiers)</label>
              <textarea
                style={{ ...styles.input, minHeight: 90, resize: "vertical" }}
                placeholder="Presentation, differentials considered, what you learned…"
                value={cForm.notes}
                onChange={(e) => setCForm({ ...cForm, notes: e.target.value })}
              />
              <div style={styles.privacyNote}>
                Keep entries de-identified — summarize the case, not the person.
              </div>
              <button style={styles.primaryBtn} onClick={addCase}>
                Add to chart
              </button>
            </section>

            <section style={styles.panel}>
              <div style={styles.filterRow}>
                <select
                  style={{ ...styles.input, marginBottom: 0, flex: "0 0 160px" }}
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                >
                  <option value="All">All departments</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  style={{ ...styles.input, marginBottom: 0, flex: 1 }}
                  placeholder="Search cases…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <h2 style={{ ...styles.panelTitle, marginTop: 20 }}>
                Entries ({filteredCases.length})
              </h2>
              {filteredCases.length === 0 ? (
                <EmptyState text="No matching entries." />
              ) : (
                <div style={styles.caseList}>
                  {filteredCases.map((c, i) => (
                    <div key={c.id} style={styles.caseCard}>
                      <div style={styles.caseCardTop}>
                        <div style={styles.caseIndex}>
                          № {String(cases.length - cases.findIndex((x) => x.id === c.id)).padStart(3, "0")}
                        </div>
                        <div
                          style={{
                            ...styles.caseDeptTag,
                            background: deptColor(c.department) + "22",
                            color: deptColor(c.department),
                          }}
                        >
                          {c.department}
                        </div>
                      </div>
                      <div style={styles.caseTitle}>{c.title}</div>
                      {c.notes && <div style={styles.caseNotes}>{c.notes}</div>}
                      <div style={styles.caseFooter}>
                        <span style={styles.caseDate}>{fmtDate(c.date)}</span>
                        <button style={styles.deleteLink} onClick={() => deleteCase(c.id)}>
                          remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {tab === "rotations" && (
          <div style={styles.grid}>
            <section style={styles.panel}>
              <h2 style={styles.panelTitle}>Add a rotation</h2>
              <label style={styles.label}>Department</label>
              <select
                style={styles.input}
                value={rForm.department}
                onChange={(e) => setRForm({ ...rForm, department: e.target.value })}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <label style={styles.label}>Start date</label>
              <input
                type="date"
                style={styles.input}
                value={rForm.start}
                onChange={(e) => setRForm({ ...rForm, start: e.target.value })}
              />
              <label style={styles.label}>End date (leave blank if ongoing)</label>
              <input
                type="date"
                style={styles.input}
                value={rForm.end}
                onChange={(e) => setRForm({ ...rForm, end: e.target.value })}
              />
              <button style={styles.primaryBtn} onClick={addRotation}>
                Add rotation
              </button>
            </section>

            <section style={styles.panel}>
              <h2 style={styles.panelTitle}>Roster timeline</h2>
              {rotations.length === 0 ? (
                <EmptyState text="No rotations added yet." />
              ) : (
                <div style={styles.timeline}>
                  {rotations.map((r) => (
                    <div key={r.id} style={styles.timelineRow}>
                      <div
                        style={{ ...styles.timelineBar, background: deptColor(r.department) }}
                      />
                      <div style={styles.timelineText}>
                        <div style={styles.timelineDept}>{r.department}</div>
                        <div style={styles.timelineDates}>
                          {fmtDate(r.start)} — {r.end ? fmtDate(r.end) : "ongoing"}
                        </div>
                      </div>
                      <button style={styles.deleteLink} onClick={() => deleteRotation(r.id)}>
                        remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <footer style={styles.footer}>kept privately on this device · not medical advice</footer>
    </div>
  );
}

function CurrentRotation({ rotations }) {
  const today = todayISO();
  const current =
    rotations.find((r) => r.start <= today && (!r.end || r.end >= today)) || rotations[0];
  if (!current) return null;
  return (
    <div style={styles.currentCard}>
      <div style={{ ...styles.currentDot, background: deptColor(current.department) }} />
      <div>
        <div style={styles.currentDept}>{current.department}</div>
        <div style={styles.currentDates}>
          Since {fmtDate(current.start)}
          {current.end ? ` · until ${fmtDate(current.end)}` : " · ongoing"}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ text }) {
  return <div style={styles.empty}>{text}</div>;
}

const globalCSS = `
  * { box-sizing: border-box; }
  ::selection { background: #B23A2E33; }
  input:focus, select:focus, textarea:focus, button:focus-visible {
    outline: 2px solid #14524A;
    outline-offset: 2px;
  }
  @media (prefers-reduced-motion: reduce) {
    * { transition: none !important; }
  }
`;

const styles = {
  loadingScreen: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#F6F3EC",
    fontFamily: "'IBM Plex Mono', monospace",
    color: "#14524A",
  },
  loadingText: { fontSize: 14, letterSpacing: "0.08em" },
  onboardWrap: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#F6F3EC",
    padding: 24,
    fontFamily: "'Inter', sans-serif",
  },
  onboardCard: {
    maxWidth: 420,
    width: "100%",
    background: "#FFFEFB",
    border: "1px solid #E3DED2",
    borderRadius: 4,
    padding: "36px 32px",
    boxShadow: "0 1px 3px rgba(28,43,46,0.06)",
  },
  stampNumber: {
    fontFamily: "'IBM Plex Mono', monospace",
    fontSize: 11,
    letterSpacing: "0.12em",
    color: "#B23A2E",
    marginBottom: 8,
  },
  onboardTitle: {
    fontFamily: "'Spectral', serif",
    fontWeight: 600,
    fontSize: 30,
    color: "#1C2B2E",
    margin: "0 0 10px 0",
  },
  onboardSub: {
    fontFamily: "'Inter', sans-serif",
    fontSize: 14.5,
    lineHeight: 1.5,
    color: "#4A5555",
    margin: "0 0 24px 0",
  },
  label: {
    display: "block",
    fontFamily: "'IBM Plex Mono', monospace",
    fontSize: 11,
    letterSpacing: "0.05em",
    textTransform: "uppercase",
    color: "#6B7A78",
    marginBottom: 6,
    marginTop: 14,
  },
  input: {
    width: "100%",
    fontFamily: "'Inter', sans-serif",
    fontSize: 14.5,
    padding: "10px 12px",
    border: "1px solid #D9D3C4",
    borderRadius: 3,
    background: "#FFFEFB",
    color: "#1C2B2E",
    marginBottom: 4,
  },
  primaryBtn: {
    marginTop: 20,
    width: "100%",
    background: "#14524A",
    color: "#F6F3EC",
    border: "none",
    borderRadius: 3,
    padding: "12px 16px",
    fontFamily: "'Inter', sans-serif",
    fontWeight: 600,
    fontSize: 14.5,
    cursor: "pointer",
  },
  app: {
    minHeight: "100vh",
    background: "#F6F3EC",
    fontFamily: "'Inter', sans-serif",
    color: "#1C2B2E",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
    padding: "28px 28px 20px 28px",
    borderBottom: "2px solid #1C2B2E",
    flexWrap: "wrap",
    gap: 16,
  },
  headerEyebrow: {
    fontFamily: "'IBM Plex Mono', monospace",
    fontSize: 11,
    letterSpacing: "0.14em",
    color: "#B23A2E",
    marginBottom: 6,
  },
  headerTitle: {
    fontFamily: "'Spectral', serif",
    fontWeight: 600,
    fontSize: 28,
    margin: 0,
    color: "#1C2B2E",
  },
  headerStats: { display: "flex", gap: 24 },
  headerStatBlock: { textAlign: "right" },
  headerStatNum: {
    fontFamily: "'IBM Plex Mono', monospace",
    fontWeight: 600,
    fontSize: 24,
    color: "#14524A",
  },
  headerStatLabel: {
    fontFamily: "'IBM Plex Mono', monospace",
    fontSize: 10.5,
    color: "#6B7A78",
    letterSpacing: "0.04em",
  },
  tabs: {
    display: "flex",
    gap: 4,
    padding: "0 28px",
    borderBottom: "1px solid #DDD7C8",
    background: "#EFEADB",
  },
  tabBtn: {
    padding: "12px 18px",
    background: "transparent",
    border: "none",
    borderBottom: "3px solid transparent",
    fontFamily: "'IBM Plex Mono', monospace",
    fontSize: 13,
    letterSpacing: "0.02em",
    color: "#6B7A78",
    cursor: "pointer",
    marginBottom: -1,
  },
  tabBtnActive: {
    color: "#1C2B2E",
    borderBottom: "3px solid #B23A2E",
    fontWeight: 600,
  },
  main: { padding: "28px", maxWidth: 1000, margin: "0 auto" },
  grid: {
    display: "grid",
    gridTemplateColumns: "minmax(280px, 1fr) minmax(280px, 1.3fr)",
    gap: 24,
  },
  panel: {
    background: "#FFFEFB",
    border: "1px solid #E3DED2",
    borderRadius: 4,
    padding: 24,
  },
  panelTitle: {
    fontFamily: "'Spectral', serif",
    fontWeight: 600,
    fontSize: 18,
    margin: "0 0 16px 0",
    color: "#1C2B2E",
  },
  barList: { display: "flex", flexDirection: "column", gap: 10 },
  barRow: { display: "flex", alignItems: "center", gap: 10 },
  barLabel: {
    width: 110,
    fontSize: 12.5,
    color: "#4A5555",
    flexShrink: 0,
  },
  barTrack: {
    flex: 1,
    height: 10,
    background: "#EFEADB",
    borderRadius: 2,
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 2 },
  barCount: {
    width: 22,
    textAlign: "right",
    fontFamily: "'IBM Plex Mono', monospace",
    fontSize: 12.5,
    color: "#1C2B2E",
  },
  currentCard: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    background: "#F6F3EC",
    border: "1px solid #E3DED2",
    borderRadius: 3,
    padding: "14px 16px",
  },
  currentDot: { width: 10, height: 10, borderRadius: "50%", flexShrink: 0 },
  currentDept: { fontWeight: 600, fontSize: 15 },
  currentDates: { fontSize: 12.5, color: "#6B7A78", marginTop: 2 },
  recentList: { display: "flex", flexDirection: "column", gap: 12 },
  recentRow: { display: "flex", alignItems: "flex-start", gap: 10 },
  deptDot: { width: 8, height: 8, borderRadius: "50%", marginTop: 6, flexShrink: 0 },
  recentText: { flex: 1 },
  recentTitle: { fontSize: 13.5, fontWeight: 500 },
  recentMeta: { fontSize: 11.5, color: "#6B7A78", marginTop: 2 },
  empty: {
    fontSize: 13.5,
    color: "#8A9290",
    fontStyle: "italic",
    padding: "12px 0",
  },
  privacyNote: {
    fontSize: 11.5,
    color: "#8A6A2E",
    background: "#F5EAD2",
    padding: "8px 10px",
    borderRadius: 3,
    marginTop: 10,
  },
  filterRow: { display: "flex", gap: 10 },
  caseList: { display: "flex", flexDirection: "column", gap: 12, marginTop: 8 },
  caseCard: {
    border: "1px solid #E3DED2",
    borderRadius: 3,
    padding: "14px 16px",
    background: "#FFFEFB",
  },
  caseCardTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  caseIndex: {
    fontFamily: "'IBM Plex Mono', monospace",
    fontSize: 11,
    color: "#8A9290",
  },
  caseDeptTag: {
    fontSize: 11,
    fontWeight: 600,
    padding: "3px 8px",
    borderRadius: 10,
  },
  caseTitle: { fontSize: 14.5, fontWeight: 600, marginBottom: 4 },
  caseNotes: { fontSize: 13, color: "#4A5555", lineHeight: 1.5, marginBottom: 8 },
  caseFooter: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderTop: "1px solid #EFEADB",
    paddingTop: 8,
  },
  caseDate: { fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: "#6B7A78" },
  deleteLink: {
    background: "none",
    border: "none",
    color: "#B23A2E",
    fontSize: 11.5,
    cursor: "pointer",
    padding: 0,
  },
  timeline: { display: "flex", flexDirection: "column", gap: 10 },
  timelineRow: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "10px 12px",
    border: "1px solid #E3DED2",
    borderRadius: 3,
  },
  timelineBar: { width: 6, height: 32, borderRadius: 2, flexShrink: 0 },
  timelineText: { flex: 1 },
  timelineDept: { fontWeight: 600, fontSize: 14 },
  timelineDates: {
    fontFamily: "'IBM Plex Mono', monospace",
    fontSize: 11.5,
    color: "#6B7A78",
    marginTop: 2,
  },
  footer: {
    textAlign: "center",
    fontFamily: "'IBM Plex Mono', monospace",
    fontSize: 11,
    color: "#8A9290",
    padding: "20px",
  },
};
