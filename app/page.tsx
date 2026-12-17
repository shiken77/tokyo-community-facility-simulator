"use client";

import { useEffect, useMemo, useState } from "react";
import TokyoMeshMap, { STABLE_AT, TYPE_STYLE, type MeshType } from "./components/TokyoMeshMap";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Building2,
  ChevronRight,
  CircleHelp,
  MapPinned,
  Play,
  RotateCcw,
  SlidersHorizontal,
  UsersRound,
} from "lucide-react";

type Mode = "aging" | "mothers";
type View = "areas" | "simulation";

type Community = {
  id: string;
  name: string;
  english: string;
  ward: string;
  profile: string;
  status: "connected" | "placeholder";
  mesh?: string; // 1 km mesh key, when known
};

const agingCommunities: Community[] = [
  { id: "ojima-4", name: "大島四丁目", english: "Ojima 4-chome", ward: "Koto City", profile: "Aging · few leisure options", status: "connected", mesh: "53394626" },
  { id: "minamisuna-1", name: "南砂一丁目", english: "Minamisuna 1-chome", ward: "Koto City", profile: "Aging · less local activity", status: "placeholder" },
  { id: "ojima-1", name: "大島一丁目", english: "Ojima 1-chome", ward: "Koto City", profile: "Aging · far from facilities", status: "placeholder" },
  { id: "kameido-7", name: "亀戸七丁目", english: "Kameido 7-chome", ward: "Koto City", profile: "Aging · activity declining", status: "placeholder" },
];

const motherCommunities: Community[] = [
  { id: "toyosu-5", name: "豊洲五丁目", english: "Toyosu 5-chome", ward: "Koto City", profile: "Working mothers + young children", status: "placeholder" },
  { id: "shinonome-1", name: "東雲一丁目", english: "Shinonome 1-chome", ward: "Koto City", profile: "Working mothers + young children", status: "placeholder" },
  { id: "tatsumi-1", name: "辰巳一丁目", english: "Tatsumi 1-chome", ward: "Koto City", profile: "Working mothers + young children", status: "placeholder" },
  { id: "kiyosumi-2", name: "清澄二丁目", english: "Kiyosumi 2-chome", ward: "Koto City", profile: "Working mothers + young children", status: "placeholder" },
];

// Simulated change vs. no new facility (difference-in-differences), Ojima 4-chome + hobby & self-development facility
const connectedResults = {
  neighborhood: [
    { label: "Hours on all outings here", value: "+25.9%", tone: "positive" },
    { label: "Hours on free-time activities here", value: "+19.1%", tone: "positive" },
    { label: "Residents' outings", value: "+4.9%", tone: "positive" },
    { label: "Residents' free-time activities", value: "−1.8%", tone: "negative" },
  ],
  resident: [
    { label: "Commuting seniors · free-time hours", value: "+3.2%", tone: "positive" },
    { label: "Non-commuting seniors · free-time hours", value: "+12.1%", tone: "positive" },
    { label: "Commuting seniors · free-time activities", value: "+25.6%", tone: "positive" },
    { label: "Non-commuting seniors · free-time activities", value: "−7.8%", tone: "negative" },
  ],
} as const;

const facilityOptions = [
  { id: "hsd", label: "Hobby & self-development" },
  { id: "shopping", label: "Shopping & eating" },
  { id: "community", label: "Community learning center" },
];

const TYPE_ORDER: MeshType[] = ["self-contained", "hub", "hollowed-out", "pass-through"];
type TypeFile = { meshes: Record<string, { a: 0 | 1; t: MeshType; p65: number }> };

function useTypeData() {
  const [data, setData] = useState<TypeFile | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`${import.meta.env.BASE_URL ?? "/"}rq1_mesh_types.json`)
      .then((r) => r.json() as Promise<TypeFile>)
      .then((d) => { if (live) setData(d); })
      .catch(() => undefined);
    return () => { live = false; };
  }, []);
  return data;
}

function TypeSummary({ data }: { data: TypeFile | null }) {
  const counts = useMemo(() => {
    const c = Object.fromEntries(TYPE_ORDER.map((t) => [t, { aging: 0, other: 0 }])) as Record<MeshType, { aging: number; other: number }>;
    Object.values(data?.meshes ?? {}).forEach((m) => { c[m.t][m.a === 1 ? "aging" : "other"] += 1; });
    return c;
  }, [data]);
  return (
    <div className="type-summary" aria-label="The four neighborhood types">
      {TYPE_ORDER.map((t) => (
        <div className="type-card" key={t}>
          <div className="type-card-top"><i className="legend-swatch" style={{ background: TYPE_STYLE[t].color }} /><strong>{TYPE_STYLE[t].label}</strong></div>
          <p>{TYPE_STYLE[t].desc}</p>
          <span className="type-count"><b>{counts[t].aging}</b> aging · <b>{counts[t].other}</b> other areas</span>
        </div>
      ))}
    </div>
  );
}

