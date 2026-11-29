using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using TreinoAPI.Data;
using TreinoAPI.Model;
using TreinoAPI.Services;

namespace TreinoAPI.Security;

public static class ExercicioCatalogoSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        var db = services.GetRequiredService<AppDbContext>();
        var environment = services.GetRequiredService<IWebHostEnvironment>();
        var logger = services.GetRequiredService<ILoggerFactory>().CreateLogger("ExercicioCatalogoSeeder");
        var seedPath = Path.Combine(environment.ContentRootPath, "SeedData", "ExerciseCatalog", "exercise-catalog-seed.json");
        if (!File.Exists(seedPath))
            seedPath = Path.Combine(AppContext.BaseDirectory, "SeedData", "ExerciseCatalog", "exercise-catalog-seed.json");
        if (!File.Exists(seedPath))
            throw new FileNotFoundException("O arquivo de importação do catálogo de exercícios não foi publicado.", seedPath);

        var json = await File.ReadAllTextAsync(seedPath);
        var seed = JsonSerializer.Deserialize<SeedRoot>(json, new JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true
        }) ?? throw new InvalidOperationException("O arquivo de importação do catálogo está vazio ou inválido.");

        var existingByCode = await db.ExerciciosCatalogo
            .Where(exercicio => exercicio.CodigoFonte != null)
            .Include(exercicio => exercicio.Videos)
            .ToDictionaryAsync(exercicio => exercicio.CodigoFonte!, StringComparer.OrdinalIgnoreCase);

        var imported = 0;
        var videosAdded = 0;
        foreach (var item in seed.Exercises)
        {
            if (string.IsNullOrWhiteSpace(item.SourceKey) || string.IsNullOrWhiteSpace(item.Name))
                continue;

            if (!existingByCode.TryGetValue(item.SourceKey, out var exercicio))
            {
                exercicio = new ExercicioCatalogo
                {
                    Nome = item.Name.Trim(),
                    NomeNormalizado = ExercicioCatalogoMatcher.Normalizar(item.Name),
                    GrupoMuscular = item.MuscleGroup,
                    Equipamento = item.Equipment is { Count: > 0 } ? string.Join(", ", item.Equipment) : null,
                    Dificuldade = item.Difficulty,
                    Descricao = item.Description,
                    Instrucoes = item.Instructions,
                    Etapas = (item.Steps ?? []).Where(step => !string.IsNullOrWhiteSpace(step)).ToList(),
                    CodigoFonte = item.SourceKey,
                    FonteDados = item.DataSource,
                    LicencaDados = item.DataLicense
                };

                var synonyms = (item.Aliases ?? [])
                    .Append(item.Name)
                    .Select(name => name?.Trim() ?? string.Empty)
                    .Where(name => name.Length is >= 2 and <= 160)
                    .Where(name => ExercicioCatalogoMatcher.Normalizar(name) != exercicio.NomeNormalizado)
                    .GroupBy(ExercicioCatalogoMatcher.Normalizar)
                    .Select(group => group.First());
                foreach (var synonym in synonyms)
                {
                    exercicio.Sinonimos.Add(new ExercicioSinonimo
                    {
                        Nome = synonym,
                        NomeNormalizado = ExercicioCatalogoMatcher.Normalizar(synonym),
                        Origem = "IMPORTADO"
                    });
                }

                db.ExerciciosCatalogo.Add(exercicio);
                existingByCode[item.SourceKey] = exercicio;
                imported++;
            }

            if (exercicio.Etapas.Count == 0 && item.Steps is { Count: > 0 })
                exercicio.Etapas = item.Steps.Where(step => !string.IsNullOrWhiteSpace(step)).ToList();

            if (!string.IsNullOrWhiteSpace(item.VideoUrl) &&
                !exercicio.Videos.Any(video => video.UrlExterna == item.VideoUrl))
            {
                exercicio.Videos.Add(new VideoExercicio
                {
                    Titulo = item.VideoTitle?.Trim() is { Length: > 0 } title ? title : item.Name,
                    UrlExterna = item.VideoUrl,
                    TipoConteudo = "video/mp4",
                    Origem = "CC0",
                    Licenca = item.VideoLicense ?? "CC0-1.0",
                    Fonte = "https://github.com/namnq/workout-free-videos",
                    DuracaoSegundos = item.DurationSeconds,
                    Principal = !exercicio.Videos.Any(video => video.Ativo && video.Principal)
                });
                exercicio.AtualizadoEmUtc = DateTime.UtcNow;
                videosAdded++;
            }
        }

        if (imported > 0 || videosAdded > 0)
            await db.SaveChangesAsync();

        await VincularExerciciosLegadosAsync(db);
        await SeedImagesAsync(db, environment, logger);
        logger.LogInformation("Catálogo de exercícios verificado. Novos registros: {Imported}; vídeos vinculados: {VideosAdded}", imported, videosAdded);
    }

    private static async Task SeedImagesAsync(AppDbContext db, IWebHostEnvironment environment, ILogger logger)
    {
        var path = Path.Combine(environment.ContentRootPath, "SeedData", "ExerciseCatalog", "free-exercise-db-exercises.json");
        if (!File.Exists(path)) path = Path.Combine(AppContext.BaseDirectory, "SeedData", "ExerciseCatalog", "free-exercise-db-exercises.json");
        if (!File.Exists(path))
        {
            logger.LogWarning("Dataset de imagens Free Exercise DB não encontrado; a importação de imagens foi ignorada.");
            return;
        }

        var source = JsonSerializer.Deserialize<List<FreeExerciseImageSeed>>(await File.ReadAllTextAsync(path), new JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true
        }) ?? [];
        var catalog = await db.ExerciciosCatalogo
            .Where(item => item.Ativo)
            .Include(item => item.Sinonimos)
            .Include(item => item.Imagens)
            .ToListAsync();
        var index = new Dictionary<string, ExercicioCatalogo?>(StringComparer.Ordinal);

        void AddIndex(string name, ExercicioCatalogo exercise)
        {
            var key = ExercicioCatalogoMatcher.Normalizar(name);
            if (key.Length == 0) return;
            if (!index.TryGetValue(key, out var current)) index[key] = exercise;
            else if (current?.Id != exercise.Id) index[key] = null;
        }

        foreach (var exercise in catalog)
        {
            AddIndex(exercise.Nome, exercise);
            foreach (var alias in exercise.Sinonimos) AddIndex(alias.Nome, exercise);
        }

        const string imageBase = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";
        const string sourceUrl = "https://github.com/yuhonas/free-exercise-db";
        var added = 0;
        foreach (var item in source)
        {
            var key = ExercicioCatalogoMatcher.Normalizar(item.Name ?? string.Empty);
            if (!index.TryGetValue(key, out var exercise) || exercise is null || item.Images is not { Count: > 0 }) continue;
            var existing = exercise.Imagens.Select(image => image.UrlExterna).ToHashSet(StringComparer.OrdinalIgnoreCase);
            var nextOrder = exercise.Imagens.Count;
            foreach (var relativePath in item.Images.Take(4))
            {
                if (string.IsNullOrWhiteSpace(relativePath) || relativePath.Contains("..", StringComparison.Ordinal)) continue;
                var url = imageBase + relativePath.Replace("\\", "/").TrimStart('/');
                if (!existing.Add(url)) continue;
                var image = new ImagemExercicio
                {
                    ExercicioCatalogoId = exercise.Id,
                    Titulo = $"Etapa {nextOrder + 1}",
                    DescricaoEtapa = exercise.Etapas.Count > nextOrder
                        ? exercise.Etapas[nextOrder]
                        : item.Instructions is { Count: > 0 } instructions && nextOrder < instructions.Count
                            ? instructions[nextOrder]
                            : null,
                    UrlExterna = url,
                    Ordem = nextOrder,
                    Origem = "Free Exercise DB",
                    Licenca = "Unlicense",
                    Fonte = sourceUrl
                };

                // Adicione explicitamente pelo DbSet para garantir o estado Added.
                // A coleção de navegação pode conter entidades já rastreadas por consultas
                // anteriores feitas no mesmo DbContext durante a inicialização.
                db.ImagensExercicios.Add(image);
                nextOrder++;
                added++;
            }
        }

        if (added > 0)
        {
            try
            {
                // A importação de mídia não precisa atualizar a linha principal do exercício.
                // Persistimos somente as novas imagens para evitar uma atualização concorrente
                // desnecessária dos registros do catálogo durante o seed.
                await db.SaveChangesAsync();
            }
            catch (DbUpdateConcurrencyException exception)
            {
                foreach (var entry in exception.Entries)
                {
                    var key = entry.Properties
                        .Where(property => property.Metadata.IsPrimaryKey())
                        .Select(property => $"{property.Metadata.Name}={property.CurrentValue}");
                    logger.LogError(
                        exception,
                        "Falha de concorrência ao importar imagens. Entidade: {Entity}; estado: {State}; chave: {Key}",
                        entry.Metadata.ClrType.Name,
                        entry.State,
                        string.Join(", ", key));
                }

                throw;
            }
        }
        logger.LogInformation("Imagens do Free Exercise DB vinculadas por nome exato. Novas imagens: {ImagesAdded}; exercícios no índice: {IndexedExercises}", added, index.Values.Count(value => value is not null));
    }

    private static async Task VincularExerciciosLegadosAsync(AppDbContext db)
    {
        var catalogo = await db.ExerciciosCatalogo.AsNoTracking()
            .Where(exercicio => exercicio.Ativo)
            .Include(exercicio => exercicio.Sinonimos)
            .ToListAsync();
        var indice = new Dictionary<string, Guid?>(StringComparer.Ordinal);

        void AdicionarIndice(string nome, Guid id)
        {
            var normalizado = ExercicioCatalogoMatcher.Normalizar(nome);
            if (normalizado.Length == 0)
                return;
            if (indice.TryGetValue(normalizado, out var existente) && existente != id)
                indice[normalizado] = null;
            else
                indice[normalizado] = id;
        }

        foreach (var exercicio in catalogo)
        {
            AdicionarIndice(exercicio.Nome, exercicio.Id);
            foreach (var sinonimo in exercicio.Sinonimos)
                AdicionarIndice(sinonimo.Nome, exercicio.Id);
        }

        var legados = await db.TreinosExercicios
            .Where(exercicio => exercicio.ExercicioCatalogoId == null)
            .ToListAsync();
        var alterados = 0;
        foreach (var exercicio in legados)
        {
            var normalizado = ExercicioCatalogoMatcher.Normalizar(exercicio.Exercicio);
            if (indice.TryGetValue(normalizado, out var catalogoId) && catalogoId.HasValue)
            {
                exercicio.ExercicioCatalogoId = catalogoId.Value;
                alterados++;
            }
        }

        if (alterados > 0)
            await db.SaveChangesAsync();
    }

    private sealed class SeedRoot
    {
        public SeedRoot() { }
        public List<SeedExercise> Exercises { get; set; } = [];
    }

    private sealed class SeedExercise
    {
        public SeedExercise() { }
        public string? SourceKey { get; set; }
        public string? Name { get; set; }
        public List<string>? Aliases { get; set; }
        public string? MuscleGroup { get; set; }
        public List<string>? Equipment { get; set; }
        public string? Difficulty { get; set; }
        public string? Description { get; set; }
        public string? Instructions { get; set; }
        public List<string>? Steps { get; set; }
        public string? DataSource { get; set; }
        public string? DataLicense { get; set; }
        public string? VideoUrl { get; set; }
        public string? VideoTitle { get; set; }
        public string? VideoLicense { get; set; }
        public double? DurationSeconds { get; set; }
    }

    private sealed class FreeExerciseImageSeed
    {
        public string? Name { get; set; }
        public List<string>? Images { get; set; }
        public List<string>? Instructions { get; set; }
    }
}
