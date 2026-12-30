import AppText from "@/components/AppText";
import { Fonts } from "@/constants/fonts";
import { Palette, Radius } from "@/constants/theme";
import { LiveCamera, type CaptureResult } from "@/components/LiveCamera";
import { shrinkPhoto } from "@/utils/photos";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Modal, StyleSheet, View } from "react-native";

/*
| Photos are taken with our own camera, inside the app.
|
| The phone's camera app came back empty-handed too easily: after the shot it
| shows a review screen, and a driver who swiped back instead of confirming
| discarded the photo without being told. This stays in the app, takes the
| photo on one tap, and stamps it with time and place like the delivery form's
| camera already does.
*/

interface Props {
  visible: boolean;
  /** Shown over the viewfinder, e.g. "Proof of delivery". */
  title: string;
  onCaptured: (photo: CaptureResult) => void;
  onClose: () => void;
}

export default function PhotoCaptureModal({ visible, title, onCaptured, onClose }: Props) {
  /*
  | Shrinking a full-size shot takes a second or two on a low-end phone, and
  | the shutter is live again as soon as the picture is taken. While a photo
  | is being saved further taps are ignored and the screen says so; a result
  | that arrives after the camera was closed (or reopened) is dropped, so a
  | late shot can never land on the wrong question or close a newer camera.
  */
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const opening = useRef(0);

  // Opening or closing starts afresh: reset while rendering, the refs in the effect below.
  const [shownVisible, setShownVisible] = useState(visible);
  if (shownVisible !== visible) {
    setShownVisible(visible);
    setSaving(false);
  }

  useEffect(() => {
    opening.current += 1;
    savingRef.current = false;
  }, [visible]);

  const handleCapture = async (result: CaptureResult) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);

    const mine = opening.current;
    const uri = await shrinkPhoto(result.uri);
    if (opening.current !== mine) return;

    savingRef.current = false;
    setSaving(false);
    onCaptured({ ...result, uri });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={styles.modal}>
        {visible && (
          <LiveCamera
            accessLevel="full"
            onCapture={handleCapture}
            onClose={onClose}
            showFlip
            showCapture
            // Drawn by the camera under its close button, so the two never overlap.
            title={title}
            style={styles.camera}
          />
        )}

        {saving && (
          <View style={styles.saving}>
            <View style={styles.savingCard}>
              <ActivityIndicator color={Palette.white} />
              <AppText variant="label1" style={styles.savingText}>
                Saving photo…
              </AppText>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

/* Drawn over the live camera, so the same in light and dark mode. */
const styles = StyleSheet.create({
  modal: { flex: 1, backgroundColor: Palette.black },
  camera: { flex: 1 },
  saving: {
    ...StyleSheet.absoluteFill,
    zIndex: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  // White on a dark rounded card in the middle of the viewfinder.
  savingCard: {
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 28,
    paddingVertical: 22,
    borderRadius: Radius.xl,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  savingText: { color: Palette.white, fontFamily: Fonts.semiBold },
});
