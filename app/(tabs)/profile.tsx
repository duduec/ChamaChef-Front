import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
	ActivityIndicator,
	Animated,
	Easing,
	Image,
	KeyboardAvoidingView,
	Modal,
	Platform,
	SafeAreaView,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	TouchableOpacity,
	View,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';

export default function ProfileScreen() {
	const { isGuest, user, token, updateUser } = useAuth();
	const router = useRouter();

	const [profilePicture, setProfilePicture] = useState<string | null>(user?.profilePicture || null);
	const [coverPicture, setCoverPicture] = useState<string | null>(user?.coverPicture || null);
	const [loading, setLoading] = useState(false);
	const [userType, setUserType] = useState<string | null>(user?.userType ?? null);
	// lista de publicações do próprio usuário (placeholder até implementação real)
	const [myPosts] = useState<any[]>([]);

	useEffect(() => {
		if (user) {
			setProfilePicture(user.profilePicture || null);
			setCoverPicture(user.coverPicture || null);
			if (user.userType) setUserType(user.userType);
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

				if (typeof data.name === 'string' && data.name.trim().length > 0) {
					setDisplayName(data.name);
				}

				if (typeof data.age === 'number' && !Number.isNaN(data.age)) {
					const parsedAge = data.age === 1 ? '1 ano' : `${data.age} anos`;
					setAge(parsedAge);
				}

				if (typeof data.city === 'string') {
					setCity(data.city);
					setCityDraft(data.city);
				}

				if (typeof data.profilePicture === 'string' && data.profilePicture.length > 0) {
					setProfilePicture(data.profilePicture);
				}

				if (typeof data.coverPicture === 'string' && data.coverPicture.length > 0) {
					setCoverPicture(data.coverPicture);
				}

				if (typeof data.userType === 'string' && data.userType.trim().length > 0) {
					setUserType(data.userType);
				}
			} catch (error) {
				if (controller.signal.aborted) return;
				console.error('Erro ao buscar perfil do usuário:', error);
			}
		}

		fetchProfileDetails();

		return () => {
			isMounted = false;
			controller.abort();
		};
	}, [token, user?.id]);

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

	// placeholder do nome (virá da API no futuro)
	const [displayName, setDisplayName] = useState(user?.name || 'Nome do Usuário');
	// placeholders — futuramente virão da API
	const [age, setAge] = useState('28 anos');
	const [city, setCity] = useState(user?.city || 'São Paulo');
	const [bio, setBio] = useState('');
	const [bioDraft, setBioDraft] = useState(bio);
	const [nameDraft, setNameDraft] = useState(displayName);
	const [cityDraft, setCityDraft] = useState(city);
	const [tags, setTags] = useState<string[]>([]);
	// exibe badge de tipo de perfil: usa user.userType se existir; caso contrário tenta derivar da primeira tag selecionada
	// Usa userType vindo do usuário autenticado ou do fetch; não infere por tags
	const derivedUserType = userType || user?.userType || null;
	const [recentModalVisible, setRecentModalVisible] = useState(false);
	const [chatText, setChatText] = useState('');
	const chatSendAnim = useRef(new Animated.Value(0)).current;

	const [selectedProfileImage, setSelectedProfileImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
	const [selectedCoverImage, setSelectedCoverImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
	const [photoModalVisible, setPhotoModalVisible] = useState(false);
	const [photoModalType, setPhotoModalType] = useState<'profile' | 'cover' | null>(null);

	const handlePhotoPress = (type: 'profile' | 'cover') => {
		setPhotoModalType(type);
		setPhotoModalVisible(true);
	};

	const handleRemovePhoto = async () => {
		setPhotoModalVisible(false);
		
		if (photoModalType === 'profile') {
			setSelectedProfileImage(null);
			setProfilePicture(null);
		} else if (photoModalType === 'cover') {
			setSelectedCoverImage(null);
			setCoverPicture(null);
		}

		// TODO: DESCOMENTAR APÓS DEPLOY DA API
		// Enviar remoção para a API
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
		setPhotoModalVisible(false);
		let result = await ImagePicker.launchImageLibraryAsync({
			mediaTypes: ImagePicker.MediaTypeOptions.Images,
			allowsEditing: true,
			aspect: type === 'profile' ? [1, 1] : [16, 9],
			quality: 1,
		});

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
			return;
		}

		setLoading(true);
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
			}
			setModalVisible(false);
		} catch (error) {
			console.error('Erro ao atualizar imagem:', error);
			// Adicionar um alerta para o usuário aqui
		} finally {
			setLoading(false);
			setSelectedProfileImage(null);
			setSelectedCoverImage(null);
		}
	};

	useEffect(() => {
		const toValue = chatText.trim().length > 0 ? 1 : 0;
		Animated.timing(chatSendAnim, {
			toValue,
			duration: 180,
			easing: Easing.out(Easing.quad),
			useNativeDriver: true,
		}).start();
	}, [chatText]);

	// default das 9 tags (nomes atualizados)
	const defaultTagNames = [
		'Cozinheiro',
		'Auxiliar',
		'Chef',
		'Confeiteiro',
		'Garçom',
		'Outros',
		'Freelancer',
		'Emprego fixo',
		'Ambos',
	];
	// estado de seleção temporário no modal
	const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set(tags.length ? tags : []));

	// animação para contador de tags (aparecer/desaparecer)
	const counterAnim = useRef(new Animated.Value(0)).current;
	useEffect(() => {
		// mostra o contador quando houver pelo menos 1 seleção em qualquer grupo
		const toValue = selectedTags.size > 0 ? 1 : 0;
		Animated.timing(counterAnim, {
			toValue,
			duration: 200,
			easing: Easing.out(Easing.quad),
			useNativeDriver: false,
		}).start();
	}, [selectedTags]);

	// considera mudança também nas tags selecionadas
	const tagsChanged = tags.length !== selectedTags.size || tags.some((t) => !selectedTags.has(t));
	const isDirty = nameDraft !== displayName || bioDraft !== bio || cityDraft !== city || tagsChanged || selectedProfileImage || selectedCoverImage;

	// contagem por grupos (primeiras 6 tags = cargos; últimas 3 = serviço)
	const cargoCount = defaultTagNames.slice(0, 6).filter((n) => selectedTags.has(n)).length;
	const serviceCount = defaultTagNames.slice(6).filter((n) => selectedTags.has(n)).length;

	return (
		<SafeAreaView style={styles.container}>
			<View style={styles.bannerWrapper}>
				<Image source={{ uri: coverPicture || 'https://via.placeholder.com/1200x400/264653/ffffff?text=Banner' }} style={styles.banner} resizeMode="cover" />
			</View>

			<View style={styles.profileWrapper}>
				<View style={styles.avatarContainer}>
					{profilePicture ? (
						<Image source={{ uri: profilePicture }} style={styles.avatar} resizeMode="cover" />
					) : (
						<View style={styles.avatarPlaceholder}>
							<Image
								source={require('../../assets/images/3DCCHEF.png')}
								style={styles.avatar}
								resizeMode="cover"
							/>
						</View>
					)}
				</View>

				<View style={styles.infoContainer}>
					<Text style={styles.title}>{displayName?.trim().length ? displayName : 'Nome do Usuário'}</Text>

					{/* idade e cidade (placeholders — serão preenchidos pela API) */}
					<View style={styles.metaRow}>
						<Text style={styles.metaText}>{age}</Text>
						<Text style={styles.metaSeparator}>•</Text>
						<Text style={styles.metaText}>{city}</Text>
					</View>

					{/* badge de tipo de perfil */}
					{derivedUserType ? (
						<View style={styles.userTypeBadge}>
							<Text style={styles.userTypeBadgeText}>{formatUserType(derivedUserType)}</Text>
						</View>
					) : null}

					{/* biografia (exibida apenas se preenchida) */}
					{bio?.trim().length > 0 ? (
						<Text style={styles.bio}>{bio}</Text>
					) : null}

					{/* botão Editar Perfil agora inicializa rascunho e abre modal */}
					<TouchableOpacity
						style={styles.editButton}
						onPress={() => {
							setBioDraft(bio);
							setCityDraft(city);
							setSelectedTags(new Set(tags));
							setModalVisible(true);
						}}
					>
						<Text style={styles.editButtonText}>Editar Perfil</Text>
					</TouchableOpacity>

					{/* container de tags só aparece quando houver tags */}
					{tags.length > 0 && (
						<View style={styles.tagsContainer}>
							<View style={styles.tagsList}>
								{tags.map((t) => {
									const isService = defaultTagNames.slice(6).includes(t);
									return (
										<View key={t} style={[styles.tag, isService && styles.tagService]}>
											<Text style={[styles.tagText, isService && styles.tagServiceText]}>{t}</Text>
										</View>
									);
								})}
							</View>
						</View>
					)}

					{/* seção de Recentes */}
					<View style={styles.recentSection}>
						<Text style={styles.recentTitle}>Recentes</Text>
						{/* mensagem centralizada no meio do bloco */}
						<View style={styles.recentCenterOverlay} pointerEvents="none">
							<Text style={styles.recentEmptyText}>Ainda não há itens no cardápio.</Text>
						</View>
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

					{/* campo de chat fino abaixo de Recentes */}
					<View style={styles.chatBar}>
						<Ionicons
							name="chatbubble-outline"
							size={20}
							color="rgba(245,245,245,0.7)"
							style={styles.chatIcon}
						/>
						<TextInput
							style={styles.chatInput}
							value={chatText}
							onChangeText={setChatText}
							placeholder="Envie uma mensagem..."
							placeholderTextColor="rgba(245,245,245,0.45)"
							returnKeyType="send"
							onSubmitEditing={() => { /* por enquanto, sem ação de envio */ }}
						/>
						<Animated.View
							style={{
								opacity: chatSendAnim,
								transform: [{ scale: chatSendAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
							}}
							pointerEvents={chatText.trim().length > 0 ? 'auto' : 'none'}
						>
							<TouchableOpacity
								style={styles.chatSendButton}
								onPress={() => { /* por enquanto, sem ação de envio */ }}
								accessibilityRole="button"
								accessibilityLabel="Enviar mensagem"
								hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
							>
								<Ionicons name="arrow-up" size={18} color="#fff" />
							</TouchableOpacity>
						</Animated.View>
					</View>

				</View>

				{/* divisor e título Publicações (após o input de mensagem) */}
				<View style={styles.divider} />
				<View style={styles.publicationsHeader}>
					<Text style={styles.publicationsTitle}>Publicações</Text>
					{loading ? (
						<ActivityIndicator color="#FFFFFF" size="small" style={styles.publicationsLoadingRight} />
					) : null}
				</View>

				{/* mensagem quando não há publicações do próprio usuário */}
				{!loading && myPosts?.length === 0 && (
					<Text style={styles.publicationsEmptyText}>Você ainda não tem publicações.</Text>
				)}
			</View>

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
						<Text style={styles.recentModalMessage}>Sem recentes.</Text>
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
					setSelectedTags(new Set(tags));
					setModalVisible(false);
					setSelectedProfileImage(null);
					setSelectedCoverImage(null);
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
									setSelectedTags(new Set(tags));
									setModalVisible(false);
									setSelectedProfileImage(null);
									setSelectedCoverImage(null);
								}}
								style={styles.closeButton}
							>
								<Text style={styles.closeButtonText}>X</Text>
							</TouchableOpacity>
							<Text style={styles.modalTitle}>Editar Perfil</Text>
							{isDirty && (
								<TouchableOpacity
									onPress={() => {
										setDisplayName(nameDraft);
										setBio(bioDraft);
										setCity(cityDraft);
										const newTags = defaultTagNames.filter((n) => selectedTags.has(n));
										setTags(newTags);
										handleImageUpload();
										if (!selectedProfileImage && !selectedCoverImage) {
											setModalVisible(false);
										}
									}}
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
							<View style={styles.profileInfoSection}>
								<TextInput
									value={nameDraft}
									onChangeText={setNameDraft}
									style={styles.profileNameInput}
									placeholder="Nome do Usuário"
									placeholderTextColor="rgba(245,245,245,0.35)"
								/>
								<View style={styles.profileInfoMeta}>
									<Text style={styles.profileInfoMetaText}>{age}</Text>
									<Text style={styles.profileInfoMetaSeparator}>•</Text>
									<TextInput
										value={cityDraft}
										onChangeText={setCityDraft}
										style={styles.profileCityInput}
										placeholder="Cidade"
										placeholderTextColor="rgba(245,245,245,0.35)"
									/>
								</View>
							</View>

							<View style={styles.divider} />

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
								<Image source={require('../../assets/images/3DCCHEF.png')} style={styles.profileThumbnail} resizeMode="cover" />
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
											if (t.length <= 100) setBioDraft(t);
											else setBioDraft(t.slice(0, 100));
										}}
										placeholder="Escreva aqui a sua biografia..."
										placeholderTextColor="rgba(245,245,245,0.35)"
										maxLength={100}
									/>
									<View style={styles.bioCounter}>
										<Text style={[styles.bioCounterText, bioDraft.length >= 100 && styles.bioCounterAlert]}>
											{bioDraft.length}/100
										</Text>
									</View>
								</View>
							</View>

							<View style={styles.divider} />

							<View style={styles.section}>
								<Text style={styles.tagsHeader}>Tags</Text>
								<View style={styles.modalTagsGrid}>
									{defaultTagNames.map((name, idx) => {
										const selected = selectedTags.has(name);
										const isCargo = idx < 6;
										return (
											<TouchableOpacity
												key={name}
												style={[
													styles.modalTag,
													selected && (isCargo ? styles.modalTagSelected : styles.modalTagServiceSelected),
												]}
												onPress={() => {
													const next = new Set(selectedTags);
													if (next.has(name)) {
														next.delete(name);
														setSelectedTags(next);
														return;
													}

													if (isCargo) {
														const currentCargoCount = defaultTagNames.slice(0, 6).filter((n) => next.has(n)).length;
														if (currentCargoCount >= 2) return;
													} else {
														const currentServiceCount = defaultTagNames.slice(6).filter((n) => next.has(n)).length;
														if (currentServiceCount >= 1) return;
													}

													next.add(name);
													setSelectedTags(next);
												}}
											>
												<Text style={[
													styles.modalTagText,
													selected && (isCargo ? styles.modalTagTextSelected : styles.modalTagTextServiceSelected),
												]}>{name}</Text>
											</TouchableOpacity>
										);
									})}
								</View>
								<Animated.View
									style={[
										styles.tagsCounterWrapper,
										{
											opacity: counterAnim,
											maxHeight: counterAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 24] }),
											transform: [
												{ translateY: counterAnim.interpolate({ inputRange: [0, 1], outputRange: [-4, 0] }) },
											],
										},
									]}
									pointerEvents={selectedTags.size > 0 ? 'auto' : 'none'}
								>
									<Text style={styles.tagsCounterText}>Cargos: {cargoCount}/2 · Serviço: {serviceCount}/1</Text>
								</Animated.View>
							</View>
						</ScrollView>
					</KeyboardAvoidingView>
				</SafeAreaView>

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
									onPress={handleRemovePhoto}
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

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#1E1E1E',
	},
	bannerWrapper: {
		width: '100%',
		height: 140,
		backgroundColor: '#2a2a2a',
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
	userTypeBadge: {
		marginTop: 8,
		backgroundColor: '#FFFFFF',
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 999,
		alignSelf: 'center',
	},
	userTypeBadgeText: {
		color: '#000000',
		fontSize: 12,
		fontWeight: '600',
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
		marginBottom: 12,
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
	editButton: {
		backgroundColor: '#FFFFFF',
		paddingHorizontal: 12,
		paddingVertical: 8,
		borderRadius: 20,
		width: '40%',
		alignItems: 'center',
		marginTop: 16,
	},
	editButtonText: {
		color: '#000000',           
		fontWeight: '700',
		fontSize: 14,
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
		marginVertical: 8,
	},
	publicationsHeader: {
		marginTop: 18,
		marginHorizontal: 16,
		flexDirection: 'row',
		alignItems: 'center',
		position: 'relative',
	},
	publicationsTitle: {
		color: '#FFFFFF',
		fontSize: 18,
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
		color: '#F5F5F5',
		fontSize: 16,
		fontWeight: '700',
		marginBottom: 12,
		textAlign: 'center',
		paddingVertical: 8,
		paddingHorizontal: 12,
		borderRadius: 6,
		backgroundColor: '#2A2A2A',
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
		minWidth: 100,
		maxWidth: 140,
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 6,
		backgroundColor: '#2A2A2A',
		color: '#F5F5F5',
		textAlign: 'center',
	},
	tagsContainer: {
		alignSelf: 'center',
		backgroundColor: '#2A2A2A',
		paddingVertical: 8,
		paddingHorizontal: 10,
		borderRadius: 20,
		marginTop: 18,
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
	},
	tag: {
		backgroundColor: '#E76F51',
		paddingHorizontal: 10,
		paddingVertical: 6,
		borderRadius: 16,
			marginHorizontal: 4,
			marginVertical: 4,
	},
	tagService: {
		backgroundColor: '#FFFFFF',
	},
	tagText: {
		color: '#fff',
		fontWeight: '700',
		fontSize: 12,
	},
	tagServiceText: {
		color: '#111',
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
		backgroundColor: '#2a2a2a', // mesmo cinza do banner
		borderRadius: 20,
		paddingTop: 8,
		paddingBottom: 4,
		paddingHorizontal: 12,
		marginTop: 16,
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
		color: '#2A2A2A', // cinza escuro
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
		width: '88%',
		maxWidth: 520,
		height: '36%',
		backgroundColor: '#1E1E1E',
		borderRadius: 12,
		padding: 18,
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
		top: 24, // sobe mais um pouco o texto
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
	chatBar: {
		alignSelf: 'stretch',
		backgroundColor: '#2a2a2a',
		borderRadius: 16,
		paddingHorizontal: 12,
		paddingVertical: 6,
		marginTop: 24,
		marginBottom: 20,
		flexDirection: 'row',
		alignItems: 'center',
	},
	chatIcon: {
		marginRight: 8,
	},
	chatInput: {
		flex: 1,
		color: '#F5F5F5',
		fontSize: 14,
		paddingVertical: 6,
	},
	chatSendButton: {
		marginLeft: 8,
		padding: 4,
		alignItems: 'center',
		justifyContent: 'center',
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
});