function TokyoWardsMap({ mode }: { mode: Mode }) {
  if (mode === "mothers") {
    return (
      <div className="map-placeholder real-map-shell">
        <div className="map-topline"><div><span className="map-kicker">Tokyo 23 wards · 1 km squares</span><strong>Working mothers + young kids</strong></div><span className="map-status"><span className="status-dot connected" /> Blue = problem area</span></div>
        <TokyoMeshMap mode={mode} />
        <div className="map-legend"><span><i className="legend-swatch mother-swatch" /> Problem area</span><span><i className="legend-swatch neutral-swatch" /> Other areas</span></div>
        <div className="map-caption"><MapPinned size={14} /> OpenStreetMap base</div>
      </div>
    );
  }
  return (
    <>
      <div className="map-placeholder real-map-shell">
        <div className="map-topline"><div><span className="map-kicker">Tokyo 23 wards · 1 km squares</span><strong>4 neighborhood types</strong></div><span className="map-status"><span className="status-dot connected" /> Weekdays · May 2022</span></div>
        <TokyoMeshMap mode={mode} />
        <div className="map-caption"><MapPinned size={14} /> Hover a square for details</div>
      </div>
      <div className="map-key">
        <span><i className="legend-swatch unstable-swatch" /> Paler = less certain (&lt;{Math.round(STABLE_AT * 100)}%)</span>
        <span><i className="legend-swatch ageing-outline-swatch" /> Dark outline = aging area</span>
        <span><i className="legend-swatch target-outline-swatch" /> Thick ring = Ojima 4-chome</span>
      </div>
    </>
  );
}

function MetricBar({ value, label, tone }: { value: string; label: string; tone: "positive" | "negative" }) {
  const numeric = Math.abs(Number(value.replace("%", "").replace("−", "-")));
  const width = Math.min(50, Math.max(3, numeric * 1.8));
  return (
    <div className="metric-row">
      <div className="metric-copy">
        <span>{label}</span>
        <strong className={tone === "negative" ? "negative" : "positive"}>{value}</strong>
      </div>
      <div className="metric-track" aria-hidden="true">
        <span className={tone === "negative" ? "metric-fill negative-fill" : "metric-fill"} style={{ width: width + "%" }} />
      </div>
    </div>
  );
}

