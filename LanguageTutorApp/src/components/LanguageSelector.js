import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LANGUAGES } from '../config/prompts';

const LANGUAGE_LIST = [
  LANGUAGES.telugu,
  LANGUAGES.malayalam,
  LANGUAGES.english,
];

/**
 * Toggle bar for switching between Telugu, Malayalam, and English.
 */
export default function LanguageSelector({ selectedLanguage, onSelect }) {
  return (
    <View style={styles.container} accessibilityRole="tablist">
      {LANGUAGE_LIST.map(lang => {
        const active = selectedLanguage === lang.key;
        return (
          <TouchableOpacity
            key={lang.key}
            style={[styles.pill, active && styles.pillActive]}
            onPress={() => onSelect(lang.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            activeOpacity={0.8}>
            <Text style={[styles.nativeLabel, active && styles.labelActive]}>
              {lang.label}
            </Text>
            {lang.key !== 'english' ? (
              <Text style={[styles.subLabel, active && styles.subLabelActive]}>
                {lang.englishName}
              </Text>
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#EAE4D8',
    borderRadius: 16,
    padding: 4,
    gap: 4,
  },
  pill: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: '#1E5B4C',
  },
  nativeLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2F3A36',
  },
  labelActive: {
    color: '#FFFFFF',
  },
  subLabel: {
    fontSize: 11,
    color: '#5B6762',
    marginTop: 1,
  },
  subLabelActive: {
    color: '#D5ECE4',
  },
});
