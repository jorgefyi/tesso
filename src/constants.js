export const PACKAGE_VERSION = "0.10.0";
/** Registry `tesso add` uses when no --registry flag or config value is set. */
export const DEFAULT_REGISTRY = "https://tesso.fyi/r/";

export const CONFIG_FILENAME = "tesso.config.json";

/** Fusor 0.1.6 publishes assets as a URL map. */
export const ASSETS_TOML = 'assets = { "/" = "public" }';

export const DEFAULT_CONFIG = {
  $schema: "https://tesso.fyi/schema.json",
  outFile: "public/tokens.css",
  /** Empty: custom properties are `--background`, not `--tesso-background`. */
  prefix: "",
};
