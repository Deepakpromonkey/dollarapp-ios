import AppText from '@/components/AppText';
import { Fonts } from '@/constants/fonts';
import { Radius } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { TripStep } from './types';

interface StepTimelineProps {
  steps: TripStep[];
  activeIndex: number;
}

/*
| Enough dashes for the tallest row; the line clips the rest. Steps done
| are green checks joined by a solid green line; the current step is a blue
| ring with a "Now" tag; the ones ahead are grey rings on a dotted line.
| One tight line per step: only the step under way keeps its hint below it,
| so the dotted line between steps stays short.
*/
const DASHES = Array.from({ length: 10 }, (_, i) => i);

export default function StepTimeline({ steps, activeIndex }: StepTimelineProps) {
  const theme = useAppTheme();

  return (
    <View style={styles.container}>
      {steps.map((step, index) => {
        const isCompleted = index < activeIndex;
        const isActive = index === activeIndex;
        const isLast = index === steps.length - 1;

        return (
          <View key={step.id} style={styles.row}>
            <View style={styles.timelineCol}>
              {isCompleted ? (
                <View style={[styles.dot, { backgroundColor: theme.success }]}>
                  <MaterialCommunityIcons name="check" size={13} color={theme.textCommon} />
                </View>
              ) : isActive ? (
                <View
                  style={[
                    styles.dot,
                    styles.activeDot,
                    { borderColor: theme.primaryButton, backgroundColor: theme.accentTint },
                  ]}
                >
                  <View style={[styles.activeDotInner, { backgroundColor: theme.primaryButton }]} />
                </View>
              ) : (
                <View
                  style={[
                    styles.dot,
                    styles.upcomingDot,
                    { borderColor: theme.border, backgroundColor: theme.card },
                  ]}
                />
              )}

              {!isLast && (
                <View style={styles.line}>
                  {isCompleted ? (
                    <View style={[styles.lineSolid, { backgroundColor: theme.success }]} />
                  ) : (
                    DASHES.map((i) => (
                      <View key={i} style={[styles.dash, { backgroundColor: theme.routeLine }]} />
                    ))
                  )}
                </View>
              )}
            </View>

            <View style={[styles.textCol, isLast && styles.textColLast]}>
              <View style={styles.labelRow}>
                <AppText
                  variant="label"
                  style={[
                    styles.stepLabel,
                    { color: isActive || isCompleted ? theme.text : theme.secondaryText },
                    ...(isActive ? [{ fontFamily: Fonts.bold }] : []),
                  ]}
                >
                  {step.label}
                </AppText>
                {isActive && (
                  <View style={[styles.activeBadge, { backgroundColor: theme.accentTint }]}>
                    <AppText variant="tiny" style={{ color: theme.accentText, fontFamily: Fonts.bold }}>
                      Now
                    </AppText>
                  </View>
                )}
              </View>
              {isActive ? (
                <AppText variant="caption" color="secondaryText" style={styles.sublabel}>
                  {step.sublabel}
                </AppText>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const DOT = 20;

const styles = StyleSheet.create({
  // Sits inside the journey card, which brings its own padding.
  container: {
    paddingTop: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineCol: {
    alignSelf: 'stretch',
    alignItems: 'center',
    width: DOT,
    marginRight: 14,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeDot: {
    borderWidth: 2.5,
  },
  activeDotInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  upcomingDot: {
    borderWidth: 2,
  },
  line: {
    flex: 1,
    width: 2,
    minHeight: 8,
    marginVertical: 3,
    overflow: 'hidden',
    alignItems: 'center',
  },
  lineSolid: {
    flex: 1,
    width: 2,
    borderRadius: 1,
  },
  dash: {
    width: 2,
    height: 3,
    marginBottom: 3,
    borderRadius: 1,
  },
  textCol: {
    flex: 1,
    paddingBottom: 14,
  },
  textColLast: {
    paddingBottom: 0,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: DOT,
  },
  stepLabel: {
    fontSize: 15,
  },
  activeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: Radius.pill,
  },
  sublabel: {
    marginTop: 2,
    fontSize: 13,
  },
});
