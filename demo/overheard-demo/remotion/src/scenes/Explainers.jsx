import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

// Two narrated explainer scenes for Overheard. Cue times (seconds) come from the
// narration's word timings in audio/<scene>.words.json, so motion lands on the words.

const C = { green: "#4BCE97", amber: "#F5CD47", red: "#F87168", blue: "#5B8DEF", panel: "#161A23", line: "#2A3040", muted: "#8A94A8" };

const useT = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  // 0→1 spring that starts at `at` seconds.
  const inAt = (at, dur = 0.6) => spring({ frame: frame - at * fps, fps, config: { damping: 200 }, durationInFrames: Math.round(fps * dur) });
  const lin = (a, b) => interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return { t, inAt, lin };
};

const Pop = ({ p, children, style, dy = 24 }) => (
  <div style={{ opacity: p, transform: `translateY(${(1 - p) * dy}px) scale(${0.96 + 0.04 * p})`, ...style }}>{children}</div>
);

const Lozenge = ({ color, children, size = 22 }) => (
  <span style={{ background: `${color}26`, color, border: `2px solid ${color}`, borderRadius: 8, padding: "4px 12px", font: `700 ${size}px Inter, sans-serif`, whiteSpace: "nowrap" }}>{children}</span>
);

const Box = ({ title, active, children, style }) => (
  <div style={{
    background: C.panel, border: `2px solid ${active ? C.blue : C.line}`, borderRadius: 20, padding: 26,
    boxShadow: active ? `0 0 40px ${C.blue}40` : "none", display: "flex", flexDirection: "column", gap: 16, ...style,
  }}>
    <div style={{ font: "700 30px Inter, sans-serif", color: "#fff" }}>{title}</div>
    {children}
  </div>
);

const Step = ({ label, on, color = C.blue }) => (
  <div style={{
    display: "flex", alignItems: "center", gap: 14, padding: "12px 16px", borderRadius: 12,
    background: on > 0.5 ? `${color}22` : "#1E2330", border: `2px solid ${on > 0.5 ? color : "transparent"}`,
    font: "600 26px Inter, sans-serif", color: on > 0.5 ? "#fff" : C.muted, transition: "none",
  }}>
    <span style={{ width: 14, height: 14, borderRadius: 7, background: on > 0.5 ? color : C.line }} />
    {label}
  </div>
);

const Arrow = ({ p, x, y, w }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w * p, height: 4, background: C.blue, borderRadius: 2 }}>
    <div style={{ position: "absolute", right: -2, top: -8, width: 0, height: 0, borderTop: "10px solid transparent", borderBottom: "10px solid transparent", borderLeft: `16px solid ${C.blue}`, opacity: p > 0.9 ? 1 : 0 }} />
  </div>
);

const REVIEWS = ["“Crashes when a parcel hits a train”", "“The falling parcel bug is back”", "“Voice chat drops on a gamepad”", "“The map glitches near the docks”"];

const ROWS = [
  { group: "Train crash", ticket: "HOLC-2", status: ["In beta", C.blue], reply: "A fix is available now in 1.3-beta…" },
  { group: "Falling parcels", ticket: "HOLC-5", status: ["Regression?", C.red], reply: "We fixed this in 1.1, so we're looking into it…" },
  { group: "Map glitch", ticket: "HOLC-9?", unsure: true, status: ["Possible match, check it", C.amber], reply: "No reply drafted" },
];

