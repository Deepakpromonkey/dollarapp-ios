import { Fonts } from "@/constants/fonts";
import { Radius } from "@/constants/theme";
import { useAppTheme } from "@/hooks/useAppTheme";
import { forwardRef, useState } from "react";
import {
    Platform,
    StyleSheet,
    TextInput,
    TextInputProps,
    TextStyle,
    View,
    ViewStyle,
} from "react-native";
import AppText from "./AppText";

interface AppInputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const AppInput = forwardRef<TextInput, AppInputProps>(
  (
    {
      label,
      error,
      containerStyle,
      inputStyle,
      leftIcon,
      rightIcon,
      onFocus,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const theme = useAppTheme();
    const [focused, setFocused] = useState(false);

    // A white box with a thin edge; brand blue while typing, red on an error.
    const borderColor = error
      ? theme.err
      : focused
        ? theme.primaryButton
        : theme.border;

    return (
      <View style={[styles.wrapper, containerStyle]}>
        {label ? (
          <AppText variant="label" style={[styles.label, { color: theme.text }]}>
            {label}
          </AppText>
        ) : null}

        <View
          style={[
            styles.inputRow,
            {
              backgroundColor: theme.card,
              borderColor,
              borderWidth: focused || error ? 1.5 : 1,
            },
          ]}
        >
          {leftIcon ? <View style={styles.iconLeft}>{leftIcon}</View> : null}

          <TextInput
            ref={ref}
            style={[
              styles.input,
              {
                color: theme.text,
                ...Platform.select({
                  android: { includeFontPadding: false },
                }),
              },
              inputStyle,
            ]}
            placeholderTextColor={theme.secondaryText}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            underlineColorAndroid="transparent"
            {...props}
          />

          {rightIcon ? <View style={styles.iconRight}>{rightIcon}</View> : null}
        </View>

        {error ? (
          <AppText variant="caption" style={{ color: theme.err }}>
            {error}
          </AppText>
        ) : null}
      </View>
    );
  },
);

export default AppInput;

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    gap: 6,
  },
  label: {
    fontFamily: Fonts.semiBold,
    fontSize: 14,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    height: 54,
    borderRadius: Radius.sm,
    paddingHorizontal: 16,
  },
  input: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: 16,
    paddingVertical: 0,
  },
  iconLeft: {
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  iconRight: {
    marginLeft: 10,
    justifyContent: "center",
    alignItems: "center",
  },
});