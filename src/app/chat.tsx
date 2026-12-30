import { Fonts } from "@/constants/fonts";
import { CardShadow, FooterShadow, Radius } from "@/constants/theme";
import AppText from "@/components/AppText";
import NavHeader from "@/components/NavHeader";
import Card from "@/components/ui/Card";
import IconBadge from "@/components/ui/IconBadge";
import { Marker } from "@/components/ui/RouteStops";
import { useThemeContext } from "@/context/ThemeContext";
import { useAppTheme } from "@/hooks/useAppTheme";
import { invalidate } from "@/lib/invalidate";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { useShipmentChat } from "@/hooks/useShipmentChat";
import {
    ActivityIndicator,
    Animated,
    Keyboard,
    Platform,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    TextInput,
    View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { SafeAreaView } from "react-native-safe-area-context";

/** Wall-clock time for a bubble, from the servers ISO timestamp. */
function bubbleTime(iso: string): string {
    const d = new Date(iso);
    return isNaN(d.getTime())
        ? ""
        : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/*
| The load screen names the thread "<load> · <from> → <to>". Drawn as the
| load's name with the route under it (a green dot and a red pin, like every
| route in the app) rather than as one dotted line. Anything else is shown
| whole, as the name.
*/
function titleParts(text: string): { name: string; route: string; ends: [string, string] | null } {
    const at = text.indexOf(" · ");
    if (at === -1) return { name: text, route: "", ends: null };

    const route = text.slice(at + 3);
    const places = route.split(" → ");
    return {
        name: text.slice(0, at),
        route,
        ends: places.length === 2 && places[0] && places[1] ? [places[0], places[1]] : null,
    };
}

export default function ChatScreen() {
    const theme = useAppTheme();
    // The status bar icons follow the theme: forced dark, they vanished on the dark theme.
    const { isDark } = useThemeContext();

    // Which load's conversation this is. The chat is per shipment, so without
    // a uuid there is nothing to show.
    const { uuid, title } = useLocalSearchParams<{
        uuid?: string;
        title?: string;
    }>();

    const { messages, shipmentNo, loading, sending, error, send } =
        useShipmentChat(uuid);

    const [input, setInput] = useState("");
    const scrollRef = useRef<ScrollView>(null);
    // Created once, like a ref, but readable while rendering.
    const [translateY] = useState(() => new Animated.Value(0));

    /*
    | Opening the thread marks the broker's messages read on the server, so the
    | unread count on the load and the bell are out of date once the driver
    | leaves. Said on the way out, so the screen underneath shows the new count.
    */
    useEffect(() => {
        if (!uuid) return;
        return () => invalidate("shipments", "notifications");
    }, [uuid]);

    useEffect(() => {
        const showEvent =
            Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
        const hideEvent =
            Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

        const showSub = Keyboard.addListener(showEvent, (e) => {
            const height = e.endCoordinates.height;
            Animated.timing(translateY, {
                toValue: -height + (Platform.OS === "ios" ? 20 : 0),
                duration: Platform.OS === "ios" ? e.duration || 250 : 200,
                useNativeDriver: true,
            }).start(() => {
                scrollRef.current?.scrollToEnd({ animated: true });
            });
        });

        const hideSub = Keyboard.addListener(hideEvent, (e) => {
            Animated.timing(translateY, {
                toValue: 0,
                duration: Platform.OS === "ios" ? e.duration || 250 : 200,
                useNativeDriver: true,
            }).start();
        });

        return () => {
            showSub.remove();
            hideSub.remove();
        };
    }, [translateY]);

    const sendMessage = async () => {
        const trimmed = input.trim();
        if (!trimmed || sending) return;

        // Cleared up front so the field feels responsive, and put back if the
        // send fails — retyping a message the app appeared to accept is worse
        // than seeing it return to the box.
        setInput("");

        try {
            await send(trimmed);
            setTimeout(() => {
                scrollRef.current?.scrollToEnd({ animated: true });
            }, 100);
        } catch {
            setInput(trimmed);
        }
    };

    const heading = titleParts(title || shipmentNo || "Load");

    return (
        <SafeAreaView
            style={[styles.screen, { backgroundColor: theme.background }]}
            edges={["top"]}>
            <StatusBar backgroundColor={theme.background} barStyle={isDark ? "light-content" : "dark-content"} />

            <NavHeader title="Chat inbox" border={false} />

            {/* Which load this is about: a white card under the title. */}
            <View style={styles.contextWrap}>
                <Card padding={12} style={styles.contextCard}>
                    <IconBadge icon="truck-outline" tone="brand" />
                    <View style={styles.contextText}>
                        <AppText
                            variant="label"
                            numberOfLines={1}
                            style={{ color: theme.text }}>
                            {heading.name}
                        </AppText>
                        {heading.ends ? (
                            <View style={styles.routeLine}>
                                <Marker kind="pickup" />
                                <AppText
                                    variant="caption"
                                    numberOfLines={1}
                                    style={[styles.routePlace, { color: theme.secondaryText }]}>
                                    {heading.ends[0]}
                                </AppText>
                                <View style={styles.routeGap} />
                                <Marker kind="drop" />
                                <AppText
                                    variant="caption"
                                    numberOfLines={1}
                                    style={[styles.routePlace, { color: theme.secondaryText }]}>
                                    {heading.ends[1]}
                                </AppText>
                            </View>
                        ) : heading.route ? (
                            <AppText
                                variant="caption"
                                numberOfLines={1}
                                style={{ color: theme.secondaryText }}>
                                {heading.route}
                            </AppText>
                        ) : null}
                    </View>
                </Card>
            </View>

            {error && (
                <View style={styles.noticeWrap}>
                    <Card
                        padding={12}
                        style={[
                            styles.errorCard,
                            { backgroundColor: theme.dangerTint, borderColor: theme.dangerTint },
                        ]}>
                        <MaterialCommunityIcons
                            name="alert-circle-outline"
                            size={18}
                            color={theme.dangerText}
                        />
                        <AppText
                            variant="caption"
                            style={{ color: theme.dangerText, flex: 1 }}>
                            {error}
                        </AppText>
                    </Card>
                </View>
            )}

            <KeyboardAwareScrollView
                ref={scrollRef as any}
                style={styles.messageArea}
                contentContainerStyle={styles.messageList}
                showsVerticalScrollIndicator={false}
                enableOnAndroid
                enableAutomaticScroll={false} 
                extraScrollHeight={0}
                keyboardShouldPersistTaps="handled"
                onContentSizeChange={() =>
                    scrollRef.current?.scrollToEnd({ animated: false })
                }>
                {loading && messages.length === 0 && (
                    <View style={styles.noticeRow}>
                        <ActivityIndicator color={theme.primaryButton} />
                    </View>
                )}

                {!loading && messages.length === 0 && (
                    <Card style={styles.emptyCard}>
                        <View style={[styles.emptyArt, { backgroundColor: theme.accentTint }]}>
                            <MaterialCommunityIcons
                                name="message-text-outline"
                                size={32}
                                color={theme.accentText}
                            />
                        </View>
                        <AppText
                            variant="caption"
                            style={{ color: theme.secondaryText, textAlign: "center" }}>
                            No messages yet. Send your dispatcher a note about this load.
                        </AppText>
                    </Card>
                )}

                {messages.map((item) => {
                    const isMe = item.sender_type === "driver";
                    return (
                        <View
                            key={item.uuid}
                            style={[
                                styles.bubbleRow,
                                isMe ? styles.bubbleRowMe : styles.bubbleRowThem,
                            ]}>
                            {!isMe && (
                                <View
                                    style={[
                                        styles.avatar,
                                        { backgroundColor: theme.accentTint },
                                    ]}>
                                    <AppText
                                        variant="tiny"
                                        style={{ color: theme.accentText, fontFamily: Fonts.bold }}>
                                        D
                                    </AppText>
                                </View>
                            )}
                            <View style={styles.bubbleWrap}>
                                {/* Mine in brand blue, theirs a white card; the corner
                                    nearest the sender is tucked in like a tail. */}
                                <View
                                    style={[
                                        styles.bubble,
                                        isMe
                                            ? [styles.bubbleMe, { backgroundColor: theme.primaryButton }]
                                            : [
                                                  styles.bubbleThem,
                                                  !isDark && CardShadow,
                                                  {
                                                      backgroundColor: theme.card,
                                                      borderColor: theme.cardBorder,
                                                  },
                                              ],
                                    ]}>
                                    <AppText
                                        variant="body"
                                        style={{
                                            color: isMe ? theme.onPrimary : theme.text,
                                            lineHeight: 22,
                                        }}>
                                        {item.body}
                                    </AppText>
                                </View>
                                <AppText
                                    variant="tiny"
                                    style={[
                                        styles.timeLabel,
                                        { color: theme.secondaryText },
                                        isMe ? styles.timeMe : styles.timeThem,
                                    ]}>
                                    {bubbleTime(item.created_at)}
                                </AppText>
                            </View>
                        </View>
                    );
                })}
            </KeyboardAwareScrollView>

            {/* The composer: a white bar lifted off the page by a soft upward shadow. */}
            <Animated.View
                style={[
                    styles.inputBar,
                    isDark ? { borderTopColor: theme.cardBorder } : [styles.inputBarLight, FooterShadow],
                    {
                        backgroundColor: theme.card,
                        transform: [{ translateY }],
                    },
                ]}>
                <SafeAreaView edges={["bottom"]} style={styles.inputBarInner}>
                    <TextInput
                        style={[
                            styles.input,
                            {
                                backgroundColor: theme.cardSecondary,
                                color: theme.text,
                            },
                        ]}
                        placeholder="Type a message..."
                        placeholderTextColor={theme.secondaryText}
                        value={input}
                        onChangeText={setInput}
                        multiline
                        returnKeyType="send"
                        onSubmitEditing={sendMessage}
                    />
                    <Pressable
                        onPress={sendMessage}
                        accessibilityRole="button"
                        accessibilityLabel="Send"
                        style={({ pressed }) => [
                            styles.sendBtn,
                            { backgroundColor: theme.primaryButton, opacity: pressed ? 0.8 : 1 },
                        ]}>
                        <MaterialCommunityIcons
                            name="send"
                            size={20}
                            color={theme.onPrimary}
                            style={styles.sendIcon}
                        />
                    </Pressable>
                </SafeAreaView>
            </Animated.View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1 },
    noticeRow: {
        paddingVertical: 16,
        paddingHorizontal: 20,
        alignItems: "center",
    },
    contextWrap: {
        paddingHorizontal: 16,
        paddingBottom: 8,
    },
    contextCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    contextText: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    /* From and to on one line, each after its route marker. */
    routeLine: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    routePlace: {
        flexShrink: 1,
        fontFamily: Fonts.medium,
    },
    routeGap: {
        width: 6,
    },
    noticeWrap: {
        paddingHorizontal: 16,
        paddingBottom: 8,
    },
    errorCard: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    messageArea: { flex: 1 },
    messageList: {
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 20,
        gap: 12,
    },
    /* No messages yet: a centred card with a big tinted circle. */
    emptyCard: {
        alignItems: "center",
        gap: 12,
        marginTop: 16,
        paddingVertical: 28,
        paddingHorizontal: 24,
    },
    emptyArt: {
        width: 72,
        height: 72,
        borderRadius: 36,
        justifyContent: "center",
        alignItems: "center",
    },
    bubbleRow: {
        flexDirection: "row",
        alignItems: "flex-end",
        gap: 8,
    },
    bubbleRowMe: { justifyContent: "flex-end" },
    bubbleRowThem: { justifyContent: "flex-start" },
    /* Level with the bubble's bottom, above the time under it. */
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 20,
    },
    bubbleWrap: { maxWidth: "78%", gap: 4 },
    bubble: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 18,
    },
    bubbleMe: { borderBottomRightRadius: 6 },
    bubbleThem: {
        borderBottomLeftRadius: 6,
        borderWidth: StyleSheet.hairlineWidth,
    },
    timeLabel: { marginHorizontal: 6 },
    timeMe: { textAlign: "right" },
    timeThem: { textAlign: "left" },
    /* Dark mode has no shadows, so a faint edge on top separates the bar. */
    inputBar: {
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    inputBarLight: {
        borderTopWidth: 0,
    },
    inputBarInner: {
        flexDirection: "row",
        alignItems: "flex-end",
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 10,
        gap: 10,
    },
    /* A soft grey pill that grows with the message, up to about five lines. */
    input: {
        flex: 1,
        minHeight: 44,
        maxHeight: 120,
        borderRadius: Radius.xl + 2,
        paddingHorizontal: 18,
        paddingTop: 12,
        paddingBottom: 12,
        fontSize: 16,
        fontFamily: Fonts.regular,
    },
    sendBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: "center",
        alignItems: "center",
    },
    /* The paper plane points right; nudged so it looks centred. */
    sendIcon: {
        marginLeft: 3,
    },
});
