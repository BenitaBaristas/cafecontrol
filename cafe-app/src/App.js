import { useState, useEffect } from "react";

const SECTIONS = [
  {
    id: "stock", icon: "◈", title: "Stock & Mise en Place",
    badge: "ALL STAFF", badgeColor: "#2D6A4F",
    items: [
      { id: "s1", text: "Fridge stocked — smoothie packs replenished", note: "If less than 1 box remaining, notify manager immediately" },
      { id: "s2", text: "Ice in all containers", note: null },
      { id: "s3", text: "Cups restocked (all sizes)", note: null },
      { id: "s4", text: "Tubs clean and in place", note: null },
      { id: "s5", text: "Refill complete at all points", note: null },
    ],
  },
  {
    id: "sugar", icon: "◇", title: "Sugar Station & Counter",
    badge: "ALL STAFF", badgeColor: "#C8872A",
    items: [
      { id: "su1", text: "White sugar, brown sugar and sweetener refilled", note: null },
      { id: "su2", text: "Stirrers and napkins restocked", note: null },
      { id: "su3", text: "Counter / table clean and free of residue", note: null },
      { id: "su4", text: "Lids, sleeves and straws fully stocked", note: null },
      { id: "su5", text: "Sugar station containers clean inside and out", note: "Wipe with damp cloth if sugar residue present" },
    ],
  },
  {
    id: "drinks", icon: "◉", title: "Prepared Drinks — min. 3 each",
    badge: "ALL STAFF", badgeColor: "#2D6A4F",
    items: [
      { id: "d1", text: "Lemonade — at least 3 ready", note: null },
      { id: "d2", text: "Pink lemonade — at least 3 ready", note: null },
      { id: "d3", text: "Iced coffee — at least 3 ready", note: "Especially important in summer" },
    ],
  },
  {
    id: "machine", icon: "◎", title: "Espresso Machine Cleaning",
    badge: "ALL STAFF", badgeColor: "#1A0F0A",
    items: [
      { id: "m1", text: "Portafilter removed, rinsed and scrubbed", note: null },
      { id: "m2", text: "Backflush cycle run with specialist detergent", note: "Follow procedure card — do NOT use regular washing-up liquid" },
      { id: "m3", text: "Steam wand purged, wiped and dry", note: null },
      { id: "m4", text: "Drip tray emptied and cleaned", note: null },
      { id: "m5", text: "Machine exterior wiped — no streaks or splashes", note: "Visibly dirty = redo before leaving" },
    ],
  },
  {
    id: "cloths", icon: "◈", title: "Milk Cloths — Colour-Coded",
    badge: "ALL STAFF", badgeColor: "#1565C0",
    items: [
      { id: "c1", text: "BLUE cloth — cow's milk jug only", note: "Never use for plant milks" },
      { id: "c2", text: "GREEN cloth — plant-based milks only", note: "Oat, soy, almond…" },
      { id: "c3", text: "Milk jugs rinsed, wiped and left ready", note: null },
      { id: "c4", text: "Used cloths thrown away — not reused", note: "Never leave a used cloth in the jug or on the counter" },
      { id: "c5", text: "Cloth holders washed and left clean and dry", note: null },
    ],
  },
  {
    id: "cutlery", icon: "◫", title: "Cutlery & Trays",
    badge: "ALL STAFF", badgeColor: "#5a3e28",
    items: [
      { id: "cu1", text: "All cutlery washed and dried — no residue", note: null },
      { id: "cu2", text: "Cutlery sorted and placed correctly in holders", note: null },
      { id: "cu3", text: "All trays washed, dried and stacked", note: null },
      { id: "cu4", text: "Tray area clean and tidy", note: null },
    ],
  },
];

const LOW_STOCK_ITEMS = [
  "Whole milk", "Plant milks (oat/soy/almond)", "Smoothie packs",
  "Syrups (each flavour)", "Coffee beans", "Cups (each size)",
  "Lids", "Sugar / sweetener", "Ice (bags)", "Blue cloths", "Green cloths",
];

const STORAGE_KEY = "cafe_checklists_v2";
const EMAIL_KEY = "cafe_manager_email";

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
}
function saveHistory(h) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(h)); } catch {}
}
function loadEmail() {
  return localStorage.getItem(EMAIL_KEY) || "";
}
function saveEmail(e) {
  localStorage.setItem(EMAIL_KEY, e);
}

