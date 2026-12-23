const ABSORPTION_FEATURE = "High-Capacity Absorption (12× More Absorption): Powered by Japanese Sumitomo SAP (Super Absorbent Polymer) and dual airlaid layers to rapidly lock in liquid and prevent wetness.";
const LEAK_FEATURE = "9-Layer Leak-Lock Protection: Multi-layered design with side leakage barriers and secure wings prevents stains and twisting during daily movement.";
const ODOR_FEATURE = "Multi-Benefit Protective Strip & Odor Control: Features an integrated protective strip and odor-control system to neutralize odors and keep you feeling fresh all day.";
const BACKSHEET_FEATURE = "Breathable Back Sheet: Promotes airflow to reduce sweating, itching, and discomfort.";
const SKIN_FEATURE = "Skin-Safe & Chemical-Free: Lab-tested (NABL accredited) and free from harmful dyes or chemicals. Uses skin-safe Henkel soft glue for reliable, irritation-free adhesion.";

export const PRODUCTS = [
  {
    id: "single-l", sku: "CNS-SP-L", name: "CareNSafe Premium Sanitary Pads", length: "280 MM (28 CM)", size: "L", type: "SINGLE PACK", padCount: 10, price: 199, flow: "NORMAL FLOW", image: "/single_pack_normal.WebP",
    features: ["Comfortable Everyday Fit (L – 280 mm): Contoured 280 mm length provides secure, lightweight coverage for normal menstrual flow days.", ABSORPTION_FEATURE, "Soft Top Sheet: A soft-feel surface designed for everyday comfort.", LEAK_FEATURE, ODOR_FEATURE, BACKSHEET_FEATURE, SKIN_FEATURE]
  },
  {
    id: "single-xl", sku: "CNS-SP-XL", name: "CareNSafe Premium Sanitary Pads", length: "320 MM (32 CM)", size: "XL", type: "SINGLE PACK", padCount: 10, price: 219, flow: "MEDIUM FLOW", image: "/single_pack_medium.webp",
    features: ["Soft Top Sheet: A soft-feel surface designed for everyday comfort.", ABSORPTION_FEATURE, "9-Layer Leak-Lock Protection: Multi-layered design with side leakage barriers and secure wings prevents stains and twisting during movement.", "Multi-Benefit Protective Strip & Odor Control: Features an integrated protective strip and odor-control system to neutralize odors and keep you feeling fresh.", "Breathable Back Sheet: Promotes airflow to minimize sweating, itching, and discomfort.", "Skin-Safe & Chemical-Free: Lab-tested (NABL accredited) and free from harmful chemicals or dyes. Uses skin-safe Henkel soft glue for reliable, irritation-free adhesion."]
  },
  {
    id: "single-xxl", sku: "CNS-SP-XXL", name: "CareNSafe Premium Sanitary Pads", length: "350 MM (35 CM)", size: "XXL", type: "SINGLE PACK", padCount: 10, price: 229, flow: "HEAVY FLOW", image: "/single_pack_heavy.webp",
    features: ["Extra-Long XXL Coverage (350 mm): Extended length and wider back coverage designed specifically to prevent leaks during heavy flow and overnight use.", ABSORPTION_FEATURE, "Soft Top Sheet: A soft-feel surface designed for everyday comfort.", LEAK_FEATURE, "Multi-Benefit Protective Strip & Odor Control: Features an integrated protective strip and odor-control system to neutralize odors and maintain all-day freshness.", BACKSHEET_FEATURE, SKIN_FEATURE]
  },
  {
    id: "value-l", sku: "CNS-VP-L", name: "CareNSafe Premium Sanitary Pads", length: "280 MM (28 CM)", size: "L", type: "VALUE PACK", padCount: 40, price: 699, flow: "NORMAL FLOW", image: "/value_pack_L.WebP",
    features: ["40 individually wrapped pads for multi-cycle convenience.", "L (280 mm) size for normal-flow days.", ABSORPTION_FEATURE, "Soft-feel top sheet.", LEAK_FEATURE, "Breathable back sheet."]
  },
  {
    id: "value-xl", sku: "CNS-VP-XL", name: "CareNSafe Premium Sanitary Pads", length: "320 MM (32 CM)", size: "XL", type: "VALUE PACK", padCount: 40, price: 699, flow: "MEDIUM FLOW", image: "/value_pack_XL.WebP",
    features: ["40 individually wrapped pads for multi-cycle convenience.", "XL (320 mm) size for medium-flow days.", ABSORPTION_FEATURE, "Soft-feel top sheet.", LEAK_FEATURE, "Breathable back sheet."]
  },
  {
    id: "value-xxl", sku: "CNS-VP-XXL", name: "CareNSafe Premium Sanitary Pads", length: "350 MM (35 CM)", size: "XXL", type: "VALUE PACK", padCount: 40, price: 699, flow: "HEAVY FLOW", image: "/value_pack_XXL.WebP",
    features: ["40 individually wrapped pads for multi-cycle convenience.", "XXL (350 mm) size for heavy-flow days and overnight use.", "High-Capacity Absorption: Japanese Sumitomo SAP (Super Absorbent Polymer) and dual airlaid layers absorb liquid.", "Soft-feel top sheet.", "9-Layer Leak-Lock Protection: Multi-layered design with side leakage barriers and secure wings.", "Breathable back sheet."]
  },
  {
    id: "family", sku: "CNS-FP-MIX", name: "CareNSafe Premium Sanitary Pads", length: "280 MM / 320 MM / 350 MM", size: "L / XL / XXL", type: "FAMILY PACK", padCount: 40, price: 699, flow: "NORMAL, MEDIUM, HEAVY FLOW", image: "/family_pack_L_XL_XXL.WebP",
    features: ["40 individually wrapped pads across the size mix you choose.", "High-capacity absorbent core with Japanese Sumitomo SAP and dual airlaid layers.", "Soft-feel top sheet.", "9-layer structure with side leakage barriers and secure wings."]
  }
];

