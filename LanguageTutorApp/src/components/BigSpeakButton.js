import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

/**
 * Large, accessible tap-to-speak control for beginner learners.
 */
export default function BigSpeakButton({
  isListening,
  isBusy,
  onPress,
  chunkCount = 0,
}) {
  const title = isBusy
    ? 'Tutor is thinking...'
    : isListening
      ? 'Tap to Send'
      : 'Start / Speak';

  const subtitle = isBusy
    ? 'Preparing a gentle reply'
    : isListening
      ? `Listening... (${chunkCount} audio frames)`
      : 'Speak in Telugu, Malayalam, or English';

  return (
    <TouchableOpacity
      style={[
        styles.button,
        isListening && styles.buttonListening,
        isBusy && styles.buttonBusy,
      ]}
      onPress={onPress}
      disabled={isBusy}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={title}>
      <View style={styles.innerRow}>
        {isBusy ? (
          <ActivityIndicator color="#FFFFFF" size="small" style={styles.icon} />
        ) : (
          <View style={[styles.dot, isListening && styles.dotListening]} />
        )}
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#1E5B4C',
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  buttonListening: {
    backgroundColor: '#B84A27',
  },
  buttonBusy: {
    backgroundColor: '#6C7A75',
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#A7E3CE',
    marginRight: 10,
  },
  dotListening: {
    backgroundColor: '#FFE082',
  },
  icon: {
    marginRight: 10,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    color: '#E6F4EF',
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
});
