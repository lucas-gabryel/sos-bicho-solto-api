import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { DoacaoRealizadaResumo } from '../repositories/doacoes-realizadas.repository.interface';

export class DocumentoDoacaoRealizadaDto {
  @ApiProperty({ example: 'recibo-entrega.pdf' })
  readonly nome!: string;

  @ApiProperty({ example: 'application/pdf' })
  readonly tipo!: string;

  @ApiProperty({ example: 182044, description: 'Tamanho em bytes' })
  readonly tamanho!: number;
}

export class DoacaoRealizadaResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  readonly id!: string;

  @ApiProperty({ example: '20 kg de ração entregues ao abrigo municipal' })
  readonly descricao!: string;

  @ApiPropertyOptional({ example: 'Abrigo Municipal de Arapiraca' })
  readonly beneficiario!: string | null;

  @ApiProperty({ example: '2026-12-01' })
  readonly dataDoacao!: string;

  @ApiProperty({ type: DocumentoDoacaoRealizadaDto })
  readonly documento!: DocumentoDoacaoRealizadaDto;

  @ApiPropertyOptional({ example: { id: '...', nome: 'Maria Santos' } })
  readonly registradoPor!: { id: string; nome: string } | null;

  @ApiProperty({ example: '2026-12-01T12:00:00.000Z' })
  readonly criadoEm!: Date;

  static fromEntity(doacao: DoacaoRealizadaResumo): DoacaoRealizadaResponseDto {
    const dto = new DoacaoRealizadaResponseDto();
    Object.assign(dto, {
      id: doacao.id,
      descricao: doacao.descricao,
      beneficiario: doacao.beneficiario,
      dataDoacao: doacao.dataDoacao.toISOString().slice(0, 10),
      documento: {
        nome: doacao.documentoNome,
        tipo: doacao.documentoTipo,
        tamanho: doacao.documentoTamanho,
      },
      registradoPor: doacao.registradoPor
        ? { id: doacao.registradoPor.id, nome: doacao.registradoPor.nome }
        : null,
      criadoEm: doacao.criadoEm,
    });
    return dto;
  }
}
