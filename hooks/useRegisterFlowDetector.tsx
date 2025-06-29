import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { useRegisterContext } from '../contexts/RegisterContext';

type RegisterScreen = 
  | '/register/register'
  | '/register/register_segunda_etapa'
  | '/register/cozinheiro'
  | '/register/contratante'
  | '/register/estabelecimento';

const REGISTER_SCREENS: RegisterScreen[] = [
  '/register/register',
  '/register/register_segunda_etapa',
  '/register/cozinheiro',
  '/register/contratante',
  '/register/estabelecimento'
];

const REGISTER_DATA_KEY = '@ChamaChef:registerData';
const LAST_SCREEN_KEY = '@ChamaChef:lastScreen';

export function useRegisterFlowDetector(currentScreen: string) {
  const isRegisterScreen = REGISTER_SCREENS.includes(currentScreen as RegisterScreen);
  const lastScreenRef = useRef<string | null>(null);
  const { clearRegisterData } = useRegisterContext();

  useFocusEffect(
    useCallback(() => {
      const checkAndClearData = async () => {
        try {
          const lastScreen = await AsyncStorage.getItem(LAST_SCREEN_KEY);
          lastScreenRef.current = lastScreen;

          // Se a tela atual é uma tela de registro
          if (isRegisterScreen) {
            // Salva a tela atual como a última tela visitada
            await AsyncStorage.setItem(LAST_SCREEN_KEY, currentScreen);
          } else {
            // Se não é uma tela de registro e a última tela era de registro
            if (lastScreen && REGISTER_SCREENS.includes(lastScreen as RegisterScreen)) {
              // Limpa TODOS os dados de registro
              await clearRegisterData(); // Limpa o contexto
              await AsyncStorage.multiRemove([
                REGISTER_DATA_KEY,
                'registerForm', // Dados da primeira etapa
                'registerSecondStep', // Dados da segunda etapa
                'registerFirstStep', // Outros dados que podem existir
              ]);
            }
            // Atualiza a última tela visitada
            await AsyncStorage.setItem(LAST_SCREEN_KEY, currentScreen);
          }
        } catch (error) {
          console.error('Erro ao verificar fluxo de registro:', error);
        }
      };

      checkAndClearData();
    }, [currentScreen, isRegisterScreen, clearRegisterData])
  );

  return {
    isRegisterScreen,
    clearRegisterData: async () => {
      try {
        await clearRegisterData();
        await AsyncStorage.multiRemove([
          REGISTER_DATA_KEY,
          'registerForm',
          'registerSecondStep',
          'registerFirstStep',
        ]);
        // Todos os dados de registro limpos manualmente
      } catch (error) {
        console.error('Erro ao limpar dados de registro:', error);
      }
    }
  };
}
