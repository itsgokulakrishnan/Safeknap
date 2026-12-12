import { ImageResponse } from "next/og";

export const alt = "Safeknap — find a PG that feels like home";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          padding: 48,
          backgroundColor: "#f4f6fb",
          color: "#18233d",
          fontFamily: "Arial, Helvetica, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            width: "100%",
            height: "100%",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: 52,
            border: "1px solid #e2e7f0",
            borderRadius: 28,
            backgroundColor: "#ffffff",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                display: "flex",
                width: 58,
                height: 58,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 18,
                backgroundColor: "#3659e8",
                color: "#ffffff",
                fontSize: 36,
                fontWeight: 700,
              }}
            >
              S
            </div>
            <div style={{ fontSize: 34, fontWeight: 700 }}>Safeknap</div>
            <div
              style={{
                display: "flex",
                marginLeft: "auto",
                color: "#667085",
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: 2,
              }}
            >
              BENGALURU · INDIA
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontSize: 64, fontWeight: 700, letterSpacing: -2 }}>
              Find a PG that feels like home.
            </div>
            <div style={{ color: "#667085", fontSize: 28 }}>
              Clear room details. Better-informed next steps.
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
