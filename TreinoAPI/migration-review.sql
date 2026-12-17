CREATE TABLE IF NOT EXISTS "__EFMigrationsHistory" (
    "MigrationId" character varying(150) NOT NULL,
    "ProductVersion" character varying(32) NOT NULL,
    CONSTRAINT "PK___EFMigrationsHistory" PRIMARY KEY ("MigrationId")
);

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260830172505_InitialCreate') THEN
    CREATE TABLE "Usuarios" (
        "Id" uuid NOT NULL,
        "Email" text NOT NULL,
        "SenhaHashed" text NOT NULL,
        "Telefone" text,
        "Tipo" text NOT NULL,
        "CriadoEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_Usuarios" PRIMARY KEY ("Id")
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260830172505_InitialCreate') THEN
    CREATE TABLE "Alunos" (
        "Id" uuid NOT NULL,
        "UsuarioId" uuid NOT NULL,
        "NomeCompleto" text NOT NULL,
        "Genero" text,
        "DataNascimento" timestamp with time zone,
        "Etnia" text,
        "Massa" numeric,
        "Estatura" numeric,
        "Femur" numeric,
        "Tibia" numeric,
        "Una" numeric,
        "Umero" numeric,
        "FcRepouso" integer,
        "FcReserva" integer,
        "Glicose" numeric,
        "Triglicerideos" numeric,
        "Ldl" numeric,
        "Hdl" numeric,
        "Sistolica" integer,
        "Diastolica" integer,
        "CriadoEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_Alunos" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_Alunos_Usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260830172505_InitialCreate') THEN
    CREATE TABLE "Personais" (
        "Id" uuid NOT NULL,
        "Nome" text NOT NULL,
        "UsuarioId" uuid NOT NULL,
        CONSTRAINT "PK_Personais" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_Personais_Usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260830172505_InitialCreate') THEN
    CREATE TABLE "PersonalAlunos" (
        "Id" uuid NOT NULL,
        "PersonalId" uuid NOT NULL,
        "AlunoId" uuid NOT NULL,
        "CriadoEm" timestamp with time zone NOT NULL,
        "Ativo" boolean NOT NULL,
        CONSTRAINT "PK_PersonalAlunos" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_PersonalAlunos_Alunos_AlunoId" FOREIGN KEY ("AlunoId") REFERENCES "Alunos" ("Id") ON DELETE CASCADE,
        CONSTRAINT "FK_PersonalAlunos_Personais_PersonalId" FOREIGN KEY ("PersonalId") REFERENCES "Personais" ("Id") ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260830172505_InitialCreate') THEN
    CREATE UNIQUE INDEX "IX_Alunos_UsuarioId" ON "Alunos" ("UsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260830172505_InitialCreate') THEN
    CREATE UNIQUE INDEX "IX_Personais_UsuarioId" ON "Personais" ("UsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260830172505_InitialCreate') THEN
    CREATE INDEX "IX_PersonalAlunos_AlunoId" ON "PersonalAlunos" ("AlunoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260830172505_InitialCreate') THEN
    CREATE UNIQUE INDEX "IX_PersonalAlunos_PersonalId_AlunoId" ON "PersonalAlunos" ("PersonalId", "AlunoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260830172505_InitialCreate') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20260830172505_InitialCreate', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260830180329_AdicionarRelacionamentoAnamnese') THEN
    CREATE TABLE "Anamnese" (
        "Id" uuid NOT NULL,
        "AlunoId" uuid NOT NULL,
        "Tipo" text,
        "Objetivo" text,
        "Observacoes" text,
        "CriadoEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_Anamnese" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_Anamnese_Alunos_AlunoId" FOREIGN KEY ("AlunoId") REFERENCES "Alunos" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260830180329_AdicionarRelacionamentoAnamnese') THEN
    CREATE INDEX "IX_Anamnese_AlunoId" ON "Anamnese" ("AlunoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260830180329_AdicionarRelacionamentoAnamnese') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20260830180329_AdicionarRelacionamentoAnamnese', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831024713_PerimetroseDobras') THEN
    CREATE TABLE "Avaliacoes" (
        "Id" uuid NOT NULL,
        "AlunoId" uuid NOT NULL,
        "Numero" integer NOT NULL,
        "Peso" double precision,
        "Altura" double precision,
        "PerceltualGordura" double precision,
        "RealizadaEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_Avaliacoes" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_Avaliacoes_Alunos_AlunoId" FOREIGN KEY ("AlunoId") REFERENCES "Alunos" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831024713_PerimetroseDobras') THEN
    CREATE TABLE "DobrasCutaneas" (
        "Id" uuid NOT NULL,
        "AvaliacaoId" uuid NOT NULL,
        "Medida" integer NOT NULL,
        "Triceps" double precision,
        "Subescapular" double precision,
        "Biceps" double precision,
        "Iliaca" double precision,
        "Supraespinhal" double precision,
        "Abdominal" double precision,
        "CoxaMedia" double precision,
        "Panturrilha" double precision,
        CONSTRAINT "PK_DobrasCutaneas" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_DobrasCutaneas_Avaliacoes_AvaliacaoId" FOREIGN KEY ("AvaliacaoId") REFERENCES "Avaliacoes" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831024713_PerimetroseDobras') THEN
    CREATE TABLE "Perimetros" (
        "Id" uuid NOT NULL,
        "AvaliacaoId" uuid NOT NULL,
        "Braco_D" double precision,
        "Braco_E" double precision,
        "Antebraco_D" double precision,
        "Antebraco_E" double precision,
        "Torax" double precision,
        "Cintura" double precision,
        "Abdomen" double precision,
        "Quadril" double precision,
        "Coxa_Sup_D" double precision,
        "Coxa_Sup_E" double precision,
        "Coxa_Med_D" double precision,
        "Coxa_Med_E" double precision,
        "Panturrilha_D" double precision,
        "Panturrilha_E" double precision,
        CONSTRAINT "PK_Perimetros" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_Perimetros_Avaliacoes_AvaliacaoId" FOREIGN KEY ("AvaliacaoId") REFERENCES "Avaliacoes" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831024713_PerimetroseDobras') THEN
    CREATE INDEX "IX_Avaliacoes_AlunoId" ON "Avaliacoes" ("AlunoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831024713_PerimetroseDobras') THEN
    CREATE INDEX "IX_DobrasCutaneas_AvaliacaoId" ON "DobrasCutaneas" ("AvaliacaoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831024713_PerimetroseDobras') THEN
    CREATE UNIQUE INDEX "IX_Perimetros_AvaliacaoId" ON "Perimetros" ("AvaliacaoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831024713_PerimetroseDobras') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20260831024713_PerimetroseDobras', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE TABLE "GruposMusculares" (
        "Id" uuid NOT NULL,
        "Nome" text,
        CONSTRAINT "PK_GruposMusculares" PRIMARY KEY ("Id")
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE TABLE "Periodizacoes" (
        "Id" uuid NOT NULL,
        "AlunoId" uuid NOT NULL,
        "Nome" text,
        "DataInicio" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_Periodizacoes" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_Periodizacoes_Alunos_AlunoId" FOREIGN KEY ("AlunoId") REFERENCES "Alunos" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE TABLE "TestesCarga" (
        "Id" uuid NOT NULL,
        "AlunoId" uuid NOT NULL,
        "Numero" integer NOT NULL,
        "RealizadaEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_TestesCarga" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_TestesCarga_Alunos_AlunoId" FOREIGN KEY ("AlunoId") REFERENCES "Alunos" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE TABLE "Treinos" (
        "Id" uuid NOT NULL,
        "AlunoId" uuid NOT NULL,
        "Nome" text NOT NULL,
        "CriadoEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_Treinos" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_Treinos_Alunos_AlunoId" FOREIGN KEY ("AlunoId") REFERENCES "Alunos" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE TABLE "PeriodizacaoSemanas" (
        "Id" uuid NOT NULL,
        "PeriodizacaoId" uuid NOT NULL,
        "Numero" integer NOT NULL,
        CONSTRAINT "PK_PeriodizacaoSemanas" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_PeriodizacaoSemanas_Periodizacoes_PeriodizacaoId" FOREIGN KEY ("PeriodizacaoId") REFERENCES "Periodizacoes" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE TABLE "CargasExercicios" (
        "Id" uuid NOT NULL,
        "TesteCargaId" uuid NOT NULL,
        "Exercicio" text NOT NULL,
        "Carga" double precision,
        "Repeticoes" double precision,
        CONSTRAINT "PK_CargasExercicios" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_CargasExercicios_TestesCarga_TesteCargaId" FOREIGN KEY ("TesteCargaId") REFERENCES "TestesCarga" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE TABLE "TreinosExercicios" (
        "Id" uuid NOT NULL,
        "TreinoId" uuid NOT NULL,
        "Exercicio" text NOT NULL,
        "Ordem" integer NOT NULL,
        "Series" integer,
        "Repeticoes" integer,
        "Intervalo" integer,
        "Carga" double precision,
        "RiRMax" integer,
        "Observacoes" text,
        CONSTRAINT "PK_TreinosExercicios" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_TreinosExercicios_Treinos_TreinoId" FOREIGN KEY ("TreinoId") REFERENCES "Treinos" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE TABLE "PeriodizacaoDias" (
        "Id" uuid NOT NULL,
        "SemanaId" uuid NOT NULL,
        "Data" timestamp with time zone NOT NULL,
        "DiaSemana" integer NOT NULL,
        CONSTRAINT "PK_PeriodizacaoDias" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_PeriodizacaoDias_PeriodizacaoSemanas_SemanaId" FOREIGN KEY ("SemanaId") REFERENCES "PeriodizacaoSemanas" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE TABLE "VolumesSemanais" (
        "Id" uuid NOT NULL,
        "PeriodizacaoSemanaId" uuid NOT NULL,
        "GrupoMuscularId" uuid NOT NULL,
        "Series" integer,
        CONSTRAINT "PK_VolumesSemanais" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_VolumesSemanais_GruposMusculares_GrupoMuscularId" FOREIGN KEY ("GrupoMuscularId") REFERENCES "GruposMusculares" ("Id") ON DELETE CASCADE,
        CONSTRAINT "FK_VolumesSemanais_PeriodizacaoSemanas_PeriodizacaoSemanaId" FOREIGN KEY ("PeriodizacaoSemanaId") REFERENCES "PeriodizacaoSemanas" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE INDEX "IX_CargasExercicios_TesteCargaId" ON "CargasExercicios" ("TesteCargaId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE INDEX "IX_PeriodizacaoDias_SemanaId" ON "PeriodizacaoDias" ("SemanaId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE INDEX "IX_PeriodizacaoSemanas_PeriodizacaoId" ON "PeriodizacaoSemanas" ("PeriodizacaoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE INDEX "IX_Periodizacoes_AlunoId" ON "Periodizacoes" ("AlunoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE INDEX "IX_TestesCarga_AlunoId" ON "TestesCarga" ("AlunoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE INDEX "IX_Treinos_AlunoId" ON "Treinos" ("AlunoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE INDEX "IX_TreinosExercicios_TreinoId" ON "TreinosExercicios" ("TreinoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE INDEX "IX_VolumesSemanais_GrupoMuscularId" ON "VolumesSemanais" ("GrupoMuscularId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    CREATE INDEX "IX_VolumesSemanais_PeriodizacaoSemanaId" ON "VolumesSemanais" ("PeriodizacaoSemanaId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831160644_ModelosCompletos') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20260831160644_ModelosCompletos', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185155_AdicionarAdminTipoUsuario') THEN
    ALTER TABLE "Alunos" DROP CONSTRAINT "FK_Alunos_Usuarios_UsuarioId";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185155_AdicionarAdminTipoUsuario') THEN
    ALTER TABLE "Personais" DROP CONSTRAINT "FK_Personais_Usuarios_UsuarioId";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185155_AdicionarAdminTipoUsuario') THEN
    ALTER TABLE "Usuarios" DROP CONSTRAINT "PK_Usuarios";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185155_AdicionarAdminTipoUsuario') THEN
    ALTER TABLE "Usuarios" RENAME TO usuarios;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185155_AdicionarAdminTipoUsuario') THEN
    ALTER TABLE usuarios RENAME COLUMN "Tipo" TO tipo;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185155_AdicionarAdminTipoUsuario') THEN
    ALTER TABLE usuarios ADD CONSTRAINT "PK_usuarios" PRIMARY KEY ("Id");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185155_AdicionarAdminTipoUsuario') THEN
    ALTER TABLE usuarios ADD CONSTRAINT usuario_tipo_check CHECK (tipo IN ('PERSONAL', 'ALUNO', 'ADMIN'));
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185155_AdicionarAdminTipoUsuario') THEN
    ALTER TABLE "Alunos" ADD CONSTRAINT "FK_Alunos_usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES usuarios ("Id") ON DELETE CASCADE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185155_AdicionarAdminTipoUsuario') THEN
    ALTER TABLE "Personais" ADD CONSTRAINT "FK_Personais_usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES usuarios ("Id") ON DELETE CASCADE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185155_AdicionarAdminTipoUsuario') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20260831185155_AdicionarAdminTipoUsuario', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185650_CorrigirNomeTabelaUsuarios') THEN
    ALTER TABLE "Alunos" DROP CONSTRAINT "FK_Alunos_usuarios_UsuarioId";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185650_CorrigirNomeTabelaUsuarios') THEN
    ALTER TABLE "Personais" DROP CONSTRAINT "FK_Personais_usuarios_UsuarioId";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185650_CorrigirNomeTabelaUsuarios') THEN
    ALTER TABLE usuarios DROP CONSTRAINT "PK_usuarios";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185650_CorrigirNomeTabelaUsuarios') THEN
    ALTER TABLE usuarios DROP CONSTRAINT usuario_tipo_check;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185650_CorrigirNomeTabelaUsuarios') THEN
    ALTER TABLE usuarios RENAME TO "Usuarios";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185650_CorrigirNomeTabelaUsuarios') THEN
    ALTER TABLE "Usuarios" RENAME COLUMN tipo TO "Tipo";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185650_CorrigirNomeTabelaUsuarios') THEN
    ALTER TABLE "Usuarios" ADD CONSTRAINT "PK_Usuarios" PRIMARY KEY ("Id");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185650_CorrigirNomeTabelaUsuarios') THEN
    ALTER TABLE "Usuarios" ADD CONSTRAINT usuario_tipo_check CHECK ("Tipo" IN ('PERSONAL', 'ALUNO', 'ADMIN'));
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185650_CorrigirNomeTabelaUsuarios') THEN
    ALTER TABLE "Alunos" ADD CONSTRAINT "FK_Alunos_Usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE CASCADE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185650_CorrigirNomeTabelaUsuarios') THEN
    ALTER TABLE "Personais" ADD CONSTRAINT "FK_Personais_Usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE CASCADE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260831185650_CorrigirNomeTabelaUsuarios') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20260831185650_CorrigirNomeTabelaUsuarios', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260903041842_AlterarPersonal') THEN
    ALTER TABLE "Alunos" ALTER COLUMN "DataNascimento" TYPE date;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260903041842_AlterarPersonal') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20260903041842_AlterarPersonal', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260907161857_TreinoDiaAdicionado') THEN
    ALTER TABLE "TreinosExercicios" RENAME COLUMN "RiRMax" TO "RiRMAX";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260907161857_TreinoDiaAdicionado') THEN
    ALTER TABLE "TreinosExercicios" ALTER COLUMN "Ordem" DROP NOT NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260907161857_TreinoDiaAdicionado') THEN
    CREATE TABLE "DiaTreinos" (
        "Id" uuid NOT NULL,
        "DiaId" uuid NOT NULL,
        "TreinoId" uuid NOT NULL,
        "Ordem" integer NOT NULL,
        CONSTRAINT "PK_DiaTreinos" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_DiaTreinos_PeriodizacaoDias_DiaId" FOREIGN KEY ("DiaId") REFERENCES "PeriodizacaoDias" ("Id") ON DELETE CASCADE,
        CONSTRAINT "FK_DiaTreinos_Treinos_TreinoId" FOREIGN KEY ("TreinoId") REFERENCES "Treinos" ("Id") ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260907161857_TreinoDiaAdicionado') THEN
    CREATE INDEX "IX_DiaTreinos_DiaId" ON "DiaTreinos" ("DiaId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260907161857_TreinoDiaAdicionado') THEN
    CREATE INDEX "IX_DiaTreinos_TreinoId" ON "DiaTreinos" ("TreinoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260907161857_TreinoDiaAdicionado') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20260907161857_TreinoDiaAdicionado', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260907181656_VolumeSemanal') THEN
    DROP INDEX "IX_VolumesSemanais_PeriodizacaoSemanaId";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260907181656_VolumeSemanal') THEN
    CREATE UNIQUE INDEX "IX_VolumesSemanais_PeriodizacaoSemanaId_GrupoMuscularId" ON "VolumesSemanais" ("PeriodizacaoSemanaId", "GrupoMuscularId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20260907181656_VolumeSemanal') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20260907181656_VolumeSemanal', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261029184122_AtualizarVolumeESuportarVariacoes') THEN
    ALTER TABLE "VolumesSemanais" RENAME COLUMN "Series" TO "SeriesDiretas";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261029184122_AtualizarVolumeESuportarVariacoes') THEN
    ALTER TABLE "VolumesSemanais" ADD "SeriesLivres" integer;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261029184122_AtualizarVolumeESuportarVariacoes') THEN
    CREATE TABLE "TreinoExercicioVariacoes" (
        "Id" uuid NOT NULL,
        "TreinoExercicioId" uuid NOT NULL,
        "Exercicio" text NOT NULL,
        "Ordem" integer,
        "Series" integer,
        "Repeticoes" integer,
        "Intervalo" integer,
        "Carga" double precision,
        "RiRMAX" integer,
        "Observacoes" text,
        CONSTRAINT "PK_TreinoExercicioVariacoes" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_TreinoExercicioVariacoes_TreinosExercicios_TreinoExercicioId" FOREIGN KEY ("TreinoExercicioId") REFERENCES "TreinosExercicios" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261029184122_AtualizarVolumeESuportarVariacoes') THEN
    CREATE INDEX "IX_TreinoExercicioVariacoes_TreinoExercicioId" ON "TreinoExercicioVariacoes" ("TreinoExercicioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261029184122_AtualizarVolumeESuportarVariacoes') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261029184122_AtualizarVolumeESuportarVariacoes', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    ALTER TABLE "Avaliacoes" ADD "Idade" integer;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    CREATE TABLE "ExecucoesTreino" (
        "Id" uuid NOT NULL,
        "TreinoId" uuid NOT NULL,
        "Data" date NOT NULL,
        "CriadoEm" timestamp with time zone NOT NULL,
        "AtualizadoEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_ExecucoesTreino" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_ExecucoesTreino_Treinos_TreinoId" FOREIGN KEY ("TreinoId") REFERENCES "Treinos" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    CREATE TABLE "RefreshTokens" (
        "Id" uuid NOT NULL,
        "UsuarioId" uuid NOT NULL,
        "TokenHash" text NOT NULL,
        "CriadoEm" timestamp with time zone NOT NULL,
        "ExpiraEm" timestamp with time zone NOT NULL,
        "RevogadoEm" timestamp with time zone,
        "SubstituidoPorHash" text,
        CONSTRAINT "PK_RefreshTokens" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_RefreshTokens_Usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    CREATE TABLE "ExecucoesExercicio" (
        "Id" uuid NOT NULL,
        "ExecucaoTreinoId" uuid NOT NULL,
        "TreinoExercicioId" uuid,
        "Nome" text NOT NULL,
        "HardSets" integer NOT NULL,
        "Intensidade" double precision NOT NULL,
        "Tonelagem" double precision NOT NULL,
        "Estimulo" double precision NOT NULL,
        CONSTRAINT "PK_ExecucoesExercicio" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_ExecucoesExercicio_ExecucoesTreino_ExecucaoTreinoId" FOREIGN KEY ("ExecucaoTreinoId") REFERENCES "ExecucoesTreino" ("Id") ON DELETE CASCADE,
        CONSTRAINT "FK_ExecucoesExercicio_TreinosExercicios_TreinoExercicioId" FOREIGN KEY ("TreinoExercicioId") REFERENCES "TreinosExercicios" ("Id") ON DELETE SET NULL
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    CREATE TABLE "ExecucoesSerie" (
        "Id" uuid NOT NULL,
        "ExecucaoExercicioId" uuid NOT NULL,
        "Numero" integer NOT NULL,
        "Carga" double precision NOT NULL,
        "Repeticoes" double precision NOT NULL,
        "Rir" double precision,
        "Descanso" integer,
        "Velocidade" double precision,
        "Rpe" double precision,
        "ClusterAtivo" boolean NOT NULL,
        "ClusterBlocosJson" text,
        "DropSet" boolean NOT NULL,
        "RestPause" boolean NOT NULL,
        "Falha" boolean NOT NULL,
        CONSTRAINT "PK_ExecucoesSerie" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_ExecucoesSerie_ExecucoesExercicio_ExecucaoExercicioId" FOREIGN KEY ("ExecucaoExercicioId") REFERENCES "ExecucoesExercicio" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    CREATE UNIQUE INDEX "IX_Usuarios_Email" ON "Usuarios" ("Email");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    CREATE UNIQUE INDEX "IX_GruposMusculares_Nome" ON "GruposMusculares" ("Nome");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    CREATE INDEX "IX_ExecucoesExercicio_ExecucaoTreinoId" ON "ExecucoesExercicio" ("ExecucaoTreinoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    CREATE INDEX "IX_ExecucoesExercicio_TreinoExercicioId" ON "ExecucoesExercicio" ("TreinoExercicioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    CREATE INDEX "IX_ExecucoesSerie_ExecucaoExercicioId" ON "ExecucoesSerie" ("ExecucaoExercicioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    CREATE UNIQUE INDEX "IX_ExecucoesTreino_TreinoId_Data" ON "ExecucoesTreino" ("TreinoId", "Data");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    CREATE UNIQUE INDEX "IX_RefreshTokens_TokenHash" ON "RefreshTokens" ("TokenHash");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    CREATE INDEX "IX_RefreshTokens_UsuarioId" ON "RefreshTokens" ("UsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261115203916_MvpAuthenticationAndExecution') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261115203916_MvpAuthenticationAndExecution', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116030252_ArchiveDeletedTrainingPlans') THEN
    ALTER TABLE "Treinos" ADD "Ativo" boolean NOT NULL DEFAULT TRUE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116030252_ArchiveDeletedTrainingPlans') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261116030252_ArchiveDeletedTrainingPlans', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    ALTER TABLE "Avaliacoes" ADD "Ativo" boolean NOT NULL DEFAULT TRUE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    ALTER TABLE "Avaliacoes" ADD "AtualizadaEm" timestamp with time zone;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    ALTER TABLE "Avaliacoes" ADD "AtualizadaPorUsuarioId" uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    ALTER TABLE "Avaliacoes" ADD "CriadaEm" timestamp with time zone NOT NULL DEFAULT (CURRENT_TIMESTAMP);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    ALTER TABLE "Avaliacoes" ADD "CriadaPorUsuarioId" uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    ALTER TABLE "Avaliacoes" ADD "Objetivo" text;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    ALTER TABLE "Avaliacoes" ADD "Observacoes" text;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN

                    UPDATE "Avaliacoes" AS a
                    SET "Objetivo" = COALESCE(a."Objetivo", (
                            SELECT n."Objetivo"
                            FROM "Anamnese" AS n
                            WHERE n."AlunoId" = a."AlunoId"
                              AND ((a."Numero" = 1 AND lower(n."Tipo") LIKE '%inicial%')
                                OR (a."Numero" = 2 AND lower(n."Tipo") LIKE '%reavali%'))
                            ORDER BY n."CriadoEm" DESC
                            LIMIT 1)),
                        "Observacoes" = COALESCE(a."Observacoes", (
                            SELECT n."Observacoes"
                            FROM "Anamnese" AS n
                            WHERE n."AlunoId" = a."AlunoId"
                              AND ((a."Numero" = 1 AND lower(n."Tipo") LIKE '%inicial%')
                                OR (a."Numero" = 2 AND lower(n."Tipo") LIKE '%reavali%'))
                            ORDER BY n."CriadoEm" DESC
                            LIMIT 1))
                    WHERE a."Numero" IN (1, 2);
                
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    CREATE TABLE "AvaliacoesHistorico" (
        "Id" uuid NOT NULL,
        "AvaliacaoId" uuid NOT NULL,
        "UsuarioId" uuid,
        "UsuarioEmail" character varying(256) NOT NULL,
        "UsuarioTipo" character varying(30) NOT NULL,
        "Acao" character varying(30) NOT NULL,
        "CriadoEm" timestamp with time zone NOT NULL DEFAULT (CURRENT_TIMESTAMP),
        "Resumo" character varying(500) NOT NULL,
        "DadosJson" text,
        CONSTRAINT "PK_AvaliacoesHistorico" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_AvaliacoesHistorico_Avaliacoes_AvaliacaoId" FOREIGN KEY ("AvaliacaoId") REFERENCES "Avaliacoes" ("Id") ON DELETE CASCADE,
        CONSTRAINT "FK_AvaliacoesHistorico_Usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE SET NULL
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    CREATE INDEX "IX_Avaliacoes_AtualizadaPorUsuarioId" ON "Avaliacoes" ("AtualizadaPorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    CREATE INDEX "IX_Avaliacoes_CriadaPorUsuarioId" ON "Avaliacoes" ("CriadaPorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    CREATE INDEX "IX_AvaliacoesHistorico_AvaliacaoId_CriadoEm" ON "AvaliacoesHistorico" ("AvaliacaoId", "CriadoEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    CREATE INDEX "IX_AvaliacoesHistorico_UsuarioId" ON "AvaliacoesHistorico" ("UsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    ALTER TABLE "Avaliacoes" ADD CONSTRAINT "FK_Avaliacoes_Usuarios_AtualizadaPorUsuarioId" FOREIGN KEY ("AtualizadaPorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE SET NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    ALTER TABLE "Avaliacoes" ADD CONSTRAINT "FK_Avaliacoes_Usuarios_CriadaPorUsuarioId" FOREIGN KEY ("CriadaPorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE SET NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116035548_DynamicAssessmentsAndAudit') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261116035548_DynamicAssessmentsAndAudit', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116131138_StudentOnboardingWorkflow') THEN
    ALTER TABLE "Alunos" ADD "StatusCadastro" text NOT NULL DEFAULT 'APROVADO';
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116131138_StudentOnboardingWorkflow') THEN
    CREATE TABLE "SolicitacoesCadastro" (
        "Id" uuid NOT NULL,
        "AlunoId" uuid NOT NULL,
        "RespostasJson" jsonb NOT NULL,
        "EnviadaEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_SolicitacoesCadastro" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_SolicitacoesCadastro_Alunos_AlunoId" FOREIGN KEY ("AlunoId") REFERENCES "Alunos" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116131138_StudentOnboardingWorkflow') THEN
    CREATE UNIQUE INDEX "IX_SolicitacoesCadastro_AlunoId" ON "SolicitacoesCadastro" ("AlunoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116131138_StudentOnboardingWorkflow') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261116131138_StudentOnboardingWorkflow', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116140201_TeamCommunicationCenter') THEN
    CREATE TABLE "AvisosGlobais" (
        "Id" uuid NOT NULL,
        "AutorId" uuid NOT NULL,
        "Titulo" text NOT NULL,
        "Conteudo" text NOT NULL,
        "PublicadoEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_AvisosGlobais" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_AvisosGlobais_Usuarios_AutorId" FOREIGN KEY ("AutorId") REFERENCES "Usuarios" ("Id") ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116140201_TeamCommunicationCenter') THEN
    CREATE TABLE "ConversasEquipe" (
        "Id" uuid NOT NULL,
        "UsuarioAId" uuid NOT NULL,
        "UsuarioBId" uuid NOT NULL,
        "CriadaEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_ConversasEquipe" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_ConversasEquipe_Usuarios_UsuarioAId" FOREIGN KEY ("UsuarioAId") REFERENCES "Usuarios" ("Id") ON DELETE RESTRICT,
        CONSTRAINT "FK_ConversasEquipe_Usuarios_UsuarioBId" FOREIGN KEY ("UsuarioBId") REFERENCES "Usuarios" ("Id") ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116140201_TeamCommunicationCenter') THEN
    CREATE TABLE "NotificacoesUsuarios" (
        "Id" uuid NOT NULL,
        "UsuarioId" uuid NOT NULL,
        "Titulo" text NOT NULL,
        "Mensagem" text NOT NULL,
        "Tipo" text NOT NULL,
        "ReferenciaId" uuid,
        "CriadaEm" timestamp with time zone NOT NULL,
        "LidaEm" timestamp with time zone,
        CONSTRAINT "PK_NotificacoesUsuarios" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_NotificacoesUsuarios_Usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116140201_TeamCommunicationCenter') THEN
    CREATE TABLE "MensagensEquipe" (
        "Id" uuid NOT NULL,
        "ConversaId" uuid NOT NULL,
        "RemetenteId" uuid NOT NULL,
        "Conteudo" text NOT NULL,
        "EnviadaEm" timestamp with time zone NOT NULL,
        "LidaEm" timestamp with time zone,
        CONSTRAINT "PK_MensagensEquipe" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_MensagensEquipe_ConversasEquipe_ConversaId" FOREIGN KEY ("ConversaId") REFERENCES "ConversasEquipe" ("Id") ON DELETE CASCADE,
        CONSTRAINT "FK_MensagensEquipe_Usuarios_RemetenteId" FOREIGN KEY ("RemetenteId") REFERENCES "Usuarios" ("Id") ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116140201_TeamCommunicationCenter') THEN
    CREATE INDEX "IX_AvisosGlobais_AutorId" ON "AvisosGlobais" ("AutorId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116140201_TeamCommunicationCenter') THEN
    CREATE UNIQUE INDEX "IX_ConversasEquipe_UsuarioAId_UsuarioBId" ON "ConversasEquipe" ("UsuarioAId", "UsuarioBId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116140201_TeamCommunicationCenter') THEN
    CREATE INDEX "IX_ConversasEquipe_UsuarioBId" ON "ConversasEquipe" ("UsuarioBId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116140201_TeamCommunicationCenter') THEN
    CREATE INDEX "IX_MensagensEquipe_ConversaId_EnviadaEm" ON "MensagensEquipe" ("ConversaId", "EnviadaEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116140201_TeamCommunicationCenter') THEN
    CREATE INDEX "IX_MensagensEquipe_RemetenteId" ON "MensagensEquipe" ("RemetenteId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116140201_TeamCommunicationCenter') THEN
    CREATE INDEX "IX_NotificacoesUsuarios_UsuarioId_LidaEm_CriadaEm" ON "NotificacoesUsuarios" ("UsuarioId", "LidaEm", "CriadaEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116140201_TeamCommunicationCenter') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261116140201_TeamCommunicationCenter', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116151816_AdminAuditAndReporting') THEN
    CREATE TABLE "RegistrosAuditoria" (
        "Id" uuid NOT NULL,
        "UsuarioId" uuid,
        "UsuarioEmail" character varying(256) NOT NULL,
        "UsuarioTipo" character varying(30) NOT NULL,
        "Acao" character varying(30) NOT NULL,
        "MetodoHttp" character varying(10) NOT NULL,
        "Rota" character varying(300) NOT NULL,
        "RecursoId" character varying(36),
        "Resumo" character varying(500) NOT NULL,
        "StatusCode" integer NOT NULL,
        "Resultado" character varying(20) NOT NULL,
        "EnderecoIp" character varying(64),
        "UserAgent" character varying(500),
        "CriadoEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_RegistrosAuditoria" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_RegistrosAuditoria_Usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE SET NULL
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116151816_AdminAuditAndReporting') THEN
    CREATE INDEX "IX_RegistrosAuditoria_CriadoEm" ON "RegistrosAuditoria" ("CriadoEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116151816_AdminAuditAndReporting') THEN
    CREATE INDEX "IX_RegistrosAuditoria_UsuarioId_CriadoEm" ON "RegistrosAuditoria" ("UsuarioId", "CriadoEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116151816_AdminAuditAndReporting') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261116151816_AdminAuditAndReporting', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116171842_TeamFileCenter') THEN
    CREATE TABLE "ArquivosEquipe" (
        "Id" uuid NOT NULL,
        "Nome" character varying(120) NOT NULL,
        "Descricao" character varying(2000) NOT NULL,
        "PrazoRetencao" character varying(10) NOT NULL,
        "CriadoPorUsuarioId" uuid NOT NULL,
        "CriadoEm" timestamp with time zone NOT NULL,
        "ExpiraEm" timestamp with time zone NOT NULL,
        "AvisoExpiracaoEnviadoEm" timestamp with time zone,
        CONSTRAINT "PK_ArquivosEquipe" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_ArquivosEquipe_Usuarios_CriadoPorUsuarioId" FOREIGN KEY ("CriadoPorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116171842_TeamFileCenter') THEN
    CREATE TABLE "ArquivosEquipeAnexos" (
        "Id" uuid NOT NULL,
        "ArquivoEquipeId" uuid NOT NULL,
        "NomeOriginal" character varying(255) NOT NULL,
        "NomeArmazenado" character varying(32) NOT NULL,
        "TipoConteudo" character varying(255) NOT NULL,
        "TamanhoBytes" bigint NOT NULL,
        "EnviadoEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_ArquivosEquipeAnexos" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_ArquivosEquipeAnexos_ArquivosEquipe_ArquivoEquipeId" FOREIGN KEY ("ArquivoEquipeId") REFERENCES "ArquivosEquipe" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116171842_TeamFileCenter') THEN
    CREATE INDEX "IX_ArquivosEquipe_CriadoPorUsuarioId" ON "ArquivosEquipe" ("CriadoPorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116171842_TeamFileCenter') THEN
    CREATE INDEX "IX_ArquivosEquipe_ExpiraEm" ON "ArquivosEquipe" ("ExpiraEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116171842_TeamFileCenter') THEN
    CREATE INDEX "IX_ArquivosEquipeAnexos_ArquivoEquipeId_EnviadoEm" ON "ArquivosEquipeAnexos" ("ArquivoEquipeId", "EnviadoEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116171842_TeamFileCenter') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261116171842_TeamFileCenter', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE TABLE "ConfiguracoesAcompanhamento" (
        "Id" uuid NOT NULL,
        "PersonalId" uuid NOT NULL,
        "IntervaloReavaliacaoDias" integer NOT NULL,
        "IntervaloRevisaoTreinoDias" integer NOT NULL,
        "AntecedenciaSugestaoDias" integer NOT NULL,
        "AtualizadaEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_ConfiguracoesAcompanhamento" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_ConfiguracoesAcompanhamento_Personais_PersonalId" FOREIGN KEY ("PersonalId") REFERENCES "Personais" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE TABLE "FeedbacksAlunos" (
        "Id" uuid NOT NULL,
        "AlunoId" uuid NOT NULL,
        "PersonalId" uuid,
        "Categoria" character varying(30) NOT NULL,
        "Nota" integer NOT NULL,
        "Comentario" character varying(2000) NOT NULL,
        "Status" character varying(20) NOT NULL,
        "RespostaEquipe" character varying(2000),
        "CriadoEm" timestamp with time zone NOT NULL,
        "AtualizadoEm" timestamp with time zone,
        CONSTRAINT "PK_FeedbacksAlunos" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_FeedbacksAlunos_Alunos_AlunoId" FOREIGN KEY ("AlunoId") REFERENCES "Alunos" ("Id") ON DELETE CASCADE,
        CONSTRAINT "FK_FeedbacksAlunos_Personais_PersonalId" FOREIGN KEY ("PersonalId") REFERENCES "Personais" ("Id") ON DELETE SET NULL
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE TABLE "RegistrosManutencao" (
        "Id" uuid NOT NULL,
        "CriadoPorUsuarioId" uuid NOT NULL,
        "ResponsavelUsuarioId" uuid,
        "Titulo" character varying(140) NOT NULL,
        "Descricao" character varying(3000) NOT NULL,
        "Categoria" character varying(30) NOT NULL,
        "Prioridade" character varying(20) NOT NULL,
        "Status" character varying(20) NOT NULL,
        "Resolucao" character varying(3000),
        "CriadoEm" timestamp with time zone NOT NULL,
        "AtualizadoEm" timestamp with time zone NOT NULL,
        "ResolvidoEm" timestamp with time zone,
        CONSTRAINT "PK_RegistrosManutencao" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_RegistrosManutencao_Usuarios_CriadoPorUsuarioId" FOREIGN KEY ("CriadoPorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE RESTRICT,
        CONSTRAINT "FK_RegistrosManutencao_Usuarios_ResponsavelUsuarioId" FOREIGN KEY ("ResponsavelUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE SET NULL
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE TABLE "TarefasPersonais" (
        "Id" uuid NOT NULL,
        "PersonalId" uuid NOT NULL,
        "AlunoId" uuid,
        "CriadoPorUsuarioId" uuid NOT NULL,
        "Titulo" character varying(140) NOT NULL,
        "Descricao" character varying(3000) NOT NULL,
        "DicaContexto" character varying(1500),
        "Categoria" character varying(30) NOT NULL,
        "Prioridade" character varying(20) NOT NULL,
        "Status" character varying(20) NOT NULL,
        "DataLimite" timestamp with time zone,
        "CriadaEm" timestamp with time zone NOT NULL,
        "AtualizadaEm" timestamp with time zone NOT NULL,
        "ConcluidaEm" timestamp with time zone,
        CONSTRAINT "PK_TarefasPersonais" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_TarefasPersonais_Alunos_AlunoId" FOREIGN KEY ("AlunoId") REFERENCES "Alunos" ("Id") ON DELETE SET NULL,
        CONSTRAINT "FK_TarefasPersonais_Personais_PersonalId" FOREIGN KEY ("PersonalId") REFERENCES "Personais" ("Id") ON DELETE RESTRICT,
        CONSTRAINT "FK_TarefasPersonais_Usuarios_CriadoPorUsuarioId" FOREIGN KEY ("CriadoPorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE UNIQUE INDEX "IX_ConfiguracoesAcompanhamento_PersonalId" ON "ConfiguracoesAcompanhamento" ("PersonalId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE INDEX "IX_FeedbacksAlunos_AlunoId_CriadoEm" ON "FeedbacksAlunos" ("AlunoId", "CriadoEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE INDEX "IX_FeedbacksAlunos_PersonalId_CriadoEm" ON "FeedbacksAlunos" ("PersonalId", "CriadoEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE INDEX "IX_RegistrosManutencao_CriadoPorUsuarioId" ON "RegistrosManutencao" ("CriadoPorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE INDEX "IX_RegistrosManutencao_ResponsavelUsuarioId" ON "RegistrosManutencao" ("ResponsavelUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE INDEX "IX_RegistrosManutencao_Status_CriadoEm" ON "RegistrosManutencao" ("Status", "CriadoEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE INDEX "IX_TarefasPersonais_AlunoId" ON "TarefasPersonais" ("AlunoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE INDEX "IX_TarefasPersonais_CriadoPorUsuarioId" ON "TarefasPersonais" ("CriadoPorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    CREATE INDEX "IX_TarefasPersonais_PersonalId_Status_DataLimite" ON "TarefasPersonais" ("PersonalId", "Status", "DataLimite");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116185335_AdminExtrasFeedbackTasksMaintenance') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261116185335_AdminExtrasFeedbackTasksMaintenance', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116205101_SoftDeleteUsuario') THEN
    ALTER TABLE "Usuarios" ADD "Ativo" boolean NOT NULL DEFAULT TRUE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116205101_SoftDeleteUsuario') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261116205101_SoftDeleteUsuario', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116212012_StudentTrainingVolumeTracking') THEN
    CREATE TABLE "TreinoVolumeCiclos" (
        "Id" uuid NOT NULL,
        "AlunoId" uuid NOT NULL,
        "TreinoId" uuid NOT NULL,
        "TreinoNomeSnapshot" character varying(140) NOT NULL,
        "ReferenciaSeries" integer NOT NULL,
        "DataInicio" date NOT NULL,
        "ExerciciosSnapshotJson" jsonb NOT NULL,
        "CriadoEm" timestamp with time zone NOT NULL,
        "CriadoPorUsuarioId" uuid,
        "EncerradoEm" timestamp with time zone,
        CONSTRAINT "PK_TreinoVolumeCiclos" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_TreinoVolumeCiclos_Alunos_AlunoId" FOREIGN KEY ("AlunoId") REFERENCES "Alunos" ("Id") ON DELETE RESTRICT,
        CONSTRAINT "FK_TreinoVolumeCiclos_Treinos_TreinoId" FOREIGN KEY ("TreinoId") REFERENCES "Treinos" ("Id") ON DELETE RESTRICT,
        CONSTRAINT "FK_TreinoVolumeCiclos_Usuarios_CriadoPorUsuarioId" FOREIGN KEY ("CriadoPorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE SET NULL
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116212012_StudentTrainingVolumeTracking') THEN
    CREATE TABLE "TreinoVolumeRegistrosMensais" (
        "Id" uuid NOT NULL,
        "CicloId" uuid NOT NULL,
        "MesCiclo" integer NOT NULL,
        "SeriesInformadas" integer NOT NULL,
        "Observacao" character varying(500),
        "RegistradoEm" timestamp with time zone NOT NULL,
        "RegistradoPorUsuarioId" uuid,
        CONSTRAINT "PK_TreinoVolumeRegistrosMensais" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_TreinoVolumeRegistrosMensais_TreinoVolumeCiclos_CicloId" FOREIGN KEY ("CicloId") REFERENCES "TreinoVolumeCiclos" ("Id") ON DELETE CASCADE,
        CONSTRAINT "FK_TreinoVolumeRegistrosMensais_Usuarios_RegistradoPorUsuarioId" FOREIGN KEY ("RegistradoPorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE SET NULL
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116212012_StudentTrainingVolumeTracking') THEN
    CREATE INDEX "IX_TreinoVolumeCiclos_AlunoId" ON "TreinoVolumeCiclos" ("AlunoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116212012_StudentTrainingVolumeTracking') THEN
    CREATE INDEX "IX_TreinoVolumeCiclos_CriadoPorUsuarioId" ON "TreinoVolumeCiclos" ("CriadoPorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116212012_StudentTrainingVolumeTracking') THEN
    CREATE UNIQUE INDEX "IX_TreinoVolumeCiclos_TreinoId" ON "TreinoVolumeCiclos" ("TreinoId") WHERE "EncerradoEm" IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116212012_StudentTrainingVolumeTracking') THEN
    CREATE UNIQUE INDEX "IX_TreinoVolumeRegistrosMensais_CicloId_MesCiclo" ON "TreinoVolumeRegistrosMensais" ("CicloId", "MesCiclo");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116212012_StudentTrainingVolumeTracking') THEN
    CREATE INDEX "IX_TreinoVolumeRegistrosMensais_RegistradoPorUsuarioId" ON "TreinoVolumeRegistrosMensais" ("RegistradoPorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261116212012_StudentTrainingVolumeTracking') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261116212012_StudentTrainingVolumeTracking', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261117080000_StatisticalAnalysisSnapshots') THEN
    ALTER TABLE "ConfiguracoesAcompanhamento" ADD "ControleAvancadoHabilitado" boolean NOT NULL DEFAULT FALSE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261117080000_StatisticalAnalysisSnapshots') THEN
    CREATE TABLE "AnalisesEstatisticas" (
        "Id" uuid NOT NULL,
        "AlunoId" uuid NOT NULL,
        "GeradoPorUsuarioId" uuid,
        "FerramentaId" character varying(60) NOT NULL,
        "NomeFerramenta" character varying(120) NOT NULL,
        "PeriodoInicio" date,
        "PeriodoFim" date,
        "ParametrosJson" jsonb NOT NULL,
        "ResultadoJson" jsonb NOT NULL,
        "Resumo" character varying(1000) NOT NULL,
        "QuantidadeRegistros" integer NOT NULL,
        "GeradoEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_AnalisesEstatisticas" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_AnalisesEstatisticas_Alunos_AlunoId" FOREIGN KEY ("AlunoId") REFERENCES "Alunos" ("Id") ON DELETE RESTRICT,
        CONSTRAINT "FK_AnalisesEstatisticas_Usuarios_GeradoPorUsuarioId" FOREIGN KEY ("GeradoPorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE SET NULL
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261117080000_StatisticalAnalysisSnapshots') THEN
    CREATE INDEX "IX_AnalisesEstatisticas_AlunoId_GeradoEm" ON "AnalisesEstatisticas" ("AlunoId", "GeradoEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261117080000_StatisticalAnalysisSnapshots') THEN
    CREATE INDEX "IX_AnalisesEstatisticas_GeradoPorUsuarioId" ON "AnalisesEstatisticas" ("GeradoPorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261117080000_StatisticalAnalysisSnapshots') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261117080000_StatisticalAnalysisSnapshots', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesTreino" ADD "DuracaoEsperadaMinutos" integer;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesTreino" ADD "DuracaoPlanejadaCardioSegundos" integer;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesTreino" ADD "DuracaoRealCardioSegundos" integer;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesTreino" ADD "DuracaoSegundos" integer;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesTreino" ADD "Fim" timestamp with time zone;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesTreino" ADD "Inicio" timestamp with time zone;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesTreino" ADD "TipoTreino" character varying(20) NOT NULL DEFAULT 'strength';
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesSerie" ADD "Concluida" boolean NOT NULL DEFAULT FALSE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesSerie" ADD "DescansoPrescrito" integer;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesSerie" ADD "UsouPrescricao" boolean NOT NULL DEFAULT FALSE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesExercicio" ADD "Feedback" character varying(2000);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesExercicio" ADD "Musculo" character varying(100);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesExercicio" ADD "Ordem" integer NOT NULL DEFAULT 0;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesExercicio" ADD "StatusDor" character varying(20) NOT NULL DEFAULT 'none';
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    ALTER TABLE "ExecucoesExercicio" ADD "VariacaoId" uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119043806_MobileWorkoutSessionMetrics') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261119043806_MobileWorkoutSessionMetrics', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119045625_MobileWorkoutSessionIdempotency') THEN
    DROP INDEX "IX_ExecucoesTreino_TreinoId_Data";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119045625_MobileWorkoutSessionIdempotency') THEN
    ALTER TABLE "ExecucoesTreino" ADD "SessionId" character varying(100);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119045625_MobileWorkoutSessionIdempotency') THEN
    CREATE UNIQUE INDEX "IX_ExecucoesTreino_SessionId" ON "ExecucoesTreino" ("SessionId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119045625_MobileWorkoutSessionIdempotency') THEN
    CREATE INDEX "IX_ExecucoesTreino_TreinoId_Data" ON "ExecucoesTreino" ("TreinoId", "Data");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119045625_MobileWorkoutSessionIdempotency') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261119045625_MobileWorkoutSessionIdempotency', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119052348_AssessmentScheduling') THEN
    CREATE TABLE "SolicitacoesAvaliacoes" (
        "Id" uuid NOT NULL,
        "AlunoId" uuid NOT NULL,
        "SolicitanteUsuarioId" uuid NOT NULL,
        "Origem" character varying(20) NOT NULL,
        "DataDesejada" date NOT NULL,
        "DataAgendada" date,
        "Motivo" character varying(1000),
        "DescricaoAgendamento" character varying(1000),
        "Status" character varying(20) NOT NULL,
        "Urgente" boolean NOT NULL,
        "EnviadaEm" timestamp with time zone,
        "CriadaEm" timestamp with time zone NOT NULL,
        "AnalisadaEm" timestamp with time zone,
        "AnalisadaPorUsuarioId" uuid,
        CONSTRAINT "PK_SolicitacoesAvaliacoes" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_SolicitacoesAvaliacoes_Alunos_AlunoId" FOREIGN KEY ("AlunoId") REFERENCES "Alunos" ("Id") ON DELETE CASCADE,
        CONSTRAINT "FK_SolicitacoesAvaliacoes_Usuarios_AnalisadaPorUsuarioId" FOREIGN KEY ("AnalisadaPorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE SET NULL,
        CONSTRAINT "FK_SolicitacoesAvaliacoes_Usuarios_SolicitanteUsuarioId" FOREIGN KEY ("SolicitanteUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119052348_AssessmentScheduling') THEN
    CREATE INDEX "IX_SolicitacoesAvaliacoes_AlunoId_DataAgendada" ON "SolicitacoesAvaliacoes" ("AlunoId", "DataAgendada");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119052348_AssessmentScheduling') THEN
    CREATE INDEX "IX_SolicitacoesAvaliacoes_AlunoId_Status_Urgente_DataDesejada" ON "SolicitacoesAvaliacoes" ("AlunoId", "Status", "Urgente", "DataDesejada");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119052348_AssessmentScheduling') THEN
    CREATE INDEX "IX_SolicitacoesAvaliacoes_AnalisadaPorUsuarioId" ON "SolicitacoesAvaliacoes" ("AnalisadaPorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119052348_AssessmentScheduling') THEN
    CREATE INDEX "IX_SolicitacoesAvaliacoes_SolicitanteUsuarioId" ON "SolicitacoesAvaliacoes" ("SolicitanteUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261119052348_AssessmentScheduling') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261119052348_AssessmentScheduling', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124152711_ChatRealtimeAndTemporaryConversations') THEN
    ALTER TABLE "MensagensEquipe" ADD "EntregueEm" timestamp with time zone;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124152711_ChatRealtimeAndTemporaryConversations') THEN
    ALTER TABLE "ConversasEquipe" ADD "EhTemporaria" boolean NOT NULL DEFAULT FALSE;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124152711_ChatRealtimeAndTemporaryConversations') THEN
    ALTER TABLE "ConversasEquipe" ADD "ExpiraEm" timestamp with time zone;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124152711_ChatRealtimeAndTemporaryConversations') THEN
    ALTER TABLE "ConversasEquipe" ADD "UltimaAtividadeEm" timestamp with time zone;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124152711_ChatRealtimeAndTemporaryConversations') THEN

                    UPDATE "ConversasEquipe" AS conversa
                    SET "UltimaAtividadeEm" = COALESCE((
                            SELECT MAX(mensagem."EnviadaEm") FROM "MensagensEquipe" AS mensagem
                            WHERE mensagem."ConversaId" = conversa."Id"
                        ), conversa."CriadaEm"),
                        "EhTemporaria" = (usuario_a."Tipo" = 'ALUNO' AND usuario_b."Tipo" = 'PERSONAL')
                            OR (usuario_a."Tipo" = 'PERSONAL' AND usuario_b."Tipo" = 'ALUNO'),
                        "ExpiraEm" = CASE
                            WHEN (usuario_a."Tipo" = 'ALUNO' AND usuario_b."Tipo" = 'PERSONAL')
                              OR (usuario_a."Tipo" = 'PERSONAL' AND usuario_b."Tipo" = 'ALUNO')
                            THEN COALESCE((
                                SELECT MAX(mensagem."EnviadaEm") FROM "MensagensEquipe" AS mensagem
                                WHERE mensagem."ConversaId" = conversa."Id"
                            ), conversa."CriadaEm") + INTERVAL '48 hours'
                            ELSE NULL
                        END
                    FROM "Usuarios" AS usuario_a, "Usuarios" AS usuario_b
                    WHERE usuario_a."Id" = conversa."UsuarioAId"
                      AND usuario_b."Id" = conversa."UsuarioBId";
                
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124152711_ChatRealtimeAndTemporaryConversations') THEN
    CREATE INDEX "IX_ConversasEquipe_ExpiraEm" ON "ConversasEquipe" ("ExpiraEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124152711_ChatRealtimeAndTemporaryConversations') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261124152711_ChatRealtimeAndTemporaryConversations', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124152936_ChatMessageAttachments') THEN
    CREATE TABLE "MensagensAnexos" (
        "Id" uuid NOT NULL,
        "MensagemId" uuid NOT NULL,
        "NomeOriginal" character varying(255) NOT NULL,
        "NomeArmazenado" character varying(32) NOT NULL,
        "TipoConteudo" character varying(100) NOT NULL,
        "TamanhoBytes" bigint NOT NULL,
        "VerificadoEm" timestamp with time zone NOT NULL,
        "VerificadoPor" character varying(100) NOT NULL,
        CONSTRAINT "PK_MensagensAnexos" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_MensagensAnexos_MensagensEquipe_MensagemId" FOREIGN KEY ("MensagemId") REFERENCES "MensagensEquipe" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124152936_ChatMessageAttachments') THEN
    CREATE INDEX "IX_MensagensAnexos_MensagemId" ON "MensagensAnexos" ("MensagemId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124152936_ChatMessageAttachments') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261124152936_ChatMessageAttachments', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124153204_ChatPushTokens') THEN
    CREATE TABLE "TokensPushUsuarios" (
        "Id" uuid NOT NULL,
        "UsuarioId" uuid NOT NULL,
        "Token" character varying(255) NOT NULL,
        "Plataforma" character varying(20) NOT NULL,
        "AtualizadoEm" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_TokensPushUsuarios" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_TokensPushUsuarios_Usuarios_UsuarioId" FOREIGN KEY ("UsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124153204_ChatPushTokens') THEN
    CREATE UNIQUE INDEX "IX_TokensPushUsuarios_Token" ON "TokensPushUsuarios" ("Token");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124153204_ChatPushTokens') THEN
    CREATE INDEX "IX_TokensPushUsuarios_UsuarioId" ON "TokensPushUsuarios" ("UsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261124153204_ChatPushTokens') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261124153204_ChatPushTokens', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126202903_PersonalExecutionReview') THEN
    ALTER TABLE "ExecucoesTreino" ADD "RevisadaEm" timestamp with time zone;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126202903_PersonalExecutionReview') THEN
    ALTER TABLE "ExecucoesTreino" ADD "RevisadaPorUsuarioId" uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126202903_PersonalExecutionReview') THEN
    UPDATE "ExecucoesTreino" SET "RevisadaEm" = "Fim" WHERE "Fim" IS NOT NULL
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126202903_PersonalExecutionReview') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261126202903_PersonalExecutionReview', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    ALTER TABLE "SolicitacoesCadastro" ADD "AnalisadaEm" timestamp with time zone;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    ALTER TABLE "SolicitacoesCadastro" ADD "AvaliadorUsuarioId" uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    ALTER TABLE "SolicitacoesCadastro" ADD "ObservacaoAnalise" character varying(1000);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    ALTER TABLE "SolicitacoesCadastro" ADD "StatusAnalise" character varying(30) NOT NULL DEFAULT 'AGUARDANDO_ANALISE';
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    ALTER TABLE "Alunos" ADD "ConvidadoPorPersonalId" uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    ALTER TABLE "Alunos" ADD "ConvitePersonalId" uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    CREATE TABLE "ConvitesPersonais" (
        "Id" uuid NOT NULL,
        "PersonalId" uuid NOT NULL,
        "CriadoPorUsuarioId" uuid NOT NULL,
        "TokenHash" character varying(64) NOT NULL,
        "Apelido" character varying(80),
        "CriadoEm" timestamp with time zone NOT NULL,
        "ExpiraEm" timestamp with time zone NOT NULL,
        "RevogadoEm" timestamp with time zone,
        "Utilizacoes" integer NOT NULL,
        CONSTRAINT "PK_ConvitesPersonais" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_ConvitesPersonais_Personais_PersonalId" FOREIGN KEY ("PersonalId") REFERENCES "Personais" ("Id") ON DELETE RESTRICT,
        CONSTRAINT "FK_ConvitesPersonais_Usuarios_CriadoPorUsuarioId" FOREIGN KEY ("CriadoPorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    UPDATE "Alunos" AS a
    SET "ConvidadoPorPersonalId" = (
        SELECT MIN(pa."PersonalId"::text)::uuid
        FROM "PersonalAlunos" AS pa
        WHERE pa."AlunoId" = a."Id" AND pa."Ativo" = TRUE
        HAVING COUNT(DISTINCT pa."PersonalId") = 1
    )
    WHERE EXISTS (
        SELECT 1
        FROM "PersonalAlunos" AS pa
        WHERE pa."AlunoId" = a."Id" AND pa."Ativo" = TRUE
        GROUP BY pa."AlunoId"
        HAVING COUNT(DISTINCT pa."PersonalId") = 1
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    CREATE INDEX "IX_SolicitacoesCadastro_AvaliadorUsuarioId" ON "SolicitacoesCadastro" ("AvaliadorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    CREATE INDEX "IX_Alunos_ConvidadoPorPersonalId" ON "Alunos" ("ConvidadoPorPersonalId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    CREATE INDEX "IX_Alunos_ConvitePersonalId" ON "Alunos" ("ConvitePersonalId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    CREATE INDEX "IX_ConvitesPersonais_CriadoPorUsuarioId" ON "ConvitesPersonais" ("CriadoPorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    CREATE INDEX "IX_ConvitesPersonais_PersonalId_CriadoEm" ON "ConvitesPersonais" ("PersonalId", "CriadoEm");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    CREATE UNIQUE INDEX "IX_ConvitesPersonais_TokenHash" ON "ConvitesPersonais" ("TokenHash");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    ALTER TABLE "Alunos" ADD CONSTRAINT "FK_Alunos_ConvitesPersonais_ConvitePersonalId" FOREIGN KEY ("ConvitePersonalId") REFERENCES "ConvitesPersonais" ("Id") ON DELETE SET NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    ALTER TABLE "Alunos" ADD CONSTRAINT "FK_Alunos_Personais_ConvidadoPorPersonalId" FOREIGN KEY ("ConvidadoPorPersonalId") REFERENCES "Personais" ("Id") ON DELETE SET NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    ALTER TABLE "SolicitacoesCadastro" ADD CONSTRAINT "FK_SolicitacoesCadastro_Usuarios_AvaliadorUsuarioId" FOREIGN KEY ("AvaliadorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE SET NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126234708_TeamInvitationsAndReviewHistory') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261126234708_TeamInvitationsAndReviewHistory', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126235704_SharedTeamTasks') THEN
    ALTER TABLE "TarefasPersonais" ALTER COLUMN "PersonalId" DROP NOT NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261126235704_SharedTeamTasks') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261126235704_SharedTeamTasks', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261127174913_ExerciseCatalogAndVideos') THEN
    ALTER TABLE "TreinosExercicios" ADD "ExercicioCatalogoId" uuid;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261127174913_ExerciseCatalogAndVideos') THEN
    CREATE TABLE "ExerciciosCatalogo" (
        "Id" uuid NOT NULL,
        "Nome" character varying(160) NOT NULL,
        "NomeNormalizado" character varying(180) NOT NULL,
        "GrupoMuscular" character varying(100),
        "Equipamento" character varying(160),
        "Dificuldade" character varying(40),
        "Descricao" text,
        "Instrucoes" text,
        "CodigoFonte" character varying(180),
        "FonteDados" character varying(160),
        "LicencaDados" character varying(40),
        "Ativo" boolean NOT NULL,
        "CriadoEmUtc" timestamp with time zone NOT NULL,
        "AtualizadoEmUtc" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_ExerciciosCatalogo" PRIMARY KEY ("Id")
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261127174913_ExerciseCatalogAndVideos') THEN
    CREATE TABLE "ExerciciosSinonimos" (
        "Id" uuid NOT NULL,
        "ExercicioCatalogoId" uuid NOT NULL,
        "Nome" character varying(160) NOT NULL,
        "NomeNormalizado" character varying(180) NOT NULL,
        "Origem" character varying(30) NOT NULL,
        CONSTRAINT "PK_ExerciciosSinonimos" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_ExerciciosSinonimos_ExerciciosCatalogo_ExercicioCatalogoId" FOREIGN KEY ("ExercicioCatalogoId") REFERENCES "ExerciciosCatalogo" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261127174913_ExerciseCatalogAndVideos') THEN
    CREATE TABLE "VideosExercicios" (
        "Id" uuid NOT NULL,
        "ExercicioCatalogoId" uuid NOT NULL,
        "Titulo" character varying(180) NOT NULL,
        "UrlExterna" character varying(2048),
        "ChaveArmazenamento" character varying(32),
        "TipoConteudo" character varying(100) NOT NULL,
        "Origem" character varying(30) NOT NULL,
        "Licenca" character varying(80) NOT NULL,
        "Fonte" character varying(500),
        "DuracaoSegundos" double precision,
        "Principal" boolean NOT NULL,
        "Ativo" boolean NOT NULL,
        "CriadoEmUtc" timestamp with time zone NOT NULL,
        CONSTRAINT "PK_VideosExercicios" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_VideosExercicios_ExerciciosCatalogo_ExercicioCatalogoId" FOREIGN KEY ("ExercicioCatalogoId") REFERENCES "ExerciciosCatalogo" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261127174913_ExerciseCatalogAndVideos') THEN
    CREATE INDEX "IX_TreinosExercicios_ExercicioCatalogoId" ON "TreinosExercicios" ("ExercicioCatalogoId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261127174913_ExerciseCatalogAndVideos') THEN
    CREATE UNIQUE INDEX "IX_ExerciciosCatalogo_CodigoFonte" ON "ExerciciosCatalogo" ("CodigoFonte") WHERE "CodigoFonte" IS NOT NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261127174913_ExerciseCatalogAndVideos') THEN
    CREATE INDEX "IX_ExerciciosCatalogo_NomeNormalizado" ON "ExerciciosCatalogo" ("NomeNormalizado");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261127174913_ExerciseCatalogAndVideos') THEN
    CREATE UNIQUE INDEX "IX_ExerciciosSinonimos_ExercicioCatalogoId_NomeNormalizado" ON "ExerciciosSinonimos" ("ExercicioCatalogoId", "NomeNormalizado");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261127174913_ExerciseCatalogAndVideos') THEN
    CREATE INDEX "IX_VideosExercicios_ExercicioCatalogoId_Ativo_Principal" ON "VideosExercicios" ("ExercicioCatalogoId", "Ativo", "Principal");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261127174913_ExerciseCatalogAndVideos') THEN
    ALTER TABLE "TreinosExercicios" ADD CONSTRAINT "FK_TreinosExercicios_ExerciciosCatalogo_ExercicioCatalogoId" FOREIGN KEY ("ExercicioCatalogoId") REFERENCES "ExerciciosCatalogo" ("Id") ON DELETE SET NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261127174913_ExerciseCatalogAndVideos') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261127174913_ExerciseCatalogAndVideos', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128053057_ExerciseSuggestionsReview') THEN
    CREATE TABLE "SugestoesExercicios" (
        "Id" uuid NOT NULL,
        "Nome" character varying(160) NOT NULL,
        "NomeNormalizado" character varying(180) NOT NULL,
        "GrupoMuscular" text,
        "Equipamento" text,
        "Dificuldade" text,
        "Descricao" text,
        "Instrucoes" text,
        "SinonimosJson" jsonb NOT NULL,
        "SugeridoPorUsuarioId" uuid NOT NULL,
        "AvaliadoPorUsuarioId" uuid,
        "Status" character varying(20) NOT NULL,
        "ObservacaoAvaliacao" character varying(1000),
        "CriadoEmUtc" timestamp with time zone NOT NULL,
        "AvaliadoEmUtc" timestamp with time zone,
        CONSTRAINT "PK_SugestoesExercicios" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_SugestoesExercicios_Usuarios_AvaliadoPorUsuarioId" FOREIGN KEY ("AvaliadoPorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE SET NULL,
        CONSTRAINT "FK_SugestoesExercicios_Usuarios_SugeridoPorUsuarioId" FOREIGN KEY ("SugeridoPorUsuarioId") REFERENCES "Usuarios" ("Id") ON DELETE RESTRICT
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128053057_ExerciseSuggestionsReview') THEN
    CREATE INDEX "IX_SugestoesExercicios_AvaliadoPorUsuarioId" ON "SugestoesExercicios" ("AvaliadoPorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128053057_ExerciseSuggestionsReview') THEN
    CREATE INDEX "IX_SugestoesExercicios_Status_CriadoEmUtc" ON "SugestoesExercicios" ("Status", "CriadoEmUtc");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128053057_ExerciseSuggestionsReview') THEN
    CREATE INDEX "IX_SugestoesExercicios_SugeridoPorUsuarioId" ON "SugestoesExercicios" ("SugeridoPorUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128053057_ExerciseSuggestionsReview') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261128053057_ExerciseSuggestionsReview', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128053707_PersonalTaskChecklistProgress') THEN
    ALTER TABLE "TarefasPersonais" ADD "ChecklistJson" jsonb NOT NULL DEFAULT ('[]'::jsonb);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128053707_PersonalTaskChecklistProgress') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261128053707_PersonalTaskChecklistProgress', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128155526_AddSafetyTermsAndExerciseImages') THEN
    CREATE TABLE "DenunciasConversas" (
        "Id" uuid NOT NULL,
        "ConversaId" uuid NOT NULL,
        "DenuncianteUsuarioId" uuid NOT NULL,
        "Motivo" text NOT NULL,
        "Detalhes" text,
        "HistoricoJson" jsonb NOT NULL,
        "Status" text NOT NULL,
        "CriadaEmUtc" timestamp with time zone NOT NULL,
        "RevisadaPorUsuarioId" uuid,
        "RevisadaEmUtc" timestamp with time zone,
        "ParecerAdmin" text,
        CONSTRAINT "PK_DenunciasConversas" PRIMARY KEY ("Id")
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128155526_AddSafetyTermsAndExerciseImages') THEN
    CREATE TABLE "ImagensExercicios" (
        "Id" uuid NOT NULL,
        "ExercicioCatalogoId" uuid NOT NULL,
        "Titulo" text NOT NULL,
        "UrlExterna" character varying(1000) NOT NULL,
        "Ordem" integer NOT NULL,
        "Origem" text NOT NULL,
        "Licenca" text NOT NULL,
        "Fonte" character varying(500),
        "Ativo" boolean NOT NULL,
        CONSTRAINT "PK_ImagensExercicios" PRIMARY KEY ("Id"),
        CONSTRAINT "FK_ImagensExercicios_ExerciciosCatalogo_ExercicioCatalogoId" FOREIGN KEY ("ExercicioCatalogoId") REFERENCES "ExerciciosCatalogo" ("Id") ON DELETE CASCADE
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128155526_AddSafetyTermsAndExerciseImages') THEN
    CREATE TABLE "TermosAceites" (
        "Id" uuid NOT NULL,
        "UsuarioId" uuid NOT NULL,
        "TipoUsuario" text NOT NULL,
        "Versao" text NOT NULL,
        "HashConteudo" text NOT NULL,
        "AceitoEmUtc" timestamp with time zone NOT NULL,
        "EnderecoIp" character varying(64),
        "UserAgent" character varying(500),
        CONSTRAINT "PK_TermosAceites" PRIMARY KEY ("Id")
    );
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128155526_AddSafetyTermsAndExerciseImages') THEN
    CREATE INDEX "IX_DenunciasConversas_ConversaId_DenuncianteUsuarioId" ON "DenunciasConversas" ("ConversaId", "DenuncianteUsuarioId");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128155526_AddSafetyTermsAndExerciseImages') THEN
    CREATE INDEX "IX_DenunciasConversas_Status_CriadaEmUtc" ON "DenunciasConversas" ("Status", "CriadaEmUtc");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128155526_AddSafetyTermsAndExerciseImages') THEN
    CREATE INDEX "IX_ImagensExercicios_ExercicioCatalogoId_Ordem" ON "ImagensExercicios" ("ExercicioCatalogoId", "Ordem");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128155526_AddSafetyTermsAndExerciseImages') THEN
    CREATE UNIQUE INDEX "IX_ImagensExercicios_ExercicioCatalogoId_UrlExterna" ON "ImagensExercicios" ("ExercicioCatalogoId", "UrlExterna");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128155526_AddSafetyTermsAndExerciseImages') THEN
    CREATE UNIQUE INDEX "IX_TermosAceites_UsuarioId_TipoUsuario_Versao" ON "TermosAceites" ("UsuarioId", "TipoUsuario", "Versao");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128155526_AddSafetyTermsAndExerciseImages') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261128155526_AddSafetyTermsAndExerciseImages', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128160203_AddExerciseImageStepDescription') THEN
    ALTER TABLE "ImagensExercicios" ADD "DescricaoEtapa" character varying(2000);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128160203_AddExerciseImageStepDescription') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261128160203_AddExerciseImageStepDescription', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128185258_AddExerciseCatalogSteps') THEN
    ALTER TABLE "ExerciciosCatalogo" ADD "Etapas" jsonb NOT NULL DEFAULT ('[]'::jsonb);
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261128185258_AddExerciseCatalogSteps') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261128185258_AddExerciseCatalogSteps', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261205213819_DashboardExecutionQueryIndexes') THEN
    DROP INDEX "IX_ExecucoesExercicio_ExecucaoTreinoId";
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261205213819_DashboardExecutionQueryIndexes') THEN
    CREATE INDEX "IX_ExecucoesTreino_TreinoId_Fim" ON "ExecucoesTreino" ("TreinoId", "Fim") WHERE "Fim" IS NOT NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261205213819_DashboardExecutionQueryIndexes') THEN
    CREATE INDEX "IX_ExecucoesTreino_TreinoId_RevisadaEm_Fim" ON "ExecucoesTreino" ("TreinoId", "RevisadaEm", "Fim") WHERE "Fim" IS NOT NULL AND "RevisadaEm" IS NULL;
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261205213819_DashboardExecutionQueryIndexes') THEN
    CREATE INDEX "IX_ExecucoesExercicio_ExecucaoTreinoId_StatusDor" ON "ExecucoesExercicio" ("ExecucaoTreinoId", "StatusDor");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261205213819_DashboardExecutionQueryIndexes') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261205213819_DashboardExecutionQueryIndexes', '10.0.11');
    END IF;
END $EF$;
COMMIT;

START TRANSACTION;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261206030247_AddStudentScopedSyncFeedIndex') THEN
    CREATE INDEX "IX_RegistrosAuditoria_RecursoId_CriadoEm_Id" ON "RegistrosAuditoria" ("RecursoId", "CriadoEm", "Id");
    END IF;
END $EF$;

DO $EF$
BEGIN
    IF NOT EXISTS(SELECT 1 FROM "__EFMigrationsHistory" WHERE "MigrationId" = '20261206030247_AddStudentScopedSyncFeedIndex') THEN
    INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
    VALUES ('20261206030247_AddStudentScopedSyncFeedIndex', '10.0.11');
    END IF;
END $EF$;
COMMIT;

