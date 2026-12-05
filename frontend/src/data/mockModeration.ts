import type {
  ModerationSubmission,
  ModeratorNotification,
} from '../types/moderation';

export const MOCK_MODERATION_SUBMISSIONS: ModerationSubmission[] = [
  {
    id: 'mod-1',
    title: 'Crepúsculo sobre a Floresta de Igapó',
    description:
      'Aquarela botânica sobre papel algodão 300g retratando raízes submersas e reflexos dourados do fim de tarde amazônico.',
    category: 'Pintura',
    technique: 'Aquarela e nanquim sobre papel Arches 300g',
    dimensions: '42cm x 59,4cm',
    price: 680.0,
    imageUrl:
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=900&q=80',
    artistName: 'Lucas Andrade',
    artistHandle: '@lucas.aquarela',
    artistAvatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    submittedAt: '04 Dez 2026 • 18:22',
    submittedRelative: 'há 14 min',
    status: 'pending',
    isUnread: true,
    creativeProcess: [
      {
        id: 'mod-1-step-1',
        title: 'Estudo de composição e esboço a grafite 2B',
        description:
          'Estruturação das linhas de horizonte, curvatura dos troncos e áreas reservadas de luz branca no papel.',
        type: 'sketch',
        timestamp: '01 Dez 2026',
        mediaUrl:
          'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=700&q=80',
      },
      {
        id: 'mod-1-step-2',
        title: 'Primeira aguada e aplicação de máscara líquida',
        description:
          'Camadas úmido-sobre-úmido para criar o gradiente âmbar do céu e proteção das áreas de brilho na água.',
        type: 'wip',
        timestamp: '02 Dez 2026',
        mediaUrl:
          'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=700&q=80',
      },
      {
        id: 'mod-1-step-3',
        title: 'Timelapse de detalhamento com pincel fino e nanquim',
        description:
          'Registro em vídeo da bancada do ateliê mostrando os últimos 40 minutos de acabamento e assinatura.',
        type: 'video',
        timestamp: '04 Dez 2026',
        mediaUrl:
          'https://images.unsplash.com/photo-1515405295579-ba7b45403062?auto=format&fit=crop&w=700&q=80',
      },
    ],
  },
  {
    id: 'mod-2',
    title: 'Retrato em Luz Âmbar',
    description:
      'Ilustração digital autoral pintada manualmente com estudo cromático quente, sem uso de geração ou preenchimento por IA.',
    category: 'Ilustração Digital',
    technique: 'Pintura digital manual (Procreate) • 38 camadas',
    dimensions: '35cm x 50cm (Print Giclée)',
    price: 240.0,
    imageUrl:
      'https://images.unsplash.com/photo-1547891654-e66ed7ebb968?auto=format&fit=crop&w=900&q=80',
    artistName: 'Marina Vasconcelos',
    artistHandle: '@marina.digital',
    artistAvatar:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
    submittedAt: '04 Dez 2026 • 17:48',
    submittedRelative: 'há 48 min',
    status: 'pending',
    isUnread: true,
    creativeProcess: [
      {
        id: 'mod-2-step-1',
        title: 'Blocagem anatômica e linhas de construção',
        description:
          'Grade de proporção facial e traço solto inicial demonstrando a definição manual da pose.',
        type: 'sketch',
        timestamp: '29 Nov 2026',
        mediaUrl:
          'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=700&q=80',
      },
      {
        id: 'mod-2-step-2',
        title: 'Estudo de valores em escala de cinza',
        description:
          'Separação de planos de iluminação antes da aplicação dos mapas de gradiente e pinceladas texturizadas.',
        type: 'wip',
        timestamp: '01 Dez 2026',
        mediaUrl:
          'https://images.unsplash.com/photo-1515405295579-ba7b45403062?auto=format&fit=crop&w=700&q=80',
      },
      {
        id: 'mod-2-step-3',
        title: 'Exportação do timelapse nativo (11h30 de pintura)',
        description:
          'Captura completa gerada pelo aplicativo mostrando cada pincelada e ajuste de cor em sequência contínua.',
        type: 'video',
        timestamp: '03 Dez 2026',
        mediaUrl:
          'https://images.unsplash.com/photo-1541961017774-22349e4a1262?auto=format&fit=crop&w=700&q=80',
      },
    ],
  },
  {
    id: 'mod-3',
    title: 'Escultura Raiz do Mangue',
    description:
      'Peça esculpida em madeira reaproveitada de manguezal com acabamento natural em óleo de linhaça e cera de abelha.',
    category: 'Escultura',
    technique: 'Talha manual com goivas e formões em madeira maciça',
    dimensions: '45cm x 22cm x 18cm',
    price: 920.0,
    imageUrl:
      'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=900&q=80',
    artistName: 'Tiago Ferreira',
    artistHandle: '@tiago.madeira',
    artistAvatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    submittedAt: '04 Dez 2026 • 15:10',
    submittedRelative: 'há 3 horas',
    status: 'pending',
    isUnread: false,
    creativeProcess: [
      {
        id: 'mod-3-step-1',
        title: 'Desbaste bruto do bloco de madeira na bancada',
        description:
          'Marcação a giz dos sulcos principais e início do entalhe com goiva curva.',
        type: 'wip',
        timestamp: '27 Nov 2026',
        mediaUrl:
          'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=700&q=80',
      },
      {
        id: 'mod-3-step-2',
        title: 'Lixamento progressivo e hidratação com óleo',
        description:
          'Registro fotográfico da textura dos veios revelados após a aplicação da primeira demão de selador natural.',
        type: 'wip',
        timestamp: '02 Dez 2026',
        mediaUrl:
          'https://images.unsplash.com/photo-1606722590583-6951b5ea92ad?auto=format&fit=crop&w=700&q=80',
      },
    ],
  },
  {
    id: 'mod-4',
    title: 'Botânica Fantástica — Print Fine Art',
    description:
      'Ilustração autoral pintada quadro a quadro, impressa em papel algodão Hahnemühle 308g. Processo 100% livre de IA.',
    category: 'Ilustração Digital',
    technique: 'Pintura digital autoral + Impressão Giclée',
    dimensions: '42cm x 59,4cm (A2)',
    price: 185.0,
    imageUrl:
      'https://images.unsplash.com/photo-1541961017774-22349e4a1262?auto=format&fit=crop&w=900&q=80',
    artistName: 'Helena Sato',
    artistHandle: '@helenasato.art',
    artistAvatar:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
    submittedAt: '03 Dez 2026 • 11:05',
    submittedRelative: 'ontem',
    status: 'approved',
    isUnread: false,
    reviewedAt: '03 Dez 2026 • 14:20',
    verdictSummary:
      'Lineart inicial e timelapse de 14 horas comprovam integralmente a execução manual e progressiva da obra.',
    creativeProcess: [
      {
        id: 'mod-4-step-1',
        title: 'Lineart e Rascunho Inicial',
        description:
          'Traço livre realizado em mesa digitalizadora sem uso de referências sintéticas.',
        type: 'sketch',
        timestamp: '05 Nov 2026',
        mediaUrl:
          'https://images.unsplash.com/photo-1515405295579-ba7b45403062?auto=format&fit=crop&w=700&q=80',
      },
      {
        id: 'mod-4-step-2',
        title: 'Timelapse de Camadas de Pintura',
        description:
          'Registro das 14 horas de renderização manual de luz e textura.',
        type: 'video',
        timestamp: '10 Nov 2026',
        mediaUrl:
          'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=700&q=80',
      },
    ],
  },
  {
    id: 'mod-5',
    title: 'Metrópole Cromática 2099',
    description:
      'Composição urbana futurista em alta definição enviada para publicação na vitrine.',
    category: 'Ilustração Digital',
    technique: 'Arte digital mista',
    dimensions: '50cm x 70cm',
    price: 390.0,
    imageUrl:
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=900&q=80',
    artistName: 'Studio Prisma',
    artistHandle: '@studioprisma.art',
    artistAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    submittedAt: '02 Dez 2026 • 19:40',
    submittedRelative: 'há 2 dias',
    status: 'rejected',
    isUnread: false,
    reviewedAt: '02 Dez 2026 • 21:15',
    verdictSummary:
      'O único registro anexado não corresponde à geometria da obra final e apresenta artefatos visuais característicos de geração sintética.',
    creativeProcess: [
      {
        id: 'mod-5-step-1',
        title: 'Imagem de referência genérica',
        description: 'Captura única sem camadas intermediárias ou esboço de linha.',
        type: 'wip',
        timestamp: '02 Dez 2026',
        mediaUrl:
          'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=700&q=80',
      },
    ],
  },
];

