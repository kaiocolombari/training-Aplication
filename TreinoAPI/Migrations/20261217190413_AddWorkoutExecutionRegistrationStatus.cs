using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TreinoAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkoutExecutionRegistrationStatus : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "StatusRegistro",
                table: "ExecucoesTreino",
                type: "character varying(32)",
                maxLength: 32,
                nullable: false,
                defaultValue: "registrada");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "StatusRegistro",
                table: "ExecucoesTreino");
        }
    }
}
