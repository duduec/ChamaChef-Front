import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Link } from 'expo-router';

export const navigationOptions = {
  headerShown: false,
};

export const screenOptions = {
  headerShown: false,
};

export default function IndexScreen() {
  return (
    <View style={styles.container}>
      {/* Título no topo */}
      <View style={styles.top}>
        <Text style={styles.title}>ChamaChef</Text>
      </View>

      {/*troca de imagem pro logo do ChamaChef*/}
      <View style={styles.middle}>
        <Image
          source={require('../assets/images/logo_chamachef.png')}
          style={styles.image}
          resizeMode="contain"
        />
      </View>

      {/* Botão fixo na parte inferior */}
      <Link href="../login" asChild>
        <TouchableOpacity style={styles.button}>
          <Text style={styles.buttonText}>Mão na massa</Text>
        </TouchableOpacity>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F9F6',
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  top: {
    marginTop: 60,
    marginBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: '500',
    fontFamily: 'Montserrat Alternates',
    textAlign: 'center',
  },
  middle: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: 400,
    height: 300,
    marginTop: 200,
  },
  button: {
    marginBottom: 40,
    backgroundColor: '#E76F51',
    paddingVertical: 18,
    paddingHorizontal: 64,
    borderRadius: 10,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

