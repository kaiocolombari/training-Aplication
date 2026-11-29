using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TreinoAPI.Migrations
{
    /// <inheritdoc />
    public partial class ExerciseSuggestionsReview : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "SugestoesExercicios",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Nome = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    NomeNormalizado = table.Column<string>(type: "character varying(180)", maxLength: 180, nullable: false),
                    GrupoMuscular = table.Column<string>(type: "text", nullable: true),
                    Equipamento = table.Column<string>(type: "text", nullable: true),
                    Dificuldade = table.Column<string>(type: "text", nullable: true),
                    Descricao = table.Column<string>(type: "text", nullable: true),
                    Instrucoes = table.Column<string>(type: "text", nullable: true),
                    SinonimosJson = table.Column<string>(type: "jsonb", nullable: false),
                    SugeridoPorUsuarioId = table.Column<Guid>(type: "uuid", nullable: false),
                    AvaliadoPorUsuarioId = table.Column<Guid>(type: "uuid", nullable: true),
                    Status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    ObservacaoAvaliacao = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    CriadoEmUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    AvaliadoEmUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SugestoesExercicios", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SugestoesExercicios_Usuarios_AvaliadoPorUsuarioId",
                        column: x => x.AvaliadoPorUsuarioId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_SugestoesExercicios_Usuarios_SugeridoPorUsuarioId",
                        column: x => x.SugeridoPorUsuarioId,
                        principalTable: "Usuarios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SugestoesExercicios_AvaliadoPorUsuarioId",
                table: "SugestoesExercicios",
                column: "AvaliadoPorUsuarioId");

            migrationBuilder.CreateIndex(
                name: "IX_SugestoesExercicios_Status_CriadoEmUtc",
                table: "SugestoesExercicios",
                columns: new[] { "Status", "CriadoEmUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_SugestoesExercicios_SugeridoPorUsuarioId",
                table: "SugestoesExercicios",
                column: "SugeridoPorUsuarioId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SugestoesExercicios");
        }
    }
}
