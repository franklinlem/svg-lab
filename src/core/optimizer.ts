import { optimize } from "svgo/browser";
import type { Config } from "svgo";
import type { Profile } from "./types";
import { checkStructure } from "./structure";
export const profiles: Record<Profile, Config> = {
  conservative: {
    multipass: false,
    plugins: [
      "removeDoctype",
      "removeXMLProcInst",
      "removeComments",
      "removeMetadata",
      "removeEditorsNSData",
      "sortAttrs",
    ],
  },
  aggressive: {
    multipass: true,
    floatPrecision: 3,
    plugins: [
      { name: "preset-default", params: { overrides: { cleanupIds: false } } },
    ],
  },
};
export function optimizeSvg(code: string, profile: Profile): string {
  checkStructure(code);
  const result = optimize(code, profiles[profile]).data;
  checkStructure(result);
  return result;
}
