import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { paginar, RespostaPaginada } from '#src/common/dto/paginacao.dto';
import type { JwtPayload } from '#src/common/interfaces/jwt-payload.interface';
import { CriarDoacaoRealizadaDto } from './dto/criar-doacao-realizada.dto';
import { DoacaoRealizadaResponseDto } from './dto/doacao-realizada-response.dto';
import { FiltrarDoacoesRealizadasDto } from './dto/filtrar-doacoes-realizadas.dto';
import {
  DOACOES_REALIZADAS_REPOSITORY,
  DocumentoDoacaoRealizada,
} from './repositories/doacoes-realizadas.repository.interface';
import type { IDoacoesRealizadasRepository } from './repositories/doacoes-realizadas.repository.interface';

export const TAMANHO_MAXIMO_COMPROVANTE = 10 * 1024 * 1024; // 10 MB

export const TIPOS_COMPROVANTE_PERMITIDOS = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export interface ArquivoComprovante {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

// Datas civis (@db.Date) são gravadas ao meio-dia UTC, como nas doações
// recebidas, para não mudarem de dia por causa do fuso.
function paraDataCivil(valor: string): Date {
  const [ano, mes, dia] = valor.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia, 12, 0, 0));
}

@Injectable()
export class DoacoesRealizadasService {
  constructor(
    @Inject(DOACOES_REALIZADAS_REPOSITORY)
    private readonly repository: IDoacoesRealizadasRepository,
  ) {}

  async criar(
    dto: CriarDoacaoRealizadaDto,
    arquivo: ArquivoComprovante | undefined,
    usuario: JwtPayload,
  ): Promise<DoacaoRealizadaResponseDto> {
    if (!arquivo || arquivo.size === 0) {
      throw new BadRequestException(
        'Anexe o documento comprobatório da doação (imagem ou PDF).',
      );
    }
    if (arquivo.size > TAMANHO_MAXIMO_COMPROVANTE) {
      throw new BadRequestException(
        'O documento comprobatório deve ter no máximo 10 MB.',
      );
    }
    const tipo = arquivo.mimetype.toLowerCase();
    if (!TIPOS_COMPROVANTE_PERMITIDOS.includes(tipo)) {
      throw new BadRequestException(
        'Tipo de arquivo não suportado. Envie imagem (JPG, PNG, WEBP) ou documento (PDF, DOC, DOCX).',
      );
    }

    const dataDoacao = paraDataCivil(dto.dataDoacao);
    if (dataDoacao.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
      throw new BadRequestException('A data da doação não pode ser futura.');
    }

    const doacao = await this.repository.criar({
      descricao: dto.descricao,
      beneficiario: dto.beneficiario || null,
      dataDoacao,
      documento: {
        nome: arquivo.originalname,
        tipo,
        conteudo: arquivo.buffer,
      },
      registradoPorId: usuario.sub,
    });

    return DoacaoRealizadaResponseDto.fromEntity(doacao);
  }

  async listar(
    query: FiltrarDoacoesRealizadasDto,
  ): Promise<RespostaPaginada<DoacaoRealizadaResponseDto>> {
    if (query.de && query.ate && query.de > query.ate) {
      throw new BadRequestException(
        'A data inicial não pode ser maior que a data final.',
      );
    }

    const { data, total } = await this.repository.listar({
      skip: query.skip,
      take: query.take,
      busca: query.busca?.trim() || undefined,
      de: query.de ? paraDataCivil(query.de) : undefined,
      ate: query.ate ? paraDataCivil(query.ate) : undefined,
    });

    return paginar(
      data.map((d) => DoacaoRealizadaResponseDto.fromEntity(d)),
      total,
      query,
    );
  }

  async buscarPorId(id: string): Promise<DoacaoRealizadaResponseDto> {
    const doacao = await this.repository.buscarPorId(id);
    if (!doacao || !doacao.ativo) {
      throw new NotFoundException('Doação realizada não encontrada.');
    }
    return DoacaoRealizadaResponseDto.fromEntity(doacao);
  }

  async buscarDocumento(id: string): Promise<DocumentoDoacaoRealizada> {
    const documento = await this.repository.buscarDocumento(id);
    if (!documento) {
      throw new NotFoundException('Comprovante não encontrado.');
    }
    return documento;
  }
}
