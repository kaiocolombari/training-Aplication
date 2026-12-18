use reqwest::Method;

fn route_or_child(route: &str, base: &str) -> bool {
    route == base
        || route
            .strip_prefix(base)
            .is_some_and(|suffix| suffix.starts_with('/'))
}

pub(crate) fn is_allowed_read(path: &str) -> bool {
    if !path.starts_with("/api/")
        || path.starts_with("//")
        || path.contains("..")
        || path.contains('#')
    {
        return false;
    }
    let route = path.split('?').next().unwrap_or(path);
    route == "/api/aluno"
        || route == "/api/Aluno"
        || route.starts_with("/api/Aluno/")
        || route == "/api/Personal"
        || route.starts_with("/api/Personal/")
        || route == "/api/PersonalAluno"
        || route.starts_with("/api/PersonalAluno/")
        || route.starts_with("/api/alunos/")
        || route.starts_with("/api/cadastros/alunos/")
        || route.starts_with("/api/periodizacoes/")
        || route.starts_with("/api/periodizacao-semanas/")
        || route.starts_with("/api/periodizacao-dias/")
        || route.starts_with("/api/treinos/")
        || route == "/api/treinos"
        || route.starts_with("/api/avaliacoes/")
        || route_or_child(route, "/api/auditoria")
        || route.starts_with("/api/execucoes-treino/")
        || route.starts_with("/api/volume-ciclos/")
        || route == "/api/volume-ciclos"
        || route.starts_with("/api/volumes-semanais/")
        || route_or_child(route, "/api/exercicios/catalogo")
        || route == "/api/grupos-musculares"
        || route == "/api/relatorios"
        || route == "/api/anamneses"
        || route.starts_with("/api/anamneses/")
        || route == "/api/testecarga"
        || route.starts_with("/api/testecarga/")
        || route.starts_with("/api/carga-exercicio/")
        || route == "/api/personal/acompanhamento"
        || route.starts_with("/api/personal/acompanhamento/")
        || route_or_child(route, "/api/sync/changes")
        || route_or_child(route, "/api/arquivos-equipe")
        || route_or_child(route, "/api/feedback")
        || route_or_child(route, "/api/tarefas")
        || route_or_child(route, "/api/indicadores-equipe")
        || route_or_child(route, "/api/admin/saude")
        || route_or_child(route, "/api/manutencao")
        || route.starts_with("/api/comunicacao/")
        || route.starts_with("/api/emails/")
        || route.starts_with("/api/cadastro-aluno/")
        || route_or_child(route, "/api/convites")
        || route_or_child(route, "/api/termos")
}

