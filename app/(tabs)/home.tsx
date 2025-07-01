import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import axios from 'axios';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

interface Post {
  id: string;
  caption: string;
  imageUrl: string | null;
  createdAt: string;
  user: {
    name: string;
  };
}

export default function HomeScreen() {
  const router = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => {
    axios.get('http://192.168.0.142:3333/api/posts')
      .then(response => setPosts(response.data))
      .catch(error => console.error('Erro ao carregar posts:', error));
  }, []);

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.closeButton} onPress={() => router.replace('/')}>
        <Text style={styles.closeButtonText}>×</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <TouchableOpacity>
          <Feather name="menu" size={24} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity>
          <Ionicons name="notifications-outline" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {posts.map((post) => (
          <View style={styles.post} key={post.id}>
            <View style={styles.postHeader}>
              <Ionicons name="person-circle-outline" size={36} color="#ccc" style={styles.avatar} />
              <View>
                <Text style={styles.name}>{post.user?.name || 'Anônimo'}</Text>
                <Text style={styles.timestamp}>
                  {new Date(post.createdAt).toLocaleString('pt-BR')}
                </Text>
              </View>
            </View>

            <Text style={styles.content}>{post.caption}</Text>

            {post.imageUrl && (
              <Image
                source={{ uri: `http://192.168.0.142:3333${post.imageUrl}` }}
                style={styles.postImage}
              />
            )}

            <View style={styles.likeRow}>
              <MaterialCommunityIcons name="heart-outline" size={24} color="#fff" />
              <Text style={styles.likeCount}>36</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    paddingTop: 60,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  post: {
    marginBottom: 30,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  avatar: {
    marginRight: 10,
  },
  name: {
    fontWeight: 'bold',
    color: '#fff',
  },
  timestamp: {
    fontSize: 12,
    color: '#aaa',
  },
  content: {
    color: '#fff',
    marginBottom: 8,
  },
  postImage: {
    width: '100%',
    height: 220,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  likeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  likeCount: {
    color: '#fff',
    marginLeft: 6,
  },
  closeButton: {
    position: 'absolute',
    top: 20,
    left: 0,
    right: 0,
    zIndex: 10,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    width: 44,
    height: 44,
    textAlign: 'center',
    lineHeight: 44,
  },
});
