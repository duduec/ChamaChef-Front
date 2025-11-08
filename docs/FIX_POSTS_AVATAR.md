# 🔧 Correção: Avatar não aparece nos Posts

## ❌ Problema Identificado

A foto de perfil dos usuários não está aparecendo nos posts da home porque **a API não está retornando os dados do usuário junto com cada post**.

## 🎯 Solução

A rota `GET /api/posts` no backend precisa fazer um JOIN com a tabela de usuários para incluir:
- `user.name`
- `user.profilePicture`

---

## 📝 Código da API que precisa ser modificado

### Rota atual (problema):
```typescript
// Rota GET /posts - INCORRETA
router.get('/posts', async (req: Request, res: Response) => {
  try {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: 'desc' }
    });
    
    return res.status(200).json(posts);
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao buscar posts' });
  }
});
```

### Rota corrigida (solução):
```typescript
// Rota GET /posts - CORRETA ✅
router.get('/posts', async (req: Request, res: Response) => {
  try {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            name: true,
            profilePicture: true,
          }
        }
      }
    });
    
    return res.status(200).json(posts);
  } catch (error) {
    console.error('Erro ao buscar posts:', error);
    return res.status(500).json({ error: 'Erro ao buscar posts' });
  }
});
```

---

## 📊 Estrutura esperada no Response

Cada post deve retornar:

```json
{
  "id": "post-id-123",
  "caption": "Meu prato delicioso",
  "imageUrl": "/uploads/image.jpg",
  "createdAt": "2025-11-08T10:30:00.000Z",
  "userId": "user-id-456",
  "user": {
    "name": "João Silva",
    "profilePicture": "https://storage.googleapis.com/.../profile.jpg"
  }
}
```

---

## ✅ Checklist de implementação no Backend

- [ ] Adicionar `include` na query do Prisma
- [ ] Incluir `user.name` e `user.profilePicture`
- [ ] Testar o endpoint retornando os dados corretos
- [ ] Verificar se a URL do `profilePicture` está completa (com domínio)

---

## 🧪 Como testar

1. Faça uma requisição GET para `/api/posts`
2. Verifique se cada post tem o campo `user` com `name` e `profilePicture`
3. Confirme que `profilePicture` é uma URL completa (começa com `http`)

Exemplo de teste com curl:
```bash
curl -X GET https://chamachef-api-stg-722481930201.southamerica-east1.run.app/api/posts
```

---

## 📱 Frontend já está preparado

O frontend já está configurado para receber e exibir esses dados:

```tsx
// app/(tabs)/home.tsx - linha ~773
{post.user?.profilePicture ? (
  <Image 
    source={{ 
      uri: post.user.profilePicture.startsWith('http') 
        ? post.user.profilePicture 
        : `${apiBaseUrl}${post.user.profilePicture}` 
    }} 
    style={styles.avatarImage} 
  />
) : (
  <Ionicons name="person-circle-outline" size={36} color="#ccc" style={styles.avatar} />
)}
```

Assim que o backend retornar os dados corretos, as fotos aparecerão automaticamente! 🎉