export const HowItWorks = ({ theme }) => {
  const { t, inAt, lin } = useT();
  const forge = inAt(1.6);
  // Cue times (seconds) from audio/how-it-works.words.json.
  const reviewsIn = (i) => inAt(4.4 + i * 0.22);
  const connector = inAt(7.7), noKey = inAt(9.0), noLogin = inAt(10.0), noIds = inAt(11.0);
  const otherSites = inAt(17.9), appStores = inAt(19.2);
  const llm = inAt(22.2);
  const extract = t > 23.2 ? 1 : 0, group = t > 24.8 ? 1 : 0, match = t > 26.1 ? 1 : 0;
  const code = inAt(28.2);
  const status = t > 29.4, reply = lin(30.6, 31.8), inputs = inAt(31.8);
  const unsure = inAt(35.2), possible = t > 37.8, nothing = inAt(40.1);
  const out = inAt(34.0);

  return (
    <AbsoluteFill style={{ background: theme.bg, fontFamily: "Inter, sans-serif", color: "#fff" }}>
      <Pop p={inAt(0)} style={{ position: "absolute", left: 90, top: 60, font: "800 60px Inter, sans-serif" }}>How it works</Pop>

      {/* Atlassian Forge boundary around everything Overheard runs */}
      <div style={{
        position: "absolute", left: 520, top: 170, width: 1330, height: 720, borderRadius: 28,
        border: `3px dashed ${C.blue}`, opacity: forge, transform: `scale(${0.98 + 0.02 * forge})`,
      }}>
        <div style={{ position: "absolute", top: -22, left: 40, background: theme.bg, padding: "0 16px", font: "700 30px Inter, sans-serif", color: C.blue }}>Runs entirely on Atlassian Forge</div>
      </div>

      {/* 1. Reviews, through the one review-site connector */}
      <div style={{ position: "absolute", left: 90, top: 200, width: 380, display: "flex", flexDirection: "column", gap: 12 }}>
        <Pop p={inAt(4.1)} style={{ font: "700 30px Inter, sans-serif" }}>Player reviews <span style={{ color: C.muted, fontWeight: 500 }}>· every hour</span></Pop>
        {REVIEWS.map((r, i) => (
          <Pop key={r} p={reviewsIn(i)} dy={-30} style={{ background: C.panel, border: `2px solid ${C.line}`, borderRadius: 14, padding: "11px 16px", font: "500 22px Inter, sans-serif", color: "#DDE3EE" }}>{r}</Pop>
        ))}
        <Pop p={connector} style={{ marginTop: 10, border: `2px solid ${C.green}`, borderRadius: 16, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ font: "700 24px Inter, sans-serif", color: C.green }}>Connector: public review feed</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[["No key", noKey], ["No login", noLogin], ["No player IDs stored", noIds]].map(([x, p]) => (
              <span key={x} style={{ opacity: p, font: "600 20px Inter, sans-serif", color: "#DDE3EE", background: "#1E2330", borderRadius: 8, padding: "5px 10px" }}>{x}</span>
            ))}
          </div>
        </Pop>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {[["+ App stores", appStores], ["+ Other review sites", otherSites]].map(([x, p]) => (
            <Pop key={x} p={p} style={{ font: "600 22px Inter, sans-serif", color: C.muted, border: `2px dashed ${C.muted}`, borderRadius: 12, padding: "8px 14px" }}>{x}</Pop>
          ))}
        </div>
      </div>
      <Arrow p={lin(21.4, 22.2)} x={478} y={520} w={80} />

      {/* 2. Forge LLMs */}
      <Pop p={llm} style={{ position: "absolute", left: 580, top: 250, width: 380 }}>
        <Box title="Forge LLMs" active={t > 22.2 && t < 28.2}>
          <Step label="Extract each problem" on={extract} />
          <Step label="Group similar ones" on={group} />
          <Step label="Match to Jira tickets" on={match} />
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 6 }}>
            {ROWS.map((r, i) => {
              const p = inAt(24.8 + i * 0.25);
              const linked = inAt(26.1 + i * 0.3);
              const dashed = r.unsure && unsure > 0.5;
              return (
                <div key={r.group} style={{ display: "flex", alignItems: "center", gap: 10, opacity: p }}>
                  <span style={{ font: "600 22px Inter, sans-serif", background: "#232A3A", borderRadius: 10, padding: "8px 12px" }}>{r.group}</span>
                  <span style={{ flex: 1, height: 0, borderTop: `3px ${dashed ? "dashed" : "solid"} ${dashed ? C.amber : C.blue}`, transform: `scaleX(${linked})`, transformOrigin: "left" }} />
                  <span style={{ font: "700 22px Inter, sans-serif", color: dashed ? C.amber : C.blue, opacity: linked }}>{r.ticket}</span>
                </div>
              );
            })}
          </div>
        </Box>
      </Pop>
      <Arrow p={lin(27.6, 28.2)} x={972} y={520} w={70} />

      {/* 3. Plain code */}
      <Pop p={code} style={{ position: "absolute", left: 1060, top: 250, width: 520 }}>
        <Box title="Plain code, no AI" active={t > 28.2}>
          <Pop p={inputs} style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {["Ticket status", "Fix versions", "Release dates"].map((x) => (
              <span key={x} style={{ font: "600 22px Inter, sans-serif", color: C.muted, border: `2px solid ${C.line}`, borderRadius: 10, padding: "6px 12px" }}>{x}</span>
            ))}
          </Pop>
          {ROWS.map((r, i) => {
            const show = r.unsure ? possible : status;
            const text = r.unsure ? r.reply : r.reply.slice(0, Math.round(r.reply.length * reply));
            return (
              <div key={r.group} style={{ display: "flex", flexDirection: "column", gap: 8, padding: "12px 0", borderTop: i ? `1px solid ${C.line}` : "none" }}>
                <div style={{ minHeight: 36, opacity: show ? 1 : 0 }}><Lozenge color={r.status[1]}>{r.status[0]}</Lozenge></div>
                <div style={{
                  font: "500 22px Inter, sans-serif", minHeight: 28,
                  color: r.unsure ? C.amber : "#DDE3EE", opacity: r.unsure ? nothing : 1,
                  textDecoration: "none",
                }}>{r.unsure ? `✕ ${text}` : text}</div>
              </div>
            );
          })}
        </Box>
      </Pop>

      {/* 4. Where it shows up */}
      <Pop p={out} style={{ position: "absolute", left: 1620, top: 330, width: 200, display: "flex", flexDirection: "column", gap: 18 }}>
        {["Overheard page", "Ticket panel", "Rovo agent"].map((x) => (
          <div key={x} style={{ background: "#1E2330", border: `2px solid ${C.line}`, borderRadius: 14, padding: "18px 16px", font: "600 24px Inter, sans-serif", textAlign: "center" }}>{x}</div>
        ))}
      </Pop>
      <Arrow p={lin(33.8, 34.4)} x={1586} y={520} w={28} />
    </AbsoluteFill>
  );
};

