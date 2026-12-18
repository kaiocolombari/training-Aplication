using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using TreinoAPI.Data;
using TreinoAPI.DTOs.Execucao;
using TreinoAPI.Model;
using TreinoAPI.Security;

namespace TreinoAPI.Services;

public sealed class ExecucaoTreinoService
{
    private const double EstimuloMaximo = 16.5;
    private readonly AppDbContext _db;

    public ExecucaoTreinoService(AppDbContext db) => _db = db;

    public async Task<ExecucaoTreinoDTO> SalvarAtualAsync(Guid treinoId, AtualizarExecucaoTreinoDTO dto)
    {
        var treino = await _db.Treinos
            .Include(t => t.TreinoExercicios)
            .FirstOrDefaultAsync(t => t.Id == treinoId);

        if (treino is null)
            throw DomainException.NotFound("Treino não encontrado.");
        if (!treino.Ativo)
            throw DomainException.Conflict("Não é possível registrar execução em um treino arquivado.");

        var data = dto.Data ?? DateOnly.FromDateTime(DateTime.UtcNow);
        if (dto.Inicio.HasValue && dto.Fim.HasValue && dto.Inicio > dto.Fim)
            throw DomainException.BadRequest("O início da sessão não pode ser posterior ao término.");
        if (!string.IsNullOrWhiteSpace(dto.TipoTreino) && dto.TipoTreino is not ("strength" or "cardio"))
            throw DomainException.BadRequest("O tipo de treino informado é inválido.");
        var statusRegistro = string.IsNullOrWhiteSpace(dto.StatusRegistro)
            ? "registrada"
            : dto.StatusRegistro.Trim().ToLowerInvariant();
        if (statusRegistro is not ("registrada" or "concluida_sem_registro"))
            throw DomainException.BadRequest("O status de registro da execução é inválido.");
        var possuiSerieReal = dto.Exercicios.SelectMany(e => e.Series)
            .Any(s => s.Repeticoes > 0 || s.Carga > 0);
        var possuiCardioReal = dto.DuracaoRealCardioSegundos is > 0;
        if (statusRegistro == "registrada" && !possuiSerieReal && !possuiCardioReal)
            throw DomainException.BadRequest("Informe ao menos uma série realizada ou a duração real do cardio.");
        if (statusRegistro == "concluida_sem_registro" && (possuiSerieReal || possuiCardioReal))
            throw DomainException.BadRequest("Uma sessão com dados realizados deve ser enviada como registrada.");
        var sessionId = string.IsNullOrWhiteSpace(dto.SessionId) ? null : dto.SessionId.Trim();
        var sessionQuery = _db.ExecucoesTreino
            .Include(e => e.Exercicios)
                .ThenInclude(e => e.Series);
        var session = sessionId is not null
            ? await sessionQuery.FirstOrDefaultAsync(e => e.SessionId == sessionId)
            : await sessionQuery.FirstOrDefaultAsync(e => e.TreinoId == treinoId && e.Data == data && e.SessionId == null);

        if (session is not null && session.TreinoId != treinoId)
            throw DomainException.BadRequest("O identificador da sessão já está vinculado a outro treino.");

        if (session is null)
        {
            session = new ExecucaoTreino
            {
                TreinoId = treinoId,
                SessionId = sessionId,
                Data = data,
                CriadoEm = DateTime.UtcNow,
                AtualizadoEm = DateTime.UtcNow
            };
            _db.ExecucoesTreino.Add(session);
        }
        else
        {
            session.AtualizadoEm = DateTime.UtcNow;
            session.SessionId ??= sessionId;
        }

        session.Inicio = dto.Inicio.HasValue
            ? DateTime.SpecifyKind(dto.Inicio.Value, DateTimeKind.Utc)
            : session.Inicio;
        session.Fim = dto.Fim.HasValue
            ? DateTime.SpecifyKind(dto.Fim.Value, DateTimeKind.Utc)
            : session.Fim;
        session.DuracaoSegundos = dto.DuracaoSegundos ?? session.DuracaoSegundos;
        session.DuracaoEsperadaMinutos = dto.DuracaoEsperadaMinutos ?? session.DuracaoEsperadaMinutos;
        session.TipoTreino = string.IsNullOrWhiteSpace(dto.TipoTreino)
            ? session.TipoTreino
            : dto.TipoTreino.Trim().ToLowerInvariant();
        session.StatusRegistro = statusRegistro;
        session.DuracaoPlanejadaCardioSegundos = dto.DuracaoPlanejadaCardioSegundos;
        session.DuracaoRealCardioSegundos = dto.DuracaoRealCardioSegundos;

        var exercisesById = treino.TreinoExercicios.ToDictionary(e => e.Id);
        var duplicateIds = dto.Exercicios
            .GroupBy(e => e.TreinoExercicioId)
            .Any(g => g.Count() > 1);
        if (duplicateIds)
            throw DomainException.BadRequest("Um exercício não pode aparecer duas vezes na mesma execução.");

        var submittedExerciseIds = dto.Exercicios.Select(e => e.TreinoExercicioId).ToHashSet();
        var removedExercises = session.Exercicios
            .Where(e => !e.TreinoExercicioId.HasValue || !submittedExerciseIds.Contains(e.TreinoExercicioId.Value))
            .ToList();
        _db.ExecucoesExercicio.RemoveRange(removedExercises);

        foreach (var input in dto.Exercicios)
        {
            if (!exercisesById.TryGetValue(input.TreinoExercicioId, out var prescribedExercise))
                throw DomainException.BadRequest("Um dos exercícios informados não pertence a este treino.");
            if (input.VariacaoId.HasValue && !await _db.TreinoExercicioVariacoes.AnyAsync(v =>
                v.Id == input.VariacaoId.Value && v.TreinoExercicioId == prescribedExercise.Id))
                throw DomainException.BadRequest("Uma das variações informadas não pertence ao exercício selecionado.");
            if (input.StatusDor is not null && input.StatusDor is not ("none" or "discomfort" or "pain"))
                throw DomainException.BadRequest("O status de dor informado é inválido.");

            var exercise = session.Exercicios.FirstOrDefault(e =>
                e.TreinoExercicioId == prescribedExercise.Id);
            if (exercise is null)
            {
                exercise = new ExecucaoExercicio
                {
                    TreinoExercicioId = prescribedExercise.Id,
                    Nome = prescribedExercise.Exercicio
                };
                session.Exercicios.Add(exercise);
            }
            else
            {
                _db.ExecucoesSerie.RemoveRange(exercise.Series);
                exercise.Series.Clear();
            }

            exercise.Nome = string.IsNullOrWhiteSpace(input.Nome) ? prescribedExercise.Exercicio : input.Nome.Trim();
            exercise.Musculo = string.IsNullOrWhiteSpace(input.Musculo) ? null : input.Musculo.Trim();
            exercise.Ordem = input.Ordem;
            exercise.SeriesPrescritas = input.SeriesPrescritas;
            exercise.VariacaoId = input.VariacaoId;
            exercise.StatusDor = string.IsNullOrWhiteSpace(input.StatusDor) ? "none" : input.StatusDor.Trim().ToLowerInvariant();
            exercise.Feedback = string.IsNullOrWhiteSpace(input.Feedback) ? null : input.Feedback.Trim();

            exercise.Series = input.Series
                .OrderBy(s => s.Numero)
                .Select(MapearSerie)
                .ToList();

            CalcularResultado(exercise);
        }

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException exception) when (
            sessionId is not null &&
            exception.InnerException is PostgresException postgres &&
            postgres.SqlState == PostgresErrorCodes.UniqueViolation &&
            postgres.ConstraintName == "IX_ExecucoesTreino_SessionId")
        {
            // Two devices may submit the same SessionId at nearly the same time.
            // The unique index chooses one writer; the loser reloads and applies the
            // same idempotent replacement instead of surfacing a duplicate-key error.
            _db.ChangeTracker.Clear();
            if (!await _db.ExecucoesTreino.AsNoTracking().AnyAsync(e => e.SessionId == sessionId))
                throw;
            return await SalvarAtualAsync(treinoId, dto);
        }
        return Mapear(session);
    }

    public async Task<ExecucaoTreinoDTO?> ObterAtualAsync(Guid treinoId, DateOnly? data)
    {
        var date = data ?? DateOnly.FromDateTime(DateTime.UtcNow);
        var session = await _db.ExecucoesTreino
            .AsNoTracking()
            .Include(e => e.Exercicios)
                .ThenInclude(e => e.Series)
            .Where(e => e.TreinoId == treinoId && e.Data == date)
            .OrderByDescending(e => e.AtualizadoEm)
            .FirstOrDefaultAsync();

        return session is null ? null : Mapear(session);
    }

    public async Task<List<ExecucaoTreinoDTO>> ListarAsync(Guid treinoId)
    {
        var sessions = await _db.ExecucoesTreino
            .AsNoTracking()
            .Where(e => e.TreinoId == treinoId)
            .Include(e => e.Exercicios)
                .ThenInclude(e => e.Series)
            .OrderByDescending(e => e.Data)
            .ToListAsync();

        return sessions.Select(Mapear).ToList();
    }

    public async Task<bool> DeletarAsync(Guid id)
    {
        var session = await _db.ExecucoesTreino.FirstOrDefaultAsync(e => e.Id == id);
        if (session is null)
            return false;

        _db.ExecucoesTreino.Remove(session);
        await _db.SaveChangesAsync();
        return true;
    }

    private static ExecucaoSerie MapearSerie(ExecucaoSerieInputDTO dto) => new()
    {
        Numero = dto.Numero,
        Carga = dto.Carga,
        Repeticoes = dto.Repeticoes,
        CargaPrescrita = dto.CargaPrescrita,
        RepeticoesPrescritas = string.IsNullOrWhiteSpace(dto.RepeticoesPrescritas) ? null : dto.RepeticoesPrescritas.Trim(),
        RirPrescrito = dto.RirPrescrito,
        Rir = dto.Rir,
        Descanso = dto.Descanso,
        DescansoPrescrito = dto.DescansoPrescrito,
        Concluida = dto.Concluida,
        UsouPrescricao = dto.UsouPrescricao,
        PrescricaoConfirmada = dto.UsouPrescricao && dto.PrescricaoConfirmada,
        Velocidade = dto.Velocidade,
        Rpe = dto.Rpe,
        ClusterAtivo = dto.ClusterAtivo,
        ClusterBlocosJson = JsonSerializer.Serialize(dto.ClusterBlocos),
        DropSet = dto.DropSet,
        RestPause = dto.RestPause,
        Falha = dto.Falha
    };

    private static void CalcularResultado(ExecucaoExercicio exercise)
    {
        var valid = exercise.Series
            .Where(s => s.Concluida && (!s.UsouPrescricao || s.PrescricaoConfirmada) && s.Repeticoes > 0 && s.Rir.HasValue)
            .ToList();

        exercise.HardSets = valid.Count(s => s.Rir.HasValue && s.Rir.Value <= 3);
        exercise.Tonelagem = exercise.Series
            .Where(s => s.Concluida && (!s.UsouPrescricao || s.PrescricaoConfirmada) && s.Carga > 0 && s.Repeticoes > 0)
            .Sum(s => s.Carga * s.Repeticoes);

        var stimuli = valid.Select(s =>
        {
            var factor = s.Repeticoes <= 5 ? 1.1
                : s.Repeticoes <= 10 ? 1.0
                : s.Repeticoes <= 15 ? 0.9
                : s.Repeticoes <= 20 ? 0.7
                : 0.5;
            return s.Repeticoes * ((5 - s.Rir!.Value) / 5) * factor;
        }).ToList();

        exercise.Estimulo = stimuli.Sum();
        exercise.Intensidade = stimuli.Count == 0
            ? 0
            : Math.Clamp(stimuli.Average() / EstimuloMaximo * 100, 0, 100);
    }

    private static ExecucaoTreinoDTO Mapear(ExecucaoTreino session) => new()
    {
        Id = session.Id,
        SessionId = session.SessionId,
        TreinoId = session.TreinoId,
        Data = session.Data,
        Inicio = session.Inicio,
        Fim = session.Fim,
        DuracaoSegundos = session.DuracaoSegundos,
        DuracaoEsperadaMinutos = session.DuracaoEsperadaMinutos,
        TipoTreino = session.TipoTreino,
        StatusRegistro = session.StatusRegistro,
        DuracaoPlanejadaCardioSegundos = session.DuracaoPlanejadaCardioSegundos,
        DuracaoRealCardioSegundos = session.DuracaoRealCardioSegundos,
        Exercicios = session.Exercicios
            .OrderBy(e => e.Ordem)
            .ThenBy(e => e.Nome)
            .Select(e => new ExecucaoExercicioDTO
            {
                Id = e.Id,
                TreinoExercicioId = e.TreinoExercicioId,
                Nome = e.Nome,
                Musculo = e.Musculo,
                Ordem = e.Ordem,
                SeriesPrescritas = e.SeriesPrescritas,
                VariacaoId = e.VariacaoId,
                StatusDor = e.StatusDor,
                Feedback = e.Feedback,
                HardSets = e.Series.Count(s => s.Concluida && (!s.UsouPrescricao || s.PrescricaoConfirmada) && s.Repeticoes > 0 && s.Rir.HasValue && s.Rir.Value <= 3),
                Intensidade = e.Intensidade,
                Tonelagem = e.Series
                    .Where(s => s.Concluida && (!s.UsouPrescricao || s.PrescricaoConfirmada) && s.Carga > 0 && s.Repeticoes > 0)
                    .Sum(s => s.Carga * s.Repeticoes),
                Estimulo = e.Estimulo,
                Series = e.Series.OrderBy(s => s.Numero).Select(s => new ExecucaoSerieDTO
                {
                    Id = s.Id,
                    Numero = s.Numero,
                    Carga = s.Carga,
                    Repeticoes = s.Repeticoes,
                    CargaPrescrita = s.CargaPrescrita,
                    RepeticoesPrescritas = s.RepeticoesPrescritas,
                    RirPrescrito = s.RirPrescrito,
                    Rir = s.Rir,
                    Descanso = s.Descanso,
                    DescansoPrescrito = s.DescansoPrescrito,
                    Concluida = s.Concluida,
                    UsouPrescricao = s.UsouPrescricao,
                    PrescricaoConfirmada = s.PrescricaoConfirmada,
                    Velocidade = s.Velocidade,
                    Rpe = s.Rpe,
                    ClusterAtivo = s.ClusterAtivo,
                    ClusterBlocos = string.IsNullOrWhiteSpace(s.ClusterBlocosJson)
                        ? []
                        : JsonSerializer.Deserialize<List<int>>(s.ClusterBlocosJson) ?? [],
                    DropSet = s.DropSet,
                    RestPause = s.RestPause,
                    Falha = s.Falha
                }).ToList()
            }).ToList()
    };
}
