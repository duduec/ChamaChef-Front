import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';

export default function NewPostScreen() {
  const { isGuest, user } = useAuth();
  const [caption, setCaption] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [userType, setUserType] = useState<'chef' | 'contratante' | 'estabelecimento'>('chef');
  const router = useRouter();

  if (isGuest) {
    return (
      <View style={{ flex: 1, backgroundColor: '#1E1E1E', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
        <Text style={{ color: '#fff', fontSize: 16, marginBottom: 16, textAlign: 'center' }}>
          Faça login para criar uma nova publicação.
        </Text>
        <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity onPress={() => router.replace('/login')} style={{ backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, marginRight: 12 }}>
            <Text style={{ color: '#111', fontWeight: '700' }}>Ir para login</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.replace('/(tabs)/home')} style={{ borderColor: '#fff', borderWidth: 1, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 }}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>Voltar ao feed</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  useEffect(() => {
    let isMounted = true;

    const normalizeUserType = (
      value?: string | null
    ): 'chef' | 'contratante' | 'estabelecimento' => {
      if (value === 'contratante' || value === 'estabelecimento') {
        return value;
      }
      return 'chef';
    };

    const loadUserInfo = async () => {
      if (user?.id) {
        if (isMounted) {
          setUserId(String(user.id));
          setUserType(normalizeUserType(user.userType));
        }
        return;
      }

      const id = await AsyncStorage.getItem('userId');
      const type = await AsyncStorage.getItem('userType');
      if (!id) {
        Alert.alert('Erro', 'Você precisa estar logado para postar.');
        return;
      }
      if (isMounted) {
        setUserId(id);
        setUserType(normalizeUserType(type));
      }
    };
    loadUserInfo();

    return () => {
      isMounted = false;
    };
  }, [user]);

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
    const resolvedUserId = userId ?? (user?.id ? String(user.id) : null);
    if (!resolvedUserId) {
      Alert.alert('Erro', 'Usuário não identificado.');
      return;
    }

    const formData = new FormData();
    formData.append('userId', resolvedUserId);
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
      await api.post('/posts', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setCaption('');
      setImage(null);
      setTags([]);
      router.replace('/(tabs)/home?refresh=1');
    } catch (error) {
      console.error('Erro ao postar:', error);
      Alert.alert('Erro', 'Erro ao publicar.');
    }
  };

  const handleCancel = () => {
    setCaption('');
    setImage(null);
    setTags([]);
    router.replace('/(tabs)/home'); 
  };

  const maxCaptionLength = 50;
  const captionLength = caption.length;
  const isCaptionLimit = captionLength >= maxCaptionLength;
  const isPostDisabled = isCaptionLimit || (caption.trim().length === 0 && !image);
  
  useEffect(() => {
    Keyboard.dismiss();
  }, []);

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={styles.container}>
        <View style={styles.headerBox}>
          <Text style={styles.title}>Nova publicação</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity style={[styles.headerButton, styles.cancelButton]} onPress={handleCancel}>
              <Text style={[styles.headerButtonText, { color: '#fff' }]}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.headerButton, styles.postButton, isPostDisabled && { opacity: 0.5 }]}
              onPress={handlePost}
              disabled={isPostDisabled}
            >
              <Text style={[styles.headerButtonText, { color: '#111' }]}>Postar</Text>
            </TouchableOpacity>
          </View>
        </View>
        {/* Espaço para o resto do conteúdo */}
        <View style={styles.contentBox}>
          <View style={{ position: 'relative' }}>
          <TextInput
            placeholder="Adicione uma legenda..."
            placeholderTextColor="#999"
            value={caption}
            onChangeText={text => setCaption(text.slice(0, maxCaptionLength))}
            multiline
            style={styles.input}
            maxLength={maxCaptionLength}
            autoFocus={false}
          />
            <Text style={styles.captionCounter}>
              {captionLength.toString().padStart(2, '0')}/{maxCaptionLength}
            </Text>
          </View>
          <TouchableOpacity style={styles.imageBox} onPress={pickImage}>
            {image ? (
              <Image source={{ uri: image }} style={styles.image} resizeMode="cover" />
            ) : (
              <Text style={styles.plus}>+</Text>
            )}
          </TouchableOpacity>
          {userType !== 'chef' && (
            <View style={{ marginTop: 16 }}>
              {/* Adicione aqui seu componente de tags, ex: TagsSelector */}
            </View>
          )}
        </View>
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1E1E1E', padding: 0 },
  headerBox: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: 80,
    paddingBottom: 0, 
    backgroundColor: 'transparent',
    position: 'relative',
  },
  headerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -30,
    paddingHorizontal: 16,
    zIndex: 2,
  },
  headerButton: {
    paddingVertical: 6,
    paddingHorizontal: 18,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: 'transparent',
  },
  postButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#fff',
    borderRadius: 26,
    marginRight: 8,
  },
  headerButtonText: {
    fontWeight: 'bold',
    fontSize: 15,
  },
  title: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
  },
  contentBox: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 0,
    justifyContent: 'flex-start',
    paddingBottom: 0, 
  },
  input: {
    backgroundColor: '#2A2A2A',
    color: '#fff',
    padding: 12,
    paddingTop: 12,
    borderRadius: 10,
    minHeight: 140, 
    textAlignVertical: 'top',
    marginTop: 48,
    paddingLeft: 12,
  },
  imageBox: {
    backgroundColor: 'rgba(42,42,42,0.3)',
    marginTop: 20,
    flex: 1,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
    width: '100%',
    overflow: 'hidden',
    marginBottom: 32, 
  },
  plus: { 
    fontSize: 80, 
    color: '#fff',
    textAlign: 'center',
    textAlignVertical: 'center',
  },
  image: { width: '100%', height: '100%', borderRadius: 10 },
  subtitle: { color: '#fff', marginBottom: 8 },
  captionCounter: {
    position: 'absolute',
    right: 10,
    bottom: 8,
    fontSize: 11,
    color: '#aaa',
    opacity: 0.7,
    letterSpacing: 0.5,
  },
});
