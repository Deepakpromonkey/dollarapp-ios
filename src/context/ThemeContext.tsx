import { DarkTheme, LightTheme, type AppTheme } from "@/constants/theme";
import { getItem, setItem } from "@/lib/secureStore";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from "react";
import { AppState, useColorScheme } from "react-native";

type ColorMode = "light" | "dark" | "system";

const STORE_KEY = "dollar_traq_color_mode";

interface ThemeContextValue {
    theme: AppTheme;
    colorMode: ColorMode;
    isDark: boolean;
    setColorMode: (mode: ColorMode) => void;
    toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const systemScheme = useColorScheme();
    const [colorMode, setColorModeState] = useState<ColorMode>("system");

    /*
    | Load the saved preference, kept like the login (see secureStore.ts).
    | iOS can start the app in the background with the phone locked, and a
    | preference saved by a build before 1.6.1 cannot be read until it is
    | unlocked: the read failed, and the app came on screen in the default
    | theme. A failed read is tried again when the app comes on screen.
    */
    useEffect(() => {
        let loaded = false;
        const load = () => {
            getItem(STORE_KEY)
                .then((saved) => {
                    loaded = true;
                    if (saved === "light" || saved === "dark" || saved === "system") {
                        setColorModeState(saved);
                    }
                })
                .catch(() => {});
        };
        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "active" && !loaded) load();
        });
        load();
        return () => subscription.remove();
    }, []);

    const setColorMode = useCallback((mode: ColorMode) => {
        setColorModeState(mode);
        setItem(STORE_KEY, mode).catch(() => {});
    }, []);

    const toggleTheme = useCallback(() => {
        setColorModeState((prev) => {
            const next = prev === "dark" ? "light" : "dark";
            setItem(STORE_KEY, next).catch(() => {});
            return next;
        });
    }, []);

    const isDark =
        colorMode === "system" ? systemScheme === "dark" : colorMode === "dark";

    const theme = isDark ? DarkTheme : LightTheme;

    return (
        <ThemeContext.Provider
            value={{ theme, colorMode, isDark, setColorMode, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useThemeContext(): ThemeContextValue {
    const ctx = useContext(ThemeContext);
    if (!ctx) {
        throw new Error("useThemeContext must be used within ThemeProvider");
    }
    return ctx;
}
