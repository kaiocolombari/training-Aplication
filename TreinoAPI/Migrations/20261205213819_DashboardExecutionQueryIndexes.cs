using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TreinoAPI.Migrations
{
    /// <inheritdoc />
    public partial class DashboardExecutionQueryIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_ExecucoesExercicio_ExecucaoTreinoId",
                table: "ExecucoesExercicio");

            migrationBuilder.CreateIndex(
                name: "IX_ExecucoesTreino_TreinoId_Fim",
                table: "ExecucoesTreino",
                columns: new[] { "TreinoId", "Fim" },
                filter: "\"Fim\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_ExecucoesTreino_TreinoId_RevisadaEm_Fim",
                table: "ExecucoesTreino",
                columns: new[] { "TreinoId", "RevisadaEm", "Fim" },
                filter: "\"Fim\" IS NOT NULL AND \"RevisadaEm\" IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_ExecucoesExercicio_ExecucaoTreinoId_StatusDor",
                table: "ExecucoesExercicio",
                columns: new[] { "ExecucaoTreinoId", "StatusDor" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_ExecucoesTreino_TreinoId_Fim",
                table: "ExecucoesTreino");

            migrationBuilder.DropIndex(
                name: "IX_ExecucoesTreino_TreinoId_RevisadaEm_Fim",
                table: "ExecucoesTreino");

            migrationBuilder.DropIndex(
                name: "IX_ExecucoesExercicio_ExecucaoTreinoId_StatusDor",
                table: "ExecucoesExercicio");

            migrationBuilder.CreateIndex(
                name: "IX_ExecucoesExercicio_ExecucaoTreinoId",
                table: "ExecucoesExercicio",
                column: "ExecucaoTreinoId");
        }
    }
}
