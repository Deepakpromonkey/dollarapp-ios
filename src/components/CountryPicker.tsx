import AppText from "@/components/AppText";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import {
    Dimensions,
    FlatList,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    TextInput,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { height } = Dimensions.get("window");

export type Country = {
    code: string;
    flag: string;
    dialCode: string;
    name: string;
    digitLengths: number[];
    placeholder: string;
};

export const COUNTRIES: Country[] = [
    {
        code: "US",
        flag: "🇺🇸",
        dialCode: "+1",
        name: "United States",
        digitLengths: [10],
        placeholder: "(555) 123-4567",
    },
    {
        code: "IN",
        flag: "🇮🇳",
        dialCode: "+91",
        name: "India",
        digitLengths: [10],
        placeholder: "98765 43210",
    },
    {
        code: "GB",
        flag: "🇬🇧",
        dialCode: "+44",
        name: "United Kingdom",
        digitLengths: [10],
        placeholder: "7400 123456",
    },
    {
        code: "CA",
        flag: "🇨🇦",
        dialCode: "+1",
        name: "Canada",
        digitLengths: [10],
        placeholder: "(416) 555-0199",
    },
    {
        code: "AU",
        flag: "🇦🇺",
        dialCode: "+61",
        name: "Australia",
        digitLengths: [9],
        placeholder: "412 345 678",
    },
    {
        code: "DE",
        flag: "🇩🇪",
        dialCode: "+49",
        name: "Germany",
        digitLengths: [10, 11],
        placeholder: "151 23456789",
    },
    {
        code: "FR",
        flag: "🇫🇷",
        dialCode: "+33",
        name: "France",
        digitLengths: [9],
        placeholder: "6 12 34 56 78",
    },
    {
        code: "AE",
        flag: "🇦🇪",
        dialCode: "+971",
        name: "UAE",
        digitLengths: [9],
        placeholder: "50 123 4567",
    },
    {
        code: "ZA",
        flag: "🇿🇦",
        dialCode: "+27",
        name: "South Africa",
        digitLengths: [9],
        placeholder: "71 123 4567",
    },
    {
        code: "BR",
        flag: "🇧🇷",
        dialCode: "+55",
        name: "Brazil",
        digitLengths: [11],
        placeholder: "11 91234-5678",
    },
];

/*
| What every phone-number screen starts on. The drivers are in the US, and a
| US driver who typed a 10-digit number without noticing the India flag had
| the code texted to India. India stays in the list for the team's testing.
*/
export const DEFAULT_COUNTRY: Country = COUNTRIES.find((c) => c.code === "US") ?? COUNTRIES[0];

interface CountryPickerProps {
    visible: boolean;
    onClose: () => void;
    onSelect: (country: Country) => void;
    selectedCountryCode?: string;
}

export default function CountryPicker({
    visible,
    onClose,
    onSelect,
    selectedCountryCode,
}: CountryPickerProps) {
    const theme = useAppTheme();
    const insets = useSafeAreaInsets();
    const [searchQuery, setSearchQuery] = useState("");

    const filteredCountries = searchQuery.trim()
        ? COUNTRIES.filter(
              (c) =>
                  c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  c.dialCode.includes(searchQuery),
          )
        : COUNTRIES;

    const handleClose = () => {
        setSearchQuery("");
        onClose();
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={handleClose}>
            <View style={styles.modalOverlay}>
                <Pressable
                    style={StyleSheet.absoluteFill}
                    onPress={handleClose}
                />
                {/* A white sheet with a grab handle, rising from the bottom. */}
                <View
                    style={[
                        styles.modalContent,
                        {
                            backgroundColor: theme.card,
                            paddingBottom: Math.max(insets.bottom, 20),
                        },
                    ]}>
                    <View
                        style={[styles.handle, { backgroundColor: theme.border }]}
                    />

                    <View style={styles.modalHeader}>
                        <AppText variant="h3">Select country</AppText>
                        <Pressable
                            onPress={handleClose}
                            hitSlop={12}
                            accessibilityRole="button"
                            accessibilityLabel="Close"
                            style={({ pressed }) => [
                                styles.closeButton,
                                {
                                    backgroundColor: theme.cardSecondary,
                                    opacity: pressed ? 0.7 : 1,
                                },
                            ]}>
                            <MaterialCommunityIcons
                                name="close"
                                size={20}
                                color={theme.text}
                            />
                        </Pressable>
                    </View>

                    <View
                        style={[
                            styles.searchRow,
                            {
                                backgroundColor: theme.cardSecondary,
                                borderColor: theme.border,
                            },
                        ]}>
                        <MaterialCommunityIcons
                            name="magnify"
                            size={20}
                            color={theme.secondaryText}
                        />
                        <TextInput
                            style={[styles.searchInput, { color: theme.text }]}
                            placeholder="Search country or code"
                            placeholderTextColor={theme.secondaryText}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            autoCorrect={false}
                        />
                    </View>

                    <FlatList
                        data={filteredCountries}
                        keyExtractor={(item) => item.code + item.name}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={styles.listContent}
                        ItemSeparatorComponent={() => (
                            <View
                                style={[
                                    styles.separator,
                                    { backgroundColor: theme.border },
                                ]}
                            />
                        )}
                        renderItem={({ item }) => {
                            const isSelected =
                                item.code === selectedCountryCode;
                            return (
                                <Pressable
                                    style={({ pressed }) => [
                                        styles.countryItem,
                                        isSelected && {
                                            backgroundColor: theme.accentTint,
                                        },
                                        { opacity: pressed ? 0.6 : 1 },
                                    ]}
                                    onPress={() => {
                                        onSelect(item);
                                        handleClose();
                                    }}>
                                    <View style={styles.flagBox}>
                                        <AppText style={styles.flag}>
                                            {item.flag}
                                        </AppText>
                                    </View>
                                    <AppText
                                        variant={isSelected ? "label" : "label1"}
                                        color={isSelected ? "accentText" : "text"}
                                        style={styles.countryName}>
                                        {item.name}
                                    </AppText>
                                    <AppText
                                        variant="label1"
                                        color={
                                            isSelected
                                                ? "accentText"
                                                : "secondaryText"
                                        }
                                        style={styles.dialCode}>
                                        {item.dialCode}
                                    </AppText>
                                    <View style={styles.checkSlot}>
                                        {isSelected ? (
                                            <MaterialCommunityIcons
                                                name="check-circle"
                                                size={20}
                                                color={theme.primaryButton}
                                            />
                                        ) : null}
                                    </View>
                                </Pressable>
                            );
                        }}
                    />
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        // The navy backdrop every sheet in the app uses.
        backgroundColor: "rgba(15,27,51,0.45)",
        justifyContent: "flex-end",
    },
    modalContent: {
        height: height * 0.7,
        borderTopLeftRadius: Radius.sheet,
        borderTopRightRadius: Radius.sheet,
        paddingHorizontal: 16,
        paddingTop: 10,
    },
    handle: {
        alignSelf: "center",
        width: 40,
        height: 5,
        borderRadius: 3,
        marginBottom: 14,
    },
    modalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 4,
        marginBottom: 14,
    },
    closeButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: "center",
        alignItems: "center",
    },
    searchRow: {
        flexDirection: "row",
        alignItems: "center",
        height: 50,
        borderRadius: Radius.sm,
        borderWidth: StyleSheet.hairlineWidth,
        paddingHorizontal: 14,
        gap: 10,
        marginBottom: 10,
    },
    searchInput: {
        flex: 1,
        height: "100%",
        fontFamily: Fonts.medium,
        fontSize: 16,
        paddingVertical: 0,
        ...Platform.select({ android: { includeFontPadding: false } }),
    },
    listContent: {
        paddingBottom: 8,
    },
    countryItem: {
        flexDirection: "row",
        alignItems: "center",
        minHeight: 56,
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: Radius.sm,
    },
    separator: {
        height: StyleSheet.hairlineWidth,
        marginLeft: 56,
        marginRight: 12,
    },
    flagBox: {
        width: 32,
        alignItems: "center",
        marginRight: 12,
    },
    flag: {
        fontSize: 24,
    },
    countryName: {
        flex: 1,
        fontSize: 16,
    },
    dialCode: {
        marginLeft: 12,
    },
    checkSlot: {
        width: 32,
        alignItems: "flex-end",
    },
});
