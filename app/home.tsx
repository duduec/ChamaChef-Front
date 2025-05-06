import { View, Text, Button, StyleSheet } from 'react-native';
import { Link } from 'expo-router';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bem-vindo ao ChamaChef!</Text>

      <Link href="/register/start" asChild>
        <Button title="Ir para Registro" />
      </Link>

      <Link href="/login" asChild>
        <Button title="Ir para Login" />
      </Link>

      <Link href="/" asChild>
        <Button title="Ir para Tela Inicial (start)" />
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F9F9F6',
  },
  title: {
    fontSize: 24,
    marginBottom: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