const METRICS = [
  { at: 6.6, n: 59, of: 60, label: "reviews read correctly" },
  { at: 10.1, n: 52, of: 53, label: "problems grouped correctly" },
  { at: 13.6, n: 18, of: 18, label: "groups matched to the right ticket, or to none" },
];

export const Results = ({ theme }) => {
  const { t, inAt, lin } = useT();
  return (
    <AbsoluteFill style={{ background: theme.bg, fontFamily: "Inter, sans-serif", color: "#fff", padding: "80px 140px" }}>
      <Pop p={inAt(0)} style={{ font: "800 64px Inter, sans-serif" }}>Tested on three made-up games</Pop>
      <div style={{ display: "flex", gap: 18, marginTop: 30, alignItems: "center" }}>
        {["Hollow Courier", "Lanternfall", "Tidebound Outpost"].map((g, i) => (
          <Pop key={g} p={inAt(1.0 + i * 0.25)} style={{ font: "600 28px Inter, sans-serif", background: "#1E2330", border: `2px solid ${C.line}`, borderRadius: 999, padding: "12px 26px" }}>{g}</Pop>
        ))}
        <Pop p={inAt(4.2)} style={{ font: "600 28px Inter, sans-serif", color: C.amber, marginLeft: 12 }}>+ decoy tickets in every backlog</Pop>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 44, marginTop: 80 }}>
        {METRICS.map((m) => {
          const p = inAt(m.at);
          const fill = lin(m.at, m.at + 1.4);
          const eased = 1 - Math.pow(1 - fill, 3);
          const perfect = m.n === m.of && t > 15.8;
          const color = m.n === m.of ? C.green : C.blue;
          return (
            <Pop key={m.label} p={p} style={{ display: "flex", alignItems: "center", gap: 40 }}>
              <div style={{ width: 300, font: "800 88px Inter, sans-serif", fontVariantNumeric: "tabular-nums", color: perfect ? C.green : "#fff" }}>
                {Math.round(m.n * eased)}<span style={{ color: C.muted, fontSize: 52 }}> / {m.of}</span>
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ font: "600 34px Inter, sans-serif" }}>{m.label}{perfect ? <span style={{ color: C.green }}>  ✓</span> : null}</div>
                <div style={{ height: 16, borderRadius: 8, background: "#1E2330", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(m.n / m.of) * 100 * eased}%`, background: color, borderRadius: 8, boxShadow: perfect ? `0 0 24px ${C.green}` : "none" }} />
                </div>
              </div>
            </Pop>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
