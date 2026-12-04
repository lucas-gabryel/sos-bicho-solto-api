import { DocumentoRelatorio } from '../pdf/documento-relatorio';
import { PALETA } from '../pdf/graficos';
import { DoacaoRealizadaRelatorio } from '../repositories/relatorios.repository.interface';
import {
  Periodo,
  descreverPeriodo,
  formatarData,
  introducaoPeriodo,
  intervalosDoPeriodo,
  noPeriodo,
  plural,
  somarPorIntervalo,
} from '../utils/formatacao.util';
import { MetadadosRelatorio } from './relatorio-animais.builder';

const SEM_BENEFICIARIO = 'Não informado';
const LIMITE_BENEFICIARIOS = 5;

function nomeBeneficiario(doacao: DoacaoRealizadaRelatorio): string {
  return doacao.beneficiario?.trim() || SEM_BENEFICIARIO;
}

// Relatório histórico, textual e descritivo das doações FEITAS pela ONG.
// Fica separado do relatório de doações recebidas para a prestação de contas
// mostrar o que entrou e o que saiu de forma independente.
export function montarRelatorioDoacoesRealizadas(
  doacoes: DoacaoRealizadaRelatorio[],
  periodo: Periodo,
  meta: MetadadosRelatorio,
): DocumentoRelatorio {
  const doPeriodo = doacoes.filter((d) => noPeriodo(d.dataDoacao, periodo));
  const cronologicas = [...doPeriodo].sort(
    (a, b) => a.dataDoacao.getTime() - b.dataDoacao.getTime(),
  );

  const porBeneficiario = new Map<string, number>();
  for (const doacao of doPeriodo) {
    if (!doacao.beneficiario?.trim()) continue;
    const nome = nomeBeneficiario(doacao);
    porBeneficiario.set(nome, (porBeneficiario.get(nome) ?? 0) + 1);
  }
  const rankingBeneficiarios = [...porBeneficiario.entries()]
    .map(([nome, total]) => ({ nome, total }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, 'pt-BR'));
  const semBeneficiario = doPeriodo.filter(
    (d) => !d.beneficiario?.trim(),
  ).length;

  const primeira = cronologicas[0];
  const ultima = cronologicas[cronologicas.length - 1];

  // Resumo descritivo
  const resumo: string[] = [];
  if (doPeriodo.length === 0) {
    resumo.push(
      `${introducaoPeriodo(periodo)}, não há doações feitas pela ONG registradas no sistema.`,
    );
  } else {
    let abertura = `${introducaoPeriodo(periodo)}, a ONG registrou ${plural(doPeriodo.length, 'doação feita', 'doações feitas')}`;
    abertura +=
      rankingBeneficiarios.length > 0
        ? ` a ${plural(rankingBeneficiarios.length, 'beneficiário identificado', 'beneficiários identificados')}`
        : '';
    abertura +=
      semBeneficiario > 0
        ? ` (${plural(semBeneficiario, 'registro sem', 'registros sem')} beneficiário informado).`
        : '.';
    resumo.push(abertura);

    if (primeira && ultima && primeira !== ultima) {
      resumo.push(
        `A primeira doação do período foi em ${formatarData(primeira.dataDoacao)} (${primeira.descricao}) e a mais recente em ${formatarData(ultima.dataDoacao)} (${ultima.descricao}).`,
      );
    } else if (primeira) {
      resumo.push(
        `A doação foi feita em ${formatarData(primeira.dataDoacao)}: ${primeira.descricao}.`,
      );
    }

    const principal = rankingBeneficiarios[0];
    if (principal && principal.total > 1) {
      resumo.push(
        `${principal.nome} foi o beneficiário mais frequente, com ${plural(principal.total, 'doação', 'doações')} no período.`,
      );
    }

    resumo.push(
      'Cada registro tem um documento comprobatório anexado no sistema, disponível para consulta na tela de doações.',
    );
  }

  const intervalos = intervalosDoPeriodo(
    periodo,
    doacoes.map((d) => d.dataDoacao),
    meta.geradoEm,
  );

  return {
    titulo: 'Relatório de Doações Realizadas',
    finalidade:
      'Histórico descritivo das doações feitas pela ONG, com data, beneficiário e documento comprobatório de cada uma.',
    geradoEm: meta.geradoEm,
    geradoPor: meta.geradoPor,
    periodo: descreverPeriodo(periodo),
    filtros: [],
    indicadores: [
      {
        rotulo: 'Doações realizadas',
        valor: `${doPeriodo.length}`,
        detalhe: 'no período',
      },
      {
        rotulo: 'Beneficiários',
        valor: `${rankingBeneficiarios.length}`,
        detalhe: semBeneficiario
          ? `${plural(semBeneficiario, 'registro sem', 'registros sem')} beneficiário`
          : 'identificados',
      },
      {
        rotulo: 'Primeira no período',
        valor: primeira ? formatarData(primeira.dataDoacao) : '-',
      },
      {
        rotulo: 'Mais recente',
        valor: ultima ? formatarData(ultima.dataDoacao) : '-',
      },
    ],
    resumo,
    secoes: [
      {
        titulo: 'Evolução',
        descricao: `Doações feitas pela ONG ao longo de ${descreverPeriodo(periodo).toLowerCase()}.`,
        graficos: [
          {
            tipo: 'colunas',
            titulo: 'Doações realizadas',
            categorias: intervalos.map((i) => i.rotulo),
            series: [
              {
                nome: 'Doações',
                cor: PALETA.azul,
                valores: somarPorIntervalo(
                  intervalos,
                  doPeriodo.map((d) => ({ data: d.dataDoacao })),
                ),
              },
            ],
          },
          {
            tipo: 'barras',
            titulo: 'Principais beneficiários',
            vazio: 'Nenhum beneficiário informado no período.',
            itens: rankingBeneficiarios
              .slice(0, LIMITE_BENEFICIARIOS)
              .map((b) => ({
                rotulo: b.nome,
                valor: b.total,
                texto: plural(b.total, 'doação', 'doações'),
              })),
          },
        ],
      },
      {
        titulo: 'Histórico de doações',
        descricao:
          'Todas as doações feitas no período, em ordem cronológica, com o comprovante anexado a cada registro.',
        tabelas: [
          {
            colunas: ['Data', 'Descrição', 'Beneficiário', 'Comprovante'],
            larguras: [55, '*', 110, 110],
            linhas: cronologicas.map((d) => [
              formatarData(d.dataDoacao),
              d.descricao,
              nomeBeneficiario(d),
              d.documentoNome,
            ]),
            vazio: 'Nenhuma doação realizada no período.',
          },
        ],
      },
    ],
    notas: [
      'Consideram-se as doações com data de realização dentro do período analisado.',
      'As doações recebidas pela ONG estão no Relatório de Doações Recebidas, emitido separadamente.',
      'Registros excluídos do cadastro não são considerados.',
    ],
  };
}
