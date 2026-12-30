import { useAppTheme } from "@/hooks/useAppTheme";
import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import AppText from "./AppText";

interface PageHeaderProps {
    title: string;
    subtitle?: string;
    right?: ReactNode;
}


export default function PageHeader({ title, subtitle, right }: PageHeaderProps) {
    const theme = useAppTheme();

    return (
        <View style={styles.container}>
            <View style={styles.row}>
                <View style={styles.textBlock}>
                    <AppText variant="display" style={{ color: theme.text }}>
                        {title}
                    </AppText>
                    {subtitle ? (
                        <AppText
                            variant="body"
                            style={{ color: theme.secondaryText, marginTop: 4 }}>
                            {subtitle}
                        </AppText>
                    ) : null}
                </View>
                {right ? <View style={styles.rightSlot}>{right}</View> : null}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingTop: 12,
        paddingBottom: 20,
    },
    row: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
    },
    textBlock: {
        flex: 1,
    },
    rightSlot: {
        paddingTop: 4,
    },
});
