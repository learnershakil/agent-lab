import { requireNativeView } from 'expo';
import * as React from 'react';
import { MultiProfileWebviewViewProps, MultiProfileWebviewRef } from './MultiProfileWebview.types';

const NativeView = requireNativeView<MultiProfileWebviewViewProps>('MultiProfileWebview');

const MultiProfileWebviewView = React.forwardRef<MultiProfileWebviewRef, MultiProfileWebviewViewProps>(
  function MultiProfileWebviewView(props, ref) {
    const nativeRef = React.useRef<any>(null);

    React.useImperativeHandle(ref, () => ({
      reload: async () => {
        if (nativeRef.current?.reload) {
          return await nativeRef.current.reload();
        }
      },
      goBack: async () => {
        if (nativeRef.current?.goBack) {
          return await nativeRef.current.goBack();
        }
        return false;
      },
      canGoBack: async () => {
        if (nativeRef.current?.canGoBack) {
          return await nativeRef.current.canGoBack();
        }
        return false;
      }
    }));

    return <NativeView ref={nativeRef as any} {...(props as any)} />;
  }
);

export default MultiProfileWebviewView;
