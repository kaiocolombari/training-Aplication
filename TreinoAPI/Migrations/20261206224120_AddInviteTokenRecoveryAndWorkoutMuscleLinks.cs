using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TreinoAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddInviteTokenRecoveryAndWorkoutMuscleLinks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "TokenProtegido",
                table: "ConvitesPersonais",
                type: "text",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "TreinoGruposMusculares",
                columns: table => new
                {
                    TreinoId = table.Column<Guid>(type: "uuid", nullable: false),
                    GrupoMuscularId = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    CriadoEmUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TreinoGruposMusculares", x => new { x.TreinoId, x.GrupoMuscularId });
                    table.ForeignKey(
                        name: "FK_TreinoGruposMusculares_Treinos_TreinoId",
                        column: x => x.TreinoId,
                        principalTable: "Treinos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "TreinoGruposMusculares");

            migrationBuilder.DropColumn(
                name: "TokenProtegido",
                table: "ConvitesPersonais");
        }
    }
}
