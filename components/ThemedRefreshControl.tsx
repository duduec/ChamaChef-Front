import React from 'react';
import { ColorValue, RefreshControl } from 'react-native';

interface ThemedRefreshControlProps {
  refreshing: boolean;
  onRefresh: () => void | Promise<void>;
  /** Opcional: cor primária personalizada */
  color?: ColorValue;
  /** Opcional: fundo do círculo em Android */
  progressBackgroundColor?: ColorValue;
  /** Offset vertical (Android) */
  progressViewOffset?: number;
  /** Desabilitar comportamento */
  enabled?: boolean;
}

/**
 * Componente que padroniza o spinner do pull-to-refresh para ficar SEMPRE branco
 * em ambos os sistemas, evitando regressão para preto após reiniciar.
 */
export function ThemedRefreshControl({
  refreshing,
  onRefresh,
  color = '#FFFFFF',
  progressBackgroundColor = '#1E1E1E',
  progressViewOffset = 0,
  enabled = true,
}: ThemedRefreshControlProps) {
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      enabled={enabled}
      // iOS: tintColor / titleColor controlam spinner e texto
      tintColor={color as string}
      titleColor={color as string}
      // Android: colors é array; progressBackgroundColor controla fundo
      colors={[color as string]}
      progressBackgroundColor={progressBackgroundColor as string}
      progressViewOffset={progressViewOffset}
    />
  );
}

export default ThemedRefreshControl;
