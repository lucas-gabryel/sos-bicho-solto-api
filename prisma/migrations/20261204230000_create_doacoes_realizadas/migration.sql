-- CreateTable
CREATE TABLE "doacoes_realizadas" (
    "id" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "beneficiario" TEXT,
    "data_doacao" DATE NOT NULL,
    "documento_nome" TEXT NOT NULL,
    "documento_tipo" TEXT NOT NULL,
    "documento_tamanho" INTEGER NOT NULL,
    "documento_conteudo" BYTEA NOT NULL,
    "registrado_por_id" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "modificado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "doacoes_realizadas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "doacoes_realizadas_data_doacao_idx" ON "doacoes_realizadas"("data_doacao");

-- AddForeignKey
ALTER TABLE "doacoes_realizadas" ADD CONSTRAINT "doacoes_realizadas_registrado_por_id_fkey" FOREIGN KEY ("registrado_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