export default function Home() {
  const [mode, setMode] = useState<Mode>("aging");
  const [view, setView] = useState<View>("areas");
  const [selectedCommunityId, setSelectedCommunityId] = useState("ojima-4");
  const [facility, setFacility] = useState("hsd");
  const [simulated, setSimulated] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const typeData = useTypeData();

  const communities = mode === "aging" ? agingCommunities : motherCommunities;
  const selectedCommunity = communities.find((community) => community.id === selectedCommunityId) ?? communities[0];
  const canSimulate = selectedCommunity?.id === "ojima-4" && facility === "hsd";
  const showResults = canSimulate && simulated;
  const ojima = typeData?.meshes["53394626"];

  const switchMode = (nextMode: Mode) => {
    setMode(nextMode);
    setView("areas");
    setSelectedCommunityId(nextMode === "aging" ? "ojima-4" : "toyosu-5");
    setSimulated(false);
  };

  const openSimulation = (communityId: string) => {
    setSelectedCommunityId(communityId);
    setView("simulation");
    setSimulated(false);
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><MapPinned size={18} strokeWidth={2.5} /></div>
          <div><div className="brand-name">Tokyo facility simulator</div><div className="brand-kicker">Can one new facility revive Tokyo&apos;s aging neighborhoods?</div></div>
        </div>
        <div className="topbar-meta"><span className="data-pill"><span className="live-dot" /> Prototype</span><button className={showHelp ? "icon-button active" : "icon-button"} aria-label="How to read this page" aria-expanded={showHelp} onClick={() => setShowHelp((v) => !v)}><CircleHelp size={20} /></button></div>
      </header>
      {showHelp && (
        <div className="help-pop" role="dialog" aria-label="How to read this page">
          <h3>How to read this page</h3>
          <ol>
            <li>The map shows how each Tokyo neighborhood is used.</li>
            <li>The right panel lists aging areas that are losing vitality.</li>
            <li>Step 02 adds one facility and shows who gains.</li>
          </ol>
          <button className="text-button" onClick={() => setShowHelp(false)}>Got it</button>
        </div>
      )}

      <nav className="mode-tabs" aria-label="Community mode">
        <button className={mode === "aging" ? "mode-tab active" : "mode-tab"} onClick={() => switchMode("aging")}>
          <span className="tab-icon"><UsersRound size={18} /></span><span><strong>Aging &amp; declining</strong><small>Older residents · fewer outings</small></span><ChevronRight size={17} className="tab-chevron" />
        </button>
        <button className="mode-tab mode-tab-locked" disabled aria-label="Working mothers with young kids mode, coming soon">
          <span className="tab-icon"><Activity size={18} /></span><span><strong>Working mothers + young kids</strong><small>Coming soon</small></span><span className="coming-soon-badge">Future mode</span>
        </button>
      </nav>

      <div className="workspace">
        <aside className="left-rail">
          <div className="rail-heading"><div><span className="eyebrow">How it works</span><h2>Two steps</h2></div><button className="reset-button" onClick={() => switchMode(mode)}><RotateCcw size={14} /> Reset</button></div>
          <div className="step-list">
            <button className={view === "areas" ? "step active" : "step"} onClick={() => setView("areas")}><span className="step-number">01</span><span><strong>See neighborhoods</strong><small>How each area is used</small></span></button>
            <button className={view === "simulation" ? "step active" : "step"} onClick={() => setView("simulation")}><span className="step-number">02</span><span><strong>Add a facility</strong><small>See who gains</small></span></button>
          </div>
          <div className="rail-note"><SlidersHorizontal size={16} /><p><strong>Scenario</strong><br />1 new facility · 500 m reach</p></div>
          <div className="rail-footer"><span className="mini-label">Selected areas</span><strong>{communities.length} in Koto City</strong><span>1 with results so far</span></div>
        </aside>

        <section className={view === "simulation" ? "main-panel simulation-panel" : "main-panel"}>
          {view === "areas" ? (
            <>
              <div className="panel-heading"><div><span className="eyebrow">Step 01 · Neighborhood map</span><h2>How is each neighborhood used?</h2></div></div>
              <TokyoWardsMap mode={mode} />
            </>
          ) : (
            <>
              <div className="panel-heading simulation-heading"><div><span className="eyebrow">Step 02 · Add a facility</span><h2>What if we add one facility?</h2><p>Pick an area and a facility, then run.</p></div><div className={canSimulate ? "scenario-badge" : "scenario-badge placeholder"}><Building2 size={16} /> {showResults ? "Done" : canSimulate ? "Ready" : "Coming soon"}</div></div>
              <div className="control-card">
                <div className="control-grid">
                  <label className="field"><span>Area</span><select value={selectedCommunityId} onChange={(event) => { setSelectedCommunityId(event.target.value); setSimulated(false); }}>{communities.map((community) => <option key={community.id} value={community.id}>{community.name} · {community.english}</option>)}</select></label>
                  <label className="field"><span>Facility</span><select value={facility} onChange={(event) => { setFacility(event.target.value); setSimulated(false); }}>{facilityOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
                  <div className="scenario-spec"><span>Size</span><strong>+1 facility</strong><small>500 m reach</small></div>
                </div>
                <div className="control-actions"><div className="connected-note"><span className={canSimulate ? "status-dot connected" : "status-dot"} />{canSimulate ? "Results ready" : "Only Ojima 4-chome + Hobby & self-development has results"}</div><button className="simulate-button" onClick={() => setSimulated(true)} disabled={!canSimulate}><Play size={16} fill="currentColor" /> Run simulation</button></div>
              </div>
              {!showResults ? (
                <div className="empty-results"><div className="empty-icon"><BarChart3 size={22} /></div><h3>Press Run simulation</h3><p>Results appear on the right.</p><button className="back-link" onClick={() => setView("areas")}>Back to map <ChevronRight size={14} /></button></div>
              ) : (
                <div className="scenario-context"><div className="context-title"><div><span className="eyebrow">Scenario</span><h3>Ojima 4-chome · Hobby &amp; self-development</h3></div><span className="result-chip">vs. no new facility</span></div><div className="context-facts"><div><span>1 km square</span><strong>53394626</strong></div><div><span>Residents 65+</span><strong>{ojima ? `${ojima.p65}%` : "27.3%"}</strong></div><div><span>Area type</span><strong>{ojima ? TYPE_STYLE[ojima.t].label : "—"}</strong></div></div></div>
              )}
              {showResults && (
                <details className="sim-more">
                  <summary>Show detailed metrics</summary>
                  <div className="sim-details">
                  <div className="detail-block"><div className="detail-heading"><div><span className="eyebrow">Details</span><h3>For the area</h3></div></div>{connectedResults.neighborhood.map((metric) => <MetricBar key={metric.label} {...metric} />)}</div>
                  <div className="detail-block"><div className="detail-heading"><div><span className="eyebrow">Details</span><h3>For residents</h3></div></div>{connectedResults.resident.map((metric) => <MetricBar key={metric.label} {...metric} />)}</div>
                  </div>
                </details>
              )}
            </>
          )}
        </section>

        <aside className={"results-panel " + (view === "areas" ? "picks-mode" : "results-mode")} aria-live="polite">
          {view === "areas" ? (
            <>
              {mode === "aging" && (
                <section className="rp-card rp-types">
                  <div className="results-header"><div><span className="eyebrow">Map legend</span><h2>What the colors mean</h2></div></div>
                  <TypeSummary data={typeData} />
                </section>
              )}
              <section className="rp-card rp-picks">
                <div className="results-header"><div><span className="eyebrow">Selected communities</span><h2>Aging and losing vitality</h2></div><span className="results-icon"><UsersRound size={18} /></span></div>
                <div className="pick-list">
                  {communities.map((community) => {
                    const mesh = community.mesh ? typeData?.meshes[community.mesh] : undefined;
                    return (
                      <article className={"pick-card" + (selectedCommunityId === community.id ? " selected" : "")} key={community.id}>
                        <button className="pick-main" onClick={() => setSelectedCommunityId(community.id)}>
                          <span className="pick-top"><strong className="pick-name">{community.name}</strong><span className="pick-sub">{community.english}</span><span className={community.status === "connected" ? "pick-badge ready" : "pick-badge"}>{community.status === "connected" ? "Results ready" : "Coming soon"}</span></span>
                          <span className="pick-profile">{community.profile}{mesh && <> · <i className="legend-swatch" style={{ background: TYPE_STYLE[mesh.t].color }} /> {TYPE_STYLE[mesh.t].label}</>}</span>
                        </button>
                        <button className="text-button" onClick={() => openSimulation(community.id)}>Simulate <ArrowUpRight size={15} /></button>
                      </article>
                    );
                  })}
                </div>
              </section>
            </>
          ) : (
            <>
              <div className="results-header"><div><span className="eyebrow">Results</span><h2>{showResults ? "Who gains?" : "No results yet"}</h2></div><span className="results-icon"><BarChart3 size={18} /></span></div>
              {showResults ? (
                <>
                  <div className="benefit-grid">
                    <article className="benefit-card neighborhood"><div className="benefit-top"><span className="benefit-icon"><Building2 size={17} /></span><span className="benefit-label">For the area</span></div><h3>More activity here</h3><strong className="headline-number">+25.9%</strong><p>Hours people spend on outings in the area</p><div className="signal"><span className="signal-bar" /><span>Longer stays; visit counts mixed</span></div></article>
                    <article className="benefit-card resident"><div className="benefit-top"><span className="benefit-icon"><UsersRound size={17} /></span><span className="benefit-label">For residents</span></div><h3>Seniors go out more</h3><strong className="headline-number">+12.1%</strong><p>Free-time hours of non-commuting seniors</p><div className="signal"><span className="signal-bar" /><span>Easier to go out nearby</span></div></article>
                  </div>
                  <div className="quadrant-card"><div className="quadrant-heading"><div><span className="eyebrow">Overall</span><h3>Area vs. residents</h3></div><span className="mixed-chip">Mixed but promising</span></div><div className="axis-title axis-title-y">Benefit to residents ↑</div><div className="quadrant"><span className="quad-label q1">Both gain</span><span className="quad-label q2">Residents gain</span><span className="quad-label q3">Little change</span><span className="quad-label q4">Area gains</span><span className="quad-line horizontal" /><span className="quad-line vertical" /><span className="quad-point"><span>Ojima 4-chome</span></span></div><div className="axis-title axis-title-x">Benefit to the area →</div></div>
                </>
              ) : (
                <div className="results-placeholder"><div className="empty-icon"><BarChart3 size={22} /></div><h3>Nothing to show yet</h3><p>{canSimulate ? "Press Run simulation to see who gains." : "Only Ojima 4-chome + Hobby & self-development has results so far."}</p></div>
              )}
            </>
          )}
        </aside>
      </div>

      <footer className="footer-note"><span>Research prototype</span><span>Data: Agoop location data, 2022–2023 · Model: IPW-weighted Markov simulation</span></footer>
    </main>
  );
}
