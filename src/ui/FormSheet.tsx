import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { KeyboardTypeOptions } from 'react-native';
import { Button, styles as shared } from './parts.tsx';
import { colors } from './theme.ts';

export interface Field {
  key: string;
  label: string;
  placeholder?: string;
  initial?: string;
  keyboard?: KeyboardTypeOptions;
  hint?: string;
}

export interface FormRequest {
  title: string;
  message?: string;
  fields: Field[];
  submitLabel: string;
  /** Return true to close the sheet. */
  onSubmit: (values: Record<string, string>) => boolean;
}

/**
 * A bottom sheet with a few text boxes, used for every form in the app.
 * It is a plain overlay, not a Modal, so it can sit on top of the battery
 * page (itself a Modal) without stacking two Modals on iPhone.
 */
export function FormSheet({ request, onClose }: { request: FormRequest | null; onClose: () => void }) {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (request) setValues(Object.fromEntries(request.fields.map((f) => [f.key, f.initial ?? ''])));
  }, [request]);

  if (!request) return null;
  return (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[StyleSheet.absoluteFill, styles.backdrop]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
          <View style={styles.sheet}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <View style={styles.handle} />
              <Text style={shared.h2}>{request.title}</Text>
              {request.message ? <Text style={[shared.muted, { marginBottom: 8 }]}>{request.message}</Text> : null}
              {request.fields.map((f, i) => (
                <View key={f.key} style={{ marginTop: 10 }}>
                  <Text style={shared.label}>{f.label}</Text>
                  <TextInput
                    style={styles.input}
                    value={values[f.key] ?? ''}
                    onChangeText={(t) => setValues((v) => ({ ...v, [f.key]: t }))}
                    placeholder={f.placeholder}
                    placeholderTextColor="#9AA1AD"
                    keyboardType={f.keyboard ?? 'default'}
                    autoFocus={i === 0}
                    returnKeyType="done"
                    accessibilityLabel={f.label}
                  />
                  {f.hint ? <Text style={[shared.muted, { marginTop: 4 }]}>{f.hint}</Text> : null}
                </View>
              ))}
              <Button
                label={request.submitLabel}
                onPress={() => {
                  if (request.onSubmit(values)) onClose();
                }}
              />
              <Button label="Cancel" kind="plain" onPress={onClose} />
            </ScrollView>
          </View>
      </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
    paddingBottom: 36,
    maxHeight: '85%',
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.line, marginBottom: 14 },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
    color: colors.ink,
    marginTop: 4,
    backgroundColor: colors.background,
  },
});
