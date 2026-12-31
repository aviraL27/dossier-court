import type { Claims } from "./intake";
export function quantify(claims: Claims) {
  const periods = { daily: 365, weekly: 52, monthly: 12, yearly: 1 };
  const n = claims.returnPeriod && periods[claims.returnPeriod];
  const pct = claims.promisedReturnPct;
  const simple = n && pct !== undefined ? pct * n : null;
  const compound =
    n && pct !== undefined ? Math.expm1(n * Math.log1p(pct / 100)) * 100 : null;
  const baselineAnnualPct =
    claims.assetType === "fx" ? 8 : claims.assetType === "equity" ? 11 : null;
  return {
    promisedAnnualSimplePct: simple,
    promisedAnnualCompoundPct:
      compound !== null && Number.isFinite(compound) ? compound : null,
    compoundOverflow: compound !== null && !Number.isFinite(compound),
    baselineAnnualPct,
    baselineLabel:
      claims.assetType === "fx"
        ? "FX reference band midpoint (6–10% annual volatility)"
        : claims.assetType === "equity"
          ? "Illustrative equity return reference (10–12% per year)"
          : "No annual reference",
    multipleVsBaseline:
      simple !== null && baselineAnnualPct ? simple / baselineAnnualPct : null,
  };
}
