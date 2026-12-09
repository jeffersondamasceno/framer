import type { ReportTargetType } from '../types/report';

export interface ReportReasonOption {
  id: string;
  label: string;
  description: string;
}

export const OTHER_REASON_ID = 'other';

export const OTHER_DETAILS_MIN_LENGTH = 10;
export const REPORT_DETAILS_MAX_LENGTH = 1000;

const OTHER_REASON: ReportReasonOption = {
  id: OTHER_REASON_ID,
  label: 'Outro motivo',
  description: 'Descreva o problema com suas próprias palavras.',
};

export const REPORT_REASONS: Record<ReportTargetType, ReportReasonOption[]> = {
  artwork: [
    {
      id: 'ai_generated',
      label: 'Suspeita de obra gerada por IA',
      description: 'A obra parece ter sido criada com inteligência artificial.',
    },
    {
      id: 'plagiarism',
      label: 'Plágio ou violação de direitos autorais',
      description: 'A obra copia o trabalho de outro artista sem autorização.',
    },
    {
      id: 'inappropriate_content',
      label: 'Conteúdo impróprio ou ofensivo',
      description: 'Violência explícita, discurso de ódio ou conteúdo sexual não sinalizado.',
    },
    {
      id: 'misleading_info',
      label: 'Informações enganosas',
      description: 'Técnica, dimensões, preço ou processo criativo não condizem com a obra.',
    },
    {
      id: 'spam',
      label: 'Spam ou anúncio fraudulento',
      description: 'Publicação repetida, propaganda ou tentativa de golpe.',
    },
    OTHER_REASON,
  ],
  user: [
    {
      id: 'impersonation',
      label: 'Se passando por outra pessoa',
      description: 'O perfil finge ser outro artista, pessoa ou marca.',
    },
    {
      id: 'harassment',
      label: 'Assédio ou discurso de ódio',
      description: 'Mensagens ofensivas, ameaças ou perseguição.',
    },
    {
      id: 'scam',
      label: 'Golpe ou fraude',
      description: 'Tentativa de obter pagamentos ou dados fora da plataforma.',
    },
    {
      id: 'inappropriate_profile',
      label: 'Perfil com conteúdo impróprio',
      description: 'Nome, foto ou bio com conteúdo ofensivo.',
    },
    {
      id: 'spam',
      label: 'Spam',
      description: 'Conta usada para propaganda ou publicações repetitivas.',
    },
    OTHER_REASON,
  ],
};

export function getReportReasonLabel(type: ReportTargetType, reasonId: string): string {
  return REPORT_REASONS[type].find((reason) => reason.id === reasonId)?.label ?? reasonId;
}
