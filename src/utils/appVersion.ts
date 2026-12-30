import Constants from "expo-constants";
import * as Updates from "expo-updates";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/*
| The version line at the bottom of Profile.
|
| "built-in" is the code that came with the App Store build; "update" is an
| over-the-air update, with its date and the start of its id, so support can
| tell which code a driver's phone is running without asking for screenshots
| of Settings.
*/
export function appVersionLabel(): string {
  const version = Constants.expoConfig?.version ?? "";
  const base = version ? `Version ${version}` : "Version";

  if (__DEV__) return `${base} · development`;

  if (!Updates.isEnabled || Updates.isEmbeddedLaunch || !Updates.updateId) {
    return `${base} · built-in`;
  }

  const at = Updates.createdAt;
  const date = at ? ` ${MONTHS[at.getMonth()]} ${at.getDate()}` : "";
  return `${base} · update${date} · ${Updates.updateId.slice(0, 6)}`;
}
