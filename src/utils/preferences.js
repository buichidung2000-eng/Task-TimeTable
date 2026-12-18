// Single source of truth for the Settings menu options (themes, fonts, sizes)
// plus a lazy Google-Fonts loader. A font is downloaded the first time it is
// needed instead of shipping ten font families on every page load.

export const THEMES = [
  { id: "light", label: "Sáng (Light)", color: "#2563eb" },
  { id: "dark", label: "Tối (Dark)", color: "#0f172a" },
  { id: "ocean", label: "Biển xanh (Ocean)", color: "#0891b2" },
  { id: "forest", label: "Rừng cây (Forest)", color: "#16a34a" },
  { id: "sunset", label: "Hoàng hôn (Sunset)", color: "#ea580c" },
  {
    id: "pixel",
    label: "Pixel (Retro 8-Bit)",
    color: "#3b5bdb",
    ring: "#f59e0b",
    isPixel: true,
  },
  {
    id: "high-contrast",
    label: "Tương phản cao (AAA)",
    color: "#000000",
    ring: "#ffff00",
  },
];

// `google` lists the Google Fonts families (with weights) a choice needs.
// Poppins has no Vietnamese glyphs, so Be Vietnam Pro is loaded as its fallback.
const BE_VIETNAM = "Be+Vietnam+Pro:wght@400;500;600;700;800";

export const FONT_OPTIONS = [
  { id: "system", label: "Mặc định hệ thống", google: [] },
  { id: "be-vietnam", label: "Be Vietnam Pro (Chuẩn tiếng Việt)", google: [BE_VIETNAM] },
  { id: "inter", label: "Inter (Hiện đại, sắc nét)", google: ["Inter:wght@400;500;600;700;800"] },
  {
    id: "poppins",
    label: "Poppins (Hình học, nổi bật)",
    google: ["Poppins:wght@400;500;600;700;800", BE_VIETNAM],
  },
  { id: "roboto", label: "Roboto (Google phổ biến)", google: ["Roboto:wght@400;500;700"] },
  {
    id: "montserrat",
    label: "Montserrat (Mạnh mẽ)",
    google: ["Montserrat:wght@400;500;600;700;800"],
  },
  { id: "nunito", label: "Nunito (Bo tròn, thân thiện)", google: ["Nunito:wght@400;600;700;800"] },
  {
    id: "jakarta",
    label: "Plus Jakarta Sans (Trẻ trung)",
    google: ["Plus+Jakarta+Sans:wght@400;500;600;700;800"],
  },
  { id: "lexend", label: "Lexend (Hỗ trợ đọc nhanh)", google: ["Lexend:wght@400;600;700"] },
  { id: "merriweather", label: "Merriweather (Serif cổ điển)", google: ["Merriweather:wght@400;700"] },
  {
    id: "jetbrains",
    label: "JetBrains Mono (Code / Mono)",
    google: ["JetBrains+Mono:wght@400;600;700"],
  },
  { id: "pixel", label: "Retro Pixel (VT323 / 8-Bit)", google: ["Press+Start+2P", "VT323"] },
];

export const FONT_SIZES = [
  { id: "normal", label: "A", title: "Cỡ chữ chuẩn (100%)" },
  { id: "large", label: "A+", title: "Cỡ chữ lớn (112%)" },
  { id: "xlarge", label: "A++", title: "Cỡ chữ rất lớn (125%)" },
];

// Return `value` when it is one of the allowed option ids, otherwise `fallback`.
// Guards against stale or hand-edited values in localStorage.
export const pickValid = (value, options, fallback) =>
  options.some((o) => o.id === value) ? value : fallback;

const requested = new Set();

function ensurePreconnect() {
  if (requested.has("__preconnect")) return;
  requested.add("__preconnect");
  [
    ["https://fonts.googleapis.com", false],
    ["https://fonts.gstatic.com", true],
  ].forEach(([href, crossOrigin]) => {
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = href;
    if (crossOrigin) link.crossOrigin = "";
    document.head.appendChild(link);
  });
}

// Inject the stylesheet for a font choice once; no-op for "system" or repeats.
export function loadFontById(id) {
  if (requested.has(id)) return;
  const option = FONT_OPTIONS.find((f) => f.id === id);
  if (!option || option.google.length === 0) return;
  requested.add(id);
  ensurePreconnect();
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?${option.google
    .map((family) => `family=${family}`)
    .join("&")}&display=swap`;
  document.head.appendChild(link);
}
