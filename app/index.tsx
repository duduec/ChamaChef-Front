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
      <View style={styles.centerContent}>
        <Image
          source={require('../assets/images/logo_chamachef.png')}
          style={styles.image}
          resizeMode="contain"
        />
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
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  image: {
    width: 400,
    height: 400,
    marginBottom: 32,
    marginTop: -40, // Sobe a imagem
  },
  button: {
    position: 'absolute',
    bottom: 78, // Sobe o botão
    alignSelf: 'center',
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
});