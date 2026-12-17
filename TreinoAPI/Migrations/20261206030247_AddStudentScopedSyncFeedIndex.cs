using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TreinoAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddStudentScopedSyncFeedIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_RegistrosAuditoria_RecursoId_CriadoEm_Id",
                table: "RegistrosAuditoria",
                columns: new[] { "RecursoId", "CriadoEm", "Id" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_RegistrosAuditoria_RecursoId_CriadoEm_Id",
                table: "RegistrosAuditoria");
        }
    }
}
