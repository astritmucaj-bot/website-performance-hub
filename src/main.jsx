import React from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  Eye,
  Globe2,
  Lightbulb,
  Loader2,
  MessageCircle,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Search,
  Smartphone,
  TrendingUp,
  Users
} from "lucide-react";
import "./styles.css";

const API_URL = "https://website-performance-hub-api.astritmucaj.workers.dev/api/ga4";
const TRAFFIC_API_URL = "https://website-performance-hub-api.astritmucaj.workers.dev/api/traffic";
const SEARCH_API_URL = "https://website-performance-hub-api.astritmucaj.workers.dev/api/search-console";

const PERIODS = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" }
];

function formatNumber(value) {
  return new Intl.NumberFormat("en-GB").format(Number(value || 0));
}

function formatPercent(value, digits = 1) {
  return ((Number(value || 0) * 100).toFixed(digits)) + "%";
}

function formatDate(value) {
  if (!value) return "—";
  const raw = String(value);
  let date;
  if (/^\d{8}$/.test(raw)) {
    date = new Date(raw.slice(0, 4) + "-" + raw.slice(4, 6) + "-" + raw.slice(6, 8) + "T12:00:00");
  } else {
    date = new Date(raw + "T12:00:00");
  }
  return Number.isNaN(date.getTime())
    ? raw
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

async function fetchJson(url, signal) {
  const response = await fetch(url, { signal });
  const result = await response.json();
  if (!response.ok || result.ok === false) {
    throw new Error(result.message || result.error || ("Request failed (" + response.status + ")"));
  }
  return result;
}

function MetricCard({ label, value, detail, icon: Icon, tone }) {
  return (
    <article className={"metric-card " + (tone || "")}>
      <div className="metric-top">
        <span>{label}</span>
        <span className="metric-icon"><Icon size={18} /></span>
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function PanelTitle({ eyebrow, title, description, icon: Icon, action }) {
  return (
    <div className="panel-title">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{Icon && <Icon size={18} />} {title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action || (Icon && <span className="panel-icon"><Icon size={19} /></span>)}
    </div>
  );
}

function EmptyState({ title, description }) {
  return (
    <div className="empty-state">
      <span className="empty-mark"><Activity size={17} /></span>
      <b>{title}</b>
      <span>{description}</span>
    </div>
  );
}

function LoadingState({ label }) {
  return (
    <div className="loading-state">
      <Loader2 size={17} className="spin" />
      <span>{label || "Loading data…"}</span>
    </div>
  );
}

function App() {
  const [range, setRange] = React.useState(30);
  const [ga4Data, setGa4Data] = React.useState(null);
  const [trafficData, setTrafficData] = React.useState(null);
  const [searchData, setSearchData] = React.useState(null);
  const [loading, setLoading] = React.useState({ ga4: true, traffic: true, search: true });
  const [errors, setErrors] = React.useState({ ga4: "", traffic: "", search: "" });
  const [refreshKey, setRefreshKey] = React.useState(0);
  const [lastUpdated, setLastUpdated] = React.useState(null);

  React.useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    setLoading({ ga4: true, traffic: true, search: true });
    setErrors({ ga4: "", traffic: "", search: "" });

    const load = async (key, url, setter) => {
      try {
        const result = await fetchJson(url, signal);
        setter(result);
      } catch (error) {
        if (error.name !== "AbortError") {
          setErrors((current) => ({ ...current, [key]: error.message || "Unable to load data" }));
        }
      } finally {
        if (!signal.aborted) {
          setLoading((current) => ({ ...current, [key]: false }));
        }
      }
    };

    Promise.all([
      load("ga4", API_URL + "?site=drastritmucaj.com&days=" + range, setGa4Data),
      load("traffic", TRAFFIC_API_URL + "?site=drastritmucaj.com&days=" + range, setTrafficData),
      load("search", SEARCH_API_URL + "?days=" + range, setSearchData)
    ]).then(() => {
      if (!signal.aborted) setLastUpdated(new Date());
    });

    return () => controller.abort();
  }, [range, refreshKey]);

  const period = PERIODS.find((item) => item.value === range)?.label || "30 days";
  const users = Number(trafficData?.siteUsers || 0);
  const sessions = Number(trafficData?.siteSessions || 0);
  const pageViews = Number(trafficData?.sitePageViews || 0);
  const engagement = Number(trafficData?.siteEngagementRate || 0);
  const trend = trafficData?.trend || [];
  const sources = trafficData?.sources || [];
  const countries = trafficData?.countries || [];
  const devices = trafficData?.devices || [];
  const pages = (ga4Data?.pages || []).filter((row) => row.hostname === "drastritmucaj.com" || row.hostname === "www.drastritmucaj.com");
  const queries = searchData?.queries || [];
  const searchPages = searchData?.pages || [];
  const events = trafficData?.events || [];
  const trackedEventNames = ["click_whatsapp", "click_phone", "contact_submit"];
  const contactEvents = trackedEventNames.reduce((total, name) => {
    const match = events.find((event) => event.eventName === name);
    return total + Number(match?.count || 0);
  }, 0);
  const maxSessions = Math.max(...sources.map((row) => Number(row.sessions || 0)), 1);
  const maxCountryUsers = Math.max(...countries.map((row) => Number(row.users || 0)), 1);
  const maxDailyUsers = Math.max(...trend.map((row) => Number(row.users || 0)), 1);
  const trendPoints = trend.map((row, index) => {
    const x = trend.length < 2 ? 450 : (index / (trend.length - 1)) * 900;
    const y = 205 - (Number(row.users || 0) / maxDailyUsers) * 170;
    return x + "," + y;
  }).join(" ");

  const opportunities = [];
  const decay = searchData?.decay || [];
  const ranking = searchData?.rankingOpportunities || [];
  if (decay.length) {
    const item = decay[0];
    opportunities.push({
      type: "Content decay",
      title: item.page || "Page performance declined",
      description: "Clicks changed from " + formatNumber(item.baselineClicks) + " to " + formatNumber(item.recentClicks) + " (" + Number(item.clickChangePct || 0).toFixed(0) + "%) across two comparable periods.",
      tone: "warning"
    });
  }
  if (ranking.length) {
    const item = ranking[0];
    opportunities.push({
      type: "Search opportunity",
      title: item.query || "Ranking opportunity",
      description: formatNumber(item.impressions) + " impressions · average position " + Number(item.position || 0).toFixed(1) + " · estimated upside " + Number(item.potentialClicks || 0).toFixed(1) + " clicks.",
      tone: "info"
    });
  }
  const lowCtrPage = searchPages.find((row) => Number(row.impressions || 0) >= 50 && Number(row.ctr || 0) < 0.02);
  if (lowCtrPage) {
    opportunities.push({
      type: "CTR review",
      title: lowCtrPage.page || "Search result snippet",
      description: formatNumber(lowCtrPage.impressions) + " impressions and " + formatNumber(lowCtrPage.clicks) + " clicks (" + formatPercent(lowCtrPage.ctr) + " CTR). Review the page title and search snippet.",
      tone: "info"
    });
  }
  if (!contactEvents) {
    opportunities.push({
      type: "Measurement",
      title: "Set up contact conversion tracking",
      description: "WhatsApp, phone and contact-form actions are not yet being recorded as GA4 events, so enquiries cannot be attributed reliably.",
      tone: "neutral"
    });
  }

  const conversionItems = [
    { label: "Google Search clicks", value: searchData ? formatNumber(searchData.clicks) : "—", detail: "Search Console" },
    { label: "Website users", value: trafficData ? formatNumber(users) : "—", detail: "GA4 active users" },
    { label: "Contact actions", value: contactEvents ? formatNumber(contactEvents) : "Not tracked", detail: "WhatsApp, phone and forms" },
    { label: "Confirmed consultations", value: "Not tracked", detail: "Requires appointment confirmation data" }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#overview" aria-label="Website Performance Hub home">
          <span className="brand-mark"><Activity size={21} /></span>
          <span><b>Performance Hub</b><small>Clinic website analytics</small></span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="sidebar-nav">
          <a className="active" href="#overview"><BarChart3 size={17} /> Overview</a>
          <a href="#traffic"><TrendingUp size={17} /> Website traffic</a>
          <a href="#search"><Search size={17} /> Google Search</a>
          <a href="#content"><Eye size={17} /> Content performance</a>
          <a href="#conversions"><CalendarCheck size={17} /> Conversion tracking</a>
        </nav>

        <div className="sidebar-bottom">
          <div className="connected-indicator"><span /> Live data connection</div>
          <div className="sidebar-domain">drastritmucaj.com</div>
          <small>GA4 + Google Search Console</small>
        </div>
      </aside>

      <main className="main-content">
        <header className="page-header" id="overview">
          <div>
            <div className="page-kicker">WEBSITE ANALYTICS / OVERVIEW</div>
            <h1>Website performance</h1>
            <p>Understand how people discover and use <strong>drastritmucaj.com</strong>.</p>
          </div>
          <div className="header-actions">
            <label className="period-select">
              <Clock3 size={16} />
              <select value={range} onChange={(event) => setRange(Number(event.target.value))} aria-label="Reporting period">
                {PERIODS.map((item) => <option key={item.value} value={item.value}>Last {item.label}</option>)}
              </select>
            </label>
            <button
              className="refresh-button"
              onClick={() => setRefreshKey((value) => value + 1)}
              disabled={Object.values(loading).some(Boolean)}
              title="Refresh reports"
            >
              <RefreshCw size={16} className={Object.values(loading).some(Boolean) ? "spin" : ""} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        <section className="status-strip">
          <div className="status-left">
            <span className="status-dot" />
            <div><b>drastritmucaj.com</b><small>One website · one reporting view</small></div>
          </div>
          <div className="status-meta">
            <span><CheckCircle2 size={14} /> GA4</span>
            <span><CheckCircle2 size={14} /> Search Console</span>
            <small>{lastUpdated ? "Updated " + lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Connecting…"}</small>
          </div>
        </section>

        <section className="metrics-grid">
          <MetricCard label="Active users" value={loading.traffic ? "—" : formatNumber(users)} detail={"GA4 · " + period.toLowerCase()} icon={Users} tone="tone-blue" />
          <MetricCard label="Sessions" value={loading.traffic ? "—" : formatNumber(sessions)} detail="Visits to the website" icon={MousePointerClick} tone="tone-violet" />
          <MetricCard label="Page views" value={loading.traffic ? "—" : formatNumber(pageViews)} detail="Total page views" icon={Eye} tone="tone-teal" />
          <MetricCard label="Engagement rate" value={loading.traffic ? "—" : formatPercent(engagement)} detail="GA4 engaged sessions rate" icon={TrendingUp} tone="tone-amber" />
        </section>

        {(errors.traffic || errors.ga4 || errors.search) && (
          <div className="error-banner">
            <b>Some reports need attention.</b>
            <span>{[errors.traffic && ("GA4 traffic: " + errors.traffic), errors.ga4 && ("GA4 pages: " + errors.ga4), errors.search && ("Search Console: " + errors.search)].filter(Boolean).join(" · ")}</span>
          </div>
        )}

        <section className="content-grid" id="traffic">
          <article className="panel traffic-panel">
            <PanelTitle eyebrow="GA4 ANALYTICS" title="Traffic over time" description={"Daily active users · last " + range + " days"} icon={TrendingUp} />
            {loading.traffic ? <LoadingState label="Loading traffic trend…" /> : trend.length ? (
              <>
                <div className="chart-summary">
                  <div><strong>{formatNumber(users)}</strong><span>active users in this period</span></div>
                  <span className="chart-period">{formatDate(trend[0]?.date)} — {formatDate(trend[trend.length - 1]?.date)}</span>
                </div>
                <div className="traffic-chart">
                  <div className="chart-guides"><i /><i /><i /></div>
                  <svg viewBox="0 0 900 230" role="img" aria-label="Daily active users trend">
                    <defs>
                      <linearGradient id="trafficFill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#477ce8" stopOpacity=".22" />
                        <stop offset="100%" stopColor="#477ce8" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    {trendPoints && <polygon points={"0,225 " + trendPoints + " 900,225"} fill="url(#trafficFill)" />}
                    {trendPoints && <polyline points={trendPoints} fill="none" stroke="#477ce8" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />}
                  </svg>
                </div>
                <div className="chart-axis"><span>{formatDate(trend[0]?.date)}</span><span>{formatDate(trend[Math.floor(trend.length / 2)]?.date)}</span><span>{formatDate(trend[trend.length - 1]?.date)}</span></div>
              </>
            ) : <EmptyState title="No traffic trend available" description="GA4 has not returned daily traffic for this period." />}
          </article>

          <article className="panel">
            <PanelTitle eyebrow="ACQUISITION" title="Where visitors come from" description="Sessions by channel" icon={Globe2} />
            {loading.traffic ? <LoadingState label="Loading acquisition channels…" /> : sources.length ? (
              <div className="bar-list">
                {sources.slice(0, 7).map((row) => (
                  <div className="bar-item" key={row.channel}>
                    <div className="bar-label"><b>{row.channel}</b><strong>{formatNumber(row.sessions)}</strong></div>
                    <div className="bar-track"><span style={{ width: ((Number(row.sessions || 0) / maxSessions) * 100) + "%" }} /></div>
                    <small>{formatNumber(row.users)} users · {formatPercent(row.engagementRate)} engagement</small>
                  </div>
                ))}
              </div>
            ) : <EmptyState title="No channel data" description="Acquisition channels will appear when GA4 has data for this period." />}
          </article>
        </section>

        <section className="panel search-panel" id="search">
          <PanelTitle eyebrow="GOOGLE SEARCH CONSOLE" title="Search visibility" description={"How the website performs in Google Search · " + (searchData?.dataThrough ? "data through " + formatDate(searchData.dataThrough) : period.toLowerCase())} icon={Search} />
          <div className="search-metrics">
            <div><span>Clicks</span><strong>{loading.search ? "—" : formatNumber(searchData?.clicks)}</strong><small>Visits from Google Search</small></div>
            <div><span>Impressions</span><strong>{loading.search ? "—" : formatNumber(searchData?.impressions)}</strong><small>Appearances in search results</small></div>
            <div><span>Average CTR</span><strong>{loading.search ? "—" : formatPercent(searchData?.ctr)}</strong><small>Clicks ÷ impressions</small></div>
            <div><span>Average position</span><strong>{loading.search ? "—" : Number(searchData?.position || 0).toFixed(1)}</strong><small>Average Google ranking</small></div>
          </div>
        </section>

        <section className="content-grid">
          <article className="panel">
            <PanelTitle title="Top search queries" description="What people search before finding your website" icon={Search} />
            {loading.search ? <LoadingState /> : queries.length ? (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Search query</th><th>Impressions</th><th>Clicks</th><th>CTR</th></tr></thead>
                  <tbody>
                    {queries.slice(0, 8).map((row, index) => (
                      <tr key={row.query + index}>
                        <td className="primary-cell">{row.query || "Hidden query"}</td>
                        <td>{formatNumber(row.impressions)}</td>
                        <td>{formatNumber(row.clicks)}</td>
                        <td>{formatPercent(row.ctr)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState title="Search queries will appear here" description="There is not enough query data for this reporting period yet." />}
          </article>

          <article className="panel">
            <PanelTitle title="Top pages in Google" description="Landing pages receiving search impressions" icon={ArrowUpRight} />
            {loading.search ? <LoadingState /> : searchPages.length ? (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Page</th><th>Impr.</th><th>Clicks</th><th>Position</th></tr></thead>
                  <tbody>
                    {searchPages.slice(0, 8).map((row, index) => (
                      <tr key={row.page + index}>
                        <td className="primary-cell">{row.page === "/" ? "Homepage" : row.page}</td>
                        <td>{formatNumber(row.impressions)}</td>
                        <td>{formatNumber(row.clicks)}</td>
                        <td>{Number(row.position || 0).toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState title="No landing page data" description="Search Console page performance will be shown here." />}
          </article>
        </section>

        <section className="content-grid" id="content">
          <article className="panel">
            <PanelTitle title="Website content performance" description="Pages visited on drastritmucaj.com" icon={Eye} />
            {loading.ga4 ? <LoadingState label="Loading page performance…" /> : pages.length ? (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Page</th><th>Users</th><th>Sessions</th><th>Views</th><th>Engagement</th></tr></thead>
                  <tbody>
                    {pages.slice(0, 10).map((row, index) => (
                      <tr key={row.hostname + row.pagePath + index}>
                        <td className="primary-cell">{row.pagePath === "/" ? "Homepage" : row.pagePath}</td>
                        <td>{formatNumber(row.users)}</td>
                        <td>{formatNumber(row.sessions)}</td>
                        <td>{formatNumber(row.pageViews)}</td>
                        <td>{formatPercent(row.engagementRate, 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <EmptyState title="No page data available" description="GA4 page-level performance will appear here when available." />}
          </article>

          <article className="panel">
            <PanelTitle title="Opportunities to review" description="Signals from Search Console and GA4" icon={Lightbulb} />
            {opportunities.length ? (
              <div className="opportunity-list">
                {opportunities.slice(0, 4).map((item, index) => (
                  <div className={"opportunity " + item.tone} key={item.type + index}>
                    <span>{item.type}</span>
                    <b>{item.title}</b>
                    <p>{item.description}</p>
                  </div>
                ))}
              </div>
            ) : <EmptyState title="No flagged opportunities" description="New search and content signals will appear here as data accumulates." />}
          </article>
        </section>

        <section className="content-grid">
          <article className="panel">
            <PanelTitle title="Visitors by country" description="Top countries by active users" icon={Globe2} />
            {loading.traffic ? <LoadingState /> : countries.length ? (
              <div className="bar-list country-list">
                {countries.slice(0, 7).map((row) => (
                  <div className="bar-item" key={row.country}>
                    <div className="bar-label"><b>{row.country}</b><strong>{formatNumber(row.users)}</strong></div>
                    <div className="bar-track"><span style={{ width: ((Number(row.users || 0) / maxCountryUsers) * 100) + "%" }} /></div>
                    <small>{formatNumber(row.sessions)} sessions · {formatNumber(row.pageviews)} page views</small>
                  </div>
                ))}
              </div>
            ) : <EmptyState title="No country data" description="Geographic data will appear when GA4 reports visits." />}
          </article>

          <article className="panel">
            <PanelTitle title="Devices" description="How people access the website" icon={Monitor} />
            {loading.traffic ? <LoadingState /> : devices.length ? (
              <div className="device-grid">
                {devices.map((row) => {
                  const Icon = row.device === "mobile" ? Smartphone : Monitor;
                  return (
                    <div className="device-card" key={row.device}>
                      <span className="device-icon"><Icon size={19} /></span>
                      <b>{row.device.charAt(0).toUpperCase() + row.device.slice(1)}</b>
                      <strong>{formatNumber(row.users)}</strong>
                      <small>{formatNumber(row.sessions)} sessions</small>
                    </div>
                  );
                })}
              </div>
            ) : <EmptyState title="No device data" description="Device categories will appear when GA4 reports visits." />}
          </article>
        </section>

        <section className="panel conversion-panel" id="conversions">
          <PanelTitle eyebrow="PATIENT JOURNEY" title="Conversion tracking" description="Separating measurable website actions from confirmed appointments." icon={CalendarCheck} />
          <div className="conversion-grid">
            {conversionItems.map((item) => (
              <div className="conversion-step" key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
                <small>{item.detail}</small>
              </div>
            ))}
          </div>
          <div className={"tracking-note " + (contactEvents ? "tracking-ok" : "")}>
            <MessageCircle size={17} />
            <div>
              <b>{contactEvents ? "Contact events are being recorded" : "Contact events are not configured yet"}</b>
              <p>{contactEvents ? "GA4 has recorded " + formatNumber(contactEvents) + " contact actions in this period. These are enquiries, not confirmed consultations." : "Add click_whatsapp, click_phone and contact_submit events to GA4 to measure enquiry intent. Confirmed consultations and patients need a separate appointment record or CRM signal."}</p>
            </div>
          </div>
        </section>

        <footer className="page-footer">
          <span className="footer-brand"><Activity size={15} /> Website Performance Hub</span>
          <span>GA4 + Google Search Console · drastritmucaj.com</span>
          <span>Reporting ends yesterday for GA4; Search Console uses its latest settled date.</span>
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
