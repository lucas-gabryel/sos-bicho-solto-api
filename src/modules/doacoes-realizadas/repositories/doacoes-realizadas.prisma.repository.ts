import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '#src/database/prisma.service';
import {
  CriarDoacaoRealizadaData,
  DoacaoRealizadaResumo,
  DocumentoDoacaoRealizada,
  IDoacoesRealizadasRepository,
  ListarDoacoesRealizadasParams,
} from './doacoes-realizadas.repository.interface';

// Nunca traz o conteúdo do comprovante nas listagens.
const SELECT_RESUMO = {
  id: true,
  descricao: true,
  beneficiario: true,
  dataDoacao: true,
  documentoNome: true,
  documentoTipo: true,
  documentoTamanho: true,
  ativo: true,
  criadoEm: true,
  registradoPor: { select: { id: true, nome: true } },
} satisfies Prisma.DoacaoRealizadaSelect;

@Injectable()
export class DoacoesRealizadasPrismaRepository implements IDoacoesRealizadasRepository {
  constructor(private readonly prisma: PrismaService) {}

  criar(data: CriarDoacaoRealizadaData): Promise<DoacaoRealizadaResumo> {
    return this.prisma.doacaoRealizada.create({
      data: {
        descricao: data.descricao,
        beneficiario: data.beneficiario,
        dataDoacao: data.dataDoacao,
        documentoNome: data.documento.nome,
        documentoTipo: data.documento.tipo,
        documentoTamanho: data.documento.conteudo.length,
        documentoConteudo: new Uint8Array(data.documento.conteudo),
        registradoPorId: data.registradoPorId,
      },
      select: SELECT_RESUMO,
    });
  }

  async listar(params: ListarDoacoesRealizadasParams) {
    const where: Prisma.DoacaoRealizadaWhereInput = { ativo: true };

    if (params.busca) {
      where.OR = [
        { descricao: { contains: params.busca, mode: 'insensitive' } },
        { beneficiario: { contains: params.busca, mode: 'insensitive' } },
      ];
    }

    if (params.de || params.ate) {
      where.dataDoacao = {
        ...(params.de ? { gte: params.de } : {}),
        ...(params.ate ? { lte: params.ate } : {}),
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.doacaoRealizada.findMany({
        where,
        skip: params.skip,
        take: params.take,
        select: SELECT_RESUMO,
        orderBy: [{ dataDoacao: 'desc' }, { criadoEm: 'desc' }],
      }),
      this.prisma.doacaoRealizada.count({ where }),
    ]);

    return { data, total };
  }

  buscarPorId(id: string): Promise<DoacaoRealizadaResumo | null> {
    return this.prisma.doacaoRealizada.findUnique({
      where: { id },
      select: SELECT_RESUMO,
    });
  }

  async buscarDocumento(id: string): Promise<DocumentoDoacaoRealizada | null> {
    const registro = await this.prisma.doacaoRealizada.findFirst({
      where: { id, ativo: true },
      select: {
        documentoNome: true,
        documentoTipo: true,
        documentoConteudo: true,
      },
    });

    if (!registro) return null;

    return {
      nome: registro.documentoNome,
      tipo: registro.documentoTipo,
      conteudo: Buffer.from(registro.documentoConteudo),
    };
  }
}
