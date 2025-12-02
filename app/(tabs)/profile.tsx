/* eslint-disable react-hooks/rules-of-hooks */
/* eslint-disable react-hooks/exhaustive-deps */
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActionSheetIOS,
    ActivityIndicator,
    Alert,
    Easing,
    Image,
    InteractionManager,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Animated as RNAnimated,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import type { AuthUser } from '../../contexts/AuthContext';
import { useAuth } from '../../contexts/AuthContext';
import { api, apiBaseUrl } from '../../services/api';

const ROLE_OPTIONS = [
	{ label: 'Cozinheiro', value: 'COZINHEIRO' },
	{ label: 'Auxiliar', value: 'AUXILIAR' },
	{ label: 'Chef', value: 'CHEF' },
	{ label: 'Confeiteiro', value: 'CONFEITEIRO' },
	{ label: 'Garçom', value: 'GARCOM' },
	{ label: 'Outros', value: 'OUTROS' },
];

const INTEREST_OPTIONS = [
	{ label: 'Freelancer', value: 'FREELANCE' },
	{ label: 'Contrato', value: 'CONTRATO' },
	{ label: 'Ambos', value: 'AMBOS' },
];

type UserPost = {
	id: string | number;
	caption?: string | null;
	imageUrl?: string | null;
	createdAt?: string | null;
};

type UserReview = {
	id: string;
	rating: number;
	comment?: string | null;
	createdAt?: string | null;
	reviewer?: {
		id?: string | number | null;
		name?: string | null;
		establishmentName?: string | null;
		userType?: string | null;
		profilePicture?: string | null;
	} | null;
};

// Converte caminho relativo em URL absoluta de mídia
const resolveMediaUrl = (path?: string | null) => {
	if (!path) return undefined;
	return path.startsWith('http') ? path : `${apiBaseUrl}${path}`;
};

// Limpa prefixos e espaços desnecessários em comentários recentes
function sanitizeRecentComment(text?: string | null) {
	if (!text) return '';
	const cleaned = String(text).replace(/^\s*Pagamento:\s*.*$/i, '').trim();
	return cleaned;
}

