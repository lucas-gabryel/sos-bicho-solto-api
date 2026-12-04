import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Perfil } from '@prisma/client';
import { JwtPayload } from '#src/common/interfaces/jwt-payload.interface';
import {
  ArquivoComprovante,
  DoacoesRealizadasService,
} from './doacoes-realizadas.service';
import {
  DoacaoRealizadaResumo,
  IDoacoesRealizadasRepository,
} from './repositories/doacoes-realizadas.repository.interface';

const usuario: JwtPayload = {
  sub: 'usuario-1',
  email: 'admin@sosbichosolto.com',
  perfil: Perfil.ADMIN,
};

const resumo: DoacaoRealizadaResumo = {
  id: 'doacao-1',
  descricao: 'Ração para abrigo',
  beneficiario: 'Abrigo Municipal',
  dataDoacao: new Date(Date.UTC(2026, 10, 20, 12)),
  documentoNome: 'recibo.pdf',
  documentoTipo: 'application/pdf',
  documentoTamanho: 4,
  ativo: true,
  criadoEm: new Date('2026-11-20T15:00:00Z'),
  registradoPor: { id: 'usuario-1', nome: 'Admin' },
};

function arquivo(
  parcial: Partial<ArquivoComprovante> = {},
): ArquivoComprovante {
  return {
    originalname: 'recibo.pdf',
    mimetype: 'application/pdf',
    size: 4,
    buffer: Buffer.from('%PDF'),
    ...parcial,
  };
}

describe('DoacoesRealizadasService', () => {
  let repository: jest.Mocked<IDoacoesRealizadasRepository>;
  let service: DoacoesRealizadasService;

  beforeEach(() => {
    repository = {
      criar: jest.fn().mockResolvedValue(resumo),
      listar: jest.fn().mockResolvedValue({ data: [resumo], total: 1 }),
      buscarPorId: jest.fn().mockResolvedValue(resumo),
      buscarDocumento: jest.fn(),
    };
    service = new DoacoesRealizadasService(repository);
  });

  it('registra a doação com o comprovante e a data civil ao meio-dia UTC', async () => {
    const result = await service.criar(
      {
        descricao: 'Ração para abrigo',
        beneficiario: 'Abrigo Municipal',
        dataDoacao: '2026-11-20',
      },
      arquivo(),
      usuario,
    );

    const dados = repository.criar.mock.calls[0][0];
    expect(dados.dataDoacao).toEqual(new Date(Date.UTC(2026, 10, 20, 12)));
    expect(dados.registradoPorId).toBe('usuario-1');
    expect(dados.documento.nome).toBe('recibo.pdf');
    expect(dados.documento.tipo).toBe('application/pdf');
    expect(result.dataDoacao).toBe('2026-11-20');
    expect(result.documento).toEqual({
      nome: 'recibo.pdf',
      tipo: 'application/pdf',
      tamanho: 4,
    });
  });

  it('exige o documento comprobatório', async () => {
    await expect(
      service.criar(
        { descricao: 'Ração', dataDoacao: '2026-11-20' },
        undefined,
        usuario,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(repository.criar).not.toHaveBeenCalled();
  });

  it('rejeita tipos de arquivo não suportados e arquivos grandes', async () => {
    const dto = { descricao: 'Ração', dataDoacao: '2026-11-20' };

    await expect(
      service.criar(dto, arquivo({ mimetype: 'application/zip' }), usuario),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.criar(dto, arquivo({ size: 11 * 1024 * 1024 }), usuario),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejeita data futura', async () => {
    await expect(
      service.criar(
        { descricao: 'Ração', dataDoacao: '2999-01-01' },
        arquivo(),
        usuario,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('não encontra registros excluídos', async () => {
    repository.buscarPorId.mockResolvedValue({ ...resumo, ativo: false });

    await expect(service.buscarPorId('doacao-1')).rejects.toThrow(
      NotFoundException,
    );
  });
});
