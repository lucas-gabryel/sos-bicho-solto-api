import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString } from 'class-validator';
import { PaginacaoDto } from '#src/common/dto/paginacao.dto';

export class FiltrarDoacoesRealizadasDto extends PaginacaoDto {
  @ApiPropertyOptional({
    description: 'Busca textual por descrição ou beneficiário',
  })
  @IsOptional()
  @IsString()
  readonly busca?: string;

  @ApiPropertyOptional({ example: '2026-01-01', description: 'Data inicial' })
  @IsOptional()
  @IsDateString({ strict: true })
  readonly de?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'Data final' })
  @IsOptional()
  @IsDateString({ strict: true })
  readonly ate?: string;
}