// Formata uma data ISO em tempo relativo (segundos, minutos, horas, dias)
function formatRelativeDate(isoDate: string) {
	const target = new Date(isoDate).getTime();
	const now = Date.now();
	const diff = Math.max(0, Math.floor((now - target) / 1000));
	if (diff < 60) return `${diff}s atrás`;
	const minutes = Math.floor(diff / 60);
	if (minutes < 60) return `${minutes}min atrás`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h atrás`;
	const days = Math.floor(hours / 24);
	if (days < 30) return `${days}d atrás`;
	const months = Math.floor(days / 30);
	if (months < 12) return `${months}m atrás`;
	const years = Math.floor(months / 12);
	return `${years}a atrás`;
}

// Formata data em padrão do feed (agora, 3h, 7 nov, 7 nov 2023)
function formatFullDate(dateString: string) {
	const date = new Date(dateString);
	const now = new Date();
	const diffMs = now.getTime() - date.getTime();
	const diffSecs = Math.floor(diffMs / 1000);
	const diffMins = Math.floor(diffSecs / 60);
	const diffHours = Math.floor(diffMins / 60);
	const diffDays = Math.floor(diffHours / 24);
	if (diffDays < 1) {
		if (diffSecs < 60) return 'agora';
		if (diffMins < 60) return `${diffMins}min`;
		return `${diffHours}h`;
	}
	if (diffDays < 7) {
		return `${diffDays}d`;
	}
	const dia = date.getDate();
	const mes = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
	const ano = date.getFullYear();
	const anoAtual = now.getFullYear();
if (ano === anoAtual) {
	return `${dia} ${mes}`;
}
return `${dia} ${mes} ${ano}`;
}

// Resolve nome de exibição priorizando establishmentName para estabelecimentos
const resolveDisplayName = (options: { userType?: string | null; establishmentName?: string | null; name?: string | null }) => {
	const { userType, establishmentName, name } = options;
	const normalizedType = String(userType || '').toUpperCase();
	if (normalizedType === 'ESTABELECIMENTO' && establishmentName && establishmentName.trim()) {
		return establishmentName.trim();
	}
	return (name || '').trim();
};

// Resolve nome do avaliador com fallback amigável
const resolveReviewerDisplayName = (reviewer?: { name?: string | null; establishmentName?: string | null; userType?: string | null }) => {
	return (
		resolveDisplayName({
			name: reviewer?.name ?? null,
			establishmentName: reviewer?.establishmentName ?? null,
			userType: reviewer?.userType ?? null,
		}) || 'Usuário do ChamaChef'
	);
};

// Tela de perfil com edição de informações e listagem de publicações
export default function ProfileScreen() {

	
	const { isGuest, user, token, updateUser } = useAuth();
	const router = useRouter();
	


	const [profilePicture, setProfilePicture] = useState<string | null>(user?.profilePicture || null);
	const [coverPicture, setCoverPicture] = useState<string | null>(user?.coverPicture || null);
	const [loading, setLoading] = useState(false);
	const [userType, setUserType] = useState<string | null>(user?.userType ?? null);
	const [myPosts, setMyPosts] = useState<UserPost[]>([]);
	const [myPostsLoading, setMyPostsLoading] = useState(false);
	const [reviews, setReviews] = useState<UserReview[]>([]);
	const [reviewsLoading, setReviewsLoading] = useState(false);
	const [reviewsError, setReviewsError] = useState<string | null>(null);
	const myPostsPollingInFlightRef = useRef(false);
	const MYPOSTS_POLL_INTERVAL_MS = 10000;
	const latestReview = !reviewsError && reviews.length > 0 ? reviews[0] : null;
	const recentHighlightState = useMemo(() => {
		if (reviewsError) {
			return { type: 'message' as const, text: reviewsError };
		}
		if (latestReview) {
			return { type: 'review' as const, review: latestReview };
		}
		return {
			type: 'message' as const,
			text: reviewsLoading ? 'Carregando recentes...' : 'Ainda não há trabalhos recentes.',
		};
	}, [latestReview, reviewsError, reviewsLoading]);
	const recentModalState = useMemo(() => {
		if (reviewsError) {
			return { type: 'message' as const, text: reviewsError };
		}
		if (reviews.length === 0) {
			return {
				type: 'message' as const,
				text: reviewsLoading ? 'Carregando recentes...' : 'Sem recentes.',
			};
		}
		return { type: 'list' as const, list: reviews };
	}, [reviews, reviewsError, reviewsLoading]);

	useEffect(() => {

		if (user) {
			setProfilePicture(user.profilePicture || null);
			setCoverPicture(user.coverPicture || null);
			if (user.userType) setUserType(user.userType);
			setRoleTag(user.role ?? null);
			setInterestTag(user.interest ?? null);
			setRoleDraft(user.role ?? null);
			setInterestDraft(user.interest ?? null);
			const nextDisplayName = resolveDisplayName({
				userType: user.userType,
				establishmentName: (user as any)?.establishmentName ?? null,
				name: user.name ?? null,
			});
			const fallbackName = nextDisplayName || 'Nome do Usuário';
			setDisplayName(fallbackName);
			setNameDraft(fallbackName);
		}
	}, [user]);

	useEffect(() => {
		const userId = user?.id;
		
		if (!userId) {
			
			return;
		}

		let isMounted = true;
		const controller = new AbortController();

		async function fetchProfileDetails() {

			try {
				const response = await api.get(`/users/${userId}`, {
					signal: controller.signal,
					...(token
						? {
								headers: {
									Authorization: `Bearer ${token}`,
								},
						  }
						: {}),
				});

				if (!isMounted) return;

				const data = response.data ?? {};
				const updatedUserPayload: Partial<AuthUser> = {};

				if (typeof data.age === 'number' && !Number.isNaN(data.age)) {
					const parsedAge = data.age === 1 ? '1 ano' : `${data.age} anos`;
					setAge(parsedAge);
				}

				if (typeof data.city === 'string') {
					setCity(data.city);
					setCityDraft(data.city);
					updatedUserPayload.city = data.city;
				}

				if (typeof data.profilePicture === 'string' && data.profilePicture.length > 0) {
					setProfilePicture(data.profilePicture);
					updatedUserPayload.profilePicture = data.profilePicture;
				}

				if (typeof data.coverPicture === 'string' && data.coverPicture.length > 0) {
					setCoverPicture(data.coverPicture);
					updatedUserPayload.coverPicture = data.coverPicture;
				}

				const fetchedUserType =
					typeof data.userType === 'string' && data.userType.trim().length > 0 ? data.userType : null;
				if (fetchedUserType) {
					setUserType(fetchedUserType);
					updatedUserPayload.userType = fetchedUserType;
				}

				if (typeof data.establishmentName === 'string') {
					updatedUserPayload.establishmentName = data.establishmentName;
				}

				const resolvedName = resolveDisplayName({
					userType: fetchedUserType ?? userType,
					establishmentName: data?.establishmentName ?? null,
					name: typeof data.name === 'string' ? data.name : null,
				});
				const fallbackName = resolvedName || 'Nome do Usuário';
				setDisplayName(fallbackName);
				setNameDraft(fallbackName);
				if (typeof data.name === 'string' && data.name.trim().length > 0) {
					updatedUserPayload.name = data.name;
				}

				if ('role' in data) {
					if (typeof data.role === 'string' && data.role.trim().length > 0) {
						const normalizedRole = data.role.trim().toUpperCase();
						setRoleTag(normalizedRole);
						setRoleDraft(normalizedRole);
						updatedUserPayload.role = normalizedRole;
					} else {
						setRoleTag(null);
						setRoleDraft(null);
						updatedUserPayload.role = null;
					}
				}

				if ('interest' in data) {
					if (typeof data.interest === 'string' && data.interest.trim().length > 0) {
						const normalizedInterest = data.interest.trim().toUpperCase();
						setInterestTag(normalizedInterest);
						setInterestDraft(normalizedInterest);
						updatedUserPayload.interest = normalizedInterest;
					} else {
						setInterestTag(null);
						setInterestDraft(null);
						updatedUserPayload.interest = null;
					}
				}

				if (Object.keys(updatedUserPayload).length > 0) {
					await updateUser(updatedUserPayload);
				}
			} catch (error) {
				if (controller.signal.aborted) return;
				console.error('❌ [PROFILE] Erro ao buscar perfil do usuário:', error);
				if (error && typeof error === 'object') {
					console.error('❌ [PROFILE] Detalhes do erro:', JSON.stringify(error, null, 2));
				}
			}
		}

		fetchProfileDetails();

		return () => {
			isMounted = false;
			controller.abort();
		};
	}, [token, user?.id]);

	useEffect(() => {
		const userId = user?.id;
		if (!userId) {
			return;
		}
		let isMounted = true;
		const controller = new AbortController();

		const loadReviews = async () => {
			try {
				setReviewsLoading(true);
				setReviewsError(null);
				const response = await api.get(`/users/${userId}/reviews`, {
					signal: controller.signal,
					...(token
						? {
								headers: {
									Authorization: `Bearer ${token}`,
								},
						  }
						: {}),
				});
				if (!isMounted) return;
				const data = response.data;
				const rawList =
					(Array.isArray(data?.reviews) && data.reviews) ||
					(Array.isArray(data?.data) && data.data) ||
					(Array.isArray(data) ? data : []);
				const normalized: UserReview[] = rawList.map((item: any, index: number) => ({
					id: String(item?.id ?? index),
					rating: Number(item?.rating ?? 0),
					comment: item?.comment ?? item?.text ?? null,
					createdAt: item?.createdAt ?? null,
					reviewer: item?.reviewer ?? item?.user ?? null,
				}));
				setReviews(normalized);
			} catch (error) {
				if (!isMounted) return;
				setReviewsError('Não foi possível carregar suas avaliações.');
			} finally {
				if (isMounted) {
					setReviewsLoading(false);
				}
			}
		};

		loadReviews();

		return () => {
			isMounted = false;
			controller.abort();
		};
	}, [token, user?.id]);

	const fetchMyPosts = useCallback(async () => {
		const userId = user?.id;
		
		if (!userId) {

			return;
		}
		
		setMyPostsLoading(true);
		try {
			const normalizedUserId = String(userId);
			const config = token ? { headers: { Authorization: `Bearer ${token}` }, params: { userId, limit: 12 } } : { params: { userId, limit: 12 } };
			const r = await api.get('/posts', config as any);
			const remotePosts = r.data?.results ?? r.data?.posts ?? r.data ?? [];
			const filteredPosts = Array.isArray(remotePosts)
				? remotePosts.filter((post: any) => {
						let ownerId: any = null;
						const u = post?.user;
						if (u && typeof u === 'object') {
							ownerId = u.id ?? u._id ?? u.userId ?? u.uid ?? null;
						} else if (typeof u === 'string' || typeof u === 'number') {
							ownerId = u;
						}
						if (ownerId == null) {
							ownerId = post?.userId ?? post?.ownerId ?? post?.authorId ?? post?.createdBy ?? null;
						}
						return ownerId != null && String(ownerId) === normalizedUserId;
				  })
				: [];
			setMyPosts(filteredPosts);
		} catch (error) {
			console.error('❌ [PROFILE] Erro ao buscar posts do usuário:', error);
			if (error && typeof error === 'object') {
				console.error('❌ [PROFILE] Detalhes do erro:', JSON.stringify(error, null, 2));
			}
			setMyPosts([]);
		} finally {
			setMyPostsLoading(false);
		}
	}, [token, user?.id]);

	useEffect(() => {
		fetchMyPosts();
	}, [fetchMyPosts]);

	useEffect(() => {
		const userId = user?.id;
		if (!userId) return;
		let intervalId: ReturnType<typeof setInterval> | null = null;

		const tick = () => {
			if (myPostsPollingInFlightRef.current) return;
			myPostsPollingInFlightRef.current = true;
			fetchMyPosts().finally(() => {
				myPostsPollingInFlightRef.current = false;
			});
		};

		intervalId = setInterval(tick, MYPOSTS_POLL_INTERVAL_MS);
		// dispara uma verificação imediata
		tick();

		return () => {
			if (intervalId) clearInterval(intervalId);
		};
	}, [user?.id, fetchMyPosts]);

	if (isGuest) {
		return (
			<SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
				<Text style={{ color: '#fff', fontSize: 16, marginBottom: 16, textAlign: 'center', paddingHorizontal: 24 }}>
					Faça login para acessar o seu perfil.
				</Text>
				<View style={{ flexDirection: 'row' }}>
						<TouchableOpacity onPress={() => router.replace('/login')} style={{ backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, marginRight: 12 }}>
						<Text style={{ color: '#111', fontWeight: '700' }}>Ir para login</Text>
					</TouchableOpacity>
					<TouchableOpacity onPress={() => router.replace('/(tabs)/home')} style={{ borderColor: '#fff', borderWidth: 1, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 }}>
						<Text style={{ color: '#fff', fontWeight: '700' }}>Voltar ao feed</Text>
					</TouchableOpacity>
				</View>
			</SafeAreaView>
		);
	}
	const [bannerUrl] = useState('https://via.placeholder.com/1200x400/264653/ffffff?text=Banner');
	const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
	const [modalVisible, setModalVisible] = useState(false);
	// Modal customizado para seleção de tags incompleta
	const [incompleteTagsModalVisible, setIncompleteTagsModalVisible] = useState(false);
	const [incompleteTagsMissingType, setIncompleteTagsMissingType] = useState<'Cargo' | 'Interesse' | null>(null);

	// placeholder do nome (virá da API no futuro)
	const initialDisplayName = (() => {
		const resolved = resolveDisplayName({
			userType,
			establishmentName: (user as any)?.establishmentName ?? null,
			name: user?.name ?? null,
		});
		return resolved || 'Nome do Usuário';
	})();
	const [displayName, setDisplayName] = useState(initialDisplayName);
	// placeholders — futuramente virão da API
	const [age, setAge] = useState('28 anos');
	const [city, setCity] = useState(user?.city || 'São Paulo');
	const [bio, setBio] = useState('');
	const [bioDraft, setBioDraft] = useState(bio);
	// Animação de opacidade para contador de biografia (aparecer/sumir)
	const bioCounterOpacity = React.useRef(new RNAnimated.Value(0)).current;
	const [nameDraft, setNameDraft] = useState(displayName);
	const [cityDraft, setCityDraft] = useState(city);
	const [roleTag, setRoleTag] = useState<string | null>(user?.role ?? null);
	const [interestTag, setInterestTag] = useState<string | null>(user?.interest ?? null);
	const [roleDraft, setRoleDraft] = useState<string | null>(roleTag);
	const [interestDraft, setInterestDraft] = useState<string | null>(interestTag);
	// Animação para verificação de seleção (monta só após primeira seleção)
	const verificationAnim = React.useRef(new RNAnimated.Value(0)).current;
	const [showVerification, setShowVerification] = useState(false);
	// Flag para só mostrar verificação após interação do usuário com alguma tag
	const [hasTagInteraction, setHasTagInteraction] = useState(false);

	useEffect(() => {
			// Atualiza opacidade do contador da bio quando texto muda
			RNAnimated.timing(bioCounterOpacity, {
				toValue: bioDraft.length > 0 ? 1 : 0,
				duration: 200,
				useNativeDriver: true,
				easing: Easing.out(Easing.ease),
			}).start();
		}, [bioDraft.length, bioCounterOpacity]);

		useEffect(() => {
		// Animação do contador da biografia
		RNAnimated.timing(bioCounterOpacity, {
			toValue: bioDraft.length > 0 ? 1 : 0,
			duration: 200,
			useNativeDriver: true,
		}).start();

		const anySelected = Boolean(roleDraft || interestDraft);
		const shouldBeVisible = anySelected && hasTagInteraction;
		if (shouldBeVisible) {
			if (!showVerification) {
				setShowVerification(true);
				verificationAnim.setValue(0);
			}
			RNAnimated.timing(verificationAnim, {
				toValue: 1,
				duration: 260,
				useNativeDriver: true,
				easing: Easing.out(Easing.ease),
			}).start();
		} else if (showVerification) {
			RNAnimated.timing(verificationAnim, {
				toValue: 0,
				duration: 200,
				useNativeDriver: true,
				easing: Easing.in(Easing.ease),
			}).start(() => setShowVerification(false));
		}
	}, [roleDraft, interestDraft, hasTagInteraction, showVerification]);
	// exibe badge de tipo de perfil: usa user.userType se existir; caso contrário tenta derivar da primeira tag selecionada
	// Usa userType vindo do usuário autenticado ou do fetch; não infere por tags
	const derivedUserType = userType || user?.userType || null;
	const isChefProfile = derivedUserType?.trim().toUpperCase() === 'CHEF';
	const [recentModalVisible, setRecentModalVisible] = useState(false);

	// Animações de seleção das tags (bounce por item)
	const roleScales = React.useRef<Record<string, RNAnimated.Value>>({}).current;
	ROLE_OPTIONS.forEach((opt) => {
		if (!roleScales[opt.value]) roleScales[opt.value] = new RNAnimated.Value(1);
	});
	const interestScales = React.useRef<Record<string, RNAnimated.Value>>({}).current;
	INTEREST_OPTIONS.forEach((opt) => {
		if (!interestScales[opt.value]) interestScales[opt.value] = new RNAnimated.Value(1);
	});

	const bounce = (val: RNAnimated.Value) => {
		RNAnimated.sequence([
			RNAnimated.timing(val, { toValue: 0.96, duration: 80, useNativeDriver: true }),
			RNAnimated.spring(val, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }),
		]).start();
	};

	const [selectedProfileImage, setSelectedProfileImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
	const [selectedCoverImage, setSelectedCoverImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
	const [photoModalVisible, setPhotoModalVisible] = useState(false);
	const [photoModalType, setPhotoModalType] = useState<'profile' | 'cover' | null>(null);

	const handlePhotoPress = (type: 'profile' | 'cover') => {
		setPhotoModalType(type);
		if (Platform.OS === 'ios') {
			ActionSheetIOS.showActionSheetWithOptions(
				{
					options: ['Trocar foto', 'Remover foto atual', 'Cancelar'],
					cancelButtonIndex: 2,
					destructiveButtonIndex: 1,
					userInterfaceStyle: 'dark',
				},
				(buttonIndex) => {
					if (buttonIndex === 0) {
						pickImage(type);
					} else if (buttonIndex === 1) {
						handleRemovePhoto(type);
					}
				}
			);
		} else {
			setPhotoModalVisible(true);
		}
	};

	const handleRemovePhoto = async (typeOverride?: 'profile' | 'cover') => {
		const targetType = typeOverride || photoModalType;
		if (!targetType) return;
		if (Platform.OS !== 'ios') {
			setPhotoModalVisible(false);
		}
		
		if (targetType === 'profile') {
			setSelectedProfileImage(null);
			setProfilePicture(null);
		} else if (targetType === 'cover') {
			setSelectedCoverImage(null);
			setCoverPicture(null);
		}

		
		/* 
		try {
			const fieldToRemove = photoModalType === 'profile' ? 'profilePicture' : 'coverPicture';
			const { data } = await api.delete(`/profile/picture/${fieldToRemove}`, {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});

			if (data.user) {
				await updateUser(data.user);
			}
		} catch (error) {
			console.error('Erro ao remover foto:', error);
			// Reverte a mudança local em caso de erro
			if (photoModalType === 'profile') {
				setProfilePicture(user?.profilePicture || null);
			} else {
				setCoverPicture(user?.coverPicture || null);
			}
		}
		*/
	};

	const pickImage = async (type: 'profile' | 'cover') => {
		if (Platform.OS !== 'ios') {
			setPhotoModalVisible(false);
		}
		if (Platform.OS === 'ios') {
			await new Promise<void>((resolve) => {
				InteractionManager.runAfterInteractions(() => setTimeout(resolve, 100));
			});
		}

		// iOS exige permissão explícita para acessar a galeria; sem ela o seletor não abre.
		let permission = (await ImagePicker.getMediaLibraryPermissionsAsync()) as ImagePicker.MediaLibraryPermissionResponse;
		const hasPermission =
			permission.granted ||
			permission.status === 'granted' ||
			permission.accessPrivileges === 'limited';
		if (!hasPermission) {
			permission = (await ImagePicker.requestMediaLibraryPermissionsAsync()) as ImagePicker.MediaLibraryPermissionResponse;
		}
		const requestGranted =
			permission.granted ||
			permission.status === 'granted' ||
			permission.accessPrivileges === 'limited';
		if (!requestGranted) {
			Alert.alert(
				'Acesso à galeria',
				'Precisamos da permissão para acessar suas fotos e atualizar o seu perfil. Ajuste nas configurações do sistema e tente novamente.'
			);
			return;
		}

		let result;
		try {
			const pickerOptions: ImagePicker.ImagePickerOptions = {
				mediaTypes: ['images'],
				allowsEditing: true,
				aspect: type === 'profile' ? [1, 1] : [16, 9],
				quality: 1,
			};
			if (Platform.OS === 'ios' && ImagePicker.UIImagePickerPresentationStyle) {
				pickerOptions.presentationStyle = ImagePicker.UIImagePickerPresentationStyle.FULL_SCREEN;
			}
			if (Platform.OS === 'ios' && ImagePicker.UIImagePickerPreferredAssetRepresentationMode) {
				pickerOptions.preferredAssetRepresentationMode =
					ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current;
			}
			pickerOptions.selectionLimit = 1;
			result = await ImagePicker.launchImageLibraryAsync(pickerOptions);
		} catch (error) {
			console.error('Erro ao abrir a galeria', error);
			Alert.alert('Não foi possível abrir a galeria', 'Tente novamente ou reinicie o aplicativo.');
			return;
		}

		if (!result.canceled) {
			if (type === 'profile') {
				setSelectedProfileImage(result.assets[0]);
			} else {
				setSelectedCoverImage(result.assets[0]);
			}
		}
	};

	const handleImageUpload = async () => {
		if (!selectedProfileImage && !selectedCoverImage) {
			return false;
		}

		const formData = new FormData();

		if (selectedProfileImage) {
			const asset = selectedProfileImage;
			const uri = asset.uri;
			const fileName = asset.fileName ?? `profile_${Date.now()}.jpg`;
			const mimeType = asset.mimeType ?? 'image/jpeg';

			formData.append('profilePicture', {
				uri: uri,
				name: fileName,
				type: mimeType,
			} as any);
		}

		if (selectedCoverImage) {
			const asset = selectedCoverImage;
			const uri = asset.uri;
			const fileName = asset.fileName ?? `cover_${Date.now()}.jpg`;
			const mimeType = asset.mimeType ?? 'image/jpeg';

			formData.append('coverPicture', {
				uri: uri,
				name: fileName,
				type: mimeType,
			} as any);
		}

		try {
			const { data } = await api.put('/profile/picture', formData, {
				headers: {
					'Content-Type': 'multipart/form-data',
					Authorization: `Bearer ${token}`,
				},
			});

			if (data.user) {
				await updateUser(data.user);
				setProfilePicture(data.user.profilePicture ?? profilePicture);
				setCoverPicture(data.user.coverPicture ?? coverPicture);
			}
			setModalVisible(false);
			return true;
		} catch (error: any) {
			console.error('Erro ao atualizar imagem:', error);
			Alert.alert('Erro', 'Não foi possível atualizar as fotos. Tente novamente.');
			if (error && typeof error === 'object') {
				(error as any).__handled = true;
			}
			throw error;
		} finally {
			setSelectedProfileImage(null);
			setSelectedCoverImage(null);
		}
	};

	const handleSaveProfile = async () => {
		if (loading) return;
		const normalizedRoleDraft = roleDraft ? roleDraft.trim().toUpperCase() : null;
		const normalizedInterestDraft = interestDraft ? interestDraft.trim().toUpperCase() : null;


		// Regra: Chef deve selecionar 2 tags (Cargo e Interesse) ou nenhuma.
		// Se apenas uma estiver preenchida, bloquear e informar qual tipo está faltando.
		if (isChefProfile) {
			const hasOnlyOneTag = (!!normalizedRoleDraft && !normalizedInterestDraft) || (!normalizedRoleDraft && !!normalizedInterestDraft);
			if (hasOnlyOneTag) {
				const missingType = normalizedRoleDraft && !normalizedInterestDraft ? 'Interesse' : 'Cargo';
				setIncompleteTagsMissingType(missingType as 'Cargo' | 'Interesse');
				setIncompleteTagsModalVisible(true);
				return;
			}
		}

		setLoading(true);
		try {
			setDisplayName(nameDraft);
			setBio(bioDraft);
			setCity(cityDraft);

			const shouldUpdateTags =
				isChefProfile && (normalizedRoleDraft !== roleTag || normalizedInterestDraft !== interestTag);
			if (shouldUpdateTags) {
				// Estratégia robusta para atualizar/limpar tags conforme suporte do backend
				const isClearing = !normalizedRoleDraft && !normalizedInterestDraft;
				try {
					const payload: { role: string | null; interest: string | null } = {
						role: normalizedRoleDraft ?? null,
						interest: normalizedInterestDraft ?? null,
					};

					const response = isClearing
						? await api.delete('/profile/tags')
						: await api.post('/profile/tags', payload);

					const updatedUser = response.data?.user;
					if (updatedUser) {
						await updateUser(updatedUser);
						const updatedRoleValueRaw = updatedUser.role?.trim() ?? '';
						const updatedInterestValueRaw = updatedUser.interest?.trim() ?? '';
						const updatedRoleValue = updatedRoleValueRaw ? updatedRoleValueRaw.toUpperCase() : null;
						const updatedInterestValue = updatedInterestValueRaw ? updatedInterestValueRaw.toUpperCase() : null;
						setRoleTag(updatedRoleValue);
						setInterestTag(updatedInterestValue);
						setRoleDraft(updatedRoleValue);
						setInterestDraft(updatedInterestValue);
					} else {
						setRoleTag(normalizedRoleDraft);
						setInterestTag(normalizedInterestDraft);
					}
				} catch (error) {
					try { console.log('[tags] update error details:', (error as any)?.response?.status, (error as any)?.response?.data); } catch {}
					console.error('Erro ao atualizar tags:', error);
					const status = (error as any)?.response?.status;
					const rawData = (error as any)?.response?.data;
					const serverMsg = typeof rawData === 'string' ? rawData : rawData?.message;
					const message = serverMsg || `Não foi possível atualizar as tags. Código ${status || 400}.`;
					if (isClearing) {
						// Como fallback, limpa localmente para não bloquear a UX
						await updateUser({ role: null, interest: null });
						setRoleTag(null);
						setInterestTag(null);
						setRoleDraft(null);
						setInterestDraft(null);
						Alert.alert('Aviso', `${message}\nAs tags foram removidas localmente e tentaremos sincronizar mais tarde.`);
					} else {
						Alert.alert('Erro', message);
					}
					setLoading(false);
					return;
				}
			} else {
				setRoleTag(normalizedRoleDraft);
				setInterestTag(normalizedInterestDraft);
			}

			const uploaded = await handleImageUpload();
			if (!uploaded) {
				setModalVisible(false);
			}
		} catch (error: any) {
			console.error('Erro ao salvar perfil:', error);
			if (!error || !(error as any).__handled) {
				Alert.alert('Erro', 'Não foi possível salvar as alterações. Tente novamente.');
			}
		} finally {
			setLoading(false);
		}
	};


	const profileTags = getProfileTags(roleTag, interestTag);
	const normalizedUserType = String(userType || '').toUpperCase();
	const isEstablishment = normalizedUserType === 'ESTABELECIMENTO' || normalizedUserType === 'ESTABLISHMENT';
	const isContractor = normalizedUserType === 'CONTRATANTE' || normalizedUserType === 'CONTRACTOR' || normalizedUserType === 'HIRER';
	const hideTagsForProfile = isEstablishment || isContractor;

	const formatCityDisplay = (value?: string | null) => {
		if (!value) return '';
		const trimmed = value.trim();
		if (!trimmed) return '';
		return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
	};
	const tagsChanged = isChefProfile && ((roleDraft ?? null) !== (roleTag ?? null) || (interestDraft ?? null) !== (interestTag ?? null));
	const isDirty =
		nameDraft !== displayName ||
		bioDraft !== bio ||
		cityDraft !== city ||
		tagsChanged ||
		selectedProfileImage ||
		selectedCoverImage;



	return (
		<SafeAreaView style={styles.container}>
			<ScrollView
				contentContainerStyle={{ paddingBottom: 140 }}
				showsVerticalScrollIndicator={false}
			>
			<View style={styles.bannerWrapper}>
				<Image source={{ uri: coverPicture || 'https://via.placeholder.com/1200x400/264653/ffffff?text=Banner' }} style={styles.banner} resizeMode="cover" />
				<TouchableOpacity
					style={styles.editIconOverBanner}
					onPress={() => {
						setBioDraft(bio);
						setCityDraft(city);
						// Mantém as tags já existentes para edição
						setRoleDraft(roleTag);
						setInterestDraft(interestTag);
						// Se já há alguma tag salva, mostra verificação imediatamente
						setHasTagInteraction(Boolean(roleTag || interestTag));
						// Garantir que o modal de tags incompletas não esteja aberto ao entrar
						setIncompleteTagsModalVisible(false);
						setIncompleteTagsMissingType(null);
						setModalVisible(true);
					}}
					accessibilityLabel="Editar perfil"
					accessibilityRole="button"
				>
					<Ionicons name="pencil" size={24} color="#E76F51" />
				</TouchableOpacity>
			</View>

			<View style={styles.profileWrapper}>
				<View style={styles.avatarContainer}>
					{profilePicture ? (
						<Image source={{ uri: profilePicture }} style={styles.avatar} resizeMode="cover" />
					) : (
						<View style={[styles.avatar, { backgroundColor: '#6A6A6A', alignItems: 'center', justifyContent: 'center' }] }>
							<Ionicons name="person" size={28} color="#E0E0E0" />
						</View>
					)}
				</View>

			<View style={styles.infoContainer}>
				<Text style={styles.title}>{displayName?.trim().length ? displayName : 'Nome do Usuário'}</Text>
				
			{/* tag e cidade na mesma linha */}
			<View style={styles.metaRow}>
				{derivedUserType ? (
					<>
						<View style={styles.resultChip}>
							<Text style={styles.resultChipText}>{formatUserType(derivedUserType)}</Text>
						</View>
						<Text style={styles.metaSeparator}>•</Text>
					</>
				) : null}
				{(userType !== 'ESTABELECIMENTO' && age) && (
					<>
						<Text style={styles.metaText}>{age}</Text>
						<Text style={styles.metaSeparator}>•</Text>
					</>
				)}
				<Text style={styles.metaText}>{formatCityDisplay(city)}</Text>
			</View>
			
			{/* biografia (exibida apenas se preenchida) */}
			{bio?.trim().length > 0 ? (
				<Text style={styles.bio}>{bio}</Text>
			) : null}

	{/* divisor */}
		<View style={styles.divider} />

				{/* container de tags só aparece quando houver tags e não for estabelecimento/contratante */}
				{!hideTagsForProfile && profileTags.length > 0 && (
					<View style={styles.tagsContainer}>
						<View style={styles.tagsList}>
							{profileTags.map((tagLabel, index) => {
								const interestDisplayLabel = getInterestLabel(interestTag);
								const isInterest = tagLabel === interestDisplayLabel;
								return (
									<View key={`${tagLabel}-${index}`} style={[styles.tag, isInterest && styles.tagService]}>
										<Text style={[styles.tagText, isInterest && styles.tagServiceText]}>{tagLabel}</Text>
									</View>
								);
							})}
						</View>
					</View>
				)}

				{/* seção de Recentes */}
				<View style={[styles.recentSection, profileTags.length === 0 && { marginTop: 8 }]}>
					<Text style={styles.recentTitle}>Recentes</Text>
					{recentHighlightState.type === 'review' ? (
						<View style={styles.reviewCard}>
							<View style={[styles.reviewHeader, { flexDirection: 'column', alignItems: 'center' }]}>
								<View style={[styles.reviewInfo, { width: '100%', alignItems: 'center' }]}> 
									<Text style={[styles.reviewName, { textAlign: 'center' }]}>
										{resolveReviewerDisplayName(recentHighlightState.review.reviewer ?? undefined)}
									</Text>
									{recentHighlightState.review.createdAt ? (
										<Text style={[styles.reviewTimestamp, { marginTop: 2, textAlign: 'center' }]}>
											{formatRelativeDate(recentHighlightState.review.createdAt)}
										</Text>
									) : null}
									<View style={[styles.reviewRating, { marginTop: 6 }]}>
										{[1, 2, 3, 4, 5].map((i) => (
											<Ionicons
												key={i}
												name={i <= (recentHighlightState.review.rating ?? 0) ? 'star' : 'star-outline'}
												size={16}
												color="#F2C94C"
												style={styles.reviewStar}
											/>
										))}
									</View>
								</View>
							</View>
							{(() => {
								const sanitized = sanitizeRecentComment(recentHighlightState.review.comment);
								return sanitized ? <Text style={styles.reviewComment}>{sanitized}</Text> : null;
							})()}
						</View>
					) : (
						<View style={styles.recentCenterOverlay} pointerEvents="none">
							<Text style={styles.recentEmptyText}>{recentHighlightState.text}</Text>
						</View>
					)}
					<View style={styles.recentBody}>
						<TouchableOpacity
							style={styles.recentMoreButton}
							onPress={() => setRecentModalVisible(true)}
							accessibilityRole="button"
							accessibilityLabel="Ver recentes"
							hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
						>
							<Ionicons name="ellipsis-horizontal" size={22} color="rgba(245,245,245,0.7)" />
						</TouchableOpacity>
					</View>
				</View>

				</View>

				{/* título Publicações */}
				<View style={styles.publicationsHeader}>
					<Text style={styles.publicationsTitle}>Publicações</Text>
					{myPostsLoading ? (
						<ActivityIndicator color="#FFFFFF" size="small" style={styles.publicationsLoadingRight} />
					) : null}
				</View>

				{/* mensagem quando não há publicações do próprio usuário */}
				{!myPostsLoading && myPosts?.length === 0 && (
					<Text style={styles.publicationsEmptyText}>Você ainda não tem publicações.</Text>
				)}

				{/* lista de publicações do usuário */}
				{myPosts?.length > 0 && (
					<View style={{ alignSelf: 'stretch', width: '100%' }}>
						{myPosts.map((p) => {
							const nameToShow = (displayName?.trim().length ? displayName : (user?.name || 'Você'));
							const userTypeUpper = (userType || user?.userType || '').toUpperCase();
							const avatarUri = profilePicture ? resolveMediaUrl(profilePicture) : null;
							const isEstab = userTypeUpper.includes('ESTABELECIMENTO') || userTypeUpper.includes('ESTABLISHMENT');
							const isContractor = userTypeUpper.includes('CONTRATANTE') || userTypeUpper.includes('CONTRACTOR') || userTypeUpper.includes('HIRER');
							return (
								<View key={String(p.id)} style={styles.postCard}>
									{/* Cabeçalho igual feed: avatar, nome, data */}
									<View style={styles.postHeaderRow}>
										<View style={styles.postAvatar}>
											{avatarUri ? (
												<Image
													source={{ uri: avatarUri }}
													style={[styles.postAvatarImage, isEstab && styles.estabAvatarAdjust, isContractor && styles.contractorAvatarAdjust]}
												/>
											) : (
												<View style={[styles.postAvatarImage, { backgroundColor: '#6A6A6A', alignItems: 'center', justifyContent: 'center' }]}>
													<Ionicons name="person" size={18} color="#E0E0E0" />
												</View>
											)}
										</View>
										<View style={{ flex: 1 }}>
											<Text style={styles.postName}>{nameToShow}</Text>
											{p.createdAt ? (
												<Text style={styles.postTime}>{formatFullDate(p.createdAt)}</Text>
											) : null}
										</View>
									</View>

									{/* Legenda somente texto (sem imagem) */}
									{!!p.caption && !p.imageUrl && (
										<Text style={[styles.postContent, { marginBottom: 12, marginTop: 0 }]}>
											{p.caption}
										</Text>
									)}

									{/* Legenda acima da imagem quando ambos existem */}
									{!!p.caption && !!p.imageUrl && (
										<Text style={[styles.postContent, { marginBottom: 12, marginTop: 0 }]}> 
											{p.caption}
										</Text>
									)}

									{/* Imagem (quando existir) */}
									{p.imageUrl ? (
										<Image source={{ uri: resolveMediaUrl(p.imageUrl) }} resizeMode="cover" style={[styles.postImage, { marginTop: 0, marginBottom: 0 }]} />
									) : null}
								</View>
							);
						})}
					</View>
				)}
			</View>

			</ScrollView>

			{/* Modal de Recentes */}
			<Modal
				visible={recentModalVisible}
				transparent
				animationType="fade"
				onRequestClose={() => setRecentModalVisible(false)}
			>
				<View style={styles.modalOverlay}>
					<View style={styles.recentModalCard}>
						{/* Botão X no canto superior esquerdo */}
						<TouchableOpacity
							style={styles.recentModalCloseIcon}
							onPress={() => setRecentModalVisible(false)}
							accessibilityRole="button"
							accessibilityLabel="Fechar"
							hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
						>
							<Ionicons name="close" size={22} color="#F5F5F5" />
						</TouchableOpacity>
						<Text style={styles.recentModalTitle}>Recentes</Text>
						{recentModalState.type === 'message' ? (
							<Text style={styles.recentModalMessage}>{recentModalState.text}</Text>
						) : (
							<ScrollView style={styles.recentModalScroll} contentContainerStyle={styles.recentModalScrollContent}>
								{recentModalState.list.map((review) => {
									return (
										<View key={review.id} style={[styles.reviewCard, styles.modalReviewCard]}>
											<View style={[styles.reviewHeader, { flexDirection: 'column', alignItems: 'center' }]}>
												<View style={[styles.reviewInfo, { width: '100%', alignItems: 'center' }]}> 
													<Text style={[styles.reviewName, { textAlign: 'center' }]}>
														{resolveReviewerDisplayName(review.reviewer ?? undefined)}
													</Text>
													{review.createdAt ? (
														<Text style={[styles.reviewTimestamp, { marginTop: 2, textAlign: 'center' }]}>
															{formatRelativeDate(review.createdAt)}
														</Text>
													) : null}
													<View style={[styles.reviewRating, { marginTop: 6 }]}>
														{[1, 2, 3, 4, 5].map((i) => (
															<Ionicons
																key={i}
																name={i <= review.rating ? 'star' : 'star-outline'}
																size={16}
																color="#F2C94C"
																style={styles.reviewStar}
															/>
														))}
													</View>
												</View>
											</View>
											{(() => {
												const sanitized = sanitizeRecentComment(review.comment);
												return sanitized ? <Text style={styles.reviewComment}>{sanitized}</Text> : null;
											})()}
										</View>
									);
								})}
							</ScrollView>
						)}
					</View>
				</View>
			</Modal>

			<Modal
				animationType="slide"
				transparent={false}
				visible={modalVisible}
				onRequestClose={() => {
					setNameDraft(displayName);
					setBioDraft(bio);
					setCityDraft(city);
					setRoleDraft(roleTag);
					setInterestDraft(interestTag);
					setModalVisible(false);
					setSelectedProfileImage(null);
					setSelectedCoverImage(null);
					// Fecha e limpa o modal de tags incompletas ao sair
					setIncompleteTagsModalVisible(false);
					setIncompleteTagsMissingType(null);
				}}
			>
				<SafeAreaView style={styles.fullscreenModal}>
					<KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
						<View style={styles.modalHeader}>
							<TouchableOpacity
								onPress={() => {
									setNameDraft(displayName);
									setBioDraft(bio);
									setCityDraft(city);
									setRoleDraft(roleTag);
									setInterestDraft(interestTag);
									setModalVisible(false);
									setSelectedProfileImage(null);
									setSelectedCoverImage(null);
									// Fecha e limpa o modal de tags incompletas ao sair
									setIncompleteTagsModalVisible(false);
									setIncompleteTagsMissingType(null);
								}}
								style={styles.closeButton}
							>
								<Text style={styles.closeButtonText}>X</Text>
							</TouchableOpacity>
							<Text style={styles.modalTitle}>Editar Perfil</Text>
							{isDirty && (
								<TouchableOpacity
									onPress={handleSaveProfile}
									style={styles.confirmButton}
									disabled={loading}
								>
									{loading ? <ActivityIndicator color="#F5F5F5" /> : <Ionicons name="checkmark" size={22} color="#F5F5F5" />}
								</TouchableOpacity>
							)}
						</View>

					<ScrollView
						style={styles.modalScroll}
						contentContainerStyle={styles.modalScrollContent}
						keyboardShouldPersistTaps="handled"
						contentInsetAdjustmentBehavior="automatic"
					>

						{/* Removido bloco de nome/cidade/idade */}

						<View style={styles.photosSection}>
						<TouchableOpacity style={styles.coverThumbnailContainer} onPress={() => handlePhotoPress('cover')}>
							<Image 
								source={selectedCoverImage ? { uri: selectedCoverImage.uri } : { uri: coverPicture || 'https://via.placeholder.com/1200x400/264653/ffffff?text=Banner' }} 
								style={styles.coverThumbnail}
								resizeMode="cover"
							/>
							<View style={styles.photoOverlay}>
								<Ionicons name="camera" size={24} color="#FFFFFF" />
							</View>
						</TouchableOpacity>

						<TouchableOpacity style={styles.profileThumbnailContainer} onPress={() => handlePhotoPress('profile')}>
							{selectedProfileImage ? (
								<Image source={{ uri: selectedProfileImage.uri }} style={styles.profileThumbnail} resizeMode="cover" />
							) : profilePicture ? (
								<Image source={{ uri: profilePicture }} style={styles.profileThumbnail} resizeMode="cover" />
							) : (
								<View style={[styles.profileThumbnail, { backgroundColor: '#6A6A6A', alignItems: 'center', justifyContent: 'center' }]}>
									<Ionicons name="person" size={40} color="#E0E0E0" />
								</View>
							)}
							<View style={styles.photoOverlay}>
								<Ionicons name="camera" size={20} color="#FFFFFF" />
							</View>
						</TouchableOpacity>
					</View>

					<View style={styles.divider} />

					<View style={styles.section}>
								<Text style={styles.sectionTitle}>Biografia</Text>
								<View style={styles.bioInputWrapper}>
									<TextInput
										style={styles.bioInput}
										multiline
										value={bioDraft}
										onChangeText={(t) => {
											const next = t.slice(0, 100);
											setBioDraft(next);
										}}
										placeholder="Escreva aqui a sua biografia..."
										placeholderTextColor="rgba(245,245,245,0.35)"
										maxLength={100}
									/>
									<View style={styles.bioCounter}>
										<RNAnimated.Text
											style={[
												styles.bioCounterText,
												{ opacity: bioCounterOpacity },
												bioDraft.length >= 100 && styles.bioCounterAlert,
											]}
										>
											{bioDraft.length}/100
										</RNAnimated.Text>
									</View>
								</View>
							</View>

							{isChefProfile && (
								<>
									<View style={styles.divider} />

									<View style={styles.section}>
										<View style={styles.unifiedTagsGrid}>
											{ROLE_OPTIONS.map((option) => {
												const selected = roleDraft === option.value;
												return (
													<View key={option.value} style={styles.unifiedTagCol}>
														<RNAnimated.View style={{ transform: [{ scale: roleScales[option.value] }] }}>
															<TouchableOpacity
																style={[styles.unifiedTag, selected && styles.unifiedTagSelected]}
																onPress={() => {
																	bounce(roleScales[option.value]);
																	setRoleDraft(selected ? null : option.value);
																	setHasTagInteraction(true);
																}}
															>
																<Text numberOfLines={1} ellipsizeMode="tail" style={[styles.unifiedTagText, selected && styles.unifiedTagTextSelected]}>{option.label}</Text>
															</TouchableOpacity>
														</RNAnimated.View>
													</View>
												);
											})}
											{INTEREST_OPTIONS.map((option) => {
												const selected = interestDraft === option.value;
												return (
													<View key={option.value} style={styles.unifiedTagCol}>
														<RNAnimated.View style={{ transform: [{ scale: interestScales[option.value] }] }}>
															<TouchableOpacity
																style={[styles.unifiedTag, selected && styles.unifiedTagServiceSelected]}
																onPress={() => {
																	bounce(interestScales[option.value]);
																	setInterestDraft(selected ? null : option.value);
																	setHasTagInteraction(true);
																}}
															>
																<Text numberOfLines={1} ellipsizeMode="tail" style={[styles.unifiedTagText, selected && styles.unifiedTagTextServiceSelected]}>
																	{option.label}
																</Text>
															</TouchableOpacity>
														</RNAnimated.View>
													</View>
												);
											})}
										</View>
										{showVerification && hasTagInteraction && (
											<RNAnimated.View
												style={{
													opacity: verificationAnim,
													transform: [
														{ scale: verificationAnim.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
													],
													marginTop: 0,
												}}
											>
												<Text style={styles.tagsHelpText}>
													Cargo: {roleDraft ? '1/1' : '0/0'} {'\u2022'} Interesse: {interestDraft ? '1/1' : '0/0'}
												</Text>
											</RNAnimated.View>
										)}
									</View>
								</>
							)}
						</ScrollView>
					</KeyboardAvoidingView>
				</SafeAreaView>
				{/* Overlay interno: Seleção de tags incompleta dentro do modal de edição */}
                {incompleteTagsModalVisible && (
                    <View style={[styles.overlayGray, { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }] }>
                        <View style={styles.incompleteModalContainer}>
                            {/* Header: X e título na mesma linha */}
                            <View style={styles.incompleteModalHeaderRow}>
                                <TouchableOpacity
                                    style={styles.incompleteModalClose}
                                    onPress={() => setIncompleteTagsModalVisible(false)}
                                    accessibilityLabel="Fechar"
                                    accessibilityRole="button"
                                >
                                    <Ionicons name="close" size={22} color="#fff" />
                                </TouchableOpacity>
                                <Text style={styles.incompleteModalTitle}>Seleção de tags incompleta</Text>
                            </View>
                            <View style={styles.incompleteModalDivider} />

                            <Text style={styles.incompleteModalMessage}>
                                Você selecionou apenas uma tag.
                            </Text>
                            <Text style={[styles.incompleteModalMessage, { marginTop: 4 }]}>
                                <Text style={styles.incompleteModalLabel}>Falta: </Text>
                                {incompleteTagsMissingType ?? ''}
                            </Text>
                        </View>
                    </View>
                )}

				{/* Modal de Opções de Foto */}
				<Modal
					visible={photoModalVisible}
					transparent
					animationType="fade"
					onRequestClose={() => setPhotoModalVisible(false)}
				>
					<View style={styles.modalOverlay}>
						<View style={styles.photoOptionsModal}>
							<Text style={styles.photoModalTitle}>
								{photoModalType === 'profile' ? 'Foto de perfil' : 'Foto de capa'}
							</Text>
							<View style={styles.photoModalDivider} />
							
							<View style={styles.photoOptionsContainer}>
								<TouchableOpacity
									style={styles.photoOptionButton}
									onPress={() => photoModalType && pickImage(photoModalType)}
								>
									<Text style={styles.photoOptionText}>Trocar foto</Text>
								</TouchableOpacity>
								
								<TouchableOpacity
									style={styles.photoOptionButton}
								onPress={() => handleRemovePhoto()}
								>
									<Text style={styles.photoOptionText}>Remover foto atual</Text>
								</TouchableOpacity>
							</View>
							
							<TouchableOpacity
								style={styles.photoOptionCloseButton}
								onPress={() => setPhotoModalVisible(false)}
							>
								<Text style={styles.photoOptionCloseText}>Fechar</Text>
							</TouchableOpacity>
						</View>
					</View>
				</Modal>
			</Modal>

		</SafeAreaView>
	);
}

function formatUserType(value?: string | null) {
	if (!value) return '';
	const v = String(value).trim().toLowerCase();
	// Mapeia sinônimos comuns do backend para rótulos finais
	const map: Record<string, string> = {
		'chef': 'Chef',
		'contratante': 'Contratante',
		'hirer': 'Contratante',
		'estabelecimento': 'Estabelecimento',
		'establishment': 'Estabelecimento',
		// enums em upper com underscore
		'chef_profissional': 'Chef',
		'establishment_owner': 'Estabelecimento',
	};
	if (map[v]) return map[v];
	// fallback: capitaliza palavras separadas por underscore
	return v
		.split('_')
		.map((chunk) => chunk.charAt(0).toUpperCase() + chunk.slice(1))
		.join(' ');
}

function getRoleLabel(value?: string | null) {
	if (!value) return null;
	const normalized = value.trim().toUpperCase();
	return ROLE_OPTIONS.find((option) => option.value === normalized)?.label ?? null;
}

function getInterestLabel(value?: string | null) {
	if (!value) return null;
	const normalized = value.trim().toUpperCase();
	return INTEREST_OPTIONS.find((option) => option.value === normalized)?.label ?? null;
}

function getProfileTags(roleValue?: string | null, interestValue?: string | null) {
	const tags: string[] = [];
	const roleLabel = getRoleLabel(roleValue);
	if (roleLabel) tags.push(roleLabel);
	const interestLabel = getInterestLabel(interestValue);
	if (interestLabel) tags.push(interestLabel);
	return tags;
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#1E1E1E',
	},
	// Cabeçalho dos cards de post no perfil (imitando o feed)
	postHeaderRow: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 16,
		paddingTop: 12,
		marginBottom: 8,
	},
	postAvatar: {
		width: 40,
		height: 40,
		borderRadius: 20,
		overflow: 'hidden',
		marginRight: 10,
		backgroundColor: '#2A2A2A',
	},
	postAvatarImage: {
		width: '100%',
		height: '100%',
		borderRadius: 20,
	},
	postName: {
		color: '#FFFFFF',
		fontSize: 14,
		fontWeight: '600',
	},
	postTime: {
		color: '#9F9F9F',
		fontSize: 12,
		marginTop: 2,
	},
	postContent: {
		color: '#EDEDED',
		fontSize: 14,
		paddingHorizontal: 16,
	},
	estabAvatarShift: {
		transform: [{ translateX: 2 }],
	},
	estabAvatarAdjust: {
		transform: [{ translateX: 2 }, { scale: 1.06 }],
	},
	bannerWrapper: {
		width: '100%',
		height: 140,
		backgroundColor: '#2a2a2a',
		position: 'relative',
	},
	banner: {
		width: '100%',
		height: '100%',
	},
	profileWrapper: {
		alignItems: 'center',
		paddingTop: 0,
		marginTop: 0,
	},
	avatarContainer: {
		width: 96,
		height: 96,
		borderRadius: 48,
		borderWidth: 4,
		borderColor: '#151515',
		overflow: 'hidden',
		marginTop: -48,
		backgroundColor: '#1E1E1E',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.12,
		shadowRadius: 3,
		elevation: 2,
	},
	avatar: {
		width: '100%',
		height: '100%',
	},
	avatarPlaceholder: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#1E1E1E',
	},
	infoContainer: {
		marginTop: 16,
		alignItems: 'center',
		width: '100%',
		paddingHorizontal: 20,
	},
	   resultChip: {
		   paddingHorizontal: 0,
		   paddingVertical: 0,
		   backgroundColor: 'transparent',
		   borderRadius: 0,
		   alignSelf: 'center',
		   minHeight: 22,
		   justifyContent: 'center',
	   },
	   resultChipText: {
		   color: 'rgba(245,245,245,0.45)',
		   fontSize: 13,
		   fontWeight: '400',
		   textAlignVertical: 'center',
		   textAlign: 'center',
	   },
	metaRow: {
		flexDirection: 'row',
		alignItems: 'center',
		marginTop: 2,
		marginBottom: 6,
	},
	metaText: {
		color: 'rgba(245,245,245,0.45)',
		fontSize: 13,
		fontWeight: '400',
	},
	metaSeparator: {
		color: 'rgba(245,245,245,0.45)',
		marginHorizontal: 8,
	},
	bio: {
		color: '#d0d0d0',
		fontSize: 14,
		textAlign: 'center',
		marginHorizontal: 12,
		marginTop: 10,
		marginBottom: 6,
		lineHeight: 20,
	},
	title: {
		color: '#fff',
		fontSize: 24,
		fontWeight: '700',
		textAlign: 'center',
		marginBottom: 2,
	},
	desc: {
		color: '#b0b0b0',
		fontSize: 16,
		textAlign: 'center',
		marginBottom: 12,
	},
	editIconButton: {
		display: 'none',
	},
	editIconAbsoluteContainer: {
		display: 'none',
	},
	editIconOverBanner: {
		position: 'absolute',
		top: 8,
		right: 16,
		backgroundColor: 'rgba(255,255,255,0.08)',
		borderRadius: 16,
		padding: 6,
		zIndex: 20,
		alignItems: 'center',
		justifyContent: 'center',
		elevation: 4,
	},
	editIconInline: {
		display: 'none',
	},
	editIconTopRight: {
		position: 'absolute',
		top: 0,
		right: 0,
		backgroundColor: 'rgba(255,255,255,0.08)',
		borderRadius: 16,
		padding: 6,
		zIndex: 10,
		alignItems: 'center',
		justifyContent: 'center',
	},

	modalOverlay: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.8)',
		justifyContent: 'center',
		alignItems: 'center',
		padding: 0,
	},
	modalCard: {
		flex: 1,
		width: '100%',
		height: '100%',
		backgroundColor: '#1E1E1E',
		borderRadius: 0,
		overflow: 'hidden',
	},
	modalScrollContent: {
		paddingHorizontal: 16,
		paddingVertical: 8,
		paddingTop: 8,
		paddingBottom: 96,
	},
	modalHeader: {
		flexDirection: 'row',
		justifyContent: 'flex-start',
		alignItems: 'center',
		paddingHorizontal: 12,
		paddingVertical: 12,
		borderBottomWidth: 1,
		borderBottomColor: '#2a2a2a',
		backgroundColor: '#1E1E1E',
		position: 'relative',
	},
	modalTitle: {
		position: 'absolute',
		left: 0,
		right: 0,
		textAlign: 'center',
		fontSize: 18,
		fontWeight: '700',
		color: '#F5F5F5',
	},
	closeButton: {
		paddingHorizontal: 8,
		paddingVertical: 6,
		zIndex: 2,
	},
	closeButtonText: {
		color: '#F5F5F5',
		fontWeight: '700',
		fontSize: 18,
	},
	closeButtonDisabled: {
		opacity: 0.4,
	},
	closeButtonTextDisabled: {
		opacity: 0.7,
	},
	confirmButton: {
		position: 'absolute',
		right: 12,
		paddingHorizontal: 8,
		paddingVertical: 6,
		zIndex: 2,
	},
	section: {
		paddingHorizontal: 16,
		paddingVertical: 12,
		backgroundColor: '#1E1E1E',
		alignItems: 'center',
	},
	sectionTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#F5F5F5',
		marginBottom: 10,
	},
	sectionDesc: {
		fontSize: 13,
		color: '#b0b0b0',
		marginBottom: 10,
	},
	sectionButton: {
		alignSelf: 'center',
		backgroundColor: '#FFFFFF',
		paddingHorizontal: 16,
		paddingVertical: 12,
		borderRadius: 8,
		marginTop: 8,
		width: '80%',
		maxWidth: 240,
		alignItems: 'center',
	},
	sectionButtonText: {
		color: '#000000',
		fontWeight: '700',
		fontSize: 15,
	},
	photoWideButtonText: {
		textAlign: 'center',
		width: '100%',
	},
	photoWideButton: {
		width: '92%',
		maxWidth: 520,
		alignSelf: 'center',
		paddingVertical: 10,
		minHeight: 40,
		justifyContent: 'center',
	},
	divider: {
		height: 1,
		backgroundColor: '#2a2a2a',
		width: '100%',
		alignSelf: 'center',
		marginHorizontal: -16,
		marginVertical: 16,
	},
	publicationsHeader: {
		marginTop: 32,
		marginBottom: 8,
		marginHorizontal: 16,
		flexDirection: 'row',
		alignItems: 'center',
		position: 'relative',
	},
	publicationsTitle: {
		color: '#F5F5F5',
		fontSize: 15,
		fontWeight: '700',
		textAlign: 'center',
		width: '100%',
	},
	publicationsLoadingRight: {
		position: 'absolute',
		right: 0,
	},
	publicationsEmptyText: {
		color: '#B0B0B0',
		fontSize: 14,
		marginTop: 12,
		alignSelf: 'stretch',
		paddingHorizontal: 16,
		textAlign: 'center',
		width: '100%',
	},
	reviewsErrorText: {
		color: '#FF9F43',
		fontSize: 13,
		marginTop: 12,
		marginHorizontal: 16,
		textAlign: 'center',
	},
	reviewsEmptyText: {
		color: '#B0B0B0',
		fontSize: 14,
		marginTop: 12,
		alignSelf: 'stretch',
		paddingHorizontal: 16,
		textAlign: 'center',
	},
	reviewCard: {
		marginTop: 8,
		marginHorizontal: 12,
		paddingVertical: 12,
		paddingHorizontal: 14,
		borderRadius: 12,
		backgroundColor: '#262626',
		borderWidth: 0,
		borderColor: 'transparent',
	},
	reviewHeader: {
		flexDirection: 'row',
		alignItems: 'center',
	},
	reviewAvatar: {
		width: 40,
		height: 40,
		borderRadius: 20,
		marginRight: 12,
	},
	reviewAvatarPlaceholder: {
		backgroundColor: '#3A3A3A',
		alignItems: 'center',
		justifyContent: 'center',
	},
	reviewInfo: {
		flex: 1,
	},
	reviewName: {
		color: '#FFFFFF',
		fontSize: 14,
		fontWeight: '600',
	},
	reviewTimestamp: {
		color: '#9F9F9F',
		fontSize: 12,
		marginTop: 2,
	},
	reviewRating: {
		flexDirection: 'row',
		alignItems: 'center',
	},
	reviewStar: {
		marginLeft: 2,
	},
	reviewComment: {
		marginTop: 10,
		color: '#E0E0E0',
		fontSize: 14,
		lineHeight: 20,
	},
	modalReviewCard: {
		marginHorizontal: 0,
		width: '100%',
		alignSelf: 'stretch',
	},
	postCard: {
		marginTop: 12,
		marginHorizontal: 16,
		borderRadius: 18,
		backgroundColor: '#2A2A2A',
		borderWidth: 1,
		borderColor: '#3A3A3A',
		overflow: 'hidden',
	},
	postImage: {
		width: '100%',
		aspectRatio: 1,
		backgroundColor: '#0F0F0F',
	},
	postCaption: {
		color: '#EDEDED',
		fontSize: 14,
		paddingHorizontal: 16,
		paddingTop: 12,
		paddingBottom: 6,
	},
	postTimestamp: {
		color: '#8A8A8A',
		fontSize: 12,
		paddingHorizontal: 16,
		paddingTop: 8,
		paddingBottom: 12,
	},
	readOnlyRow: {
		width: '100%',
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginTop: 12,
		paddingHorizontal: 8,
	},
	readOnlyLabel: {
		color: 'rgba(245,245,245,0.6)',
		fontSize: 13,
	},
	readOnlyValue: {
		color: 'rgba(245,245,245,0.35)',
		fontSize: 13,
	},
	bioInput: {
		width: '100%',
		minHeight: 96,
		maxHeight: 180,
		backgroundColor: '#2A2A2A',
		color: '#F5F5F5',
		borderRadius: 8,
		padding: 12,
		marginTop: 10,
		textAlignVertical: 'top',
	},
	bioInputWrapper: {
		width: '100%',
		position: 'relative',
	},
	bioCounter: {
		position: 'absolute',
		right: 10,
		bottom: 10,
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 6,
		paddingVertical: 2,
		backgroundColor: 'transparent',
	},
	bioCounterText: {
		color: 'rgba(245,245,245,0.6)',
		fontSize: 12,
		marginLeft: 6,
	},
	bioCounterAlert: {
		color: '#E76F51',
	},
	saveButton: {
		marginTop: 16,
		alignSelf: 'center',
		backgroundColor: '#E76F51',
		paddingHorizontal: 18,
		paddingVertical: 10,
		borderRadius: 8,
		width: '60%',
		maxWidth: 220,
	},
	saveButtonDisabled: {
		opacity: 0.5,
	},
	saveButtonText: {
		color: '#fff',
		fontWeight: '700',
		textAlign: 'center',
	},
	saveButtonTextDisabled: {
		color: '#fff',
	},
	smallSection: {
		paddingVertical: 6,
		marginTop: 8,
		marginBottom: 8,
	},
	compactSection: {
		paddingVertical: 6,
		marginTop: 4,
		marginBottom: 4,
		alignItems: 'stretch',
	},
	smallSectionTitle: {
		fontSize: 14,
		marginBottom: 6,
	},
	smallSectionButton: {
		paddingHorizontal: 12,
		paddingVertical: 8,
		width: '75%',
		maxWidth: 220,
		marginTop: 6,
	},
	smallSectionButtonText: {
		fontSize: 12,
	},
	smallSectionGap: {
		marginBottom: 12,
	},
	photoButtonsRow: {
		flexDirection: 'column',
		width: '100%',
		justifyContent: 'flex-start',
	},
	photoButton: {
		backgroundColor: '#FFFFFF',
		paddingHorizontal: 16,
		paddingVertical: 12,
		borderRadius: 8,
		alignItems: 'center',
		minHeight: 44,
		width: '100%',
		marginVertical: 6,
	},
	photoButtonText: {
		color: '#000000',
		fontWeight: '700',
		fontSize: 14,
		textAlign: 'center',
	},
	profileInfoSection: {
		paddingHorizontal: 16,
		paddingVertical: 12,
		backgroundColor: '#1E1E1E',
		alignItems: 'center',
	},
	profileInfoName: {
		color: '#F5F5F5',
		fontSize: 16,
		fontWeight: '700',
		marginBottom: 12,
	},
	profileNameInput: {
		color: 'rgba(245,245,245,0.45)',
		fontSize: 13,
		fontWeight: '400',
		marginBottom: 0,
		textAlign: 'center',
		paddingVertical: 0,
		paddingHorizontal: 0,
		borderRadius: 0,
		backgroundColor: 'transparent',
	},
	profileInfoMeta: {
		flexDirection: 'row',
		alignItems: 'center',
	},
	profileInfoMetaText: {
		color: 'rgba(245,245,245,0.45)',
		fontSize: 13,
	},
	profileInfoMetaSeparator: {
		color: 'rgba(245,245,245,0.45)',
		marginHorizontal: 8,
	},
	profileCityInput: {
		minWidth: 0,
		maxWidth: undefined as any,
		paddingHorizontal: 0,
		paddingVertical: 0,
		borderRadius: 0,
		backgroundColor: 'transparent',
		color: 'rgba(245,245,245,0.45)',
		fontSize: 13,
		fontWeight: '400',
		textAlign: 'center',
	},
	tagsContainer: {
		alignSelf: 'stretch',
		backgroundColor: 'transparent',
		paddingTop: 0,
		paddingBottom: 0,
		paddingHorizontal: 0,
		borderRadius: 0,
		marginTop: 10,
		justifyContent: 'center',
		alignItems: 'center',
	},
	tagsPlaceholder: {
		color: 'rgba(245,245,245,0.45)',
		fontSize: 14,
	},
	tagsList: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		justifyContent: 'center',
		width: '100%',
	},
	tag: {
		backgroundColor: '#E76F51',
		paddingHorizontal: 6,
		paddingVertical: 4,
		borderRadius: 14,
		marginHorizontal: 4,
		marginVertical: 3,
		width: 92,
		flexBasis: 92,
		alignSelf: 'center',
		alignItems: 'center',
		justifyContent: 'center',
	},
	tagService: {
		backgroundColor: '#FFFFFF',
	},
	tagText: {
		color: '#fff',
		fontWeight: '700',
		fontSize: 11,
	},
	tagServiceText: {
		color: '#111',
		fontSize: 11,
	},
	tagsHeader: {
		color: '#F5F5F5',
		fontWeight: '700',
		fontSize: 15,
		alignSelf: 'center',
		textAlign: 'center',
		marginTop: 8,
		marginBottom: 14,
	},
	modalTagsGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		justifyContent: 'space-between',
		paddingHorizontal: 8,
	},
	modalTag: {
		backgroundColor: '#4a4a4a',
		paddingVertical: 8,
		paddingHorizontal: 6,
		borderRadius: 12,
		width: '32%',
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 8,
	},
	modalTagSelected: {
		backgroundColor: '#E76F51',
	},
	modalTagServiceSelected: {
		backgroundColor: '#FFFFFF',
	},
	modalTagText: {
		color: '#dcdcdc',
		fontWeight: '600',
	},
	modalTagTextSelected: {
		color: '#fff',
	},
	modalTagTextServiceSelected: {
		color: '#111',
	},
	unifiedTagsGrid: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		justifyContent: 'flex-start',
		paddingHorizontal: 12,
	},
	unifiedTagCol: {
		width: '33.3333%',
		maxWidth: '33.3333%',
		flexGrow: 0,
		flexShrink: 0,
		alignItems: 'center',
		paddingHorizontal: 4,
	},
	unifiedTag: {
		backgroundColor: '#4a4a4a',
		borderRadius: 16,
		width: 92,
		flexBasis: 92,
		height: 34,
		paddingHorizontal: 4,
		paddingVertical: 2,
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 10,
		overflow: 'hidden',
	},
	unifiedTagSelected: {
		backgroundColor: '#E76F51',
	},
	unifiedTagServiceSelected: {
		backgroundColor: '#FFFFFF',
	},
	unifiedTagText: {
		color: '#dcdcdc',
		fontWeight: '600',
		fontSize: 13,
		textAlign: 'center',
	},
	unifiedTagTextSelected: {
		color: '#fff',
		fontSize: 13,
	},
	unifiedTagTextServiceSelected: {
		color: '#111',
		fontSize: 13,
	},
	tagsHelpText: {
		color: 'rgba(245,245,245,0.5)',
		fontSize: 12,
		textAlign: 'center',
		marginTop: 4,
	},
	tagsCounterWrapper: {
		alignItems: 'center',
		justifyContent: 'center',
		marginTop: 6,
		overflow: 'hidden',
	},
	tagsCounterText: {
		color: 'rgba(245,245,245,0.6)',
		fontSize: 12,
		fontWeight: '600',
	},
	fullscreenModal: {
		flex: 1,
		backgroundColor: '#1E1E1E',
	},
	modalScroll: {
		flex: 1,
	},
	recentSection: {
		alignSelf: 'stretch',
		backgroundColor: '#2a2a2a',
		borderRadius: 20,
		paddingTop: 8,
		paddingBottom: 4,
		paddingHorizontal: 12,
		marginTop: 20,
		position: 'relative',
	},
	recentTitle: {
		color: '#F5F5F5',
		fontWeight: '700',
		fontSize: 15,
		textAlign: 'center',
		marginTop: 8,
		marginBottom: 8,
	},
	recentBody: {
		minHeight: 84,
		alignItems: 'center',
		justifyContent: 'flex-end',
		paddingBottom: 2,
	},
	recentPlaceholder: {
		color: '#2A2A2A',
		fontSize: 22,
	},
	recentMoreButton: {
		backgroundColor: 'transparent',
		borderRadius: 12,
		paddingHorizontal: 6,
		paddingVertical: 2,
		alignItems: 'center',
		justifyContent: 'center',
		alignSelf: 'center',
	},
	recentModalCard: {
		width: '96%',
		maxWidth: 520,
		height: '36%',
		backgroundColor: '#1E1E1E',
		borderRadius: 12,
		paddingVertical: 18,
		paddingHorizontal: 10,
		alignItems: 'center',
	},
	recentModalTitle: {
		color: '#F5F5F5',
		fontSize: 18,
		fontWeight: '700',
		marginBottom: 8,
	},
	recentModalMessage: {
		color: 'rgba(245,245,245,0.7)',
		fontSize: 14,
		marginTop: 112,
		marginBottom: 12,
	},
	recentModalScroll: {
		width: '100%',
		marginTop: 12,
	},
	recentModalScrollContent: {
		paddingBottom: 12,
	},
	recentModalClose: {
		backgroundColor: '#FFFFFF',
		borderRadius: 8,
		paddingHorizontal: 16,
		paddingVertical: 8,
	},
	recentModalCloseText: {
		color: '#111',
		fontWeight: '700',
	},
	recentModalCloseIcon: {
		position: 'absolute',
		top: 8,
		left: 8,
		padding: 6,
		borderRadius: 16,
		backgroundColor: 'transparent',
		zIndex: 2,
	},
	recentCenterOverlay: {
		position: 'absolute',
		left: 12,
		right: 12,
		top: 24,
		bottom: 8,
		alignItems: 'center',
		justifyContent: 'center',
	},
	recentEmptyText: {
		color: 'rgba(245,245,245,0.75)',
		fontSize: 14,
		textAlign: 'center',
		paddingHorizontal: 8,
	},
	previewImage: {
		width: '92%',
		height: 100,
		borderRadius: 8,
		marginTop: 10,
	},
	previewAvatar: {
		width: 100,
		height: 100,
		borderRadius: 50,
		marginTop: 10,
		alignSelf: 'center',
	},
	photosSection: {
		flexDirection: 'column',
		paddingHorizontal: 16,
		paddingVertical: 16,
		gap: 12,
		alignItems: 'center',
	},
	coverThumbnailContainer: {
		width: '100%',
		position: 'relative',
		borderRadius: 12,
		overflow: 'hidden',
		backgroundColor: '#2A2A2A',
	},
	coverThumbnail: {
		width: '100%',
		height: 120,
	},
	profileThumbnailContainer: {
		width: 96,
		height: 96,
		borderRadius: 48,
		overflow: 'hidden',
		backgroundColor: '#2A2A2A',
		position: 'relative',
	},
	profileThumbnail: {
		width: '100%',
		height: '100%',
	},
	photoOverlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		backgroundColor: 'rgba(0,0,0,0.4)',
		alignItems: 'center',
		justifyContent: 'center',
	},
	photoOptionsModal: {
		width: '80%',
		maxWidth: 320,
		backgroundColor: '#2A2A2A',
		borderRadius: 12,
		overflow: 'hidden',
		paddingTop: 20,
	},
	photoModalTitle: {
		fontSize: 18,
		fontWeight: '600',
		color: '#FFFFFF',
		textAlign: 'center',
		marginBottom: 16,
		paddingHorizontal: 20,
	},
	photoModalDivider: {
		height: 1,
		backgroundColor: '#3A3A3A',
		marginBottom: 8,
	},
	photoOptionsContainer: {
		paddingHorizontal: 20,
		gap: 10,
	},
	photoOptionButton: {
		paddingVertical: 14,
		paddingHorizontal: 20,
		alignItems: 'center',
		backgroundColor: '#333333',
		borderRadius: 8,
	},
	photoOptionText: {
		color: '#CCCCCC',
		fontSize: 16,
		fontWeight: '400',
	},
	photoOptionDivider: {
		height: 1,
		backgroundColor: '#3A3A3A',
	},
	photoOptionCloseButton: {
		marginTop: 16,
		marginHorizontal: 60,
		marginBottom: 20,
		paddingVertical: 10,
		alignItems: 'center',
		backgroundColor: '#FFFFFF',
		borderRadius: 8,
	},
	photoOptionCloseText: {
		color: '#000000',
		fontSize: 16,
		fontWeight: '600',
	},
	photoOptionCancelButton: {
		marginTop: 8,
		backgroundColor: '#1E1E1E',
		borderRadius: 12,
	},
	photoOptionCancelText: {
		color: '#888888',
	},
    contractorAvatarAdjust: {
        transform: [{ translateY: 2 }, { scale: 1.1 }],
    },
	overlayGray: {
    	flex: 1,
    	backgroundColor: 'rgba(0,0,0,0.8)',
    	justifyContent: 'center',
    	alignItems: 'center',
    	padding: 16,
  	},
	incompleteModalContainer: {
    	width: '92%',
    	maxWidth: 520,
    	backgroundColor: '#1E1E1E',
    	borderRadius: 12,
    	paddingVertical: 18,
    	paddingHorizontal: 14,
    	alignItems: 'center',
    	position: 'relative',
  	},
	incompleteModalHeaderRow: {
    	flexDirection: 'row',
    	alignItems: 'center',
    	justifyContent: 'flex-start',
    	width: '100%',
  	},
	incompleteModalClose: {
    	padding: 6,
    	borderRadius: 16,
    	backgroundColor: 'transparent',
    	marginRight: 8,
  	},
	incompleteModalTitle: {
    	color: '#F5F5F5',
    	fontSize: 18,
    	fontWeight: '700',
  	},
	incompleteModalDivider: {
    	height: 1,
    	backgroundColor: '#2a2a2a',
    	alignSelf: 'stretch',
    	width: '100%',
    	marginTop: 10,
    	marginBottom: 14,
  	},
	incompleteModalMessage: {
    	color: 'rgba(245,245,245,0.75)',
    	fontSize: 14,
    	textAlign: 'center',
    	marginTop: 6,
    	marginBottom: 16,
    	paddingHorizontal: 8,
  	},
	incompleteModalLabel: {
    	fontWeight: '700',
    	color: 'rgba(245,245,245,0.85)',
  	},
	incompleteModalButtonsRow: {
    	flexDirection: 'row',
    	justifyContent: 'center',
    	alignItems: 'center',
    	width: '100%',
  	},
	incompleteModalPrimaryBtn: {
    	backgroundColor: '#FFFFFF',
    	borderRadius: 8,
    	paddingHorizontal: 16,
    	paddingVertical: 10,
  	},
	incompleteModalPrimaryBtnText: {
    	color: '#111',
    	fontWeight: '700',
    	fontSize: 15,
  	},
});

