import { montarRelatorioDoacoesRealizadas } from './relatorio-doacoes-realizadas.builder';
import { DoacaoRealizadaRelatorio } from '../repositories/relatorios.repository.interface';

const meta = {
  geradoEm: new Date('2026-12-04T15:00:00Z'),
  geradoPor: 'Admin',
};

function doacao(
  data: string,
  descricao: string,
  beneficiario: string | null,
): DoacaoRealizadaRelatorio {
  return {
    descricao,
    beneficiario,
    dataDoacao: new Date(`${data}T15:00:00Z`),
    documentoNome: `${descricao}.pdf`,
    registradoPor: 'Admin',
  };
}

describe('montarRelatorioDoacoesRealizadas', () => {
  const doacoes = [
    doacao('2026-10-10', 'Ração para abrigo', 'Abrigo Municipal'),
    doacao('2026-11-05', 'Medicamentos', 'Abrigo Municipal'),
    doacao('2026-11-20', 'Cobertores', null),
  ];

  it('considera só as doações do período e lista em ordem cronológica', () => {
    const doc = montarRelatorioDoacoesRealizadas(
      doacoes,
      {
        de: new Date('2026-11-01T03:00:00Z'),
        ate: new Date('2026-12-01T02:59:59Z'),
      },
      meta,
    );

    expect(doc.titulo).toBe('Relatório de Doações Realizadas');
    expect(doc.indicadores[0].valor).toBe('2');
    const historico = doc.secoes[1].tabelas![0];
    expect(historico.linhas.map((l) => l[1])).toEqual([
      'Medicamentos',
      'Cobertores',
    ]);
    expect(historico.linhas[1][2]).toBe('Não informado');
  });

  it('descreve o beneficiário mais frequente no resumo', () => {
    const doc = montarRelatorioDoacoesRealizadas(doacoes, {}, meta);

    expect(doc.indicadores[1].valor).toBe('1');
    expect(doc.resumo.join(' ')).toContain(
      'Abrigo Municipal foi o beneficiário mais frequente, com 2 doações',
    );
  });

  it('gera um texto explicativo quando não há doações', () => {
    const doc = montarRelatorioDoacoesRealizadas([], {}, meta);

    expect(doc.resumo[0]).toContain('não há doações feitas pela ONG');
    expect(doc.secoes[1].tabelas![0].linhas).toEqual([]);
  });
});
