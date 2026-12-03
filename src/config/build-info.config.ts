/** Build metadata injected by Vite at build time (see `define` in vite.config.ts). */
export interface BuildInfo {
  /** Application name. */
  title: string;
  /** Version from package.json. */
  version: string;
  /** Full git commit SHA the build was made from, or "unknown". */
  commit: string;
  /** Build time as ISO 8601 string. */
  builtAt: string;
  /** GitHub repository URL. */
  repository: string;
}

/** Replaced by Vite with the build metadata. */
declare const __BUILD_INFO__: BuildInfo;

/** Metadata of the running build. */
export const BUILD_INFO: BuildInfo = __BUILD_INFO__;
