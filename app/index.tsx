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
      <Text style={styles.title}>ChamaChef</Text>

      <Image
        source={require('../assets/images/Chef1.png')} 
        style={styles.image}
        resizeMode="contain"
      />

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
    backgroundColor: '#F9F9F6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '500',
    marginBottom: 32,
    fontFamily: 'Montserrat Alternates',
  },
  image: {
    width: 280,
    height: 280,
    marginBottom: 48,
  },
  button: {
    backgroundColor: '#E76F51',
    paddingVertical: 14,
    paddingHorizontal: 36,
    borderRadius: 10,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});