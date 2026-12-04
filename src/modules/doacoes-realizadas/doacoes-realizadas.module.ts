import { Module } from '@nestjs/common';
import { PrismaModule } from '#src/database/prisma.module';
import { DoacoesRealizadasController } from './doacoes-realizadas.controller';
import { DoacoesRealizadasService } from './doacoes-realizadas.service';
import { DoacoesRealizadasPrismaRepository } from './repositories/doacoes-realizadas.prisma.repository';
import { DOACOES_REALIZADAS_REPOSITORY } from './repositories/doacoes-realizadas.repository.interface';

@Module({
  imports: [PrismaModule],
  controllers: [DoacoesRealizadasController],
  providers: [
    DoacoesRealizadasService,
    {
      provide: DOACOES_REALIZADAS_REPOSITORY,
      useClass: DoacoesRealizadasPrismaRepository,
    },
  ],
})
export class DoacoesRealizadasModule {}
