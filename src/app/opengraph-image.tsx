import { ImageResponse } from "next/og";
import { site } from "@/content/site";
import { logoA, logoShapes, LOGO_VIEWBOX } from "@/lib/logo-paths";

export const alt = `${site.name} — ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#050505", padding: 72, alignItems: "center", justifyContent: "space-between", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 760 }}>
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 4, color: "#2dd4bf" }}>AGENTIX ONE SOLUTIONS · BY STELLAR AGENTS</div>
          <div style={{ fontSize: 92, fontWeight: 800, lineHeight: 0.95, color: "#f5f5f5", marginTop: 28 }}>YOUR BUSINESS, RUNNING ON AI.</div>
          <div style={{ fontSize: 30, color: "#a3a3a3", marginTop: 28 }}>{site.tagline}</div>
        </div>
        <div style={{ width: 300, height: 300, background: "#0B0B10", border: "2px solid #2dd4bf", borderRadius: 48, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="220" height="220" viewBox={LOGO_VIEWBOX}>
            {logoShapes.map((p) => <polygon key={p.points} points={p.points} fill={p.fill} />)}
            <path d={logoA.d} fill={logoA.fill} fillRule="evenodd" />
          </svg>
        </div>
      </div>
    ),
    size,
  );
}
