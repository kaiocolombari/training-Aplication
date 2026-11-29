using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TreinoAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddSafetyTermsAndExerciseImages : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "DenunciasConversas",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ConversaId = table.Column<Guid>(type: "uuid", nullable: false),
                    DenuncianteUsuarioId = table.Column<Guid>(type: "uuid", nullable: false),
                    Motivo = table.Column<string>(type: "text", nullable: false),
                    Detalhes = table.Column<string>(type: "text", nullable: true),
                    HistoricoJson = table.Column<string>(type: "jsonb", nullable: false),
                    Status = table.Column<string>(type: "text", nullable: false),
                    CriadaEmUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RevisadaPorUsuarioId = table.Column<Guid>(type: "uuid", nullable: true),
                    RevisadaEmUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    ParecerAdmin = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DenunciasConversas", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ImagensExercicios",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ExercicioCatalogoId = table.Column<Guid>(type: "uuid", nullable: false),
                    Titulo = table.Column<string>(type: "text", nullable: false),
                    UrlExterna = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    Ordem = table.Column<int>(type: "integer", nullable: false),
                    Origem = table.Column<string>(type: "text", nullable: false),
                    Licenca = table.Column<string>(type: "text", nullable: false),
                    Fonte = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    Ativo = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ImagensExercicios", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ImagensExercicios_ExerciciosCatalogo_ExercicioCatalogoId",
                        column: x => x.ExercicioCatalogoId,
                        principalTable: "ExerciciosCatalogo",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "TermosAceites",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    UsuarioId = table.Column<Guid>(type: "uuid", nullable: false),
                    TipoUsuario = table.Column<string>(type: "text", nullable: false),
                    Versao = table.Column<string>(type: "text", nullable: false),
                    HashConteudo = table.Column<string>(type: "text", nullable: false),
                    AceitoEmUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    EnderecoIp = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    UserAgent = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TermosAceites", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_DenunciasConversas_ConversaId_DenuncianteUsuarioId",
                table: "DenunciasConversas",
                columns: new[] { "ConversaId", "DenuncianteUsuarioId" });

            migrationBuilder.CreateIndex(
                name: "IX_DenunciasConversas_Status_CriadaEmUtc",
                table: "DenunciasConversas",
                columns: new[] { "Status", "CriadaEmUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_ImagensExercicios_ExercicioCatalogoId_Ordem",
                table: "ImagensExercicios",
                columns: new[] { "ExercicioCatalogoId", "Ordem" });

            migrationBuilder.CreateIndex(
                name: "IX_ImagensExercicios_ExercicioCatalogoId_UrlExterna",
                table: "ImagensExercicios",
                columns: new[] { "ExercicioCatalogoId", "UrlExterna" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_TermosAceites_UsuarioId_TipoUsuario_Versao",
                table: "TermosAceites",
                columns: new[] { "UsuarioId", "TipoUsuario", "Versao" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "DenunciasConversas");

            migrationBuilder.DropTable(
                name: "ImagensExercicios");

            migrationBuilder.DropTable(
                name: "TermosAceites");
        }
    }
}

