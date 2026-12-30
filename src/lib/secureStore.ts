import * as SecureStore from "expo-secure-store";

import type { LivenessStatus } from "./api";

export const KEYS = {
    ACCESS_TOKEN: "dt_access_token",
    DRIVER: "dt_driver",
} as const;


/*
 * Every key here has to exist on the API's DriverResource. JSON.stringify drops
 * undefined without a word, so a field this shape asks for and the response does
 * not carry is not a type error — it is a detail that vanishes between signup
 * and the next launch.
 */
export interface StoredDriver {
    id: number;
    uuid: string;
    name: string;
    first_name: string;
    last_name: string;
    email: string;
    contact: string | null;
    profile_pic: string | null;
    carrier_name: string | null;
    phone_verified: boolean;
    liveness_verified: boolean;
    liveness_status: LivenessStatus;
    status: string;
}


/*
| How the login is kept in the iOS keychain.
|
| AFTER_FIRST_UNLOCK: readable while the phone is locked, once it has been
| unlocked since it was turned on. The library's default, WHEN_UNLOCKED, can
| only be read while the phone is unlocked, and the background tracker needs
| the token for every ping. With the phone locked in a pocket every send
| failed, and the pings went out hours late, all at once, the next time the
| phone was unlocked: the broker was told "GPS signal lost" by a phone that
| was tracking the whole time.
|
| In a keychain service of its own, because the library rewrites only the
| value of an entry that already exists, never its accessibility. A login
| saved by an older build is copied into a new entry, not saved over.
*/
const SESSION: SecureStore.SecureStoreOptions = {
    keychainService: "dollartraq.session",
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};

export async function setItem(key: string, value: string): Promise<void> {
    await SecureStore.setItemAsync(key, value, SESSION);
    // A value an older build saved must not outlive the one replacing it.
    await SecureStore.deleteItemAsync(key);
}

async function removeItem(key: string): Promise<void> {
    await SecureStore.deleteItemAsync(key, SESSION);
    await SecureStore.deleteItemAsync(key);
}

/**
 * Read a saved value. Rejects when the keychain cannot be read at all (a login
 * from an older build, with the phone locked), which is not the same as
 * nothing being saved: that resolves null.
 */
export async function getItem(key: string): Promise<string | null> {
    const value = await SecureStore.getItemAsync(key, SESSION);
    if (value !== null) return value;

    // Saved by a build before 1.6.1, under the library's default options.
    const older = await SecureStore.getItemAsync(key);
    if (older === null) return null;

    // Copied before the old entry is deleted, so nothing in between can lose the login.
    await SecureStore.setItemAsync(key, older, SESSION);
    await SecureStore.deleteItemAsync(key);
    return older;
}


export async function saveSession(
    accessToken: string,
    driver: StoredDriver,
): Promise<void> {
    await Promise.all([
        setItem(KEYS.ACCESS_TOKEN, accessToken),
        setItem(KEYS.DRIVER, JSON.stringify(driver)),
    ]);
}

/*
| Replace the cached driver without touching the token.
|
| The cached copy was only ever written at login and signup, so anything that
| changed afterwards (an identity check finishing, say) stayed wrong on this
| phone until the driver logged in again.
*/
export async function saveDriver(driver: StoredDriver): Promise<void> {
    await setItem(KEYS.DRIVER, JSON.stringify(driver));
}

export async function getAccessToken(): Promise<string | null> {
    return getItem(KEYS.ACCESS_TOKEN);
}

export async function getStoredDriver(): Promise<StoredDriver | null> {
    const raw = await getItem(KEYS.DRIVER);
    if (!raw) return null;
    try {
        return JSON.parse(raw) as StoredDriver;
    } catch {
        return null;
    }
}

export async function clearSession(): Promise<void> {
    await Promise.all([
        removeItem(KEYS.ACCESS_TOKEN),
        removeItem(KEYS.DRIVER),
    ]);
}