pub(crate) fn is_allowed_mutation(method: &Method, path: &str) -> bool {
    if !path.starts_with("/api/") || path.contains("..") || path.contains('?') || path.contains('#')
    {
        return false;
    }

    let segments: Vec<&str> = path.trim_matches('/').split('/').collect();
    let valid_guid = |value: &str| uuid::Uuid::parse_str(value).is_ok();

    match (method.clone(), segments.as_slice()) {
        (Method::POST, ["api", "treinos", aluno_id]) => valid_guid(aluno_id),
        (Method::POST, ["api", "treinos", treino_id, "exercicios"]) => valid_guid(treino_id),
        (Method::POST, ["api", "alunos", aluno_id, "avaliacoes"]) => valid_guid(aluno_id),
        (Method::POST, ["api", "alunos", aluno_id, "avaliacoes", "agendamentos"]) => {
            valid_guid(aluno_id)
        }
        (Method::POST, ["api", "alunos", aluno_id, "periodizacoes"]) => valid_guid(aluno_id),
        (Method::POST, ["api", "periodizacoes", periodizacao_id, "semanas"]) => {
            valid_guid(periodizacao_id)
        }
        (Method::POST, ["api", "periodizacao-semanas", semana_id, "dias"]) => valid_guid(semana_id),
        (Method::POST, ["api", "periodizacao-dias", dia_id, "treinos"]) => valid_guid(dia_id),
        (Method::POST, ["api", "periodizacao-semanas", semana_id, "volumes"]) => {
            valid_guid(semana_id)
        }
        (Method::POST, ["api", "anamneses", aluno_id]) => valid_guid(aluno_id),
        (Method::POST, ["api", "avaliacoes", avaliacao_id, "perimetro"]) => {
            valid_guid(avaliacao_id)
        }
        (Method::POST, ["api", "avaliacoes", avaliacao_id, "dobras-cutaneas"]) => {
            valid_guid(avaliacao_id)
        }
        (Method::POST, ["api", "testecarga", aluno_id]) => valid_guid(aluno_id),
        (Method::POST, ["api", "carga-exercicio", teste_id]) => valid_guid(teste_id),
        (Method::POST, ["api", "feedback"]) => true,
        (Method::PATCH, ["api", "feedback", id]) => valid_guid(id),
        (Method::POST, ["api", "tarefas"]) => true,
        (Method::PUT, ["api", "tarefas", "configuracao"]) => true,
        (Method::PUT, ["api", "tarefas", id]) => valid_guid(id),
        (Method::POST, ["api", "manutencao"]) => true,
        (Method::PUT, ["api", "manutencao", id]) => valid_guid(id),
        (
            Method::PATCH,
            [
                "api",
                "personal",
                "acompanhamento",
                "execucoes",
                id,
                "revisao",
            ],
        ) => valid_guid(id),
        (Method::POST, ["api", "avaliacoes", "solicitacoes"]) => true,
        (Method::PATCH, ["api", "avaliacoes", "solicitacoes", id, "recusar"]) => valid_guid(id),
        (Method::POST, ["api", "cadastro-aluno", id, "aprovar"]) => valid_guid(id),
        (Method::POST, ["api", "cadastro-aluno", id, "reprovar"]) => valid_guid(id),
        (Method::POST, ["api", "PersonalAluno"]) => true,
        (Method::PATCH, ["api", "PersonalAluno", id]) => valid_guid(id),
        (Method::POST, ["api", "Personal"]) => true,
        (Method::DELETE, ["api", "Personal", id]) => valid_guid(id),
        (Method::POST, ["api", "Aluno"]) => true,
        (Method::PATCH, ["api", "Aluno", id]) => valid_guid(id),
        (Method::DELETE, ["api", "Aluno", id]) => valid_guid(id),
        (Method::PUT, ["api", "cadastros", "alunos", id]) => valid_guid(id),
        (Method::PUT, ["api", "cadastros", "alunos", id, "autosave"]) => valid_guid(id),
        (Method::POST, ["api", "convites"]) => true,
        (Method::POST, ["api", "convites", "validar"]) => true,
        (Method::DELETE, ["api", "convites", id]) => valid_guid(id),
        (Method::POST, ["api", "comunicacao", "mensagens", "para", id]) => valid_guid(id),
        (Method::POST, ["api", "comunicacao", "conversas", "para", id]) => valid_guid(id),
        (Method::POST, ["api", "comunicacao", "conversas", id, "denuncias"]) => valid_guid(id),
        (Method::POST, ["api", "comunicacao", "conversas", id, "anexos"]) => valid_guid(id),
        (Method::POST, ["api", "comunicacao", "avisos"]) => true,
        (Method::POST, ["api", "comunicacao", "notificacoes", "lidas"]) => true,
        (Method::POST, ["api", "comunicacao", "notificacoes", "mural-lidas"]) => true,
        (Method::POST, ["api", "comunicacao", "alertas"]) => true,
        (Method::PATCH, ["api", "comunicacao", "notificacoes", id, "lida"]) => valid_guid(id),
        (Method::PATCH, ["api", "comunicacao", "denuncias", id]) => valid_guid(id),
        (Method::POST, ["api", "arquivos-equipe"]) => true,
        (Method::PUT, ["api", "arquivos-equipe", id]) => valid_guid(id),
        (Method::DELETE, ["api", "arquivos-equipe", id]) => valid_guid(id),
        (Method::POST, ["api", "emails", "enviar"]) => true,
        (Method::POST, ["api", "exercicios", "catalogo"]) => true,
        (Method::PUT, ["api", "exercicios", "catalogo", id]) => valid_guid(id),
        (Method::POST, ["api", "exercicios", "catalogo", id, "videos"]) => valid_guid(id),
        (
            Method::POST,
            [
                "api",
                "exercicios",
                "catalogo",
                id,
                "videos",
                video_id,
                "principal",
            ],
        ) => valid_guid(id) && valid_guid(video_id),
        (Method::DELETE, ["api", "exercicios", "catalogo", id, "videos", video_id]) => {
            valid_guid(id) && valid_guid(video_id)
        }
        (Method::POST, ["api", "exercicios", "catalogo", "sugestoes"]) => true,
        (Method::POST, ["api", "exercicios", "catalogo", "sugestoes", id, "avaliar"]) => {
            valid_guid(id)
        }
        (Method::POST, ["api", "alunos", aluno_id, "volume-ciclos"]) => valid_guid(aluno_id),
        (Method::POST, ["api", "volume-ciclos", id, "registros"]) => valid_guid(id),
        (Method::PUT, ["api", "treinos", id, "grupos-musculares"]) => valid_guid(id),
        (Method::POST, ["api", "alunos", aluno_id, "analises-estatisticas"]) => {
            valid_guid(aluno_id)
        }
        (Method::PUT, ["api", "periodizacoes", id]) => valid_guid(id),
        (Method::PUT, ["api", "avaliacoes", id]) => valid_guid(id),
        (Method::PUT, ["api", "anamneses", id]) => valid_guid(id),
        (Method::PUT, ["api", "perimetros", id]) => valid_guid(id),
        (Method::PUT, ["api", "dobras-cutaneas", id]) => valid_guid(id),
        (Method::PUT, ["api", "testecarga", id]) => valid_guid(id),
        (Method::PUT, ["api", "carga-exercicio", id]) => valid_guid(id),
        (Method::PATCH, ["api", "aluno", id]) => valid_guid(id),
        (Method::DELETE, ["api", "periodizacoes", id]) => valid_guid(id),
        (Method::DELETE, ["api", "avaliacoes", id]) => valid_guid(id),
        (Method::DELETE, ["api", "anamneses", id]) => valid_guid(id),
        (Method::DELETE, ["api", "perimetros", id]) => valid_guid(id),
        (Method::DELETE, ["api", "dobras-cutaneas", id]) => valid_guid(id),
        (Method::DELETE, ["api", "testecarga", id]) => valid_guid(id),
        (Method::DELETE, ["api", "carga-exercicio", id]) => valid_guid(id),
        (Method::DELETE, ["api", "treinos", id]) => valid_guid(id),
        (Method::PUT, ["api", "treinos", id]) => valid_guid(id),
        (Method::PUT, ["api", "treinos", treino_id, "execucoes", "atual"]) => valid_guid(treino_id),
        (Method::PUT, ["api", "volumes-semanais", id]) => valid_guid(id),
        _ => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allows_known_training_mutation() {
        let id = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
        assert!(is_allowed_mutation(
            &Method::PUT,
            &format!("/api/treinos/{id}")
        ));
        assert!(is_allowed_mutation(
            &Method::POST,
            &format!("/api/alunos/{id}/avaliacoes")
        ));
    }

    #[test]
    fn rejects_unknown_or_malformed_routes() {
        let id = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
        assert!(!is_allowed_mutation(
            &Method::POST,
            &format!("/api/admin/{id}")
        ));
        assert!(!is_allowed_mutation(
            &Method::POST,
            "/api/treinos/not-a-guid"
        ));
        assert!(!is_allowed_mutation(
            &Method::POST,
            &format!("/api/treinos/{id}?override=true")
        ));
        assert!(!is_allowed_mutation(
            &Method::POST,
            &format!("/api/../treinos/{id}")
        ));
        assert!(!is_allowed_mutation(
            &Method::GET,
            &format!("/api/treinos/{id}")
        ));
    }

    #[test]
    fn allows_scoped_web_console_resources_and_mutations() {
        let id = "f47ac10b-58cc-4372-a567-0e02b2c3d479";
        assert!(is_allowed_read("/api/Aluno"));
        assert!(is_allowed_read("/api/Personal"));
        assert!(is_allowed_read("/api/termos/PERSONAL"));
        assert!(is_allowed_read(&format!("/api/cadastros/alunos/{id}")));
        assert!(is_allowed_read("/api/comunicacao/conversas"));
        assert!(!is_allowed_read("/api/admin/credentials"));
        assert!(!is_allowed_read("/api/feedback-internal"));
        assert!(!is_allowed_read("/api/termos-admin"));
        assert!(is_allowed_mutation(&Method::POST, "/api/arquivos-equipe"));
        assert!(is_allowed_mutation(&Method::POST, "/api/emails/enviar"));
        assert!(is_allowed_mutation(
            &Method::POST,
            &format!("/api/alunos/{id}/avaliacoes/agendamentos")
        ));
        assert!(is_allowed_mutation(
            &Method::PATCH,
            &format!("/api/comunicacao/denuncias/{id}")
        ));
        assert!(!is_allowed_mutation(
            &Method::POST,
            "/api/admin/credentials"
        ));
    }
}
