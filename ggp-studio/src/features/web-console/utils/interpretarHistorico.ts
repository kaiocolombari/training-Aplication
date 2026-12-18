export interface DadosAuditoriaInterpretacao {
    metodoHttp?: string | null;
    rota?: string | null;
    acao?: string | null;
    resumo?: string | null;
    statusCode?: number | null;
    resultado?: string | null;
}

export interface InterpretacaoHistorico {
    titulo: string;
    descricao: string;
    categoria: string;
    resultado: string;
}

const rotulosRecurso: Array<[RegExp, string]> = [
    [/\/cadastros?\/alunos?\b/i, "cadastro do aluno"],
    [/\/alunos?\/[^/]+\/avaliacoes?\b/i, "avaliação física do aluno"],
    [/\/alunos?\/[^/]+$/i, "cadastro do aluno"],
    [/\/avaliacoes?\b/i, "avaliação física"],
    [/\/anamnese\b/i, "anamnese do aluno"],
    [/\/treinos?\/[^/]+\/execucoes?\b|\/execucoes?\/treino/i, "execução de treino"],
    [/\/treinos?\/[^/]+\/exercicios?\b|\/treinos?\/exercicios?\b/i, "exercícios da prescrição"],
    [/\/treinos?\b/i, "treino do aluno"],
    [/\/periodizacoes?\b/i, "periodização do aluno"],
    [/\/testes?-?carga|\/cargas?-?exercicio/i, "teste de carga"],
    [/\/tarefas?\b/i, "tarefa da equipe"],
    [/\/feedbacks?\b/i, "feedback do aluno"],
    [/\/solicitacoes?-?avaliacao|\/agenda-avaliacao/i, "solicitação de avaliação"],
    [/\/mensagens?|\/conversas?|\/comunicacao\b/i, "comunicação da equipe"],
    [/\/exercicios?\b|\/catalogo\b/i, "biblioteca de exercícios"],
    [/\/personais?\/|\/personalaluno\b/i, "equipe de profissionais"],
    [/\/volumes?\b|\/ciclos?-?volume/i, "acompanhamento de volume"],
    [/\/analises?-?estatisticas|\/controle-avancado/i, "análise estatística"],
    [/\/arquivos?\b/i, "arquivo da equipe"],
    [/\/convites?\b/i, "convite da equipe"],
    [/\/auth\//i, "sessão de acesso"],
    [/\/notificacoes?\b/i, "notificação"],
];

function verboDaOperacao(metodo: string) {
    if (metodo === "POST") return "registrou";
    if (metodo === "PUT" || metodo === "PATCH") return "atualizou";
    if (metodo === "DELETE") return "removeu";
    return "consultou";
}

export function interpretarAuditoria(dados: DadosAuditoriaInterpretacao): InterpretacaoHistorico {
    const metodo = (dados.metodoHttp ?? "").toUpperCase();
    const rota = dados.rota ?? "";
    const acao = (dados.acao ?? "").toUpperCase();
    const falhou = dados.resultado?.toUpperCase() === "FALHA" || (dados.statusCode != null && dados.statusCode >= 400);
    const resultado = falhou ? "Não concluída" : "Concluída";

    if (/\/cadastros?\/alunos?\//i.test(rota) && ["PUT", "PATCH"].includes(metodo)) {
        return {
            titulo: falhou ? "Não foi possível atualizar o cadastro do aluno" : "Dados cadastrais do aluno atualizados",
            descricao: falhou ? "A tentativa de alteração não foi concluída. Confira os dados e tente novamente." : "As informações cadastrais do aluno foram salvas pela equipe.",
            categoria: "Cadastro",
            resultado,
        };
    }

    if (/\/alunos?\/[^/]+\/avaliacoes?\b/i.test(rota) && metodo === "POST") {
        return {
            titulo: falhou ? "Não foi possível registrar a avaliação física" : "Nova avaliação física registrada",
            descricao: falhou ? "A avaliação não foi criada. Nenhum novo registro foi confirmado." : "Uma nova avaliação física foi criada e vinculada ao histórico deste aluno.",
            categoria: "Avaliação",
            resultado,
        };
    }

    const acoesConhecidas: Record<string, { titulo: string; descricao: string }> = {
        LOGIN: { titulo: "Entrou no sistema", descricao: "Uma sessão de acesso foi iniciada." },
        LOGOUT: { titulo: "Saiu do sistema", descricao: "A sessão de acesso foi encerrada." },
        CADASTRO: { titulo: "Cadastro de conta realizado", descricao: "Uma nova conta foi registrada no sistema." },
        EXCLUSAO_ALUNO: { titulo: "Cadastro de aluno removido", descricao: "A equipe solicitou a remoção do cadastro do aluno." },
        DESVINCULACAO_ALUNO: { titulo: "Vínculo com profissional encerrado", descricao: "O vínculo de acompanhamento foi encerrado." },
        "CRIACAO/ACAO": { titulo: "Nova ação registrada", descricao: "Uma operação foi realizada no sistema." },
        CRIACAO_ACAO: { titulo: "Nova ação registrada", descricao: "Uma operação foi realizada no sistema." },
        ATUALIZACAO: { titulo: "Informações atualizadas", descricao: "Um registro foi atualizado." },
        EXCLUSAO: { titulo: "Registro removido", descricao: "Um registro foi removido do sistema." },
        EXCLUSAO_PERSONAL: { titulo: "Cadastro de profissional removido", descricao: "A equipe administrativa solicitou a remoção do cadastro de um profissional." },
    };
    const conhecida = acoesConhecidas[acao];
    if (conhecida) return { ...conhecida, categoria: "Sistema", resultado };

    const recurso = rotulosRecurso.find(([regex]) => regex.test(rota))?.[1];
    if (recurso) {
        const verbo = verboDaOperacao(metodo);
        const titulo = falhou
            ? `Tentativa de alteração em ${recurso}`
            : metodo === "POST"
                ? `Novo registro de ${recurso} criado`
                : metodo === "DELETE"
                    ? `Registro de ${recurso} removido`
                    : metodo === "PUT" || metodo === "PATCH"
                        ? `Informações de ${recurso} atualizadas`
                        : `Consulta a ${recurso} realizada`;
        return {
            titulo,
            descricao: falhou
                ? `A solicitação para ${verbo} ${recurso} não foi concluída. Consulte os detalhes técnicos se precisar investigar.`
                : `A equipe ${verbo} informações relacionadas a ${recurso}.`,
            categoria: recurso.includes("cadastro")
                ? "Cadastro"
                : recurso.includes("avaliação") || recurso.includes("anamnese")
                    ? "Ficha"
                    : recurso.includes("treino") || recurso.includes("periodização") || recurso.includes("volume") || recurso.includes("carga")
                        ? "Treinamento"
                        : recurso.includes("tarefa") || recurso.includes("equipe")
                            ? "Equipe"
                            : recurso.includes("comunicação")
                                ? "Comunicação"
                                : recurso.includes("arquivo")
                                    ? "Arquivos"
                                    : recurso.includes("exercícios")
                                        ? "Catálogo"
                                        : recurso.includes("sessão") || recurso.includes("notificação")
                                            ? "Acesso e sistema"
                                            : "Sistema",
            resultado,
        };
    }

    const resumoUtil = dados.resumo && !/^\s*(GET|POST|PUT|PATCH|DELETE)\s+\/api\//i.test(dados.resumo)
        ? dados.resumo
        : "Uma operação foi registrada na trilha de atividades.";
    return {
        titulo: falhou ? "Tentativa de operação não concluída" : "Atividade registrada no sistema",
        descricao: resumoUtil,
        categoria: "Sistema",
        resultado,
    };
}

export function interpretarAcaoFicha(acao: string, resumo?: string | null) {
    const normalizada = acao.trim().toUpperCase();
    const titulos: Record<string, string> = {
        CRIADA: "Avaliação criada",
        CRIACAO: "Avaliação criada",
        ATUALIZADA: "Avaliação atualizada",
        ATUALIZACAO: "Avaliação atualizada",
        EXCLUIDA: "Avaliação removida",
        EXCLUSAO: "Avaliação removida",
        RESTAURADA: "Avaliação restaurada",
    };
    const fallback = acao.replace(/[_-]+/g, " ").toLocaleLowerCase("pt-BR").replace(/^./, letra => letra.toLocaleUpperCase("pt-BR"));
    return titulos[normalizada] ?? (fallback || resumo || "Alteração na avaliação");
}
