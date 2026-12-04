import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const aparar = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// Enviado como multipart/form-data junto com o arquivo `documento`.
export class CriarDoacaoRealizadaDto {
  @ApiProperty({
    example: '20 kg de ração entregues ao abrigo municipal de Arapiraca',
    description: 'O que foi doado pela ONG e em que contexto',
  })
  @Transform(aparar)
  @IsString()
  @IsNotEmpty({ message: 'A descrição da doação é obrigatória.' })
  @MaxLength(2000)
  readonly descricao!: string;

  @ApiPropertyOptional({
    example: 'Abrigo Municipal de Arapiraca',
    description: 'Quem recebeu a doação (pessoa, entidade ou comunidade)',
  })
  @IsOptional()
  @Transform(aparar)
  @IsString()
  @MaxLength(200)
  readonly beneficiario?: string;

  @ApiProperty({
    example: '2026-12-01',
    description: 'Data em que a doação foi feita (YYYY-MM-DD)',
  })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'A data da doação deve estar no formato YYYY-MM-DD.',
  })
  @IsDateString(
    { strict: true },
    { message: 'A data da doação deve ser uma data válida (YYYY-MM-DD).' },
  )
  readonly dataDoacao!: string;
}
