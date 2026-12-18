using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TreinoAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddExecutionPrescriptionSnapshots : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<double>(
                name: "CargaPrescrita",
                table: "ExecucoesSerie",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RepeticoesPrescritas",
                table: "ExecucoesSerie",
                type: "character varying(32)",
                maxLength: 32,
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "RirPrescrito",
                table: "ExecucoesSerie",
                type: "double precision",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SeriesPrescritas",
                table: "ExecucoesExercicio",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CargaPrescrita",
                table: "ExecucoesSerie");

            migrationBuilder.DropColumn(
                name: "RepeticoesPrescritas",
                table: "ExecucoesSerie");

            migrationBuilder.DropColumn(
                name: "RirPrescrito",
                table: "ExecucoesSerie");

            migrationBuilder.DropColumn(
                name: "SeriesPrescritas",
                table: "ExecucoesExercicio");
        }
    }
}
