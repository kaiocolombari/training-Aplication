use reqwest::Method;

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
}