function buildEmailBody(s) {
  const pct = Math.round((s.score / s.total) * 100);
  const missing = s.sections
    .flatMap(sec => sec.items.filter(i => !sec.checked.includes(i.id)).map(i => `• ${i.text}`))
    .join("\n") || "All items completed ✓";
  return `SHIFT CHECKLIST — ${s.date} ${s.time}
Staff: ${s.staffName}
Shift: ${s.shift}
Score: ${s.score}/${s.total} (${pct}%)

LOW STOCK ALERTS:
${s.lowStock.length ? s.lowStock.join(", ") : "None"}

INCOMPLETE ITEMS:
${missing}

Notes: ${s.notes || "—"}`;
}

const C = {
  espresso: "#1A0F0A", caramel: "#C8872A", cream: "#F5F0E8",
  steam: "#E8E0D0", green: "#2D6A4F", red: "#C0392B",
  milk: "#FDFAF4", muted: "#7a6050", faint: "#9a8878",
};

export default function App() {
  const [view, setView] = useState("checklist");
  const [checked, setChecked] = useState({});
  const [lowStock, setLowStock] = useState([]);
  const [staffName, setStaffName] = useState("");
  const [shift, setShift] = useState("Opening");
  const [notes, setNotes] = useState("");
  const [managerEmail, setManagerEmail] = useState(loadEmail);
  const [history, setHistory] = useState(loadHistory);
  const [submitted, setSubmitted] = useState(false);
  const [openSection, setOpenSection] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [emailDraft, setEmailDraft] = useState(loadEmail);

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const timeStr = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  const totalItems = SECTIONS.reduce((a, s) => a + s.items.length, 0);
  const checkedCount = Object.values(checked).filter(Boolean).length;
  const progress = Math.round((checkedCount / totalItems) * 100);

  function toggle(id) { setChecked(p => ({ ...p, [id]: !p[id] })); }
  function toggleLS(item) { setLowStock(p => p.includes(item) ? p.filter(x => x !== item) : [...p, item]); }

  function handleSubmit() {
    if (!staffName.trim()) { alert("Please enter your name."); return; }
    const sub = {
      id: Date.now(),
      date: now.toLocaleDateString("en-GB"),
      time: timeStr,
      staffName: staffName.trim(),
      shift, notes, lowStock,
      sections: SECTIONS.map(s => ({
        id: s.id, title: s.title, items: s.items,
        checked: s.items.filter(i => checked[i.id]).map(i => i.id),
      })),
      score: checkedCount, total: totalItems,
    };
    const nh = [sub, ...history];
    saveHistory(nh);
    setHistory(nh);
    setSubmitted(true);
    if (managerEmail) {
      const subject = encodeURIComponent(`[Café] Checklist — ${sub.date} — ${sub.staffName}`);
      const body = encodeURIComponent(buildEmailBody(sub));
      window.open(`mailto:${managerEmail}?subject=${subject}&body=${body}`);
    }
  }

  function reset() {
    setChecked({}); setLowStock([]); setStaffName("");
    setNotes(""); setSubmitted(false); setOpenSection(null);
  }

  function saveSettings() {
    saveEmail(emailDraft);
    setManagerEmail(emailDraft);
    setShowSettings(false);
  }

  return (
    <div style={{ minHeight: "100vh", background: C.cream, fontFamily: "Georgia, serif", color: C.espresso }}>

      {/* TOP BAR */}
      <header style={{ background: C.espresso, padding: "12px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `2px solid ${C.caramel}`, position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 22, color: C.caramel }}>⬡</span>
          <div>
            <div style={{ fontWeight: "bold", fontSize: 14, color: C.cream, letterSpacing: 3 }}>CAFÉ CONTROL</div>
            <div style={{ fontSize: 8, color: C.caramel, letterSpacing: 2, fontFamily: "monospace" }}>SHIFT ACCOUNTABILITY</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 5 }}>
          {["checklist", "dashboard"].map(v => (
            <button key={v} onClick={() => setView(v)}
              style={{ background: view === v ? C.caramel : "transparent", border: `1px solid ${view === v ? C.caramel : "#3a2a1a"}`, color: view === v ? C.espresso : C.muted, padding: "7px 14px", cursor: "pointer", fontSize: 11, letterSpacing: 1, fontFamily: "monospace", textTransform: "uppercase", display: "flex", alignItems: "center", gap: 5 }}>
              {v}
              {v === "dashboard" && history.length > 0 && (
                <span style={{ background: C.red, color: "white", borderRadius: "50%", width: 16, height: 16, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: "bold" }}>{history.length}</span>
              )}
            </button>
          ))}
          <button onClick={() => { setEmailDraft(managerEmail); setShowSettings(true); }}
            style={{ background: "transparent", border: `1px solid #3a2a1a`, color: C.muted, padding: "7px 12px", cursor: "pointer", fontSize: 13, fontFamily: "monospace" }}>⚙</button>
        </div>
      </header>

      {/* SETTINGS MODAL */}
      {showSettings && (
        <div onClick={() => setShowSettings(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: C.cream, padding: 32, maxWidth: 420, width: "90%", borderTop: `4px solid ${C.caramel}` }}>
            <div style={{ fontSize: 17, fontWeight: "bold", marginBottom: 8 }}>Manager Email Settings</div>
            <p style={{ fontSize: 12, color: C.muted, marginBottom: 20, lineHeight: 1.7 }}>
              When a checklist is submitted, a summary email will open ready to send to this address.
            </p>
            <label style={{ fontSize: 9, letterSpacing: 2, color: C.muted, fontFamily: "monospace" }}>MANAGER EMAIL</label>
            <input value={emailDraft} onChange={e => setEmailDraft(e.target.value)}
              placeholder="manager@example.com" type="email"
              style={{ display: "block", width: "100%", border: "none", borderBottom: `2px solid ${C.espresso}`, background: "transparent", padding: "8px 4px", fontSize: 15, fontFamily: "Georgia,serif", outline: "none", marginBottom: 24, boxSizing: "border-box" }} />
            <button onClick={saveSettings}
              style={{ width: "100%", padding: 14, background: C.espresso, color: C.cream, border: "none", fontSize: 12, letterSpacing: 2, fontFamily: "monospace", cursor: "pointer", textTransform: "uppercase" }}>
              Save & Close
            </button>
          </div>
        </div>
      )}

      {/* CHECKLIST */}
      {view === "checklist" && !submitted && (
        <div style={{ maxWidth: 860, margin: "0 auto", padding: "22px 18px 80px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: C.espresso, color: C.cream, padding: "10px 16px", marginBottom: 20, borderLeft: `4px solid ${C.caramel}` }}>
            <span style={{ fontSize: 13 }}>{dateStr}</span>
            <span style={{ fontFamily: "monospace", fontSize: 14, color: C.caramel }}>{timeStr}</span>
          </div>

          {/* Staff */}
          <div style={{ display: "flex", gap: 14, alignItems: "flex-end", marginBottom: 22, flexWrap: "wrap" }}>
            <div style={{ flex: 2, minWidth: 150, display: "flex", flexDirection: "column", gap: 5 }}>
              <label style={{ fontSize: 9, letterSpacing: 2, color: C.muted, fontFamily: "monospace" }}>STAFF NAME</label>
              <input value={staffName} onChange={e => setStaffName(e.target.value)} placeholder="Your name"
                style={{ border: "none", borderBottom: `2px solid ${C.espresso}`, background: "transparent", padding: "8px 4px", fontSize: 16, fontFamily: "Georgia,serif", outline: "none", color: C.espresso }} />
            </div>
            <div style={{ flex: 1, minWidth: 120, display: "flex", flexDirection: "column", gap: 5 }}>
              <label style={{ fontSize: 9, letterSpacing: 2, color: C.muted, fontFamily: "monospace" }}>SHIFT</label>
              <select value={shift} onChange={e => setShift(e.target.value)}
                style={{ border: "none", borderBottom: `2px solid ${C.espresso}`, background: "transparent", padding: "8px 4px", fontSize: 14, fontFamily: "Georgia,serif", outline: "none", cursor: "pointer" }}>
                <option>Opening</option><option>Midday</option><option>Closing</option>
              </select>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
              <svg width="60" height="60" viewBox="0 0 60 60">
                <circle cx="30" cy="30" r="24" fill="none" stroke={C.steam} strokeWidth="5" />
                <circle cx="30" cy="30" r="24" fill="none"
                  stroke={progress === 100 ? C.green : C.caramel} strokeWidth="5"
                  strokeDasharray={`${2 * Math.PI * 24}`}
                  strokeDashoffset={`${2 * Math.PI * 24 * (1 - progress / 100)}`}
                  strokeLinecap="round"
                  style={{ transform: "rotate(-90deg)", transformOrigin: "center", transition: "stroke-dashoffset 0.4s" }} />
                <text x="30" y="35" textAnchor="middle" fontFamily="monospace" fontSize="12" fontWeight="bold" fill={progress === 100 ? C.green : C.espresso}>{progress}%</text>
              </svg>
              <div style={{ fontSize: 9, fontFamily: "monospace", color: C.muted }}>{checkedCount}/{totalItems}</div>
            </div>
          </div>

          {/* Sections */}
          <div style={{ display: "flex", flexDirection: "column", gap: 7, marginBottom: 16 }}>
            {SECTIONS.map(sec => {
              const sc = sec.items.filter(i => checked[i.id]).length;
              const done = sc === sec.items.length;
              const open = openSection === sec.id;
              return (
                <div key={sec.id} style={{ border: `1px solid ${C.steam}`, background: C.milk, overflow: "hidden" }}>
                  <button onClick={() => setOpenSection(open ? null : sec.id)}
                    style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "13px 16px", background: done ? "#f0faf5" : C.cream, border: "none", cursor: "pointer", textAlign: "left" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                      <span style={{ fontSize: 18, color: sec.badgeColor }}>{sec.icon}</span>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: "bold", color: C.espresso }}>{sec.title}</div>
                        <div style={{ fontSize: 10, color: C.muted, fontFamily: "monospace", marginTop: 1 }}>{sc}/{sec.items.length} completed</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                      <span style={{ fontSize: 8, letterSpacing: 1.5, padding: "3px 7px", border: `1px solid ${sec.badgeColor}`, color: sec.badgeColor, fontFamily: "monospace" }}>{sec.badge}</span>
                      {done ? <span style={{ color: C.green, fontSize: 16, fontWeight: "bold" }}>✓</span>
                        : <span style={{ fontSize: 10, color: C.muted }}>{open ? "▲" : "▼"}</span>}
                    </div>
                  </button>
                  {open && (
                    <div>
                      {sec.items.map(item => (
                        <button key={item.id} onClick={() => toggle(item.id)}
                          style={{ width: "100%", display: "flex", alignItems: "flex-start", gap: 13, padding: "12px 16px", background: checked[item.id] ? "#f7fdf9" : "transparent", border: "none", borderTop: `1px solid #F0EBE0`, cursor: "pointer", textAlign: "left" }}>
                          <div style={{ width: 22, height: 22, border: `2px solid ${checked[item.id] ? C.green : C.espresso}`, background: checked[item.id] ? C.green : "white", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", marginTop: 1, transition: "all 0.2s", borderRadius: 2 }}>
                            {checked[item.id] && <span style={{ color: "white", fontSize: 13, fontWeight: "bold" }}>✓</span>}
                          </div>
                          <div>
                            <div style={{ fontSize: 13, color: checked[item.id] ? C.muted : C.espresso, textDecoration: checked[item.id] ? "line-through" : "none", lineHeight: 1.4 }}>{item.text}</div>
                            {item.note && <div style={{ fontSize: 11, color: C.faint, fontStyle: "italic", marginTop: 3 }}>{item.note}</div>}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Low stock */}
          <div style={{ border: `2px solid ${C.red}`, background: "#fff9f9", padding: 16, marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 11, marginBottom: 13 }}>
              <span style={{ fontSize: 19, color: C.red }}>⚠</span>
              <div>
                <div style={{ fontSize: 14, fontWeight: "bold", color: C.red }}>Low Stock Alert</div>
                <div style={{ fontSize: 11, color: C.faint, fontStyle: "italic", marginTop: 2 }}>Tick any product with only 1 unit or 1 box left — notify manager now</div>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(148px,1fr))", gap: 7 }}>
              {LOW_STOCK_ITEMS.map(item => (
                <button key={item} onClick={() => toggleLS(item)}
                  style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 11px", border: `1px solid ${lowStock.includes(item) ? C.red : "#f0d0d0"}`, background: lowStock.includes(item) ? "#fff0ee" : "white", cursor: "pointer", fontSize: 12, textAlign: "left", fontFamily: "Georgia,serif", color: lowStock.includes(item) ? C.red : C.espresso, fontWeight: lowStock.includes(item) ? "bold" : "normal" }}>
                  <span>{lowStock.includes(item) ? "⚠" : "○"}</span>{item}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 20 }}>
            <label style={{ fontSize: 9, letterSpacing: 2, color: C.muted, fontFamily: "monospace" }}>NOTES / INCIDENTS</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
              placeholder="Anything to flag for the manager…"
              style={{ border: `1px solid ${C.steam}`, background: C.milk, padding: "11px 13px", fontSize: 13, fontFamily: "Georgia,serif", resize: "vertical", outline: "none", color: C.espresso, width: "100%", boxSizing: "border-box" }} />
          </div>

          <button onClick={handleSubmit}
            style={{ width: "100%", padding: "15px 24px", background: C.espresso, color: C.cream, border: "none", fontSize: 14, letterSpacing: 2, fontFamily: "monospace", cursor: "pointer", textTransform: "uppercase" }}>
            Submit Checklist → {staffName || "…"}
          </button>
        </div>
      )}

      {/* SUCCESS */}
      {view === "checklist" && submitted && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "70vh", padding: 24 }}>
          <div style={{ background: C.espresso, color: C.cream, padding: "44px 36px", textAlign: "center", maxWidth: 380, borderLeft: `6px solid ${C.green}`, width: "100%" }}>
            <div style={{ fontSize: 42, color: C.caramel, marginBottom: 14 }}>{progress === 100 ? "✦" : "✓"}</div>
            <div style={{ fontSize: 19, fontWeight: "bold", letterSpacing: 2, marginBottom: 7 }}>Checklist submitted</div>
            <div style={{ fontSize: 24, color: C.caramel, marginBottom: 7 }}>{staffName}</div>
            <div style={{ fontFamily: "monospace", fontSize: 16, color: "#E8E0D0", marginBottom: 18 }}>{checkedCount}/{totalItems} — {progress}%</div>
            {progress < 100 && <div style={{ fontSize: 12, color: "#f0a0a0", marginBottom: 18, fontStyle: "italic" }}>Some items were not completed. Manager has been notified.</div>}
            <button onClick={reset}
              style={{ width: "100%", padding: 13, background: C.caramel, color: C.espresso, border: "none", fontSize: 12, letterSpacing: 2, fontFamily: "monospace", cursor: "pointer", textTransform: "uppercase", fontWeight: "bold" }}>
              Start New Checklist
            </button>
          </div>
        </div>
      )}

      {/* DASHBOARD */}
      {view === "dashboard" && <DashboardView history={history} />}
    </div>
  );
}

function DashboardView({ history }) {
  const [selected, setSelected] = useState(null);

  if (!history.length) return (
    <div style={{ maxWidth: 860, margin: "0 auto", padding: 40, textAlign: "center", paddingTop: 100 }}>
      <div style={{ fontSize: 44, color: C.steam, marginBottom: 16 }}>◈</div>
      <div style={{ fontSize: 20, fontWeight: "bold", color: C.muted, marginBottom: 8 }}>No submissions yet</div>
      <div style={{ fontSize: 13, color: C.faint, fontStyle: "italic" }}>Complete the first checklist to see history here.</div>
    </div>
  );

  const avg = Math.round(history.reduce((a, s) => a + (s.score / s.total) * 100, 0) / history.length);
  const alerts = history.flatMap(s => s.lowStock);
  const alertCounts = {};
  alerts.forEach(a => { alertCounts[a] = (alertCounts[a] || 0) + 1; });
  const topAlerts = Object.entries(alertCounts).sort((a, b) => b[1] - a[1]).slice(0, 4);

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", padding: "22px 18px 80px" }}>
      <div style={{ fontSize: 19, fontWeight: "bold", letterSpacing: 2, marginBottom: 22, borderBottom: `2px solid ${C.caramel}`, paddingBottom: 10 }}>Manager Dashboard</div>

      <div style={{ display: "flex", gap: 10, marginBottom: 24, flexWrap: "wrap" }}>
        {[
          { num: history.length, label: "SUBMISSIONS", color: C.caramel },
          { num: `${avg}%`, label: "AVG COMPLETION", color: avg >= 90 ? C.green : avg >= 70 ? C.caramel : C.red },
          { num: alerts.length, label: "LOW STOCK ALERTS", color: alerts.length > 0 ? C.red : C.green },
        ].map(k => (
          <div key={k.label} style={{ flex: 1, minWidth: 100, background: C.espresso, padding: "16px 18px", borderLeft: `3px solid ${C.caramel}` }}>
            <div style={{ fontSize: 28, fontWeight: "bold", color: k.color, lineHeight: 1.1, fontFamily: "monospace" }}>{k.num}</div>
            <div style={{ fontSize: 8, letterSpacing: 2, color: C.muted, marginTop: 4, fontFamily: "monospace" }}>{k.label}</div>
          </div>
        ))}
        {topAlerts.length > 0 && (
          <div style={{ flex: 2, minWidth: 150, background: C.espresso, padding: "16px 18px", borderLeft: `3px solid ${C.red}` }}>
            <div style={{ fontSize: 8, letterSpacing: 2, color: C.muted, marginBottom: 7, fontFamily: "monospace" }}>MOST FLAGGED</div>
            {topAlerts.map(([name, count]) => (
              <div key={name} style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 4 }}>
                <span style={{ color: C.red, fontSize: 10 }}>⚠</span>
                <span style={{ fontSize: 12, flex: 1, color: "#E8E0D0" }}>{name}</span>
                <span style={{ fontFamily: "monospace", fontSize: 11, color: C.caramel }}>{count}×</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ fontSize: 10, letterSpacing: 3, fontFamily: "monospace", color: C.muted, marginBottom: 10, textTransform: "uppercase" }}>Submission History</div>

      <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
        {history.map(sub => {
          const pct = Math.round((sub.score / sub.total) * 100);
          const open = selected === sub.id;
          const sc = pct === 100 ? C.green : pct >= 80 ? C.caramel : C.red;
          return (
            <div key={sub.id} style={{ border: `1px solid ${C.steam}`, background: C.milk, overflow: "hidden" }}>
              <button onClick={() => setSelected(open ? null : sub.id)}
                style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "13px 16px", background: "transparent", border: "none", cursor: "pointer", textAlign: "left" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 44, height: 44, background: sc, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontFamily: "monospace", fontWeight: "bold", fontSize: 12, flexShrink: 0 }}>{pct}%</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: "bold", color: C.espresso }}>{sub.staffName}</div>
                    <div style={{ fontSize: 10, color: C.muted, fontFamily: "monospace", marginTop: 2 }}>{sub.date} · {sub.time} · {sub.shift}</div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                  {sub.lowStock.length > 0 && <span style={{ fontSize: 10, color: C.red, border: `1px solid ${C.red}`, padding: "2px 7px", fontFamily: "monospace" }}>⚠ {sub.lowStock.length}</span>}
                  <span style={{ fontSize: 10, color: C.muted }}>{open ? "▲" : "▼"}</span>
                </div>
              </button>
              {open && (
                <div style={{ padding: "12px 16px 14px", borderTop: `1px solid ${C.steam}`, background: C.cream }}>
                  {sub.sections.map(sec => {
                    const missing = sec.items.filter(i => !sec.checked.includes(i.id));
                    return (
                      <div key={sec.id} style={{ marginBottom: 9 }}>
                        <div style={{ fontSize: 11, fontWeight: "bold", fontFamily: "monospace", marginBottom: 3 }}>
                          {sec.title} <span style={{ color: missing.length === 0 ? C.green : C.red, fontWeight: "normal" }}>({sec.checked.length}/{sec.items.length})</span>
                        </div>
                        {missing.map(i => <div key={i.id} style={{ fontSize: 11, color: C.red, fontStyle: "italic", padding: "1px 0" }}>✗ {i.text}</div>)}
                      </div>
                    );
                  })}
                  {sub.lowStock.length > 0 && <div style={{ fontSize: 11, color: C.red, borderTop: `1px solid ${C.steam}`, paddingTop: 7, marginTop: 4 }}><b>Low stock:</b> {sub.lowStock.join(", ")}</div>}
                  {sub.notes && <div style={{ fontSize: 11, color: C.muted, fontStyle: "italic", marginTop: 4 }}><b>Notes:</b> {sub.notes}</div>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
