import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import AppText from "../AppText";

interface Props {
    current: number;
    total: number;
}

const SIZE = 64;
const STROKE = 5;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/* A brand-blue progress ring on a grey track, and a blue pill under it. */
export default function VerificationStatusCard({
    current,
    total,
}: Props) {
    const theme = useAppTheme();
    const progress = current / total;
    const offset = CIRCUMFERENCE * (1 - progress);

    return (
        <View style={styles.container}>
            <View style={styles.circle}>
                <Svg
                    width={SIZE}
                    height={SIZE}
                    style={{ transform: [{ rotate: "-90deg" }] }}
                >
                    <Circle
                        cx={SIZE / 2}
                        cy={SIZE / 2}
                        r={RADIUS}
                        stroke={theme.cardSecondary}
                        strokeWidth={STROKE}
                        fill="none"
                    />

                    <Circle
                        cx={SIZE / 2}
                        cy={SIZE / 2}
                        r={RADIUS}
                        stroke={theme.primaryButton}
                        strokeWidth={STROKE}
                        strokeLinecap="round"
                        strokeDasharray={CIRCUMFERENCE}
                        strokeDashoffset={offset}
                        fill="none"
                    />
                </Svg>

                <View style={styles.center}>
                    <AppText variant="label" style={{ color: theme.text }}>
                        {current}/{total}
                    </AppText>
                </View>
            </View>

            <View style={[styles.badge, { backgroundColor: theme.primaryButton }]}>
                <AppText
                    variant="tiny"
                    style={{ color: theme.onPrimary, fontFamily: Fonts.semiBold }}>
                    {Math.round(progress * 100)}% done
                </AppText>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: "center",
    },

    circle: {
        width: SIZE,
        height: SIZE,
        justifyContent: "center",
        alignItems: "center",
    },

    center: {
        position: "absolute",
    },

    badge: {
        marginTop: 10,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: Radius.pill,
    },
});
