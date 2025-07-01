import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import axios from 'axios';

export default function NewPostScreen() {
  const [caption, setCaption] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [userType, setUserType] = useState<'chef' | 'contratante' | 'estabelecimento'>('chef');

  useEffect(() => {
    const loadUserInfo = async () => {
      const id = await AsyncStorage.getItem('userId');
      const type = await AsyncStorage.getItem('userType');
      if (!id) {
        Alert.alert('Erro', 'Você precisa estar logado para postar.');
        return;
      }
      setUserId(id);
      setUserType(type as any);
    };
    loadUserInfo();
  }, []);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImage(result.assets[0].uri);
    }
  };

  const handlePost = async () => {
  if (!userId) {
    Alert.alert('Erro', 'Usuário não identificado.');
    return;
  }

  const formData = new FormData();
  formData.append('userId', userId);
  formData.append('caption', caption);

  if (image) {
    const filename = image.split('/').pop() || 'image.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : `image/jpeg`;

    formData.append('image', {
      uri: image,
      name: filename,
      type,
    } as any);
  }

  if (userType !== 'chef') {
    formData.append('tags', JSON.stringify(tags));
  }

  try {
    await fetch('http://192.168.3.4:3333/api/posts', {
      method: 'POST',
      body: formData,
    });

    Alert.alert('Sucesso', 'Publicação feita com sucesso!');
    setCaption('');
    setImage(null);
    setTags([]);
  } catch (error) {
    console.error('Erro ao postar:', error);
    Alert.alert('Erro', 'Erro ao publicar.');
  }
};

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nova publicação</Text>

      <TextInput
        placeholder="Adicione uma legenda..."
        placeholderTextColor="#999"
        value={caption}
        onChangeText={setCaption}
        multiline
        style={styles.input}
      />

      <TouchableOpacity style={styles.imageBox} onPress={pickImage}>
        {image ? (
          <Image source={{ uri: image }} style={styles.image} />
        ) : (
          <Text style={styles.plus}>+</Text>
        )}
      </TouchableOpacity>

      {userType !== 'chef' && (
        <View style={{ marginTop: 16 }}>
          <Text style={styles.subtitle}>Selecione as tags:</Text>
          {/* Adicione aqui seu componente de tags, ex: TagsSelector */}
        </View>
      )}

      <TouchableOpacity style={styles.button} onPress={handlePost}>
        <Text style={{ color: '#fff' }}>Postar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000', padding: 20 },
  title: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 10 },
  input: {
    backgroundColor: '#222',
    color: '#fff',
    padding: 12,
    borderRadius: 10,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  imageBox: {
    backgroundColor: '#111',
    marginTop: 16,
    height: 200,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  plus: { fontSize: 30, color: '#fff' },
  image: { width: '100%', height: '100%', borderRadius: 10 },
  subtitle: { color: '#fff', marginBottom: 8 },
  button: {
    backgroundColor: '#FF5A36',
    padding: 12,
    alignItems: 'center',
    borderRadius: 8,
    marginTop: 30,
  },
});
