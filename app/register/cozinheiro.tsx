import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import { registerUser } from '../../services/auth';

const pickerSelectStyles = StyleSheet.create({
  inputIOS: {
    backgroundColor: '#232323',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 20,
    fontSize: 16,
    color: '#F5F5F5',
    fontWeight: '400',
  },
  inputAndroid: {
    backgroundColor: '#232323',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 20,
    fontSize: 16,
    color: '#F5F5F5',
    fontWeight: '400',
  },
  placeholder: {
    color: 'rgba(245, 245, 245, 0.5)',
    fontSize: 16,
  },
});

export default function ContratanteRoleScreen() {
  const [role, setRole] = useState('');
  const [interest, setInterest] = useState('');
  const [isFromRS, setIsFromRS] = useState(false);
  const [isFirstJob, setIsFirstJob] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [interestOpen, setInterestOpen] = useState(false);

  const router = useRouter();
  const {
    name,
    email,
    phone,
    birthDate,
    password,
    userType,
    city
  } = useLocalSearchParams();

  const handleAdvance = async () => {
    if (!role || !interest) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

    try {
      await registerUser({
        name: String(name),
        email: String(email),
        phone: String(phone),
        birthDate: String(birthDate),
        city: String(city), 
        password: String(password),
        userType: String(userType),
        role,
        interest,
        isFromRS,
        isFirstJob
      });

      Alert.alert('Sucesso', 'Conta criada com sucesso!');
      router.replace('/home');
    } catch (err) {
      console.error(err);
      Alert.alert('Erro', 'Não foi possível criar a conta.');
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"} 
      style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/register/register_segunda_etapa')}>
        <Image source={require('../../assets/icons/Voltar.png')} style={styles.backImage} />
      </TouchableOpacity>
      <View style={styles.innerContainer}>
        <Text style={styles.title}>Crie a sua conta</Text>
        <View style={styles.formContent}>
          <Text style={styles.inputLabel}>Qual profissional você procura?</Text>
          <View style={styles.pickerWrapper}>
            <RNPickerSelect
              onValueChange={(value) => setRole(value)}
              value={role}
              placeholder={{ label: '', value: null }}
              items={[
                { label: 'Cozinheiro', value: 'cook' },
                { label: 'Auxiliar', value: 'assistant' },
                { label: 'Chef', value: 'chef' },
                { label: 'Garçom', value: 'garcom' },
                { label: 'Confeiteiro', value: 'confeiteiro' },
                { label: 'Outros', value: 'outros' },
              ]}
              style={pickerSelectStyles}
              useNativeAndroidPickerStyle={false}
              Icon={() => null}
              onOpen={() => setRoleOpen(true)}
              onClose={() => setRoleOpen(false)}
            />
            <View style={styles.dropIconWrapper} pointerEvents="none">
              <Image
                source={roleOpen ? require('../../assets/icons/fechardrop.png') : require('../../assets/icons/abrirdrop.png')}
                style={styles.dropIcon}
                resizeMode="contain"
              />
            </View>
          </View>

          <Text style={styles.inputLabel}>Qual emprego você oferece?</Text>
          <View style={styles.pickerWrapper}>
            <RNPickerSelect
              onValueChange={(value) => setInterest(value)}
              value={interest}
              placeholder={{ label: '', value: null }}
              items={[
                { label: 'Freelance', value: 'freela' },
                { label: 'Emprego fixo', value: 'fixo' },
                { label: 'Ambos', value: 'ambos' },
              ]}
              style={pickerSelectStyles}
              useNativeAndroidPickerStyle={false}
              Icon={() => null}
              onOpen={() => setInterestOpen(true)}
              onClose={() => setInterestOpen(false)}
            />
            <View style={styles.dropIconWrapper} pointerEvents="none">
              <Image
                source={interestOpen ? require('../../assets/icons/fechardrop.png') : require('../../assets/icons/abrirdrop.png')}
                style={styles.dropIcon}
                resizeMode="contain"
              />
            </View>
          </View>

          <TouchableOpacity style={[styles.radioOption, { alignSelf: 'center' }]} onPress={() => setIsFirstJob(!isFirstJob)}>
            <Image
              source={isFirstJob ? require('../../assets/icons/Circuloativo.png') : require('../../assets/icons/Circulo.png')}
              style={{ width: 22, height: 22, marginRight: 8 }}
              resizeMode="contain"
            />
            <Text style={styles.radioText}>É o meu primeiro emprego</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.bottomContainer}>
        <TouchableOpacity style={styles.button} onPress={handleAdvance}>
          <Text style={styles.buttonText}>Criar Conta</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingHorizontal: 24,
    paddingTop: 95,
    justifyContent: 'flex-start',
  },
  backButton: {
    position: 'absolute',
    top: 40,
    left: 20,
    zIndex: 2,
  },
  backImage: {
    width: 30,
    height: 25,
    resizeMode: 'contain',
  },
  innerContainer: {
    flex: 1,
    justifyContent: 'flex-start', // Mantém o texto no topo
    alignItems: 'stretch',        // Inputs ocupam toda a largura
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    alignSelf: 'center',
    marginTop: -10,
    marginBottom: 40,
    textAlign: 'center',
  },
  formContent: {
    flex: 1,
    justifyContent: 'flex-start', // Inputs ficam no topo da área central
    alignItems: 'center',
    width: '100%',
    marginTop: 60, // Ajuste conforme desejar para subir mais
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  radioText: {
    color: '#fff',
    fontSize: 16,
  },
  button: {
    width: 280,
    height: 60,
    backgroundColor: '#fff',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  buttonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  pickerWrapper: {
    backgroundColor: 'transparent',
    borderRadius: 10,
    marginBottom: 20,
    overflow: 'hidden',
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  picker: {
    color: Platform.OS === 'ios' ? '#2E2E2E' : '#F5F5F5',
    fontSize: 16,
    height: 50,
    paddingHorizontal: 16,
    paddingVertical: 14,
    width: '100%',
    backgroundColor: 'transparent',
  },
  inputLabel: {
    color: '#F5F5F5',
    fontSize: 15,
    marginBottom: 4,
    marginLeft: 2,
    fontWeight: '500',
    alignSelf: 'flex-start', // Mantém label à esquerda
  },
  dropIconWrapper: {
    position: 'absolute',
    right: 12,
    top: '50%',
    transform: [{ translateY: -22 }],
    justifyContent: 'center',
    alignItems: 'center',
    width: 36,
    height: 28,
    pointerEvents: 'none',
  },
  dropIcon: {
    width: 28,
    height: 28,
    marginTop: 0,
  },
});
