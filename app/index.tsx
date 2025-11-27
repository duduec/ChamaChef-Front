import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import SuccessModal from '../components/SuccessModal';
import { useAuth } from '../contexts/AuthContext';

export const navigationOptions = {
  headerShown: false,
};

export const screenOptions = {
  headerShown: false,
};

export default function IndexScreen() {
  const { setGuest } = useAuth();
  const scaleAnim1 = useRef(new Animated.Value(1)).current;
  const scaleAnim2 = useRef(new Animated.Value(1)).current;
  const scaleAnim3 = useRef(new Animated.Value(1)).current;
  const translateXAnim1 = useRef(new Animated.Value(0)).current;
  const translateXAnim2 = useRef(new Animated.Value(0)).current;
  const translateXAnim3 = useRef(new Animated.Value(0)).current;
  
  // Animações para os elementos de conteúdo
  const opacityContent = useRef(new Animated.Value(1)).current;
  
  const [isAnimating, setIsAnimating] = useState(false);
  // Loader de visitante
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [showChefLoader, setShowChefLoader] = useState(false);
  const [chefExit, setChefExit] = useState(false);
  const chefTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleButtonPress = () => {
    if (isAnimating) return;
    
    setIsAnimating(true);
    
    Animated.parallel([
      // Elemento 1 (superior direito) - sai para a direita
      Animated.timing(scaleAnim1, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(translateXAnim1, {
        toValue: 300,
        duration: 600,
        useNativeDriver: true,
      }),
      // Elemento 2 (inferior esquerdo) - sai para a esquerda
      Animated.timing(scaleAnim2, {
        toValue: 0,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(translateXAnim2, {
        toValue: -300,
        duration: 700,
        useNativeDriver: true,
      }),
      // Elemento 3 (esquerdo) - sai para a esquerda
      Animated.timing(scaleAnim3, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(translateXAnim3, {
        toValue: -300,
        duration: 800,
        useNativeDriver: true,
      }),
      // Animações do conteúdo principal
      Animated.timing(opacityContent, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Navegar para a próxima página após a animação terminar
      router.push('../login');
    });
  };

  const handleGuest = () => {
    setGuest(true);
    setShowLoadingModal(true);
    setIsLoading(true);
    setLoadingMessage('');
    setShowChefLoader(true);
    setChefExit(false);
    if (chefTimerRef.current) {
      clearTimeout(chefTimerRef.current);
      chefTimerRef.current = null;
    }
    chefTimerRef.current = setTimeout(() => {
      setChefExit(true);
    }, 500);
  };

  return (
    <View style={styles.container}>
      {/* Elementos abstratos de fundo */}
      <Animated.View 
        style={[
          styles.backgroundElement1,
          { 
            transform: [
              { scale: scaleAnim1 },
              { translateX: translateXAnim1 }
            ] 
          }
        ]} 
      />
      <Animated.View 
        style={[
          styles.backgroundElement2,
          { 
            transform: [
              { scale: scaleAnim2 },
              { translateX: translateXAnim2 }
            ] 
          }
        ]} 
      />
      <Animated.View 
        style={[
          styles.backgroundElement3,
          { 
            transform: [
              { scale: scaleAnim3 },
              { translateX: translateXAnim3 },
              { rotate: '30deg' }
            ] 
          }
        ]} 
      />
      
      <View style={styles.centerContent}>
        <Animated.View 
          style={[
            styles.titleLogoContainer,
            {
              opacity: opacityContent
            }
          ]}
        >
          <View style={styles.headerSection}>
            <Text style={styles.mainTitle}>Bem-vindo(a) ao</Text>
          </View>
          
          <View style={styles.logoSection}>
            <Image
              source={require('../assets/images/ChamaChefCh.png')}
              style={styles.brandImage}
              resizeMode="contain"
            />
          </View>
        </Animated.View>

        <View style={styles.flexSpacerSmall} />
        
        <Animated.View 
          style={[
            styles.descriptionCard,
            {
              opacity: opacityContent
            }
          ]}
        >
          <Text style={styles.descriptionTitle}>Sua rede gastronômica completa</Text>
          <View style={styles.featuresList}>
            <View style={styles.featureItem}>
              <View style={styles.featureDot} />
              <Text style={styles.featureText}>Conecte-se com chefs, estabelecimentos e contratantes</Text>
            </View>
            <View style={styles.featureItem}>
              <View style={styles.featureDot} />
              <Text style={styles.featureText}>Compartilhe sua paixão pela gastronomia</Text>
            </View>
            <View style={styles.featureItem}>
              <View style={styles.featureDot} />
              <Text style={styles.featureText}>Descubra oportunidades únicas</Text>
            </View>
            {/* CTA visitante abaixo dos tópicos */}
            <View style={styles.guestRow}>
              <Text style={styles.guestText}>quer uma degustação?</Text>
              <TouchableOpacity onPress={handleGuest} activeOpacity={0.8}>
                <Text style={styles.guestLink}>clique aqui</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>

        <View style={styles.flexSpacerLarge} />
      </View>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={handleButtonPress}>
          <Text style={styles.buttonText}>Mão na massa!</Text>
        </TouchableOpacity>
      </View>

      {/* Modal de carregamento/sucesso para visitante */}
      {showLoadingModal && (
        <SuccessModal
          visible={showLoadingModal}
          onClose={() => {
            setShowLoadingModal(false);
            setIsLoading(false);
            setLoadingMessage('');
            setShowChefLoader(false);
            setChefExit(false);
          }}
          title={showChefLoader ? '' : (isLoading ? 'Carregando...' : '')}
          message={showChefLoader ? '' : loadingMessage}
          isLoading={isLoading}
          messageBold={false}
          messageLarge={false}
          successVariant={!isLoading && !showChefLoader ? 'messageCheckLogo' : undefined}
          successLogoSource={require('../assets/images/Chef.png')}
          loaderVariant={showChefLoader ? 'chefLoader' : undefined}
          loaderShouldExit={chefExit}
          onLoaderExitComplete={() => {
            if (chefTimerRef.current) {
              clearTimeout(chefTimerRef.current);
              chefTimerRef.current = null;
            }
            setShowChefLoader(false);
            setShowLoadingModal(false);
            setIsLoading(false);
            setLoadingMessage('');
            setChefExit(false);
            router.replace('/(tabs)/home');
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backgroundElement1: {
    position: 'absolute',
    top: -50,
    right: -100,
    width: 250,
    height: 250,
    backgroundColor: 'rgba(245, 245, 245, 0.03)',
    borderRadius: 125,
  },
  backgroundElement2: {
    position: 'absolute',
    bottom: -80,
    left: -120,
    width: 250,
    height: 250,
    backgroundColor: 'rgba(245, 245, 245, 0.02)',
    borderRadius: 125,
  },
  backgroundElement3: {
    position: 'absolute',
    top: 200,
    left: -50,
    width: 150,
    height: 400,
    backgroundColor: 'rgba(245, 245, 245, 0.025)',
    borderRadius: 75,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 100,
    paddingBottom: 120, 
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  titleLogoContainer: {
    alignItems: 'center',
    marginTop: 10, 
  },
  logoSection: {
    alignItems: 'center',
  },
  flexSpacer: {
    flex: 1,
    minHeight: 30,
  },
  flexSpacerSmall: {
    flex: 0.7,
    minHeight: 20,
  },
  flexSpacerLarge: {
    flex: 1.3,
    minHeight: 40,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: 50,
  },
  mainTitle: {
    fontSize: 24,
    color: 'rgba(245, 245, 245, 0.9)',
    textAlign: 'center',
    fontWeight: '300',
    letterSpacing: 1,
  },
  brandImage: {
    width: 320,
    height: 160,
  },
  descriptionCard: {
    backgroundColor: 'rgba(42, 42, 42, 0.6)',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    maxWidth: 350,
    borderWidth: 1,
    borderColor: 'rgba(245, 245, 245, 0.1)',
    alignItems: 'center',
  },
  descriptionTitle: {
    fontSize: 18,
    color: '#F5F5F5',
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: '600',
  },
  featuresList: {
    gap: 15,
    width: '100%',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    justifyContent: 'flex-start',
  },
  featureDot: {
    width: 6,
    height: 6,
    backgroundColor: '#E76F51',
    borderRadius: 3,
  },
  featureText: {
    fontSize: 16,
    color: 'rgba(245, 245, 245, 0.8)',
    flex: 1,
    lineHeight: 22,
  },
  guestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    flexWrap: 'wrap',
    gap: 6,
  },
  guestText: {
    color: 'rgba(245,245,245,0.7)',
    fontSize: 15,
    fontWeight: 'normal',
  },
  guestLink: {
    color: '#E76F51',
    fontSize: 15,
    fontWeight: 'bold',
    textDecorationLine: 'none',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#FFF',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
    marginBottom: 38,
  },
  buttonText: {
    color: '#1E1E1E',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});