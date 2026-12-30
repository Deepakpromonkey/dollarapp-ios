import AppText from "@/components/AppText";
import { useAppTheme } from "@/hooks/useAppTheme";
import { StyleSheet, View } from "react-native";

interface VerificationSectionHeaderProps {
    title: string;
}

export default function VerificationSectionHeader({
    title,
}: VerificationSectionHeaderProps) {
    const theme = useAppTheme();

    return (
        <View style={styles.container}>
            <AppText variant="h3" style={[{ color: theme.text }]}>
                {title}
            </AppText>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 2,
        paddingBottom: 4,
        paddingTop: 24,
    },
   
});
