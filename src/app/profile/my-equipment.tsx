import { useCallback, useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@expo/vector-icons/build/MaterialCommunityIcons";

import AppHeader from "@/components/AppHeader";
import AppText from "@/components/AppText";
import NavHeader from "@/components/NavHeader";
import RetryNotice from "@/components/loads/RetryNotice";
import Card from "@/components/ui/Card";
import Chip from "@/components/ui/Chip";
import IconBadge, { type Tone as ChipTone } from "@/components/ui/IconBadge";
import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useCompleteProfile } from "@/hooks/useCompleteProfile";
import { useRefreshOnFocusAndForeground } from "@/hooks/useRefreshOnFocusAndForeground";
import { VerifiedEquipment } from "@/lib/api";
import { cleanOcrText, extractVin, unitMatch } from "@/utils/ocr";

const MONO = Platform.select({ ios: "Menlo", default: "monospace" });

type Tone = "good" | "warn" | "muted" | "plain";

interface RowStatus {
  text: string;
  tone: Tone;
  /** Shown in a fixed-width face: a VIN is read character by character. */
  mono?: boolean;
  /** The VIN's check digit adds up. */
  confirmed?: boolean;
}

interface PhotoRow {
  title: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  imageUrl: string | null;
  text: string | null;
  status: RowStatus | null;
}

/*
| What the card's chip says.
|
| Every upload is stored as "verified", so the old green VERIFIED chip appeared
| on a photo of a laptop. Nothing checks these photos on the server; the chip
| now says only what the app can tell from the text read off them.
*/
function equipmentCheck(item: VerifiedEquipment, vinFound: boolean): { label: string; tone: Tone } {
  if (vinFound) return { label: "VIN read", tone: "good" };

  const anyText = [item.vin_text, item.tractor_text, item.trailer_text].some((t) => !!t?.trim());
  return anyText
    ? { label: "Check photos", tone: "warn" }
    : { label: "Photos only", tone: "muted" };
}

/*
| Whether the load's unit number shows in a tractor or trailer photo. Older API
| builds do not send the load's numbers, and some loads have none: then there
| is nothing to compare against and no line is shown.
*/
function unitStatus(raw: string | null, unitNumber: string | null | undefined, unit: "truck" | "trailer"): RowStatus | null {
  const number = unitNumber?.trim();
  if (!number) return null;

  return unitMatch(raw, number)
    ? { text: `Matches ${unit} #${number}`, tone: "good" }
    : { text: "Unit number not read", tone: "muted" };
}

/** "10/13/2026 · 04:52 PM" in the phone's own format, or "" for a missing date. */
function formatStamp(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.toLocaleDateString()} · ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

