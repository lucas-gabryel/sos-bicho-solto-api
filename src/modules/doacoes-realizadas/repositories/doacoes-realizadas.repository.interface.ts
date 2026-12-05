export const DOACOES_REALIZADAS_REPOSITORY = Symbol(
  'DOACOES_REALIZADAS_REPOSITORY',
);

// Registro sem o conteúdo do comprovante, que só é lido no download.
export interface DoacaoRealizadaResumo {
  id: string;
  descricao: string;
  beneficiario: string | null;
  dataDoacao: Date;
  documentoNome: string;
  documentoTipo: string;
  documentoTamanho: number;
  ativo: boolean;
  criadoEm: Date;
  registradoPor: { id: string; nome: string } | null;
}

export interface DocumentoDoacaoRealizada {
  nome: string;
  tipo: string;
  conteudo: Buffer;
}

export interface CriarDoacaoRealizadaData {
  descricao: string;
  beneficiario: string | null;
  dataDoacao: Date;
  documento: DocumentoDoacaoRealizada;
  registradoPorId: string;
}

export interface ListarDoacoesRealizadasParams {
  skip: number;
  take: number;
  busca?: string;
  de?: Date;
  ate?: Date;
}

export interface IDoacoesRealizadasRepository {
  criar(data: CriarDoacaoRealizadaData): Promise<DoacaoRealizadaResumo>;
  listar(
    params: ListarDoacoesRealizadasParams,
  ): Promise<{ data: DoacaoRealizadaResumo[]; total: number }>;
  buscarPorId(id: string): Promise<DoacaoRealizadaResumo | null>;
  buscarDocumento(id: string): Promise<DocumentoDoacaoRealizada | null>;
}
