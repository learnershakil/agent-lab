import * as React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MultiProfileWebviewViewProps, MultiProfileWebviewRef } from './MultiProfileWebview.types';

const MultiProfileWebviewView = React.forwardRef<MultiProfileWebviewRef, MultiProfileWebviewViewProps>(
  function MultiProfileWebviewView(props, ref) {
    React.useImperativeHandle(ref, () => ({
      reload: async () => {},
      goBack: async () => false,
      canGoBack: async () => false
    }));

    return (
      <View style={[styles.container, props.style]}>
        <View style={styles.card}>
          <Text style={styles.title}>Native Isolation Required</Text>
          <Text style={styles.desc}>
            Multi-profile browser isolation requires Android (with AndroidX WebKit ProfileStore) or iOS (WKWebsiteDataStore).
          </Text>
          <Text style={styles.sub}>
            Profile: {props.profileName}
          </Text>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0F17',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 24,
    maxWidth: 480,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155'
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 8
  },
  desc: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12
  },
  sub: {
    fontSize: 12,
    color: '#38BDF8',
    fontFamily: 'monospace'
  }
});

export default MultiProfileWebviewView;
