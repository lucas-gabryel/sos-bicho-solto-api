import type { JwtPayload } from '#src/common/interfaces/jwt-payload.interface';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiProduces,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Perfil } from '@prisma/client';
import { Perfis } from '#src/common/decorators/perfis.decorator';
import { UsuarioAtual } from '#src/common/decorators/usuario-atual.decorator';
import { JwtAuthGuard } from '#src/common/guards/jwt-auth.guard';
import { PerfilGuard } from '#src/common/guards/perfil.guard';
import {
  ArquivoComprovante,
  DoacoesRealizadasService,
  TAMANHO_MAXIMO_COMPROVANTE,
} from './doacoes-realizadas.service';
import { CriarDoacaoRealizadaDto } from './dto/criar-doacao-realizada.dto';
import { DoacaoRealizadaResponseDto } from './dto/doacao-realizada-response.dto';
import { FiltrarDoacoesRealizadasDto } from './dto/filtrar-doacoes-realizadas.dto';

// Doações feitas pela ONG, separadas das doações recebidas (/doacoes).
@ApiTags('doacoes-realizadas')
@ApiBearerAuth()
@Controller('doacoes-realizadas')
@UseGuards(JwtAuthGuard, PerfilGuard)
export class DoacoesRealizadasController {
  constructor(private readonly service: DoacoesRealizadasService) {}

  @Post()
  @Perfis(Perfil.ADMIN, Perfil.PROTETOR)
  @HttpCode(HttpStatus.CREATED)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    // Teto do multer acima do limite (10 MB) para o service responder com a
    // mensagem em português; acima disso o upload é cortado na leitura.
    FileInterceptor('documento', {
      limits: { fileSize: TAMANHO_MAXIMO_COMPROVANTE + 5 * 1024 * 1024 },
    }),
  )
  @ApiResponse({
    status: 201,
    description: 'Doação realizada pela ONG registrada com o comprovante',
    type: DoacaoRealizadaResponseDto,
  })
  registrar(
    @Body() dto: CriarDoacaoRealizadaDto,
    @UploadedFile() documento: ArquivoComprovante | undefined,
    @UsuarioAtual() usuario: JwtPayload,
  ) {
    return this.service.criar(dto, documento, usuario);
  }

  @Get()
  @Perfis(Perfil.ADMIN, Perfil.PROTETOR)
  @ApiResponse({
    status: 200,
    description: 'Listagem paginada das doações feitas pela ONG',
  })
  listar(@Query() query: FiltrarDoacoesRealizadasDto) {
    return this.service.listar(query);
  }

  @Get(':id')
  @Perfis(Perfil.ADMIN, Perfil.PROTETOR)
  @ApiResponse({ status: 200, type: DoacaoRealizadaResponseDto })
  buscarPorId(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Get(':id/documento')
  @Perfis(Perfil.ADMIN, Perfil.PROTETOR)
  @ApiProduces('application/octet-stream')
  @ApiResponse({ status: 200, description: 'Comprovante da doação' })
  async documento(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<StreamableFile> {
    const documento = await this.service.buscarDocumento(id);
    return new StreamableFile(documento.conteudo, {
      type: documento.tipo,
      disposition: `inline; filename*=UTF-8''${encodeURIComponent(documento.nome)}`,
      length: documento.conteudo.length,
    });
  }
}
