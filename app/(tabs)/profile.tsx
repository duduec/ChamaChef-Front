import { Ionicons } from '@expo/vector-icons'; // já existe no topo
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, KeyboardAvoidingView, Modal, Platform, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'; // adiciona TextInput e ScrollView
import { useAuth } from '../../contexts/AuthContext';

export default function ProfileScreen() {
	const { isGuest } = useAuth();
	const router = useRouter();

	if (isGuest) {
		return (
			<SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
				<Text style={{ color: '#fff', fontSize: 16, marginBottom: 16, textAlign: 'center', paddingHorizontal: 24 }}>
					Faça login para acessar o seu perfil.
				</Text>
				<View style={{ flexDirection: 'row', gap: 12 }}>
					<TouchableOpacity onPress={() => router.replace('/login')} style={{ backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8 }}>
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
	const [displayName] = useState('Nome do Usuário');
	// placeholders — futuramente virão da API
	const [age] = useState('28 anos');
	const [city, setCity] = useState('São Paulo');                // agora mutável
	const [bio, setBio] = useState('Uma pitada de criatividade, um toque de paixão e sua jornada começa no ChamaChef.');
	const [bioDraft, setBioDraft] = useState(bio);
	const [cityDraft, setCityDraft] = useState(city);            // rascunho editável da cidade
	const [tags, setTags] = useState<string[]>([]); // tags inicialmente vazias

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
		const toValue = selectedTags.size > 0 ? 1 : 0;
		Animated.timing(counterAnim, {
			toValue,
			duration: 200,
			easing: Easing.out(Easing.quad),
			useNativeDriver: false, // animamos maxHeight e translateY
		}).start();
	}, [selectedTags.size]);

	// considera mudança também nas tags selecionadas
	const tagsChanged = tags.length !== selectedTags.size || tags.some((t) => !selectedTags.has(t));
	const isDirty = bioDraft !== bio || cityDraft !== city || tagsChanged;

	return (
		<SafeAreaView style={styles.container}>
			<View style={styles.bannerWrapper}>
				<Image source={{ uri: bannerUrl }} style={styles.banner} resizeMode="cover" />
			</View>

			<View style={styles.profileWrapper}>
				<View style={styles.avatarContainer}>
					{avatarUrl ? (
						<Image source={{ uri: avatarUrl }} style={styles.avatar} />
					) : (
						<View style={styles.avatarPlaceholder}>
							<Ionicons name="person" size={64} color="#1E1E1E" /> {/* ícone com a cor do fundo do app */}
						</View>
					)}
				</View>

				<View style={styles.infoContainer}>
					<Text style={styles.title}>Nome do Usuário</Text>

					{/* idade e cidade (placeholders — serão preenchidos pela API) */}
					<View style={styles.metaRow}>
						<Text style={styles.metaText}>{age}</Text>
						<Text style={styles.metaSeparator}>•</Text>
						<Text style={styles.metaText}>{city}</Text>
					</View>

					{/* biografia (usa estado para permitir edição via modal) */}
					<Text style={styles.bio}>{bio}</Text>

					{/* botão Editar Perfil agora inicializa rascunho e abre modal */}
					<TouchableOpacity
						style={styles.editButton}
						onPress={() => {
							setBioDraft(bio);
							setCityDraft(city);
							// iniciar seleção com as tags atuais (ou vazio)
							setSelectedTags(new Set(tags));
							setModalVisible(true);
						}}
					>
						<Text style={styles.editButtonText}>Editar Perfil</Text>
					</TouchableOpacity>

					{/* container para tags — largo e fino com cor diferenciada */}
					<View style={styles.tagsContainer}>
						{tags.length === 0 ? (
							<Text style={styles.tagsPlaceholder}>adicione as tags</Text>
						) : (
							<View style={styles.tagsList}>
								{tags.map((t) => (
									<View key={t} style={styles.tag}>
										<Text style={styles.tagText}>{t}</Text>
									</View>
								))}
							</View>
						)}
					</View>

				</View>
			</View>

			<Modal
				animationType="slide"
				transparent={false}
				visible={modalVisible}
				onRequestClose={() => {
					// cancelar alterações e fechar
					setBioDraft(bio);
					setCityDraft(city);
					setSelectedTags(new Set(tags));
					setModalVisible(false);
				}}
			>
				{/* Modal full-screen com SafeArea e KeyboardAvoiding para evitar conteúdo cortado */}
				<SafeAreaView style={styles.fullscreenModal}>
					<KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
						{/* Header fixo no topo do modal */}
						<View style={styles.modalHeader}>
							<TouchableOpacity
								onPress={() => {
									// cancelar alterações e fechar
									setBioDraft(bio);
									setCityDraft(city);
									setSelectedTags(new Set(tags));
									setModalVisible(false);
								}}
								style={styles.closeButton}
							>
								<Text style={styles.closeButtonText}>X</Text>
							</TouchableOpacity>
							<Text style={styles.modalTitle}>Editar Perfil</Text>
							{isDirty && (
								<TouchableOpacity
									onPress={() => {
										setBio(bioDraft);
										setCity(cityDraft);
										const newTags = defaultTagNames.filter((n) => selectedTags.has(n));
										setTags(newTags);
										setModalVisible(false);
									}}
									style={styles.confirmButton}
								>
									<Ionicons name="checkmark" size={22} color="#F5F5F5" />
								</TouchableOpacity>
							)}
						</View>

						<ScrollView
							style={styles.modalScroll}
							contentContainerStyle={styles.modalScrollContent}
							keyboardShouldPersistTaps="handled"
							contentInsetAdjustmentBehavior="automatic"
						>
							{/* Seção com nome cadastrado + idade/cidade */}
							<View style={styles.profileInfoSection}>
								<Text style={styles.profileInfoName}>{displayName}</Text>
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

							<View style={[styles.section, styles.smallSection, styles.smallSectionGap]}>
								<Text style={[styles.sectionTitle, styles.smallSectionTitle]}>Mudar foto de capa</Text>
								<TouchableOpacity style={[styles.sectionButton, styles.smallSectionButton, styles.photoWideButton]} onPress={() => console.log('Mudar Banner')}>
									<Text style={[styles.sectionButtonText, styles.smallSectionButtonText, styles.photoWideButtonText]}>selecionar foto</Text>
								</TouchableOpacity>
							</View>

							<View style={[styles.section, styles.smallSection]}>
								<Text style={[styles.sectionTitle, styles.smallSectionTitle]}>Mudar foto de perfil</Text>
								<TouchableOpacity style={[styles.sectionButton, styles.smallSectionButton, styles.photoWideButton]} onPress={() => console.log('Mudar Perfil')}>
									<Text style={[styles.sectionButtonText, styles.smallSectionButtonText, styles.photoWideButtonText]}>selecionar foto</Text>
								</TouchableOpacity>
							</View>

							<View style={styles.divider} />

							{/* Biografia */}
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

							{/* Tags */}
							<View style={styles.section}>
								<Text style={styles.tagsHeader}>Tags</Text>
								<View style={styles.modalTagsGrid}>
									{defaultTagNames.map((name) => {
										const selected = selectedTags.has(name);
										return (
											<TouchableOpacity
												key={name}
												style={[styles.modalTag, selected && styles.modalTagSelected]}
												onPress={() => {
													const next = new Set(selectedTags);
													if (next.has(name)) {
														next.delete(name);
													} else if (next.size < 3) {
														next.add(name);
													} else {
														return; // limite de 3 tags
													}
													setSelectedTags(next);
												}}
											>
												<Text style={[styles.modalTagText, selected && styles.modalTagTextSelected]}>{name}</Text>
											</TouchableOpacity>
										);
									})}
								</View>
								{/* Contador de tags selecionadas (máx. 3) — com animação */}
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
									<Text style={styles.tagsCounterText}>{selectedTags.size}/3</Text>
								</Animated.View>
							</View>

							{/* sem botão Salvar: confirmação via ícone de check no header */}
						</ScrollView>
					</KeyboardAvoidingView>
				</SafeAreaView>
			</Modal>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#1E1E1E',
	},
	bannerWrapper: {
		width: '100%',
		height: 140, // reduzido de 200 para 140
		backgroundColor: '#2a2a2a',
	},
	banner: {
		width: '100%',
		height: '100%',
	},
	profileWrapper: {
		alignItems: 'center',
		paddingTop: 0, // ajustado
		marginTop: 0,  // ajustado para fluxo normal; avatar fará a sobreposição
	},
	avatarContainer: {
		width: 140,
		height: 140,
		borderRadius: 70,
		borderWidth: 0,               // sem borda
		borderColor: 'transparent',
		overflow: 'hidden',
		marginTop: -70, // metade da altura do avatar -> metade sobre o banner, metade fora
		backgroundColor: '#FFFFFF',   // fundo branco para o avatar/placeholder
		// sombra mais sutil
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
		backgroundColor: '#FFFFFF', // fundo branco do placeholder
	},
	infoContainer: {
		marginTop: 16,
		alignItems: 'center',
		paddingHorizontal: 20,
	},

	// novos estilos ajustados
	metaRow: {
		flexDirection: 'row',
		alignItems: 'center',
		marginTop: 2,     // mais próximo do nome
		marginBottom: 6,  // pequeno espaço antes da bio
	},
	metaText: {
		color: 'rgba(245,245,245,0.45)', // menos destaque
		fontSize: 13,                    // um pouco menor
		fontWeight: '400',               // peso mais leve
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
		marginTop: 10,   // espaço um pouco maior antes da biografia
		marginBottom: 12,
		lineHeight: 20,
	},

	title: {
		color: '#fff',
		fontSize: 24,
		fontWeight: '700',
		textAlign: 'center',
		marginBottom: 2, // reduzido para aproximar a meta do nome
	},
	desc: {
		color: '#b0b0b0',
		fontSize: 16,
		textAlign: 'center',
		marginBottom: 12,
	},
	editButton: {
		backgroundColor: '#FFFFFF', // fundo branco
		paddingHorizontal: 12,      // reduzido (antes 24)
		paddingVertical: 8,         // reduzido (antes 12)
		borderRadius: 20,           
		marginTop: 12,
		width: '40%',               // menor (antes 60%)
		alignItems: 'center',
	},
	editButtonText: {
		color: '#000000',           
		fontWeight: '700',
		fontSize: 14,               // reduzido (antes 16)
	},

	modalOverlay: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.8)', // fundo escuro cobrindo a tela inteira
		justifyContent: 'center',
		alignItems: 'center',
		padding: 0, // remove padding para o modal poder ocupar toda a área
	},
	modalCard: {
		flex: 1,
		width: '100%',
		height: '100%',
		backgroundColor: '#1E1E1E',
		borderRadius: 0, // full screen - remove radius para preencher
		overflow: 'hidden',
	},
	modalScrollContent: {
		paddingHorizontal: 16, // mantém espaçamentos internos como antes
		paddingVertical: 8,
		paddingTop: 8,        // reduzido para aproximar conteúdo do topo
		paddingBottom: 96,    // espaço extra para não cortar botão de salvar
	},
	modalHeader: {
		flexDirection: 'row',
		justifyContent: 'flex-start', // mantém X à esquerda
		alignItems: 'center',
		paddingHorizontal: 12,
		paddingVertical: 12,
		borderBottomWidth: 1,
		borderBottomColor: '#2a2a2a',
		backgroundColor: '#1E1E1E',
		position: 'relative', // permite título absoluto centralizado
	},
	modalTitle: {
		position: 'absolute',
		left: 0,
		right: 0,
		textAlign: 'center', // título centralizado dentro do header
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
		paddingVertical: 12,        // reduzido para compactar conteúdo
		backgroundColor: '#1E1E1E',
		alignItems: 'center',       // centraliza título e botão
	},
	sectionTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#F5F5F5',
		marginBottom: 10,           // reduzido (antes 18) para diminuir distância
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
		marginTop: 8,               // reduzido (antes 12) para diminuir distância
		width: '80%',              // reduzido para diminuir largura dos botões principais
		maxWidth: 240,
		alignItems: 'center',
	},
	sectionButtonText: {
		color: '#000000',           // texto preto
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
		paddingVertical: 10, // ainda mais fino
		minHeight: 40,
		justifyContent: 'center', // centraliza verticalmente o conteúdo
	},
	divider: {
		height: 1,
		backgroundColor: '#2a2a2a',
		width: '100%',           // ocupa a largura total do card
		alignSelf: 'center',
		// compensa o paddingHorizontal das sections para ficar alinhada às bordas do card
		marginHorizontal: -16,
		marginVertical: 8,
	},

	// novos estilos para read-only e biografia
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
		minHeight: 96,   // aumentado levemente
		maxHeight: 180,  // aumentado levemente
		backgroundColor: '#2A2A2A',
		color: '#F5F5F5',
		borderRadius: 8,
		padding: 12,
		marginTop: 10,
		textAlignVertical: 'top',
	},
	bioInputWrapper: {
		width: '100%',
		position: 'relative', // necessário para posicionar contador absoluto
	},
	bioCounter: {
		position: 'absolute',
		right: 10,
		bottom: 10,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 6,
		paddingHorizontal: 6,
		paddingVertical: 2,
		// leve fundo para legibilidade (opcional)
		backgroundColor: 'transparent',
	},
	bioCounterText: {
		color: 'rgba(245,245,245,0.6)',
		fontSize: 12,
		marginLeft: 6,
	},
	bioCounterAlert: {
		color: '#E76F51', // cor de alerta quando atinge limite
	},
	saveButton: {
		marginTop: 16,            // reduzido para aproximar o botão do conteúdo
		alignSelf: 'center',
		backgroundColor: '#E76F51',
		paddingHorizontal: 18,
		paddingVertical: 10,
		borderRadius: 8,
		width: '60%',
		maxWidth: 220,
	},
	saveButtonDisabled: {
		opacity: 0.5, // mantém a mesma cor, mas com opacidade para indicar estado desabilitado
	},
	saveButtonText: {
		color: '#fff',
		fontWeight: '700',
		textAlign: 'center',
	},
	saveButtonTextDisabled: {
		color: '#fff', // mantém branco; a opacidade do botão fará o efeito visual
	},

	// estilos para small sections (botões/textos menores e mais próximos)
	smallSection: {
		paddingVertical: 6, // reduzido para compactar
		marginTop: 8,       // reduzido
		marginBottom: 8,    // reduzido
	},
	compactSection: {
		paddingVertical: 6,
		marginTop: 4,
		marginBottom: 4,
		alignItems: 'stretch', // permite linha ocupar 100%
	},
	smallSectionTitle: {
		fontSize: 14,
		marginBottom: 6, // aumenta a distância entre o texto e o botão
	},
	smallSectionButton: {
		paddingHorizontal: 12,
		paddingVertical: 8,
		width: '75%',
		maxWidth: 220,
		marginTop: 6, // aumenta o espaçamento superior para acompanhar o título
	},
	smallSectionButtonText: {
		fontSize: 12,
	},

	// gap específico entre a seção de capa e a próxima seção
	smallSectionGap: {
		marginBottom: 12,
	},

	// botões de fotos lado a lado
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
		marginVertical: 6, // ficam colados verticalmente com pequena folga
	},
	photoButtonText: {
		color: '#000000',
		fontWeight: '700',
		fontSize: 14,
		textAlign: 'center',
	},

	// seção separada com nome + meta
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
		marginBottom: 12, // espaço maior entre nome e a linha de idade/cidade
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
		alignSelf: 'stretch',     // ocupa toda a largura do container pai
		marginHorizontal: 5,     // folga lateral dentro do pai
		backgroundColor: '#2A2A2A',
		paddingVertical: 13,
		borderRadius: 20,
		marginTop: 24,            // distancia maior do botão "Editar Perfil"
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
		gap: 8,
	},
	tag: {
		backgroundColor: '#E76F51',
		paddingHorizontal: 10,
		paddingVertical: 6,
		borderRadius: 16,
	},
	tagText: {
		color: '#fff',
		fontWeight: '700',
		fontSize: 12,
	},

	// novos estilos para o modal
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
		// leve aumento no espaço entre colunas mantendo 3 por linha
		columnGap: 6,
		rowGap: 8,
	},
	modalTag: {
		backgroundColor: '#4a4a4a', // cor sem destaque
		paddingVertical: 8,
		paddingHorizontal: 6,
		borderRadius: 12,
		width: '32%',              // levemente menor para comportar o gap maior
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 8,
	},
	modalTagSelected: {
		backgroundColor: '#E76F51', // laranja quando selecionada
	},
	modalTagText: {
		color: '#dcdcdc',
		fontWeight: '600',
	},
	modalTagTextSelected: {
		color: '#fff',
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
});