import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps,
} from "react-native";
import { colors } from "../theme";

type FormFieldProps = TextInputProps & {
  label: string;
  error?: string;
  required?: boolean;
  secureToggle?: boolean;
  keyboardType?: KeyboardTypeOptions;
};

export function FormField({
  label,
  error,
  required = false,
  secureToggle = false,
  secureTextEntry,
  ...inputProps
}: FormFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const isSecure = secureToggle && !isVisible;

  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      <View style={styles.inputRow}>
        <TextInput
          {...inputProps}
          accessibilityLabel={label || undefined}
          autoCapitalize={inputProps.autoCapitalize ?? "none"}
          placeholderTextColor={colors.muted}
          secureTextEntry={secureToggle ? isSecure : secureTextEntry}
          style={[
            styles.input,
            error ? styles.inputError : null,
            secureToggle && styles.secureInput,
          ]}
        />
        {secureToggle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isVisible ? "Hide password" : "Show password"}
            onPress={() => setIsVisible((visible) => !visible)}
            style={styles.visibilityButton}
          >
            <Text style={styles.visibilityText}>
              {isVisible ? "Hide" : "Show"}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: 10,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    marginBottom: 7,
  },
  required: {
    color: colors.error,
  },
  inputRow: {
    justifyContent: "center",
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.borderInput,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    fontSize: 14,
    minHeight: 46,
    paddingHorizontal: 14,
  },
  inputError: {
    borderColor: colors.error,
  },
  error: {
    color: colors.error,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 5,
  },
  secureInput: {
    paddingRight: 60,
  },
  visibilityButton: {
    alignItems: "center",
    height: 46,
    justifyContent: "center",
    position: "absolute",
    right: 12,
  },
  visibilityText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "600",
  },
});
