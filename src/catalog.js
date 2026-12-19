const ABSORPTION_FEATURE = "High-Capacity Absorption (12× More Absorption): Powered by Japanese Sumitomo SAP (Super Absorbent Polymer) and dual airlaid layers to rapidly lock in liquid and prevent wetness.";
const LEAK_FEATURE = "9-Layer Leak-Lock Protection: Multi-layered design with side leakage barriers and secure wings prevents stains and twisting during daily movement.";
const ODOR_FEATURE = "Multi-Benefit Protective Strip & Odor Control: Features an integrated protective strip and odor-control system to neutralize odors and keep you feeling fresh all day.";
const BACKSHEET_FEATURE = "Breathable Back Sheet: Promotes airflow to reduce sweating, itching, and discomfort.";
const SKIN_FEATURE = "Skin-Safe & Chemical-Free: Lab-tested (NABL accredited) and free from harmful dyes or chemicals. Uses skin-safe Henkel soft glue for reliable, irritation-free adhesion.";

export const PRODUCTS = [
  {
    id: "single-l", name: "CareNSafe Premium Sanitary Pads", length: "280 MM (28 CM)", size: "L", type: "SINGLE PACK", padCount: 10, price: 199, flow: "NORMAL FLOW", image: "/single_pack_normal.WebP",
    tagline: "Protected by Nature & Perfected by Technology | 11-in-1 Technology | 9-Layer Everyday Protection",
    description: "Enjoy everyday comfort, dryness, and reliable protection with CareN Safe Premium Sanitary Pads (L – 280 mm). Thoughtfully engineered with 11-in-1 advanced technology and a 9-layer protective structure, these 280 mm pads are tailored for normal menstrual flow—delivering rapid absorption, odor control, and gentle, rash-free comfort for sensitive skin.",
    features: ["Comfortable Everyday Fit (L – 280 mm): Contoured 280 mm length provides secure, lightweight coverage for normal menstrual flow days.", ABSORPTION_FEATURE, "Soft Top Sheet: A soft-feel surface designed for everyday comfort.", LEAK_FEATURE, ODOR_FEATURE, BACKSHEET_FEATURE, SKIN_FEATURE]
  },
  {
    id: "single-xl", name: "CareNSafe Premium Sanitary Pads", length: "320 MM (32 CM)", size: "XL", type: "SINGLE PACK", padCount: 10, price: 219, flow: "MEDIUM FLOW", image: "/single_pack_medium.webp",
    tagline: "Protected by Nature & Perfected by Technology | 11-in-1 Technology | 9-Layer Protection",
    description: "Experience all-day comfort, hygiene, and leak-proof confidence with CareNSafe Premium Sanitary Pads. Thoughtfully engineered with 11-in-1 advanced technology and a 9-layer protective structure, these extra-large (320 mm) pads offer superior coverage and dryness for medium-flow days without irritating sensitive skin.",
    features: ["Soft Top Sheet: A soft-feel surface designed for everyday comfort.", ABSORPTION_FEATURE, "9-Layer Leak-Lock Protection: Multi-layered design with side leakage barriers and secure wings prevents stains and twisting during movement.", "Multi-Benefit Protective Strip & Odor Control: Features an integrated protective strip and odor-control system to neutralize odors and keep you feeling fresh.", "Breathable Back Sheet: Promotes airflow to minimize sweating, itching, and discomfort.", "Skin-Safe & Chemical-Free: Lab-tested (NABL accredited) and free from harmful chemicals or dyes. Uses skin-safe Henkel soft glue for reliable, irritation-free adhesion."]
  },
  {
    id: "single-xxl", name: "CareNSafe Premium Sanitary Pads", length: "350 MM (35 CM)", size: "XXL", type: "SINGLE PACK", padCount: 10, price: 229, flow: "HEAVY FLOW", image: "/single_pack_heavy.webp",
    tagline: "Protected by Nature & Perfected by Technology | 11-in-1 Technology | 9-Layer Heavy-Flow Protection",
    description: "Stay worry-free on your heaviest days and nights with CareN Safe Premium XXL Sanitary Pads. Engineered with 11-in-1 advanced technology and a 9-layer protective structure, these extra-long 350 mm pads deliver maximum coverage, rapid absorption, and gentle comfort for heavy menstrual flow without irritating sensitive skin.",
    features: ["Extra-Long XXL Coverage (350 mm): Extended length and wider back coverage designed specifically to prevent leaks during heavy flow and overnight use.", ABSORPTION_FEATURE, "Soft Top Sheet: A soft-feel surface designed for everyday comfort.", LEAK_FEATURE, "Multi-Benefit Protective Strip & Odor Control: Features an integrated protective strip and odor-control system to neutralize odors and maintain all-day freshness.", BACKSHEET_FEATURE, SKIN_FEATURE]
  },
  {
    id: "value-l", name: "CareNSafe Premium Sanitary Pads", length: "280 MM (28 CM)", size: "L", type: "VALUE PACK", padCount: 40, price: 699, flow: "NORMAL FLOW", image: "/value_pack_L.WebP",
    tagline: "Best-Value Everyday Protection | Protected by Nature & Perfected by Technology | 9-Layer Leak-Lock Protection",
    description: "Stock up on everyday comfort with this 40-pad value pack. The L (280 mm) size is designed for normal-flow days, with individually wrapped pads for multi-cycle convenience.",
    features: ["40 individually wrapped pads for multi-cycle convenience.", "L (280 mm) size for normal-flow days.", ABSORPTION_FEATURE, "Soft-feel top sheet.", LEAK_FEATURE, "Breathable back sheet."]
  },
  {
    id: "value-xl", name: "CareNSafe Premium Sanitary Pads", length: "320 MM (32 CM)", size: "XL", type: "VALUE PACK", padCount: 40, price: 699, flow: "MEDIUM FLOW", image: "/value_pack_XL.WebP",
    tagline: "Best-Value All-Day Protection | Protected by Nature & Perfected by Technology | 9-Layer Leak-Lock Protection",
    description: "Stock up on all-day comfort with this 40-pad value pack. The XL (320 mm) size is designed for medium-flow days, with individually wrapped pads for multi-cycle convenience.",
    features: ["40 individually wrapped pads for multi-cycle convenience.", "XL (320 mm) size for medium-flow days.", ABSORPTION_FEATURE, "Soft-feel top sheet.", LEAK_FEATURE, "Breathable back sheet."]
  },
  {
    id: "value-xxl", name: "CareNSafe Premium Sanitary Pads", length: "350 MM (35 CM)", size: "XXL", type: "VALUE PACK", padCount: 40, price: 699, flow: "HEAVY FLOW", image: "/value_pack_XXL.WebP",
    tagline: "Best-Value Heavy-Flow & Overnight Protection | Protected by Nature & Perfected by Technology | 9-Layer Leak-Lock Protection",
    description: "Stock up on heavy-flow coverage with this 40-pad value pack. The XXL (350 mm) size is designed for heavy-flow days and overnight use, with individually wrapped pads for multi-cycle convenience.",
    features: ["40 individually wrapped pads for multi-cycle convenience.", "XXL (350 mm) size for heavy-flow days and overnight use.", "High-Capacity Absorption: Japanese Sumitomo SAP (Super Absorbent Polymer) and dual airlaid layers absorb liquid.", "Soft-feel top sheet.", "9-Layer Leak-Lock Protection: Multi-layered design with side leakage barriers and secure wings.", "Breathable back sheet."]
  },
  {
    id: "family", name: "CareNSafe Premium Sanitary Pads", length: "280 MM / 320 MM / 350 MM", size: "L / XL / XXL", type: "FAMILY PACK", padCount: 40, price: 699, flow: "NORMAL, MEDIUM, HEAVY FLOW", image: "/family_pack_L_XL_XXL.WebP",
    tagline: "Complete Cycle Coverage | Protected by Nature & Perfected by Technology | 9-Layer Protection",
    description: "Build a 40-pad pack from L, XL, and XXL sizes. Choose a preset mix or adjust the quantities to suit your flow preferences.",
    features: ["40 individually wrapped pads across the size mix you choose.", "High-capacity absorbent core with Japanese Sumitomo SAP and dual airlaid layers.", "Soft-feel top sheet.", "9-layer structure with side leakage barriers and secure wings."]
  }
];