export const MOCK_MODERATOR_NOTIFICATIONS: ModeratorNotification[] = [
  {
    id: 'notif-1',
    submissionId: 'mod-1',
    artworkTitle: 'Crepúsculo sobre a Floresta de Igapó',
    artistName: 'Lucas Andrade',
    artistHandle: '@lucas.aquarela',
    thumbnailUrl:
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=200&q=80',
    stepsCount: 3,
    createdAt: 'há 14 min',
    isRead: false,
    message: 'enviou uma nova obra com 3 etapas de processo para verificação anti-IA.',
  },
  {
    id: 'notif-2',
    submissionId: 'mod-2',
    artworkTitle: 'Retrato em Luz Âmbar',
    artistName: 'Marina Vasconcelos',
    artistHandle: '@marina.digital',
    thumbnailUrl:
      'https://images.unsplash.com/photo-1547891654-e66ed7ebb968?auto=format&fit=crop&w=200&q=80',
    stepsCount: 3,
    createdAt: 'há 48 min',
    isRead: false,
    message: 'enviou uma nova obra com 3 etapas (inclui timelapse) aguardando veredito.',
  },
  {
    id: 'notif-3',
    submissionId: 'mod-3',
    artworkTitle: 'Escultura Raiz do Mangue',
    artistName: 'Tiago Ferreira',
    artistHandle: '@tiago.madeira',
    thumbnailUrl:
      'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=200&q=80',
    stepsCount: 2,
    createdAt: 'há 3 horas',
    isRead: true,
    message: 'adicionou 2 registros de oficina para análise de autoria manual.',
  },
];

export const VERIFICATION_CHECKLIST_ITEMS = [
  {
    id: 'check-sketch',
    label: 'Coerência estrutural entre esboços iniciais e obra final',
  },
  {
    id: 'check-progression',
    label: 'Evolução lógica das etapas (traço, camadas ou execução física)',
  },
  {
    id: 'check-artifacts',
    label: 'Ausência de artefatos ou distorções típicas de IA generativa',
  },
  {
    id: 'check-evidence',
    label: 'Evidências suficientes e legíveis para certificação humana',
  },
] as const;

export const REJECTION_QUICK_REASONS = [
  'Esboço incompatível com a obra final',
  'Etapas insuficientes para comprovar autoria',
  'Indícios visuais de geração por IA',
  'Timelapse ou arquivo de prova ausente/ilegível',
] as const;
