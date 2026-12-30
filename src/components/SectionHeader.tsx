import { useAppTheme } from "@/hooks/useAppTheme";
import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import AppText from "./AppText";

interface SectionHeaderProps {
    label: string;
    right?: ReactNode;
    dot?: "accent" | "default";
}

export default function SectionHeader({ label, right, dot }: SectionHeaderProps) {
    const theme = useAppTheme();

    const dotColor =
        dot === "accent" ? theme.success : theme.secondaryText;

    return (
        <View style={styles.container}>
            <View style={styles.labelRow}>
                {dot && (
                    <View
                        style={[styles.dot, { backgroundColor: dotColor }]}
                    />
                )}
                <AppText variant="h3" style={{ color: theme.text }}>
                    {label}
                </AppText>
            </View>
            {right ? <View>{right}</View> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 10,
    },
    labelRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
});
