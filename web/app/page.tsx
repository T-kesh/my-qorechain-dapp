"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  Activity,
  Shield,
  Fingerprint,
  ScanLine,
  GitBranch,
  Code2,
  Upload,
  Search,
  ChevronRight,
  ChevronDown,
  Check,
  CheckCircle2,
  X,
  FileCode2,
  LockKeyhole,
  Download,
  BookOpen,
  History,
  Layers,
  ListChecks,
  Menu,
  Plus,
  Trash2,
  ExternalLink,
  Loader2,
  AlertTriangle,
  ArrowUpRight,
  CircleHelp,
} from "lucide-react";
import {
  RULES,
  ENGINE_VERSION,
  LIMITS,
  createReport,
  verifyBundle,
  posture,
  migrationPlan,
  compareReports,
  toSarif,
  validateFiles,
  type EvidenceBundle,
  type EvidenceReceipt,
  type SourceFile,
} from "../../scanner/src/report";
import { scanLocally } from "../lib/local-scan";
import { SAMPLES, MIGRATED_SAMPLE } from "../lib/samples";
import { EvidencePanel } from "../components/EvidencePanel";

type View =
  "workspace" | "migration" | "evidence" | "history" | "rules" | "guide";
type Mode = "paste" | "upload" | "github";
const NAV = [
  { id: "workspace", title: "Scan workspace", icon: ScanLine },
  { id: "migration", title: "Migration plan", icon: ListChecks },
  { id: "evidence", title: "Verify evidence", icon: Fingerprint },
  { id: "history", title: "Report history", icon: History },
  { id: "rules", title: "Detection rules", icon: Layers },
] as const;
function saveFile(name: string, value: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function shortDate(date: string) {
  return new Date(date).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Home() {
  const [view, setView] = useState<View>("workspace");
  const [mode, setMode] = useState<Mode>("paste");
  const [language, setLanguage] = useState<keyof typeof SAMPLES>("solidity");
  const [code, setCode] = useState(SAMPLES.solidity.content);
  const [path, setPath] = useState(SAMPLES.solidity.path);
  const [files, setFiles] = useState<SourceFile[]>([]);
  const [repo, setRepo] = useState("");
  const [bundle, setBundle] = useState<EvidenceBundle | null>(null);
  const [baseline, setBaseline] = useState<EvidenceBundle | null>(null);
  const [history, setHistory] = useState<EvidenceBundle[]>([]);
  const [remember, setRemember] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const [mobile, setMobile] = useState(false);
  const [ruleQuery, setRuleQuery] = useState("");
  const importRef = useRef<HTMLInputElement>(null);
  const baselineRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLElement>(null);
  const running = useRef(false);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const enabled = localStorage.getItem("qorescan.remember.v2") === "true";
        if (enabled) {
          const raw = localStorage.getItem("qorescan.history.v2");
          if (raw && raw.length < 5000000) {
            const saved: unknown = JSON.parse(raw);
            if (Array.isArray(saved)) {
              const valid = await Promise.allSettled(
                saved.slice(0, 15).map(verifyBundle),
              );
              if (active)
                setHistory(
                  valid.flatMap((item) =>
                    item.status === "fulfilled" ? [item.value] : [],
                  ),
                );
            }
          }
        }
        if (active) setRemember(enabled);
      } catch {
        if (active)
          setStatus(
            "Saved history could not be restored. Your current scan is unaffected.",
          );
      } finally {
        if (active) setHydrated(true);
      }
    }
    void restore();
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("qorescan.remember.v2", String(remember));
      if (remember)
        localStorage.setItem(
          "qorescan.history.v2",
          JSON.stringify(history.slice(0, 15)),
        );
      else localStorage.removeItem("qorescan.history.v2");
    } catch {
      setStatus(
        "Device storage is full or unavailable. Export important reports to keep them.",
      );
    }
  }, [history, remember, hydrated]);

  function navigate(next: View) {
    setView(next);
    setMobile(false);
    setError("");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function accept(next: EvidenceBundle) {
    setBundle(next);
    setSelected(0);
    setFilter("all");
    setQuery("");
    setHistory((prev) =>
      [next, ...prev.filter((item) => item.digest !== next.digest)].slice(
        0,
        15,
      ),
    );
  }
  function rememberReceipt(receipt: EvidenceReceipt) {
    const digest = bundle?.digest;
    const update = (item: EvidenceBundle) =>
      item.digest !== digest
        ? item
        : {
            ...item,
            receipts: [
              receipt,
              ...(item.receipts || []).filter(
                (r) =>
                  !(
                    r.kind === receipt.kind &&
                    r.transactionHash === receipt.transactionHash &&
                    r.registry === receipt.registry
                  ),
              ),
            ].slice(0, 10),
          };
    setBundle((previous) => (previous ? update(previous) : previous));
    setHistory((previous) => previous.map(update));
  }
  async function runScan(override?: { files: SourceFile[]; target: string }) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      let next: EvidenceBundle;
      if (mode === "github" && !override) {
        if (!repo.trim())
          throw new Error("Enter a public GitHub repository URL.");
        setStatus(
          "Pinning repository revision and downloading supported files…",
        );
        const response = await fetch("/api/repo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: repo.trim() }),
          signal: AbortSignal.timeout(70000),
        });
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "Repository scan failed.");
        next = await verifyBundle(data);
      } else {
        const source =
          override?.files ||
          (mode === "upload" ? files : [{ path, content: code }]);
        validateFiles(source);
        setStatus("Scanning privately on your device…");
        next = await scanLocally(
          source,
          override?.target ||
            (mode === "paste" ? path : `${files.length} uploaded files`),
        );
      }
      accept(next);
      setView("workspace");
      setStatus("Scan complete. Your evidence report is ready.");
      setTimeout(
        () =>
          resultRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          }),
        100,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Scan failed.");
      setStatus("");
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  async function upload(input: FileList | null) {
    if (!input) return;
    setError("");
    try {
      const incoming = [...input];
      if (incoming.length + files.length > LIMITS.files)
        throw new Error("Select at most 200 files.");
      if (incoming.some((f) => f.size > LIMITS.fileBytes))
        throw new Error("Each source file must be under 200 KB.");
      const read = await Promise.all(
        incoming.map(async (f) => ({
          path: f.webkitRelativePath || f.name,
          content: await f.text(),
        })),
      );
      const next = [...files, ...read];
      validateFiles(next);
      setFiles(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read files.");
    }
  }
  async function importReport(file: File | undefined, asBaseline = false) {
    if (!file) return;
    setError("");
    try {
      if (file.size > LIMITS.reportBytes)
        throw new Error("Report exceeds the 5 MB import limit.");
      const verified = await verifyBundle(JSON.parse(await file.text()));
      if (asBaseline) {
        setBaseline(verified);
        setStatus("Baseline fingerprint verified. Comparison is ready.");
      } else {
        accept(verified);
        navigate("evidence");
        setStatus(
          "Report fingerprint verified locally. Check its chain receipt below.",
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid report file.");
    }
  }
  async function migrationDemo() {
    setError("");
    setBusy(true);
    try {
      const old = await createReport(
        [{ ...SAMPLES.solidity }],
        "LegacyVault migration baseline",
      );
      setBaseline(old);
      setCode(MIGRATED_SAMPLE);
      setPath("contracts/LegacyVault.sol");
      setLanguage("solidity");
      setMode("paste");
      const next = await scanLocally(
        [{ path: "contracts/LegacyVault.sol", content: MIGRATED_SAMPLE }],
        "Illustrative PQC migration",
      );
      accept(next);
      navigate("migration");
      setStatus(
        "Demonstration loaded. This compares two illustrative implementations; it is not an automatically applied fix.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Demo failed.");
    } finally {
      setBusy(false);
    }
  }
  const result = bundle?.report.result;
  const findings =
    result?.findings.filter(
      (f) =>
        (filter === "all" || f.severity === filter) &&
        `${f.title} ${f.file} ${f.ruleId}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    ) || [];
  const finding =
    findings[Math.min(selected, Math.max(0, findings.length - 1))];
  const plan = result ? migrationPlan(result.findings) : [];
  const delta =
    baseline && result ? compareReports(baseline.report.result, result) : null;
  const risk = result ? posture(result) : null;
  const changedScope =
    baseline &&
    bundle &&
    baseline.report.files
      .map((f) => f.path)
      .sort()
      .join("\n") !==
      bundle.report.files
        .map((f) => f.path)
        .sort()
        .join("\n");
  const actionable = result
    ? result.findings.filter((f) => f.severity !== "info").length
    : 0;

  return (
    <div className="app-shell">
      <input
        ref={importRef}
        type="file"
        accept=".json"
        hidden
        onChange={(e) => {
          void importReport(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={baselineRef}
        type="file"
        accept=".json"
        hidden
        onChange={(e) => {
          void importReport(e.target.files?.[0], true);
          e.target.value = "";
        }}
      />
      {mobile && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={`sidebar ${mobile ? "open" : ""}`}>
        <a
          href="#"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            navigate("workspace");
          }}
        >
          <Image
            src="/icon.svg"
            alt=""
            width={42}
            height={42}
            className="brand-mark"
          />
          <span>
            qore<span className="mint">scan</span>
            <small>QUANTUM MIGRATION LAB</small>
          </span>
        </a>
        <div className="workspace-label">
          YOUR WORKSPACE <span className="tag tiny">v{ENGINE_VERSION}</span>
        </div>
        <nav aria-label="Main navigation">
          {NAV.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${view === item.id ? "active" : ""}`}
              onClick={() => navigate(item.id)}
              aria-current={view === item.id ? "page" : undefined}
            >
              <item.icon size={19} />
              <span>{item.title}</span>
              {item.id === "history" && history.length > 0 && (
                <span className="nav-count">{history.length}</span>
              )}
              {view === item.id && <ChevronRight size={15} />}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <div className="mini-orbit">
            <Fingerprint size={28} />
          </div>
          <h3>Trust the evidence.</h3>
          <p>Inspect the code. Track the migration. Verify the fingerprint.</p>
          <button onClick={() => navigate("guide")} className="text-link">
            How it works <CircleHelp size={14} />
          </button>
        </div>
        <div className="sidebar-bottom">
          <span className="network-icon">
            <GitBranch size={16} />
          </span>
          <div>
            QoreChain Diana<small>Testnet · chain 9800</small>
          </div>
          <a
            href="https://docs.qorechain.io/"
            target="_blank"
            rel="noreferrer"
            aria-label="QoreChain documentation"
          >
            <ExternalLink size={15} />
          </a>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-menu"
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
            >
              <Menu size={21} />
            </button>
            <Image
              src="/icon.svg"
              alt=""
              width={24}
              height={24}
              className="mobile-brand-mark"
            />
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>
              {view === "guide"
                ? "How it works"
                : NAV.find((n) => n.id === view)?.title}
            </strong>
          </div>
          <div className="topbar-actions">
            <span className="local-badge">
              <LockKeyhole size={14} /> Local-first
            </span>
            <button
              className="button small secondary"
              onClick={() => importRef.current?.click()}
            >
              <Fingerprint size={15} />
              Import report
            </button>
          </div>
        </header>
        <main data-ready={hydrated}>
          {view === "workspace" && (
            <>
              <section className="hero">
                <div>
                  <div className="hero-kicker">
                    <span className="pill-dot" /> THE NEXT ERA OF CODE SECURITY
                  </div>
                  <h1>
                    Find the risk.
                    <br />
                    <span>Prove the progress.</span>
                  </h1>
                  <p>
                    Map classical cryptography in your code. Build a migration
                    plan.
                    <br className="desktop-break" /> Leave a verifiable trail on
                    QoreChain.
                  </p>
                  <div className="hero-features">
                    <span>
                      <LockKeyhole size={15} /> Private local scans
                    </span>
                    <span>
                      <FileCode2 size={15} /> 3 languages
                    </span>
                    <span>
                      <Fingerprint size={15} /> On-chain evidence
                    </span>
                  </div>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="orbit orbit-three" />
                  <div className="orbit-node node-one" />
                  <div className="orbit-node node-two" />
                  <Image
                    src="/icon.svg"
                    alt=""
                    width={120}
                    height={120}
                    className="hero-mark"
                  />
                  <span className="art-caption">
                    INSPECT · MIGRATE · VERIFY
                  </span>
                </div>
              </section>
              <div className="workflow-strip">
                <span>
                  <b>01</b> Inspect source
                </span>
                <ChevronRight size={14} />
                <span>
                  <b>02</b> Plan migration
                </span>
                <ChevronRight size={14} />
                <span>
                  <b>03</b> Verify evidence
                </span>
                <button onClick={() => void migrationDemo()} disabled={busy}>
                  Try migration demo <Activity size={15} />
                </button>
              </div>
              <section className="panel scan-panel">
                <div className="panel-top">
                  <div>
                    <h2>Start an inspection</h2>
                    <p className="muted">
                      Make cryptographic exposure visible, one codebase at a
                      time.
                    </p>
                  </div>
                  <span className="tag mint-tag">
                    <Code2 size={13} />
                    {RULES.length} detection rules
                  </span>
                </div>
                <div
                  className="input-tabs"
                  role="tablist"
                  aria-label="Source input"
                >
                  {(
                    [
                      { id: "paste", label: "Paste code", icon: Code2 },
                      { id: "upload", label: "Upload files", icon: Upload },
                      {
                        id: "github",
                        label: "GitHub repository",
                        icon: GitBranch,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      role="tab"
                      aria-selected={mode === tab.id}
                      className={mode === tab.id ? "active" : ""}
                      onClick={() => {
                        setMode(tab.id);
                        setError("");
                      }}
                    >
                      <tab.icon size={17} />
                      {tab.label}
                      {tab.id === "upload" && files.length > 0 && (
                        <span className="nav-count">{files.length}</span>
                      )}
                    </button>
                  ))}
                </div>
                {mode === "paste" && (
                  <div className="editor-wrap">
                    <div className="editor-toolbar">
                      <div className="file-label">
                        <FileCode2 size={15} />
                        <label htmlFor="source-path" className="sr-only">
                          Source file path
                        </label>
                        <input
                          id="source-path"
                          value={path}
                          onChange={(e) => setPath(e.target.value)}
                          aria-label="Source file path"
                        />
                      </div>
                      <div className="editor-controls">
                        <label className="sr-only" htmlFor="language">
                          Sample language
                        </label>
                        <select
                          id="language"
                          value={language}
                          onChange={(e) => {
                            const lang = e.target.value as keyof typeof SAMPLES;
                            setLanguage(lang);
                            setCode(SAMPLES[lang].content);
                            setPath(SAMPLES[lang].path);
                          }}
                        >
                          <option value="solidity">Solidity</option>
                          <option value="rust">Rust</option>
                          <option value="js">TypeScript / JavaScript</option>
                        </select>
                        <button
                          className="text-link"
                          onClick={() => {
                            setCode(SAMPLES[language].content);
                            setPath(SAMPLES[language].path);
                          }}
                        >
                          Load sample
                        </button>
                      </div>
                    </div>
                    <div className="editor-body">
                      <pre aria-hidden="true" className="line-gutter">
                        {code
                          .split("\n")
                          .map((_, i) => i + 1)
                          .join("\n")}
                      </pre>
                      <textarea
                        spellCheck={false}
                        aria-label="Source code"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                            e.preventDefault();
                            void runScan();
                          }
                        }}
                      />
                    </div>
                    <div className="editor-status">
                      <span>UTF-8 · {code.split("\n").length} lines</span>
                      <span>Heuristic analysis · no code execution</span>
                    </div>
                  </div>
                )}
                {mode === "upload" && (
                  <div
                    className="upload-area"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      void upload(e.dataTransfer.files);
                    }}
                  >
                    <div className="upload-icon">
                      <Upload size={27} />
                    </div>
                    <h3>Your source stays on your device.</h3>
                    <p className="muted">
                      Drop source files here, or choose files to inspect.
                      <br />
                      .sol, .rs, .ts, .tsx, .js, .jsx, .mjs · 200 KB each · 2 MB
                      total
                    </p>
                    <label className="button secondary upload-button">
                      <Plus size={17} />
                      Choose files
                      <input
                        type="file"
                        multiple
                        accept=".sol,.rs,.ts,.tsx,.js,.jsx,.mjs"
                        onChange={(e) => {
                          void upload(e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    {files.length > 0 && (
                      <div className="upload-list">
                        {files.map((f, i) => (
                          <div key={f.path}>
                            <FileCode2 size={16} />
                            <span>{f.path}</span>
                            <small>
                              {(
                                new TextEncoder().encode(f.content).length /
                                1024
                              ).toFixed(1)}{" "}
                              KB
                            </small>
                            <button
                              className="icon-button"
                              aria-label={`Remove ${f.path}`}
                              onClick={() =>
                                setFiles((prev) =>
                                  prev.filter((_, j) => j !== i),
                                )
                              }
                            >
                              <X size={15} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {mode === "github" && (
                  <div className="repo-input">
                    <div className="upload-icon">
                      <GitBranch size={27} />
                    </div>
                    <h3>Inspect a public repository.</h3>
                    <p className="muted">
                      We pin the default branch to a commit and report every
                      skipped source file.
                    </p>
                    <label htmlFor="repo-url" className="field-label">
                      Public repository URL
                    </label>
                    <input
                      id="repo-url"
                      type="url"
                      placeholder="https://github.com/owner/repository"
                      value={repo}
                      onChange={(e) => setRepo(e.target.value)}
                    />
                    <p className="privacy-note">
                      <CircleHelp size={15} />
                      GitHub scans run on this server and contact GitHub. Only
                      pasted code and uploads stay entirely in your browser.
                    </p>
                  </div>
                )}
                <div className="scan-footer">
                  <p>
                    <LockKeyhole size={15} />
                    {mode === "github"
                      ? "Public source · commit-pinned evidence"
                      : "Browser-only analysis · no source uploads"}
                  </p>
                  <button
                    className="button primary"
                    disabled={busy}
                    onClick={() => void runScan()}
                  >
                    {busy ? (
                      <Loader2 className="spin" size={18} />
                    ) : (
                      <ScanLine size={18} />
                    )}{" "}
                    {busy ? "Inspecting…" : "Inspect code"}
                    <kbd>⌘ ↵</kbd>
                  </button>
                </div>
              </section>
            </>
          )}
          {view !== "workspace" && (
            <div className="page-heading">
              <p className="eyebrow">QORESCAN / {view.toUpperCase()}</p>
              <h1>
                {view === "migration"
                  ? "A plan, not just a score."
                  : view === "evidence"
                    ? "Verify. Don’t take our word."
                    : view === "history"
                      ? "Your inspection trail."
                      : view === "rules"
                        ? "Know what we look for."
                        : "From source to evidence."}
              </h1>
              <p className="muted">
                {view === "migration"
                  ? "Prioritised work with explicit acceptance criteria. Review every change before deploying."
                  : view === "evidence"
                    ? "Verify a report’s fingerprint locally, then check its public receipt."
                    : view === "history"
                      ? "Reports contain source snippets. Device persistence is optional and off by default."
                      : view === "rules"
                        ? "Transparent patterns, clear limitations. No hidden model or invented certainty."
                        : "A practical workflow for quantum-migration discovery and verifiable progress."}
              </p>
            </div>
          )}
          {error && (
            <div className="notice danger" role="alert">
              <AlertTriangle size={19} />
              <span>{error}</span>
              <button
                aria-label="Dismiss error"
                className="icon-button"
                onClick={() => setError("")}
              >
                <X size={16} />
              </button>
            </div>
          )}
          {status && (
            <div className="status-line" role="status">
              {busy ? (
                <Loader2 className="spin" size={15} />
              ) : (
                <CheckCircle2 size={15} />
              )}{" "}
              {status}
            </div>
          )}
          {bundle &&
            result &&
            (view === "workspace" ||
              view === "migration" ||
              view === "evidence") && (
              <>
                <section ref={resultRef} className="report-heading">
                  <div>
                    <p className="eyebrow">INSPECTION REPORT</p>
                    <h2>{bundle.report.target}</h2>
                    <p className="muted">
                      {shortDate(bundle.report.createdAt)} · Engine{" "}
                      {bundle.report.engine}
                      {bundle.report.source.commit && (
                        <>
                          {" "}
                          ·{" "}
                          <a
                            href={`${bundle.report.source.repository}/tree/${bundle.report.source.commit}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-link"
                          >
                            Commit {bundle.report.source.commit.slice(0, 8)}
                            <ExternalLink size={12} />
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="button-row">
                    <button
                      className="button small secondary"
                      onClick={() => saveFile("qorescan-evidence.json", bundle)}
                    >
                      <Download size={15} />
                      Evidence JSON
                    </button>
                    <button
                      className="button small ghost"
                      onClick={() =>
                        saveFile("qorescan.sarif.json", toSarif(bundle.report))
                      }
                    >
                      SARIF
                    </button>
                  </div>
                </section>
                <div className="metrics-grid">
                  <div className="metric">
                    <span>DETECTED EXPOSURE</span>
                    <strong className={risk?.tone}>
                      {actionable}
                      <small> findings</small>
                    </strong>
                    <p className={risk?.tone}>{risk?.label}</p>
                  </div>
                  <div className="metric">
                    <span>ANALYSIS COVERAGE</span>
                    <strong>
                      {result.coverage?.scanned || 0}
                      <small> / {result.coverage?.submitted || 0} files</small>
                    </strong>
                    <p>
                      {result.coverage?.lines.toLocaleString() || 0} lines
                      inspected
                    </p>
                  </div>
                  <div className="metric">
                    <span>MIGRATION TASKS</span>
                    <strong>
                      {plan.length}
                      <small> rule groups</small>
                    </strong>
                    <button
                      className="text-link"
                      onClick={() => navigate("migration")}
                    >
                      Open migration plan
                      <ChevronRight size={14} />
                    </button>
                  </div>
                  <div className="metric">
                    <span>PATTERN SCORE</span>
                    <strong>
                      {result.score}
                      <small> / 100</small>
                    </strong>
                    <p>Heuristic index, not a safety rating</p>
                  </div>
                </div>
                {result.coverage && !result.coverage.complete && (
                  <details className="notice warning coverage-notice">
                    <summary>
                      <AlertTriangle size={17} />
                      Partial coverage · {result.coverage.skipped.length}{" "}
                      skipped files
                    </summary>
                    <ul>
                      {result.coverage.skipped.map((s, i) => (
                        <li key={i}>
                          <code>{s.path}</code> — {s.reason}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                {view === "workspace" && (
                  <section className="panel findings-panel">
                    <div className="panel-top">
                      <div>
                        <h2>Cryptography inventory</h2>
                        <p className="muted">
                          Review each finding in context. Informational
                          observations are separated from migration work.
                        </p>
                      </div>
                      <span className="tag">
                        {result.findings.length} observations
                      </span>
                    </div>
                    <div className="findings-toolbar">
                      <div className="filter-tabs">
                        {["all", "high", "medium", "low", "info"].map(
                          (severity) => (
                            <button
                              key={severity}
                              className={filter === severity ? "active" : ""}
                              onClick={() => {
                                setFilter(severity);
                                setSelected(0);
                              }}
                            >
                              {severity === "all"
                                ? "All"
                                : severity.charAt(0).toUpperCase() +
                                  severity.slice(1)}
                              <span>
                                {severity === "all"
                                  ? result.findings.length
                                  : result.counts[
                                      severity as keyof typeof result.counts
                                    ]}
                              </span>
                            </button>
                          ),
                        )}
                      </div>
                      <div className="search-input">
                        <Search size={16} />
                        <input
                          placeholder="Search findings…"
                          aria-label="Search findings"
                          value={query}
                          onChange={(e) => {
                            setQuery(e.target.value);
                            setSelected(0);
                          }}
                        />
                      </div>
                    </div>
                    {finding ? (
                      <div className="findings-layout">
                        <div className="findings-list">
                          {findings.map((f, i) => (
                            <button
                              key={`${f.file}-${f.ruleId}-${f.line}-${i}`}
                              className={`finding-item ${finding === f ? "selected" : ""}`}
                              onClick={() => setSelected(i)}
                            >
                              <div>
                                <span className={`severity ${f.severity}`}>
                                  {f.severity}
                                </span>
                                <code>{f.ruleId}</code>
                              </div>
                              <h3>{f.title}</h3>
                              <p>
                                <FileCode2 size={13} />
                                {f.file}:{f.line}
                              </p>
                            </button>
                          ))}
                        </div>
                        <article className="finding-detail">
                          <div className="detail-top">
                            <span className={`severity ${finding.severity}`}>
                              {finding.severity}
                            </span>
                            <code>{finding.ruleId}</code>
                          </div>
                          <h3>{finding.title}</h3>
                          <p className="source-location">
                            {finding.file} · line {finding.line}
                          </p>
                          <pre className="snippet">
                            <span>{finding.line}</span>
                            <code>{finding.snippet}</code>
                          </pre>
                          <h4>Why this matters</h4>
                          <p>{finding.why}</p>
                          <h4>Migration direction</h4>
                          <p>{finding.fix}</p>
                          <div className="detail-note">
                            <CircleHelp size={16} />A textual match requires
                            review. Its presence alone does not establish
                            exploitability.
                          </div>
                          <button
                            className="text-link"
                            onClick={() => navigate("migration")}
                          >
                            View migration tasks
                            <ChevronRight size={15} />
                          </button>
                        </article>
                      </div>
                    ) : (
                      <div className="empty-state">
                        <CheckCircle2 size={34} />
                        <h3>
                          {result.findings.length
                            ? "No matching observations"
                            : "No flagged patterns in the inspected source"}
                        </h3>
                        <p>
                          Unknown algorithms, dependencies, and chain-level
                          risks may still exist. This is not a security
                          certification.
                        </p>
                      </div>
                    )}
                  </section>
                )}
                {view === "migration" && (
                  <>
                    <section className="panel comparison">
                      <div className="panel-top">
                        <div>
                          <h2>Measure the change</h2>
                          <p className="muted">
                            Compare against a verified baseline report. Code
                            movement alone is not counted as a fix.
                          </p>
                        </div>
                        <button
                          className="button secondary small"
                          onClick={() => baselineRef.current?.click()}
                        >
                          Import baseline
                        </button>
                      </div>
                      {delta ? (
                        <>
                          <div className="comparison-stats">
                            <div>
                              <strong className="success">
                                {
                                  delta.resolved.filter(
                                    (f) => f.severity !== "info",
                                  ).length
                                }
                              </strong>
                              <span>Removed observations</span>
                            </div>
                            <div>
                              <strong className="warning">
                                {
                                  delta.introduced.filter(
                                    (f) => f.severity !== "info",
                                  ).length
                                }
                              </strong>
                              <span>New observations</span>
                            </div>
                            <div>
                              <strong>{delta.persistent}</strong>
                              <span>Unchanged observations</span>
                            </div>
                          </div>
                          <p className="muted">
                            Baseline: {baseline?.report.target}. Removed
                            patterns are candidates for review, not proof of a
                            secure fix.
                          </p>
                          {changedScope && (
                            <div className="notice warning">
                              File paths differ between reports. Removed files
                              can explain disappearing findings; compare
                              equivalent source coverage.
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="inline-empty">
                          Import an earlier evidence JSON or{" "}
                          <button
                            className="text-link"
                            onClick={() => {
                              setBaseline(bundle);
                              setStatus(
                                "Current report saved as baseline. Run another inspection to compare.",
                              );
                            }}
                          >
                            use this report as baseline
                          </button>
                          .
                        </div>
                      )}
                    </section>
                    <div className="migration-list">
                      {plan.length ? (
                        plan.map((task, i) => (
                          <article
                            className="panel migration-task"
                            key={task.ruleId}
                          >
                            <div className="task-order">
                              {String(i + 1).padStart(2, "0")}
                            </div>
                            <div>
                              <div className="task-heading">
                                <span className={`severity ${task.severity}`}>
                                  {task.severity}
                                </span>
                                <code>{task.ruleId}</code>
                                <span className="muted">
                                  {task.occurrences} occurrences ·{" "}
                                  {task.files.length} files
                                </span>
                              </div>
                              <h3>{task.title}</h3>
                              <p>{task.action}</p>
                              <details>
                                <summary>
                                  Acceptance criteria and affected files{" "}
                                  <ChevronDown size={15} />
                                </summary>
                                <p className="muted">{task.acceptance}</p>
                                <ul>
                                  {task.files.map((f) => (
                                    <li key={f}>
                                      <code>{f}</code>
                                    </li>
                                  ))}
                                </ul>
                              </details>
                            </div>
                          </article>
                        ))
                      ) : (
                        <div className="panel empty-state">
                          <CheckCircle2 size={34} />
                          <h3>No migration tasks from the current rule set.</h3>
                          <p>
                            Continue with dependency, architecture, and
                            authorization review.
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                )}
                {view === "evidence" && (
                  <EvidencePanel
                    key={bundle.digest}
                    bundle={bundle}
                    onReceipt={rememberReceipt}
                  />
                )}
                <div className="report-caveat">
                  <Shield size={16} />
                  <p>
                    Discovery, not certification. QoreScan inspects source
                    patterns; it does not establish quantum resistance, audit
                    business logic, or verify dependency behaviour.
                  </p>
                </div>
              </>
            )}
          {!bundle && (view === "migration" || view === "evidence") && (
            <section className="panel empty-state">
              <Fingerprint size={38} />
              <h2>
                {view === "evidence"
                  ? "Bring your evidence."
                  : "Start with an inspection."}
              </h2>
              <p>
                {view === "evidence"
                  ? "Import a QoreScan evidence JSON to check its fingerprint and chain receipt."
                  : "Scan your source to generate prioritised migration tasks."}
              </p>
              <div className="button-row">
                <button
                  className="button primary"
                  onClick={() => navigate("workspace")}
                >
                  Inspect code
                </button>
                <button
                  className="button secondary"
                  onClick={() => importRef.current?.click()}
                >
                  Import evidence JSON
                </button>
              </div>
            </section>
          )}
          {view === "history" && (
            <section className="panel">
              <div className="panel-top history-controls">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={remember}
                    disabled={!hydrated}
                    onChange={(e) => setRemember(e.target.checked)}
                  />
                  Remember reports on this device
                </label>
                <button
                  className="button ghost small"
                  onClick={() => {
                    setHistory([]);
                    try {
                      localStorage.removeItem("qorescan_audit_history");
                    } catch {}
                    setStatus(
                      "History cleared. Downloaded files and public chain receipts are unaffected.",
                    );
                  }}
                >
                  <Trash2 size={15} />
                  Clear history
                </button>
              </div>
              <p className="history-privacy muted">
                Up to 15 reports. Reports include matched source snippets; turn
                persistence off to remove saved history. Full source files are
                never saved in history.
              </p>
              {history.length ? (
                <div className="history-list">
                  {history.map((item) => (
                    <div className="history-row" key={item.digest}>
                      <span className="icon-box">
                        <FileCode2 size={19} />
                      </span>
                      <div>
                        <h3>{item.report.target}</h3>
                        <p>
                          {shortDate(item.report.createdAt)} ·{" "}
                          {item.report.result.coverage?.scanned} files ·{" "}
                          {item.digest.slice(0, 12)}…
                        </p>
                      </div>
                      <span
                        className={`tag ${posture(item.report.result).tone}`}
                      >
                        {item.report.result.counts.high +
                          item.report.result.counts.medium +
                          item.report.result.counts.low +
                          item.report.result.counts.critical}{" "}
                        findings
                      </span>
                      <button
                        className="button small secondary"
                        onClick={() => {
                          accept(item);
                          navigate("workspace");
                        }}
                      >
                        Open
                      </button>
                      <button
                        className="icon-button"
                        aria-label={`Delete report ${item.report.target}`}
                        onClick={() =>
                          setHistory((prev) =>
                            prev.filter((h) => h.digest !== item.digest),
                          )
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <History size={34} />
                  <h3>A clean slate.</h3>
                  <p>
                    Completed inspections appear here. Export a report to keep
                    an independent copy.
                  </p>
                </div>
              )}
            </section>
          )}
          {view === "rules" && (
            <>
              <div className="rules-intro panel">
                <div>
                  <Layers size={25} />
                  <strong>{RULES.length} transparent rules</strong>
                  <span>Solidity · Rust · TypeScript / JavaScript</span>
                </div>
                <div className="search-input">
                  <Search size={16} />
                  <input
                    placeholder="Search detection rules…"
                    aria-label="Search detection rules"
                    value={ruleQuery}
                    onChange={(e) => setRuleQuery(e.target.value)}
                  />
                </div>
              </div>
              <div className="rules-grid">
                {RULES.filter((r) =>
                  `${r.id} ${r.language} ${r.title}`
                    .toLowerCase()
                    .includes(ruleQuery.toLowerCase()),
                ).map((rule) => (
                  <article className="panel rule-card" key={rule.id}>
                    <div>
                      <code>{rule.id}</code>
                      <span className={`severity ${rule.severity}`}>
                        {rule.severity}
                      </span>
                    </div>
                    <h3>{rule.title}</h3>
                    <p>{rule.why}</p>
                    <details>
                      <summary>Detection pattern and migration advice</summary>
                      <pre>{rule.pattern.toString()}</pre>
                      <p>{rule.fix}</p>
                    </details>
                    <span className="rule-language">{rule.language}</span>
                  </article>
                ))}
              </div>
            </>
          )}
          {view === "guide" && (
            <div className="guide-grid">
              {[
                {
                  icon: ScanLine,
                  title: "Inspect privately",
                  text: "Pasted code and uploaded files are analysed by a browser worker. No source is sent to our server. GitHub scans are different: the server downloads public source at a fixed commit, reports gaps, and returns the findings.",
                },
                {
                  icon: ListChecks,
                  title: "Plan a real migration",
                  text: "Review each finding in its authorization context. Choose an appropriate post-quantum or hybrid design, bind signatures to the chain, contract, action, nonce and expiry, and test invalid and replayed signatures. Scores alone cannot demonstrate protection.",
                },
                {
                  icon: Fingerprint,
                  title: "Keep checkable evidence",
                  text: "The evidence JSON binds findings, coverage, source-file SHA-256 fingerprints, engine version and time. Importing recomputes a deterministic digest. Changing any report field breaks that integrity check. The full source is not included, but matched snippets are.",
                },
                {
                  icon: Shield,
                  title: "Anchor on QoreChain",
                  text: "QoreX can submit a native hybrid-signed self-transfer with the digest in its memo. Anyone with the report and transaction hash can check the committed receipt. The optional EVM registry provides a second path. Both use testnet funds and require wallet approval.",
                },
              ].map((item) => (
                <article className="panel guide-card" key={item.title}>
                  <span className="icon-box">
                    <item.icon size={24} />
                  </span>
                  <h2>{item.title}</h2>
                  <p>{item.text}</p>
                </article>
              ))}
              <div className="panel guide-card wide">
                <h2>Know the boundary.</h2>
                <p>
                  No whole-program analysis, dependency resolution or formal
                  verification. The scanner can miss aliases, dynamic code,
                  string interpolation, nested Rust constructs and unfamiliar
                  libraries. A clear report is evidence of what was inspected,
                  not evidence that everything is safe.
                </p>
                <div className="button-row">
                  <a
                    className="button secondary"
                    href="https://docs.qorechain.io/developer-guide/evm-precompiles/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    QoreChain PQC documentation
                    <ExternalLink size={15} />
                  </a>
                  <button
                    className="button primary"
                    disabled={busy}
                    onClick={() => void migrationDemo()}
                  >
                    Try the migration demonstration
                  </button>
                </div>
              </div>
            </div>
          )}
          <footer className="app-footer">
            <span>
              <Shield size={14} /> QoreScan · independent community project
            </span>
            <button className="text-link" onClick={() => navigate("guide")}>
              Methodology & limitations
              <BookOpen size={14} />
            </button>
          </footer>
        </main>
      </div>
    </div>
  );
}
