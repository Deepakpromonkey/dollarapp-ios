import { Alert, Linking } from "react-native";

/*
| The number as the phone app wants it: digits, with a leading + kept.
| Anything after the first letter or separator is an extension ("ext 12",
| "x12", "#12"), which used to run into the number and dial the wrong one,
| so it is left off. Null when too few digits are left to be a real number
| ("N/A", "0", "TBD").
*/
export function dialableNumber(phone?: string | null): string | null {
  const main = (phone ?? "").split(/[a-zA-Z#;,]/)[0] ?? "";
  const digits = main.replace(/\D/g, "");
  if (digits.length < 7) return null;
  return main.trim().startsWith("+") ? `+${digits}` : digits;
}

/** Hand the number to the phone app, which asks the driver before it calls. */
export function callNumber(phone?: string | null): void {
  const number = dialableNumber(phone);
  if (!number) return;
  Linking.openURL(`tel:${number}`).catch(() =>
    Alert.alert("Couldn't start the call", `Call ${phone?.trim()} from your phone app.`),
  );
}