export default function MyEquipmentScreen() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { equipmentHistory, isLoading, error, refetch } = useCompleteProfile();
  const [pulling, setPulling] = useState(false);
  const [viewer, setViewer] = useState<{ url: string; title: string } | null>(null);

  useRefreshOnFocusAndForeground(refetch);

  const onPull = useCallback(async () => {
    setPulling(true);
    try {
      await refetch();
    } finally {
      setPulling(false);
    }
  }, [refetch]);

  const borderColor = theme.border;
  const amber = theme.warningText;

  const toneColor = (tone: Tone) =>
    tone === "good" ? theme.successText : tone === "warn" ? amber : tone === "muted" ? theme.secondaryText : theme.text;

  // The card's chip for each tone: green, amber, or a plain grey.
  const chipTone = (tone: Tone): ChipTone =>
    tone === "good" ? "green" : tone === "warn" ? "amber" : "grey";

  const renderCard = (item: VerifiedEquipment) => {
    const vin = extractVin(item.vin_text);
    const check = equipmentCheck(item, !!vin);
    const shipment = item.shipment;
    const loadName =
      shipment?.shipment_no || shipment?.pro_number || `#${shipment?.id ?? item.shipment_id}`;
    const submitted = formatStamp(item.updated_at) || formatStamp(item.created_at);

    const rows: PhotoRow[] = [
      {
        title: "VIN plate",
        icon: "barcode-scan",
        imageUrl: item.vin_image_url,
        text: item.vin_text,
        status: vin
          ? { text: vin.vin, tone: "plain", mono: true, confirmed: vin.confirmed }
          : { text: "No VIN found in photo", tone: "warn" },
      },
      {
        title: "Tractor",
        icon: "truck",
        imageUrl: item.tractor_image_url,
        text: item.tractor_text,
        status: unitStatus(item.tractor_text, shipment?.truck_number, "truck"),
      },
      {
        title: "Trailer",
        icon: "truck-trailer",
        imageUrl: item.trailer_image_url,
        text: item.trailer_text,
        status: unitStatus(item.trailer_text, shipment?.trailer_number, "trailer"),
      },
    ];

    // "10/13/2026 · 04:52 PM": the date in the line, the time on its own at the right.
    const [submittedDate, submittedTime] = submitted.split(" · ");

    return (
      <Card key={item.id} padding={0}>
        {/* A card per load: its name and chip, then its photos as rows. */}
        <View style={styles.cardHeader}>
          <IconBadge icon="truck-check-outline" tone="brand" size="md" />
          <AppText
            variant="title"
            style={{ color: theme.text, flex: 1, fontFamily: Fonts.bold }}
            numberOfLines={1}
          >
            Load {loadName}
          </AppText>
          <Chip label={check.label} tone={chipTone(check.tone)} />
        </View>

        <View style={[styles.hairline, { backgroundColor: borderColor }]} />

        {rows.map((row, index) => (
          <EquipmentRow
            key={row.title}
            title={row.title}
            icon={row.icon}
            imageUrl={row.imageUrl}
            rawText={row.text}
            status={row.status}
            statusColor={toneColor(row.status?.tone ?? "plain")}
            borderColor={borderColor}
            divider={index < rows.length - 1}
            onOpenImage={(url) => setViewer({ url, title: `${row.title} · Load ${loadName}` })}
          />
        ))}

        {submitted ? (
          <View style={[styles.cardFooter, { borderTopColor: borderColor }]}>
            <MaterialCommunityIcons name="clock-outline" size={15} color={theme.secondaryText} />
            <AppText variant="caption" style={{ color: theme.secondaryText, flex: 1 }}>
              Submitted {submittedDate}
            </AppText>
            {submittedTime ? (
              <AppText variant="caption" style={{ color: theme.secondaryText }}>
                {submittedTime}
              </AppText>
            ) : null}
          </View>
        ) : null}
      </Card>
    );
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.screen, { backgroundColor: theme.background }]}
    >
      <View style={[styles.inner, { backgroundColor: theme.background }]}>
        {/* Back, the page's name, then the bell and the menu as on the tabs. */}
        <NavHeader title="Equipment History" right={<AppHeader appName="" compact />} />

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={pulling}
              onRefresh={onPull}
              tintColor={theme.primaryButton}
            />
          }
        >
          <AppText variant="body" style={{ color: theme.secondaryText, marginBottom: 4 }}>
            Photos you took to verify your loads
          </AppText>

          {isLoading && equipmentHistory.length === 0 ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator size="large" color={theme.primaryButton} />
            </View>
          ) : error && equipmentHistory.length === 0 ? (
            <RetryNotice
              title="Couldn't load your equipment"
              message={error}
              onRetry={onPull}
              busy={pulling}
            />
          ) : equipmentHistory.length === 0 ? (
            <Card style={styles.emptyCard}>
              <IconBadge icon="truck-outline" tone="brand" size="lg" />
              <AppText variant="label1" style={{ color: theme.secondaryText, textAlign: "center" }}>
                No equipment photos yet.
              </AppText>
            </Card>
          ) : (
            <>
              {error ? (
                <RetryNotice
                  title="Couldn't update your equipment"
                  message={error}
                  onRetry={onPull}
                  busy={pulling}
                />
              ) : null}
              <View style={styles.cards}>{equipmentHistory.map(renderCard)}</View>
            </>
          )}
        </ScrollView>
      </View>

      <Modal
        visible={!!viewer}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setViewer(null)}
      >
        <Pressable
          style={styles.viewer}
          onPress={() => setViewer(null)}
          accessibilityLabel="Close photo"
        >
          {viewer ? (
            <Image
              source={{ uri: viewer.url }}
              style={styles.viewerImage}
              resizeMode="contain"
            />
          ) : null}
          <View style={[styles.viewerBar, { top: insets.top + 12 }]}>
            {/* "VIN plate · Load 123" shown as the photo's name over the load's. */}
            <View style={styles.viewerTitles}>
              <AppText variant="label" style={styles.viewerTitle} numberOfLines={1}>
                {(viewer?.title ?? "").split(" · ")[0]}
              </AppText>
              {(viewer?.title ?? "").split(" · ")[1] ? (
                <AppText variant="caption" style={styles.viewerSubtitle} numberOfLines={1}>
                  {(viewer?.title ?? "").split(" · ")[1]}
                </AppText>
              ) : null}
            </View>
            <Pressable
              onPress={() => setViewer(null)}
              hitSlop={12}
              style={styles.viewerClose}
              accessibilityRole="button"
              accessibilityLabel="Close photo"
            >
              <MaterialCommunityIcons name="close" size={24} color="#FFFFFF" />
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

