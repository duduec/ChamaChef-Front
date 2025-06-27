import { Link } from 'expo-router';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export const navigationOptions = {
  headerShown: false,
};

export const screenOptions = {
  headerShown: false,
};

export default function IndexScreen() {
  return (
    <View style={styles.container}>
      {/* Elementos abstratos de fundo */}
      <View style={styles.backgroundElement1} />
      <View style={styles.backgroundElement2} />
      <View style={styles.backgroundElement3} />
      
      <View style={styles.centerContent}>
        <View style={styles.titleSection}>
          <Text style={styles.mainTitle}>Bem-vindo ao</Text>
          <Image
            source={require('../assets/images/ChamaChefCh.png')}
            style={styles.brandImage}
            resizeMode="contain"
          />
        </View>
        
        <View style={styles.descriptionCard}>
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
          </View>
        </View>
      </View>
      
      <Link href="../login" asChild>
        <TouchableOpacity style={styles.button}>
          <Text style={styles.buttonText}>Mão na massa!</Text>
        </TouchableOpacity>
      </Link>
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
  // Elementos abstratos de fundo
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
    transform: [{ rotate: '30deg' }],
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 80,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: 50,
  },
  mainTitle: {
    fontSize: 24,
    color: 'rgba(245, 245, 245, 0.9)',
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: '300',
    letterSpacing: 1,
  },
  brandImage: {
    width: 340,
    height: 170,
  },
  descriptionCard: {
    backgroundColor: 'rgba(42, 42, 42, 0.6)',
    borderRadius: 20,
    padding: 30,
    width: '85%',
    maxWidth: 340,
    borderWidth: 1,
    borderColor: 'rgba(245, 245, 245, 0.1)',
    alignItems: 'center',
  },
  descriptionTitle: {
    fontSize: 20,
    color: '#F5F5F5',
    textAlign: 'center',
    marginBottom: 25,
    fontWeight: '600',
  },
  featuresList: {
    gap: 18,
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
  button: {
    position: 'absolute',
    bottom: 78,
    alignSelf: 'center',
    width: 280,
    height: 60,
    backgroundColor: '#FFF',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonText: {
    color: '#1E1E1E',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});