interface EquipmentRowProps {
  title: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  imageUrl: string | null;
  rawText: string | null;
  status: RowStatus | null;
  statusColor: string;
  borderColor: string;
  /** A hairline under the row, starting after the icon. Off on the card's last row. */
  divider?: boolean;
  onOpenImage: (url: string) => void;
}

/*
| One photo and what was read off it: what it shows (the VIN, or whether the
| load's unit number appears), then the scanned text as a two-line summary that
| opens to the lines exactly as the phone read them, which is what the broker
| sees too.
*/
function EquipmentRow({
  title,
  icon,
  imageUrl,
  rawText,
  status,
  statusColor,
  borderColor,
  divider = false,
  onOpenImage,
}: EquipmentRowProps) {
  const theme = useAppTheme();
  const [expanded, setExpanded] = useState(false);

  const summary = cleanOcrText(rawText);
  const lines = rawText?.trim() ?? "";

  return (
    <>
    <View style={styles.row}>
      <IconBadge icon={icon} tone="brand" size="sm" style={styles.rowIcon} />

      <View style={styles.rowBody}>
        <View style={styles.rowText}>
          <AppText variant="tiny" style={{ color: theme.secondaryText }}>
            {title}
          </AppText>

          {status ? (
            <View style={styles.statusLine}>
              <AppText
                variant="label"
                numberOfLines={1}
                style={[
                  { color: statusColor, flexShrink: 1 },
                  status.mono ? { fontFamily: MONO, letterSpacing: 0.5 } : {},
                ]}
              >
                {status.text}
              </AppText>
              {status.confirmed ? (
                <MaterialCommunityIcons
                  name="check-decagram"
                  size={15}
                  color={theme.success}
                  accessibilityLabel="Check digit matches"
                />
              ) : null}
            </View>
          ) : null}

          {summary ? (
            <Pressable
              onPress={() => setExpanded((open) => !open)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={expanded ? "Hide scanned text" : "Show all scanned text"}
              style={styles.scanned}
            >
              <View style={styles.scannedLabel}>
                <AppText variant="tiny" style={{ color: theme.accentText, fontFamily: Fonts.semiBold }}>
                  Scanned text
                </AppText>
                <MaterialCommunityIcons
                  name={expanded ? "chevron-up" : "chevron-down"}
                  size={16}
                  color={theme.accentText}
                />
              </View>
              {expanded ? (
                <View style={[styles.rawBox, { backgroundColor: theme.cardSecondary }]}>
                  <AppText
                    variant="tiny"
                    style={{ color: theme.text, fontFamily: MONO, lineHeight: 15 }}
                  >
                    {lines}
                  </AppText>
                </View>
              ) : (
                <AppText
                  variant="caption"
                  numberOfLines={2}
                  ellipsizeMode="tail"
                  style={{ color: theme.text }}
                >
                  {summary}
                </AppText>
              )}
            </Pressable>
          ) : (
            <AppText variant="caption" style={{ color: theme.secondaryText, marginTop: 4 }}>
              No text read from photo
            </AppText>
          )}
        </View>

        {imageUrl ? (
          <Pressable
            onPress={() => onOpenImage(imageUrl)}
            hitSlop={6}
            accessibilityRole="imagebutton"
            accessibilityLabel={`Open ${title} photo`}
          >
            <Image
              source={{ uri: imageUrl }}
              style={[styles.thumbnail, { backgroundColor: theme.cardSecondary }]}
            />
          </Pressable>
        ) : null}
      </View>
    </View>

    {/* The hairline starts after the icon, like the other lists. */}
    {divider ? <View style={[styles.rowDivider, { backgroundColor: borderColor }]} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  inner: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    paddingTop: 4,
    gap: 12,
  },
  centerContainer: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
  },
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 32,
    marginTop: 4,
  },
  /* One card per load. */
  cards: { gap: 16 },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingHorizontal: 16,
  },
  rowIcon: {
    marginTop: 14,
  },
  rowBody: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 14,
  },
  /* Card edge (16) + icon square (32) + gap (12). */
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 60,
  },
  rowText: { flex: 1, minWidth: 0 },
  statusLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  scanned: { marginTop: 8 },
  scannedLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    marginBottom: 4,
  },
  /* The scanned lines in a grey panel. */
  rawBox: {
    borderRadius: Radius.sm,
    padding: 12,
    marginTop: 2,
  },
  /* The photo as a rounded grey square until it loads. */
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: Radius.sm,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  viewer: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  viewerImage: {
    width: "100%",
    height: "80%",
  },
  viewerBar: {
    position: "absolute",
    left: 20,
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  viewerTitles: {
    flex: 1,
  },
  /* White over the photo, in both themes. */
  viewerTitle: {
    color: "#FFFFFF",
  },
  viewerSubtitle: {
    color: "rgba(255,255,255,0.7)",
  },
  viewerClose: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
});
